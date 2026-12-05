(function () {
  const STRATEGIES = {
    cefr: {
      name: "Milliy CEFR strategiyasi",
      examDurationMinutes: 60,
      maxScore: 75,
      thresholds: [
        { minPercent: 86, level: "C1 (Yuqori daraja)" },
        { minPercent: 65, level: "B2 (Mustaqil foydalanuvchi)" },
        { minPercent: 45, level: "B1 (O‘rta daraja)" },
        { minPercent: 25, level: "A2 (Boshlang‘ichdan yuqori)" },
        { minPercent: 0,  level: "A1 (Boshlang‘ich)" }
      ]
    },
    attanal: {
      name: "Attanal al-Arobiy strategiyasi",
      examDurationMinutes: 50,
      maxScore: 100,
      thresholds: [
        { minPercent: 85, level: "مُتَقَدِّمٌ جِدًّا (C1 — Oliy daraja)" },
        { minPercent: 70, level: "مُتَقَدِّمٌ (B2 — Yuqori o‘rta)" },
        { minPercent: 55, level: "مُتَوَسِّطٌ (B1 — O‘rta daraja)" },
        { minPercent: 40, level: "أَسَاسِيٌّ (A2 — Boshlang‘ichdan yuqori)" },
        { minPercent: 0,  level: "مُبْتَدِئٌ (A1 — Boshlang‘ich)" }
      ]
    },
    darajaviy: {
      name: "Darajaviy test",
      examDurationMinutes: 40,
      maxScore: 100,
      thresholds: [
        { minPercent: 85, level: "A'lo natija" },
        { minPercent: 70, level: "Yaxshi natija" },
        { minPercent: 50, level: "Qoniqarli natija" },
        { minPercent: 0,  level: "Qayta mashq qiling" }
      ]
    }
  };

  const CONFIG = {
    defaultFontSizeRem: 1.25,
    showTashkilByDefault: true,
    labels: {
      tashkilOn: "Harakatlar: Yoniq",
      tashkilOff: "Harakatlar: O‘chiq",
      finishBtn: "Imtihonni yakunlash va tekshirish",
      resetBtn: "Qayta topshirish",
      selectPlaceholder: "-- Javobni tanlang --",
      tfOptions: [
        { val: "T", label: "صَحِيحٌ (To‘g‘ri)" },
        { val: "F", label: "خَطَأٌ (Noto‘g‘ri)" },
        { val: "NI", label: "لَا مَعْلُومَاتَ (Berilmagan)" }
      ]
    }
  };

  const STORAGE_KEY = "oqish_dual_results_v2";
  let timerInterval = null;

  function stripTashkil(text) {
    return (text || "").replace(/[\u064B-\u065F\u0670]/g, "");
  }

  function formatText(text, showTashkil) {
    return showTashkil ? (text || "") : stripTashkil(text || "");
  }

  function formatTime(sec) {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return String(m).padStart(2, "0") + ":" + String(s).padStart(2, "0");
  }

  function loadSavedResults() {
    try { return JSON.parse(localStorage.getItem(STORAGE_KEY)) || {}; }
    catch { return {}; }
  }

  function saveExamResult(lessonKey, payload) {
    const all = loadSavedResults();
    all[lessonKey] = payload;
    localStorage.setItem(STORAGE_KEY, JSON.stringify(all));
  }

  function findReadingData(sysMode, bookName, lessonName) {
    const root = window.OQISH_LESSONS || {};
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
        if (lKey && lessons[lKey] && lessons[lKey].parts) return lessons[lKey];
      }
    }
    return null;
  }

  function collectAllQuestions(parts) {
    const list = [];
    (parts || []).forEach((part, pIdx) => {
      (part.questions || []).forEach(q => {
        list.push({ partIndex: pIdx, partType: part.type, ...q });
      });
    });
    return list;
  }

  function formatAnswerLabel(q, showTashkil) {
    const raw = String(q.answer);
    if (q.qType === "tfni") {
      const found = CONFIG.labels.tfOptions.find(o => o.val === raw);
      if (found) return formatText(found.label, showTashkil);
    }
    return formatText(raw, showTashkil);
  }

  window.renderOqish = function (containerEl, bookName, lessonName, opts) {
    if (timerInterval) { clearInterval(timerInterval); timerInterval = null; }

    const sysMode = (opts && opts.system === "attanal")
      ? "attanal"
      : (opts && opts.system === "darajaviy" ? "darajaviy" : "cefr");
    const strategy = STRATEGIES[sysMode];
    const strategyLabel = (sysMode === "darajaviy" && opts && opts.level)
      ? `${strategy.name} (${opts.level})`
      : strategy.name;
    const exam = findReadingData(sysMode, bookName, lessonName);

    if (!exam || !exam.parts || !exam.parts.length) {
      containerEl.innerHTML = `<div class="o-card"><b>${bookName}</b> — <b>${lessonName}</b> uchun <b>${strategyLabel}</b> o‘qib tushunish testi hali qo‘shilmagan.</div>`;
      return;
    }

    const lessonKey = `${sysMode}__${bookName.trim().toLowerCase()}__${lessonName.trim().toLowerCase()}`;
    const allQuestions = collectAllQuestions(exam.parts);

    let activePartIdx = 0;
    let showTashkil = CONFIG.showTashkilByDefault;
    let fontSize = CONFIG.defaultFontSizeRem;
    let userAnswers = {};
    let isSubmitted = false;
    let secondsLeft = (exam.durationMinutes || strategy.examDurationMinutes) * 60;

    const saved = loadSavedResults()[lessonKey];
    if (saved && saved.answers) {
      userAnswers = saved.answers;
      isSubmitted = true;
    }

    function startTimer() {
      if (isSubmitted || secondsLeft <= 0) return;
      timerInterval = setInterval(() => {
        if (!document.body.contains(containerEl)) {
          clearInterval(timerInterval);
          timerInterval = null;
          return;
        }
        // Boshqa bo'limga o'tilganda taymer vaqtincha to'xtab turadi
        const sec = document.getElementById("sec-tarjima");
        if (sec && !sec.classList.contains("active")) return;

        secondsLeft--;
        const tEl = document.getElementById("o-timer-el");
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
      if (isSubmitted) return;
      if (!isAuto) {
        const unanswered = allQuestions.filter(q => userAnswers[q.num] === undefined || userAnswers[q.num] === "").length;
        if (unanswered > 0 && !confirm(`Hali ${unanswered} ta savolga javob berilmadi. Imtihonni yakunlaysizmi?`)) return;
      }
      if (timerInterval) { clearInterval(timerInterval); timerInterval = null; }
      isSubmitted = true;
      saveExamResult(lessonKey, { answers: userAnswers, date: Date.now() });
      render();
    }

    function resetExam() {
      if (!confirm("Barcha javoblarni tozalab, imtihonni qaytadan boshlaysizmi?")) return;
      const all = loadSavedResults();
      delete all[lessonKey];
      localStorage.setItem(STORAGE_KEY, JSON.stringify(all));
      userAnswers = {};
      isSubmitted = false;
      activePartIdx = 0;
      secondsLeft = (exam.durationMinutes || strategy.examDurationMinutes) * 60;
      render();
      startTimer();
    }

    function calculateGrade() {
      let correctCount = 0;
      allQuestions.forEach(q => {
        if (String(userAnswers[q.num]) === String(q.answer)) correctCount++;
      });
      const totalQ = allQuestions.length || 1;
      const percent = Math.round((correctCount / totalQ) * 100);
      const scaledScore = Math.round((correctCount / totalQ) * strategy.maxScore * 10) / 10;
      const found = strategy.thresholds.find(t => percent >= t.minPercent);
      const level = found ? found.level : "A1";
      return { correctCount, totalQ, percent, scaledScore, level };
    }

    function renderGapPassage(rawText) {
      const formatted = formatText(rawText, showTashkil);
      return formatted.replace(/\[(\d+)\]/g, (_, numStr) => {
        const num = Number(numStr);
        const chosen = userAnswers[num];
        const display = chosen ? formatText(chosen, showTashkil) : `(${num})`;
        return `<span class="o-inline-gap ${chosen ? "filled" : ""}">${display}</span>`;
      });
    }

    function getQuestionStatusClass(q) {
      if (!isSubmitted) return "";
      return String(userAnswers[q.num]) === String(q.answer) ? "correct" : "wrong";
    }

    function renderExplanation(q) {
      if (!isSubmitted) return "";
      const isOk = String(userAnswers[q.num]) === String(q.answer);
      if (isOk && !q.explanation) return "";
      return `
        <div class="o-explain">
          ${!isOk ? `<div>❌ To‘g‘ri javob: <b>${formatAnswerLabel(q, showTashkil)}</b></div>` : ""}
          ${q.explanation ? `<div>💡 ${q.explanation}</div>` : ""}
        </div>
      `;
    }

    function renderSelectQuestion(q, optionsHtml) {
      const statusCls = getQuestionStatusClass(q);
      return `
        <div class="o-q-item ${statusCls}" id="o-q-${q.num}">
          <div class="o-q-title"><span class="o-q-num">${q.num}</span> ${formatText(q.text || "", showTashkil)}</div>
          <select class="o-select" data-qnum="${q.num}" ${isSubmitted ? "disabled" : ""}>
            <option value="">${CONFIG.labels.selectPlaceholder}</option>
            ${optionsHtml}
          </select>
          ${renderExplanation(q)}
        </div>
      `;
    }

    function renderMcqQuestion(q) {
      const letters = ["A", "B", "C", "D"];
      const statusCls = getQuestionStatusClass(q);
      return `
        <div class="o-q-item ${statusCls}" id="o-q-${q.num}">
          <div class="o-q-title"><span class="o-q-num">${q.num}</span> ${formatText(q.text, showTashkil)}</div>
          <div class="o-options">
            ${(q.options || []).map((opt, idx) => {
              const letter = letters[idx];
              const checked = userAnswers[q.num] === letter ? "checked" : "";
              const disabled = isSubmitted ? "disabled" : "";
              return `
                <label class="o-opt-label">
                  <input type="radio" name="o-mcq-${q.num}" value="${letter}" ${checked} ${disabled}>
                  <span><b>${letter})</b> ${formatText(opt, showTashkil)}</span>
                </label>
              `;
            }).join("")}
          </div>
          ${renderExplanation(q)}
        </div>
      `;
    }

    function renderTfniQuestion(q) {
      const statusCls = getQuestionStatusClass(q);
      return `
        <div class="o-q-item ${statusCls}" id="o-q-${q.num}">
          <div class="o-q-title"><span class="o-q-num">${q.num}</span> ${formatText(q.text, showTashkil)}</div>
          <div class="o-tfni-group">
            ${CONFIG.labels.tfOptions.map(opt => {
              const sel = userAnswers[q.num] === opt.val ? "selected" : "";
              return `
                <button type="button" class="o-tfni-btn ${sel}" data-qnum="${q.num}" data-val="${opt.val}" ${isSubmitted ? "disabled" : ""}>
                  ${formatText(opt.label, showTashkil)}
                </button>
              `;
            }).join("")}
          </div>
          ${renderExplanation(q)}
        </div>
      `;
    }

    function renderPartWorkspace(part) {
      if (part.type === "cloze") {
        const bankOpts = (part.wordBank || []).map(w => `<option value="${w}">${formatText(w, showTashkil)}</option>`).join("");
        return `
          <div class="o-workspace">
            <div class="o-card o-sticky-passage">
              <div class="o-instruction">${formatText(part.instruction, showTashkil)}</div>
              ${part.passageTitle ? `<div class="o-passage-title">${formatText(part.passageTitle, showTashkil)}</div>` : ""}
              <div class="o-passage-text" style="font-size:${fontSize}rem">${renderGapPassage(part.passage)}</div>
            </div>
            <div class="o-card">${part.questions.map(q => renderSelectQuestion(q, bankOpts)).join("")}</div>
          </div>
        `;
      }

      if (part.type === "matching_texts") {
        const textOpts = (part.texts || []).map(t => `<option value="${t.letter}">${t.letter}</option>`).join("");
        return `
          <div class="o-workspace">
            <div class="o-card o-sticky-passage">
              <div class="o-instruction">${formatText(part.instruction, showTashkil)}</div>
              <div class="o-mini-texts">
                ${(part.texts || []).map(t => `
                  <div class="o-mini-box">
                    <span class="o-mini-letter">${t.letter}</span>
                    <div class="o-mini-body" style="font-size:${fontSize * 0.9}rem">${formatText(t.text, showTashkil)}</div>
                  </div>
                `).join("")}
              </div>
            </div>
            <div class="o-card">${part.questions.map(q => renderSelectQuestion(q, textOpts)).join("")}</div>
          </div>
        `;
      }

      if (part.type === "matching_headings") {
        const headingOpts = (part.headings || []).map(h => `<option value="${h.letter}">${h.letter} — ${formatText(h.text, showTashkil)}</option>`).join("");
        return `
          <div class="o-workspace single-col">
            <div class="o-card">
              <div class="o-instruction">${formatText(part.instruction, showTashkil)}</div>
              <div class="o-headings-bank">
                ${(part.headings || []).map(h => `<div class="o-heading-opt"><b>${h.letter})</b> ${formatText(h.text, showTashkil)}</div>`).join("")}
              </div>
              ${part.questions.map(q => {
                const statusCls = getQuestionStatusClass(q);
                return `
                  <div class="o-para-block o-q-item ${statusCls}" id="o-q-${q.num}">
                    <div class="o-para-header">
                      <span class="o-q-num">${q.num}-abzas</span>
                      <select class="o-select" style="max-width:360px" data-qnum="${q.num}" ${isSubmitted ? "disabled" : ""}>
                        <option value="">${CONFIG.labels.selectPlaceholder}</option>${headingOpts}
                      </select>
                    </div>
                    <div class="o-passage-text" style="font-size:${fontSize}rem">${formatText(q.paragraph, showTashkil)}</div>
                    ${renderExplanation(q)}
                  </div>
                `;
              }).join("")}
            </div>
          </div>
        `;
      }

      const summaryBankOpts = (part.summaryBank || []).map(w => `<option value="${w}">${formatText(w, showTashkil)}</option>`).join("");
      return `
        <div class="o-workspace">
          <div class="o-card o-sticky-passage">
            <div class="o-instruction">${formatText(part.instruction, showTashkil)}</div>
            ${part.passageTitle ? `<div class="o-passage-title">${formatText(part.passageTitle, showTashkil)}</div>` : ""}
            <div class="o-passage-text" style="font-size:${fontSize}rem">${formatText(part.passage, showTashkil)}</div>
          </div>
          <div class="o-card">
            ${part.summaryPassage ? `
              <div class="o-instruction">Xulosa matnini to‘ldiring:</div>
              <div class="o-passage-text" style="font-size:${fontSize * 0.92}rem;margin-bottom:14px;background:#f8fafc;padding:10px;border-radius:8px;">
                ${renderGapPassage(part.summaryPassage)}
              </div>
            ` : ""}
            ${part.questions.map(q => {
              if (q.qType === "tfni") return renderTfniQuestion(q);
              if (q.qType === "gap") return renderSelectQuestion(q, summaryBankOpts);
              return renderMcqQuestion(q);
            }).join("")}
          </div>
        </div>
      `;
    }

    function render() {
      const currentPart = exam.parts[activePartIdx];
      const grade = isSubmitted ? calculateGrade() : null;

      const tabsHtml = exam.parts.map((p, idx) => {
        const qList = p.questions || [];
        const doneCount = qList.filter(q => userAnswers[q.num] !== undefined && userAnswers[q.num] !== "").length;
        return `
          <button type="button" class="o-part-tab ${idx === activePartIdx ? "active" : ""}" data-pidx="${idx}">
            <span>${p.title}</span>
            <span class="o-part-count">${doneCount}/${qList.length}</span>
          </button>
        `;
      }).join("");

      const navDotsHtml = allQuestions.map(q => {
        let cls = "";
        if (isSubmitted) cls = String(userAnswers[q.num]) === String(q.answer) ? "res-ok" : "res-bad";
        else if (userAnswers[q.num] !== undefined && userAnswers[q.num] !== "") cls = "answered";
        return `<button type="button" class="o-nav-dot ${cls}" data-jump-part="${q.partIndex}" data-jump-num="${q.num}">${q.num}</button>`;
      }).join("");

      containerEl.innerHTML = `
        <div class="oqish-wrap">
          <div class="o-topbar">
            <div class="o-exam-title">${formatText(exam.title, showTashkil)}</div>
            <div class="o-controls">
              <span class="sys-pill">${strategyLabel} • ${strategy.maxScore} ball</span>
              <button type="button" class="o-tool-btn ${showTashkil ? "active" : ""}" id="o-toggle-tashkil">
                ${showTashkil ? CONFIG.labels.tashkilOn : CONFIG.labels.tashkilOff}
              </button>
              <button type="button" class="o-tool-btn" id="o-font-dec">A-</button>
              <button type="button" class="o-tool-btn" id="o-font-inc">A+</button>
              ${!isSubmitted && secondsLeft > 0 ? `<div class="o-timer" id="o-timer-el">⏱️ ${formatTime(secondsLeft)}</div>` : ""}
            </div>
          </div>

          ${isSubmitted ? `
            <div class="o-result-card">
              <div>
                <div class="o-result-score">Natija: ${grade.correctCount} / ${grade.totalQ} to‘g‘ri (${grade.scaledScore} / ${strategy.maxScore} ball • ${grade.percent}%)</div>
                <div style="font-size:0.9rem;color:#334155;margin-top:4px;">Barcha xato savollar ostida to‘g‘ri javob va izohlar ko‘rsatildi.</div>
              </div>
              <div class="o-cefr-badge">${grade.level}</div>
            </div>
          ` : ""}

          <div class="o-part-tabs">${tabsHtml}</div>
          ${renderPartWorkspace(currentPart)}

          <div class="o-bottom-bar">
            <div style="font-size:0.85rem;font-weight:700;color:#475569;">Savollar xaritasi (1–${allQuestions.length}):</div>
            <div class="o-nav-grid">${navDotsHtml}</div>
            <div class="o-submit-row">
              ${!isSubmitted
                ? `<button type="button" class="o-btn-finish" id="o-finish-btn">${CONFIG.labels.finishBtn} (${strategy.maxScore} ball)</button>`
                : `<button type="button" class="o-btn-reset" id="o-reset-btn">${CONFIG.labels.resetBtn}</button>`
              }
            </div>
          </div>
        </div>
      `;

      document.getElementById("o-toggle-tashkil").onclick = () => { showTashkil = !showTashkil; render(); };
      document.getElementById("o-font-dec").onclick = () => { fontSize = Math.max(0.95, Math.round((fontSize - 0.1) * 100) / 100); render(); };
      document.getElementById("o-font-inc").onclick = () => { fontSize = Math.min(1.85, Math.round((fontSize + 0.1) * 100) / 100); render(); };

      containerEl.querySelectorAll(".o-part-tab").forEach(btn => {
        btn.onclick = () => { activePartIdx = Number(btn.dataset.pidx); render(); };
      });

      containerEl.querySelectorAll(".o-select").forEach(sel => {
        const qnum = Number(sel.dataset.qnum);
        if (userAnswers[qnum] !== undefined) sel.value = userAnswers[qnum];
        sel.onchange = () => { userAnswers[qnum] = sel.value; render(); };
      });

      containerEl.querySelectorAll("input[type='radio']").forEach(rad => {
        rad.onchange = () => {
          const qnum = Number(rad.name.replace("o-mcq-", ""));
          userAnswers[qnum] = rad.value;
          render();
        };
      });

      containerEl.querySelectorAll(".o-tfni-btn").forEach(btn => {
        btn.onclick = () => {
          const qnum = Number(btn.dataset.qnum);
          userAnswers[qnum] = btn.dataset.val;
          render();
        };
      });

      containerEl.querySelectorAll(".o-nav-dot").forEach(dot => {
        dot.onclick = () => {
          const pIdx = Number(dot.dataset.jumpPart);
          const qNum = Number(dot.dataset.jumpNum);
          if (activePartIdx !== pIdx) { activePartIdx = pIdx; render(); }
          setTimeout(() => {
            const target = document.getElementById("o-q-" + qNum);
            if (target) target.scrollIntoView({ behavior: "smooth", block: "center" });
          }, 50);
        };
      });

      const finBtn = document.getElementById("o-finish-btn");
      if (finBtn) finBtn.onclick = () => submitExam(false);

      const rstBtn = document.getElementById("o-reset-btn");
      if (rstBtn) rstBtn.onclick = resetExam;
    }

    render();
    startTimer();
  };
})();
