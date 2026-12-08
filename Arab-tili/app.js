(function initApp() {
  // 3 ta mustaqil tizim (cefr, attanal, darajaviy) uchun alohida kitoblar xaritasi
  var DEFAULT_SYSTEM_BOOKS = {
    cefr: {
      tarjima: { "CEFR O‘qish namunalari": ['1-dars'], "Mabdaul Qiroat": ['1-dars'] },
      tinglash: { "CEFR Tinglash namunalari": ['1-dars'] },
      gapirish: { "CEFR Gapirish namunalari": ['1-dars'] },
      kitaba: { "CEFR Yozish namunalari": ['1-dars'] },
      lugat: { "CEFR Lug‘atlar": ['1-dars'] }
    },
    attanal: {
      tarjima: { "Attanal O‘qish namunalari": ['1-dars'] },
      tinglash: { "Attanal Tinglash namunalari": ['1-dars'] },
      gapirish: { "Attanal Gapirish namunalari": ['1-dars'] },
      kitaba: { "Attanal Yozish namunalari": ['1-dars'] },
      grammatika: { "Attanal al-Arobiy — Qoidalar": ['1-dars'], "Miftahul A'rob": ['1-dars', '2-dars', '3-dars'] },
      lugat: { "Attanal Lug‘atlar": ['1-dars'] }
    },
    darajaviy: {
      A1: {
        tarjima: { "Darajaviy O‘qish (A1)": ['1-dars'] },
        tinglash: { "Bosqichli arab tili tinglash": ['1-dars'] },
        gapirish: { "Darajaviy Gapirish (A1)": ['1-dars'] },
        kitaba: { "Darajaviy Yozish (A1)": ['1-dars'] },
        lugat: { "Darajaviy Lug‘at (A1)": ['1-dars'] }
      },
      A2: {
        tarjima: { "Darajaviy O‘qish (A2)": ['1-dars'] },
        tinglash: { "Bosqichli arab tili tinglash (A2)": ['1-dars'] },
        gapirish: { "Darajaviy Gapirish (A2)": ['1-dars'] },
        kitaba: { "Darajaviy Yozish (A2)": ['1-dars'] },
        lugat: { "Darajaviy Lug‘at (A2)": ['1-dars'] }
      },
      B1: {
        tarjima: { "Darajaviy O‘qish (B1)": ['1-dars'] },
        tinglash: { "Bosqichli arab tili tinglash (B1)": ['1-dars'] },
        gapirish: { "Darajaviy Gapirish (B1)": ['1-dars'] },
        kitaba: { "Darajaviy Yozish (B1)": ['1-dars'] },
        lugat: { "Darajaviy Lug‘at (B1)": ['1-dars'] }
      },
      B2: {
        tarjima: { "Darajaviy O‘qish (B2)": ['1-dars'] },
        tinglash: { "Bosqichli arab tili tinglash (B2)": ['1-dars'] },
        gapirish: { "Darajaviy Gapirish (B2)": ['1-dars'] },
        kitaba: { "Darajaviy Yozish (B2)": ['1-dars'] },
        lugat: { "Darajaviy Lug‘at (B2)": ['1-dars'] }
      }
    }
  };

  // Har bir bo'lim uchun kerak bo'lganda yuklanadigan fayllar ro'yxati
  var MODULE_BUNDLES = {
    tarjima: { css: 'oqish/oqish.css?v=5', scripts: ['oqish/lessons/1-dars/data.js?v=5', 'oqish/oqish.js?v=5'] },
    tinglash_exam: { css: 'tinglash_imtihon/tinglash_imtihon.css?v=5', scripts: ['tinglash_imtihon/lessons/1-dars/data.js?v=5', 'tinglash_imtihon/tinglash_imtihon.js?v=5'] },
    tinglash_daraja: { css: 'tinglash/tinglash.css?v=5', scripts: ['tinglash/lessons/1-dars/data.js?v=5', 'tinglash/tinglash.js?v=5'] },
    gapirish: { css: 'gapirish/gapirish.css?v=5', scripts: ['gapirish/lessons/1-dars/data.js?v=5', 'gapirish/gapirish.js?v=5'] },
    kitaba: { css: 'yozish/yozish.css?v=5', scripts: ['yozish/lessons/1-dars/data.js?v=5', 'yozish/yozish.js?v=5'] },
    grammatika: { css: 'grammatika/grammatika.css?v=5', scripts: ['grammatika/lessons/1-dars/data.js?v=5', 'grammatika/grammatika.js?v=5'] },
    lugat: { css: 'lugat/lugat.css?v=5', scripts: ['lugat/lessons/1-dars/data.js?v=5', 'lugat/lugat.js?v=5'] }
  };

  var loadedBundles = {};

  function loadCssOnce(href) {
    if (document.querySelector('link[href="' + href + '"]')) return;
    var link = document.createElement('link');
    link.rel = 'stylesheet';
    link.href = href;
    document.head.appendChild(link);
  }

  function loadScriptSequential(scripts, idx) {
    if (idx >= scripts.length) return Promise.resolve();
    return new Promise(function (resolve, reject) {
      var s = document.createElement('script');
      s.src = scripts[idx];
      s.onload = function () {
        loadScriptSequential(scripts, idx + 1).then(resolve).catch(reject);
      };
      s.onerror = function () {
        reject(new Error(scripts[idx] + ' yuklanmadi'));
      };
      document.body.appendChild(s);
    });
  }

  function ensureBundleLoaded(bundleKey) {
    if (loadedBundles[bundleKey]) return Promise.resolve();
    var info = MODULE_BUNDLES[bundleKey];
    if (!info) return Promise.resolve();
    if (info.css) loadCssOnce(info.css);
    return loadScriptSequential(info.scripts || [], 0).then(function () {
      loadedBundles[bundleKey] = true;
    });
  }

  function showModuleError(box, fileName, details) {
    if (!box) return;
    box.innerHTML =
      '<div class="card" style="border-color:#fecaca;background:#fef2f2;color:#b91c1c;">' +
      '<b>⚠️ Bo‘lim fayli yuklanmadi:</b> ' + fileName +
      (details ? '<div style="margin-top:6px;font-size:13px;">' + details + '</div>' : '') +
      '</div>';
  }

  function mergeLessons(targetObj, bookName, lessonKeys) {
    if (!targetObj[bookName]) {
      targetObj[bookName] = lessonKeys.slice();
    } else {
      lessonKeys.forEach(function (k) {
        if (targetObj[bookName].indexOf(k) === -1) {
          targetObj[bookName].push(k);
        }
      });
    }
  }

  function mergeExternalDataBooks(store) {
    var examSources = {
      tarjima: window.OQISH_LESSONS,
      gapirish: window.GAPIRISH_LESSONS,
      kitaba: window.YOZISH_LESSONS,
      grammatika: window.GRAMMATIKA_LESSONS,
      lugat: window.LUGAT_LESSONS
    };

    Object.keys(examSources).forEach(function (secKey) {
      var src = examSources[secKey];
      if (!src) return;
      ['cefr', 'attanal'].forEach(function (sysKey) {
        if (src[sysKey] && store[sysKey][secKey]) {
          Object.keys(src[sysKey]).forEach(function (bName) {
            var lKeys = Object.keys(src[sysKey][bName] || {});
            if (lKeys.length) mergeLessons(store[sysKey][secKey], bName, lKeys);
          });
        }
      });
      if (src.darajaviy) {
        ['A1', 'A2', 'B1', 'B2'].forEach(function (lvl) {
          if (src.darajaviy[lvl] && store.darajaviy[lvl] && store.darajaviy[lvl][secKey]) {
            Object.keys(src.darajaviy[lvl]).forEach(function (bName) {
              var lKeys = Object.keys(src.darajaviy[lvl][bName] || {});
              if (lKeys.length) mergeLessons(store.darajaviy[lvl][secKey], bName, lKeys);
            });
          }
        });
      }
    });

    if (window.EXAM_TINGLASH_LESSONS) {
      ['cefr', 'attanal'].forEach(function (sysKey) {
        if (window.EXAM_TINGLASH_LESSONS[sysKey]) {
          Object.keys(window.EXAM_TINGLASH_LESSONS[sysKey]).forEach(function (bName) {
            var lKeys = Object.keys(window.EXAM_TINGLASH_LESSONS[sysKey][bName] || {});
            if (lKeys.length) mergeLessons(store[sysKey].tinglash, bName, lKeys);
          });
        }
      });
    }
  }

  var allBooksStore = null;
  try {
    allBooksStore = JSON.parse(localStorage.getItem('arab_triple_sys_books_v2') || 'null');
  } catch (e) {}

  if (!allBooksStore || !allBooksStore.cefr || !allBooksStore.attanal || !allBooksStore.darajaviy || !allBooksStore.darajaviy.A1.tarjima) {
    allBooksStore = JSON.parse(JSON.stringify(DEFAULT_SYSTEM_BOOKS));
  }

  var activeSelection = { cefr: {}, attanal: {}, darajaviy: {} };
  try {
    var parsedSel = JSON.parse(localStorage.getItem('arab_triple_sys_active_v2') || 'null');
    if (parsedSel && parsedSel.cefr && parsedSel.attanal && parsedSel.darajaviy) {
      activeSelection = parsedSel;
    }
  } catch (e) {}

  var currentSys = localStorage.getItem('arab_active_sys') || 'cefr';
  var currentTab = localStorage.getItem('arab_last_tab') || 'tarjima';
  if (currentTab === 'sozlamalar') currentTab = 'tarjima';
  var currentDarajaLevel = localStorage.getItem('arab_daraja_lvl') || 'A1';
  var cefrRulesAccepted = localStorage.getItem('arab_cefr_rules_ok') === '1';

  var bookSel = document.getElementById('bookSelect');
  var lessonSel = document.getElementById('lessonSelect');

  // =========================================================================
  // YUQORI PANEL TABLOSINI YANGILASH (Tizimlarga qaytish tugmasi yonida)
  // =========================================================================
  function updateGlobalSysTablo() {
    var tabloText = document.getElementById('activeSysTabloText');
    if (!tabloText) return;

    if (currentSys === 'attanal') {
      tabloText.textContent = '🇸🇦 Attanal al-Arobiy (التَّنَالُ الْعَرَبِيُّ)';
    } else if (currentSys === 'darajaviy') {
      tabloText.textContent = '🎯 Darajaviy test (' + currentDarajaLevel + ')';
    } else {
      tabloText.textContent = '🇺🇿 Milliy CEFR (Multilevel)';
    }
  }

  function getActiveSecKey() {
    var allowed = ['tarjima', 'tinglash', 'gapirish', 'kitaba', 'grammatika', 'lugat'];
    return allowed.indexOf(currentTab) !== -1 ? currentTab : 'tarjima';
  }

  function getBooksMapForCurrent() {
    var sec = getActiveSecKey();
    if (currentSys === 'darajaviy') {
      return (allBooksStore.darajaviy[currentDarajaLevel] && allBooksStore.darajaviy[currentDarajaLevel][sec]) || {};
    }
    return (allBooksStore[currentSys] && allBooksStore[currentSys][sec]) || {};
  }

  function syncSidebarSelectorsForTab(tab) {
    if (tab === 'sozlamalar') return;
    var booksMap = getBooksMapForCurrent();
    var books = Object.keys(booksMap);
    bookSel.innerHTML = '';

    if (!books.length) {
      bookSel.innerHTML = '<option value="">Kitob mavjud emas</option>';
      lessonSel.innerHTML = '<option value="">Dars mavjud emas</option>';
      return;
    }

    books.forEach(function (b) {
      var opt = document.createElement('option');
      opt.value = b;
      opt.textContent = b;
      bookSel.appendChild(opt);
    });

    var sec = getActiveSecKey();
    var selStore = currentSys === 'darajaviy'
      ? (activeSelection.darajaviy[currentDarajaLevel] = activeSelection.darajaviy[currentDarajaLevel] || {})
      : activeSelection[currentSys];

    var savedBook = selStore[sec] && selStore[sec].book;
    if (savedBook && booksMap[savedBook]) {
      bookSel.value = savedBook;
    }

    renderLessons(bookSel.value, selStore[sec] && selStore[sec].lesson);
  }

  function renderLessons(bookName, preferredLesson) {
    var booksMap = getBooksMapForCurrent();
    var lessons = booksMap[bookName] || [];
    lessonSel.innerHTML = '';

    lessons.forEach(function (l) {
      var opt = document.createElement('option');
      opt.value = l;
      opt.textContent = l;
      lessonSel.appendChild(opt);
    });

    if (preferredLesson && lessons.indexOf(preferredLesson) !== -1) {
      lessonSel.value = preferredLesson;
    }

    saveSectionState();
  }

  function saveSectionState() {
    var sec = getActiveSecKey();
    var selStore = currentSys === 'darajaviy'
      ? (activeSelection.darajaviy[currentDarajaLevel] = activeSelection.darajaviy[currentDarajaLevel] || {})
      : activeSelection[currentSys];

    selStore[sec] = { book: bookSel.value, lesson: lessonSel.value };
    localStorage.setItem('arab_triple_sys_active_v2', JSON.stringify(activeSelection));
    renderActiveSectionModule();
  }

  function getBundleKeyForCurrent() {
    if (currentTab === 'tinglash') {
      return currentSys === 'darajaviy' ? 'tinglash_daraja' : 'tinglash_exam';
    }
    return MODULE_BUNDLES[currentTab] ? currentTab : null;
  }

  function getActiveBox() {
    if (currentTab === 'tarjima') return document.getElementById('oqishApp');
    if (currentTab === 'tinglash') {
      return currentSys === 'darajaviy' ? document.getElementById('tinglashApp') : document.getElementById('examTinglashApp');
    }
    if (currentTab === 'gapirish') return document.getElementById('gapirishApp');
    if (currentTab === 'kitaba') return document.getElementById('yozishApp');
    if (currentTab === 'grammatika') return document.getElementById('grammatikaApp');
    if (currentTab === 'lugat') return document.getElementById('lugatApp');
    return null;
  }

  function renderActiveSectionModule() {
    var bundleKey = getBundleKeyForCurrent();
    if (!bundleKey) return;

    var examTBox = document.getElementById('examTinglashApp');
    var darajaTBox = document.getElementById('tinglashApp');
    if (currentTab === 'tinglash') {
      if (currentSys === 'darajaviy' && examTBox) examTBox.innerHTML = '';
      if (currentSys !== 'darajaviy' && darajaTBox) darajaTBox.innerHTML = '';
    }

    var activeBox = getActiveBox();

    if (!loadedBundles[bundleKey]) {
      var reqTab = currentTab;
      var reqSys = currentSys;
      if (activeBox) {
        activeBox.innerHTML = '<div class="card" style="color:#64748b;text-align:center;padding:24px;">⏳ Bo‘lim yuklanmoqda...</div>';
      }
      ensureBundleLoaded(bundleKey).then(function () {
        mergeExternalDataBooks(allBooksStore);
        localStorage.setItem('arab_triple_sys_books_v2', JSON.stringify(allBooksStore));
        if (currentTab === reqTab && currentSys === reqSys) {
          syncSidebarSelectorsForTab(currentTab);
        }
      }).catch(function (err) {
        if (currentTab === reqTab && currentSys === reqSys) {
          showModuleError(activeBox, (err && err.message) ? err.message : (bundleKey + '.js'));
        }
      });
      return;
    }

    var b = bookSel.value;
    var l = lessonSel.value;
    var opts = { system: currentSys, level: currentDarajaLevel };

    try {
      if (currentTab === 'tarjima') {
        if (typeof window.renderOqish === 'function') window.renderOqish(activeBox, b, l, opts);
        else showModuleError(activeBox, 'oqish/oqish.js');
      } else if (currentTab === 'tinglash') {
        if (currentSys === 'darajaviy') {
          if (typeof window.renderTinglash === 'function') window.renderTinglash(activeBox, b, l);
          else showModuleError(activeBox, 'tinglash/tinglash.js');
        } else {
          if (typeof window.renderExamTinglash === 'function') window.renderExamTinglash(activeBox, b, l, opts);
          else showModuleError(activeBox, 'tinglash_imtihon/tinglash_imtihon.js');
        }
      } else if (currentTab === 'gapirish') {
        if (typeof window.renderGapirish === 'function') window.renderGapirish(activeBox, b, l, opts);
        else showModuleError(activeBox, 'gapirish/gapirish.js');
      } else if (currentTab === 'kitaba') {
        if (typeof window.renderYozish === 'function') window.renderYozish(activeBox, b, l, opts);
        else showModuleError(activeBox, 'yozish/yozish.js');
      } else if (currentTab === 'grammatika') {
        if (typeof window.renderGrammatika === 'function') window.renderGrammatika(activeBox, b, l, opts);
        else showModuleError(activeBox, 'grammatika/grammatika.js');
      } else if (currentTab === 'lugat') {
        if (typeof window.renderLugat === 'function') window.renderLugat(activeBox, b, l, opts);
        else showModuleError(activeBox, 'lugat/lugat.js');
      }
    } catch (err) {
      showModuleError(activeBox, currentTab + '.js', err && err.message ? err.message : String(err));
    }
  }

  bookSel.addEventListener('change', function () { renderLessons(bookSel.value, null); });
  lessonSel.addEventListener('change', saveSectionState);

  // --- Darajaviy test A1-B2 tugmalari ---
  function setDarajaLevel(lvl) {
    currentDarajaLevel = lvl;
    localStorage.setItem('arab_daraja_lvl', lvl);
    document.querySelectorAll('.lvl-btn').forEach(function (b) {
      var isAct = b.getAttribute('data-lvl') === lvl;
      b.classList.toggle('active', isAct);
      b.style.background = isAct ? '#0f766e' : '#ffffff';
      b.style.color = isAct ? '#ffffff' : '#334155';
    });
    updateGlobalSysTablo();
    switchTab(currentTab);
  }

  document.querySelectorAll('.lvl-btn').forEach(function (btn) {
    btn.addEventListener('click', function () {
      setDarajaLevel(btn.getAttribute('data-lvl'));
    });
  });

  // --- Bosh sahifa (Tizimlarga qaytish) va Ishchi oyna almashinuvi ---
  var homeScreen = document.getElementById('systemHomeScreen');
  var workScreen = document.getElementById('workspaceScreen');
  var cefrRulesCard = document.getElementById('cefrRulesCard');
  var skillsMainArea = document.getElementById('skillsMainArea');
  var darajaSubBar = document.getElementById('darajaSubBar');

  function showSystemHome() {
    if (homeScreen) homeScreen.style.display = 'block';
    if (workScreen) workScreen.style.display = 'none';
  }

  function showWorkspace() {
    if (homeScreen) homeScreen.style.display = 'none';
    if (workScreen) workScreen.style.display = 'block';
    updateScreensVisibility();
  }

  function updateScreensVisibility() {
    if (currentTab === 'sozlamalar') {
      if (cefrRulesCard) cefrRulesCard.style.display = 'none';
      if (skillsMainArea) skillsMainArea.style.display = 'none';
      return;
    }

    if (currentSys === 'cefr' && !cefrRulesAccepted) {
      if (cefrRulesCard) cefrRulesCard.style.display = 'block';
      if (skillsMainArea) skillsMainArea.style.display = 'none';
    } else {
      if (cefrRulesCard) cefrRulesCard.style.display = 'none';
      if (skillsMainArea) skillsMainArea.style.display = 'block';
    }

    if (darajaSubBar) {
      darajaSubBar.style.display = (currentSys === 'darajaviy') ? 'block' : 'none';
    }
  }

  // --- 3 ta tizim (Milliy CEFR / Attanal / Darajaviy) almashinuvi ---
  function applySystemFilter(sys, isUserClick) {
    currentSys = sys;
    localStorage.setItem('arab_active_sys', sys);
    window.CURRENT_EXAM_SYSTEM = (sys === 'attanal') ? 'Attanal' : (sys === 'darajaviy' ? 'Darajaviy' : 'Milliy CEFR');

    updateGlobalSysTablo();

    var vocabTitle = document.getElementById('navVocabTitle');
    if (vocabTitle) {
      vocabTitle.textContent = (sys === 'attanal') ? '6. Lug‘atlar' : '5. Lug‘atlar';
    }

    document.querySelectorAll('.nav-item').forEach(function (item) {
      var grp = item.getAttribute('data-sys-group');
      var visible = (grp === 'all' || grp === 'all_skills' || grp === sys);
      item.classList.toggle('hidden-by-sys', !visible);
    });

    if (sys === 'darajaviy') {
      document.querySelectorAll('.lvl-btn').forEach(function (b) {
        var isAct = b.getAttribute('data-lvl') === currentDarajaLevel;
        b.classList.toggle('active', isAct);
        b.style.background = isAct ? '#0f766e' : '#ffffff';
        b.style.color = isAct ? '#ffffff' : '#334155';
      });
    }

    if (isUserClick && sys !== 'attanal' && currentTab === 'grammatika') {
      switchTab('tarjima');
    } else {
      switchTab(currentTab);
    }

    updateScreensVisibility();
  }

  // --- Navigatsiya ---
  function switchTab(tab) {
    if (tab === 'darajaviy_tinglash') tab = 'tinglash';
    if (currentSys !== 'attanal' && tab === 'grammatika') {
      tab = 'tarjima';
    }

    currentTab = tab;
    if (tab !== 'sozlamalar') {
      localStorage.setItem('arab_last_tab', tab);
    }

    document.querySelectorAll('.nav-item').forEach(function (b) {
      b.classList.toggle('active', b.getAttribute('data-tab') === tab);
    });

    document.querySelectorAll('.section-view').forEach(function (v) {
      v.classList.remove('active');
    });
    var target = document.getElementById('sec-' + tab);
    if (target) target.classList.add('active');

    updateScreensVisibility();
    syncSidebarSelectorsForTab(tab);
  }

  document.querySelectorAll('.nav-item').forEach(function (btn) {
    btn.addEventListener('click', function () {
      switchTab(btn.getAttribute('data-tab'));
    });
  });

  // Tizim tanlash kartochkalari bosilganda
  document.querySelectorAll('.sys-choice-card').forEach(function (card) {
    card.addEventListener('click', function () {
      var picked = card.getAttribute('data-pick-sys');
      if (picked === 'cefr') {
        cefrRulesAccepted = false;
        localStorage.removeItem('arab_cefr_rules_ok');
      }
      showWorkspace();
      applySystemFilter(picked, true);
    });
  });

  // "← Tizimlarga qaytish" tugmasi
  var backToSysBtn = document.getElementById('backToSystemsBtn');
  if (backToSysBtn) {
    backToSysBtn.addEventListener('click', function () {
      showSystemHome();
    });
  }

  // "✅ O'qib chiqdim — Bo'limlarga o'tish" tugmasi
  var confirmRulesBtn = document.getElementById('confirmCefrRulesBtn');
  if (confirmRulesBtn) {
    confirmRulesBtn.addEventListener('click', function () {
      cefrRulesAccepted = true;
      localStorage.setItem('arab_cefr_rules_ok', '1');
      updateScreensVisibility();
      syncSidebarSelectorsForTab(currentTab);
    });
  }

  // AI Sozlamalar tugmalari
  var lastTabBeforeSettings = 'tarjima';
  var openAiHome = document.getElementById('openAiSettingsHomeBtn');
  if (openAiHome) {
    openAiHome.addEventListener('click', function () {
      lastTabBeforeSettings = currentTab;
      showWorkspace();
      switchTab('sozlamalar');
    });
  }
  var topAiBtn = document.getElementById('topAiSettingsBtn');
  if (topAiBtn) {
    topAiBtn.addEventListener('click', function () {
      if (currentTab !== 'sozlamalar') lastTabBeforeSettings = currentTab;
      switchTab('sozlamalar');
    });
  }
  var backAiBtn = document.getElementById('backFromAiSettingsBtn');
  if (backAiBtn) {
    backAiBtn.addEventListener('click', function () {
      switchTab(lastTabBeforeSettings || 'tarjima');
    });
  }

  // Boshlang'ich holatni tiklash
  applySystemFilter(currentSys, false);
})();
