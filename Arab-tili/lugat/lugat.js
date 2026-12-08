(function () {
  const CATEGORIES = [
    { key: "all", label: "Barchasi" },
    { key: "ismlar", label: "📘 Ismlar (الْأَسْمَاءُ)" },
    { key: "feʼllar", label: "⚡ Fe’llar (الْأَفْعَالُ)" },
    { key: "harflar", label: "🔗 Harflar (الْحُرُوفُ)" },
    { key: "iboralar", label: "💬 Iboralar (التَّعَابِيرُ)" }
  ];

  const MODES = [
    { key: "list", label: "📋 Ro‘yxat" },
    { key: "flashcard", label: "🃏 Flashcard" },
    { key: "quiz", label: "🔄 Ikki taraflama test" },
    { key: "plural", label: "⚖️ Birlik ↔ Ko‘plik" },
    { key: "synant", label: "🔀 Sinonim / Antonim" },
    { key: "verb_prep", label: "🧩 Fe’l & Harfi Jar" },
    { key: "matching", label: "🔗 Juftlash o‘yini" },
    { key: "context", label: "📝 Kontekst gapi" },
    { key: "ai_workshop", label: "🤖 AI Ustaxona" }
  ];

  const COMMON_PREPS = ["فِي", "عَلَى", "إِلَى", "مِنْ", "عَنْ", "بِـ", "لِـ", "مَعَ"];
  const PROGRESS_PREFIX = "arab_lugat_sm2_v2_";
  const CUSTOM_WORDS_KEY = "arab_lugat_custom_v1";

  function getUserKeySuffix() {
    try {
      const sess = JSON.parse(localStorage.getItem("arab_exam_session_v20") || "null");
      if (sess && sess.login) {
        return String(sess.login).trim().toLowerCase();
      }
    } catch (e) {}
    return "guest";
  }

  function isAdminUser() {
    try {
      const sess = JSON.parse(localStorage.getItem("arab_exam_session_v20") || "null");
      return !!(sess && sess.isAdmin);
    } catch (e) {
      return false;
    }
  }

  function getProgressStorageKey() {
    return PROGRESS_PREFIX + getUserKeySuffix();
  }

  function loadJson(key) {
    try { return JSON.parse(localStorage.getItem(key)) || {}; }
    catch { return {}; }
  }

  function saveJson(key, val) {
    localStorage.setItem(key, JSON.stringify(val));
  }

  function shuffle(arr) {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }

  function stripTashkil(text) {
    return (text || "").replace(/[\u064B-\u065F\u0670]/g, "");
  }

  function fmt(text, showT) {
    return showT ? (text || "") : stripTashkil(text || "");
  }

  function normalizeCategory(rawCat) {
    const c = (rawCat || "").trim().toLowerCase();
    if (c === "ismlar") return "ismlar";
    if (c === "harflar") return "harflar";
    if (c === "iboralar") return "iboralar";
    if (/^fe.llar$/.test(c) || c === "fellar") return "feʼllar";
    return "ismlar";
  }

  function maskWordInSentence(sentence, word) {
    if (!sentence) return "________";
    if (!word) return sentence;
    if (sentence.indexOf(word) !== -1) {
      return sentence.replace(word, "________");
    }

    const baseClean = stripTashkil(word).trim().replace(/^ال/, "");
    if (!baseClean) return sentence;

    const tokens = sentence.split(/(\s+)/);
    let replaced = false;
    const out = tokens.map(tok => {
      if (replaced || /^\s+$/.test(tok)) return tok;
      const cleanTok = stripTashkil(tok).replace(/[.,،؛؟!«»"()]/g, "");
      const bareTok = cleanTok.replace(/^[وبفل]?(ال)?/, "");
      if (
        cleanTok === baseClean ||
        bareTok === baseClean ||
        (baseClean.length >= 3 && cleanTok.indexOf(baseClean) !== -1)
      ) {
        replaced = true;
        return tok.replace(/[\u0600-\u06FF\u064B-\u065F\u0670]+/, "________");
      }
      return tok;
    });

    if (replaced) return out.join("");
    return sentence;
  }

  function getLessonWords(sysMode, level, bookName, lessonName) {
    const root = window.LUGAT_LESSONS || {};
    const tBook = (bookName || "").trim().toLowerCase();
    const tLesson = (lessonName || "").trim().toLowerCase();

    const pools = [
      sysMode === "darajaviy" && root.darajaviy ? root.darajaviy[level] : null,
      root[sysMode],
      root.cefr,
      root.attanal,
      root
    ];

    let baseItems = [];
    for (let i = 0; i < pools.length; i++) {
      const p = pools[i];
      if (!p || typeof p !== "object") continue;
      const bKey = Object.keys(p).find(k => k.trim().toLowerCase() === tBook);
      if (bKey && p[bKey]) {
        const lKey = Object.keys(p[bKey]).find(k => k.trim().toLowerCase() === tLesson);
        if (lKey && Array.isArray(p[bKey][lKey])) {
          baseItems = p[bKey][lKey];
          break;
        }
      }
    }

    const customKey = `${sysMode}__${level || ""}__${tBook}__${tLesson}`;
    const customItems = loadJson(CUSTOM_WORDS_KEY)[customKey] || [];
    const combined = baseItems.concat(customItems);

    return combined.map((item, idx) => {
      if (item && item.id) return item;
      return Object.assign({}, item, {
        id: "auto_w_" + idx + "_" + stripTashkil((item && item.ar) || "")
      });
    });
  }

  function addCustomWords(sysMode, level, bookName, lessonName, newItems) {
    const customKey = `${sysMode}__${level || ""}__${(bookName || "").trim().toLowerCase()}__${(lessonName || "").trim().toLowerCase()}`;
    const all = loadJson(CUSTOM_WORDS_KEY);
    all[customKey] = (all[customKey] || []).concat(newItems);
    saveJson(CUSTOM_WORDS_KEY, all);
  }

  function renderBookLessonSwitcherHtml() {
    const bookSel = document.getElementById("bookSelect");
    const lessonSel = document.getElementById("lessonSelect");
    if (!bookSel || !lessonSel) return "";
    if (bookSel.options.length <= 1 && lessonSel.options.length <= 1) return "";

    const bookOpts = Array.from(bookSel.options).map(o =>
      `<option value="${o.value}" ${o.value === bookSel.value ? "selected" : ""}>${o.textContent}</option>`
    ).join("");

    const lessonOpts = Array.from(lessonSel.options).map(o =>
      `<option value="${o.value}" ${o.value === lessonSel.value ? "selected" : ""}>${o.textContent}</option>`
    ).join("");

    return `
      <div style="display:flex;flex-wrap:wrap;gap:8px;margin-bottom:10px;">
        ${bookSel.options.length > 1 ? `<select id="lg-inline-book" class="field-input" style="flex:1 1 180px;">${bookOpts}</select>` : ""}
        ${lessonSel.options.length > 1 ? `<select id="lg-inline-lesson" class="field-input" style="flex:1 1 140px;">${lessonOpts}</select>` : ""}
      </div>
    `;
  }

  window.renderLugat = function (containerEl, bookName, lessonName, opts) {
    const sysMode = (opts && opts.system) || "cefr";
    const level = (opts && opts.level) || "A1";
    const scopeKey = `${sysMode}__${level}__${bookName}__${lessonName}`;
    const isAdmin = isAdminUser();

    let showTashkil = localStorage.getItem("arab_admin_harakat_enabled") !== "0";
    let activeCat = "all";
    let activeMode = "list";
    let onlyReview = false;

    let fcIndex = 0;
    let fcFlipped = isAdmin ? true : false;

    let quizDir = "ar_uz";
    let quizIdx = 0;
    let quizScore = 0;
    let quizAnswered = null;
    let quizTarget = null;
    let quizChoices = [];
    let currentDirForQ = "ar_uz";
    let quizAskAnt = false;

    let matchLeft = [];
    let matchRight = [];
    let selLeft = null;
    let selRight = null;
    let matchedIds = {};
    let wrongPair = null;

    let aiInputText = "";
    let aiStatusMsg = "";
    let aiStatusErr = false;
    let aiBusy = false;

    function getProgressMap() {
      return loadJson(getProgressStorageKey())[scopeKey] || {};
    }

    function updateWordStatus(wordId, status) {
      if (isAdmin) return;
      const storageKey = getProgressStorageKey();
      const all = loadJson(storageKey);
      if (!all[scopeKey]) all[scopeKey] = {};
      all[scopeKey][wordId] = { status, updated: Date.now() };
      saveJson(storageKey, all);
    }

    function getModeFilteredWords(mode) {
      const allWords = getLessonWords(sysMode, level, bookName, lessonName);
      const prog = getProgressMap();
      let list = allWords.filter(w => {
        if (activeCat !== "all" && normalizeCategory(w.cat) !== activeCat) return false;
        if (onlyReview && (!prog[w.id] || prog[w.id].status !== "review")) return false;
        return true;
      });
      if (mode === "plural") list = list.filter(w => normalizeCategory(w.cat) === "ismlar" && w.plural);
      if (mode === "synant") list = list.filter(w => w.syn || w.ant);
      if (mode === "verb_prep") list = list.filter(w => normalizeCategory(w.cat) === "feʼllar" && (w.prep || w.mudari));
      if (mode === "context") list = list.filter(w => w.example);
      return list;
    }

    function buildQuizQuestion(words, modeType) {
      quizAnswered = null;
      quizChoices = [];
      quizTarget = null;
      if (!words.length) return;
      if (quizIdx >= words.length) quizIdx = 0;

      const target = words[quizIdx];
      quizTarget = target;
      currentDirForQ = quizDir === "mixed" ? (Math.random() > 0.5 ? "ar_uz" : "uz_ar") : quizDir;
      quizAskAnt = !!(target.ant && (!target.syn || quizIdx % 2 === 1));

      if (modeType === "verb_prep" && target.prep) {
        const correctPrep = target.prep.trim();
        const others = shuffle(COMMON_PREPS.filter(p => stripTashkil(p) !== stripTashkil(correctPrep))).slice(0, 3);
        quizChoices = shuffle(
          [{ id: target.id, raw: correctPrep, isCorrect: true }].concat(
            others.map((p, i) => ({ id: "prep_" + i, raw: p, isCorrect: false }))
          )
        );
        return;
      }

      function rawLabelFor(item) {
        if (modeType === "quiz") return currentDirForQ === "ar_uz" ? item.uz : item.ar;
        if (modeType === "plural") return item.plural || "";
        if (modeType === "synant") return quizAskAnt ? (item.ant || "") : (item.syn || "");
        if (modeType === "verb_prep") return `${item.mudari || item.ar}${item.masdar ? " • " + item.masdar : ""}`;
        return item.ar;
      }

      const correctRaw = rawLabelFor(target);
      const seen = {};
      seen[stripTashkil(correctRaw).trim()] = true;

      const allLessonWords = getLessonWords(sysMode, level, bookName, lessonName);
      const candidatePool = shuffle(words.filter(w => w.id !== target.id))
        .concat(shuffle(allLessonWords.filter(w => w.id !== target.id)));

      const distractors = [];
      for (let i = 0; i < candidatePool.length && distractors.length < 3; i++) {
        const cand = candidatePool[i];
        let lbl = rawLabelFor(cand);
        if (!lbl && (modeType === "plural" || modeType === "synant")) {
          lbl = cand.plural || cand.syn || cand.ant || cand.ar;
        }
        const key = stripTashkil(lbl || "").trim();
        if (key && !seen[key]) {
          seen[key] = true;
          distractors.push({ id: cand.id, raw: lbl, isCorrect: false });
        }
      }

      quizChoices = shuffle([{ id: target.id, raw: correctRaw, isCorrect: true }].concat(distractors));
    }

    function initMatching(words) {
      const sample = shuffle(words).slice(0, 6);
      matchLeft = shuffle(sample);
      matchRight = shuffle(sample);
      selLeft = null;
      selRight = null;
      matchedIds = {};
      wrongPair = null;
    }

    function renderFlashcard(words) {
      if (!words.length) return `<div class="lg-card">Tanlangan bo‘limda so‘zlar topilmadi.</div>`;
      if (fcIndex >= words.length) fcIndex = 0;
      const w = words[fcIndex];
      const prog = getProgressMap()[w.id];

      return `
        <div class="lg-card">
          <div style="text-align:center;font-size:0.85rem;color:#64748b;">
            Kartochka: <b>${fcIndex + 1} / ${words.length}</b> • Tarjimasini ko‘rish uchun kartochkani bosing
          </div>
          <div class="lg-flashcard-stage">
            <div class="lg-flashcard ${fcFlipped ? "flipped" : ""}" id="lg-fc-box">
              ${!fcFlipped ? `
                <div class="lg-fc-ar" dir="rtl" lang="ar">${fmt(w.ar, showTashkil)}</div>
                ${w.plural ? `<div class="lg-fc-sub" dir="rtl" lang="ar">جَمْعٌ: ${fmt(w.plural, showTashkil)}</div>` : ""}
                ${w.mudari ? `<div class="lg-fc-sub" dir="rtl" lang="ar">${fmt(w.mudari, showTashkil)}${w.masdar ? " • " + fmt(w.masdar, showTashkil) : ""}</div>` : ""}
                <div style="margin-top:12px;font-size:0.82rem;color:#0f766e;">👆 Aylantirish uchun bosing</div>
              ` : `
                <div class="lg-fc-uz">${w.uz}</div>
                <div class="lg-fc-meta">
                  ${w.plural ? `<div><b>Ko‘pligi:</b> <span dir="rtl" lang="ar" class="lg-ar-inline">${fmt(w.plural, showTashkil)}</span></div>` : ""}
                  ${w.mudari ? `<div><b>Muzoriy / Masdar:</b> <span dir="rtl" lang="ar" class="lg-ar-inline">${fmt(w.mudari, showTashkil)}${w.masdar ? " — " + fmt(w.masdar, showTashkil) : ""}</span></div>` : ""}
                  ${w.prep ? `<div><b>Ko‘makchi (Harfi jar):</b> <span dir="rtl" lang="ar" class="lg-ar-inline">${fmt(w.prep, showTashkil)}</span></div>` : ""}
                  ${w.syn ? `<div><b>Sinonim (=):</b> <span dir="rtl" lang="ar" class="lg-ar-inline">${fmt(w.syn, showTashkil)}</span></div>` : ""}
                  ${w.ant ? `<div><b>Antonim (≠):</b> <span dir="rtl" lang="ar" class="lg-ar-inline">${fmt(w.ant, showTashkil)}</span></div>` : ""}
                </div>
                ${w.example ? `<div class="lg-fc-example" dir="rtl" lang="ar">${fmt(w.example, showTashkil)}</div>` : ""}
              `}
            </div>
          </div>

          <div class="lg-fc-actions">
            <button type="button" class="lg-tab-btn" id="lg-fc-prev">⬅️ Oldingi</button>
            <button type="button" class="lg-tab-btn" style="background:#fffbeb;border-color:#fde68a;color:#b45309;" id="lg-fc-review">
              🔁 Qaytarish kerak ${prog && prog.status === "review" ? "✓" : ""}
            </button>
            <button type="button" class="lg-tab-btn" style="background:#f0fdf4;border-color:#86efac;color:#166534;" id="lg-fc-know">
              ✅ Yodladim ${prog && prog.status === "mastered" ? "✓" : ""}
            </button>
            <button type="button" class="lg-tab-btn" id="lg-fc-next">Keyingi ➡️</button>
          </div>
        </div>
      `;
    }

    function renderQuiz(words, modeType) {
      if (!quizTarget && words.length < 2) {
        return `<div class="lg-card">Bu mashq uchun kamida 2 ta mos so‘z kerak. Boshqa kategoriya yoki «Barchasi» tabini tanlang.</div>`;
      }
      if (!quizTarget || !quizChoices.length) buildQuizQuestion(words, modeType);
      const target = quizTarget;
      if (!target) {
        return `<div class="lg-card">Bu mashq uchun mos so‘zlar topilmadi.</div>`;
      }

      let promptText = "";
      let dirBarHtml = "";

      if (modeType === "quiz") {
        dirBarHtml = `
          <div class="lg-dir-bar">
            <button type="button" class="lg-tab-btn ${quizDir === "ar_uz" ? "active" : ""}" data-qdir="ar_uz">🇸🇦 Arabcha → 🇺🇿 O‘zbekcha</button>
            <button type="button" class="lg-tab-btn ${quizDir === "uz_ar" ? "active" : ""}" data-qdir="uz_ar">🇺🇿 O‘zbekcha → 🇸🇦 Arabcha</button>
            <button type="button" class="lg-tab-btn ${quizDir === "mixed" ? "active" : ""}" data-qdir="mixed">🔀 Aralash (Ikki taraflama)</button>
          </div>
        `;
        promptText = currentDirForQ === "ar_uz"
          ? `<span class="lg-ar-inline" dir="rtl" lang="ar">${fmt(target.ar, showTashkil)}</span>`
          : target.uz;
      } else if (modeType === "plural") {
        promptText = `«<span class="lg-ar-inline" dir="rtl" lang="ar">${fmt(target.ar, showTashkil)}</span>» (${target.uz}) so‘zining ko‘pligini (جَمْع) toping:`;
      } else if (modeType === "synant") {
        promptText = quizAskAnt
          ? `«<span class="lg-ar-inline" dir="rtl" lang="ar">${fmt(target.ar, showTashkil)}</span>» (${target.uz}) so‘zining ANTONIMINI (ضِدّ) toping:`
          : `«<span class="lg-ar-inline" dir="rtl" lang="ar">${fmt(target.ar, showTashkil)}</span>» (${target.uz}) so‘zining SINONIMINI (مُرَادِف) toping:`;
      } else if (modeType === "verb_prep") {
        promptText = target.prep
          ? `«<span class="lg-ar-inline" dir="rtl" lang="ar">${fmt(target.ar, showTashkil)}</span>» (${target.uz}) fe’li qaysi ko‘makchi (حَرْفُ الْجَرّ) bilan ishlatiladi?`
          : `«<span class="lg-ar-inline" dir="rtl" lang="ar">${fmt(target.ar, showTashkil)}</span>» (${target.uz}) fe’lining Muzoriy va Masdar shaklini toping:`;
      } else if (modeType === "context") {
        const blanked = isAdmin ? target.example : maskWordInSentence(target.example, target.ar);
        promptText = `Bo‘sh o‘ringa mos so‘zni tanlang (${target.uz}):<br/><span dir="rtl" lang="ar" class="lg-ar-inline" style="color:#0f766e;">${fmt(blanked, showTashkil)}</span>`;
      }

      const isArOption = !(modeType === "quiz" && currentDirForQ === "ar_uz");

      return `
        <div class="lg-card">
          ${dirBarHtml}
          <div style="display:flex;justify-content:space-between;margin-bottom:10px;font-size:0.88rem;color:#475569;">
            <span>Savol: <b>${Math.min(quizIdx + 1, Math.max(1, words.length))} / ${Math.max(1, words.length)}</b></span>
            <span>To‘g‘ri javoblar: <b>${quizScore}</b></span>
          </div>
          <div class="lg-quiz-prompt">${promptText}</div>
          <div class="lg-options-grid">
            ${quizChoices.map(ch => {
              let cls = "";
              let extraStyle = "";
              if (isAdmin && ch.isCorrect) {
                cls = "correct";
                extraStyle = ' style="background:#dcfce7;border-color:#16a34a;color:#166534;font-weight:800;"';
              } else if (quizAnswered !== null) {
                if (ch.isCorrect) cls = "correct";
                else if (ch.id === quizAnswered) cls = "wrong";
              }
              const display = isArOption ? fmt(ch.raw, showTashkil) : ch.raw;
              return `
                <button type="button" class="lg-opt-btn ${isArOption ? "lg-ar-inline" : ""} ${cls}" ${isArOption ? 'dir="rtl" lang="ar"' : ""} data-opt-id="${ch.id}" ${(quizAnswered !== null || isAdmin) ? "disabled" : ""}${extraStyle}>
                  ${display}
                </button>
              `;
            }).join("")}
          </div>
          <div style="margin-top:14px;text-align:right;">
            <button type="button" class="btn-primary" id="lg-quiz-next">Keyingi savol ➡️</button>
          </div>
        </div>
      `;
    }

    function renderMatching(words) {
      if (words.length < 3) return `<div class="lg-card">Juftlash o‘yini uchun kamida 3 ta so‘z kerak.</div>`;
      if (!matchLeft.length) initMatching(words);
      const allDone = Object.keys(matchedIds).length === matchLeft.length;

      return `
        <div class="lg-card">
          <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;margin-bottom:12px;">
            <span style="font-size:0.9rem;color:#475569;">Chap ustundan arabcha so‘zni, o‘ng ustundan tarjimasini tanlang:</span>
            <button type="button" class="lg-tab-btn" id="lg-match-reset">🔄 Yangilash</button>
          </div>
          ${allDone ? `<div style="padding:14px;background:#f0fdf4;border:1px solid #86efac;border-radius:10px;color:#166534;font-weight:700;margin-bottom:12px;">🎉 Barcha juftliklar to‘g‘ri topildi!</div>` : ""}
          <div class="lg-match-grid">
            <div class="lg-match-col">
              ${matchLeft.map(w => {
                const isM = !!matchedIds[w.id];
                const isS = selLeft === w.id;
                const isW = wrongPair && wrongPair.l === w.id;
                return `<button type="button" class="lg-match-item lg-ar-inline ${isM ? "matched" : ""} ${isS ? "selected" : ""} ${isW ? "wrong-flash" : ""}" data-mleft="${w.id}" dir="rtl" lang="ar">${fmt(w.ar, showTashkil)}</button>`;
              }).join("")}
            </div>
            <div class="lg-match-col">
              ${matchRight.map(w => {
                const isM = !!matchedIds[w.id];
                const isS = selRight === w.id;
                const isW = wrongPair && wrongPair.r === w.id;
                return `<button type="button" class="lg-match-item ${isM ? "matched" : ""} ${isS ? "selected" : ""} ${isW ? "wrong-flash" : ""}" data-mright="${w.id}">${w.uz}</button>`;
              }).join("")}
            </div>
          </div>
        </div>
      `;
    }

    function renderWordList(words) {
      if (!words.length) return `<div class="lg-card">Bu kategoriyada hali so‘z yo‘q.</div>`;
      return `
        <div class="lg-word-list">
          ${words.map(w => {
            const tags = [];
            if (w.masdar) tags.push(`Masdar: <span dir="rtl" lang="ar" class="lg-ar-inline">${fmt(w.masdar, showTashkil)}</span>`);
            if (w.prep) tags.push(`Ko‘makchi: <span dir="rtl" lang="ar" class="lg-ar-inline">${fmt(w.prep, showTashkil)}</span>`);
            if (w.syn) tags.push(`Sinonim: <span dir="rtl" lang="ar" class="lg-ar-inline">${fmt(w.syn, showTashkil)}</span>`);
            if (w.ant) tags.push(`Antonim: <span dir="rtl" lang="ar" class="lg-ar-inline">${fmt(w.ant, showTashkil)}</span>`);
            return `
              <div class="lg-word-card">
                <div class="lg-wc-top">
                  <span class="lg-wc-ar" dir="rtl" lang="ar">${fmt(w.ar, showTashkil)}</span>
                  <span class="lg-wc-extra" dir="rtl" lang="ar">${w.plural ? "ج: " + fmt(w.plural, showTashkil) : (w.mudari ? fmt(w.mudari, showTashkil) : "")}</span>
                </div>
                <div class="lg-wc-uz">${w.uz}</div>
                ${tags.length ? `<div class="lg-wc-tags">${tags.join(" • ")}</div>` : ""}
                ${w.example ? `<div class="lg-wc-example" dir="rtl" lang="ar">${fmt(w.example, showTashkil)}</div>` : ""}
              </div>
            `;
          }).join("")}
        </div>
      `;
    }

    function renderAiWorkshop() {
      return `
        <div class="lg-card">
          <h4 style="margin:0 0 8px;">🤖 AI So‘z Ustaxonasi (Kartochkalar generatori)</h4>
          <p style="font-size:0.88rem;color:#475569;margin:0 0 10px;">
            Istalgan arabcha matn yoki so‘zlar ro‘yxatini kiriting — AI ularni avtomatik <b>Ismlar, Fe’llar, Harflar va Iboralar</b>ga ajratib, joriy darsga interaktiv kartochka sifatida qo‘shadi.
          </p>
          <textarea id="lg-ai-input" rows="5" class="field-input lg-ar-inline" dir="auto" placeholder="Masalan: اِجْتَهَدَ، مَدْرَسَةٌ، رَغِبَ فِي، عَلَى الرَّغْمِ مِنْ...">${aiInputText}</textarea>
          <div style="margin-top:10px;display:flex;gap:10px;align-items:center;flex-wrap:wrap;">
            <button type="button" class="btn-primary" id="lg-ai-gen-btn" ${aiBusy ? "disabled" : ""}>
              ${aiBusy ? "AI kartochkalar tuzmoqda..." : "✨ Kartochkalarga aylantirib qo‘shish"}
            </button>
          </div>
          ${aiStatusMsg ? `<div class="lg-ai-status ${aiStatusErr ? "error" : ""}">${aiStatusMsg}</div>` : ""}
        </div>
      `;
    }

    function render() {
      const allWords = getLessonWords(sysMode, level, bookName, lessonName);
      const prog = getProgressMap();
      const masteredCount = allWords.filter(w => prog[w.id] && prog[w.id].status === "mastered").length;
      const reviewCount = allWords.filter(w => prog[w.id] && prog[w.id].status === "review").length;

      const visibleModes = isAdmin ? MODES : MODES.filter(m => m.key !== "ai_workshop");
      if (!visibleModes.some(m => m.key === activeMode)) {
        activeMode = "list";
      }

      const filtered = getModeFilteredWords(activeMode);

      let bodyHtml = "";
      if (activeMode === "list") bodyHtml = renderWordList(filtered);
      else if (activeMode === "flashcard") bodyHtml = renderFlashcard(filtered);
      else if (["quiz", "plural", "synant", "verb_prep", "context"].includes(activeMode)) bodyHtml = renderQuiz(filtered, activeMode);
      else if (activeMode === "matching") bodyHtml = renderMatching(filtered);
      else if (activeMode === "ai_workshop" && isAdmin) bodyHtml = renderAiWorkshop();

      containerEl.innerHTML = `
        <div class="lugat-wrap">
          <div class="lg-topbar">
            <div class="lg-title">📚 ${bookName} • ${lessonName}</div>
            <div class="lg-stats-row">
              <span class="lg-stat-pill">Jami: ${allWords.length}</span>
              ${!isAdmin ? `
                <span class="lg-stat-pill mastered">✅ Yodlandi: ${masteredCount}</span>
                <button type="button" class="lg-stat-pill review" id="lg-toggle-review">
                  🔁 Qaytarish: ${reviewCount} ${onlyReview ? "(Faol)" : ""}
                </button>
              ` : ""}
              <button type="button" class="lg-tab-btn ${showTashkil ? "active" : ""}" id="lg-tashkil-btn">
                ${showTashkil ? "Harakatlar: Yoniq" : "Harakatlar: O‘chiq"}
              </button>
            </div>
          </div>

          ${renderBookLessonSwitcherHtml()}

          <div class="lg-cat-tabs">
            ${CATEGORIES.map(c => {
              const cnt = c.key === "all"
                ? allWords.length
                : allWords.filter(w => normalizeCategory(w.cat) === c.key).length;
              return `
                <button type="button" class="lg-tab-btn ${activeCat === c.key ? "active" : ""}" data-cat="${c.key}">
                  <span>${c.label}</span>
                  <span class="lg-count-badge">${cnt}</span>
                </button>
              `;
            }).join("")}
          </div>

          <div class="lg-mode-tabs">
            ${visibleModes.map(m => `
              <button type="button" class="lg-tab-btn ${activeMode === m.key ? "active" : ""}" data-mode="${m.key}">
                ${m.label}
              </button>
            `).join("")}
          </div>

          ${bodyHtml}
        </div>
      `;

      const inlineBook = document.getElementById("lg-inline-book");
      if (inlineBook) {
        inlineBook.onchange = () => {
          const origBook = document.getElementById("bookSelect");
          if (origBook) {
            origBook.value = inlineBook.value;
            origBook.dispatchEvent(new Event("change"));
          }
        };
      }

      const inlineLesson = document.getElementById("lg-inline-lesson");
      if (inlineLesson) {
        inlineLesson.onchange = () => {
          const origLesson = document.getElementById("lessonSelect");
          if (origLesson) {
            origLesson.value = inlineLesson.value;
            origLesson.dispatchEvent(new Event("change"));
          }
        };
      }

      document.getElementById("lg-tashkil-btn").onclick = () => { showTashkil = !showTashkil; render(); };
      const revBtn = document.getElementById("lg-toggle-review");
      if (revBtn) {
        revBtn.onclick = () => {
          onlyReview = !onlyReview;
          fcIndex = 0;
          quizIdx = 0;
          quizTarget = null;
          quizChoices = [];
          matchLeft = [];
          render();
        };
      }

      containerEl.querySelectorAll("[data-cat]").forEach(btn => {
        btn.onclick = () => {
          activeCat = btn.dataset.cat;
          fcIndex = 0;
          fcFlipped = isAdmin ? true : false;
          quizIdx = 0;
          quizTarget = null;
          quizChoices = [];
          matchLeft = [];
          render();
        };
      });

      containerEl.querySelectorAll("[data-mode]").forEach(btn => {
        btn.onclick = () => {
          activeMode = btn.dataset.mode;
          fcFlipped = isAdmin ? true : false;
          quizIdx = 0;
          quizScore = 0;
          quizTarget = null;
          quizChoices = [];
          matchLeft = [];
          render();
        };
      });

      const fcBox = document.getElementById("lg-fc-box");
      if (fcBox) fcBox.onclick = () => { fcFlipped = !fcFlipped; render(); };
      const fcPrev = document.getElementById("lg-fc-prev");
      if (fcPrev) fcPrev.onclick = () => { fcIndex = (fcIndex - 1 + filtered.length) % filtered.length; fcFlipped = isAdmin ? true : false; render(); };
      const fcNext = document.getElementById("lg-fc-next");
      if (fcNext) fcNext.onclick = () => { fcIndex = (fcIndex + 1) % filtered.length; fcFlipped = isAdmin ? true : false; render(); };
      const fcRev = document.getElementById("lg-fc-review");
      if (fcRev) fcRev.onclick = () => {
        updateWordStatus(filtered[fcIndex].id, "review");
        fcIndex = (fcIndex + 1) % filtered.length;
        fcFlipped = isAdmin ? true : false;
        render();
      };
      const fcKnow = document.getElementById("lg-fc-know");
      if (fcKnow) fcKnow.onclick = () => {
        updateWordStatus(filtered[fcIndex].id, "mastered");
        if (!onlyReview) fcIndex = (fcIndex + 1) % filtered.length;
        fcFlipped = isAdmin ? true : false;
        render();
      };

      containerEl.querySelectorAll("[data-qdir]").forEach(btn => {
        btn.onclick = () => { quizDir = btn.dataset.qdir; buildQuizQuestion(filtered, activeMode); render(); };
      });

      containerEl.querySelectorAll("[data-opt-id]").forEach(btn => {
        btn.onclick = () => {
          if (isAdmin || !quizTarget || quizAnswered !== null) return;
          const chosenId = btn.dataset.optId;
          const chosenObj = quizChoices.find(c => c.id === chosenId);
          quizAnswered = chosenId;
          if (chosenObj && chosenObj.isCorrect) {
            quizScore++;
            updateWordStatus(quizTarget.id, "mastered");
          } else {
            updateWordStatus(quizTarget.id, "review");
          }
          render();
        };
      });

      const qNext = document.getElementById("lg-quiz-next");
      if (qNext) qNext.onclick = () => {
        const nextList = getModeFilteredWords(activeMode);
        if (!nextList.length) {
          quizTarget = null;
          quizChoices = [];
          render();
          return;
        }
        quizIdx = onlyReview ? (quizIdx % nextList.length) : ((quizIdx + 1) % nextList.length);
        buildQuizQuestion(nextList, activeMode);
        render();
      };

      const mReset = document.getElementById("lg-match-reset");
      if (mReset) mReset.onclick = () => { initMatching(filtered); render(); };

      containerEl.querySelectorAll("[data-mleft]").forEach(btn => {
        btn.onclick = () => {
          if (isAdmin) return;
          selLeft = btn.dataset.mleft;
          wrongPair = null;
          if (selLeft && selRight) {
            if (selLeft === selRight) { matchedIds[selLeft] = true; selLeft = null; selRight = null; }
            else { wrongPair = { l: selLeft, r: selRight }; selLeft = null; selRight = null; }
          }
          render();
        };
      });

      containerEl.querySelectorAll("[data-mright]").forEach(btn => {
        btn.onclick = () => {
          if (isAdmin) return;
          selRight = btn.dataset.mright;
          wrongPair = null;
          if (selLeft && selRight) {
            if (selLeft === selRight) { matchedIds[selLeft] = true; selLeft = null; selRight = null; }
            else { wrongPair = { l: selLeft, r: selRight }; selLeft = null; selRight = null; }
          }
          render();
        };
      });

      const aiTa = document.getElementById("lg-ai-input");
      if (aiTa) aiTa.oninput = () => { aiInputText = aiTa.value; };
      const aiBtn = document.getElementById("lg-ai-gen-btn");
      if (aiBtn) {
        aiBtn.onclick = async () => {
          if (!aiInputText.trim()) {
            aiStatusMsg = "⚠️ Avval arabcha matn yoki so‘zlar ro‘yxatini kiriting.";
            aiStatusErr = true;
            render();
            return;
          }
          if (typeof window.askAI !== "function") {
            aiStatusMsg = "❌ Xato: AI moduli ulanmagan.";
            aiStatusErr = true;
            render();
            return;
          }
          aiBusy = true;
          aiStatusMsg = "";
          aiStatusErr = false;
          render();
          try {
            const prompt =
              'Quyidagi arabcha so‘z yoki matndan lug‘at kartochkalari tuz va FAQAT JSON massiv qaytargin (boshqa matn yozma). Har bir obyekt formati: ' +
              '{"cat":"ismlar|feʼllar|harflar|iboralar","ar":"harakatli arabcha","uz":"o‘zbekcha tarjima","plural":"ko‘pligi (ism bo‘lsa)","mudari":"muzoriy (fe’l bo‘lsa)","masdar":"masdar","prep":"harfi jar","syn":"sinonim","ant":"antonim","example":"qisqa arabcha misol gap"}.\n\nMatn:\n' +
              aiInputText;
            const raw = await window.askAI(prompt);
            const jsonMatch = raw.match(/\[[\s\S]*\]/);
            if (!jsonMatch) throw new Error("AI javobidan JSON o‘qib bo‘lmadi.");
            const parsed = JSON.parse(jsonMatch[0]);
            const formatted = parsed.map((it, i) => ({
              id: "ai_" + Date.now() + "_" + i,
              cat: normalizeCategory(it.cat),
              ar: it.ar || "",
              uz: it.uz || "",
              plural: it.plural || "",
              mudari: it.mudari || "",
              masdar: it.masdar || "",
              prep: it.prep || "",
              syn: it.syn || "",
              ant: it.ant || "",
              example: it.example || ""
            })).filter(x => x.ar && x.uz);

            if (!formatted.length) throw new Error("Kartochka yasash uchun mos so‘z topilmadi.");
            addCustomWords(sysMode, level, bookName, lessonName, formatted);
            aiStatusMsg = `✅ ${formatted.length} ta yangi kartochka tuzildi va darsga qo‘shildi!`;
            aiStatusErr = false;
            aiInputText = "";
          } catch (e) {
            aiStatusMsg = "❌ Xato: " + (e && e.message ? e.message : String(e));
            aiStatusErr = true;
          } finally {
            aiBusy = false;
            render();
          }
        };
      }
    }

    render();
  };
})();
