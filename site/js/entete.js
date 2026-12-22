/* PME-Online - en-tête : masquage au défilement, progression de lecture, menu plein écran. Aucune dépendance. */
(function () {
  var entete = document.querySelector('.entete');
  var bouton = document.querySelector('.entete__menu');
  var menu = document.getElementById('menu');
  if (!entete) { return; }

  /* Masquage vers le bas, retour vers le haut, progression de lecture */
  var dernier = window.pageYOffset || 0;
  var attente = false;
  function maj() {
    attente = false;
    var y = window.pageYOffset || 0;
    var total = document.documentElement.scrollHeight - window.innerHeight;
    entete.style.setProperty('--p', total > 0 ? Math.min(1, Math.max(0, y / total)).toFixed(4) : '0');
    if (!menu || !menu.classList.contains('est-ouvert')) {
      if (y > dernier + 4 && y > 96) { entete.classList.add('est-masque'); }
      else if (y < dernier - 4 || y <= 96) { entete.classList.remove('est-masque'); }
    }
    dernier = y;
  }
  function surDefilement() {
    if (!attente) { attente = true; window.requestAnimationFrame(maj); }
  }
  window.addEventListener('scroll', surDefilement, { passive: true });
  window.addEventListener('resize', surDefilement, { passive: true });
  maj();

  if (!bouton || !menu) { return; }

  /* Menu plein écran : focus piégé, Échap, clic hors zone, retour du focus */
  var corps = document.body;
  var SELECTEUR = 'a[href], button:not([disabled]), input:not([disabled]), [tabindex]:not([tabindex="-1"])';

  function ouvrir() {
    var largeurBarre = window.innerWidth - document.documentElement.clientWidth;
    corps.style.setProperty('--sbw', largeurBarre + 'px');
    corps.classList.add('menu-ouvert');
    menu.classList.add('est-ouvert');
    bouton.setAttribute('aria-expanded', 'true');
    entete.classList.remove('est-masque');
    window.requestAnimationFrame(function () {
      var premier = menu.querySelector('.menu-fermer');
      if (premier) { premier.focus(); }
    });
  }
  function fermer(rendreFocus) {
    if (!menu.classList.contains('est-ouvert')) { return; }
    menu.classList.remove('est-ouvert');
    corps.classList.remove('menu-ouvert');
    corps.style.removeProperty('--sbw');
    bouton.setAttribute('aria-expanded', 'false');
    if (rendreFocus) { bouton.focus(); }
  }

  bouton.addEventListener('click', function () {
    if (menu.classList.contains('est-ouvert')) { fermer(true); } else { ouvrir(); }
  });
  menu.querySelectorAll('.menu-fermer').forEach(function (b) {
    b.addEventListener('click', function () { fermer(true); });
  });

  /* Clic hors zone : sur le fond de la feuille, pas sur une entrée ni un bouton */
  menu.addEventListener('click', function (e) {
    var t = e.target;
    if (t === menu || t.classList.contains('menu-plein__cadre') || t.classList.contains('conteneur') || t.classList.contains('menu-corps') || t.classList.contains('menu-haut') || t.classList.contains('menu-bas')) {
      fermer(true);
    }
  });

  document.addEventListener('keydown', function (e) {
    if (!menu.classList.contains('est-ouvert')) { return; }
    if (e.key === 'Escape' || e.key === 'Esc') { e.preventDefault(); fermer(true); return; }
    if (e.key !== 'Tab') { return; }
    var liste = Array.prototype.filter.call(menu.querySelectorAll(SELECTEUR), function (n) { return n.offsetParent !== null; });
    if (!liste.length) { return; }
    var premier = liste[0];
    var dernierEl = liste[liste.length - 1];
    var actif = document.activeElement;
    if (e.shiftKey && (actif === premier || !menu.contains(actif))) { e.preventDefault(); dernierEl.focus(); }
    else if (!e.shiftKey && (actif === dernierEl || !menu.contains(actif))) { e.preventDefault(); premier.focus(); }
  });

  /* Retour par l'historique : repartir d'un menu fermé */
  window.addEventListener('pageshow', function (e) { if (e.persisted) { fermer(false); } });
})();
