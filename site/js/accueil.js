/* PME-Online - accueil : boutons des chapitres. Aucune dépendance. */
(function () {
  'use strict';
  var piste = document.querySelector('.chap__piste');
  if (!piste) return;
  var reduit = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  Array.prototype.forEach.call(document.querySelectorAll('[data-chap]'), function (b) {
    b.addEventListener('click', function () {
      var item = piste.querySelector('.chap__item');
      var pas = item ? item.getBoundingClientRect().width + 24 : piste.clientWidth * 0.8;
      piste.scrollBy({ left: pas * Number(b.getAttribute('data-chap')), behavior: reduit ? 'auto' : 'smooth' });
    });
  });
})();
