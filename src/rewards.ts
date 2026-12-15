export const limit = 25000;
export const period = 15 * 86400000;
export type Rewards = {game:number; instagram?:boolean; telegram?:boolean;
  linked?:Partial<Record<'instagram'|'telegram',string>>;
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
  if (score && !r.resetAt) r.resetAt = now + period;
  const added = Math.min(limit - (r.periodPoints || 0), score * 1000);
  r.periodPoints = (r.periodPoints || 0) + added;
  r.game += added;
}
export function available(r:Rewards) {
  return (['instagram','telegram'] as const).filter(k=>r[k] && !r.spent?.includes(k));
}
export function discountFor(count:number, subtotal:number) {
  return Math.min(count, Math.floor(subtotal/20000))*20000;
}
