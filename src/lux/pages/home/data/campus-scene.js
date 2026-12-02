/**
 * Campus 360 — isometric scene builder.
 *
 * Pure geometry: converts the building model from campus-store.js into
 * pre-projected SVG polygons (painter's-algorithm order). Runs identically on
 * server and client — no DOM access.
 */
import {BUILDING, ROOMS} from './campus-store.js';

const S = 20; // px per plan unit
const C = Math.cos(Math.PI / 6);
const OX = BUILDING.depth * C * S + 40;
const OY = 96;

export const SCENE_WIDTH = Math.ceil(OX + BUILDING.width * C * S + 40);
export const SCENE_HEIGHT = Math.ceil(OY + (BUILDING.width + BUILDING.depth) * 0.5 * S + 40);

/** Projects plan coordinates (x, y, z) to scene pixels. */
export function project(x, y, z = 0) {
  return [OX + (x - y) * C * S, OY + (x + y) * 0.5 * S - z * S];
}

const r1 = n => Math.round(n * 10) / 10;
const pts = list => list.map(([x, y, z]) => project(x, y, z).map(r1).join(',')).join(' ');

function shade(hex, f) {
  const n = parseInt(hex.slice(1), 16);
  const ch = s => Math.max(0, Math.min(255, Math.round(((n >> s) & 255) * f)));
  return `rgb(${ch(16)},${ch(8)},${ch(0)})`;
}

/** Axis-aligned box → three visible faces (top, +y "left", +x "right"). */
function box(x, y, z, w, d, h, color, faces = {}) {
  const t = z + h;
  const edge = faces.edge ?? shade(color, 0.78);
  return [
    {
      points: pts([[x, y + d, t], [x + w, y + d, t], [x + w, y + d, z], [x, y + d, z]]),
      fill: faces.left ?? shade(color, 0.9),
      stroke: edge
    },
    {
      points: pts([[x + w, y, t], [x + w, y + d, t], [x + w, y + d, z], [x + w, y, z]]),
      fill: faces.right ?? shade(color, 0.8),
      stroke: edge
    },
    {
      points: pts([[x, y, t], [x + w, y, t], [x + w, y + d, t], [x, y + d, t]]),
      fill: faces.top ?? color,
      stroke: edge
    }
  ];
}

const quadY = (xa, xb, yf, z0, z1, fill) => ({
  points: pts([[xa, yf, z1], [xb, yf, z1], [xb, yf, z0], [xa, yf, z0]]),
  fill
});
const quadX = (xf, ya, yb, z0, z1, fill) => ({
  points: pts([[xf, ya, z1], [xf, yb, z1], [xf, yb, z0], [xf, ya, z0]]),
  fill
});
const dot = (x, y, z, fill, r = 1.3) => {
  const [cx, cy] = project(x, y, z);
  return {circle: true, cx: r1(cx), cy: r1(cy), r, fill};
};

// ── Palette ───────────────────────────────────────────────────────────────
const WOOD = '#cfbc9f';
const WOOD_DARK = '#a98f6e';
const SEAT = '#7b8796';
const WALL = '#f3f1ec';
const WALL_FACES = {top: '#fdfcfa', left: '#e9e6df', right: '#dcd8d0'};
const METAL = '#b9bec5';
const RACK = '#3f4651';
const SCREEN = '#6f93b8';
const WHITE = '#f7f7f5';
const BOOKS = ['#8d6e63', '#5c7a99', '#a39470', '#7a9a7e', '#a6705f', '#6b6f8f', '#c2a878'];

const WALL_T = 0.3;
const H_BACK = 3.2;
const H_INNER = 1.4;
const H_FRONT = 0.45;

const item = (key, polys) => ({key, polys});

// ── Furniture generators ─────────────────────────────────────────────────
function deskWithMonitor(x, y, {w = 2, d = 0.9, monitor = true} = {}) {
  const polys = box(x, y, 0, w, d, 0.75, WOOD);
  if (monitor) {
    polys.push(...box(x + w / 2 - 0.35, y + 0.12, 0.75, 0.7, 0.1, 0.48, '#4a515c', {left: SCREEN}));
  }
  return item(x + w / 2 + y + d / 2, polys);
}

