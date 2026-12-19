import type {Rewards} from '../rewards.ts';

export type Network='instagram'|'telegram';
export const networks=['instagram','telegram'] as const;

export function telegramMember(result:{user?:{id:number};status:string;is_member?:boolean},sender:string){
  if(String(result?.user?.id)!==sender)throw Error('Unknown Telegram member');
  if(result.status==='restricted' && typeof result.is_member==='boolean')return result.is_member;
  if(['left','kicked'].includes(result.status))return false;
  if(['member','administrator','creator'].includes(result.status))return true;
  throw Error('Unknown Telegram status');
}

// Keep identity and the debit ledger even when a network is unavailable.
export async function verifySubscriptions(r:Rewards,owner:string,
  get:(key:string)=>Promise<string|null|undefined>,
  follows:(network:Network,sender:string)=>Promise<boolean>){
  const pending:Network[]=[];
  let changed=false;
  await Promise.all(networks.map(async network=>{
    const sender=r.linked?.[network];
    let valid=false;
    if(sender&&/^\d+$/.test(sender)){
      try{
        valid=await get('owner-'+network+'-'+sender)===owner && await follows(network,sender)===true;
      }catch{pending.push(network)}
    }
    if(!!r[network]!==valid){r[network]=valid;changed=true}
  }));
  return {changed,pending};
}
