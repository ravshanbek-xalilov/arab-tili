(function () {
  const STRATEGIES = {
    cefr: {
      name: "Milliy CEFR strategiyasi",
      maxScore: 75,
      timers: { part1: 30, part2Prep: 60, part2Speak: 120, part3Prep: 60, part3Speak: 120 },
      partTitles: ["1-qism: Savol-javob", "2-qism: Monolog (Cue Card)", "3-qism: Bahs-munozara"],
      aiRolePrompt:
        "Sen rasmiy Milliy CEFR (Multilevel) arab tili imtihonining Gapirish bo‘limi eksperti san. 75 ballik shkalada va A1–C1 darajasi bo‘yicha bahola."
    },
    attanal: {
      name: "Attanal al-Arobiy strategiyasi",
      maxScore: 100,
      timers: { part1: 40, part2Prep: 60, part2Speak: 150, part3Prep: 60, part3Speak: 150 },
      partTitles: ["1-qism: Rasmiy tanishuv (التَّعْرِيفُ)", "2-qism: Fikriy tahlil (التَّعْبِيرُ الشَّفَهِيُّ)", "3-qism: Munozara (الْحِوَارُ وَ النِّقَاشُ)"],
      aiRolePrompt:
        "Sen xalqaro Attanal al-Arobiy (التنال العربي) imtihonining Gapirish bo‘limi eksperti san. Talabaning fusho (adabiy arab tili) uslubi, e’rob aniqligi, balog‘ati va ravonligini 100 ballik tizimda (مُبْتَدِئ / أَسَاسِي / مُتَوَسِّط / مُتَقَدِّم / مُتَقَدِّم جِدًّا) bahola."
    },
    darajaviy: {
      name: "Darajaviy test",
      maxScore: 100,
      timers: { part1: 30, part2Prep: 60, part2Speak: 120, part3Prep: 60, part3Speak: 120 },
      partTitles: ["1-qism: Savol-javob", "2-qism: Monolog", "3-qism: Fikr bildirish"],
      aiRolePrompt:
        "Sen arab tili o‘qituvchisi va imtihon eksperti san. Talabaning tanlangan darajasiga mos ravishda gapirish mahoratini 100 ballik shkalada bahola va sodda, tushunarli tavsiyalar ber."
    }
  };

  const CONFIG = {
    defaultFontSizeRem: 1.22,
    showTashkilByDefault: true,
    speechLang: "ar-SA",
    labels: {
      tashkilOn: "Harakatlar: Yoniq",
      tashkilOff: "Harakatlar: O‘chiq",
      micStartBtn: "🎙️ Ovoz yozish (Gapirish)",
      micStopBtn: "⏹️ To‘xtatish va matnga o‘girish",
      resetBtn: "Barcha javoblarni tozalash",
      textareaPlaceholder: "Mikrofon tugmasini bosib arabcha gapiring yoki javobingizni shu yerga yozing"
    }
  };

  const STORAGE_PREFIX = "gapirish_state_v3_";
  let activeMediaRecorder = null;
  let activeSpeechRec = null;
  let recordingKey = null;
  let audioBlobsMap = {};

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
      return !!(att && att.sectionKey === "gapirish");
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

  function loadAllState() {
    try { return JSON.parse(localStorage.getItem(getUserStorageKey())) || {}; }
    catch { return {}; }
  }

  function saveLessonState(lessonKey, data) {
    if (isAdminUser()) return;
    const all = loadAllState();
    all[lessonKey] = data;
    localStorage.setItem(getUserStorageKey(), JSON.stringify(all));
  }

  function findSpeakingData(sysMode, bookName, lessonName) {
    const root = window.GAPIRISH_LESSONS || {};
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

  function cleanKey(val) {
    return String(val || "").replace(/^Bearer\s+/i, "").replace(/\s+/g, "");
  }

  function getKeyAnywhere(inputId, storageKey) {
    const inp = document.getElementById(inputId);
    const v = inp ? cleanKey(inp.value) : "";
    return v || cleanKey(localStorage.getItem(storageKey));
  }

  async function transcribeAudioOnlyGroq(blob, groqKey) {
    if (!groqKey) {
      throw new Error("Groq API kaliti topilmadi.");
    }

    const formData = new FormData();
    const ext = (blob.type && blob.type.includes("mp4")) ? "audio.mp4" : "audio.webm";
    formData.append("file", blob, ext);
    formData.append("model", "whisper-large-v3");
    formData.append("language", "ar");

    const resp = await fetch("https://api.groq.com/openai/v1/audio/transcriptions", {
      method: "POST",
      headers: {
        "Authorization": "Bearer " + groqKey
      },
      body: formData
    });

    const data = await resp.json().catch(() => ({}));
    if (!resp.ok || !data.text || !data.text.trim()) {
      throw new Error((data.error && data.error.message) || data.message || "Ovozni matnga o‘girib bo‘lmadi.");
    }

    return data.text.trim();
  }

  function stopMediaOnly() {
    if (activeMediaRecorder && activeMediaRecorder.state !== "inactive") {
      try { activeMediaRecorder.stop(); } catch (e) {}
      activeMediaRecorder = null;
    }
    if (activeSpeechRec) {
      try { activeSpeechRec.stop(); } catch (e) {}
      activeSpeechRec = null;
    }
    recordingKey = null;
  }

  window.renderGapirish = function (containerEl, bookName, lessonName, opts) {
    stopMediaOnly();
    audioBlobsMap = {};

    const sysMode = (opts && opts.system === "attanal")
      ? "attanal"
      : (opts && opts.system === "darajaviy" ? "darajaviy" : "cefr");
    const strategy = STRATEGIES[sysMode];
    const strategyLabel = (sysMode === "darajaviy" && opts && opts.level)
      ? `${strategy.name} (${opts.level})`
      : strategy.name;
    const exam = findSpeakingData(sysMode, bookName, lessonName);

    if (!exam) {
      containerEl.innerHTML = `<div class="g-card"><b>${bookName}</b> — <b>${lessonName}</b> uchun <b>${strategyLabel}</b> gapirish topshiriqlari hali qo‘shilmagan.</div>`;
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
    let showTashkil = localStorage.getItem("arab_admin_harakat_enabled") !== "0";
    let fontSize = CONFIG.defaultFontSizeRem;
    let answers = isAdmin ? {} : (saved.answers || {});
    let micStatusMap = {};

    function persist(submittedFlag) {
      if (isAdmin) return;
      saveLessonState(lessonKey, {
        answers,
        submitted: !!submittedFlag
      });
    }

    function startBrowserSpeechFallback(ansKey) {
      const SpeechRec = window.SpeechRecognition || window.webkitSpeechRecognition;
      if (!SpeechRec) {
        micStatusMap[ansKey] = "⚠️ Qurilmada ovoz yozish qo‘llab-quvvatlanmaydi — javobni yozib kiriting.";
        render();
        return;
      }

      const rec = new SpeechRec();
      rec.lang = CONFIG.speechLang;
      rec.interimResults = false;
      rec.continuous = true;
      activeSpeechRec = rec;
      recordingKey = ansKey;
      micStatusMap[ansKey] = "🔴 Arabcha gapiring... Tugagach «To‘xtatish» tugmasini bosing";
      render();

      rec.onresult = event => {
        let transcript = "";
        for (let i = event.resultIndex; i < event.results.length; i++) {
          if (event.results[i].isFinal) {
            transcript += " " + event.results[i][0].transcript;
          }
        }
        transcript = transcript.trim();
        if (transcript) {
          const prev = (answers[ansKey] || "").trim();
          answers[ansKey] = prev ? prev + " " + transcript : transcript;
          persist(false);
          micStatusMap[ansKey] = "✅ Ovoz matnga o‘girildi!";
          render();
        }
      };

      rec.onerror = () => {
        recordingKey = null;
        activeSpeechRec = null;
        micStatusMap[ansKey] = "⚠️ Ovoz aniqlanmadi, qayta urinib ko‘ring yoki yozib kiriting.";
        render();
      };

      rec.onend = () => {
        if (recordingKey === ansKey) {
          recordingKey = null;
          activeSpeechRec = null;
          if (!micStatusMap[ansKey] || micStatusMap[ansKey].startsWith("🔴")) {
            micStatusMap[ansKey] = "✅ Ovoz yozish yakunlandi.";
          }
          render();
        }
      };

      try {
        rec.start();
      } catch (e) {
        recordingKey = null;
        activeSpeechRec = null;
        micStatusMap[ansKey] = "⚠️ Mikrofonni ishga tushirib bo‘lmadi.";
        render();
      }
    }

    async function toggleMicRecording(ansKey) {
      if (recordingKey === ansKey) {
        if (activeMediaRecorder && activeMediaRecorder.state !== "inactive") {
          activeMediaRecorder.stop();
          recordingKey = null;
          micStatusMap[ansKey] = "⏳ Ovoz arabcha matnga o‘girilmoqda...";
          render();
          return;
        }
        if (activeSpeechRec) {
          try { activeSpeechRec.stop(); } catch (e) {}
          activeSpeechRec = null;
          recordingKey = null;
          micStatusMap[ansKey] = "✅ Ovoz yozish yakunlandi.";
          render();
          return;
        }
      }

      stopMediaOnly();

      const groqKey = getKeyAnywhere("groqKey", "arab_key_groq");
      if (!groqKey) {
        startBrowserSpeechFallback(ansKey);
        return;
      }

      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        micStatusMap[ansKey] = "❌ Brauzer mikrofonni qo‘llab-quvvatlamaydi.";
        render();
        return;
      }

      try {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        const chunks = [];
        const mr = new MediaRecorder(stream);
        activeMediaRecorder = mr;
        recordingKey = ansKey;
        micStatusMap[ansKey] = "🔴 Gapiring... Tugagach «To‘xtatish» tugmasini bosing";
        render();

        mr.ondataavailable = e => { if (e.data && e.data.size > 0) chunks.push(e.data); };
        mr.onstop = async () => {
          stream.getTracks().forEach(t => t.stop());
          activeMediaRecorder = null;
          recordingKey = null;

          if (!chunks.length) {
            micStatusMap[ansKey] = "⚠️ Ovoz yozilmadi, qayta urinib ko‘ring.";
            render();
            return;
          }

          const blob = new Blob(chunks, { type: mr.mimeType || "audio/webm" });
          audioBlobsMap[ansKey] = URL.createObjectURL(blob);
          micStatusMap[ansKey] = "⏳ Ovoz arabcha matnga o‘girilmoqda...";
          render();

          try {
            const text = await transcribeAudioOnlyGroq(blob, groqKey);
            if (text) {
              const prev = (answers[ansKey] || "").trim();
              answers[ansKey] = prev ? prev + " " + text : text;
              persist(false);
              micStatusMap[ansKey] = "✅ Ovoz matnga o‘girildi!";
            } else {
              micStatusMap[ansKey] = "⚠️ Matn aniqlanmadi.";
            }
          } catch (err) {
            micStatusMap[ansKey] = "⚠️ " + (err.message || "Xato yuz berdi");
          }
          render();
        };

        mr.start();
      } catch (err) {
        recordingKey = null;
        micStatusMap[ansKey] = "❌ Mikrofonga ruxsat berilmadi.";
        render();
      }
    }

    function renderAnswerControl(ansKey, modelAnswer) {
      if (isAdmin) {
        return `
          <div class="g-answer-area">
            ${modelAnswer ? `
              <div class="g-model-box open" style="display:block;background:#f0fdf4;border:1.5px solid #86efac;color:#166534;border-radius:10px;padding:12px;font-size:${fontSize * 0.96}rem;">
                <b>✅ To‘g‘ri / Namuna javob:</b><br/>
                <div dir="rtl" lang="ar" style="margin-top:6px;white-space:pre-wrap;font-weight:600;">${formatText(modelAnswer, showTashkil)}</div>
              </div>
            ` : `<div style="font-size:0.9rem;color:#64748b;">Bu topshiriq uchun namuna javob kiritilmagan.</div>`}
          </div>
        `;
      }

      const isRec = recordingKey === ansKey;
      const audioUrl = audioBlobsMap[ansKey];
      const statusText = micStatusMap[ansKey] || "Ovozli yoki yozma javob kiriting";

      return `
        <div class="g-answer-area">
          <div class="g-mic-row">
            <button type="button" class="g-mic-btn ${isRec ? "recording" : ""}" data-mic-key="${ansKey}">
              ${isRec ? CONFIG.labels.micStopBtn : CONFIG.labels.micStartBtn}
            </button>
            <span class="g-mic-status" id="g-mic-status-${ansKey}">${statusText}</span>
          </div>

          ${audioUrl ? `<audio class="g-audio-preview" controls src="${audioUrl}"></audio>` : ""}

          <textarea
            id="g-ta-${ansKey}"
            class="g-textarea"
            rows="3"
            dir="rtl"
            lang="ar"
            style="font-size:${fontSize}rem"
            placeholder="${CONFIG.labels.textareaPlaceholder}"
          >${answers[ansKey] || ""}</textarea>
        </div>
      `;
    }

    function renderPart1() {
      const p1 = exam.part1 || {};
      return `
        <div class="g-card">
          <div class="g-instruction">${formatText(p1.instruction, showTashkil)}</div>

          <div class="g-sub-title">1.1-bo‘lim: Shaxsiy va rasmiy savollar</div>
          ${(p1.sub1 || []).map((q, idx) => `
            <div class="g-prompt-card">
              <div class="g-prompt-header">
                <span class="g-q-num">1.1.${idx + 1}</span>
              </div>
              <div class="g-prompt-text" style="font-size:${fontSize}rem">${formatText(q.question, showTashkil)}</div>
              ${renderAnswerControl("p1_1_" + idx, q.modelAnswer)}
            </div>
          `).join("")}

          <div class="g-sub-title">1.2-bo‘lim: Solishtirish va tahliliy savollar</div>
          ${(p1.sub2 || []).map((q, idx) => `
            <div class="g-prompt-card">
              <div class="g-prompt-header">
                <span class="g-q-num">1.2.${idx + 1}</span>
              </div>
              <div class="g-prompt-text" style="font-size:${fontSize}rem">${formatText(q.question, showTashkil)}</div>
              ${renderAnswerControl("p1_2_" + idx, q.modelAnswer)}
            </div>
          `).join("")}
        </div>
      `;
    }

    function renderPart2() {
      const p2 = exam.part2;
      if (!p2) return `<div class="g-card">Bu dars uchun 2-qism topshirig‘i hali qo‘shilmagan.</div>`;
      return `
        <div class="g-card">
          <div class="g-instruction">${formatText(p2.instruction, showTashkil)}</div>
          <div class="g-cue-card">
            <div class="g-cue-topic" style="font-size:${fontSize * 1.08}rem">${formatText(p2.topic, showTashkil)}</div>
            <ul class="g-cue-list" style="font-size:${fontSize}rem">
              ${(p2.bullets || []).map(b => `<li>${formatText(b, showTashkil)}</li>`).join("")}
            </ul>
          </div>
          ${renderAnswerControl("p2_monologue", p2.modelAnswer)}
        </div>
      `;
    }

    function renderPart3() {
      const p3 = exam.part3;
      if (!p3) return `<div class="g-card">Bu dars uchun 3-qism topshirig‘i hali qo‘shilmagan.</div>`;
      return `
        <div class="g-card">
          <div class="g-instruction">${formatText(p3.instruction, showTashkil)}</div>
          <div class="g-cue-card">
            <div class="g-cue-topic" style="font-size:${fontSize * 1.05}rem">${formatText(p3.statement, showTashkil)}</div>
          </div>
          <div class="g-debate-grid">
            <div class="g-debate-col for">
              <div class="g-debate-head">✅ المُؤَيِّدُونَ (Tarafdorlar fikri)</div>
              <ul class="g-debate-list" style="font-size:${fontSize * 0.92}rem">
                ${(p3.forPoints || []).map(pt => `<li>${formatText(pt, showTashkil)}</li>`).join("")}
              </ul>
            </div>
            <div class="g-debate-col against">
              <div class="g-debate-head">❌ الْمُعَارِضُونَ (Qarshi fikrlar)</div>
              <ul class="g-debate-list" style="font-size:${fontSize * 0.92}rem">
                ${(p3.againstPoints || []).map(pt => `<li>${formatText(pt, showTashkil)}</li>`).join("")}
              </ul>
            </div>
          </div>
          ${renderAnswerControl("p3_discussion", p3.modelAnswer)}
        </div>
      `;
    }

    function countAnsweredInPart(partNum) {
      if (partNum === 1) {
        const s1 = (exam.part1 && exam.part1.sub1) ? exam.part1.sub1 : [];
        const s2 = (exam.part1 && exam.part1.sub2) ? exam.part1.sub2 : [];
        const total = s1.length + s2.length;
        if (isAdmin) return total + "/" + total;
        let done = 0;
        s1.forEach((_, i) => { if ((answers["p1_1_" + i] || "").trim()) done++; });
        s2.forEach((_, i) => { if ((answers["p1_2_" + i] || "").trim()) done++; });
        return done + "/" + total;
      }
      if (partNum === 2) {
        if (isAdmin) return "1/1";
        return (answers["p2_monologue"] || "").trim() ? "1/1" : "0/1";
      }
      if (isAdmin) return "1/1";
      return (answers["p3_discussion"] || "").trim() ? "1/1" : "0/1";
    }

    function render() {
      const p1Done = countAnsweredInPart(1);
      const p2Done = countAnsweredInPart(2);
      const p3Done = countAnsweredInPart(3);

      let partHtml = "";
      if (activePart === 1) partHtml = renderPart1();
      else if (activePart === 2) partHtml = renderPart2();
      else partHtml = renderPart3();

      containerEl.innerHTML = `
        <div class="gapirish-wrap">
          <div class="g-topbar">
            <div class="g-exam-title">${formatText(exam.title, showTashkil)}</div>
            <div class="g-controls">
              <span class="sys-pill">${strategyLabel} • ${strategy.maxScore} ball</span>
              <button type="button" class="g-tool-btn ${showTashkil ? "active" : ""}" id="g-toggle-tashkil">
                ${showTashkil ? CONFIG.labels.tashkilOn : CONFIG.labels.tashkilOff}
              </button>
              <button type="button" class="g-tool-btn" id="g-font-dec">A-</button>
              <button type="button" class="g-tool-btn" id="g-font-inc">A+</button>
            </div>
          </div>

          <div class="g-part-tabs">
            <button type="button" class="g-part-tab ${activePart === 1 ? "active" : ""}" data-part="1">
              <span>${strategy.partTitles[0]}</span>
              <span class="g-part-badge ${isAdmin ? "done" : ""}">${p1Done}</span>
            </button>
            <button type="button" class="g-part-tab ${activePart === 2 ? "active" : ""}" data-part="2">
              <span>${strategy.partTitles[1]}</span>
              <span class="g-part-badge ${isAdmin || p2Done === "1/1" ? "done" : ""}">${p2Done}</span>
            </button>
            <button type="button" class="g-part-tab ${activePart === 3 ? "active" : ""}" data-part="3">
              <span>${strategy.partTitles[2]}</span>
              <span class="g-part-badge ${isAdmin || p3Done === "1/1" ? "done" : ""}">${p3Done}</span>
            </button>
          </div>

          ${partHtml}
        </div>
      `;

      document.getElementById("g-toggle-tashkil").onclick = () => { showTashkil = !showTashkil; render(); };
      document.getElementById("g-font-dec").onclick = () => { fontSize = Math.max(0.95, Math.round((fontSize - 0.1) * 100) / 100); render(); };
      document.getElementById("g-font-inc").onclick = () => { fontSize = Math.min(1.85, Math.round((fontSize + 0.1) * 100) / 100); render(); };

      containerEl.querySelectorAll(".g-part-tab").forEach(btn => {
        btn.onclick = () => {
          stopMediaOnly();
          activePart = Number(btn.dataset.part);
          render();
        };
      });

      if (!isAdmin) {
        containerEl.querySelectorAll(".g-mic-btn").forEach(btn => {
          btn.onclick = () => toggleMicRecording(btn.dataset.micKey);
        });

        containerEl.querySelectorAll(".g-textarea").forEach(ta => {
          const key = ta.id.replace("g-ta-", "");
          ta.oninput = () => { answers[key] = ta.value; persist(false); };
        });
      }
    }

    render();
  };
})();