/** Chair with its backrest on the far (+y) side, facing -y. */
function chair(x, y, z = 0, backFront = true) {
  const by = backFront ? y + 0.4 : y;
  return item(x + 0.31 + y + 0.3, [
    ...box(x, y, z, 0.62, 0.5, 0.42, SEAT),
    ...box(x, by, z + 0.42, 0.62, 0.1, 0.42, SEAT)
  ]);
}

function bookshelf(x, y, w, d, h) {
  const polys = box(x, y, 0, w, d, h, WOOD_DARK);
  const levels = 4;
  let seed = Math.round(x * 7 + y * 13);
  for (let j = 0; j < levels; j++) {
    const z0 = 0.12 + (j * (h - 0.2)) / levels;
    const z1 = z0 + ((h - 0.2) / levels) * 0.78;
    let xa = x + 0.08;
    while (xa < x + w - 0.12) {
      seed = (seed * 9301 + 49297) % 233280;
      const bw = 0.12 + (seed / 233280) * 0.22;
      const xb = Math.min(xa + bw, x + w - 0.08);
      polys.push(quadY(xa, xb, y + d, z0, z1 - (seed % 3) * 0.04, BOOKS[seed % BOOKS.length]));
      xa = xb + 0.02;
    }
  }
  return item(x + w / 2 + y + d / 2, polys);
}

function rack(x, y, ledColor) {
  const w = 1.3;
  const d = 1.0;
  const h = 2.7;
  const polys = box(x, y, 0, w, d, h, RACK, {top: '#59616d', edge: '#2b3038'});
  for (let k = 0; k < 7; k++) {
    const z = 0.35 + k * 0.32;
    polys.push(quadX(x + w, y + 0.12, y + d - 0.12, z, z + 0.2, '#4c5461'));
    polys.push(dot(x + w, y + d - 0.22, z + 0.1, k % 3 === 0 ? ledColor : '#5fd08a', 1.1));
  }
  return item(x + w / 2 + y + d / 2, polys);
}

function ceilingDevice(x, y, z, w, d, h, color, topRod = 3.5) {
  const polys = [
    ...box(x + w / 2 - 0.04, y + d / 2 - 0.04, z + h, 0.08, 0.08, topRod - (z + h), METAL),
    ...box(x, y, z, w, d, h, color)
  ];
  return item(100 + x + y, polys); // always drawn last within its room
}

function printer(x, y) {
  return item(x + 0.5 + y + 0.4, [
    ...box(x, y, 0, 1.0, 0.8, 0.95, '#d9dcdf', {top: '#eceef0'}),
    ...box(x + 0.15, y + 0.1, 0.95, 0.7, 0.55, 0.12, '#bfc4ca'),
    quadY(x + 0.2, x + 0.8, y + 0.8, 0.45, 0.6, '#9aa1a9')
  ]);
}

function kiosk(x, y) {
  return item(x + 0.35 + y + 0.3, [
    ...box(x + 0.15, y + 0.15, 0, 0.4, 0.3, 0.75, '#6b7380'),
    ...box(x, y, 0.75, 0.7, 0.6, 0.55, '#4a515c', {left: SCREEN})
  ]);
}

function plant(x, y) {
  return item(x + y + 0.6, [
    ...box(x, y, 0, 0.6, 0.6, 0.5, '#9b8f80'),
    ...box(x - 0.15, y - 0.15, 0.5, 0.9, 0.9, 0.75, '#7f9f76')
  ]);
}

