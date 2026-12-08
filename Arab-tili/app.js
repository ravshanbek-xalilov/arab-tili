(function initApp() {
  // 3 ta mustaqil tizim (cefr, attanal, darajaviy) uchun alohida kitoblar xaritasi
  var DEFAULT_SYSTEM_BOOKS = {
    cefr: {
      tarjima: {
        "CEFR O‘qish namunalari": ['1-dars'],
        "Mabdaul Qiroat": ['1-dars']
      },
      tinglash: {
        "CEFR Tinglash namunalari": ['1-dars']
      },
      gapirish: {
        "CEFR Gapirish namunalari": ['1-dars']
      },
      kitaba: {
        "CEFR Yozish namunalari": ['1-dars']
      },
      lugat: {
        "CEFR Lug‘atlar": ['1-dars']
      }
    },
    attanal: {
      tarjima: {
        "Attanal O‘qish namunalari": ['1-dars']
      },
      tinglash: {
        "Attanal Tinglash namunalari": ['1-dars']
      },
      gapirish: {
        "Attanal Gapirish namunalari": ['1-dars']
      },
      kitaba: {
        "Attanal Yozish namunalari": ['1-dars']
      },
      grammatika: {
        "Attanal al-Arobiy — Qoidalar": ['1-dars'],
        "Miftahul A'rob": ['1-dars', '2-dars', '3-dars']
      },
      lugat: {
        "Attanal Lug‘atlar": ['1-dars']
      }
    },
    darajaviy: {
      A1: {
        tarjima: { "Darajaviy O‘qish (A1)": ['1-dars'] },
        tinglash: { "Bosqichli arab tili tinglash": ['1-dars'] },
        gapirish: { "Darajaviy Gapirish (A1)": ['1-dars'] },
        kitaba: { "Darajaviy Yozish (A1)": ['1-dars'] },
        grammatika: { "Darajaviy Grammatika (A1)": ['1-dars'] },
        lugat: { "Darajaviy Lug‘at (A1)": ['1-dars'] }
      },
      A2: {
        tarjima: { "Darajaviy O‘qish (A2)": ['1-dars'] },
        tinglash: { "Bosqichli arab tili tinglash (A2)": ['1-dars'] },
        gapirish: { "Darajaviy Gapirish (A2)": ['1-dars'] },
        kitaba: { "Darajaviy Yozish (A2)": ['1-dars'] },
        grammatika: { "Darajaviy Grammatika (A2)": ['1-dars'] },
        lugat: { "Darajaviy Lug‘at (A2)": ['1-dars'] }
      },
      B1: {
        tarjima: { "Darajaviy O‘qish (B1)": ['1-dars'] },
        tinglash: { "Bosqichli arab tili tinglash (B1)": ['1-dars'] },
        gapirish: { "Darajaviy Gapirish (B1)": ['1-dars'] },
        kitaba: { "Darajaviy Yozish (B1)": ['1-dars'] },
        grammatika: { "Darajaviy Grammatika (B1)": ['1-dars'] },
        lugat: { "Darajaviy Lug‘at (B1)": ['1-dars'] }
      },
      B2: {
        tarjima: { "Darajaviy O‘qish (B2)": ['1-dars'] },
        tinglash: { "Bosqichli arab tili tinglash (B2)": ['1-dars'] },
        gapirish: { "Darajaviy Gapirish (B2)": ['1-dars'] },
        kitaba: { "Darajaviy Yozish (B2)": ['1-dars'] },
        grammatika: { "Darajaviy Grammatika (B2)": ['1-dars'] },
        lugat: { "Darajaviy Lug‘at (B2)": ['1-dars'] }
      },
      C1: {
        tarjima: { "Darajaviy O‘qish (C1)": ['1-dars'] },
        tinglash: { "Bosqichli arab tili tinglash (C1)": ['1-dars'] },
        gapirish: { "Darajaviy Gapirish (C1)": ['1-dars'] },
        kitaba: { "Darajaviy Yozish (C1)": ['1-dars'] },
        grammatika: { "Darajaviy Grammatika (C1)": ['1-dars'] },
        lugat: { "Darajaviy Lug‘at (C1)": ['1-dars'] }
      },
      C2: {
        tarjima: { "Darajaviy O‘qish (C2)": ['1-dars'] },
        tinglash: { "Bosqichli arab tili tinglash (C2)": ['1-dars'] },
        gapirish: { "Darajaviy Gapirish (C2)": ['1-dars'] },
        kitaba: { "Darajaviy Yozish (C2)": ['1-dars'] },
        grammatika: { "Darajaviy Grammatika (C2)": ['1-dars'] },
        lugat: { "Darajaviy Lug‘at (C2)": ['1-dars'] }
      }
    }
  };

  // Har bir bo'lim uchun kerak bo'lganda yuklanadigan fayllar ro'yxati
  var MODULE_BUNDLES = {
    tarjima: {
      css: 'oqish/oqish.css?v=6',
      scripts: ['oqish/lessons/1-dars/data.js?v=6', 'oqish/oqish.js?v=6']
    },
    tinglash_exam: {
      css: 'tinglash_imtihon/tinglash_imtihon.css?v=6',
      scripts: ['tinglash_imtihon/lessons/1-dars/data.js?v=6', 'tinglash_imtihon/tinglash_imtihon.js?v=6']
    },
    tinglash_daraja: {
      css: 'tinglash/tinglash.css?v=6',
      scripts: ['tinglash/lessons/1-dars/data.js?v=6', 'tinglash/tinglash.js?v=6']
    },
    gapirish: {
      css: 'gapirish/gapirish.css?v=6',
      scripts: ['gapirish/lessons/1-dars/data.js?v=6', 'gapirish/gapirish.js?v=6']
    },
    kitaba: {
      css: 'yozish/yozish.css?v=6',
      scripts: ['yozish/lessons/1-dars/data.js?v=6', 'yozish/yozish.js?v=6']
    },
    grammatika: {
      css: 'grammatika/grammatika.css?v=6',
      scripts: ['grammatika/lessons/1-dars/data.js?v=6', 'grammatika/grammatika.js?v=6']
    },
    lugat: {
      css: 'lugat/lugat.css?v=6',
      scripts: ['lugat/lessons/1-dars/data.js?v=6', 'lugat/lugat.js?v=6']
    }
  };

  var loadedBundles = {};
  var loadingPromises = {};

  function loadStyleOnce(href) {
    if (!href || document.querySelector('link[data-lazy-href="' + href + '"]')) return;
    var link = document.createElement('link');
    link.rel = 'stylesheet';
    link.href = href;
    link.setAttribute('data-lazy-href', href);
    document.head.appendChild(link);
  }

  function loadScriptSequential(src) {
    return new Promise(function (resolve, reject) {
      var existing = document.querySelector('script[data-lazy-src="' + src + '"]');
      if (existing && existing.getAttribute('data-loaded') === '1') {
        resolve();
        return;
      }
      var s = document.createElement('script');
      s.src = src;
      s.setAttribute('data-lazy-src', src);
      s.onload = function () {
        s.setAttribute('data-loaded', '1');
        resolve();
      };
      s.onerror = function () {
        s.remove();
        reject(new Error(src));
      };
      document.body.appendChild(s);
    });
  }

  function ensureBundleLoaded(bundleKey) {
    if (loadedBundles[bundleKey]) return Promise.resolve();
    if (loadingPromises[bundleKey]) return loadingPromises[bundleKey];

    var cfg = MODULE_BUNDLES[bundleKey];
    if (!cfg) return Promise.resolve();

    loadStyleOnce(cfg.css);

    var chain = Promise.resolve();
    cfg.scripts.forEach(function (src) {
      chain = chain.then(function () {
        return loadScriptSequential(src);
      });
    });

    loadingPromises[bundleKey] = chain.then(function () {
      loadedBundles[bundleKey] = true;
      delete loadingPromises[bundleKey];
    }).catch(function (err) {
      delete loadingPromises[bundleKey];
      throw err;
    });

    return loadingPromises[bundleKey];
  }

  // Yangi qo'shilgan darslarni eski ro'yxatga yo'qotmasdan qo'shish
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

  function detectDarajaLevel(bookName) {
    if (/\bC2\b/i.test(bookName)) return 'C2';
    if (/\bC1\b/i.test(bookName)) return 'C1';
    if (/\bB2\b/i.test(bookName)) return 'B2';
    if (/\bB1\b/i.test(bookName)) return 'B1';
    if (/\bA2\b/i.test(bookName)) return 'A2';
    return 'A1';
  }

  function mergeExternalDataBooks(store) {
    var examSources = {
      tarjima: window.OQISH_LESSONS,
      gapirish: window.GAPIRISH_LESSONS,
      kitaba: window.YOZISH_LESSONS,
      grammatika: window.GRAMMATIKA_LESSONS,
      lugat: window.LUGAT_LESSONS
    };

    Object.keys(examSources).forEach(function (sec) {
      var dataObj = examSources[sec];
      if (!dataObj || typeof dataObj !== 'object') return;

      if (dataObj.darajaviy && typeof dataObj.darajaviy === 'object') {
        Object.keys(dataObj.darajaviy).forEach(function (lvlKey) {
          var normLvl = detectDarajaLevel(lvlKey);
          var lvlBooks = dataObj.darajaviy[lvlKey] || {};
          Object.keys(lvlBooks).forEach(function (bName) {
            var lKeys = Object.keys(lvlBooks[bName] || {});
            if (lKeys.length) mergeLessons(store.darajaviy[normLvl][sec], bName, lKeys);
          });
        });
      }

      Object.keys(dataObj).forEach(function (bookName) {
        if (bookName === 'cefr' || bookName === 'attanal' || bookName === 'darajaviy') return;
        var lessonKeys = Object.keys(dataObj[bookName] || {});
        if (!lessonKeys.length) return;
        if (/darajaviy/i.test(bookName)) {
          var lvl = detectDarajaLevel(bookName);
          mergeLessons(store.darajaviy[lvl][sec], bookName, lessonKeys);
          return;
        }
        var sys = (sec === 'grammatika' || /attanal|التنال/i.test(bookName)) ? 'attanal' : 'cefr';
        if (!store[sys][sec]) store[sys][sec] = {};
        mergeLessons(store[sys][sec], bookName, lessonKeys);
      });
    });

    if (window.EXAM_TINGLASH_LESSONS) {
      ['cefr', 'attanal'].forEach(function (sys) {
        var bObj = window.EXAM_TINGLASH_LESSONS[sys] || {};
        Object.keys(bObj).forEach(function (bookName) {
          var lKeys = Object.keys(bObj[bookName] || {});
          if (lKeys.length) {
            mergeLessons(store[sys].tinglash, bookName, lKeys);
          }
        });
      });
    }

    if (window.TINGLASH_LESSONS) {
      Object.keys(window.TINGLASH_LESSONS).forEach(function (bookName) {
        var lKeys = Object.keys(window.TINGLASH_LESSONS[bookName] || {});
        if (!lKeys.length) return;
        var lvl = detectDarajaLevel(bookName);
        mergeLessons(store.darajaviy[lvl].tinglash, bookName, lKeys);
      });
    }
  }

  var allBooksStore = null;
  try {
    allBooksStore = JSON.parse(localStorage.getItem('arab_triple_sys_books_v3') || 'null');
  } catch (e) {}

  if (!allBooksStore || !allBooksStore.cefr || !allBooksStore.attanal || !allBooksStore.darajaviy || !allBooksStore.darajaviy.C2) {
    allBooksStore = JSON.parse(JSON.stringify(DEFAULT_SYSTEM_BOOKS));
  }

  ['A1', 'A2', 'B1', 'B2', 'C1', 'C2'].forEach(function (lvl) {
    if (!allBooksStore.darajaviy[lvl]) {
      allBooksStore.darajaviy[lvl] = JSON.parse(JSON.stringify(DEFAULT_SYSTEM_BOOKS.darajaviy[lvl]));
    }
    if (!allBooksStore.darajaviy[lvl].grammatika) {
      allBooksStore.darajaviy[lvl].grammatika = JSON.parse(JSON.stringify(DEFAULT_SYSTEM_BOOKS.darajaviy[lvl].grammatika));
    }
  });

  var activeSelection = { cefr: {}, attanal: {}, darajaviy: {} };
  try {
    var parsedSel = JSON.parse(localStorage.getItem('arab_triple_sys_active_v3') || 'null');
    if (parsedSel && parsedSel.cefr && parsedSel.attanal && parsedSel.darajaviy) {
      activeSelection = parsedSel;
    }
  } catch (e) {}

  var currentSys = localStorage.getItem('arab_active_sys') || 'cefr';
  var currentTab = localStorage.getItem('arab_last_tab') || 'sozlamalar';
  var currentDarajaLevel = localStorage.getItem('arab_daraja_lvl') || 'A1';

  var bookSel = document.getElementById('bookSelect');
  var lessonSel = document.getElementById('lessonSelect');
  var selectControlsWrap = document.querySelectorAll('.select-row');

  function getActiveSecKey() {
    var allowed = ['tarjima', 'tinglash', 'gapirish', 'kitaba', 'grammatika', 'lugat'];
    return allowed.indexOf(currentTab) !== -1 ? currentTab : 'tarjima';
  }

  function getSelectionKey() {
    var sec = getActiveSecKey();
    return currentSys === 'darajaviy' ? (currentDarajaLevel + '__' + sec) : sec;
  }

  function getCurrentBooksObj() {
    var sec = getActiveSecKey();
    if (currentSys === 'darajaviy') {
      var lvlMap = allBooksStore.darajaviy[currentDarajaLevel] || allBooksStore.darajaviy.A1;
      if (!lvlMap[sec] || !Object.keys(lvlMap[sec]).length) {
        lvlMap[sec] = { "Yangi kitob": ['1-dars'] };
      }
      return lvlMap[sec];
    }
    var sysMap = allBooksStore[currentSys] || allBooksStore.cefr;
    if (!sysMap[sec] || !Object.keys(sysMap[sec]).length) {
      sysMap[sec] = { "Yangi kitob": ['1-dars'] };
    }
    return sysMap[sec];
  }

  function showModuleError(box, fileHint, errText) {
    if (!box) return;
    box.innerHTML =
      '<div style="background:#fef2f2;border:1px solid #fecaca;color:#dc2626;padding:16px;border-radius:12px;line-height:1.65;">' +
      '<b>⚠️ Fayl yuklanmadi yoki ichida sintaksis xatosi bor!</b><br/>' +
      'Tekshiriladigan fayl: <code>' + fileHint + '</code><br/>' +
      (errText ? 'Xato matni: <code>' + errText + '</code><br/>' : '') +
      '1) Papka va fayl nomi to‘g‘ri yozilganini tekshiring.<br/>' +
      '2) Muharrirda shu faylni ochib, o‘ng tomondagi <b>Problems</b> belgisida qizil xato bor-yo‘qligini ko‘ring.' +
      '</div>';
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
      return currentSys === 'darajaviy'
        ? document.getElementById('tinglashApp')
        : document.getElementById('examTinglashApp');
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
        localStorage.setItem('arab_triple_sys_books_v3', JSON.stringify(allBooksStore));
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
          if (typeof window.renderTinglash === 'function') window.renderTinglash(activeBox, b, l, opts);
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

  function saveSectionState() {
    var selKey = getSelectionKey();
    if (!activeSelection[currentSys]) activeSelection[currentSys] = {};
    activeSelection[currentSys][selKey] = {
      book: bookSel.value,
      lesson: lessonSel.value
    };
    localStorage.setItem('arab_triple_sys_books_v3', JSON.stringify(allBooksStore));
    localStorage.setItem('arab_triple_sys_active_v3', JSON.stringify(activeSelection));

    var bLbl = document.getElementById('selectedBookLabel');
    var lLbl = document.getElementById('selectedLessonLabel');
    if (bLbl) bLbl.textContent = bookSel.value;
    if (lLbl) lLbl.textContent = lessonSel.value;

    renderActiveSectionModule();
  }

  function renderBooks(prefBook, prefLesson) {
    var booksObj = getCurrentBooksObj();
    var names = Object.keys(booksObj);
    bookSel.innerHTML = '';
    names.forEach(function (b) {
      var opt = document.createElement('option');
      opt.value = b;
      opt.textContent = b;
      bookSel.appendChild(opt);
    });
    bookSel.value = (prefBook && booksObj[prefBook]) ? prefBook : names[0];
    renderLessons(bookSel.value, prefLesson);
  }

  function renderLessons(bookName, prefLesson) {
    var booksObj = getCurrentBooksObj();
    var list = booksObj[bookName] && booksObj[bookName].length ? booksObj[bookName] : ['1-dars'];
    booksObj[bookName] = list;
    lessonSel.innerHTML = '';
    list.forEach(function (l) {
      var opt = document.createElement('option');
      opt.value = l;
      opt.textContent = l;
      lessonSel.appendChild(opt);
    });
    lessonSel.value = (prefLesson && list.indexOf(prefLesson) !== -1) ? prefLesson : list[0];
    saveSectionState();
  }

  function syncSidebarSelectorsForTab(tab) {
    var isSettings = (tab === 'sozlamalar');
    selectControlsWrap.forEach(function (row) {
      row.style.opacity = isSettings ? '0.45' : '1';
      row.style.pointerEvents = isSettings ? 'none' : 'auto';
    });

    var lvlBar = document.getElementById('darajaLevelBar');
    if (lvlBar) {
      lvlBar.classList.toggle('visible', currentSys === 'darajaviy' && !isSettings);
    }

    if (!isSettings) {
      var selKey = getSelectionKey();
      var sysSel = activeSelection[currentSys] || {};
      var saved = sysSel[selKey] || {};
      renderBooks(saved.book, saved.lesson);
    }
  }

  bookSel.addEventListener('change', function () {
    renderLessons(bookSel.value, null);
  });
  lessonSel.addEventListener('change', saveSectionState);

  function setDarajaLevel(lvl) {
    currentDarajaLevel = lvl;
    localStorage.setItem('arab_daraja_lvl', lvl);
    document.querySelectorAll('.lvl-btn').forEach(function (b) {
      b.classList.toggle('active', b.getAttribute('data-lvl') === lvl);
    });
    switchTab(currentTab);
  }

  document.querySelectorAll('.lvl-btn').forEach(function (btn) {
    btn.addEventListener('click', function () {
      setDarajaLevel(btn.getAttribute('data-lvl'));
    });
  });

  function applySystemFilter(sys, isUserClick) {
    currentSys = sys;
    localStorage.setItem('arab_active_sys', sys);
    window.CURRENT_EXAM_SYSTEM = (sys === 'attanal') ? 'Attanal' : (sys === 'darajaviy' ? 'Darajaviy' : 'Milliy CEFR');

    document.querySelectorAll('.sys-btn').forEach(function (b) {
      b.classList.toggle('active', b.getAttribute('data-sys') === sys);
    });

    var vocabTitle = document.getElementById('navVocabTitle');
    if (vocabTitle) {
      vocabTitle.textContent = (sys === 'attanal' || sys === 'darajaviy') ? '6. Lug‘atlar' : '5. Lug‘atlar';
    }

    document.querySelectorAll('.nav-item').forEach(function (item) {
      var grp = item.getAttribute('data-sys-group');
      var visible = (grp === 'all' || grp === 'all_skills' || grp === sys);
      item.classList.toggle('hidden-by-sys', !visible);
    });

    if (sys === 'darajaviy') {
      currentDarajaLevel = localStorage.getItem('arab_daraja_lvl') || currentDarajaLevel || 'A1';
      document.querySelectorAll('.lvl-btn').forEach(function (b) {
        b.classList.toggle('active', b.getAttribute('data-lvl') === currentDarajaLevel);
      });
    }

    if (isUserClick && sys === 'cefr' && currentTab === 'grammatika') {
      switchTab('tarjima');
    } else {
      switchTab(currentTab);
    }
  }

  document.querySelectorAll('.sys-btn').forEach(function (btn) {
    btn.addEventListener('click', function () {
      applySystemFilter(btn.getAttribute('data-sys'), true);
    });
  });

  function switchTab(tab) {
    if (tab === 'darajaviy_tinglash') tab = 'tinglash';
    if (currentSys === 'cefr' && tab === 'grammatika') {
      tab = 'tarjima';
    }

    currentTab = tab;
    localStorage.setItem('arab_last_tab', tab);

    document.querySelectorAll('.nav-item').forEach(function (b) {
      b.classList.toggle('active', b.getAttribute('data-tab') === tab);
    });

    var activeBtn = document.querySelector('.nav-item[data-tab="' + tab + '"]');
    var pageTitle = document.getElementById('pageTitle');
    var sysLabel = currentSys === 'attanal'
      ? '🇸🇦 Attanal al-Arobiy'
      : (currentSys === 'darajaviy' ? ('🎯 Darajaviy (' + currentDarajaLevel + ')') : '🇺🇿 Milliy CEFR');
    var sysBadge = '<span class="sys-pill">' + sysLabel + '</span>';

    if (activeBtn && pageTitle) {
      var uzEl = activeBtn.querySelector('.uz-title');
      var arEl = activeBtn.querySelector('.ar-sub');
      if (uzEl && arEl) {
        pageTitle.innerHTML = uzEl.textContent + ' <span class="topbar-ar" dir="rtl" lang="ar">(' + arEl.textContent + ')</span> ' + sysBadge;
      } else if (uzEl) {
        pageTitle.textContent = uzEl.textContent;
      }
    }

    document.querySelectorAll('.section-view').forEach(function (v) { v.classList.remove('active'); });
    var target = document.getElementById('sec-' + tab);
    if (target) target.classList.add('active');

    syncSidebarSelectorsForTab(tab);
  }

  document.querySelectorAll('.nav-item').forEach(function (btn) {
    btn.addEventListener('click', function () {
      switchTab(btn.getAttribute('data-tab'));
    });
  });

  applySystemFilter(currentSys, false);

  // --- Modal oyna mantiqi ---
  var modal = document.getElementById('manageModal');
  var mTitle = document.getElementById('manageModalTitle');
  var mInputWrap = document.getElementById('manageInputWrap');
  var mInput = document.getElementById('manageInput');
  var mDelMsg = document.getElementById('manageDeleteMsg');
  var mErr = document.getElementById('manageError');
  var mConfirm = document.getElementById('manageConfirmBtn');
  var mCancel = document.getElementById('manageCancelBtn');
  var mTabs = document.querySelectorAll('.modal-tab');

  var currentTarget = 'book';
  var currentMode = 'add';

  function updateModalMode(mode) {
    currentMode = mode;
    mErr.style.display = 'none';
    mTabs.forEach(function (t) {
      t.classList.toggle('active', t.getAttribute('data-mode') === mode);
    });

    var isBook = currentTarget === 'book';
    var currentVal = isBook ? bookSel.value : lessonSel.value;

    if (mode === 'delete') {
      mInputWrap.style.display = 'none';
      mDelMsg.style.display = 'block';
      mDelMsg.innerHTML = '<strong>"' + currentVal + '"</strong> ' + (isBook ? 'kitobini' : 'darsini') + ' o‘chirmoqchimisiz?';
      mConfirm.textContent = 'O‘chirish';
      mConfirm.className = 'btn-danger';
    } else {
      mDelMsg.style.display = 'none';
      mInputWrap.style.display = 'block';
      mInput.value = mode === 'edit' ? currentVal : '';
      mInput.placeholder = isBook ? 'Yangi kitob nomi' : 'Yangi dars nomi';
      mConfirm.textContent = mode === 'add' ? 'Qo‘shish' : 'Saqlash';
      mConfirm.className = 'btn-primary';
      setTimeout(function () { mInput.focus(); }, 40);
    }
  }

  function openManageModal(target) {
    currentTarget = target;
    mTitle.textContent = target === 'book' ? '📚 Kitobni boshqarish' : '📑 Darsni boshqarish';
    updateModalMode('add');
    modal.classList.add('open');
  }

  function closeManageModal() {
    modal.classList.remove('open');
  }

  mTabs.forEach(function (t) {
    t.addEventListener('click', function () {
      updateModalMode(t.getAttribute('data-mode'));
    });
  });

  document.getElementById('manageBookBtn').addEventListener('click', function () { openManageModal('book'); });
  document.getElementById('manageLessonBtn').addEventListener('click', function () { openManageModal('lesson'); });
  mCancel.addEventListener('click', closeManageModal);
  modal.addEventListener('click', function (e) { if (e.target === modal) closeManageModal(); });
  mInput.addEventListener('keydown', function (e) {
    if (e.key === 'Enter') mConfirm.click();
    if (e.key === 'Escape') closeManageModal();
  });

  mConfirm.addEventListener('click', function () {
    var val = mInput.value.trim();
    mErr.style.display = 'none';
    var booksObj = getCurrentBooksObj();

    if (currentTarget === 'book') {
      var curBook = bookSel.value;
      if (currentMode === 'add') {
        if (!val) { mErr.textContent = 'Kitob nomini kiriting!'; mErr.style.display = 'block'; return; }
        if (booksObj[val]) { mErr.textContent = 'Bu kitob allaqachon mavjud!'; mErr.style.display = 'block'; return; }
        booksObj[val] = ['1-dars'];
        renderBooks(val, '1-dars');
      } else if (currentMode === 'edit') {
        if (!val) { mErr.textContent = 'Kitob nomi bo‘sh bo‘lmasin!'; mErr.style.display = 'block'; return; }
        if (val !== curBook && booksObj[val]) { mErr.textContent = 'Bu nomli kitob allaqachon mavjud!'; mErr.style.display = 'block'; return; }
        var curLesson = lessonSel.value;
        var lessonsCopy = booksObj[curBook];
        delete booksObj[curBook];
        booksObj[val] = lessonsCopy;
        renderBooks(val, curLesson);
      } else if (currentMode === 'delete') {
        if (Object.keys(booksObj).length <= 1) { mErr.textContent = 'Kamida 1 ta kitob qolishi kerak!'; mErr.style.display = 'block'; return; }
        delete booksObj[curBook];
        renderBooks(null, null);
      }
    } else {
      var book = bookSel.value;
      var list = booksObj[book] || [];
      var curL = lessonSel.value;
      if (currentMode === 'add') {
        if (!val) { mErr.textContent = 'Dars nomini kiriting!'; mErr.style.display = 'block'; return; }
        if (list.indexOf(val) !== -1) { mErr.textContent = 'Bu dars allaqachon mavjud!'; mErr.style.display = 'block'; return; }
        list.push(val);
        booksObj[book] = list;
        renderLessons(book, val);
      } else if (currentMode === 'edit') {
        if (!val) { mErr.textContent = 'Dars nomi bo‘sh bo‘lmasin!'; mErr.style.display = 'block'; return; }
        if (val !== curL && list.indexOf(val) !== -1) { mErr.textContent = 'Bu nomli dars allaqachon mavjud!'; mErr.style.display = 'block'; return; }
        var idx = list.indexOf(curL);
        if (idx !== -1) list[idx] = val;
        booksObj[book] = list;
        renderLessons(book, val);
      } else if (currentMode === 'delete') {
        if (list.length <= 1) { mErr.textContent = 'Kamida 1 ta dars qolishi kerak!'; mErr.style.display = 'block'; return; }
        booksObj[book] = list.filter(function (x) { return x !== curL; });
        renderLessons(book, null);
      }
    }
    closeManageModal();
  });
})();
