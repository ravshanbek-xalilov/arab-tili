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
      startPrepBtn: "Tayyorgarlikni boshlash",
      startSpeakBtn: "Gapirishni boshlash",
      stopTimerBtn: "To‘xtatish",
      micStartBtn: "🎙️ Ovoz yozish (Gapirish)",
      micStopBtn: "⏹️ To‘xtatish va matnga o‘girish",
      showModelBtn: "Namuna javobni ko‘rish",
      hideModelBtn: "Namuna javobni yashirish",
      resetBtn: "Barcha javoblarni tozalash",
      textareaPlaceholder: "Mikrofon tugmasini bosib arabcha gapiring yoki javobingizni shu yerga yozing..."
    }
  };

  const STORAGE_KEY = "gapirish_dual_state_v2";
  let activeTimer = null;
  let activeMediaRecorder = null;
  let recordingKey = null;
  let audioBlobsMap = {};

  function stripTashkil(text) {
    return (text || "").replace(/[\u064B-\u065F\u0670]/g, "");
  }

  function formatText(text, showTashkil) {
    return showTashkil ? (text || "") : stripTashkil(text || "");
  }

  function formatSec(sec) {
    const s = Math.max(0, sec);
    const m = Math.floor(s / 60);
    const rem = s % 60;
    return String(m).padStart(2, "0") + ":" + String(rem).padStart(2, "0");
  }

  function loadAllState() {
    try { return JSON.parse(localStorage.getItem(STORAGE_KEY)) || {}; }
    catch { return {}; }
  }

  function saveLessonState(lessonKey, data) {
    const all = loadAllState();
    all[lessonKey] = data;
    localStorage.setItem(STORAGE_KEY, JSON.stringify(all));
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

  function escapeHtml(str) {
    return String(str || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;");
  }

  async function transcribeAudioOnlyGroq(blob, groqKey) {
    if (!groqKey) {
      throw new Error("Sozlamalar bo‘limida Groq API kalitini kiriting.");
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
      throw new Error((data.error && data.error.message) || data.message || "Groq ovozni matnga o‘gira olmadi.");
    }

    return data.text.trim();
  }

  function stopTimerOnly() {
    if (activeTimer) { clearInterval(activeTimer); activeTimer = null; }
  }

  function stopMediaOnly() {
    if (activeMediaRecorder && activeMediaRecorder.state !== "inactive") {
      try { activeMediaRecorder.stop(); } catch (e) {}
      activeMediaRecorder = null;
    }
    recordingKey = null;
  }

  function stopAllMediaAndTimers() {
    stopTimerOnly();
    stopMediaOnly();
  }

  window.renderGapirish = function (containerEl, bookName, lessonName, opts) {
    stopAllMediaAndTimers();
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
    const saved = loadAllState()[lessonKey] || {};

    let activePart = 1;
    let showTashkil = CONFIG.showTashkilByDefault;
    let fontSize = CONFIG.defaultFontSizeRem;
    let answers = saved.answers || {};
    let aiEvaluation = saved.aiEvaluation || "";
    let aiIsError = false;
    let isGrading = false;
    let openModels = {};
    let micStatusMap = {};

    let timerMode = "idle";
    let timerSec = 0;

    function persist() {
      saveLessonState(lessonKey, { answers, aiEvaluation });
    }

    function startCountdown(mode, seconds) {
      stopTimerOnly();
      timerMode = mode;
      timerSec = seconds;
      render();

      activeTimer = setInterval(() => {
        if (!document.body.contains(containerEl)) {
          stopTimerOnly();
          return;
        }
        const sec = document.getElementById("sec-gapirish");
        if (sec && !sec.classList.contains("active")) return;

        timerSec--;
        const clk = document.getElementById("g-timer-clock");
        if (clk) clk.textContent = formatSec(timerSec);
        if (timerSec <= 0) {
          stopTimerOnly();
          timerMode = "idle";
          render();
        }
      }, 1000);
    }

    function stopCountdown() {
      stopTimerOnly();
      timerMode = "idle";
      timerSec = 0;
      render();
    }

    async function toggleMicRecording(ansKey) {
      if (recordingKey === ansKey && activeMediaRecorder && activeMediaRecorder.state !== "inactive") {
        activeMediaRecorder.stop();
        recordingKey = null;
        micStatusMap[ansKey] = "⏳ Groq ovozni arabcha matnga o‘girmoqda...";
        render();
        return;
      }

      stopMediaOnly();

      const groqKey = getKeyAnywhere("groqKey", "arab_key_groq");
      if (!groqKey) {
        micStatusMap[ansKey] = "❌ Avval Sozlamalar (AI) bo‘limida Groq API kalitini kiriting.";
        render();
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
          micStatusMap[ansKey] = "⏳ Groq ovozni arabcha matnga o‘girmoqda...";
          render();

          try {
            const text = await transcribeAudioOnlyGroq(blob, groqKey);
            if (text) {
              const prev = (answers[ansKey] || "").trim();
              answers[ansKey] = prev ? prev + " " + text : text;
              persist();
              micStatusMap[ansKey] = "✅ Groq orqali matnga o‘girildi!";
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
      const isRec = recordingKey === ansKey;
      const audioUrl = audioBlobsMap[ansKey];
      const isModelOpen = !!openModels[ansKey];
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
            style="font-size:${fontSize}rem"
            placeholder="${CONFIG.labels.textareaPlaceholder}"
          >${answers[ansKey] || ""}</textarea>

          ${modelAnswer ? `
            <button type="button" class="g-model-toggle" data-model-key="${ansKey}">
              ${isModelOpen ? CONFIG.labels.hideModelBtn : CONFIG.labels.showModelBtn}
            </button>
            <div class="g-model-box ${isModelOpen ? "open" : ""}" style="font-size:${fontSize * 0.95}rem">
              <b>النَّمُوذَجُ (Namuna javob):</b><br/>
              ${formatText(modelAnswer, showTashkil)}
            </div>
          ` : ""}
        </div>
      `;
    }

    function renderTimerBar(partNum) {
      let label = "Taymer tayyor";
      if (timerMode === "prep") label = "⏳ Tayyorgarlik vaqti:";
      if (timerMode === "speaking") label = "🎙️ Javob berish vaqti:";
      const boxCls = timerMode === "prep" ? "prep" : (timerMode === "speaking" ? "speaking" : "");

      let buttonsHtml = "";
      if (partNum === 1) {
        buttonsHtml = `
          <button type="button" class="g-tool-btn" id="g-start-p1-speak">⏱️ ${strategy.timers.part1}s taymer</button>
          ${timerMode !== "idle" ? `<button type="button" class="g-tool-btn" id="g-stop-timer">${CONFIG.labels.stopTimerBtn}</button>` : ""}
        `;
      } else {
        const prepSec = partNum === 2 ? strategy.timers.part2Prep : strategy.timers.part3Prep;
        const spkSec = partNum === 2 ? strategy.timers.part2Speak : strategy.timers.part3Speak;
        buttonsHtml = `
          <button type="button" class="g-tool-btn" id="g-start-prep">⏳ ${CONFIG.labels.startPrepBtn} (${prepSec}s)</button>
          <button type="button" class="g-tool-btn active" id="g-start-speak">🎙️ ${CONFIG.labels.startSpeakBtn} (${spkSec}s)</button>
          ${timerMode !== "idle" ? `<button type="button" class="g-tool-btn" id="g-stop-timer">${CONFIG.labels.stopTimerBtn}</button>` : ""}
        `;
      }

      return `
        <div class="g-timer-box ${boxCls}">
          <div>
            <div class="g-timer-label">${label}</div>
            <div class="g-timer-clock" id="g-timer-clock">${formatSec(timerSec)}</div>
          </div>
          <div class="g-timer-actions">${buttonsHtml}</div>
        </div>
      `;
    }

    function renderPart1() {
      const p1 = exam.part1 || {};
      return `
        <div class="g-card">
          <div class="g-instruction">${formatText(p1.instruction, showTashkil)}</div>
          ${renderTimerBar(1)}

          <div class="g-sub-title">1.1-bo‘lim: Shaxsiy va rasmiy savollar</div>
          ${(p1.sub1 || []).map((q, idx) => `
            <div class="g-prompt-card">
              <div class="g-prompt-header">
                <span class="g-q-num">1.1.${idx + 1}</span>
                <span class="g-q-time">⏱️ ${strategy.timers.part1} soniya</span>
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
                <span class="g-q-time">⏱️ ${strategy.timers.part1} soniya</span>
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
          ${renderTimerBar(2)}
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
          ${renderTimerBar(3)}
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

    async function askSingleProvider(provider, key, promptText) {
      if (!key) {
        throw new Error("Kalit kiritilmagan");
      }

      if (provider === "groq") {
        const gModels = ["llama-3.3-70b-versatile", "qwen/qwen3-32b", "openai/gpt-oss-120b"];
        let gErr = "Groq xatosi";
        for (let g = 0; g < gModels.length; g++) {
          try {
            const rg = await fetch("https://api.groq.com/openai/v1/chat/completions", {
              method: "POST",
              headers: {
                "Content-Type": "application/json",
                "Authorization": "Bearer " + key
              },
              body: JSON.stringify({
                model: gModels[g],
                messages: [{ role: "user", content: promptText }],
                temperature: 0.3
              })
            });
            const dg = await rg.json().catch(() => ({}));
            if (rg.ok && dg.choices && dg.choices[0] && dg.choices[0].message && dg.choices[0].message.content) {
              return dg.choices[0].message.content.trim();
            }
            gErr = (dg.error && dg.error.message) || dg.message || ("HTTP " + rg.status);
          } catch (e) {
            gErr = (e && e.message) || "Tarmoq xatosi";
          }
        }
        throw new Error(gErr);
      }

      if (provider === "gemini") {
        const models = ["gemini-2.0-flash", "gemini-2.5-flash", "gemini-flash-latest"];
        let lastErr = "Gemini xatosi";
        for (let i = 0; i < models.length; i++) {
          try {
            const r = await fetch(
              "https://generativelanguage.googleapis.com/v1beta/models/" + models[i] + ":generateContent?key=" + encodeURIComponent(key),
              {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ contents: [{ parts: [{ text: promptText }] }] })
              }
            );
            const d = await r.json().catch(() => ({}));
            const txt = d.candidates && d.candidates[0] && d.candidates[0].content && d.candidates[0].content.parts && d.candidates[0].content.parts[0] && d.candidates[0].content.parts[0].text;
            if (r.ok && txt) return txt.trim();
            lastErr = (d.error && d.error.message) || ("HTTP " + r.status);
          } catch (e) {
            lastErr = (e && e.message) || "Tarmoq xatosi";
          }
        }
        throw new Error(lastErr);
      }

      if (provider === "cohere") {
        const cModels = ["command-a-03-2025", "command-r-plus-08-2024", "command-r-08-2024"];
        let cErr = "Cohere xatosi";
        for (let i = 0; i < cModels.length; i++) {
          try {
            const r2 = await fetch("https://api.cohere.com/compatibility/v1/chat/completions", {
              method: "POST",
              headers: {
                "Content-Type": "application/json",
                "Authorization": "Bearer " + key
              },
              body: JSON.stringify({
                model: cModels[i],
                messages: [{ role: "user", content: promptText }],
                temperature: 0.3
              })
            });
            const d2 = await r2.json().catch(() => ({}));
            if (r2.ok && d2.choices && d2.choices[0] && d2.choices[0].message && d2.choices[0].message.content) {
              return d2.choices[0].message.content.trim();
            }
            cErr = (d2.error && d2.error.message) || d2.message || ("HTTP " + r2.status);
          } catch (e) {
            cErr = (e && e.message) || "Tarmoq xatosi";
          }
        }
        throw new Error(cErr);
      }

      const orModels = ["openrouter/free", "google/gemma-3-27b-it:free", "meta-llama/llama-3.3-70b-instruct:free"];
      const orHeaders = {
        "Content-Type": "application/json",
        "Authorization": "Bearer " + key,
        "X-Title": "Arab Tili Ilova"
      };
      if (window.location && /^https?:\/\//i.test(window.location.origin)) {
        orHeaders["HTTP-Referer"] = window.location.origin;
      }

      let orErr = "OpenRouter xatosi";
      for (let j = 0; j < orModels.length; j++) {
        try {
          const r3 = await fetch("https://openrouter.ai/api/v1/chat/completions", {
            method: "POST",
            headers: orHeaders,
            body: JSON.stringify({
              model: orModels[j],
              messages: [{ role: "user", content: promptText }]
            })
          });
          const d3 = await r3.json().catch(() => ({}));
          if (r3.ok && d3.choices && d3.choices[0] && d3.choices[0].message) {
            const txt = (d3.choices[0].message.content || d3.choices[0].message.reasoning || "").trim();
            if (txt) return txt;
          }
          orErr = (d3.error && d3.error.message) || ("HTTP " + r3.status);
        } catch (e) {
          orErr = (e && e.message) || "Tarmoq xatosi";
        }
      }
      throw new Error(orErr);
    }

    function buildMultiAiHtml(results) {
      return `
        <div style="display:flex;flex-direction:column;gap:12px;">
          ${results.map(item => {
            const borderColor = item.ok ? "#bbf7d0" : "#fecaca";
            const bgColor = item.ok ? "#ffffff" : "#fef2f2";
            const badgeBg = item.ok ? "#dcfce7" : "#fee2e2";
            const badgeColor = item.ok ? "#15803d" : "#dc2626";
            return `
              <div style="border:1px solid ${borderColor};background:${bgColor};border-radius:10px;padding:12px;">
                <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;gap:8px;flex-wrap:wrap;">
                  <strong style="font-size:14px;color:#0f172a;">${escapeHtml(item.label)}</strong>
                  <span style="font-size:11.5px;font-weight:700;padding:2px 9px;border-radius:12px;background:${badgeBg};color:${badgeColor};">
                    ${item.ok ? "Tayyor" : "Xato / Kalit yo‘q"}
                  </span>
                </div>
                <div style="white-space:pre-wrap;line-height:1.55;font-size:13.5px;color:${item.ok ? "#1e293b" : "#b91c1c"};">${escapeHtml(item.text)}</div>
              </div>
            `;
          }).join("")}
        </div>
      `;
    }

    async function evaluateWithAllAIs() {
      const filledKeys = Object.keys(answers).filter(k => (answers[k] || "").trim().length > 0);
      if (!filledKeys.length) {
        aiEvaluation = "Avval kamida bitta savolga arab tilida javob yozing yoki ovoz orqali kiriting.";
        aiIsError = true;
        render();
        return;
      }

      const groqKey = getKeyAnywhere("groqKey", "arab_key_groq");
      const geminiKey = getKeyAnywhere("geminiKey", "arab_key_gemini");
      const cohereKey = getKeyAnywhere("cohereKey", "arab_key_cohere");
      const openrouterKey = getKeyAnywhere("openrouterKey", "arab_key_openrouter");

      if (!groqKey && !geminiKey && !cohereKey && !openrouterKey) {
        aiEvaluation = "Sozlamalar bo‘limida kamida bitta AI (Groq, Gemini, Cohere yoki OpenRouter) kalitini kiriting.";
        aiIsError = true;
        render();
        return;
      }

      isGrading = true;
      aiIsError = false;
      aiEvaluation = `AI modellar javoblaringizni birgalikda tekshirmoqda...`;
      render();

      const p1 = exam.part1 || {};
      const p2 = exam.part2 || {};
      const p3 = exam.part3 || {};

      const promptLines = [
        strategy.aiRolePrompt,
        `Talabaning quyidagi 3 qismli gapirish javoblarini tekshir va o‘zbek tilida batafsil tahlil ber:`,
        ``,
        `--- 1-QISM ---`,
        ...(p1.sub1 || []).map((q, i) => `Savol 1.1.${i + 1}: ${q.question}\nTalaba javobi: ${answers["p1_1_" + i] || "(Javob berilmagan)"}`),
        ...(p1.sub2 || []).map((q, i) => `Savol 1.2.${i + 1}: ${q.question}\nTalaba javobi: ${answers["p1_2_" + i] || "(Javob berilmagan)"}`),
        ``,
        `--- 2-QISM (${p2.topic || "Monolog"}) ---`,
        `Talaba nutqi: ${answers["p2_monologue"] || "(Javob berilmagan)"}`,
        ``,
        `--- 3-QISM (${p3.statement || "Munozara"}) ---`,
        `Talaba nutqi: ${answers["p3_discussion"] || "(Javob berilmagan)"}`,
        ``,
        `Baholashni quyidagi formatda ber:`,
        `1. Umumiy daraja va ${strategy.maxScore} ballik shkalada necha ball olgani.`,
        `2. 4 ta mezon bo‘yicha alohida ball va izoh: (a) Ravonlik va bog‘liqlik, (b) Lug‘at boyligi, (c) Grammatik/E’rob aniqligi, (d) Mavzuni yoritish.`,
        `3. Talabaning arabcha gaplaridagi grammatik/uslubiy xatolar va ularning to‘liq harakatli (tashkil) to‘g‘ri shakli.`
      ];
      const fullPrompt = promptLines.join("\n");

      const targets = [
        { id: "groq", label: "1. Groq AI (Tezkor)", key: groqKey },
        { id: "gemini", label: "2. Google Gemini AI", key: geminiKey },
        { id: "cohere", label: "3. Cohere Command AI", key: cohereKey },
        { id: "openrouter", label: "4. OpenRouter AI", key: openrouterKey }
      ];

      const settled = await Promise.all(
        targets.map(async (t) => {
          if (!t.key) {
            return { label: t.label, ok: false, text: "API kalit kiritilmagan (Sozlamalar bo‘limidan qo‘shishingiz mumkin)." };
          }
          try {
            const ans = await askSingleProvider(t.id, t.key, fullPrompt);
            return { label: t.label, ok: true, text: ans || "Bo‘sh javob qaytdi." };
          } catch (err) {
            return { label: t.label, ok: false, text: err && err.message ? err.message : String(err) };
          }
        })
      );

      aiEvaluation = buildMultiAiHtml(settled);
      aiIsError = false;
      isGrading = false;
      persist();
      render();
    }

    function countAnsweredInPart(partNum) {
      if (partNum === 1) {
        const s1 = (exam.part1 && exam.part1.sub1) ? exam.part1.sub1 : [];
        const s2 = (exam.part1 && exam.part1.sub2) ? exam.part1.sub2 : [];
        const total = s1.length + s2.length;
        let done = 0;
        s1.forEach((_, i) => { if ((answers["p1_1_" + i] || "").trim()) done++; });
        s2.forEach((_, i) => { if ((answers["p1_2_" + i] || "").trim()) done++; });
        return done + "/" + total;
      }
      if (partNum === 2) return (answers["p2_monologue"] || "").trim() ? "1/1" : "0/1";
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
              <span class="g-part-badge">${p1Done}</span>
            </button>
            <button type="button" class="g-part-tab ${activePart === 2 ? "active" : ""}" data-part="2">
              <span>${strategy.partTitles[1]}</span>
              <span class="g-part-badge ${p2Done === "1/1" ? "done" : ""}">${p2Done}</span>
            </button>
            <button type="button" class="g-part-tab ${activePart === 3 ? "active" : ""}" data-part="3">
              <span>${strategy.partTitles[2]}</span>
              <span class="g-part-badge ${p3Done === "1/1" ? "done" : ""}">${p3Done}</span>
            </button>
          </div>

          ${partHtml}

          <div class="g-bottom-bar">
            <div class="g-submit-row">
              <button type="button" class="g-btn-grade" id="g-grade-btn" ${isGrading ? "disabled" : ""}>
                ${isGrading ? "AI modellar tekshirmoqda..." : `🤖 AI Ekspert bilan baholash (${strategy.maxScore} ball)`}
              </button>
              <button type="button" class="g-btn-reset" id="g-reset-btn">${CONFIG.labels.resetBtn}</button>
            </div>
            ${aiEvaluation ? `<div class="g-ai-result ${aiIsError ? "error" : ""}">${aiEvaluation}</div>` : ""}
          </div>
        </div>
      `;

      document.getElementById("g-toggle-tashkil").onclick = () => { showTashkil = !showTashkil; render(); };
      document.getElementById("g-font-dec").onclick = () => { fontSize = Math.max(0.95, Math.round((fontSize - 0.1) * 100) / 100); render(); };
      document.getElementById("g-font-inc").onclick = () => { fontSize = Math.min(1.85, Math.round((fontSize + 0.1) * 100) / 100); render(); };

      containerEl.querySelectorAll(".g-part-tab").forEach(btn => {
        btn.onclick = () => {
          stopAllMediaAndTimers();
          timerMode = "idle";
          timerSec = 0;
          activePart = Number(btn.dataset.part);
          render();
        };
      });

      const p1Btn = document.getElementById("g-start-p1-speak");
      if (p1Btn) p1Btn.onclick = () => startCountdown("speaking", strategy.timers.part1);

      const prepBtn = document.getElementById("g-start-prep");
      if (prepBtn) {
        const sec = activePart === 2 ? strategy.timers.part2Prep : strategy.timers.part3Prep;
        prepBtn.onclick = () => startCountdown("prep", sec);
      }

      const spkBtn = document.getElementById("g-start-speak");
      if (spkBtn) {
        const sec = activePart === 2 ? strategy.timers.part2Speak : strategy.timers.part3Speak;
        spkBtn.onclick = () => startCountdown("speaking", sec);
      }

      const stopBtn = document.getElementById("g-stop-timer");
      if (stopBtn) stopBtn.onclick = stopCountdown;

      containerEl.querySelectorAll(".g-mic-btn").forEach(btn => {
        btn.onclick = () => toggleMicRecording(btn.dataset.micKey);
      });

      containerEl.querySelectorAll(".g-textarea").forEach(ta => {
        const key = ta.id.replace("g-ta-", "");
        ta.oninput = () => { answers[key] = ta.value; persist(); };
      });

      containerEl.querySelectorAll(".g-model-toggle").forEach(btn => {
        btn.onclick = () => { const k = btn.dataset.modelKey; openModels[k] = !openModels[k]; render(); };
      });

      document.getElementById("g-grade-btn").onclick = evaluateWithAllAIs;

      document.getElementById("g-reset-btn").onclick = () => {
        if (!confirm("Gapirish bo‘limidagi barcha javob va AI natijalarini o‘chirasizmi?")) return;
        stopAllMediaAndTimers();
        timerMode = "idle";
        timerSec = 0;
        answers = {};
        aiEvaluation = "";
        aiIsError = false;
        audioBlobsMap = {};
        micStatusMap = {};
        persist();
        render();
      };
    }

    render();
  };
})();
