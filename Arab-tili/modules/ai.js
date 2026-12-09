(function () {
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

  function cleanKey(val) {
    return String(val || "").replace(/^Bearer\s+/i, "").replace(/\s+/g, "");
  }

  function findInputsAndSelect() {
    const gEl = document.getElementById("groqKey");
    const mEl = document.getElementById("geminiKey");
    const cEl = document.getElementById("cohereKey");
    const oEl = document.getElementById("openrouterKey");
    const sel = document.getElementById("activeAiSelect");
    return { gEl, mEl, cEl, oEl, sel };
  }

  function getKeys() {
    const { gEl, mEl, cEl, oEl } = findInputsAndSelect();
    return {
      groq: (gEl && cleanKey(gEl.value)) || cleanKey(localStorage.getItem(STORAGE.groqKey)),
      gemini: (mEl && cleanKey(mEl.value)) || cleanKey(localStorage.getItem(STORAGE.geminiKey)),
      cohere: (cEl && cleanKey(cEl.value)) || cleanKey(localStorage.getItem(STORAGE.cohereKey)),
      openrouter: (oEl && cleanKey(oEl.value)) || cleanKey(localStorage.getItem(STORAGE.openrouterKey))
    };
  }

  function getActiveMode() {
    const { sel } = findInputsAndSelect();
    const val = (sel && sel.value) || localStorage.getItem(STORAGE.activeAi) || "groq";
    return LABELS[val] ? val : "groq";
  }

  function updateBadge() {
    const badge = document.getElementById("aiStatusBadge");
    if (!badge) return;
    const mode = getActiveMode();
    badge.textContent = "AI: " + (LABELS[mode] || LABELS.groq);
  }

  function loadSettingsToUI() {
    const keys = getKeys();
    const { gEl, mEl, cEl, oEl, sel } = findInputsAndSelect();

    if (gEl && !gEl.value) gEl.value = keys.groq;
    if (mEl && !mEl.value) mEl.value = keys.gemini;
    if (cEl && !cEl.value) cEl.value = keys.cohere;
    if (oEl && !oEl.value) oEl.value = keys.openrouter;

    if (sel) {
      const savedMode = localStorage.getItem(STORAGE.activeAi);
      sel.value = (savedMode && LABELS[savedMode]) ? savedMode : "groq";
    }

    updateBadge();
  }

  function ensureTestBox(anchorBtn) {
    let box = document.getElementById("aiTestResult");
    if (!box) {
      box = document.createElement("div");
      box.id = "aiTestResult";
      box.style.cssText =
        "margin-top:14px;padding:12px 14px;border-radius:11px;font-size:14px;line-height:1.6;white-space:pre-wrap;font-weight:600;";
      const parent = (anchorBtn && anchorBtn.parentElement) || document.getElementById("sec-sozlamalar");
      if (parent) {
        parent.insertAdjacentElement("afterend", box);
      } else {
        document.body.appendChild(box);
      }
    }
    return box;
  }

  function showTestBox(text, isErr, anchorBtn) {
    const box = ensureTestBox(anchorBtn);
    box.style.display = "block";
    box.style.background = isErr ? "#fef2f2" : "#f0fdf4";
    box.style.border = isErr ? "1.5px solid #fecaca" : "1.5px solid #86efac";
    box.style.color = isErr ? "#b91c1c" : "#14532d";
    box.textContent = text;
  }

  function saveSettingsFromUI(anchorBtn) {
    const { gEl, mEl, cEl, oEl, sel } = findInputsAndSelect();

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
    showTestBox("✅ Sozlamalar muvaffaqiyatli saqlandi! Faol AI: " + LABELS[chosen], false, anchorBtn);
  }

  async function callSingleProvider(provider, key, promptText) {
    if (!key) {
      throw new Error((LABELS[provider] || provider) + " uchun API kalit kiritilmagan!");
    }

    if (provider === "groq") {
      const models = ["llama-3.3-70b-versatile", "qwen/qwen3-32b", "llama-3.1-8b-instant"];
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
      const models = ["gemini-2.5-flash", "gemini-2.0-flash"];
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
    const keys = getKeys();
    const mode = getActiveMode();
    return await callSingleProvider(mode, keys[mode], promptText);
  };

  window.getActiveAiLabel = function () {
    return LABELS[getActiveMode()] || LABELS.groq;
  };

  async function testSelectedAI(anchorBtn) {
    const btn = anchorBtn || document.getElementById("testAiBtn");
    const mode = getActiveMode();
    const origLabel = btn ? btn.textContent : "AI ni tekshirish";
    if (btn) {
      btn.disabled = true;
      btn.textContent = "⏳ Tekshirilmoqda...";
    }
    showTestBox("⏳ " + LABELS[mode] + " tekshirilmoqda...", false, btn);

    try {
      const res = await window.askAI("Assalomu alaykum! Qisqa qilib o‘zbek tilida javob ber: Ulanish muvaffaqiyatli.");
      showTestBox("✅ " + LABELS[mode] + " ishlayapti:\n\n" + res, false, btn);
    } catch (err) {
      showTestBox("❌ Xato (" + LABELS[mode] + "):\n" + (err && err.message ? err.message : String(err)), true, btn);
    } finally {
      if (btn) {
        btn.disabled = false;
        btn.textContent = origLabel;
      }
    }
  }

  // Har qanday holatda ham "Saqlash" va "AI ni tekshirish" tugmalarini ushlash
  document.addEventListener("click", function (e) {
    const btn = e.target && e.target.closest ? e.target.closest("button") : null;
    if (!btn) return;

    const txt = (btn.innerText || "").trim();
    const inAiCard = btn.closest("#sec-sozlamalar") || document.getElementById("groqKey");
    if (!inAiCard) return;

    if (btn.id === "saveKeysBtn" || /^Saqlash$/i.test(txt)) {
      e.preventDefault();
      saveSettingsFromUI(btn);
    } else if (btn.id === "testAiBtn" || /AI\s*ni\s*tekshirish/i.test(txt)) {
      e.preventDefault();
      testSelectedAI(btn);
    }
  }, true);

  document.addEventListener("change", function (e) {
    if (e.target && e.target.id === "activeAiSelect") {
      localStorage.setItem(STORAGE.activeAi, e.target.value);
      updateBadge();
    }
  });

  function init() {
    loadSettingsToUI();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
  setTimeout(loadSettingsToUI, 400);
})();
