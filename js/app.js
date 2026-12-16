/* app.js - navigasi tab lewat #hash (#knight, #lmis, #teori) */
(function () {
  'use strict';
  var views = ['knight', 'lmis', 'teori'];
  function show() {
    var h = location.hash.replace('#', '');
    if (views.indexOf(h) < 0) h = 'knight';
    views.forEach(function (v) {
      document.getElementById('view-' + v).hidden = v !== h;
      var a = document.querySelector('.tabs a[data-tab=' + v + ']');
      if (v === h) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
    });
    if (h === 'knight' && window.KnightApp) window.KnightApp.redraw();
  }
  window.addEventListener('hashchange', show);
  show();
})();
