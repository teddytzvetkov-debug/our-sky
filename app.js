(() => {
'use strict';
const A = window.Astronomy, SKY = window.SKY, C = window.CONTENT;
const D2R = Math.PI / 180, R2D = 180 / Math.PI, TAU = Math.PI * 2;
const $ = s => document.querySelector(s);
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const wrap = a => ((a % 360) + 360) % 360;
const angDiff = (a, b) => ((b - a + 540) % 360) - 180;

const cv = $('#sky'), ctx = cv.getContext('2d');
let W = 0, H = 0, DPR = 1;
function resize() {
  DPR = Math.min(window.devicePixelRatio || 1, 2);
  W = innerWidth; H = innerHeight;
  cv.width = Math.round(W * DPR); cv.height = Math.round(H * DPR);
  ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
}
addEventListener('resize', resize); resize();

// ---------------------------------------------------------------- astronomy
function easternDate(dateStr, timeStr) {           // EST (UTC-5): Nov/Dec are all standard time
  const [y, m, d] = dateStr.split('-').map(Number), [hh, mm] = timeStr.split(':').map(Number);
  return new Date(Date.UTC(y, m - 1, d, hh + 5, mm));
}
function lst(date, lon) {
  const d = date.getTime() / 86400000 + 2440587.5 - 2451545;
  return wrap(280.46061837 + 360.98564736629 * d + lon);
}
// equatorial (deg) -> horizon unit vector [East, North, Up]
function eqVec(ra, dec, L, lat) {
  const h = (L - ra) * D2R, de = dec * D2R, p = lat * D2R;
  const cd = Math.cos(de), sd = Math.sin(de), ch = Math.cos(h), sh = Math.sin(h), sp = Math.sin(p), cp = Math.cos(p);
  return [-cd * sh, sd * cp - cd * sp * ch, sd * sp + cd * cp * ch];
}
const aaVec = (az, alt) => { const a = az * D2R, h = alt * D2R; return [Math.sin(a) * Math.cos(h), Math.cos(a) * Math.cos(h), Math.sin(h)]; };
const vecAA = v => ({ az: wrap(Math.atan2(v[0], v[1]) * R2D), alt: Math.asin(clamp(v[2], -1, 1)) * R2D });

function bvColor(bv) {
  if (bv < 0) return '#b6c8ff'; if (bv < .3) return '#d4dfff'; if (bv < .6) return '#f6f6ff';
  if (bv < 1) return '#fff3e6'; if (bv < 1.4) return '#ffd9ad'; return '#ffc47e';
}
function rng(seed) { return () => (seed = (seed * 16807) % 2147483647) / 2147483647; }
function gauss(r) { return Math.sqrt(-2 * Math.log(r() + 1e-9)) * Math.cos(TAU * r()); }

// Milky Way: soft puffs scattered along the galactic plane (J2000 RA/Dec)
const MW = (() => {
  const r = rng(11), rv = (ra, de) => [Math.cos(de * D2R) * Math.cos(ra * D2R), Math.cos(de * D2R) * Math.sin(ra * D2R), Math.sin(de * D2R)];
  const gc = rv(266.405, -28.936), gp = rv(192.859, 27.128);
  const t = [gp[1] * gc[2] - gp[2] * gc[1], gp[2] * gc[0] - gp[0] * gc[2], gp[0] * gc[1] - gp[1] * gc[0]];
  const out = [];
  for (let i = 0; i < 1100; i++) {
    const l = r() * TAU, cen = Math.pow(Math.cos(l) * .5 + .5, 2), b = gauss(r) * (3.5 + 5 * cen) * D2R, cb = Math.cos(b);
    const v = [0, 1, 2].map(k => cb * Math.cos(l) * gc[k] + cb * Math.sin(l) * t[k] + Math.sin(b) * gp[k]);
    out.push({ ra: wrap(Math.atan2(v[1], v[0]) * R2D), dec: Math.asin(v[2]) * R2D, a: .05 + .09 * cen, s: (4 + 7 * r()) * D2R });
  }
  return out;
})();

// Georgia pine treeline, heights in degrees every 0.5 deg of azimuth
const TREES = (() => {
  const r = rng(5), n = 720, h = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const base = 1.6 + .9 * Math.sin(i * .021) + .6 * Math.sin(i * .067 + 2) + .35 * Math.sin(i * .19 + 1);
    h[i] = Math.max(.5, base + (r() < .28 ? r() * 2.4 : r() * .4));
  }
  return h;
})();
const treeAt = az => TREES[Math.round(wrap(az) * 2) % 720];

// ---------------------------------------------------------------- state
const S = {
  ch: null, date: null, view: { az: 180, alt: 30, fov: 80 }, tv: { az: 180, alt: 30 }, fovT: 80, vel: { az: 0, alt: 0 }, slew: null,
  stars: [], figs: [], cons: {}, bodies: {}, mw: [], clouds: [],
  day: 0, dayT: 0, cloud: 0, cloudT: 0, sel: null, items: [], idx: 0,
  gyro: false, gyroTarget: null, compassOffset: null, live: false, lastLive: 0
};

function chapterDate(ch) {
  if (ch.live) {
    const now = new Date(), start = easternDate(ch.date, '00:00');
    if (now >= start && now - start < 30 * 3600e3) { S.live = true; return now; }
  }
  S.live = false;
  return easternDate(ch.date, ch.time);
}

function buildSky() {
  const ch = S.ch, L = lst(S.date, ch.lon), lat = ch.lat;
  S.stars = SKY.stars.map(([ra, dec, mag, bv]) => ({ v: eqVec(ra, dec, L, lat), mag, c: bvColor(bv), tw: Math.random() * TAU, sp: 1 + Math.random() * 2 }));
  S.figs = Object.entries(SKY.lines).map(([id, ls]) => ({ id, ls: ls.map(l => l.map(([ra, dec]) => eqVec(ra, dec, L, lat))) }));
  S.cons = {};
  for (const [id, n] of Object.entries(SKY.names)) { const v = eqVec(n.c[0], n.c[1], L, lat); S.cons[id] = { id, name: n.n, v, ...vecAA(v) }; }
  S.mw = MW.map(p => ({ v: eqVec(p.ra, p.dec, L, lat), a: p.a, s: p.s }));
  const obs = new A.Observer(ch.lat, ch.lon, 300);
  S.bodies = {};
  for (const b of ['Sun', 'Moon', 'Mercury', 'Venus', 'Mars', 'Jupiter', 'Saturn']) {
    const eq = A.Equator(b, S.date, obs, false, true);   // J2000, topocentric: same frame as the star catalog
    const v = eqVec(eq.ra * 15, eq.dec, L, lat), ill = A.Illumination(b, S.date);
    S.bodies[b] = { id: b, v, ...vecAA(v), mag: ill.mag, frac: ill.phase_fraction };
  }
  if (ch.mode === 'clouds') {
    const r = rng(3); S.clouds = [];
    for (let i = 0; i < 34; i++) S.clouds.push({ az: r() * 360, alt: 6 + Math.pow(r(), .8) * 80, rad: (9 + r() * 16) * D2R, a: .55 + r() * .35, sp: .4 + r() * .6 });
  }
}

// ---------------------------------------------------------------- projection (stereographic)
let F, RV, U, SC;
function setBasis() {
  const a = S.view.az * D2R, h = S.view.alt * D2R, sa = Math.sin(a), ca = Math.cos(a), sh = Math.sin(h), chh = Math.cos(h);
  F = [sa * chh, ca * chh, sh]; RV = [ca, -sa, 0]; U = [-sa * sh, -ca * sh, chh];
  SC = (Math.min(W, H) * .5) / (2 * Math.tan(S.view.fov * D2R / 4));
}
function proj(v, zmin = -.25) {
  const z = v[0] * F[0] + v[1] * F[1] + v[2] * F[2];
  if (z < zmin) return null;
  const x = v[0] * RV[0] + v[1] * RV[1], y = v[0] * U[0] + v[1] * U[1] + v[2] * U[2], k = 2 * SC / (1 + z);
  return [W / 2 + x * k, H / 2 - y * k, k];
}
const onScreen = (p, m = 20) => p && p[0] > -m && p[0] < W + m && p[1] > -m && p[1] < H + m;

// sprites
function sprite(size, stops) {
  const c = document.createElement('canvas'); c.width = c.height = size;
  const g = c.getContext('2d'), gr = g.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  stops.forEach(([o, col]) => gr.addColorStop(o, col)); g.fillStyle = gr; g.fillRect(0, 0, size, size); return c;
}
const GLOW = sprite(64, [[0, 'rgba(255,255,255,.9)'], [.15, 'rgba(255,255,255,.35)'], [1, 'rgba(255,255,255,0)']]);
const MWS = sprite(64, [[0, 'rgba(190,200,255,1)'], [1, 'rgba(190,200,255,0)']]);
const CLOUD = sprite(128, [[0, 'rgba(58,62,74,1)'], [.55, 'rgba(48,52,64,.75)'], [1, 'rgba(40,44,56,0)']]);

// ---------------------------------------------------------------- drawing
function draw(t) {
  const day = S.day, night = 1 - day;
  // background
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, '#03050c'); g.addColorStop(1, '#0c1424');
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);

  if (night > .01) {
    // milky way
    ctx.globalCompositeOperation = 'lighter';
    for (const m of S.mw) {
      const p = proj(m.v); if (!onScreen(p, 200)) continue;
      const r = m.s * p[2]; ctx.globalAlpha = m.a * .3 * night * (S.view.fov > 60 ? 1 : .7);
      ctx.drawImage(MWS, p[0] - r, p[1] - r, r * 2, r * 2);
    }
    ctx.globalCompositeOperation = 'source-over';

    // constellation lines
    const selId = S.sel && S.sel.type === 'con' ? S.sel.id : null;
    ctx.lineCap = 'round';
    for (const f of S.figs) {
      const isSel = f.id === selId, isHint = f.id === S.hintId && performance.now() < S.hintUntil;
      ctx.strokeStyle = isSel ? 'rgba(255,214,160,.95)' : isHint ? `rgba(255,150,180,${.55 + .4 * Math.sin(t * 5)})` : 'rgba(150,175,235,.30)';
      ctx.lineWidth = isSel || isHint ? 2 : 1;
      ctx.globalAlpha = isHint ? 1 : night * (selId && !isSel ? .55 : 1);
      ctx.beginPath();
      for (const l of f.ls) for (let i = 0; i < l.length - 1; i++) {
        const a = proj(l[i]), b = proj(l[i + 1]); if (!a || !b) continue;
        if (!onScreen(a, 400) && !onScreen(b, 400)) continue;
        ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]);
      }
      ctx.stroke();
    }

    // stars
    const zb = Math.sqrt(clamp(80 / S.view.fov, .8, 2.2));
    for (const s of S.stars) {
      const p = proj(s.v); if (!onScreen(p, 6)) continue;
      const m = s.mag, r = Math.max(.5, (5.9 - m) * .48) * zb;
      const tw = .9 + .1 * Math.sin(t * s.sp * .7 + s.tw);
      ctx.globalAlpha = clamp(.22 + (5.9 - m) * .2, 0, 1) * tw * night;
      ctx.fillStyle = s.c; ctx.beginPath(); ctx.arc(p[0], p[1], r, 0, TAU); ctx.fill();
      if (m < 1.8) { const gr = r * 7; ctx.globalAlpha = .28 * tw * night; ctx.drawImage(GLOW, p[0] - gr, p[1] - gr, gr * 2, gr * 2); }
    }

    // constellation names
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    for (const c of Object.values(S.cons)) {
      if (c.alt < (loveSet(S.ch)[c.id] ? 1 : 4)) continue;
      const p = proj(c.v); if (!onScreen(p, 0)) continue;
      const isSel = c.id === selId, loved = loveSet(S.ch)[c.id] && found.has(S.ch.id + ':' + c.id);
      ctx.globalAlpha = night * (isSel || loved ? 1 : .5);
      ctx.fillStyle = loved ? '#ffa3b8' : isSel ? '#ffdcaa' : '#a9b8dc';
      ctx.font = isSel ? '500 13px Inter, sans-serif' : '400 10px Inter, sans-serif';
      ctx.fillText((loved ? '\u2665 ' : '') + c.name.toUpperCase(), p[0], p[1]);
    }
  }

  // sun, moon, planets
  drawBodies(night);

  // daylight
  if (day > .01) {
    const sun = S.bodies.Sun, sp = proj(sun.v, -.9);
    const dg = ctx.createLinearGradient(0, 0, 0, H);
    dg.addColorStop(0, '#2f6fb8'); dg.addColorStop(.6, '#6fa3d8'); dg.addColorStop(1, '#bcd6ee');
    ctx.globalAlpha = day; ctx.fillStyle = dg; ctx.fillRect(0, 0, W, H);
    if (sp && sun.alt > -2) {
      const r = 26 * D2R * sp[2];
      ctx.globalCompositeOperation = 'lighter';
      ctx.drawImage(GLOW, sp[0] - r, sp[1] - r, r * 2, r * 2);
      ctx.globalCompositeOperation = 'source-over';
      ctx.fillStyle = '#fffdf3'; ctx.beginPath(); ctx.arc(sp[0], sp[1], 9, 0, TAU); ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  // clouds
  if (S.cloud > .01) {
    ctx.globalAlpha = 1;
    ctx.fillStyle = `rgba(22,25,33,${.55 * S.cloud})`; ctx.fillRect(0, 0, W, H);
    for (const c of S.clouds) {
      const p = proj(aaVec(c.az + t * c.sp, c.alt), -.4); if (!onScreen(p, 600)) continue;
      const r = c.rad * p[2] * 1.4; ctx.globalAlpha = c.a * S.cloud;
      ctx.drawImage(CLOUD, p[0] - r, p[1] - r * .6, r * 2, r * 1.2);
    }
    ctx.globalAlpha = 1;
  }

  drawGround(day);
  drawCardinals(day);
  ctx.globalAlpha = 1;
}

function drawBodies(night) {
  ctx.textAlign = 'center'; ctx.textBaseline = 'top';
  for (const b of Object.values(S.bodies)) {
    if (b.id === 'Sun' && (S.ch.mode !== 'day' || b.alt < 0)) continue;
    const p = proj(b.v); if (!onScreen(p, 30)) continue;
    if (b.id === 'Sun') {                 // daylight switched off: show where the Sun is
      const isSel = S.sel && S.sel.id === 'Sun';
      ctx.globalAlpha = night * .6; ctx.drawImage(GLOW, p[0] - 40, p[1] - 40, 80, 80);
      ctx.globalAlpha = night; ctx.strokeStyle = '#ffd27a'; ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.arc(p[0], p[1], 7, 0, TAU); ctx.stroke();
      ctx.fillStyle = '#ffd27a'; ctx.beginPath(); ctx.arc(p[0], p[1], 2.5, 0, TAU); ctx.fill();
      ctx.fillStyle = isSel ? '#ffdcaa' : '#f1e3c8'; ctx.font = '400 11px Inter, sans-serif';
      ctx.fillText('Sun', p[0], p[1] + 12); continue;
    }
    const isSel = S.sel && S.sel.type === 'body' && S.sel.id === b.id;
    const vis = b.id === 'Moon' ? Math.max(night, .35) : night;
    if (vis < .02) continue;
    if (b.id === 'Moon') drawMoon(b, p, vis);
    else {
      const r = clamp(3.2 - b.mag * .55, 1.6, 4.6);
      ctx.globalAlpha = vis * .5; const gr = r * 6;
      ctx.drawImage(GLOW, p[0] - gr, p[1] - gr, gr * 2, gr * 2);
      ctx.globalAlpha = vis; ctx.fillStyle = b.id === 'Mars' ? '#ffb08a' : b.id === 'Saturn' ? '#f3e2b6' : '#fff8ea';
      ctx.beginPath(); ctx.arc(p[0], p[1], r, 0, TAU); ctx.fill();
    }
    ctx.globalAlpha = vis * (isSel ? 1 : .8);
    ctx.fillStyle = isSel ? '#ffdcaa' : '#f1e3c8'; ctx.font = (isSel ? '500 13px' : '400 11px') + ' Inter, sans-serif';
    ctx.fillText(b.id, p[0], p[1] + (b.id === 'Moon' ? 16 : 10));
    if (isSel) { ctx.strokeStyle = 'rgba(255,214,160,.8)'; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.arc(p[0], p[1], 20, 0, TAU); ctx.stroke(); }
  }
  ctx.globalAlpha = 1;
}

function drawMoon(b, p, vis) {
  const r = 10, k = b.frac;
  // direction toward the sun on screen
  const s = S.bodies.Sun.v, m = b.v, q = [m[0] + .05 * (s[0] - m[0]), m[1] + .05 * (s[1] - m[1]), m[2] + .05 * (s[2] - m[2])];
  const pq = proj(q, -.9); const ang = pq ? Math.atan2(pq[1] - p[1], pq[0] - p[0]) : 0;
  ctx.save(); ctx.translate(p[0], p[1]); ctx.rotate(ang);
  ctx.globalAlpha = vis * .45; const gr = r * 5; ctx.drawImage(GLOW, -gr, -gr, gr * 2, gr * 2);
  ctx.globalAlpha = vis;
  ctx.fillStyle = 'rgba(40,44,56,.9)'; ctx.beginPath(); ctx.arc(0, 0, r, 0, TAU); ctx.fill();
  ctx.fillStyle = '#f4efe2';
  ctx.beginPath(); ctx.arc(0, 0, r, -Math.PI / 2, Math.PI / 2); // lit half faces the sun (+x)
  ctx.ellipse(0, 0, Math.abs(1 - 2 * k) * r, r, 0, Math.PI / 2, -Math.PI / 2, k < .5);
  ctx.fill();
  ctx.restore();
}

function drawGround(day) {
  const col = day > .5 ? '#0d1410' : '#05070a';
  // Sample the treeline at FIXED azimuths (a 0.5-degree grid locked to the ground, not to the
  // camera) so the silhouette moves as one solid shape instead of re-sampling and jittering.
  // Looking well above the horizon, the whole horizon fits on the projection as a closed loop:
  // sky is inside it, ground is everything outside. Near or below the horizon, use a wide arc
  // and close it far below the screen.
  const loop = S.view.alt > 15, span = loop ? 180 : 150;
  const start = Math.floor((S.view.az - span) * 2) / 2, end = S.view.az + span - (loop ? .5 : 0), top = [], hz = [];
  for (let az = start; az <= end; az += .5) {
    const a = proj(aaVec(az, treeAt(az)), -.985), h = proj(aaVec(az, 0), -.985);
    if (a) top.push(a); if (h) hz.push(h);
  }
  if (top.length < 2) { ctx.fillStyle = col; ctx.fillRect(0, 0, W, H); return; }
  // light-pollution / daylight haze: many faint strokes of shrinking width = smooth glow
  ctx.save(); ctx.lineJoin = 'round'; ctx.lineCap = 'round';
  ctx.strokeStyle = day > .5 ? 'rgb(225,238,248)' : 'rgb(130,100,82)';
  ctx.beginPath(); hz.forEach((p, i) => i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1])); if (loop) ctx.closePath();
  const gain = day > .5 ? 1.4 : 1 + S.cloud;
  for (let i = 0; i < 14; i++) { ctx.lineWidth = 260 * Math.pow(.8, i); ctx.globalAlpha = .022 * gain; ctx.stroke(); }
  ctx.restore();
  ctx.globalAlpha = 1; ctx.fillStyle = col; ctx.beginPath();
  top.forEach((p, i) => i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1]));
  if (loop) { ctx.closePath(); ctx.rect(-10, -10, W + 20, H + 20); ctx.fill('evenodd'); return; }
  const far = Math.max(H, ...top.map(p => p[1])) + H * 3;
  ctx.lineTo(top[top.length - 1][0], far); ctx.lineTo(top[0][0], far); ctx.closePath(); ctx.fill();
}

