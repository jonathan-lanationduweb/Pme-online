/* PME-Online - fiche entreprise : onglets, ancrage, barre de lecture. Aucune dépendance. */
(function () {
  'use strict';
  var onglets = Array.prototype.slice.call(document.querySelectorAll('.e-onglets [role="tab"]'));
  if (!onglets.length) return;
  var panneaux = onglets.map(function (o) { return document.getElementById(o.getAttribute('aria-controls')); });

  function choisir(i, opts) {
    opts = opts || {};
    onglets.forEach(function (o, k) {
      var actif = k === i;
      o.setAttribute('aria-selected', String(actif));
      o.tabIndex = actif ? 0 : -1;
      panneaux[k].hidden = !actif;
    });
    if (opts.focus) onglets[i].focus();
    if (opts.hash && window.history && history.replaceState) history.replaceState(null, '', '#' + panneaux[i].id);
    if (opts.remonter) {
      var haut = document.querySelector('.e-barre').getBoundingClientRect().top;
      if (haut < 0) document.querySelector('.e-grille').scrollIntoView({ block: 'start' });
    }
  }

  onglets.forEach(function (o, i) {
    o.addEventListener('click', function () { choisir(i, { hash: true, remonter: true }); });
    o.addEventListener('keydown', function (e) {
      var n = onglets.length, k = null;
      if (e.key === 'ArrowRight') k = (i + 1) % n;
      else if (e.key === 'ArrowLeft') k = (i - 1 + n) % n;
      else if (e.key === 'Home') k = 0;
      else if (e.key === 'End') k = n - 1;
      if (k !== null) { e.preventDefault(); choisir(k, { focus: true, hash: true }); }
    });
  });

  var depart = 0;
  var h = (location.hash || '').slice(1);
  panneaux.forEach(function (p, k) { if (p.id === h) depart = k; });
  choisir(depart);

  /* Un lien vers un onglet ou vers les coordonnées ouvre le bon panneau */
  window.addEventListener('hashchange', function () {
    var id = location.hash.slice(1);
    panneaux.forEach(function (p, k) { if (p.id === id) choisir(k); });
  });

  /* Barre de lecture : avancement de la fiche */
  var barre = document.querySelector('.e-progres span');
  if (barre) {
    var attente = false;
    var maj = function () {
      attente = false;
      var h = document.documentElement.scrollHeight - window.innerHeight;
      var p = h > 0 ? Math.min(1, Math.max(0, window.scrollY / h)) : 0;
      barre.style.transform = 'scaleX(' + p.toFixed(3) + ')';
    };
    window.addEventListener('scroll', function () { if (!attente) { attente = true; requestAnimationFrame(maj); } }, { passive: true });
    maj();
  }
})();
