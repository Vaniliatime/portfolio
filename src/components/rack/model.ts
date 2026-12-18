import * as T from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { rack } from "@/content/rack";

type Point = [number, number, number];
type Hole = [number, number, number, number, number];

function rectangle(x: number, y: number, w: number, h: number, r: number) {
  const shape = new T.Shape();
  const l = x - w / 2, b = y - h / 2, t = b + h, right = l + w;
  shape.moveTo(l + r, b);
  shape.lineTo(right - r, b);
  shape.quadraticCurveTo(right, b, right, b + r);
  shape.lineTo(right, t - r);
  shape.quadraticCurveTo(right, t, right - r, t);
  shape.lineTo(l + r, t);
  shape.quadraticCurveTo(l, t, l, t - r);
  shape.lineTo(l, b + r);
  shape.quadraticCurveTo(l, b, l + r, b);
  return shape;
}

function extrude(shape: T.Shape, depth: number, bevel = 0.5, curveSegments = 4) {
  return new T.ExtrudeGeometry(shape, {
    depth, curveSegments, bevelEnabled: bevel > 0,
    bevelSegments: 2, bevelSize: bevel, bevelThickness: bevel,
  }).translate(0, 0, -depth / 2);
}

// The roof and removable panels share the same through-cut hexagonal grid.
function grille(width: number, height: number, roof = false) {
  const shape = rectangle(0, 0, width, height, 5);
  for (let row = -20; row <= 20; row++) {
    for (let col = -12; col <= 12; col++) {
      const x = (col + (row & 1) / 2) * 11;
      const y = row * 11 * Math.sqrt(3) / 2;
      if (Math.abs(x) > width / 2 - 9 || Math.abs(y) > height / 2 - 9) continue;
      if (roof && Math.abs(x) < 23 && Math.abs(y + 91) < 15) continue;
      const hole = new T.Path();
      for (let i = 0; i < 6; i++) {
        const a = i * Math.PI / 3;
        const u = x + 5.1 * Math.sin(a), v = y + 5.1 * Math.cos(a);
        if (i === 0) hole.moveTo(u, v);
        else hole.lineTo(u, v);
      }
      hole.closePath();
      shape.holes.push(hole);
    }
  }
  if (roof) shape.holes.push(rectangle(0, -91, 33, 17, 3));
  return extrude(shape, 3, 0);
}

