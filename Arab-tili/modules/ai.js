(function () {
  const STORAGE = {
    activeAi: "arab_active_ai",
    groqKey: "arab_key_groq",
    geminiKey: "arab_key_gemini",
    cohereKey: "arab_key_cohere",
    openrouterKey: "arab_key_openrouter"
  };

  const LABELS = {
    all4: "4 ta AI (Groq, Gemini, Cohere, OpenRouter)",
    groq: "Groq AI (Whisper + LLM)",
    gemini: "Google Gemini AI",
    cohere: "Cohere Command AI",
    openrouter: "OpenRouter AI"
  };

  function cleanKey(val) {
    return String(val || "").replace(/^Bearer\s+/i, "").replace(/\s+/g, "");
  }

  function escapeHtml(str) {
    return String(str || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;");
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
    const val = (sel && sel.value) || localStorage.getItem(STORAGE.activeAi) || "all4";
    return LABELS[val] ? val : "all4";
  }

  function updateBadge() {
    const badge = document.getElementById("aiStatusBadge");
    if (!badge) return;
    const mode = getActiveMode();
    badge.textContent = "AI: " + (LABELS[mode] || LABELS.all4);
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
      if (!sel.querySelector('option[value="all4"]')) {
        const opt = document.createElement("option");
        opt.value = "all4";
        opt.textContent = "4 ta AI birgalikda (Groq + Gemini + Cohere + OpenRouter)";
        sel.insertBefore(opt, sel.firstChild);
      }
      const savedMode = localStorage.getItem(STORAGE.activeAi);
      sel.value = (savedMode && LABELS[savedMode]) ? savedMode : "all4";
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

    if (sel) {
      localStorage.setItem(STORAGE.activeAi, sel.value || "all4");
    }

    updateBadge();
    showTestBox("✅ Sozlamalar saqlandi! Endi Gapirish va Yozuv bo‘limlari 4 ta AI bilan ishlaydi.", false);
  }

  function showTestBox(htmlOrText, isErr, isHtml) {
    const box = document.getElementById("aiTestResult");
    if (!box) return;
    box.style.display = "block";
    box.style.background = isErr ? "#fef2f2" : "#f0fdf4";
    box.style.border = isErr ? "1px solid #fecaca" : "1px solid #bbf7d0";
    box.style.color = isErr ? "#b91c1c" : "#14532d";
    if (isHtml) box.innerHTML = htmlOrText;
    else box.textContent = htmlOrText;
  }

  async function callSingleProvider(provider, key, promptText) {
    if (!key) throw new Error("Kalit kiritilmagan");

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

  function formatAllResultsText(results) {
    return results.map(item => {
      const icon = item.ok ? "✅" : "⚠️";
      return `==============================\n${icon} ${item.label}\n==============================\n${item.text}`;
    }).join("\n\n");
  }

  // Gapirish, Yozuv va boshqa barcha bo'limlar uchun umumiy funksiya
  window.askAI = async function (promptText) {
    const keys = getKeys();
    const mode = getActiveMode();

    if (!keys.groq && !keys.gemini && !keys.cohere && !keys.openrouter) {
      throw new Error("Sozlamalar bo‘limida kamida bitta AI (Groq, Gemini, Cohere yoki OpenRouter) kalitini kiriting.");
    }

    if (mode !== "all4") {
      return await callSingleProvider(mode, keys[mode], promptText);
    }

    const targets = [
      { id: "groq", label: "1. Groq AI (Tezkor)", key: keys.groq },
      { id: "gemini", label: "2. Google Gemini AI", key: keys.gemini },
      { id: "cohere", label: "3. Cohere Command AI", key: keys.cohere },
      { id: "openrouter", label: "4. OpenRouter AI", key: keys.openrouter }
    ];

    const settled = await Promise.all(
      targets.map(async (t) => {
        if (!t.key) {
          return { label: t.label, ok: false, text: "API kalit kiritilmagan." };
        }
        try {
          const ans = await callSingleProvider(t.id, t.key, promptText);
          return { label: t.label, ok: true, text: ans };
        } catch (err) {
          return { label: t.label, ok: false, text: err && err.message ? err.message : String(err) };
        }
      })
    );

    return formatAllResultsText(settled);
  };

  async function testAllAIs() {
    const btn = document.getElementById("testAiBtn");
    if (btn) btn.disabled = true;
    showTestBox("⏳ 4 ta AI ulanishi tekshirilmoqda...", false);

    try {
      const res = await window.askAI("Assalomu alaykum! Qisqa qilib o‘zbek tilida javob ber: Ulanish muvaffaqiyatli.");
      showTestBox(res, false);
    } catch (err) {
      showTestBox("❌ " + (err && err.message ? err.message : String(err)), true);
    } finally {
      if (btn) btn.disabled = false;
    }
  }

  function init() {
    loadSettingsToUI();

    const saveBtn = document.getElementById("saveKeysBtn");
    if (saveBtn) saveBtn.addEventListener("click", saveSettingsFromUI);

    const testBtn = document.getElementById("testAiBtn");
    if (testBtn) testBtn.addEventListener("click", testAllAIs);

    const sel = document.getElementById("activeAiSelect");
    if (sel) sel.addEventListener("change", updateBadge);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
