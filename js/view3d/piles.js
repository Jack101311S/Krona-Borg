'use strict';
// 3D: varor som väntar på bärare. Traven bredvid huset växer i fyra steg. Reglerna ligger i js/rules/goods.js.

/* Varje ritare lägger n delar (1–4) runt (0, 0) på marken, inom ungefär en tredjedels ruta. */
const PILE_SPOTS = [[-0.07, 0, -0.05], [0.07, 0, -0.04], [0, 0, 0.07], [0, 0.075, 0]];
const PILE_DRAW = {
  wood(g, n) {
    // Stockar i en stapel, tre lager med ljusa ändar
    const rows = [[-0.06, 0.03], [0, 0.03], [0.06, 0.03], [-0.03, 0.082], [0.03, 0.082], [0, 0.134]];
    for (const [z, y] of rows.slice(0, [0, 2, 3, 5, 6][n])) {
      cyl(g, 0.029, 0.029, 0.3, '#8a5a2b', 0, y - 0.15, z, 7).rotation.z = Math.PI / 2;
      cyl(g, 0.022, 0.022, 0.306, '#d9b27c', 0, y - 0.153, z, 7).rotation.z = Math.PI / 2;
    }
  },
  stone(g, n) {
    const at = [[-0.07, 0, -0.03], [0.06, 0, -0.04], [0, 0, 0.08], [-0.01, 0.085, 0]];
    at.slice(0, n).forEach(([x, y, z], i) => { box(g, 0.12, 0.085, 0.1, i % 2 ? '#b7bcc4' : '#9aa1ab', x, y, z).rotation.y = i * 0.5; });
  },
  sacks(color) {
    return (g, n) => PILE_SPOTS.slice(0, n).forEach(([x, y, z]) => {
      ball(g, 0.062, color, x, y + 0.05, z);
      cyl(g, 0.014, 0.022, 0.03, color, x, y + 0.1, z, 6);
    });
  },
  baskets(color) {
    return (g, n) => PILE_SPOTS.slice(0, n).forEach(([x, y, z], i) => {
      cyl(g, 0.062, 0.048, 0.06, '#a8713d', x, y, z, 9);
      ball(g, 0.024, color, x - 0.022, y + 0.066, z);
      ball(g, 0.024, color, x + 0.024, y + 0.064, z + 0.012);
      ball(g, 0.024, color, x, y + 0.068, z - 0.024);
    });
  },
  barrels(g, n) {
    PILE_SPOTS.slice(0, n).forEach(([x, y, z]) => {
      cyl(g, 0.05, 0.05, 0.09, '#8a5a2b', x, y, z, 9);
      cyl(g, 0.053, 0.053, 0.012, '#3a3d44', x, y + 0.02, z, 9);
      cyl(g, 0.053, 0.053, 0.012, '#3a3d44', x, y + 0.062, z, 9);
    });
  },
  heap(color, light) {
    return (g, n) => {
      const s = 0.55 + n * 0.13;
      cone(g, 0.15 * s, 0.13 * s, color, 0, 0, 0, 7);
      for (let i = 0; i < n + 1; i++) ball(g, 0.028, light, Math.cos(i * 2.1) * 0.13 * s, 0.02, Math.sin(i * 2.1) * 0.13 * s);
    };
  },
  // Hopvikta hudar eller läder, lager på lager
  folds(colors) {
    return (g, n) => {
      for (let i = 0; i < n * 2; i++) box(g, 0.2 - (i % 2) * 0.02, 0.022, 0.15 - (i % 3) * 0.012, colors[i % colors.length], ((i * 3) % 4 - 1.5) * 0.006, i * 0.023, 0).rotation.y = ((i * 5) % 7 - 3) * 0.05;
    };
  },
  crates(g, n) {
    PILE_SPOTS.slice(0, n).forEach(([x, y, z]) => {
      box(g, 0.1, 0.075, 0.1, '#92653a', x, y, z);
      box(g, 0.03, 0.02, 0.07, '#cbd5e1', x, y + 0.075, z);
    });
  }
};
const PILE_LOOK = {
  wood: PILE_DRAW.wood, stone: PILE_DRAW.stone, wheat: PILE_DRAW.sacks('#e0bd62'),
  bread: PILE_DRAW.baskets('#e0a043'), apples: PILE_DRAW.baskets('#dc2626'), fish: PILE_DRAW.baskets('#9fb4c8'), meat: PILE_DRAW.baskets('#c46a5a'),
  beer: PILE_DRAW.barrels, charcoal: PILE_DRAW.heap('#2a211c', '#4a3a30'), iron: PILE_DRAW.heap('#8b4a2b', '#b8693f'),
  tools: PILE_DRAW.crates, weapons: PILE_DRAW.crates, armor: PILE_DRAW.crates,
  hides: PILE_DRAW.folds(['#e3cba2', '#b5743f', '#f0e6d0', '#5a3a28']), leather: PILE_DRAW.folds(['#8c5130', '#a8683c', '#74401f'])
};

