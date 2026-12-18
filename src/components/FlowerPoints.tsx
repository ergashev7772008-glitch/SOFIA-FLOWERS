import {Gift} from 'lucide-react';
import {tr} from '../locale';
import {earnedPoints} from '../rewards';

export function pointsLabel(amount:number){
  return '+'+earnedPoints(amount).toLocaleString('ru-RU')+' '+tr('ball');
}
export function FlowerPoints({amount}:{amount:number}){
  return <span className="sf-earn"><Gift size={16} aria-hidden="true"/>{pointsLabel(amount)}</span>
}
