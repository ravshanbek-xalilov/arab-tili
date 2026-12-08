(function () {
  const CONFIG = {
    examDurationMinutes: 30,
    maxScore: 100,
    defaultFontSizeRem: 1.24,
    showTashkilByDefault: true,

    attanalLevels: [
      { minPercent: 85, level: "مُتَقَدِّمٌ جِدًّا (C1 — Oliy daraja)" },
      { minPercent: 70, level: "مُتَقَدِّمٌ (B2 — Yuqori o‘rta)" },
      { minPercent: 55, level: "مُتَوَسِّطٌ (B1 — O‘rta daraja)" },
      { minPercent: 40, level: "أَسَاسِيٌّ (A2 — Boshlang‘ichdan yuqori)" },
      { minPercent: 0,  level: "مُبْتَدِئٌ (A1 — Boshlang‘ich)" }
    ],

    darajaviyLevels: [
      { minPercent: 85, level: "Daraja C2" },
      { minPercent: 72, level: "Daraja C1" },
      { minPercent: 58, level: "Daraja B2" },
      { minPercent: 44, level: "Daraja B1" },
      { minPercent: 28, level: "Daraja A2" },
      { minPercent: 0,  level: "Daraja A1" }
    ],

    labels: {
      tashkilOn: "Harakatlar: Yoniq",
      tashkilOff: "Harakatlar: O‘chiq",
      finishBtn: "Grammatika testini yakunlash (100 ball)",
      resetBtn: "Qayta ishlash",
      selectPlaceholder: "-- Mos shaklni tanlang --",
      aiTabLabel: "🤖 AI E’rob va Sarf tahlili"
    }
  };

  const STORAGE_PREFIX = "grammatika_results_v2_";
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
      return !!(att && att.sectionKey === "grammatika");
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

  function formatTime(sec) {
    const s = Math.max(0, sec);
    const m = Math.floor(s / 60);
    const rem = s % 60;
    return String(m).padStart(2, "0") + ":" + String(rem).padStart(2, "0");
  }

  function getGradeLevel(percent, sysMode) {
    const list = sysMode === "darajaviy" ? CONFIG.darajaviyLevels : CONFIG.attanalLevels;
    const found = list.find(t => percent >= t.minPercent);
    return found ? found.level : "A1";
  }

  function loadAllResults() {
    try { return JSON.parse(localStorage.getItem(getUserStorageKey())) || {}; }
    catch { return {}; }
  }

  function saveAllResults(obj) {
    if (isAdminUser()) return;
    localStorage.setItem(getUserStorageKey(), JSON.stringify(obj));
  }

  function findGrammarData(sysMode, bookName, lessonName) {
    const root = window.GRAMMATIKA_LESSONS || {};
    const pools = [root[sysMode], root.darajaviy, root.attanal, root.cefr, root];
    const targetBook = (bookName || "").trim().toLowerCase();
    const targetLesson = (lessonName || "").trim().toLowerCase();

    for (let i = 0; i < pools.length; i++) {
      const p = pools[i];
      if (!p || typeof p !== "object") continue;
      const bKey = Object.keys(p).find(k => k.trim().toLowerCase() === targetBook);
      if (bKey && p[bKey]) {
        const lessons = p[bKey];
        const lKey = Object.keys(lessons).find(k => k.trim().toLowerCase() === targetLesson);
        if (lKey && lessons[lKey] && lessons[lKey].parts) return lessons[lKey];
      }
    }

    if (sysMode === "darajaviy") {
      const fallbackBookKey = Object.keys(root).find(
        k => k !== "cefr" && k !== "attanal" && k !== "darajaviy" && root[k] && typeof root[k] === "object"
      );
      if (fallbackBookKey) {
        const lessons = root[fallbackBookKey];
        const firstLessonKey = Object.keys(lessons)[0];
        if (firstLessonKey && lessons[firstLessonKey] && lessons[firstLessonKey].parts) {
          return lessons[firstLessonKey];
        }
      }
    }

    return null;
  }

  function collectQuestions(parts) {
    const list = [];
    (parts || []).forEach((p, pIdx) => {
      (p.questions || []).forEach(q => {
        list.push({ partIndex: pIdx, partType: p.type, ...q });
      });
    });
    return list;
  }

  function renderErrorSentence(rawSentence, showTashkil) {
    const formatted = formatText(rawSentence, showTashkil);
    return formatted.replace(/\{([A-D]):([^}]+)\}/g, (_, letter, word) => {
      return `<span class="gr-err-word">${word}<span class="gr-err-tag">(${letter})</span></span>`;
    });
  }

  function extractErrorWord(rawSentence, letter) {
    const m = (rawSentence || "").match(new RegExp("\\{" + letter + ":([^}]+)\\}"));
    return m ? m[1] : "";
  }

  window.renderGrammatika = function (containerEl, bookName, lessonName, opts) {
    if (timerInterval) {
      clearInterval(timerInterval);
      timerInterval = null;
    }

    const sysMode = (opts && opts.system) || "attanal";
    const exam = findGrammarData(sysMode, bookName, lessonName);
    const isAdmin = isAdminUser();

    if (!exam || !exam.parts || !exam.parts.length) {
      containerEl.innerHTML = `<div class="gr-card"><b>${bookName}</b> — <b>${lessonName}</b> uchun grammatika topshiriqlari hali qo‘shilmagan.</div>`;
      return;
    }

    const lessonKey = `${sysMode}__${bookName.trim().toLowerCase()}__${lessonName.trim().toLowerCase()}`;
    const allQuestions = collectQuestions(exam.parts);
    const allSaved = loadAllResults();
    let saved = allSaved[lessonKey];

    if (!isAdmin && saved && saved.submitted && hasActiveExamAttempt()) {
      delete allSaved[lessonKey];
      saveAllResults(allSaved);
      saved = null;
    }

    let activeTab = 0;
    let showTashkil = localStorage.getItem("arab_admin_harakat_enabled") !== "0";
    let fontSize = CONFIG.defaultFontSizeRem;
    let userAnswers = (saved && saved.answers) ? saved.answers : {};
    let isSubmitted = isAdmin ? false : Boolean(saved && saved.submitted && !hasActiveExamAttempt());
    let secondsLeft = (exam.durationMinutes || CONFIG.examDurationMinutes) * 60;

    let aiInputText = localStorage.getItem("gram_ai_text::" + lessonKey) || "";
    let aiResultText = "";
    let aiIsErr = false;
    let aiLoading = false;

    function persistProgress(submittedFlag) {
      if (isAdmin) return;
      const all = loadAllResults();
      all[lessonKey] = {
        answers: userAnswers,
        submitted: !!submittedFlag,
        date: Date.now()
      };
      saveAllResults(all);
    }

    function startTimer() {
      if (isAdmin || isSubmitted || secondsLeft <= 0) return;
      timerInterval = setInterval(() => {
        if (!document.body.contains(containerEl)) {
          clearInterval(timerInterval);
          timerInterval = null;
          return;
        }
        const sec = document.getElementById("sec-grammatika");
        if (sec && !sec.classList.contains("active")) return;

        secondsLeft--;
        const tEl = document.getElementById("gr-timer-el");
        if (tEl) {
          tEl.textContent = "⏱️ " + formatTime(Math.max(0, secondsLeft));
          if (secondsLeft <= 300) tEl.classList.add("danger");
        }
        if (secondsLeft <= 0) {
          clearInterval(timerInterval);
          timerInterval = null;
          submitExam(true);
        }
      }, 1000);
    }

    function submitExam(isAuto) {
      if (isAdmin || isSubmitted) return;
      if (!isAuto && !hasActiveExamAttempt()) {
        const unanswered = allQuestions.filter(q => !userAnswers[q.num]).length;
        if (unanswered > 0 && !confirm(`Hali ${unanswered} ta savolga javob berilmadi. Yakunlaysizmi?`)) {
          return;
        }
      }
      if (timerInterval) {
        clearInterval(timerInterval);
        timerInterval = null;
      }
      isSubmitted = true;
      persistProgress(true);
      render();
    }

    function resetExam() {
      const all = loadAllResults();
      delete all[lessonKey];
      saveAllResults(all);
      userAnswers = {};
      isSubmitted = false;
      activeTab = 0;
      secondsLeft = (exam.durationMinutes || CONFIG.examDurationMinutes) * 60;
      render();
      startTimer();
    }

    function calculateGrade() {
      let correct = 0;
      allQuestions.forEach(q => {
        if (String(userAnswers[q.num]) === String(q.answer)) correct++;
      });
      const total = allQuestions.length || 1;
      const percent = Math.round((correct / total) * 100);
      const score = Math.round((correct / total) * CONFIG.maxScore * 10) / 10;
      return { correct, total, percent, score, level: getGradeLevel(percent, sysMode) };
    }

    function renderExplanation(q, partType) {
      const ansCode = String(q.answer || "");
      let ansDisplay = formatText(ansCode, showTashkil);
      const letters = ["A", "B", "C", "D"];
      if (partType === "mcq" && Array.isArray(q.options)) {
        const idx = letters.indexOf(ansCode);
        if (idx !== -1 && q.options[idx]) {
          ansDisplay = `${ansCode}) ${formatText(q.options[idx], showTashkil)}`;
        }
      } else if (partType === "error_id") {
        const w = extractErrorWord(q.text, ansCode);
        if (w) ansDisplay = `${ansCode}) ${formatText(w, showTashkil)}`;
      }

      if (isAdmin) {
        return `
          <div class="gr-explain" style="background:#f0fdf4;border-color:#86efac;color:#166534;">
            <div>✅ To‘g‘ri javob: <b>${ansDisplay}</b></div>
            ${q.explanation ? `<div>📘 Qoida izohi: ${q.explanation}</div>` : ""}
          </div>
        `;
      }

      if (!isSubmitted) return "";
      const isOk = String(userAnswers[q.num]) === ansCode;
      if (isOk && !q.explanation) return "";

      return `
        <div class="gr-explain">
          ${!isOk ? `<div>❌ To‘g‘ri javob: <b>${ansDisplay}</b></div>` : ""}
          ${q.explanation ? `<div>📘 Qoida izohi: ${q.explanation}</div>` : ""}
        </div>
      `;
    }

    function renderPartContent(part) {
      const letters = ["A", "B", "C", "D"];
      const locked = isAdmin || isSubmitted;

      if (part.type === "mcq" || part.type === "error_id") {
        return `
          <div class="gr-card">
            <div class="gr-instruction">${formatText(part.instruction, showTashkil)}</div>
            ${part.ruleSummary ? `<div class="gr-rule-box"><b>📌 القَاعِدَةُ (Qisqa qoida):</b><br/>${formatText(part.ruleSummary, showTashkil)}</div>` : ""}

            ${part.questions.map(q => {
              const ansCode = String(q.answer || "");
              const currentVal = isAdmin ? ansCode : userAnswers[q.num];
              const statusCls = isAdmin
                ? "correct"
                : (isSubmitted ? (String(userAnswers[q.num]) === ansCode ? "correct" : "wrong") : "");
              const sentenceHtml = part.type === "error_id"
                ? renderErrorSentence(q.text, showTashkil)
                : formatText(q.text, showTashkil);

              return `
                <div class="gr-q-item ${statusCls}">
                  <div class="gr-q-title" style="font-size:${fontSize}rem">
                    <span class="gr-q-num">${q.num}</span> ${sentenceHtml}
                  </div>
                  <div class="gr-options">
                    ${(q.options || []).map((opt, idx) => {
                      const letter = letters[idx];
                      const isRight = isAdmin && ansCode === letter;
                      const checked = isAdmin ? isRight : (currentVal === letter);
                      const rowStyle = isRight ? ' style="background:#dcfce7;border-color:#16a34a;color:#166534;font-weight:700;"' : "";
                      let optLabelHtml = `<b>${letter})</b> ${formatText(opt, showTashkil)}`;
                      if (part.type === "error_id" && String(opt).trim() === letter) {
                        const errWord = extractErrorWord(q.text, letter);
                        optLabelHtml = errWord
                          ? `<b>${letter})</b> ${formatText(errWord, showTashkil)}`
                          : `<b>${letter}</b>`;
                      }
                      return `
                        <label class="gr-opt-label" style="font-size:${fontSize * 0.92}rem"${rowStyle}>
                          <input type="radio" name="gr-q-${q.num}" value="${letter}" ${checked ? "checked" : ""} ${locked ? "disabled" : ""}>
                          <span>${optLabelHtml}</span>
                        </label>
                      `;
                    }).join("")}
                  </div>
                  ${renderExplanation(q, part.type)}
                </div>
              `;
            }).join("")}
          </div>
        `;
      }

      return `
        <div class="gr-card">
          <div class="gr-instruction">${formatText(part.instruction, showTashkil)}</div>
          ${part.questions.map(q => {
            const ansCode = String(q.answer || "");
            const matchedWord = (part.wordBank || []).find(w =>
              w === ansCode || stripTashkil(w) === stripTashkil(ansCode)
            ) || ansCode;
            const selVal = isAdmin ? matchedWord : (userAnswers[q.num] || "");
            const statusCls = isAdmin
              ? "correct"
              : (isSubmitted ? (String(userAnswers[q.num]) === ansCode ? "correct" : "wrong") : "");
            const bankOpts = (part.wordBank || []).map(w => {
              const isSel = (selVal === w || stripTashkil(selVal) === stripTashkil(w));
              return `<option value="${w}" ${isSel ? "selected" : ""}>${formatText(w, showTashkil)}</option>`;
            }).join("");

            return `
              <div class="gr-q-item ${statusCls}">
                <div class="gr-q-title" style="font-size:${fontSize}rem">
                  <span class="gr-q-num">${q.num}</span> ${formatText(q.text, showTashkil)}
                </div>
                <select class="gr-select" data-qnum="${q.num}" ${locked ? "disabled" : ""}
                  style="${isAdmin ? "background:#dcfce7;border-color:#16a34a;color:#166534;font-weight:700;" : ""}">
                  <option value="">${CONFIG.labels.selectPlaceholder}</option>
                  ${bankOpts}
                </select>
                ${renderExplanation(q, part.type)}
              </div>
            `;
          }).join("")}
        </div>
      `;
    }

    function renderAiWorkshop() {
      return `
        <div class="gr-card">
          <div class="gr-instruction">اُكْتُبْ جُمْلَةً أَوْ نَصًّا عَرَبِيًّا لِتَحْلِيلِهِ نَحْوِيًّا (الإِعْرَابُ) وَ صَرْفِيًّا:</div>
          <textarea
            id="gr-ai-input"
            class="gr-ai-textarea"
            style="font-size:${fontSize}rem"
            placeholder="E’rob va sarf tahlili qilinadigan arabcha gapni kiriting..."
          >${aiInputText}</textarea>
          <button type="button" class="gr-btn-finish" id="gr-run-ai-btn" ${aiLoading ? "disabled" : ""}>
            ${aiLoading ? "AI tahlil qilmoqda..." : "AI bilan E’rob va Sarf tahlili"}
          </button>
          ${aiResultText ? `<div class="gr-ai-out ${aiIsErr ? "error" : ""}">${aiResultText}</div>` : ""}
        </div>
      `;
    }

    async function runAiGrammarAnalysis() {
      const val = (aiInputText || "").trim();
      if (!val) {
        aiResultText = "Avval tahlil qilinadigan arabcha gapni kiriting.";
        aiIsErr = true;
        render();
        return;
      }
      if (typeof window.askAI !== "function") {
        aiResultText = "Xato: AI moduli ulanmagan.";
        aiIsErr = true;
        render();
        return;
      }

      aiLoading = true;
      aiIsErr = false;
      aiResultText = "AI nahviy (e’rob) va sarfiy tahlil tayyorlamoqda...";
      render();

      const prompt = [
        "Quyidagi arabcha gapni Attanal al-Arobiy grammatika mutaxassisi sifatida o‘zbek tilida batafsil tahlil qil:",
        "1. Gapdagi barcha so‘zlarga to‘liq harakat (tashkil) qo‘y.",
        "2. Har bir so‘zning Nahviy tahlilini (الإِعْرَابُ — mubtado, xabar, fe’l, foil, maf’ul, izofa, harfi jar va h.k.) tushuntir.",
        "3. Asosiy fe’l va ismlarning Sarfiy tahlilini (o‘zak harflari, bobi, zamoni, birlik-ko‘pligi) ko‘rsat.",
        "",
        val
      ].join("\n");

      try {
        aiResultText = await window.askAI(prompt);
        aiIsErr = false;
      } catch (err) {
        aiResultText = "Xato: " + (err && err.message ? err.message : String(err));
        aiIsErr = true;
      } finally {
        aiLoading = false;
        render();
      }
    }

    function render() {
      const grade = !isAdmin && isSubmitted ? calculateGrade() : null;
      const showAiTab = isAdmin;
      const resultPrefix = sysMode === "darajaviy" ? "Darajaviy Natija" : "Attanal Natija";

      const tabsHtml = exam.parts.map((p, idx) => {
        const qList = p.questions || [];
        const done = isAdmin ? qList.length : qList.filter(q => !!userAnswers[q.num]).length;
        return `
          <button type="button" class="gr-part-tab ${activeTab === idx ? "active" : ""}" data-tab-idx="${idx}">
            <span>${p.title}</span>
            <span class="gr-part-count">${done}/${qList.length}</span>
          </button>
        `;
      }).join("") + (showAiTab ? `
        <button type="button" class="gr-part-tab ${activeTab === "ai" ? "active" : ""}" data-tab-idx="ai">
          <span>${CONFIG.labels.aiTabLabel}</span>
        </button>
      ` : "");

      const mainBody = (activeTab === "ai" && showAiTab)
        ? renderAiWorkshop()
        : renderPartContent(exam.parts[activeTab] || exam.parts[0]);

      containerEl.innerHTML = `
        <div class="grammatika-wrap">
          <div class="gr-topbar">
            <div class="gr-exam-title">${formatText(exam.title, showTashkil)}</div>
            <div class="gr-controls">
              <button type="button" class="gr-tool-btn ${showTashkil ? "active" : ""}" id="gr-toggle-tashkil">
                ${showTashkil ? CONFIG.labels.tashkilOn : CONFIG.labels.tashkilOff}
              </button>
              <button type="button" class="gr-tool-btn" id="gr-font-dec">A-</button>
              <button type="button" class="gr-tool-btn" id="gr-font-inc">A+</button>
              ${!isAdmin && !isSubmitted && secondsLeft > 0 ? `<div class="gr-timer" id="gr-timer-el">⏱️ ${formatTime(secondsLeft)}</div>` : ""}
            </div>
          </div>

          ${!isAdmin && isSubmitted ? `
            <div class="gr-result-card">
              <div>
                <div class="gr-result-score">${resultPrefix}: ${grade.correct} / ${grade.total} to‘g‘ri (${grade.score} / ${CONFIG.maxScore} ball • ${grade.percent}%)</div>
                <div style="font-size:0.9rem;color:#334155;margin-top:4px;">Barcha savollar ostida grammatik qoida izohlari ko‘rsatildi.</div>
              </div>
              <div class="gr-level-badge">${grade.level}</div>
            </div>
          ` : ""}

          <div class="gr-part-tabs">${tabsHtml}</div>

          ${mainBody}

          ${!isAdmin && activeTab !== "ai" ? `
            <div class="gr-bottom-bar">
              <div class="gr-submit-row">
                ${!isSubmitted
                  ? `<button type="button" class="gr-btn-finish" id="gr-finish-btn">${CONFIG.labels.finishBtn}</button>`
                  : `<button type="button" class="gr-btn-reset" id="gr-reset-btn">${CONFIG.labels.resetBtn}</button>`
                }
              </div>
            </div>
          ` : ""}
        </div>
      `;

      document.getElementById("gr-toggle-tashkil").onclick = () => {
        showTashkil = !showTashkil;
        render();
      };

      document.getElementById("gr-font-dec").onclick = () => {
        fontSize = Math.max(0.95, Math.round((fontSize - 0.1) * 100) / 100);
        render();
      };

      document.getElementById("gr-font-inc").onclick = () => {
        fontSize = Math.min(1.85, Math.round((fontSize + 0.1) * 100) / 100);
        render();
      };

      containerEl.querySelectorAll(".gr-part-tab").forEach(btn => {
        btn.onclick = () => {
          const val = btn.dataset.tabIdx;
          activeTab = val === "ai" ? "ai" : Number(val);
          render();
        };
      });

      if (!isAdmin) {
        containerEl.querySelectorAll("input[type='radio']").forEach(rad => {
          rad.onchange = () => {
            const qnum = Number(rad.name.replace("gr-q-", ""));
            userAnswers[qnum] = rad.value;
            persistProgress(false);
            render();
          };
        });

        containerEl.querySelectorAll(".gr-select").forEach(sel => {
          const qnum = Number(sel.dataset.qnum);
          if (userAnswers[qnum]) sel.value = userAnswers[qnum];
          sel.onchange = () => {
            userAnswers[qnum] = sel.value;
            persistProgress(false);
            render();
          };
        });
      }

      const aiTa = document.getElementById("gr-ai-input");
      if (aiTa) {
        aiTa.oninput = () => {
          aiInputText = aiTa.value;
          localStorage.setItem("gram_ai_text::" + lessonKey, aiInputText);
        };
      }

      const runAiBtn = document.getElementById("gr-run-ai-btn");
      if (runAiBtn) runAiBtn.onclick = runAiGrammarAnalysis;

      const finBtn = document.getElementById("gr-finish-btn");
      if (finBtn) finBtn.onclick = () => submitExam(false);

      const rstBtn = document.getElementById("gr-reset-btn");
      if (rstBtn) rstBtn.onclick = resetExam;
    }

    render();
    startTimer();
  };
})();
