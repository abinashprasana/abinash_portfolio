/* The opening: a lotus unfolds on still water, the A rises, a koi swims in as its crossbar,
   then a ripple lets the pond through and the emblem settles into the header. Any touch, key or scroll skips it. */
(function () {
  'use strict';
  var root = document.documentElement, box = document.querySelector('.opening');
  if (!box || !root.classList.contains('intro')) return;
  var cv = box.querySelector('canvas'), g = cv.getContext('2d'), sheet = box.querySelector('i'), pic = new Image(), over = false, t = 0, last = 0, W, H;
  var LEFT = [4, 0, 287, 370], RIGHT = [295, 0, 283, 370], LETTER = [582, 0, 512, 520], KOI = [1108, 0, 499, 250]; /* where each part sits in intro.webp */
  var OPEN = 1.75, LAND = 2.65, STOP = ['pointerdown', 'keydown', 'wheel', 'touchmove', 'scroll'];

  function span(a, b) { return Math.max(0, Math.min(1, (t - a) / (b - a))); }
  function out(p) { return 1 - Math.pow(1 - p, 3); }
  function both(p) { return p < 0.5 ? 4 * p * p * p : 1 - Math.pow(2 - 2 * p, 3) / 2; }
  function end() {
    if (over) return; over = true;
    STOP.forEach(function (e) { window.removeEventListener(e, skip); }); window.removeEventListener('resize', size);
    root.classList.remove('intro', 'open', 'landed'); box.remove();
  }
  function skip() { if (over || box.classList.contains('skip')) return; box.classList.add('skip'); root.classList.add('open', 'landed'); setTimeout(end, 260); }
  function size() { var d = Math.min(2, window.devicePixelRatio || 1); W = window.innerWidth; H = window.innerHeight; cv.width = W * d; cv.height = H * d; cv.style.width = W + 'px'; cv.style.height = H + 'px'; g.setTransform(d, 0, 0, d, 0, 0); }

  /* everything below is placed on the logo's own 64 grid, so the emblem lands exactly on it */
  function part(r, x, y, w) { g.drawImage(pic, r[0], r[1], r[2], r[3], x, y, w, w * r[3] / r[2]); }
  function petals(r, x, turn, p) {
    g.save(); g.globalAlpha *= Math.min(1, p * 3); g.translate(32, 45); g.rotate(turn * (1 - p)); g.scale(0.25 + 0.75 * p, 0.25 + 0.75 * p); part(r, x, -26, 33); g.restore();
  }
  function koi(p, a) {
    var n = 48, w = 46, h = w * KOI[3] / KOI[2], x = 8 - (1 - p) * 74, y = 25.5 + Math.sin(p * 3.1) * 3, sway = 0.5 + 2.6 * (1 - p);
    g.globalAlpha = a * Math.min(1, p * 4);
    for (var i = 0; i < n; i++) { var u = i / n, tail = 1 - u; g.drawImage(pic, KOI[0] + u * KOI[2], 0, KOI[2] / n, KOI[3], x + u * w, y + Math.sin(t * 9 + u * 4.2) * sway * tail * tail, w / n + 0.12, h); }
    g.globalAlpha = a;
  }
  function rings(cx, cy, r0, from, line) {
    for (var i = 0; i < 3; i++) { var p = span(from + i * 0.22, from + 1.5 + i * 0.22); if (p <= 0 || p >= 1) continue; g.beginPath(); g.ellipse(cx, cy, r0 * (0.3 + 1.5 * out(p)), r0 * (0.3 + 1.5 * out(p)) * 0.3, 0, 0, 7); g.strokeStyle = 'rgba(' + line + ',' + 0.6 * (1 - p) + ')'; g.lineWidth = 1.6; g.stroke(); }
  }
  function draw() {
    var s = Math.min(W * 0.62, H * 0.46, 360), go = both(span(OPEN, LAND)), x = (W - s) / 2, y = H * 0.46 - s / 2, k = s, logo = document.querySelector('.logo'), cx = W / 2, cy = H * 0.46;
    if (go > 0 && logo) { var b = logo.getBoundingClientRect(); k = s + (b.width - s) * go; x += (b.left - x) * go; y += (b.top - y) * go; }
    g.clearRect(0, 0, W, H);
    rings(cx, cy + s * 0.34, s * 0.75, 0, root.dataset.theme === 'dusk' ? '240,226,180' : '255,255,255');
    g.save(); g.globalAlpha = 1 - span(LAND, LAND + 0.15); g.translate(x, y); g.scale(k / 64, k / 64);
    var a = g.globalAlpha, bloom = out(span(0.05, 0.95)), rise = out(span(0.35, 1.05)), swim = out(span(0.6, 1.6));
    petals(LEFT, -33.2, 1.15, bloom); petals(RIGHT, 0.2, -1.15, bloom);
    if (rise > 0) { g.save(); if (rise < 1) { g.beginPath(); g.rect(-20, -20, 104, 76); g.clip(); } part(LETTER, 7, 5 + 52 * (1 - rise), 50); g.restore(); } /* it comes up out of the water */
    if (swim > 0) koi(swim, a);
    g.restore();
    var wide = span(OPEN, LAND); if (wide > 0) { box.classList.add('open'); root.classList.add('open'); sheet.style.setProperty('--hole', wide * wide * (Math.hypot(W, H) * 0.62 + 90) - 90 + 'px'); }
    if (t >= LAND) root.classList.add('landed');
  }
  function frame(now) {
    if (over) return; if (!root.classList.contains('intro')) return end();
    t += last ? Math.min(0.1, (now - last) / 1000) : 0; last = now;
    draw(); if (t > LAND + 0.18) end(); else requestAnimationFrame(frame);
  }
  STOP.forEach(function (e) { window.addEventListener(e, skip, { passive: true }); }); window.addEventListener('resize', size);
  /* a slow connection or a busy computer goes straight to the page */
  function waited() { var n = performance.getEntriesByType('navigation')[0]; return performance.now() - (n ? n.responseStart : 0); }
  var late = setTimeout(skip, 1500);
  pic.onload = function () { clearTimeout(late); if (waited() > 1600) return skip(); if (!over && !box.classList.contains('skip')) { size(); setTimeout(skip, 3300); /* a struggling computer is not kept waiting */ requestAnimationFrame(frame); } };
  pic.onerror = function () { clearTimeout(late); skip(); };
  pic.src = 'assets/intro.webp';
})();
