/* PME-Online : coque commune (barre, notifications, compte de démonstration, vitrines/stories,
   bandeau, pied, onglets mobiles) + interactions simples. Aucune requête réseau.
   Les données du compte et des stories restent dans le navigateur (localStorage), jamais envoyées.
   Usage : <body class="app" data-active="forum"> puis <script src="js/shell.js"></script> en fin de page. */
(function () {
  'use strict';
  var actif = document.body.getAttribute('data-active') || '';
  var calme = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- stockage (tolérant : mode privé, quota) ---------- */
  function lire(k) { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } }
  function ecrire(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch (e) { return false; } }
  function effacer(k) { try { localStorage.removeItem(k); } catch (e) {} }

  /* ---------- compte de démonstration ---------- */
  var DEMO = { prenom: 'Camille', nom: 'Laurent', poste: 'Gérante', entreprise: 'Atelier Laurent', ville: 'Lyon', bio: 'Je dirige un atelier d\'agencement de huit personnes. Ici pour trouver des sous-traitants fiables et échanger avec d\'autres dirigeants.', photo: '', couleur: 'bleu', visibilite: 'tous' };
  var COUL = { bleu: '', prune: 'ava--prune', nuit: 'ava--nuit', ciel: 'ava--ciel', jaune: 'ava--jaune' };
  var PME = window.PME = {
    DEMO: DEMO, COUL: COUL,
    compte: function () { return lire('pme-compte'); },
    enregistrer: function (c) { return ecrire('pme-compte', c); },
    demo: function () { var c = {}; for (var k in DEMO) c[k] = DEMO[k]; ecrire('pme-compte', c); return c; },
    sortir: function () { effacer('pme-compte'); },
    initiales: function (c) { return ((c.prenom || 'V').charAt(0) + (c.nom || '').charAt(0)).toUpperCase(); },
    reduire: function (file, max, cb, carre) {
      var r = new FileReader();
      r.onload = function () {
        var im = new Image();
        im.onload = function () {
          var w = im.width, h = im.height, sx = 0, sy = 0, sw = w, sh = h, cw, ch;
          if (carre) { var s = Math.min(w, h); sx = (w - s) / 2; sy = (h - s) / 2; sw = sh = s; cw = ch = Math.min(max, s); }
          else { var k = Math.min(1, max / Math.max(w, h)); cw = Math.round(w * k); ch = Math.round(h * k); }
          var cv = document.createElement('canvas'); cv.width = cw; cv.height = ch;
          cv.getContext('2d').drawImage(im, sx, sy, sw, sh, 0, 0, cw, ch);
          cb(cv.toDataURL('image/jpeg', 0.85));
        };
        im.src = r.result;
      };
      r.readAsDataURL(file);
    },
    appliquer: appliquerMoi,
    /* Petite « API » locale : lit les fichiers JSON du dossier api/. Même forme que le futur service. */
    api: {
      cache: {},
      get: function (nom) {
        var a = PME.api;
        if (!a.cache[nom]) a.cache[nom] = fetch('api/' + nom + '.json', { cache: 'no-store' }).then(function (r) { if (!r.ok) throw new Error(nom); return r.json(); });
        return a.cache[nom];
      }
    }
  };
  var moi = PME.compte();

  function appliquerMoi() {
    var c = PME.compte();
    document.querySelectorAll('.ava[data-moi]').forEach(function (e) {
      Object.keys(COUL).forEach(function (k) { if (COUL[k]) e.classList.remove(COUL[k]); });
      if (c && COUL[c.couleur]) e.classList.add(COUL[c.couleur]);
      if (c && c.photo) { e.innerHTML = '<img src="' + c.photo + '" alt="">'; }
      else { e.textContent = c ? PME.initiales(c) : 'V'; }
    });
    document.querySelectorAll('[data-moi-nom]').forEach(function (e) { e.textContent = c ? c.prenom + ' ' + c.nom : 'Visiteur'; });
    document.querySelectorAll('[data-moi-poste]').forEach(function (e) { e.textContent = c ? c.poste + ' · ' + c.entreprise : ''; });
    document.querySelectorAll('[data-moi-ville]').forEach(function (e) { e.textContent = c ? c.ville : ''; });
    document.querySelectorAll('[data-connecte]').forEach(function (e) { e.hidden = !c; });
    document.querySelectorAll('[data-visiteur]').forEach(function (e) { e.hidden = !!c; });
  }

  /* ---------- icônes ---------- */
  var icones = {
    home: '<path d="M3 11.5 12 4l9 7.5"/><path d="M5.5 10v9.5h4.5v-5h4v5h4.5V10"/>',
    reseau: '<circle cx="9" cy="8" r="3.2"/><path d="M3 19c.6-3.3 3-5 6-5s5.4 1.7 6 5"/><circle cx="17.5" cy="9" r="2.4"/><path d="M17 14.2c2.3.2 3.7 1.6 4.2 4.3"/>',
    forum: '<path d="M4 5h16v11H9.5L5.5 19.5V16H4z"/><path d="M8 9.5h8M8 12.5h5"/>',
    ao: '<path d="M6 3.5h9l3.5 3.5v13.5H6z"/><path d="M14.5 3.5V7.5h4"/><path d="m9 15 2 2 4-4.5"/>',
    annu: '<path d="M5 20V5.5h9V20"/><path d="M14 10h5v10"/><path d="M8.5 9h2M8.5 12.5h2M8.5 16h2"/>',
    msg: '<rect x="3" y="5" width="18" height="14" rx="3"/><path d="m4 7.5 8 6 8-6"/>',
    bell: '<path d="M6 16.5V11a6 6 0 0 1 12 0v5.5l1.5 1.5h-15z"/><path d="M10 20.5a2 2 0 0 0 4 0"/>',
    search: '<circle cx="11" cy="11" r="6.5"/><path d="m16 16 4.5 4.5"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    utile: '<path d="M8 11v9H4.5v-9z"/><path d="M8 11.5 12 4c1.6 0 2.5 1 2.2 2.6L13.7 9.5h5a1.8 1.8 0 0 1 1.8 2.2l-1.3 6.2a2.4 2.4 0 0 1-2.4 2H8"/>',
    inutile: '<path d="M8 13V4H4.5v9z"/><path d="M8 12.5 12 20c1.6 0 2.5-1 2.2-2.6L13.7 14.5h5a1.8 1.8 0 0 0 1.8-2.2l-1.3-6.2a2.4 2.4 0 0 0-2.4-2H8"/>',
    com: '<path d="M4 5.5h16v10.5H10l-4.5 3.5V16H4z"/>',
    part: '<path d="M4 12.5v5.5h16v-5.5"/><path d="M12 15V4m-4 4 4-4 4 4"/>',
    env: '<path d="m4 11 16-7-6 16-3-6.5z"/>',
    img: '<rect x="3.5" y="5" width="17" height="14" rx="2.5"/><circle cx="9" cy="10" r="1.6"/><path d="m4 17 5-4.5 4 3.5 3-2.5 4 3.5"/>',
    devis: '<path d="M6 3.5h12v17l-3-1.8-3 1.8-3-1.8-3 1.8z"/><path d="M9 8.5h6M9 12h6"/>',
    guide: '<path d="M4 5.5C7.5 4.5 10 5 12 7c2-2 4.5-2.5 8-1.5v13c-3.5-1-6-.5-8 1.5-2-2-4.5-2.5-8-1.5z"/><path d="M12 7v13"/>',
    haut: '<path d="m6 14 6-6 6 6"/>',
    bas: '<path d="m6 10 6 6 6-6"/>',
    gauche: '<path d="m14 6-6 6 6 6"/>',
    droite: '<path d="m10 6 6 6-6 6"/>',
    info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 8h.01"/>',
    check: '<path d="m5 12.5 4.5 4.5L19 7.5"/>',
    user: '<circle cx="12" cy="8.5" r="3.7"/><path d="M4.5 20c.8-4 3.7-6 7.5-6s6.7 2 7.5 6"/>',
    gear: '<circle cx="12" cy="12" r="3"/><path d="M12 3v2.5M12 18.5V21M3 12h2.5M18.5 12H21M5.6 5.6l1.8 1.8M16.6 16.6l1.8 1.8M18.4 5.6l-1.8 1.8M7.4 16.6l-1.8 1.8"/>',
    sortie: '<path d="M9 4.5H5.5v15H9"/><path d="M13 8.5 17 12l-4 3.5M17 12H8.5"/>',
    x: '<path d="M6 6l12 12M18 6 6 18"/>'
  };
  window.ico = function (n, c) { return '<svg class="ico ' + (c || '') + '" aria-hidden="true" viewBox="0 0 24 24">' + icones[n] + '</svg>'; };
  var sprite = '<svg width="0" height="0" style="position:absolute" aria-hidden="true" focusable="false">' + Object.keys(icones).map(function (k) { return '<symbol id="i-' + k + '" viewBox="0 0 24 24">' + icones[k] + '</symbol>'; }).join('') + '</svg>';

  /* ---------- notifications (données fictives) ---------- */
  var NOTIFS = [
    { id: 'n1', ini: 'BQ', cls: 'ava--nuit', t: '<b>Brasserie du Quai</b> a répondu à votre appel d\'offres', d: 'Il y a 12 min', href: 'appel-d-offres.html' },
    { id: 'n2', ini: 'CL', cls: 'ava--prune', t: '<b>Claire Lefèvre</b> vous a envoyé une invitation', d: 'Il y a 1 h', href: 'reseau.html#invitations' },
    { id: 'n3', ini: 'PV', cls: 'ava--jaune', t: '<b>Paul Vasseur</b> vous a écrit : « Livraison jeudi ? »', d: 'Il y a 3 h', href: 'reseau.html#messages' },
    { id: 'n4', ini: 'JM', cls: '', t: '<b>Julien Morel</b> a répondu à votre sujet du forum', d: 'Hier', href: 'sujet.html' },
    { id: 'n5', ini: 'V', cls: 'ava--ciel', t: 'Votre demande de <b>vérification</b> est en cours d\'examen', d: 'Hier', href: 'verification.html' }
  ];
  function lus() { return lire('pme-lus') || []; }
  function nonLus() { var l = lus(); return NOTIFS.filter(function (n) { return l.indexOf(n.id) < 0; }).length; }
  function listeNotifs() {
    var l = lus();
    return NOTIFS.map(function (n) {
      var lu = l.indexOf(n.id) > -1;
      return '<li class="nt' + (lu ? ' nt--lu' : '') + '"><a href="' + n.href + '" data-nid="' + n.id + '"><span class="ava ava--r ava--s ' + n.cls + '">' + n.ini + '</span><span><b>' + n.t + '</b><small>' + n.d + '</small></span><i aria-hidden="true"></i></a></li>';
    }).join('');
  }

  /* ---------- barre, bandeau, pied, onglets mobiles ---------- */
  function lien(href, ic, txt, cle) {
    return '<a href="' + href + '" aria-label="' + txt + '" title="' + txt + '"' + (cle === actif ? ' aria-current="page"' : '') + '>' + ico(ic) + '<span>' + txt + '</span></a>';
  }
  var accueil = moi ? 'compte.html' : 'index.html';
  var n0 = nonLus();
  var cloche = '<div class="zone"><button class="ib" type="button" data-cloche aria-haspopup="dialog" aria-expanded="false" aria-label="Notifications' + (n0 ? ', ' + n0 + ' non lues' : '') + '">' + ico('bell') + '<span class="pt" data-compte-notifs' + (n0 ? '' : ' hidden') + '>' + n0 + '</span></button>' +
    '<div class="pop" data-pop-cloche hidden role="dialog" aria-label="Notifications"><div class="pop__t"><b>Notifications</b><button type="button" data-tout-lu>Tout marquer comme lu</button></div><ul>' + listeNotifs() + '</ul></div></div>';
  var droiteCompte = moi
    ? '<div class="zone"><button class="ib ib--moi" type="button" data-menu-moi aria-haspopup="menu" aria-expanded="false" aria-label="Mon compte"><span class="ava ava--r" data-moi></span></button>' +
      '<div class="pop pop--menu" data-pop-moi hidden role="menu"><div class="pop__id"><span class="ava ava--r ava--s" data-moi></span><span><b data-moi-nom></b><small data-moi-poste></small></span></div><hr>' +
      '<a role="menuitem" href="compte.html">' + ico('home') + 'Mon accueil</a><a role="menuitem" href="profil.html">' + ico('user') + 'Mon profil</a><a role="menuitem" href="parametres.html">' + ico('gear') + 'Paramètres du profil</a><hr><button role="menuitem" type="button" data-sortir>' + ico('sortie') + 'Déconnexion</button></div></div>'
    : '<div class="bar__cta"><a class="btn btn--ghost btn--s" href="connexion.html">Connexion</a><a class="btn btn--s" href="inscription.html">Créer un compte</a></div><a class="btn btn--ghost btn--s mobile-seul" href="connexion.html">Connexion</a>';

  var bar = '<header class="bar"><div class="bar__in">' +
    '<a class="logo" href="' + accueil + '" style="color:#fff" aria-label="PME-Online, accueil"><img src="img/logo-mark-clair.svg" alt="" width="34" height="34"><span>PME<span>-Online</span></span></a>' +
    '<form class="rech" role="search" action="annuaire.html" method="get">' + ico('search', 'ico--s') + '<input type="search" name="q" placeholder="Entreprise, SIREN, métier, #sujet" aria-label="Rechercher"></form>' +
    '<nav class="nav" aria-label="Principale">' + lien(accueil, 'home', 'Accueil', 'accueil') + lien('reseau.html', 'reseau', 'Réseau', 'reseau') + lien('annuaire.html', 'annu', 'Annuaire', 'annuaire') + lien('forum.html', 'forum', 'Forum', 'forum') + lien('appels-d-offres.html', 'ao', 'Appels d\'offres', 'ao') + (moi ? lien('reseau.html#messages', 'msg', 'Messages', 'messages') : '') + '</nav>' +
    '<div class="bar__droite">' + cloche + droiteCompte + '</div></div></header>';

  var tabs = '<nav class="tabs" aria-label="Navigation mobile">' + tab(accueil, 'home', 'Accueil', 'accueil') + tab('reseau.html', 'reseau', 'Réseau', 'reseau') +
    '<a class="plus" href="' + (moi ? 'reseau.html?publier=1' : 'inscription.html') + '"><span class="ico-b">' + ico('plus') + '</span>Publier</a>' + tab('forum.html', 'forum', 'Forum', 'forum') + '<button type="button" class="tabs__plus" data-menu-plus aria-haspopup="dialog" aria-expanded="false">' + ico('annu') + 'Menu</button></nav>' +
    '<div class="feuille" data-feuille hidden><div class="feuille__c" role="dialog" aria-modal="true" aria-label="Menu"><div class="feuille__t"><b>Menu</b><button type="button" data-menu-fermer aria-label="Fermer le menu">' + ico('x') + '</button></div><ul>' +
    [['annuaire.html', 'annu', 'Annuaire des entreprises'], ['appels-d-offres.html', 'ao', 'Appels d\'offres'], moi ? ['reseau.html#messages', 'msg', 'Messages'] : null, ['devis.html', 'devis', 'Demander un devis'], ['guide.html', 'guide', 'Guide PME'], ['guide.html#academie', 'guide', 'Académie'], ['faq.html', 'info', 'FAQ'], moi ? ['profil.html', 'user', 'Mon profil'] : ['connexion.html', 'user', 'Connexion']].filter(Boolean).map(function (l) { return '<li><a href="' + l[0] + '">' + ico(l[1]) + l[2] + '</a></li>'; }).join('') + '</ul></div></div>';
  function tab(h, i, t, c) { return '<a href="' + h + '"' + (c === actif ? ' aria-current="page"' : '') + '>' + ico(i) + t + '</a>'; }

  var bandeau = moi
    ? '<section class="bandeau" aria-label="Vérification"><div class="bandeau__in"><div><h2>Faites vérifier votre entreprise</h2><p>Le badge bleu rassure vos futurs clients et ouvre l\'écriture sur le forum. Il est gratuit.</p></div><div class="bandeau__act"><a class="btn btn--jaune" href="verification.html">Commencer</a><a class="btn btn--ghost" href="profil.html">Mon profil</a></div></div></section>'
    : '<section class="bandeau" aria-label="Rejoindre"><div class="bandeau__in"><div><h2>Votre entreprise a sa place ici</h2><p>Annuaire gratuit, fil, forum, devis et appels d\'offres. Essayez d\'abord avec un compte de démonstration, sans rien saisir.</p></div><div class="bandeau__act"><a class="btn btn--jaune" href="inscription.html">Créer mon compte gratuit</a><button class="btn btn--ghost" type="button" data-demo-entrer>Essayer la démonstration</button></div></div></section>';

  var pied = '<footer class="pied"><div class="pied__in"><div><a class="logo" href="index.html" style="color:#fff"><img src="img/logo-mark-clair.svg" alt="" width="34" height="34"><span>PME<span style="color:var(--ciel)">-Online</span></span></a><p style="margin-top:12px;max-width:34ch;color:#C9D2E6">Le réseau des PME françaises : annuaire, fil, forum, devis et appels d\'offres.</p></div>' +
    '<div class="pied__cols"><div><h2>Réseau</h2><ul><li><a href="annuaire.html">Annuaire</a></li><li><a href="reseau.html">Fil et relations</a></li><li><a href="forum.html">Forum</a></li></ul></div>' +
    '<div><h2>Opportunités</h2><ul><li><a href="devis.html">Demander un devis</a></li><li><a href="appels-d-offres.html">Appels d\'offres</a></li><li><a href="verification.html">Badge bleu</a></li></ul></div>' +
    '<div><h2>Ressources</h2><ul><li><a href="guide.html">Guide PME</a></li><li><a href="guide.html#academie">Académie</a></li><li><a href="faq.html">FAQ</a></li></ul></div>' +
    '<div><h2>Compte</h2><ul><li><a href="connexion.html">Connexion</a></li><li><a href="inscription.html">Créer un compte</a></li><li><a href="profil.html">Mon profil</a></li></ul></div></div>' +
    '<p class="pied__bas">PME-Online, version de travail · 22/12/2026 · Toutes les entreprises et tous les chiffres sont fictifs.</p></div></footer>';

  var b = document.body, saut = document.querySelector('.sauter');
  if (saut) saut.insertAdjacentHTML('afterend', sprite + bar);
  else b.insertAdjacentHTML('afterbegin', sprite + '<a class="sauter" href="#contenu">Aller au contenu</a>' + bar);
  b.insertAdjacentHTML('beforeend', bandeau + pied + tabs);
  appliquerMoi();

  /* champs mot de passe : bouton Afficher / Masquer */
  document.querySelectorAll('input[type="password"]').forEach(function (inp) {
    var w = document.createElement('div'); w.className = 'mdp'; inp.parentNode.insertBefore(w, inp); w.appendChild(inp);
    var b = document.createElement('button'); b.type = 'button'; b.className = 'mdp__b'; b.textContent = 'Afficher'; b.setAttribute('aria-pressed', 'false'); b.setAttribute('aria-label', 'Afficher le mot de passe');
    b.addEventListener('click', function () { var on = inp.type === 'password'; inp.type = on ? 'text' : 'password'; b.textContent = on ? 'Masquer' : 'Afficher'; b.setAttribute('aria-pressed', String(on)); b.setAttribute('aria-label', on ? 'Masquer le mot de passe' : 'Afficher le mot de passe'); });
    w.appendChild(b);
  });

  /* menu mobile : tout ce qui n'a pas de place dans la barre du bas */
  (function () {
    var f = document.querySelector('[data-feuille]'), b = document.querySelector('[data-menu-plus]'); if (!f || !b) return;
    function ouvrir(o) { f.hidden = !o; b.setAttribute('aria-expanded', String(o)); document.body.style.overflow = o ? 'hidden' : ''; if (o) f.querySelector('a').focus(); else b.focus(); }
    b.addEventListener('click', function () { ouvrir(f.hidden); });
    f.addEventListener('click', function (e) { if (e.target === f || e.target.closest('[data-menu-fermer]') || e.target.closest('a')) ouvrir(false); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !f.hidden) ouvrir(false); });
  })();

  /* ---------- fenêtres flottantes : cloche et menu du compte ---------- */
  function fermerPops(sauf) {
    document.querySelectorAll('.pop').forEach(function (p) {
      if (p === sauf) return;
      p.hidden = true;
      var bt = p.parentNode.querySelector('button[aria-expanded]'); if (bt) bt.setAttribute('aria-expanded', 'false');
    });
  }
  function basculer(btn, pop) {
    var ouvrir = pop.hidden; fermerPops(pop);
    pop.hidden = !ouvrir; btn.setAttribute('aria-expanded', ouvrir ? 'true' : 'false');
  }
  var bc = document.querySelector('[data-cloche]'), pc = document.querySelector('[data-pop-cloche]');
  if (bc) bc.addEventListener('click', function (e) { e.stopPropagation(); basculer(bc, pc); });
  var bm = document.querySelector('[data-menu-moi]'), pm = document.querySelector('[data-pop-moi]');
  if (bm) bm.addEventListener('click', function (e) { e.stopPropagation(); basculer(bm, pm); });
  document.addEventListener('click', function (e) { if (!e.target.closest('.pop')) fermerPops(null); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') { var ouvert = document.querySelector('.pop:not([hidden])'); if (ouvert) { var bt = ouvert.parentNode.querySelector('button[aria-expanded]'); fermerPops(null); if (bt) bt.focus(); } } });
  function majNotifs() {
    var n = nonLus(), pt = document.querySelector('[data-compte-notifs]');
    if (pt) { pt.textContent = n; pt.hidden = !n; }
    if (bc) bc.setAttribute('aria-label', 'Notifications' + (n ? ', ' + n + ' non lues' : ''));
    if (pc) pc.querySelector('ul').innerHTML = listeNotifs();
  }
  if (pc) {
    pc.addEventListener('click', function (e) {
      var a = e.target.closest('[data-nid]');
      if (a) { var l = lus(); if (l.indexOf(a.getAttribute('data-nid')) < 0) { l.push(a.getAttribute('data-nid')); ecrire('pme-lus', l); } return; }
      if (e.target.closest('[data-tout-lu]')) { ecrire('pme-lus', NOTIFS.map(function (n) { return n.id; })); majNotifs(); }
    });
  }
  document.addEventListener('click', function (e) {
    if (e.target.closest('[data-sortir]')) { PME.sortir(); location.href = 'index.html'; }
    if (e.target.closest('[data-demo-entrer]')) { PME.demo(); location.href = 'compte.html'; }
  });

  /* ---------- vitrines et stories ---------- */
  var VITRINES = [
    { id: 'am', nom: 'Atelier Morel', ini: 'AM', cls: 'ava--prune', slides: [{ t: 'Plateau d\'accueil livré ce matin : chêne massif, huit semaines de l\'étude à la pose.', bg: 'bleu', img: 'img/ac-menuiserie.svg' }, { t: 'Nous cherchons un poseur de parquet pour janvier, deux chantiers à Villeurbanne.', bg: 'nuit' }] },
    { id: 'bq', nom: 'Brasserie du Quai', ini: 'BQ', cls: 'ava--nuit', slides: [{ t: 'Nouvelle carte d\'hiver à partir de ce soir.', bg: 'bleu', img: 'img/ac-brasserie.svg' }, { t: 'On cherche un fournisseur de bois de chauffe autour de Nantes.', bg: 'prune' }] },
    { id: 'dr', nom: 'Deux Rives', ini: 'DR', cls: '', slides: [{ t: 'Papier recyclé sur tous les catalogues de printemps.', bg: 'bleu', img: 'img/ac-imprimerie.svg' }] },
    { id: 'tv', nom: 'Transports Vasseur', ini: 'TV', cls: 'ava--jaune', vu: true, slides: [{ t: 'Deux tournées par semaine, Amiens, Lille, Rouen.', bg: 'jaune' }] },
    { id: 'ng', nom: 'Numérique Garonne', ini: 'NG', cls: 'ava--ciel', slides: [{ t: 'Astuce du jour : testez vos sauvegardes une fois par trimestre.', bg: 'nuit' }] },
    { id: 'md', nom: 'Maison Duval', ini: 'MD', cls: 'ava--prune', vu: true, slides: [{ t: 'Les galettes sont arrivées.', bg: 'bleu', img: 'img/ac-boulangerie.svg' }] },
    { id: 'ba', nom: 'Bureau Aubrac', ini: 'BA', cls: 'ava--nuit', slides: [{ t: 'Plan validé, chantier lancé en février.', bg: 'bleu', img: 'img/ac-bureau-etudes.svg' }] }
  ];
  function vus() { return lire('pme-vus') || []; }
  function mesStories() { return lire('pme-story') || []; }

  function bulleVit(v) {
    var vu = v.vu || vus().indexOf(v.id) > -1;
    return '<button class="v" type="button" data-story="' + v.id + '" aria-label="Voir la vitrine de ' + v.nom + '"><span class="vit__a' + (vu ? ' vit__a--vu' : '') + '"><span class="ava ' + v.cls + '">' + v.ini + '</span></span><span>' + v.nom + '</span></button>';
  }
  function construireVitrines() {
    document.querySelectorAll('[data-vitrines]').forEach(function (z) {
      var ms = mesStories();
      var premier = ms.length
        ? '<div class="vit__moi"><button class="v" type="button" data-story="moi" aria-label="Voir ma story"><span class="vit__a"><span class="ava" data-moi></span></span><span>Votre story</span></button><button class="vit__ajout" type="button" data-story-creer aria-label="Ajouter une story">' + ico('plus') + '</button></div>'
        : '<button class="v" type="button" data-story-creer aria-label="Créer ma story"><span class="vit__plus">' + ico('plus') + '</span><span>Votre story</span></button>';
      z.innerHTML = '<div class="vit-wrap"><div class="vit" role="list" tabindex="0" aria-label="Vitrines, faites défiler">' + premier + VITRINES.map(bulleVit).join('') + '</div></div>';
      var rail = z.querySelector('.vit');
      /* glisser à la souris */
      var bas = false, x0 = 0, s0 = 0, bouge = false;
      rail.addEventListener('pointerdown', function (e) { if (e.pointerType !== 'mouse' || e.button !== 0) return; bas = true; bouge = false; x0 = e.clientX; s0 = rail.scrollLeft; });
      document.addEventListener('pointermove', function (e) { if (!bas) return; var dx = e.clientX - x0; if (Math.abs(dx) > 5) { bouge = true; rail.classList.add('glisse'); } if (bouge) rail.scrollLeft = s0 - dx; });
      document.addEventListener('pointerup', function () { if (!bas) return; bas = false; rail.classList.remove('glisse'); });
      rail.addEventListener('click', function (e) { if (bouge) { e.stopPropagation(); e.preventDefault(); bouge = false; } }, true);
    });
    appliquerMoi();
  }
  construireVitrines();
  PME.api.get('stories').then(function (d) { if (d && d.vitrines) { VITRINES = d.vitrines; construireVitrines(); } }, function () {});

  /* visionneuse */
  var visio = null, cur = null, idx = 0, tempo = null, dernierFocus = null;
  function creerVisio() {
    visio = document.createElement('div'); visio.className = 'story'; visio.hidden = true;
    visio.setAttribute('role', 'dialog'); visio.setAttribute('aria-modal', 'true'); visio.setAttribute('aria-label', 'Vitrine');
    visio.innerHTML = '<div class="story__c"><div class="story__tete"><div class="story__barres"></div><div class="story__qui"><span class="ava ava--r"></span><span><span data-sq-nom></span><br><small>Vitrine · 24 h</small></span><button class="story__x" type="button" aria-label="Fermer">' + ico('x') + '</button></div></div><div class="story__bg"></div><button class="story__z story__z--g" type="button" aria-label="Précédent"></button><button class="story__z story__z--d" type="button" aria-label="Suivant"></button></div>';
    document.body.appendChild(visio);
    visio.addEventListener('click', function (e) { if (e.target === visio) fermerVisio(); });
    visio.querySelector('.story__x').addEventListener('click', fermerVisio);
    visio.querySelector('.story__z--g').addEventListener('click', function () { aller(idx - 1); });
    visio.querySelector('.story__z--d').addEventListener('click', function () { aller(idx + 1); });
    document.addEventListener('keydown', function (e) { if (visio.hidden) return; if (e.key === 'Escape') fermerVisio(); if (e.key === 'ArrowRight') aller(idx + 1); if (e.key === 'ArrowLeft') aller(idx - 1); });
  }
  function ouvrirVisio(a) {
    if (!visio) creerVisio();
    cur = a; dernierFocus = document.activeElement;
    var q = visio.querySelector('.story__qui .ava'); q.className = 'ava ava--r ' + (a.moi ? '' : a.cls); if (a.moi) q.setAttribute('data-moi', ''); else q.removeAttribute('data-moi'); q.textContent = a.ini;
    visio.querySelector('[data-sq-nom]').textContent = a.nom;
    visio.querySelector('.story__barres').innerHTML = a.slides.map(function () { return '<i><b></b></i>'; }).join('');
    visio.hidden = false; document.body.style.overflow = 'hidden';
    if (a.moi) appliquerMoi();
    aller(0);
    visio.querySelector('.story__x').focus();
    if (!a.moi) { var v = vus(); if (v.indexOf(a.id) < 0) { v.push(a.id); ecrire('pme-vus', v); } }
  }
  function fermerVisio() {
    if (!visio || visio.hidden) return;
    clearTimeout(tempo); visio.hidden = true; document.body.style.overflow = '';
    construireVitrines(); if (dernierFocus && dernierFocus.focus) { try { dernierFocus.focus(); } catch (e) {} }
  }
  function aller(i) {
    clearTimeout(tempo);
    if (i < 0) i = 0;
    if (i >= cur.slides.length) { fermerVisio(); return; }
    idx = i; var s = cur.slides[i], fond = visio.querySelector('.story__bg');
    var photo = s.img && s.img.indexOf('data:') === 0;
    fond.className = 'story__bg sc-' + s.bg + (s.img ? '' : ' story__bg--seul');
    fond.innerHTML = (s.img ? (photo ? '<img class="ph" src="' + s.img + '" alt="">' : '<img class="ill" src="' + s.img + '" alt="">') : '') + '<p class="story__txt"></p>';
    fond.querySelector('.story__txt').textContent = s.t;
    var bs = visio.querySelectorAll('.story__barres i');
    bs.forEach(function (el, k) { el.className = k < i ? 'fait' : ''; el.style.setProperty('--dur', '5s'); });
    if (!calme) {
      void visio.offsetWidth; bs[i].className = 'cours';
      tempo = setTimeout(function () { aller(i + 1); }, 5000);
    } else { bs[i].className = 'fait'; }
  }
  document.addEventListener('click', function (e) {
    var bt = e.target.closest('[data-story]');
    if (bt) {
      var id = bt.getAttribute('data-story');
      if (id === 'moi' && !mesStories().length) { ouvrirCreateur(); return; }
      if (id === 'moi') { var c = PME.compte(); ouvrirVisio({ moi: true, id: 'moi', nom: c ? c.prenom + ' ' + c.nom : 'Vous', ini: c ? PME.initiales(c) : 'V', cls: '', slides: mesStories() }); return; }
      var v = VITRINES.filter(function (x) { return x.id === id; })[0]; if (v) ouvrirVisio(v);
      return;
    }
    if (e.target.closest('[data-story-creer]')) ouvrirCreateur();
  });

  /* création d'une story */
  var dlg = null, coul = 'bleu', photoStory = '';
  function ouvrirCreateur() {
    if (!dlg) {
      dlg = document.createElement('div'); dlg.className = 'dlg'; dlg.hidden = true;
      dlg.innerHTML = '<form class="dlg__c" role="dialog" aria-modal="true" aria-labelledby="sc-t"><h2 id="sc-t">Nouvelle story</h2><p class="muted petit">Visible par vos relations pendant 24 h dans cette démonstration. Elle reste dans votre navigateur.</p>' +
        '<div><label for="sc-txt">Votre message</label><textarea id="sc-txt" maxlength="140" placeholder="Une actualité, une offre, une photo de chantier…" required></textarea></div>' +
        '<div><label id="sc-cl">Couleur de fond</label><div class="sc-choix" role="group" aria-labelledby="sc-cl"><button type="button" class="sc-bleu" data-c="bleu" aria-label="Bleu" aria-pressed="true"></button><button type="button" class="sc-prune" data-c="prune" aria-label="Prune" aria-pressed="false"></button><button type="button" class="sc-nuit" data-c="nuit" aria-label="Nuit" aria-pressed="false"></button><button type="button" class="sc-jaune" data-c="jaune" aria-label="Jaune-vert" aria-pressed="false"></button></div></div>' +
        '<div><label for="sc-ph">Photo (facultatif)</label><input id="sc-ph" type="file" accept="image/*"></div>' +
        '<div class="dlg__act"><button class="btn btn--ghost" type="button" data-sc-annuler>Annuler</button><button class="btn" type="submit">Publier la story</button></div></form>';
      document.body.appendChild(dlg);
      dlg.addEventListener('click', function (e) { if (e.target === dlg || e.target.closest('[data-sc-annuler]')) dlg.hidden = true; var c = e.target.closest('[data-c]'); if (c) { coul = c.getAttribute('data-c'); dlg.querySelectorAll('[data-c]').forEach(function (x) { x.setAttribute('aria-pressed', x === c); }); } });
      document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !dlg.hidden) dlg.hidden = true; });
      dlg.querySelector('#sc-ph').addEventListener('change', function (e) { var f = e.target.files[0]; photoStory = ''; if (f) PME.reduire(f, 720, function (u) { photoStory = u; }, false); });
      dlg.querySelector('form').addEventListener('submit', function (e) {
        e.preventDefault();
        var t = dlg.querySelector('#sc-txt').value.trim(); if (!t) return;
        var l = mesStories(); l.push({ t: t, bg: coul, img: photoStory || '' }); l = l.slice(-5);
        if (!ecrire('pme-story', l)) { l[l.length - 1].img = ''; ecrire('pme-story', l); }
        dlg.hidden = true; dlg.querySelector('#sc-txt').value = ''; dlg.querySelector('#sc-ph').value = ''; photoStory = '';
        construireVitrines();
      });
    }
    dlg.hidden = false; dlg.querySelector('#sc-txt').focus();
  }

  /* ---------- filtres, onglets, étapes, formulaires de démonstration ---------- */
  document.querySelectorAll('[data-liste]').forEach(function (l) {
    var items = l.querySelectorAll('[data-tags]'), vide = l.parentNode.querySelector('.vide');
    var chips = document.querySelectorAll('[data-filtre]'), q = document.querySelector('[data-q]');
    function maj() {
      var on = [].filter.call(chips, function (c) { return c.getAttribute('aria-pressed') === 'true'; }).map(function (c) { return c.getAttribute('data-filtre'); });
      var t = q ? q.value.trim().toLowerCase() : '', n = 0;
      items.forEach(function (it) {
        var tags = ' ' + it.getAttribute('data-tags') + ' ';
        var okc = on.every(function (f) { return tags.indexOf(' ' + f + ' ') > -1; });
        var okt = !t || (it.getAttribute('data-t') || it.textContent).toLowerCase().indexOf(t) > -1;
        it.hidden = !(okc && okt); if (!it.hidden) n++;
      });
      if (vide) vide.hidden = n > 0;
      var c = document.querySelector('[data-compte]'); if (c) c.textContent = n;
    }
    chips.forEach(function (c) { c.addEventListener('click', function () { c.setAttribute('aria-pressed', c.getAttribute('aria-pressed') === 'true' ? 'false' : 'true'); maj(); }); });
    if (q) { q.addEventListener('input', maj); var p = new URLSearchParams(location.search).get('q'); if (p) q.value = p; }
    maj();
  });

  document.querySelectorAll('[data-onglets]').forEach(function (o) {
    var bs = o.querySelectorAll('[data-cible]');
    bs.forEach(function (bt) { bt.addEventListener('click', function () {
      bs.forEach(function (x) { x.setAttribute('aria-selected', x === bt ? 'true' : 'false'); var el = document.getElementById(x.getAttribute('data-cible')); if (el) el.hidden = x !== bt; });
    }); });
  });

  document.querySelectorAll('[data-etapes]').forEach(function (f) {
    var et = f.querySelectorAll('.etape'), pts = f.querySelectorAll('.steps li'), i = 0;
    function aff() { et.forEach(function (e, k) { e.hidden = k !== i; }); pts.forEach(function (p, k) { p.classList.toggle('on', k <= i); }); }
    f.addEventListener('click', function (e) {
      var s = e.target.closest('[data-suivant]'), p = e.target.closest('[data-precedent]');
      if (s) { i = Math.min(i + 1, et.length - 1); aff(); f.scrollIntoView({ behavior: 'smooth', block: 'start' }); }
      if (p) { i = Math.max(i - 1, 0); aff(); }
    });
    aff();
  });

  document.querySelectorAll('form[data-demo]').forEach(function (f) {
    f.addEventListener('submit', function (e) {
      e.preventDefault();
      var ok = f.parentNode.querySelector('.ok') || f.querySelector('.ok');
      if (ok) { ok.classList.add('on'); ok.setAttribute('tabindex', '-1'); ok.focus(); }
    });
  });

  /* Utile / Suivre : sur l'accueil, social.js s'en charge. */
  if (!document.querySelector('script[src*="social.js"]')) {
    document.querySelectorAll('[data-like]').forEach(function (bt) { bt.addEventListener('click', function () { bt.setAttribute('aria-pressed', bt.getAttribute('aria-pressed') === 'true' ? 'false' : 'true'); }); });
    document.querySelectorAll('[data-suivre]').forEach(function (bt) { bt.addEventListener('click', function () { var on = bt.getAttribute('aria-pressed') !== 'true'; bt.setAttribute('aria-pressed', on); bt.textContent = on ? (bt.getAttribute('data-oui') || 'Suivi') : (bt.getAttribute('data-non') || 'Suivre'); }); });
  }

  var msg = document.querySelector('.msg');
  if (msg) {
    var lb = msg.querySelectorAll('.msg__l button'), fils = msg.querySelectorAll('.msg__fil');
    lb.forEach(function (bt, k) { bt.addEventListener('click', function () { lb.forEach(function (x, j) { x.setAttribute('aria-selected', j === k); fils[j].hidden = j !== k; }); }); });
    var fm = msg.querySelector('form');
    if (fm) fm.addEventListener('submit', function (e) { e.preventDefault(); var i = fm.querySelector('input'); if (!i.value.trim()) return; var vis = [].filter.call(fils, function (x) { return !x.hidden; })[0]; var d = document.createElement('div'); d.className = 'bulle bulle--moi'; d.textContent = i.value; vis.appendChild(d); i.value = ''; });
  }
})();
