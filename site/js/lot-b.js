/* PME-Online - lot B : devis, appels d'offres, forum, sujet, vérification, guide.
   Démonstration uniquement : aucun réseau, aucun stockage, aucune donnée conservée. */
(function () {
  'use strict';

  function $(s, r) { return (r || document).querySelector(s); }
  function $$(s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); }
  function montrer(el, oui) { if (el) { el.hidden = !oui; } }
  function dire(el, txt) { if (el) { el.textContent = txt; } }
  function erreur(el, txt) { if (!el) { return; } el.textContent = 'Erreur : ' + txt; el.hidden = false; }
  function marquer(champ, invalide) { if (champ) { if (invalide) { champ.setAttribute('aria-invalid', 'true'); } else { champ.removeAttribute('aria-invalid'); } } }
  function vide(champ) { return !champ || champ.value.replace(/\s+/g, '') === ''; }
  // Date de référence de la version de travail (aucune dépendance à l'horloge de l'appareil)
  var REF = new Date(2026, 11, 22);
  function jours(iso) { var p = iso.split('-'); return Math.round((new Date(+p[0], +p[1] - 1, +p[2]) - REF) / 86400000); }

  /* ---------- DEVIS ---------- */
  var fd = $('#form-devis');
  if (fd) {
    var etape = 1;
    var panneaux = $$('.b-etape', fd);
    var items = $$('#etapes li');
    var suite = $('#btn-suite'), retour = $('#btn-retour');
    var errC = $('#err-champs');

    var afficher = function (n, focus) {
      etape = n;
      panneaux.forEach(function (p) { p.hidden = +p.getAttribute('data-etape') !== n; });
      items.forEach(function (li) {
        var k = +li.getAttribute('data-e');
        if (k === n) { li.setAttribute('aria-current', 'step'); } else { li.removeAttribute('aria-current'); }
        li.classList.toggle('est-fait', k < n);
      });
      montrer(retour, n > 1);
      suite.textContent = n === 4 ? 'Envoyer la demande' : 'Continuer';
      errC.hidden = true;
      dire($('#etat-etape'), 'Étape ' + n + ' sur 4');
      if (n === 4) { remplirRecap(); }
      if (focus) { var cible = $('input, select, textarea, legend', panneaux[n - 1]); if (cible) { cible.focus({ preventScroll: false }); } }
    };

    var destCoches = function () { return $$('input[name="dest"]:checked', fd); };
    var majCompteur = function () {
      var n = destCoches().length;
      dire($('#n-dest'), String(n));
      var c = $('#n-dest').parentNode;
      c.lastChild.textContent = (n > 1 ? ' destinataires sélectionnés' : ' destinataire sélectionné') + ' sur 5 au maximum';
      if (n > 0) { montrer($('#err-dest'), false); }
    };

    function remplirRecap() {
      var r = $('#recap');
      while (r.firstChild) { r.removeChild(r.firstChild); }
      var lignes = [
        ['Catégorie', $('#d-cat').value],
        ['Titre', $('#d-titre').value],
        ['Urgence', ($('input[name="urgence"]:checked', fd) || {}).value || ''],
        ['Budget', $('#d-budget').value],
        ['Date souhaitée', $('#d-date').value ? $('#d-date').value.split('-').reverse().join('/') : 'Non précisée'],
        ['Lieu', $('#d-ville').value + ' (' + $('#d-zone').value.toLowerCase() + ')'],
        ['Destinataires', destCoches().map(function (c) { return c.value; }).join(', ')]
      ];
      lignes.forEach(function (l) {
        var d = document.createElement('div'), dt = document.createElement('dt'), dd = document.createElement('dd');
        dt.textContent = l[0]; dd.textContent = l[1]; dd.className = 'texte';
        d.appendChild(dt); d.appendChild(dd); r.appendChild(d);
      });
    }

    var valider = function (n) {
      var msg = '';
      if (n === 1) {
        ['#d-cat', '#d-titre', '#d-desc'].forEach(function (s) { marquer($(s), vide($(s))); });
        if (vide($('#d-cat')) || vide($('#d-titre')) || vide($('#d-desc'))) { msg = 'renseignez la catégorie, le titre et la description.'; }
      } else if (n === 2) {
        marquer($('#d-ville'), vide($('#d-ville')));
        if (vide($('#d-ville'))) { msg = 'indiquez la ville ou le code postal.'; }
      } else if (n === 3) {
        if (destCoches().length < 1) { montrer($('#err-dest'), true); msg = 'choisissez au moins une entreprise.'; }
      } else if (n === 4) {
        if (!$('#d-ok').checked) { montrer($('#err-ok'), true); msg = 'cochez la case pour envoyer.'; }
      }
      if (msg) { erreur(errC, msg); return false; }
      return true;
    };

    suite.addEventListener('click', function () {
      if (!valider(etape)) { return; }
      if (etape < 4) { afficher(etape + 1, true); return; }
      montrer(fd, false); montrer($('#etapes'), false);
      var conf = $('#confirmation'); montrer(conf, true); conf.focus();
    });
    retour.addEventListener('click', function () { afficher(etape - 1, true); });
    fd.addEventListener('submit', function (e) { e.preventDefault(); });
    fd.addEventListener('change', function (e) {
      if (e.target.name === 'dest') { majCompteur(); }
      if (e.target.id === 'd-ok' && e.target.checked) { montrer($('#err-ok'), false); }
    });
    $('#d-seulement').addEventListener('change', function (e) {
      $$('#liste-dest .ligne').forEach(function (li) { li.hidden = e.target.checked && li.getAttribute('data-verifie') !== '1'; });
    });
    $('#btn-nouvelle').addEventListener('click', function () {
      fd.reset(); majCompteur();
      montrer(fd, true); montrer($('#etapes'), true); montrer($('#confirmation'), false);
      $$('#liste-dest .ligne').forEach(function (li) { li.hidden = false; });
      afficher(1, true);
    });
    afficher(1, false);

    /* Onglets nouvelle / suivi */
    var onglets = { nouvelle: { t: $('#t-nouvelle'), p: $('#nouvelle') }, suivi: { t: $('#t-suivi'), p: $('#suivi') } };
    var choisir = function (nom, majHash) {
      Object.keys(onglets).forEach(function (k) {
        var on = k === nom;
        onglets[k].p.hidden = !on;
        if (on) { onglets[k].t.setAttribute('aria-current', 'true'); } else { onglets[k].t.removeAttribute('aria-current'); }
        onglets[k].t.setAttribute('aria-selected', String(on));
      });
      if (majHash && history.replaceState) { history.replaceState(null, '', '#' + nom); }
    };
    $$('.b-onglets a, [data-onglet]').forEach(function (a) {
      a.addEventListener('click', function (e) { e.preventDefault(); choisir((a.getAttribute('href') || '').replace('#', ''), true); window.scrollTo({ top: $('.b-corps').offsetTop - 8 }); });
    });
    choisir(location.hash === '#suivi' ? 'suivi' : 'nouvelle', false);
  }

  /* ---------- LISTE DES APPELS D'OFFRES ---------- */
  var liste = $('#liste-ao');
  if (liste) {
    var lignes = $$('.ligne', liste);
    /* Jauge de temps restant avant clôture (échelle : 90 jours) */
    lignes.forEach(function (li) {
      var reste = Math.max(0, jours(li.getAttribute('data-cloture')));
      var j = document.createElement('div'); j.className = 'p2-jauge';
      var txt = document.createElement('span'); txt.className = 'p2-jauge__t num'; txt.textContent = 'J-' + reste;
      var rail = document.createElement('span'); rail.className = 'p2-jauge__rail'; rail.setAttribute('aria-hidden', 'true');
      var plein = document.createElement('span'); plein.className = 'p2-jauge__plein';
      plein.style.setProperty('--p', String(Math.min(100, Math.round(reste / 90 * 100))) + '%');
      if (reste <= 21) { li.setAttribute('data-urgent', '1'); }
      rail.appendChild(plein); j.appendChild(txt); j.appendChild(rail);
      li.appendChild(j);
    });
    var champs = { mot: $('#f-mot'), secteur: $('#f-secteur'), zone: $('#f-zone'), budget: $('#f-budget'), cloture: $('#f-cloture'), tri: $('#f-tri') };
    var sans = function (t) { return t.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, ''); };
    var filtrer = function () {
      var mot = sans(champs.mot.value.trim()), n = 0;
      lignes.forEach(function (li) {
        var ok = true;
        if (mot && sans(li.textContent).indexOf(mot) === -1) { ok = false; }
        if (champs.secteur.value && li.getAttribute('data-secteur') !== champs.secteur.value) { ok = false; }
        if (champs.zone.value && li.getAttribute('data-zone') !== champs.zone.value) { ok = false; }
        if (champs.budget.value && li.getAttribute('data-budget') !== champs.budget.value) { ok = false; }
        if (champs.cloture.value && jours(li.getAttribute('data-cloture')) > +champs.cloture.value) { ok = false; }
        li.hidden = !ok;
        if (ok) { n++; }
      });
      var tri = champs.tri.value;
      lignes.slice().sort(function (a, b) {
        if (tri === 'budget') { return +b.getAttribute('data-montant') - +a.getAttribute('data-montant'); }
        if (tri === 'numero') { return +a.getAttribute('data-numero') - +b.getAttribute('data-numero'); }
        return a.getAttribute('data-cloture') < b.getAttribute('data-cloture') ? -1 : 1;
      }).forEach(function (li) { liste.appendChild(li); });
      var p = $('#n-res');
      p.textContent = '';
      var s = document.createElement('span'); s.className = 'num'; s.textContent = n === 0 ? 'Aucun' : String(n);
      p.appendChild(s); p.appendChild(document.createTextNode(n > 1 ? " appels d'offres" : " appel d'offres"));
      montrer($('#vide'), n === 0);
    };
    Object.keys(champs).forEach(function (k) { champs[k].addEventListener(k === 'mot' ? 'input' : 'change', filtrer); });
    $('#filtres').addEventListener('reset', function () { setTimeout(filtrer, 0); });
    filtrer();
  }

  /* ---------- DÉTAIL D'UN APPEL D'OFFRES ---------- */
  var j = $('#jours');
  if (j) {
    var reste = jours(j.getAttribute('data-cloture'));
    j.textContent = '';
    j.appendChild(document.createTextNode(String(Math.max(reste, 0))));
    var u = document.createElement('span'); u.textContent = reste > 1 ? 'jours' : 'jour'; j.appendChild(u);
    $$('[data-piece]').forEach(function (b) {
      b.addEventListener('click', function () { dire($('#pj-note'), 'Pièce « ' + b.getAttribute('data-piece') + ' » : document fictif, non disponible dans cette démonstration.'); });
    });
    var fr = $('#form-rep');
    fr.addEventListener('submit', function (e) {
      e.preventDefault();
      var prix = $('#r-prix'), msg = $('#r-msg'), err = $('#r-err');
      var okPrix = /^\d+([.,]\d{1,2})?$/.test(prix.value.replace(/\s+/g, ''));
      marquer(prix, !okPrix); marquer(msg, msg.value.trim().length < 20);
      if (!okPrix) { erreur(err, 'indiquez un montant en chiffres, par exemple 26 400.'); prix.focus(); return; }
      if (msg.value.trim().length < 20) { erreur(err, 'décrivez votre proposition en quelques phrases (20 caractères au moins).'); msg.focus(); return; }
      err.hidden = true; montrer(fr, false); var ok = $('#r-ok'); montrer(ok, true); ok.focus();
    });
    $('#r-retour').addEventListener('click', function () { montrer($('#r-ok'), false); montrer(fr, true); $('#r-prix').focus(); });
  }

  /* ---------- FORUM ---------- */
  var bn = $('#btn-nouveau');
  if (bn) {
    var refus = $('#acces-refuse'), fs = $('#form-sujet'), ok = $('#n-ok');
    var verifie = function () { return $('input[name="compte"]:checked').value === 'oui'; };
    var maj = function (clic) {
      montrer(ok, false);
      if (verifie()) { montrer(refus, false); montrer(fs, clic); }
      else { montrer(fs, false); montrer(refus, true); }
    };
    $$('input[name="compte"]').forEach(function (r) { r.addEventListener('change', function () { maj(false); }); });
    bn.addEventListener('click', function () { maj(true); if (!verifie()) { refus.setAttribute('tabindex', '-1'); refus.focus(); } else { $('#n-titre').focus(); } });
    maj(false);
    fs.addEventListener('submit', function (e) {
      e.preventDefault();
      var err = $('#n-err');
      if (vide($('#n-titre')) || $('#n-msg').value.trim().length < 20) { erreur(err, 'indiquez un titre et un message de 20 caractères au moins.'); marquer($('#n-titre'), vide($('#n-titre'))); return; }
      err.hidden = true; fs.reset(); montrer(fs, false); montrer(ok, true); ok.focus();
    });
  }

  /* ---------- SUJET ---------- */
  var fsig = $('#form-signal');
  if (fsig) {
    var viser = function (id) { $$('.b-msg').forEach(function (m) { m.classList.toggle('b-msg--signale', m.id === id); }); };
    $$('[data-signaler]').forEach(function (b) {
      b.addEventListener('click', function () {
        $('#g-cible').value = b.getAttribute('data-signaler');
        viser(b.getAttribute('data-signaler'));
        $('#signalement').scrollIntoView({ behavior: 'smooth', block: 'center' });
        $('#g-motif').focus({ preventScroll: true });
      });
    });
    fsig.addEventListener('submit', function (e) {
      e.preventDefault();
      var mo = $('#g-motif'), er = $('#g-err');
      marquer(mo, vide(mo));
      if (vide(mo)) { erreur(er, 'choisissez un motif.'); mo.focus(); return; }
      er.hidden = true; var o = $('#g-ok');
      dire(o, 'Signalement noté pour la modération (simulation : rien n\'a été envoyé).'); o.focus();
      fsig.reset();
    });
    $('#btn-copier').addEventListener('click', function () {
      var etat = $('#copie-ok');
      var fait = function () { dire(etat, 'Lien copié.'); };
      var echec = function () { dire(etat, 'Copie impossible ici : copiez l\'adresse depuis la barre du navigateur.'); };
      if (navigator.clipboard && window.isSecureContext) { navigator.clipboard.writeText(location.href).then(fait, echec); } else { echec(); }
    });
    $('#mod-voir').addEventListener('change', function (e) { montrer($('#mod-actions'), e.target.checked); dire($('#mod-ok'), ''); });
    $$('[data-mod]').forEach(function (b) { b.addEventListener('click', function () { dire($('#mod-ok'), b.getAttribute('data-mod') + ' (simulation).'); }); });
    $('#form-rep-s').addEventListener('submit', function (e) {
      e.preventDefault();
      var t = $('#s-msg'), er = $('#s-err');
      if (t.value.trim().length < 10) { marquer(t, true); erreur(er, 'écrivez une réponse de 10 caractères au moins.'); t.focus(); return; }
      marquer(t, false); er.hidden = true; t.value = '';
      var o = $('#s-ok'); dire(o, 'Réponse prête, non publiée : démonstration, rien n\'est enregistré.'); o.focus();
    });
  }

  /* ---------- VÉRIFICATION ---------- */
  var f1 = $('#v-form1');
  if (f1) {
    var f2 = $('#v-form2');
    var vues = { attente: $('[data-panneau="attente"]'), verifie: $('[data-panneau="verifie"]'), refuse: $('[data-panneau="refuse"]') };
    var etapes = $$('#v-etapes li');
    var cacherTout = function () { montrer(f1, false); montrer(f2, false); Object.keys(vues).forEach(function (k) { montrer(vues[k], false); }); };
    var statuts = function (s1, s2) {
      [[s1, $('[data-s="1"]')], [s2, $('[data-s="2"]')]].forEach(function (p) {
        var el = p[1], d = p[0];
        el.className = 'statut statut--' + d[0]; el.textContent = d[1];
        var slot = $('.p2-slot[data-slot="' + el.getAttribute('data-s') + '"]');
        if (slot) {
          slot.setAttribute('data-state', d[0]);
          var libelles = { neutre: 'À poser', verifie: 'Vérifié', attente: 'En attente', refuse: 'Refusé' };
          $('.p2-tp b', slot).textContent = libelles[d[0]] || '';
          $('.p2-slot__etat', slot).textContent = d[1];
        }
      });
    };
    var allerEtape = function (n) {
      cacherTout(); montrer(n === 1 ? f1 : f2, true);
      etapes.forEach(function (li) { if (+li.getAttribute('data-e') === n) { li.setAttribute('aria-current', 'step'); } else { li.removeAttribute('aria-current'); } });
      if (n === 1) { statuts(['neutre', 'À faire'], ['neutre', 'À faire']); }
      else { statuts(['verifie', 'Reconnue'], ['neutre', 'À faire']); }
    };
    var etat = function (nom) {
      cacherTout(); var v = vues[nom]; montrer(v, true); v.focus();
      etapes.forEach(function (li) { li.removeAttribute('aria-current'); });
      if (nom === 'attente') { statuts(['verifie', 'Reconnue'], ['attente', 'En attente']); }
      if (nom === 'verifie') { statuts(['verifie', 'Vérifiée'], ['verifie', 'Vérifiée']); }
      if (nom === 'refuse') { statuts(['verifie', 'Reconnue'], ['refuse', 'Refusée']); }
    };
    $$('[data-etat]').forEach(function (b) { b.addEventListener('click', function () { etat(b.getAttribute('data-etat')); }); });

    f1.addEventListener('submit', function (e) {
      e.preventDefault();
      var inp = $('#v-siren'), er = $('#v-err1'), n = inp.value.replace(/\s+/g, '');
      montrer($('#v-trouve'), false);
      if (!/^\d{9}$/.test(n)) { marquer(inp, true); erreur(er, 'le SIREN comporte neuf chiffres.'); inp.focus(); return; }
      if (n !== '123456789') { marquer(inp, true); erreur(er, 'aucune entreprise fictive ne correspond à ce numéro. Pour la démonstration, saisissez 123 456 789.'); inp.focus(); return; }
      marquer(inp, false); er.hidden = true;
      montrer($('#v-trouve'), true); montrer($('#v-b1'), false); montrer($('#v-suite1'), true); $('#v-suite1').focus();
    });
    $('#v-siren').addEventListener('input', function () { montrer($('#v-trouve'), false); montrer($('#v-b1'), true); montrer($('#v-suite1'), false); });
    $('#v-suite1').addEventListener('click', function () { allerEtape(2); $('#v-form2 input').focus(); });
    $('#v-retour2').addEventListener('click', function () { allerEtape(1); });
    f2.addEventListener('submit', function (e) {
      e.preventDefault();
      var er = $('#v-err2'), a = $('#v-piece1'), b = $('#v-piece2');
      if (!a.files.length || !b.files.length) { erreur(er, 'choisissez les deux pièces (elles ne seront pas envoyées).'); (a.files.length ? b : a).focus(); return; }
      if (!$('#v-ok').checked) { erreur(er, 'cochez l\'attestation sur l\'honneur.'); $('#v-ok').focus(); return; }
      er.hidden = true; etat('attente');
    });
    $('#v-reprendre').addEventListener('click', function () { allerEtape(2); $('#v-form2 input').focus(); });
    allerEtape(1);
  }

  /* ---------- GUIDE ---------- */
  var fa = $('#liste-art');
  if (fa) {
    var bts = $$('[data-theme]', document).filter(function (b) { return b.tagName === 'BUTTON'; });
    bts.forEach(function (b) {
      b.addEventListener('click', function () {
        var t = b.getAttribute('data-theme'), n = 0;
        bts.forEach(function (x) { x.setAttribute('aria-pressed', String(x === b)); });
        $$('.ligne', fa).forEach(function (li) { var ok = t === 'tous' || li.getAttribute('data-theme') === t; li.hidden = !ok; if (ok) { n++; } });
        montrer($('#art-vide'), n === 0);
      });
    });
    $$('[data-parcours]').forEach(function (b) {
      b.addEventListener('click', function () { dire($('#par-etat'), 'Parcours « ' + b.getAttribute('data-parcours') + ' » : inscription simulée, rien n\'est enregistré.'); });
    });
  }
})();
