/* Page behaviour. The pond scene itself lives in scene.js and ribbon.js. */
(function () {
  'use strict';
  var root = document.documentElement, $ = function (s) { return document.querySelector(s); }, all = function (s) { return [].slice.call(document.querySelectorAll(s)); };
  var calm = matchMedia('(prefers-reduced-motion: reduce)'), canvas = $('#pond'), pond = null, moving = !calm.matches;

  /* ---------- Scene ---------- */
  var MOOD = { /* petals, current, where the big koi swims: centre and reach across the width */
    home: [5, 0, 0.76, 0.18], about: [4, 0.1, 0.76, 0.2], experience: [10, 1, 0.74, 0.22], projects: [4, 0.25, 0.7, 0.26],
    skills: [16, 0.45, 0.74, 0.22], certifications: [8, 0.1, 0.74, 0.22], contact: [5, 0, 0.5, 0.3]
  };
  var sections = all('main > section'), onWater = all('.hero > .kicker, h1, .role, main > section > .sec-head > *, .exp-meta > *'), leap = $('#leap'), here = '', inSky = false, lastY = 0, goingUp = false, lines = document.createRange(), grown = '';

  /* The koi earns one gold scale for each project you reach; the line in the header shows them too. */
  var cards = all('.project'), beads = cards.map(function () { return $('#progress').appendChild(document.createElement('b')); }), got = 0;
  function fly(e, bead) {
    var b = bead.getBoundingClientRect(), x = e.left + e.width / 2, y = e.top + e.height / 2, dx = b.left + b.width / 2 - x, dy = b.top + b.height / 2 - y, s = document.body.appendChild(document.createElement('i'));
    s.className = 'scale'; s.style.left = x + 'px'; s.style.top = y + 'px';
    s.animate([
      { transform: 'translate(0, 0) scale(0) rotate(-140deg)', opacity: 0, easing: 'cubic-bezier(.2, .8, .3, 1)' },
      { transform: 'translate(0, ' + -e.height * 0.42 + 'px) scale(1) rotate(45deg)', opacity: 1, offset: 0.36, easing: 'cubic-bezier(.6, 0, .5, 1)' },
      { transform: 'translate(' + dx + 'px, ' + dy + 'px) scale(.4) rotate(405deg)', opacity: 1 }
    ], { duration: 1250 }).onfinish = function () { s.remove(); bead.className = 'on'; if (pond) { if (pond.mode === 'pond') pond.give(); else pond.scalesTo = Math.min(7, pond.scalesTo + 1); } };
  }
  function earn(vh, y, max) {
    cards.forEach(function (c, i) {
      var r = c.getBoundingClientRect(), when = r.top + Math.min(r.height, vh) * 0.4 - vh * 0.6;
      beads[i].style.left = Math.max(0, Math.min(1, (y + when) / max)) * 100 + '%';
      if (when > 0 || i < got) return;
      got = i + 1;
      var img = c.querySelector('.emblem');
      window.Emblems.then(img, function () {
        var e = img.getBoundingClientRect();
        if (moving && e.bottom > 0 && e.top < window.innerHeight) fly(e, beads[i]); else { beads[i].className = 'on'; if (pond) pond.scalesTo = Math.min(7, pond.scalesTo + 1); }
      });
    });
  }

  function follow() {
    var y = window.scrollY, vh = window.innerHeight, max = root.scrollHeight - vh, now = sections[0];
    sections.forEach(function (s) { if (s.getBoundingClientRect().top < vh * 0.5) now = s; });
    $('#progress i').style.transform = 'scaleX(' + (max > 0 ? Math.min(1, y / max) : 0) + ')';
    if (y !== lastY) goingUp = y < lastY; lastY = y;
    /* on a phone the button would sit on the text, so it waits until you scroll back up */
    $('#to-top').classList.toggle('show', y > vh * 1.5 && (window.innerWidth > 680 || goingUp));
    var stream = $('.stream').getBoundingClientRect();
    earn(vh, y, max);
    var run = Math.max(0, Math.min(1, (vh * 0.6 - stream.top) / stream.height)), tip = stream.top + run * stream.height;
    $('.stream').style.setProperty('--run', run.toFixed(3));
    all('.exp-row').forEach(function (r) {
      var on = r.getBoundingClientRect().top + 45 < tip; if (on && !r.classList.contains('hit') && pond && moving && pond.mode === 'pond') pond.ripple(stream.left + 13, tip, 1);
      r.classList.toggle('hit', on);
    });
    /* the vine beside the About text grows as you read */
    var tale = $('.about .vined'), read = tale.getBoundingClientRect(); var grow = moving ? Math.max(0.12, Math.min(1, (vh * 0.95 - read.top) / Math.min(read.height, vh) / 1.05)).toFixed(2) : '1'; if (grow !== grown) { grown = grow; tale.style.setProperty('--grow', grow); }
    if (now.id !== here) {
      here = now.id; root.classList.toggle('in-skills', here === 'skills');
      all('.nav a').forEach(function (a) { if (a.hash === '#' + here) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current'); });
    }
    if (!pond) return;
    /* which water we are in: section number plus how far through it */
    var n = sections.indexOf(now), next = sections[n + 1], from = now.getBoundingClientRect().top, to = next ? next.getBoundingClientRect().top : from + now.offsetHeight, deep = n + Math.max(0, Math.min(1, (vh * 0.5 - from) / (to - from)));
    pond.toneTo = n > 1 ? deep : n + Math.pow(deep - n, 1.6);
    root.classList.toggle('deep', pond.toneTo > 1.8 && !inSky);
    var m = MOOD[here], wide = window.innerWidth > 900;
    /* the gold koi keeps you company down the stream */
    pond.lead = here === 'experience' && wide && run < 1 ? { x: Math.max(24, stream.left - 28), y: tip + 60 } : null;
    pond.petalsTo = wide ? m[0] : Math.ceil(m[0] * 0.6); pond.flowTo = m[1]; pond.home = wide ? [m[2], m[3], here === 'home' ? 0.6 : 0.52, 0.33] : here === 'home' ? [0.5, 0.36, 0.84, 0.09] : [0.5, 0.36, 0.52, 0.33]; pond.camTo = y;
    /* words that sit straight on the water: the koi swims deeper under them */
    pond.words = onWater.reduce(function (a, e) { lines.selectNodeContents(e); return a.concat([].slice.call(lines.getClientRects())); }, []).filter(function (r) { return r.width > 4 && r.bottom > 0 && r.top < vh; });
    /* the koi leaps once the certificates are behind; scrolling back up brings it home */
    var top = leap.getBoundingClientRect().top, sky = inSky ? top < vh * 0.95 : top < vh * 0.46;
    if (sky !== inSky) {
      inSky = sky;
      if (!moving) settle(); else if (inSky) { var edge = $('.contact').getBoundingClientRect().right; pond.wall = edge < window.innerWidth * 0.55 ? edge : 0; pond.leap(); plant(pond.kind); } else pond.dive();
    } else if (!moving && Math.abs(pond.tone - pond.toneTo) > 0.02) { pond.tone = pond.toneTo; pond.gildKoi(); pond.draw(); }
  }
  /* the contact card wears the plant that belongs with whoever flies: lotus, pine for the crane, paulownia for the phoenix */
  var PLANTS = ['', 'pine', 'paulownia'], picked = [];
  function vinePicture(k) {
    return picked[k] = picked[k] || new Promise(function (done) { if (!PLANTS[k]) return done(''); var im = new Image(); retry(im, function () { done(''); }); im.onload = function () { done(PLANTS[k]); }; im.src = 'assets/vine-' + PLANTS[k] + '.webp'; });
  }
  function plant(k) { vinePicture(k).then(function (n) { if (pond.kind === k) root.dataset.plant = n; }); }
  function settle() { pond.still(inSky); if (inSky) plant(pond.kind); }
  function setMoving(on) {
    moving = on; root.classList.toggle('paused', !on); window.Emblems.move(on); window.Bloom.move(on);
    $('#motion').setAttribute('aria-label', on ? 'Pause animation' : 'Play animation');
    if (pond) { pond.playing = on; if (!on && pond.loaded && calm.matches) settle(); }
  }
  try {
    pond = new window.Pond(canvas, 'assets/', function () { pond.dusk = pond.duskTo; if (!moving) settle(); else pond.draw(); canvas.classList.add('ready'); });
  } catch (e) { root.classList.add('no-scene'); }
  setMoving(moving);
  $('#motion').addEventListener('click', function () { setMoving(!moving); });
  calm.addEventListener('change', function () { setMoving(!calm.matches); });

  if (pond) {
    pond.run();
    var idle, size = [0, 0];
    window.addEventListener('pointermove', function (e) {
      if (e.pointerType === 'touch') return;
      pond.pointer = { x: e.clientX, y: e.clientY }; clearTimeout(idle); idle = setTimeout(function () { pond.pointer = null; }, 2500);
    }, { passive: true });
    root.addEventListener('pointerleave', function () { pond.pointer = null; });
    window.addEventListener('click', function (e) { if (moving && pond.mode === 'pond' && !e.target.closest('a, button, .panel, dialog')) pond.startle(e.clientX, e.clientY); });
    new ResizeObserver(function () {
      var w = canvas.clientWidth, h = canvas.clientHeight; if (w === size[0] && h === size[1]) return;
      var first = !size[0]; size = [w, h]; if (first && w === pond.w && h === pond.h) return;
      pond.resize(); if (!moving) settle(); else pond.draw();
    }).observe(canvas);
  }
  var waiting = false;
  function onScroll() { if (!waiting) { waiting = true; requestAnimationFrame(function () { waiting = false; follow(); }); } }
  window.addEventListener('scroll', onScroll, { passive: true }); window.addEventListener('resize', onScroll); follow();

  /* ---------- Job title: types, waits, deletes, types the next ---------- */
  var ROLES = ['Graduate Data Analyst', 'AI Engineer'], role = $('#role'), word = 0, chars = ROLES[0].length, erasing = true;
  function type() {
    var wait = 70;
    if (!moving || document.hidden) wait = 400; /* paused: leave the line as it is */
    else if (erasing) { wait = 38; if (--chars <= 0) { chars = 0; erasing = false; word = (word + 1) % ROLES.length; wait = 120; } }
    else if (++chars >= ROLES[word].length) { chars = ROLES[word].length; erasing = true; wait = 4000; }
    role.textContent = moving ? ROLES[word].slice(0, chars) : (chars = ROLES[word].length, erasing = true, ROLES[word]);
    setTimeout(type, wait);
  }
  setTimeout(type, 3000);

  /* ---------- Theme ---------- */
  function setTheme(t) {
    root.dataset.theme = t; $('#theme').setAttribute('aria-label', t === 'dusk' ? 'Switch to day' : 'Switch to dusk');
    $('meta[name="theme-color"]').content = t === 'dusk' ? '#0e3036' : '#cfe9e2';
    if (pond) { pond.duskTo = t === 'dusk' ? 1 : 0; if (!moving) { pond.dusk = pond.duskTo; pond.draw(); } }
  }
  setTheme(root.dataset.theme);
  var turning;
  $('#theme').addEventListener('click', function () {
    var t = root.dataset.theme === 'dusk' ? 'day' : 'dusk', b = this.getBoundingClientRect(), x = b.left + b.width / 2, y = b.top + b.height / 2;
    if (!moving || !document.startViewTransition) setTheme(t); else { /* the new light spreads from the button */
      root.style.setProperty('--at', x + 'px ' + y + 'px'); root.style.setProperty('--far', Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y)) + 'px'); root.classList.add('turning');
      var turn = turning = document.startViewTransition(function () { setTheme(t); if (pond) { pond.dusk = pond.duskTo; pond.draw(); } }); turn.ready.catch(function () {}); /* pressed again before it finished */
      turn.finished.finally(function () { if (turn === turning) root.classList.remove('turning'); });
    }
    try { localStorage.setItem('ap-v5-theme', t); } catch (e) {}
  });

  /* ---------- Menu ---------- */
  var burger = $('#burger'), nav = $('#nav'); [].forEach.call(nav.querySelectorAll('a'), function (el, i) { el.style.setProperty('--i', i); });
  function menu(open) { root.classList.toggle('menu', open); burger.setAttribute('aria-expanded', open); burger.setAttribute('aria-label', open ? 'Close menu' : 'Open menu'); }
  burger.addEventListener('click', function () { menu(!root.classList.contains('menu')); });
  nav.addEventListener('click', function (e) { if (e.target.closest('a')) menu(false); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && root.classList.contains('menu')) { menu(false); burger.focus(); } });
  document.addEventListener('click', function (e) { if (!e.target.closest('.site-header')) menu(false); });

  /* ---------- Reveals and counts ---------- */
  function count(dd) {
    var end = +dd.textContent, t0 = performance.now();
    (function tick(t) { var p = Math.min(1, Math.max(0, (t - t0) / 900)); dd.textContent = Math.round(end * (1 - Math.pow(1 - p, 3))); if (p < 1) requestAnimationFrame(tick); })(t0);
  }
  var seen = new IntersectionObserver(function (es) {
    es.forEach(function (e) {
      if (!e.isIntersecting) return;
      seen.unobserve(e.target); e.target.classList.add('in');
      if (pond && e.target.matches('.cert')) vinePicture(pond.turn);
      if (moving && e.target.matches('.stats')) [].forEach.call(e.target.querySelectorAll('dd'), count);
    });
  }, { rootMargin: '0px 0px -8% 0px' });
  all('.reveal').forEach(function (el) { seen.observe(el); });

  /* ---------- Vine size: it has to fit the margin of its box, so it never reaches the text ---------- */
  var fit = new ResizeObserver(function (es) {
    es.forEach(function (e) {
      var w = e.target.offsetWidth, h = e.target.offsetHeight, pad = getComputedStyle(e.target), size = Math.min(230, parseFloat(pad.paddingTop) * 3.9, parseFloat(pad.paddingLeft) * 5, w * 0.82), low = h < size;
      e.target.classList.toggle('low', low); e.target.style.setProperty('--vine', Math.round(size) + 'px');
    });
  });
  all('.vined').forEach(function (el) { fit.observe(el); });

  /* ---------- Copy email ---------- */
  var toast = $('#toast'), hide;
  function say(text) { toast.textContent = text; toast.classList.add('show'); clearTimeout(hide); hide = setTimeout(function () { toast.classList.remove('show'); }, 2200); }
  var copy = $('#copy-email'), ticked;
  copy.addEventListener('click', function () {
    var mail = this.dataset.email;
    (navigator.clipboard ? navigator.clipboard.writeText(mail) : Promise.reject()).then(function () { say('Email copied ✓'); copy.classList.add('copied'); clearTimeout(ticked); ticked = setTimeout(function () { copy.classList.remove('copied'); }, 2200); }, function () { say(mail); });
  });

  /* ---------- Small touches ---------- */
  /* link arrows sit in their own piece, so they can lean the way they point */
  all('main a').forEach(function (a) {
    var w = document.createTreeWalker(a, NodeFilter.SHOW_TEXT), n, m, go;
    while ((n = w.nextNode())) if ((m = /\s*([↗→↓])\s*$/.exec(n.data))) {
      go = document.createElement('span'); go.className = 'go'; go.dataset.way = m[1]; go.textContent = '\u00a0' + m[1]; n.data = n.data.slice(0, m.index); n.after(go); break;
    }
  });
  window.Emblems.arrive = function (lily) { var r = lily.getBoundingClientRect(); if (pond && moving && pond.mode === 'pond') pond.ripple(r.left + r.width / 2, r.top + r.height / 2, 1.3); };
  all('.skills li').forEach(function (li) { li.style.setProperty('--i', [].indexOf.call(li.parentNode.children, li)); });
  var frame = $('.portrait'), belt = $('.marquee');
  frame.addEventListener('pointermove', function (e) { if (e.pointerType === 'touch' || !moving) return; var r = frame.getBoundingClientRect(); frame.style.setProperty('--ry', ((e.clientX - r.left) / r.width - 0.5) * 9 + 'deg'); frame.style.setProperty('--rx', (0.5 - (e.clientY - r.top) / r.height) * 7 + 'deg'); });
  frame.addEventListener('pointerleave', function () { frame.style.removeProperty('--rx'); frame.style.removeProperty('--ry'); });
  function pace(v) { return function () { belt.firstElementChild.getAnimations().forEach(function (a) { a.playbackRate = v; }); }; }
  belt.addEventListener('pointerenter', pace(0.3)); belt.addEventListener('pointerleave', pace(1));

  /* ---------- Certificates ---------- */
  var CERTS = [
    {
      title: 'Microsoft Applied Skills: Develop an agent with integrated tools',
      issuer: 'MICROSOFT · DECEMBER 2026',
      image: 'assets/microsoft-applied-skills-agent-cert.png',
      verify: 'https://learn.microsoft.com/api/credentials/share/en-us/AbinashPrasanaSelvanathan-8225/165EF76E069AB335?sharingId=3D7E7FCC601B7753',
      desc: 'A Microsoft credential earned by passing a hands-on lab assessment on building an AI agent with custom tools in Microsoft Foundry. Earned on 1 December 2026. Credential ID: 165EF76E069AB335.'
    },
    {
      title: 'Oracle Cloud Infrastructure Foundations Associate',
      issuer: 'ORACLE UNIVERSITY · OCTOBER 2026',
      image: 'assets/oracle-oci-foundations-cert.png',
      verify: 'https://catalog-education.oracle.com/pls/certview/sharebadge?id=A5053E91F0B0463DC0FC67474B0FD425327F999DA2FE176CA8EA0385651B24A8',
      desc: 'An Oracle Certified credential from Oracle University, earned by passing the Oracle Cloud Infrastructure Foundations Associate exam. It tests the basics of cloud computing and the core OCI services: compute, storage and networking, identity and access management, security, and pricing and support. The certificate was issued on 22 October 2026 and is valid until 22 October 2028.'
    },
    {
      title: 'SQL (Intermediate)',
      issuer: 'HACKERRANK · JUNE 2026',
      image: 'assets/sql-intermediate-cert.png',
      verify: 'https://www.hackerrank.com/certificates/iframe/a0a9acf47083',
      desc: 'A skill certification from HackerRank awarded for passing the SQL Intermediate assessment. The test evaluates practical knowledge of relational databases and query writing, covering complex joins, aggregations, subqueries, set operations, and working with multiple tables to extract and analyse structured data. Certificate ID: A0A9ACF47083.'
    },
    {
      title: 'IBM Data Science Professional Certificate (V3)',
      issuer: 'COURSERA · NOVEMBER 2025',
      image: 'assets/ibm-data-science-cert.png',
      verify: 'https://www.credly.com/badges/babf18dc-fa2a-4ab4-ad3e-e728752e5098/linked_in_profile',
      desc: 'An online professional certificate from IBM that covers core data science and machine learning skills used in real industry roles. The program includes training in Python programming, databases and SQL, data visualisation, exploratory data analysis, and machine learning, and it culminates in hands-on projects that apply those techniques end to end.'
    },
    {
      title: "Claude with Google Cloud's Vertex AI",
      issuer: 'ANTHROPIC · AUGUST 2026',
      image: 'assets/claude-vertex-ai-cert.png',
      verify: 'https://verify.skilljar.com/c/9mxtjjxx8wp5',
      desc: "A certificate of completion from Anthropic for Claude with Google Cloud's Vertex AI, a 66-lesson course on building production applications against Claude models served through Google Cloud's Vertex AI. It covers API access and multi-turn conversation management, prompt engineering with systematic evaluation, tool use and batch processing, retrieval augmented generation including chunking, embeddings, hybrid search and reranking, the Model Context Protocol, and agent workflows built on parallelisation, chaining and routing."
    },
    {
      title: 'AWS Cloud Practitioner Essentials',
      issuer: 'AWS TRAINING · COURSE · MAY 2026',
      image: 'assets/aws-cloud-practitioner-cert.png',
      verify: '',
      desc: 'A completion certificate from AWS Training and Certification covering foundational cloud computing concepts and core AWS services. The course covers essential areas including cloud architecture, security and compliance, pricing models, storage, compute, and networking on the AWS platform.'
    }
  ];
  var box = $('#cert'), at = 0;
  /* each certificate's border is made of its own flower; it grows in once its two pictures are here */
  var FLOWERS = ['lotus', 'iris', 'plum', 'chrysanthemum', 'camellia', 'bellflower'], borders = {};
  function fetchBorder(i) {
    var k = FLOWERS[(i + FLOWERS.length) % FLOWERS.length], end = k === 'lotus' ? '.webp' : '-' + k + '.webp';
    return borders[k] = borders[k] || Promise.all(['garland', 'vine'].map(function (n) {
      return new Promise(function (done) { var im = new Image(); retry(im, done); im.onload = done; im.src = 'assets/' + n + end; });
    }));
  }
  function border(i) {
    box.classList.add('bare');
    fetchBorder(i).then(function () { if (i !== at) return; box.dataset.flower = FLOWERS[i]; void box.offsetWidth; box.classList.remove('bare'); fetchBorder(i + 1); fetchBorder(i - 1); });
  }
  function show(i, step) {
    at = (i + CERTS.length) % CERTS.length; var c = CERTS[at], img = $('#cert-image'), a = box.querySelector('a');
    img.src = c.image; img.alt = c.title; box.querySelector('h3').textContent = c.title; box.querySelector('.sub').textContent = all('.cert-issuer')[at].textContent; box.querySelector('.cert-text').textContent = c.desc;
    a.href = c.verify || c.image; a.textContent = c.verify ? 'Verify certificate ↗' : 'Open full view ↗';
    $('#cert-count').textContent = (at + 1) + ' of ' + CERTS.length;
    if (step) [$('.mat'), $('.cert-info')].forEach(function (el) { el.style.setProperty('--from', step * 16 + 'px'); el.classList.remove('swap'); void el.offsetWidth; el.classList.add('swap'); });
    window.Bloom.badge($('.badge'), at); border(at);
    if (!box.open) { box.showModal(); box.classList.toggle('grown', window.Bloom.open(at)); } $('.sheet').scrollTop = 0;
  }
  window.Bloom.start(); box.addEventListener('close', function () { window.Bloom.close(at); });
  all('.cert').forEach(function (a, i) { a.addEventListener('click', function (e) { if (e.ctrlKey || e.metaKey || e.shiftKey || !box.showModal) return; e.preventDefault(); show(i); }); });
  box.addEventListener('click', function (e) {
    var b = e.target.closest('button');
    if (e.target === box || (b && 'close' in b.dataset)) box.close(); else if (b) show(at + +b.dataset.go, +b.dataset.go);
  });
  box.addEventListener('keydown', function (e) { if (e.key === 'ArrowLeft') show(at - 1, -1); if (e.key === 'ArrowRight') show(at + 1, 1); });
})();