function drawCardinals(day) {
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.font = '500 12px Inter, sans-serif';
  [['N', 0], ['NE', 45], ['E', 90], ['SE', 135], ['S', 180], ['SW', 225], ['W', 270], ['NW', 315]].forEach(([n, az]) => {
    const p = proj(aaVec(az, -4)); if (!onScreen(p)) return;
    ctx.globalAlpha = n.length === 1 ? .8 : .45; ctx.fillStyle = n === 'N' ? '#e8c79a' : '#c9c2b4';
    ctx.fillText(n, p[0], p[1]);
  });
  ctx.globalAlpha = 1;
}

// ---------------------------------------------------------------- loop
let lastT = 0;
function frame(ts) {
  requestAnimationFrame(frame);
  const t = ts / 1000, dt = Math.min(.05, t - lastT || .016); lastT = t;
  if (!S.ch) return;
  if (S.live && Date.now() - S.lastLive > 30000) { S.lastLive = Date.now(); S.date = new Date(); buildSky(); updateHudMeta(); }
  // fades
  S.day += (S.dayT - S.day) * Math.min(1, dt * 2.2);
  S.cloud += (S.cloudT - S.cloud) * Math.min(1, dt * 1.8);
  // motion
  if (S.gyro && S.gyroTarget) {
    S.view.az = wrap(S.view.az + angDiff(S.view.az, S.gyroTarget.az) * Math.min(1, dt * 8));
    S.view.alt += (S.gyroTarget.alt - S.view.alt) * Math.min(1, dt * 8);
  } else if (S.slew) {
    const da = angDiff(S.view.az, S.slew.az), dh = S.slew.alt - S.view.alt, f = Math.min(1, dt * 3.5);
    S.view.az = wrap(S.view.az + da * f); S.view.alt += dh * f;
    if (Math.abs(da) < .05 && Math.abs(dh) < .05) S.slew = null;
  } else {
    if (!drag) {                                   // glide after letting go
      S.tv.az = wrap(S.tv.az + S.vel.az * dt); S.tv.alt += S.vel.alt * dt;
      const decay = Math.pow(.03, dt); S.vel.az *= decay; S.vel.alt *= decay;
    }
    S.tv.alt = clamp(S.tv.alt, -15, 85);
    const f = 1 - Math.exp(-dt * 24);              // ease the camera toward the target
    S.view.az = wrap(S.view.az + angDiff(S.view.az, S.tv.az) * f); S.view.alt += (S.tv.alt - S.view.alt) * f;
  }
  if (S.gyro || S.slew) S.tv = { az: S.view.az, alt: S.view.alt };
  S.view.fov += (S.fovT - S.view.fov) * (1 - Math.exp(-dt * 10));
  S.view.alt = clamp(S.view.alt, -15, 85);
  setBasis(); draw(t);
}
requestAnimationFrame(frame);
window.__ourSky = { S, proj, setBasis };   // test hook

