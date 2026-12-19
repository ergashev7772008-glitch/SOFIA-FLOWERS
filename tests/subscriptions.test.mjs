import assert from 'node:assert/strict';
import {telegramMember,verifySubscriptions} from '../src/server/subscriptions.ts';
import {wallet,allocate} from '../src/rewards.ts';
for(const status of ['member','administrator','creator','left','kicked']){
  assert.equal(telegramMember({user:{id:7},status},'7'),!['left','kicked'].includes(status));
}
for(const is_member of [true,false])assert.equal(telegramMember({user:{id:7},status:'restricted',is_member},'7'),is_member);
assert.throws(()=>telegramMember({user:{id:8},status:'member'},'7'));
const r={game:10,linked:{instagram:'7',telegram:'8'}};
const check=(fn,owner='one')=>verifySubscriptions(r,'one',async()=>owner,fn);
const funds=()=>wallet(r,[],'one',0);
await check(async()=>false);assert.equal(funds().points,10);
await check(async()=>true);assert.equal(funds().points,40010);
r.debits={order:allocate(funds(),25000,25000)};
await check(async n=>n==='instagram');assert.equal(funds().points,10);
const result=await check(async()=>{throw Error('offline')});
assert.equal(result.pending.length,2);assert.equal(funds().points,10);
await check(async()=>true);assert.equal(funds().points,15010);
await check(async()=>true,'other');assert.equal(funds().points,10);
await check(async()=>true);assert.equal(funds().points,15010);
await check(async()=>false);assert.equal(allocate(funds(),11,500),null);
console.log('Subscription tests passed');
