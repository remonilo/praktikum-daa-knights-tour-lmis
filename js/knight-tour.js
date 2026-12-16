/*
 * knight-tour.js
 * Pencari rute Knight's Tour (open & closed) untuk papan N x N.
 *
 * Strategi:
 *  1. Heuristik Warnsdorff  : dari kotak sekarang, pilih langkah ke kotak yang
 *     punya "derajat" (jumlah langkah lanjutan yang belum dikunjungi) paling kecil.
 *     Seri (tie) dipecah dengan aturan tambahan:
 *        - open tour  : pilih kotak yang lebih jauh dari pusat papan (pinggir dulu)
 *        - closed tour: pilih kotak yang derajat lanjutannya (lookahead) lebih kecil,
 *                       lalu yang lebih dekat ke kotak awal (agar bisa "pulang")
 *     Sisa seri dipecah acak dengan seed yang bisa diulang (reproducible).
 *  2. Kalau satu kali jalan Warnsdorff gagal (terjebak / tidak bisa kembali
 *     ke awal untuk closed tour), coba lagi dengan seed lain.
 *  3. Kalau masih gagal, pakai backtracking (DFS) yang urutan cabangnya juga
 *     diurutkan dengan Warnsdorff, dengan batas jumlah node agar tidak hang.
 *
 * Kompleksitas: satu jalan Warnsdorff = O(N^2 * 8 * 8) ~ O(N^2).
 * Backtracking murni = O(8^(N^2)) pada kasus terburuk, tapi dengan urutan
 * Warnsdorff hampir selalu langsung ketemu.
 *
 * File ini bisa dipakai di browser (window.KnightTour) dan di Node (module.exports).
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.KnightTour = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  // 8 kemungkinan gerakan kuda (dx, dy)
  var MOVES = [[1, 2], [2, 1], [2, -1], [1, -2], [-1, -2], [-2, -1], [-2, 1], [-1, 2]];

  // Generator angka acak dengan seed (mulberry32) supaya hasil bisa diulang.
  function makeRng(seed) {
    var a = seed >>> 0;
    return function () {
      a = (a + 0x6D2B79F5) >>> 0;
      var t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  // Daftar tetangga (kotak yang bisa dicapai kuda) untuk setiap kotak, dihitung sekali.
  function buildNeighbors(n) {
    var nb = new Array(n * n);
    for (var y = 0; y < n; y++) {
      for (var x = 0; x < n; x++) {
        var list = [];
        for (var k = 0; k < 8; k++) {
          var nx = x + MOVES[k][0], ny = y + MOVES[k][1];
          if (nx >= 0 && nx < n && ny >= 0 && ny < n) list.push(ny * n + nx);
        }
        nb[y * n + x] = list;
      }
    }
    return nb;
  }

  function isKnightMove(n, a, b) {
    var dx = Math.abs((a % n) - (b % n)), dy = Math.abs(Math.floor(a / n) - Math.floor(b / n));
    return (dx === 1 && dy === 2) || (dx === 2 && dy === 1);
  }

  // Apakah closed tour mungkin ada di papan N x N? (Schwenk: N genap dan N >= 6)
  function closedTourPossible(n) { return n % 2 === 0 && n >= 6; }

  // Validasi hasil: semua kotak tepat sekali, setiap langkah sah, dan (jika closed) kembali ke awal.
  function validate(n, path, closed) {
    if (!path || path.length !== n * n) return false;
    var seen = new Uint8Array(n * n);
    for (var i = 0; i < path.length; i++) {
      if (path[i] < 0 || path[i] >= n * n || seen[path[i]]) return false;
      seen[path[i]] = 1;
      if (i > 0 && !isKnightMove(n, path[i - 1], path[i])) return false;
    }
    if (closed && !isKnightMove(n, path[path.length - 1], path[0])) return false;
    return true;
  }

  // Satu kali jalan heuristik Warnsdorff. Mengembalikan path atau null.
  function warnsdorffRun(n, nb, start, closed, rng) {
    var total = n * n;
    var visited = new Uint8Array(total);
    var degree = new Int8Array(total);
    for (var i = 0; i < total; i++) degree[i] = nb[i].length;
    var c = (n - 1) / 2;
    var sx = start % n, sy = Math.floor(start / n);

    function visit(sq) {
      visited[sq] = 1;
      var l = nb[sq];
      for (var j = 0; j < l.length; j++) degree[l[j]]--;
    }

    var path = [start];
    visit(start);
    var cur = start;
    while (path.length < total) {
      var best = -1, bestKey = null;
      var cand = nb[cur];
      for (var j = 0; j < cand.length; j++) {
        var nx = cand[j];
        if (visited[nx]) continue;
        // closed tour: jangan habiskan semua "pintu pulang" ke kotak awal terlalu cepat
        if (closed && path.length < total - 1 && isKnightMove(n, nx, start)) {
          var exits = 0, sl = nb[start];
          for (var e = 0; e < sl.length; e++) if (!visited[sl[e]] && sl[e] !== nx) exits++;
          if (exits === 0) continue;
        }
        var d = degree[nx];
        var x = nx % n, y = Math.floor(nx / n);
        var key;
        if (closed) {
          // lookahead: jumlah derajat minimum tetangga berikutnya
          var minNext = 9, nl = nb[nx];
          for (var q = 0; q < nl.length; q++) if (!visited[nl[q]] && nl[q] !== nx && degree[nl[q]] < minNext) minNext = degree[nl[q]];
          var distStart = Math.abs(x - sx) + Math.abs(y - sy);
          key = [d, minNext, -distStart, rng()];
        } else {
          var distCenter = (x - c) * (x - c) + (y - c) * (y - c);
          key = [d, -distCenter, rng()];
        }
        if (best === -1 || lessThan(key, bestKey)) { best = nx; bestKey = key; }
      }
      if (best === -1) return null; // terjebak
      path.push(best);
      visit(best);
      cur = best;
    }
    if (closed && !isKnightMove(n, cur, start)) return null;
    return path;
  }

  function lessThan(a, b) {
    for (var i = 0; i < a.length; i++) {
      if (a[i] < b[i]) return true;
      if (a[i] > b[i]) return false;
    }
    return false;
  }

  // Backtracking DFS dengan urutan Warnsdorff dan batas node.
  function backtrack(n, nb, start, closed, nodeLimit) {
    var total = n * n;
    var visited = new Uint8Array(total);
    var path = [start];
    visited[start] = 1;
    var nodes = 0, backtracks = 0;

    function degreeOf(sq) {
      var d = 0, l = nb[sq];
      for (var i = 0; i < l.length; i++) if (!visited[l[i]]) d++;
      return d;
    }

    function dfs(cur) {
      if (path.length === total) return !closed || isKnightMove(n, cur, start);
      if (++nodes > nodeLimit) return false;
      // pruning closed tour: kotak awal harus masih punya tetangga yang belum dikunjungi
      if (closed && degreeOf(start) === 0) return false;
      var cand = [];
      var l = nb[cur];
      for (var i = 0; i < l.length; i++) if (!visited[l[i]]) cand.push([degreeOf(l[i]), l[i]]);
      cand.sort(function (a, b) { return a[0] - b[0]; });
      for (var k = 0; k < cand.length; k++) {
        var nx = cand[k][1];
        visited[nx] = 1; path.push(nx);
        if (dfs(nx)) return true;
        visited[nx] = 0; path.pop(); backtracks++;
        if (nodes > nodeLimit) return false;
      }
      return false;
    }

    var ok = dfs(start);
    return { path: ok ? path.slice() : null, nodes: nodes, backtracks: backtracks, exhausted: nodes > nodeLimit };
  }

  /**
   * solve(options)
   *   n        : ukuran papan (default 8)
   *   start    : indeks kotak awal = baris * n + kolom (baris 0 = paling atas)
   *   closed   : true untuk closed tour
   *   seed     : seed awal untuk pemecah seri acak (default 1)
   *   attempts : jumlah percobaan Warnsdorff sebelum backtracking (default 300)
   *   nodeLimit: batas node backtracking (default 2.000.000)
   * Hasil: { ok, path, method, attempts, seed, backtracks, timeMs, message }
   */
  function solve(options) {
    var o = options || {};
    var n = o.n || 8;
    var start = o.start || 0;
    var closed = !!o.closed;
    var seed = o.seed == null ? 1 : o.seed;
    var attempts = o.attempts == null ? 300 : o.attempts;
    var nodeLimit = o.nodeLimit == null ? 2000000 : o.nodeLimit;
    var t0 = Date.now();

    if (closed && !closedTourPossible(n)) {
      return { ok: false, path: null, method: '-', attempts: 0, timeMs: 0,
        message: 'Closed tour tidak mungkin pada papan ' + n + 'x' + n + ' (harus genap dan minimal 6).' };
    }
    if (n < 5 && n !== 1) {
      return { ok: false, path: null, method: '-', attempts: 0, timeMs: 0,
        message: 'Tidak ada knight\'s tour pada papan ' + n + 'x' + n + ' (minimal 5x5).' };
    }
    // Papan ganjil: kuda selalu berganti warna kotak, jadi dengan jumlah kotak ganjil
    // tour harus mulai (dan selesai) di warna mayoritas, yaitu warna kotak pojok.
    if (n % 2 === 1 && ((start % n) + Math.floor(start / n)) % 2 === 1) {
      return { ok: false, path: null, method: 'Analisis paritas', attempts: 0, timeMs: 0,
        message: 'Pada papan ganjil ' + n + 'x' + n + ' tour hanya bisa dimulai dari kotak yang warnanya sama dengan kotak pojok.' };
    }
    var nb = buildNeighbors(n);

    for (var a = 0; a < attempts; a++) {
      var s = seed + a;
      var p = warnsdorffRun(n, nb, start, closed, makeRng(s));
      if (p && validate(n, p, closed)) {
        return { ok: true, path: p, method: 'Warnsdorff', attempts: a + 1, seed: s, backtracks: 0, timeMs: Date.now() - t0 };
      }
    }
    var bt = backtrack(n, nb, start, closed, nodeLimit);
    if (bt.path && validate(n, bt.path, closed)) {
      return { ok: true, path: bt.path, method: 'Backtracking + Warnsdorff', attempts: attempts, seed: seed,
        backtracks: bt.backtracks, timeMs: Date.now() - t0 };
    }
    // Cadangan khusus closed tour: closed tour adalah sebuah siklus, jadi siklus yang
    // ditemukan dari kotak lain bisa "diputar" agar dimulai dari kotak yang diminta.
    if (closed) {
      for (var other = 0; other < n * n; other++) {
        if (other === start) continue;
        for (var b = 0; b < 50; b++) {
          var cyc = warnsdorffRun(n, nb, other, true, makeRng(seed + b));
          if (cyc && validate(n, cyc, true)) {
            var at = cyc.indexOf(start);
            var rotated = cyc.slice(at).concat(cyc.slice(0, at));
            return { ok: true, path: rotated, method: 'Rotasi siklus (closed tour)', attempts: attempts, seed: seed,
              backtracks: bt.backtracks, timeMs: Date.now() - t0 };
          }
        }
      }
    }
    return { ok: false, path: null, method: 'Backtracking + Warnsdorff', attempts: attempts, backtracks: bt.backtracks,
      timeMs: Date.now() - t0,
      message: bt.exhausted ? 'Batas pencarian tercapai tanpa solusi.' : 'Tidak ada tour dari kotak ini.' };
  }

  return { solve: solve, validate: validate, isKnightMove: isKnightMove, closedTourPossible: closedTourPossible,
    buildNeighbors: buildNeighbors, MOVES: MOVES };
});