// ---------------------------------------------------------------- input
const DRAG_SENSITIVITY = 1.45;   // how far the sky moves per finger movement (was 1.05)
const ptrs = new Map(); let drag = null, pinch = null;
cv.addEventListener('pointerdown', e => {
  cv.setPointerCapture(e.pointerId); ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY });
  if (S.slew) { S.slew = null; S.tv = { az: S.view.az, alt: S.view.alt }; }
  S.vel = { az: 0, alt: 0 };
  if (ptrs.size === 1) drag = { x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY, t0: performance.now(), lt: performance.now(), moved: 0 };
  if (ptrs.size === 2) { const [a, b] = [...ptrs.values()]; pinch = { d: Math.hypot(a.x - b.x, a.y - b.y), fov: S.fovT }; drag = null; }
  hideHint();
});
cv.addEventListener('pointermove', e => {
  if (!ptrs.has(e.pointerId)) return;
  ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY });
  if (pinch && ptrs.size === 2) {
    const [a, b] = [...ptrs.values()];
    S.fovT = clamp(pinch.fov * pinch.d / Math.max(10, Math.hypot(a.x - b.x, a.y - b.y)), 25, 120);
  } else if (drag && !S.gyro) {
    const dx = e.clientX - drag.x, dy = e.clientY - drag.y, now = performance.now();
    const k = 1 / (SC * 2) * R2D * DRAG_SENSITIVITY;
    S.tv.az = wrap(S.tv.az - dx * k); S.tv.alt = clamp(S.tv.alt + dy * k, -15, 85);
    const dtm = Math.max(8, now - drag.lt) / 1000, s = .35;   // smoothed release velocity
    S.vel = { az: S.vel.az * (1 - s) + (-dx * k / dtm * .6) * s, alt: S.vel.alt * (1 - s) + (dy * k / dtm * .6) * s };
    drag.x = e.clientX; drag.y = e.clientY; drag.lt = now; drag.moved += Math.abs(dx) + Math.abs(dy);
  }
});
function endPtr(e) {
  if (!ptrs.has(e.pointerId)) return;
  ptrs.delete(e.pointerId);
  if (drag && ptrs.size === 0) {
    if (drag.moved < 10 && performance.now() - drag.t0 < 450) { S.vel = { az: 0, alt: 0 }; onTap(e.clientX, e.clientY); }
    else if (performance.now() - drag.lt > 80) S.vel = { az: 0, alt: 0 };
    drag = null;
  }
  if (ptrs.size < 2) pinch = null;
}
cv.addEventListener('pointerup', endPtr); cv.addEventListener('pointercancel', endPtr);
cv.addEventListener('wheel', e => {
  e.preventDefault();
  const d = clamp(e.deltaMode === 1 ? e.deltaY * 16 : e.deltaY, -120, 120);   // tame big mouse-wheel notches
  S.fovT = clamp(S.fovT * Math.exp(d * .0012), 25, 120);
}, { passive: false });

