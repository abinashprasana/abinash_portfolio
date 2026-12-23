/* a picture that fails to load is asked for again, after 1 second and then 3 */
window.retry = function (im, giveUp) { var n = 0; im.onerror = function () { if (n++ < 2) setTimeout(function () { im.src = im.src; }, n * 2000 - 1000); else if (giveUp) giveUp(); }; };

/* Bends a flat picture of a creature along a moving spine (WebGL).
   The picture must be straight and horizontal, head at the right. */
(function () {
  'use strict';
  var COLS = 160, ROWS = 8;

  var VS = 'attribute vec2 p;attribute vec2 t;uniform vec2 res;uniform vec2 off;varying vec2 uv;varying vec2 w;' +
    'void main(){uv=t;w=p;vec2 c=(p+off)/res*2.-1.;gl_Position=vec4(c.x,-c.y,0.,1.);}';
  var FS = 'precision mediump float;uniform sampler2D tex;uniform float time,alpha,light,gild,sheen,lift;uniform vec2 front;uniform vec4 shade;varying vec2 uv;varying vec2 w;' +
    'float keep(float k){return front.y==0.?1.:smoothstep(0.,.03,(front.x-(1.-uv.x)+k)*front.y);}' +
    'void main(){float wob=.012*sin(uv.y*41.+time*5.)+.008*sin(uv.y*97.-time*7.);if(shade.a>0.){vec2 m=smoothstep(0.,.09,uv)*smoothstep(0.,.09,1.-uv);float a=texture2D(tex,uv,3.).a*m.x*m.y*keep(wob);gl_FragColor=vec4(shade.rgb*shade.a*a,shade.a*a)*alpha;return;}' +
    'vec4 c=texture2D(tex,uv);' +
    'float l=sin(w.x*.021+time*.9+sin(w.y*.027-time*.6)*1.7)*sin(w.y*.024-time*.7+sin(w.x*.019+time*.5)*1.5);' +
    'c.rgb*=(1.+light*l)*(1.+lift*uv.x);' +
    'c.rgb+=vec3(.17,.13,.05)*c.a*exp(-pow((1.-uv.x-sheen)*11.,2.));float edge=front.y==0.?0.:exp(-abs(front.x-(1.-uv.x)+wob)*26.);' +
    'c.rgb=mix(c.rgb,vec3(1.,.86,.46)*c.a,clamp(gild+edge,0.,1.));gl_FragColor=min(c,vec4(c.a))*alpha*keep(wob);}';

  function Stage(canvas) {
    var gl = canvas.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: true });
    if (!gl) return;
    this.gl = gl; this.canvas = canvas;
    var prog = this.prog = gl.createProgram();
    [[gl.VERTEX_SHADER, VS], [gl.FRAGMENT_SHADER, FS]].forEach(function (s) {
      var sh = gl.createShader(s[0]); gl.shaderSource(sh, s[1]); gl.compileShader(sh);
      if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(sh));
      gl.attachShader(prog, sh);
    });
    gl.bindAttribLocation(prog, 0, 'p'); gl.bindAttribLocation(prog, 1, 't'); gl.linkProgram(prog); gl.useProgram(prog);
    this.u = {};
    ['res', 'off', 'tex', 'time', 'alpha', 'light', 'shade', 'gild', 'front', 'sheen', 'lift'].forEach(function (n) { this.u[n] = gl.getUniformLocation(prog, n); }, this);
    this.verts = new Float32Array((COLS + 1) * (ROWS + 1) * 4);
    var idx = [], i, j, a;
    for (i = 0; i < COLS; i++) for (j = 0; j < ROWS; j++) { a = i * (ROWS + 1) + j; idx.push(a, a + 1, a + ROWS + 1, a + 1, a + ROWS + 2, a + ROWS + 1); }
    this.count = idx.length;
    this.ebo = gl.createBuffer(); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, this.ebo);
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(idx), gl.STATIC_DRAW);
    this.buf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, this.buf);
    gl.bufferData(gl.ARRAY_BUFFER, this.verts.byteLength, gl.DYNAMIC_DRAW);
    gl.enableVertexAttribArray(0); gl.enableVertexAttribArray(1);
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  }

  /* Mipmaps need power-of-two sizes in WebGL 1, so the picture is resampled once */
  Stage.prototype.texture = function (src, w, h) {
    var gl = this.gl, c = document.createElement('canvas'), tex = gl.createTexture();
    c.width = w; c.height = h; c.getContext('2d').drawImage(src, 0, 0, w, h);
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c);
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    return tex;
  };

  Stage.prototype.clear = function () {
    var gl = this.gl; gl.viewport(0, 0, this.canvas.width, this.canvas.height); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
  };

  /* o: tex, half (px), flip (1|-1), axis (0..1 spine height in the picture),
        time, alpha, light, flutter, gild (0..1 gold wash),
        front [position 0..1 from the head, 1 = show ahead of it, -1 = show behind it],
        sheen (-1 = off, else 0..1 position of a passing glint), shadow {x,y,color:[r,g,b,a]},
        only ('shade' | 'body'): draw just the shadow, or just the picture,
        flat: the picture does not bend; again: same shape as the last bent one drawn, so reuse it,
        thin: a slim picture, so work out its two edges only,
        across: for a wing, the way its width points (px, from middle to front edge) at each spine point,
        lift: how much lighter (or darker) the picture gets towards its right end,
        coils (px): the body crosses itself, so paint tail to head, each part shading what lies under it */
  Stage.prototype.draw = function (pts, o) {
    var gl = this.gl, v = this.verts, n = pts.length - 1, k = 0, i, j, axis = o.axis == null ? 0.5 : o.axis, count = this.count;
    if (o.flat) { /* a picture that does not bend needs only its four corners */
      var a = pts[0], b = pts[n], L = Math.hypot(a.x - b.x, a.y - b.y) || 1, nx = -(a.y - b.y) / L * o.half * o.flip, ny = (a.x - b.x) / L * o.half * o.flip;
      count = 6; if (!this.four) { this.four = gl.createBuffer(); this.six = gl.createBuffer(); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, this.six); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array([0, 1, 2, 2, 1, 3]), gl.STATIC_DRAW); }
      gl.bindBuffer(gl.ARRAY_BUFFER, this.four); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, this.six);
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([a.x - nx, a.y - ny, 1, 0, a.x + nx, a.y + ny, 1, 1, b.x - nx, b.y - ny, 0, 0, b.x + nx, b.y + ny, 0, 1]), gl.STREAM_DRAW);
    } else { if (!o.again) for (i = 0; i <= COLS; i++) {
      var u = i / COLS, f = u * n, q = Math.min(n - 1, f | 0), r = f - q;
      var p0 = pts[Math.max(0, q - 1)], p1 = pts[q], p2 = pts[q + 1], p3 = pts[Math.min(n, q + 2)];
      var x = p1.x + (p2.x - p1.x) * r, y = p1.y + (p2.y - p1.y) * r;
      var ax = p0.x - p2.x, ay = p0.y - p2.y, bx = p1.x - p3.x, by = p1.y - p3.y;
      var tx = ax + (bx - ax) * r, ty = ay + (by - ay) * r, l = Math.hypot(tx, ty) || 1; tx /= l; ty /= l;
      var la = Math.hypot(ax, ay) || 1, lb = Math.hypot(bx, by) || 1;
      var turn = (ax * by - ay * bx) / (la * lb), seg = Math.hypot(p2.x - p1.x, p2.y - p1.y) || 1, curv = -turn / seg;
      for (j = 0; j <= ROWS; j++) {
        if (o.thin && j % ROWS) { k += 4; continue; }
        var t = j / ROWS, d = (t - axis) * 2 * o.half * o.flip, e = Math.abs(t - axis) * 2;
        if (o.across) { var A = o.across[q], B = o.across[q + 1], g = (axis - t) * 2; v[k++] = x + (A.x + (B.x - A.x) * r) * g; v[k++] = y + (A.y + (B.y - A.y) * r) * g; v[k++] = 1 - u; v[k++] = t; continue; }
        /* squeeze the inside of a tight bend instead of letting it fold over */
        var fold = d * curv; if (fold > 0.45) d *= (0.45 + 0.4 * (1 - Math.exp(-(fold - 0.45) / 0.4))) / fold;
        var lag = (o.flutter || 0) * o.half * e * e * Math.sin(o.time * 3.1 - u * 9 + (t > axis ? 1.3 : 0));
        v[k++] = x - ty * d - tx * lag; v[k++] = y + tx * d - ty * lag; v[k++] = 1 - u; v[k++] = t;
      }
    }
    gl.bindBuffer(gl.ARRAY_BUFFER, this.buf); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, this.ebo); if (!o.again) gl.bufferData(gl.ARRAY_BUFFER, v, gl.STREAM_DRAW); }
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 16, 0); gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 2, gl.FLOAT, false, 16, 8);
    gl.useProgram(this.prog); gl.bindTexture(gl.TEXTURE_2D, o.tex);
    gl.uniform2f(this.u.res, this.canvas.width, this.canvas.height); gl.uniform1i(this.u.tex, 0);
    gl.uniform1f(this.u.time, o.time); gl.uniform1f(this.u.light, o.light || 0); gl.uniform1f(this.u.alpha, o.alpha == null ? 1 : o.alpha);
    gl.uniform1f(this.u.gild, o.gild || 0); gl.uniform2f(this.u.front, o.front ? o.front[0] : 0, o.front ? o.front[1] : 0);
    gl.uniform1f(this.u.sheen, o.sheen == null ? -1 : o.sheen); gl.uniform1f(this.u.lift, o.lift || 0);
    if (o.thin) { /* a slim picture needs only its two edges */
      if (!this.edge) { var e2 = []; for (i = 0; i < COLS; i++) { var m = i * (ROWS + 1); e2.push(m, m + ROWS, m + ROWS + 1, m + ROWS, m + ROWS * 2 + 1, m + ROWS + 1); } this.edge = gl.createBuffer(); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, this.edge); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(e2), gl.STATIC_DRAW); }
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, this.edge); count = COLS * 6;
    }
    if (o.coils) return this.coil(o.coils);
    if (o.shadow && o.only !== 'body') {
      gl.uniform2f(this.u.off, o.shadow.x, o.shadow.y); gl.uniform4fv(this.u.shade, o.shadow.color);
      gl.drawElements(gl.TRIANGLES, count, gl.UNSIGNED_SHORT, 0);
    }
    if (o.only === 'shade') return;
    gl.uniform2f(this.u.off, 0, 0); gl.uniform4f(this.u.shade, 0, 0, 0, 0);
    gl.drawElements(gl.TRIANGLES, count, gl.UNSIGNED_SHORT, 0);
  };

  Stage.prototype.coil = function (drop) {
    var gl = this.gl, S = this, parts = 16, each = this.count / parts, c;
    function part(k) { gl.drawElements(gl.TRIANGLES, each, gl.UNSIGNED_SHORT, k * each * 2); }
    function alpha(v) { gl.colorMask(false, false, false, true); gl.clearColor(0, 0, 0, v); gl.clear(gl.COLOR_BUFFER_BIT); gl.colorMask(true, true, true, true); }
    alpha(0); /* canvas alpha now records where the body is, so its shadow falls on nothing else */
    for (c = parts + 1; c >= 0; c--) {
      if (c > 1) {
        gl.blendEquationSeparate(gl.FUNC_REVERSE_SUBTRACT, gl.FUNC_ADD); gl.blendFuncSeparate(gl.DST_ALPHA, gl.ONE, gl.ZERO, gl.ONE);
        gl.uniform2f(S.u.off, drop * 0.35, drop); gl.uniform4f(S.u.shade, 0.62, 0.66, 0.6, 0.62); part(c - 2);
        gl.blendEquation(gl.FUNC_ADD); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      }
      if (c < parts) { gl.uniform2f(S.u.off, 0, 0); gl.uniform4f(S.u.shade, 0, 0, 0, 0); part(c); }
    }
    alpha(1);
  };

  window.RibbonStage = Stage;
})();
