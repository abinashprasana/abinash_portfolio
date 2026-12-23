/* The seven project drawings, cut into parts and moved. Each plays once when you reach it, then rests on
   its last frame. Hover, focus or a tap plays it again. The plain pictures stay underneath as the fallback. */
(function () {
  'use strict';
  var TAU = Math.PI * 2, SIZE = 560, PAD = 60; /* drawings are 440 wide; the canvas has room around them for light and rings */
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function ease(a, b, t) { t = clamp((t - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }
  function out(a, b, t) { t = clamp((t - a) / (b - a), 0, 1); return 1 - Math.pow(1 - t, 3); }
  function mix(a, b, t) { return a + (b - a) * t; }
  /* draw one part turned and stretched about a point */
  function put(g, img, x, y, o) {
    o = o || {}; g.save(); if (o.alpha != null) g.globalAlpha *= o.alpha;
    g.translate(x + (o.dx || 0), y + (o.dy || 0)); g.rotate(o.turn || 0); g.scale(o.sx || o.size || 1, o.sy || o.size || 1); g.translate(-x, -y); g.drawImage(img, 0, 0, 440, 440); g.restore();
  }
  function shape(g, pts, fill, line, w) {
    g.beginPath(); pts.forEach(function (p, i) { if (i) g.lineTo(p[0], p[1]); else g.moveTo(p[0], p[1]); }); g.closePath();
    if (fill) { g.fillStyle = fill; g.fill(); } if (line) { g.strokeStyle = line; g.lineWidth = w || 1.6; g.lineJoin = 'round'; g.stroke(); }
  }
  function glow(g, x, y, r, rgb, a) { var f = g.createRadialGradient(x, y, 0, x, y, r); f.addColorStop(0, 'rgba(' + rgb + ',' + a + ')'); f.addColorStop(1, 'rgba(' + rgb + ',0)'); g.fillStyle = f; g.fillRect(x - r, y - r, r * 2, r * 2); }
  function part(pts, f) { /* the point a share f along a line */
    var len = [0], i, d; for (i = 1; i < pts.length; i++) len[i] = len[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
    d = clamp(f, 0, 1) * len[len.length - 1]; for (i = 1; i < pts.length - 1 && len[i] < d; i++); var k = (d - len[i - 1]) / (len[i] - len[i - 1] || 1); return [mix(pts[i - 1][0], pts[i][0], k), mix(pts[i - 1][1], pts[i][1], k)];
  }

  var SCENES = {
    /* coins cross to the empty pan until the two sides are level */
    scales: { files: ['scales-stand', 'scales-beam', 'scales-pan', 'scales-coin'], time: 4.6, draw: function (g, P, t) {
      var LOW = [[-30, 204], [0, 209], [30, 204], [0, 202.5]], MORE = [[-30, 197.5], [30, 197.5], [0, 196], [0, 189.5]], go = [0.5, 0.95, 1.4, 1.85], air = 0.62, tilt = 0.2257, a = 0, v = 0;
      go.forEach(function (s) { s = t - s - air; if (s > 0) { var d = Math.exp(-2.3 * s); a += tilt / 4 * (1 - d * (Math.cos(5.2 * s) + 0.44 * Math.sin(5.2 * s))); v += tilt / 4 * d * Math.sin(5.2 * s) * 5.6; } });
      function end(side) { var x = side * 135, y = side * -31; return [220 + x * Math.cos(a) - y * Math.sin(a), 87 + x * Math.sin(a) + y * Math.cos(a)]; }
      var L = end(-1), R = end(1), sway = v * 0.16;
      function at(h, c) { return [h[0] + c[0] * Math.cos(sway) - c[1] * Math.sin(sway), h[1] + c[0] * Math.sin(sway) + c[1] * Math.cos(sway)]; }
      function coin(p, turn) { put(g, P[3], 55.5, 320, { dx: p[0] - 55.5, dy: p[1] - 320, turn: turn || 0 }); }
      put(g, P[2], 355, 56, { dx: L[0] - 355, dy: L[1] - 56, turn: sway }); put(g, P[2], 355, 56, { dx: R[0] - 355, dy: R[1] - 56, turn: sway });
      LOW.slice(0, 3).forEach(function (c) { coin(at(L, c)); }); coin(at(L, LOW[3]));
      MORE.slice().forEach(function (c, i) { if (t < go[3 - i]) coin(at(L, c)); });
      LOW.forEach(function (c, i) { if (t >= go[i] + air) coin(at(R, c)); });
      put(g, P[1], 220, 87, { turn: a }); put(g, P[0], 220, 87);
      go.forEach(function (s, i) { var k = (t - s) / air; if (k <= 0 || k >= 1) return; var p = at(L, MORE[3 - i]), q = at(R, LOW[i]); coin([mix(p[0], q[0], k), mix(p[1], q[1], k) - 4 * k * (1 - k) * 118], k * TAU); });
    } },

    /* the notes fill with writing, one passage is found, and a thread joins it to the answer */
    notes: { files: ['../notes', 'notes-page'], time: 4.4, draw: function (g, P, t, mem) {
      put(g, P[0], 0, 0);
      var c = mem.c || (mem.c = document.createElement('canvas')); c.width = c.height = 880; var q = c.getContext('2d'); q.scale(2, 2); q.lineCap = 'round';
      function left(u, v) { return [mix(44 + 60 * v, 180 + 76 * v, u), mix(166 + 164 * v, 148 + 158 * v, u) - 15 * Math.sin(Math.PI * u)]; }
      function right(u, v) { return [mix(180 + 78 * v, 308 + 96 * v, u), mix(146 + 160 * v, 102 + 156 * v, u) - 12 * Math.sin(Math.PI * u)]; }
      function line(page, v, a, b, f, seed, col, w) { /* strokes the size of words, never letters */
        var u = a; q.strokeStyle = col; q.lineWidth = w; while (u < b) { var l = 0.05 + 0.09 * Math.abs(Math.sin(seed * 12.9 + u * 41)), e = Math.min(b, u + l), stop = Math.min(e, a + (b - a) * f); if (stop <= u) break; q.beginPath(); for (var s = u; s <= stop; s += 0.005) { var p = page(s, v); q.lineTo(p[0], p[1] + 0.6 * Math.sin(s * 190)); } q.stroke(); u = e + 0.028; }
      }
      var i, k = ease(2.0, 2.6, t);
      if (k) { q.strokeStyle = 'rgba(255, 196, 58, .82)'; q.lineWidth = 11; q.lineCap = 'butt'; q.beginPath(); for (i = 0; i <= 20; i++) { var h = left(mix(0.2, 0.2 + 0.62 * k, i / 20), 0.5); q.lineTo(h[0], h[1]); } q.stroke(); q.lineCap = 'round'; }
      for (i = 0; i < 9; i++) line(left, 0.1 + i * 0.1, 0.12, i === 8 ? 0.6 : 0.88 - 0.06 * (i % 3), clamp((t - 0.2 - i * 0.17) / 0.45, 0, 1), i + 1, 'rgba(74, 60, 48, .62)', 2);
      var a = left(0.82, 0.5), b = right(0.4, 0.62), m = [(a[0] + b[0]) / 2, Math.min(a[1], b[1]) - 78], th = ease(2.5, 3.2, t);
      for (i = 0; i < 4; i++) line(right, 0.62 + i * 0.095, 0.44, 0.9 - 0.1 * (i === 3), clamp((t - 3.1 - i * 0.2) / 0.4, 0, 1), i + 20, 'rgba(150, 84, 16, .85)', 2.3);
      q.globalCompositeOperation = 'destination-in'; q.drawImage(P[1], 0, 0, 440, 440);
      g.save(); g.globalCompositeOperation = 'multiply'; g.drawImage(c, 0, 0, 440, 440); g.restore();
      if (!th) return;
      [['rgba(92, 52, 8, .55)', 5.4], ['#ffcf4d', 3]].forEach(function (w) { g.strokeStyle = w[0]; g.lineWidth = w[1]; g.lineCap = 'round'; g.beginPath(); for (i = 0; i <= 30; i++) { var s = i / 30 * th; g.lineTo((1 - s) * (1 - s) * a[0] + 2 * s * (1 - s) * m[0] + s * s * b[0], (1 - s) * (1 - s) * a[1] + 2 * s * (1 - s) * m[1] + s * s * b[1]); } g.stroke(); });
      [a, b].forEach(function (p, i) { if (i && th < 1) return; g.fillStyle = '#ffcf4d'; g.strokeStyle = '#8f5a12'; g.lineWidth = 1.4; g.beginPath(); g.arc(p[0], p[1], 4.4, 0, TAU); g.fill(); g.stroke(); });
    } },

    /* the hourglass is turned, and earlier pages slide out and stay */
    ledgers: { files: ['books', 'hourglass'], time: 5, draw: function (g, P, t) {
      put(g, P[0], 0, 0);
      [[[345, 215], [392, 189], 0.9], [[243, 326], [300, 292], 1.5], [[348, 319], [404, 288], 2.1]].forEach(function (s, i) {
        var d = 40 * out(s[2], s[2] + 0.9, t); if (d < 0.5) return; var a = s[0], b = s[1], ex = 0.9, ey = 0.42, skew = 0.06 * (i - 1);
        g.save(); g.shadowColor = 'rgba(40, 24, 8, .35)'; g.shadowBlur = 5; g.shadowOffsetY = 3; shape(g, [a, b, [b[0] + d * (ex + skew), b[1] + d * ey], [a[0] + d * (ex - skew), a[1] + d * ey]], '#f8eed6'); g.restore();
        shape(g, [a, b, [b[0] + d * (ex + skew), b[1] + d * ey], [a[0] + d * (ex - skew), a[1] + d * ey]], null, '#6b4d2b', 1.7);
        g.strokeStyle = 'rgba(107, 77, 43, .55)'; g.lineWidth = 1.5; [0.4, 0.65].forEach(function (k) { if (d * k < 8) return; g.beginPath(); g.moveTo(mix(a[0], b[0], 0.18) + d * k * ex, mix(a[1], b[1], 0.18) + d * k * ey); g.lineTo(mix(a[0], b[0], 0.7) + d * k * ex, mix(a[1], b[1], 0.7) + d * k * ey); g.stroke(); });
        if (d > 34) { g.fillStyle = '#c23b22'; g.beginPath(); g.arc(mix(a[0], b[0], 0.82) + d * 0.78 * ex, mix(a[1], b[1], 0.82) + d * 0.78 * ey, 3, 0, TAU); g.fill(); }
      });
      /* half a turn; the frame is the same both ways up */
      var turn = ease(0.25, 1.15, t) * Math.PI, lift = -16 * Math.sin(turn), f = t < 0.7 ? 0.62 : 0.62 * ease(1.1, 4.6, t), x = 306.5; if (turn > Math.PI / 2) turn -= Math.PI;
      g.save(); g.translate(x, 104 + lift); g.rotate(turn); g.translate(-x, -104);
      g.drawImage(P[1], 0, 0, 440, 440);
      function side(y) { var T = [[54, 24], [66, 25.5], [81, 19], [97, 7], [106, 2.2], [118, 8], [135, 22], [150, 26], [164, 21], [171, 8]]; for (var i = 1; i < T.length - 1 && T[i][0] < y; i++); return mix(T[i - 1][1], T[i][1], clamp((y - T[i - 1][0]) / (T[i][0] - T[i - 1][0]), 0, 1)); }
      function sand(from, to, dip) { var p = [], q = [], y; for (y = from; y <= to; y += 2) { p.push([x + side(y), y]); q.unshift([x - side(y), y]); } p = p.concat([[x + side(to), to], [x - side(to), to]], q); if (dip) p.push([x, from + dip]); var s = g.createLinearGradient(x - 26, 0, x + 26, 0); s.addColorStop(0, '#c99a55'); s.addColorStop(0.45, '#ecca8a'); s.addColorStop(1, '#c08d49'); shape(g, p, s); }
      sand(mix(60, 100, f), 105, 4); if (f > 0.02) sand(mix(170, 146, f), 171, -9 * Math.min(1, f * 2));
      if (t > 1.1 && t < 4.6) { g.strokeStyle = '#d9ab63'; g.lineWidth = 1.6; g.setLineDash([3, 2]); g.lineDashOffset = -t * 90; g.beginPath(); g.moveTo(x, 104); g.lineTo(x, mix(168, 138, f)); g.stroke(); g.setLineDash([]); }
      g.restore();
    } },

    /* the scroll opens, notices drift in, a few stay, and the wax seal is pressed last */
    scroll: { files: ['scroll-paper', 'scroll-top', 'scroll-roll', 'seal', 'lantern'], time: 5.2, draw: function (g, P, t) {
      var f = ease(0.15, 1.6, t), k = 1 - f, lx = k * k * 52 + 2 * k * f * 78 + f * f * 212, ly = k * k * 262 + 2 * k * f * 341 + f * f * 375, turn = 0.11 * k, dx = Math.cos(-0.4475 + turn), dy = Math.sin(-0.4475 + turn), lamp = 0.5 + 0.5 * ease(0.2, 1.2, t);
      glow(g, 334, 148, 118, '255, 214, 120', 0.62 * lamp); put(g, P[4], 334, 28, { turn: 0.05 * Math.sin(t * 2.4) * (1 - ease(3.6, 5.2, t)) });
      g.save(); g.beginPath(); g.moveTo(lx - dx * 300, ly - dy * 300); g.lineTo(lx + dx * 500, ly + dy * 500); g.lineTo(500, -60); g.lineTo(-60, -60); g.closePath(); g.clip(); g.drawImage(P[0], 0, 0, 440, 440); g.restore();
      put(g, P[1], 0, 0);
      /* [comes from, rests at, starts, stays] */
      [[[-20, 60], [122, 268], 1.5, 1], [[150, -30], [196, 246], 1.8, 0], [[70, -20], [176, 300], 2.1, 1], [[-40, 330], [150, 330], 2.3, 0], [[250, 30], [238, 266], 2.5, 1]].forEach(function (n, i) {
        var s = out(n[2], n[2] + 1, t), a = Math.min(1, s * 3), go = n[3] ? 0 : ease(n[2] + 1, n[2] + 1.7, t); if (!s) return;
        var x = mix(n[0][0], n[1][0], s) + 14 * Math.sin(s * 7 + i) * (1 - s) + go * (i > 2 ? -50 : 40), y = mix(n[0][1], n[1][1], s) + go * 70;
        g.save(); g.globalAlpha = a * (1 - go); g.translate(x, y); g.rotate(-0.36 + 0.5 * (1 - s) * Math.sin(s * 5 + i) + go * 0.7); g.transform(1, 0, 0.28, 0.86, 0, 0);
        g.shadowColor = 'rgba(60, 36, 10, .4)'; g.shadowBlur = 2 + 8 * (1 - s); g.shadowOffsetY = 2 + 8 * (1 - s); g.fillStyle = '#fffaf0'; g.fillRect(-20, -15, 40, 30); g.shadowColor = 'transparent';
        g.strokeStyle = '#7a5a36'; g.lineWidth = 1.4; g.strokeRect(-20, -15, 40, 30); g.fillStyle = n[3] ? '#2f8f7d' : '#b9a98c'; g.fillRect(-20, -15, 40, 7); g.fillStyle = 'rgba(90, 70, 50, .5)'; g.fillRect(-14, -2, 24, 2.4); g.fillRect(-14, 5, 17, 2.4);
        var ok = n[3] ? out(3.3 + i * 0.12, 3.6 + i * 0.12, t) : 0; if (ok) { g.fillStyle = '#e8ab2c'; g.strokeStyle = '#8f5a12'; g.beginPath(); g.arc(14, 9, 5 * ok, 0, TAU); g.fill(); g.stroke(); } g.restore();
      });
      put(g, P[2], 212, 375, { dx: lx - 212, dy: ly - 375, turn: turn, size: 1 + 0.1 * k });
      var s = ease(4, 4.35, t), hit = t > 4.35 ? Math.exp(-(t - 4.35) * 9) * Math.sin((t - 4.35) * 26) * 0.06 : 0; if (s) put(g, P[3], 322, 309, { alpha: Math.min(1, s * 2.2), size: mix(1.7, 1, s) + hit });
    } },

    /* two beats, light along the vessels, and the buds open */
    heart: { files: ['heart-body', 'heart-buds', 'heart-flower'], time: 4.8, draw: function (g, P, t) {
      function beat(s) { return s < 0 ? 0 : Math.exp(-s * 7) * Math.sin(Math.min(Math.PI, s * 14)) * 1.6; }
      var b = 0; [0.3, 1.35, 2.4, 3.45].forEach(function (s) { b += beat(t - s) + 0.6 * beat(t - s - 0.27); });
      var z = 1 + 0.042 * b; g.save(); g.translate(230, 290); g.scale(z, z * (1 - 0.006 * b)); g.translate(-230, -290); g.drawImage(P[0], 0, 0, 440, 440);
      [[96, 77, -0.42, 1.7], [368, 188, 0.2, 2.3]].forEach(function (f, i) {
        var o = out(f[3], f[3] + 1.4, t); g.save(); g.beginPath(); if (i) g.rect(340, 130, 100, 100); else g.rect(40, 0, 100, 110); g.clip(); put(g, P[1], f[0], f[1], { alpha: 1 - ease(0.15, 0.6, o), size: 1 + 0.2 * o }); g.restore();
        if (o) put(g, P[2], 319, 58, { dx: f[0] - 319, dy: f[1] - 58, turn: f[2] * (2 - o), sx: 0.62 * (0.35 + 0.65 * o), sy: 0.62 * (0.7 + 0.3 * o), alpha: ease(0.1, 0.5, o) });
      });
      g.globalCompositeOperation = 'lighter';
      [[[205, 214], [204, 232], [212, 252], [238, 262]], [[256, 240], [261, 268], [258, 296], [245, 336], [222, 366], [172, 378]], [[256, 240], [262, 284], [277, 316], [283, 345]], [[256, 296], [228, 312], [182, 328]], [[158, 230], [126, 256], [116, 292]], [[222, 368], [212, 398]]].forEach(function (v, i) {
        [0.35, 1.4, 2.45].forEach(function (s) { var k = (t - s - (i === 5 ? 0.55 : 0)) / 0.95; if (k <= 0 || k >= 1.25) return; for (var j = 0; j < 9; j++) { var q = k - j * 0.032; if (q < 0 || q > 1) continue; var p = part(v, q); glow(g, p[0], p[1], 11 - j * 0.6, '255, 190, 90', 0.55 * (1 - j / 9)); } });
      });
      g.restore();
    } },

    /* the lamp sweeps, the sea rocks, and one wave breaks on the rock and falls back */
    lighthouse: { files: ['lighthouse-base', 'wave-left', 'wave-right', 'wave-front'], time: 6, draw: function (g, P, t) {
      var fade = ease(0, 0.7, t) * (1 - 0.35 * ease(5, 6, t)), a = 0.5 + ease(0, 6, t) * TAU * 1.5, calm = 1 - ease(4.6, 6, t);
      function beam(front) { [a, a + Math.PI].forEach(function (r) { var c = Math.cos(r), s = Math.sin(r); if (s > 0 !== front) return; var l = 285 * Math.abs(c), h = 13 + 30 * Math.abs(c) + 14 * Math.max(0, s), d = c < 0 ? -1 : 1; if (l < 12) return; var f = g.createLinearGradient(222, 0, 222 + d * l, 0); f.addColorStop(0, 'rgba(255, 240, 170, .95)'); f.addColorStop(0.35, 'rgba(255, 232, 140, .5)'); f.addColorStop(1, 'rgba(255, 232, 140, 0)'); g.globalAlpha = fade; shape(g, [[222, 58], [222 + d * l, 62 - h + 6 * s], [222 + d * l, 62 + h + 10 * s], [222, 66]], f); g.globalAlpha = 1; }); }
      beam(false);
      var up = ease(1.4, 2.5, t) * (1 - ease(2.75, 3.9, t)), pull = ease(0.5, 1.4, t) * (1 - ease(1.5, 2.3, t)), r = Math.sin(t * 1.9) * calm;
      put(g, P[1], 120, 292, { sx: 1 + 0.12 * up - 0.05 * pull, sy: 1 + 0.42 * up - 0.3 * pull + 0.03 * r, dx: 14 * up - 12 * pull, turn: 0.12 * up - 0.06 * pull });
      put(g, P[2], 336, 292, { sy: 1 + 0.1 * Math.sin(t * 1.7 + 1) * calm, turn: 0.04 * r }); g.drawImage(P[0], 0, 0, 440, 440);
      /* spray where it meets the rock */
      for (var i = 0; i < 34; i++) { var s = t - 2.25 - (i % 5) * 0.05, n = Math.sin(i * 78.2) * 0.5 + 0.5, m = Math.sin(i * 31.7) * 0.5 + 0.5; if (s < 0 || s > 1.3) continue; var x = 172 + (m - 0.62) * 150 * s, y = 226 - (70 + 120 * n) * s + 165 * s * s; g.fillStyle = 'rgba(255, 255, 255, ' + 0.95 * (1 - s / 1.3) + ')'; g.beginPath(); g.arc(x, y, 1.5 + 3.4 * m * (1 - s * 0.4), 0, TAU); g.fill(); }
      put(g, P[3], 220, 440, { sx: 1.02 + 0.012 * r, sy: 1 + 0.03 * (0.5 + 0.5 * Math.sin(t * 1.9 + 1.4)) * calm + 0.05 * up, dx: 5 * r });
      glow(g, 222, 62, 34 + 22 * Math.max(0, Math.sin(a)), '255, 236, 150', 0.75 * fade); beam(true);
    } },

    /* the bell swings, the tassel follows, and rings go out */
    bell: { files: ['bell-rope', 'bell-body', 'bell-tassel'], time: 4.8, draw: function (g, P, t) {
      var s = Math.max(0, t - 0.2), d = Math.exp(-s * 0.85) * (1 - ease(3.8, 4.8, t)), a = 0.24 * d * Math.sin(s * 5.4), late = Math.max(0, s - 0.22), b = 0.32 * Math.exp(-late * 0.8) * (1 - ease(3.8, 4.8, t)) * Math.sin(late * 5.4) * ease(0, 0.5, late);
      [0.5, 1.08, 1.66, 2.25].forEach(function (w, i) { var k = (t - w) / 1.7; if (k <= 0 || k >= 1) return; g.strokeStyle = 'rgba(255, 214, 104, ' + (1 - k) * (0.95 - i * 0.13) + ')'; g.lineWidth = 5 * (1 - k) + 1; g.beginPath(); g.arc(162, 224, 118 + 112 * out(0, 1, k), 0, TAU); g.stroke(); });
      put(g, P[2], 353, 284, { turn: b }); put(g, P[1], 206, 62, { turn: a }); put(g, P[0], 0, 0);
    } }
  };

  var moving = true, items = [];
  function Item(img) {
    this.img = img; this.name = img.getAttribute('src').replace(/^.*\/|\.webp$/g, ''); this.scene = SCENES[this.name]; this.t = 0; this.state = 'wait'; this.after = []; this.mem = {};
    this.canvas = document.createElement('canvas'); this.canvas.className = 'emblem live';
  }
  Item.prototype.load = function () {
    if (this.parts) return; var S = this, left = this.scene.files.length;
    this.parts = this.scene.files.map(function (f) { var i = new Image(); retry(i); i.decoding = 'async'; i.onload = function () { (i.decode ? i.decode().catch(function () {}) : Promise.resolve()).then(one); }; function one() { if (--left) return; S.ready = true; S.img.after(S.canvas); S.img.classList.add('under'); S.t = moving ? 0 : S.scene.time; S.paint(); if (S.wanted) S.play(); } i.src = 'assets/emblems/' + f + '.webp'; return i; });
  };
  Item.prototype.paint = function () {
    var c = this.canvas, b = this.back || (this.back = document.createElement('canvas')), px = Math.round(Math.min(1120, (c.clientWidth || 280) * Math.min(2, window.devicePixelRatio || 1))), g = b.getContext('2d'), top = c.getContext('2d');
    if (c.width !== px) c.width = c.height = b.width = b.height = px; g.setTransform(px / SIZE, 0, 0, px / SIZE, 0, 0); g.clearRect(0, 0, SIZE, SIZE); g.translate(PAD, PAD);
    this.scene.draw(g, this.parts, this.t, this.mem);
    /* its shadow on the lily pad is drawn in, so a resting drawing costs nothing to scroll */
    g = top; g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, px, px); g.shadowColor = 'rgba(4, 34, 34, .5)'; g.shadowBlur = px * 0.032; g.shadowOffsetY = px * 0.028; g.drawImage(b, 0, 0); g.shadowColor = 'transparent';
    /* playing again: the last frame fades out over the first */
    if (this.old && this.t < 0.35) { g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1 - this.t / 0.35; g.drawImage(this.old, 0, 0, px, px); g.globalAlpha = 1; }
  };
  Item.prototype.play = function () {
    if (!moving) return; if (!this.ready) { this.wanted = true; return; } if (this.state === 'play') return;
    if (this.state === 'done') { var o = this.old = document.createElement('canvas'); o.width = o.height = this.canvas.width; o.getContext('2d').drawImage(this.canvas, 0, 0); }
    this.state = 'play'; this.t = 0; var S = this, last = 0;
    requestAnimationFrame(function tick(now) {
      if (S.state !== 'play') return; if (moving) S.t += last ? Math.min(0.05, (now - last) / 1000) : 0; last = now;
      if (S.t >= S.scene.time) return S.end(); S.paint(); requestAnimationFrame(tick);
    });
  };
  Item.prototype.end = function () { this.state = 'done'; this.old = null; this.t = this.scene.time; if (this.ready) this.paint(); this.after.splice(0).forEach(function (f) { f(); }); };

  var near = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) { near.unobserve(e.target); e.target.item.load(); } }); }, { rootMargin: '900px 0px' });
  var arrive = new IntersectionObserver(function (es) { es.forEach(function (e) {
    var S = e.target.item; if (e.intersectionRatio > 0.6 && S.state === 'wait') { if (window.Emblems.arrive) window.Emblems.arrive(e.target); S.play(); } else if (!e.isIntersecting) { S.wanted = false; if (S.state === 'play') S.end(); }
  }); }, { threshold: [0, 0.62] });
  [].forEach.call(document.querySelectorAll('.emblem'), function (img) {
    var S = new Item(img), lily = img.parentNode, card = img.closest('.project'); if (!S.scene) return; items.push(S); lily.item = S; near.observe(lily); arrive.observe(lily);
    function again() { if (S.state === 'done') S.play(); }
    card.addEventListener('pointerenter', function (e) { if (e.pointerType === 'mouse') again(); }); card.addEventListener('focusin', again); lily.addEventListener('click', again);
  });
  window.addEventListener('resize', function () { items.forEach(function (S) { if (S.ready && S.state !== 'play') S.paint(); }); });

  window.Emblems = {
    move: function (on) { moving = on; items.forEach(function (S) { if (!on && S.ready && S.state === 'wait') { S.t = S.scene.time; S.state = 'done'; S.paint(); } }); },
    /* run f once the drawing beside this project has finished, or now if it is not playing */
    then: function (img, f) { var S = img.parentNode.item; if (S && S.state === 'play') S.after.push(f); else f(); }
  };
})();
