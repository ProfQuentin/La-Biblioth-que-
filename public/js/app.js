'use strict';
/* La Bibliothèque — guide Minecraft (front-end) */
(function () {
  var B = window.BIBLIO || {};
  var app = document.getElementById('app');
  var toastEl = document.getElementById('toast');

  var CATS = [
    { route: 'enchantements', num: '01', title: 'Enchantements', img: 'img/enchantements/livre-enchante-anime-v3.gif', menuImg: 'img/enchantements/livre-enchante-anime-v3.gif', desc: 'Tous les enchantements, leurs niveaux, les objets concernés et où les obtenir.' },
    { route: 'potions', num: '02', title: 'Potions', img: 'img/categories/potions.png', menuImg: 'img/categories/potions.png', desc: 'Effets, durées et ingrédients de chaque potion à préparer à l’alambic.' },
    { route: 'bestiaire', num: '03', title: 'Bestiaire', img: 'img/categories/bestiaire.png', menuImg: 'img/categories/bestiaire.png', desc: 'Monstres, animaux, villageois, créatures aquatiques, Nether et boss : vie, danger, butin et conseils.' },
    { route: 'armure', num: '04', title: 'Armure / Armes', img: 'img/categories/armure.png', menuImg: 'img/categories/armure.png', desc: 'Chaque pièce et chaque arme, matière par matière, avec son craft sur la table de craft.' },
    { route: 'stuff', num: '05', title: 'Stuff Premium', img: 'img/armure/netherite-plastron.png', menuImg: 'img/armure/netherite-plastron.png', desc: 'Le meilleur équipement enchanté, pièce par pièce : enchantements max, choix à trancher et coûts à l’enclume.' },
    { route: 'survie', num: '06', title: 'Survie', img: 'img/categories/survie.png', menuImg: 'img/categories/survie.png', desc: 'Le parcours complet en 52 étapes, de la première nuit jusqu’à l’Ender Dragon. Cochez au fur et à mesure.' },
    { route: 'minerais', num: '07', title: 'Minerais par couche', img: 'img/categories/minerais.png', menuImg: 'img/categories/minerais.png', desc: 'À quelle hauteur Y creuser pour chaque minerai, et avec quelle pioche.' },
    { route: 'redstone', num: '08', title: 'Redstone', img: 'img/categories/redstone.png', menuImg: 'img/categories/redstone.png', desc: 'Les composants et des circuits simples à reproduire, étape par étape.' },
    { route: 'farms', num: '09', title: 'Farms & XP', img: 'img/categories/farms.png', menuImg: 'img/categories/farms.png', desc: 'Fermes classiques et fermes à expérience, avec matériaux et rendement.' },
    { route: 'serveurs', num: '10', title: 'Serveurs', img: 'img/objets/villageois-oeuf.png', menuImg: 'img/objets/villageois-oeuf.png', desc: 'Les top serveurs en ligne : Bedrock pour téléphone et consoles, Java pour PC, adresses à copier.' },
    { route: 'seeds', num: '11', title: 'Seeds', img: 'img/objets/ble.png', menuImg: 'img/objets/ble.png', desc: 'Les meilleures seeds pour bien débuter et pour speedrun, Java et Bedrock, codes à copier.' },
    { route: 'update', num: '12', title: 'Update', img: 'img/categories/update.png', menuImg: 'img/categories/update.png', desc: 'La dernière mise à jour du jeu et ses nouveautés.' },
    { route: 'collaboratif', num: '13', title: 'Espace collaboratif', img: 'img/categories/collaboratif.png', menuImg: 'img/categories/collaboratif.png', desc: 'Créez un monde avec vos amis, places illimitées : progression partagée, notes, photos et discussion.' },
    { route: 'mini-jeu', num: '14', title: 'Mini-jeu', img: 'img/categories/mini-jeu-v2.png', menuImg: 'img/categories/mini-jeu-v2.png', desc: 'Steve saute de pilier en pilier : appuie pour sauter, ramasse les émeraudes, attention à l’Enderman tous les 50 points !' }
  ];

  /* ---------- État ---------- */
  function lsGet(k, d) { try { var v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } }
  function lsSet(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }

  var state = {
    edition: lsGet('biblio_edition', null) || 'bedrock',
    editionChosen: !!lsGet('biblio_edition', null),
    progress: new Set(lsGet('biblio_progress', [])),
    user: null,
    apiOk: null,
    material: null,
    bestiaireChapter: 'monstres',
    farmType: 'toutes',
    reviewRating: 0,
    chatTimer: null,
    gameCleanup: null
  };


  /* ---------- Langue FR / EN ----------
     Français par défaut à la première arrivée ; le choix est conservé
     dans le navigateur (biblio_lang). L'interface est traduite via le
     dictionnaire i18n-ui.js, les contenus via i18n-en.js apparié par
     identifiant aux données françaises : aucun HTML dupliqué, les images
     ne sont pas rechargées au changement de langue (re-rendu du texte). */
  var EN = window.BIBLIO_EN || {};
  var UI_EN = window.BIBLIO_UI_EN || {};
  var UI_PATTERNS = window.BIBLIO_UI_EN_PATTERNS || [];
  var lang = lsGet('biblio_lang', null) === 'en' ? 'en' : 'fr';
  var CONTENT_EN = null;
  function pairText(map, fr, en) {
    if (typeof fr === 'string' && fr && typeof en === 'string' && en && fr !== en) map[fr] = en;
  }
  function buildContentDict() {
    if (CONTENT_EN) return CONTENT_EN;
    var map = {};
    function byId(list, enObj, fields) {
      (list || []).forEach(function (item) {
        var e = enObj && enObj[item.id];
        if (!e) return;
        fields.forEach(function (f) { pairText(map, val(item[f]), e[f]); });
      });
    }
    byId(B.enchantements, EN.enchantements, ['name', 'items', 'effect', 'source', 'incompatible']);
    (B.potions || []).forEach(function (p) {
      var e = EN.potions && EN.potions[p.id];
      if (!e) return;
      ['name', 'effect', 'duration', 'brewNote'].forEach(function (f) { pairText(map, val(p[f]), e[f]); });
      (p.brew || []).forEach(function (n, i) { pairText(map, n.label, (e.brewLabels || [])[i]); });
      (p.mods || []).forEach(function (m) {
        var em = e.mods && e.mods[m.type];
        if (!em) return;
        pairText(map, m.label, em.label);
        if (typeof m.dur === 'string') pairText(map, m.dur, em.dur);
        else if (m.dur && typeof m.dur === 'object') {
          pairText(map, m.dur.bedrock, em.dur && em.dur.bedrock);
          pairText(map, m.dur.java, em.dur && em.dur.java);
        }
      });
    });
    byId(B.bestiaire, EN.bestiaire, ['name', 'loot', 'tip', 'note']);
    var A = B.armure || {}, EA = EN.armure || {};
    (A.materials || []).forEach(function (m) { pairText(map, m.name, EA.materials && EA.materials[m.id]); });
    byId(A.pieces, EA.pieces, ['name', 'note']);
    byId(A.extras, EA.extras, ['name', 'note']);
    Object.keys(A.ingredients || {}).forEach(function (id) {
      pairText(map, (A.ingredients[id] || {}).name, EA.ingredients && EA.ingredients[id]);
    });
    pairText(map, val(A.smithingNote), EA.smithingNote);
    var ES = EN.survie || {};
    (B.survie || []).forEach(function (ch) {
      pairText(map, ch.title, ES.chapters && ES.chapters[ch.id]);
      byId(ch.steps, ES.steps, ['title', 'tip']);
    });
    byId(B.minerais, EN.minerais, ['name', 'y', 'tool', 'tip']);
    var R = B.redstone || {}, ER = EN.redstone || {};
    byId(R.components, ER.components, ['name', 'use']);
    ['circuits', 'farms'].forEach(function (kind) {
      (R[kind] || []).forEach(function (item) {
        var e = ER[kind] && ER[kind][item.id];
        if (!e) return;
        ['name', 'level', 'type', 'yield', 'materials'].forEach(function (f) { pairText(map, val(item[f]), e[f]); });
        (item.steps || []).forEach(function (st, i) { pairText(map, val(st), (e.steps || [])[i]); });
      });
    });
    var U = B.update || {}, EU = EN.update || {};
    pairText(map, val(U.date), EU.date);
    pairText(map, val(U.summary), EU.summary);
    (U.features || []).forEach(function (f, i) { pairText(map, val(f), (EU.features || [])[i]); });
    CONTENT_EN = map;
    return map;
  }
  function enText(coll, id) {
    var e = EN[coll] && EN[coll][id];
    if (!e) return '';
    return Object.keys(e).map(function (k) { return val(e[k]); }).join(' ');
  }
  function translateString(s) {
    if (lang !== 'en' || !s) return s;
    var m = /^(\s*)([\s\S]*?)(\s*)$/.exec(s);
    var core = m[2];
    if (!core) return s;
    var out = UI_EN[core] || buildContentDict()[core];
    if (!out) {
      for (var i = 0; i < UI_PATTERNS.length; i++) {
        if (UI_PATTERNS[i][0].test(core)) { out = core.replace(UI_PATTERNS[i][0], UI_PATTERNS[i][1]); break; }
      }
    }
    if (!out) return s;
    out = out.replace(/cœurs/g, 'hearts').replace(/cœur/g, 'heart')
      .replace(/plus forte/g, 'stronger').replace(/Lenteur/g, 'Slowness');
    return m[1] + out + m[3];
  }
  var i18nOriginals = [];
  function remember(node, attr, value) {
    for (var i = 0; i < i18nOriginals.length; i++) {
      if (i18nOriginals[i].node === node && i18nOriginals[i].attr === attr) return;
    }
    i18nOriginals.push({ node: node, attr: attr, value: value });
  }
  function translateTree(root) {
    if (lang !== 'en' || !root) return;
    var walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
      acceptNode: function (n) {
        var p = n.parentElement;
        if (!p || p.closest('script,style,textarea,[data-no-i18n]')) return NodeFilter.FILTER_REJECT;
        return n.nodeValue.trim() ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_REJECT;
      }
    });
    var nodes = [];
    while (walker.nextNode()) nodes.push(walker.currentNode);
    nodes.forEach(function (n) {
      var t = translateString(n.nodeValue);
      if (t !== n.nodeValue) { remember(n, null, n.nodeValue); n.nodeValue = t; }
    });
    var els = root.querySelectorAll ? root.querySelectorAll('[placeholder],[title],[aria-label]') : [];
    els.forEach(function (el) {
      if (el.closest('[data-no-i18n]')) return;
      ['placeholder', 'title', 'aria-label'].forEach(function (attr) {
        var v = el.getAttribute(attr);
        if (!v) return;
        var t = translateString(v);
        if (t !== v) { remember(el, attr, v); el.setAttribute(attr, t); }
      });
    });
  }
  function restoreFrench() {
    i18nOriginals = i18nOriginals.filter(function (o) { return o.node.isConnected; });
    i18nOriginals.forEach(function (o) {
      if (o.attr) o.node.setAttribute(o.attr, o.value);
      else o.node.nodeValue = o.value;
    });
    i18nOriginals = [];
  }
  var i18nObserver = null;
  function startI18nObserver() {
    if (i18nObserver || !window.MutationObserver) return;
    i18nObserver = new MutationObserver(function (muts) {
      if (lang !== 'en') return;
      i18nObserver.disconnect();
      muts.forEach(function (mu) {
        mu.addedNodes.forEach(function (n) {
          if (n.nodeType === 1) translateTree(n);
          else if (n.nodeType === 3 && n.parentElement && !n.parentElement.closest('script,style,textarea,[data-no-i18n]')) {
            var t = translateString(n.nodeValue);
            if (t !== n.nodeValue) { remember(n, null, n.nodeValue); n.nodeValue = t; }
          }
        });
        if (mu.type === 'characterData' && mu.target.parentElement &&
            !mu.target.parentElement.closest('script,style,textarea,[data-no-i18n]')) {
          var t2 = translateString(mu.target.nodeValue);
          if (t2 !== mu.target.nodeValue) mu.target.nodeValue = t2;
        }
      });
      i18nObserver.observe(document.body, { childList: true, subtree: true, characterData: true });
    });
    i18nObserver.observe(document.body, { childList: true, subtree: true, characterData: true });
  }
  function reflectLang() {
    document.documentElement.lang = lang;
    document.title = lang === 'en' ? 'La Bibliothèque — Minecraft Guide' : 'La Bibliothèque — Guide Minecraft';
    var meta = document.querySelector('meta[name="description"]');
    if (meta) meta.setAttribute('content', lang === 'en'
      ? 'La Bibliothèque: the Minecraft guide. Enchantments, potions, bestiary, armor and weapons, survival, ores by layer, redstone, farms and co-op space.'
      : 'La Bibliothèque : le guide Minecraft en français. Enchantements, potions, bestiaire, armures et armes, survie, minerais par couche, redstone, farms et espace collaboratif.');
    document.querySelectorAll('.lang-toggle button').forEach(function (b) {
      var on = b.getAttribute('data-lang') === lang;
      b.classList.toggle('on', on);
      b.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
    ['conditions', 'confidentialite', 'sources'].forEach(function (page) {
      document.querySelectorAll('a[href="' + page + '.html"],a[href="' + page + '-en.html"]').forEach(function (a) {
        a.setAttribute('href', page + (lang === 'en' ? '-en' : '') + '.html');
      });
    });
  }
  function setLang(next) {
    var target = next === 'en' ? 'en' : 'fr';
    if (target === lang) return;
    var sidebarOpen = document.getElementById('sidebar').classList.contains('open');
    lang = target;
    lsSet('biblio_lang', lang);
    if (lang === 'fr') restoreFrench();
    reflectLang();
    buildMenu();
    reflectUser();
    updateSideProgress();
    render();
    if (lang === 'en') translateTree(document.body);
    if (sidebarOpen) {
      document.getElementById('sidebar').classList.add('open');
      document.getElementById('scrim').hidden = false;
      document.getElementById('menu-btn').setAttribute('aria-expanded', 'true');
    }
  }
  function confirmT(msg) { return window.confirm(translateString(msg)); }

  /* ---------- Utilitaires ---------- */
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function norm(s) {
    return String(s == null ? '' : s).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
  }
  function val(v) { /* string | array | autre -> texte lisible */
    if (v == null) return '';
    if (Array.isArray(v)) return v.join(', ');
    return String(v);
  }
  function imgTag(src, cls, size) {
    if (!src) return '';
    return '<img' + (cls ? ' class="' + cls + '"' : '') + ' src="' + esc(src) + '" alt="" loading="lazy"' +
      (size ? ' width="' + size + '" height="' + size + '"' : '') +
      ' onerror="this.style.display=\'none\'">';
  }

  /* ---------- Avatars : Steve + les 90 têtes du bestiaire ---------- */
  var AVATARS = [{ id: 'steve', name: 'Steve' }].concat((B.bestiaire || []).map(function (m) {
    return { id: m.id, name: m.name };
  }));
  var AVATAR_IDS = {};
  AVATARS.forEach(function (a) { AVATAR_IDS[a.id] = a; });
  function avatarId(id) { return AVATAR_IDS[id] ? id : 'steve'; }
  function avatarName(id) {
    id = avatarId(id);
    if (lang === 'en' && EN.bestiaire && EN.bestiaire[id]) return EN.bestiaire[id].name;
    return AVATAR_IDS[id].name;
  }
  function avatarImg(id) { return 'img/avatars/' + avatarId(id) + '-v2.png'; }
  function avatarTag(id, cls, size) {
    return '<img class="avatar-img' + (cls ? ' ' + cls : '') + '" src="' + esc(avatarImg(id)) +
      '" alt="" loading="lazy" width="' + (size || 32) + '" height="' + (size || 32) +
      '" onerror="if(!this.dataset.retry){this.dataset.retry=1;this.src=this.src.split(\'?\')[0]+\'?v=202612284\';}else{this.style.visibility=\'hidden\';}">';
  }
  function whoTag(name, avatar, size) {
    return '<span class="who-line">' + avatarTag(avatar, '', size || 28) +
      '<span data-no-i18n>' + esc(name || '') + '</span></span>';
  }

  function L(v) { return (v && typeof v === 'object') ? (lang === 'en' && v.en ? v.en : v.fr) : (v || ''); }
  function copyBtn(text) {
    return '<button type="button" class="btn copy-btn" data-copy="' + esc(text) + '">' + (lang === 'en' ? 'Copy' : 'Copier') + '</button>';
  }
  function bindCopy() {
    app.querySelectorAll('[data-copy]').forEach(function (b) {
      b.addEventListener('click', function () {
        var t = b.getAttribute('data-copy');
        function done() { toast(lang === 'en' ? 'Copied: ' + t : 'Copié : ' + t); }
        if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(t).then(done, done);
        else { var ta = document.createElement('textarea'); ta.value = t; document.body.appendChild(ta); ta.select(); try { document.execCommand('copy'); } catch (e) {} ta.remove(); done(); }
      });
    });
  }
  function toast(msg, isErr) {
    toastEl.textContent = msg;
    toastEl.className = 'toast' + (isErr ? ' err' : '');
    toastEl.hidden = false;
    clearTimeout(toast._t);
    toast._t = setTimeout(function () { toastEl.hidden = true; }, 4200);
  }
  var ERRORS = {
    INVALID_USERNAME: 'Pseudo invalide (3 à 20 caractères : lettres, chiffres, _ ou -).',
    INVALID_PIN: 'Le code PIN doit contenir 4 à 6 chiffres.',
    USERNAME_TAKEN: 'Ce pseudo est déjà pris.',
    BAD_CREDENTIALS: 'Pseudo ou code PIN incorrect.',
    NOT_LOGGED_IN: 'Vous devez être connecté.',
    UNAUTHORIZED: 'Vous devez être connecté.',
    WRONG_PIN: 'Code PIN actuel incorrect.',
    PIN_NOT_SET: 'Aucun code PIN sur ce compte (connexion Discord).',
    DISCORD_ALREADY_LINKED: 'Ce compte Discord est déjà lié à un autre compte.',
    WORLD_NOT_FOUND: 'Monde introuvable.',
    PHOTO_TOO_LARGE: 'Photo trop lourde après compression (400 Ko maximum).',
    PHOTO_LIMIT: 'Ce monde a atteint ses 60 photos : supprimez-en une pour en ajouter.',
    PHOTO_QUOTA: 'Ce monde a atteint ses 20 Mo de photos : supprimez-en pour libérer de la place.',
    INVALID_PHOTO: 'Cette image n’est pas une photo valide (JPEG, PNG ou WebP).',
    ALREADY_MEMBER: 'Vous faites déjà partie de ce monde.',
    NOT_MEMBER: 'Vous ne faites pas partie de ce monde.',
    NOT_OWNER: 'Seul le créateur du monde peut faire cela.',
    INVALID_CODE: 'Code d’invitation invalide.',
    OWNER_NOT_FOUND: 'Aucun monde trouvé pour ce pseudo de créateur.',
    CONFLICT: 'Quelqu’un vient de modifier cela : rechargez pour voir la dernière version.',
    RATE_LIMITED: 'Trop de tentatives, patientez un peu.',
    INVALID_RATING: 'Choisissez une note de 1 à 5 étoiles.',
    COMMENT_TOO_LONG: 'Commentaire trop long.',
    ALREADY_REPORTED: 'Vous avez déjà signalé cet avis.',
    NOT_FOUND: 'Introuvable.',
    INVALID_AVATAR: 'Cette tête n’existe pas dans la liste.',
    AVATAR_NOT_READY: 'Les avatars ne sont pas encore activés côté serveur.'
  };
  function errMsg(data, fallback) {
    var code = data && data.error;
    return (code && ERRORS[code]) || fallback || 'Une erreur est survenue, réessayez.';
  }
  function api(path, opts) {
    opts = opts || {};
    return fetch(path, {
      method: opts.method || 'GET',
      headers: opts.body ? { 'Content-Type': 'application/json' } : undefined,
      body: opts.body ? JSON.stringify(opts.body) : undefined,
      credentials: 'same-origin'
    }).then(function (r) {
      return r.json().catch(function () { return {}; }).then(function (data) {
        return { ok: r.ok, status: r.status, data: data || {} };
      });
    }).catch(function () { return { ok: false, status: 0, data: {} }; });
  }
  function fmtDate(s) {
    if (!s) return '';
    var d = new Date(s);
    if (isNaN(d)) return '';
    return d.toLocaleDateString(lang === 'en' ? 'en-GB' : 'fr-FR', { day: 'numeric', month: 'short', year: 'numeric' });
  }
  function fmtDateTime(s) {
    if (!s) return '';
    var d = new Date(s);
    if (isNaN(d)) return '';
    return d.toLocaleDateString(lang === 'en' ? 'en-GB' : 'fr-FR', { day: 'numeric', month: 'short' }) + (lang === 'en' ? ' at ' : ' à ') +
      d.toLocaleTimeString(lang === 'en' ? 'en-GB' : 'fr-FR', { hour: '2-digit', minute: '2-digit' });
  }

  /* ---------- Progression survie ---------- */
  function allSteps() {
    var out = [];
    (B.survie || []).forEach(function (ch) {
      (ch.steps || []).forEach(function (st) { out.push({ chapter: ch, step: st }); });
    });
    return out;
  }
  function totalSteps() { return allSteps().length || 52; }
  function doneCount() {
    var ids = {};
    allSteps().forEach(function (x) { ids[x.step.id] = 1; });
    var n = 0;
    state.progress.forEach(function (id) { if (ids[id]) n++; });
    return n;
  }
  function level() { return Math.round(doneCount() / totalSteps() * 30); }
  function firstUnchecked() {
    var list = allSteps();
    for (var i = 0; i < list.length; i++) {
      if (!state.progress.has(list[i].step.id)) return list[i];
    }
    return null;
  }
  var saveTimer = null;
  function saveProgress() {
    lsSet('biblio_progress', Array.from(state.progress));
    updateSideProgress();
    if (state.user) {
      clearTimeout(saveTimer);
      saveTimer = setTimeout(function () {
        api('/api/state', { method: 'PUT', body: { data: { progress: Array.from(state.progress), edition: state.edition } } });
      }, 400);
    }
  }
  function updateSideProgress() {
    var done = doneCount(), total = totalSteps();
    var hearts = document.getElementById('side-hearts');
    if (hearts) {
      var full = Math.round(done / total * 10), html = '';
      for (var i = 0; i < 10; i++) {
        html += '<img src="img/ui/coeur.png" alt="" class="' + (i < full ? '' : 'empty') + '" onerror="this.style.display=\'none\'">';
      }
      hearts.innerHTML = html;
    }
    var fill = document.getElementById('xp-fill');
    if (fill) fill.style.width = (done / total * 100) + '%';
    var lv = document.getElementById('xp-level');
    if (lv) lv.textContent = 'Niv. ' + level();
    var lab = document.getElementById('side-progress-label');
    if (lab) lab.textContent = 'Survie : ' + done + '/' + total + ' étapes';
  }

  /* ---------- Menu / édition ---------- */
  function buildMenu() {
    var menu = document.getElementById('menu');
    menu.innerHTML = CATS.map(function (c) {
      return '<li><a href="#/' + c.route + '" data-route="' + c.route + '">' +
        '<span class="menu-icon">' + imgTag(c.menuImg || c.img, '', 40) + '</span>' +
        '<span class="menu-title">' + esc(c.title) + '</span></a></li>';
    }).join('');
  }
  function setActive(route) {
    document.querySelectorAll('#sidebar a[data-route]').forEach(function (a) {
      a.classList.toggle('active', a.getAttribute('data-route') === route);
    });
  }
  function reflectEdition() {
    document.querySelectorAll('.edition-toggle button').forEach(function (b) {
      b.classList.toggle('on', b.getAttribute('data-edition') === state.edition);
      b.setAttribute('aria-pressed', b.getAttribute('data-edition') === state.edition ? 'true' : 'false');
    });
  }
  function setEdition(ed, silent) {
    state.edition = ed === 'java' ? 'java' : 'bedrock';
    state.editionChosen = true;
    lsSet('biblio_edition', state.edition);
    reflectEdition();
    if (state.user) saveProgress();
    if (!silent) {
      toast('Édition ' + (state.edition === 'java' ? 'Java' : 'Bedrock') + ' sélectionnée.');
      render();
    }
  }
  function reflectUser() {
    var lab = document.getElementById('account-link-label');
    if (lab) lab.textContent = state.user ? state.user.username : 'Mon compte';
    var src = state.user ? avatarImg(state.user.avatar) : 'img/categories/compte.png';
    ['account-link-img', 'menu-account-img'].forEach(function (id) {
      var img = document.getElementById(id);
      if (img) { img.src = src; img.style.display = ''; }
    });
  }
  function closeSidebar() {
    document.getElementById('sidebar').classList.remove('open');
    document.getElementById('scrim').hidden = true;
    document.getElementById('menu-btn').setAttribute('aria-expanded', 'false');
  }

  /* ---------- Portail d'entrée ---------- */
  function maybePortal() {
    var params = new URLSearchParams(location.search);
    var discord = params.get('discord');
    if (discord) {
      history.replaceState(null, '', location.pathname + location.hash);
      try { sessionStorage.setItem('biblio_intro_seen', '1'); } catch (e) {}
      setTimeout(function () {
        toast(discord === 'ok' ? 'Connexion Discord réussie, bienvenue !' : 'La connexion Discord a échoué, réessayez depuis Mon compte.', discord !== 'ok');
      }, 350);
      return;
    }
    var seen = false;
    try { seen = !!sessionStorage.getItem('biblio_intro_seen'); } catch (e) {}
    if (seen) return;
    try { sessionStorage.setItem('biblio_intro_seen', '1'); } catch (e) {}
    var portal = document.getElementById('portal');
    var box = document.getElementById('portal-particles');
    var html = '';
    for (var i = 0; i < 26; i++) {
      html += '<span style="left:' + (Math.random() * 100) + '%;top:' + (20 + Math.random() * 80) +
        '%;animation-delay:' + (Math.random() * 1.6) + 's"></span>';
    }
    box.innerHTML = html;
    portal.hidden = false;
    portal.setAttribute('aria-hidden', 'false');
    var done = false;
    function leave() {
      if (done) return; done = true;
      portal.classList.add('leaving');
      setTimeout(function () { portal.hidden = true; portal.classList.remove('leaving'); }, 1080);
    }
    portal.addEventListener('click', leave);
    setTimeout(leave, 1300);
  }

  /* ---------- Composants ---------- */
  function pageHead(cat, intro, extra) {
    return '<div class="page-head">' + imgTag(cat.img, 'cat-img', 84) +
      '<h1>' + esc(cat.title) + '</h1><p>' + esc(intro) + '</p>' + (extra || '') + '</div>';
  }
  function catOf(route) { return CATS.filter(function (c) { return c.route === route; })[0]; }
  function heartsHtml(hp) {
    if (hp == null || isNaN(hp)) return '';
    var full = Math.floor(hp / 2), half = hp % 2 === 1, html = '<span class="hearts-line" aria-label="' + hp + ' points de vie">';
    var shown = Math.min(full, 20);
    for (var i = 0; i < shown; i++) html += '<img src="img/ui/coeur.png" alt="" onerror="this.style.display=\'none\'">';
    if (half && shown < 20) html += '<img src="img/ui/coeur-moitie.png" alt="" onerror="this.style.display=\'none\'">';
    if (full > 20) html += '<span class="muted">× ' + full + '</span>';
    return html + '</span>';
  }
  function starsHtml(rating) {
    var html = '<span class="stars" aria-label="' + rating + ' sur 5">';
    for (var i = 1; i <= 5; i++) {
      html += '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2l2.9 6.6 7.1.6-5.4 4.7 1.6 7-6.2-3.7-6.2 3.7 1.6-7L2 9.2l7.1-.6z" fill="' +
        (i <= Math.round(rating) ? '#56be3c' : 'none') + '" stroke="#56be3c" stroke-width="1.6"/></svg>';
    }
    return html + '</span>';
  }
  function searchBox(id, placeholder) {
    return '<input class="search" id="' + id + '" type="search" placeholder="' + esc(placeholder) + '" autocomplete="off">';
  }
  function bindSearch(id, fn) {
    var el = document.getElementById(id);
    if (el) el.addEventListener('input', function () { fn(el.value); });
  }
  function loginPrompt(text) {
    return '<div class="empty"><p>' + esc(text) + '</p><p><a class="btn" href="#/compte">Se connecter</a></p></div>';
  }

  /* ---------- Accueil ---------- */
  function viewHome() {
    var done = doneCount(), total = totalSteps(), next = firstUnchecked();
    var html = '<h1 class="hero-title"><span>Survivre</span><span>Construire</span><span class="green">Explorer</span></h1>';
    if (next) {
      html += '<p><a class="btn solid" href="#/survie" data-continue="' + esc(next.step.id) + '">Continuer &gt;</a></p>' +
        '<p class="muted">Prochaine étape : <strong style="color:#fff">' + esc(next.step.title) + '</strong> — <span>' + esc(next.chapter.title) + '</span></p>';
    } else if (total) {
      html += '<p><a class="btn solid" href="#/survie">Revoir la survie &gt;</a></p>' +
        '<p class="muted">Parcours de survie terminé. Beau travail, mineur.</p>';
    }
    html += '<div class="progress-line"><span class="counter">' + done + '/' + total + ' étapes</span>' +
      '<div class="xp-bar"><div class="xp-fill" style="width:' + (total ? done / total * 100 : 0) + '%"></div></div>' +
      '<span class="counter">Niveau ' + level() + '</span></div>';
    html += '<ol class="sommaire">' + CATS.map(function (c) {
      return '<li><a href="#/' + c.route + '"><span class="num">' + c.num + '</span>' + imgTag(c.img, '', 72) +
        '<span><span class="som-title">' + esc(c.title) + '</span><span class="som-desc">' + esc(c.desc) + '</span></span>' +
        '<span class="arrow">&gt;</span></a></li>';
    }).join('') + '</ol>';
    app.innerHTML = html;
    var cont = app.querySelector('[data-continue]');
    if (cont) cont.addEventListener('click', function () {
      try { sessionStorage.setItem('biblio_focus_step', cont.getAttribute('data-continue')); } catch (e) {}
    });
  }

  /* ---------- Enchantements ---------- */
  function viewEnchantements() {
    var all = B.enchantements || [];
    var list = all.filter(function (e) { return state.edition === 'java' || !e.javaOnly; });
    app.innerHTML = pageHead(catOf('enchantements'),
      'Cherchez un enchantement pour voir son effet, son niveau maximum, les objets concernés et où l’obtenir.',
      '<p class="counter">' + list.length + ' enchantements — édition ' + (state.edition === 'java' ? 'Java' : 'Bedrock') + '</p>') +
      searchBox('q', 'Rechercher un enchantement…') + '<div class="rows" id="list"></div>';
    function draw(q) {
      var nq = norm(q);
      var rows = list.filter(function (e) {
        return !nq || norm(e.name + ' ' + val(e.items) + ' ' + val(e.effect) + ' ' + enText('enchantements', e.id)).indexOf(nq) >= 0;
      });
      document.getElementById('list').innerHTML = rows.length ? rows.map(function (e) {
        return '<article class="row">' + imgTag(e.img, '', 72) + '<div class="row-body">' +
          '<h3 class="row-title">' + esc(e.name) + (e.maxLevel ? ' <span class="green">Niv. max ' + esc(e.maxLevel) + '</span>' : '') + '</h3>' +
          (e.effect ? '<p>' + esc(val(e.effect)) + '</p>' : '') +
          (e.items ? '<p><strong>Objets :</strong> ' + esc(val(e.items)) + '</p>' : '') +
          (e.source ? '<p><strong>Où l’obtenir :</strong> ' + esc(val(e.source)) + '</p>' : '') +
          (e.incompatible && val(e.incompatible) ? '<p><strong>Incompatible avec :</strong> ' + esc(val(e.incompatible)) + '</p>' : '') +
          (e.javaOnly ? '<span class="tag">Java uniquement</span>' : '') +
          '</div></article>';
      }).join('') : '<div class="empty">Aucun enchantement ne correspond à cette recherche.</div>';
    }
    draw('');
    bindSearch('q', draw);
  }

  /* ---------- Potions ---------- */
  var MOD_IMG = {
    long: ['img/brassage/poudre-redstone.png', 'Poudre de redstone'],
    strong: ['img/brassage/poudre-glowstone.png', 'Poudre de glowstone'],
    splash: ['img/brassage/poudre-canon.png', 'Poudre à canon'],
    lingering: ['img/brassage/souffle-dragon.png', 'Souffle de dragon']
  };
  function durOf(d) {
    if (d && typeof d === 'object') return state.edition === 'java' ? d.java : d.bedrock;
    return d;
  }
  function brewHtml(p) {
    if (!p.brew || !p.brew.length) return '';
    var steps = p.brew.map(function (node, i) {
      var sep = i === 0 ? '' : '<span class="brew-sep" aria-hidden="true">' + (i % 2 === 1 ? '+' : '→') + '</span>';
      var cls = 'brew-node' + (i === p.brew.length - 1 ? ' final' : '') + (i % 2 === 1 ? ' ing' : '');
      return sep + '<span class="' + cls + '">' + imgTag(node.img, '', 48) +
        '<span class="brew-label">' + esc(node.label) + '</span></span>';
    }).join('');
    var mods = (p.mods || []).map(function (m) {
      var mi = MOD_IMG[m.type] || [];
      var extra = m.type === 'splash' ? 'jetable' : m.type === 'lingering' ? 'persistante, ¼ de la durée' : esc(durOf(m.dur) || '');
      return '<span class="brew-mod">' + imgTag(mi[0], '', 30) + '<span><strong>' + esc(mi[1] || '') +
        '</strong> → ' + esc(m.label.toLowerCase()) + (extra ? ' · ' + extra : '') + '</span></span>';
    }).join('');
    return '<div class="brew"><p class="brew-title">Craft à l’alambic</p>' +
      '<div class="brew-chain">' + steps + '</div>' +
      (mods ? '<div class="brew-mods">' + mods + '</div>' : '') +
      (p.brewNote ? '<p class="brew-note">' + esc(p.brewNote) + '</p>' : '') + '</div>';
  }
  function viewPotions() {
    var list = B.potions || [];
    var ed = state.edition === 'java' ? 'Java' : 'Bedrock';
    app.innerHTML = pageHead(catOf('potions'),
      'Chaque potion, son effet, sa durée et son craft à l’alambic, ingrédient par ingrédient. Durées affichées pour l’édition ' + ed + '.') +
      '<div class="brew-intro">' + imgTag('img/brassage/alambic.png', 'brew-stand', 84) +
      '<div><p class="brew-title">Comment brasser</p>' +
      '<p>Alambic alimenté en <strong>poudre de blaze</strong> (1 poudre = 20 brassages), jusqu’à 3 fioles en bas, ingrédient en haut, 20 secondes par étape. Presque tout part de la <strong>potion étrange</strong> : fiole d’eau + verrue du Nether.</p>' +
      '<p>Ensuite, au choix : <strong>poudre de redstone</strong> = durée prolongée, <strong>poudre de glowstone</strong> = puissance II, <strong>poudre à canon</strong> = potion jetable, <strong>souffle de dragon</strong> sur une jetable = potion persistante.</p></div></div>' +
      searchBox('q', 'Rechercher une potion…') + '<div class="rows" id="list"></div>';
    function draw(q) {
      var nq = norm(q);
      var rows = list.filter(function (p) {
        var hay = p.name + ' ' + val(p.effect) + ' ' + (p.brew || []).map(function (n) { return n.label; }).join(' ') + ' ' + enText('potions', p.id);
        return !nq || norm(hay).indexOf(nq) >= 0;
      });
      document.getElementById('list').innerHTML = rows.length ? rows.map(function (p) {
        return '<article class="row">' + imgTag(p.img, '', 72) + '<div class="row-body">' +
          '<h3 class="row-title">' + esc(p.name) + '</h3>' +
          (p.effect ? '<p>' + esc(val(p.effect)) + '</p>' : '') +
          (p.duration ? '<p><strong>Durée de base (' + ed + ') :</strong> ' + esc(val(p.duration)) + '</p>' : '') +
          brewHtml(p) +
          '</div></article>';
      }).join('') : '<div class="empty">Aucune potion ne correspond à cette recherche.</div>';
    }
    draw('');
    bindSearch('q', draw);
  }

  /* ---------- Bestiaire ---------- */
  var CHAPTERS = [
    ['monstres', 'Monstres'], ['animaux', 'Animaux'], ['pnj', 'PNJ'],
    ['aquatiques', 'Aquatiques'], ['nether', 'Nether'], ['boss', 'End & Boss']
  ];
  function dangerHtml(d) {
    if (d == null || d === '') return '';
    var n = typeof d === 'number' ? d : parseInt(d, 10);
    if (isNaN(n)) return '<p><strong>Danger :</strong> ' + esc(d) + '</p>';
    var dots = '<span class="danger-dots" aria-hidden="true">';
    for (var i = 1; i <= 5; i++) dots += '<i class="' + (i <= n ? 'on' : '') + '"></i>';
    return '<p><strong>Danger :</strong> ' + n + '/5' + dots + '</p>';
  }
  function viewBestiaire() {
    var list = B.bestiaire || [];
    app.innerHTML = pageHead(catOf('bestiaire'),
      'Vie en cœurs, niveau de danger, butin et conseil pour chaque créature.') +
      '<div class="tabs" id="tabs">' + CHAPTERS.map(function (c) {
        return '<button type="button" data-ch="' + c[0] + '" class="' + (state.bestiaireChapter === c[0] ? 'on' : '') + '">' + c[1] + '</button>';
      }).join('') + '</div>' +
      searchBox('q', 'Rechercher une créature…') + '<div class="rows" id="list"></div>';
    var query = '';
    function draw() {
      var nq = norm(query);
      var rows = list.filter(function (m) {
        return m.chapter === state.bestiaireChapter &&
          (!nq || norm(m.name + ' ' + val(m.loot) + ' ' + val(m.tip) + ' ' + enText('bestiaire', m.id)).indexOf(nq) >= 0);
      });
      document.getElementById('list').innerHTML = rows.length ? rows.map(function (m) {
        return '<article class="row">' + imgTag(m.img, '', 72) + '<div class="row-body">' +
          '<h3 class="row-title">' + esc(m.name) + '</h3>' +
          (m.hp != null ? heartsHtml(m.hp) + '<p><strong>Vie :</strong> ' + esc(m.hp) + ' PV (' + (m.hp / 2) + ' cœurs)</p>' : '') +
          dangerHtml(m.danger) +
          (m.loot ? '<p><strong>Butin :</strong> ' + esc(val(m.loot)) + '</p>' : '') +
          (m.tip ? '<p><strong>Conseil :</strong> ' + esc(val(m.tip)) + '</p>' : '') +
          (m.note ? '<p>' + esc(val(m.note)) + '</p>' : '') +
          '</div></article>';
      }).join('') : '<div class="empty">Aucune créature dans ce chapitre pour cette recherche.</div>';
    }
    document.getElementById('tabs').addEventListener('click', function (ev) {
      var b = ev.target.closest('button[data-ch]');
      if (!b) return;
      state.bestiaireChapter = b.getAttribute('data-ch');
      document.querySelectorAll('#tabs button').forEach(function (x) { x.classList.toggle('on', x === b); });
      draw();
    });
    bindSearch('q', function (q) { query = q; draw(); });
    draw();
  }

  /* ---------- Armure / Armes ---------- */
  var TIER = { bois: 0, or: 0, pierre: 1, cuivre: 1, fer: 2, diamant: 3, netherite: 4 };
  function pieceDamage(piece) {
    if (piece.damage == null) return null;
    var tier = TIER[piece.material];
    if (tier == null || !piece.slot) return piece.damage;
    var bedrock = state.edition !== 'java';
    switch (piece.slot) {
      case 'epee': return (bedrock ? 5 : 4) + tier;
      case 'hache': return bedrock ? 4 + tier : (piece.material === 'bois' || piece.material === 'or' ? 7 : piece.material === 'netherite' ? 10 : 9);
      case 'pioche': return (bedrock ? 3 : 2) + tier;
      case 'pelle': return bedrock ? 2 + tier : 2.5 + tier;
      case 'houe': return bedrock ? 3 + tier : 1;
      case 'lance': return (bedrock ? 2 : 1) + tier;
      default: return piece.damage;
    }
  }
  function pieceDurability(piece) {
    if (piece.durability == null) return null;
    var isTool = ['epee', 'hache', 'pioche', 'pelle', 'houe', 'lance'].indexOf(piece.slot) >= 0;
    return piece.durability + (isTool && state.edition !== 'java' ? 1 : 0);
  }
  function craftHtml(piece, ingredients) {
    if (!piece.grid || piece.grid.length !== 9) {
      return '<div class="craft-wrap"><p class="craft-label">Fabrication</p>' +
        '<div class="no-craft">Pas de craft direct sur la table de craft' +
        (piece.note ? ' : <span>' + esc(val(piece.note)) + '</span>' : '.') + '</div></div>';
    }
    var cells = piece.grid.map(function (id) {
      if (!id) return '<div class="craft-cell"></div>';
      var ing = ingredients[id] || {};
      return '<div class="craft-cell" title="' + esc(ing.name || id) + '">' + imgTag(ing.img, ing.name || id, 52) + '</div>';
    }).join('');
    return '<div class="craft-wrap"><p class="craft-label">Table de craft</p>' +
      '<div class="craft-table"><div class="craft-grid">' + cells + '</div></div>' +
      '<div class="craft-arrow" aria-hidden="true">↓</div>' +
      '<div class="craft-result" title="' + esc(piece.name) + '">' + imgTag(piece.img, piece.name, 64) + '</div></div>';
  }
  function pieceDetailHtml(piece, ingredients) {
    var stats = '';
    var dmg = pieceDamage(piece), dur = pieceDurability(piece);
    if (piece.protection != null && piece.protection !== '') stats += '<span>Protection <strong>' + esc(piece.protection) + '</strong></span>';
    if (dmg != null) stats += '<span>Dégâts <strong>' + esc(lang === 'en' ? String(dmg) : String(dmg).replace('.', ',')) + '</strong> <span class="muted">(' + (state.edition === 'java' ? 'Java' : 'Bedrock') + ')</span></span>';
    if (dur != null) stats += '<span>Durabilité <strong>' + esc(dur) + '</strong></span>';
    var counts = {};
    (piece.grid || []).forEach(function (id) { if (id) counts[id] = (counts[id] || 0) + 1; });
    var mats = Object.keys(counts).map(function (id) {
      var ing = ingredients[id] || {};
      return counts[id] + ' × ' + (lang === 'en' && EN.armure && EN.armure.ingredients && EN.armure.ingredients[id] ? EN.armure.ingredients[id] : (ing.name || id));
    }).join(' · ');
    return '<article class="piece piece-detail"><div class="piece-info">' + imgTag(piece.img, piece.name, 96) +
      '<h3 class="row-title">' + esc(piece.name) + '</h3>' +
      (stats ? '<div class="stats">' + stats + '</div>' : '') +
      (mats ? '<p class="muted">Matériaux : ' + esc(mats) + '</p>' : '') +
      (piece.note && piece.grid ? '<p class="muted">' + esc(val(piece.note)) + '</p>' : '') +
      '</div>' + craftHtml(piece, ingredients) + '</article>';
  }
  function viewArmure() {
    var A = B.armure || {};
    var materials = A.materials || [], pieces = A.pieces || [], extras = A.extras || [], ingredients = A.ingredients || {};
    if (!state.material || !materials.some(function (m) { return m.id === state.material; })) {
      state.material = materials.length ? materials[0].id : null;
    }
    app.innerHTML = pageHead(catOf('armure'),
      'Choisissez une matière, puis une pièce : son craft case par case sur la table de craft en bois, avec les vrais objets du jeu et ses statistiques selon votre édition (' + (state.edition === 'java' ? 'Java' : 'Bedrock') + ').') +
      '<div class="materials" id="materials">' + materials.map(function (m) {
        return '<button type="button" data-mat="' + esc(m.id) + '" class="' + (m.id === state.material ? 'on' : '') + '">' +
          imgTag(m.img, '', 30) + esc(m.name) + '</button>';
      }).join('') + '</div><div class="pieces-picker" id="pieces-picker"></div><div id="piece-detail"></div>' +
      (A.smithingNote ? '<div class="note-box"><strong>Forgeage netherite.</strong> ' + esc(val(A.smithingNote)) + '</div>' : '') +
      (extras.length ? '<h2>Équipement spécial</h2><div class="pieces-picker" id="extras-picker"></div><div id="extra-detail"></div>' : '');
    function shortPieceName(p) {
      var bySlot = lang === 'en'
        ? { casque: 'Helmet', plastron: 'Chestplate', jambieres: 'Leggings', bottes: 'Boots',
            epee: 'Sword', hache: 'Axe', pioche: 'Pickaxe', pelle: 'Shovel', houe: 'Hoe', lance: 'Spear' }
        : { casque: 'Casque', plastron: 'Plastron', jambieres: 'Jambières', bottes: 'Bottes',
            epee: 'Épée', hache: 'Hache', pioche: 'Pioche', pelle: 'Pelle', houe: 'Houe', lance: 'Lance' };
      return bySlot[p.slot] || String(p.name || '').replace(/\s+en\s+.+$/i, '');
    }
    function picker(elId, rows, selectedId, onPick) {
      var el = document.getElementById(elId);
      el.innerHTML = rows.map(function (p) {
        return '<button type="button" data-piece="' + esc(p.id) + '" title="' + esc(p.name) + '" aria-label="' + esc(p.name) + '" class="' + (p.id === selectedId ? 'on' : '') + '">' +
          imgTag(p.img, '', 40) + '<span>' + esc(shortPieceName(p)) + '</span></button>';
      }).join('');
      el.querySelectorAll('button[data-piece]').forEach(function (b) {
        b.addEventListener('click', function () { onPick(b.getAttribute('data-piece')); });
      });
    }
    function draw() {
      var rows = pieces.filter(function (p) { return p.material === state.material; });
      if (!rows.some(function (p) { return p.id === state.piece; })) state.piece = rows.length ? rows[0].id : null;
      picker('pieces-picker', rows, state.piece, function (id) { state.piece = id; draw(); });
      var piece = rows.filter(function (p) { return p.id === state.piece; })[0];
      document.getElementById('piece-detail').innerHTML = piece ? pieceDetailHtml(piece, ingredients) : '<div class="empty">Aucune pièce pour cette matière.</div>';
    }
    function drawExtras() {
      if (!extras.length) return;
      if (!extras.some(function (p) { return p.id === state.extra; })) state.extra = extras[0].id;
      picker('extras-picker', extras, state.extra, function (id) { state.extra = id; drawExtras(); });
      var piece = extras.filter(function (p) { return p.id === state.extra; })[0];
      document.getElementById('extra-detail').innerHTML = piece ? pieceDetailHtml(piece, ingredients) : '';
    }
    document.getElementById('materials').addEventListener('click', function (ev) {
      var b = ev.target.closest('button[data-mat]');
      if (!b) return;
      state.material = b.getAttribute('data-mat');
      state.piece = null;
      document.querySelectorAll('#materials button').forEach(function (x) { x.classList.toggle('on', x === b); });
      draw();
    });
    draw();
    drawExtras();
  }

  /* ---------- Survie ---------- */
  function stepsHtml(checkedSet, prefix) {
    return (B.survie || []).map(function (ch, ci) {
      var steps = ch.steps || [];
      var doneCh = steps.filter(function (s) { return checkedSet.has(s.id); }).length;
      return '<section class="chapter"><div class="chapter-head"><h2>Chapitre ' + (ci + 1) + ' — ' + esc(ch.title) + '</h2>' +
        '<span class="counter">' + doneCh + '/' + steps.length + '</span></div>' +
        steps.map(function (s) {
          var on = checkedSet.has(s.id);
          return '<label class="step' + (on ? ' done' : '') + '" id="' + prefix + esc(s.id) + '">' +
            '<input type="checkbox" data-step="' + esc(s.id) + '"' + (on ? ' checked' : '') + '>' +
            '<span class="box"></span><span><span class="step-title">' + esc(s.title) + '</span>' +
            (s.tip ? '<span class="step-tip">' + esc(val(s.tip)) + '</span>' : '') + '</span></label>';
        }).join('') + '</section>';
    }).join('');
  }
  function viewSurvie() {
    var done = doneCount(), total = totalSteps();
    app.innerHTML = pageHead(catOf('survie'),
      'Cochez chaque étape accomplie. Votre progression est gardée sur cet appareil' +
      (state.user ? ' et sur votre compte.' : ' — connectez-vous pour la retrouver partout.'),
      '<div class="progress-line"><span class="counter" id="survie-counter">' + done + '/' + total + ' étapes</span>' +
      '<div class="xp-bar"><div class="xp-fill" id="survie-fill" style="width:' + (total ? done / total * 100 : 0) + '%"></div></div>' +
      '<span class="counter" id="survie-level">Niveau ' + level() + '</span></div>') +
      '<div id="steps">' + stepsHtml(state.progress, 'step-') + '</div>';
    document.getElementById('steps').addEventListener('change', function (ev) {
      var cb = ev.target.closest('input[data-step]');
      if (!cb) return;
      if (cb.checked) state.progress.add(cb.getAttribute('data-step'));
      else state.progress.delete(cb.getAttribute('data-step'));
      cb.closest('.step').classList.toggle('done', cb.checked);
      saveProgress();
      var d = doneCount(), t = totalSteps();
      document.getElementById('survie-counter').textContent = d + '/' + t + ' étapes';
      document.getElementById('survie-fill').style.width = (t ? d / t * 100 : 0) + '%';
      document.getElementById('survie-level').textContent = 'Niveau ' + level();
      var chapter = cb.closest('.chapter');
      if (chapter) {
        var boxes = chapter.querySelectorAll('input[data-step]');
        var on = chapter.querySelectorAll('input[data-step]:checked').length;
        chapter.querySelector('.counter').textContent = on + '/' + boxes.length;
      }
      if (d === t && t) toast('Parcours de survie terminé, félicitations !');
    });
    var focus = null;
    try { focus = sessionStorage.getItem('biblio_focus_step'); sessionStorage.removeItem('biblio_focus_step'); } catch (e) {}
    if (focus) {
      var el = document.getElementById('step-' + focus);
      if (el) {
        el.classList.add('highlight');
        setTimeout(function () { el.scrollIntoView({ behavior: 'smooth', block: 'center' }); }, 60);
      }
    }
  }

  /* ---------- Minerais ---------- */
  function viewMinerais() {
    var list = B.minerais || [];
    app.innerHTML = pageHead(catOf('minerais'),
      'La couche Y indique la hauteur : plus elle est basse, plus on creuse profond. Visez la hauteur conseillée.') +
      searchBox('q', 'Rechercher un minerai…') + '<div class="rows" id="list"></div>';
    function draw(q) {
      var nq = norm(q);
      var rows = list.filter(function (m) { return !nq || norm(m.name + ' ' + enText('minerais', m.id)).indexOf(nq) >= 0; });
      document.getElementById('list').innerHTML = rows.length ? rows.map(function (m) {
        return '<article class="row">' + imgTag(m.img, '', 72) + '<div class="row-body">' +
          '<h3 class="row-title">' + esc(m.name) + '</h3>' +
          (m.y ? '<p><strong>Couches :</strong> <span class="ore-y">' + esc(val(m.y)) + '</span></p>' : '') +
          (m.bestY != null && m.bestY !== '' ? '<p><strong>Hauteur conseillée :</strong> <span class="ore-y">Y = ' + esc(val(m.bestY)) + '</span></p>' : '') +
          (m.tool ? '<p><strong>Pioche :</strong> ' + esc(val(m.tool)) + '</p>' : '') +
          (m.tip ? '<p>' + esc(val(m.tip)) + '</p>' : '') +
          '</div></article>';
      }).join('') : '<div class="empty">Aucun minerai ne correspond à cette recherche.</div>';
    }
    draw('');
    bindSearch('q', draw);
  }

  /* ---------- Redstone & Farms ---------- */
  function stepsList(steps) {
    if (!steps || !steps.length) return '';
    return '<ol>' + steps.map(function (s) { return '<li>' + esc(val(s)) + '</li>'; }).join('') + '</ol>';
  }
  function viewRedstone() {
    var R = B.redstone || {};
    var components = R.components || [], circuits = R.circuits || [];
    app.innerHTML = pageHead(catOf('redstone'),
      'La poudre de redstone relie les composants entre eux, comme un fil électrique. Commencez par les composants, puis reproduisez un circuit.') +
      '<h2>Composants</h2><div class="rows">' + (components.length ? components.map(function (c) {
        return '<article class="row">' + imgTag(c.img, '', 72) + '<div class="row-body">' +
          '<h3 class="row-title">' + esc(c.name) + '</h3>' +
          (c.use ? '<p>' + esc(val(c.use)) + '</p>' : '') + '</div></article>';
      }).join('') : '<div class="empty">Composants à venir.</div>') + '</div>' +
      '<h2>Circuits à reproduire</h2><div class="rows">' + (circuits.length ? circuits.map(function (c) {
        return '<article class="row">' + imgTag(c.img, '', 72) + '<div class="row-body">' +
          '<h3 class="row-title">' + esc(c.name) + '</h3>' +
          (c.level ? '<span class="tag">' + esc(val(c.level)) + '</span>' : '') +
          (c.materials ? '<p><strong>Matériaux :</strong> ' + esc(val(c.materials)) + '</p>' : '') +
          stepsList(c.steps) + '</div></article>';
      }).join('') : '<div class="empty">Circuits à venir.</div>') + '</div>';
  }
  function viewFarms() {
    var farms = (B.redstone && B.redstone.farms) || [];
    app.innerHTML = pageHead(catOf('farms'),
      'Des fermes simples à construire : récoltes et ressources en classique, niveaux d’expérience en farm à XP.') +
      '<div class="tabs" id="tabs">' +
      [['toutes', 'Toutes'], ['classique', 'Classiques'], ['xp', 'Farm à XP']].map(function (t) {
        return '<button type="button" data-type="' + t[0] + '" class="' + (state.farmType === t[0] ? 'on' : '') + '">' + t[1] + '</button>';
      }).join('') + '</div><div class="rows" id="list"></div>';
    function draw() {
      var rows = farms.filter(function (f) { return state.farmType === 'toutes' || f.type === state.farmType; });
      document.getElementById('list').innerHTML = rows.length ? rows.map(function (f) {
        return '<article class="row">' + imgTag(f.img, '', 72) + '<div class="row-body">' +
          '<h3 class="row-title">' + esc(f.name) + '</h3>' +
          '<span class="tag">' + (f.type === 'xp' ? 'Farm à XP' : 'Classique') + '</span>' +
          (f.yield ? '<p><strong>Rendement :</strong> ' + esc(val(f.yield)) + '</p>' : '') +
          (f.materials ? '<p><strong>Matériaux :</strong> ' + esc(val(f.materials)) + '</p>' : '') +
          stepsList(f.steps) + '</div></article>';
      }).join('') : '<div class="empty">Aucune ferme dans cette catégorie.</div>';
    }
    document.getElementById('tabs').addEventListener('click', function (ev) {
      var b = ev.target.closest('button[data-type]');
      if (!b) return;
      state.farmType = b.getAttribute('data-type');
      document.querySelectorAll('#tabs button').forEach(function (x) { x.classList.toggle('on', x === b); });
      draw();
    });
    draw();
  }

  /* ---------- Update ---------- */
  function viewUpdate() {
    var u = B.update || {};
    app.innerHTML = pageHead(catOf('update'), 'Les nouveautés de la dernière mise à jour de Minecraft.') +
      (u.version || u.title
        ? '<p class="counter">' + esc(val(u.version)) + (u.date ? ' — ' + esc(fmtDate(u.date) || val(u.date)) : '') + '</p>' +
          (u.title ? '<h2>' + esc(val(u.title)) + '</h2>' : '') +
          (u.summary ? '<p class="muted">' + esc(val(u.summary)) + '</p>' : '') +
          (u.features && u.features.length
            ? '<h2>Nouveautés</h2><div class="rows">' + u.features.map(function (f) {
                return '<div class="row"><div class="row-body"><p>' + esc(val(f)) + '</p></div></div>';
              }).join('') + '</div>' : '') +
          (u.sourceUrl ? '<p style="margin-top:22px"><a class="btn" href="' + esc(u.sourceUrl) + '" target="_blank" rel="noopener">Source officielle &gt;</a></p>' : '')
        : '<div class="empty">Informations de mise à jour à venir.</div>');
  }

  /* ---------- Compte ---------- */
  function afterAuth(user) {
    state.user = user;
    reflectUser();
    return syncFromAccount().then(function () { render(); });
  }
  function syncFromAccount() {
    if (!state.user) return Promise.resolve();
    return api('/api/state').then(function (r) {
      if (!r.ok) return;
      var data = (r.data && r.data.data) || {};
      var server = Array.isArray(data.progress) ? data.progress : [];
      var before = state.progress.size;
      server.forEach(function (id) { state.progress.add(id); }); /* fusion sans perte : union */
      if (!state.editionChosen && (data.edition === 'java' || data.edition === 'bedrock')) {
        state.edition = data.edition;
        lsSet('biblio_edition', state.edition);
        reflectEdition();
      }
      lsSet('biblio_progress', Array.from(state.progress));
      updateSideProgress();
      if (state.progress.size !== before || server.length !== state.progress.size) saveProgress();
    });
  }
  function authForm(mode) {
    return '<form class="form" id="auth-form" novalidate>' +
      '<div class="field"><label for="auth-user">Pseudo</label>' +
      '<input id="auth-user" name="username" autocomplete="username" maxlength="20" required></div>' +
      '<div class="field"><label for="auth-pin">Code PIN (4 à 6 chiffres)</label>' +
      '<input id="auth-pin" name="pin" type="password" inputmode="numeric" pattern="[0-9]*" maxlength="6" autocomplete="' +
      (mode === 'register' ? 'new-password' : 'current-password') + '" required></div>' +
      '<p class="form-error" id="auth-error" hidden></p>' +
      '<button class="btn solid" type="submit">' + (mode === 'register' ? 'Créer mon compte' : 'Se connecter') + '</button>' +
      '</form>';
  }
  function viewCompte() {
    var head = '<div class="page-head">' + imgTag('img/categories/compte.png', 'cat-img', 84) +
      '<h1>Mon compte</h1><p>Un compte garde votre progression de survie et vous ouvre l’espace collaboratif et les avis.</p></div>';
    if (!state.user) {
      app.innerHTML = head + '<div class="auth-grid"><div>' +
        '<div class="tabs" id="auth-tabs">' +
        '<button type="button" data-mode="login" class="on">Connexion</button>' +
        '<button type="button" data-mode="register">Inscription</button></div>' +
        '<div id="auth-zone">' + authForm('login') + '</div></div>' +
        '<div><p class="auth-sep">Ou avec Discord</p>' +
        '<a class="btn-discord" href="/api/auth/discord/start">Continuer avec Discord</a>' +
        '<p class="small" style="margin-top:14px">La connexion Discord crée votre compte automatiquement si besoin. ' +
        'Vous pourrez ensuite définir un code PIN pour vous connecter aussi sans Discord.</p></div></div>';
      var mode = 'login';
      function bindForm() {
        document.getElementById('auth-form').addEventListener('submit', function (ev) {
          ev.preventDefault();
          var username = document.getElementById('auth-user').value.trim();
          var pin = document.getElementById('auth-pin').value.trim();
          var err = document.getElementById('auth-error');
          err.hidden = true;
          if (!username || !/^\d{4,6}$/.test(pin)) {
            err.textContent = 'Indiquez un pseudo et un code PIN de 4 à 6 chiffres.';
            err.hidden = false; return;
          }
          var btn = ev.target.querySelector('button[type=submit]');
          btn.disabled = true;
          api(mode === 'register' ? '/api/register' : '/api/login', { method: 'POST', body: { username: username, pin: pin } })
            .then(function (r) {
              btn.disabled = false;
              if (!r.ok) {
                err.textContent = r.status === 0
                  ? 'Service de compte indisponible pour le moment. Le guide reste utilisable en invité.'
                  : errMsg(r.data, mode === 'register' ? 'Inscription impossible.' : 'Connexion impossible.');
                err.hidden = false; return;
              }
              return api('/api/me').then(function (me) {
                toast(mode === 'register' ? 'Compte créé, bienvenue !' : 'Bon retour !');
                return afterAuth((me.data && me.data.user) || r.data.user || { username: username });
              });
            });
        });
      }
      bindForm();
      document.getElementById('auth-tabs').addEventListener('click', function (ev) {
        var b = ev.target.closest('button[data-mode]');
        if (!b) return;
        mode = b.getAttribute('data-mode');
        document.querySelectorAll('#auth-tabs button').forEach(function (x) { x.classList.toggle('on', x === b); });
        document.getElementById('auth-zone').innerHTML = authForm(mode);
        bindForm();
      });
      return;
    }
    var u = state.user;
    var discordLine = u.hasDiscord
      ? '<p><strong>Discord lié :</strong> ' + esc(u.discordUsername || '') +
        (u.discordHandle ? ' <span class="muted">(@' + esc(u.discordHandle) + ')</span>' : '') + '</p>'
      : '<p class="muted">Aucun compte Discord lié.</p><p><a class="btn-discord" href="/api/auth/discord/start">Lier mon compte Discord</a></p>';
    app.innerHTML = head +
      '<div class="account-card"><div class="account-head">' +
      avatarTag(u.avatar, 'account-avatar', 64) +
      '<div><h2 style="margin:0" data-no-i18n>' + esc(u.username) + '</h2>' +
      '<p class="small" style="margin:4px 0 0">Survie : ' + doneCount() + '/' + totalSteps() + ' étapes — Niveau ' + level() +
      ' — Édition ' + (state.edition === 'java' ? 'Java' : 'Bedrock') + '</p></div></div>' +
      discordLine +
      '<div class="btn-row"><button class="btn" id="logout" type="button">Se déconnecter</button></div></div>' +
      '<h2>Choisis ton avatar</h2>' +
      '<p class="muted">Touche une tête, elle devient ton avatar partout sur le site.</p>' +
      searchBox('avatar-search', 'Rechercher une tête…') +
      '<div class="avatar-grid" id="avatar-grid">' + AVATARS.map(function (a) {
        var enName = (EN.bestiaire && EN.bestiaire[a.id] && EN.bestiaire[a.id].name) || a.name;
        var on = avatarId(u.avatar) === a.id;
        return '<button type="button" class="avatar-choice' + (on ? ' on' : '') + '" data-avatar="' + esc(a.id) +
          '" data-search="' + esc(norm(a.name + ' ' + enName + ' ' + a.id)) + '" aria-pressed="' + (on ? 'true' : 'false') +
          '" title="' + esc(a.name) + '" aria-label="' + esc(a.name) + '">' +
          avatarTag(a.id, '', 64) + '<span>' + esc(a.name) + '</span></button>';
      }).join('') + '</div>' +
      '<p class="empty" id="avatar-empty" hidden>Aucune tête ne correspond à cette recherche.</p>' +
      '<h2>' + (u.pinSet ? 'Changer mon code PIN' : 'Définir un code PIN') + '</h2>' +
      '<form class="form" id="pin-form" novalidate>' +
      (u.pinSet ? '<div class="field"><label for="pin-current">Code PIN actuel</label>' +
        '<input id="pin-current" type="password" inputmode="numeric" maxlength="6" autocomplete="current-password"></div>' : '') +
      '<div class="field"><label for="pin-new">Nouveau code PIN (4 à 6 chiffres)</label>' +
      '<input id="pin-new" type="password" inputmode="numeric" maxlength="6" autocomplete="new-password"></div>' +
      '<p class="form-error" id="pin-error" hidden></p><p class="form-ok" id="pin-ok" hidden></p>' +
      '<button class="btn" type="submit">Enregistrer le code PIN</button></form>' +
      '<div class="danger-zone"><h2 style="margin-top:0">Supprimer mon compte</h2>' +
      '<p class="muted">Cette action est définitive : compte, progression et avis seront effacés, et vos mondes collaboratifs supprimés.</p>' +
      '<form class="form" id="delete-form" novalidate>' +
      (u.pinSet ? '<div class="field"><label for="delete-pin">Votre code PIN pour confirmer</label>' +
        '<input id="delete-pin" type="password" inputmode="numeric" maxlength="6" autocomplete="current-password"></div>'
        : '<div class="field"><label><input type="checkbox" id="delete-confirm" style="width:auto"> Je confirme la suppression définitive de mon compte.</label></div>') +
      '<p class="form-error" id="delete-error" hidden></p>' +
      '<button class="btn danger" type="submit">Supprimer définitivement</button></form></div>';

    document.getElementById('logout').addEventListener('click', function () {
      api('/api/logout', { method: 'POST' }).then(function () {
        state.user = null; reflectUser(); toast('Vous êtes déconnecté.'); render();
      });
    });
    bindSearch('avatar-search', function (q) {
      var needle = norm(q), visible = 0;
      document.querySelectorAll('#avatar-grid .avatar-choice').forEach(function (b) {
        var show = !needle || b.getAttribute('data-search').indexOf(needle) !== -1;
        b.hidden = !show;
        if (show) visible++;
      });
      document.getElementById('avatar-empty').hidden = visible > 0;
    });
    document.getElementById('avatar-grid').addEventListener('click', function (ev) {
      var b = ev.target.closest('button[data-avatar]');
      if (!b || b.disabled) return;
      var chosen = b.getAttribute('data-avatar');
      if (avatarId(state.user.avatar) === chosen) return;
      b.disabled = true;
      api('/api/avatar', { method: 'PUT', body: { avatar: chosen } }).then(function (r) {
        b.disabled = false;
        if (!r.ok) { toast(errMsg(r.data, 'Avatar non enregistré.'), true); return; }
        state.user.avatar = avatarId((r.data && r.data.avatar) || chosen);
        reflectUser();
        document.querySelectorAll('#avatar-grid .avatar-choice').forEach(function (x) {
          var on = x.getAttribute('data-avatar') === state.user.avatar;
          x.classList.toggle('on', on);
          x.setAttribute('aria-pressed', on ? 'true' : 'false');
        });
        var headImg = document.querySelector('.account-head .account-avatar');
        if (headImg) headImg.src = avatarImg(state.user.avatar);
        toast(lang === 'en' ? 'Avatar saved!' : 'Avatar enregistré !');
      });
    });
    document.getElementById('pin-form').addEventListener('submit', function (ev) {
      ev.preventDefault();
      var err = document.getElementById('pin-error'), ok = document.getElementById('pin-ok');
      err.hidden = true; ok.hidden = true;
      var newPin = document.getElementById('pin-new').value.trim();
      var currentPin = u.pinSet ? document.getElementById('pin-current').value.trim() : '';
      if (!/^\d{4,6}$/.test(newPin) || (u.pinSet && !/^\d{4,6}$/.test(currentPin))) {
        err.textContent = 'Le code PIN doit contenir 4 à 6 chiffres.'; err.hidden = false; return;
      }
      api('/api/change-pin', { method: 'POST', body: { currentPin: currentPin || undefined, newPin: newPin } }).then(function (r) {
        if (!r.ok) { err.textContent = errMsg(r.data, 'Changement impossible.'); err.hidden = false; return; }
        state.user.pinSet = true;
        ok.textContent = 'Code PIN enregistré.'; ok.hidden = false;
        ev.target.reset();
      });
    });
    document.getElementById('delete-form').addEventListener('submit', function (ev) {
      ev.preventDefault();
      var err = document.getElementById('delete-error');
      err.hidden = true;
      var body;
      if (u.pinSet) {
        var pin = document.getElementById('delete-pin').value.trim();
        if (!/^\d{4,6}$/.test(pin)) { err.textContent = 'Indiquez votre code PIN.'; err.hidden = false; return; }
        body = { pin: pin };
      } else {
        if (!document.getElementById('delete-confirm').checked) {
          err.textContent = 'Cochez la case de confirmation.'; err.hidden = false; return;
        }
        body = { confirm: true };
      }
      if (!confirmT('Supprimer définitivement votre compte ?')) return;
      api('/api/delete-account', { method: 'POST', body: body }).then(function (r) {
        if (!r.ok) { err.textContent = errMsg(r.data, 'Suppression impossible.'); err.hidden = false; return; }
        state.user = null; reflectUser();
        toast('Compte supprimé.');
        location.hash = '#/';
        render();
      });
    });
  }

  /* ---------- Avis ---------- */
  function viewAvis() {
    app.innerHTML = '<div class="page-head">' + imgTag('img/categories/avis.png', 'cat-img', 84) +
      '<h1>Avis</h1><p>Ce que les lecteurs pensent de La Bibliothèque.</p><div id="avis-head"></div></div>' +
      '<div id="avis-form-zone"></div><div id="avis-list"><p class="muted">Chargement des avis…</p></div>';
    api('/api/reviews').then(function (r) {
      var listEl = document.getElementById('avis-list');
      if (!listEl) return;
      if (!r.ok) {
        drawReviewForm(null);
        listEl.innerHTML = '<div class="empty">Les avis sont indisponibles pour le moment.</div>';
        return;
      }
      var data = r.data || {};
      var reviews = data.reviews || [];
      var mine = reviews.filter(function (x) { return x.mine; })[0];
      document.getElementById('avis-head').innerHTML = data.count
        ? '<p>' + starsHtml(data.average || 0) + ' <strong>' + (lang === 'en' ? Number(data.average || 0).toFixed(1) : Number(data.average || 0).toFixed(1).replace('.', ',')) + '/5</strong> ' +
          '<span class="muted">(' + data.count + ' avis)</span></p>'
        : '<p class="muted">Pas encore d’avis : soyez le premier.</p>';
      drawReviewForm(mine);
      listEl.innerHTML = reviews.length ? reviews.map(function (rev) {
        return '<article class="review" data-id="' + esc(rev.id) + '">' +
          '<div class="review-head"><span class="who">' + whoTag(rev.username, rev.avatar, 36) + '</span>' + starsHtml(rev.rating) +
          '<span class="when">' + esc(fmtDate(rev.updatedAt || rev.createdAt)) + '</span>' +
          (rev.hidden ? '<span class="badge-hidden">Masqué</span>' : '') +
          (rev.reports && data.isAdmin ? '<span class="small">' + rev.reports + ' signalement(s)</span>' : '') + '</div>' +
          (rev.comment ? '<p class="muted" data-no-i18n>' + esc(rev.comment) + '</p>' : '') +
          '<div class="review-actions">' +
          (rev.mine ? '<button type="button" data-act="edit">Modifier</button><button type="button" data-act="delete-mine">Supprimer</button>' : '') +
          (!rev.mine && state.user ? '<button type="button" data-act="report">Signaler</button>' : '') +
          (data.isAdmin && rev.hidden ? '<button type="button" data-act="restore">Restaurer</button>' : '') +
          (data.isAdmin && !rev.mine ? '<button type="button" data-act="delete-admin">Supprimer (admin)</button>' : '') +
          '</div></article>';
      }).join('') : '<div class="empty">Aucun avis pour le moment.</div>';
      listEl.addEventListener('click', function (ev) {
        var b = ev.target.closest('button[data-act]');
        if (!b) return;
        var id = b.closest('.review').getAttribute('data-id');
        var act = b.getAttribute('data-act');
        if (act === 'edit') {
          var zone = document.getElementById('avis-form-zone');
          zone.scrollIntoView({ behavior: 'smooth' });
          var ta = document.getElementById('review-comment');
          if (ta) ta.focus();
          return;
        }
        var req = null;
        if (act === 'delete-mine') {
          if (!confirmT('Supprimer votre avis ?')) return;
          req = api('/api/reviews', { method: 'DELETE' });
        } else if (act === 'report') {
          req = api('/api/reviews/' + encodeURIComponent(id) + '/report', { method: 'POST', body: {} });
        } else if (act === 'restore') {
          req = api('/api/reviews/' + encodeURIComponent(id) + '/restore', { method: 'POST', body: {} });
        } else if (act === 'delete-admin') {
          if (!confirmT('Supprimer cet avis ?')) return;
          req = api('/api/reviews/' + encodeURIComponent(id), { method: 'DELETE' });
        }
        if (req) req.then(function (res) {
          if (!res.ok) { toast(errMsg(res.data), true); return; }
          toast(act === 'report' ? 'Merci, avis signalé.' : 'C’est fait.');
          viewAvis();
        });
      });
    });
    function drawReviewForm(mine) {
      var zone = document.getElementById('avis-form-zone');
      if (!zone) return;
      if (!state.user) {
        zone.innerHTML = loginPrompt('Connectez-vous pour laisser un avis.');
        return;
      }
      state.reviewRating = mine ? mine.rating : 0;
      zone.innerHTML = '<h2>' + (mine ? 'Votre avis' : 'Laisser un avis') + '</h2>' +
        '<form class="form" id="review-form" novalidate>' +
        '<div class="star-input" id="star-input" role="radiogroup" aria-label="Note de 1 à 5 étoiles">' +
        [1, 2, 3, 4, 5].map(function (n) {
          return '<button type="button" data-star="' + n + '" aria-label="' + n + ' étoile' + (n > 1 ? 's' : '') + '">' +
            '<svg viewBox="0 0 24 24"><path d="M12 2l2.9 6.6 7.1.6-5.4 4.7 1.6 7-6.2-3.7-6.2 3.7 1.6-7L2 9.2l7.1-.6z" stroke="#56be3c" stroke-width="1.4"/></svg></button>';
        }).join('') + '</div>' +
        '<div class="field"><label for="review-comment">Votre commentaire (optionnel)</label>' +
        '<textarea id="review-comment" maxlength="1000">' + esc(mine ? mine.comment || '' : '') + '</textarea></div>' +
        '<p class="form-error" id="review-error" hidden></p>' +
        '<button class="btn solid" type="submit">' + (mine ? 'Mettre à jour mon avis' : 'Publier mon avis') + '</button></form>';
      function paintStars() {
        document.querySelectorAll('#star-input button').forEach(function (b) {
          var on = Number(b.getAttribute('data-star')) <= state.reviewRating;
          b.querySelector('path').setAttribute('fill', on ? '#56be3c' : 'none');
        });
      }
      paintStars();
      document.getElementById('star-input').addEventListener('click', function (ev) {
        var b = ev.target.closest('button[data-star]');
        if (!b) return;
        state.reviewRating = Number(b.getAttribute('data-star'));
        paintStars();
      });
      document.getElementById('review-form').addEventListener('submit', function (ev) {
        ev.preventDefault();
        var err = document.getElementById('review-error');
        err.hidden = true;
        if (!state.reviewRating) { err.textContent = 'Choisissez une note de 1 à 5 étoiles.'; err.hidden = false; return; }
        var body = { rating: state.reviewRating, comment: document.getElementById('review-comment').value.trim() };
        api('/api/reviews', { method: mine ? 'PUT' : 'POST', body: body }).then(function (r) {
          if (!r.ok) { err.textContent = errMsg(r.data, 'Publication impossible.'); err.hidden = false; return; }
          toast('Merci pour votre avis !');
          viewAvis();
        });
      });
    }
  }

  /* ---------- Espace collaboratif ---------- */
  function platformLabel(p) { return p === 'ps5' ? 'PS5' : 'PC'; }
  function viewCollab() {
    var head = pageHead(catOf('collaboratif'),
      'Créez un monde avec vos amis, places illimitées : la progression de survie se coche en commun, avec des notes, des photos et une discussion.');
    if (!state.user) {
      app.innerHTML = head + loginPrompt('Connectez-vous pour créer ou rejoindre un monde collaboratif.');
      return;
    }
    app.innerHTML = head + '<div id="worlds"><p class="muted">Chargement de vos mondes…</p></div>' +
      '<div class="two-col"><div><h2>Créer un monde</h2>' +
      '<form class="form" id="create-world" novalidate>' +
      '<div class="field"><label for="world-name">Nom du monde</label><input id="world-name" maxlength="40" required></div>' +
      '<div class="field"><label for="world-platform">Plateforme</label><select id="world-platform">' +
      '<option value="ps5">PS5</option><option value="pc">PC</option></select></div>' +
      '<p class="small">Places illimitées, quel que soit le nombre d’amis.</p>' +
      '<p class="form-error" id="create-error" hidden></p>' +
      '<button class="btn solid" type="submit">Créer le monde</button></form></div>' +
      '<div><h2>Rejoindre un monde</h2>' +
      '<form class="form" id="join-code" novalidate>' +
      '<div class="field"><label for="join-code-input">Code d’invitation</label><input id="join-code-input" maxlength="16" autocomplete="off"></div>' +
      '<button class="btn" type="submit">Rejoindre avec le code</button></form>' +
      '<form class="form" id="join-owner" novalidate style="margin-top:22px">' +
      '<div class="field"><label for="join-owner-input">Ou pseudo du créateur du monde</label><input id="join-owner-input" maxlength="20" autocomplete="off"></div>' +
      '<p class="form-error" id="join-error" hidden></p>' +
      '<button class="btn" type="submit">Rejoindre ce monde</button></form></div></div>';
    api('/api/collab/worlds').then(function (r) {
      var el = document.getElementById('worlds');
      if (!el) return;
      if (!r.ok) { el.innerHTML = '<div class="empty">Espace collaboratif indisponible pour le moment.</div>'; return; }
      var worlds = r.data.worlds || r.data || [];
      el.innerHTML = '<h2>Vos mondes</h2>' + (worlds.length ? '<div class="rows">' + worlds.map(function (w) {
        return '<a class="world-card" href="#/collaboratif/' + esc(w.id) + '">' +
          imgTag('img/categories/collaboratif.png', '', 54) +
          '<span class="grow"><span class="row-title" data-no-i18n>' + esc(w.name) + '</span><br>' +
          '<span class="muted">' + platformLabel(w.platform) + ' — ' + esc(w.memberCount != null ? w.memberCount : '?') +
          ' membre(s), places illimitées' +
          (w.ownerName ? ' — créé par ' + whoTag(w.ownerName, w.ownerAvatar, 24) : '') +
          (w.role === 'admin' || w.role === 'owner' ? ' — vous êtes le créateur' : '') + '</span></span>' +
          '<span class="arrow" style="font-family:var(--pixel);color:var(--green)">&gt;</span></a>';
      }).join('') + '</div>' : '<div class="empty">Vous n’avez pas encore de monde. Créez-en un ou rejoignez celui d’un ami.</div>');
    });
    document.getElementById('create-world').addEventListener('submit', function (ev) {
      ev.preventDefault();
      var name = document.getElementById('world-name').value.trim();
      var err = document.getElementById('create-error');
      err.hidden = true;
      if (!name) { err.textContent = 'Donnez un nom à votre monde.'; err.hidden = false; return; }
      api('/api/collab/worlds', { method: 'POST', body: { name: name, platform: document.getElementById('world-platform').value } })
        .then(function (r) {
          if (!r.ok) { err.textContent = errMsg(r.data, 'Création impossible.'); err.hidden = false; return; }
          var w = r.data.world || r.data;
          toast('Monde créé ! Partagez le code d’invitation à vos amis.');
          if (w && w.id) location.hash = '#/collaboratif/' + w.id; else render();
        });
    });
    function join(body) {
      var err = document.getElementById('join-error');
      err.hidden = true;
      api('/api/collab/join', { method: 'POST', body: body }).then(function (r) {
        if (!r.ok) { err.textContent = errMsg(r.data, 'Impossible de rejoindre ce monde.'); err.hidden = false; return; }
        var w = r.data.world || r.data;
        toast('Bienvenue dans le monde !');
        if (w && w.id) location.hash = '#/collaboratif/' + w.id; else render();
      });
    }
    document.getElementById('join-code').addEventListener('submit', function (ev) {
      ev.preventDefault();
      var code = document.getElementById('join-code-input').value.trim();
      if (code) join({ code: code });
    });
    document.getElementById('join-owner').addEventListener('submit', function (ev) {
      ev.preventDefault();
      var owner = document.getElementById('join-owner-input').value.trim();
      if (owner) join({ owner: owner });
    });
  }

  function viewWorld(id) {
    if (!state.user) {
      app.innerHTML = pageHead(catOf('collaboratif'), '') +
        loginPrompt('Connectez-vous pour ouvrir ce monde collaboratif.');
      return;
    }
    app.innerHTML = '<p class="muted">Chargement du monde…</p>';
    var base = '/api/collab/worlds/' + encodeURIComponent(id);
    api(base).then(function (r) {
      if (!r.ok) {
        app.innerHTML = '<h1>Monde introuvable</h1><p class="muted">' + esc(errMsg(r.data)) + '</p>' +
          '<p><a class="btn" href="#/collaboratif">&lt; Retour aux mondes</a></p>';
        return;
      }
      drawWorld(r.data.world || r.data);
    });

    function drawWorld(w) {
      var isOwner = w.role === 'admin' || w.role === 'owner';
      var checked = new Set((w.progress && w.progress.checked) || []);
      var revision = w.progressRevision;
      var total = totalSteps();
      app.innerHTML =
        '<p><a href="#/collaboratif">&lt; Tous mes mondes</a></p>' +
        '<div class="page-head"><h1 data-no-i18n>' + esc(w.name) + '</h1>' +
        '<p>' + platformLabel(w.platform) + ' — ' + esc(w.memberCount) + ' membre(s), places illimitées' +
        (w.ownerName ? ' — créé par ' + whoTag(w.ownerName, w.ownerAvatar, 28) : '') + '</p>' +
        (w.inviteCode ? '<p class="small">Code d’invitation à partager :</p><p><span class="code-box">' + esc(w.inviteCode) + '</span> ' +
          '<button class="btn small-btn" id="copy-code" type="button">Copier</button></p>' : '') +
        '</div>' +
        '<h2>Membres</h2><div id="members">' + (w.members || []).map(function (m) {
          return '<div class="member">' + avatarTag(m.avatar, '', 40) +
            '<span class="grow"><strong data-no-i18n>' + esc(m.username) + '</strong>' +
            (m.role === 'admin' || m.role === 'owner' ? ' <span class="tag">Créateur</span>' : '') + '</span>' +
            (isOwner && m.role !== 'admin' && m.role !== 'owner'
              ? '<button class="btn small-btn danger" type="button" data-kick="' + esc(m.userId) + '">Retirer</button>' : '') +
            '</div>';
        }).join('') + '</div>' +
        '<div class="btn-row">' +
        (isOwner ? '<button class="btn" id="regen" type="button">Régénérer le code</button>' +
          '<button class="btn danger" id="delete-world" type="button">Supprimer le monde</button>'
          : '<button class="btn danger" id="leave" type="button">Quitter le monde</button>') +
        '</div>' +
        '<h2>Progression partagée</h2>' +
        '<div class="progress-line"><span class="counter" id="world-counter">' + checked.size + '/' + total + ' étapes</span>' +
        '<div class="xp-bar"><div class="xp-fill" id="world-fill" style="width:' + (total ? checked.size / total * 100 : 0) + '%"></div></div></div>' +
        '<p class="small">Les étapes cochées ici le sont pour tout le monde.</p>' +
        '<div id="world-steps">' + stepsHtml(checked, 'wstep-') + '</div>' +
        '<h2>Notes du monde</h2><div id="notes"></div>' +
        '<form class="form" id="note-form" novalidate style="max-width:640px">' +
        '<h3 id="note-form-title">Nouvelle note</h3>' +
        '<div class="field"><label for="note-name">Titre</label><input id="note-name" maxlength="80"></div>' +
        '<div class="field"><label for="note-text">Texte</label><textarea id="note-text" maxlength="5000"></textarea></div>' +
        '<p class="form-error" id="note-error" hidden></p>' +
        '<div class="btn-row"><button class="btn solid" type="submit" id="note-submit">Ajouter la note</button>' +
        '<button class="btn" type="button" id="note-cancel" hidden>Annuler</button></div></form>' +
        '<h2>Photos du monde</h2>' +
        '<p class="small">Partagez vos constructions en photo avec le groupe. ' +
        'Photo compressée automatiquement (400 Ko maximum), 60 photos et 20 Mo maximum par monde. ' +
        'Seuls les membres du monde voient les photos.</p>' +
        '<div id="photos"><p class="muted">Chargement des photos…</p></div>' +
        '<form class="form" id="photo-form" novalidate style="max-width:640px">' +
        '<div class="field"><label for="photo-file">Ajouter une photo</label>' +
        '<input id="photo-file" type="file" accept="image/*"></div>' +
        '<div class="field"><label for="photo-caption">Légende (optionnel)</label>' +
        '<input id="photo-caption" maxlength="200" placeholder="Ex. Notre château terminé !"></div>' +
        '<p class="form-error" id="photo-error" hidden></p>' +
        '<button class="btn solid" type="submit" id="photo-submit">Publier la photo</button></form>' +
        '<h2>Discussion</h2><div class="chat" id="chat"><p class="muted">Chargement…</p></div>' +
        '<form class="chat-form" id="chat-form"><input id="chat-input" maxlength="1000" placeholder="Écrire un message…" autocomplete="off">' +
        '<button class="btn solid" type="submit">Envoyer</button></form>';

      var copyBtn = document.getElementById('copy-code');
      if (copyBtn) copyBtn.addEventListener('click', function () {
        var code = w.inviteCode;
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(code).then(function () { toast('Code copié : ' + code); });
        } else toast('Code d’invitation : ' + code);
      });
      document.getElementById('members').addEventListener('click', function (ev) {
        var b = ev.target.closest('button[data-kick]');
        if (!b) return;
        if (!confirmT('Retirer ce membre du monde ?')) return;
        api(base + '/members/' + encodeURIComponent(b.getAttribute('data-kick')), { method: 'DELETE' }).then(function (r) {
          if (!r.ok) { toast(errMsg(r.data), true); return; }
          toast('Membre retiré.'); viewWorld(id);
        });
      });
      var regen = document.getElementById('regen');
      if (regen) regen.addEventListener('click', function () {
        if (!confirmT('Régénérer le code ? L’ancien code ne fonctionnera plus.')) return;
        api(base + '/regenerate-code', { method: 'POST', body: {} }).then(function (r) {
          if (!r.ok) { toast(errMsg(r.data), true); return; }
          toast('Nouveau code généré.'); viewWorld(id);
        });
      });
      var del = document.getElementById('delete-world');
      if (del) del.addEventListener('click', function () {
        if (!confirmT('Supprimer définitivement ce monde, sa progression, ses notes et sa discussion ?')) return;
        api(base, { method: 'DELETE' }).then(function (r) {
          if (!r.ok) { toast(errMsg(r.data), true); return; }
          toast('Monde supprimé.'); location.hash = '#/collaboratif';
        });
      });
      var leave = document.getElementById('leave');
      if (leave) leave.addEventListener('click', function () {
        if (!confirmT('Quitter ce monde ?')) return;
        api(base + '/leave', { method: 'POST', body: {} }).then(function (r) {
          if (!r.ok) { toast(errMsg(r.data), true); return; }
          toast('Vous avez quitté le monde.'); location.hash = '#/collaboratif';
        });
      });

      /* Progression partagée */
      var saving = false;
      document.getElementById('world-steps').addEventListener('change', function (ev) {
        var cb = ev.target.closest('input[data-step]');
        if (!cb) return;
        if (cb.checked) checked.add(cb.getAttribute('data-step'));
        else checked.delete(cb.getAttribute('data-step'));
        cb.closest('.step').classList.toggle('done', cb.checked);
        document.getElementById('world-counter').textContent = checked.size + '/' + total + ' étapes';
        document.getElementById('world-fill').style.width = (total ? checked.size / total * 100 : 0) + '%';
        if (saving) return;
        saving = true;
        setTimeout(function () {
          api(base + '/progress', { method: 'PUT', body: { checked: Array.from(checked), revision: revision } })
            .then(function (r) {
              saving = false;
              if (r.ok) {
                if (r.data && r.data.progressRevision != null) revision = r.data.progressRevision;
                else if (r.data && r.data.revision != null) revision = r.data.revision;
                return;
              }
              if (r.status === 409) {
                toast('Un membre vient de modifier la progression : elle a été rechargée.', true);
                viewWorld(id);
              } else toast(errMsg(r.data, 'Progression non enregistrée.'), true);
            });
        }, 350);
      });

      /* Notes */
      var editing = null; /* {id, revision} */
      function drawNotes() {
        var el = document.getElementById('notes');
        if (!el) return;
        var notes = w.notes || [];
        el.innerHTML = notes.length ? '<div class="rows">' + notes.map(function (n) {
          return '<article class="row"><div class="row-body"><h3 class="row-title" data-no-i18n>' + esc(n.name) + '</h3>' +
            '<p class="small">Par ' + whoTag(n.authorName || '', n.authorAvatar, 24) +
            (n.updatedByName && n.updatedByName !== n.authorName ? ', modifiée par ' + whoTag(n.updatedByName, n.updatedByAvatar, 24) : '') +
            (n.updatedAt ? ' — ' + esc(fmtDateTime(n.updatedAt)) : '') + '</p>' +
            '<div class="review-actions"><button type="button" data-note-open="' + esc(n.id) + '">Ouvrir / modifier</button>' +
            '<button type="button" data-note-delete="' + esc(n.id) + '">Supprimer</button></div>' +
            '</div></article>';
        }).join('') + '</div>' : '<div class="empty">Aucune note pour le moment : coordonnées, projets de construction, listes de matériaux…</div>';
      }
      drawNotes();
      document.getElementById('notes').addEventListener('click', function (ev) {
        var open = ev.target.closest('button[data-note-open]');
        var delB = ev.target.closest('button[data-note-delete]');
        if (open) {
          var nid = open.getAttribute('data-note-open');
          api(base + '/notes/' + encodeURIComponent(nid)).then(function (r) {
            if (!r.ok) { toast(errMsg(r.data), true); return; }
            var n = r.data.note || r.data;
            editing = { id: nid, revision: n.revision };
            document.getElementById('note-name').value = n.name || '';
            document.getElementById('note-text').value = n.text || '';
            document.getElementById('note-form-title').textContent = 'Modifier la note';
            document.getElementById('note-submit').textContent = 'Enregistrer';
            document.getElementById('note-cancel').hidden = false;
            document.getElementById('note-form').scrollIntoView({ behavior: 'smooth' });
          });
        } else if (delB) {
          if (!confirmT('Supprimer cette note ?')) return;
          api(base + '/notes/' + encodeURIComponent(delB.getAttribute('data-note-delete')), { method: 'DELETE' })
            .then(function (r) {
              if (!r.ok) { toast(errMsg(r.data), true); return; }
              toast('Note supprimée.'); viewWorld(id);
            });
        }
      });
      document.getElementById('note-cancel').addEventListener('click', function () {
        editing = null;
        document.getElementById('note-form').reset();
        document.getElementById('note-form-title').textContent = 'Nouvelle note';
        document.getElementById('note-submit').textContent = 'Ajouter la note';
        this.hidden = true;
      });
      document.getElementById('note-form').addEventListener('submit', function (ev) {
        ev.preventDefault();
        var err = document.getElementById('note-error');
        err.hidden = true;
        var name = document.getElementById('note-name').value.trim();
        var text = document.getElementById('note-text').value.trim();
        if (!name) { err.textContent = 'Donnez un titre à la note.'; err.hidden = false; return; }
        var req = editing
          ? api(base + '/notes/' + encodeURIComponent(editing.id), { method: 'PUT', body: { name: name, text: text, revision: editing.revision } })
          : api(base + '/notes', { method: 'POST', body: { name: name, text: text } });
        req.then(function (r) {
          if (!r.ok) {
            err.textContent = r.status === 409
              ? 'Un membre vient de modifier cette note : rouvrez-la pour voir la dernière version.'
              : errMsg(r.data, 'Note non enregistrée.');
            err.hidden = false; return;
          }
          toast(editing ? 'Note mise à jour.' : 'Note ajoutée.');
          viewWorld(id);
        });
      });


      /* Photos du monde */
      function drawPhotos(data) {
        var el = document.getElementById('photos');
        if (!el) return;
        var photos = data.photos || [];
        var q = data.quota || {};
        var quotaTxt = '<p class="small">' + photos.length + ' / ' + (q.maxCount || 60) + ' photos — ' +
          Math.round((q.bytes || 0) / 1024 / 1024 * 10) / 10 + ' / ' +
          Math.round((q.maxBytes || 20971520) / 1024 / 1024) + ' Mo utilisés.</p>';
        el.innerHTML = quotaTxt + (photos.length ? '<div class="photo-grid">' + photos.map(function (ph) {
          return '<figure class="photo-card">' +
            '<a href="' + base + '/photos/' + encodeURIComponent(ph.id) + '" target="_blank" rel="noopener">' +
            '<img src="' + base + '/photos/' + encodeURIComponent(ph.id) + '" alt="' + esc(ph.caption || 'Photo du monde') + '" loading="lazy"></a>' +
            '<figcaption>' + (ph.caption ? '<strong data-no-i18n>' + esc(ph.caption) + '</strong><br>' : '') +
            '<span class="small">Par ' + whoTag(ph.authorName || '', ph.authorAvatar, 24) +
            (ph.createdAt ? ' — ' + esc(fmtDateTime(ph.createdAt)) : '') + '</span>' +
            ((ph.mine || isOwner)
              ? '<br><button type="button" data-photo-delete="' + esc(ph.id) + '">Supprimer</button>' : '') +
            '</figcaption></figure>';
        }).join('') + '</div>'
          : '<div class="empty">Aucune photo pour le moment : publiez la première construction du groupe !</div>');
      }
      function loadPhotos() {
        return api(base + '/photos').then(function (r) {
          var el = document.getElementById('photos');
          if (!el) return;
          if (r.ok) drawPhotos(r.data);
          else el.innerHTML = '<div class="empty">Photos indisponibles pour le moment.</div>';
        });
      }
      loadPhotos();
      document.getElementById('photos').addEventListener('click', function (ev) {
        var b = ev.target.closest('button[data-photo-delete]');
        if (!b) return;
        if (!confirmT('Supprimer cette photo ?')) return;
        api(base + '/photos/' + encodeURIComponent(b.getAttribute('data-photo-delete')), { method: 'DELETE' })
          .then(function (r) {
            if (!r.ok) { toast(errMsg(r.data), true); return; }
            toast('Photo supprimée.'); loadPhotos();
          });
      });
      // Compression navigateur : max 1280 px, JPEG jusqu'à passer sous ~380 Ko.
      function compressPhoto(file) {
        return new Promise(function (resolve, reject) {
          var url = URL.createObjectURL(file);
          var img = new Image();
          img.onload = function () {
            URL.revokeObjectURL(url);
            var scale = Math.min(1, 1280 / Math.max(img.naturalWidth, img.naturalHeight));
            var canvas = document.createElement('canvas');
            canvas.width = Math.max(1, Math.round(img.naturalWidth * scale));
            canvas.height = Math.max(1, Math.round(img.naturalHeight * scale));
            canvas.getContext('2d').drawImage(img, 0, 0, canvas.width, canvas.height);
            var quality = 0.82;
            var dataUrl = canvas.toDataURL('image/jpeg', quality);
            while (dataUrl.length > 520000 && quality > 0.35) {
              quality -= 0.12;
              dataUrl = canvas.toDataURL('image/jpeg', quality);
            }
            if (dataUrl.length > 560000) { reject(new Error('trop lourde')); return; }
            resolve(dataUrl);
          };
          img.onerror = function () { URL.revokeObjectURL(url); reject(new Error('illisible')); };
          img.src = url;
        });
      }
      document.getElementById('photo-form').addEventListener('submit', function (ev) {
        ev.preventDefault();
        var err = document.getElementById('photo-error');
        var input = document.getElementById('photo-file');
        var btn = document.getElementById('photo-submit');
        err.hidden = true;
        if (!input.files || !input.files[0]) {
          err.textContent = 'Choisissez d’abord une photo.'; err.hidden = false; return;
        }
        btn.disabled = true; btn.textContent = 'Compression et envoi…';
        compressPhoto(input.files[0]).then(function (dataUrl) {
          return api(base + '/photos', { method: 'POST', body: {
            image: dataUrl,
            caption: document.getElementById('photo-caption').value.trim()
          } });
        }).then(function (r) {
          btn.disabled = false; btn.textContent = 'Publier la photo';
          if (!r.ok) { err.textContent = errMsg(r.data, 'Photo non publiée.'); err.hidden = false; return; }
          toast('Photo publiée dans le monde !');
          document.getElementById('photo-form').reset();
          loadPhotos();
        }).catch(function () {
          btn.disabled = false; btn.textContent = 'Publier la photo';
          err.textContent = 'Photo illisible ou trop lourde, même après compression.';
          err.hidden = false;
        });
      });

      /* Discussion */
      function drawMessages(messages) {
        var chat = document.getElementById('chat');
        if (!chat) return;
        var atBottom = chat.scrollHeight - chat.scrollTop - chat.clientHeight < 80;
        chat.innerHTML = messages.length ? messages.map(function (m) {
          return '<div class="msg"><span class="who">' + whoTag(m.authorName, m.authorAvatar, 32) + '</span>' +
            '<span class="when">' + esc(fmtDateTime(m.createdAt)) + '</span>' +
            '<p data-no-i18n>' + esc(m.body) + '</p>' +
            (m.mine ? '<button type="button" data-msg-delete="' + esc(m.id) + '">Supprimer</button>' : '') + '</div>';
        }).join('') : '<p class="muted">Aucun message : lancez la discussion.</p>';
        if (atBottom) chat.scrollTop = chat.scrollHeight;
      }
      function loadMessages(scroll) {
        return api(base + '/messages').then(function (r) {
          if (!document.getElementById('chat')) return;
          if (r.ok) drawMessages(r.data.messages || []);
          else if (scroll) document.getElementById('chat').innerHTML = '<p class="muted">Discussion indisponible.</p>';
        });
      }
      loadMessages(true).then(function () {
        var chat = document.getElementById('chat');
        if (chat) chat.scrollTop = chat.scrollHeight;
      });
      clearInterval(state.chatTimer);
      state.chatTimer = setInterval(function () { loadMessages(false); }, 15000);
      document.getElementById('chat').addEventListener('click', function (ev) {
        var b = ev.target.closest('button[data-msg-delete]');
        if (!b) return;
        api(base + '/messages/' + encodeURIComponent(b.getAttribute('data-msg-delete')), { method: 'DELETE' })
          .then(function (r) {
            if (!r.ok) { toast(errMsg(r.data), true); return; }
            loadMessages(false);
          });
      });
      document.getElementById('chat-form').addEventListener('submit', function (ev) {
        ev.preventDefault();
        var input = document.getElementById('chat-input');
        var body = input.value.trim();
        if (!body) return;
        input.value = '';
        api(base + '/messages', { method: 'POST', body: { body: body } }).then(function (r) {
          if (!r.ok) { toast(errMsg(r.data, 'Message non envoyé.'), true); input.value = body; return; }
          if (r.data && r.data.messages) drawMessages(r.data.messages);
          else loadMessages(false);
          var chat = document.getElementById('chat');
          if (chat) chat.scrollTop = chat.scrollHeight;
        });
      });
    }
  }


  /* ---------- Stuff Premium ---------- */
  function viewStuff() {
    var pieces = B.stuff || [];
    var intro = lang === 'en'
      ? 'The best enchanted gear, piece by piece. Protection IV on all 4 armor pieces is the premium default (64% reduction against almost everything). Merge books in a balanced tree on the anvil, never one by one.'
      : 'Le meilleur équipement enchanté, pièce par pièce. Protection IV sur les 4 pièces d’armure est le défaut premium (64 % de réduction contre presque tout). Fusionnez les livres en arbre équilibré à l’enclume, jamais un par un.';
    app.innerHTML = pageHead(catOf('stuff'), intro) + '<div class="rows">' + pieces.map(function (p) {
      return '<article class="row">' + imgTag(p.img, '', 72) + '<div class="row-body">' +
        '<h3 class="row-title">' + esc(L(p.name)) + '</h3>' +
        '<p class="ench-list">' + (p.ench || []).map(function (e) {
          return '<span class="tag ench-tag">' + imgTag('img/enchantements/livre-enchante-anime-v3.gif', 'ench-book', 22) + esc(L(e)) + '</span>';
        }).join(' ') + '</p>' +
        (p.option ? '<p>' + esc(L(p.option)) + '</p>' : '') +
        (p.anvil ? '<p class="muted">' + esc(L(p.anvil)) + '</p>' : '') +
        '</div></article>';
    }).join('') + '</div>';
  }

  /* ---------- Serveurs ---------- */
  function serverRows(list) {
    return '<div class="rows">' + (list || []).map(function (s) {
      var addr = s.address + (s.port ? ':' + s.port : '');
      return '<article class="row"><div class="row-body">' +
        '<h3 class="row-title">' + esc(s.name) + '</h3>' +
        '<p>' + esc(L(s.modes)) + '</p>' +
        '<p class="muted">' + esc(L(s.lang)) + '</p>' +
        '<p class="copy-row"><code class="code-chip">' + esc(addr) + '</code>' + copyBtn(addr) + '</p>' +
        (s.note ? '<p>' + esc(L(s.note)) + '</p>' : '') +
        '</div></article>';
    }).join('') + '</div>';
  }
  function viewServeurs() {
    var S = B.serveurs || {};
    var en = lang === 'en';
    app.innerHTML = pageHead(catOf('serveurs'), en
      ? 'The top online servers, checked on 28 December 2026. Bedrock covers phone, consoles and Windows; Java is for PC. Third-party servers, not affiliated with this site, Mojang or Microsoft.'
      : 'Les top serveurs en ligne, vérifiés le 28 décembre 2026. Bedrock couvre téléphone, consoles et Windows ; Java est pour PC. Serveurs tiers, non affiliés à ce site, à Mojang ni à Microsoft.') +
      '<h2>' + (en ? 'Bedrock — phone, consoles, Windows' : 'Bedrock — téléphone, consoles, Windows') + '</h2>' +
      '<p class="muted">' + (en
        ? 'On phone and Windows: Play, Servers tab, Add Server, address + port 19132. On PS5, Xbox and Switch, only featured servers in the Servers tab are reachable without tricks.'
        : 'Sur téléphone et Windows : Jouer, onglet Serveurs, Ajouter un serveur, adresse + port 19132. Sur PS5, Xbox et Switch, seuls les serveurs partenaires de l’onglet Serveurs sont accessibles sans manipulation.') + '</p>' +
      serverRows(S.bedrock) +
      '<h2>' + (en ? 'Java — PC' : 'Java — PC') + '</h2>' +
      '<p class="muted">' + (en
        ? 'Multiplayer, Add Server, paste the address. No port to type.'
        : 'Multijoueur, Ajouter un serveur, collez l’adresse. Aucun port à taper.') + '</p>' +
      serverRows(S.java);
    bindCopy();
  }

  /* ---------- Seeds ---------- */
  function seedRows(list) {
    return '<div class="rows">' + (list || []).map(function (s) {
      return '<article class="row"><div class="row-body">' +
        '<p class="copy-row"><code class="code-chip">' + esc(s.code) + '</code>' + copyBtn(s.code) +
        ' <span class="tag">' + esc(s.version) + '</span></p>' +
        '<p>' + esc(L(s.desc)) + '</p>' +
        (L(s.coords) ? '<p class="muted">' + esc(L(s.coords)) + '</p>' : '') +
        '</div></article>';
    }).join('') + '</div>';
  }
  function viewSeeds() {
    var S = B.seeds || {};
    var en = lang === 'en';
    function sec(title, list) { return '<h2>' + esc(title) + '</h2>' + seedRows(list); }
    app.innerHTML = pageHead(catOf('seeds'), en
      ? 'The best seeds to start well and to speedrun, checked in December 2026. A seed does not give the same structures on Java and Bedrock: use the right section. Updates can change world generation, so test in a throwaway world first.'
      : 'Les meilleures seeds pour bien débuter et pour speedrun, vérifiées en décembre 2026. Une seed ne donne pas les mêmes structures en Java et en Bedrock : utilisez la bonne section. Les mises à jour peuvent changer la génération, testez d’abord dans un monde jetable.') +
      sec(en ? 'Getting started — Bedrock' : 'Bien débuter — Bedrock', S['debut-bedrock']) +
      sec(en ? 'Getting started — Java' : 'Bien débuter — Java', S['debut-java']) +
      sec(en ? 'Speedrun — Bedrock (set-seed / practice)' : 'Speedrun — Bedrock (set-seed / entraînement)', S['speed-bedrock']) +
      sec(en ? 'Speedrun — Java (set-seed / practice)' : 'Speedrun — Java (set-seed / entraînement)', S['speed-java']);
    bindCopy();
  }

  /* ---------- Mini-jeu Steve ---------- */
  function viewMiniJeu() {
    var en = lang === 'en';
    var touch = ('ontouchstart' in window) || navigator.maxTouchPoints > 0;
    var best = lsGet('biblio_game_best', 0) || 0;
    app.innerHTML = pageHead(catOf('mini-jeu'), en
      ? 'Steve jumps from pillar to pillar. Tap or press space to jump, collect emeralds, and watch out: an Enderman appears every 50 points!'
      : 'Steve saute de pilier en pilier. Appuie pour sauter, ramasse les émeraudes, et attention : un Enderman apparaît tous les 50 points !') +
      '<div class="game-wrap" id="game-wrap">' +
      '<canvas id="game-canvas" width="390" height="640" aria-label="' + (en ? 'Steve mini-game' : 'Mini-jeu Steve') + '"></canvas>' +
      '<button class="game-pause" id="game-pause" type="button" aria-label="' + (en ? 'Pause' : 'Pause') + '"><span></span><span></span></button>' +
      '<div class="game-score" id="game-score">Score : 0</div>' +
      '<div class="game-gems"><img src="img/objets/emeraude.png" alt=""> <span id="game-gems">× 0</span></div>' +
      '<div class="game-overlay" id="game-overlay"><p class="game-big">' + (en ? 'Ready?' : 'Prêt ?') + '</p>' +
      '<p>' + (touch ? (en ? 'Tap to jump!' : 'Appuie pour sauter !') : (en ? 'Press space to jump!' : 'Espace pour sauter !')) + '</p>' +
      '<p class="game-best">' + (en ? 'Best: ' : 'Record : ') + best + '</p></div>' +
      '<div class="game-hint" id="game-hint">' + (touch ? (en ? 'Tap to jump!' : 'Appuie pour sauter !') : (en ? 'Press space to jump!' : 'Espace pour sauter !')) + '</div>' +
      '</div>' +
      '<p class="muted game-note">' + (en
        ? 'One point for every pillar you land on. It keeps getting faster, forever. Emeralds are just for fun.'
        : 'Un point par pilier réussi. Ça va de plus en plus vite, à l’infini. Les émeraudes, c’est juste pour le plaisir.') + '</p>';
    var G = window.BIBLIO_GAME;
    var canvas = document.getElementById('game-canvas');
    var ctx = canvas.getContext('2d');
    var scoreEl = document.getElementById('game-score');
    var gemsEl = document.getElementById('game-gems');
    var overlay = document.getElementById('game-overlay');
    var hint = document.getElementById('game-hint');
    var pauseBtn = document.getElementById('game-pause');
    var imgs = {};
    ['fond-paysage-v1.webp', 'steve-v2.png'].forEach(function (n) {
      var im = new Image(); im.src = 'img/jeu/' + n; imgs[n] = im;
    });
    [['grass', 'img/categories/survie.png'], ['stone', 'img/objets/pierre-v2.png'],
     ['emerald', 'img/objets/emeraude.png'], ['enderman', 'img/mobs/enderman.png']].forEach(function (pair) {
      var im = new Image(); im.src = pair[1]; imgs[pair[0]] = im;
    });
    var game = G.createState((Date.now() % 100000000) + 7);
    var raf = 0, last = 0, bgX = 0, started = false;
    function fit() {
      var r = canvas.getBoundingClientRect();
      var dpr = Math.min(2, window.devicePixelRatio || 1);
      canvas.width = Math.round(r.width * dpr);
      canvas.height = Math.round(r.height * dpr);
    }
    function tile(img, x, y, w, h, size) {
      if (!img || !img.complete || !img.naturalWidth) { ctx.fillStyle = '#7a5a3a'; ctx.fillRect(x, y, w, h); return; }
      for (var ty = y; ty < y + h; ty += size) {
        for (var tx = x; tx < x + w; tx += size) {
          ctx.drawImage(img, tx, ty, Math.min(size, x + w - tx), Math.min(size, y + h - ty));
        }
      }
    }
    function draw() {
      var sx = canvas.width / G.W, sy = canvas.height / G.H;
      ctx.setTransform(sx, 0, 0, sy, 0, 0);
      ctx.fillStyle = '#79b8ff'; ctx.fillRect(0, 0, G.W, G.H);
      var bg = imgs['fond-paysage-v1.webp'];
      if (bg.complete && bg.naturalWidth) {
        var bh = G.H, bw = bh * bg.naturalWidth / bg.naturalHeight;
        var off = -(bgX % bw);
        for (var bx = off - bw; bx < G.W; bx += bw) ctx.drawImage(bg, bx, 0, bw, bh);
      }
      if (G.endermanVisible(game)) {
        var em = imgs.enderman;
        var age = game.time - game.endermanAt;
        ctx.save();
        ctx.globalAlpha = Math.min(1, age * 3, (3.2 - age) * 2);
        if (em.complete && em.naturalWidth) ctx.drawImage(em, 218, 272, 168, 177);
        ctx.fillStyle = '#c86bff';
        for (var i = 0; i < 26; i++) {
          var px = 246 + ((i * 37 + Math.floor(game.time * 60)) % 120);
          var py = 250 + ((i * 53 + Math.floor(game.time * 90)) % 210);
          ctx.fillRect(px, py, 4, 4);
        }
        ctx.restore();
      }
      game.pillars.forEach(function (p) {
        tile(imgs.grass, p.x, p.top, p.w, 48, 48);
        tile(imgs.grass, p.x, p.top + 48, p.w, 92, 48);
        tile(imgs.stone, p.x, p.top + 140, p.w, G.H - p.top - 140, 48);
        ctx.strokeStyle = 'rgba(40,30,20,.55)'; ctx.lineWidth = 3;
        ctx.strokeRect(p.x + 1, p.top + 1, p.w - 2, G.H - p.top);
      });
      game.gems.forEach(function (g) {
        var bob = Math.sin(game.time * 5 + g.x * 0.05) * 4;
        if (imgs.emerald.complete) ctx.drawImage(imgs.emerald, g.x - 18, g.y - 18 + bob, 36, 36);
      });
      var s = game.steve, steve = imgs['steve-v2.png'];
      ctx.save();
      ctx.translate(s.x + s.w / 2, s.y + s.h / 2);
      ctx.rotate(s.grounded ? Math.sin(game.time * 14) * 0.03 : Math.max(-0.16, Math.min(0.24, s.vy / 3200)));
      if (steve.complete && steve.naturalWidth) ctx.drawImage(steve, -34, -52, 68, 104);
      else { ctx.fillStyle = '#35b6b0'; ctx.fillRect(-21, -42, 42, 84); }
      ctx.restore();
      scoreEl.textContent = 'Score : ' + game.score;
      gemsEl.textContent = '× ' + game.emeralds;
    }
    function endGame() {
      if (game.score > best) { best = game.score; lsSet('biblio_game_best', best); }
      overlay.hidden = false;
      overlay.innerHTML = '<p class="game-big">' + (en ? 'Game over!' : 'Partie terminée !') + '</p>' +
        '<p>Score : ' + game.score + ' · <img class="game-gem-inline" src="img/objets/emeraude.png" alt=""> × ' + game.emeralds + '</p>' +
        '<p class="game-best">' + (en ? 'Best: ' : 'Record : ') + best + '</p>' +
        '<button class="btn solid" id="game-again" type="button">' + (en ? 'Play again' : 'Rejouer') + '</button>';
      document.getElementById('game-again').addEventListener('click', function (e) {
        e.stopPropagation(); restart();
      });
      hint.hidden = true;
    }
    function loop(ts) {
      raf = requestAnimationFrame(loop);
      if (!last) last = ts;
      var dt = (ts - last) / 1000; last = ts;
      if (game.running && !game.over && !game.paused) {
        bgX += game.speed * dt * 0.16;
        G.step(game, dt);
        if (game.over) endGame();
      }
      draw();
    }
    function restart() {
      game = G.createState((Date.now() % 100000000) + 11);
      game.running = true; started = true;
      overlay.hidden = true; hint.hidden = false;
    }
    function press(e) {
      if (e && e.target && e.target.closest && e.target.closest('.game-pause,.btn')) return;
      if (e) e.preventDefault();
      if (!started || game.over) { if (!game.over) { started = true; game.running = true; overlay.hidden = true; } return; }
      if (game.paused) { game.paused = false; pauseBtn.classList.remove('on'); return; }
      G.jump(game);
    }
    function onKey(e) {
      if (e.code === 'Space' || e.code === 'ArrowUp') press(e);
    }
    function onVis() { if (document.hidden && game.running && !game.over) { game.paused = true; pauseBtn.classList.add('on'); } }
    canvas.addEventListener('pointerdown', press);
    overlay.addEventListener('pointerdown', press);
    pauseBtn.addEventListener('click', function (e) {
      e.stopPropagation();
      if (!started || game.over) return;
      game.paused = !game.paused;
      pauseBtn.classList.toggle('on', game.paused);
      overlay.hidden = !game.paused;
      if (game.paused) overlay.innerHTML = '<p class="game-big">Pause</p><p>' + (touch ? (en ? 'Tap to continue' : 'Appuie pour continuer') : (en ? 'Press space to continue' : 'Espace pour continuer')) + '</p>';
    });
    window.addEventListener('keydown', onKey);
    window.addEventListener('resize', fit);
    document.addEventListener('visibilitychange', onVis);
    fit();
    raf = requestAnimationFrame(loop);
    state.gameCleanup = function () {
      cancelAnimationFrame(raf);
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('resize', fit);
      document.removeEventListener('visibilitychange', onVis);
    };
  }

  /* ---------- Routage ---------- */
  var ROUTES = {
    '': viewHome, 'enchantements': viewEnchantements, 'potions': viewPotions,
    'bestiaire': viewBestiaire, 'armure': viewArmure, 'survie': viewSurvie,
    'minerais': viewMinerais, 'redstone': viewRedstone, 'farms': viewFarms,
    'stuff': viewStuff, 'serveurs': viewServeurs, 'seeds': viewSeeds,
    'update': viewUpdate, 'collaboratif': viewCollab, 'mini-jeu': viewMiniJeu, 'compte': viewCompte, 'avis': viewAvis
  };
  function parseRoute() {
    var h = location.hash.replace(/^#\/?/, '');
    var parts = h.split('/');
    return { name: parts[0] || '', arg: parts[1] ? decodeURIComponent(parts[1]) : null };
  }
  function render() {
    clearInterval(state.chatTimer);
    if (state.gameCleanup) { state.gameCleanup(); state.gameCleanup = null; }
    var route = parseRoute();
    closeSidebar();
    if (route.name === 'collaboratif' && route.arg) {
      setActive('collaboratif');
      viewWorld(route.arg);
    } else if (ROUTES[route.name]) {
      setActive(route.name);
      ROUTES[route.name]();
    } else {
      setActive('');
      viewHome();
    }
    window.scrollTo(0, 0);
  }

  /* ---------- Initialisation ---------- */
  buildMenu();
  reflectEdition();
  reflectLang();
  updateSideProgress();
  document.querySelectorAll('.lang-toggle button').forEach(function (b) {
    b.addEventListener('click', function () { setLang(b.getAttribute('data-lang')); });
  });
  startI18nObserver();
  if (lang === 'en') translateTree(document.body);
  document.querySelectorAll('.edition-toggle button').forEach(function (b) {
    b.addEventListener('click', function () { setEdition(b.getAttribute('data-edition')); });
  });
  document.getElementById('menu-btn').addEventListener('click', function () {
    var sb = document.getElementById('sidebar');
    var open = sb.classList.toggle('open');
    document.getElementById('scrim').hidden = !open;
    this.setAttribute('aria-expanded', open ? 'true' : 'false');
  });
  document.getElementById('scrim').addEventListener('click', closeSidebar);
  window.addEventListener('hashchange', render);
  maybePortal();
  render();
  api('/api/me').then(function (r) {
    state.apiOk = r.status !== 0;
    if (r.ok && r.data && r.data.user) {
      state.user = r.data.user;
      reflectUser();
      return syncFromAccount().then(function () {
        var route = parseRoute();
        if (route.name === 'compte' || route.name === 'collaboratif' || route.name === 'avis' || route.name === '') render();
        updateSideProgress();
      });
    }
  });
})();
