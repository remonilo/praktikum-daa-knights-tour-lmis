/*
 * sprites.js
 * Memuat atlas sprite pixel chess (1-bit, putih = piksel gambar) lalu
 * mewarnainya sesuai tema papan. Aset: Pixel Art Chess Asset Pack oleh
 * Ajay Karat | Devil's Work.shop (CC0 1.0).
 */
(function () {
  'use strict';

  // posisi tiap sprite di atlas: [x, y, lebar, tinggi]
  var ATLAS = {"knight_outline":[0,0,22,22],"knight_fill":[23,0,22,22],"knight_solid":[46,0,22,22],
    "hatch_top":[69,0,4,9],"hatch_bottom":[74,0,4,17],
    "file_A":[79,0,22,12],"file_B":[102,0,22,12],"file_C":[125,0,22,12],"file_D":[148,0,22,12],
    "file_E":[171,0,22,12],"file_F":[194,0,22,12],"file_G":[217,0,22,12],"file_H":[240,0,22,12],
    "rank_8":[265,0,12,22],"rank_7":[280,0,12,22],"rank_6":[295,0,12,22],"rank_5":[310,0,12,22],
    "rank_4":[325,0,12,22],"rank_3":[340,0,12,22],"rank_2":[355,0,12,22],"rank_1":[370,0,12,22]};

  // Palet tiap tema: paper = kotak terang, ink = kotak gelap, route = warna garis rute
  var THEMES = {
    green:  { paper: '#fcf4e1', ink: '#057137', frame: '#057137', route: '#fa3d8f', text: '#fcf4e1' },
    pink:   { paper: '#fa8ec8', ink: '#030b1e', frame: '#fa8ec8', route: '#ffe14d', text: '#030b1e' },
    mono:   { paper: '#ffffff', ink: '#393939', frame: '#393939', route: '#ff5a36', text: '#ffffff' },
    sketch: { paper: '#ffffff', ink: '#ffffff', frame: '#ffffff', route: '#111111', text: '#111111', grid: '#b9b9b9', sketch: true }
  };

  var img = new Image();
  var ready = false, waiters = [];
  var cache = {};
  img.onload = function () { ready = true; waiters.splice(0).forEach(function (f) { f(); }); };
  img.src = 'assets/pixel-chess-atlas.png';

  // Ambil sprite dengan warna tertentu (hasilnya canvas kecil, disimpan di cache).
  function tinted(name, color) {
    var key = name + color;
    if (cache[key]) return cache[key];
    var r = ATLAS[name];
    var c = document.createElement('canvas');
    c.width = r[2]; c.height = r[3];
    var g = c.getContext('2d');
    g.drawImage(img, r[0], r[1], r[2], r[3], 0, 0, r[2], r[3]);
    g.globalCompositeOperation = 'source-in';
    g.fillStyle = color;
    g.fillRect(0, 0, r[2], r[3]);
    cache[key] = c;
    return c;
  }

  // Gambar kuda di (x, y) dengan ukuran size. Isi warna paper, garis tepi warna ink.
  function drawKnight(ctx, x, y, size, fillColor, lineColor) {
    if (!ready) return;
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(tinted('knight_fill', fillColor), x, y, size, size);
    ctx.drawImage(tinted('knight_outline', lineColor), x, y, size, size);
  }

  function onReady(f) { if (ready) f(); else waiters.push(f); }

  window.Sprites = { ATLAS: ATLAS, THEMES: THEMES, tinted: tinted, drawKnight: drawKnight, onReady: onReady,
    isReady: function () { return ready; } };
})();
