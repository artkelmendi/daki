/* 3D kit: geometry helpers, studio lighting, screen artwork and the phone.
   The phone is a measured shape wrapped in photos of real iPhones (photos.js). Units are centimetres. */
window.DakiKit = (THREE, mergeGeometries) => {
  const { PI, sin, cos, sign, abs, hypot } = Math;

  /* ---------- outlines: arrays of [x, y, normalX, normalY], counter-clockwise ---------- */
  const rrect = (w, h, r, n = 12, e = 2.35) => {
    const pts = [];
    for (let k = 0; k < 4; k++) {
      const sx = k === 0 || k === 3 ? 1 : -1, sy = k < 2 ? 1 : -1;
      for (let i = 0; i <= n; i++) {
        const a = (k + i / n) * PI / 2, c = i === n && k % 2 === 0 ? 0 : cos(a), s = i === n && k % 2 ? 0 : sin(a);
        const x = sign(c) * abs(c) ** (2 / e) * r, y = sign(s) * abs(s) ** (2 / e) * r;
        let nx = sign(c) * abs(c) ** (2 - 2 / e), ny = sign(s) * abs(s) ** (2 - 2 / e);
        const l = hypot(nx, ny) || 1;
        pts.push([sx * (w / 2 - r) + x, sy * (h / 2 - r) + y, nx / l, ny / l]);
      }
    }
    return pts;
  };
  const circle = (r, n = 56) => Array.from({ length: n }, (_, i) => {
    const a = i / n * 2 * PI; return [cos(a) * r, sin(a) * r, cos(a), sin(a)];
  });

  /* Sweeps a profile of [inset, z] points around an outline. Each entry in `segs` is smooth-shaded
     on its own, so a new entry makes a crisp edge. Caps close the first and last ring. */
  const shell = (outline, segs, { start, end } = {}) => {
    const pos = [], uv = [], idx = [], n = outline.length;
    let w = 0, h = 0;
    for (const p of outline) { w = Math.max(w, abs(p[0])); h = Math.max(h, abs(p[1])); }
    const ring = ([inset, z]) => {
      const base = pos.length / 3;
      for (const [x, y, nx, ny] of outline) {
        const px = x - nx * inset, py = y - ny * inset;
        pos.push(px, py, z); uv.push(px / w / 2 + .5, py / h / 2 + .5);
      }
      return base;
    };
    for (const seg of segs) {
      let prev = null;
      for (const p of seg) {
        const cur = ring(p);
        if (prev !== null) for (let i = 0; i < n; i++) {
          const j = (i + 1) % n;
          idx.push(prev + i, prev + j, cur + j, prev + i, cur + j, cur + i);
        }
        prev = cur;
      }
    }
    const cap = (p, up) => {
      const b = ring(p), c = pos.length / 3;
      pos.push(0, 0, p[1]); uv.push(.5, .5);
      for (let i = 0; i < n; i++) { const j = (i + 1) % n; up ? idx.push(c, b + i, b + j) : idx.push(c, b + j, b + i); }
    };
    if (start) cap(start, false);
    if (end) cap(end, true);
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    g.setIndex(idx); g.computeVertexNormals();
    return g;
  };
  const roundBack = (r, z, m = 6) => Array.from({ length: m + 1 }, (_, i) => { const a = i / m * PI / 2; return [r * (1 - sin(a)), z + r * (1 - cos(a))]; });
  const roundFront = (r, z, m = 6) => Array.from({ length: m + 1 }, (_, i) => { const a = i / m * PI / 2; return [r * (1 - cos(a)), z - r * (1 - sin(a))]; });
  const slab = (outline, d, r = .05, m = 6) =>
    shell(outline, [[...roundBack(r, -d / 2, m), ...roundFront(r, d / 2, m)]], { start: [r, -d / 2], end: [r, d / 2] });
  const plate = (outline, z = 0) => shell(outline, [], { end: [0, z] });

  /* Collects geometry by material key so each layer is a handful of draw calls. */
  const layer = () => {
    const bins = {};
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler();
    return {
      bins,
      add(key, geo, p = [0, 0, 0], r = [0, 0, 0], s = [1, 1, 1]) {
        m.compose(new THREE.Vector3(...p), q.setFromEuler(e.set(...r)), new THREE.Vector3(...s));
        geo.applyMatrix4(m); (bins[key] ||= []).push(geo); return this;
      },
      bake() { const out = {}; for (const k in bins) out[k] = mergeGeometries(bins[k].map(g => g.index ? g.toNonIndexed() : g)); return out; }
    };
  };

  /* ---------- the Daki mark ---------- */
  const HEX = 'M57 1.85L93 22.55A14 14 0 0 1 100 34.7V76.3A14 14 0 0 1 93 88.45L57 109.15A14 14 0 0 1 43 109.15L7 88.45A14 14 0 0 1 0 76.3V34.7A14 14 0 0 1 7 22.55L43 1.85A14 14 0 0 1 57 1.85Z';
  const DEE = 'M27.5 25H51.35A29.45 29.45 0 0 1 51.35 83.9H27.5V49.4a3 3 0 0 1 3-3H38.1a3 3 0 0 1 3 3V71.1H51.35A16.65 16.65 0 0 0 51.35 37.8H30.5a3 3 0 0 1-3-3Z';
  const canvasTex = (w, h, draw, srgb = true) => {
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    const x = c.getContext('2d'); draw(x, w, h);
    const t = new THREE.CanvasTexture(c); t.anisotropy = 8; if (srgb) t.colorSpace = THREE.SRGBColorSpace;
    t.redraw = fn => { x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, w, h); (fn || draw)(x, w, h); t.needsUpdate = true; };
    return t;
  };

  /* ---------- lighting: a photo studio with soft boxes, baked to a reflection map ---------- */
  const studio = (renderer) => {
    const s = new THREE.Scene();
    const box = (w, h, d, v, side) => new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshBasicMaterial({ color: new THREE.Color().setScalar(v), side: side ?? THREE.FrontSide }));
    s.add(box(44, 30, 44, .36, THREE.BackSide));
    const soft = (w, h, p, v) => { const m = box(w, h, .1, v); m.position.set(...p); m.lookAt(0, 0, 0); s.add(m); };
    soft(26, 12, [0, 14, 6], 5.2);     // overhead
    soft(5, 24, [-19, 3, 9], 8);       // left strip
    soft(3, 24, [19, 1, 7], 6);        // right strip
    soft(12, 7, [9, 9, 19], 3.2);      // front key
    soft(18, 5, [0, -14, 8], .9);      // floor bounce
    soft(10, 18, [-6, 2, -20], 2.4);   // back
    const pm = new THREE.PMREMGenerator(renderer), rt = pm.fromScene(s, .025);
    pm.dispose(); return rt.texture;
  };

  /* ---------- screen artwork ---------- */
  const SW = 750, SH = 1626;
  const paintWall = (x, w, h, glow) => {
    const g = x.createLinearGradient(0, 0, w * .5, h);
    g.addColorStop(0, '#22040f'); g.addColorStop(.5, '#7a0a2e'); g.addColorStop(1, '#120308');
    x.fillStyle = g; x.fillRect(0, 0, w, h);
    const p = new Path2D(HEX);
    for (let k = 9; k > 0; k--) {
      const s = .5 + k * 1.62;
      x.save(); x.translate(w / 2, h * .5); x.scale(s, s); x.translate(-50, -55.5);
      const f = x.createLinearGradient(8, 0, 78, 111);
      f.addColorStop(0, `rgba(255,${30 + k * 4},${96 + k * 4},${.5 * glow})`); f.addColorStop(.3, `rgba(190,0,64,${.22 * glow})`); f.addColorStop(.72, 'rgba(40,0,14,.42)'); f.addColorStop(1, 'rgba(12,0,5,.55)');
      x.fillStyle = f; x.fill(p);
      const e = x.createLinearGradient(0, 0, 90, 111);
      e.addColorStop(0, `rgba(255,196,212,${.95 * glow})`); e.addColorStop(.5, `rgba(255,60,120,${.5 * glow})`); e.addColorStop(1, 'rgba(255,20,90,.08)');
      x.lineWidth = 3 / s; x.strokeStyle = e; x.shadowColor = '#ff2a6d'; x.shadowBlur = 40 * glow; x.stroke(p); x.restore();
    }
  };
  const walls = {};
  const wall = (x, w, h, glow = 1) => {
    for (const v of [.45, 1]) if (!walls[v]) { const c = walls[v] = document.createElement('canvas'); c.width = w; c.height = h; paintWall(c.getContext('2d'), w, h, v); }
    x.drawImage(walls[.45], 0, 0); const a = x.globalAlpha; x.globalAlpha = a * Math.min(1, Math.max(0, (glow - .45) / .55)); x.drawImage(walls[1], 0, 0); x.globalAlpha = a;
  };
  // a cracked screen: spokes from one impact point, joined by broken rings
  const HIT = [525, 440];
  const cracks = (x, w, h) => {
    let seed = 7; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;
    const [cx, cy] = HIT, N = 17, spokes = [];
    for (let i = 0; i < N; i++) {
      const a0 = (i + rnd() * .7) / N * 2 * PI, pts = [[cx, cy]]; let a = a0, r = 0;
      const reach = i % 3 === 0 ? 1500 : 260 + rnd() * 420;
      while (r < reach) { r += 26 + rnd() * 74 + r * .1; a += (rnd() - .5) * .16; pts.push([cx + cos(a) * r, cy + sin(a) * r]); }
      spokes.push(pts);
    }
    const line = (pts, lw, al) => { x.lineWidth = lw; x.strokeStyle = `rgba(255,255,255,${al})`; x.beginPath(); pts.forEach((p, i) => i ? x.lineTo(...p) : x.moveTo(...p)); x.stroke(); };
    x.lineJoin = 'round';
    for (const s of spokes) { line(s.map(([a, b]) => [a + 3, b + 3]), 4, .13); line(s, 2.4, .8); }
    for (let i = 0; i < N; i++) for (let j = 1; j < 6; j++) {
      const a = spokes[i][j], b = spokes[(i + 1) % N][j]; if (!a || !b || rnd() < .2 + j * .09) continue;
      line([a, b], 1.8, .62);
      if (rnd() < .5) { x.fillStyle = `rgba(255,255,255,${.05 + rnd() * .13})`; x.beginPath(); x.moveTo(...a); x.lineTo(...b); x.lineTo(...(spokes[i][j - 1])); x.fill(); }
    }
    const g = x.createRadialGradient(cx, cy, 0, cx, cy, 70); g.addColorStop(0, 'rgba(255,255,255,.75)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(cx - 70, cy - 70, 140, 140);
  };
  // the camera cut-out comes from the photo too, lens included
  const island = x => { x.save(); x.beginPath(); x.roundRect(295, 24, 163, 64, 32); x.clip(); x.drawImage(photos.front.image, 0, 0); x.restore(); };
  let crackArt;
  // c shrinks the damage back to the point of impact: 1 is broken, 0 is repaired
  const broken = (x, w, h, c) => {
    if (!crackArt) { crackArt = document.createElement('canvas'); crackArt.width = w; crackArt.height = h; cracks(crackArt.getContext('2d'), w, h); }
    const rim = 1310 * c; x.save(); x.beginPath(); x.arc(...HIT, rim, 0, 7); x.save(); x.clip(); x.drawImage(crackArt, 0, 0); x.restore();
    if (c < 1) { x.strokeStyle = `rgba(255,226,236,${.75 * Math.min(1, c * 6)})`; x.lineWidth = 3; x.shadowColor = '#ff6f9f'; x.shadowBlur = 44; x.stroke(); }
    x.restore();
  };
  const text = (x, s, px, y, size, weight = 600, color = '#fff', align = 'center') => {
    x.font = `${weight} ${size}px Figtree, sans-serif`; x.textAlign = align; x.fillStyle = color; x.fillText(s, px, y);
  };
  const screens = {
    // m goes from the photographed screen (0) to the lock screen (1); t opens the lock
    lock: (t, m = 1, c = 0) => (x, w, h) => {
      wall(x, w, h, .55 + t * .45);
      if (m < 1) { x.globalAlpha = 1 - m; x.drawImage(photos.front.image, 0, 0); if (c > .002) broken(x, w, h, c); x.globalAlpha = m; }
      island(x);
      const open = t > .98;
      text(x, open ? 'Rrjeti juaj' : 'Pa rrjet', 62, 80, 30, 600, '#fff', 'left');
      for (let i = 0; i < 4; i++) {
        x.fillStyle = t * 4 > i + .4 ? '#fff' : 'rgba(255,255,255,.28)';
        x.beginPath(); x.roundRect(w - 132 + i * 19, 78 - 11 - i * 6, 12, 11 + i * 6, 3); x.fill();
      }
      x.save(); x.translate(w / 2, h * .5);
      // shackle lifts and swings as the slider moves
      x.save(); x.translate(82, -96); x.rotate(t * .5); x.translate(-82, -t * 34);
      x.strokeStyle = '#fff'; x.lineWidth = 34; x.lineCap = 'butt';
      x.beginPath(); x.moveTo(-82, 20); x.lineTo(-82, -62); x.arc(0, -62, 82, PI, 0); x.lineTo(82, 40); x.stroke(); x.restore();
      x.translate(0, 44); x.scale(3.1, 3.1); x.translate(-50, -55.5);
      x.fillStyle = '#fff'; x.fill(new Path2D(HEX)); x.fillStyle = '#e50046'; x.fill(new Path2D(DEE)); x.restore();
      text(x, open ? 'U zhbllokua' : 'I bllokuar në rrjet', w / 2, h * .5 + 330, 50, 700);
      x.fillStyle = 'rgba(255,255,255,.85)'; x.beginPath(); x.roundRect(w / 2 - 120, h - 34, 240, 10, 5); x.fill(); x.globalAlpha = 1;
    },
    ten: (x, w, h) => {
      wall(x, w, h, .8); island(x);
      text(x, 'E enjte, 3 dhjetor', w / 2, 250, 46, 600);
      text(x, '10', w / 2, h * .5 + 128, 440, 800);
      text(x, 'vite me ju', w / 2, h * .5 + 262, 92, 700);
      x.fillStyle = 'rgba(255,255,255,.85)'; x.beginPath(); x.roundRect(w / 2 - 120, h - 34, 240, 10, 5); x.fill();
    }
  };

  /* ---------- photos ---------- */
  const photos = {};
  const loadPhotos = (src, renderer) => Promise.all(Object.entries(src).map(async ([k, url]) => {
    const im = new Image(); im.src = url; await im.decode();
    const t = photos[k] = new THREE.Texture(im); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 16; t.needsUpdate = true;
    if (k !== 'front') renderer.initTexture(t);   // upload now, so changing colour never stutters
  }));

  /* ---------- the phone ---------- */
  const W = 7.8, H = 16.34, D = .88;
  const FINISH = { burgundy: '#47202f', glacier: '#8fa8d2', silver: '#d9dadd', black: '#2a2b2f' };
  // lens centres as measured in each photo, 1600 px across the phone
  const LENSES = {
    burgundy: [[309, 256], [724, 480], [306, 706]], black: [[301, 263], [718, 477], [298, 707]],
    silver: [[316, 291], [727, 508], [313, 727]], glacier: [[295, 256], [716, 479], [294, 700]]
  };
  // lays the photo over a shape, straight on, the way it was taken
  const wrap = geo => {
    const p = geo.attributes.position, uv = geo.attributes.uv;
    for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / W + .5, p.getY(i) / H + .5);
  };
  let baked;
  const bakePhone = () => {
    const body = layer(), screen = layer();
    const o = rrect(W, H, 1.6, 16), zb = -D / 2, zt = D / 2 - .01;
    // Back space: +z points out of the phone's back, x runs left to right as you look at the back.
    const back = (key, geo, [x, y, z], into = body) => { geo.translate(x, y, z); if (key === 'photo') wrap(geo); geo.rotateY(PI); (into.bins[key] ||= []).push(geo); };

    back('photo', shell(o, [roundFront(.3, D / 2, 12)], { end: [.3, D / 2] }), [0, 0, 0]);
    body.add('metal', shell(o, [[[0, zb + .3], ...roundFront(.12, zt, 6)], [[.12, zt], [.23, zt]]]));

    // camera plateau and lenses, raised to their real height under the photo
    const pz = D / 2 + .2, lens = {};
    back('photo', shell(rrect(6.88, 4.24, 1.45, 18), [[[-.2, D / 2 - .01], [-.1, D / 2 + .02], [-.03, D / 2 + .09], ...roundFront(.07, pz, 5)]], { end: [.07, pz] }), [.03, H / 2 - 2.43, 0]);
    for (const f in LENSES) {
      const l = layer();
      for (const [px, py] of LENSES[f]) {
        const at = [(px / 1600 - .5) * W, H / 2 - py / 1600 * W, 0], z = v => v.map(([i, q]) => [i, q + pz]);
        back('photo', shell(circle(.915, 72), [z([[-.03, -.01], [0, .015], [.02, .15], [.04, .175], [.07, .18]]), z([[.07, .18], [.1, .165]])], { end: [.1, .165 + pz] }), at, l);
        const dome = new THREE.SphereGeometry(.8, 48, 12, 0, 2 * PI, 0, PI / 2); dome.rotateX(PI / 2); dome.scale(1, 1, .06);
        back('gloss', dome, [at[0], at[1], pz + .166], l);
      }
      lens[f] = l.bake();
    }

    // side buttons, antenna bands, port and speaker holes
    const key = (side, y, len, out = .07) => body.add('metal', slab(rrect(len, .36, .17, 8, 2), .2, .05), [side * (W / 2 + out - .1), y, 0], [0, PI / 2, PI / 2]);
    key(1, 2.5, 2.05); key(1, -2.7, 1.7, .015); key(-1, 4.35, .9); key(-1, 2.9, 1.4); key(-1, 1.2, 1.4);
    for (const x of [-1, 1]) for (const y of [-1, 1]) body.add('band', new THREE.BoxGeometry(.05, .09, D - .34), [x * (W / 2 - .02), y * (H / 2 - 1.75), -.01]);
    body.add('port', slab(rrect(.92, .3, .149, 8, 2), .06, .01), [0, -H / 2 + .02, 0], [PI / 2, 0, 0]);
    for (const x of [-1, 1]) for (let i = 0; i < 6; i++) body.add('port', new THREE.CylinderGeometry(.07, .07, .06, 14), [x * (1.15 + i * .26), -H / 2 + .02, 0]);

    // display
    const zf = D / 2 + .02;
    screen.add('glass', slab(rrect(W - .16, H - .16, 1.53, 18), .16, .06), [0, 0, zf - .08]);
    screen.add('display', plate(rrect(W - .46, H - .4, 1.4, 18), zf + .004));

    return { layers: Object.fromEntries(Object.entries({ screen, body }).map(([k, l]) => [k, l.bake()])), lens };
  };

  let shared;
  const phoneMaterials = () => {
    const P = o => new THREE.MeshPhysicalMaterial(o);
    shared ||= {
      glass: P({ color: '#040405', roughness: .08, specularIntensity: .55 }),
      port: P({ color: '#050506', roughness: .8 }),
      gloss: P({ color: '#000', roughness: .07, specularIntensity: .7, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })
    };
    return shared;
  };
  const makePhone = (finish, displayMap) => {
    baked ||= bakePhone();
    const P = o => new THREE.MeshPhysicalMaterial(o);
    const own = {
      // the photo carries its own light; only a faint sheen moves over it
      photo: P({ color: '#000', emissive: '#fff', roughness: .5, specularIntensity: .18, toneMapped: false }),
      metal: P({ metalness: .75, roughness: .4 }), band: P({ metalness: .1, roughness: .6 }),
      display: P({ color: '#000', roughness: .05, specularIntensity: .14, emissive: '#fff', emissiveMap: displayMap || photos.front, toneMapped: false })
    };
    const paint = c => { own.metal.color.copy(c); own.band.color.copy(c).multiplyScalar(c.g > .3 ? .8 : 1.7); };
    const color = new THREE.Color(FINISH[finish]); paint(color);
    const mats = { ...phoneMaterials(), ...own }, group = new THREE.Group(), lens = {};
    const fill = (g, set) => { for (const m in set) { const mesh = new THREE.Mesh(set[m], mats[m]); if (m === 'gloss') mesh.renderOrder = 2; g.add(mesh); } return g; };
    for (const k in baked.layers) group.add(fill(new THREE.Group(), baked.layers[k]));
    for (const f in baked.lens) group.add(lens[f] = fill(new THREE.Group(), baked.lens[f]));
    const wear = f => { own.photo.emissiveMap = photos[f]; for (const k in lens) lens[k].visible = k === f; };
    wear(finish);
    return { group, paint, wear, color, own };
  };

  /* Soft contact shadow the phones cast on the wall sign. */
  const shadowTex = () => canvasTex(256, 480, (x) => {
    x.shadowColor = 'rgba(40,0,14,1)'; x.shadowBlur = 52; x.shadowOffsetX = 1000; x.fillStyle = '#000';
    x.beginPath(); x.roundRect(62 - 1000, 62, 132, 356, 34); x.fill();
  });

  return { canvasTex, studio, screens, loadPhotos, makePhone, shadowTex, FINISH, SW, SH, PW: W, PH: H };
};