function segDist(x, y, a, b) {
  const dx = b[0] - a[0], dy = b[1] - a[1], l = dx * dx + dy * dy;
  const t = l ? clamp(((x - a[0]) * dx + (y - a[1]) * dy) / l, 0, 1) : 0;
  return Math.hypot(x - a[0] - t * dx, y - a[1] - t * dy);
}
function pick(x, y) {
  let best = null, bd = 1e9;
  for (const b of Object.values(S.bodies)) {
    if (b.alt < -.5) continue;
    if (b.id === 'Sun' && S.ch.mode !== 'day') continue;
    const p = proj(b.v, -.9); if (!p) continue;
    const d = Math.hypot(p[0] - x, p[1] - y);
    if (d < 34 && d < bd) { bd = d; best = { type: 'body', id: b.id }; }
  }
  if (best || S.day > .5) return best;
  for (const f of S.figs) {
    if (S.cons[f.id].alt < -3) continue;
    for (const l of f.ls) for (let i = 0; i < l.length - 1; i++) {
      const a = proj(l[i]), b = proj(l[i + 1]); if (!a || !b) continue;
      const d = segDist(x, y, a, b); if (d < bd) { bd = d; best = { type: 'con', id: f.id }; }
    }
  }
  if (bd < 36) return best;
  for (const c of Object.values(S.cons)) {
    if (c.alt < 3) continue; const p = proj(c.v); if (!p) continue;
    const d = Math.hypot(p[0] - x, p[1] - y); if (d < 55 && d < bd) { bd = d; best = { type: 'con', id: c.id }; }
  }
  return bd < 55 ? best : null;
}
function onTap(x, y) {
  const it = pick(x, y);
  if (!it) {
    if (S.day > .5) flashHint('Turn off the daylight to see the stars');
    else closeCard();
    return;
  }
  let i = S.items.findIndex(o => o.type === it.type && o.id === it.id);
  if (i < 0) { S.items.push(it); sortItems(); i = S.items.findIndex(o => o.type === it.type && o.id === it.id); }
  showItem(i, 0, false, [x, y]);
}

