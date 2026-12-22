/* PME-Online : fil du réseau. Lisible sans compte ; avec un compte, le classement s'adapte
   aux secteurs choisis, aux entreprises suivies et à ce que vous lisez / aimez.
   Tout se calcule dans le navigateur à partir de api/publications.json. Rien n'est envoyé. */
(function () {
  'use strict';
  var zone = document.querySelector('[data-fil]');
  if (!zone || !window.PME) return;

  function lire(k, d) { try { var v = JSON.parse(localStorage.getItem(k)); return v == null ? d : v; } catch (e) { return d; } }
  function ecrire(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
  function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }

  var compte = PME.compte(), connecte = !!compte;
  var etat = { pubs: [], secteurs: [], onglet: 'pour', ordre: [], raisons: {}, tag: '', ent: {} };
  var FICHES = { jm: 'am' };   /* un auteur qui parle au nom d'une entreprise renvoie vers sa fiche */
  function norm(t) { return String(t || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]/g, ''); }

  var interets = function () { return lire('pme-interets', []); };
  var suivis = function () { return lire('pme-suivis', []); };
  var likes = function () { return lire('pme-likes', []); };
  var inutiles = function () { return lire('pme-inutiles', []); };
  var comsDe = function (id) { return (lire('pme-coms', {})[id]) || []; };
  function fiche(a) { var id = FICHES[a.id] || a.id; return etat.ent[id] ? 'entreprise.html?id=' + id : (a.id === 'gp' ? 'guide.html' : ''); }
  function baseInutiles(p) { return p.stats.inutiles != null ? p.stats.inutiles : Math.round(p.stats.utiles / 14); }
  var hab = function () { return lire('pme-hab', { tags: {}, secteurs: {}, types: {} }); };
  var mesPosts = function () { return lire('pme-mes-posts', []); };
  function nomSecteur(id) { var s = etat.secteurs.filter(function (x) { return x.id === id; })[0]; return s ? s.nom : id; }
  function parId(id) { return etat.pubs.filter(function (p) { return p.id === id; })[0]; }

  /* ---------- habitudes ---------- */
  function noter(p, w) {
    if (!connecte || !p) return;
    var h = hab();
    p.tags.forEach(function (t) { h.tags[t] = Math.max(0, (h.tags[t] || 0) + w); });
    h.secteurs[p.secteur] = Math.max(0, (h.secteurs[p.secteur] || 0) + w);
    h.types[p.type] = Math.max(0, (h.types[p.type] || 0) + w);
    ecrire('pme-hab', h);
  }

  /* ---------- classement ---------- */
  function classer(liste) {
    var sv = suivis(), it = interets(), h = hab(), lk = likes(), dk = inutiles();
    return liste.map(function (p) {
      var s = 10 - Math.min(p.h, 96) / 10 + Math.log(1 + p.stats.utiles), raisons = [];
      if (connecte) {
        if (sv.indexOf(p.auteur.id) > -1) { s += 6; raisons.push('Vous suivez ' + p.auteur.nom); }
        if (it.indexOf(p.secteur) > -1) { s += 4; raisons.push('Secteur choisi : ' + nomSecteur(p.secteur)); }
        var bt = 0, top = '';
        p.tags.forEach(function (t) { var v = h.tags[t] || 0; if (v > bt) { bt = v; top = t; } });
        s += Math.min(6, bt * 1.5);
        if (bt >= 2) raisons.push('Vous lisez souvent #' + top);
        s += Math.min(5, (h.secteurs[p.secteur] || 0) * 1.2);
        s += Math.min(3, (h.types[p.type] || 0) * 0.8);
        if (lk.indexOf(p.id) > -1) s -= 2;
        if (dk.indexOf(p.id) > -1) s -= 8;
      }
      return { p: p, s: s, raison: connecte ? (raisons[0] || 'Populaire en ce moment') : '' };
    }).sort(function (a, b) { return b.s - a.s; });
  }

  function toutes() {
    var c = PME.compte(), mp = mesPosts().map(function (m) { m.auteur = { id: 'moi', moi: true, nom: c ? c.prenom + ' ' + c.nom : 'Vous', ini: c ? PME.initiales(c) : 'V', cls: '', meta: c ? c.poste + ' · ' + c.entreprise : '', verifie: false }; return m; });
    return mp.concat(etat.pubs);
  }

  function filtrer(liste) {
    if (etat.tag) liste = liste.filter(function (p) { return (p.tags || []).some(function (t) { return norm(t) === etat.tag; }); });
    if (etat.onglet === 'abo') { var sv = suivis(); return liste.filter(function (p) { return sv.indexOf(p.auteur.id) > -1 || p.auteur.moi; }); }
    if (etat.onglet === 'ao') return liste.filter(function (p) { return p.type === 'ao'; });
    if (etat.onglet === 'forum') return liste.filter(function (p) { return p.type === 'forum'; });
    return liste;
  }

  /* ---------- rendu ---------- */
  function quand(h) { return h < 1 ? 'à l\'instant' : h < 24 ? 'il y a ' + h + ' h' : 'il y a ' + Math.round(h / 24) + ' j'; }
  function avatar(a) {
    if (a.moi) return '<div class="ava ava--s ava--r" data-moi></div>';
    var f = fiche(a), d = '<div class="ava ava--s ' + a.cls + '">' + esc(a.ini) + '</div>';
    return f ? '<a class="post__ava" data-lien href="' + f + '" aria-label="Fiche de ' + esc(a.nom) + '">' + d + '</a>' : d;
  }
  function nomAuteur(a) { var f = fiche(a); return f ? '<a class="post__nom" data-lien href="' + f + '">' + esc(a.nom) + '</a>' : esc(a.nom); }
  function postHTML(x) {
    var p = x.p, a = p.auteur, liked = likes().indexOf(p.id) > -1, disliked = inutiles().indexOf(p.id) > -1, suivi = suivis().indexOf(a.id) > -1;
    var tete = '<header class="post__tete">' + avatar(a) + '<div><b>' + nomAuteur(a) + (a.verifie ? ' <img class="verif" src="img/sceau-mini.svg" alt="Entreprise vérifiée">' : '') + '</b><small>' + esc(a.meta) + ' · ' + quand(p.h) + '</small></div>';
    if (p.type === 'ao') tete += '<span class="chip" style="margin-left:auto">Appel d\'offres</span>';
    else if (p.type === 'forum') tete += '<span class="chip chip--b" style="margin-left:auto">Forum</span>';
    else if (!a.moi && a.id !== 'gp') tete += '<button class="btn btn--ghost btn--s suivre" type="button" data-act="suivre" data-auteur="' + a.id + '" aria-pressed="' + suivi + '">' + (suivi ? 'Suivi' : 'Suivre') + '</button>';
    tete += '</header>';
    var raison = x.raison ? '<p class="raison">' + ico('info', 'ico--s') + esc(x.raison) + '</p>' : '';
    var corps = '';
    if (p.type === 'actu') {
      corps = '<p class="post__txt">' + esc(p.texte) + '</p>' + (p.image ? '<div class="post__img post__img--duo"><img src="' + p.image + '" alt="" width="1200" height="675" loading="lazy"></div>' : '');
    } else if (p.type === 'ao') {
      corps = '<div class="ao"><h3 class="ao__t">' + esc(p.titre) + '</h3><div class="ao__m"><span>Secteur <b>' + esc(p.ao.secteur) + '</b></span><span>Zone <b>' + esc(p.ao.zone) + '</b></span><span>Budget indicatif <b>' + esc(p.ao.budget) + '</b></span></div><div class="jauge" role="img" aria-label="Temps restant"><i style="width:' + p.ao.jauge + '%"></i></div><div class="ao__f"><span class="petit muted">Clôture le ' + p.ao.cloture + ' · ' + p.ao.reponses + ' réponses</span><a class="btn btn--s" data-lien href="appel-d-offres.html">Voir et répondre</a></div></div>';
    } else if (p.type === 'forum') {
      var e = p.forum.extrait;
      corps = '<div class="fo"><div class="fo__v"><button type="button" data-act="voter" aria-label="Voter pour">' + ico('haut', 'ico--s') + '</button><span>' + p.forum.votes + '</span><button type="button" data-act="voter" aria-label="Voter contre">' + ico('bas', 'ico--s') + '</button></div><div class="fo__c"><h3><a data-lien href="sujet.html">' + esc(p.titre) + '</a></h3><p class="muted">' + esc(p.texte) + '</p><div class="rep"><div class="ava ava--s ava--r ava--nuit">' + esc(e.ini) + '</div><p><b>' + esc(e.nom) + '</b>' + esc(e.texte) + '</p></div></div></div>';
    } else if (p.type === 'sondage') {
      corps = '<p class="post__txt">' + esc(p.texte) + '</p><div class="sond" data-sond>' + p.sondage.map(function (o) { return '<button type="button" data-act="sondage" data-p="' + o.p + '"><i></i><span>' + esc(o.l) + '</span><span class="pc"></span></button>'; }).join('') + '</div>';
    } else if (p.type === 'guide') {
      corps = '<a class="art" data-lien href="guide.html"><span class="art__w"><img src="' + p.image + '" alt="" width="1200" height="525" loading="lazy"></span><div><b>' + esc(p.titre) + '</b><span class="muted petit">' + esc(p.texte) + '</span></div></a>';
    }
    var tags = p.tags && p.tags.length ? '<div class="tags">' + p.tags.map(function (t) { return '<a href="reseau.html?tag=' + encodeURIComponent(t) + '" data-act="tag" data-tag="' + esc(t) + '"' + (norm(t) === etat.tag ? ' aria-current="true"' : '') + '>#' + esc(t) + '</a>'; }).join('') + '</div>' : '';
    var cs = comsDe(p.id).length;
    var actions = '<div class="stats"><span><span data-u>' + (p.stats.utiles + (liked ? 1 : 0)) + '</span> utiles · <span data-i>' + (baseInutiles(p) + (disliked ? 1 : 0)) + '</span> inutiles</span><span><span data-c>' + (p.stats.coms + cs) + '</span> commentaires · <span data-p>' + p.stats.parts + '</span> partages</span></div>' +
      '<div class="act" role="group" aria-label="Réactions"><button type="button" data-act="like" aria-pressed="' + liked + '">' + ico('utile') + '<span>Utile</span></button><button type="button" data-act="inutile" aria-pressed="' + disliked + '">' + ico('inutile') + '<span>Inutile</span></button><button type="button" data-act="commenter" aria-expanded="false">' + ico('com') + '<span>Commenter</span></button><button type="button" data-act="partager" aria-expanded="false">' + ico('part') + '<span>Partager</span></button>' + (connecte ? '<button type="button" data-act="message">' + ico('env') + '<span>Message</span></button>' : '') + '</div>';
    return '<article class="carte post" data-id="' + p.id + '" aria-label="Publication de ' + esc(a.nom) + '">' + tete + raison + corps + tags + actions + '<div class="partage" data-part hidden></div><div class="coms" data-coms hidden>' + (p.stats.coms > 3 ? '<p class="com__plus">' + (p.stats.coms - 3) + ' autres commentaires dans la discussion</p>' : '') + comsAutres(p).map(autreHTML).join('') + comsDe(p.id).map(comHTML).join('') + '</div></article>';
  }

  var VOIX = [['Claire Lefèvre', 'CL', 'ava--prune'], ['Paul Vasseur', 'PV', 'ava--jaune'], ['Élise Marchand', 'EM', 'ava--jaune'], ['Nicolas Garonne', 'NG', 'ava--ciel'], ['Marie Duval', 'MD', 'ava--prune'], ['Julien Morel', 'JM', '']];
  var PAROLES = ['Merci pour le partage, très utile.', 'On a le même besoin chez nous, je vous écris.', 'Bien vu. Avez-vous un modèle à partager ?', 'Félicitations à toute l\'équipe.', 'Même retour d\'expérience de notre côté.', 'Pouvez-vous préciser les délais ?', 'Je relaie auprès de mon réseau.', 'Intéressant, merci d\'en parler.'];
  function comsAutres(p) {
    var k = parseInt(String(p.id).replace(/\D/g, ''), 10) || 1, n = Math.min(3, p.stats.coms), r = [];
    for (var i = 0; i < n; i++) { var v = VOIX[(k + i * 2) % VOIX.length]; r.push({ nom: v[0], ini: v[1], cls: v[2], t: PAROLES[(k * 3 + i * 5) % PAROLES.length], h: (i + 1) * 3 + k % 5, j: (k * 7 + i * 11) % 19 + 1 }); }
    return r;
  }
  function autreHTML(c) { return '<div class="com"><div class="ava ava--s ava--r ' + c.cls + '">' + esc(c.ini) + '</div><div><p class="com__b"><b>' + esc(c.nom) + '</b> ' + esc(c.t) + '</p><p class="com__m"><span>il y a ' + c.h + ' h</span><button type="button" data-act="jaime" aria-pressed="false"><span data-j>' + c.j + '</span> J\'aime</button><button type="button" data-act="repondre" data-nom="' + esc(c.nom) + '">Répondre</button></p></div></div>'; }
  function comHTML(t) { return '<div class="com"><div class="ava ava--s ava--r" data-moi></div><div><p class="com__b"><b data-moi-nom></b> ' + esc(t) + '</p><p class="com__m"><span>à l\'instant</span></p></div></div>'; }

  var obs = null;
  function observer() {
    if (!connecte || !('IntersectionObserver' in window)) return;
    if (obs) obs.disconnect();
    var minuteurs = {};
    obs = new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        var id = e.target.getAttribute('data-id');
        if (e.intersectionRatio >= 0.6) { if (!minuteurs[id] && !e.target.__vu) minuteurs[id] = setTimeout(function () { e.target.__vu = true; noter(parId(id), 0.4); }, 2000); }
        else if (minuteurs[id]) { clearTimeout(minuteurs[id]); minuteurs[id] = null; }
      });
    }, { threshold: [0.6] });
    zone.querySelectorAll('.post').forEach(function (n) { obs.observe(n); });
  }

  function calculerOrdre() {
    var o = classer(filtrer(toutes()));
    /* mes propres publications restent en tête du fil */
    etat.ordre = o.filter(function (x) { return x.p.auteur.moi; }).concat(o.filter(function (x) { return !x.p.auteur.moi; }));
  }
  function dessiner() {
    var liste = etat.ordre;
    var vide = '';
    if (!liste.length) {
      vide = etat.tag ? '<div class="carte vide">Aucune publication avec <b>#' + esc(etat.tagLib) + '</b> dans cet onglet. <button class="lien" type="button" data-tag-retirer>Retirer le filtre</button></div>' : etat.onglet === 'abo'
        ? '<div class="carte vide">' + (connecte ? 'Vous ne suivez encore personne. Appuyez sur « Suivre » sur une publication ou dans l\'<a href="annuaire.html" style="color:var(--bleu);font-weight:700">annuaire</a>.' : 'Connectez-vous pour retrouver ici les entreprises que vous suivez.') + '</div>'
        : '<div class="carte vide">Rien à afficher pour le moment.</div>';
    }
    var intro = '';
    if (connecte && !interets().length && etat.onglet === 'pour') {
      intro = '<section class="carte bloc" aria-label="Personnaliser"><h2>Personnalisez votre fil</h2><p class="muted">Choisissez vos secteurs. Ensuite, le fil apprend de ce que vous suivez, aimez et lisez.</p>' + chipsSecteurs() + '</section>';
    }
    var bandeauInfo = '<p class="petit muted fil-info">' + (connecte ? 'Classé selon vos secteurs, vos suivis et ce que vous lisez.' : 'Vous lisez le fil public, classé par fraîcheur et popularité.') + ' <button class="lien" type="button" data-act="actualiser">Actualiser</button></p>';
    zone.innerHTML = bandeauInfo + intro + vide + liste.map(postHTML).join('');
    PME.appliquer(); observer();
    reglages();
    if (typeof filtreUI === 'function') filtreUI();
  }

  function chipsSecteurs() {
    var it = interets();
    return '<div class="chips chips--ligne" role="group" aria-label="Secteurs">' + etat.secteurs.map(function (s) { return '<button type="button" data-act="secteur" data-s="' + s.id + '" aria-pressed="' + (it.indexOf(s.id) > -1) + '">' + esc(s.nom) + '</button>'; }).join('') + '</div>';
  }

  function reglages() {
    var z = document.querySelector('[data-fil-reglages]'); if (!z) return;
    if (!connecte) {
      z.innerHTML = '<section class="carte bloc"><h2>Un fil à votre image</h2><p class="muted">Sans compte, vous lisez le fil public. Avec un compte, il se classe selon vos secteurs, les entreprises que vous suivez et ce que vous lisez.</p><div class="btns"><a class="btn btn--s" href="inscription.html">Créer un compte</a><button class="btn btn--ghost btn--s" type="button" data-demo-entrer>Essayer la démo</button></div></section>';
      return;
    }
    var h = hab(), top = Object.keys(h.tags).filter(function (t) { return h.tags[t] >= 1; }).sort(function (a, b) { return h.tags[b] - h.tags[a]; }).slice(0, 5);
    z.innerHTML = '<section class="carte bloc"><h2>Votre fil s\'adapte</h2><p class="petit muted">Vos secteurs</p>' + chipsSecteurs() +
      '<p class="petit muted" style="margin-top:6px">Ce que vous lisez le plus</p>' + (top.length ? '<div class="tags" style="margin-top:0">' + top.map(function (t) { return '<span class="tag">#' + esc(t) + '</span>'; }).join('') + '</div>' : '<p class="petit">Aimez, suivez et lisez : le fil apprend de vos choix.</p>') +
      '<button class="btn btn--ghost btn--s" type="button" data-act="reset" style="justify-self:start">Réinitialiser ma personnalisation</button></section>';
  }

  /* ---------- message pour les visiteurs ---------- */
  var toast = null, tt = null;
  function inviter(msg) {
    if (!toast) { toast = document.createElement('div'); toast.className = 'toast'; toast.setAttribute('role', 'status'); document.body.appendChild(toast); }
    toast.innerHTML = '<span>' + esc(msg) + '</span><a class="btn btn--jaune btn--s" href="inscription.html">Créer un compte</a><button class="btn btn--ghost btn--s" type="button" data-demo-entrer>Essayer la démo</button>';
    toast.classList.add('on'); clearTimeout(tt); tt = setTimeout(function () { toast.classList.remove('on'); }, 8000);
  }

  /* ---------- retour visible (sans compte requis) ---------- */
  function dire(msg) {
    if (!toast) { toast = document.createElement('div'); toast.className = 'toast'; toast.setAttribute('role', 'status'); document.body.appendChild(toast); }
    toast.innerHTML = '<span>' + esc(msg) + '</span>';
    toast.classList.add('on'); clearTimeout(tt); tt = setTimeout(function () { toast.classList.remove('on'); }, 3200);
  }
  function copier(texte, champ) {
    return new Promise(function (ok) {
      function repli() {
        try { champ.focus(); champ.select(); champ.setSelectionRange(0, 9999); ok(document.execCommand('copy')); } catch (e) { ok(false); }
      }
      if (navigator.clipboard && window.isSecureContext) navigator.clipboard.writeText(texte).then(function () { ok(true); }, repli); else repli();
    });
  }

  /* ---------- filtre par hashtag ---------- */
  var formTag = document.querySelector('[data-tag-form]'), champTag = document.querySelector('[data-tag-q]'), repTag = document.querySelector('[data-tag-actif]');
  etat.tagLib = '';
  function majUrl() {
    try { var u = new URL(location.href); if (etat.tag) u.searchParams.set('tag', etat.tagLib || etat.tag); else u.searchParams.delete('tag'); history.replaceState(null, '', u.pathname + u.search + u.hash); } catch (e) {}
  }
  function filtreUI() {
    if (champTag && document.activeElement !== champTag) champTag.value = etat.tagLib;
    if (!repTag) return;
    if (!etat.tag) { repTag.hidden = true; repTag.innerHTML = ''; return; }
    var n = etat.ordre.length;
    repTag.hidden = false;
    repTag.innerHTML = '<span class="filtre-actif__t">Filtre : <b>#' + esc(etat.tagLib) + '</b> · ' + n + ' publication' + (n > 1 ? 's' : '') + '</span><button class="btn btn--ghost btn--s" type="button" data-tag-retirer>Retirer le filtre</button>';
  }
  function appliquerTag(t, defiler) {
    etat.tagLib = String(t || '').replace(/^#+/, '').trim();
    etat.tag = norm(etat.tagLib);
    if (!etat.tag) etat.tagLib = '';
    majUrl(); calculerOrdre(); dessiner(); filtreUI();
    if (defiler) { var cible = document.querySelector('[data-fil-onglets]') || zone; cible.scrollIntoView({ block: 'start', behavior: calme ? 'auto' : 'smooth' }); }
  }
  var calme = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (formTag) formTag.addEventListener('submit', function (e) { e.preventDefault(); appliquerTag(champTag.value, true); });
  document.addEventListener('click', function (e) {
    var l = e.target.closest('[data-tag-lien]');
    if (l) {
      e.preventDefault();
      var t0 = document.querySelector('[data-cible="p-fil"]'); if (t0 && t0.getAttribute('aria-selected') !== 'true') t0.click();
      appliquerTag(l.getAttribute('data-tag-lien'), true); return;
    }
    if (e.target.closest('[data-tag-retirer]')) appliquerTag('', false);
  });

  /* ---------- réactions : Utile / Inutile, exclusives ---------- */
  function reagir(art, p, type) {
    var lk = likes(), dk = inutiles(), id = p.id, aL = lk.indexOf(id) > -1, aD = dk.indexOf(id) > -1;
    if (type === 'like') {
      if (aL) { lk.splice(lk.indexOf(id), 1); noter(p, -2); }
      else { lk.push(id); noter(p, 2); if (aD) { dk.splice(dk.indexOf(id), 1); noter(p, 1.5); } }
    } else {
      if (aD) { dk.splice(dk.indexOf(id), 1); noter(p, 1.5); }
      else { dk.push(id); noter(p, -1.5); if (aL) { lk.splice(lk.indexOf(id), 1); noter(p, -2); } }
    }
    ecrire('pme-likes', lk); ecrire('pme-inutiles', dk);
    var nL = lk.indexOf(id) > -1, nD = dk.indexOf(id) > -1;
    var bl = art.querySelector('[data-act="like"]'), bd = art.querySelector('[data-act="inutile"]');
    bl.setAttribute('aria-pressed', nL); bd.setAttribute('aria-pressed', nD);
    var cible = type === 'like' ? bl : bd; cible.classList.remove('rebond'); void cible.offsetWidth; cible.classList.add('rebond');
    art.querySelector('[data-u]').textContent = p.stats.utiles + (nL ? 1 : 0);
    art.querySelector('[data-i]').textContent = baseInutiles(p) + (nD ? 1 : 0);
  }

  /* ---------- actions ---------- */
  zone.addEventListener('click', function (e) {
    var el = e.target.closest('[data-act],[data-lien]'); if (!el) return;
    var art = el.closest('.post'), p = art ? parId(art.getAttribute('data-id')) || toutes().filter(function (m) { return m.id === art.getAttribute('data-id'); })[0] : null;
    if (el.hasAttribute('data-lien')) { noter(p, 1.5); return; }
    var act = el.getAttribute('data-act');
    if (act === 'envoyer-msg') return;
    if (act === 'actualiser') { calculerOrdre(); dessiner(); return; }
    if (act === 'secteur') { var it = interets(), s = el.getAttribute('data-s'), i = it.indexOf(s); if (i < 0) it.push(s); else it.splice(i, 1); ecrire('pme-interets', it); calculerOrdre(); dessiner(); return; }
    if (act === 'reset') { ecrire('pme-hab', { tags: {}, secteurs: {}, types: {} }); ecrire('pme-interets', []); calculerOrdre(); dessiner(); return; }
    if (act === 'tag') { e.preventDefault(); noter(p, 1); appliquerTag(el.getAttribute('data-tag'), true); return; }
    if (act === 'partager') {
      var pan = art.querySelector('[data-part]'), id0 = art.getAttribute('data-id');
      var u = location.href.split('#')[0].split('?')[0] + '#' + id0;
      if (!pan.firstChild) {
        pan.innerHTML = '<label class="petit muted" for="lien-' + id0 + '">Lien de cette publication</label><div class="partage__l"><input id="lien-' + id0 + '" type="text" readonly value="' + esc(u) + '"><button class="btn btn--s" type="button" data-act="copier">Copier le lien</button></div>' +
          (connecte ? '<a class="btn btn--ghost btn--s" data-act="envoyer-msg" href="reseau.html#messages">Envoyer par message</a>' : '<p class="petit muted">Pour l\'envoyer par message, <a href="inscription.html" style="color:var(--bleu);font-weight:700">créez un compte</a>.</p>');
      }
      pan.hidden = !pan.hidden; el.setAttribute('aria-expanded', String(!pan.hidden));
      if (!pan.hidden) { var ch = pan.querySelector('input'); ch.focus(); ch.select(); }
      return;
    }
    if (act === 'copier') {
      var ch2 = el.parentNode.querySelector('input');
      copier(ch2.value, ch2).then(function (ok) {
        if (ok) {
          dire('Lien copié dans le presse-papiers');
          el.textContent = 'Lien copié';
          if (!art.__part) { art.__part = true; var np = art.querySelector('[data-p]'); if (np) np.textContent = (+np.textContent) + 1; }
        } else dire('Copie bloquée par le navigateur : le lien est sélectionné, faites Ctrl+C.');
      });
      return;
    }
    if (act === 'commenter') {
      var c = art.querySelector('[data-coms]');
      if (connecte && !c.querySelector('form')) c.insertAdjacentHTML('beforeend', '<form class="coms__f"><div class="ava ava--s ava--r" data-moi></div><input type="text" placeholder="Ajouter un commentaire…" aria-label="Commentaire" required><button class="btn btn--s" type="submit">Publier</button></form>');
      if (!connecte && !c.querySelector('.com__n')) c.insertAdjacentHTML('beforeend', '<p class="com__n petit muted">Pour commenter, <a href="inscription.html" style="color:var(--bleu);font-weight:700">créez un compte gratuit</a> ou <button class="lien" type="button" data-demo-entrer>essayez la démo</button>.</p>');
      c.hidden = !c.hidden; el.setAttribute('aria-expanded', String(!c.hidden)); PME.appliquer();
      if (!c.hidden) { noter(p, 1); var inp = c.querySelector('input'); if (inp) inp.focus(); }
      return;
    }
    if (act === 'jaime') { var on = el.getAttribute('aria-pressed') !== 'true'; el.setAttribute('aria-pressed', on); var nj = el.querySelector('[data-j]'); nj.textContent = (+nj.textContent) + (on ? 1 : -1); return; }
    if (act === 'repondre') { var c2 = art.querySelector('[data-coms]'), i2 = c2.querySelector('input'); if (i2) { i2.value = '@' + el.getAttribute('data-nom') + ' '; i2.focus(); } else inviter('Pour répondre, créez un compte gratuit.'); return; }
    if (!connecte) { inviter('Pour ' + ({ like: 'réagir', inutile: 'réagir', suivre: 'suivre cette entreprise', commenter: 'commenter', message: 'écrire en privé', voter: 'voter', sondage: 'répondre au sondage' }[act] || 'continuer') + ', créez un compte gratuit.'); return; }
    if (act === 'like' || act === 'inutile') {
      reagir(art, p, act);
    } else if (act === 'suivre') {
      var sv = suivis(), a = el.getAttribute('data-auteur'), j = sv.indexOf(a), oui = j < 0;
      if (oui) sv.push(a); else sv.splice(j, 1); ecrire('pme-suivis', sv);
      zone.querySelectorAll('[data-act="suivre"][data-auteur="' + a + '"]').forEach(function (b) { b.setAttribute('aria-pressed', oui); b.textContent = oui ? 'Suivi' : 'Suivre'; });
      noter(p, oui ? 3 : -3);
    } else if (act === 'commenter') {
      var c = art.querySelector('[data-coms]');
      if (!c.querySelector('form')) c.insertAdjacentHTML('beforeend', '<form class="coms__f"><div class="ava ava--s ava--r" data-moi></div><input type="text" placeholder="Écrire un commentaire" aria-label="Commentaire" required><button class="btn btn--s" type="submit">Publier</button></form>');
      c.hidden = !c.hidden; el.setAttribute('aria-expanded', String(!c.hidden)); PME.appliquer();
      if (!c.hidden) { noter(p, 1); c.querySelector('input').focus(); }
    } else if (act === 'message') {
      location.hash = '#messages';
    } else if (act === 'sondage') {
      var so = el.closest('[data-sond]'); if (so.hasAttribute('data-vote')) return;
      so.setAttribute('data-vote', ''); el.setAttribute('aria-pressed', 'true');
      so.querySelectorAll('button').forEach(function (b) { var q = b.getAttribute('data-p'); b.querySelector('i').style.width = q + '%'; b.querySelector('.pc').textContent = q + ' %'; });
      noter(p, 1);
    }
  });
  zone.addEventListener('submit', function (e) {
    var f = e.target.closest('.coms__f'); if (!f) return; e.preventDefault();
    var i = f.querySelector('input'), v = i.value.trim(); if (!v) return;
    var art = f.closest('.post'), id = art.getAttribute('data-id');
    var d = document.createElement('div');
    d.className = 'com'; d.innerHTML = '<div class="ava ava--s ava--r" data-moi></div><div><p class="com__b"><b data-moi-nom></b> <span></span></p><p class="com__m"><span>à l\'instant</span></p></div>';
    d.querySelector('.com__b span').textContent = v;
    f.parentNode.insertBefore(d, f); i.value = ''; PME.appliquer();
    var tous = lire('pme-coms', {}); (tous[id] = tous[id] || []).push(v); ecrire('pme-coms', tous);
    var nc = art.querySelector('[data-c]'); if (nc) nc.textContent = (+nc.textContent) + 1;
    dire('Commentaire publié');
  });

  /* onglets du fil */
  var onglets = document.querySelector('[data-fil-onglets]');
  if (onglets) {
    if (!connecte) { var b0 = onglets.querySelector('[data-t="pour"]'); if (b0) b0.textContent = 'À la une'; }
    onglets.addEventListener('click', function (e) {
      var b = e.target.closest('[data-t]'); if (!b) return;
      onglets.querySelectorAll('[data-t]').forEach(function (x) { x.setAttribute('aria-selected', x === b); });
      etat.onglet = b.getAttribute('data-t'); calculerOrdre(); dessiner();
    });
  }

  /* composer : publier */
  var dlg = null;
  document.addEventListener('click', function (e) {
    if (!e.target.closest('[data-publier]')) return;
    if (!connecte) { inviter('Pour publier, créez un compte gratuit.'); return; }
    if (!dlg) {
      dlg = document.createElement('div'); dlg.className = 'dlg'; dlg.hidden = true;
      dlg.innerHTML = '<form class="dlg__c" role="dialog" aria-modal="true" aria-labelledby="pb-t"><h2 id="pb-t">Nouvelle publication</h2><div><label for="pb-txt">Votre message</label><textarea id="pb-txt" maxlength="500" required placeholder="Une actualité, une offre, une question…"></textarea></div><div><label for="pb-sec">Secteur</label><select id="pb-sec" style="width:100%;min-height:48px;border:1.5px solid rgba(23,33,61,.3);border-radius:12px;padding:0 12px;font:inherit;background:#fff">' + etat.secteurs.map(function (s) { return '<option value="' + s.id + '">' + esc(s.nom) + '</option>'; }).join('') + '</select></div><div class="dlg__act"><button class="btn btn--ghost" type="button" data-pb-non>Annuler</button><button class="btn" type="submit">Publier</button></div></form>';
      document.body.appendChild(dlg);
      dlg.addEventListener('click', function (ev) { if (ev.target === dlg || ev.target.closest('[data-pb-non]')) dlg.hidden = true; });
      document.addEventListener('keydown', function (ev) { if (ev.key === 'Escape' && !dlg.hidden) dlg.hidden = true; });
      dlg.querySelector('form').addEventListener('submit', function (ev) {
        ev.preventDefault();
        var t = dlg.querySelector('#pb-txt').value.trim(); if (!t) return;
        var sec = dlg.querySelector('#pb-sec').value, m = mesPosts();
        m.unshift({ id: 'u' + Date.now(), type: 'actu', h: 0, secteur: sec, tags: [sec], texte: t, stats: { utiles: 0, coms: 0, parts: 0 } });
        ecrire('pme-mes-posts', m.slice(0, 10)); dlg.hidden = true; dlg.querySelector('#pb-txt').value = '';
        etat.onglet = 'pour'; if (onglets) onglets.querySelectorAll('[data-t]').forEach(function (x) { x.setAttribute('aria-selected', x.getAttribute('data-t') === 'pour'); });
        calculerOrdre(); dessiner(); window.scrollTo({ top: zone.getBoundingClientRect().top + scrollY - 140 });
      });
    }
    dlg.hidden = false; dlg.querySelector('#pb-txt').focus();
  });

  /* démarrage */
  zone.innerHTML = '<div class="carte vide">Chargement du fil…</div>';
  Promise.all([PME.api.get('publications'), PME.api.get('entreprises').catch(function () { return { entreprises: [] }; })]).then(function (r) {
    var d = r[0];
    etat.pubs = d.publications; etat.secteurs = d.secteurs;
    r[1].entreprises.forEach(function (x) { etat.ent[x.id] = x; });
    var sg = document.querySelector('[data-tag-sugg]');
    if (sg) {
      var vus = {}; d.publications.forEach(function (p) { p.tags.forEach(function (t) { vus[t] = (vus[t] || 0) + 1; }); });
      var tous = Object.keys(vus).sort(function (a, b) { return vus[b] - vus[a] || (a < b ? -1 : 1); });
      var montrer = function () { var q = norm(champTag.value); var l = tous.filter(function (t) { return !q || norm(t).indexOf(q) === 0; }).slice(0, 8); sg.innerHTML = l.map(function (t) { return '<button type="button" data-tag-lien="' + esc(t) + '">#' + esc(t) + '</button>'; }).join(''); sg.hidden = !l.length; };
      montrer(); if (champTag) champTag.addEventListener('input', montrer);
    }
    var t = new URLSearchParams(location.search).get('tag');
    if (t) { etat.tagLib = t.replace(/^#+/, ''); etat.tag = norm(t); majUrl(); }
    calculerOrdre(); dessiner(); filtreUI();
    if (connecte && new URLSearchParams(location.search).get('publier')) { var bp = document.querySelector('[data-publier]'); if (bp) bp.click(); }
    var h = location.hash.slice(1);
    if (/^(p|u)\d+$/.test(h)) { var n = zone.querySelector('[data-id="' + h + '"]'); if (n) n.scrollIntoView({ block: 'center' }); }
  }, function () {
    zone.innerHTML = '<div class="carte vide">Le fil n\'a pas pu être chargé. Ouvrez le site avec lancer-le-site.cmd (serveur local).</div>';
  });
})();
