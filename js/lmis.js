/*
 * lmis.js
 * Largest (Longest) Monotonically Increasing Subsequence.
 *
 * Diberikan barisan a[0..n-1], cari subbarisan (tidak harus bersebelahan,
 * urutan tetap) terpanjang yang monoton naik.
 *
 * Dua algoritma:
 *  1. Dynamic Programming O(n^2)
 *       L[i] = 1 + max{ L[j] : j < i dan a[j] < a[i] }   (L[i] = 1 jika tidak ada j)
 *       P[i] = j yang memberi nilai maksimum (predecessor), untuk merekonstruksi jawaban.
 *  2. Patience sorting + binary search O(n log n)
 *       tails[k] = indeks elemen terkecil yang bisa mengakhiri subbarisan naik
 *       sepanjang k+1. Setiap a[i] dicari posisinya dengan binary search.
 *
 * Opsi:
 *   strict     : true  -> naik tegas (a[j] <  a[i])
 *                false -> tidak turun / non-decreasing (a[j] <= a[i])
 *   decreasing : true  -> cari subbarisan menurun (kebalikan)
 *
 * Bisa dipakai di browser (window.LMIS) dan Node (module.exports).
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.LMIS = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  // Ubah teks input menjadi array. Pemisah: koma, spasi, titik koma, baris baru.
  // Jika semua token angka -> array angka; jika tidak -> array teks (dibandingkan alfabetis).
  function parseSequence(text) {
    var tokens = String(text).split(/[\s,;]+/).filter(function (t) { return t.length > 0; });
    var numeric = tokens.length > 0 && tokens.every(function (t) { return /^[-+]?(\d+\.?\d*|\.\d+)(e[-+]?\d+)?$/i.test(t); });
    return { values: numeric ? tokens.map(Number) : tokens, numeric: numeric };
  }

  function cmp(a, b) { return a < b ? -1 : a > b ? 1 : 0; }

  // "boleh dilanjutkan": apakah elemen x boleh berada sebelum y dalam subbarisan?
  function makeOrder(opts) {
    var o = opts || {};
    var strict = o.strict !== false;
    var sign = o.decreasing ? -1 : 1;
    return {
      strict: strict,
      ok: function (x, y) { var c = sign * cmp(x, y); return strict ? c < 0 : c <= 0; },
      key: function (x, y) { return sign * cmp(x, y); }
    };
  }

  // ---------- Algoritma 1: DP O(n^2) ----------
  function solveDP(arr, opts) {
    var ord = makeOrder(opts);
    var n = arr.length;
    var L = new Array(n), P = new Array(n), C = new Array(n); // C = banyaknya LIS yang berakhir di i
    var steps = [];  // catatan langkah untuk penjelasan
    var comparisons = 0;
    for (var i = 0; i < n; i++) {
      L[i] = 1; P[i] = -1; C[i] = 1;
      var row = { i: i, checks: [] };
      for (var j = 0; j < i; j++) {
        comparisons++;
        var can = ord.ok(arr[j], arr[i]);
        var update = false;
        if (can) {
          if (L[j] + 1 > L[i]) { L[i] = L[j] + 1; P[i] = j; C[i] = C[j]; update = true; }
          else if (L[j] + 1 === L[i]) { C[i] += C[j]; }
        }
        row.checks.push({ j: j, can: can, update: update, L: L[i] });
      }
      row.L = L[i]; row.P = P[i];
      steps.push(row);
    }
    var best = 0, end = -1, count = 0;
    for (var k = 0; k < n; k++) if (L[k] > best) { best = L[k]; end = k; }
    for (k = 0; k < n; k++) if (L[k] === best) count += C[k];
    var idx = [];
    for (var t = end; t !== -1; t = P[t]) idx.push(t);
    idx.reverse();
    return { length: best, indices: idx, values: idx.map(function (q) { return arr[q]; }),
      L: L, P: P, count: n ? count : 0, steps: steps, comparisons: comparisons };
  }

  // ---------- Algoritma 2: Patience sorting + binary search O(n log n) ----------
  function solveBinary(arr, opts) {
    var ord = makeOrder(opts);
    var n = arr.length;
    var tails = [];      // tails[k] = indeks elemen akhir terkecil untuk panjang k+1
    var prev = new Array(n);
    var steps = [];
    var comparisons = 0;
    for (var i = 0; i < n; i++) {
      // cari posisi pertama k dengan tails[k] "tidak boleh" mendahului arr[i]
      // strict      : lower_bound (arr[tails[k]] >= arr[i])
      // non-strict  : upper_bound (arr[tails[k]] >  arr[i])
      var lo = 0, hi = tails.length;
      while (lo < hi) {
        var mid = (lo + hi) >> 1;
        comparisons++;
        if (ord.ok(arr[tails[mid]], arr[i])) lo = mid + 1; else hi = mid;
      }
      prev[i] = lo > 0 ? tails[lo - 1] : -1;
      var action = lo === tails.length ? 'tambah' : 'ganti';
      var replaced = lo < tails.length ? tails[lo] : -1;
      tails[lo] = i;
      steps.push({ i: i, pos: lo, action: action, replaced: replaced, tails: tails.slice() });
    }
    var idx = [];
    for (var t = tails.length ? tails[tails.length - 1] : -1; t !== -1; t = prev[t]) idx.push(t);
    idx.reverse();
    return { length: tails.length, indices: idx, values: idx.map(function (q) { return arr[q]; }),
      prev: prev, steps: steps, comparisons: comparisons };
  }

  // Semua LIS (sebagai daftar indeks), dibatasi 'limit' agar tidak meledak.
  function allSolutions(arr, opts, limit) {
    var ord = makeOrder(opts);
    var dp = solveDP(arr, opts);
    var L = dp.L, out = [], max = limit || 50;
    function walk(i, acc) {
      if (out.length >= max) return;
      if (L[i] === 1) { out.push([i].concat(acc)); return; }
      for (var j = 0; j < i; j++) {
        if (L[j] === L[i] - 1 && ord.ok(arr[j], arr[i])) walk(j, [i].concat(acc));
        if (out.length >= max) return;
      }
    }
    for (var e = 0; e < arr.length && out.length < max; e++) if (L[e] === dp.length) walk(e, []);
    return out;
  }

  // Cek bahwa indeks membentuk subbarisan monoton yang sah.
  function isValid(arr, idx, opts) {
    var ord = makeOrder(opts);
    for (var k = 1; k < idx.length; k++) {
      if (!(idx[k] > idx[k - 1]) || !ord.ok(arr[idx[k - 1]], arr[idx[k]])) return false;
    }
    return true;
  }

  // Brute force O(2^n * n) - hanya untuk pengujian (n kecil).
  function bruteForce(arr, opts) {
    var n = arr.length, best = 0;
    for (var mask = 0; mask < (1 << n); mask++) {
      var idx = [];
      for (var b = 0; b < n; b++) if (mask & (1 << b)) idx.push(b);
      if (idx.length > best && isValid(arr, idx, opts)) best = idx.length;
    }
    return best;
  }

  function randomSequence(len, min, max, seed) {
    var a = (seed >>> 0) || 1, out = [];
    for (var i = 0; i < len; i++) {
      a = (Math.imul(a, 1103515245) + 12345) >>> 0;
      out.push(min + (a % (max - min + 1)));
    }
    return out;
  }

  return { parseSequence: parseSequence, solveDP: solveDP, solveBinary: solveBinary, allSolutions: allSolutions,
    isValid: isValid, bruteForce: bruteForce, randomSequence: randomSequence };
});
