'use strict';
// Transactional world-state double, not a peer, ordering service, or cloud emulator.
const {CasinoLogic}=require('../chaincode/lib/casino');
class Harness {
  constructor(){this.state=new Map();this.logic=new CasinoLogic();this.now=1800000000;this.events=[];}
  async invoke(user,name,args=[]){
    const snapshot=new Map(this.state),events=[];
    const ctx={clientIdentity:{getMSPID:()=> 'Org1MSP',getID:()=>user,
      getAttributeValue:k=>k==='casino.admin'&&user==='admin'?'true':null},
      stub:{getState:async k=>Buffer.from(this.state.get(k)||''),
        putState:async(k,v)=>{this.state.set(k,v.toString());},
        getTxTimestamp:()=>({seconds:{toString:()=>String(this.now)}}),
        setEvent:(n,b)=>events.push({name:n,payload:JSON.parse(b.toString())})}};
    try { const result=await this.logic[name](ctx,...args); this.events.push(...events);return result; }
    catch(e){this.state=snapshot;throw e;}
  }
  async player(user,amount='1000'){
    const id=await this.invoke(user,'GetIdentity');await this.invoke('admin','Credit',[id,amount]);return id;
  }
}
module.exports={Harness};
