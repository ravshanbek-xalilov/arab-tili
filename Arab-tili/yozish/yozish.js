(function () {
  const STRATEGIES = {
    cefr: {
      name: "Milliy CEFR strategiyasi",
      examDurationMinutes: 45,
      maxScore: 75,
      wordLimits: { part1Min: 80, part1Max: 100, part2Min: 150, part2Max: 200 },
      part1Label: "1-qism: Xat yozish",
      part2Label: "2-qism: Esse yozish",
      aiRolePrompt:
        "Sen rasmiy Milliy CEFR (Multilevel) arab tili imtihonining Yozish (Writing) bo‘limi eksperti san. 75 ballik shkalada va A1–C1 darajalari bo‘yicha bahola."
    },
    attanal: {
      name: "Attanal al-Arobiy strategiyasi",
      examDurationMinutes: 45,
      maxScore: 100,
      wordLimits: { part1Min: 80, part1Max: 110, part2Min: 160, part2Max: 220 },
      part1Label: '1-qism: Rasmiy murojaat <span dir="rtl" lang="ar">(الْمُخَاطَبَةُ الرَّسْمِيَّةُ)</span>',
      part2Label: '2-qism: Fikriy maqola <span dir="rtl" lang="ar">(التَّعْبِيرُ الْإِنْشَائِيُّ)</span>',
      aiRolePrompt:
        "Sen xalqaro Attanal al-Arobiy (التنال العربي) imtihonining Yozish (الكتابة والتعبير) bo‘limi eksperti san. Fusho uslubi, balog‘at, imlo, tinish belgilari va nahviy (e’rob) aniqlik bo‘yicha 100 ballik tizimda (مُبْتَدِئ / أَسَاسِي / مُتَوَسِّط / مُتَقَدِّم / مُتَقَدِّم جِدًّا) bahola."
    },
    darajaviy: {
      name: "Darajaviy test",
      examDurationMinutes: 40,
      maxScore: 100,
      wordLimits: { part1Min: 40, part1Max: 80, part2Min: 60, part2Max: 120 },
      part1Label: "1-qism: Qisqa xat",
      part2Label: "2-qism: Qisqa insho",
      aiRolePrompt:
        "Sen arab tili o‘qituvchisi va imtihon eksperti san. Talabaning tanlangan darajasiga mos ravishda yozma ishini 100 ballik shkalada bahola va tushunarli tavsiyalar ber."
    }
  };

  const CONFIG = {
    defaultFontSizeRem: 1.24,
    showTashkilByDefault: true,
    labels: {
      tashkilOn: "Harakatlar: Yoniq",
      tashkilOff: "Harakatlar: O‘chiq",
      timerStart: "⏱️ Taymerni boshlash",
      showPhrasesBtn: "💡 Tayyor kirish-xulosa iboralari",
      showModelBtn: "📄 Namuna inshoni ko‘rish",
      hideModelBtn: "📄 Namuna inshoni yashirish",
      resetBtn: "Matnlarni tozalash"
    },
    usefulPhrases: {
      part1: [
        "السَّلَامُ عَلَيْكُمْ وَ رَحْمَةُ اللَّهِ وَ بَرَكَاتُهُ،",
        "تَحِيَّةً طَيِّبَةً وَ بَعْدُ،",
        "أَتَمَنَّى أَنْ تَكُونَ بِخَيْرٍ وَ عَافِيَةٍ.",
        "أَكْتُبُ إِلَيْكَ هَذِهِ الرِّسَالَةَ لِأُخْبِرَكَ بِأَنَّ...",
        "فِي الْخِتَامِ، أَنْتَظِرُ رَدَّكَ بِفَارِغِ الصَّبْرِ.",
        "وَ تَفَضَّلُوا بِقَبُولِ فَائِقِ الِاحْتِرَامِ وَ التَّقْدِيرِ."
      ],
      part2: [
        "مِمَّا لَا شَكَّ فِيهِ أَنَّ هَذَا الْمَوْضُوعَ ذُو أَهَمِّيَّةٍ كَبِيرَةٍ فِي حَيَاتِنَا.",
        "مِنْ نَاحِيَةٍ أُولَى، يَرَى الْبَعْضُ أَنَّ...",
        "مِنْ نَاحِيَةٍ أُخْرَى، يَعْتَقِدُ آخَرُونَ أَنَّ...",
        "عَلَاوَةً عَلَى ذَلِكَ،",
        "لَا سِيَّمَا أَنَّ...",
        "وَ صَفْوَةُ الْقَوْلِ، أَرَى أَنَّ..."
      ]
    }
  };

  const STORAGE_PREFIX = "yozish_state_v3_";
  let timerInterval = null;

  function getUserStorageKey() {
    try {
      const sess = JSON.parse(localStorage.getItem("arab_exam_session_v20") || "null");
      if (sess && sess.login) {
        return STORAGE_PREFIX + String(sess.login).trim().toLowerCase();
      }
    } catch (e) {}
    return STORAGE_PREFIX + "guest";
  }

  function isAdminUser() {
    try {
      const sess = JSON.parse(localStorage.getItem("arab_exam_session_v20") || "null");
      return !!(sess && sess.isAdmin);
    } catch (e) {
      return false;
    }
  }

  function hasActiveExamAttempt() {
    try {
      const att = JSON.parse(localStorage.getItem("arab_active_attempt_v20") || "null");
      return !!(att && att.sectionKey === "yozish");
    } catch (e) {
      return false;
    }
  }

  function stripTashkil(text) {
    return (text || "").replace(/[\u064B-\u065F\u0670]/g, "");
  }

  function formatText(text, showTashkil) {
    return showTashkil ? (text || "") : stripTashkil(text || "");
  }

  function countArabicWords(text) {
    const cleaned = (text || "").replace(/[.,،؛؟!:\-«»"()\[\]]/g, " ").trim();
    if (!cleaned) return 0;
    return cleaned.split(/\s+/).filter(Boolean).length;
  }

  function formatTime(sec) {
    const s = Math.max(0, sec);
    const m = Math.floor(s / 60);
    const rem = s % 60;
    return String(m).padStart(2, "0") + ":" + String(rem).padStart(2, "0");
  }

  function loadAllState() {
    try { return JSON.parse(localStorage.getItem(getUserStorageKey())) || {}; }
    catch { return {}; }
  }

  function saveLessonState(lessonKey, data) {
    const all = loadAllState();
    all[lessonKey] = data;
    localStorage.setItem(getUserStorageKey(), JSON.stringify(all));
  }

  function computeFallbackWritingScore(texts, limits, maxScore) {
    const w1 = countArabicWords(texts.p1);
    const w2 = countArabicWords(texts.p2);
    if (w1 === 0 && w2 === 0) return 0;

    const r1 = w1 > 0 ? Math.min(1, Math.max(0.25, w1 / limits.part1Min)) : 0;
    const r2 = w2 > 0 ? Math.min(1, Math.max(0.25, w2 / limits.part2Min)) : 0;
    const totalRatio = (r1 * 0.4) + (r2 * 0.6);
    return Math.round(totalRatio * maxScore * 10) / 10;
  }

  function findWritingData(sysMode, bookName, lessonName) {
    const root = window.YOZISH_LESSONS || {};
    const tBook = (bookName || "").trim().toLowerCase();
    const tLesson = (lessonName || "").trim().toLowerCase();

    const pools = [root[sysMode], root.cefr, root.attanal, root.darajaviy, root];
    for (let i = 0; i < pools.length; i++) {
      const pool = pools[i];
      if (!pool || typeof pool !== "object") continue;
      const bKey = Object.keys(pool).find(k => k.trim().toLowerCase() === tBook);
      if (bKey && pool[bKey] && typeof pool[bKey] === "object") {
        const lessons = pool[bKey];
        const lKey = Object.keys(lessons).find(k => k.trim().toLowerCase() === tLesson);
        if (lKey && lessons[lKey] && lessons[lKey].part1) return lessons[lKey];
      }
    }
    return null;
  }

  window.renderYozish = function (containerEl, bookName, lessonName, opts) {
    if (timerInterval) { clearInterval(timerInterval); timerInterval = null; }

    const sysMode = (opts && opts.system === "attanal")
      ? "attanal"
      : (opts && opts.system === "darajaviy" ? "darajaviy" : "cefr");
    const strategy = STRATEGIES[sysMode];
    const strategyLabel = (sysMode === "darajaviy" && opts && opts.level)
      ? `${strategy.name} (${opts.level})`
      : strategy.name;
    const exam = findWritingData(sysMode, bookName, lessonName);

    if (!exam) {
      containerEl.innerHTML = `<div class="y-card"><b>${bookName}</b> — <b>${lessonName}</b> uchun <b>${strategyLabel}</b> yozish topshiriqlari hali qo‘shilmagan.</div>`;
      return;
    }

    const lessonKey = `${sysMode}__${bookName.trim().toLowerCase()}__${lessonName.trim().toLowerCase()}`;
    const allSaved = loadAllState();
    let saved = allSaved[lessonKey] || {};

    if (saved.submitted && hasActiveExamAttempt()) {
      delete allSaved[lessonKey];
      localStorage.setItem(getUserStorageKey(), JSON.stringify(allSaved));
      saved = {};
    }

    const isAdmin = isAdminUser();
    let activePart = 1;
    let showTashkil = CONFIG.showTashkilByDefault;
    let fontSize = CONFIG.defaultFontSizeRem;
    let texts = saved.texts || { p1: "", p2: "" };
    let aiEvaluation = saved.aiEvaluation || "";
    let computedExamScore = typeof saved.computedExamScore === "number" ? saved.computedExamScore : null;
    let aiIsError = false;
    let isGrading = false;
    let showPhrases = false;
    let showModel = false;

    const initialSeconds = (exam.durationMinutes || strategy.examDurationMinutes) * 60;
    let secondsLeft = initialSeconds;
    let isTimerRunning = false;

    function persist(submittedFlag) {
      saveLessonState(lessonKey, {
        texts,
        aiEvaluation,
        computedExamScore,
        submitted: !!submittedFlag
      });
    }

    function isWordCountOk(partNum, count) {
      const limits = strategy.wordLimits;
      if (partNum === 1) return count >= limits.part1Min && count <= limits.part1Max + 25;
      return count >= limits.part2Min && count <= limits.part2Max + 35;
    }

    function toggleTimer() {
      if (isTimerRunning) {
        clearInterval(timerInterval);
        timerInterval = null;
        isTimerRunning = false;
        render();
        return;
      }

      if (secondsLeft <= 0) {
        secondsLeft = initialSeconds;
      }

      isTimerRunning = true;
      render();

      timerInterval = setInterval(() => {
        if (!document.body.contains(containerEl)) {
          clearInterval(timerInterval);
          timerInterval = null;
          isTimerRunning = false;
          return;
        }
        const sec = document.getElementById("sec-kitaba");
        if (sec && !sec.classList.contains("active")) return;

        secondsLeft--;
        const tEl = document.getElementById("y-timer-btn");
        if (tEl) {
          tEl.textContent = "⏸️ " + formatTime(secondsLeft);
          if (secondsLeft <= 300) tEl.classList.add("danger");
        }
        if (secondsLeft <= 0) {
          clearInterval(timerInterval);
          timerInterval = null;
          isTimerRunning = false;
          render();
        }
      }, 1000);
    }

    async function evaluateWritingWithAI() {
      const w1 = countArabicWords(texts.p1);
      const w2 = countArabicWords(texts.p2);
      const limits = strategy.wordLimits;

      computedExamScore = computeFallbackWritingScore(texts, limits, strategy.maxScore);
      persist(true);

      if (!isAdmin || typeof window.askAI !== "function") {
        render();
        return;
      }

      if (w1 === 0 && w2 === 0) {
        aiEvaluation = "Avval 1-qism yoki 2-qism maydoniga arab tilida matn yozing.";
        aiIsError = true;
        render();
        return;
      }

      isGrading = true;
      aiIsError = false;
      aiEvaluation = `AI (${strategyLabel}) yozma ishlaringizni tekshirmoqda...`;
      render();

      const p1 = exam.part1 || {};
      const p2 = exam.part2 || {};

      const promptLines = [
        strategy.aiRolePrompt,
        `Talabaning quyidagi yozma ishlarini tekshir va o‘zbek tilida batafsil tahlil ber:`,
        ``,
        `--- 1-QISM (Me'yor: ${limits.part1Min}–${limits.part1Max} so‘z | Talaba yozgan: ${w1} so‘z) ---`,
        `Topshiriq sharti: ${p1.situation || ""}`,
        `Majburiy bandlar: ${(p1.bullets || []).join(" | ")}`,
        `Talaba matni:\n${texts.p1 || "(Yozilmagan)"}`,
        ``,
        `--- 2-QISM (Me'yor: ${limits.part2Min}–${limits.part2Max} so‘z | Talaba yozgan: ${w2} so‘z) ---`,
        `Topshiriq sharti: ${p2.situation || "(Berilmagan)"}`,
        `Tayanch savollar: ${(p2.bullets || []).join(" | ")}`,
        `Talaba matni:\n${texts.p2 || "(Yozilmagan)"}`,
        ``,
        `Baholashni quyidagi formatda ber:`,
        `1. Umumiy daraja va ${strategy.maxScore} ballik shkalada necha ball olgani.`,
        `2. 4 ta mezon bo‘yicha tahlil: (a) Topshiriqning bajarilishi va so‘zlar soni, (b) Mantiqiy bog‘liqlik, (c) Lug‘at boyligi va uslub, (d) Grammatik/E’rob va imlo aniqligi.`,
        `3. Xatolar tahlili va barcha harakatlari (tashkil) bilan to‘g‘rilangan mukammal nusxa.`
      ];

      try {
        aiEvaluation = await window.askAI(promptLines.join("\n"));
        aiIsError = false;
        persist(true);
      } catch (err) {
        aiEvaluation = "Xato: " + (err && err.message ? err.message : String(err));
        aiIsError = true;
      } finally {
        isGrading = false;
        render();
      }
    }

    function render() {
      const limits = strategy.wordLimits;
      const w1 = countArabicWords(texts.p1);
      const w2 = countArabicWords(texts.p2);

      const p1InRange = isWordCountOk(1, w1);
      const p2InRange = isWordCountOk(2, w2);

      const partData = activePart === 1 ? exam.part1 : exam.part2;
      const currentText = activePart === 1 ? texts.p1 : texts.p2;
      const currentWords = activePart === 1 ? w1 : w2;
      const minW = activePart === 1 ? limits.part1Min : limits.part2Min;
      const maxW = activePart === 1 ? limits.part1Max : limits.part2Max;
      const isOkRange = activePart === 1 ? p1InRange : p2InRange;
      const phrases = activePart === 1 ? CONFIG.usefulPhrases.part1 : CONFIG.usefulPhrases.part2;

      const editorCardHtml = !partData
        ? `<div class="y-card">Bu dars uchun ${activePart}-qism topshirig‘i hali qo‘shilmagan.</div>`
        : `
          <div class="y-card">
            <div class="y-instruction">${formatText(partData.instruction, showTashkil)}</div>

            <div class="y-prompt-box">
              <div class="y-prompt-situation" style="font-size:${fontSize}rem">${formatText(partData.situation, showTashkil)}</div>
              <ul class="y-prompt-bullets" style="font-size:${fontSize * 0.95}rem">
                ${(partData.bullets || []).map(b => `<li>${formatText(b, showTashkil)}</li>`).join("")}
              </ul>
            </div>

            <div class="y-editor-header">
              <span class="y-editor-label">Javobingizni arab tilida yozing:</span>
              <span class="y-counter-badge ${isOkRange ? "in-range" : ""}" id="y-word-counter" dir="ltr">
                So‘zlar soni: ${currentWords} / ${minW}–${maxW} so‘z
              </span>
            </div>

            <textarea
              id="y-editor-ta"
              class="y-textarea"
              dir="rtl"
              lang="ar"
              style="font-size:${fontSize}rem"
              placeholder="Arab tilida yozing (${minW}–${maxW} so‘z)"
            >${currentText}</textarea>

            ${isAdmin ? `
              <div class="y-helpers-row">
                <button type="button" class="y-helper-btn" id="y-toggle-phrases">${CONFIG.labels.showPhrasesBtn}</button>
                ${partData.modelAnswer ? `
                  <button type="button" class="y-helper-btn" id="y-toggle-model">
                    ${showModel ? CONFIG.labels.hideModelBtn : CONFIG.labels.showModelBtn}
                  </button>
                ` : ""}
              </div>

              <div class="y-helper-box ${showPhrases ? "open" : ""}">
                <div style="font-size:0.82rem;color:#475569;direction:ltr;text-align:left;margin-bottom:6px;">
                  Kerakli iborani bossangiz, matningizga qo‘shiladi:
                </div>
                ${phrases.map(ph => `<span class="y-phrase-chip" data-phrase="${ph}">${formatText(ph, showTashkil)}</span>`).join("")}
              </div>

              ${partData.modelAnswer ? `
                <div class="y-helper-box model ${showModel ? "open" : ""}" style="font-size:${fontSize * 0.95}rem">
                  <b>النَّمُوذَجُ (Namuna matni):</b><br/>
                  <div style="white-space:pre-wrap;margin-top:6px;">${formatText(partData.modelAnswer, showTashkil)}</div>
                </div>
              ` : ""}
            ` : ""}
          </div>
        `;

      containerEl.innerHTML = `
        <div class="yozish-wrap">
          <div class="y-topbar">
            <div class="y-exam-title">${formatText(exam.title, showTashkil)}</div>
            <div class="y-controls">
              <span class="sys-pill">${strategyLabel} • ${strategy.maxScore} ball</span>
              <button type="button" class="y-tool-btn ${showTashkil ? "active" : ""}" id="y-toggle-tashkil">
                ${showTashkil ? CONFIG.labels.tashkilOn : CONFIG.labels.tashkilOff}
              </button>
              <button type="button" class="y-tool-btn" id="y-font-dec">A-</button>
              <button type="button" class="y-tool-btn" id="y-font-inc">A+</button>
              ${isAdmin ? `
                <button type="button" class="y-timer ${isTimerRunning ? "running" : ""} ${secondsLeft <= 300 ? "danger" : ""}" id="y-timer-btn">
                  ${isTimerRunning ? "⏸️ " + formatTime(secondsLeft) : CONFIG.labels.timerStart + " (" + formatTime(secondsLeft) + ")"}
                </button>
              ` : ""}
            </div>
          </div>

          ${computedExamScore !== null ? `
            <div style="display:none;">Natija: ${computedExamScore} / ${strategy.maxScore} ball</div>
          ` : ""}

          <div class="y-part-tabs">
            <button type="button" class="y-part-tab ${activePart === 1 ? "active" : ""}" data-part="1">
              <span>${strategy.part1Label} <span dir="ltr">(${limits.part1Min}–${limits.part1Max} so‘z)</span></span>
              <span class="y-word-pill ${p1InRange ? "ok" : ""}">${w1} so‘z</span>
            </button>
            <button type="button" class="y-part-tab ${activePart === 2 ? "active" : ""}" data-part="2">
              <span>${strategy.part2Label} <span dir="ltr">(${limits.part2Min}–${limits.part2Max} so‘z)</span></span>
              <span class="y-word-pill ${p2InRange ? "ok" : ""}">${w2} so‘z</span>
            </button>
          </div>

          ${editorCardHtml}

          <div class="y-bottom-bar" style="${isAdmin ? "" : "display:none;"}">
            <div class="y-submit-row">
              <button type="button" class="y-btn-grade" id="y-grade-btn" ${isGrading ? "disabled" : ""}>
                ${isGrading ? "Tekshirilmoqda..." : `🤖 AI Ekspert bilan baholash (${strategy.maxScore} ball)`}
              </button>
              <button type="button" class="y-btn-reset" id="y-reset-btn">${CONFIG.labels.resetBtn}</button>
            </div>
            ${(aiEvaluation && isAdmin) ? `<div class="y-ai-result ${aiIsError ? "error" : ""}">${aiEvaluation}</div>` : ""}
          </div>
        </div>
      `;

      document.getElementById("y-toggle-tashkil").onclick = () => { showTashkil = !showTashkil; render(); };
      document.getElementById("y-font-dec").onclick = () => { fontSize = Math.max(0.95, Math.round((fontSize - 0.1) * 100) / 100); render(); };
      document.getElementById("y-font-inc").onclick = () => { fontSize = Math.min(1.85, Math.round((fontSize + 0.1) * 100) / 100); render(); };
      const timerBtn = document.getElementById("y-timer-btn");
      if (timerBtn) timerBtn.onclick = toggleTimer;

      containerEl.querySelectorAll(".y-part-tab").forEach(btn => {
        btn.onclick = () => { activePart = Number(btn.dataset.part); render(); };
      });

      const ta = document.getElementById("y-editor-ta");
      const counterEl = document.getElementById("y-word-counter");
      if (ta && counterEl) {
        ta.oninput = () => {
          if (activePart === 1) texts.p1 = ta.value;
          else texts.p2 = ta.value;
          persist(false);

          const cnt = countArabicWords(ta.value);
          const ok = isWordCountOk(activePart, cnt);
          counterEl.textContent = `So‘zlar soni: ${cnt} / ${minW}–${maxW} so‘z`;
          counterEl.classList.toggle("in-range", ok);

          const activePill = containerEl.querySelector(`.y-part-tab[data-part="${activePart}"] .y-word-pill`);
          if (activePill) {
            activePill.textContent = `${cnt} so‘z`;
            activePill.classList.toggle("ok", ok);
          }
        };
      }

      const phBtn = document.getElementById("y-toggle-phrases");
      if (phBtn) phBtn.onclick = () => { showPhrases = !showPhrases; render(); };

      const modBtn = document.getElementById("y-toggle-model");
      if (modBtn) modBtn.onclick = () => { showModel = !showModel; render(); };

      containerEl.querySelectorAll(".y-phrase-chip").forEach(chip => {
        chip.onclick = () => {
          const ph = formatText(chip.dataset.phrase, showTashkil);
          const cur = (activePart === 1 ? texts.p1 : texts.p2).trim();
          const next = cur ? cur + "\n" + ph + " " : ph + " ";
          if (activePart === 1) texts.p1 = next;
          else texts.p2 = next;
          persist(false);
          render();
        };
      });

      const gradeBtn = document.getElementById("y-grade-btn");
      if (gradeBtn) gradeBtn.onclick = evaluateWritingWithAI;

      const resetBtn = document.getElementById("y-reset-btn");
      if (resetBtn) {
        resetBtn.onclick = () => {
          texts = { p1: "", p2: "" };
          aiEvaluation = "";
          computedExamScore = null;
          aiIsError = false;
          persist(false);
          render();
        };
      }
    }

    render();
  };
})();
