// Uji Knight's Tour: setiap kotak awal harus menghasilkan tour yang valid.
// Jalankan: node tests/test-knight.js
const KT = require('../js/knight-tour.js');
let fail = 0;
for (const n of [5, 6, 7, 8, 10, 12]) {
  for (const closed of [false, true]) {
    if (closed && !KT.closedTourPossible(n)) continue;
    let methods = {}, maxT = 0, maxAttempts = 0, solved = 0;
    for (let s = 0; s < n * n; s++) {
      const r = KT.solve({ n, start: s, closed });
      // pada 5x5 dan 7x7 (jumlah kotak ganjil) tour hanya ada dari kotak "warna mayoritas"
      const parityOk = (n % 2 === 0) || ((s % n + Math.floor(s / n)) % 2 === 0);
      if (r.ok) {
        solved++;
        if (!KT.validate(n, r.path, closed) || r.path[0] !== s) { fail++; console.log('INVALID', n, s, closed); }
      } else if (parityOk) { fail++; console.log('GAGAL', n, s, closed, r.message); }
      methods[r.method] = (methods[r.method] || 0) + 1;
      maxT = Math.max(maxT, r.timeMs); maxAttempts = Math.max(maxAttempts, r.attempts || 0);
    }
    console.log(`${n}x${n} ${closed ? 'closed' : 'open  '}: ${solved}/${n * n} kotak, metode`, methods, `maks ${maxT} ms, maks percobaan ${maxAttempts}`);
  }
}
console.log(fail ? `GAGAL: ${fail}` : 'SEMUA LULUS');
process.exit(fail ? 1 : 0);