// ---------------------------------------------------------------- items & card
function itemPos(it) { return it.type === 'con' ? S.cons[it.id] : S.bodies[it.id]; }
function sortItems() { S.items.sort((a, b) => itemPos(a).az - itemPos(b).az); }
function buildItems() {
  S.items = [];
  for (const b of Object.values(S.bodies)) {
    if (b.alt < 2) continue;
    if (b.id === 'Sun' && S.ch.mode !== 'day') continue;
    S.items.push({ type: 'body', id: b.id });
  }
  for (const c of Object.values(S.cons)) if ((c.alt > 10 && C.facts[c.id]) || (c.alt > 0 && loveSet(S.ch)[c.id])) S.items.push({ type: 'con', id: c.id });
  sortItems();
}
const DIRS = ['north', 'northeast', 'east', 'southeast', 'south', 'southwest', 'west', 'northwest'];
function dirText(az, alt) {
  if (alt > 78) return 'straight overhead';
  return `look ${DIRS[Math.round(az / 45) % 8]}, ${Math.max(5, Math.round(alt / 5) * 5)}\u00b0 up`;
}
function cardData(it) {
  if (it.type === 'con') {
    const c = S.cons[it.id], f = C.facts[it.id] || {};
    return { k: 'Constellation \u00b7 ' + dirText(c.az, c.alt), t: c.name, s: f.m || '', b: f.f || 'One of the 88 constellations astronomers use to map the sky.' };
  }
  const b = S.bodies[it.id], base = C.bodies[it.id] || {}, note = (S.ch.notes || {})[it.id];
  const kind = it.id === 'Sun' ? 'Our star' : it.id === 'Moon' ? 'The Moon' : 'Planet';
  const sub = it.id === 'Moon' ? `${Math.round(b.frac * 100)}% lit` : base.m || '';
  return { k: kind + ' \u00b7 ' + dirText(b.az, b.alt), t: it.id, s: sub, b: note || base.f || '' };
}
const card = $('#card'), cardBody = $('#cardBody');
// ---------------------------------------------------------------- hidden love stories
const LOVE_KEY = 'oursky-found-v1';
if (/[?&]reset\b/.test(location.search)) localStorage.removeItem(LOVE_KEY);   // open with ?reset to start over
const found = new Set(JSON.parse(localStorage.getItem(LOVE_KEY) || '[]'));
const loveSet = ch => (C.love || {})[ch.id] || {};
const loveOf = it => it && it.type === 'con' && S.ch ? loveSet(S.ch)[it.id] : null;
const loveTotal = () => C.chapters.reduce((n, ch) => n + Object.keys(loveSet(ch)).length, 0);
function updateLoveCount(pop) {
  const el = $('#loveCount'), ids = Object.keys(loveSet(S.ch));
  el.classList.toggle('hidden', !ids.length);
  el.textContent = `\u2665 ${ids.filter(id => found.has(S.ch.id + ':' + id)).length} / ${ids.length}`;
  if (pop) { el.classList.add('pop'); setTimeout(() => el.classList.remove('pop'), 300); }
}
function heartBurst(x, y) {
  for (let i = 0; i < 16; i++) {
    const h = document.createElement('span'); h.className = 'heart'; h.textContent = '\u2665';
    const a = Math.random() * TAU, d = 60 + Math.random() * 110;
    h.style.left = x + 'px'; h.style.top = y + 'px'; h.style.fontSize = (12 + Math.random() * 20) + 'px';
    h.style.setProperty('--dx', Math.cos(a) * d + 'px'); h.style.setProperty('--dy', Math.sin(a) * d - 60 + 'px');
    h.style.setProperty('--r', (Math.random() * 60 - 30) + 'deg'); h.style.animationDelay = Math.random() * .15 + 's';
    document.body.appendChild(h); setTimeout(() => h.remove(), 2200);
  }
}
function markFound(it, x, y) {
  const key = S.ch.id + ':' + it.id;
  if (!loveOf(it) || found.has(key)) return;
  found.add(key); localStorage.setItem(LOVE_KEY, JSON.stringify([...found]));
  heartBurst(x, y); updateLoveCount(true);
  if (navigator.vibrate) navigator.vibrate(30);
  const left = loveTotal() - found.size, hereLeft = Object.keys(loveSet(S.ch)).filter(id => !found.has(S.ch.id + ':' + id)).length;
  if (left > 0 && hereLeft === 0) setTimeout(() => toast('All found here! ' + left + ' more ' + (left === 1 ? 'is' : 'are') + ' hiding in ' + missingChapters() + '.', 6000), 2400);
  if (left <= 0) setTimeout(() => {
    $('#finTitle').textContent = C.finaleTitle || ''; $('#finText').textContent = (C.finale || '').trim().startsWith('[') ? '' : (C.finale || '');
    $('#finale').classList.remove('hidden');
  }, 2600);
}
$('#finClose').addEventListener('click', () => $('#finale').classList.add('hidden'));
const HEART = String.fromCharCode(9829);
let toastTimer;
function toast(msg, ms = 4000) { const el = $('#toast'); el.textContent = msg; el.classList.remove('hidden'); clearTimeout(toastTimer); toastTimer = setTimeout(() => el.classList.add('hidden'), ms); }
function missingChapters() {
  const chs = C.chapters.filter(ch => Object.keys(loveSet(ch)).some(id => !found.has(ch.id + ':' + id)));
  return chs.map(ch => 'Chapter ' + ch.numeral).join(' and ');
}
$('#loveCount').addEventListener('click', () => {
  if (!S.ch) return;
  const left = Object.keys(loveSet(S.ch)).filter(id => !found.has(S.ch.id + ':' + id)).map(id => S.cons[id]).filter(c => c && c.alt > -2).sort((a, b) => b.alt - a.alt);
  if (!left.length) { const n = loveTotal() - found.size; toast(n > 0 ? 'All found here! ' + n + ' more in ' + missingChapters() + '.' : HEART + ' You found every one.'); return; }
  const c = left[0];
  if (S.cloudT > .5) $('#toggleCloud').click();
  if (S.dayT > .5) $('#toggleDay').click();
  closeCard();
  if (!S.gyro) S.slew = { az: c.az, alt: clamp(c.alt - (H > W ? 8 : 4), -5, 75) };
  S.hintId = c.id; S.hintUntil = performance.now() + 6000;
  const d = dirText(c.az, c.alt);
  toast(d.charAt(0).toUpperCase() + d.slice(1) + '. Tap the glowing pink lines.', 6000);
});
$('#resetBtn').addEventListener('click', () => {
  if (!confirm('Start over? Every love story found so far will be hidden again.')) return;
  found.clear(); localStorage.removeItem(LOVE_KEY);
  const b = $('#resetBtn'); b.textContent = 'Done. Every love story is hidden again.';
  setTimeout(() => { b.textContent = 'Start the love-story hunt over'; }, 2500);
});

