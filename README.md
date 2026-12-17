# Praktikum Teori Graf: Knight's Tour dan LMIS

Website statis (HTML, CSS, JavaScript tanpa library) untuk dua tugas praktikum:

1. **Largest Monotonically Increasing Subsequence (LMIS)**
   - Input diketik, dari file .txt/.csv, atau dibuat acak (sampai 100.000 elemen).
   - Algoritma DP O(n²) dengan tabel L[i] dan P[i] (predecessor), dan versi binary search O(n log n).
   - Pilihan naik tegas (strict) atau tidak tegas (non-strict), juga mode menurun.
   - Penjelasan langkah demi langkah, jumlah LMIS, dan daftar semua LMIS untuk input kecil.
2. **The Knight's Tour**
   - Klik kotak awal mana saja, pilih open tour atau closed tour.
   - Algoritma Warnsdorff dengan tie-break, ditambah backtracking dan rotasi siklus sebagai cadangan.
   - Rute digambar sebagai garis di atas papan (titik di awal, panah di akhir), dengan animasi, nomor langkah, dan pengaturan kecepatan.
   - Ukuran papan 5 sampai 12.

Penjelasan algoritma, pseudocode, dan kompleksitas ada di tab **Teori** di halaman.

## Cara menjalankan

Buka `index.html` di browser. Kalau browser menolak memuat gambar dari file lokal, jalankan server kecil di folder ini:

```
python3 -m http.server 8000
```

lalu buka http://localhost:8000.

## Pengujian

```
node tests/test-knight.js
node tests/test-lmis.js
```

`test-knight.js` mencoba tour dari setiap kotak (papan 5 sampai 12, open dan closed). `test-lmis.js` membandingkan hasil DP dan binary search dengan brute force pada 12.000 deret acak.

## Struktur

```
index.html            halaman utama
css/style.css         tampilan
js/knight-tour.js     algoritma Knight's Tour
js/lmis.js            algoritma LMIS
js/sprites.js         pemuat sprite dari aset
js/app-knight.js      tampilan papan dan animasi
js/app-lmis.js        tampilan LMIS
js/app.js             navigasi tab
assets/               sprite dari aset Pixel Chess
tests/                pengujian dengan Node.js
```

## Kredit aset

Sprite kuda, pola bingkai, dan label papan diambil dari **Pixel Chess** oleh Ajay Karat | Devil's Work.shop
(https://devilsworkshop.itch.io/pixel-art-chess-asset-pack), lisensi CC0 1.0.
