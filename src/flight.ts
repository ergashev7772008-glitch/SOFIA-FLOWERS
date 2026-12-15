export function flight(seed:number) {
  let y=190, speed=0, frame=0, score=0, over=false, distance=0;
  let last=190, index=0;
  function flower(x:number){
    seed=(Math.imul(seed,1664525)+1013904223)>>>0;
    const tier=Math.min(4,Math.floor(index++/5));
    const delta=42+seed%32;
    const direction=last>230?-1:last<150?1:((seed>>>16)&1)?1:-1;
    last+=direction*delta;
    return {x,base:last,center:last,half:49-tier*2,phase:seed%360,drift:tier*3,passed:false};
  }
  const gates=[flower(292),flower(478),flower(664)];
  const level=()=>Math.min(5,1+Math.floor(score/5));
  return {
    get state(){return {y,speed,frame,score,over,gates,distance,level:level()};},
    step(tap:boolean){
      if(over)return;
      frame++;
      if(tap)speed=-5.25;
      speed=Math.min(8.4,speed+.34);
      y+=speed;
      over=y<9||y>371;
      const dx=2.85+.21*(level()-1);
      distance+=dx;
      for(const gate of gates){
        gate.x-=dx;
        gate.center=gate.base+gate.drift*Math.sin((frame+gate.phase)*.037);
        // Circle against the two rounded flower columns.
        const a=Math.max(0,Math.abs(gate.x-66)-16);
        const b=Math.max(0,gate.half-Math.abs(y-gate.center));
        if(a*a+b*b<=81)over=true;
        if(!over&&!gate.passed&&gate.x<41){
          gate.passed=true;
          score++;
        }
      }
      if(gates[0].x < -25){
        gates.shift();
        gates.push(flower(gates[1].x+186));
      }
      if(score>=25)over=true;
    }
  };
}

export function replay(seed: number, frames: number, taps: number[], elapsed: number) {
  if (!Number.isInteger(frames) || frames < 1 || frames > 10200 ||
      frames > elapsed * .06 + 6 || !Array.isArray(taps) || taps.length > frames ||
      taps.some(t => !Number.isInteger(t) || t < 0 || t >= frames)) return null;
  const game = flight(seed), input = new Set(taps);
  for (let i = 0; i < frames; i++) game.step(input.has(i));
  return game.state.score;
}
