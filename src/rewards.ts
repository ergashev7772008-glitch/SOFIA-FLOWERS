export const limit = 25_000;
export function flightPoints(score:number) {
  return Math.min(limit, Math.floor(score / 4) * 1_000);
}
export const period = 15 * 86400000;
export type Rewards = {game:number; instagram?:boolean; telegram?:boolean;
  linked?:Partial<Record<'instagram'|'telegram',string>>;
  debits?: Record<string,Debit>;
  spent?:string[]; periodPoints?:number; resetAt?:number;
  run?:{id:string; seed:number; start:number}};

export function readRewards(raw:string|null, now=Date.now()):Rewards {
  const r:Rewards = JSON.parse(raw || '{"game":0}');
  if (!r.resetAt || r.resetAt <= now) {
    r.periodPoints = 0;
    r.resetAt = 0;
  }
  return r;
}
export function award(r:Rewards, score:number, now=Date.now()) {
  const points=flightPoints(score);
  if (points<=0 || (r.resetAt||0)>now) return;
  r.resetAt=now+period;
  r.periodPoints=points;
  r.game+=r.periodPoints;
}
export function available(r:Rewards) {
  return (['instagram','telegram'] as const).filter(k=>r[k] && !r.spent?.includes(k));
}
export function discountFor(count:number, subtotal:number) {
  return Math.min(count, Math.floor(subtotal/20000))*20000;
}

export function earnedPoints(paidFlowers:number) {
  return Math.max(0,Math.floor(paidFlowers/10));
}

type Debit={instagram:number;telegram:number;other:number};
type Order={id:string;accountId?:string;status:string;subtotal:number};
export function wallet(r:Rewards,orders:Order[],owner:string,referrals:number){
  const cancelled=new Set<string>();
  let earned=0;
  for(const o of orders){
    if(o.accountId!==owner)continue;
    if(o.status==='Bekor qilindi')cancelled.add(o.id);
    if(o.status==='Yetkazib berildi')earned+=earnedPoints(o.subtotal);
  }
  const used:Debit={instagram:0,telegram:0,other:0};
  for(const [id,debit] of Object.entries(r.debits||{})){
    if(cancelled.has(id))continue;
    used.instagram+=debit.instagram;
    used.telegram+=debit.telegram;
    used.other+=debit.other;
  }
  const networks=available(r);
  const instagram=networks.includes('instagram')?Math.max(0,20000-used.instagram):0;
  const telegram=networks.includes('telegram')?Math.max(0,20000-used.telegram):0;
  const other=earned+referrals+r.game-used.other;
  return {instagram,telegram,points:Math.max(0,instagram+telegram+other),used:used.other};
}
export function allocate(w:ReturnType<typeof wallet>,amount:number,flowers:number):Debit|null {
  if(!Number.isSafeInteger(amount)||amount<=0||amount>flowers||amount>w.points)return null;
  const instagram=Math.min(amount,w.instagram);
  const telegram=Math.min(amount-instagram,w.telegram);
  return {instagram,telegram,other:amount-instagram-telegram};
}
