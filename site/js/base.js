/* PME-Online - JS minimal : menu mobile, apparition au défilement. Aucune dépendance. */
(function () {
  var racine = document.documentElement;
  racine.classList.add('js');

  /* Menu : désormais géré par js/entete.js */

  var cibles = document.querySelectorAll('[data-reveal], [data-pose]');
  if (!('IntersectionObserver' in window)) {
    cibles.forEach(function (c) { c.classList.add('est-visible'); });
    return;
  }
  var obs = new IntersectionObserver(function (entrees) {
    entrees.forEach(function (e) {
      if (e.isIntersecting) { e.target.classList.add('est-visible'); obs.unobserve(e.target); }
    });
  }, { threshold: 0.15 });
  cibles.forEach(function (c) { obs.observe(c); });
})();
