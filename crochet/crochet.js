(function () {
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var NS = 'http://www.w3.org/2000/svg';
  var YARN = ['#e7c445', '#d6951f', '#efe3c4', '#68a03d', '#9b7fc4'];
  var C = { yellow: '#e7c445', gold: '#d6951f', cream: '#e9dcb8', green: '#68a03d', dgreen: '#4e7d35', purple: '#9b7fc4', orange: '#d6851f', ink: '#3a2e1f' };

  function el(name, attrs, parent) {
    var e = document.createElementNS(NS, name);
    for (var k in attrs) e.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(e);
    return e;
  }
  function shade(hex, amt) {
    var n = parseInt(hex.slice(1), 16), r = n >> 16, g = (n >> 8) & 255, b = n & 255;
    function c(v) { return Math.max(0, Math.min(255, Math.round(v * (1 + amt)))); }
    return 'rgb(' + c(r) + ',' + c(g) + ',' + c(b) + ')';
  }
  function onView(nodes, cb) {
    if (!('IntersectionObserver' in window)) { nodes.forEach(cb); return; }
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) { cb(e.target); io.unobserve(e.target); } });
    }, { threshold: 0.25 });
    nodes.forEach(function (n) { io.observe(n); });
  }

  /* One stitch: a little yarn loop, drawn as an ellipse with a highlight. */
  function stitch(parent, x, y, color, opt) {
    opt = opt || {};
    var rot = opt.rot || 0, rx = opt.rx || 12, ry = opt.ry || 7;
    var pos = el('g', { transform: 'translate(' + x.toFixed(1) + ' ' + y.toFixed(1) + ') rotate(' + rot.toFixed(1) + ')' }, parent);
    var s = el('g', { 'class': 'stitch' }, pos);
    el('ellipse', { rx: rx, ry: ry, fill: color, stroke: shade(color, -0.28), 'stroke-width': Math.max(1, rx / 8) }, s);
    el('path', { d: 'M' + (-rx / 2) + ' ' + (-ry / 7) + ' Q0 ' + (-ry * 0.75) + ' ' + (rx / 2) + ' ' + (-ry / 7), fill: 'none', stroke: shade(color, 0.3), 'stroke-width': Math.max(1, rx / 8), 'stroke-linecap': 'round' }, s);
    return s;
  }
  function reveal(list, gap, done) {
    if (reduce) { list.forEach(function (n) { n.classList.add('on'); }); if (done) done(); return; }
    list.forEach(function (n, i) { setTimeout(function () { n.classList.add('on'); }, i * gap); });
    if (done) setTimeout(done, list.length * gap);
  }

  /* ---------- 1. Rounds of a disc, in step with the "code" ---------- */
  var rings = document.getElementById('rings');
  var lines = document.querySelectorAll('#code .cl');
  var status = document.getElementById('ring-status');
  var ROUNDS = 5, stitches = [], timer = 0, token = 0;

  function buildRings() {
    rings.innerHTML = '';
    stitches = [];
    var g = el('g', {}, rings);
    for (var r = 1; r <= ROUNDS; r++) {
      var n = 6 * r, rad = r * 30, color = YARN[(r - 1) % YARN.length];
      for (var i = 0; i < n; i++) {
        var a = (2 * Math.PI * i) / n + r * 0.35;
        var s = stitch(g, Math.cos(a) * rad, Math.sin(a) * rad, color, { rot: a * 180 / Math.PI + 90 });
        stitches.push({ node: s, round: r, n: n });
      }
    }
  }
  function setLine(k) {
    lines.forEach(function (l, idx) { l.classList.toggle('on', idx === k); l.classList.toggle('done', idx < k); });
  }
  function showAll() {
    stitches.forEach(function (s) { s.node.classList.add('on'); });
    lines.forEach(function (l) { l.classList.add('done'); l.classList.remove('on'); });
    status.innerHTML = '<b>Round 5</b> · 30 stitches · a flat disc';
  }
  function playRings() {
    clearTimeout(timer);
    var my = ++token;
    buildRings();
    setLine(0);
    if (reduce) { showAll(); return; }
    var idx = 0, lastRound = 0;
    status.textContent = 'Starting a magic ring…';
    function step() {
      if (my !== token) return;
      if (idx >= stitches.length) {
        setLine(lines.length - 1);
        status.innerHTML = '<b>Round 5</b> · 30 stitches · a flat disc';
        return;
      }
      var s = stitches[idx++];
      if (s.round !== lastRound) {
        lastRound = s.round;
        setLine(s.round);
        status.innerHTML = '<b>Round ' + s.round + '</b> · ' + s.n + ' stitches';
      }
      s.node.classList.add('on');
      timer = setTimeout(step, 70);
    }
    timer = setTimeout(step, 400);
  }

  /* ---------- 2. One rule changes the shape ---------- */
  var profile = document.getElementById('profile');
  var N = 56;
  function resample(pts, n) {
    var segs = [], total = 0, i;
    for (i = 0; i < pts.length - 1; i++) {
      var d = Math.hypot(pts[i + 1][0] - pts[i][0], pts[i + 1][1] - pts[i][1]);
      segs.push(d); total += d;
    }
    var out = [];
    for (var k = 0; k < n; k++) {
      var t = (k / (n - 1)) * total, acc = 0, j = 0;
      while (j < segs.length - 1 && acc + segs[j] < t) { acc += segs[j]; j++; }
      var f = segs[j] ? (t - acc) / segs[j] : 0;
      out.push([pts[j][0] + (pts[j + 1][0] - pts[j][0]) * f, pts[j][1] + (pts[j + 1][1] - pts[j][1]) * f]);
    }
    return out;
  }
  function circle() {
    var p = [];
    for (var k = 0; k <= 120; k++) { var a = -Math.PI / 2 + (2 * Math.PI * k) / 120; p.push([Math.cos(a) * 95, Math.sin(a) * 95]); }
    return p;
  }
  var SHAPES = {
    disc: {
      pts: resample([[-150, 0], [150, 0]], N), counts: [6, 12, 18, 24, 30, 36],
      label: 'Every round has more stitches than the last',
      rule: 'The edge keeps getting longer, so the fabric spreads outward and lies <b>flat</b>: a disc.'
    },
    cup: {
      pts: resample([[-92, -90], [-92, 40], [-68, 72], [-30, 86], [30, 86], [68, 72], [92, 40], [92, -90]], N), counts: [6, 12, 18, 24, 24, 24, 24, 24],
      label: 'More stitches for a few rounds, then the same number',
      rule: 'Once the rings stop growing, each new ring stacks on the last, so the sides <b>rise</b>: a cup.'
    },
    sphere: {
      pts: resample(circle(), N), counts: [6, 12, 18, 24, 24, 24, 18, 12, 6],
      label: 'More, then the same, then fewer',
      rule: 'When the rings shrink back down, the opening <b>closes</b> on itself: a sphere, with no edge left.'
    }
  };
  var path, dots = [], current = null, anim = 0;
  function buildProfile() {
    profile.innerHTML = '';
    path = el('path', { fill: 'none', stroke: 'var(--border)', 'stroke-width': 7, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }, profile);
    for (var k = 0; k < N; k++) {
      var c = YARN[Math.floor((k / N) * YARN.length) % YARN.length];
      dots.push(el('circle', { r: 6.5, fill: c, stroke: shade(c, -0.28), 'stroke-width': 1.4 }, profile));
    }
  }
  function draw(pts) {
    path.setAttribute('d', 'M' + pts.map(function (p) { return p[0].toFixed(1) + ' ' + p[1].toFixed(1); }).join(' L'));
    for (var k = 0; k < N; k++) { dots[k].setAttribute('cx', pts[k][0].toFixed(1)); dots[k].setAttribute('cy', pts[k][1].toFixed(1)); }
  }
  var bars = document.getElementById('counts');
  function showCounts(counts) {
    var max = 36, slots = 9;
    if (!bars.children.length) {
      for (var i = 0; i < slots; i++) {
        var col = document.createElement('div'); col.className = 'bar-col';
        col.innerHTML = '<span class="bar-n"></span><span class="bar"></span><span class="bar-r">' + (i + 1) + '</span>';
        bars.appendChild(col);
      }
    }
    Array.prototype.forEach.call(bars.children, function (col, i) {
      var v = counts[i] || 0;
      col.querySelector('.bar').style.height = (v / max * 100) + '%';
      col.querySelector('.bar-n').textContent = v || '';
      col.classList.toggle('empty', !v);
    });
  }
  function morph(to) {
    var from = current ? current : SHAPES[to].pts, target = SHAPES[to].pts, my = ++anim;
    document.getElementById('shape-rule').innerHTML = SHAPES[to].rule;
    document.getElementById('shape-status').innerHTML = '<b>' + SHAPES[to].label + '</b>';
    showCounts(SHAPES[to].counts);
    document.querySelectorAll('[data-shape]').forEach(function (b) { b.classList.toggle('active', b.dataset.shape === to); });
    if (reduce) { current = target; draw(target); return; }
    var t0 = performance.now(), dur = 900;
    (function frame(now) {
      if (my !== anim) return;
      var t = Math.min(1, (now - t0) / dur), e = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
      var cur = [];
      for (var k = 0; k < N; k++) cur.push([from[k][0] + (target[k][0] - from[k][0]) * e, from[k][1] + (target[k][1] - from[k][1]) * e]);
      draw(cur);
      if (t < 1) requestAnimationFrame(frame); else current = target;
    })(t0);
  }

  /* ---------- 3. Each piece, read as code ---------- */
  function ring(g, cx, cy, n, rad, color, o) {
    o = o || {}; var out = [];
    for (var i = 0; i < n; i++) {
      var a = (2 * Math.PI * i) / n + (o.off || 0);
      var colr = typeof color === 'function' ? color(a, i) : color;
      var rot = o.radial ? a * 180 / Math.PI : a * 180 / Math.PI + 90;
      out.push(stitch(g, cx + Math.cos(a) * rad, cy + Math.sin(a) * rad, colr, { rx: o.rx || 5, ry: o.ry || 3, rot: rot }));
    }
    return out;
  }
  function pathEl(g, d, color, w) {
    var p = el('path', { d: d, fill: 'none', stroke: color, 'stroke-width': w || 4, 'stroke-linecap': 'round', 'stroke-linejoin': 'round', 'class': 'draw' }, g);
    var len = p.getTotalLength ? p.getTotalLength() : 200;
    p.style.strokeDasharray = len; p.style.strokeDashoffset = len;
    return p;
  }
  function drawPath(p, done) {
    if (reduce) { p.style.strokeDashoffset = 0; if (done) done(); return; }
    p.style.transition = 'stroke-dashoffset 0.7s ease'; p.style.strokeDashoffset = 0;
    if (done) setTimeout(done, 700);
  }

  var PATTERNS = {
    sun: {
      lines: ['ring = magic_ring()', 'rounds 1-3: inc  # 6, 12, 18', 'for ray in range(8):', '    ray = ch(3) + sc_back', 'face = embroider(eyes, smile)', 'legs = 2 × chain(10)'],
      build: function (g) {
        var cx = 100, cy = 58, steps = [];
        var core = [stitch(g, cx, cy, C.yellow, { rx: 5, ry: 3 })];
        var disc = [];
        [1, 2, 3].forEach(function (r) { disc = disc.concat(ring(g, cx, cy, 6 * r, r * 11, C.yellow, { off: r * 0.3 })); });
        var rays = [];
        for (var i = 0; i < 8; i++) {
          var a = (Math.PI * 2 * i) / 8, x = cx + Math.cos(a) * 46, y = cy + Math.sin(a) * 46;
          var p = el('path', { d: 'M-6 6 L0 -9 L6 6 Z', fill: C.orange, stroke: shade(C.orange, -0.3), 'stroke-width': 1.5, 'stroke-linejoin': 'round' });
          var pos = el('g', { transform: 'translate(' + x.toFixed(1) + ' ' + y.toFixed(1) + ') rotate(' + (a * 180 / Math.PI + 90).toFixed(1) + ')' }, g);
          var s = el('g', { 'class': 'stitch' }, pos); s.appendChild(p); rays.push(s);
        }
        var face = [];
        var eyeL = el('g', { 'class': 'stitch' }, g), eyeR = el('g', { 'class': 'stitch' }, g);
        el('circle', { cx: cx - 10, cy: cy - 4, r: 3.2, fill: C.ink }, eyeL); el('circle', { cx: cx + 10, cy: cy - 4, r: 3.2, fill: C.ink }, eyeR);
        var smile = el('g', { 'class': 'stitch' }, g); el('path', { d: 'M' + (cx - 9) + ' ' + (cy + 7) + ' Q' + cx + ' ' + (cy + 15) + ' ' + (cx + 9) + ' ' + (cy + 7), fill: 'none', stroke: C.ink, 'stroke-width': 2.4, 'stroke-linecap': 'round' }, smile);
        face = [eyeL, eyeR, smile];
        var legL = pathEl(g, 'M' + (cx - 14) + ' ' + (cy + 52) + ' q-6 22 4 26 q10 3 8 -8', C.orange, 4.5);
        var legR = pathEl(g, 'M' + (cx + 14) + ' ' + (cy + 52) + ' q6 22 -4 26 q-10 3 -8 -8', C.orange, 4.5);
        return [
          { line: 0, run: function (d) { reveal(core, 100, d); } },
          { line: 1, run: function (d) { reveal(disc, 28, d); } },
          { line: 2, run: function (d) { reveal(rays, 90, d); } },
          { line: 3, run: function (d) { setTimeout(d, 250); } },
          { line: 4, run: function (d) { reveal(face, 220, d); } },
          { line: 5, run: function (d) { drawPath(legL); drawPath(legR, d); } }
        ];
      }
    },
    shell: {
      lines: ['base = chain(25)', 'for row in range(6):', '    color = purple if even else green', '    (skip 2, 5 dc, skip 2, sc) × 5', '    turn()'],
      build: function (g) {
        var base = [], rows = [];
        for (var i = 0; i < 24; i++) base.push(stitch(g, 24 + i * 6.8, 128, C.cream, { rx: 3.4, ry: 2.4 }));
        for (var r = 0; r < 6; r++) {
          var col = r % 2 === 0 ? C.purple : C.green, row = [];
          for (var j = 0; j < 5; j++) {
            var x0 = 24 + j * 33, y0 = 118 - r * 17;
            var s = el('g', { 'class': 'stitch' }, g);
            el('path', { d: 'M' + x0 + ' ' + y0 + ' q16.5 -26 33 0', fill: 'none', stroke: col, 'stroke-width': 7, 'stroke-linecap': 'round' }, s);
            el('path', { d: 'M' + (x0 + 6) + ' ' + (y0 - 3) + ' q10.5 -13 21 0', fill: 'none', stroke: shade(col, 0.28), 'stroke-width': 2, 'stroke-linecap': 'round' }, s);
            row.push(s);
          }
          rows.push(row);
        }
        function rowRun(k) { return function (d) { reveal(rows[k], 70, d); }; }
        return [
          { line: 0, run: function (d) { reveal(base, 18, d); } },
          { line: 1, run: function (d) { setTimeout(d, 250); } },
          { line: 2, run: function (d) { setTimeout(d, 250); } },
          { line: 3, run: function (d) { var flat = [].concat.apply([], rows); reveal(flat, 60, d); } },
          { line: 4, run: function (d) { setTimeout(d, 400); } }
        ];
      }
    },
    heart: {
      lines: ['heart = magic_ring()', 'color = purple', 'rounds 1-4: inc  # up to 24', 'color = yellow', 'rounds 5-7: dec  # taper to the tip', 'stuff(); close()', 'loop = chain(12)'],
      build: function (g) {
        var cx = 100, cy = 62, top = [], bottom = [], gap = 10.5;
        for (var y = 14; y <= 116; y += gap * 0.9) {
          for (var x = 30; x <= 170; x += gap) {
            var X = (x - cx) / 52, Y = -(y - cy - 6) / 52;
            var v = Math.pow(X * X + Y * Y - 1, 3) - X * X * Y * Y * Y;
            if (v <= 0) {
              var isTop = y < 62;
              var s = stitch(g, x + ((Math.round(y / gap) % 2) ? gap / 2 : 0), y, isTop ? C.purple : C.yellow, { rx: 5.5, ry: 3.6 });
              (isTop ? top : bottom).push(s);
            }
          }
        }
        var core = [stitch(g, cx, 40, C.purple, { rx: 5, ry: 3 })];
        var loop = pathEl(g, 'M' + cx + ' 20 C 80 -4, 120 -4, ' + cx + ' 20', C.yellow, 4.5);
        var heartG = g;
        return [
          { line: 0, run: function (d) { reveal(core, 100, d); } },
          { line: 1, run: function (d) { setTimeout(d, 250); } },
          { line: 2, run: function (d) { reveal(top, 22, d); } },
          { line: 3, run: function (d) { setTimeout(d, 250); } },
          { line: 4, run: function (d) { reveal(bottom, 22, d); } },
          { line: 5, run: function (d) { heartG.classList.add('pulse'); setTimeout(function () { heartG.classList.remove('pulse'); d(); }, 700); } },
          { line: 6, run: function (d) { drawPath(loop, d); } }
        ];
      }
    },
    hat: {
      lines: ['crown = magic_ring()', 'rounds 1-6: inc  # 6 → 36', 'for panel in [green, mustard, cream]:', '    (cluster, skip 1) × 12', 'brim = rounds(2, sc)'],
      build: function (g) {
        var cx = 100, cy = 68, crown = [], panels = [], brim = [];
        var core = [stitch(g, cx, cy, '#c9bb94', { rx: 4, ry: 2.6 })];
        for (var r = 1; r <= 6; r++) crown = crown.concat(ring(g, cx, cy, 6 * r, r * 7.4, '#c9bb94', { off: r * 0.2, rx: 4.6, ry: 3 }));
        var cols = [C.dgreen, C.gold, '#efe3c4'];
        for (var k = 0; k < 3; k++) {
          var panel = [];
          for (var i = 0; i < 12; i++) {
            var a = (2 * Math.PI * (k * 12 + i)) / 36 - Math.PI / 2;
            panel.push(stitch(g, cx + Math.cos(a) * 53, cy + Math.sin(a) * 53, cols[k], { rx: 6.2, ry: 4, rot: a * 180 / Math.PI + 90 }));
          }
          panels.push(panel);
        }
        for (var m = 0; m < 44; m++) { var b = (2 * Math.PI * m) / 44 - Math.PI / 2; brim.push(stitch(g, cx + Math.cos(b) * 63, cy + Math.sin(b) * 63, C.dgreen, { rx: 5, ry: 3, rot: b * 180 / Math.PI + 90 })); }
        return [
          { line: 0, run: function (d) { reveal(core, 100, d); } },
          { line: 1, run: function (d) { reveal(crown, 14, d); } },
          { line: 2, run: function (d) { setTimeout(d, 300); } },
          { line: 3, run: function (d) { reveal(panels[0], 45, function () { reveal(panels[1], 45, function () { reveal(panels[2], 45, d); }); }); } },
          { line: 4, run: function (d) { reveal(brim, 16, d); } }
        ];
      }
    },
    leaf: {
      lines: ['loop = chain(20)', 'leaf = magic_ring()', 'rounds 1-3: inc  # 18', 'for lobe in range(4):', '    arch = ch(6); skip(3)', 'edge = sc × around'],
      build: function (g) {
        var cx = 100, cy = 82, loop = pathEl(g, 'M' + (cx - 4) + ' 50 C 70 -10, 130 -10, ' + (cx + 4) + ' 50', C.green, 4.5);
        var core = [stitch(g, cx, cy, C.green, { rx: 5, ry: 3 })];
        var disc = []; [1, 2, 3].forEach(function (r) { disc = disc.concat(ring(g, cx, cy, 6 * r, r * 9.5, C.green, { off: r * 0.3, rx: 5, ry: 3.2 })); });
        var lobes = [];
        [45, 135, 225, 315].forEach(function (deg) {
          var a = deg * Math.PI / 180, x = cx + Math.cos(a) * 42, y = cy + Math.sin(a) * 38;
          var s = el('g', { 'class': 'stitch' }, g);
          el('circle', { cx: x, cy: y, r: 13, fill: 'none', stroke: C.green, 'stroke-width': 5 }, s);
          el('circle', { cx: x, cy: y, r: 13, fill: 'none', stroke: shade(C.green, 0.3), 'stroke-width': 1.5, 'stroke-dasharray': '3 5' }, s);
          lobes.push(s);
        });
        var edge = ring(g, cx, cy + 4, 26, 60, C.dgreen, { rx: 4.6, ry: 3 });
        return [
          { line: 0, run: function (d) { drawPath(loop, d); } },
          { line: 1, run: function (d) { reveal(core, 100, d); } },
          { line: 2, run: function (d) { reveal(disc, 28, d); } },
          { line: 3, run: function (d) { setTimeout(d, 200); } },
          { line: 4, run: function (d) { reveal(lobes, 200, d); } },
          { line: 5, run: function (d) { reveal(edge, 30, d); } }
        ];
      }
    },
    puff: {
      lines: ['ring = magic_ring()', 'round 1: sc × 8', 'round 2: (puff, ch 1) × 8', 'round 3: (sc, puff, sc) × 8'],
      build: function (g) {
        var cx = 100, cy = 70, core = [stitch(g, cx, cy, C.yellow, { rx: 4, ry: 2.6 })];
        var r1 = ring(g, cx, cy, 8, 14, C.yellow, { rx: 6, ry: 3.6 });
        var r2 = ring(g, cx, cy, 8, 32, C.yellow, { rx: 7, ry: 12, radial: true, off: 0.2 }); // fat puffs
        r2.forEach(function (s) { s.querySelector('ellipse').setAttribute('fill', '#f0d35a'); });
        var r3 = [];
        for (var i = 0; i < 24; i++) {
          var a = (2 * Math.PI * i) / 24 + 0.1, puff = i % 3 === 1;
          r3.push(stitch(g, cx + Math.cos(a) * 55, cy + Math.sin(a) * 55, puff ? '#f0d35a' : C.yellow, puff ? { rx: 6.5, ry: 11, rot: a * 180 / Math.PI } : { rx: 6, ry: 3.6, rot: a * 180 / Math.PI + 90 }));
        }
        return [
          { line: 0, run: function (d) { reveal(core, 100, d); } },
          { line: 1, run: function (d) { reveal(r1, 60, d); } },
          { line: 2, run: function (d) { reveal(r2, 90, d); } },
          { line: 3, run: function (d) { reveal(r3, 45, d); } }
        ];
      }
    },
    granny: {
      lines: ['flower = magic_ring()  # mustard', 'for petal in range(3):', '    (ch 6, skip 2)  # cream loop', 'corners = sc × 15  # green', 'for row in 1..3: border()'],
      build: function (g) {
        var cx = 100, cy = 78, flower = ring(g, cx, cy, 8, 10, C.gold, { rx: 5.5, ry: 3.5 });
        flower.unshift(stitch(g, cx, cy, C.gold, { rx: 4, ry: 2.6 }));
        var petals = [];
        [-90, 30, 150].forEach(function (deg) {
          var a = deg * Math.PI / 180, x = cx + Math.cos(a) * 30, y = cy + Math.sin(a) * 30;
          var s = el('g', { 'class': 'stitch' }, g);
          el('ellipse', { cx: x, cy: y, rx: 11, ry: 14, transform: 'rotate(' + (deg + 90) + ' ' + x + ' ' + y + ')', fill: 'none', stroke: C.cream, 'stroke-width': 6 }, s);
          el('ellipse', { cx: x, cy: y, rx: 11, ry: 14, transform: 'rotate(' + (deg + 90) + ' ' + x + ' ' + y + ')', fill: 'none', stroke: shade(C.cream, -0.2), 'stroke-width': 1.2, 'stroke-dasharray': '3 4' }, s);
          petals.push(s);
        });
        function border(inset) {
          var out = [], V = [-90, 30, 150].map(function (d) { var a = d * Math.PI / 180, R = 68 - inset; return [cx + Math.cos(a) * R, cy + Math.sin(a) * R]; });
          for (var e = 0; e < 3; e++) {
            var p0 = V[e], p1 = V[(e + 1) % 3], len = Math.hypot(p1[0] - p0[0], p1[1] - p0[1]), n = Math.round(len / 9);
            for (var i = 0; i < n; i++) {
              var t = i / n, x = p0[0] + (p1[0] - p0[0]) * t, y = p0[1] + (p1[1] - p0[1]) * t;
              out.push(stitch(g, x, y, C.dgreen, { rx: 4.8, ry: 3, rot: Math.atan2(p1[1] - p0[1], p1[0] - p0[0]) * 180 / Math.PI }));
            }
          }
          return out;
        }
        var corners = [], b1 = border(0), b2 = border(9);
        return [
          { line: 0, run: function (d) { reveal(flower, 60, d); } },
          { line: 1, run: function (d) { setTimeout(d, 200); } },
          { line: 2, run: function (d) { reveal(petals, 280, d); } },
          { line: 3, run: function (d) { setTimeout(d, 250); } },
          { line: 4, run: function (d) { reveal(b1, 22, function () { reveal(b2, 22, d); }); } }
        ];
      }
    }
  };

  function setupPiece(fig) {
    var key = fig.dataset.pattern, def = PATTERNS[key];
    var pat = fig.querySelector('.pat'), svg = pat.querySelector('svg'), code = pat.querySelector('.code');
    var run = 0, timers = [];
    function reset() {
      run++; timers.forEach(clearTimeout); timers = [];
      svg.innerHTML = '';
      code.innerHTML = '';
      def.lines.forEach(function (t) { var s = document.createElement('span'); s.className = 'cl'; s.textContent = t; s.dataset.t = t; code.appendChild(s); });
    }
    function type(span, text, done) {
      if (reduce) { span.textContent = text; done(); return; }
      var i = 0; span.textContent = '';
      (function tick() { span.textContent = text.slice(0, ++i); if (i < text.length) timers.push(setTimeout(tick, 14)); else done(); })();
    }
    function play() {
      reset();
      var my = run, g = el('g', {}, svg), steps = def.build(g), spans = code.children;
      // lines shown dimmed until reached
      Array.prototype.forEach.call(spans, function (s) { s.textContent = s.dataset.t; });
      var i = 0;
      (function next() {
        if (my !== run || i >= steps.length) {
          if (my === run) Array.prototype.forEach.call(spans, function (s) { s.classList.remove('on'); s.classList.add('done'); });
          return;
        }
        var st = steps[i++];
        Array.prototype.forEach.call(spans, function (s, k) { s.classList.toggle('on', k === st.line); s.classList.toggle('done', k < st.line); });
        st.run(function () { if (my === run) timers.push(setTimeout(next, reduce ? 0 : 120)); });
      })();
    }
    function stop() { reset(); }
    fig.addEventListener('pointerenter', function (e) { if (e.pointerType === 'mouse') { fig.classList.add('playing'); play(); } });
    fig.addEventListener('pointerleave', function (e) { if (e.pointerType === 'mouse') { fig.classList.remove('playing'); stop(); } });
    fig.addEventListener('focus', function () { fig.classList.add('playing'); play(); });
    fig.addEventListener('blur', function () { fig.classList.remove('playing'); stop(); });
    fig.addEventListener('click', function (e) {
      if (e.pointerType === 'mouse' || (e.detail && matchMedia('(hover: hover)').matches)) return;
      var on = fig.classList.toggle('playing');
      if (on) play(); else stop();
    });
    fig.addEventListener('keydown', function (e) { if (e.key === 'Escape') { fig.blur(); } });
    reset();
  }
  var figs = Array.prototype.slice.call(document.querySelectorAll('.piece'));
  figs.forEach(setupPiece);
  onView(figs, function (n) { n.classList.add('in'); });

  /* ---------- wire up ---------- */
  onView([rings], function () { playRings(); });
  document.getElementById('replay').addEventListener('click', playRings);
  buildRings();
  if (reduce) showAll();
  if (profile) {
  buildProfile();
  current = SHAPES.disc.pts; draw(current);
  showCounts(SHAPES.disc.counts);
  document.querySelectorAll('[data-shape]').forEach(function (b) { b.addEventListener('click', function () { morph(b.dataset.shape); }); });
  document.getElementById('shape-rule').innerHTML = SHAPES.disc.rule;
  document.getElementById('shape-status').innerHTML = '<b>' + SHAPES.disc.label + '</b>';
  }
  onView(Array.prototype.slice.call(document.querySelectorAll('.vocab > div')), function (n) { n.classList.add('draw'); });
})();
