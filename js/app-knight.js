/*
 * app-knight.js
 * Tampilan interaktif Knight's Tour: papan pixel art, pemilihan kotak awal,
 * animasi kuda, garis rute, dan daftar langkah.
 */
(function () {
  'use strict';
  var KT = window.KnightTour, S = window.Sprites;
  var $ = function (id) { return document.getElementById(id); };

  var canvas = $('board'), ctx = canvas.getContext('2d');
  var reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  var st = {
    n: 8, start: 0, closed: false,
    path: null, result: null,
    step: 0,          // jumlah kotak yang sudah dikunjungi pada tampilan (0 = belum mulai)
    anim: 1,          // progres animasi langkah terakhir (0..1)
    playing: false, lastT: 0, acc: 0,
    hover: -1,
    geo: null
  };

  // ---------- util koordinat ----------
  function rc(sq) { return [Math.floor(sq / st.n), sq % st.n]; }
  function name(sq) { var p = rc(sq); return String.fromCharCode(97 + p[1]) + (st.n - p[0]); }
  function parseName(txt) {
    var m = /^\s*([a-z])\s*(\d{1,2})\s*$/i.exec(txt || '');
    if (!m) return -1;
    var c = m[1].toLowerCase().charCodeAt(0) - 97, rank = +m[2];
    if (c < 0 || c >= st.n || rank < 1 || rank > st.n) return -1;
    return (st.n - rank) * st.n + c;
  }
  function maxStep() { return st.path ? st.path.length + (st.closed ? 1 : 0) : 0; }
  function theme() { return S.THEMES[$('theme').value] || S.THEMES.green; }
  function speedMs() { return [1100, 800, 600, 450, 330, 240, 160, 100, 55, 20][+$('speed').value - 1]; }

  // ---------- ukuran canvas ----------
  function layout() {
    var avail = Math.min(canvas.parentElement.clientWidth - 4, 640);
    var n = st.n;
    // satuan u = 1 piksel aset; satu kotak = 22u (seperti aset aslinya)
    var u = avail / (22 * n + 10 + 16);
    var g = { u: u, cell: 22 * u, left: 10 * u, top: 11 * u, right: 16 * u, bottom: 31 * u };
    if (theme().sketch) { g.left = g.top = g.right = 6 * u; g.bottom = 6 * u; }
    g.w = g.left + n * g.cell + g.right;
    g.h = g.top + n * g.cell + g.bottom;
    var dpr = window.devicePixelRatio || 1;
    canvas.width = Math.round(g.w * dpr); canvas.height = Math.round(g.h * dpr);
    canvas.style.aspectRatio = g.w + ' / ' + g.h;
    g.dpr = dpr;
    st.geo = g;
  }
  function center(sq) {
    var g = st.geo, p = rc(sq);
    return [g.left + (p[1] + 0.5) * g.cell, g.top + (p[0] + 0.5) * g.cell];
  }

  // ---------- menggambar ----------
  function tile(spriteName, color, x, y, w, h, tileW) {
    var spr = S.tinted(spriteName, color);
    for (var tx = x; tx < x + w - 0.01; tx += tileW) {
      var dw = Math.min(tileW, x + w - tx);
      ctx.drawImage(spr, 0, 0, spr.width * dw / tileW, spr.height, tx, y, dw, h);
    }
  }

  function draw() {
    var g = st.geo, th = theme(), n = st.n, cell = g.cell, u = g.u;
    ctx.setTransform(g.dpr, 0, 0, g.dpr, 0, 0);
    ctx.imageSmoothingEnabled = false;
    ctx.fillStyle = th.frame; ctx.fillRect(0, 0, g.w, g.h);
    var deco = th.frame === th.paper ? th.ink : th.paper;
    var ready = S.isReady();

    // bingkai pixel (pola titik dan label petak dari aset)
    if (!th.sketch && ready) {
      tile('hatch_top', deco, g.left - 2 * u, g.top - 9 * u, n * cell + 4 * u, 9 * u, 4 * u);
      tile('hatch_bottom', deco, g.left - 2 * u, g.top + n * cell, n * cell + 4 * u, 17 * u, 4 * u);
      ctx.fillStyle = deco;
      ctx.fillRect(g.left - 2 * u, g.top - 2 * u, n * cell + 4 * u, n * cell + 4 * u);
    }
    // kotak papan
    for (var r = 0; r < n; r++) for (var c = 0; c < n; c++) {
      ctx.fillStyle = (r + c) % 2 === 0 ? th.paper : th.ink;
      ctx.fillRect(g.left + c * cell, g.top + r * cell, cell, cell);
    }
    if (th.sketch) {
      ctx.strokeStyle = th.grid; ctx.lineWidth = 1;
      for (var k = 0; k <= n; k++) {
        ctx.beginPath(); ctx.moveTo(g.left + k * cell, g.top); ctx.lineTo(g.left + k * cell, g.top + n * cell); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(g.left, g.top + k * cell); ctx.lineTo(g.left + n * cell, g.top + k * cell); ctx.stroke();
      }
    }
    // label kolom (a, b, ...) dan baris (1, 2, ...)
    if (!th.sketch) {
      for (var i = 0; i < n; i++) {
        if (ready && n <= 8) {
          ctx.drawImage(S.tinted('file_' + 'ABCDEFGH'[i], deco), g.left + i * cell, g.top + n * cell + 18 * u, cell, 12 * u);
          var rk = S.tinted('rank_' + (n - i), deco);
          ctx.drawImage(rk, g.left + n * cell + 3 * u, g.top + i * cell, 12 * u, cell);
        } else {
          ctx.fillStyle = deco; ctx.font = Math.round(9 * u) + 'px Silkscreen, monospace';
          ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
          ctx.fillText(String.fromCharCode(65 + i), g.left + (i + 0.5) * cell, g.top + n * cell + 24 * u);
          ctx.fillText(String(n - i), g.left + n * cell + 9 * u, g.top + (i + 0.5) * cell);
        }
      }
    }

    var path = st.path, shown = Math.min(st.step, path ? path.length : 0);
    var mark = $('mark').value;

    // tanda di kotak yang sudah dikunjungi
    if (path && mark !== 'none') {
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      for (var s = 0; s < shown; s++) {
        var sq = path[s], p = rc(sq), ctr = center(sq);
        var dark = (p[0] + p[1]) % 2 === 1;
        var col = th.sketch ? '#9a9a9a' : (dark ? th.paper : th.ink);
        if (s === shown - 1 && st.anim < 1) continue;
        if (mark === 'num') {
          ctx.fillStyle = col;
          ctx.font = Math.round(cell * (s + 1 >= 100 ? 0.26 : 0.32)) + 'px Silkscreen, monospace';
          ctx.fillText(String(s + 1), ctr[0], ctr[1] + cell * 0.02);
        } else {
          ctx.strokeStyle = col; ctx.lineWidth = Math.max(1.5, cell * 0.06);
          var d = cell * 0.18;
          ctx.beginPath(); ctx.moveTo(ctr[0] - d, ctr[1] - d); ctx.lineTo(ctr[0] + d, ctr[1] + d);
          ctx.moveTo(ctr[0] + d, ctr[1] - d); ctx.lineTo(ctr[0] - d, ctr[1] + d); ctx.stroke();
        }
      }
    }

    // posisi kuda sekarang (dengan interpolasi animasi)
    var kpos, from = -1, to = st.start;
    if (path && st.step > 0) {
      if (st.step > path.length) { from = path[path.length - 1]; to = path[0]; }
      else { to = path[st.step - 1]; from = st.step > 1 ? path[st.step - 2] : -1; }
    }
    var a = st.anim, cTo = center(to);
    if (from >= 0 && a < 1) {
      var cFrom = center(from), e = a < 0.5 ? 2 * a * a : 1 - Math.pow(-2 * a + 2, 2) / 2;
      kpos = [cFrom[0] + (cTo[0] - cFrom[0]) * e, cFrom[1] + (cTo[1] - cFrom[1]) * e, Math.sin(Math.PI * a)];
    } else kpos = [cTo[0], cTo[1], 0];

    // garis rute
    if (path && $('showLines').checked && st.step > 0) {
      ctx.strokeStyle = th.route; ctx.fillStyle = th.route;
      ctx.lineWidth = Math.max(2, cell * 0.075); ctx.lineJoin = 'round'; ctx.lineCap = 'round';
      ctx.beginPath();
      var c0 = center(path[0]); ctx.moveTo(c0[0], c0[1]);
      var upto = Math.min(st.step, path.length);
      for (var q = 1; q < upto; q++) {
        if (q === upto - 1 && st.anim < 1 && st.step <= path.length) break;
        var cq = center(path[q]); ctx.lineTo(cq[0], cq[1]);
      }
      if (st.anim < 1 && st.step > 1) ctx.lineTo(kpos[0], kpos[1]);
      if (st.step > path.length) { // garis penutup closed tour
        ctx.stroke(); ctx.setLineDash([cell * 0.15, cell * 0.12]); ctx.beginPath();
        var cl = center(path[path.length - 1]); ctx.moveTo(cl[0], cl[1]); ctx.lineTo(kpos[0], kpos[1]);
      }
      ctx.stroke(); ctx.setLineDash([]);
      // titik awal seperti gambar soal
      ctx.beginPath(); ctx.arc(c0[0], c0[1], Math.max(3, cell * 0.11), 0, Math.PI * 2); ctx.fill();
      // panah di ujung rute bila sudah selesai
      if (st.step >= path.length && st.anim >= 1) {
        var endA = st.step > path.length ? path[path.length - 1] : path[path.length - 2];
        var endB = st.step > path.length ? path[0] : path[path.length - 1];
        arrow(center(endA), center(endB), cell);
      }
    }

    // kemungkinan langkah berikutnya
    if ($('showMoves').checked && st.anim >= 1) {
      var visited = {};
      if (path) for (var v = 0; v < Math.min(st.step, path.length); v++) visited[path[v]] = 1;
      var nb = KT.buildNeighbors(n)[to];
      ctx.fillStyle = th.route; ctx.globalAlpha = 0.8;
      nb.forEach(function (sqn) {
        if (visited[sqn]) return;
        var cc = center(sqn); ctx.beginPath(); ctx.arc(cc[0], cc[1], cell * 0.12, 0, Math.PI * 2); ctx.fill();
      });
      ctx.globalAlpha = 1;
    }

    // sorotan kotak (hover / pilihan awal)
    if (!path && st.hover >= 0) outline(st.hover, th.route, 0.5);
    if (!path || st.step === 0) outline(st.start, th.route, 1);

    // kuda
    var size = cell * 0.92 * (1 + 0.18 * kpos[2]);
    var kFill = th.sketch ? '#ffffff' : (th === S.THEMES.pink ? '#fcf4e1' : th.paper);
    var kLine = th.sketch ? '#111111' : (th === S.THEMES.mono ? '#111111' : th.ink);
    if (kpos[2] > 0) { // bayangan saat melompat
      ctx.fillStyle = 'rgba(0,0,0,.25)';
      ctx.beginPath(); ctx.ellipse(kpos[0], kpos[1] + cell * 0.36, cell * 0.3 * (1 - 0.3 * kpos[2]), cell * 0.08, 0, 0, Math.PI * 2); ctx.fill();
    }
    S.drawKnight(ctx, kpos[0] - size / 2, kpos[1] - size / 2 - cell * 0.25 * kpos[2], size, kFill, kLine);
  }

  function outline(sq, color, alpha) {
    var g = st.geo, p = rc(sq);
    ctx.globalAlpha = alpha; ctx.strokeStyle = color; ctx.lineWidth = Math.max(2, g.cell * 0.08);
    var inset = ctx.lineWidth / 2;
    ctx.strokeRect(g.left + p[1] * g.cell + inset, g.top + p[0] * g.cell + inset, g.cell - 2 * inset, g.cell - 2 * inset);
    ctx.globalAlpha = 1;
  }

  function arrow(a, b, cell) {
    var ang = Math.atan2(b[1] - a[1], b[0] - a[0]), L = cell * 0.32;
    ctx.beginPath();
    ctx.moveTo(b[0], b[1]);
    ctx.lineTo(b[0] - L * Math.cos(ang - 0.45), b[1] - L * Math.sin(ang - 0.45));
    ctx.lineTo(b[0] - L * Math.cos(ang + 0.45), b[1] - L * Math.sin(ang + 0.45));
    ctx.closePath(); ctx.fill();
  }

  // ---------- teks samping ----------
  function updateTexts() {
    var path = st.path, ms = maxStep();
    $('stepOut').textContent = st.step + ' / ' + ms;
    $('scrub').max = ms; $('scrub').value = st.step;
    $('play').textContent = st.playing ? 'Jeda' : (path && st.step >= ms ? 'Ulangi' : 'Putar');
    ['first', 'prev', 'next', 'last', 'play', 'scrub', 'copyMoves'].forEach(function (id) { $(id).disabled = !path; });
    $('startSq').value = name(st.start);

    var ro = $('readout');
    if (!path) {
      ro.textContent = st.result && !st.result.ok ? st.result.message : 'Kuda di ' + name(st.start) + '. Klik kotak lain untuk memindahkan, lalu tekan Cari rute.';
    } else if (st.step === 0) ro.textContent = 'Siap. Tekan Putar.';
    else if (st.step > path.length) ro.textContent = 'Langkah ' + st.step + ': kembali ke ' + name(path[0]) + '. Closed tour selesai.';
    else {
      var t = 'Langkah ' + st.step + ' dari ' + path.length + ': kuda di ' + name(path[st.step - 1]);
      if (st.step === path.length) t += st.closed ? '. Langkah terakhir menyerang kotak awal.' : '. Semua kotak sudah dikunjungi.';
      ro.textContent = t;
    }

    // statistik hasil
    var r = st.result, dl = $('stats');
    if (!r) { dl.innerHTML = ''; return; }
    var rows = [['Status', r.ok ? 'Rute ditemukan' : 'Tidak ada rute']];
    if (r.ok) {
      var lastSq = r.path[r.path.length - 1];
      var valid = KT.validate(st.n, r.path, st.closed);
      rows.push(['Metode', r.method], ['Percobaan', String(r.attempts) + (r.backtracks ? ', backtrack ' + r.backtracks : '')],
        ['Waktu', r.timeMs + ' ms'], ['Awal, akhir', name(r.path[0]) + ', ' + name(lastSq)],
        ['Akhir menyerang awal', KT.isKnightMove(st.n, lastSq, r.path[0]) ? 'Ya' : 'Tidak'],
        ['Validasi', valid ? '✓ ' + r.path.length + ' kotak, masing-masing sekali' : '✗ tidak valid']);
    } else rows.push(['Alasan', r.message]);
    dl.innerHTML = rows.map(function (x, i) {
      var cls = i === 0 ? (r.ok ? ' class="ok"' : ' class="bad"') : '';
      return '<dt>' + x[0] + '</dt><dd' + cls + '>' + esc(x[1]) + '</dd>';
    }).join('');
  }
  function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; }); }

  function renderMoveList() {
    var ol = $('moveList');
    if (!st.path) { ol.innerHTML = ''; return; }
    var items = st.path.map(function (sq, i) { return '<li data-s="' + (i + 1) + '"><b>' + (i + 1) + '.</b>' + name(sq) + '</li>'; });
    if (st.closed) items.push('<li data-s="' + (st.path.length + 1) + '"><b>↺</b>' + name(st.path[0]) + '</li>');
    ol.innerHTML = items.join('');
    markMoveList();
  }
  function markMoveList() {
    var lis = $('moveList').children;
    for (var i = 0; i < lis.length; i++) {
      var s = i + 1;
      lis[i].className = s === st.step ? 'cur' : s < st.step ? 'done' : 'future';
    }
    var cur = $('moveList').querySelector('.cur');
    var ol = $('moveList');
    if (cur && st.playing) ol.scrollTop = cur.offsetTop - ol.offsetTop - ol.clientHeight / 2;
  }

  function refresh() { draw(); updateTexts(); markMoveList(); }

  // ---------- aksi ----------
  function setStart(sq) {
    stop(); st.start = sq; st.path = null; st.result = null; st.step = 0; st.anim = 1;
    renderMoveList(); refresh();
  }
  function setStep(s, animate) {
    var ms = maxStep();
    s = Math.max(0, Math.min(ms, s));
    st.anim = animate && !reduceMotion && s === st.step + 1 && s > 1 ? 0 : 1;
    st.step = s; refresh();
  }
  function solve() {
    stop();
    st.closed = document.querySelector('input[name=tour]:checked').value === 'closed';
    var r = KT.solve({ n: st.n, start: st.start, closed: st.closed });
    st.result = r; st.path = r.ok ? r.path : null; st.step = r.ok ? 1 : 0; st.anim = 1;
    renderMoveList(); refresh();
    if (r.ok) play();
  }
  function play() {
    if (!st.path) return;
    if (st.step >= maxStep()) st.step = 1;
    st.playing = true; st.lastT = 0; st.acc = 0;
    requestAnimationFrame(tick); updateTexts();
  }
  function stop() { st.playing = false; st.anim = 1; if (st.path) updateTexts(); }
  function tick(t) {
    if (!st.playing) return;
    var dt = st.lastT ? t - st.lastT : 0; st.lastT = t;
    var dur = speedMs();
    if (st.anim < 1) {
      st.anim = Math.min(1, st.anim + dt / (dur * 0.8));
      draw();
    } else {
      st.acc += dt;
      if (st.acc >= dur * 0.2) {
        st.acc = 0;
        if (st.step >= maxStep()) { stop(); draw(); return; }
        setStep(st.step + 1, dur > 60);
      }
    }
    requestAnimationFrame(tick);
  }

  function hitSquare(ev) {
    var rect = canvas.getBoundingClientRect(), g = st.geo;
    var x = (ev.clientX - rect.left) * g.w / rect.width - g.left;
    var y = (ev.clientY - rect.top) * g.h / rect.height - g.top;
    var c = Math.floor(x / g.cell), r = Math.floor(y / g.cell);
    if (c < 0 || r < 0 || c >= st.n || r >= st.n) return -1;
    return r * st.n + c;
  }

  // ---------- event ----------
  canvas.addEventListener('click', function (ev) {
    var sq = hitSquare(ev);
    if (sq < 0) return;
    if (st.path && st.step > 0) {
      // kalau rute sudah ada, klik kotak = loncat ke langkah saat kuda di kotak itu
      var i = st.path.indexOf(sq);
      if (!ev.shiftKey) { stop(); setStep(i + 1); return; }
    }
    setStart(sq);
  });
  canvas.addEventListener('dblclick', function (ev) { var sq = hitSquare(ev); if (sq >= 0) setStart(sq); });
  canvas.addEventListener('mousemove', function (ev) {
    var sq = hitSquare(ev);
    if (sq !== st.hover) { st.hover = sq; if (!st.path) draw(); }
  });
  canvas.addEventListener('mouseleave', function () { st.hover = -1; if (!st.path) draw(); });

  $('solve').addEventListener('click', solve);
  $('randStart').addEventListener('click', function () { setStart(Math.floor(Math.random() * st.n * st.n)); });
  $('startSq').addEventListener('change', function () {
    var sq = parseName(this.value);
    if (sq >= 0) setStart(sq); else this.value = name(st.start);
  });
  $('size').addEventListener('change', function () {
    st.n = +this.value; layout(); setStart(0);
    updateHint();
  });
  document.querySelectorAll('input[name=tour]').forEach(function (r) {
    r.addEventListener('change', function () { updateHint(); setStart(st.start); });
  });
  function updateHint() {
    var closed = document.querySelector('input[name=tour]:checked').value === 'closed';
    var h = closed ? 'Closed: kotak terakhir harus bisa menyerang kotak awal, jadi rute membentuk siklus.' : 'Open: berakhir di kotak mana saja.';
    if (closed && !KT.closedTourPossible(st.n)) h += ' Tidak mungkin pada ' + st.n + 'x' + st.n + '.';
    if (!closed && st.n % 2 === 1) h += ' Pada papan ganjil, mulai dari kotak berwarna sama dengan pojok.';
    $('tourHint').textContent = h;
  }
  $('play').addEventListener('click', function () { if (st.playing) stop(); else play(); });
  $('first').addEventListener('click', function () { stop(); setStep(1); });
  $('last').addEventListener('click', function () { stop(); setStep(maxStep()); });
  $('prev').addEventListener('click', function () { stop(); setStep(st.step - 1); });
  $('next').addEventListener('click', function () { stop(); setStep(st.step + 1, true); animateOnce(); });
  $('scrub').addEventListener('input', function () { stop(); setStep(+this.value); });
  $('speed').addEventListener('input', function () { $('speedOut').textContent = this.value; });
  ['mark', 'showLines', 'showMoves'].forEach(function (id) { $(id).addEventListener('change', draw); });
  $('theme').addEventListener('change', function () { layout(); draw(); });
  $('moveList').addEventListener('click', function (ev) {
    var li = ev.target.closest('li'); if (li) { stop(); setStep(+li.dataset.s); }
  });
  $('copyMoves').addEventListener('click', function () {
    if (!st.path) return;
    var txt = (st.closed ? 'Closed' : 'Open') + ' tour ' + st.n + 'x' + st.n + ' dari ' + name(st.start) + ':\n' +
      st.path.map(function (sq, i) { return (i + 1) + '. ' + name(sq); }).join('\n') + (st.closed ? '\nkembali ke ' + name(st.path[0]) : '');
    var b = this;
    navigator.clipboard.writeText(txt).then(function () { b.textContent = 'Tersalin'; setTimeout(function () { b.textContent = 'Salin'; }, 1500); },
      function () { b.textContent = 'Gagal menyalin'; });
  });
  // tombol keyboard: panah kiri/kanan, spasi
  document.addEventListener('keydown', function (ev) {
    if ($('view-knight').hidden || /INPUT|SELECT|TEXTAREA/.test(ev.target.tagName) && ev.target.type !== 'range' && ev.target.type !== 'radio' && ev.target.type !== 'checkbox') return;
    if (!st.path) return;
    if (ev.key === 'ArrowRight') { stop(); setStep(st.step + 1, true); animateOnce(); ev.preventDefault(); }
    else if (ev.key === 'ArrowLeft') { stop(); setStep(st.step - 1); ev.preventDefault(); }
    else if (ev.key === ' ' && ev.target.tagName !== 'BUTTON') { if (st.playing) stop(); else play(); ev.preventDefault(); }
  });
  // animasi satu langkah ketika maju manual
  function animateOnce() {
    if (st.anim >= 1) return;
    var last = 0;
    (function f(t) {
      var dt = last ? t - last : 0; last = t;
      st.anim = Math.min(1, st.anim + dt / Math.max(120, speedMs() * 0.8));
      draw(); if (st.anim < 1 && !st.playing) requestAnimationFrame(f);
    })(0);
  }

  var ro = new ResizeObserver(function () { layout(); draw(); });
  ro.observe(canvas.parentElement);

  // logo di header
  S.onReady(function () {
    var lg = $('logo').getContext('2d');
    S.drawKnight(lg, 0, 0, 22, '#fcf4e1', '#030b1e');
    layout(); refresh();
  });
  if (document.fonts) document.fonts.ready.then(function () { draw(); });

  layout(); updateHint(); refresh();
  window.KnightApp = { redraw: function () { layout(); draw(); } };
})();
