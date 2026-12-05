'use strict';
const {createHash} = require('node:crypto');
const hash = s => createHash('sha256').update(s).digest('hex');
function integer(value, min = 0, max = Number.MAX_SAFE_INTEGER) {
  if (!/^\d+$/.test(String(value))) throw Error('Expected unsigned integer');
  const n = Number(value);
  if (!Number.isSafeInteger(n) || n < min || n > max) throw Error('Integer out of range');
  return n;
}
function plus(a,b) { return integer(String(a+b)); }
class CasinoLogic {
  identity(ctx) { return hash(ctx.clientIdentity.getMSPID()+':'+ctx.clientIdentity.getID()); }
  time(ctx) { return Number(ctx.stub.getTxTimestamp().seconds.toString()); }
  async read(ctx,key,required=true) {
    const b=await ctx.stub.getState(key);
    if (!b.length) { if(required) throw Error('Record not found'); return null; }
    return JSON.parse(b.toString());
  }
  async write(ctx,key,value) { await ctx.stub.putState(key,Buffer.from(JSON.stringify(value))); }
  event(ctx,name,data) { ctx.stub.setEvent(name,Buffer.from(JSON.stringify(data))); }
  async config(ctx) { return this.read(ctx,'config'); }
  async admin(ctx) {
    const c=await this.config(ctx);
    if(this.identity(ctx)!==c.admin) throw Error('Administrator only');
    return c;
  }
  async balance(ctx,id) { return (await this.read(ctx,'balance:'+id,false))?.amount||0; }
  async round(ctx,id) { return this.read(ctx,'round:'+integer(id,1)); }
  async InitGame(ctx, minimumBet='10') {
    if (await this.read(ctx,'config',false)) throw Error('Already initialized');
    // Bootstrap requires an enrollment attribute issued by the CA administrator.
    if(ctx.clientIdentity.getAttributeValue('casino.admin')!=='true') throw Error('Bootstrap administrator required');
    const c={admin:this.identity(ctx),minimumBet:integer(minimumBet,1,1000000),roundSize:100,nextRound:1,totalMinted:0};
    await this.write(ctx,'config',c); return JSON.stringify(c);
  }
  async Credit(ctx,playerId,amount) {
    const c=await this.admin(ctx);
    if(!/^[a-f0-9]{64}$/.test(playerId)) throw Error('Invalid identity hash');
    const n=integer(amount,1,1000000), b=await this.balance(ctx,playerId);
    c.totalMinted=plus(c.totalMinted,n);
    await this.write(ctx,'balance:'+playerId,{amount:plus(b,n)});
    await this.write(ctx,'config',c);
    this.event(ctx,'CreditIssued',{playerId,amount:n}); return String(b+n);
  }
  async OpenRound(ctx,oracleId,commitment) {
    const c=await this.admin(ctx);
    if(!/^[a-f0-9]{64}$/.test(oracleId)||!/^[a-f0-9]{64}$/.test(commitment)) throw Error('Invalid oracle or commitment');
    if(c.nextRound>1) {
      const last=await this.round(ctx,String(c.nextRound-1));
      if(last.status==='OPEN') throw Error('Previous round still open');
    }
    const id=c.nextRound++, now=this.time(ctx);
    const r={id,status:'OPEN',oracleId,commitment,createdAt:now,startedAt:0,count:0,pot:0,
      escrow:0,winner:0,refunds:false,bets:[]};
    await this.write(ctx,'config',c); await this.write(ctx,'round:'+id,r);
    this.event(ctx,'RoundOpened',{id,commitment}); return JSON.stringify(r);
  }
  async Bet(ctx,roundId,number,amount) {
    const c=await this.config(ctx),r=await this.round(ctx,roundId),player=this.identity(ctx);
    const n=integer(number,1,10),a=integer(amount,c.minimumBet),now=this.time(ctx);
    if(r.status!=='OPEN'||r.count>=100) throw Error('Round closed');
    if(r.count>0&&now>=r.startedAt+604800) throw Error('Round expired');
    if(r.bets.some(b=>b.player===player)) throw Error('One bet per identity per round');
    const b=await this.balance(ctx,player); if(b<a) throw Error('Insufficient credits');
    r.pot=plus(r.pot,a); r.escrow=plus(r.escrow,a);
    if(r.count===0) r.startedAt=now;
    r.bets.push({player,number:n,amount:a,claimed:false}); r.count++;
    await this.write(ctx,'balance:'+player,{amount:b-a}); await this.write(ctx,'round:'+r.id,r);
    this.event(ctx,'BetPlaced',{round:r.id,player,number:n,amount:a,count:r.count});return JSON.stringify(r);
  }
  async Reveal(ctx,roundId,secret) {
    const r=await this.round(ctx,roundId);
    if(this.identity(ctx)!==r.oracleId) throw Error('Assigned oracle only');
    if(r.status!=='OPEN'||r.count!==100) throw Error('Exactly 100 bets required');
    if(this.time(ctx)>=r.startedAt+604800) throw Error('Round expired');
    if(!/^[a-f0-9]{64}$/.test(secret)||hash(secret)!==r.commitment) throw Error('Commitment mismatch');
    r.winner=Number(BigInt('0x'+hash(secret+':'+r.id))%10n)+1;
    r.refunds=!r.bets.some(b=>b.number===r.winner);r.status='SETTLED';
    await this.write(ctx,'round:'+r.id,r);
    this.event(ctx,'RoundSettled',{round:r.id,winner:r.winner,refunds:r.refunds,pot:r.pot});
    return JSON.stringify(r);
  }
  async RefundExpired(ctx,roundId) {
    const r=await this.round(ctx,roundId);
    if(r.status!=='OPEN'||r.count===0||this.time(ctx)<r.startedAt+604800) throw Error('Not expired');
    r.status='SETTLED';r.refunds=true;
    await this.write(ctx,'round:'+r.id,r);this.event(ctx,'RoundRefunded',{round:r.id});return JSON.stringify(r);
  }
  async Claim(ctx,roundId) {
    const r=await this.round(ctx,roundId),player=this.identity(ctx);
    const bet=r.bets.find(b=>b.player===player);
    if(r.status!=='SETTLED'||!bet||bet.claimed) throw Error('No claim available');
    let amount=0;
    if(r.refunds) amount=bet.amount;
    else {
      if(bet.number!==r.winner) throw Error('Not a winner');
      const winners=r.bets.filter(b=>b.number===r.winner);
      amount=Math.floor(r.pot/winners.length);
      if(winners[0].player===player) amount+=r.pot%winners.length;
    }
    if(amount>r.escrow) throw Error('Escrow invariant failed');
    const b=await this.balance(ctx,player);
    bet.claimed=true;r.escrow-=amount;
    await this.write(ctx,'balance:'+player,{amount:plus(b,amount)});await this.write(ctx,'round:'+r.id,r);
    this.event(ctx,'Claimed',{round:r.id,player,amount});return String(amount);
  }
  async GetRound(ctx,roundId) { return JSON.stringify(await this.round(ctx,roundId)); }
  async GetBalance(ctx) { return String(await this.balance(ctx,this.identity(ctx))); }
  async GetIdentity(ctx) { return this.identity(ctx); }
}
module.exports={CasinoLogic,hash};
