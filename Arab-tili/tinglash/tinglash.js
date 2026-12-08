(function () {
  const CONFIG = {
    scoring: {
      vocabTotalPoints: 10,
      vocabQuizWeight: 0.5,
      vocabMatchWeight: 0.5,
      exerciseMaxPoints: 20,
      roundDecimals: 1
    },
    exam: {
      matchChunkSize: 5
    },
    audio: {
      skipSeconds: 5,
      speeds: [0.75, 1, 1.25],
      defaultSpeed: 1
    },
    labels: {
      vocabTab: "Lug‘at",
      exerciseTabSuffix: "-mashq",
      totalScorePrefix: "Umumiy natija:",
      clearScoresBtn: "Ballarni tozalash",
      startExamBtn: "Sinovni boshlash",
      checkBtn: "Tekshirish",
      resetBtn: "Qayta ishlash",
      retryBtn: "Qayta topshirish",
      backToListBtn: "Ro‘yxatga qaytish",
      audioUploadBtn: "Audio yuklash (.mp3)",
      audioEmptyStatus: "Audio tanlanmagan",
      audioStudentEmptyStatus: "Audio fayli biriktirilmagan",
      audioSavedStatus: "Audio tayyor ✓",
      dictationPlaceholder: "Eshitgan matningizni arab tilida yozing",
      correctAnswerLabel: "To‘g‘ri javob:",
      dictationHintLabel: "To‘g‘ri yozilishi:"
    }
  };

  const STORAGE_PREFIX = "tinglash_scores_v3_";
  const DB_NAME = "tinglash_audio_db";
  const STORE_NAME = "audios";
  let currentAudioUrl = null;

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

  function roundScore(num) {
    const factor = Math.pow(10, CONFIG.scoring.roundDecimals);
    return Math.round(num * factor) / factor;
  }

  function getExMaxPoints(ex) {
    return typeof ex.maxPoints === "number" ? ex.maxPoints : CONFIG.scoring.exerciseMaxPoints;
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

  function loadAllScores() {
    try { return JSON.parse(localStorage.getItem(getUserStorageKey())) || {}; }
    catch { return {}; }
  }

  function saveExerciseScore(lessonKey, exId, points) {
    if (isAdminUser()) return;
    const all = loadAllScores();
    if (!all[lessonKey]) all[lessonKey] = {};
    all[lessonKey][exId] = points;
    localStorage.setItem(getUserStorageKey(), JSON.stringify(all));
  }

  function clearLessonScores(lessonKey) {
    const all = loadAllScores();
    delete all[lessonKey];
    localStorage.setItem(getUserStorageKey(), JSON.stringify(all));
  }

  function getLessonScores(lessonKey) {
    return loadAllScores()[lessonKey] || {};
  }

  function calcTotalScore(scores, exercises) {
    const vocabScore = scores["vocab_exam"] || 0;
    const exScore = (exercises || []).reduce((sum, ex) => sum + (scores[ex.id] || 0), 0);
    return roundScore(vocabScore + exScore);
  }

  function calcMaxTotal(exercises) {
    const exTotal = (exercises || []).reduce((sum, ex) => sum + getExMaxPoints(ex), 0);
    return CONFIG.scoring.vocabTotalPoints + exTotal;
  }

  function findLessonData(bookName, lessonName) {
    const allBooks = window.TINGLASH_LESSONS || {};
    const targetBook = (bookName || "").trim().toLowerCase();
    const targetLesson = (lessonName || "").trim().toLowerCase();

    const matchedBookKey = Object.keys(allBooks).find(
      k => k.trim().toLowerCase() === targetBook
    );
    if (!matchedBookKey) return null;

    const bookLessons = allBooks[matchedBookKey] || {};
    const matchedLessonKey = Object.keys(bookLessons).find(
      k => k.trim().toLowerCase() === targetLesson
    );
    return matchedLessonKey ? bookLessons[matchedLessonKey] : null;
  }

  function normalizeArabic(text) {
    return (text || "")
      .replace(/[\u064B-\u065F\u0670]/g, "")
      .replace(/[أإآ]/g, "ا")
      .replace(/ة/g, "ه")
      .replace(/ى/g, "ي")
      .replace(/[.,،؛؟!:\-]/g, " ")
      .replace(/\s+/g, " ")
      .trim();
  }

  function stripTashkil(text) {
    return (text || "").replace(/[\u064B-\u065F\u0670]/g, "");
  }

  function formatText(text, showTashkil) {
    return showTashkil ? (text || "") : stripTashkil(text || "");
  }

  function countMatchedWordsLCS(userWords, targetWords) {
    const m = userWords.length;
    const n = targetWords.length;
    if (!m || !n) return 0;
    let prev = new Array(n + 1).fill(0);
    let curr = new Array(n + 1).fill(0);
    for (let i = 1; i <= m; i++) {
      for (let j = 1; j <= n; j++) {
        if (userWords[i - 1] === targetWords[j - 1]) {
          curr[j] = prev[j - 1] + 1;
        } else {
          curr[j] = Math.max(prev[j], curr[j - 1]);
        }
      }
      const tmp = prev;
      prev = curr;
      curr = tmp;
    }
    return prev[n];
  }

  function shuffleArray(arr) {
    const copy = [...arr];
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
  }

  function extractSingularPluralPairs(vocabList) {
    const pairs = [];
    (vocabList || []).forEach(v => {
      if (v.ar && v.uz && v.ar.includes("—") && v.uz.includes("—")) {
        const parts = v.ar.split("—").map(s => s.trim()).filter(Boolean);
        if (parts.length === 2) {
          pairs.push({ singular: parts[0], plural: parts[1] });
        }
      }
    });
    return pairs;
  }

  function buildAudioBox(ex, isAdmin) {
    if (ex.type === "wordbank" || ex.hideAudio) return "";
    const skip = CONFIG.audio.skipSeconds;
    const speedBtns = CONFIG.audio.speeds.map(sp => `
      <button type="button" class="t-audio-btn ${sp === CONFIG.audio.defaultSpeed ? "active-speed" : ""}" onclick="window._tAudioSpeed(${sp}, this)">${sp}x</button>
    `).join("");

    const initialStatus = isAdmin ? CONFIG.labels.audioEmptyStatus : CONFIG.labels.audioStudentEmptyStatus;

    return `
      <div class="t-audio-box">
        <div class="t-audio-upload-row">
          ${isAdmin ? `
            <label class="t-upload-label">
              ${CONFIG.labels.audioUploadBtn}
              <input type="file" id="t-audio-file" accept="audio/*" style="display:none">
            </label>
          ` : ""}
          <span class="t-upload-status" id="t-audio-status">${initialStatus}</span>
        </div>
        <audio id="t-audio-el" controls></audio>
        <div class="t-audio-controls">
          <button type="button" class="t-audio-btn" onclick="window._tAudioSkip(-${skip})">-${skip}s</button>
          <button type="button" class="t-audio-btn" onclick="window._tAudioSkip(${skip})">+${skip}s</button>
          ${speedBtns}
        </div>
      </div>
    `;
  }

  window._tAudioSkip = function (sec) {
    const a = document.getElementById("t-audio-el");
    if (a) a.currentTime = Math.max(0, a.currentTime + sec);
  };

  window._tAudioSpeed = function (rate, btn) {
    const a = document.getElementById("t-audio-el");
    if (a) a.playbackRate = rate;
    document.querySelectorAll(".tinglash-wrap .t-audio-btn").forEach(b => b.classList.remove("active-speed"));
    if (btn) btn.classList.add("active-speed");
  };

  window.renderTinglash = function (containerEl, bookName, lessonName) {
    const lesson = findLessonData(bookName, lessonName);
    if (!lesson) {
      containerEl.innerHTML = `<div class="t-card"><b>${bookName}</b> — <b>${lessonName}</b> uchun tinglash mashqlari hali qo‘shilmagan.</div>`;
      return;
    }

    const exercises = lesson.exercises || [];
    const vocabList = lesson.vocab || [];
    const lessonKey = `${bookName.trim().toLowerCase()}__${lessonName.trim().toLowerCase()}`;
    const isAdmin = isAdminUser();
    const isExamMode = hasActiveExamAttempt() && !isAdmin;
    const showTashkil = localStorage.getItem("arab_admin_harakat_enabled") !== "0";

    const sessionMarkerKey = "tinglash_exam_started_" + lessonKey;
    if (isExamMode) {
      if (!sessionStorage.getItem(sessionMarkerKey)) {
        clearLessonScores(lessonKey);
        sessionStorage.setItem(sessionMarkerKey, "1");
      }
    } else {
      sessionStorage.removeItem(sessionMarkerKey);
    }

    const maxTotal = calcMaxTotal(exercises);
    const vMax = CONFIG.scoring.vocabTotalPoints;
    let activeTab = isAdmin && exercises.length ? exercises[0].id : "vocab";

    let vocabStage = "list";
    let quizDir = "uz-ar";
    let examState = null;

    function startVocabExam() {
      if (vocabList.length < 2) return false;
      const shuffled = shuffleArray(vocabList);
      const questions = shuffled.map(item => {
        const others = shuffleArray(vocabList.filter(v => v !== item)).slice(0, 3);
        const options = shuffleArray([item, ...others]);
        const dir = quizDir === "mixed"
          ? (Math.random() < 0.5 ? "uz-ar" : "ar-uz")
          : quizDir;
        return { item, options, dir };
      });

      const allPairs = shuffleArray(extractSingularPluralPairs(vocabList));
      const chunkSize = CONFIG.exam.matchChunkSize;
      const matchRounds = [];
      for (let i = 0; i < allPairs.length; i += chunkSize) {
        const chunk = allPairs.slice(i, i + chunkSize);
        matchRounds.push({
          singulars: shuffleArray(chunk.map((p, idx) => ({ id: i + idx, text: p.singular }))),
          plurals: shuffleArray(chunk.map((p, idx) => ({ id: i + idx, text: p.plural }))),
          matchedIds: []
        });
      }

      examState = {
        questions,
        qIndex: 0,
        quizCorrect: 0,
        answered: false,
        matchRounds,
        roundIndex: 0,
        totalPairs: allPairs.length,
        selectedSingularId: null,
        wrongPairIds: new Set(),
        matchFirstTryCorrect: 0
      };

      vocabStage = "quiz";
      return true;
    }

    function finishVocabExam() {
      const qTotal = examState.questions.length || 1;
      const pTotal = examState.totalPairs;

      const quizMax = roundScore(vMax * CONFIG.scoring.vocabQuizWeight);
      const matchMax = roundScore(vMax - quizMax);

      let quizPoints = 0;
      let matchPoints = 0;

      if (pTotal > 0) {
        quizPoints = (examState.quizCorrect / qTotal) * quizMax;
        matchPoints = (examState.matchFirstTryCorrect / pTotal) * matchMax;
      } else {
        quizPoints = (examState.quizCorrect / qTotal) * vMax;
      }

      const totalVocab = roundScore(quizPoints + matchPoints);
      examState.quizMax = pTotal > 0 ? quizMax : vMax;
      examState.matchMax = matchMax;
      examState.quizPoints = roundScore(quizPoints);
      examState.matchPoints = roundScore(matchPoints);
      examState.total10 = totalVocab;

      saveExerciseScore(lessonKey, "vocab_exam", totalVocab);
      vocabStage = "result";
      render();
    }

    function updateSummaryUI() {
      const scores = getLessonScores(lessonKey);
      const total = calcTotalScore(scores, exercises);
      const pct = maxTotal > 0 ? Math.min(100, Math.round((total / maxTotal) * 100)) : 0;
      const totalText = document.getElementById("t-total-text");
      const progressFill = document.getElementById("t-progress-fill");
      if (totalText) totalText.textContent = `${CONFIG.labels.totalScorePrefix} ${total} / ${maxTotal} ball`;
      if (progressFill) progressFill.style.width = `${pct}%`;

      const vBadge = document.getElementById("t-badge-vocab");
      if (vBadge) {
        const vVal = scores["vocab_exam"];
        vBadge.textContent = `${vVal !== undefined ? vVal : 0}/${vMax}`;
        vBadge.classList.toggle("done", vVal !== undefined);
      }

      exercises.forEach(ex => {
        const badge = document.getElementById(`t-badge-${ex.id}`);
        if (badge) {
          const val = scores[ex.id];
          badge.textContent = `${val !== undefined ? val : 0}/${getExMaxPoints(ex)}`;
          badge.classList.toggle("done", val !== undefined);
        }
      });
    }

    function renderVocabBody() {
      const scores = getLessonScores(lessonKey);
      const alreadyDoneVocab = isExamMode && scores["vocab_exam"] !== undefined;

      if (vocabStage === "list") {
        if (!vocabList.length) {
          return `<div style="color:#64748b;text-align:center;padding:16px;">Bu dars uchun lug‘at so‘zlari hali qo‘shilmagan.</div>`;
        }
        return `
          <div class="t-vocab-toolbar">
            <div class="t-mode-group">
              <button type="button" class="t-dir-btn ${quizDir === "uz-ar" ? "active" : ""}" data-dir="uz-ar">O‘zb → Arab</button>
              <button type="button" class="t-dir-btn ${quizDir === "ar-uz" ? "active" : ""}" data-dir="ar-uz">Arab → O‘zb</button>
              <button type="button" class="t-dir-btn ${quizDir === "mixed" ? "active" : ""}" data-dir="mixed">Aralash</button>
            </div>
            ${alreadyDoneVocab ? `
              <span style="background:#dcfce7;color:#166534;padding:8px 14px;border-radius:10px;font-weight:800;font-size:13.5px;">
                ✅ Lug‘at sinovi topshirildi (${scores["vocab_exam"]} / ${vMax} ball)
              </span>
            ` : (!isAdmin ? `
              <button type="button" class="t-check-btn" id="t-start-vocab-exam" ${vocabList.length < 2 ? "disabled" : ""}>
                ${CONFIG.labels.startExamBtn} (${vMax} ball)
              </button>
            ` : "")}
          </div>
          <div class="t-vocab-grid">
            ${vocabList.map(v => `
              <div class="t-vocab-item">
                <div class="t-vocab-ar" dir="rtl" lang="ar">${formatText(v.ar, showTashkil)}</div>
                <div class="t-vocab-uz">${v.uz}</div>
              </div>
            `).join("")}
          </div>
        `;
      }

      if (vocabStage === "quiz") {
        const current = examState.questions[examState.qIndex];
        const isArQuestion = current.dir === "ar-uz";
        const qText = isArQuestion ? formatText(current.item.ar, showTashkil) : current.item.uz;
        const qPoints = examState.totalPairs > 0 ? roundScore(vMax * CONFIG.scoring.vocabQuizWeight) : vMax;

        return `
          <div class="t-exam-banner">
            <span>1-bosqich: Lug‘at testi (${qPoints} ball)</span>
            <span>Savol: <b>${examState.qIndex + 1} / ${examState.questions.length}</b></span>
          </div>
          <div class="t-quiz-box">
            <div class="t-quiz-question ${isArQuestion ? "is-ar" : ""}" ${isArQuestion ? 'dir="rtl" lang="ar"' : ""}>${qText}</div>
            <div class="t-quiz-options">
              ${current.options.map((opt, idx) => {
                const isArOpt = !isArQuestion;
                const optText = isArOpt ? formatText(opt.ar, showTashkil) : opt.uz;
                return `<button type="button" class="t-quiz-opt ${isArOpt ? "is-ar" : ""}" ${isArOpt ? 'dir="rtl" lang="ar"' : ""} data-opt="${idx}">${optText}</button>`;
              }).join("")}
            </div>
            <div class="t-quiz-footer" id="t-quiz-footer" style="display:none;">
              <button type="button" class="t-check-btn" id="t-quiz-next">
                ${examState.qIndex + 1 < examState.questions.length ? "Keyingi savol →" : (examState.matchRounds.length > 0 ? "2-bosqichga o‘tish →" : "Natijani ko‘rish →")}
              </button>
            </div>
          </div>
        `;
      }

      if (vocabStage === "match") {
        const round = examState.matchRounds[examState.roundIndex];
        const mPoints = roundScore(vMax - roundScore(vMax * CONFIG.scoring.vocabQuizWeight));
        return `
          <div class="t-exam-banner">
            <span>2-bosqich: Birlik — Ko‘plik bog‘lash (${mPoints} ball)</span>
            <span>Bosqich: <b>${examState.roundIndex + 1} / ${examState.matchRounds.length}</b></span>
          </div>
          <div class="t-match-hint">Avval birlik so‘zni, so‘ngra uning ko‘plik shaklini tanlang (tarjimasiz).</div>
          <div class="t-match-grid">
            <div class="t-match-col">
              <div class="t-match-col-title">المُفْرَدُ (Birlik)</div>
              ${round.singulars.map(s => {
                const isMatched = round.matchedIds.includes(s.id);
                const isSelected = examState.selectedSingularId === s.id;
                return `<button type="button" class="t-match-btn ${isMatched ? "matched" : ""} ${isSelected ? "selected" : ""}" dir="rtl" lang="ar" data-side="s" data-id="${s.id}" ${isMatched ? "disabled" : ""}>${formatText(s.text, showTashkil)}</button>`;
              }).join("")}
            </div>
            <div class="t-match-col">
              <div class="t-match-col-title">الجَمْعُ (Ko‘plik)</div>
              ${round.plurals.map(p => {
                const isMatched = round.matchedIds.includes(p.id);
                return `<button type="button" class="t-match-btn ${isMatched ? "matched" : ""}" dir="rtl" lang="ar" data-side="p" data-id="${p.id}" ${isMatched ? "disabled" : ""}>${formatText(p.text, showTashkil)}</button>`;
              }).join("")}
            </div>
          </div>
        `;
      }

      if (vocabStage === "result") {
        return `
          <div class="t-quiz-done">
            <div class="t-quiz-done-title">Lug‘at sinovi yakunlandi!</div>
            <div class="t-quiz-done-score">${CONFIG.labels.totalScorePrefix} ${examState.total10} / ${vMax} ball</div>
            <div class="t-result-details">
              <div>1-bosqich (Test): <b>${examState.quizCorrect} / ${examState.questions.length}</b> to‘g‘ri (${examState.quizPoints} / ${examState.quizMax} ball)</div>
              ${examState.totalPairs > 0 ? `
                <div>2-bosqich (Birlik–Ko‘plik): <b>${examState.matchFirstTryCorrect} / ${examState.totalPairs}</b> xatosiz (${examState.matchPoints} / ${examState.matchMax} ball)</div>
              ` : ""}
            </div>
            <div class="t-result-actions">
              ${!isExamMode ? `<button type="button" class="t-check-btn" id="t-exam-retry">${CONFIG.labels.retryBtn}</button>` : ""}
              <button type="button" class="t-reset-btn" id="t-back-to-list">${CONFIG.labels.backToListBtn}</button>
            </div>
          </div>
        `;
      }

      return "";
    }

    function bindVocabEvents() {
      if (vocabStage === "list") {
        containerEl.querySelectorAll(".t-dir-btn").forEach(btn => {
          btn.onclick = () => { quizDir = btn.dataset.dir; render(); };
        });
        const startBtn = document.getElementById("t-start-vocab-exam");
        if (startBtn) startBtn.onclick = () => { if (startVocabExam()) render(); };
      }

      if (vocabStage === "quiz") {
        const current = examState.questions[examState.qIndex];
        const optBtns = containerEl.querySelectorAll(".t-quiz-opt");
        const footer = document.getElementById("t-quiz-footer");
        const nextBtn = document.getElementById("t-quiz-next");

        optBtns.forEach(btn => {
          btn.onclick = () => {
            if (examState.answered) return;
            examState.answered = true;

            const chosenIdx = Number(btn.dataset.opt);
            const chosenOpt = current.options[chosenIdx];
            const isCorrect = chosenOpt === current.item;

            if (isCorrect) {
              examState.quizCorrect++;
              btn.classList.add("correct");
            } else {
              btn.classList.add("wrong");
              const correctIdx = current.options.indexOf(current.item);
              if (optBtns[correctIdx]) optBtns[correctIdx].classList.add("correct");
            }

            optBtns.forEach(b => b.disabled = true);
            if (footer) footer.style.display = "flex";
          };
        });

        if (nextBtn) {
          nextBtn.onclick = () => {
            examState.qIndex++;
            examState.answered = false;
            if (examState.qIndex >= examState.questions.length) {
              if (examState.matchRounds.length > 0) {
                vocabStage = "match";
                render();
              } else {
                finishVocabExam();
              }
            } else {
              render();
            }
          };
        }
      }

      if (vocabStage === "match") {
        const round = examState.matchRounds[examState.roundIndex];
        containerEl.querySelectorAll(".t-match-btn").forEach(btn => {
          btn.onclick = () => {
            const side = btn.dataset.side;
            const id = Number(btn.dataset.id);

            if (side === "s") {
              examState.selectedSingularId = id;
              render();
              return;
            }

            if (side === "p") {
              if (examState.selectedSingularId === null) return;
              if (examState.selectedSingularId === id) {
                round.matchedIds.push(id);
                if (!examState.wrongPairIds.has(id)) {
                  examState.matchFirstTryCorrect++;
                }
                examState.selectedSingularId = null;

                if (round.matchedIds.length === round.singulars.length) {
                  if (examState.roundIndex + 1 < examState.matchRounds.length) {
                    examState.roundIndex++;
                    render();
                  } else {
                    finishVocabExam();
                  }
                } else {
                  render();
                }
              } else {
                examState.wrongPairIds.add(examState.selectedSingularId);
                btn.classList.add("wrong");
                setTimeout(() => btn.classList.remove("wrong"), 400);
              }
            }
          };
        });
      }

      if (vocabStage === "result") {
        const retryBtn = document.getElementById("t-exam-retry");
        const backBtn = document.getElementById("t-back-to-list");
        if (retryBtn) retryBtn.onclick = () => { if (startVocabExam()) render(); };
        if (backBtn) backBtn.onclick = () => { vocabStage = "list"; render(); };
      }
    }

    function render() {
      const scores = getLessonScores(lessonKey);
      const total = calcTotalScore(scores, exercises);
      const pct = maxTotal > 0 ? Math.min(100, Math.round((total / maxTotal) * 100)) : 0;
      const vScore = scores["vocab_exam"];
      const isExamLocked = activeTab === "vocab" && (vocabStage === "quiz" || vocabStage === "match");

      const tabsHtml = `
        <button type="button" class="t-tab ${activeTab === "vocab" ? "active" : ""}" data-tab="vocab">
          <span>${CONFIG.labels.vocabTab}</span>
          ${!isAdmin ? `<span class="t-badge ${vScore !== undefined ? "done" : ""}" id="t-badge-vocab">${vScore !== undefined ? vScore : 0}/${vMax}</span>` : ""}
        </button>
        ${exercises.map((ex, i) => {
          const val = scores[ex.id];
          const exMax = getExMaxPoints(ex);
          return `
            <button type="button" class="t-tab ${activeTab === ex.id ? "active" : ""}" data-tab="${ex.id}" ${isExamLocked ? "disabled" : ""}>
              <span>${i + 1}${CONFIG.labels.exerciseTabSuffix}</span>
              ${!isAdmin ? `<span class="t-badge ${val !== undefined ? "done" : ""}" id="t-badge-${ex.id}">${val !== undefined ? val : 0}/${exMax}</span>` : ""}
            </button>
          `;
        }).join("")}
      `;

      let bodyHtml = "";
      if (activeTab === "vocab") {
        bodyHtml = renderVocabBody();
      } else {
        const ex = exercises.find(e => e.id === activeTab);
        const saved = scores[ex.id];
        const exMax = getExMaxPoints(ex);
        const isExDoneInExam = isExamMode && saved !== undefined;
        const transcriptHtml = (isAdmin && ex.transcript)
          ? `<div style="margin-bottom:12px;padding:12px;background:#f0fdf4;border:1px solid #86efac;border-radius:10px;color:#166534;">
               <b>📜 Audio matni:</b>
               <div dir="rtl" lang="ar" style="margin-top:6px;white-space:pre-wrap;">${formatText(ex.transcript, showTashkil)}</div>
             </div>`
          : "";

        bodyHtml = `
          <div class="t-instruction" dir="rtl" lang="ar">${formatText(ex.instruction, showTashkil)}</div>
          ${buildAudioBox(ex, isAdmin)}
          ${transcriptHtml}
          <div id="t-ex-body">${renderExerciseBody(ex)}</div>
          ${!isAdmin ? `
            <div class="t-actions">
              <button type="button" class="t-check-btn" id="t-check-btn" ${isExDoneInExam ? "disabled" : ""}>
                ${CONFIG.labels.checkBtn} (${exMax} ball)
              </button>
              ${!isExamMode ? `<button type="button" class="t-reset-btn" id="t-reset-btn">${CONFIG.labels.resetBtn}</button>` : ""}
              <span class="t-score" id="t-score">${saved !== undefined ? `Natija: ${saved} / ${exMax} ball` : ""}</span>
            </div>
          ` : ""}
        `;
      }

      containerEl.innerHTML = `
        <div class="tinglash-wrap">
          <div class="tinglash-header">
            <div class="tinglash-title">${formatText(lesson.title, showTashkil)}</div>
          </div>
          ${!isAdmin ? `
            <div class="t-total-box">
              <div class="t-total-top">
                <span class="t-total-text" id="t-total-text">${CONFIG.labels.totalScorePrefix} ${total} / ${maxTotal} ball</span>
                ${!isExamMode ? `<button type="button" class="t-clear-btn" id="t-clear-all">${CONFIG.labels.clearScoresBtn}</button>` : ""}
              </div>
              <div class="t-progress-bg">
                <div class="t-progress-fill" id="t-progress-fill" style="width: ${pct}%"></div>
              </div>
            </div>
          ` : ""}
          <div class="tinglash-tabs">${tabsHtml}</div>
          <div class="t-card">${bodyHtml}</div>
        </div>
      `;

      const clearAllBtn = document.getElementById("t-clear-all");
      if (clearAllBtn) {
        clearAllBtn.onclick = () => {
          if (confirm(`${bookName} (${lessonName}) bo‘yicha saqlangan barcha ballarni o‘chirasizmi?`)) {
            clearLessonScores(lessonKey);
            vocabStage = "list";
            render();
          }
        };
      }

      containerEl.querySelectorAll(".t-tab").forEach(btn => {
        btn.onclick = () => {
          if (btn.disabled) return;
          activeTab = btn.dataset.tab;
          render();
        };
      });

      if (activeTab === "vocab") {
        bindVocabEvents();
      } else {
        const ex = exercises.find(e => e.id === activeTab);
        initAudioForExercise(ex);
        if (!isAdmin) {
          bindExerciseEvents(ex);
        }
      }
    }

    async function initAudioForExercise(ex) {
      const fileInput = document.getElementById("t-audio-file");
      const audioEl = document.getElementById("t-audio-el");
      const statusEl = document.getElementById("t-audio-status");
      if (!audioEl) return;

      const expectedTab = ex.id;

      if (currentAudioUrl) {
        URL.revokeObjectURL(currentAudioUrl);
        currentAudioUrl = null;
      }

      if (ex.audioUrl) {
        audioEl.src = ex.audioUrl;
        audioEl.playbackRate = CONFIG.audio.defaultSpeed;
        if (statusEl) statusEl.textContent = CONFIG.labels.audioSavedStatus;
      } else {
        const audioKey = `${lessonKey}_${ex.id}`;
        let savedBlob = null;
        try {
          savedBlob = await loadAudioBlob(audioKey);
        } catch (e) {}
        if (activeTab !== expectedTab) return;

        if (savedBlob) {
          currentAudioUrl = URL.createObjectURL(savedBlob);
          audioEl.src = currentAudioUrl;
          audioEl.playbackRate = CONFIG.audio.defaultSpeed;
          if (statusEl) statusEl.textContent = CONFIG.labels.audioSavedStatus;
        }
      }

      if (fileInput && isAdmin) {
        fileInput.onchange = async (e) => {
          const file = e.target.files[0];
          if (!file) return;
          if (currentAudioUrl) URL.revokeObjectURL(currentAudioUrl);
          currentAudioUrl = URL.createObjectURL(file);
          audioEl.src = currentAudioUrl;
          audioEl.playbackRate = CONFIG.audio.defaultSpeed;
          if (statusEl) statusEl.textContent = `${file.name} (saqlandi ✓)`;
          try {
            await saveAudioBlob(`${lessonKey}_${ex.id}`, file);
          } catch (err) {}
        };
      }
    }

    function renderExerciseBody(ex) {
      if (ex.type === "fill") {
        return ex.items.map((item, i) => {
          const bestAns = isAdmin
            ? formatText((item.answers || []).find(a => /[\u064B-\u065F]/.test(a)) || (item.answers && item.answers[0]) || "", showTashkil)
            : "";
          return `
            <div class="t-row ${isAdmin ? "correct" : ""}" id="t-row-${i}" dir="rtl" lang="ar">
              <div>
                <b>${i + 1}.</b> ${formatText(item.before, showTashkil)}
                <input type="text" class="t-input" dir="rtl" lang="ar" data-idx="${i}" value="${bestAns}" ${isAdmin ? "disabled" : ""} placeholder="..."
                  style="${isAdmin ? "background:#dcfce7;border-color:#16a34a;color:#166534;font-weight:700;" : ""}">
                ${formatText(item.after, showTashkil)}
              </div>
              <div class="t-correct-hint" dir="ltr" id="t-hint-${i}" style="${isAdmin ? "display:block;color:#166534;" : ""}">
                ${isAdmin ? `✅ ${CONFIG.labels.correctAnswerLabel} <span class="t-ar-ans" dir="rtl" lang="ar">${bestAns}</span>` : ""}
              </div>
            </div>
          `;
        }).join("");
      }

      if (ex.type === "mcq") {
        const letters = ["A", "B", "C", "D"];
        return ex.items.map((item, i) => {
          const correctText = `${letters[item.correct]}) ${formatText(item.options[item.correct], showTashkil)}`;
          return `
            <div class="t-row ${isAdmin ? "correct" : ""}" id="t-row-${i}" dir="rtl" lang="ar">
              <div><b>${i + 1})</b> ${formatText(item.q, showTashkil)}</div>
              <div class="t-options">
                ${item.options.map((opt, j) => {
                  const isRight = isAdmin && Number(item.correct) === j;
                  return `
                    <label class="t-opt-label" style="${isRight ? "background:#dcfce7;border-color:#16a34a;color:#166534;font-weight:700;" : ""}">
                      <input type="radio" name="mcq-${i}" value="${j}" ${isRight ? "checked" : ""} ${isAdmin ? "disabled" : ""}>
                      <span><b>${letters[j]})</b> ${formatText(opt, showTashkil)}</span>
                    </label>
                  `;
                }).join("")}
              </div>
              <div class="t-correct-hint" dir="ltr" id="t-hint-${i}" style="${isAdmin ? "display:block;color:#166534;" : ""}">
                ${isAdmin ? `✅ ${CONFIG.labels.correctAnswerLabel} <span class="t-ar-ans" dir="rtl" lang="ar">${correctText}</span>` : ""}
              </div>
            </div>
          `;
        }).join("");
      }

      if (ex.type === "tf") {
        return ex.items.map((item, i) => {
          const rightBool = !!item.correct;
          const rightLabel = rightBool ? "صَحِيحٌ (To‘g‘ri)" : "خَطَأٌ (Noto‘g‘ri)";
          return `
            <div class="t-row ${isAdmin ? "correct" : ""}" id="t-row-${i}" dir="rtl" lang="ar">
              <div><b>${i + 1}.</b> ${formatText(item.statement, showTashkil)}</div>
              <div class="t-tf-btns" data-idx="${i}">
                <button type="button" class="t-tf-btn ${isAdmin && rightBool ? "selected" : ""}" data-val="true" ${isAdmin ? "disabled" : ""}
                  style="${isAdmin && rightBool ? "background:#dcfce7;border-color:#16a34a;color:#166534;font-weight:800;" : ""}">${formatText("صَحِيحٌ (To‘g‘ri)", showTashkil)}</button>
                <button type="button" class="t-tf-btn ${isAdmin && !rightBool ? "selected" : ""}" data-val="false" ${isAdmin ? "disabled" : ""}
                  style="${isAdmin && !rightBool ? "background:#dcfce7;border-color:#16a34a;color:#166534;font-weight:800;" : ""}">${formatText("خَطَأٌ (Noto‘g‘ri)", showTashkil)}</button>
              </div>
              <div class="t-correct-hint" dir="ltr" id="t-hint-${i}" style="${isAdmin ? "display:block;color:#166534;" : ""}">
                ${isAdmin ? `✅ ${CONFIG.labels.correctAnswerLabel} <span class="t-ar-ans" dir="rtl" lang="ar">${formatText(rightLabel, showTashkil)}</span>` : ""}
              </div>
            </div>
          `;
        }).join("");
      }

      if (ex.type === "wordbank") {
        const bank = `<div class="t-wordbank" dir="rtl" lang="ar">${(ex.words || []).map(w => `<span class="t-word-chip">${formatText(w, showTashkil)}</span>`).join("")}</div>`;
        const rows = ex.items.map((item, i) => {
          const rightWord = String(item.correct || "");
          return `
            <div class="t-row ${isAdmin ? "correct" : ""}" id="t-row-${i}" dir="rtl" lang="ar">
              <div>
                <b>${i + 1}.</b> ${formatText(item.before, showTashkil)}
                <select class="t-select" dir="rtl" lang="ar" data-idx="${i}" ${isAdmin ? "disabled" : ""}
                  style="${isAdmin ? "background:#dcfce7;border-color:#16a34a;color:#166534;font-weight:700;" : ""}">
                  <option value="">-- tanlang --</option>
                  ${(ex.words || []).map(w => {
                    const isSel = isAdmin && (w === rightWord || normalizeArabic(w) === normalizeArabic(rightWord));
                    return `<option value="${w}" ${isSel ? "selected" : ""}>${formatText(w, showTashkil)}</option>`;
                  }).join("")}
                </select>
                ${formatText(item.after, showTashkil)}
              </div>
              <div class="t-correct-hint" dir="ltr" id="t-hint-${i}" style="${isAdmin ? "display:block;color:#166534;" : ""}">
                ${isAdmin ? `✅ ${CONFIG.labels.correctAnswerLabel} <span class="t-ar-ans" dir="rtl" lang="ar">${formatText(rightWord, showTashkil)}</span>` : ""}
              </div>
            </div>
          `;
        }).join("");
        return bank + rows;
      }

      if (ex.type === "dictation") {
        const ansTxt = formatText(ex.hiddenAnswer || "", showTashkil);
        return `
          <textarea class="t-textarea" dir="rtl" lang="ar" id="t-dictation-input" ${isAdmin ? "disabled" : ""}
            placeholder="${CONFIG.labels.dictationPlaceholder}"
            style="${isAdmin ? "background:#f0fdf4;border-color:#16a34a;color:#166534;font-weight:700;" : ""}">${isAdmin ? ansTxt : ""}</textarea>
          <div class="t-dictation-hint" dir="ltr" id="t-dictation-hint" style="${isAdmin && ansTxt ? "display:block;color:#166534;" : ""}">
            ${isAdmin && ansTxt ? `<div class="t-hint-label">✅ ${CONFIG.labels.dictationHintLabel}</div><div class="t-ar-ans" dir="rtl" lang="ar">${ansTxt}</div>` : ""}
          </div>
        `;
      }

      return "";
    }

    function showRowHint(i, isOk, answerText) {
      const hintEl = document.getElementById(`t-hint-${i}`);
      if (!hintEl) return;
      if (!isOk) {
        hintEl.innerHTML = `${CONFIG.labels.correctAnswerLabel} <span class="t-ar-ans" dir="rtl" lang="ar">${answerText}</span>`;
        hintEl.style.display = "block";
      } else {
        hintEl.style.display = "none";
      }
    }

    function bindExerciseEvents(ex) {
      const tfAnswers = {};
      const exMax = getExMaxPoints(ex);
      const letters = ["A", "B", "C", "D"];

      if (ex.type === "tf") {
        containerEl.querySelectorAll(".t-tf-btn").forEach(btn => {
          btn.onclick = () => {
            const group = btn.parentElement;
            group.querySelectorAll(".t-tf-btn").forEach(b => b.classList.remove("selected"));
            btn.classList.add("selected");
            tfAnswers[group.dataset.idx] = btn.dataset.val === "true";
          };
        });
      }

      const resetBtn = document.getElementById("t-reset-btn");
      if (resetBtn) {
        resetBtn.onclick = () => {
          const bodyEl = document.getElementById("t-ex-body");
          if (bodyEl) bodyEl.innerHTML = renderExerciseBody(ex);
          const scoreEl = document.getElementById("t-score");
          const saved = getLessonScores(lessonKey)[ex.id];
          if (scoreEl) scoreEl.textContent = saved !== undefined ? `Natija: ${saved} / ${exMax} ball` : "";
          bindExerciseEvents(ex);
        };
      }

      const checkBtn = document.getElementById("t-check-btn");
      if (checkBtn) {
        checkBtn.onclick = () => {
          const scoreEl = document.getElementById("t-score");
          let points = 0;

          if (ex.type === "fill") {
            let c = 0;
            ex.items.forEach((item, i) => {
              const val = normalizeArabic(containerEl.querySelector(`.t-input[data-idx="${i}"]`).value);
              const ok = item.answers.some(a => normalizeArabic(a) === val);
              markRow(i, ok);
              const bestAns = item.answers.find(a => /[\u064B-\u065F]/.test(a)) || item.answers[0];
              showRowHint(i, ok, bestAns);
              if (ok) c++;
            });
            points = roundScore((c / (ex.items.length || 1)) * exMax);
            scoreEl.textContent = `Natija: ${points} / ${exMax} ball (${c}/${ex.items.length} to‘g‘ri)`;
          }

          if (ex.type === "mcq") {
            let c = 0;
            ex.items.forEach((item, i) => {
              const checked = containerEl.querySelector(`input[name="mcq-${i}"]:checked`);
              const ok = checked && Number(checked.value) === item.correct;
              markRow(i, ok);
              const correctText = `${letters[item.correct]}) ${item.options[item.correct]}`;
              showRowHint(i, ok, correctText);
              if (ok) c++;
            });
            points = roundScore((c / (ex.items.length || 1)) * exMax);
            scoreEl.textContent = `Natija: ${points} / ${exMax} ball (${c}/${ex.items.length} to‘g‘ri)`;
          }

          if (ex.type === "tf") {
            let c = 0;
            ex.items.forEach((item, i) => {
              const ok = tfAnswers[i] === item.correct;
              markRow(i, ok);
              showRowHint(i, ok, item.correct ? "صَحِيحٌ (To‘g‘ri)" : "خَطَأٌ (Noto‘g‘ri)");
              if (ok) c++;
            });
            points = roundScore((c / (ex.items.length || 1)) * exMax);
            scoreEl.textContent = `Natija: ${points} / ${exMax} ball (${c}/${ex.items.length} to‘g‘ri)`;
          }

          if (ex.type === "wordbank") {
            let c = 0;
            ex.items.forEach((item, i) => {
              const val = containerEl.querySelector(`.t-select[data-idx="${i}"]`).value;
              const ok = val === item.correct;
              markRow(i, ok);
              showRowHint(i, ok, item.correct);
              if (ok) c++;
            });
            points = roundScore((c / (ex.items.length || 1)) * exMax);
            scoreEl.textContent = `Natija: ${points} / ${exMax} ball (${c}/${ex.items.length} to‘g‘ri)`;
          }

          if (ex.type === "dictation") {
            const u = normalizeArabic(document.getElementById("t-dictation-input").value).split(" ").filter(Boolean);
            const t = normalizeArabic(ex.hiddenAnswer).split(" ").filter(Boolean);
            const totalWords = t.length || 1;
            const m = countMatchedWordsLCS(u, t);
            points = roundScore((m / totalWords) * exMax);
            scoreEl.textContent = `Natija: ${points} / ${exMax} ball (${m}/${t.length} so‘z to‘g‘ri)`;

            const hintEl = document.getElementById("t-dictation-hint");
            if (hintEl) {
              if (m < t.length) {
                hintEl.innerHTML = `<div class="t-hint-label">${CONFIG.labels.dictationHintLabel}</div><div class="t-ar-ans" dir="rtl" lang="ar">${ex.hiddenAnswer}</div>`;
                hintEl.style.display = "block";
              } else {
                hintEl.style.display = "none";
              }
            }
          }

          saveExerciseScore(lessonKey, ex.id, points);
          updateSummaryUI();
          if (isExamMode) {
            checkBtn.disabled = true;
          }
        };
      }
    }

    function markRow(i, isCorrect) {
      const row = document.getElementById(`t-row-${i}`);
      if (!row) return;
      row.classList.remove("correct", "wrong");
      row.classList.add(isCorrect ? "correct" : "wrong");
    }

    render();
  };
})();
