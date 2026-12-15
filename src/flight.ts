export function flight(seed: number) {
  let y = 190, speed = 0, frame = 0, score = 0, over = false;
  function flower(x: number) {
    seed = (Math.imul(seed,1664525) + 1013904223) >>> 0;
    return {x, center: 115 + seed % 151};
  }
  let gates = [flower(300), flower(500)];
  return {
    get state() { return {y, frame, score, over, gates}; },
    step(tap: boolean) {
      if (over) return;
      frame++;
      if (tap) speed = -4.4;
      speed += .25;
      y += speed;
      over = y < 10 || y > 370;
      for (const gate of gates) {
        gate.x -= 2.6;
        if (Math.abs(gate.x - 66) <= 26 && Math.abs(y - gate.center) > 45) over = true;
        if (!over && gate.x < 40 && gate.x + 2.6 >= 40) score++;
      }
      if (gates[0].x < -20) gates = [gates[1], flower(gates[1].x + 200)];
      if (score >= 25) over = true;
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
