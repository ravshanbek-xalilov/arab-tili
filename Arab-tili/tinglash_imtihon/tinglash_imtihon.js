(function () {
  const STRATEGIES = {
    cefr: {
      name: "Milliy CEFR strategiyasi",
      examDurationMinutes: 35,
      maxScore: 75,
      audioPlaysLimit: 1,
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
      examDurationMinutes: 35,
      maxScore: 100,
      audioPlaysLimit: 2,
      thresholds: [
        { minPercent: 85, level: "مُتَقَدِّمٌ جِدًّا (C1 — Oliy daraja)" },
        { minPercent: 70, level: "مُتَقَدِّمٌ (B2 — Yuqori o‘rta)" },
        { minPercent: 55, level: "مُتَوَسِّطٌ (B1 — O‘rta daraja)" },
        { minPercent: 40, level: "أَسَاسِيٌّ (A2 — Boshlang‘ichdan yuqori)" },
        { minPercent: 0,  level: "مُبْتَدِئٌ (A1 — Boshlang‘ich)" }
      ]
    }
  };

  const TF_OPTIONS = [
    { val: "T", label: "صَحِيحٌ (To‘g‘ri)" },
    { val: "F", label: "خَطَأٌ (Noto‘g‘ri)" },
    { val: "NI", label: "لَا مَعْلُومَاتَ (Berilmagan)" }
  ];

  const STORAGE_PREFIX = "exam_tinglash_results_v3_";
  const DB_NAME = "exam_tinglash_audio_db";
  const STORE_NAME = "audios";
  let currentAudioUrl = null;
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
      return !!(att && att.sectionKey === "tinglash");
    } catch (e) {
      return false;
    }
  }

  function openAudioDB() {
    return new Promise((resolve, reject) => {
      const req = indexedDB.open(DB_NAME, 1);
      req.onupgradeneeded = () => req.result.createObjectStore(STORE_NAME);
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
  }

  async function saveAudioBlob(key, blob) {
    const db = await openAudioDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, "readwrite");
      tx.objectStore(STORE_NAME).put(blob, key);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  }

  async function loadAudioBlob(key) {
    const db = await openAudioDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, "readonly");
      const req = tx.objectStore(STORE_NAME).get(key);
      req.onsuccess = () => resolve(req.result || null);
      req.onerror = () => reject(req.error);
    });
  }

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

  function loadAllResults() {
    try { return JSON.parse(localStorage.getItem(getUserStorageKey())) || {}; }
    catch { return {}; }
  }

  function saveAllResults(obj) {
    localStorage.setItem(getUserStorageKey(), JSON.stringify(obj));
  }

  function findListeningExam(sysMode, bookName, lessonName) {
    const root = window.EXAM_TINGLASH_LESSONS || {};
    const sysObj = root[sysMode] || {};
    const tBook = (bookName || "").trim().toLowerCase();
    const tLesson = (lessonName || "").trim().toLowerCase();

    let bKey = Object.keys(sysObj).find(k => k.trim().toLowerCase() === tBook);
    let container = sysObj;

    if (!bKey) {
      bKey = Object.keys(root).find(k => k.trim().toLowerCase() === tBook);
      container = root;
    }
    if (!bKey) return null;

    const lObj = container[bKey] || {};
    const lKey = Object.keys(lObj).find(k => k.trim().toLowerCase() === tLesson);
    return lKey ? lObj[lKey] : null;
  }

  function collectQuestions(parts) {
    const list = [];
    (parts || []).forEach((p, pIdx) => {
      (p.questions || []).forEach(q => list.push({ partIndex: pIdx, ...q }));
    });
    return list;
  }

  function formatAnswerLabel(q, showTashkil) {
    const raw = String(q.answer);
    if (q.qType === "tfni") {
      const found = TF_OPTIONS.find(o => o.val === raw);
      if (found) return formatText(found.label, showTashkil);
    }
    const letters = ["A", "B", "C", "D", "E", "F"];
    const idx = letters.indexOf(raw);
    if (idx !== -1 && Array.isArray(q.options) && q.options[idx]) {
      return `${raw}) ${formatText(q.options[idx], showTashkil)}`;
    }
    return formatText(raw, showTashkil);
  }

  window.renderExamTinglash = function (containerEl, bookName, lessonName, opts) {
    if (timerInterval) {
      clearInterval(timerInterval);
      timerInterval = null;
    }

    const sysMode = (opts && opts.system === "attanal") ? "attanal" : "cefr";
    const strategy = STRATEGIES[sysMode];
    const exam = findListeningExam(sysMode, bookName, lessonName);
    const isAdmin = isAdminUser();

    if (!exam || !exam.parts || !exam.parts.length) {
      containerEl.innerHTML = `<div class="et-card"><b>${bookName}</b> — <b>${lessonName}</b> uchun <b>${strategy.name}</b> tinglash testi hali qo‘shilmagan.</div>`;
      return;
    }

    const storageKey = `${sysMode}__${bookName.trim().toLowerCase()}__${lessonName.trim().toLowerCase()}`;
    const allQuestions = collectQuestions(exam.parts);
    const allSaved = loadAllResults();
    let saved = allSaved[storageKey];

    if (!isAdmin && saved && saved.submitted && hasActiveExamAttempt()) {
      delete allSaved[storageKey];
      saveAllResults(allSaved);
      saved = null;
    }

    let activePart = 0;
    let showTashkil = localStorage.getItem("arab_admin_harakat_enabled") !== "0";
    let fontSize = 1.2;
    let userAnswers = (saved && saved.answers) ? saved.answers : {};
    let isSubmitted = isAdmin ? false : Boolean(saved && saved.submitted && !hasActiveExamAttempt());
    let showTranscript = isAdmin ? true : false;
    let secondsLeft = (exam.durationMinutes || strategy.examDurationMinutes) * 60;

    function persistProgress(submittedFlag) {
      if (isAdmin) return;
      const all = loadAllResults();
      all[storageKey] = {
        answers: userAnswers,
        submitted: !!submittedFlag,
        date: Date.now()
      };
      saveAllResults(all);
    }

    containerEl.innerHTML = `
      <div class="et-wrap">
        <div id="et-topbar-slot"></div>
        <div id="et-result-slot"></div>
        <div id="et-tabs-slot"></div>
        <div class="et-card">
          <div id="et-instruction-slot"></div>
          <div class="t-audio-box">
            <div class="t-audio-upload-row">
              <label class="t-upload-label" style="${isAdmin ? "" : "display:none;"}">
                <span id="et-upload-text">🎧 1-qism audiosini yuklash (.mp3)</span>
                <input type="file" id="et-audio-file" accept="audio/*" style="display:none">
              </label>
              <span class="t-upload-status" id="et-audio-status">Standart: ${strategy.audioPlaysLimit} marta tinglash</span>
            </div>
            <audio id="et-audio-el" controls></audio>
          </div>
          <div id="et-body-slot"></div>
        </div>
        <div id="et-bottom-slot"></div>
      </div>
    `;

    function startTimer() {
      if (isAdmin || isSubmitted || secondsLeft <= 0) return;
      timerInterval = setInterval(() => {
        if (!document.body.contains(containerEl)) {
          clearInterval(timerInterval);
          timerInterval = null;
          return;
        }
        const sec = document.getElementById("sec-tinglash");
        if (sec && !sec.classList.contains("active")) return;

        secondsLeft--;
        const tEl = document.getElementById("et-timer-el");
        if (tEl) {
          tEl.textContent = "⏱️ " + formatTime(Math.max(0, secondsLeft));
          if (secondsLeft <= 180) tEl.classList.add("danger");
        }
        if (secondsLeft <= 0) {
          clearInterval(timerInterval);
          timerInterval = null;
          isSubmitted = true;
          persistProgress(true);
          renderDynamic();
        }
      }, 1000);
    }

    function calculateGrade() {
      let correct = 0;
      allQuestions.forEach(q => {
        if (String(userAnswers[q.num]) === String(q.answer)) correct++;
      });
      const total = allQuestions.length || 1;
      const percent = Math.round((correct / total) * 100);
      const scaled = Math.round((correct / total) * strategy.maxScore * 10) / 10;
      const lvlObj = strategy.thresholds.find(t => percent >= t.minPercent);
      return { correct, total, percent, scaled, level: lvlObj ? lvlObj.level : "A1" };
    }

    async function loadPartAudio(partIdx) {
      const fileInp = document.getElementById("et-audio-file");
      const audioEl = document.getElementById("et-audio-el");
      const statusEl = document.getElementById("et-audio-status");
      const uploadTextEl = document.getElementById("et-upload-text");
      if (!audioEl) return;

      if (uploadTextEl) {
        uploadTextEl.textContent = `🎧 ${partIdx + 1}-qism audiosini yuklash (.mp3)`;
      }

      audioEl.pause();
      if (fileInp) fileInp.value = "";

      if (currentAudioUrl) {
        URL.revokeObjectURL(currentAudioUrl);
        currentAudioUrl = null;
      }

      const partData = exam.parts[partIdx];
      if (partData && partData.audioUrl) {
        audioEl.src = partData.audioUrl;
        statusEl.textContent = `Audio tayyor ✓ (Maksimal: ${strategy.audioPlaysLimit} marta tinglash)`;
      } else {
        const audioKey = `${storageKey}_part_${partIdx}`;
        let blob = null;
        try {
          blob = await loadAudioBlob(audioKey);
        } catch (e) {}
        if (activePart !== partIdx) return;

        if (blob) {
          currentAudioUrl = URL.createObjectURL(blob);
          audioEl.src = currentAudioUrl;
          statusEl.textContent = `Audio tayyor ✓ (Maksimal: ${strategy.audioPlaysLimit} marta tinglash)`;
        } else {
          audioEl.removeAttribute("src");
          audioEl.load();
          statusEl.textContent = isAdmin
            ? `Audio tanlanmagan (Standart: ${strategy.audioPlaysLimit} marta tinglash)`
            : `Audio fayli biriktirilmagan (Standart: ${strategy.audioPlaysLimit} marta tinglash)`;
        }
      }

      if (fileInp && isAdmin) {
        fileInp.onchange = async e => {
          const f = e.target.files[0];
          if (!f) return;
          if (currentAudioUrl) URL.revokeObjectURL(currentAudioUrl);
          currentAudioUrl = URL.createObjectURL(f);
          audioEl.src = currentAudioUrl;
          statusEl.textContent = `${f.name} (saqlandi ✓)`;
          try {
            await saveAudioBlob(`${storageKey}_part_${partIdx}`, f);
          } catch (err) {}
        };
      }
    }

    function renderGapSummary(rawText) {
      const formatted = formatText(rawText, showTashkil);
      return formatted.replace(/\[(\d+)\]/g, (_, numStr) => {
        const num = Number(numStr);
        const qObj = allQuestions.find(item => Number(item.num) === num);
        const chosen = isAdmin ? (qObj ? qObj.answer : "") : userAnswers[num];
        const display = chosen ? formatText(String(chosen), showTashkil) : `(${num})`;
        return `<span class="et-inline-gap ${chosen ? "filled" : ""}">${display}</span>`;
      });
    }

    function renderDynamic() {
      const part = exam.parts[activePart];
      const grade = isSubmitted ? calculateGrade() : null;
      const letters = ["A", "B", "C", "D", "E", "F"];
      const locked = isAdmin || isSubmitted;

      const topbarSlot = document.getElementById("et-topbar-slot");
      if (topbarSlot) {
        topbarSlot.innerHTML = `
          <div class="et-topbar">
            <div class="et-exam-title">${formatText(exam.title, showTashkil)}</div>
            <div class="et-controls">
              <span class="sys-pill">${strategy.name} • ${strategy.maxScore} ball</span>
              <button type="button" class="et-tool-btn ${showTashkil ? "active" : ""}" id="et-tashkil">
                ${showTashkil ? "Harakatlar: Yoniq" : "Harakatlar: O‘chiq"}
              </button>
              <button type="button" class="et-tool-btn" id="et-fdec">A-</button>
              <button type="button" class="et-tool-btn" id="et-finc">A+</button>
              ${!isAdmin && !isSubmitted && secondsLeft > 0 ? `<div class="et-timer ${secondsLeft <= 180 ? "danger" : ""}" id="et-timer-el">⏱️ ${formatTime(secondsLeft)}</div>` : ""}
            </div>
          </div>
        `;
      }

      const resultSlot = document.getElementById("et-result-slot");
      if (resultSlot) {
        resultSlot.innerHTML = (!isAdmin && isSubmitted) ? `
          <div class="et-result-card">
            <div>
              <div class="et-result-score">Natija: ${grade.correct} / ${grade.total} to‘g‘ri (${grade.scaled} / ${strategy.maxScore} ball • ${grade.percent}%)</div>
              <div style="font-size:0.9rem;color:#334155;margin-top:4px;">Barcha savollar ostida to‘g‘ri javob va izohlar ochildi.</div>
            </div>
            <div class="et-cefr-badge">${grade.level}</div>
          </div>
        ` : "";
      }

      const tabsSlot = document.getElementById("et-tabs-slot");
      if (tabsSlot) {
        tabsSlot.innerHTML = `
          <div class="et-part-tabs">
            ${exam.parts.map((p, idx) => {
              const qList = p.questions || [];
              const done = isAdmin ? qList.length : qList.filter(q => !!userAnswers[q.num]).length;
              return `
                <button type="button" class="et-part-tab ${idx === activePart ? "active" : ""}" data-pidx="${idx}">
                  <span>${p.title}</span>
                  <span class="et-part-count">${done}/${qList.length}</span>
                </button>
              `;
            }).join("")}
          </div>
        `;
      }

      const instrSlot = document.getElementById("et-instruction-slot");
      if (instrSlot) {
        instrSlot.innerHTML = `<div class="et-instruction">${formatText(part.instruction, showTashkil)}</div>`;
      }

      const matchingBankHtml = (part.type === "matching" && part.optionsBank) ? `
        <div class="et-headings-bank">
          ${part.optionsBank.map(opt => `
            <div class="et-heading-opt"><b>${opt.letter})</b>${formatText(opt.text, showTashkil)}</div>
          `).join("")}
        </div>
      ` : "";

      const summaryBoxHtml = (part.type === "gap_fill" && part.summaryPassage) ? `
        <div class="et-passage-text" style="font-size:${fontSize * 0.96}rem;margin-bottom:14px;background:#f8fafc;padding:12px;border-radius:8px;border:1px solid #e2e8f0;">
          ${renderGapSummary(part.summaryPassage)}
        </div>
      ` : "";

      const questionsHtml = (part.questions || []).map(q => {
        const ansCode = String(q.answer || "");
        const currentVal = isAdmin ? ansCode : userAnswers[q.num];
        const isOk = isAdmin || (isSubmitted && String(userAnswers[q.num]) === ansCode);
        const isBad = !isAdmin && isSubmitted && String(userAnswers[q.num]) !== ansCode;
        const cls = isOk ? "correct" : (isBad ? "wrong" : "");

        let inputHtml = "";
        if (part.type === "matching") {
          const opts = (part.optionsBank || []).map(o => {
            const isSel = String(currentVal) === String(o.letter);
            return `<option value="${o.letter}" ${isSel ? "selected" : ""}>${o.letter} — ${formatText(o.text, showTashkil)}</option>`;
          }).join("");
          inputHtml = `
            <select class="et-select" data-qnum="${q.num}" ${locked ? "disabled" : ""}
              style="${isAdmin ? "border-color:#16a34a;background:#f0fdf4;font-weight:700;" : ""}">
              <option value="">-- Mos variantni tanlang --</option>
              ${opts}
            </select>
          `;
        } else if (part.type === "gap_fill") {
          const matchedWord = (part.wordBank || []).find(w =>
            w === ansCode || stripTashkil(w) === stripTashkil(ansCode)
          ) || ansCode;
          const selVal = isAdmin ? matchedWord : (currentVal || "");
          const opts = (part.wordBank || []).map(w => {
            const isSel = (selVal === w || stripTashkil(selVal) === stripTashkil(w));
            return `<option value="${w}" ${isSel ? "selected" : ""}>${formatText(w, showTashkil)}</option>`;
          }).join("");
          inputHtml = `
            <select class="et-select" data-qnum="${q.num}" ${locked ? "disabled" : ""}
              style="${isAdmin ? "border-color:#16a34a;background:#f0fdf4;font-weight:700;" : ""}">
              <option value="">-- So‘zni tanlang --</option>
              ${opts}
            </select>
          `;
        } else if (q.qType === "tfni") {
          inputHtml = `
            <div class="et-tfni-group">
              ${TF_OPTIONS.map(opt => {
                const isRightOpt = isAdmin && ansCode === opt.val;
                const selCls = (currentVal === opt.val || isRightOpt) ? "selected" : "";
                const rightStyle = isRightOpt ? ' style="background:#dcfce7;border-color:#16a34a;color:#166534;font-weight:800;"' : "";
                return `
                  <button type="button" class="et-tfni-btn ${selCls}" data-qnum="${q.num}" data-val="${opt.val}" ${locked ? "disabled" : ""}${rightStyle}>
                    ${formatText(opt.label, showTashkil)}
                  </button>
                `;
              }).join("")}
            </div>
          `;
        } else {
          inputHtml = `
            <div class="et-options">
              ${(q.options || []).map((opt, i) => {
                const l = letters[i];
                const isRightChoice = isAdmin && ansCode === l;
                const chk = isAdmin ? isRightChoice : (currentVal === l);
                const rowStyle = isRightChoice ? ' style="background:#dcfce7;border-color:#16a34a;color:#166534;font-weight:700;"' : "";
                return `
                  <label class="et-opt-label"${rowStyle}>
                    <input type="radio" name="et-q-${q.num}" value="${l}" ${chk ? "checked" : ""} ${locked ? "disabled" : ""}>
                    <span><b>${l})</b>${formatText(opt, showTashkil)}</span>
                  </label>
                `;
              }).join("")}
            </div>
          `;
        }

        let explainHtml = "";
        if (isAdmin) {
          explainHtml = `
            <div class="et-explain" style="background:#f0fdf4;border-color:#86efac;color:#166534;">
              <div>✅ To‘g‘ri javob: <b>${formatAnswerLabel(q, showTashkil)}</b></div>
              ${q.explanation ? `<div>💡 ${q.explanation}</div>` : ""}
            </div>
          `;
        } else if (isSubmitted && (isBad || q.explanation)) {
          explainHtml = `
            <div class="et-explain">
              ${isBad ? `<div>❌ To‘g‘ri javob: <b>${formatAnswerLabel(q, showTashkil)}</b></div>` : ""}
              ${q.explanation ? `<div>💡 ${q.explanation}</div>` : ""}
            </div>
          `;
        }

        return `
          <div class="et-q-item ${cls}">
            <div class="et-q-title" style="font-size:${fontSize}rem">
              <span class="et-q-num">${q.num}</span> ${formatText(q.text, showTashkil)}
            </div>
            ${inputHtml}
            ${explainHtml}
          </div>
        `;
      }).join("");

      const bodySlot = document.getElementById("et-body-slot");
      if (bodySlot) {
        bodySlot.innerHTML = `
          ${(part.transcript && isAdmin) ? `
            <div style="margin-bottom:12px;">
              <button type="button" class="et-tool-btn" id="et-toggle-transcript">
                ${showTranscript ? "📜 Audio matnini (Transcript) yashirish" : "📜 Audio matnini (Transcript) ko‘rish"}
              </button>
              ${showTranscript ? `
                <div class="et-passage-text" style="font-size:${fontSize * 0.95}rem;margin-top:8px;padding:12px;background:#f8fafc;border-radius:8px;border:1px solid #e2e8f0;white-space:pre-wrap;">
                  ${formatText(part.transcript, showTashkil)}
                </div>
              ` : ""}
            </div>
          ` : ""}
          ${matchingBankHtml}
          ${summaryBoxHtml}
          ${questionsHtml}
        `;
      }

      const bottomSlot = document.getElementById("et-bottom-slot");
      if (bottomSlot) {
        bottomSlot.innerHTML = !isAdmin ? `
          <div class="et-bottom-bar">
            <div class="et-submit-row">
              ${!isSubmitted
                ? `<button type="button" class="et-btn-finish" id="et-finish-btn">Tinglash testini yakunlash (${strategy.maxScore} ball)</button>`
                : `<button type="button" class="et-btn-reset" id="et-reset-btn">Qayta topshirish</button>`
              }
            </div>
          </div>
        ` : "";
      }

      document.getElementById("et-tashkil").onclick = () => { showTashkil = !showTashkil; renderDynamic(); };
      document.getElementById("et-fdec").onclick = () => { fontSize = Math.max(0.95, Math.round((fontSize - 0.1) * 100) / 100); renderDynamic(); };
      document.getElementById("et-finc").onclick = () => { fontSize = Math.min(1.85, Math.round((fontSize + 0.1) * 100) / 100); renderDynamic(); };

      const trBtn = document.getElementById("et-toggle-transcript");
      if (trBtn) trBtn.onclick = () => { showTranscript = !showTranscript; renderDynamic(); };

      containerEl.querySelectorAll(".et-part-tab").forEach(btn => {
        btn.onclick = () => {
          const nextPart = Number(btn.dataset.pidx);
          if (nextPart === activePart) return;
          activePart = nextPart;
          showTranscript = isAdmin ? true : false;
          renderDynamic();
          loadPartAudio(activePart);
        };
      });

      if (!isAdmin) {
        containerEl.querySelectorAll("input[type='radio']").forEach(rad => {
          rad.onchange = () => {
            const num = Number(rad.name.replace("et-q-", ""));
            userAnswers[num] = rad.value;
            persistProgress(false);
            renderDynamic();
          };
        });

        containerEl.querySelectorAll(".et-tfni-btn").forEach(btn => {
          btn.onclick = () => {
            const num = Number(btn.dataset.qnum);
            userAnswers[num] = btn.dataset.val;
            persistProgress(false);
            renderDynamic();
          };
        });

        containerEl.querySelectorAll(".et-select").forEach(sel => {
          const num = Number(sel.dataset.qnum);
          if (userAnswers[num]) sel.value = userAnswers[num];
          sel.onchange = () => {
            userAnswers[num] = sel.value;
            persistProgress(false);
            renderDynamic();
          };
        });
      }

      const finBtn = document.getElementById("et-finish-btn");
      if (finBtn) {
        finBtn.onclick = () => {
          if (!hasActiveExamAttempt()) {
            const unanswered = allQuestions.filter(q => !userAnswers[q.num]).length;
            if (unanswered > 0 && !confirm(`Hali ${unanswered} ta savolga javob berilmadi. Yakunlaysizmi?`)) return;
          }
          if (timerInterval) { clearInterval(timerInterval); timerInterval = null; }
          isSubmitted = true;
          persistProgress(true);
          renderDynamic();
        };
      }

      const rstBtn = document.getElementById("et-reset-btn");
      if (rstBtn) {
        rstBtn.onclick = () => {
          const all = loadAllResults();
          delete all[storageKey];
          saveAllResults(all);
          userAnswers = {};
          isSubmitted = false;
          secondsLeft = (exam.durationMinutes || strategy.examDurationMinutes) * 60;
          renderDynamic();
          startTimer();
        };
      }
    }

    renderDynamic();
    loadPartAudio(activePart);
    startTimer();
  };
})();
