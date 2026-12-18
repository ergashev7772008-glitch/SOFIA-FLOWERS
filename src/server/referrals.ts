import {createHash} from 'node:crypto';
import type {FlowerOrder} from '../data/catalog.ts';

export const inviteCode = (id:string) => createHash('sha256').update('sofia/invite/'+id).digest('hex').slice(0,32);

export function referralPoints(orders:FlowerOrder[], owner:string) {
  const first = new Map<string,FlowerOrder>();
  for(const order of orders) {
    const id=order.accountId;
    if(!id || id===owner || order.status==='Bekor qilindi') continue;
    const prior=first.get(id);
    if(!prior || order.createdAt<prior.createdAt || (order.createdAt===prior.createdAt && order.id<prior.id)) first.set(id,order);
  }
  const code=inviteCode(owner);
  let points=0;
  for(const order of first.values()) {
    if(order.status==='Yetkazib berildi' && order.referral===code && order.subtotal>0) points+=5000;
  }
  return points;
}
