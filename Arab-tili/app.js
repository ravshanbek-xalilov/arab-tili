(function initApp() {
  // HTML xavfsizligi (XSS himoyasi)
  window.escapeHtml = function (str) {
    return String(str || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  };

  // 3 ta mustaqil tizim (cefr, attanal, darajaviy A1-C2) uchun kitoblar xaritasi
  var DEFAULT_SYSTEM_BOOKS = {
    cefr: {
      tarjima: { "CEFR O‘qish namunalari": ["1-dars"], "Mabdaul Qiroat": ["1-dars"] },
      tinglash: { "CEFR Tinglash namunalari": ["1-dars"] },
      gapirish: { "CEFR Gapirish namunalari": ["1-dars"] },
      kitaba: { "CEFR Yozish namunalari": ["1-dars"] },
      lugat: { "CEFR Lug‘atlar": ["1-dars"] }
    },
    attanal: {
      tarjima: { "Attanal O‘qish namunalari": ["1-dars"] },
      tinglash: { "Attanal Tinglash namunalari": ["1-dars"] },
      gapirish: { "Attanal Gapirish namunalari": ["1-dars"] },
      kitaba: { "Attanal Yozish namunalari": ["1-dars"] },
      grammatika: { "Attanal al-Arobiy — Qoidalar": ["1-dars"], "Miftahul A'rob": ["1-dars"] },
      lugat: { "Attanal Lug‘atlar": ["1-dars"] }
    },
    darajaviy: {
      A1: {
        tarjima: { "Darajaviy O‘qish (A1)": ["1-dars"] },
        tinglash: { "Bosqichli arab tili tinglash": ["1-dars"] },
        gapirish: { "Darajaviy Gapirish (A1)": ["1-dars"] },
        kitaba: { "Darajaviy Yozish (A1)": ["1-dars"] },
        lugat: { "Darajaviy Lug‘at (A1)": ["1-dars"] }
      },
      A2: {
        tarjima: { "Darajaviy O‘qish (A2)": ["1-dars"] },
        tinglash: { "Bosqichli arab tili tinglash": ["1-dars"] },
        gapirish: { "Darajaviy Gapirish (A2)": ["1-dars"] },
        kitaba: { "Darajaviy Yozish (A2)": ["1-dars"] },
        lugat: { "Darajaviy Lug‘at (A2)": ["1-dars"] }
      },
      B1: {
        tarjima: { "Darajaviy O‘qish (B1)": ["1-dars"] },
        tinglash: { "Bosqichli arab tili tinglash": ["1-dars"] },
        gapirish: { "Darajaviy Gapirish (B1)": ["1-dars"] },
        kitaba: { "Darajaviy Yozish (B1)": ["1-dars"] },
        lugat: { "Darajaviy Lug‘at (B1)": ["1-dars"] }
      },
      B2: {
        tarjima: { "Darajaviy O‘qish (B2)": ["1-dars"] },
        tinglash: { "Bosqichli arab tili tinglash": ["1-dars"] },
        gapirish: { "Darajaviy Gapirish (B2)": ["1-dars"] },
        kitaba: { "Darajaviy Yozish (B2)": ["1-dars"] },
        lugat: { "Darajaviy Lug‘at (B2)": ["1-dars"] }
      },
      C1: {
        tarjima: { "Darajaviy O‘qish (C1)": ["1-dars"] },
        tinglash: { "Bosqichli arab tili tinglash": ["1-dars"] },
        gapirish: { "Darajaviy Gapirish (C1)": ["1-dars"] },
        kitaba: { "Darajaviy Yozish (C1)": ["1-dars"] },
        lugat: { "Darajaviy Lug‘at (C1)": ["1-dars"] }
      },
      C2: {
        tarjima: { "Darajaviy O‘qish (C2)": ["1-dars"] },
        tinglash: { "Bosqichli arab tili tinglash": ["1-dars"] },
        gapirish: { "Darajaviy Gapirish (C2)": ["1-dars"] },
        kitaba: { "Darajaviy Yozish (C2)": ["1-dars"] },
        lugat: { "Darajaviy Lug‘at (C2)": ["1-dars"] }
      }
    }
  };

  var MODULE_BUNDLES = {
    tarjima: {
      css: "oqish/oqish.css",
      scripts: ["oqish/lessons/1-dars/data.js", "oqish/oqish.js"]
    },
    tinglash: {
      css: ["tinglash/tinglash.css", "tinglash_imtihon/tinglash_imtihon.css"],
      scripts: [
        "tinglash/lessons/1-dars/data.js",
        "tinglash/tinglash.js",
        "tinglash_imtihon/lessons/1-dars/data.js",
        "tinglash_imtihon/tinglash_imtihon.js"
      ]
    },
    gapirish: {
      css: "gapirish/gapirish.css",
      scripts: ["gapirish/lessons/1-dars/data.js", "gapirish/gapirish.js"]
    },
    kitaba: {
      css: "yozish/yozish.css",
      scripts: ["yozish/lessons/1-dars/data.js", "yozish/yozish.js"]
    },
    grammatika: {
      css: "grammatika/grammatika.css",
      scripts: ["grammatika/lessons/1-dars/data.js", "grammatika/grammatika.js"]
    },
    lugat: {
      css: "lugat/lugat.css",
      scripts: ["lugat/lessons/1-dars/data.js", "lugat/lugat.js"]
    }
  };

  var loadedAssets = {};
  var STORE_KEY = "arab_tili_books_store_v2";
  var currentSys = localStorage.getItem("arab_sys_mode") || "cefr";
  var currentDarajaLevel = localStorage.getItem("arab_daraja_lvl") || "A1";
  var currentTab = localStorage.getItem("arab_active_tab") || "tarjima";
  var previousTab = "tarjima";

  function loadStore() {
    try {
      var raw = JSON.parse(localStorage.getItem(STORE_KEY));
      if (raw && raw.cefr && raw.attanal && raw.darajaviy) {
        if (!raw.darajaviy.C1) raw.darajaviy.C1 = JSON.parse(JSON.stringify(DEFAULT_SYSTEM_BOOKS.darajaviy.C1));
        if (!raw.darajaviy.C2) raw.darajaviy.C2 = JSON.parse(JSON.stringify(DEFAULT_SYSTEM_BOOKS.darajaviy.C2));
        return raw;
      }
    } catch (e) {}
    return JSON.parse(JSON.stringify(DEFAULT_SYSTEM_BOOKS));
  }

  var booksStore = loadStore();
  function saveStore() {
    localStorage.setItem(STORE_KEY, JSON.stringify(booksStore));
  }

  function loadCss(href) {
    if (!href || loadedAssets[href]) return;
    var link = document.createElement("link");
    link.rel = "stylesheet";
    link.href = href;
    document.head.appendChild(link);
    loadedAssets[href] = true;
  }

  function loadScript(src) {
    return new Promise(function (resolve, reject) {
      if (loadedAssets[src]) return resolve();
      var s = document.createElement("script");
      s.src = src;
      s.onload = function () { loadedAssets[src] = true; resolve(); };
      s.onerror = function () { reject(new Error(src + " yuklanmadi")); };
      document.body.appendChild(s);
    });
  }

  function showModuleError(box, fileHint, errText) {
    if (!box) return;
    box.innerHTML =
      '<div style="background:#fef2f2;border:1px solid #fecaca;color:#dc2626;padding:16px;border-radius:12px;line-height:1.65;">' +
      "<b>⚠️ Fayl yuklanmadi yoki ichida sintaksis xatosi bor!</b><br/>" +
      "Tekshiriladigan fayl: <code>" + escapeHtml(fileHint) + "</code><br/>" +
      (errText ? "Xato matni: <code>" + escapeHtml(errText) + "</code>" : "") +
      "</div>";
  }

  function getActiveTabPool(tab) {
    if (currentSys === "darajaviy") {
      if (!booksStore.darajaviy[currentDarajaLevel]) {
        booksStore.darajaviy[currentDarajaLevel] = {};
      }
      if (!booksStore.darajaviy[currentDarajaLevel][tab]) {
        booksStore.darajaviy[currentDarajaLevel][tab] = { "Yangi kitob": ["1-dars"] };
      }
      return booksStore.darajaviy[currentDarajaLevel][tab];
    }
    if (!booksStore[currentSys][tab]) {
      booksStore[currentSys][tab] = { "Yangi kitob": ["1-dars"] };
    }
    return booksStore[currentSys][tab];
  }

  var bookSel = document.getElementById("bookSelect");
  var lessonSel = document.getElementById("lessonSelect");

  function renderLessons(bookName, preferredLesson) {
    var pool = getActiveTabPool(currentTab);
    var lessons = pool[bookName] || ["1-dars"];
    lessonSel.innerHTML = lessons.map(function (l) {
      return '<option value="' + escapeHtml(l) + '">' + escapeHtml(l) + "</option>";
    }).join("");
    if (preferredLesson && lessons.indexOf(preferredLesson) !== -1) {
      lessonSel.value = preferredLesson;
    }
    updateLevelLabels();
  }

  function renderBooks() {
    if (currentTab === "sozlamalar") return;
    var pool = getActiveTabPool(currentTab);
    var books = Object.keys(pool);
    bookSel.innerHTML = books.map(function (b) {
      return '<option value="' + escapeHtml(b) + '">' + escapeHtml(b) + "</option>";
    }).join("");
    renderLessons(bookSel.value, null);
  }

  function updateLevelLabels() {
    var bLbl = document.getElementById("selectedBookLabel");
    var lLbl = document.getElementById("selectedLessonLabel");
    if (bLbl) bLbl.textContent = bookSel.value ? "• " + bookSel.value : "";
    if (lLbl) lLbl.textContent = lessonSel.value ? " (" + lessonSel.value + ")" : "";
  }

  async function renderActiveModule() {
    if (currentTab === "sozlamalar") return;
    var bookName = bookSel.value;
    var lessonName = lessonSel.value;
    var bundle = MODULE_BUNDLES[currentTab];
    if (!bundle) return;

    var cssList = Array.isArray(bundle.css) ? bundle.css : [bundle.css];
    cssList.forEach(loadCss);

    var targetBox =
      currentTab === "tarjima" ? document.getElementById("oqishApp") :
      currentTab === "tinglash" ? document.getElementById("tinglashApp") :
      currentTab === "gapirish" ? document.getElementById("gapirishApp") :
      currentTab === "kitaba" ? document.getElementById("yozishApp") :
      currentTab === "grammatika" ? document.getElementById("grammatikaApp") :
      document.getElementById("lugatApp");

    try {
      for (var i = 0; i < bundle.scripts.length; i++) {
        await loadScript(bundle.scripts[i]);
      }
    } catch (err) {
      showModuleError(targetBox, bundle.scripts.join(", "), err.message);
      return;
    }

    var opts = { system: currentSys, level: currentDarajaLevel };

    if (currentTab === "tarjima" && typeof window.renderOqish === "function") {
      window.renderOqish(document.getElementById("oqishApp"), bookName, lessonName, opts);
    } else if (currentTab === "tinglash") {
      var examBox = document.getElementById("examTinglashApp");
      var pracBox = document.getElementById("tinglashApp");
      if (currentSys === "darajaviy") {
        examBox.innerHTML = "";
        if (typeof window.renderTinglash === "function") {
          window.renderTinglash(pracBox, bookName, lessonName, opts);
        }
      } else {
        pracBox.innerHTML = "";
        if (typeof window.renderExamTinglash === "function") {
          window.renderExamTinglash(examBox, bookName, lessonName, opts);
        }
      }
    } else if (currentTab === "gapirish" && typeof window.renderGapirish === "function") {
      window.renderGapirish(document.getElementById("gapirishApp"), bookName, lessonName, opts);
    } else if (currentTab === "kitaba" && typeof window.renderYozish === "function") {
      window.renderYozish(document.getElementById("yozishApp"), bookName, lessonName, opts);
    } else if (currentTab === "grammatika" && typeof window.renderGrammatika === "function") {
      window.renderGrammatika(document.getElementById("grammatikaApp"), bookName, lessonName, opts);
    } else if (currentTab === "lugat" && typeof window.renderLugat === "function") {
      window.renderLugat(document.getElementById("lugatApp"), bookName, lessonName, opts);
    }
  }

  function switchTab(tab) {
    if (tab !== "lugat" && tab !== "sozlamalar") {
      previousTab = tab;
    }
    currentTab = tab;
    localStorage.setItem("arab_active_tab", tab);

    document.querySelectorAll(".nav-item").forEach(function (btn) {
      btn.classList.toggle("active", btn.getAttribute("data-tab") === tab);
    });
    document.querySelectorAll(".section-view").forEach(function (sec) {
      sec.classList.toggle("active", sec.id === "sec-" + tab);
    });

    // Mobil menyuni yopish
    document.getElementById("appSidebar").classList.remove("open");
    document.getElementById("sidebarBackdrop").classList.remove("open");

    if (tab !== "sozlamalar") {
      renderBooks();
      renderActiveModule();
    }
  }

  function applySystemFilter(sys) {
    currentSys = sys;
    localStorage.setItem("arab_sys_mode", sys);

    document.querySelectorAll(".sys-btn").forEach(function (b) {
      b.classList.toggle("active", b.getAttribute("data-sys") === sys);
    });

    // Grammatika faqat Attanal tizimida ko'rinadi
    var gramNav = document.querySelector('.nav-item[data-tab="grammatika"]');
    if (gramNav) {
      gramNav.classList.toggle("hidden-tab", sys !== "attanal");
    }
    if (sys !== "attanal" && currentTab === "grammatika") {
      currentTab = "tarjima";
    }

    // Darajaviy testda A1-C2 panelini ko'rsatish
    var lvlBar = document.getElementById("darajaLevelBar");
    if (lvlBar) {
      lvlBar.classList.toggle("visible", sys === "darajaviy");
    }

    switchTab(currentTab);
  }

  function setDarajaLevel(lvl) {
    currentDarajaLevel = lvl;
    localStorage.setItem("arab_daraja_lvl", lvl);
    document.querySelectorAll(".lvl-btn").forEach(function (b) {
      b.classList.toggle("active", b.getAttribute("data-lvl") === lvl);
    });
    switchTab(currentTab);
  }

  // Hodisalar (Events)
  document.querySelectorAll(".sys-btn").forEach(function (btn) {
    btn.addEventListener("click", function () {
      applySystemFilter(btn.getAttribute("data-sys"));
    });
  });

  document.querySelectorAll(".lvl-btn").forEach(function (btn) {
    btn.addEventListener("click", function () {
      setDarajaLevel(btn.getAttribute("data-lvl"));
    });
  });

  document.querySelectorAll(".nav-item").forEach(function (btn) {
    btn.addEventListener("click", function () {
      switchTab(btn.getAttribute("data-tab"));
    });
  });

  bookSel.addEventListener("change", function () {
    renderLessons(bookSel.value, null);
    renderActiveModule();
  });

  lessonSel.addEventListener("change", function () {
    updateLevelLabels();
    renderActiveModule();
  });

  // Ishlamay qolgan "Ortga" tugmalarini ulash
  var backVocab = document.getElementById("backFromVocabBtn");
  if (backVocab) {
    backVocab.addEventListener("click", function () {
      switchTab(previousTab || "tarjima");
    });
  }
  var backAi = document.getElementById("backFromAiSettingsBtn");
  if (backAi) {
    backAi.addEventListener("click", function () {
      switchTab(previousTab || "tarjima");
    });
  }

  // Mobil menyu
  var mobBtn = document.getElementById("mobileMenuBtn");
  var backdrop = document.getElementById("sidebarBackdrop");
  if (mobBtn) {
    mobBtn.addEventListener("click", function () {
      document.getElementById("appSidebar").classList.add("open");
      backdrop.classList.add("open");
    });
  }
  if (backdrop) {
    backdrop.addEventListener("click", function () {
      document.getElementById("appSidebar").classList.remove("open");
      backdrop.classList.remove("open");
    });
  }

  // Modal oyna (Yangi kitob / dars qo'shish)
  var modal = document.getElementById("manageModal");
  var mType = "lesson";
  var mInput = document.getElementById("manageInput");
  var mErr = document.getElementById("manageError");

  document.getElementById("openManageModalBtn").addEventListener("click", function () {
    mErr.textContent = "";
    mInput.value = "";
    modal.classList.add("open");
  });
  document.getElementById("manageCancelBtn").addEventListener("click", function () {
    modal.classList.remove("open");
  });
  document.querySelectorAll(".modal-tab").forEach(function (t) {
    t.addEventListener("click", function () {
      document.querySelectorAll(".modal-tab").forEach(function (x) { x.classList.remove("active"); });
      t.classList.add("active");
      mType = t.getAttribute("data-mtype");
      mInput.placeholder = mType === "book" ? "Yangi kitob nomi..." : "Yangi dars nomi (masalan: 2-dars)...";
    });
  });
  document.getElementById("manageConfirmBtn").addEventListener("click", function () {
    var val = (mInput.value || "").trim();
    if (!val) {
      mErr.textContent = "Nomini kiriting!";
      return;
    }
    var pool = getActiveTabPool(currentTab);
    if (mType === "book") {
      if (!pool[val]) pool[val] = ["1-dars"];
      saveStore();
      renderBooks();
      bookSel.value = val;
      renderLessons(val, "1-dars");
    } else {
      var b = bookSel.value;
      if (pool[b].indexOf(val) === -1) pool[b].push(val);
      saveStore();
      renderLessons(b, val);
    }
    modal.classList.remove("open");
    renderActiveModule();
  });

  // AI Sozlamalari va API ulanishi
  var AI_KEYS_STORE = "arab_ai_keys_v1";
  var LABELS = {
    groq: "Groq AI",
    gemini: "Google Gemini AI",
    cohere: "Cohere AI",
    openrouter: "OpenRouter AI"
  };

  function getKeys() {
    try {
      return JSON.parse(localStorage.getItem(AI_KEYS_STORE)) || {};
    } catch (e) {
      return {};
    }
  }
  function getActiveMode() {
    var sel = document.getElementById("activeAiSelect");
    return (sel && sel.value) || localStorage.getItem("arab_active_ai") || "groq";
  }

  (function initAiInputs() {
    var keys = getKeys();
    var savedMode = localStorage.getItem("arab_active_ai") || "groq";
    var sel = document.getElementById("activeAiSelect");
    if (sel) sel.value = savedMode;
    ["groqKey", "geminiKey", "cohereKey", "openrouterKey"].forEach(function (id) {
      var el = document.getElementById(id);
      if (el && keys[id]) el.value = keys[id];
    });
  })();

  function showTestBox(text, isErr) {
    var box = document.getElementById("aiTestResult");
    if (!box) return;
    box.style.display = "block";
    box.style.background = isErr ? "#fef2f2" : "#f0fdf4";
    box.style.border = isErr ? "1px solid #fecaca" : "1px solid #bbf7d0";
    box.style.color = isErr ? "#b91c1c" : "#14532d";
    box.textContent = text;
  }

  document.getElementById("saveKeysBtn").addEventListener("click", function () {
    var obj = {
      groqKey: document.getElementById("groqKey").value.trim(),
      geminiKey: document.getElementById("geminiKey").value.trim(),
      cohereKey: document.getElementById("cohereKey").value.trim(),
      openrouterKey: document.getElementById("openrouterKey").value.trim()
    };
    localStorage.setItem(AI_KEYS_STORE, JSON.stringify(obj));
    localStorage.setItem("arab_active_ai", getActiveMode());
    showTestBox("✅ Sozlamalar muvaffaqiyatli saqlandi!", false);
  });

  async function callSingleProvider(provider, key, promptText) {
    if (!key) throw new Error((LABELS[provider] || provider) + " uchun API kalit kiritilmagan.");
    if (provider === "groq") {
      var r = await fetch("https://api.groq.com/openai/v1/chat/completions", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: "Bearer " + key },
        body: JSON.stringify({
          model: "llama-3.3-70b-versatile",
          messages: [{ role: "user", content: promptText }]
        })
      });
      var d = await r.json();
      if (!r.ok) throw new Error((d.error && d.error.message) || "Groq xatosi");
      return d.choices[0].message.content;
    }
    if (provider === "gemini") {
      var gr = await fetch(
        "https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=" + encodeURIComponent(key),
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ contents: [{ parts: [{ text: promptText }] }] })
        }
      );
      var gd = await gr.json();
      if (!gr.ok) throw new Error((gd.error && gd.error.message) || "Gemini xatosi");
      return gd.candidates[0].content.parts[0].text;
    }
    if (provider === "openrouter") {
      var orRes = await fetch("https://openrouter.ai/api/v1/chat/completions", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: "Bearer " + key },
        body: JSON.stringify({
          model: "google/gemini-2.0-flash-001",
          messages: [{ role: "user", content: promptText }]
        })
      });
      var orData = await orRes.json();
      if (!orRes.ok) throw new Error((orData.error && orData.error.message) || "OpenRouter xatosi");
      return orData.choices[0].message.content;
    }
    throw new Error("Tanlangan provayder qo‘llab-quvvatlanmadi.");
  }

  window.askAI = async function (promptText) {
    var keys = getKeys();
    var mode = getActiveMode();
    var keyMap = {
      groq: keys.groqKey,
      gemini: keys.geminiKey,
      cohere: keys.cohereKey,
      openrouter: keys.openrouterKey
    };
    return await callSingleProvider(mode, keyMap[mode], promptText);
  };

  window.getActiveAiLabel = function () {
    return LABELS[getActiveMode()] || LABELS.groq;
  };

  document.getElementById("testAiBtn").addEventListener("click", async function () {
    var btn = this;
    var mode = getActiveMode();
    btn.disabled = true;
    showTestBox("⏳ " + LABELS[mode] + " tekshirilmoqda...", false);
    try {
      var reply = await window.askAI("Assalomu alaykum! Qisqacha 'Aloqa tayyor' deb javob ber.");
      showTestBox("✅ Ulanish muvaffaqiyatli: " + reply, false);
    } catch (e) {
      showTestBox("❌ Xato: " + e.message, true);
    } finally {
      btn.disabled = false;
    }
  });

  // Boshlang'ich holatni tiklash
  document.querySelectorAll(".lvl-btn").forEach(function (b) {
    b.classList.toggle("active", b.getAttribute("data-lvl") === currentDarajaLevel);
  });
  applySystemFilter(currentSys);
})();