function showItem(i, dir, animate = true, tap = null) {
  S.idx = (i + S.items.length) % S.items.length;
  const it = S.items[S.idx]; S.sel = it;
  const fill = () => {
    const d = cardData(it), love = loveOf(it);
    $('#cKicker').textContent = love ? '\u2665 Love story \u00b7 ' + d.k.replace(/^Constellation \u00b7 /, '') : d.k;
    $('#cTitle').textContent = d.t; $('#cSub').textContent = d.s;
    $('#cText').textContent = love ? love.story : d.b;
    const rw = $('#cReward'); rw.hidden = !love; card.classList.toggle('love', !!love);
    if (love) {
      const kiss = love.reward === 'kiss';
      $('#cRewardLbl').textContent = kiss ? 'You found one. Your reward' : 'You found one. Answer this';
      $('#cRewardText').textContent = kiss ? 'One kiss, collect it now.' : love.reward;
    }
    $('#cCount').textContent = `${S.idx + 1} of ${S.items.length}`;
  };
  if (loveOf(it)) { const r = card.getBoundingClientRect(); markFound(it, tap ? tap[0] : W / 2, tap ? tap[1] : (r.top > 0 && r.top < H ? r.top : H * .6)); }
  if (animate && dir) {
    cardBody.className = dir > 0 ? 'out-l' : 'out-r';
    setTimeout(() => { fill(); cardBody.className = dir > 0 ? 'out-r' : 'out-l'; requestAnimationFrame(() => requestAnimationFrame(() => cardBody.className = '')); }, 200);
  } else fill();
  card.classList.remove('hidden'); $('.controls').classList.add('hidden'); hideHint();
  const p = itemPos(it);
  if (!S.gyro) S.slew = { az: p.az, alt: clamp(p.alt - (H > W ? 12 : 6), -5, 75) };
}
function closeCard() { card.classList.add('hidden'); S.sel = null; $('.controls').classList.remove('hidden'); }
$('#cardClose').addEventListener('click', closeCard);
let sw = null;
card.addEventListener('touchstart', e => { const t = e.touches[0]; sw = { x: t.clientX, y: t.clientY }; }, { passive: true });
card.addEventListener('touchend', e => {
  if (!sw) return; const t = e.changedTouches[0], dx = t.clientX - sw.x, dy = t.clientY - sw.y; sw = null;
  if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy)) showItem(S.idx + (dx < 0 ? 1 : -1), dx < 0 ? 1 : -1);
  else if (dy > 60) closeCard();
});
card.addEventListener('click', e => {                     // desktop: click left/right half
  if (e.target.closest('.close') || 'ontouchstart' in window) return;
  const r = card.getBoundingClientRect(), right = e.clientX > r.left + r.width / 2;
  showItem(S.idx + (right ? 1 : -1), right ? 1 : -1);
});

