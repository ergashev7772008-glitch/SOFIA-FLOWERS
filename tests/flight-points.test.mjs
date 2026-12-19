import assert from 'node:assert/strict';
import {award,flightPoints,period} from '../src/rewards.ts';
for (const [score,expected] of [[0,0],[3,0],[4,1000],[7,1000],[8,2000],[99,24000],[100,25000],[120,25000]]) {
  assert.equal(flightPoints(score),expected);
}
const r={game:15};
award(r,3,1);
award(r,4,2);
award(r,100,3);
assert.equal(r.game,1015);
award(r,100,period+2);
assert.equal(r.game,26015);
console.log('Flight rewards passed');
