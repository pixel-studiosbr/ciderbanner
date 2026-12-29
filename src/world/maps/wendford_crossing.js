// Vau do Wend. Each character is one tactical cell, north at the top.
// The market and orchard face a river island. The two side paths cross
// upstream and downstream, at different distances from the two companies.
const ground = [
  'vvkkkkkkkddkkkkkkkvv',
  'vkkkkkkkkddkkkkkkkkv',
  'kkkggggssddssggggkkv',
  'kkgggggssssssggggkkv',
  'kgggggssssssssggggkv',
  'kggdggssssssssggdggv',
  'gggddddssssssddddggv',
  'gggdgggggssgggggdggv',
  'gggdgggwwwwwwgggdggv',
  'wwwwwwwwwwwwwwggdggv',
  'wwwwwwwggssggwwgdggr',
  'wwwwwwwgssssgwwwwwww',
  'gggdggwwgssgwwwwwwww',
  'gggdgggwwwwwwwggdggr',
  'kggdggggwwwwwgggdggv',
  'kggddggggssggggddggv',
  'kkggddddddddddddggkv',
  'vkkggggggddggggggkkv',
  'vvkkgggggddgggggkkvv',
  'vvvvvvvvvvvvvvvvvvvv',
];
const W = 20, D = 20;
const T = ground.map(row => [...row]);
const H = T.map((row, z) => row.map((surface, x) => {
  if (surface === 'v' || surface === 'w') return 0;
  if (z >= 10 && z <= 12 && x >= 7 && x <= 12) return 2;
  if (z <= 1) return 10;
  if (z <= 3) return 8;
  if (z <= 5) return 6;
  if (z <= 10) {
    if (x <= 5) return z <= 7 ? 4 : 2;
    if (x >= 14) return z <= 8 ? 6 : z === 9 ? 4 : 2;
    return z === 6 ? 4 : 2;
  }
  if (x <= 5) return z <= 12 ? 2 : z === 13 ? 4 : 6;
  if (z <= 15) return 2;
  return 4;
}));

export const PROPS = [];
export const DECKS = [];
function crossing(x, z, len, w, style) {
  PROPS.push({ type: 'deck', x, z, len, w, dir: 'z', h: 0, style });
  for (let row = z; row < z + len; row++) {
    for (let col = x; col < x + w; col++) {
      if (T[row][col] !== 'w') throw Error('Bridge outside the Wend');
      DECKS.push([col, row]);
    }
  }
}
crossing(3, 9, 3, 1, 'wood');
crossing(9, 8, 2, 2, 'stone');
crossing(9, 13, 2, 2, 'stone');
crossing(16, 11, 2, 1, 'wood');

// Keep the middle of the plaza clear for the ambush. Both stairways are
// two tiles wide so the front line can change places during the crossing.
for (const x of [9, 10]) {
  for (const z of [6, 7]) PROPS.push({ type: 'stairs', x, z, dir: 'n' });
  PROPS.push({ type: 'stairs', x, z: 15, dir: 's' });
}
PROPS.push(
  { type: 'house', x: 4, z: 2, w: 3, d: 2, rot: 2, storeys: 1, style: 'timber', roof: 'tile', chimney: 'left' },
  { type: 'house', x: 12, z: 2, w: 3, d: 2, rot: 2, storeys: 2, style: 'stone', roof: 'slate', chimney: 'right' },
  { type: 'house', x: 2, z: 4, w: 2, d: 2, rot: 1, storeys: 1, style: 'timber', roof: 'thatch' },
  { type: 'tower', x: 16, z: 2, w: 2, d: 2, th: 3.7 },
  { type: 'house', x: 14, z: 4, w: 2, d: 2, rot: 3, storeys: 1, style: 'timber', roof: 'tile' },
  { type: 'ruin', x: 1, z: 14, len: 2, dir: 'z', th: 1.45 },
  { type: 'ruin', x: 2, z: 15, len: 2, dir: 'x', th: .85 },
  { type: 'stall', x: 6.5, z: 4.5, rot: 1 },
  { type: 'stall', x: 12.5, z: 4.5, rot: 3 },
  { type: 'cart', x: 3.5, z: 17.5, rot: 0 },
  { type: 'gate', x: 9.5, z: 1.5, rot: 0 },
  { type: 'fence', x: 15, z: 7, len: 1, dir: 'x' },
  { type: 'fence', x: 17, z: 7, len: 2, dir: 'x' },
  { type: 'fence', x: 12, z: 18, len: 1, dir: 'z' },
);

function place(type, points) {
  for (const [x, z] of points) PROPS.push({ type, x: x + .5, z: z + .5 });
}
place('well', [[7, 5]]);
place('lamp', [[8, 7], [11, 7], [8, 15], [11, 15]]);
place('crate', [[5, 4], [14, 17]]);
place('barrel', [[11, 3], [14, 15]]);
place('woodpile', [[16, 18]]);
place('hay', [[14, 18]]);
place('signpost', [[6, 7], [11, 16]]);
place('grave', [[2, 14], [3, 14]]);
place('pine', [[4, 0], [7, 0], [13, 0], [18, 2], [1, 6], [1, 16]]);
place('oak', [[1, 3], [5, 7], [17, 5], [18, 8], [7, 10], [1, 12], [17, 14], [4, 18], [15, 18]]);
place('rock', [[3, 2], [0, 7], [13, 8], [6, 14], [19, 10], [19, 13]]);
place('rock_small', [[2, 8], [12, 11], [15, 14], [17, 16]]);
place('bush', [[6, 1], [11, 1], [4, 7], [1, 8], [14, 9], [18, 10], [8, 10], [11, 12], [4, 12], [17, 15], [7, 18]]);
place('flowers', [[1, 4], [5, 5], [13, 7], [15, 8], [17, 9], [7, 11], [11, 10], [2, 12], [4, 14], [7, 15], [13, 15], [16, 17], [8, 18]]);

export const SPAWNS = {
  A: [[9, 16], [5, 16], [7, 16], [9, 18], [12, 16]],
  B: [[9, 5], [8, 3], [10, 3], [7, 6], [11, 6]],
};
export const waterPerColumn = () => T[0].map((_, x) => T.filter(row => row[x] === 'w').length);
export const WENDFORD = { name: 'Travessia de Wendford', w: W, d: D, H, T };
