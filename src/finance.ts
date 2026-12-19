import type {FlowerOrder} from './data/catalog.ts';

export type Kind='receipt'|'refund'|'expense';
export type Entry={id:string;kind:Kind;amount:number;orderId:string;note:string;at:string;method:string};
export const labels={receipt:'Tushum',refund:'Qaytarim',expense:'Xarajat'};
export const methods=['Naqd','Click / Payme','Bank'];
export const day=(iso:string)=>new Date(Date.parse(iso)+5*3600000).toISOString().slice(0,10);
export function paidByOrder(entries:Entry[]){
  const totals=new Map<string,number>();
  for(const e of entries)if(e.kind!=='expense')totals.set(e.orderId,(totals.get(e.orderId)||0)+(e.kind==='receipt'?e.amount:-e.amount));
  return totals;
}
export function validateEntry(input:Partial<Entry>,orders:FlowerOrder[],entries:Entry[]):Entry|null{
  if(!input||!['receipt','refund','expense'].includes(String(input.kind))||typeof input.kind!=='string'||
    typeof input.id!=='string'||!/^[a-z0-9-]{16,64}$/i.test(input.id)||typeof input.note!=='string'||input.note.length>140||
    typeof input.method!=='string'||!methods.includes(input.method)||typeof input.amount!=='number'||!Number.isSafeInteger(input.amount)||input.amount<=0||input.amount>1e12)return null;
  const {id,kind,method}=input;
  const note=input.note.trim(),amount=input.amount;
  const orderId=kind==='expense'?'':input.orderId;
  if(kind!=='receipt'&&!note)return null;
  if(kind!=='expense'){
    const order=orders.find(o=>o.id===orderId);
    if(!order)return null;
    const paid=paidByOrder(entries).get(order.id)||0;
    if(kind==='receipt'?(order.status==='Bekor qilindi'||amount>order.total-paid):amount>paid)return null;
  }
  return {id,kind,amount,method,orderId:orderId||'',note,at:new Date().toISOString()};
}
export function statement(entries:Entry[]){
  const sums={receipt:0,refund:0,expense:0};
  for(const e of entries)sums[e.kind]+=e.amount;
  return {...sums,net:sums.receipt-sums.refund-sums.expense};
}
