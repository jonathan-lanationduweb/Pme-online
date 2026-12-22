/* PME-Online : interactions du fil (simulation locale, rien n'est envoyé ni stocké). */
(function () {
  'use strict';
  var reduit = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // « Utile » : bascule et compteur.
  document.querySelectorAll('[data-like]').forEach(function (b) {
    b.addEventListener('click', function () {
      var on = b.getAttribute('aria-pressed') !== 'true';
      b.setAttribute('aria-pressed', on ? 'true' : 'false');
      if (!reduit) { b.classList.remove('pop'); void b.offsetWidth; b.classList.add('pop'); }
      var stats = b.closest('article').querySelector('.stats span');
      if (stats) {
        var m = stats.textContent.match(/^(\d+)\s(.*)$/);
        if (m) stats.textContent = (parseInt(m[1], 10) + (on ? 1 : -1)) + ' ' + m[2];
      }
    });
  });

  // Suivre / Suivi.
  document.querySelectorAll('[data-suivre]').forEach(function (b) {
    b.addEventListener('click', function () {
      var on = b.getAttribute('aria-pressed') !== 'true';
      b.setAttribute('aria-pressed', on ? 'true' : 'false');
      b.textContent = on ? 'Suivi' : 'Suivre';
    });
  });

  // Sondage : un seul vote, résultats animés.
  document.querySelectorAll('[data-sond]').forEach(function (s) {
    var btns = s.querySelectorAll('button');
    btns.forEach(function (b) {
      b.addEventListener('click', function () {
        if (s.hasAttribute('data-vote')) return;
        s.setAttribute('data-vote', '1');
        b.setAttribute('aria-pressed', 'true');
        btns.forEach(function (x) { x.querySelector('i').style.width = x.getAttribute('data-p') + '%'; });
      });
    });
  });

  // Onglets du fil : changent la sélection (démonstration).
  document.querySelectorAll('.onglets').forEach(function (o) {
    var tabs = o.querySelectorAll('[role="tab"]');
    tabs.forEach(function (t) {
      t.addEventListener('click', function () {
        tabs.forEach(function (x) { x.setAttribute('aria-selected', x === t ? 'true' : 'false'); });
        var label = t.textContent.trim();
        document.querySelectorAll('.fil .post').forEach(function (p) {
          var types = { "Appels d'offres": 'Appel', 'Forum': 'Forum' };
          var key = types[label];
          p.hidden = key ? !p.textContent.includes(key) : false;
        });
      });
    });
  });

  // Composer : message de démonstration.
  var c = document.querySelector('[data-compo]');
  if (c) c.addEventListener('click', function () { c.textContent = 'Démonstration : la publication n\'est pas encore branchée.'; });
})();