const syncPiles = (() => {
  const shown = new Map(); // "x,y" → { mesh, sig }
  // Bredvid dörren om huset har en, annars i det främre hörnet
  // Fiskeläget har båt och korg på bryggan: där står fisken mitt emellan (mått i modellens koordinater)
  const OWN_SPOT = { fishery: [-0.17, 0.27], mill: [0.32, 0.34], smithy: [0.36, 0.36], bakery: [0.31, 0.38], brewery: [0.4, 0.38], lumber: [0.35, 0.36],
    quarry: [0.31, 0.33], charcoal: [0.3, 0.32], ironmine: [0.29, 0.32] };
  function spotOf(t, b) {
    if (OWN_SPOT[b.type]) {
      const [x, z] = OWN_SPOT[b.type], a = buildingYaw(b.rot);
      return { x: t.x + 0.5 + x * Math.cos(a) + z * Math.sin(a), y: t.y + 0.5 - x * Math.sin(a) + z * Math.cos(a) };
    }
    const door = doorSpot(t.x, t.y);
    const [w, h] = sizeOf(b.type, b.rot);
    const inside = (v, lo, size) => Math.max(lo + 0.16, Math.min(lo + size - 0.16, v));
    if (!door) return { x: t.x + w - 0.2, y: t.y + h - 0.2 };
    const dx = (door.x - door.inX) / 0.14, dy = (door.y - door.inY) / 0.14;
    const mid = (t.x + w / 2 - door.x) * -dy + (t.y + h / 2 - door.y) * dx; // åt den sida där det finns mest plats
    const side = mid >= 0 ? 1 : -1;
    return { x: inside(door.x - dy * side * 0.27, t.x, w), y: inside(door.y + dx * side * 0.27, t.y, h) };
  }
  return () => {
    goodsTick++; // läs om platserna även när spelet är pausat
    const seen = new Set();
    for (const { t, b } of goodsPlaces(state).makers) {
      if (t.building !== b || !b.out) continue;
      const total = sumGoods(b.out);
      if (total < 1) continue;
      const key = Object.keys(b.out).reduce((a, k) => b.out[k] > (b.out[a] || 0) ? k : a);
      const step = Math.max(1, Math.min(4, Math.ceil(total / outCap(b) * 4 - 0.02)));
      const id = `${t.x},${t.y}`;
      const sig = `${b.type}.${b.rot}.${key}.${step}`;
      seen.add(id);
      let rec = shown.get(id);
      if (rec?.sig === sig) continue;
      if (!rec) {
        shown.set(id, rec = { mesh: new THREE.Mesh(undefined, paintMat) });
        rec.mesh.castShadow = rec.mesh.receiveShadow = true;
        scene.add(rec.mesh);
      }
      rec.sig = sig;
      rec.mesh.geometry = geo(`pile-${key}-${step}`, () => {
        const g = new THREE.Group();
        PILE_LOOK[key](g, step);
        return bake(g, true).still;
      });
      const at = spotOf(t, b);
      rec.mesh.position.set(W(at.x), TOP + 0.02, W(at.y));
      rec.mesh.scale.setScalar(b.type === 'fishery' ? 0.95 : 1.3);
      rec.mesh.rotation.y = buildingYaw(b.rot);
    }
    for (const [id, rec] of shown) {
      if (seen.has(id)) continue;
      scene.remove(rec.mesh);
      shown.delete(id);
    }
  };
})();
