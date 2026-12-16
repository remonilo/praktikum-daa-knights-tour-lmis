/*
 * app-lmis.js
 * Tampilan interaktif LMIS: input barisan, hasil, grafik batang,
 * tabel DP / tabel tails langkah demi langkah, dan daftar semua LMIS.
 */
(function () {
  'use strict';
  var M = window.LMIS;
  var $ = function (id) { return document.getElementById(id); };
  var MAX_STEPS = 60;      // tabel langkah hanya untuk barisan pendek
  var MAX_DP = 20000;      // di atas ini O(n^2) terlalu lambat untuk browser

  var st = { arr: [], numeric: true, opts: {}, algo: 'dp', dp: null, bs: null, step: -1, timer: null };

  function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; }); }
  function fmt(v) { return esc(typeof v === 'number' ? +v.toPrecision(12) : v); }
  function radio(nm) { return document.querySelector('input[name=' + nm + ']:checked').value; }
  function sym() { var s = st.opts.strict ? '<' : '≤'; return st.opts.decreasing ? (st.opts.strict ? '>' : '≥') : s; }

  function run() {
    stopPlay();
    var parsed = M.parseSequence($('seq').value);
    st.arr = parsed.values; st.numeric = parsed.numeric;
    st.opts = { strict: radio('strict') === '1', decreasing: radio('dir') === 'dec' };
    st.algo = radio('algo');
    try { localStorage.setItem('lmis-seq', $('seq').value); } catch (e) {}
    var n = st.arr.length, note = '';
    if (st.algo === 'dp' && n > MAX_DP) { st.algo = 'bs'; note = 'Barisan lebih dari ' + MAX_DP + ' elemen, jadi dipakai metode O(n log n).'; }

    var t0 = performance.now();
    st.bs = M.solveBinary(st.arr, st.opts);
    var tBs = performance.now() - t0;
    st.dp = null; var tDp = 0;
    if (n <= MAX_DP) { t0 = performance.now(); st.dp = M.solveDP(st.arr, st.opts); tDp = performance.now() - t0; }
    var main = st.algo === 'dp' ? st.dp : st.bs;
    st.main = main;

    // kartu jawaban
    var word = st.opts.decreasing ? 'turun' : 'naik';
    var h = '';
    if (!n) h = '<div class="big">Barisan masih kosong</div><div>Ketik angka, tekan Contoh, atau buat barisan acak.</div>';
    else {
      var shown = main.values.length > 40 ? main.values.slice(0, 40).map(fmt).join(', ') + ', …' : main.values.map(fmt).join(', ');
      h += '<div>Subbarisan ' + word + ' terpanjang (' + (st.opts.strict ? 'tegas ' + sym() : 'tidak tegas ' + sym()) + ')</div>';
      h += '<div class="big">' + shown + '</div>';
      h += '<div class="meta"><span>Panjang <b>' + main.length + '</b></span><span>n <b>' + n + '</b></span>';
      h += '<span>Posisi <b>' + (main.indices.length > 15 ? main.indices.slice(0, 15).map(function (i) { return i + 1; }).join(',') + ',…' : main.indices.map(function (i) { return i + 1; }).join(',')) + '</b></span>';
      if (st.dp) h += '<span>Banyak LMIS berbeda <b>' + (st.dp.count > 1e15 ? '> 10^15' : st.dp.count) + '</b></span>';
      h += '<span>Perbandingan <b>' + main.comparisons.toLocaleString('id-ID') + '</b></span>';
      h += '<span>Waktu DP <b>' + (st.dp ? tDp.toFixed(2) + ' ms' : '-') + '</b></span><span>Waktu binary <b>' + tBs.toFixed(2) + ' ms</b></span></div>';
      if (st.dp && st.dp.length !== st.bs.length) h += '<div class="warn">Peringatan: hasil kedua metode berbeda.</div>';
      if (st.dp && st.dp.indices.join() !== st.bs.indices.join()) h += '<div>Metode lain bisa memilih subbarisan berbeda dengan panjang sama, keduanya benar.</div>';
      if (!st.numeric) h += '<div>Input berisi teks, jadi dibandingkan secara alfabetis.</div>';
      if (note) h += '<div class="warn">' + note + '</div>';
      h += '<button id="lmCopy" class="small">Salin hasil</button>';
    }
    $('lmAnswer').innerHTML = h;
    var cp = $('lmCopy');
    if (cp) cp.addEventListener('click', function () {
      var txt = 'Barisan: ' + st.arr.join(' ') + '\nLMIS (' + word + ', ' + (st.opts.strict ? 'tegas' : 'tidak tegas') + '): ' +
        main.values.join(' ') + '\nPanjang: ' + main.length + '\nPosisi: ' + main.indices.map(function (i) { return i + 1; }).join(' ');
      navigator.clipboard.writeText(txt).then(function () { cp.textContent = 'Tersalin'; }, function () { cp.textContent = 'Gagal menyalin'; });
    });

    // semua LMIS
    var box = $('lmAllsBox');
    if (st.dp && n <= 2000 && n) {
      var alls = M.allSolutions(st.arr, st.opts, 50);
      $('lmAllsSum').textContent = 'Semua LMIS (' + (st.dp.count > alls.length ? alls.length + ' pertama dari ' + st.dp.count : st.dp.count) + ')';
      $('lmAlls').innerHTML = alls.map(function (ix) { return '<li>' + ix.map(function (i) { return fmt(st.arr[i]); }).join(', ') + '</li>'; }).join('');
      box.hidden = false;
    } else box.hidden = true;

    st.step = n && n <= MAX_STEPS ? n - 1 : -1;
    renderSteps();
  }

  // ---------- grafik batang ----------
  function renderBars(highlight, cur, cmpSet) {
    var a = st.arr, n = a.length, el = $('lmBars');
    if (!n) { el.innerHTML = ''; return; }
    if (n > 600) { el.innerHTML = '<p class="hint" style="align-self:center">Grafik disembunyikan untuk barisan lebih dari 600 elemen.</p>'; return; }
    var vals = a, lo, hi;
    if (!st.numeric) { // teks: tinggi menurut peringkat alfabet
      var sorted = a.slice().sort(); vals = a.map(function (v) { return sorted.indexOf(v) + 1; });
    }
    lo = Math.min.apply(null, vals); hi = Math.max.apply(null, vals);
    var base = lo > 0 ? 0 : lo, span = (hi - base) || 1;
    var hl = {}; (highlight || []).forEach(function (i) { hl[i] = 1; });
    el.className = 'bars' + (n > 60 ? ' dense' : '');
    el.innerHTML = a.map(function (v, i) {
      var pct = 8 + 82 * (vals[i] - base) / span;
      var cls = 'b' + (hl[i] ? ' in' : '') + (i === cur ? ' cur' : '') + (cmpSet && cmpSet[i] ? ' cmp' : '');
      return '<div class="' + cls + '" title="a[' + (i + 1) + '] = ' + fmt(v) + '"><span class="v">' + fmt(v) + '</span><div class="col" style="height:' + pct.toFixed(1) + '%"></div><span class="i">' + (i + 1) + '</span></div>';
    }).join('');
  }

  // ---------- langkah demi langkah ----------
  function renderSteps() {
    var n = st.arr.length, main = st.main;
    var tbl = $('lmTable'), ex = $('lmExplain');
    var useDP = st.algo === 'dp';
    $('stepTitle').textContent = useDP ? 'Tabel DP: L[i] dan P[i]' : 'Tabel tails (binary search)';
    ['lmPrev', 'lmNext', 'lmPlay', 'lmAll'].forEach(function (id) { $(id).disabled = !(n && n <= MAX_STEPS); });
    if (!n) { tbl.innerHTML = ''; ex.textContent = ''; renderBars([], -1); return; }
    if (n > MAX_STEPS) {
      tbl.innerHTML = '';
      ex.textContent = 'Tabel langkah ditampilkan untuk barisan sampai ' + MAX_STEPS + ' elemen. Hasil di atas tetap dihitung untuk seluruh ' + n + ' elemen.';
      renderBars(main.indices, -1); return;
    }
    var k = st.step, done = k >= n - 1;
    if (useDP) renderDP(k, done); else renderBS(k, done);
    $('lmPlay').textContent = st.timer ? 'Jeda' : 'Putar';
  }

  function renderDP(k, done) {
    var a = st.arr, n = a.length, dp = st.dp, s = dp.steps[k];
    var cmp = {}, chosenTrail = {};
    s.checks.forEach(function (c) { if (c.can) cmp[c.j] = 1; });
    // jejak subbarisan terbaik yang berakhir di i = k
    for (var t = k; t !== -1; t = dp.P[t]) chosenTrail[t] = 1;
    var finalSet = {}; if (done) dp.indices.forEach(function (i) { finalSet[i] = 1; });
    function cell(i, content) {
      var cls = i > k ? 'dim' : (done ? (finalSet[i] ? 'in' : '') : (i === k ? 'cur' : (cmp[i] ? 'cmp' : '')));
      if (!done && chosenTrail[i] && i < k) cls += ' in';
      return '<td class="' + cls + '">' + content + '</td>';
    }
    var head = '<tr><th>i</th>' + a.map(function (_, i) { return cell(i, i + 1); }).join('') + '</tr>';
    var rowA = '<tr><th>a[i]</th>' + a.map(function (v, i) { return cell(i, fmt(v)); }).join('') + '</tr>';
    var rowL = '<tr><th>L[i]</th>' + a.map(function (_, i) { return cell(i, i <= k ? dp.L[i] : ''); }).join('') + '</tr>';
    var rowP = '<tr><th>P[i]</th>' + a.map(function (_, i) { return cell(i, i <= k ? (dp.P[i] === -1 ? '-' : dp.P[i] + 1) : ''); }).join('') + '</tr>';
    $('lmTable').innerHTML = head + rowA + rowL + rowP;

    var smaller = s.checks.filter(function (c) { return c.can; });
    var txt = 'Langkah ' + (k + 1) + ' dari ' + n + ': i = ' + (k + 1) + ', a[i] = ' + a[k] + '. ';
    if (!smaller.length) txt += 'Tidak ada a[j] ' + sym() + ' ' + a[k] + ' sebelumnya, jadi L[' + (k + 1) + '] = 1.';
    else {
      txt += 'Elemen sebelumnya yang bisa disambung: ' + smaller.map(function (c) { return 'a[' + (c.j + 1) + ']=' + a[c.j] + ' (L=' + dp.L[c.j] + ')'; }).join(', ') +
        '. Ambil yang L-nya terbesar: L[' + (k + 1) + '] = ' + s.L + ', P[' + (k + 1) + '] = ' + (s.P + 1) + '.';
    }
    if (done) txt += ' Selesai: L terbesar = ' + dp.length + ' di i = ' + (dp.indices[dp.indices.length - 1] + 1) + '. Telusuri P ke belakang: ' +
      dp.indices.slice().reverse().map(function (i) { return i + 1; }).join(' ← ') + ', sehingga LMIS = ' + dp.values.map(fmt).join(', ') + '.';
    $('lmExplain').innerHTML = esc(txt);
    renderBars(done ? dp.indices : Object.keys(chosenTrail).map(Number), done ? -1 : k, done ? null : cmp);
  }

  function renderBS(k, done) {
    var a = st.arr, n = a.length, bs = st.bs;
    var rows = '<tr><th>i</th><th>a[i]</th><th>posisi k</th><th>aksi</th><th>tails (nilai)</th></tr>';
    for (var i = 0; i <= k; i++) {
      var s = bs.steps[i];
      var cls = i === k && !done ? ' class="cur"' : '';
      rows += '<tr><td' + cls + '>' + (i + 1) + '</td><td' + cls + '>' + fmt(a[i]) + '</td><td' + cls + '>' + (s.pos + 1) + '</td><td' + cls + '>' +
        (s.action === 'tambah' ? 'tambah di akhir' : 'ganti ' + fmt(a[s.replaced])) + '</td><td' + cls + ' style="text-align:left">[' +
        s.tails.map(function (t) { return fmt(a[t]); }).join(', ') + ']</td></tr>';
    }
    $('lmTable').innerHTML = rows;
    var s2 = bs.steps[k];
    var txt = 'Langkah ' + (k + 1) + ' dari ' + n + ': a[' + (k + 1) + '] = ' + a[k] + '. Binary search menemukan posisi ' + (s2.pos + 1) + ' di tails, ' +
      (s2.action === 'tambah' ? 'jadi elemen ini memperpanjang subbarisan menjadi ' + s2.tails.length + '.' :
        'jadi ' + a[s2.replaced] + ' diganti ' + a[k] + ' (akhir yang lebih kecil lebih mudah disambung).');
    if (done) txt += ' Selesai: panjang tails = ' + bs.length + '. Telusuri prev dari elemen terakhir tails: LMIS = ' + bs.values.map(fmt).join(', ') + '.';
    $('lmExplain').innerHTML = esc(txt);
    // jejak subbarisan sepanjang tails saat ini
    var trail = [];
    for (var t = s2.tails[s2.tails.length - 1]; t !== -1 && t !== undefined; t = bs.prev[t]) trail.push(t);
    renderBars(done ? bs.indices : trail, done ? -1 : k, null);
  }

  // ---------- kontrol langkah ----------
  function go(k) { var n = st.arr.length; st.step = Math.max(0, Math.min(n - 1, k)); renderSteps(); }
  function stopPlay() { if (st.timer) { clearInterval(st.timer); st.timer = null; } $('lmPlay').textContent = 'Putar'; }
  $('lmPrev').addEventListener('click', function () { stopPlay(); go(st.step - 1); });
  $('lmNext').addEventListener('click', function () { stopPlay(); go(st.step + 1); });
  $('lmAll').addEventListener('click', function () { stopPlay(); go(st.arr.length - 1); });
  $('lmPlay').addEventListener('click', function () {
    if (st.timer) { stopPlay(); return; }
    if (st.step >= st.arr.length - 1) st.step = -1;
    st.timer = setInterval(function () {
      if (st.step >= st.arr.length - 1) { stopPlay(); renderSteps(); return; }
      go(st.step + 1);
    }, 900);
    go(st.step + 1);
  });

  // ---------- input ----------
  var EXAMPLES = ['5 2 8 6 3 6 9 7', '10, 9, 2, 5, 3, 7, 101, 18', '0 8 4 12 2 10 6 14 1 9 5 13 3 11 7 15', '3 3 3 1 2 2 4 4', 'b d a c f e g'];
  var exI = 0;
  $('lmSolve').addEventListener('click', run);
  $('lmExample').addEventListener('click', function () { exI = (exI + 1) % EXAMPLES.length; $('seq').value = EXAMPLES[exI]; run(); });
  $('lmClear').addEventListener('click', function () { $('seq').value = ''; run(); $('seq').focus(); });
  $('lmRandom').addEventListener('click', function () {
    var len = Math.max(1, Math.min(100000, +$('rLen').value || 10));
    var lo = Math.round(+$('rMin').value), hi = Math.round(+$('rMax').value);
    if (!(hi >= lo)) { var t = lo; lo = hi; hi = t; }
    var arr = M.randomSequence(len, lo, hi, (Math.random() * 4294967295) >>> 0);
    $('seq').value = arr.join(' '); run();
  });
  $('lmFile').addEventListener('change', function () {
    var f = this.files && this.files[0]; if (!f) return;
    var rd = new FileReader();
    rd.onload = function () { $('seq').value = String(rd.result); run(); };
    rd.readAsText(f); this.value = '';
  });
  $('seq').addEventListener('keydown', function (ev) { if (ev.key === 'Enter' && (ev.ctrlKey || ev.metaKey)) { ev.preventDefault(); run(); } });
  document.querySelectorAll('input[name=strict],input[name=dir],input[name=algo]').forEach(function (r) { r.addEventListener('change', run); });

  // simpan input terakhir di browser ini (kalau diizinkan)
  try {
    var saved = localStorage.getItem('lmis-seq');
    if (saved) $('seq').value = saved;
    $('seq').addEventListener('input', function () { try { localStorage.setItem('lmis-seq', this.value); } catch (e) {} });
  } catch (e) {}

  run();
})();
