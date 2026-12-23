/* The certificate flowers. Each is put together from separate petals, so it can open from a bud, lean to the
   cursor, drop petals, and part to let its certificate out. The still pictures remain as the fallback. */
(function () {
  'use strict';
  var TAU = Math.PI * 2;
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function mix(a, b, t) { return a + (b - a) * t; }
  function ease(t) { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); }
  function out(t) { t = clamp(t, 0, 1); return 1 - Math.pow(1 - t, 3); }
  function pop(t) { t = clamp(t, 0, 1) - 1; return 1 + 2.4 * t * t * t + 1.4 * t * t; } /* runs a little past, then settles */

  /* rings from the back: [petal picture, how many, length, width, turned by (share of a gap)]. Sizes are out of 1024.
     when(ring, i): starts and lasts (seconds). shut: how a closed petal is squeezed [length, width, turn]. */
  var KINDS = {
    lotus: { time: 2.3, fall: 'petal' },
    iris: { time: 2.3, rings: [[0, 3, 470, 390, 0], [1, 3, 372, 205, 0.5], [2, 3, 190, 96, 0]], heart: [1, 0.6], fall: 'iris-1',
      when: function (r, i) { return r ? [1 + r * 0.12 + i * 0.1, 0.8] : [0.1 + i * 0.16, 1]; }, shut: function (r) { return r ? [0.18, 0.4, 0.2] : [0.42, 0.34, 0.15]; }, ease: function (r) { return r ? pop : out; } },
    plum: { time: 1.9, rings: [[0, 5, 440, 465, 0], [1, 5, 250, 250, 0.5]], heart: [0.9, 0.9], fall: 'plum-0',
      when: function (r, i) { return r ? [0.75 + i * 0.05, 0.6] : [0.15 + i * 0.13, 0.6]; }, shut: function (r) { return r ? [0.5, 0.4, 0] : [0.42, 0.5, -0.12]; }, ease: function () { return pop; } },
    chrysanthemum: { time: 2.6, rings: [[0, 24, 478, 100, 0], [0, 22, 410, 92, 0.5], [2, 19, 335, 84, 0.2], [2, 16, 258, 74, 0.6], [2, 13, 184, 62, 0.1], [2, 9, 116, 48, 0.4]], heart: [1.5, 0.6], fall: 'chrysanthemum-0',
      when: function (r, i) { return [0.1 + r * 0.24 + (i * 7 % 5) * 0.05, 0.95]; }, shut: function (r) { return [0.36 + r * 0.06, 0.62, 0.5]; }, ease: function () { return out; } },
    camellia: { time: 2.4, rings: [[0, 6, 455, 410, 0], [1, 5, 345, 330, 0.5]], heart: [1.5, 0.8], fall: 'camellia-1',
      when: function (r, i) { return [0.1 + (r * 6 + i) * 0.125, 0.95]; }, shut: function (r) { return [0.4 + r * 0.08, 0.42, -1.15]; }, ease: function () { return out; } },
    bellflower: { time: 2, rings: [[0, 5, 300, 235, 0.5], [1, 5, 478, 390, 0], [2, 5, 92, 40, 0.5]], heart: [1.1, 0.7], mid: 2, fall: 'bellflower-1',
      when: function (r, i) { return r === 1 ? [0.35 + i * 0.05, 1] : r ? [1.2, 0.5] : [0.1 + i * 0.04, 0.7]; }, shut: function (r) { return r === 1 ? [0.52, 0.2, 0] : [0.3, 0.3, 0]; }, ease: function (r) { return r === 1 ? pop : out; } }
  };
  var ORDER = ['lotus', 'iris', 'plum', 'chrysanthemum', 'camellia', 'bellflower'], pics = {};

  function load(kind, done) {
    var K = KINDS[kind]; if (K.ready) return done(); (K.wait = K.wait || []).push(done); if (K.wait.length > 1) return;
    var list = kind === 'lotus' ? ['../lotus-bud', '../lotus-half', '../lotus-open', '../petal'] : K.rings.map(function (r) { return kind + '-' + r[0]; }).concat(kind + '-heart').filter(function (n, i, a) { return a.indexOf(n) === i; }), left = list.length;
    list.forEach(function (n) { var i = pics[n.replace('../', '')] = new Image(); retry(i); i.onload = function () { (i.decode ? i.decode().catch(function () {}) : Promise.resolve()).then(function () { if (--left) return; K.ready = true; K.wait.splice(0).forEach(function (f) { f(); }); }); }; i.src = 'assets/petals/' + n + '.webp'; });
  }
  /* one flower around 0,0 and 1024 across. t: seconds since it began to open. o.lx, o.ly: lean to the cursor,
     o.wide: opened wider (0 to 1), o.part: petals leaving to the sides (0 to 1) */
  function flower(g, kind, t, o) {
    var K = KINDS[kind], lx = o.lx || 0, ly = o.ly || 0, lean = Math.hypot(lx, ly), dir = Math.atan2(lx, -ly), wide = o.wide || 0, part = o.part || 0, fade = 1 - ease((part - 0.25) / 0.75);
    if (kind === 'lotus') return lotus(g, t, lx, ly, wide, part, fade);
    K.rings.forEach(function (R, r) {
      var img = pics[kind + '-' + R[0]], n = R[1], base = R[0] === r ? 1 : R[2] / K.rings[R[0]][2], thin = R[0] === r ? 1 : R[3] / K.rings[R[0]][3], inner = r / K.rings.length;
      if (K.mid === r) { g.globalAlpha = fade; stamens(g, K, kind, t); }
      for (var i = 0; i < n; i++) {
        var w = K.when(r, i), k = K.ease(r)((t - w[0]) / w[1]), c = K.shut(r), a = (i + R[4]) / n * TAU + Math.sin(i * 57.3 + r * 9) * 0.02 + c[2] * (1 - k), near = Math.cos(a - dir) * lean;
        a += Math.sin(dir - a) * lean * 0.1 + wide * 0.05 * (r % 2 ? -1 : 1);
        g.save(); g.globalAlpha = fade * (r === (K.mid ? 1 : 0) || r === 0 ? 1 : clamp((t - w[0]) / 0.25, 0, 1)); g.rotate(a); g.translate(0, -part * (560 - 260 * inner)); if (part) g.rotate(part * (i % 2 ? 0.5 : -0.5));
        g.scale(mix(c[1], 1, k) * (1 + 0.04 * wide) * thin, mix(c[0], 1, k) * (1 + 0.07 * near + wide * (0.05 + 0.05 * inner)) * base);
        g.drawImage(img, -img.width, 64 / 2 - img.height * 2, img.width * 2, img.height * 2); g.restore();
      }
    });
    if (K.mid == null) { g.globalAlpha = fade; stamens(g, K, kind, t); }
    g.globalAlpha = 1;
  }
  function stamens(g, K, kind, t) { var h = K.heart, s = pop((t - h[0]) / h[1]); if (t < h[0]) return; s = Math.max(0.05, s); g.save(); g.rotate((1 - s) * 0.8); g.scale(s, s); g.drawImage(pics[kind + '-heart'], -224, -224, 448, 448); g.restore(); }
  /* the lotus is a painting: a bud, half open, then three depths of the open flower, each growing in turn */
  function lotus(g, t, lx, ly, wide, part, fade) {
    function pic(n, s, a, turn, dy) { if (a <= 0) return; g.save(); g.globalAlpha = a * fade; g.translate(0, dy || 0); g.rotate(turn || 0); g.scale(s, s); g.drawImage(pics[n], -512, -512, 1024, 1024); g.restore(); }
    var a = ease((t - 0.35) / 0.4), b = ease((t - 0.85) / 0.45);
    pic('lotus-bud', 0.62 + 0.14 * ease(t / 0.7), 1 - ease((t - 0.5) / 0.3)); pic('lotus-half', mix(0.6, 0.86, out((t - 0.35) / 0.8)), a * (1 - ease((t - 1.15) / 0.3)));
    [[1, 0.85, 1], [0.66, 1, 0.75], [0.4, 1.15, 0.55]].forEach(function (d, i) {
      var k = pop((t - d[1]) / 1.05), s = mix(0.55, 1, k) * (1 + wide * (0.05 + 0.03 * i)); if (!b) return; g.save(); g.globalAlpha = b * fade; g.translate(lx * 26 * i, ly * 26 * i); g.rotate((1 - k) * 0.35 * (i % 2 ? -1 : 1) + wide * 0.04 * (i - 1)); g.scale(s * (1 + part * (1.1 - 0.3 * i)), s * (1 + part * (1.1 - 0.3 * i)));
      if (i) { g.beginPath(); g.arc(0, 0, 512 * d[0], 0, TAU); g.clip(); } g.drawImage(pics['lotus-open'], -512, -512, 1024, 1024); g.restore();
    }); g.globalAlpha = 1;
  }

  /* ---------- on the cards ---------- */
  var moving = true, queue = 0, buds = [], W = 264, H = 330;
  function Bud(card, i) {
    this.card = card; this.kind = ORDER[i]; this.i = i; this.t = 0; this.state = 'wait'; this.wide = this.wideTo = this.lx = this.ly = this.toX = this.toY = 0; this.loose = [];
    var c = this.canvas = document.createElement('canvas'); c.className = 'blossom'; c.setAttribute('aria-hidden', 'true');
    this.img = card.querySelector('.bloom');
  }
  Bud.prototype.ready = function () { this.up = true; this.card.prepend(this.canvas); this.img.classList.add('under'); if (!moving) this.t = 9; this.paint(); if (this.wanted) this.open(); };
  Bud.prototype.paint = function () {
    var q = Math.min(2, window.devicePixelRatio || 1), c = this.canvas, g = c.getContext('2d'), S = this; if (c.width !== W * q) { c.width = W * q; c.height = H * q; }
    g.setTransform(q, 0, 0, q, 0, 0); g.clearRect(0, 0, W, H);
    this.loose.forEach(function (p) { var n = KINDS[S.kind].fall, im = pics[n], s = p.size / im.height; g.save(); g.globalAlpha = Math.min(1, p.age * 5) * clamp((2.4 - p.age) / 0.8, 0, 1); g.translate(p.x, p.y); g.rotate(p.turn); g.scale(s * (0.35 + 0.65 * Math.abs(Math.cos(p.age * 2.6 + p.turn))), s); g.drawImage(im, -im.width / 2, -im.height / 2); g.restore(); });
    if (this.gone) return; g.save(); g.translate(W / 2, 92); g.scale(136 / 1024, 136 / 1024); flower(g, this.kind, this.t, this); g.restore();
  };
  Bud.prototype.open = function () {
    if (this.state !== 'wait' || !moving) return; if (!this.up) { this.wanted = true; return; }
    this.state = 'open'; var now = performance.now(); queue = Math.max(now, queue + 380); this.t = Math.min(0, (now - queue) / 1000); this.go();
  };
  Bud.prototype.go = function () {
    if (this.busy) return; this.busy = true; var S = this, last = 0;
    requestAnimationFrame(function tick(now) {
      var dt = last ? Math.min(0.05, (now - last) / 1000) : 0; last = now; if (!moving) dt = 0;
      if (S.state === 'open') S.t += dt; var k = Math.min(1, dt * 7);
      S.wide += (S.wideTo - S.wide) * k; S.lx += (S.toX - S.lx) * k; S.ly += (S.toY - S.ly) * k;
      S.loose = S.loose.filter(function (p) { p.age += dt; p.vy += (46 - p.vy) * dt * 1.6; p.x += (p.vx + 16 * Math.sin(p.age * 3 + p.turn)) * dt; p.y += p.vy * dt; p.turn += p.spin * dt; return p.age < 2.4; }); S.paint();
      if (moving && (S.t < KINDS[S.kind].time + 0.3 || S.loose.length || Math.abs(S.wideTo - S.wide) + Math.abs(S.toX - S.lx) + Math.abs(S.toY - S.ly) > 0.01)) requestAnimationFrame(tick); else S.busy = false;
    });
  };
  Bud.prototype.shed = function () {
    if (!moving || this.state !== 'open' || this.t < KINDS[this.kind].time * 0.8 || this.loose.length) return;
    for (var i = 0; i < 4; i++) { var a = (i + 0.3 + Math.random() * 0.4) / 4 * Math.PI; this.loose.push({ x: W / 2 + Math.cos(a) * 58, y: 92 + Math.sin(a) * 44, vx: Math.cos(a) * 34, vy: -6 + Math.random() * 14, turn: Math.random() * 6, spin: (Math.random() - 0.5) * 3, size: 20 + Math.random() * 10, age: -i * 0.09 }); }
  };

  var near = new IntersectionObserver(function (es) { es.forEach(function (e) { if (!e.isIntersecting) return; near.disconnect(); buds.forEach(function (b, i) { setTimeout(function () { load(b.kind, function () { b.ready(); }); }, i * 90); }); }); }, { rootMargin: '1200px 0px' });
  var arrive = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) { arrive.unobserve(e.target); buds[+e.target.dataset.bud].open(); } }); }, { rootMargin: '0px 0px -22% 0px' });
  function start() {
    [].forEach.call(document.querySelectorAll('.cert'), function (card, i) {
      var b = new Bud(card, i); buds.push(b); card.dataset.bud = i; arrive.observe(card);
      function on() { b.wideTo = 1; b.shed(); b.go(); } function off() { b.wideTo = b.toX = b.toY = 0; b.go(); }
      card.addEventListener('pointerenter', on); card.addEventListener('pointerleave', off); card.addEventListener('focus', on); card.addEventListener('blur', off);
      card.addEventListener('pointermove', function (e) { if (e.pointerType === 'touch' || !b.up) return; var r = b.canvas.getBoundingClientRect(), x = e.clientX - r.left - W / 2, y = e.clientY - r.top - 92, d = Math.hypot(x, y) || 1, s = Math.min(1, d / 60); b.toX = x / d * s; b.toY = y / d * s; b.go(); });
    }); near.observe(document.querySelector('.certs'));
  }

  /* ---------- the flower that opens into a certificate ---------- */
  var air = document.createElement('canvas'), run = 0; air.className = 'unfold'; air.setAttribute('popover', 'manual'); air.setAttribute('aria-hidden', 'true');
  function able(i) { var b = buds[i]; return moving && b && b.up && air.showPopover && !matchMedia('(prefers-reduced-motion: reduce)').matches; }
  /* way 1: from the card to the middle, petals part. way -1: the petals close and it goes back to its card */
  function carry(i, way, time) {
    var b = buds[i], r = b.canvas.getBoundingClientRect(), vw = innerWidth, vh = innerHeight, q = Math.min(1.5, devicePixelRatio || 1), g = air.getContext('2d'), big = Math.min(vw * 0.94, vh * 0.86, 760), me = ++run, t0 = 0, from = { x: r.left + W / 2, y: r.top + 92 };
    if (!air.parentNode) document.body.appendChild(air); try { air.hidePopover(); } catch (e) {} air.width = vw * q; air.height = vh * q; air.showPopover();
    b.gone = true; b.paint();
    requestAnimationFrame(function tick(now) {
      if (me !== run) { b.gone = false; b.paint(); return; } t0 = t0 || now; var u = clamp((now - t0) / 1000 / time, 0, 1), p = way > 0 ? u : 1 - u, m = ease(p / 0.52), s = mix(136, big, m) / 1024, x = mix(from.x, vw / 2, m), y = mix(from.y, vh / 2, m) - Math.sin(m * Math.PI) * 30;
      g.setTransform(q, 0, 0, q, 0, 0); g.clearRect(0, 0, vw, vh); g.translate(x, y); g.rotate(0.5 * m); g.scale(s, s); flower(g, b.kind, 9, { wide: m, part: clamp((p - 0.42) / 0.58, 0, 1) });
      if (u < 1) return requestAnimationFrame(tick); try { air.hidePopover(); } catch (e) {} b.gone = false; b.paint();
    });
  }
  /* a small one, opening beside the certificate's name */
  var mini = 0;
  function badge(c, i, at) {
    var me = ++mini, kind = ORDER[i]; load(kind, function () {
      var g = c.getContext('2d'), q = 2, t = moving ? 0.25 : 9, last = 0; c.width = c.height = 76 * q;
      requestAnimationFrame(function tick(now) { if (me !== mini) return; t += last ? Math.min(0.05, (now - last) / 1000) * 1.7 : 0; last = now; g.setTransform(q, 0, 0, q, 0, 0); g.clearRect(0, 0, 76, 76); g.translate(38, 38); g.scale(66 / 1024, 66 / 1024); flower(g, kind, t, {}); if (t < KINDS[kind].time + 0.2) requestAnimationFrame(tick); });
    });
  }

  window.Bloom = {
    start: start, badge: badge,
    move: function (on) { moving = on; buds.forEach(function (b) { if (!b.up) return; if (!on && b.state === 'wait') { b.t = 9; b.state = 'open'; } if (on) b.go(); else if (b.t < 9) { b.t = 9; b.loose = []; b.paint(); } }); },
    open: function (i) { if (!able(i)) return false; carry(i, 1, 0.76); return true; },
    close: function (i) { if (!able(i)) return; var r = buds[i].canvas.getBoundingClientRect(); if (r.bottom < 0 || r.top > innerHeight) return; carry(i, -1, 0.56); }
  };
})();
