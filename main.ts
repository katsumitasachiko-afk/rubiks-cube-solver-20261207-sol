// Axis Orchard II: deterministic six-view search with complementary traversals.
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { decode, replay, solved, moveName, inverse, invertMoves, rotations, rotated, initialize, simplify } from './cube.ts';
import { twoPhaseNative as twoPhase } from './native.ts';
export { decode, turn, replay, solved } from './cube.ts';

export function solve(root) {
  if (solved(root)) return [];
  let answer = twoPhase(root, 31, 3000000, true, 12).moves;
  if (!answer) answer = twoPhase(root, 31, 30000000, true, 12).moves;
  if (!answer) throw new Error('Initial solution budget exhausted');
  const views = [];
  function accept(moves, rotation, side) {
    const sequence = side ? invertMoves(moves) : moves;
    const mapped = sequence.map(m => rotation.back[(m / 3) | 0] * 3 + m % 3);
    if (mapped.length < answer.length) answer = mapped;
  }
  for (const rotation of rotations) {
    const view = rotated(root, rotation);
    for (let side = 0; side < 2; side++) {
      const cube = side ? inverse(view) : view;
      views.push({ cube, rotation, side });
    }
  }
  for (const order of [0, 1, 2]) {
    const scale = order === 2 ? 0.5 : 1;
    for (const { cube, rotation, side } of views) {
      if (answer.length <= 14) break;
      const improved = twoPhase(cube, answer.length, 1000000 * scale, false, 18, order).moves;
      if (improved) accept(improved, rotation, side);
    }
    for (const { cube, rotation, side } of views) {
      for (const m of [3, 5, 6, 8, 12, 14, 15, 17]) {
        if (answer.length <= 14) break;
        // Solving P^-1 C produces S, so C S P is the identity.
        const shifted = inverse(replay(inverse(cube), invertMoves([m])));
        const found = twoPhase(shifted, answer.length + 1, 200000 * scale, false, 18, order).moves;
        if (found) accept(simplify(found.concat(m)), rotation, side);
      }
    }
  }
  if (!solved(replay(root, answer))) throw new Error('Internal solution replay failed');
  return answer;
}

function main() {
  process.umask(0o022);
  const input = process.env.MAKEFUN_INPUT_DIR ?? '/input';
  const output = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';
  initialize();
  for (const id of readdirSync(input, { withFileTypes: true }).filter(d => d.isDirectory() && /^i\d{3}$/.test(d.name)).map(d => d.name).sort()) {
    const moves = solve(decode(readFileSync(join(input, id, 'cube.txt'), 'utf8')));
    mkdirSync(join(output, id), { recursive: true, mode: 0o755 });
    writeFileSync(join(output, id, 'solution.txt'), moves.map(moveName).join(' ') + '\n', { mode: 0o644 });
  }
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) main();