// ── Rooms ────────────────────────────────────────────────────────────────
function lectureFurniture() {
  const items = [
    item(2, box(0.6, 0.6, 0, 12.8, 2.2, 0.25, '#bfae94')),
    item(1, box(3.8, WALL_T + 0.02, 0.9, 6.4, 0.1, 2.0, WHITE, {left: '#ffffff'})),
    item(13, box(11, 1.3, 0.25, 0.8, 0.6, 1.1, WOOD_DARK)),
    item(14, [
      ...box(12.3, 0.7, 0.25, 1.0, 0.7, 1.3, RACK, {top: '#59616d', edge: '#2b3038'}),
      dot(13.3, 0.95, 1.2, '#5fd08a', 1.1),
      dot(13.3, 1.15, 1.2, '#5fd08a', 1.1)
    ]),
    item(3, [
      ...box(1.0, 0.7, 0.25, 1.0, 0.7, 1.2, RACK, {top: '#59616d', edge: '#2b3038'}),
      dot(2.0, 0.95, 1.1, '#5fd08a', 1.1)
    ])
  ];
  for (let r = 0; r < 4; r++) {
    const y = 3.8 + r * 1.65;
    const tier = r * 0.12;
    items.push(item(7 + y - 0.1, box(0.8, y - 0.2, 0, 12.4, 1.55, 0.02 + tier, '#ddd5c7')));
    items.push(item(7 + y + 0.25, box(1.2, y, tier, 11.6, 0.5, 0.72, WOOD)));
    for (let c = 0; c < 8; c++) {
      const x = 1.5 + c * 1.42;
      items.push(chair(x, y + 0.72, tier));
    }
  }
  items.push(ceilingDevice(6.6, 4.2, 2.75, 0.9, 0.7, 0.3, '#e6e6e2'));
  items.push(item(23, [
    ...box(12.9, 9.55, 0, 0.1, 0.1, 1.7, METAL),
    ...box(12.7, 9.4, 1.7, 0.5, 0.4, 0.3, '#2f343c')
  ]));
  return items;
}

function classroomFurniture(x0) {
  const items = [
    item(x0 + 15, box(x0 + 2.5, 15 + WALL_T / 2 + 0.02, 0.7, 5, 0.08, 0.85, '#2f343c', {left: '#3d5a78'})),
    item(x0 + 18, [
      ...box(x0 + 1, 16.4, 0, 2.2, 0.9, 0.75, WOOD_DARK),
      ...box(x0 + 1.75, 16.5, 0.75, 0.7, 0.1, 0.48, '#4a515c', {left: SCREEN})
    ])
  ];
  for (let r = 0; r < 3; r++) {
    for (let c = 0; c < 3; c++) {
      const x = x0 + 1.3 + c * 2.9;
      const y = 18.6 + r * 2.3;
      items.push(deskWithMonitor(x, y, {w: 1.9, d: 0.8, monitor: false}));
      items.push(chair(x + 0.65, y + 0.95));
    }
  }
  items.push(ceilingDevice(x0 + 3.1, 22.1, 2.95, 0.8, 0.8, 0.14, '#fafafa', 3.4));
  return items;
}

function labFurniture() {
  const items = [
    item(15.6, [
      ...box(14.5, 0.55, 0, 1.4, 1.0, 2.2, '#8c939c'),
      ...box(14.6, 1.55, 1.3, 1.2, 0.06, 0.26, '#2f343c'),
      dot(15.0, 1.61, 1.43, '#e5484d', 1.2),
      dot(15.25, 1.61, 1.43, '#e5484d', 1.2)
    ])
  ];
  for (let r = 0; r < 3; r++) {
    for (let c = 0; c < 4; c++) {
      const x = 16.6 + c * 2.35;
      const y = 2.6 + r * 2.6;
      items.push(deskWithMonitor(x, y, {w: 1.9, d: 0.85}));
      items.push(chair(x + 0.65, y + 1.0));
    }
  }
  items.push(printer(24.6, 9.4));
  items.push(ceilingDevice(19.6, 8.6, 2.95, 0.8, 0.8, 0.14, '#fafafa', 3.4));
  return items;
}

function serverFurniture() {
  const items = [];
  const floorLines = [];
  for (let gx = 26.5; gx < 32; gx += 1) floorLines.push({line: true, a: project(gx, 0.3, 0), b: project(gx, 11, 0)});
  for (let gy = 1; gy < 11; gy += 1) floorLines.push({line: true, a: project(26.15, gy, 0), b: project(32, gy, 0)});
  items.push(item(-1, floorLines));
  for (let k = 0; k < 5; k++) {
    items.push(rack(27, 0.6 + k * 1.15, k === 1 ? '#f0a020' : '#5fd08a'));
    items.push(rack(29.9, 0.6 + k * 1.15, '#5fd08a'));
  }
  items.push(item(26.6 + 9.4 + 2, box(26.6, 8.6, 0, 2.2, 1.6, 2.3, '#d7dade')));
  items.push(item(31 + 9.4, box(30.2, 8.8, 0, 1.4, 1.4, 1.2, METAL)));
  return items;
}