// ---------------------------------------------------------------- hint
let hintTimer;
function hideHint() { $('#hint').style.opacity = 0; }
function flashHint(msg) { const h = $('#hint'); h.textContent = msg; h.style.opacity = 1; clearTimeout(hintTimer); hintTimer = setTimeout(hideHint, 2600); }

// ---------------------------------------------------------------- gyro ("hold your phone up")
function onOrient(e) {
  if (e.beta == null) return;
  const a = (e.alpha || 0) * D2R, b = e.beta * D2R, g = (e.gamma || 0) * D2R;
  const ca = Math.cos(a), sa = Math.sin(a), cb = Math.cos(b), sb = Math.sin(b), cg = Math.cos(g), sg = Math.sin(g);
  // back-camera direction in earth frame (W3C Z-X'-Y'' rotation)
  const v = [-ca * sg - sa * sb * cg, -sa * sg + ca * sb * cg, -cb * cg];
  let { az, alt } = vecAA(v);
  if (typeof e.webkitCompassHeading === 'number' && e.beta < 110) {
    const off = wrap(e.webkitCompassHeading + (e.alpha || 0));
    S.compassOffset = S.compassOffset == null ? off : wrap(S.compassOffset + angDiff(S.compassOffset, off) * .1);
  }
  if (S.compassOffset != null) az = wrap(az + S.compassOffset);
  else if (!e.absolute) az = wrap(az);
  S.gyroTarget = { az, alt: clamp(alt, -15, 89) };
}
async function toggleGyro() {
  const btn = $('#gyroBtn');
  if (S.gyro) {
    S.gyro = false; btn.classList.remove('on'); btn.textContent = 'Hold your phone up to the sky';
    removeEventListener('deviceorientation', onOrient); removeEventListener('deviceorientationabsolute', onOrient); return;
  }
  try {
    if (typeof DeviceOrientationEvent !== 'undefined' && typeof DeviceOrientationEvent.requestPermission === 'function') {
      const r = await DeviceOrientationEvent.requestPermission(); if (r !== 'granted') { flashHint('Motion access was not allowed'); return; }
    }
  } catch (err) { flashHint('Motion sensors aren\'t available here'); return; }
  S.gyro = true; S.compassOffset = null; S.slew = null;
  btn.classList.add('on'); btn.textContent = 'Back to dragging';
  if ('ondeviceorientationabsolute' in window) addEventListener('deviceorientationabsolute', onOrient);
  else addEventListener('deviceorientation', onOrient);
  flashHint('Point your phone at the sky');
}
$('#gyroBtn').addEventListener('click', toggleGyro);
if (typeof DeviceOrientationEvent !== 'undefined' && ('ontouchstart' in window)) $('#gyroBtn').classList.remove('hidden');

// ---------------------------------------------------------------- chapters & screens
const fmtDate = d => d.toLocaleDateString('en-US', { timeZone: 'America/New_York', month: 'long', day: 'numeric', year: 'numeric' });
const fmtTime = d => d.toLocaleTimeString('en-US', { timeZone: 'America/New_York', hour: 'numeric', minute: '2-digit' });
function updateHudMeta() { $('#hudMeta').textContent = `${fmtDate(S.date)} \u00b7 ${S.live ? 'right now' : fmtTime(S.date)}`; }

