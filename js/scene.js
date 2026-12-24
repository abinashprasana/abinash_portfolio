/* The pond: water, plants, koi, and the endings: the koi take turns to change, one each time. */
(function () {
  'use strict';
  var TAU = Math.PI * 2, RISE = 5.4, DRAG = 0.22, PACE = 0.17, PRELUDE = 1.5;
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function mix(a, b, t) { return a + (b - a) * t; }
  function ease(a, b, v) { var t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }

  var WATER = 'precision highp float;uniform vec2 res;uniform float time,dusk,sky,dpr,spin,fore,cam,deep,grain;uniform vec3 lit,far,sun0,open,pal[11];uniform float kind;uniform vec4 rip[6],vort,glow;' +
    'float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}' +
    'float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}' +
    'float fbm(vec2 p){return n(p)*.5+n(p*2.03+7.)*.27+n(p*4.1+3.)*.15+n(p*8.2)*.08;}' +
    /* thin bright lines where refracted light gathers */
    'float net(vec2 p,float t){vec2 q=p;float c=1.;for(int i=0;i<5;i++){float k=t*(1.-3.5/float(i+1));q=p+vec2(cos(k-q.x)+sin(k+q.y),sin(k-q.y)+cos(k+q.x));c+=1./length(vec2(p.x/(sin(q.x+k)/.005),p.y/(cos(q.y+k)/.005)));}c=1.17-pow(c/5.,1.4);return clamp(pow(abs(c),8.),0.,1.);}' +
    /* one bank of round painted clouds: signed distance to its outline, in px */
    'float bank(vec2 p,float base,float w,float k){float d=base-p.y+w*.12,i=floor(p.x/w);for(int j=-1;j<=1;j++){float c=i+float(j);d=min(d,length(p-vec2((c+.5+.25*(h(vec2(c,k))-.5))*w,base))-w*(.5+.34*h(vec2(k,c+3.))));}return d;}' +
    'void main(){vec2 px=vec2(gl_FragCoord.x,res.y-gl_FragCoord.y)/dpr,u=px/(res/dpr);vec2 bend=vec2(0.);float glint=0.;' +
    'for(int i=0;i<6;i++){vec2 d=px-rip[i].xy;float r=length(d)+.01,a=rip[i].z,R=a*150.;float w=exp(-pow((r-R)/26.,2.))*rip[i].w*exp(-a*1.5);float s=sin((r-R)*.24);bend+=d/r*w*s*14.;glint+=w*max(0.,s);}' +
    'vec2 vd=px-vort.xy;float vr=length(vd)+1.,vf=vort.z*exp(-vr*vr/(vort.w*vort.w)),ta=-spin*vf,tc=cos(ta),ts=sin(ta);' +
    'vec2 p=px+bend;p.y+=cam;if(vort.z>0.)p=vort.xy+vec2(0.,cam)+mat2(tc,ts,-ts,tc)*(p-vec2(0.,cam)-vort.xy);float big=fbm(p*.0022+vec2(time*.012,-time*.008));' +
    'float dim=max(dusk,deep);' + /* lit, far: the water colour for this part of the page */
    'float g=clamp(big*1.25+(u.y-.5)*.35-.1,0.,1.);vec3 w=mix(lit,far,g);' +
    'w=mix(w,far*mix(.82,.62,dim),.55*smoothstep(.42,.98,length((u-.5)*vec2(1.,1.12))*1.35));' + /* deeper towards the edges */
    'float c=sky<1.?net(mod(p*.0095,TAU)-250.,time*.38+23.):0.;w+=mix(vec3(.20,.19,.15),mix(vec3(.09,.22,.20),vec3(.20,.27,.30),deep),dim)*c*(.35+.65*big);' +
    /* ground mineral pigment: fine and pale at the top of the page, coarser and richer further down */
    'vec2 gp=mod(p,1024.);float gr=mix(n(gp*1.15),n(gp*.52+9.),grain);w*=1.+(gr-.5)*mix(.045,.15,grain);' +
    'w+=glint*mix(vec3(.24),vec3(.22,.32,.28),dim);' +
    'if(vort.z>0.){float an=atan(vd.y,vd.x),br=fbm(p*.007+3.);float arm=pow(.5+.5*sin(3.*(an-spin*1.3)-7.*log(vr/vort.w)+br*2.6),4.);w=mix(w,far*.62,.62*vort.z*exp(-vr*vr/(vort.w*vort.w*.2)));' +
    'w=mix(w,mix(vec3(1.,.985,.93),vec3(.97,.81,.46),max(dim,step(1.5,kind))),arm*vf*(.25+.9*br)*.8);}' +
    'if(glow.z>0.){vec2 gd=px-glow.xy;w+=(kind<1.5?vec3(.20,.22,.22):vec3(.50,.25,.05))*glow.z*exp(-dot(gd,gd)/(glow.w*glow.w))*(.7+.6*big);}' + /* the water lights up beneath a koi about to become a bird */
    'float cov=0.;if(sky>0.){float b=fbm(vec2(px.x*.0016-time*.015,px.y*.0046));vec2 sz=res/dpr;float q=clamp(sqrt(sz.x*sz.y)/1000.,.55,1.3);' +
    'vec3 s=mix(mix(pal[0],pal[1],smoothstep(0.,.95,u.y)),pal[2],smoothstep(.42,.8,b)*.55);' +
    'vec2 sv=px-sz*sun0.xy;float sr=length(sv),sd=sr-sun0.z*q;' +
    's=mix(s,pal[3],exp(-max(sd,0.)/(150.*q))*mix(.85,.6,dusk));' +
    /* the crane's sky keeps the rings of the water it left; the phoenix's sun has slow rays */
    'if(kind>.5&&kind<1.5)s=mix(s,pal[9],(1.-smoothstep(.4,1.6,abs(mod(sd+time*5.,46.*q)-23.*q)))*step(0.,sd)*exp(-sd/(330.*q))*.34);' +
    'if(kind>1.5)s=mix(s,pal[4],smoothstep(.1,.75,sin(atan(sv.y,sv.x)*18.+time*.05))*smoothstep(0.,40.*q,sd)*exp(-max(sd,0.)/(520.*q))*.3);' +
    'vec3 sun=pal[4]*(.93+.13*fbm(px*.021)+.03*fbm(px*.16+9.));s=mix(s,sun,(1.-smoothstep(-1.,1.,sd))*.92);' +
    'vec2 cs=kind<.5?vec2(1.):kind<1.5?vec2(.5,1.):vec2(1.25);' +
    'for(int i=0;i<4;i++){if(fore>0.&&i<2)continue;float f=float(i);float dr=(4.+f*5.)*time*(mod(f,2.)<.5?1.:-1.);' +
    'float base=sz.y*(.80+f*.07+.34*(1.-smoothstep(.1,1.,sky)));vec2 cp=px+vec2(dr+f*170.,sin(time*.25+f*2.)*5.);cp=vec2(cp.x,cp.y-base)*cs+vec2(0.,base);float d=bank(cp,base,(215.-f*14.)*q,f*7.+1.)/cs.y;' +
    'vec3 top=mix(pal[5],pal[6],f/3.),low=mix(pal[7],pal[8],f/3.);' +
    'vec3 c2=mix(top,low,smoothstep(0.,130.*q,-d));s*=1.-.16*exp(-max(d,0.)/(16.*q));s=mix(s,c2,1.-smoothstep(-.7,.7,d));cov=max(cov,1.-smoothstep(-.7,.7,d));' +
    's=mix(s,pal[9],(1.-smoothstep(.5,1.7,abs(d+1.5)))*.95);' +
    's=mix(s,pal[10],(1.-smoothstep(.2,1.1,abs(d+13.*q)))*.45);}' +
    /* the dragon's sky comes down from above; the birds' opens in a ring from where they break the surface */
    'float gap=length(px-open.xy)/length(sz),e=kind<.5?sky*1.6-u.y*.6:(sky*1.25-gap)*7.;w=mix(w,s,smoothstep(0.,1.,e));if(kind>.5)w+=(kind<1.5?vec3(.14,.17,.20):vec3(.34,.15,.03))*exp(-pow((e-.35)*2.2,2.))*(1.-smoothstep(.75,1.,sky))*step(.001,sky);}' +
    'gl_FragColor=vec4(w,1.)*(fore>0.?cov*smoothstep(.55,1.,sky):1.);}';
  WATER = WATER.replace(/TAU/g, '6.28318');

  var DOTS = 'attribute vec4 a;uniform vec2 res;uniform float dpr;varying float v;void main(){vec2 c=a.xy*dpr/res*2.-1.;gl_Position=vec4(c.x,-c.y,0.,1.);gl_PointSize=a.z*dpr;v=a.w;}';
  var LEAF = 'precision mediump float;uniform vec3 ca,cb;varying float v;void main(){vec2 p=gl_PointCoord-.5;float d=abs(p.x)*1.5+abs(p.y);float a=(1.-smoothstep(.22,.46,d))*abs(v);gl_FragColor=vec4(mix(ca,cb,smoothstep(.3,.0,d))*a,a);}';

  /* The three endings. Colours: sky above, sky below, haze, glow round the sun, sun, nearest and
     furthest cloud (upper side, then lower side), cloud edge, inner edge; by day, then at dusk. */
  var ENDINGS = [
    { koi: 0, sun: 250, leaf: [[0.93, 0.66, 0.22], [1, 0.93, 0.66]], files: {},
      day: [[0.62, 0.84, 0.83], [1, 0.90, 0.70], [1, 0.98, 0.93], [1, 0.93, 0.74], [0.985, 0.76, 0.36], [1, 0.97, 0.90], [1, 0.90, 0.80], [0.98, 0.86, 0.74], [0.96, 0.74, 0.62], [0.80, 0.55, 0.18], [0.88, 0.66, 0.32]],
      dusk: [[0.035, 0.14, 0.18], [0.13, 0.33, 0.35], [0.20, 0.42, 0.43], [0.46, 0.50, 0.38], [0.95, 0.85, 0.60], [0.24, 0.47, 0.48], [0.09, 0.25, 0.29], [0.10, 0.28, 0.32], [0.04, 0.14, 0.18], [0.93, 0.73, 0.36], [0.72, 0.60, 0.34]] },
    { koi: 1, sun: 225, leaf: [[0.74, 0.84, 0.95], [1, 1, 1]], body: 'crane', half: 0.1302, wing: 'crane-wing', span: 0.7616, chord: 0.2672, hip: 0.4206, files: { crane: [1024, 256], 'crane-wing': [1024, 512] },
      day: [[0.62, 0.76, 0.89], [0.97, 0.92, 0.93], [1, 1, 1], [1, 0.89, 0.87], [0.85, 0.23, 0.19], [1, 1, 1], [0.88, 0.93, 0.98], [0.80, 0.87, 0.94], [0.68, 0.79, 0.90], [0.40, 0.54, 0.70], [0.62, 0.72, 0.83]],
      dusk: [[0.045, 0.08, 0.19], [0.19, 0.27, 0.43], [0.28, 0.36, 0.52], [0.46, 0.34, 0.44], [0.80, 0.25, 0.23], [0.40, 0.50, 0.68], [0.20, 0.28, 0.45], [0.20, 0.28, 0.46], [0.09, 0.14, 0.27], [0.80, 0.87, 0.96], [0.55, 0.63, 0.78]] },
    { koi: 2, sun: 280, leaf: [[0.93, 0.32, 0.10], [1, 0.86, 0.45]], body: 'phoenix', half: 0.2186, wing: 'phoenix-wing', span: 0.7963, chord: 0.4008, hip: 0.4314, plumes: true, files: { phoenix: [1024, 512], 'phoenix-wing': [1024, 1024], 'phoenix-plume': [1024, 256], 'phoenix-ribbon': [1024, 256] },
      day: [[0.74, 0.60, 0.82], [1, 0.80, 0.62], [1, 0.88, 0.82], [1, 0.87, 0.62], [1, 0.955, 0.83], [1, 0.82, 0.78], [0.93, 0.58, 0.62], [0.93, 0.57, 0.61], [0.68, 0.36, 0.53], [0.85, 0.55, 0.18], [0.97, 0.74, 0.44]],
      dusk: [[0.10, 0.045, 0.17], [0.42, 0.14, 0.25], [0.48, 0.20, 0.31], [0.80, 0.38, 0.27], [0.86, 0.40, 0.26], [0.46, 0.18, 0.32], [0.24, 0.09, 0.22], [0.24, 0.08, 0.22], [0.11, 0.04, 0.14], [0.96, 0.68, 0.34], [0.72, 0.42, 0.30]] }
  ];

  /* the flaming pearl that dragons chase in the old paintings */
  var PEARL = 'precision mediump float;uniform float time,dusk,show;void main(){vec2 p=gl_PointCoord*2.-1.;float r=length(p),a=atan(p.y,p.x);' +
    'float ball=1.-smoothstep(.215,.235,r);vec3 n=vec3(p/.23,sqrt(max(0.,1.-r*r/.0529)));float lit=clamp(dot(n,normalize(vec3(-.45,-.6,.75))),0.,1.);' +
    'vec3 c=mix(vec3(.93,.60,.50),vec3(1.,.97,.90),lit);c=mix(c,vec3(.74,.90,.86),.35*pow(1.-n.z,2.));c+=pow(lit,18.)*.4;' +
    'float h=clamp((.18-p.y)/1.05,0.,1.),sway=h*(.13*sin(p.y*6.+time*3.7)+.05*sin(p.y*13.+time*6.1)),x=p.x+sway;' +
    'float mid=.33*pow(1.-h,.75)*(1.+.16*sin(p.y*15.+time*7.));float h2=clamp((.2-p.y)/.68,0.,1.),sx=abs(x)-.17-.12*h2;float side=.15*(1.-h2)*(1.+.2*sin(p.y*17.+time*6.3+sign(x)));' +
    'float m1=1.-smoothstep(mid*.72,mid+.01,abs(x)),m2=1.-smoothstep(side*.7,side+.01,abs(sx));float fl=max(m1*smoothstep(0.,.12,1.-h),m2*smoothstep(0.,.2,1.-h2))*(1.-smoothstep(.93,1.,r/mix(.29,1.2,smoothstep(.14,-.12,p.y))));' +
    'vec3 fc=mix(vec3(1.,.82,.38),vec3(.90,.28,.13),smoothstep(.15,.75,h)*.75+.25*smoothstep(.0,.3,abs(x)));' +
    'float g=exp(-r*r*6.)*(1.-smoothstep(.75,1.,r))*mix(.35,.6,dusk);vec4 o=vec4(vec3(1.,.82,.45)*g,g*.55);o=mix(o,vec4(fc,1.),fl*.92);o=mix(o,vec4(min(c,1.),1.),ball);gl_FragColor=o*show;}';

  function program(gl, vs, fs) {
    var p = gl.createProgram();
    [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]].forEach(function (s) {
      var sh = gl.createShader(s[0]); gl.shaderSource(sh, s[1]); gl.compileShader(sh);
      if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(sh));
      gl.attachShader(p, sh);
    });
    gl.bindAttribLocation(p, 0, 'a'); gl.linkProgram(p); return p;
  }

  /* n points spaced evenly along a polyline, starting at its first point */
  function along(line, length, n) {
    var out = [], i = 0, acc = 0, step = length / (n - 1), seg = 0;
    for (var k = 0; k < n; k++) {
      var want = k * step;
      while (i < line.length - 2 && acc + (seg = Math.hypot(line[i + 1].x - line[i].x, line[i + 1].y - line[i].y)) < want) { acc += seg; i++; }
      var a = line[Math.min(i, line.length - 2)], b = line[Math.min(i + 1, line.length - 1)], l = Math.hypot(b.x - a.x, b.y - a.y) || 1, t = (want - acc) / l;
      out.push({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t });
    }
    return out;
  }

  /* A koi swims in bursts: a few tail beats push it on, then it holds its body still and glides.
     It turns by bending its whole body into a C and letting the tail follow. x, y is the nose;
     px, py the point about a third of the way back that the body turns around. */
  var PIVOT = 0.34, STRIDE = 0.52;
  function Koi(x, y, a, size, seed, skin) {
    this.size = size; this.seed = seed; this.skin = skin; this.a = this.way = a; this.v = size * 0.16; this.beat = seed;
    this.amp = 0.3; this.rate = 0.8; this.beats = 0; this.rest = 0.6 + seed * 0.35; this.bend = this.bendV = this.tail = 0; this.fold = 0.3; this.scull = 0; this.z = 0; this.deep = 0; this.away = 0; this.linger = 0;
    this.px = x - Math.cos(a) * size * PIVOT; this.py = y - Math.sin(a) * size * PIVOT; this.pose();
  }
  /* the body line without the swimming wave, nose first */
  Koi.prototype.pose = function () {
    var n = 40, step = this.size / (n - 1), mid = Math.round(PIVOT * (n - 1)), out = [], i, x = this.px, y = this.py, a;
    out[mid] = { x: x, y: y };
    for (i = mid - 1; i >= 0; i--) { a = this.a + this.bend * 0.55 * ease(0, mid * 0.8, mid - i); x += Math.cos(a) * step; y += Math.sin(a) * step; out[i] = { x: x, y: y }; }
    for (x = this.px, y = this.py, i = mid + 1; i < n; i++) { var u = (i - mid) / (n - 1 - mid); a = this.a - (this.bend * 0.35 * u + this.tail * 0.95 * u * u); x -= Math.cos(a) * step; y -= Math.sin(a) * step; out[i] = { x: x, y: y }; }
    this.trail = out; this.x = out[0].x; this.y = out[0].y;
  };
  Koi.prototype.shift = function (dy) { this.py += dy; this.y += dy; this.trail.forEach(function (v) { v.y += dy; }); };
  /* one step of free swimming towards tx, ty; keen: 0 idle, 1 going somewhere */
  Koi.prototype.swim = function (tx, ty, keen, dt) {
    var L = this.size, far = Math.hypot(tx - this.px, ty - this.py), off = Math.atan2(ty - this.py, tx - this.px) - this.a, flee = this.away > 0; off = Math.atan2(Math.sin(off), Math.cos(off));
    if (flee) this.away -= dt;
    /* small errors are left alone, so a glide stays straight */
    if (Math.abs(off) > 0.42) this.turning = true; else if (Math.abs(off) < 0.1) this.turning = false;
    var idle = keen < 0.5, aim = this.turning && !(idle && this.v < L * 0.05) ? clamp(off * 0.95, -1, 1) * (flee ? 1.5 : idle ? 0.35 : 0.85) : 0, k = flee ? 13 : 4.6;
    this.bendV += ((aim - this.bend) * k * k - this.bendV * 1.35 * k) * dt; this.bend += this.bendV * dt;
    this.tail += (this.bend - this.tail) * Math.min(1, dt * (flee ? 9 : 4.2)); /* the tail comes round after the head */
    this.a += this.bend * (0.34 + 2.5 * Math.min(0.5, this.v / L) + (flee ? 1.6 : 0)) * dt;
    if (this.beats > 0) {
      this.beats -= this.rate * dt;
      if (this.beats <= 0) { this.beats = 0; this.rest = flee ? 0.1 : (idle ? 2 + Math.random() * 2.2 : 1.1 + Math.random() * 2.1); }
    } else {
      this.rest -= dt;
      if (flee || (!idle && this.rest <= 0) || (!idle && this.turning && this.v < L * 0.1)) {
        /* one to three beats, now and then a single flick */
        this.beats = flee ? 2.5 : Math.random() < 0.28 ? 0.5 : 1 + Math.round(Math.random() * 4) / 2; this.pace = flee ? 2.7 : (0.78 + Math.random() * 0.3) * (1 + 0.25 * clamp(far / L - 2, 0, 1) + (this.hurry || 0)) * Math.sqrt(1 + clamp(1 - L / 400, 0, 0.6));
      }
    }
    var on = this.beats > 0;
    this.rate += ((on ? this.pace : 0.42) - this.rate) * Math.min(1, dt * (flee ? 14 : 5)); this.amp += ((on ? (flee ? 1.35 : 1) : 0.07) - this.amp) * Math.min(1, dt * (flee ? 12 : on ? 4.2 : 2.3));
    this.beat += TAU * this.rate * dt;
    var push = on ? this.rate * STRIDE * L * this.amp : 0;
    if (push > this.v) this.v += (push - this.v) * Math.min(1, dt * (flee ? 7 : 1.7)); else this.v -= this.v * (0.2 + 0.55 * this.v / L + (idle ? 0.75 : 0) + (flee ? 0 : Math.abs(this.bend) * 0.25)) * dt;
    var w = this.a - this.way; this.way += Math.atan2(Math.sin(w), Math.cos(w)) * Math.min(1, dt * 3.4); /* it slides a little through a turn */
    this.px += Math.cos(this.way) * this.v * dt; this.py += Math.sin(this.way) * this.v * dt;
    /* side fins: swept back while the tail works, open for gliding, sculling when it hangs still */
    this.still = (this.still || 0) + ((this.v < L * 0.07 ? 1 : 0) - (this.still || 0)) * Math.min(1, dt * 2);
    this.fold += ((on ? 0.8 : idle ? 0.05 : 0.22) - this.fold) * Math.min(1, dt * 3); this.scull += dt * (1.6 + 2.6 * this.still);
    this.z = 0.6 * Math.sin(this.scull * 0.09 + this.seed * 2) + 0.4 * Math.sin(this.scull * 0.053 + this.seed);
    this.pose();
  };
  /* led along a set line (the leap): the body follows the nose */
  Koi.prototype.tow = function (dt) {
    var L = this.size; this.amp += (1 - this.amp) * Math.min(1, dt * 3); this.fold += (0.75 - this.fold) * Math.min(1, dt * 3); this.beat += TAU * Math.max(0.5, this.v / (STRIDE * L)) * dt; this.bend = this.tail = 0; this.z *= 1 - Math.min(1, dt * 2);
    this.x += Math.cos(this.a) * this.v * dt; this.y += Math.sin(this.a) * this.v * dt;
    var h = this.trail[0]; if (Math.hypot(h.x - this.x, h.y - this.y) > 5) { this.trail.unshift({ x: this.x, y: this.y }); if (this.trail.length > 460) this.trail.pop(); }
  };
  Koi.prototype.spine = function () {
    var p = along([{ x: this.x, y: this.y }].concat(this.trail), this.size, 40), n = p.length, out = [], amp = this.size * this.amp;
    for (var i = 0; i < n; i++) {
      var a = p[Math.max(0, i - 2)], b = p[Math.min(n - 1, i + 2)], dx = a.x - b.x, dy = a.y - b.y, l = Math.hypot(dx, dy) || 1, u = i / (n - 1);
      /* nearly still behind the head, widest at the tail, which lags a touch more */
      var w = amp * (0.022 - 0.062 * u + 0.128 * u * u) * Math.sin(this.beat - u * 5.6 - 0.7 * ease(0.8, 1, u));
      out.push({ x: p[i].x - dy / l * w, y: p[i].y + dx / l * w });
    }
    return out;
  };

  function Pond(canvas, base, ready) {
    var S = this, stage = new window.RibbonStage(canvas), gl = stage.gl; if (!gl) throw new Error('WebGL is not available');
    S.canvas = canvas; S.stage = stage; S.gl = gl; S.time = 0; S.dusk = S.duskTo = 0; S.mode = 'pond'; S.p = 0; S.playing = true; S.bloom = 0;
    canvas.addEventListener('webglcontextlost', function (e) { e.preventDefault(); S.loaded = false; });
    S.pointer = null; S.rip = []; S.ripAt = 0; S.leaf = [];
    S.water = program(gl, 'attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}', WATER); S.dots = program(gl, DOTS, LEAF);
    S.quad = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, S.quad); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    S.dotBuf = gl.createBuffer(); S.dotData = new Float32Array(256 * 4); S.spark = []; S.spin = 0; S.sink = 0; S.lx = S.ly = 0; S.words = [];
    /* set by the page: scroll position, how many petals, how strong the current, where the big koi likes to be */
    S.tone = S.toneTo = 0; S.scales = S.scalesTo = 0; /* water colour, gold scales */
    S.cam = S.camTo = 0; S.petals = S.petalsTo = 5; S.flow = S.flowTo = 0; S.drift = 0; S.home = [0.5, 0.36, 0.52, 0.33];
    S.pearl = program(gl, DOTS, PEARL); S.ploc = {}; ['res', 'dpr', 'time', 'dusk', 'show'].forEach(function (n) { S.ploc[n] = gl.getUniformLocation(S.pearl, n); });
    S.loc = {}; ['res', 'time', 'dusk', 'sky', 'dpr', 'rip', 'vort', 'glow', 'spin', 'fore', 'cam', 'deep', 'grain', 'lit', 'far', 'sun0', 'open', 'pal', 'kind'].forEach(function (n) { S.loc[n] = gl.getUniformLocation(S.water, n); });
    S.dloc = { res: gl.getUniformLocation(S.dots, 'res'), dpr: gl.getUniformLocation(S.dots, 'dpr'), ca: gl.getUniformLocation(S.dots, 'ca'), cb: gl.getUniformLocation(S.dots, 'cb') };
    for (var i = 0; i < 90; i++) S.leaf.push({ x: Math.random(), y: Math.random(), s: 3 + Math.random() * 6, k: Math.random() * TAU, v: 0.4 + Math.random() });
    S.base = base; S.kind = 0; S.turn = 0; try { S.turn = (localStorage.getItem('koi-turn') | 0) % 3; } catch (e) { /* storage switched off: start with the dragon */ }
    S.resize(); S.reset();
    S.tex = {}; var files = { 'koi-body': [1024, 512], 'koi-red-fin': [256, 256], 'koi-tancho': [1024, 512], 'koi-tancho-fin': [256, 256], 'koi-gold': [1024, 512], 'koi-gold-fin': [256, 256], dragon: [2048, 512], 'lotus-bud': [256, 256], 'lotus-half': [512, 512], 'lotus-open': [512, 512], 'pad-jade': [512, 512], 'pad-teal': [512, 512], petal: [128, 128] }, left = Object.keys(files).length;
    Object.keys(files).forEach(function (n) {
      var im = new Image(); retry(im); im.onload = function () { if (n === 'koi-body') S.koiArt = im; S.tex[n] = stage.texture(im, files[n][0], files[n][1]); if (!--left) { S.loaded = true; S.draw(); if (ready) ready(); S.fetch(S.turn); } };
      im.src = base + n + '.webp';
    });
  }

  /* pictures for one ending, loaded only when its turn is next */
  Pond.prototype.fetch = function (kind) {
    var S = this, want = ENDINGS[kind].files;
    Object.keys(want).forEach(function (n) { if (S.tex[n] !== undefined) return; S.tex[n] = null; var im = new Image(); im.onload = function () { S.tex[n] = S.stage.texture(im, want[n][0], want[n][1]); }; retry(im, function () { delete S.tex[n]; }); im.src = S.base + n + '.webp'; });
  };

  Pond.prototype.resize = function () {
    var r = this.canvas.getBoundingClientRect(), d = Math.min(window.devicePixelRatio || 1, r.width < 700 ? 1.5 : 1.75);
    if (this.lite) d = 1;
    this.w = r.width; this.h = r.height; this.dpr = d; this.canvas.width = Math.round(r.width * d); this.canvas.height = Math.round(r.height * d);
    this.small = r.width < 700; this.slim = r.width < 1000 && r.height > r.width * 0.9; /* slim: the sky is above the contact card, not beside it */ this.unit = clamp(Math.sqrt(r.width * r.height) / 1000, 0.52, 1.25);
    var W = r.width, H = r.height, q = this.unit, tuck = this.small ? 0.07 : 0, trim = this.small ? 0.8 : 1; /* phones: keep plants to the edges */
    this.plants = [
      ['pad-jade', 0.02, 0.12, 270, 0.3], ['pad-teal', 0.15, 0.0, 200, 2.1], ['pad-teal', 0.95, 0.93, 280, 4.2], ['pad-jade', 0.82, 1.02, 230, 1.1], ['pad-jade', 1.0, 0.68, 170, 5.2], ['pad-teal', 0.0, 0.36, 130, 3.4]
    ].map(function (a) { return { n: a[0], x: (a[1] + (a[1] < 0.5 ? -tuck : tuck)) * W, y: a[2] * H, s: a[3] * q * trim, r: a[4] }; });
    this.lotus = [[0.036, 0.15, 190, 0], [0.925, 0.86, 225, 0.35], [0.14, 0.02, 120, 0.7]].map(function (a) { return { x: (a[0] + (a[0] < 0.5 ? -tuck : tuck)) * W, y: a[1] * H, s: a[2] * q * trim, d: a[3] }; });
    if (this.course) { this.p = this.rest = 1; this.mode = 'dragon'; this.settle(); }
  };

  Pond.prototype.reset = function () {
    var W = this.w, H = this.h, q = this.unit;
    /* on wide screens they start on the right, clear of the name */
    var at = this.small ? [0.62, 0.86, -0.1, 0.3, 0.92, 0.2, 0.86, 0.7, 2.9] : [0.84, 0.5, 0.5, 0.64, 0.86, 0.1, 0.92, 0.22, 2.7];
    this.koi = [[380, 0, 'red'], [232, 2.2, 'tancho'], [196, 4.1, 'gold']].map(function (k, n) { return new Koi(W * at[n * 3], H * at[n * 3 + 1], at[n * 3 + 2], k[0] * q, k[1], k[2]); });
    this.mode = 'pond'; this.p = this.rest = this.spin = this.sink = 0; this.course = this.bird = null; this.spark = [];
  };

  Pond.prototype.ripple = function (x, y, f) { this.rip.unshift([x, y, 0, f]); this.rip.length = Math.min(6, this.rip.length); };
  Pond.prototype.startle = function (x, y) {
    this.ripple(x, y, 1);
    this.koi.forEach(function (k) { var d = Math.hypot(k.x - x, k.y - y); if (d < 280) { k.away = 0.85; k.beats = 0; k.linger = 0; k.goal = null; var l = d || 1; k.fx = k.px + (k.px - x) / l * k.size * 3; k.fy = k.py + (k.py - y) / l * k.size * 3; } }); this.bored = 3;
  };
  /* Each time the end is reached it is the next koi's turn: dragon, crane, phoenix. The place is kept
     between visits. The other two stay koi and swim off. */
  Pond.prototype.leap = function (kind) {
    var S = this; if (S.sink) S.reset(); if (S.mode !== 'pond') return;
    if (kind == null) {
      kind = S.turn; if (!Object.keys(ENDINGS[kind].files).every(function (n) { return S.tex[n]; })) { S.fetch(kind); kind = 0; } /* not loaded yet: the dragon always is */
      S.turn = (kind + 1) % 3; S.fetch(S.turn); try { localStorage.setItem('koi-turn', S.turn); } catch (e) { /* fine without */ }
    }
    S.kind = kind; S.mode = 'rise'; S.p = S.rest = 0; if (kind) S.hatch(); else S.chart();
    S.koi.forEach(function (k, n) { if (n === kind) return; var x = k.px - S.w * 0.62, y = k.py - S.h * 0.5, l = Math.hypot(x, y) || 1; k.away = 0.7; k.beats = 0; k.goal = null; k.linger = 0; k.fx = k.px + x / l * k.size * 4; k.fy = k.py + y / l * k.size * 4; });
  };
  /* and back: the sky closes over and the koi is in the pond again */
  Pond.prototype.dive = function () { if (this.course && !this.sink) { var q = this.unit; this.koi = [new Koi(this.w * 0.62, this.h * 0.6, -0.25, 380 * q, 0, 'red'), new Koi(this.w * 0.84, this.h * 0.3, 2.4, 232 * q, 2.2, 'tancho'), new Koi(this.w * 0.5, this.h * 0.82, 0.3, 196 * q, 4.1, 'gold')]; this.sink = 0.001; } };
  Pond.prototype.length = function () { return Math.min(this.w * (this.small ? 1.55 : this.slim ? 1.3 : 0.88), 1280); };

  /* The dragon's flight, by angle: over the sun, down into the clouds, up the far side.
     It turns one way only, so its belly stays on the inside of every bend. */
  Pond.prototype.orbit = function (a) {
    var W = this.w, H = this.h, half = this.length() / 11, up = Math.max(0, -Math.sin(a)), ry, rx;
    if (this.slim) { ry = H * 0.21; rx = W * 0.345; }
    else { ry = H * 0.36 * (1 + 0.08 * Math.sin(a * 0.37)); rx = Math.min(W * 0.225, ry * ry / (half * 1.4)) * (1 + 0.07 * Math.sin(a * 0.23 + 1)); }
    var wave = Math.sin(a * 5 + 0.6) * (this.slim ? W * 0.012 : H * 0.03) * up;
    return { x: W * (this.slim ? 0.5 : 0.7) + Math.cos(a) * (rx + wave) + this.lx * W * 0.03, y: H * (this.slim ? 0.43 : 0.56) + Math.sin(a) * (ry + wave) + this.ly * H * 0.03 };
  };
  /* the angle that lies `far` px further on */
  Pond.prototype.ahead = function (a, far) {
    for (var i = 0, n = Math.max(1, Math.ceil(Math.abs(far) / 12)), p = this.orbit(a), e = 0.004; i < n; i++, p = this.orbit(a)) { var q = this.orbit(a + e); a += far / n * e / (Math.hypot(q.x - p.x, q.y - p.y) || 1); }
    return a;
  };
  /* lay the whole body along the flight line behind the head */
  Pond.prototype.trace = function () {
    var a = this.phi || Math.PI * 1.3, L = this.length(); this.phi = a; this.head = this.orbit(a); this.trail = [];
    for (var d = 0; d < L * 1.15; d += 5) { this.trail.push(this.orbit(a)); a = this.ahead(a, -5); }
  };

  /* The one line both creatures follow: in from where the koi is, round a widening
     coil, then out to the left and up into the flight line. */
  Pond.prototype.chart = function () {
    var W = this.w, H = this.h, k = this.koi[0], K = k.size, L = this.length(), i, line = [], G = 5;
    var c1 = { x: W * (this.slim ? 0.5 : 0.66), y: H * (this.slim ? 0.38 : 0.43) }, c0 = { x: mix(clamp(k.x, 0, W), c1.x, 0.75), y: mix(clamp(k.y, 0, H), H * 0.58, 0.75) }, r0 = Math.max(K * 0.34, L * 0.09), r1 = Math.min(L * 0.165, H * 0.28, W * 0.34), join = Math.PI;
    function curve(a, m, b, n, count) { /* cubic: leave a along m, reach b along n */
      for (var j = 0; j <= count; j++) { var t = j / count, s = 1 - t; line.push({
        x: s * s * s * a.x + 3 * s * s * t * (a.x + m.x) + 3 * s * t * t * (b.x - n.x) + t * t * t * b.x,
        y: s * s * s * a.y + 3 * s * s * t * (a.y + m.y) + 3 * s * t * t * (b.y - n.y) + t * t * t * b.y }); }
    }
    function measure() { for (var j = 1, l = 0; j < line.length; j++) l += Math.hypot(line[j].x - line[j - 1].x, line[j].y - line[j - 1].y); return l || 0; }
    var d = Math.hypot(k.x - c0.x, k.y - c0.y), a0 = Math.atan2(k.y - c0.y, k.x - c0.x) + (d > r0 ? Math.acos(r0 / d) : 0.7), a1 = this.slim ? Math.PI * 1.25 : Math.PI / 2;
    while (a1 - a0 < TAU * 2) a1 += TAU;
    var reach = Math.max(K * 0.7, d * 0.6);
    curve(k, { x: Math.cos(k.a) * reach, y: Math.sin(k.a) * reach }, { x: c0.x + Math.cos(a0) * r0, y: c0.y + Math.sin(a0) * r0 }, { x: -Math.sin(a0) * K * 0.5, y: Math.cos(a0) * K * 0.5 }, 60);
    var enter = measure();
    for (i = 1; i <= 260; i++) { var t = i / 260, a = mix(a0, a1, t), e = ease(0, 1, t), rr = mix(r0, r1, e), o = this.slim ? this.orbit(a) : null, w = ease(0.4, 1, t), x = mix(c0.x, c1.x, e) + Math.cos(a) * rr, y = mix(c0.y, c1.y, e) + Math.sin(a) * rr; line.push(o ? { x: mix(x, o.x, w), y: mix(y, o.y, w) } : { x: x, y: y }); }
    var leave = measure();
    if (this.slim) join = a1;
    else {
      /* try a few ways up into the flight line and keep the one with the widest bend */
      var from = line[line.length - 1], coil = line, best = null, gentlest = -1;
      for (var n = 0; n < 72; n++) {
        var to = Math.PI * (0.95 + (n % 6) * 0.1), side = this.orbit(to), next = this.orbit(to + 0.02), tl = Math.hypot(next.x - side.x, next.y - side.y), out = W * (0.12 + (n / 6 | 0) % 4 * 0.12), m = H * (0.14 + (n / 24 | 0) * 0.16), least = 1e4;
        line = []; curve(from, { x: -out, y: 0 }, side, { x: (next.x - side.x) / tl * m, y: (next.y - side.y) / tl * m }, 60);
        for (i = 4; i < 57; i++) {
          var u = line[i - 4], v = line[i], z = line[i + 4], ax = v.x - u.x, ay = v.y - u.y, bx = z.x - v.x, by = z.y - v.y;
          least = Math.min(least, Math.hypot(bx, by) / Math.max(1e-4, Math.abs(Math.atan2(ax * by - ay * bx, ax * bx + ay * by))), v.x < W * 0.05 ? 1 : 1e4);
        }
        if (least > gentlest) { gentlest = least; best = line; join = to; }
      }
      line = coil.concat(best);
    }
    for (i = 1; i <= 90; i++) line.push(this.orbit(join + i / 90));
    this.phi = join + 1; this.trail = null;
    var total = measure(), whole = line, tail = along([{ x: k.x, y: k.y }].concat(k.trail), L * 1.1, 200).reverse();
    line = tail; var back = measure(); line = tail.concat(whole.slice(1)); line = along(line, back + total, Math.round((back + total) / G) + 1);
    var here = back / (back + total) * (line.length - 1); /* leave the koi's own position alone */
    for (var pass = 0; pass < 50; pass++) line = line.map(function (v, n) { var a = line[n - 1], b = line[n + 1], f = clamp(Math.min(Math.abs(n - here), line.length - 1 - n) / 40, 0, 1) / 4; return a && b ? { x: v.x + (a.x + b.x - 2 * v.x) * f, y: v.y + (a.y + b.y - 2 * v.y) * f } : v; });
    var turn = (leave - enter) / ((a1 - a0) / TAU);
    this.course = { line: line, back: back, total: total, enter: enter, turn: turn, leave: leave, change: enter + turn * 0.55, done: enter + turn * 1.75, x: c0.x, y: c0.y, vx: c0.x, vy: c0.y, r: r1 };
  };
  Pond.prototype.at = function (d) {
    var c = this.course, n = c.line.length - 1, f = clamp((c.back + d) / (c.back + c.total) * n, 0, n - 0.001), i = f | 0, a = c.line[i], b = c.line[i + 1];
    return { x: mix(a.x, b.x, f - i), y: mix(a.y, b.y, f - i) };
  };
  /* how far along the course the head is, and what has changed by then */
  Pond.prototype.moment = function () {
    var c = this.course, m, back = ease(0.05, 0.95, this.sink); if (!c) return { sky: 0, away: 1, front: -1, vort: 0, pearl: 0 };
    if (this.bird) { var t = this.bird.t; m = { d: 0, len: 0, pearl: 0, vort: this.kind === 2 ? 0.8 * ease(-PRELUDE, -0.3, t) * (1 - ease(0.9, 2.3, t)) : 0, front: ease(1.2, 3.1, t) * 1.12 - 0.04, sky: ease(2, 4.7, t), away: 1 - ease(1.1, 2.9, t) }; }
    else {
      var L = this.length(), p = this.p, K = this.koi[0].size, d = c.total * (0.25 * (p * p * p - 2 * p * p + p) + 3 * p * p - 2 * p * p * p) + L * PACE * RISE * (p * p * p - p * p);
      m = { d: d, pearl: ease(c.change - c.turn * 0.1, c.change + c.turn * 0.75, d), len: mix(Math.min(L, K * 2.2), L, ease(c.change + c.turn * 0.4, c.leave + c.turn * 0.8, d)), front: ease(c.change, c.done, d) * 1.12 - 0.04,
        warm: ease(c.enter * 0.4, c.change, d), cool: ease(c.done - c.turn * 0.3, c.leave + c.turn * 0.6, d), sky: ease(c.change + c.turn * 0.3, c.done + c.turn * 0.8, d),
        away: 1 - ease(c.enter * 0.6, c.change + c.turn * 0.5, d), vort: ease(0, c.enter + c.turn * 0.3, d) * (1 - ease(c.change + c.turn * 0.9, c.done + c.turn * 0.4, d)) };
    }
    if (this.sink) { m.sky *= 1 - back; m.vort *= 1 - back; m.away = Math.max(m.away, ease(0.35, 1, this.sink)); }
    return m;
  };

  Pond.prototype.fly = function (dt) {
    var S = this, L = S.length(), i, P = S.pointer;
    if (!S.trail) for (S.trail = [], i = 0; i < L * 1.15; i += 5) S.trail.push(S.at(S.course.total - i));
    S.rest = Math.min(1, S.rest + dt / 2.5);
    /* lean a little toward the cursor */
    S.lx += ((P ? clamp((P.x / S.w - 0.5) * 2, -1, 1) : 0) - S.lx) * dt * 0.5; S.ly += ((P ? clamp((P.y / S.h - 0.5) * 2, -1, 1) : 0) - S.ly) * dt * 0.5;
    /* quicker in the dive, easier over the top */
    S.phi = S.ahead(S.phi, L * PACE * (1 + 0.38 * Math.sin(S.phi) * S.rest) * dt); S.head = S.orbit(S.phi);
    for (var h = S.trail[0], d = Math.hypot(S.head.x - h.x, S.head.y - h.y); d >= 5; d -= 5) { h = { x: h.x + (S.head.x - h.x) * 5 / d, y: h.y + (S.head.y - h.y) * 5 / d }; S.trail.unshift(h); S.trail.pop(); }
    if (S.spark.length < 60 && Math.random() < dt * 14 && !S.sink) { var e = S.trail[Math.min(S.trail.length - 1, L * 0.97 / 5 | 0)]; S.spark.push({ x: e.x + (Math.random() - 0.5) * 30, y: e.y + (Math.random() - 0.5) * 30, u: (Math.random() - 0.5) * 30, v: 10 + Math.random() * 20, s: 4 + Math.random() * 7, t: 0, l: 1.2 + Math.random() * 1.6 }); }
  };

  /* is any part of this koi, or where it is heading, beneath words on the page? */
  Pond.prototype.under = function (k) {
    var pad = k.size * 0.11, step = k.size / 5, pts = [{ x: k.x + Math.cos(k.a) * step, y: k.y + Math.sin(k.a) * step }].concat(along([k].concat(k.trail), k.size, 6));
    return (this.words || []).some(function (r) { return pts.some(function (v) { return v.x > r.left - pad && v.x < r.right + pad && v.y > r.top - pad && v.y < r.bottom + pad; }); });
  };

  /* petals fade out near words: 0 on top of them, 1 well away */
  Pond.prototype.clear = function (x, y) {
    return this.words.reduce(function (a, r) { return Math.min(a, ease(12, 70, Math.hypot(Math.max(r.left - x, 0, x - r.right), Math.max(r.top - y, 0, y - r.bottom)))); }, 1);
  };

  /* where each koi wants to be: it picks a spot, swims there, hangs in the water a while, and moves on */
  Pond.prototype.decide = function (k, n, dt) {
    var S = this, W = S.w, H = S.h, L = k.size, main = S.koi[0], P = S.pointer, i, x, y;
    if (k.away > 0) return { x: k.fx, y: k.fy, keen: 1 };
    if (n === 2 && S.lead) { k.goal = null; k.linger = 0; var gap0 = Math.hypot(S.lead.x - k.px, S.lead.y - k.py) / L; k.hurry = clamp(gap0 - 1, 0, 1) * 0.7; return { x: S.lead.x, y: S.lead.y, keen: gap0 > 0.45 ? 1 : 0 }; } k.hurry = 0;
    S.bored = Math.max(0, (S.bored || 0) - dt / 3);
    /* the big one is curious: it comes to look at the cursor, waits beside it, then loses interest */
    if (n === 0 && P && !S.bored) {
      var d = Math.hypot(P.x - k.x, P.y - k.y); k.look = (k.look || 0) + dt;
      if (k.look > 0.5) { if (d < L * 0.35 && (k.near = (k.near || 0) + dt) > 4) { S.bored = 7; k.near = 0; k.goal = null; } else return { x: P.x, y: P.y, keen: d > L * 0.3 ? 1 : 0 }; }
    } else if (n === 0) k.look = 0;
    if (k.goal && Math.hypot(k.goal.x - k.px, k.goal.y - k.py) < L * 0.42) { k.goal = null; k.linger = Math.random() < 0.55 ? 1.2 + Math.random() * 3 : 0; }
    var ex = k.px + Math.cos(k.a) * L * 0.5, ey = k.py + Math.sin(k.a) * L * 0.5; if (ex < 0 || ex > W || ey < H * 0.05 || ey > H || k.deep > 0.4) k.linger = 0; /* never rest facing out of the pond */
    if (k.linger > 0) { k.linger -= dt; return { x: k.px + Math.cos(k.a) * L, y: k.py + Math.sin(k.a) * L, keen: 0 }; }
    if (!k.goal || (k.goal.t -= dt) < 0) {
      /* of a few spots, take the one that needs the least sharp turn and is clear of the others */
      for (var best = -1e9, pick, j = 0; j < 14; j++) {
        var by = n && Math.random() < 0.6 ? { x: main.px, y: main.py, r: main.size * 0.95 } : null;
        x = by ? by.x + (Math.random() - 0.5) * 2 * by.r : W * (S.home[0] + S.home[1] * 1.2 * (Math.random() * 2 - 1)); y = by ? by.y + (Math.random() - 0.5) * 2 * by.r : H * (S.home[2] + S.home[3] * (Math.random() * 2 - 1));
        x = clamp(x, L * 0.32, W - L * 0.32); y = clamp(y, H * 0.08 + L * 0.2, H - L * 0.3);
        var dx = x - k.px, dy = y - k.py, dist = Math.hypot(dx, dy), ahead = (dx * Math.cos(k.a) + dy * Math.sin(k.a)) / (dist || 1), mark = ahead * 1.1 + Math.min(dist / L, 1.6) * 0.8 + Math.random() * 0.5;
        S.koi.forEach(function (o) { if (o !== k) mark -= 1.3 * Math.max(0, 1 - Math.hypot(o.px - x, o.py - y) / ((o.size + L) * 0.42)); });
        var fx = x + dx / (dist || 1) * L * 0.55, fy = y + dy / (dist || 1) * L * 0.55; if (fx < 0 || fx > W || fy < 0 || fy > H) mark -= 1.1;
        S.words.forEach(function (r) { mark -= 5 * Math.max(0, 1 - Math.hypot(Math.max(r.left - x, 0, x - r.right), Math.max(r.top - y, 0, y - r.bottom)) / (L * 0.75)); });
        if (mark > best) { best = mark; pick = { x: x, y: y, t: 9 + Math.random() * 6 }; }
      }
      k.goal = pick;
    }
    /* steer round a fish that is close */
    x = k.goal.x - k.px; y = k.goal.y - k.py; var far = Math.hypot(x, y) || 1; x /= far; y /= far;
    if (n) for (i = 0; i < 3; i++) if (i !== n) { var o = S.koi[i], ox = k.px - o.px, oy = k.py - o.py, od = Math.hypot(ox, oy) || 1, gap = (o.size + L) * 0.4; if (od < gap) { x += ox / od * 1.7 * (1 - od / gap); y += oy / od * 1.7 * (1 - od / gap); } }
    return { x: k.px + x * far, y: k.py + y * far, keen: 1 };
  };

  /* the koi's body with its two side fins beneath it */
  Pond.prototype.fish = function (k, o) {
    var S = this, L = k.size * (1 + 0.035 * k.z), p = k.spine(), a = p[7], b = p[11], dir = Math.atan2(a.y - b.y, a.x - b.x), root = p[9], sh = (o.sh || 0) * (1 + 0.45 * k.z), body = k === S.koi[0] && S.tex.own ? 'own' : k.skin === 'red' ? 'koi-body' : 'koi-' + k.skin, list = [];
    if (L !== k.size) { var m = p[13]; p = p.map(function (v) { return { x: m.x + (v.x - m.x) * L / k.size, y: m.y + (v.y - m.y) * L / k.size }; }); root = p[9]; }
    if (o.fins !== 0) [1, -1].forEach(function (side) {
      var beat = 0.10 * Math.sin(k.scull + (side > 0 ? 0 : 1.2)) + 0.24 * (k.still || 0) * (0.5 + 0.5 * Math.sin(k.scull * 1.35 + (side > 0 ? 0 : 1.9))), r = dir - side * -1 * (0.7 * k.fold + beat + 0.16 * side * -k.bend), x = root.x + Math.sin(dir) * side * L * 0.0805, y = root.y - Math.cos(dir) * side * L * 0.0805;
      list.push([x, y, side, r]);
    });
    ['shade', 'body'].forEach(function (only) {
      if (only === 'shade' && !sh) return;
      list.forEach(function (f) { S.sprite('koi-' + k.skin + '-fin', f[0], f[1], L * 280 / 1200, f[3], { only: only, flip: f[2], light: o.light, alpha: (o.alpha == null ? 1 : o.alpha) * (o.fins == null ? 1 : o.fins), gild: o.gild, sh: sh }); });
      S.put(p, body, L * 0.197, { only: only, again: only === 'body' && !!sh, flutter: 0.05, light: o.light, alpha: o.alpha, gild: o.gild, front: o.front, sh: sh });
    });
  };

  /* The white koi with the red spot is a tancho, named after the red-crowned crane: rings spread around
     it, its side fins open into wings and it circles calmly over snow clouds. The gold koi darts, bursts
     into embers and becomes a phoenix that sweeps in a figure of eight, its tail streaming behind. */
  Pond.prototype.hatch = function () {
    var S = this, k = S.koi[S.kind], F = k.size, c = Math.cos(k.a), n = Math.sin(k.a), x = k.x - c * F / 2, y = k.y - n * F / 2, L = S.length(), i, trail = [];
    for (i = 0; i < 260; i++) trail.push({ x: x - c * i * 4, y: y - n * i * 4 });
    /* the koi's own bend, seen from its middle, eases into the bend of its turn */
    var from = along([{ x: k.x, y: k.y }].concat(k.trail), F, 40).map(function (v) { var dx = v.x - x, dy = v.y - y; return { u: (dx * c + dy * n) / F, s: (dy * c - dx * n) / F }; });
    S.bird = { t: -PRELUDE, x: x, y: y, a: k.a, v: k.v, size: F, small: F, big: S.girth(), from: from, trail: trail, beat: TAU * 0.25, lift: 0.5, flap: 0, rest: 0, bank: 0, neck: 0, tail: 0, fold: 0, rate: 0, push: 0.5, wings: 0, turn: 0, steer: 0, curl: 0, trailing: 0, wait: 0 };
    var o = S.ring(0); S.bird.ang = Math.atan2((y - o.cy) / o.ry, (x - o.cx) / o.rx) + 0.4; S.course = { x: x, y: y, vx: mix(clamp(x, 0, S.w), o.cx, S.slim ? 0.95 : 0.75), vy: mix(clamp(y, 0, S.h), S.h * (S.slim ? 0.4 : 0.52), 0.75), r: F * (S.kind === 2 ? 0.95 : 1.3) };
  };
  /* already in the air: after a resize, or with motion off */
  Pond.prototype.settle = function () {
    var S = this; if (!S.kind) { S.bird = null; return S.trace(); }
    if (!S.bird) S.hatch(); var b = S.bird, o; b.ang = S.kind === 1 ? 2.5 : 0.35; o = S.ring(b.ang); b.x = o.x; b.y = o.y; b.t = 6; b.off = 1; b.big = S.girth(); b.small = b.size = b.big;
    b.trail = []; for (var i = 0, a = b.ang; i < 260; i++, a -= 0.012) b.trail.push(S.ring(a)); var q = S.ring(b.ang + 0.02); b.a = Math.atan2(q.y - o.y, q.x - o.x); b.v = 60;
    for (i = 0; i < 260; i++) S.soar(1 / 60);
  };
  /* the bird's round: a circle for the crane, a figure of eight for the phoenix */
  Pond.prototype.ring = function (a) {
    var W = this.w, H = this.h, eight = this.kind === 2, cx = W * (this.slim ? 0.5 : 0.7) + this.lx * W * 0.02, cy = H * (this.slim ? 0.31 : eight ? 0.5 : 0.52) + this.ly * H * 0.02, rx = this.slim ? W * (eight ? 0.21 : 0.18) : Math.min(W * (eight ? 0.18 : 0.13), H * 0.36), ry = this.slim ? H * (eight ? 0.13 : 0.095) : H * (eight ? 0.17 : 0.125);
    rx *= 1 + 0.07 * Math.sin(a * 0.23 + 1); ry *= 1 + 0.08 * Math.sin(a * 0.37); if (!this.slim) cy += H * 0.02 * Math.sin(a * 0.31); /* no two rounds are quite the same */
    return { cx: cx, cy: cy, rx: rx, ry: ry, x: cx + rx * Math.cos(a), y: cy + (eight ? ry * Math.sin(2 * a) : ry * Math.sin(a)) };
  };
  /* beak to feet, in px, when fully grown */
  Pond.prototype.girth = function () { var L = this.length(); return this.kind === 1 ? (this.slim ? this.w * 0.52 : Math.min(L * 0.3, 400)) : (this.slim ? this.w * 0.42 : Math.min(L * 0.27, 350)); };
  /* First the koi circles one spot, faster and faster, as the red koi does before it is a dragon.
     Then it leaves the circle, runs along the surface and lifts off into its round. */
  Pond.prototype.steer = function (b, dt) {
    var S = this, hot = S.kind === 2;
    /* the near side of its round brings it closer to us */
    b.size = mix(b.small, b.big, ease(1.4, 4.6, b.t)) * (1 + 0.1 * ease(3.5, 6, b.t) * Math.sin(b.ang) * (hot ? Math.cos(b.ang) * 1.6 : 1));
    var L = b.size, C = S.course, free = ease(0.1 + b.wait, 1.3 + b.wait, b.t), swim = L * (hot ? 2.1 : 1.75) * ease(-PRELUDE - 0.5, -0.5, b.t);
    var speed = hot ? mix(swim, L * 0.46, ease(0.9, 4.4, b.t)) : mix(swim, L * 0.27 * (1 + 0.26 * Math.sin(b.a) * ease(4, 6, b.t)), ease(0.6, 4.4, b.t)), o = S.ring(b.ang), o2 = S.ring(b.ang + 0.02), pace = Math.hypot(o2.x - o.x, o2.y - o.y) / 0.02;
    /* the mark waits if the bird falls behind it */
    var gap = Math.hypot(o.x - b.x, o.y - b.y), lead = L * 0.42; b.ang += speed / Math.max(pace, 40) * clamp(1 + (lead - gap) / lead, 0.15, 2) * free * dt;
    var go = Math.atan2(o.y - b.y, o.x - b.x) - b.a; go = Math.atan2(Math.sin(go), Math.cos(go));
    if (free < 1) { var rx = b.x - C.vx, ry = b.y - C.vy, R = b.small * 0.52, round = Math.atan2(ry, rx) + Math.PI / 2 + Math.atan((Math.hypot(rx, ry) - R) / R * 1.6) - b.a; round = Math.atan2(Math.sin(round), Math.cos(round)); go = go * free + round * (1 - free); }
    var top = mix(4.4, (hot ? 1.7 : 1.3) * (S.slim ? 1.35 : 1), ease(0.8, 3.4, b.t)); if (Math.abs(go) > 2.4 && go * b.turn < 0) go = -go; /* never swap sides half way round */
    var want = clamp(go * mix(4.5, 1.9, free), -top, top) * ease(-PRELUDE, -PRELUDE + 0.6, b.t);
    b.steer += (want - b.steer) * Math.min(1, dt * 11); b.turn += (b.steer - b.turn) * Math.min(1, dt * 11); var turn = b.turn;
    b.a += turn * dt;
    b.v += (speed - b.v) * Math.min(1, dt * (b.t < 0 ? 3.2 : 1.7)); var surge = b.v * (1 - 0.09 * b.lift * ease(4.5, 7, b.t) * Math.cos(b.beat - 0.3)); b.x += Math.cos(b.a) * surge * dt; b.y += Math.sin(b.a) * surge * dt; /* each downstroke pushes it on a little */
  };
  /* While it circles it tries out a few ways into its round, two in each frame, and takes the smoothest one that stays on the screen. */
  Pond.prototype.route = function (tries) {
    var S = this, b = S.bird, p = b.plan, g, copy = function (v) { return { t: v.t, x: v.x, y: v.y, a: v.a, v: v.v, ang: v.ang, wait: v.wait, small: v.small, big: v.big, size: v.size, steer: v.steer, turn: v.turn, lift: 0, beat: 0 }; };
    if (!p) { g = copy(b); while (g.t < 0.1) { g.t += 1 / 60; S.steer(g, 1 / 60); } p = b.plan = { from: g, n: 0, best: 1e9, ang: g.ang, wait: 0 }; }
    for (; tries-- > 0 && p.n < 64; p.n++) {
      var ang = (p.n % 16) / 16 * TAU, wait = (p.n >> 4) * 0.2, cost = wait * 1.75; g = copy(p.from); g.ang = ang; g.wait = wait;
      while (g.t < 6 && cost < p.best) {
        g.t += 1 / 30; S.steer(g, 1 / 30); var nx = g.x + Math.cos(g.a) * g.size * 0.55, ny = g.y + Math.sin(g.a) * g.size * 0.55, out = Math.max((S.wall || 0) + 12 - nx, nx - S.w + 12, 80 - ny, ny - S.h + (S.wall ? 150 : 12)); /* clear of the contact card, the header and the footer too */
        cost += Math.abs(g.turn) / 30 + (out > 0 ? 1 + out / g.size * 6 : 0);
      }
      if (cost < p.best) { p.best = cost; p.ang = ang; p.wait = wait; }
    }
  };
  Pond.prototype.soar = function (dt) {
    var S = this, b = S.bird, hot = S.kind === 2, P = S.pointer, C = S.course, i; b.t += dt; b.wings = ease(1.35, 3.2, b.t);
    S.lx += ((P ? clamp((P.x / S.w - 0.5) * 2, -1, 1) : 0) - S.lx) * dt * 0.5; S.ly += ((P ? clamp((P.y / S.h - 0.5) * 2, -1, 1) : 0) - S.ly) * dt * 0.5;
    if (!b.off) { S.route(2); if (b.t > 0.1) { S.route(64); b.off = 1; b.ang = b.plan.ang; b.wait = b.plan.wait; } }
    S.steer(b, dt); var L = b.size, turn = b.turn;
    b.bank += (clamp(turn * 0.55, -0.5, 0.5) * b.wings - b.bank) * Math.min(1, dt * 1.8); b.neck += (clamp(turn, -1.7, 1.7) - b.neck) * Math.min(1, dt * 3.2); b.tail += (b.neck - b.tail) * Math.min(1, dt * 1.7); /* the head turns first, the legs and tail come round last */
    /* how far the body bends round the turn: a koi curls right into it, a bird holds itself nearly straight */
    var bend = clamp(turn * L / Math.max(b.v, L * 0.25), -2.2, 2.2) * mix(1, 0.12, ease(1.4, 3.4, b.t)); b.curl += (bend - b.curl) * Math.min(1, dt * 6); b.trailing += (b.curl - b.trailing) * Math.min(1, dt * 4);
    if (Math.hypot(b.x - b.trail[0].x, b.y - b.trail[0].y) > 4) { b.trail.unshift({ x: b.x, y: b.y }); if (b.trail.length > 330) b.trail.pop(); }
    /* wings work on the way up and are held open on the way down; the first strokes lift it off the water */
    var climb = Math.sin(b.a) < -0.2, first = 1 - ease(3.4, 5.6, b.t), pace2 = (hot ? 0.88 : 0.68) + 0.4 * first, was = b.beat; /* quick strokes to get off the water, then slower ones */
    if (b.t > 2.5) {
      var work = b.flap > 0 || b.t < 5.2; b.rate += ((work ? pace2 : 0.09) - b.rate) * Math.min(1, dt * 3); /* strokes ease in and die away */
      b.beat += TAU * b.rate * (1 - 0.16 * Math.cos(b.beat)) * dt; /* the downstroke is the quick one */
      if (work) {
        if (Math.floor(b.beat / TAU - 0.25) > Math.floor(was / TAU - 0.25)) { b.flap--; if (b.flap <= 0) b.rest = (hot ? 0.9 : 1.6) + Math.random() * 1.4; }
      } else { if ((b.rest -= dt) < (climb ? 0 : -2.6)) b.flap = 2 + (Math.random() * 3 | 0); }
    }
    b.push += ((b.t < 2.5 ? 0.5 : b.flap > 0 || b.t < 5.2 ? 1 + 0.12 * first : 0.1) - b.push) * Math.min(1, dt * 3.4); b.lift += (b.push - b.lift) * Math.min(1, dt * 3.4);
    b.fold = b.lift * Math.pow(0.5 + 0.5 * Math.cos(b.beat - 0.55), 2); /* the wrist gives as the wing starts to rise */
    if (S.sink) return;
    if (b.t < 3.2) { /* still a koi: lay its body along the bird's line */
      var k = S.koi[S.kind], c = Math.cos(b.a), n = Math.sin(b.a), e = ease(-PRELUDE, -PRELUDE + 0.9, b.t); k.size = L; k.a = b.a; k.v = b.v; k.bend = 0; k.z *= 1 - Math.min(1, dt * 3); k.amp += (0.9 - k.amp) * Math.min(1, dt * 3); k.fold += (0.1 - k.fold) * Math.min(1, dt * 3); k.beat += TAU * clamp(b.v / (STRIDE * L) * 0.62, 0.9, 2.3) * dt;
      k.trail = b.from.map(function (v, j) { var g = S.curve(0.5 - j / 39), u = mix(v.u, g.f, e), s = mix(v.s, g.s, e); return { x: b.x + (c * u - n * s) * L, y: b.y + (n * u + c * s) * L }; }); k.x = k.trail[0].x; k.y = k.trail[0].y;
b.drop = (b.drop || 0) + dt;
      if (hot) { if (b.t < 1.3 && b.drop > 0.35) { b.drop = 0; S.ripple(k.x, k.y, 0.5); } }
      else if (b.t < 1.4 && b.drop > 0.5) { b.drop = 0; b.odd = !b.odd; if (b.odd) S.ripple(C.vx, C.vy, 1.3); else S.ripple(k.x, k.y, 0.7); } /* calm rings from the middle of its circle */
      if (!b.burst && b.t > 1.2) { b.burst = 1; S.ripple(b.x, b.y, hot ? 1.7 : 1.2); if (hot) for (i = 0; i < 46; i++) { var ba = Math.random() * TAU, bs = 60 + Math.random() * 200; S.spark.push({ x: b.x, y: b.y, u: Math.cos(ba) * bs, v: Math.sin(ba) * bs, s: 5 + Math.random() * 8, t: 0, l: 0.8 + Math.random() }); } }
    }
    if (b.t > 1.2 && b.t < 3.2) for (i = 0; i < 2 && S.spark.length < 140; i++) if (Math.random() < 0.75) { /* leaf breaks away along the edge where the koi becomes the bird */
      var fr = clamp(ease(1.2, 3.1, b.t), 0, 1) - 0.5, wd = (Math.random() - 0.5) * L * 0.24, an = Math.random() * TAU, q0 = 20 + Math.random() * 80; S.spark.push({ x: b.x - Math.cos(b.a) * fr * L - Math.sin(b.a) * wd, y: b.y - Math.sin(b.a) * fr * L + Math.cos(b.a) * wd, u: Math.cos(an) * q0, v: Math.sin(an) * q0, s: 4 + Math.random() * 8, t: 0, l: 0.8 + Math.random() * 1.1 });
    }
    if (b.t < 2) { S.course.x = b.x; S.course.y = b.y; }
    S.spin += dt * (hot ? 3.4 * S.moment().vort : 0.7 * ease(-PRELUDE, 0, b.t) * (1 - ease(1.5, 3, b.t))); /* petals are drawn round with it */
    /* the crane's wing tips brush the water on its first strokes */
    if (!hot && b.t > 2.6 && b.t < 4 && Math.floor(b.beat / TAU - 0.7) > Math.floor(was / TAU - 0.7)) [-1, 1].forEach(function (d) { S.ripple(b.x - Math.sin(b.a) * d * L * 0.6, b.y + Math.cos(b.a) * d * L * 0.6, 0.9); });
    /* white down from the crane, embers from the phoenix */
    var many = b.t > 1.2 && b.t < 3.2 ? (hot ? 130 : 55) : b.t > 3.2 ? (hot ? 16 : 3) : hot ? 24 + 40 * ease(-1, 1, b.t) : 0;
    for (i = 0; i < 4 && S.spark.length < 140; i++) if (Math.random() < many * dt / 4) { var w = Math.random() * TAU, far = L * Math.random() * 0.3, back = b.trail[Math.min(b.trail.length - 1, Math.random() * L * (hot && b.t > 3 ? 0.35 : 0.08) | 0)], sp = b.t < 3.2 ? (hot ? 90 : 45) : 14; S.spark.push({ x: back.x + Math.cos(w) * far * 0.6, y: back.y + Math.sin(w) * far * 0.6, u: Math.cos(w) * sp, v: Math.sin(w) * sp + (hot ? -12 : 26), s: 4 + Math.random() * 7, t: 0, l: 0.9 + Math.random() * 1.3 }); }
  };
  /* a point x body lengths ahead of the middle, on a body bent into an arc: f forward, s to its right */
  Pond.prototype.curve = function (x) { var b = this.bird, k = x > 0 ? b.curl : b.trailing; return Math.abs(k) < 1e-3 ? { f: x, s: 0 } : { f: Math.sin(k * x) / k, s: (1 - Math.cos(k * x)) / k }; };
  Pond.prototype.wing = function (m, alpha) {
    var S = this, b = S.bird, E = ENDINGS[S.kind], hot = S.kind === 2, L = b.size, c = Math.cos(b.a), n = Math.sin(b.a), i, sh = 24 * S.unit * (1 - m.sky) * (1 + 1.8 * ease(1.9, 3.6, b.t)) /* its shadow drops away as it lifts */, pts = [], front = m.front, TILT = 0.4, pass = (S.time * 0.24) % 2, gleam = b.t > 4 ? pass - 0.2 : -1; /* light runs over the scales from the head, then out along both wings */
    var heave = -Math.sin(b.beat - 0.5) * b.lift * 0.042 * L * b.wings; /* each downstroke lifts the body a little */
    /* f forward, s to its right, z up: we look down from slightly behind, so height also shows as "up" */
    function spot(f, s, z) { var k = 1 + z / L * 0.16; return { x: b.x + (c * f - n * s) * k, y: b.y + (n * f + c * s) * k - z * TILT }; }
    /* the body line, nose at 0: the neck reaches into the turn, the tail and legs swing out behind it */
    function at(u, side) {
      var a = Math.max(0, 0.4 - u), z = Math.max(0, u - 0.52), w = b.wings, off = a * a * (b.neck * 0.42 + 0.10 * Math.sin(S.time * 1.1)) * w - z * z * (b.tail * 0.5 + 0.14 * Math.sin(S.time * 1.5 - 1)) * w;
      var g = S.curve(0.5 - u); return spot(L * g.f, L * (g.s + side + off), heave * (1 - 0.85 * (1 - ease(0.1, 0.42, u)) - 0.7 * ease(0.6, 0.95, u))); /* the head is held steady while the body works beneath it */
    }
    if (front < 1.04 && !S.sink) S.fish(S.koi[S.kind], { light: 0.13, sh: sh, gild: (hot ? 0.35 : 0.08) * ease(-0.8, 1.4, b.t), fins: 1 - ease(1.3, 1.9, b.t), front: front > -0.03 ? [front, -1] : null });
    if (E.plumes && b.t > 2) { /* seven long plumes follow the line it has flown, each swaying in its own time */
      var grow = ease(2, 4.8, b.t);
      [-3, 3, -2, 2, -1, 1, 0].forEach(function (w) {
        var eye = w % 2 === 0, long = L * (eye ? 1.75 - Math.abs(w) * 0.12 : 1.5 - Math.abs(w) * 0.12) * grow, root = at(0.83, w * 0.012), N = 30, out = [];
        /* the line flown, from the tail back; near the body the plumes hold to the tail itself */
        var skip = L * 0.33, M = 70, way = along([{ x: b.x, y: b.y }].concat(b.trail), skip + Math.max(20, long), M), line = [], fix = null;
        for (var h = 0; h < N; h++) { var g = (skip + h / (N - 1) * Math.max(20, long)) / (skip + Math.max(20, long)) * (M - 1), g0 = Math.min(M - 2, g | 0), wx = mix(way[g0].x, way[g0 + 1].x, g - g0), wy = mix(way[g0].y, way[g0 + 1].y, g - g0), held = 1 - ease(0, 0.4, h / (N - 1)); fix = fix || { x: root.x - wx, y: root.y - wy }; line.push({ x: wx + fix.x * held, y: wy + fix.y * held }); }
        for (var j = 0; j < N; j++) {
          var p0 = line[Math.max(0, j - 2)], p1 = line[Math.min(N - 1, j + 2)], dx = p0.x - p1.x, dy = p0.y - p1.y, l = Math.hypot(dx, dy) || 1, u = j / (N - 1);
          var off = L * grow * (w * (0.012 + 0.085 * Math.pow(u, 0.8)) + (0.02 + 0.055 * u) * ease(0, 0.3, u) * Math.sin(S.time * (1.25 + 0.13 * Math.abs(w)) - u * 5 + w * 1.7));
          out.push({ x: line[j].x - dy / l * off, y: line[j].y + dx / l * off });
        }
        for (var pass = 0; pass < 2; pass++) out = out.map(function (v, j) { var a = out[j - 1], d = out[j + 1]; return a && d ? { x: (a.x + v.x * 2 + d.x) / 4, y: (a.y + v.y * 2 + d.y) / 4 } : v; });
        S.put(out, eye ? 'phoenix-plume' : 'phoenix-ribbon', long * (eye ? 0.0789 : 0.0736), { thin: true, light: 0.05, flutter: 0.09, alpha: alpha * ease(0, 0.25, grow), gild: 0.7 * (1 - grow), sh: sh });
      });
    }
    /* A wing is a sheet with an elbow and a wrist. Rising, it folds: the arm swings forward and the hand
       back. The tip runs a little behind the shoulder, and the feathers bend against the stroke. */
    if (b.wings > 0) [-1, 1].forEach(function (side) {
      var N = 22, span = L * E.span * mix(0.2, 1, Math.pow(b.wings, 0.8)), half = L * E.chord * mix(0.2, 1, Math.pow(b.wings, 0.8)), shut = 1 - ease(0.12, 1, b.wings), base = at(E.hip, 0), f = 0, s = 0, z = 0, line = [], across = [], tip = 0;
      for (i = 0; i <= N; i++) {
        var u = i / N, late = b.beat - u * 0.95, hand = ease(0.22, 0.62, u);
        /* pressing down, the tip bends up under the load; in a turn the inside wing draws in and the outside one reaches forward */
        var load = b.lift * Math.max(0, -Math.cos(late)) * 0.2 * u * u, inside = side * b.bank * b.wings;
        var rise = 0.07 + 0.2 * u * u + load + b.lift * Math.sin(late) * (0.42 + 0.42 * u) - side * b.bank * 0.7, sweep = shut * 1.25 + b.fold * (0.82 * hand - 0.2 * (1 - hand)) + (inside > 0 ? inside * (0.75 * hand - 0.15) : inside * 0.3) + 0.05 * u * Math.sin(S.time * 0.8 + side);
        if (i) { var d = span / N; f -= Math.sin(sweep) * d; s += Math.cos(sweep) * Math.cos(rise) * d; z += Math.sin(rise) * d; }
        var turn = sweep * 0.8, bend = b.lift * Math.cos(late) * 0.3 * u, cf = Math.cos(turn) * half, cs = Math.sin(turn) * half * Math.cos(rise);
        line.unshift({ x: base.x + c * f - n * s * side, y: base.y + n * f + c * s * side - z * TILT });
        across.unshift({ x: c * cf - n * cs * side, y: n * cf + c * cs * side - bend * half * TILT }); tip = rise;
      }
      S.put(line, E.wing, half, { across: across, light: 0.03, lift: clamp(tip * 0.2, -0.16, 0.1), alpha: alpha * ease(0, 0.1, b.wings), gild: 0.65 * (1 - ease(0.1, 0.9, b.wings)), sheen: b.t > 4 && pass > 0.5 ? 1.75 - pass : -1, sh: sh });
    });
    if (front > 0) { for (i = 0; i < 28; i++) pts.push(at(i / 27, 0)); S.put(pts, E.body, L * E.half, { flutter: hot ? 0.02 : 0, light: 0.03, alpha: alpha, gild: 0.45 * (1 - ease(2.2, 3.8, b.t)), front: front < 1.05 ? [front, 1] : null, sheen: gleam, sh: sh }); }
  };
  /* the pearl's place on the line, always just ahead of the dragon's nose */
  Pond.prototype.lure = function (m) {
    var S = this, L = S.length(), c = S.course, lead = mix(L * 0.1, L * 0.15, ease(c.change, c.done, m.d)) + Math.sin(S.time * 0.9) * L * 0.02 * S.rest;
    if (S.rest > 0) return S.orbit(S.ahead(S.phi, lead));
    return m.d + lead > c.total ? S.orbit(S.ahead(S.phi, m.d + lead - c.total)) : S.at(m.d + lead);
  };

  Pond.prototype.step = function (dt) {
    var S = this, W = S.w, H = S.h, q = S.unit, main = S.koi[0], i;
    S.time += dt; S.dusk += (S.duskTo - S.dusk) * Math.min(1, dt * 3); S.bloom = Math.min(1, S.bloom + dt / 5.5);
    S.tone += (S.toneTo - S.tone) * Math.min(1, dt * 3); S.gildKoi();
    S.rip.forEach(function (r) { r[2] += dt; });
    S.petals += (S.petalsTo - S.petals) * Math.min(1, dt); S.flow += (S.flowTo - S.flow) * Math.min(1, dt); S.drift += dt * (0.018 + 0.05 * S.flow);
    var pan = (S.camTo - S.cam) * Math.min(1, dt * 7), slide = clamp(pan * DRAG, -30, 30); S.cam += pan;
    if (Math.abs(slide) > 0.01 && (!S.course || S.sink)) S.koi.forEach(function (k) {
      /* swim on past the edge and come in again from the other side, like the plants */
      var far = k.size * 1.3, y = k.y - slide, by = y < -far ? slide - H - far * 1.6 : y > H + far ? slide + H + far * 1.6 : slide;
      k.shift(-by); if (k.goal) k.goal.y -= by;
    });
    if (S.sink) { S.sink += dt / 1.7; if (S.sink >= 1) { var keep = S.koi; S.reset(); S.koi = keep; main = S.koi[0]; } }
    S.koi.forEach(function (k, n) {
      if (S.course && !S.sink && n === S.kind) return;
      var go = S.decide(k, n, dt); k.swim(go.x, go.y, go.keen, dt);
      k.deep = (k.deep || 0) + ((S.under(k) ? 1 : 0) - (k.deep || 0)) * Math.min(1, dt * 4);
    });
    if ((S.ripAt += dt) > 1.5) { S.ripAt = 0; var r = S.koi[S.time * 0.7 % 3 | 0]; if (S.mode === 'pond') S.ripple(r.x, r.y, 0.32); }
    if (S.bird) { S.soar(dt); S.p = Math.min(1, S.p + dt / RISE); if (S.p === 1) { S.mode = 'dragon'; S.rest = 1; } }
    else if (S.course && S.p >= 1) S.fly(dt);
    else if (S.course) {
      S.p = Math.min(1, S.p + dt / RISE); if (S.p === 1) S.mode = 'dragon';
      var c = S.course, m = S.moment(), a = S.at(m.d), b = S.at(m.d - 8), turns = Math.floor((m.d - c.enter) / c.turn * 2);
      if (!S.sink) { main.a = Math.atan2(a.y - b.y, a.x - b.x); main.v = Math.min(230, Math.hypot(a.x - main.x, a.y - main.y) / dt); main.x = a.x - Math.cos(main.a) * main.v * dt; main.y = a.y - Math.sin(main.a) * main.v * dt; main.tow(dt); }
      if (m.pearl > 0.02 && m.pearl < 0.98 && S.spark.length < 140) { var gt = Math.random() * TAU, g = S.lure(m); S.spark.push({ x: g.x, y: g.y, u: Math.cos(gt) * 70, v: Math.sin(gt) * 70, s: 4 + Math.random() * 7, t: 0, l: 0.7 + Math.random() * 0.8 }); }
      S.spin += dt * 3.4 * m.vort;
      if (turns !== c.beat && m.vort > 0.2) { c.beat = turns; S.ripple(main.x, main.y, 0.8); }
      /* gold leaf breaks away where the koi is turning into the dragon */
      if (m.front > 0 && m.front < 1.02) for (i = 0; i < 2 && S.spark.length < 140; i++) {
        var g0 = S.at(m.d - m.front * m.len), g1 = S.at(m.d - m.front * m.len - 6), dir = Math.random() * TAU, sp = 30 + Math.random() * 130, side = (Math.random() - 0.5) * m.len / 7;
        S.spark.push({ x: g0.x + Math.cos(dir) * side, y: g0.y + Math.sin(dir) * side, u: (g1.x - g0.x) * 8 + Math.cos(dir) * sp, v: (g1.y - g0.y) * 8 + Math.sin(dir) * sp, s: 5 + Math.random() * 10, t: 0, l: 0.9 + Math.random() * 1.6 });
      }
    }
    S.spark = S.spark.filter(function (f) { f.t += dt; f.u *= 1 - dt * 1.4; f.v = f.v * (1 - dt * 1.4) - 14 * dt; f.x += f.u * dt; f.y += f.v * dt; return f.t < f.l; });
    for (i = 0; i < S.leaf.length; i++) { var f = S.leaf[i]; f.y += (S.mode === 'pond' ? 0.006 : S.kind === 1 ? 0.035 : -0.03) * f.v * dt * 2; f.x += Math.sin(S.time * 0.5 + f.k) * 0.008 * dt; f.y = (f.y + 1) % 1; f.x = (f.x + 1) % 1; }
  };

  /* The water changes as you read down the page: pale jade, malachite, then azurite blue.
     Each row: day light, day shade, dusk light, dusk shade. */
  var DYE = [
    [[0.84, 0.94, 0.86], [0.50, 0.78, 0.68], [0.075, 0.255, 0.255], [0.03, 0.125, 0.135]],
    [[0.74, 0.91, 0.82], [0.33, 0.69, 0.60], [0.065, 0.235, 0.255], [0.025, 0.115, 0.14]],
    [[0.22, 0.53, 0.69], [0.07, 0.34, 0.54], [0.06, 0.21, 0.275], [0.025, 0.10, 0.155]],
    [[0.17, 0.43, 0.66], [0.05, 0.23, 0.48], [0.055, 0.18, 0.295], [0.02, 0.085, 0.165]],
    [[0.125, 0.35, 0.60], [0.035, 0.165, 0.40], [0.05, 0.15, 0.295], [0.02, 0.07, 0.165]],
    [[0.095, 0.265, 0.505], [0.025, 0.115, 0.31], [0.045, 0.125, 0.27], [0.018, 0.055, 0.15]],
    [[0.095, 0.265, 0.505], [0.025, 0.115, 0.31], [0.045, 0.125, 0.27], [0.018, 0.055, 0.15]]
  ];
  Pond.prototype.dye = function () {
    var S = this, v = clamp(S.tone, 0, 5.999), i = v | 0, f = v - i;
    function c(k) { return [0, 1, 2].map(function (n) { return mix(mix(DYE[i][k][n], DYE[i + 1][k][n], f), mix(DYE[i][k + 2][n], DYE[i + 1][k + 2][n], f), S.dusk); }); }
    S.gl.uniform3fv(S.loc.lit, c(0)); S.gl.uniform3fv(S.loc.far, c(1)); S.gl.uniform1f(S.loc.deep, ease(1.6, 3, v) * (1 - S.dusk * 0.6)); S.gl.uniform1f(S.loc.grain, ease(0, 5, v));
  };
  /* Turn patches of the koi's back to gold, head to tail: one for each scale it has earned */
  Pond.prototype.gildKoi = function () {
    var S = this, n = S.scalesTo; if (n === S.scales || !S.koiArt) return; S.scales = n;
    var c = document.createElement('canvas'), g = c.getContext('2d'), w = S.koiArt.naturalWidth, h = S.koiArt.naturalHeight, r = 15.5; c.width = w; c.height = h; g.drawImage(S.koiArt, 0, 0);
    for (var i = 0; i < n; i++) {
      /* an irregular patch with scale-shaped edges; the koi's own painted scales show through the gold */
      var cx = w * (0.75 - 0.07 * i), cy = h * (0.5 + (i % 2 ? 0.085 : -0.09) * (1 - i * 0.06)), q = 17 * (1 - i * 0.045), p = new Path2D();
      [[-2.2, 0], [-1.2, -0.62], [-1.2, 0.62], [-0.2, -1.1], [-0.2, 0], [-0.2, 1.1], [0.8, -0.55], [0.8, 0.55]].forEach(function (k, m) {
        if ((m + i * 3) % 8 === 6) return;
        var x = cx + k[0] * q, y = cy + k[1] * q * 1.3; p.moveTo(x + q * 1.15, y); p.ellipse(x, y, q * 1.12, q * 0.98, 0, 0, TAU);
      });
      g.save(); g.clip(p, 'nonzero');
      g.globalAlpha = 0.66; g.fillStyle = '#f2bd41'; g.fillRect(cx - 90, cy - 90, 180, 180);
      g.globalAlpha = 1; g.globalCompositeOperation = 'multiply'; g.fillStyle = '#ffe08c'; g.fillRect(cx - 90, cy - 90, 180, 180);
      g.globalCompositeOperation = 'soft-light'; var f = g.createLinearGradient(cx + q, cy - q * 2, cx - q, cy + q * 2); f.addColorStop(0, '#fffbe0'); f.addColorStop(0.5, '#ffe28a'); f.addColorStop(1, '#a8660c'); g.fillStyle = f; g.fillRect(cx - 90, cy - 90, 180, 180);
      g.restore();
    }
    if (S.tex.own) S.gl.deleteTexture(S.tex.own); S.tex.own = S.stage.texture(c, 1024, 512);
  };
  /* one more gold scale for the koi, with a little gold leaf and a ripple */
  Pond.prototype.give = function () {
    var S = this, k = S.koi[0], e = { x: k.px, y: k.py }; if (S.scalesTo >= 7) return;
    S.scalesTo++; S.ripple(e.x, e.y, 0.5);
    for (var i = 0; i < 26; i++) { var a = Math.random() * TAU, v = 20 + Math.random() * 80; S.spark.push({ x: e.x, y: e.y, u: Math.cos(a) * v, v: Math.sin(a) * v, s: 4 + Math.random() * 6, t: 0, l: 0.8 + Math.random() * 0.7 }); }
  };

  Pond.prototype.sprite = function (name, x, y, s, r, o) {
    var c = Math.cos(r) * s / 2, n = Math.sin(r) * s / 2, p = []; for (var i = 0; i < 4; i++) p.push({ x: x + c * (1 - i * 2 / 3), y: y + n * (1 - i * 2 / 3) });
    o.flat = !o.flutter; this.put(p, name, s / 2, o);
  };
  Pond.prototype.put = function (pts, name, half, o) {
    var d = this.dpr, p = pts.map(function (q) { return { x: q.x * d, y: q.y * d }; });
    o.tex = this.tex[name]; o.half = half * d; o.flip = o.flip || 1; o.time = this.time;
    if (o.sh) o.shadow = { x: o.sh * 0.6 * d, y: o.sh * d, color: this.dusk > 0.5 ? [0, 0.04, 0.06, 0.42] : [0.05, 0.25, 0.25, 0.26] };
    if (o.across) o.across = o.across.map(function (q) { return { x: q.x * d, y: q.y * d }; });
    this.stage.draw(p, o);
  };

  Pond.prototype.draw = function () {
    if (!this.loaded) return;
    var S = this, gl = S.gl, t = S.time, main = S.koi[0], m = S.moment(), sky = m.sky, away = m.away, c = S.course, rip = new Float32Array(24), i;
    S.stage.clear();
    gl.useProgram(S.water); gl.bindBuffer(gl.ARRAY_BUFFER, S.quad); gl.disableVertexAttribArray(1); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    S.rip.forEach(function (r, n) { rip.set(r, n * 4); });
    gl.uniform2f(S.loc.res, S.canvas.width, S.canvas.height); gl.uniform1f(S.loc.time, t); gl.uniform1f(S.loc.dusk, S.dusk); gl.uniform1f(S.loc.sky, sky); gl.uniform1f(S.loc.dpr, S.dpr); gl.uniform4fv(S.loc.rip, rip);
    S.dye(); var E = ENDINGS[S.kind], pal = []; E.day.forEach(function (d, n) { for (var j = 0; j < 3; j++) pal.push(mix(d[j], E.dusk[n][j], S.dusk)); });
    gl.uniform3fv(S.loc.pal, pal); gl.uniform1f(S.loc.kind, S.kind); gl.uniform3f(S.loc.open, c ? c.x : 0, c ? c.y : 0, 0); gl.uniform3f(S.loc.sun0, S.slim ? 0.5 : 0.7, S.slim ? (S.kind ? 0.34 : 0.40) : S.kind === 2 ? 0.5 : 0.42, E.sun);
    gl.uniform1f(S.loc.cam, S.cam * DRAG % 60000); gl.uniform1f(S.loc.fore, 0); gl.uniform1f(S.loc.spin, S.spin); gl.uniform4f(S.loc.vort, c ? c.vx : 0, c ? c.vy : 0, m.vort, c ? c.r * 1.75 : 1); var gb = S.bird; gl.uniform4f(S.loc.glow, gb ? gb.x : 0, gb ? gb.y : 0, gb && !S.sink ? ease(-1.1, 1, gb.t) * (1 - ease(2.4, 3.8, gb.t)) : 0, gb ? gb.size * 0.62 : 1);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    var back = S.sink ? ease(0.35, 1, S.sink) : away, alone = S.sink ? 1 - ease(0, 0.6, S.sink) : 1;
    if (back > 0) for (i = 2; i > 0; i--) if (!c || S.sink || i !== S.kind) S.fish(S.koi[i], { light: 0.13, sh: 20 * S.unit, alpha: 0.93 * back * (1 - 0.76 * (S.koi[i].deep || 0)) });
    if (S.sink || S.kind && c) { if (back > 0) S.fish(main, { light: 0.13, sh: 24 * S.unit, alpha: back * (1 - 0.76 * (main.deep || 0)) }); }
    else if (!c || m.front * m.len < main.size * 1.1) S.fish(main, { light: 0.13, fins: c ? 1 - ease(0, 0.17, m.front * m.len / main.size) : 1, sh: 24 * S.unit * (1 - sky), alpha: c ? 1 : 1 - 0.76 * (main.deep || 0), gild: c ? m.warm * 0.5 : 0, front: c && m.front > -0.04 ? [m.front * m.len / main.size - 0.05, -1] : null });
    if (S.bird && S.bird.t < 1.3) S.wing(m, alone); /* still under the lily leaves */
    if (away > 0) {
      /* scrolling carries the plants past; they come round again from the other edge */
      var past = function (y) { var P = S.h * 1.6, M = S.h * 0.3, v = (y - S.cam * DRAG + M) % P; return (v < 0 ? v + P : v) - M; };
      /* leaves and flowers drift outwards when words pass beside them */
      var part = function (a, y, r) {
        var left = a.x < S.w / 2, want = S.words.reduce(function (v, w) { return w.bottom < y - r || w.top > y + r ? v : Math.max(v, left ? a.x + r - w.left + 10 : w.right - a.x + r + 10); }, 0); want = Math.min(want, r * 1.7);
        a.part = (a.part || 0) + (want - (a.part || 0)) * (S.playing ? 0.035 : 1); return a.x + (left ? -a.part : a.part);
      };
      S.plants.forEach(function (a, n) { S.sprite(a.n, part(a, past(a.y), a.s * 0.46) + Math.sin(t * 0.3 + n) * 4, past(a.y) + Math.cos(t * 0.26 + n * 2) * 4, a.s, a.r + Math.sin(t * 0.22 + n) * 0.05, { sh: 13 * S.unit, light: 0.05, alpha: away }); });
      S.lotus.forEach(function (a0, n) {
        var a = { x: part(a0, past(a0.y), a0.s * 0.46), y: past(a0.y), s: a0.s, d: a0.d }, b = ease(0, 1, clamp(S.bloom * 1.9 - a.d, 0, 1)), sway = Math.sin(t * 0.4 + n * 2) * 0.04, h = ease(0.12, 0.46, b), o = ease(0.55, 0.92, b), size = a.s * (0.62 + 0.38 * b);
        if (h < 1) S.sprite('lotus-bud', a.x, a.y, size * 0.86, sway, { sh: 12 * S.unit, alpha: away * (1 - ease(0.5, 1, h)) });
        if (h > 0 && o < 1) S.sprite('lotus-half', a.x, a.y, size * mix(0.8, 1, h), sway, { alpha: away * ease(0, 0.6, h) * (1 - ease(0.5, 1, o)), sh: 12 * S.unit });
        if (o > 0) S.sprite('lotus-open', a.x, a.y, size * mix(0.9, 1.06, o), sway, { alpha: away * ease(0, 0.6, o), sh: 14 * S.unit });
      });
      for (i = 0; i < S.petals; i++) { var g = (S.drift * (1 + i % 3 * 0.2) + i * 0.21) % 1, px = S.w * ((0.08 + i * 0.22) % 1.06 + 0.05 * Math.sin(t * 0.2 + i)), py = S.h * (g * 1.2 - 0.1), tw = 0;
        if (c) { var vx = px - c.vx, vy = py - c.vy; tw = S.spin * Math.exp(-(vx * vx + vy * vy) / (c.r * c.r * 9)); px = c.vx + vx * Math.cos(tw) - vy * Math.sin(tw); py = c.vy + vx * Math.sin(tw) + vy * Math.cos(tw); }
        S.sprite('petal', px, py, 34 * S.unit, t * 0.12 + i * 1.7 + tw, { sh: 7, alpha: away * clamp(S.petals - i, 0, 1) * S.clear(px, py) }); }
    }
    if (S.bird && S.bird.t >= 1.3) S.wing(m, alone);
    if (c && !S.bird && m.front > 0) {
      var L = m.len, pts = [], seg = L / 89;
      if (S.p >= 1 && S.trail) pts = along([S.head].concat(S.trail), L, 90); else for (i = 0; i < 90; i++) pts.push(S.at(m.d - i * seg));
      for (var pass = 0; pass < 3; pass++) pts = pts.map(function (v, n) { var a = pts[Math.max(0, n - 3)], d = pts[Math.min(89, n + 3)]; return n && n < 89 ? { x: (a.x + v.x * 2 + d.x) / 4, y: (a.y + v.y * 2 + d.y) / 4 } : v; });
      /* a skull does not bend: ease the head onto a straight line */
      var hn = 17, neck = pts[hn], dx = pts[0].x - neck.x, dy = pts[0].y - neck.y, l = Math.hypot(dx, dy) || 1;
      for (i = 0; i < hn; i++) { var r = (hn - i) * seg, e2 = ease(0, 8, hn - i); pts[i] = { x: mix(pts[i].x, neck.x + dx / l * r, e2), y: mix(pts[i].y, neck.y + dy / l * r, e2) }; }
      S.put(pts, 'dragon', L / 5.54 / 2, { flutter: 0.05, light: 0.05, gild: 0.55 * (1 - m.cool), front: m.front >= 1.05 ? null : [m.front, 1], alpha: alone, coils: L * 0.022 * S.dpr, sheen: S.rest ? (t * 0.28) % 2 - 0.2 : -1 });
      if (m.pearl > 0) { /* the pearl leads, always just out of reach */
        var g2 = S.lure(m), full = S.length(), P = [g2.x, g2.y + Math.sin(t * 1.4) * 6 * S.rest, full * 0.17 * mix(0.3, 1, m.pearl), 1];
        gl.useProgram(S.pearl); gl.bindBuffer(gl.ARRAY_BUFFER, S.dotBuf); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(P), gl.DYNAMIC_DRAW); gl.disableVertexAttribArray(1); gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 0, 0);
        gl.uniform2f(S.ploc.res, S.canvas.width, S.canvas.height); gl.uniform1f(S.ploc.dpr, S.dpr); gl.uniform1f(S.ploc.time, t); gl.uniform1f(S.ploc.dusk, S.dusk); gl.uniform1f(S.ploc.show, ease(0, 0.6, m.pearl) * (S.sink ? 1 - ease(0, 0.5, S.sink) : 1)); gl.drawArrays(gl.POINTS, 0, 1);
      }
    }
    if (c) { /* the nearest clouds pass in front */
      if (sky > 0.5) {
        gl.enable(gl.SCISSOR_TEST); gl.scissor(0, 0, S.canvas.width, Math.round(S.canvas.height * 0.4));
        gl.useProgram(S.water); gl.bindBuffer(gl.ARRAY_BUFFER, S.quad); gl.disableVertexAttribArray(1); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
        gl.uniform1f(S.loc.fore, 1); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.disable(gl.SCISSOR_TEST);
      }
    }
    var vis = mix(0.35, 0.95, sky), count = S.small ? 40 : 90, D = S.dotData;
    for (i = 0; i < count; i++) { var f = S.leaf[i]; D[i * 4] = f.x * S.w; D[i * 4 + 1] = f.y * S.h; D[i * 4 + 2] = f.s; D[i * 4 + 3] = vis * Math.pow(0.5 + 0.5 * Math.sin(t * 1.3 * f.v + f.k), 2); }
    S.spark.slice(0, 140).forEach(function (f) { var q = count++ * 4, u = f.t / f.l; D[q] = f.x; D[q + 1] = f.y; D[q + 2] = f.s * (1 - u * 0.5) * (0.75 + 0.25 * Math.sin(f.t * 14 + f.s)); D[q + 3] = 1 - u * u; });
    gl.useProgram(S.dots); gl.bindBuffer(gl.ARRAY_BUFFER, S.dotBuf); gl.bufferData(gl.ARRAY_BUFFER, D, gl.DYNAMIC_DRAW); gl.disableVertexAttribArray(1); gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 0, 0);
    gl.uniform2f(S.dloc.res, S.canvas.width, S.canvas.height); gl.uniform1f(S.dloc.dpr, S.dpr);
    var tint = [0, 1].map(function (n) { return E.leaf[n].map(function (v, j) { return mix(ENDINGS[0].leaf[n][j], v, c ? Math.max(sky, S.bird ? ease(S.kind === 2 ? -1 : 0.6, S.kind === 2 ? 0.6 : 1.6, S.bird.t) : 0) : 0); }); }); gl.uniform3fv(S.dloc.ca, tint[0]); gl.uniform3fv(S.dloc.cb, tint[1]); gl.drawArrays(gl.POINTS, 0, count);
  };

  /* while the opening still hides the pond there is nothing to draw */
  function covered() { var c = document.documentElement.classList; return c.contains('intro') && !c.contains('open'); }
  Pond.prototype.run = function () {
    var S = this, last = 0, slow = 0;
    (function frame(now) {
      requestAnimationFrame(frame);
      var dt = Math.min(0.05, (now - last) / 1000 || 0); last = now;
      if (!S.playing || !S.loaded || document.hidden || S.offscreen || covered()) return;
      /* drop resolution once if this device cannot keep up */
      if (!S.lite) { slow = dt > 0.03 ? slow + 1 : Math.max(0, slow - 0.5); if (slow > 45) { S.lite = true; S.canvas.width = Math.round(S.w * (S.dpr = 1)); S.canvas.height = Math.round(S.h); } }
      S.step(dt); S.draw();
    })(0);
  };

  /* One finished picture, for visitors who keep motion off */
  Pond.prototype.still = function (sky) {
    var same = this.course ? this.kind : null; /* redrawing the same sky is not another turn */
    this.reset(); this.bloom = 1; this.cam = this.camTo; this.tone = this.toneTo; this.gildKoi(); this.petals = this.petalsTo;
    if (sky) { this.leap(same); this.p = this.rest = 1; this.mode = 'dragon'; this.phi = Math.PI * 1.72; this.settle(); this.spark = []; }
    this.draw();
  };

  /* Jump to a moment without playing it (still version, tests) */
  Pond.prototype.seek = function (seconds) { for (var i = 0; i < seconds * 60; i++) this.step(1 / 60); this.draw(); };

  window.Pond = Pond;
})();
