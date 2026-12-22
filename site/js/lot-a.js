/* PME-Online - lot A : interactions simulées. Aucun réseau, aucun stockage, aucune dépendance. */
(function () {
  'use strict';
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };

  function erreur(champ, zone, texte) {
    if (!champ || !zone) return;
    zone.textContent = texte; zone.hidden = false;
    champ.setAttribute('aria-invalid', 'true');
  }
  function ok(champ, zone) {
    if (zone) { zone.hidden = true; zone.textContent = ''; }
    if (champ) champ.removeAttribute('aria-invalid');
  }
  var mailValide = function (v) { return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v); };

  /* Afficher / masquer le mot de passe */
  $$('[data-voir]').forEach(function (b) {
    b.addEventListener('click', function () {
      var c = document.getElementById(b.getAttribute('data-voir'));
      var visible = c.type === 'password';
      c.type = visible ? 'text' : 'password';
      b.textContent = visible ? 'Masquer' : 'Afficher';
      b.setAttribute('aria-pressed', String(visible));
    });
  });

  /* ---------- Connexion ---------- */
  var fc = $('#c-connexion');
  if (fc) {
    fc.addEventListener('submit', function (e) {
      e.preventDefault();
      var mail = $('#c-mail'), mdp = $('#c-mdp'), bon = true, premier = null;
      $('#c-succes').hidden = true; $('#c-erreur-globale').hidden = true;
      if (!mailValide(mail.value.trim())) { erreur(mail, $('#c-mail-e'), 'Saisissez une adresse e-mail complète, par exemple nom@entreprise.fr.'); bon = false; premier = premier || mail; } else ok(mail, $('#c-mail-e'));
      if (!mdp.value) { erreur(mdp, $('#c-mdp-e'), 'Saisissez votre mot de passe.'); bon = false; premier = premier || mdp; } else ok(mdp, $('#c-mdp-e'));
      if (!bon) { premier.focus(); return; }
      $('#c-succes').hidden = false;
      mdp.value = '';
    });
    $('#c-oubli').addEventListener('click', function () {
      var mail = $('#c-mail');
      if (!mailValide(mail.value.trim())) { erreur(mail, $('#c-mail-e'), 'Saisissez d’abord votre adresse e-mail.'); mail.focus(); return; }
      ok(mail, $('#c-mail-e'));
      $('#c-oubli-msg').hidden = false;
    });
  }

  /* ---------- Inscription en trois étapes ---------- */
  var fi = $('#c-inscription');
  if (fi) {
    var pas = $$('.c-pas', fi), etape = 1, retour = $('#c-retour'), suite = $('#c-suite');
    var lignes = $$('#c-etapes .ligne');
    function afficher(n, focus) {
      etape = n;
      pas.forEach(function (p) { p.hidden = Number(p.getAttribute('data-pas')) !== n; });
      lignes.forEach(function (l) {
        var i = Number(l.getAttribute('data-etape'));
        if (i === n) l.setAttribute('aria-current', 'step'); else l.removeAttribute('aria-current');
        if (i < n) l.setAttribute('data-fait', '1'); else l.removeAttribute('data-fait');
      });
      $('#c-etat').textContent = 'Étape ' + n + ' sur 3';
      retour.hidden = n === 1;
      suite.textContent = n === 3 ? 'Créer mon compte' : 'Continuer';
      if (focus) { var c = $('input, select', pas[n - 1]); if (c) c.focus(); }
    }
    afficher(1, false);

    function valider(n) {
      var bon = true, premier = null;
      function reg(c, z, cond, msg) { if (!cond) { erreur(c, z, msg); bon = false; premier = premier || c; } else ok(c, z); }
      if (n === 2) {
        var p = $('#i-prenom'), nm = $('#i-nom'), m = $('#i-mail');
        reg(p, $('#i-prenom-e'), p.value.trim().length > 0, 'Saisissez votre prénom.');
        reg(nm, $('#i-nom-e'), nm.value.trim().length > 0, 'Saisissez votre nom.');
        reg(m, $('#i-mail-e'), mailValide(m.value.trim()), 'Saisissez une adresse e-mail complète, par exemple nom@entreprise.fr.');
      }
      if (n === 3) {
        var w = $('#i-mdp'), c = $('#i-cgu');
        reg(w, $('#i-mdp-e'), w.value.length >= 12, 'Le mot de passe doit contenir au moins 12 caractères.');
        reg(c, $('#i-cgu-e'), c.checked, 'Vous devez accepter les conditions pour continuer.');
      }
      if (!bon && premier) premier.focus();
      return bon;
    }

    fi.addEventListener('submit', function (e) {
      e.preventDefault();
      if (!valider(etape)) return;
      if (etape < 3) { afficher(etape + 1, true); return; }
      fi.hidden = true;
      lignes.forEach(function (l) { l.setAttribute('data-fait', '1'); l.removeAttribute('aria-current'); });
      $('#c-fin').hidden = false;
      $('#c-fin-titre').focus();
      $('#i-mdp').value = '';
    });
    retour.addEventListener('click', function () { if (etape > 1) afficher(etape - 1, true); });

    var mdpI = $('#i-mdp');
    mdpI.addEventListener('input', function () {
      var v = mdpI.value, n = 0;
      if (v.length >= 8) n++;
      if (v.length >= 12) n++;
      if (/[A-Z]/.test(v) && /[a-z]/.test(v)) n++;
      if (/\d/.test(v) && /[^A-Za-z0-9]/.test(v)) n++;
      if (!v) n = 0;
      $('.c-force').setAttribute('data-niveau', String(n));
      $('#i-force').textContent = v ? ['', 'Force : faible', 'Force : moyenne', 'Force : bonne', 'Force : très bonne'][n] : '';
    });
  }

  /* ---------- Annuaire : filtres, tri, pagination côté page ---------- */
  var liste = $('#a-liste');
  if (liste) {
    var lignesA = $$('.ligne', liste), PAR = 6, page = 1;
    var q = $('#a-q'), sect = $('#a-secteur'), zone = $('#a-zone'), verif = $('#a-verif'), tri = $('#a-tri');
    var tailles = $$('input[name="taille"]');
    var norm = function (s) { return s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase(); };

    var param = new URLSearchParams(window.location.search).get('q');
    if (param) q.value = param.slice(0, 80);

    function correspond(l) {
      var t = norm(q.value.trim()), texte = norm(l.textContent);
      if (t && texte.indexOf(t) === -1 && texte.replace(/\s/g, '').indexOf(t.replace(/\s/g, '')) === -1) return false;
      if (sect.value && l.dataset.secteur !== sect.value) return false;
      if (zone.value && l.dataset.zone !== zone.value) return false;
      if (verif.checked && l.dataset.verif !== '1') return false;
      var coches = tailles.filter(function (c) { return c.checked; }).map(function (c) { return c.value; });
      if (coches.length && coches.indexOf(l.dataset.taille) === -1) return false;
      return true;
    }
    function trier(a, b) {
      if (tri.value === 'nom') return a.dataset.nom.localeCompare(b.dataset.nom, 'fr');
      if (tri.value === 'verif') return (b.dataset.verif - a.dataset.verif) || (Number(b.dataset.n) - Number(a.dataset.n));
      return Number(b.dataset.n) - Number(a.dataset.n);
    }
    function dessiner() {
      var trouvees = lignesA.filter(correspond).sort(trier);
      var pages = Math.max(1, Math.ceil(trouvees.length / PAR));
      if (page > pages) page = pages;
      lignesA.forEach(function (l) { l.hidden = true; });
      trouvees.forEach(function (l, i) {
        liste.appendChild(l);
        l.hidden = !(i >= (page - 1) * PAR && i < page * PAR);
      });
      $('#a-n').textContent = String(trouvees.length);
      $('#a-n-txt').textContent = trouvees.length > 1 ? 'entreprises' : 'entreprise';
      $('#a-vide').hidden = trouvees.length !== 0;
      liste.hidden = trouvees.length === 0;
      var nav = $('#a-pagination');
      nav.textContent = '';
      if (pages > 1) {
        for (var p = 1; p <= pages; p++) {
          var a = document.createElement('a');
          a.href = '#a-liste'; a.textContent = String(p); a.setAttribute('data-p', String(p));
          a.setAttribute('aria-label', 'Page ' + p);
          if (p === page) a.setAttribute('aria-current', 'page');
          nav.appendChild(a);
        }
      }
    }
    $('#a-pagination').addEventListener('click', function (e) {
      var a = e.target.closest('a[data-p]');
      if (!a) return;
      e.preventDefault(); page = Number(a.getAttribute('data-p')); dessiner();
      var f = $('#a-pagination a[aria-current="page"]'); if (f) f.focus();
      liste.scrollIntoView({ block: 'start' });
    });
    var maj = function () { page = 1; dessiner(); };
    [q, sect, zone, verif, tri].concat(tailles).forEach(function (c) { c.addEventListener('input', maj); c.addEventListener('change', maj); });
    function raz() { $('#a-filtres').reset(); q.value = ''; maj(); }
    $('#a-raz').addEventListener('click', function (e) { e.preventDefault(); raz(); });
    $('#a-vide-raz').addEventListener('click', raz);

    /* Aperçu qui se déplie sous la ligne (sceau, SIREN, secteur, zone) */
    lignesA.forEach(function (l) {
      var ap = document.createElement('div'); ap.className = 'a-apercu';
      var in2 = document.createElement('dl'); in2.className = 'a-apercu__in';
      var s = $('.ligne__siren', l);
      [['Secteur', l.dataset.secteur], ['Zone', l.dataset.zone], ['SIREN', s ? s.textContent.replace('SIREN ', '') : '']].forEach(function (p) {
        var d = document.createElement('div'), dt = document.createElement('dt'), dd = document.createElement('dd');
        dt.textContent = p[0]; dd.textContent = p[1]; d.appendChild(dt); d.appendChild(dd); in2.appendChild(d);
      });
      if (l.dataset.verif === '1') {
        var im = document.createElement('img'); im.src = 'img/sceau-mini.svg'; im.alt = 'Sceau : entreprise vérifiée'; im.width = 44; im.height = 44; im.className = 'a-apercu__sceau';
        ap.appendChild(im);
      }
      ap.appendChild(in2); l.appendChild(ap);
    });

    /* Onglets de classeur par secteur : pilotent la liste déroulante */
    var cl = $('#a-classeur');
    if (cl) {
      var noms = [''].concat($$('option', sect).map(function (o) { return o.value; }).filter(Boolean));
      noms.forEach(function (nom, i) {
        var b = document.createElement('button'); b.type = 'button'; b.className = 'a-onglet';
        b.textContent = i === 0 ? 'Tous' : nom; b.setAttribute('data-s', nom);
        b.setAttribute('aria-pressed', i === 0 ? 'true' : 'false');
        b.style.setProperty('--d', String(i % 3));
        cl.appendChild(b);
      });
      cl.addEventListener('click', function (e) {
        var b = e.target.closest('button'); if (!b) return;
        sect.value = b.getAttribute('data-s'); maj();
      });
      sect.addEventListener('change', function () {
        $$('button', cl).forEach(function (b) { b.setAttribute('aria-pressed', String(b.getAttribute('data-s') === sect.value)); });
      });
      $('#a-raz').addEventListener('click', function () { setTimeout(function () { sect.dispatchEvent(new Event('change')); }, 0); });
    }

    /* Compteur de registre */
    var gr = $('#a-total');
    if (gr && !window.matchMedia('(prefers-reduced-motion: reduce)').matches && 'requestAnimationFrame' in window) {
      var cible = Number(gr.getAttribute('data-compte')), t0 = null;
      var pas4 = function (ts) {
        if (t0 === null) t0 = ts;
        var k = Math.min(1, (ts - t0) / 1100), v = Math.round(cible * (1 - Math.pow(1 - k, 3)));
        gr.textContent = ('0000' + v).slice(-4);
        if (k < 1) requestAnimationFrame(pas4);
      };
      requestAnimationFrame(pas4);
    }
    dessiner();
  }

  /* ---------- Fiche entreprise : suivre ---------- */
  var suivre = $('#e-suivre');
  if (suivre) {
    suivre.addEventListener('click', function () {
      var actif = suivre.getAttribute('aria-pressed') !== 'true';
      suivre.setAttribute('aria-pressed', String(actif));
      $('span', suivre).textContent = actif ? suivre.getAttribute('data-libelle-actif') : suivre.getAttribute('data-libelle');
      $('#e-suivi-etat').textContent = actif ? 'Vous suivez cette entreprise (simulation, rien n’est enregistré).' : 'Vous ne suivez plus cette entreprise.';
    });
    var ong = $$('.e-onglets a');
    ong.forEach(function (a) {
      a.addEventListener('click', function () {
        ong.forEach(function (x) { x.removeAttribute('aria-current'); });
        a.setAttribute('aria-current', 'true');
      });
    });
  }

  /* ---------- Réseau ---------- */
  var fr = $('#r-form');
  if (fr) {
    /* Monogrammes : initiales dans un sceau dessiné */
    var monogrammes = function () {
      $$('#r-fil .r-item__tete').forEach(function (tete) {
        if ($('.p2-mono', tete)) return;
        var a = $('.r-auteur', tete); if (!a) return;
        var mots = a.textContent.replace(/\(.*\)/, '').trim().split(/\s+/).filter(function (w) { return /^[A-ZÀ-Ý]/.test(w); });
        var m = document.createElement('span'); m.className = 'p2-mono'; m.setAttribute('aria-hidden', 'true');
        m.textContent = (mots[0] ? mots[0].charAt(0) : '?') + (mots[1] && mots[1].length > 1 ? mots[1].charAt(0) : '');
        tete.insertBefore(m, tete.firstChild);
      });
    };
    monogrammes();
    var t = $('#r-texte'), cpt = $('#r-compte');
    t.addEventListener('input', function () { cpt.textContent = String(500 - t.value.length); });
    fr.addEventListener('submit', function (e) {
      e.preventDefault();
      var v = t.value.trim();
      if (v.length < 5) { erreur(t, $('#r-erreur'), 'Écrivez au moins quelques mots avant de publier.'); t.focus(); return; }
      ok(t, $('#r-erreur'));
      var li = document.createElement('li'); li.className = 'r-item r-item--nouveau'; li.setAttribute('data-type', 'suivi');
      var marge = document.createElement('div'); marge.className = 'r-item__marge';
      var n = document.createElement('span'); n.className = 'num'; n.textContent = '0417'; marge.appendChild(n);
      var art = document.createElement('article');
      var tete = document.createElement('header'); tete.className = 'r-item__tete';
      var au = document.createElement('span'); au.className = 'r-auteur'; au.textContent = 'Vous (démonstration)';
      var d = document.createElement('time'); d.className = 'num'; d.textContent = '22/12/2026'; d.setAttribute('datetime', '2026-12-22');
      tete.appendChild(au); tete.appendChild(d);
      var p = document.createElement('p'); p.textContent = v;
      art.appendChild(tete); art.appendChild(p);
      li.appendChild(marge); li.appendChild(art);
      $('#r-fil').insertBefore(li, $('#r-fil').firstChild);
      monogrammes();
      t.value = ''; cpt.textContent = '500';
      appliquerFiltre('tout');
    });

    var filtres = $$('.r-filtre');
    function appliquerFiltre(f) {
      filtres.forEach(function (b) { b.setAttribute('aria-pressed', String(b.getAttribute('data-filtre') === f)); });
      var visibles = 0;
      $$('#r-fil .r-item').forEach(function (it) {
        var montrer = f === 'tout' || it.getAttribute('data-type') === f;
        it.hidden = !montrer; if (montrer) visibles++;
      });
      $('#r-vide').hidden = visibles !== 0;
    }
    filtres.forEach(function (b) { b.addEventListener('click', function () { appliquerFiltre(b.getAttribute('data-filtre')); }); });

    $$('.r-util').forEach(function (b) {
      b.addEventListener('click', function () {
        var actif = b.getAttribute('aria-pressed') !== 'true';
        b.setAttribute('aria-pressed', String(actif));
        $$('span', b)[1].textContent = String(Number(b.getAttribute('data-n')) + (actif ? 1 : 0));
      });
    });
    $$('.r-conn').forEach(function (b) {
      b.addEventListener('click', function () {
        var actif = b.getAttribute('aria-pressed') !== 'true';
        b.setAttribute('aria-pressed', String(actif));
        b.textContent = actif ? 'Demande envoyée' : 'Se connecter';
        $('#r-conn-etat').textContent = actif ? 'Demande simulée pour ' + b.getAttribute('data-nom') + '. Rien n’est envoyé.' : 'Demande retirée.';
      });
    });

    var fm = $('#r-msg');
    fm.addEventListener('submit', function (e) {
      e.preventDefault();
      var m = $('#m-txt');
      $('#m-ok').hidden = true;
      if (m.value.trim().length < 3) { erreur(m, $('#m-erreur'), 'Écrivez votre message avant d’envoyer.'); m.focus(); return; }
      ok(m, $('#m-erreur'));
      m.value = ''; $('#m-ok').hidden = false;
    });
  }
})();
