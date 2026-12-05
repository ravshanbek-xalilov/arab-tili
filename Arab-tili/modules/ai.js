(function () {
  const STORAGE = {
    activeAi: "arab_active_ai",
    groqKey: "arab_key_groq",
    geminiKey: "arab_key_gemini",
    cohereKey: "arab_key_cohere",
    openrouterKey: "arab_key_openrouter"
  };

  const LABELS = {
    groq: "Groq AI (Whisper + LLM)",
    gemini: "Google Gemini AI",
    cohere: "Cohere Command AI",
    openrouter: "OpenRouter AI"
  };

  function cleanKey(val) {
    return String(val || "").replace(/^Bearer\s+/i, "").replace(/\s+/g, "");
  }

  function getKeys() {
    const gEl = document.getElementById("groqKey");
    const mEl = document.getElementById("geminiKey");
    const cEl = document.getElementById("cohereKey");
    const oEl = document.getElementById("openrouterKey");

    return {
      groq: (gEl && cleanKey(gEl.value)) || cleanKey(localStorage.getItem(STORAGE.groqKey)),
      gemini: (mEl && cleanKey(mEl.value)) || cleanKey(localStorage.getItem(STORAGE.geminiKey)),
      cohere: (cEl && cleanKey(cEl.value)) || cleanKey(localStorage.getItem(STORAGE.cohereKey)),
      openrouter: (oEl && cleanKey(oEl.value)) || cleanKey(localStorage.getItem(STORAGE.openrouterKey))
    };
  }

  function getActiveMode() {
    const sel = document.getElementById("activeAiSelect");
    const val = (sel && sel.value) || localStorage.getItem(STORAGE.activeAi) || "groq";
    return LABELS[val] ? val : "groq";
  }

  function updateBadge() {
    const badge = document.getElementById("aiStatusBadge");
    if (!badge) return;
    const mode = getActiveMode();
    badge.textContent = "AI: " + (LABELS[mode] || LABELS.groq);
  }

  function watchBadge() {
    const badge = document.getElementById("aiStatusBadge");
    if (!badge || typeof MutationObserver === "undefined") return;
    const obs = new MutationObserver(() => {
      if (badge.textContent && badge.textContent.includes("Mistral")) {
        updateBadge();
      }
    });
    obs.observe(badge, { childList: true, characterData: true, subtree: true });
  }

  function loadSettingsToUI() {
    const keys = getKeys();
    const gEl = document.getElementById("groqKey");
    const mEl = document.getElementById("geminiKey");
    const cEl = document.getElementById("cohereKey");
    const oEl = document.getElementById("openrouterKey");
    const sel = document.getElementById("activeAiSelect");

    if (gEl) gEl.value = keys.groq;
    if (mEl) mEl.value = keys.gemini;
    if (cEl) cEl.value = keys.cohere;
    if (oEl) oEl.value = keys.openrouter;

    if (sel) {
      const savedMode = localStorage.getItem(STORAGE.activeAi);
      sel.value = (savedMode && LABELS[savedMode]) ? savedMode : "groq";
    }

    updateBadge();
  }

  function saveSettingsFromUI() {
    const gEl = document.getElementById("groqKey");
    const mEl = document.getElementById("geminiKey");
    const cEl = document.getElementById("cohereKey");
    const oEl = document.getElementById("openrouterKey");
    const sel = document.getElementById("activeAiSelect");

    const pairs = [
      [gEl, STORAGE.groqKey],
      [mEl, STORAGE.geminiKey],
      [cEl, STORAGE.cohereKey],
      [oEl, STORAGE.openrouterKey]
    ];

    pairs.forEach(([el, storeKey]) => {
      if (!el) return;
      const cleaned = cleanKey(el.value);
      el.value = cleaned;
      if (cleaned) localStorage.setItem(storeKey, cleaned);
      else localStorage.removeItem(storeKey);
    });

    const chosen = (sel && LABELS[sel.value]) ? sel.value : "groq";
    localStorage.setItem(STORAGE.activeAi, chosen);

    updateBadge();
    showTestBox("✅ Sozlamalar saqlandi! Faol AI: " + LABELS[chosen], false);
  }

  function showTestBox(text, isErr) {
    const box = document.getElementById("aiTestResult");
    if (!box) return;
    box.style.display = "block";
    box.style.background = isErr ? "#fef2f2" : "#f0fdf4";
    box.style.border = isErr ? "1px solid #fecaca" : "1px solid #bbf7d0";
    box.style.color = isErr ? "#b91c1c" : "#14532d";
    box.textContent = text;
  }

  async function callSingleProvider(provider, key, promptText) {
    if (!key) throw new Error((LABELS[provider] || provider) + " uchun API kalit kiritilmagan.");

    if (provider === "groq") {
      const models = ["llama-3.3-70b-versatile", "qwen/qwen3-32b", "openai/gpt-oss-120b"];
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

  // Gapirish, Yozuv va barcha bo'limlar faqat tanlangan bitta AI ni chaqiradi
  window.askAI = async function (promptText) {
    const keys = getKeys();
    const mode = getActiveMode();
    return await callSingleProvider(mode, keys[mode], promptText);
  };

  window.getActiveAiLabel = function () {
    return LABELS[getActiveMode()] || LABELS.groq;
  };

  async function testSelectedAI() {
    const btn = document.getElementById("testAiBtn");
    const mode = getActiveMode();
    if (btn) btn.disabled = true;
    showTestBox("⏳ " + LABELS[mode] + " tekshirilmoqda...", false);

    try {
      const res = await window.askAI("Assalomu alaykum! Qisqa qilib o‘zbek tilida javob ber: Ulanish muvaffaqiyatli.");
      showTestBox("✅ " + LABELS[mode] + ":\n\n" + res, false);
    } catch (err) {
      showTestBox("❌ " + (err && err.message ? err.message : String(err)), true);
    } finally {
      if (btn) btn.disabled = false;
    }
  }

  function init() {
    loadSettingsToUI();
    watchBadge();

    const saveBtn = document.getElementById("saveKeysBtn");
    if (saveBtn) saveBtn.addEventListener("click", saveSettingsFromUI);

    const testBtn = document.getElementById("testAiBtn");
    if (testBtn) testBtn.addEventListener("click", testSelectedAI);

    const sel = document.getElementById("activeAiSelect");
    if (sel) {
      sel.addEventListener("change", () => {
        localStorage.setItem(STORAGE.activeAi, sel.value);
        updateBadge();
      });
    }
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