function openChapter(ch) {
  S.ch = ch; S.date = chapterDate(ch); buildSky(); buildItems();
  S.view = { az: ch.look.az, alt: ch.look.alt, fov: 80 }; S.tv = { az: ch.look.az, alt: ch.look.alt }; S.fovT = 80;
  S.vel = { az: 0, alt: 0 }; S.slew = null; S.sel = null;
  S.dayT = S.day = ch.mode === 'day' ? 1 : 0;
  S.cloudT = S.cloud = ch.mode === 'clouds' ? 1 : 0;
  $('#opNum').textContent = ch.numeral; $('#opTitle').textContent = ch.title;
  $('#opMeta').innerHTML = `${fmtDate(S.date)}<br>${ch.place}`;
  $('#opLine').textContent = ch.line; $('#opNote').textContent = ch.note;
  const nLove = Object.keys(loveSet(ch)).length;
  $('#opLove').textContent = nLove ? `\u2665 ${nLove} love stories are hidden in this sky. Find them all. Stuck? Tap the heart counter at the top for a hint.` : '';
  updateLoveCount(false);
  $('#hudTitle').textContent = ch.title; updateHudMeta();
  const td = $('#toggleDay'), tc = $('#toggleCloud');
  td.classList.toggle('hidden', ch.mode !== 'day'); tc.classList.toggle('hidden', ch.mode !== 'clouds');
  td.textContent = 'Turn off the daylight'; td.classList.remove('on');
  tc.textContent = 'Part the clouds'; tc.classList.remove('on');
  closeCard();
  $('#intro').classList.add('hidden'); $('#opener').classList.remove('hidden'); $('#hud').classList.add('hidden');
  $('#hint').textContent = 'Drag to look around \u00b7 tap a constellation';
}
$('#lookUp').addEventListener('click', () => {
  $('#opener').classList.add('hidden'); $('#hud').classList.remove('hidden');
  $('#hint').style.opacity = 1; clearTimeout(hintTimer); hintTimer = setTimeout(hideHint, 6000);
});
$('#toggleDay').addEventListener('click', e => {
  S.dayT = S.dayT > .5 ? 0 : 1; const on = S.dayT < .5;
  e.currentTarget.textContent = on ? 'Turn the daylight back on' : 'Turn off the daylight'; e.currentTarget.classList.toggle('on', on);
  if (on) flashHint('Tap a constellation');
});
$('#toggleCloud').addEventListener('click', e => {
  S.cloudT = S.cloudT > .5 ? 0 : 1; const on = S.cloudT < .5;
  e.currentTarget.textContent = on ? 'Bring the clouds back' : 'Part the clouds'; e.currentTarget.classList.toggle('on', on);
});
$('#back').addEventListener('click', () => {
  closeCard(); S.gyro && toggleGyro();
  $('#hud').classList.add('hidden'); $('#intro').classList.remove('hidden'); S.ch = null;
});

// intro
$('#title').textContent = C.title; $('#opening').textContent = C.opening;
const nav = $('#chapters');
C.chapters.forEach(ch => {
  const b = document.createElement('button'); b.className = 'chap';
  const d = easternDate(ch.date, ch.time);
  b.innerHTML = `<span class="n">${ch.numeral}</span><span><span class="t"></span><span class="d"></span></span><span class="arrow">&rsaquo;</span>`;
  b.querySelector('.t').textContent = ch.title;
  b.querySelector('.d').textContent = `${fmtDate(d)} \u00b7 ${ch.place}`;
  b.addEventListener('click', () => openChapter(ch));
  nav.appendChild(b);
});

// poster: zenith-centred star map of the chosen night
(function poster() {
  const pc = $('#poster'), g = pc.getContext('2d'), N = 600, cx = N / 2, R = N / 2 - 14;
  const ch = C.chapters.find(c => c.id === C.posterChapter) || C.chapters[0];
  const date = easternDate(ch.date, ch.time), L = lst(date, ch.lon);
  const stars = SKY.stars.map(([ra, dec, mag, bv]) => ({ v: eqVec(ra, dec, L, ch.lat), mag, c: bvColor(bv) }));
  const figs = Object.values(SKY.lines).map(ls => ls.map(l => l.map(([ra, dec]) => eqVec(ra, dec, L, ch.lat))));
  const pp = (v, rot) => { if (v[2] < 0) return null; const { az, alt } = vecAA(v); const r = R * Math.tan((90 - alt) * D2R / 2); const a = (az + rot) * D2R; return [cx - r * Math.sin(a), cx - r * Math.cos(a)]; };
  function render(rot) {
    g.clearRect(0, 0, N, N);
    const bg = g.createRadialGradient(cx, cx, 0, cx, cx, R); bg.addColorStop(0, '#0e1630'); bg.addColorStop(1, '#070a16');
    g.fillStyle = bg; g.beginPath(); g.arc(cx, cx, R, 0, TAU); g.fill();
    g.save(); g.beginPath(); g.arc(cx, cx, R, 0, TAU); g.clip();
    g.strokeStyle = 'rgba(160,185,240,.35)'; g.lineWidth = 1.1; g.beginPath();
    for (const f of figs) for (const l of f) for (let i = 0; i < l.length - 1; i++) { const a = pp(l[i], rot), b = pp(l[i + 1], rot); if (a && b) { g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); } }
    g.stroke();
    for (const s of stars) { const p = pp(s.v, rot); if (!p) continue; g.globalAlpha = clamp(.3 + (5.6 - s.mag) * .2, 0, 1); g.fillStyle = s.c; g.beginPath(); g.arc(p[0], p[1], Math.max(.6, (5.8 - s.mag) * .55), 0, TAU); g.fill(); }
    g.globalAlpha = 1; g.restore();
    g.strokeStyle = 'rgba(232,199,154,.55)'; g.lineWidth = 1.5; g.beginPath(); g.arc(cx, cx, R, 0, TAU); g.stroke();
    g.strokeStyle = 'rgba(232,199,154,.2)'; g.beginPath(); g.arc(cx, cx, R + 8, 0, TAU); g.stroke();
  }
  let rot = 0, last = 0;
  (function spin(ts) { requestAnimationFrame(spin); if (S.ch || ts - last < 50) return; last = ts; rot = (ts / 1000) * 1.2; render(rot); })(0);
  render(0);
})();
})();