// Approximate dimensions from the photos. Y is height, +Z faces the viewer.
export function makeRack() {
  const body = new T.Group(), sides = new T.Group();
  const plastic = (color: string) => new T.MeshStandardMaterial({ color, roughness: 0.62 });
  const violet = plastic("#b39ade"), white = plastic("#f5f2ee");
  const black = plastic("#17171f"), rubber = plastic("#101015"), charcoal = plastic("#303039");
  const steel = new T.MeshStandardMaterial({ color: "#98999f", metalness: 0.38, roughness: 0.38 });
  const blue = plastic("#2373ab"), teal = plastic("#263a43");
  const green = new T.MeshBasicMaterial({ color: "#46ff81" });
  const batches = new Map<T.Material, T.BufferGeometry[]>();
  function part(g: T.BufferGeometry, mat: T.Material, x: number, y: number, z: number) {
    if (!batches.has(mat)) batches.set(mat, []);
    batches.get(mat)!.push((g.index ? g.toNonIndexed() : g).translate(x, y, z));
  }
  function box(mat: T.Material, x: number, y: number, z: number, w: number, h: number, d: number, r = 0) {
    part(r ? new RoundedBoxGeometry(w, h, d, 1, r) : new T.BoxGeometry(w, h, d), mat, x, y, z);
  }
  function disc(mat: T.Material, x: number, y: number, z: number, r: number, depth = 1, n = 20) {
    part(new T.CylinderGeometry(r, r, depth, n).rotateX(Math.PI / 2), mat, x, y, z);
  }
  function cable(mat: T.Material, radius: number, ...points: Point[]) {
    const path = new T.CatmullRomCurve3(points.map(p => new T.Vector3(...p)));
    part(new T.TubeGeometry(path, points.length * 8, radius, 10), mat, 0, 0, 0);
  }
  function label(text: string, w: number, h: number, x: number, y: number, z: number, stencil = false) {
    const canvas = document.createElement("canvas");
    canvas.width = 1536;
    canvas.height = 256;
    const c = canvas.getContext("2d")!;
    c.font = "900 260px Arial";
    c.fillStyle = stencil ? "#fff9ec" : "#aaaab2";
    c.scale(1520 / c.measureText(text).width, 1.24);
    c.fillText(text, 4, 195);
    if (stencil) {
      let offset = 4;
      for (const char of text) {
        const advance = c.measureText(char).width;
        c.clearRect(offset + advance * 0.48, 0, 9, 210);
        offset += advance;
      }
    }
    const map = new T.CanvasTexture(canvas);
    map.colorSpace = T.SRGBColorSpace;
    map.anisotropy = 4;
    part(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ map, transparent: true }), x, y, z);
  }

  // Corner rails, fasteners, feet and lift handles.
  const panel = grille(224, 179);
  const rearPanel = grille(232, 179);
  const seam = plastic("#796398");
  function backing(x: number, z: number, width: number, depth: number) {
    const strip = new T.Mesh(new T.BoxGeometry(width, 10, depth), seam);
    strip.position.set(x, 190, z);
    sides.add(strip);
  }
  backing(0, -122, 232, 2);
  for (const y of [100, 280]) {
    const rear = new T.Mesh(rearPanel, violet);
    rear.position.set(0, y, -124);
    sides.add(rear);
  }
  for (const sign of [-1, 1]) {
    const x = 123 * sign;
    backing(126 * sign, 0, 2, 224);
    for (const y of [100, 280]) {
      const mesh = new T.Mesh(panel, violet);
      mesh.rotation.y = sign * Math.PI / 2;
      mesh.position.set(128 * sign, y, 0);
      sides.add(mesh);
    }
    for (const end of [-1, 1]) {
      box(white, x, 190, end * 119, 14, 364, 16, 2);
      box(rubber, x * 0.91, 2, end * 110, 22, 6, 22, 2);
      for (const y of [18, 33, 48, 198, 213, 228, 262, 277, 292, 333, 348, 363]) {
        disc(rubber, x, y, end * 127, 4.3, 2);
        disc(charcoal, x, y, end * 128, 2.4, 1, 6);
      }
    }
    for (const y of [10, 371]) box(violet, x, y, 0, 15, 14, 254, 2);
    const handle = new T.Shape();
    handle.moveTo(-124, 376);
    handle.lineTo(-53, 417);
    handle.lineTo(53, 417);
    handle.lineTo(124, 376);
    handle.closePath();
    const slot = new T.Path();
    slot.moveTo(-80, 383);
    slot.quadraticCurveTo(-91, 384, -80, 390);
    slot.lineTo(-48, 407);
    slot.lineTo(48, 407);
    slot.lineTo(80, 390);
    slot.quadraticCurveTo(91, 384, 80, 383);
    slot.closePath();
    handle.holes.push(slot);
    part(extrude(handle, 24, 1.2).rotateY(Math.PI / 2), violet, sign * 116, 0, 0);
    box(violet, sign * 116, 373, 0, 27, 9, 250, 2);
    box(violet, 0, 373, sign * 119, 210, 10, 16, 2);
    box(violet, 0, 10, sign * 119, 234, 10, 16, 2);
  }
  part(grille(208, 224, true).rotateX(-Math.PI / 2), violet, 0, 374, 0);
  for (let i = -2; i <= 2; i++) box(violet, i * 49, 11, 0, 15, 7, 226, 1);

  function face(low: number, high: number, holes: Hole[] = []) {
    const shape = rectangle(0, (high + low) / 2, 232, high - low, 3);
    for (const hole of holes) shape.holes.push(rectangle(...hole));
    part(extrude(shape, 5), violet, 0, 0, 128);
    for (const x of [-109, 109]) for (const y of [low + 6, high - 6]) {
      disc(black, x, y, 133, 4.25, 4);
      disc(rubber, x, y, 135.2, 2.4, 0.6, 6);
    }
  }
  // Each pair of beveled edges meets over a recessed, opaque violet lip.
  for (const y of [159, 198, 224, 309]) {
    box(seam, 0, y, 125, 232, 9, 2);
    box(seam, 0, y, 127.8, 231, 1.2, 3.8);
  }
  face(310, 377);
  face(225, 308, [[0, 257, 120, 53, 3]]);
  label(rack.plate.en, 196, 41, 0, 343, 131.2, true);
  const entryX = (i: number) => -55.5 + 15 * i;
  face(199, 223, Array.from({ length: 8 }, (_, i) => [entryX(i), 211, 13, 13, 1]));
  // Recessed cable comb screens the rear wiring through the unused openings.
  const comb = rectangle(0, 211, 124, 19, 2);
  for (let i = 0; i < 3; i++) comb.holes.push(rectangle(entryX(i), 211, 6, 6, 2.9));
  part(extrude(comb, 2, 0), rubber, 0, 0, 123);
  face(160, 197, [[0, 179, 146, 25, 1]]);
  face(13, 158, [[-7, 88, 146, 120, 6], [84, 119, 13, 42, 2],
    [84, 64, 10, 15, 2], [84, 44, 13, 12, 2]]);

  // Synology, four removable trays and the rear retaining bracket.
  box(black, 0, 87, 11, 199, 144, 222, 5);
  for (let i = 0; i < 4; i++) {
    const x = -49 + 28 * i;
    box(charcoal, x, 88, 123, 26, 113, 4, 1.8);
    box(black, x, 50, 125, 25, 30, 2, 1);
    disc(rubber, x, 62, 126, 3.5);
    box(steel, x, 62, 127, 2, 0.6, 1);
    box(green, 84, 133 - i * 9, 123, 4, 1.4, 1);
  }
  box(blue, 84, 64, 123, 3, 10, 1);
  disc(charcoal, 84, 44, 123, 5);
  box(white, 0, 20, -103, 210, 8, 8, 2);
  box(white, 0, 35, -103, 154, 38, 6, 3);
  for (const sign of [-1, 1]) {
    for (let j = 0; j < 4; j++) box(steel, sign * 38, 31 + j * 5, -106, 60, 2, 1);
    const x = sign * 47;
    disc(rubber, x, 106, -100, 42, 2);
    disc(charcoal, x, 106, -102, 12, 2);
    for (let i = 1; i <= 7; i++) {
      part(new T.TorusGeometry(i * 5.6, 0.85, 5, 40), charcoal, x, 106, -103);
    }
    for (let i = 0; i < 4; i++) {
      part(new T.BoxGeometry(2, 84, 2).rotateZ(i * Math.PI / 4), charcoal, x, 106, -104);
    }
  }

  // Switch with three occupied RJ45 sockets.
  box(violet, 0, 162, 77, 232, 5, 96, 1);
  box(teal, 0, 179, 73, 158, 28, 102, 2);
  label(rack.network.en, 138, 3, 0, 189, 124.3);
  disc(green, -66, 179, 125, 1.8);
  for (let i = 0; i < 8; i++) {
    const x = -48 + 15 * i;
    box(steel, x, 179, 125, 15, 13, 2);
    box(rubber, x, 179, 126, 13, 10, 1);
    for (let j = -3; j <= 3; j++) box(steel, x + j, 175, 127, 0.45, 1.4, 1);
    if (i >= 3) continue;
    box(white, x, 179, 134, 11, 9, 16, 1);
    for (let k = 0; k < 4; k++) disc(white, x, 179, 143 + 2 * k, 4.5, 1);
    box(green, x - 5, 184, 127, 2, 1, 1);
    const entry = entryX(i);
    cable(white, 2.5, [x,179,141], [x,179,153], [x - 1,183,164],
      [x - 3.75,195,169], [entry + 1,207,164], [entry,211,153],
      [entry,211,133], [entry,211,115], [entry,211,20], [entry,211,-10]);
  }

  // Mini PC with the diagonal light strip, USB, audio and cooling vents.
  box(violet, 0, 226, 47, 232, 6, 155, 2);
  box(black, 0, 257, 46, 135, 55, 152, 4);
  label(rack.ports.en, 56, 3, 3, 263, 122.2);
  disc(steel, -22, 256, 122, 2.6);
  disc(rubber, -22, 256, 123, 2.1);
  for (const x of [-7, 9, 25]) {
    const w = x === 25 ? 8 : 12;
    box(steel, x, 256, 122, w, 5, 1, 0.5);
    box(rubber, x, 256, 123, w - 1, 4, 1);
    box(blue, x, 255, 124, w - 2, 1, 1);
  }
  cable(new T.MeshBasicMaterial({ color: "#ff3a27" }), 0.8, [-61,270,122.4], [-36,284,122.4]);
  for (let i = -14; i <= 14; i++) box(charcoal, 4 * i, 258, -30, 1.4, 37, 2);
  box(violet, -87, 220, -36, 57, 6, 141, 2);
  box(black, -87, 239, -39, 43, 33, 121, 3);
  disc(green, -87, 245, -100, 1.7);
  // Stay in the gap between the NAS fan guards (Z -105) and rear grille (Z -122.5).
  cable(rubber, 2.7, [-96,234,-99.5], [-96,234,-106], [-96,227,-114],
    [-96,213,-114], [-96,90,-114], [-96,72,-114], [-94,64,-111], [-94,64,-100]);
  cable(white, 2.5, [entryX(0),211,-10], [entryX(0),211,-76], [-59,211,-101],
    [-72,206,-114], [-83,200,-114], [-87,186,-114], [-87,86,-114],
    [-87,72,-114], [-83,64,-111], [-83,64,-100]);
  for (const y of [178, 107]) box(violet, -91.5, y, -114, 17, 5, 8, 1.5);
  box(white, -83, 64, -103, 10, 9, 7, 1);
  disc(rubber, -94, 64, -103, 4, 6);

  // Rear I/O sits beyond the edge of the mini PC shelf.
  cable(white, 2.5, [entryX(1),211,-10], [entryX(1),211,-43], [entryX(1),218,-56],
    [entryX(1),235,-56], [entryX(1),247,-49], [entryX(1),247,-36]);
  cable(white, 2.5, [entryX(2),211,-10], [entryX(2),211,-66],
    [-22,211,-83], [-11,217,-91], [-9,233,-91], [-9,310,-91]);
  for (const x of [entryX(1), 0]) box(white, x, 247, -36, 11, 9, 10, 1);
  disc(rubber, 33, 247, -36, 4, 10);

  // Rounded vertical Dynalink enclosure and open-backed cradle.
  box(violet, 0, 385, 87, 92, 20, 3, 1);
  for (const sign of [-1, 1]) box(violet, sign * 45, 385, 16, 3, 20, 143, 1);
  function shell(y: number, height: number, width: number, depth: number, mat: T.Material) {
    const outline = rectangle(0, 0, width, depth, width * 0.46);
    part(extrude(outline, height, 1, 32).rotateX(-Math.PI / 2), mat, 0, y, 14);
  }
  shell(471, 187, 83, 140, white);
  shell(566, 2, 76, 134, steel);
  shell(569, 3, 82, 139, white);
  label(rack.router.en, 38, 5, 0, 548, 87);
  disc(new T.MeshBasicMaterial({ color: "#007aff" }), 0, 418, 85, 2);
  disc(new T.MeshBasicMaterial({ color: "#c5ffff" }), 0, 418, 86, 0.9);
  for (const [i, mat] of [white, white, black].entries()) {
    const y = 401 + i * 23;
    box(mat, 0, y, -63, 12, 10, 20, 2);
    const x = (i - 1) * 9;
    cable(mat, 2.5, [0,y,-72], [x * 0.6,y,-81], [x,y - 5,-89],
      [x,y - 13,-91], [x,383,-91], [x,363,-91], [x,310,-91]);
  }
  for (const y of [352, 319]) box(violet, 0, y, -91, 26, 5, 8, 1.5);
  cable(white, 2.5, [0,310,-91], [0,271,-91], [0,253,-85], [0,247,-67], [0,247,-36]);
  cable(black, 2.5, [9,310,-91], [11,296,-91], [31,276,-91],
    [33,254,-85], [33,247,-67], [33,247,-36]);

  for (const [material, geometries] of batches) {
    body.add(new T.Mesh(mergeGeometries(geometries), material));
  }
  body.add(sides);
  return { body, sides };
}