function supportFurniture() {
  return [
    item(33.4 + 3.7, deskWithMonitor(33.4, 3.2, {w: 2.2, d: 1.0}).polys),
    item(37.3 + 3.7, deskWithMonitor(36.8, 3.2, {w: 2.2, d: 1.0}).polys),
    chair(34.2, 4.5),
    chair(37.6, 4.5),
    bookshelf(38.5, 0.45, 1.1, 0.6, 1.9),
    item(39 + 7, [
      ...box(38.6, 6.2, 0, 1.0, 1.4, 1.6, RACK, {top: '#59616d', edge: '#2b3038'}),
      dot(38.6, 7.3, 1.2, '#5fd08a', 1.1),
      dot(38.6, 7.3, 0.9, '#5fd08a', 1.1)
    ]),
    item(36 + 8.9, [
      ...box(33, 8.5, 0, 6, 0.8, 1.05, '#e7e3da', {top: '#f7f5f0'}),
      ...box(36.2, 8.55, 1.05, 0.7, 0.1, 0.45, '#4a515c', {left: SCREEN})
    ])
  ];
}

function libraryFurniture() {
  const items = [];
  for (let k = 0; k < 4; k++) items.push(bookshelf(20.8 + k * 2.7, 15.25, 2.3, 0.6, 1.3));
  items.push(bookshelf(21.2, 18.0, 4.0, 0.7, 1.25));
  items.push(bookshelf(26.8, 18.0, 4.0, 0.7, 1.25));
  for (const tx of [21.4, 26.6]) {
    items.push(item(tx + 1.5 + 22.2, box(tx, 21.5, 0, 3, 1.4, 0.75, WOOD)));
    for (const cx of [tx + 0.4, tx + 1.9]) {
      items.push(chair(cx, 23.05));
      items.push(chair(cx, 20.6, 0, false));
    }
  }
  items.push(plant(30.8, 24.6));
  items.push(kiosk(30.6, 19.6));
  items.push(printer(21.0, 24.6));
  return items;
}

function receptionFurniture() {
  return [
    item(33, [
      ...box(32.4, 15.4, 0, 1.0, 0.7, 1.2, '#8c939c'),
      dot(32.75, 16.1, 0.95, '#5fd08a', 1.2),
      dot(33.05, 16.1, 0.95, '#5fd08a', 1.2)
    ]),
    item(35.2 + 19.5, box(33.6, 19, 0, 3.4, 0.9, 1.1, '#e7e3da', {top: '#f7f5f0'})),
    item(36.6 + 20.9, box(36.1, 19.9, 0, 0.9, 2.0, 1.1, '#e7e3da', {top: '#f7f5f0'})),
    item(35.2 + 19.3, box(35, 19.1, 1.1, 0.7, 0.1, 0.42, '#4a515c', {left: SCREEN})),
    item(34.4 + 23.9, [
      ...box(33.1, 23.4, 0, 2.6, 0.9, 0.42, '#9aa6b2'),
      ...box(33.1, 23.4, 0.42, 2.6, 0.22, 0.42, '#9aa6b2')
    ]),
    item(37.7 + 24, box(37.2, 23.6, 0, 1.0, 0.8, 0.4, WOOD)),
    plant(38.7, 16.0),
    printer(34.2, 16.4),
    kiosk(38.3, 22.0)
  ];
}

function corridorFurniture() {
  return [
    plant(0.8, 12.2),
    item(9 + 14, box(8, 13.9, 0, 2.2, 0.6, 0.45, WOOD)),
    plant(30.5, 12.2)
  ];
}

// ── Walls ────────────────────────────────────────────────────────────────
function wallX(y, from, to, h, doors = []) {
  const out = [];
  let a = from;
  for (const [d0, d1] of [...doors, [to, to]]) {
    if (d0 > a) out.push(...box(a, y - WALL_T / 2, 0, d0 - a, WALL_T, h, WALL, WALL_FACES));
    a = d1;
  }
  return out;
}

function wallY(x, from, to, h, doors = []) {
  const out = [];
  let a = from;
  for (const [d0, d1] of [...doors, [to, to]]) {
    if (d0 > a) out.push(...box(x - WALL_T / 2, a, 0, WALL_T, d0 - a, h, WALL, WALL_FACES));
    a = d1;
  }
  return out;
}

