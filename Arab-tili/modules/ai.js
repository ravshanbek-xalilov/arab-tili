(function () {
  const SHEET_API_URL = "https://script.google.com/macros/s/AKfycbzJbtRbDOOmwfRgdyf6bc1hQoHwlLrz_YBEd571Ozy5cX3Ywh6MtzV9r5mwAXAVBnld/exec";
  const SESSION_KEY = "arab_exam_session_v20";

  const STORAGE = {
    activeAi: "arab_active_ai",
    groqKey: "arab_key_groq",
    geminiKey: "arab_key_gemini",
    cohereKey: "arab_key_cohere",
    openrouterKey: "arab_key_openrouter"
  };

  const LABELS = {
    groq: "Groq AI (Whisper + Tezkor Matn)",
    gemini: "Google Gemini AI",
    cohere: "Cohere Command AI",
    openrouter: "OpenRouter AI"
  };

  let userJustPickedModeAt = 0;

  function cleanKey(val) {
    return String(val || "").replace(/^Bearer\s+/i, "").replace(/\s+/g, "");
  }

  function persistActiveModeEverywhere(modeVal) {
    const chosen = LABELS[modeVal] ? modeVal : "groq";
    localStorage.setItem(STORAGE.activeAi, chosen);
    try {
      const rawSess = localStorage.getItem(SESSION_KEY);
      if (rawSess) {
        const sess = JSON.parse(rawSess);
        if (sess && typeof sess === "object") {
          sess.settings = Object.assign({}, sess.settings || {}, { arab_active_ai: chosen });
          localStorage.setItem(SESSION_KEY, JSON.stringify(sess));
        }
      }
    } catch (e) {}
    return chosen;
  }

  function applySettingsFromCloud(cfg) {
    if (!cfg || typeof cfg !== "object") return;
    const map = [
      ["arab_key_groq", STORAGE.groqKey],
      ["arab_key_gemini", STORAGE.geminiKey],
      ["arab_key_cohere", STORAGE.cohereKey],
      ["arab_key_openrouter", STORAGE.openrouterKey]
    ];
    map.forEach(([srcKey, localKey]) => {
      if (cfg[srcKey] !== undefined) {
        const cleaned = cleanKey(cfg[srcKey]);
        if (cleaned) localStorage.setItem(localKey, cleaned);
        else localStorage.removeItem(localKey);
      }
    });
    if (!localStorage.getItem(STORAGE.activeAi) && cfg.arab_active_ai && LABELS[cfg.arab_active_ai]) {
      localStorage.setItem(STORAGE.activeAi, cfg.arab_active_ai);
    }
  }

  function findAiControls(anchorEl) {
    const scope = (anchorEl && anchorEl.closest && (
      anchorEl.closest(".card, .box, .panel, section, form, div[style*='border']") || anchorEl.parentElement
    )) || document;

    const gEl = document.getElementById("groqKey") || scope.querySelector("input[placeholder*='gsk_']");
    const mEl = document.getElementById("geminiKey") || scope.querySelector("input[placeholder*='Alza']");
    const cEl = document.getElementById("cohereKey") || scope.querySelector("input[placeholder*='Cohere']");
    const oEl = document.getElementById("openrouterKey") || scope.querySelector("input[placeholder*='sk-or']");
    const sel = document.getElementById("activeAiSelect") || scope.querySelector("select");

    return { gEl, mEl, cEl, oEl, sel, scope };
  }

  function getKeys(anchorEl) {
    const { gEl, mEl, cEl, oEl } = findAiControls(anchorEl);
    return {
      groq: (gEl && cleanKey(gEl.value)) || cleanKey(localStorage.getItem(STORAGE.groqKey)),
      gemini: (mEl && cleanKey(mEl.value)) || cleanKey(localStorage.getItem(STORAGE.geminiKey)),
      cohere: (cEl && cleanKey(cEl.value)) || cleanKey(localStorage.getItem(STORAGE.cohereKey)),
      openrouter: (oEl && cleanKey(oEl.value)) || cleanKey(localStorage.getItem(STORAGE.openrouterKey))
    };
  }

  function getActiveMode(anchorEl) {
    const { sel } = findAiControls(anchorEl);
    if (sel && sel.value && LABELS[sel.value]) {
      return sel.value;
    }
    const val = localStorage.getItem(STORAGE.activeAi) || "groq";
    return LABELS[val] ? val : "groq";
  }

  function updateBadge(anchorEl) {
    const badge = document.getElementById("aiStatusBadge");
    if (!badge) return;
    const mode = getActiveMode(anchorEl);
    badge.textContent = "AI: " + (LABELS[mode] || LABELS.groq);
  }

  function loadSettingsToUI() {
    try {
      const sess = JSON.parse(localStorage.getItem(SESSION_KEY) || "null");
      if (sess && sess.settings) applySettingsFromCloud(sess.settings);
    } catch (e) {}

    const keys = getKeys(null);
    const { gEl, mEl, cEl, oEl, sel } = findAiControls(null);

    if (gEl && !gEl.value && keys.groq) gEl.value = keys.groq;
    if (mEl && !mEl.value && keys.gemini) mEl.value = keys.gemini;
    if (cEl && !cEl.value && keys.cohere) cEl.value = keys.cohere;
    if (oEl && !oEl.value && keys.openrouter) oEl.value = keys.openrouter;

    const recentlyPicked = (Date.now() - userJustPickedModeAt) < 2500;
    if (sel && !recentlyPicked) {
      const savedMode = localStorage.getItem(STORAGE.activeAi);
      if (savedMode && LABELS[savedMode] && sel.value !== savedMode) {
        sel.value = savedMode;
      }
    }

    updateBadge(null);
  }

  function showTestBox(text, isErr, anchorBtn) {
    let box = document.getElementById("aiTestResult");
    if (!box) {
      box = document.createElement("div");
      box.id = "aiTestResult";
      box.style.cssText =
        "margin-top:14px;padding:12px 14px;border-radius:11px;font-size:14px;line-height:1.6;white-space:pre-wrap;font-weight:600;word-break:break-word;";
      const parent = (anchorBtn && anchorBtn.parentElement) || document.body;
      parent.insertAdjacentElement("afterend", box);
    }
    box.style.display = "block";
    box.style.background = isErr ? "#fef2f2" : "#f0fdf4";
    box.style.border = isErr ? "1.5px solid #fecaca" : "1.5px solid #86efac";
    box.style.color = isErr ? "#b91c1c" : "#14532d";
    box.textContent = text;
  }

  async function syncKeysToGoogleSheet(chosen, cleanedMap, anchorBtn) {
    try {
      const sess = JSON.parse(localStorage.getItem(SESSION_KEY) || "null");
      if (!sess || !sess.isAdmin || !sess.login || !sess.password) {
        showTestBox("⚠️ Kalit brauzerda saqlandi, lekin admin sessiyasi topilmadi — Google Jadvalga yuborilmadi.", true, anchorBtn);
        return;
      }
      const nextSettings = Object.assign({}, sess.settings || {}, {
        arab_active_ai: chosen,
        arab_key_groq: cleanedMap.groq,
        arab_key_gemini: cleanedMap.gemini,
        arab_key_cohere: cleanedMap.cohere,
        arab_key_openrouter: cleanedMap.openrouter
      });

      const resp = await fetch(SHEET_API_URL, {
        method: "POST",
        headers: { "Content-Type": "text/plain;charset=utf-8" },
        body: JSON.stringify({
          action: "save_settings",
          login: sess.login,
          password: sess.password,
          settings: nextSettings
        })
      });
      const data = await resp.json().catch(() => null);

      if (data && data.ok) {
        sess.settings = data.settings || nextSettings;
        localStorage.setItem(SESSION_KEY, JSON.stringify(sess));
        showTestBox("✅ Sozlamalar saqlandi va Google Jadvalga yozildi! Faol AI: " + LABELS[chosen], false, anchorBtn);
      } else {
        showTestBox("❌ Google Jadvalga yozilmadi: " + ((data && data.error) || "Code.gs ni New version qilib Deploy qiling."), true, anchorBtn);
      }
    } catch (e) {
      showTestBox("❌ Jadval bilan ulanish xatosi: " + (e && e.message ? e.message : String(e)), true, anchorBtn);
    }
  }

  function saveSettingsFromUI(anchorBtn) {
    const { gEl, mEl, cEl, oEl, sel } = findAiControls(anchorBtn);

    const pairs = [
      [gEl, STORAGE.groqKey, "groq"],
      [mEl, STORAGE.geminiKey, "gemini"],
      [cEl, STORAGE.cohereKey, "cohere"],
      [oEl, STORAGE.openrouterKey, "openrouter"]
    ];

    const cleanedMap = getKeys(anchorBtn);

    pairs.forEach(([el, storeKey, propName]) => {
      if (!el) return;
      const cleaned = cleanKey(el.value);
      el.value = cleaned;
      cleanedMap[propName] = cleaned;
      if (cleaned) localStorage.setItem(storeKey, cleaned);
      else localStorage.removeItem(storeKey);
    });

    const chosen = persistActiveModeEverywhere(sel && sel.value);
    updateBadge(anchorBtn);
    showTestBox("⏳ Google Jadvalga saqlanmoqda...", false, anchorBtn);
    syncKeysToGoogleSheet(chosen, cleanedMap, anchorBtn);
  }

  async function fetchGroqAvailableModels(key) {
    try {
      const r = await fetch("https://api.groq.com/openai/v1/models", {
        headers: { "Authorization": "Bearer " + key }
      });
      const d = await r.json().catch(() => ({}));
      if (r.ok && Array.isArray(d.data)) {
        return d.data
          .map(m => m && m.id)
          .filter(id => id && !/whisper|guard|tts|embed|distil-whisper/i.test(id));
      }
    } catch (e) {}
    return [];
  }

  async function callSingleProvider(provider, key, promptText) {
    if (!key) {
      throw new Error((LABELS[provider] || provider) + " uchun API kalit kiritilmagan!");
    }

    if (provider === "groq") {
      const dynamicModels = await fetchGroqAvailableModels(key);
      const preferred = ["llama-3.3-70b-versatile", "qwen/qwen3-32b", "meta-llama/llama-4-scout-17b-16e-instruct", "gemma2-9b-it"];
      const models = Array.from(new Set([...dynamicModels, ...preferred]));

      let lastErr = "Groq xatosi";
      for (let i = 0; i < models.length; i++) {
        try {
          const r = await fetch("https://api.groq.com/openai/v1/chat/completions", {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              "Authorization": "Bearer " + key
            },
            body: JSON.stringify({
              model: models[i],
              messages: [{ role: "user", content: promptText }],
              temperature: 0.3
            })
          });
          const d = await r.json().catch(() => ({}));
          if (r.ok && d.choices && d.choices[0] && d.choices[0].message && d.choices[0].message.content) {
            return d.choices[0].message.content.trim();
          }
          lastErr = (d.error && d.error.message) || d.message || ("HTTP " + r.status);
        } catch (e) {
          lastErr = (e && e.message) || "Tarmoq xatosi";
        }
      }
      throw new Error(lastErr);
    }

    if (provider === "gemini") {
      const models = ["gemini-3.8-flash", "gemini-3.7-flash", "gemini-3-flash-preview", "gemini-2.5-flash"];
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
      const models = ["command-a-03-2025", "command-r-plus-08-2024", "command-r-08-2024"];
      let lastErr = "Cohere xatosi";
      for (let i = 0; i < models.length; i++) {
        try {
          const r = await fetch("https://api.cohere.com/compatibility/v1/chat/completions", {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              "Authorization": "Bearer " + key
            },
            body: JSON.stringify({
              model: models[i],
              messages: [{ role: "user", content: promptText }],
              temperature: 0.3
            })
          });
          const d = await r.json().catch(() => ({}));
          if (r.ok && d.choices && d.choices[0] && d.choices[0].message && d.choices[0].message.content) {
            return d.choices[0].message.content.trim();
          }
          lastErr = (d.error && d.error.message) || d.message || ("HTTP " + r.status);
        } catch (e) {
          lastErr = (e && e.message) || "Tarmoq xatosi";
        }
      }
      throw new Error(lastErr);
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
    for (let i = 0; i < orModels.length; i++) {
      try {
        const r = await fetch("https://openrouter.ai/api/v1/chat/completions", {
          method: "POST",
          headers: orHeaders,
          body: JSON.stringify({
            model: orModels[i],
            messages: [{ role: "user", content: promptText }]
          })
        });
        const d = await r.json().catch(() => ({}));
        if (r.ok && d.choices && d.choices[0] && d.choices[0].message) {
          const txt = (d.choices[0].message.content || d.choices[0].message.reasoning || "").trim();
          if (txt) return txt;
        }
        orErr = (d.error && d.error.message) || ("HTTP " + r.status);
      } catch (e) {
        orErr = (e && e.message) || "Tarmoq xatosi";
      }
    }
    throw new Error(orErr);
  }

  window.askAI = async function (promptText) {
    const keys = getKeys(null);
    const mode = getActiveMode(null);
    return await callSingleProvider(mode, keys[mode], promptText);
  };

  window.getActiveAiLabel = function () {
    return LABELS[getActiveMode(null)] || LABELS.groq;
  };

  async function testSelectedAI(anchorBtn) {
    const keys = getKeys(anchorBtn);
    const mode = getActiveMode(anchorBtn);
    const origLabel = anchorBtn ? anchorBtn.textContent : "AI ni tekshirish";

    if (anchorBtn) {
      anchorBtn.disabled = true;
      anchorBtn.textContent = "⏳ Tekshirilmoqda...";
    }
    showTestBox("⏳ " + LABELS[mode] + " tekshirilmoqda...", false, anchorBtn);

    try {
      const res = await callSingleProvider(mode, keys[mode], "Assalomu alaykum! Qisqa qilib o‘zbek tilida javob ber: Ulanish muvaffaqiyatli.");
      showTestBox("✅ " + LABELS[mode] + " ishlayapti:\n\n" + res, false, anchorBtn);
    } catch (err) {
      showTestBox("❌ Xato (" + LABELS[mode] + "):\n" + (err && err.message ? err.message : String(err)), true, anchorBtn);
    } finally {
      if (anchorBtn) {
        anchorBtn.disabled = false;
        anchorBtn.textContent = origLabel;
      }
    }
  }

  document.addEventListener("click", function (e) {
    const btn = e.target && e.target.closest ? e.target.closest("button") : null;
    if (!btn) return;

    const txt = (btn.innerText || btn.textContent || "").trim();
    if (btn.id === "saveKeysBtn" || /^Saqlash$/i.test(txt)) {
      e.preventDefault();
      e.stopPropagation();
      saveSettingsFromUI(btn);
    } else if (btn.id === "testAiBtn" || /^AI\s*ni\s*tekshirish$/i.test(txt)) {
      e.preventDefault();
      e.stopPropagation();
      testSelectedAI(btn);
    }
  }, true);

  function handleModeSelection(target) {
    if (!target || target.tagName !== "SELECT") return;
    if (target.id !== "activeAiSelect" && !LABELS[target.value]) return;
    userJustPickedModeAt = Date.now();
    persistActiveModeEverywhere(target.value);
    updateBadge(target);
  }

  document.addEventListener("change", function (e) {
    handleModeSelection(e.target);
  });

  document.addEventListener("input", function (e) {
    handleModeSelection(e.target);
  });

  function init() {
    loadSettingsToUI();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
  setInterval(loadSettingsToUI, 800);
})();
