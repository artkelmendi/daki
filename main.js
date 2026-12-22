/* Scroll choreography: one phone stays on stage while the room around it changes.
   The page works without WebGL: `.live` is removed and still images take over. */
(() => {
  const root = document.documentElement, $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
  const { PI, min, max, sin, cos, abs, exp, round } = Math;
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const clamp = (v, a = 0, b = 1) => min(b, max(a, v)), mix = (a, b, t) => a + (b - a) * t;
  const smooth = t => t * t * t * (t * (t * 6 - 15) + 10);

  /* ---------- opening ---------- */
  // the heavy 3D work waits until the logo has drawn itself, so the drawing never stutters
  let booting = root.classList.contains('booting') && !root.classList.contains('open'), openAt = booting ? Infinity : -1e9, stage = null;
  const drawn = booting ? Promise.race([$('.boot .dee').getAnimations()[0]?.finished, new Promise(r => setTimeout(r, 1800))]) : Promise.resolve();
  const openUp = () => {
    if (!booting) return;
    booting = false; openAt = stage ? performance.now() : -1e9; root.classList.add('open');
    setTimeout(() => root.classList.remove('booting', 'open'), 1150);
  };
  if (booting) {
    setTimeout(openUp, 3400);
    for (const e of ['pointerdown', 'wheel', 'touchstart', 'keydown']) addEventListener(e, openUp, { once: true, passive: true });
  }

  /* ---------- WhatsApp links carry the question with them ---------- */
  const wa = (a, text) => { a.href = 'https://wa.me/38349432552?text=' + encodeURIComponent(text); };
  $$('[data-wa]').forEach(a => wa(a, a.dataset.wa));

  /* ---------- layout ---------- */
  const ROOMS = { crimson: [229, 0, 70], white: [255, 255, 255], black: [10, 6, 8] };
  const sections = $$('main > section');
  const copies = $$('[data-at]').map(el => ({ el, sec: el.closest('section'), at: el.dataset.at.split(' ').map(Number), o: -1 }));
  const navLinks = $$('.nav nav a'), shots = $$('.shots li').map((el, i) => ({ el, img: el.querySelector('img'), cap: el.querySelector('.cap'), lean: [-3, 3.5, -2.5, 3][i % 4] }));
  let travel = 0, step = 1;
  let vw, vh, land, box = {}, keys = [];

  // phone height as a share of the viewport, limited so the phone never gets wider than `share` of the screen
  const fit = (s, share) => min(s, share * (vw / vh) / .477);
  const pose = o => ({ x: 0, y: 0, s: .7, rx: 0, ry: PI, rz: 0, fan: 0, env: 1, ...o });
  const measure = () => {
    vw = root.clientWidth; vh = innerHeight; land = vw > vh;
    // every photo after the first gets its own stretch of scrolling to land in
    root.classList.toggle('piling', !calm);
    step = vh * .8; travel = calm ? 0 : step * (shots.length - .55); root.style.setProperty('--travel', travel + 'px');
    for (const s of sections) box[s.id || 'hero'] = { top: s.offsetTop, h: s.offsetHeight };
    const at = (id, p) => box[id].top + (box[id].h - vh) * p;
    const k = (y, o, how) => keys.push({ y, p: pose(o), how });
    const T = 2 * PI; keys = [];
    if (land) {
      const hs = fit(.62, .168), full = { s: fit(.8, .27), x: .2 };
      const hero = { s: hs, x: hs * .477 * .62 * .5 * vh / vw, y: -.105, rx: .05, ry: PI + .36, rz: .035, fan: 1, env: 1.05 };
      k(0, hero); k(vh * .12, hero);
      k(at('shitje', 0), { s: 2.5, x: .2, y: -.77, rx: .2, ry: PI - .62, rz: -.16, env: .82 });
      k(at('shitje', .27), { s: 2.35, x: .225, y: -.71, rx: .13, ry: PI - .4, rz: -.12, env: .82 });
      k(at('shitje', .52), { ...full, ry: PI + .34, rx: .04, rz: .05, env: 1.12 });
      k(at('shitje', 1), { ...full, ry: PI + .5, rx: .04, rz: .05, env: 1.12 });
      const bench = { s: fit(.8, .25), x: .165, rx: .04, rz: .03 };
      k(at('servisim', .05), { ...bench, ry: T - .62, env: .8 });
      k(at('servisim', .9), { ...bench, ry: T - .3, env: 1 });
      k(at('dekodim', -.12), { ...full, ry: T - .42, rx: .03, rz: -.03 });
      k(at('dekodim', 1), { ...full, ry: T - .28, rx: .03, rz: -.03 });
      k(at('dekodim', 1) + vh, { ...full, y: 1, ry: T - .1, rx: .03, rz: -.03 }, 'linear');
      k(box.dyqani.top - vh, { s: .8, x: .2, y: -1.05, ry: T - .9 }, 'cut');
      k(box.dyqani.top + box.dyqani.h - vh, { s: fit(.76, .26), x: .21, y: .0, ry: T - .34, rx: .04, rz: .05, env: .95 });
    } else {
      // the phone takes whatever height the words below it leave free
      const slot = (sel, cap = .5) => {
        const free = vh - 76 - ($(sel).offsetHeight + 28 + 20), s = fit(clamp(free / vh, .2, cap), .62);
        return { s, y: .5 - (76 + free / 2) / vh };
      };
      const sell = slot('#shitje .side'), fix = slot('#servisim .side'), open = slot('#dekodim .side');
      const roof = $('.sign').offsetTop + $('.sign').offsetHeight + 8, room = $('.hero .lead').offsetTop - 14 - roof;
      const hs = fit(clamp(room / vh, .2, .46), .5), hy = .5 - (roof + room / 2) / vh, near = 1.5 * max(1, vw / vh / .462);
      const hero = { s: hs, x: hs * .477 * .56 * .5 * vh / vw, y: hy, rx: .05, ry: PI + .36, rz: .035, fan: 1, env: 1.05 };
      k(0, hero); k(vh * .12, hero);
      k(at('shitje', 0), { s: near, x: .1, y: .15 - .38 * near, rx: .2, ry: PI - .6, rz: -.16, env: .82 });
      k(at('shitje', .27), { s: near * .95, x: .12, y: .17 - .38 * near * .95, rx: .13, ry: PI - .4, rz: -.12, env: .82 });
      k(at('shitje', .52), { ...sell, ry: PI + .34, rx: .04, rz: .05, env: 1.12 });
      k(at('shitje', 1), { ...sell, ry: PI + .5, rx: .04, rz: .05, env: 1.12 });
      k(at('servisim', .05), { ...fix, x: -.1, ry: T - .6, rx: .04, rz: .03, env: .8 });
      k(at('servisim', .9), { ...fix, x: -.1, ry: T - .28, rx: .04, rz: .03 });
      k(at('dekodim', -.12), { ...open, ry: T - .4, rx: .03, rz: -.03 });
      k(at('dekodim', 1), { ...open, ry: T - .22, rx: .03, rz: -.03 });
      k(at('dekodim', 1) + vh, { ...open, y: open.y + 1, ry: T - .1, rx: .03, rz: -.03 }, 'linear');
      const last = { s: fit(.5, .62), y: .15, rx: .04, rz: .05, env: .95 };
      k(box.dyqani.top - vh, { ...last, y: -.85, ry: T - .9 }, 'cut');
      k(box.dyqani.top, { ...last, ry: T - .34 }, 'linear');
      k(box.dyqani.top + vh, { ...last, y: 1.15, ry: T - .1 }, 'linear');
    }
  };
  const sample = y => {
    let i = 0; while (i < keys.length - 2 && y > keys[i + 1].y) i++;
    const a = keys[i], b = keys[i + 1], t = clamp((y - a.y) / (b.y - a.y || 1)), o = {};
    if (b.how === 'cut') return { ...(t < .5 ? a.p : b.p), cut: true };
    const u = b.how === 'linear' ? t : smooth(t);
    for (const f in a.p) o[f] = mix(a.p[f], b.p[f], u);
    return o;
  };

  let roomNow = '', seenCases = false;
  const choreograph = y => {
    // the wall colour changes as the next room arrives
    let c = ROOMS[sections[0].dataset.room], name = sections[0].dataset.room;
    for (let i = 1; i < sections.length; i++) {
      const s = sections[i], t = smooth(clamp((vh * .8 - (box[s.id].top - y)) / (vh * .5)));
      if (t <= 0) break;
      const n = ROOMS[s.dataset.room]; c = c.map((v, j) => mix(v, n[j], t)); if (t > .5) name = s.dataset.room;
    }
    root.style.setProperty('--room', `rgb(${c.map(round)})`);
    if (name !== roomNow) {
      root.dataset.room = roomNow = name;
      $('meta[name=theme-color]').content = `rgb(${ROOMS[name]})`;
    }
    let here = '';
    for (const s of sections) if (s.id && box[s.id].top - y < vh * .5) here = s.dataset.nav || s.id;
    for (const a of navLinks) a.hash === '#' + here ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current');
    // case photos: each one lands on top of the pile, the ones below sink back and darken
    if (!seenCases && y > box.aksesore.top - vh * 3) { seenCases = true; for (const s of shots) s.img.loading = 'eager'; }
    if (travel && abs(y - box.aksesore.top - travel / 2) < travel / 2 + vh * 1.2) {
      const q = (y - box.aksesore.top) / step, t = shots.map((s, i) => i ? clamp((q - i + .85) / .75) : 1);
      shots.forEach((s, i) => {
        const e = 1 - (1 - t[i]) ** 3, next = t[i + 1] ?? 0, under = t.slice(i + 1).reduce((a, b) => a + smooth(b), 0);
        const show = min(i ? smooth(clamp((t[i] - .42) / .28)) : 1, 1 - smooth(clamp((next - .12) / .28)));
        s.img.style.transform = `translate3d(0, ${((1 - e) * vh * 1.1).toFixed(1)}px, 0) rotate(${(s.lean + (1 - e) * s.lean * 3).toFixed(2)}deg) scale(${(1 - .035 * under).toFixed(4)})`;
        s.img.style.filter = under ? `brightness(${max(.4, 1 - .34 * under).toFixed(3)})` : '';
        s.cap.style.opacity = show; s.el.classList.toggle('top', show > .5);
      });
    }
    // words fade in and out with the scene they belong to
    for (const w of copies) {
      const b = box[w.sec.id || 'hero'], p = (y - b.top) / (b.h - vh > 9 ? b.h - vh : vh), f = .07 * 3 / (b.h / vh);
      const inn = clamp((p - w.at[0]) / f), out = clamp((w.at[1] + f - p) / f), o = smooth(min(inn, out));
      if (o === w.o) continue;
      w.o = o; w.el.style.opacity = o; w.el.style.pointerEvents = o < .5 ? 'none' : '';
      w.el.style.transform = calm ? '' : `translateY(${((1 - inn) * 36 - (1 - out) * 36).toFixed(1)}px)`;
    }
  };

  /* ---------- smooth scrolling ---------- */
  let lenis;
  const go = (y, now) => lenis && !now ? lenis.scrollTo(y, { duration: 1.6 }) : scrollTo({ top: y, behavior: calm || now ? 'auto' : 'smooth' });
  const LAND = { servisim: .55, dekodim: .25 };
  const landing = id => id === 'top' ? 0 : box[id].top + (LAND[id] ? (box[id].h - vh) * LAND[id] : 0);
  addEventListener('click', e => {
    const a = e.target.closest('a[href^="#"]'); if (!a || !root.classList.contains('live')) return;
    const id = a.hash.slice(1); if (id !== 'top' && !box[id]) return;
    e.preventDefault(); go(landing(id)); history.replaceState(null, '', id === 'top' ? '#' : a.hash);
  });
  // keyboard focus brings its scene into view
  addEventListener('focusin', e => {
    const c = travel ? shots.findIndex(s => s.el.contains(e.target)) : -1;
    if (c >= 0 && e.target.matches(':focus-visible')) return go(box.aksesore.top + step * c);
    const w = copies.find(w => w.el.contains(e.target)); if (!w || w.o > .5 || !e.target.matches(':focus-visible')) return;
    const b = box[w.sec.id || 'hero']; go(w.sec.id ? b.top + (b.h - vh) * clamp((w.at[0] + w.at[1]) / 2, .1, .9) : 0);
  });

  /* ---------- controls ---------- */
  let finish = 'burgundy', spinAt = -1e9, lockT = 0, lockDirty = true;
  $$('[name=finish]').forEach(r => r.addEventListener('change', () => {
    finish = r.value; spinAt = performance.now();
    wa($('#ask-finish'), `Përshëndetje! A e keni në gjendje iPhone 18 Pro Max 256 GB, ngjyra ${r.nextElementSibling.nextElementSibling.textContent}?`);
  }));
  const slider = $('#unlock'), slide = slider.parentElement, hint = slide.querySelector('span'), hintText = hint.textContent;
  let back = 0;
  const setLock = v => {
    slider.value = v; lockT = v / 100; lockDirty = true; slide.style.setProperty('--v', lockT);
    const done = v >= 99; slide.classList.toggle('done', done); hint.textContent = done ? 'U zhbllokua' : hintText;
    slider.setAttribute('aria-valuetext', done ? 'U zhbllokua' : 'I bllokuar');
  };
  slider.addEventListener('input', () => { cancelAnimationFrame(back); setLock(+slider.value); });
  slider.addEventListener('change', () => {
    const from = +slider.value, to = from > 82 ? 100 : 0, t0 = performance.now();
    if (from === to || document.activeElement === slider && slider.matches(':focus-visible') && from > 0 && from < 100 && !slide.matches(':hover')) return;
    const step = n => { const t = clamp((n - t0) / 420); setLock(mix(from, to, 1 - (1 - t) ** 4)); if (t < 1) back = requestAnimationFrame(step); };
    back = requestAnimationFrame(step);
  });

  /* ---------- 3D stage ---------- */
  const buildStage = async () => {
    await drawn;
    const [THREE, { mergeGeometries }] = await Promise.all([
      import('three'), import('three/addons/utils/BufferGeometryUtils.js'),
      Promise.all(['600', '700', '800'].map(w => document.fonts.load(`${w} 40px Figtree`, 'Dakië'))).catch(() => { })
    ]);
    const renderer = new THREE.WebGLRenderer({ canvas: $('#stage'), antialias: true, alpha: true, powerPreference: 'high-performance' });
    renderer.toneMapping = THREE.NeutralToneMapping;
    const kit = window.DakiKit(THREE, mergeGeometries), scene = new THREE.Scene();
    await kit.loadPhotos(window.DAKI_PHOTOS, renderer);
    scene.environment = kit.studio(renderer);
    $('#stage').addEventListener('webglcontextrestored', () => { scene.environment = kit.studio(renderer); });
    const sun = new THREE.DirectionalLight('#fff', 1.1); sun.position.set(-5, 9, 10); scene.add(sun);
    const VIEW = 10, camera = new THREE.PerspectiveCamera(24, 1, 1, 80);
    camera.position.z = VIEW / 2 / Math.tan(12 * PI / 180);

    const lockMap = kit.canvasTex(kit.SW, kit.SH, kit.screens.lock(0)), tenMap = kit.canvasTex(kit.SW, kit.SH, kit.screens.ten);
    const hero = kit.makePhone('burgundy', lockMap); scene.add(hero.group);
    const friends = [['black', -2], ['silver', -1], ['glacier', 1]].map(([f, off]) => { const p = kit.makePhone(f); scene.add(p.group); return { ...p, off }; });
    const shade = kit.shadowTex();
    const shadows = [hero, ...friends].map(p => {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: shade, transparent: true, depthWrite: false, opacity: .5 }));
      m.renderOrder = -1; scene.add(m); return m;
    });
    for (const p of [hero, ...friends]) p.group.rotation.order = 'XYZ';

    const target = Object.fromEntries(Object.entries(kit.FINISH).map(([k, v]) => [k, new THREE.Color(v)]));
    // where each repair sits on the real phone, in centimetres from its centre
    const SPOTS = { camera: [.42, 7.42], board: [2.3, 4.7], screen: [1.5, 1.5], battery: [.4, -2.3], body: [3.84, -5.9] };
    const labels = $$('.parts li').map(el => ({ el, at: SPOTS[el.dataset.part] })), v = new THREE.Vector3();
    let cur = null, last = 0, blank = false, painted = finish, mx = 0, my = 0, px = 0, py = 0, ten = false, mended = -1, damage = 0;
    if (matchMedia('(pointer: fine)').matches && !calm) addEventListener('pointermove', e => { mx = e.clientX / vw - .5; my = e.clientY / vh - .5; }, { passive: true });

    const resize = () => {
      const w = root.clientWidth, h = $('.canvas').clientHeight;
      renderer.setPixelRatio(min(devicePixelRatio, 2)); renderer.setSize(w, h, false);
      camera.aspect = w / h; camera.updateProjectionMatrix(); cur = null;
    };
    const place = (p, x, y, z, s, rx, ry, rz) => {
      p.group.position.set(x * VIEW * camera.aspect, y * VIEW, z); p.group.scale.setScalar(s * VIEW / kit.PH); p.group.rotation.set(rx, ry, rz);
    };
    const draw = (now, y) => {
      const dt = min(.05, (now - last) / 1000 || .016); last = now;
      const goal = sample(y);
      if (!cur || goal.cut || abs(goal.y - cur.y) > 1.5) cur = { ...goal };
      const k = calm ? 1 : 1 - exp(-dt * 10);
      for (const f in cur) if (f !== 'cut') cur[f] = mix(cur[f], goal[f], k);
      // as the logo opens, the front phone turns to face you and the others come up beside it
      const rise = 1 - (1 - clamp((now - openAt - 120) / 1700)) ** 4, fan = cur.fan * rise;
      if (abs(cur.y) > .98 && cur.fan < .01) { if (!blank) { renderer.clear(); blank = true; } return; }
      blank = false;

      px = mix(px, mx, 1 - exp(-dt * 5)); py = mix(py, my, 1 - exp(-dt * 5));
      const t = now / 1000, float = calm ? 0 : 1, sp = clamp((now - spinAt) / 1300), spin = calm ? 0 : -2 * PI * (1 - (1 - (1 - sp) ** 4));
      const ry = cur.ry + px * .26 + sin(t * .55) * .025 * float + spin - (1 - rise) * 1.5, rx = cur.rx + py * .14, bob = sin(t * .9) * .005 * float;
      place(hero, cur.x, cur.y + bob, 0, cur.s * (.86 + .14 * rise), rx, ry, cur.rz);

      // phone colour
      // the photo changes while the phone has its back turned
      if (painted !== finish && (calm || sp > .16)) { hero.wear(painted = finish); }
      hero.color.lerp(target[painted], calm ? 1 : 1 - exp(-dt * 14)); hero.paint(hero.color);
      hero.own.photo.emissiveIntensity = .8 + .22 * max(0, -cos(ry) * cos(rx));
      scene.environmentIntensity = cur.env; sun.intensity = cur.env;

      // the other three stand next to it on the wall, then step out
      const u = 1 - (land ? fan : cur.fan), h0 = keys[0].p, gap = h0.s * .477 * (land ? .62 : .56) / camera.aspect;
      friends.forEach((f, i) => {
        f.group.visible = fan > .004; if (!f.group.visible) return;
        const b = sin(t * .9 + f.off) * .005 * float;
        place(f, h0.x + f.off * gap * (land ? 1 : rise) * (1 + u * .5), h0.y + b - u * (1.5 + abs(f.off) * .12), -abs(f.off) * 1.15, h0.s, h0.rx + py * .14, h0.ry + px * .26 + sin(t * .55 + f.off) * .025 * float, h0.rz + f.off * u * .1);
      });
      [hero, ...friends].forEach((p, i) => {
        const m = shadows[i], s = p.group.scale.x; m.visible = fan > .02 && p.group.visible; if (!m.visible) return;
        m.position.set(p.group.position.x + .42 * s * 1.6, p.group.position.y - .75 * s * 1.6, p.group.position.z - 1.5);
        m.scale.set(kit.PW * s * 1.94, kit.PH * s * 1.36, 1); m.rotation.z = -p.group.rotation.z; m.material.opacity = .55 * fan ** 3;
      });

      // screen content
      const wantTen = y > (box.produktet.top + box.dyqani.top) / 2;
      if (wantTen !== ten) { ten = wantTen; hero.own.display.emissiveMap = ten ? tenMap : lockMap; }
      const mend = smooth(clamp((y - box.dekodim.top + vh * .75) / (vh * .55)));
      if (mend !== mended) { mended = mend; lockDirty = true; }
      // the cracks close while the repair section scrolls by
      const p = (y - box.servisim.top) / (box.servisim.h - vh), c = p > -.38 && sp >= 1 ? 1 - smooth(clamp((p - .26) / .42)) : 0;
      if (c !== damage) { damage = c; lockDirty = true; }
      if (lockDirty) { lockMap.redraw(kit.screens.lock(lockT, mend, damage)); lockDirty = false; }

      renderer.render(scene, camera);

      // labels stay beside the phone, each with a line to its part
      const show = min(clamp((p - .08) / .1), clamp((1 - p) / .06));
      const px2 = (a, b) => { hero.group.localToWorld(v.set(a, b, .45)).project(camera); return [(v.x + 1) / 2 * vw, (1 - v.y) / 2 * $('.canvas').clientHeight]; };
      for (const l of labels) {
        l.el.style.opacity = show; if (!show) continue;
        const [X, Y] = px2(...l.at), edge = px2(kit.PW / 2, l.at[1])[0] + (land ? 44 : 20);
        l.el.style.transform = `translate(${edge.toFixed(1)}px, ${Y.toFixed(1)}px) translate(0, -50%)`; l.el.style.setProperty('--to', `${(edge - X - 10).toFixed(1)}px`);
      }
    };
    resize();
    // compile everything before the first visible frame so scrolling never hitches
    renderer.compile(scene, camera); renderer.render(scene, camera);
    return { draw, resize };
  };

  /* ---------- run ---------- */
  measure();
  if (!calm && window.Lenis) { lenis = new Lenis({ lerp: .11, wheelMultiplier: 1 }); }
  if (location.hash && box[location.hash.slice(1)]) requestAnimationFrame(() => go(landing(location.hash.slice(1)), true));
  let seenY = -1;
  const frame = now => {
    lenis?.raf(now);
    const y = scrollY;
    if (y !== seenY) { choreograph(y); seenY = y; }
    if (stage) { stage.draw(now, y); if (!root.classList.contains('ready')) { root.classList.add('ready'); requestAnimationFrame(openUp); } }
    requestAnimationFrame(frame);
  };
  let w0 = innerWidth, h0 = innerHeight;
  const relayout = () => { measure(); stage?.resize(); seenY = -1; };
  addEventListener('resize', () => {
    // phone browsers resize when the address bar hides; ignore that so nothing jumps
    if (innerWidth === w0 && abs(innerHeight - h0) < 130 && matchMedia('(pointer: coarse)').matches) return;
    w0 = innerWidth; h0 = innerHeight; relayout();
  });
  new ResizeObserver(() => { const h = sections.at(-1).offsetTop; if (h !== box.dyqani.top) relayout(); }).observe($('main'));
  requestAnimationFrame(frame);
  buildStage().then(s => { stage = s; }).catch(err => {
    openUp();
    console.warn('3D nuk u ngarkua, po shfaqen fotot:', err);
    root.classList.remove('live'); $$('.copy').forEach(c => c.removeAttribute('style')); root.style.removeProperty('--room');
    copies.length = 0; lenis?.destroy(); lenis = null;
  });
})();