function windowsOnBackWall() {
  const out = [];
  for (const [a, b] of [[15.5, 18.5], [20, 23], [33, 36]]) {
    out.push(quadY(a, b, WALL_T, 1.3, 2.7, '#cfdde8'));
  }
  for (const [a, b] of [[16.5, 19.5], [21.5, 24.5]]) {
    out.push(quadX(WALL_T, a, b, 1.3, 2.7, '#cfdde8'));
  }
  return out;
}

/** Interior walls drawn by each room before its furniture (its min-x / min-y edges). */
const ROOM_WALLS = {
  lecture: () => [],
  lab: () => wallY(14, 0, 11, H_INNER),
  server: () => wallY(26, 0, 11, H_INNER),
  support: () => wallY(32, 0, 11, H_INNER),
  corridor: () => wallX(11, 0, 40, H_INNER, [[11.4, 13], [19, 20.6], [28.7, 29.9], [34, 35.6]]),
  classA: () => wallX(15, 0, 10, H_INNER, [[7, 8.6]]),
  classB: () => [...wallY(10, 15, 26, H_INNER), ...wallX(15, 10, 20, H_INNER, [[17, 18.6]])],
  library: () => [...wallY(20, 15, 26, H_INNER), ...wallX(15, 20, 32, H_INNER, [[31.2, 32]])],
  reception: () => [...wallY(32, 15, 26, H_INNER), ...wallX(15, 32, 40, H_INNER, [[33.6, 38.8]])]
};

const ROOM_FURNITURE = {
  lecture: lectureFurniture,
  lab: labFurniture,
  server: serverFurniture,
  support: supportFurniture,
  corridor: corridorFurniture,
  classA: () => classroomFurniture(0),
  classB: () => classroomFurniture(10),
  library: libraryFurniture,
  reception: receptionFurniture
};

function sortedPolys(items) {
  return items.sort((a, b) => a.key - b.key).flatMap(i => i.polys);
}

function roomFloor(room) {
  const {x, y, w, d} = room;
  return {
    id: room.id,
    points: pts([[x, y, 0], [x + w, y, 0], [x + w, y + d, 0], [x, y + d, 0]]),
    fill: room.floor
  };
}

/** Floor-level bounding box of a room in scene pixels (includes some height). */
export function roomBounds(room, height = 2.6) {
  const corners = [];
  for (const [px, py] of [[room.x, room.y], [room.x + room.w, room.y], [room.x + room.w, room.y + room.d], [room.x, room.y + room.d]]) {
    corners.push(project(px, py, 0), project(px, py, height));
  }
  const xs = corners.map(c => c[0]);
  const ys = corners.map(c => c[1]);
  const minX = Math.min(...xs);
  const minY = Math.min(...ys);
  return {x: minX, y: minY, w: Math.max(...xs) - minX, h: Math.max(...ys) - minY};
}

/** Builds the full scene once. */
export function buildScene() {
  const {width: W, depth: D} = BUILDING;
  const slab = box(-0.5, -0.5, -0.7, W + 1, D + 1, 0.7, '#d8d4cc', {top: '#e4e0d8'});
  const floors = ROOMS.map(roomFloor);

  const back = [
    ...box(0, 0, 0, W, WALL_T, H_BACK, WALL, WALL_FACES),
    ...box(0, 0, 0, WALL_T, D, H_BACK, WALL, WALL_FACES),
    ...windowsOnBackWall()
  ];

  const order = ['lecture', 'lab', 'server', 'support', 'corridor', 'classA', 'classB', 'library', 'reception'];
  const rooms = order.map(id => ({
    id,
    polys: [...ROOM_WALLS[id](), ...sortedPolys(ROOM_FURNITURE[id]())]
  }));

  const front = [
    ...box(W - WALL_T, 0, 0, WALL_T, D, H_FRONT, WALL, WALL_FACES),
    ...wallX(D - WALL_T / 2, 0, W - WALL_T, H_FRONT, [[34.2, 37.2]]),
    // entrance mat
    {points: pts([[34.2, D, 0.01], [37.2, D, 0.01], [37.2, D + 0.9, 0.01], [34.2, D + 0.9, 0.01]]), fill: '#c9c4ba'}
  ];

  return {slab, floors, back, rooms, front};
}

export {OX, OY, S};
