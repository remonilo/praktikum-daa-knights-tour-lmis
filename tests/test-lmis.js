// Uji LMIS: bandingkan DP O(n^2) dan O(n log n) dengan brute force.
// Jalankan: node tests/test-lmis.js
const M = require('../js/lmis.js');
let fail = 0, cases = 0;
function countAllBrute(arr, opts, best) { // jumlah subbarisan optimal (indeks berbeda)
  let c = 0; const n = arr.length;
  for (let m = 0; m < (1 << n); m++) { const idx = []; for (let b = 0; b < n; b++) if (m & (1 << b)) idx.push(b);
    if (idx.length === best && M.isValid(arr, idx, opts)) c++; }
  return c;
}
for (let t = 0; t < 3000; t++) {
  const len = t % 13; // 0..12
  const arr = Array.from({ length: len }, () => Math.floor(Math.random() * 8) - 3);
  for (const strict of [true, false]) for (const decreasing of [false, true]) {
    const opts = { strict, decreasing }; cases++;
    const bf = M.bruteForce(arr, opts);
    const dp = M.solveDP(arr, opts), bs = M.solveBinary(arr, opts);
    const all = M.allSolutions(arr, opts, 100000);
    const okAll = all.every(ix => ix.length === bf && M.isValid(arr, ix, opts)) && (len === 0 || all.length === dp.count);
    if (dp.length !== bf || bs.length !== bf || !M.isValid(arr, dp.indices, opts) || !M.isValid(arr, bs.indices, opts)
        || dp.indices.length !== bf || bs.indices.length !== bf || !okAll || (len > 0 && dp.count !== countAllBrute(arr, opts, bf))) {
      fail++; if (fail < 5) console.log('GAGAL', arr, opts, bf, dp.length, bs.length, dp.count, all.length);
    }
  }
}
// contoh klasik
const ex = M.parseSequence('10, 9, 2, 5, 3, 7, 101, 18').values;
console.log('contoh', ex.join(' '), '->', M.solveDP(ex).values.join(' '), '| panjang', M.solveDP(ex).length, '| jumlah LIS', M.solveDP(ex).count);
const txt = M.parseSequence('d a c b e f');
console.log('teks', txt.numeric, M.solveBinary(txt.values).values.join(' '));
// performa
const big = M.randomSequence(200000, 1, 1e9, 7);
let t0 = Date.now(); const r = M.solveBinary(big); console.log('n=200000 O(n log n):', r.length, Date.now() - t0, 'ms');
console.log(fail ? `GAGAL ${fail}/${cases}` : `SEMUA LULUS (${cases} kasus)`);
process.exit(fail ? 1 : 0);
