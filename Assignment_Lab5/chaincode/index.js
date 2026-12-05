'use strict';
const {Contract} = require('fabric-contract-api');
const {CasinoLogic} = require('./lib/casino');
class Casino extends Contract {
  constructor() { super('Casino'); }
  async InitGame(ctx,minimumBet){return new CasinoLogic().InitGame(ctx,minimumBet);}
  async Credit(ctx,playerId,amount){return new CasinoLogic().Credit(ctx,playerId,amount);}
  async OpenRound(ctx,oracleId,commitment){return new CasinoLogic().OpenRound(ctx,oracleId,commitment);}
  async Bet(ctx,roundId,number,amount){return new CasinoLogic().Bet(ctx,roundId,number,amount);}
  async Reveal(ctx,roundId,secret){return new CasinoLogic().Reveal(ctx,roundId,secret);}
  async RefundExpired(ctx,roundId){return new CasinoLogic().RefundExpired(ctx,roundId);}
  async Claim(ctx,roundId){return new CasinoLogic().Claim(ctx,roundId);}
  async GetRound(ctx,roundId){return new CasinoLogic().GetRound(ctx,roundId);}
  async GetBalance(ctx){return new CasinoLogic().GetBalance(ctx);}
  async GetIdentity(ctx){return new CasinoLogic().GetIdentity(ctx);}
}
module.exports.contracts = [Casino];
