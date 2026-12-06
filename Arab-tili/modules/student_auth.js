(function () {
  const SHEET_API_URL = "https://script.google.com/macros/s/AKfycbxCR_-cuCVZ-M6aOqgNBhIjxeYi-cPX1S82uV2Use6Z5d1I-fTHliNA1RIASf6SY3DD/exec";

  const SESSION_KEY = "arab_logged_student_v4";

  function normalizeNameNewAlphabet(str) {
    let s = String(str || "").trim().toLowerCase();
    s = s.replace(/[‘’`ʻʼ´′']/g, "'");
    s = s.replace(/o'/g, "ŏ").replace(/g'/g, "ğ");
    s = s.replace(/sh/g, "ş").replace(/ch/g, "ç");
    s = s.replace(/\s+/g, "_").replace(/^_+|_+$/g, "");
    return s;
  }

  function getActiveSystem() {
    return window.CURRENT_EXAM_SYSTEM || "Milliy CEFR";
  }

  function getActiveDarajaLevel() {
    return localStorage.getItem("arab_daraja_lvl") || "A1";
  }

  function getSession() {
    try {
      return JSON.parse(localStorage.getItem(SESSION_KEY) || "null");
    } catch (e) {
      return null;
    }
  }

  function setSession(dataObj) {
    if (dataObj) {
      localStorage.setItem(SESSION_KEY, JSON.stringify(dataObj));
    } else {
      localStorage.removeItem(SESSION_KEY);
    }
    renderTopStudentBar();
  }

  async function apiCall(payload) {
    const resp = await fetch(SHEET_API_URL, {
      method: "POST",
      headers: { "Content-Type": "text/plain;charset=utf-8" },
      body: JSON.stringify(payload)
    });
    return await resp.json();
  }

  // Test yakunida ballni bazaga yuborish
  window.submitStudentScore = async function (section, score, systemName) {
    const sess = getSession();
    if (!sess) return null;
    const sys = systemName || getActiveSystem();
    const lvl = getActiveDarajaLevel();

    try {
      const res = await apiCall({
        action: "save_score",
        login: sess.login,
        password: sess.password,
        section: section,
        score: Number(score) || 0,
        system: sys,
        level: lvl
      });
      if (res && res.ok && res.systems) {
        setSession({
          login: sess.login,
          password: sess.password,
          systems: res.systems
        });
      } else if (res && !res.ok) {
        setSession(null);
        showLoginGate(res.error);
      }
      return res;
    } catch (e) {
      return null;
    }
  };

  let lastSentSignature = "";
  function startAutoScoreWatcher() {
    const TAB_TO_SECTION = {
      "sec-tarjima": "oqish",
      "sec-tinglash": "tinglash",
      "sec-gapirish": "gapirish",
      "sec-kitaba": "yozish",
      "sec-grammatika": "grammatika"
    };

    const observer = new MutationObserver(() => {
      const activeSec = document.querySelector(".section-view.active");
      if (!activeSec) return;
      const sectionKey = TAB_TO_SECTION[activeSec.id];
      if (!sectionKey) return;

      const text = activeSec.innerText || "";
      const m =
        text.match(/\((\d+(?:\.\d+)?)\s*\/\s*\d+\s*ball/i) ||
        text.match(/(\d+(?:\.\d+)?)\s*\/\s*\d+\s*ball/i) ||
        text.match(/(?:Jami\s*ball|Umumiy\s*ball|Natija\s*ball|Ball)\s*[:\-]\s*(\d+(?:\.\d+)?)/i);

      if (!m) return;
      const score = Number(m[1]);
      if (isNaN(score)) return;

      const sys = getActiveSystem();
      const lvl = getActiveDarajaLevel();
      const sig = `${sectionKey}|${score}|${sys}|${lvl}`;
      if (sig === lastSentSignature) return;
      lastSentSignature = sig;

      window.submitStudentScore(sectionKey, score, sys);
    });

    observer.observe(document.body, { childList: true, subtree: true, characterData: true });
  }

  function renderTopStudentBar() {
    // Agar eski topbar tugmasi qolgan bo'lsa olib tashlaymiz
    const oldTopPill = document.getElementById("studentAuthPill");
    if (oldTopPill) oldTopPill.remove();

    const brandEl = document.querySelector("aside .brand");
    if (!brandEl) return;

    const sess = getSession();
    if (!sess || !sess.systems) {
      brandEl.innerHTML = "📚 Arab Tili";
      brandEl.style.cssText = "";
      brandEl.onclick = null;
      return;
    }

    const sys = getActiveSystem();
    const st = sess.systems[sys] || sess.systems["Milliy CEFR"];
    const upperName = String(sess.login || "").replace(/_/g, " ").toUpperCase();

    brandEl.style.cssText =
      "display:flex;align-items:center;justify-content:space-between;gap:8px;width:100%;padding:8px 11px;border-radius:12px;background:linear-gradient(135deg,#0f766e,#0d9488);color:#ffffff;cursor:pointer;box-shadow:0 3px 10px rgba(15,118,110,0.28);margin-bottom:2px;";
    brandEl.onclick = showProfileCard;
    brandEl.title = "Natijalarni ko‘rish uchun bosing";

    brandEl.innerHTML = `
      <span style="font-size:15px;font-weight:900;letter-spacing:0.6px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">
        👤 ${upperName}
      </span>
      <span style="background:#facc15;color:#0f172a;padding:3px 9px;border-radius:9px;font-size:13px;font-weight:900;white-space:nowrap;flex-shrink:0;box-shadow:0 1px 4px rgba(0,0,0,0.18);">
        ${st.level} (${st.total} ball)
      </span>
    `;
  }

  document.addEventListener("click", function (e) {
    if (e.target && e.target.closest(".sys-btn")) {
      setTimeout(renderTopStudentBar, 30);
    }
  });

  function showProfileCard() {
    const sess = getSession();
    if (!sess || !sess.systems) return showLoginGate();

    const sys = getActiveSystem();
    const st = sess.systems[sys] || sess.systems["Milliy CEFR"];
    const upperName = String(sess.login || "").replace(/_/g, " ").toUpperCase();

    let modal = document.getElementById("stProfileModal");
    if (!modal) {
      modal = document.createElement("div");
      modal.id = "stProfileModal";
      modal.style.cssText =
        "position:fixed;inset:0;background:rgba(15,23,42,.55);display:flex;align-items:center;justify-content:center;padding:16px;z-index:300;";
      document.body.appendChild(modal);
    }
    modal.style.display = "flex";
    modal.innerHTML = `
      <div style="background:#fff;border-radius:16px;max-width:410px;width:100%;padding:20px;box-shadow:0 15px 35px rgba(0,0,0,.25);">
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;">
          <h3 style="margin:0;font-size:17px;">🎓 ${sys} natijasi</h3>
          <button type="button" id="closeProfBtn" style="border:none;background:#f1f5f9;border-radius:8px;padding:4px 10px;cursor:pointer;font-weight:700;">✕</button>
        </div>
        <div style="font-size:14.5px;margin-bottom:8px;"><b>O‘quvchi:</b> <b>${upperName}</b></div>
        <div style="background:#f8fafc;border:1px solid #e2e8f0;border-radius:10px;padding:10px 12px;font-size:13.5px;line-height:1.75;margin-bottom:10px;">
          📖 O‘qib tushunish: <b>${st.oqish}</b><br/>
          🎧 Eshitib tushunish: <b>${st.tinglash}</b><br/>
          🎙️ Gapirish mahorati: <b>${st.gapirish}</b><br/>
          ✍️ Yozuv mahorati: <b>${st.yozish}</b>
          ${sys === "Attanal" ? `<br/>📐 Grammatika: <b>${st.grammatika || 0}</b>` : ""}
        </div>
        <div style="background:#f0fdfa;border:1px solid #99f6e4;border-radius:10px;padding:10px 12px;font-size:14.5px;color:#0f766e;margin-bottom:12px;">
          🏆 Jami ball: <b>${st.total}</b> — Baho: <b>${st.level}</b>
        </div>
        <button type="button" id="logoutStudentBtn"
          style="width:100%;padding:9px;border:none;border-radius:8px;background:#dc2626;color:#fff;font-weight:700;cursor:pointer;">
          Chiqish (Boshqa o‘quvchi kirishi)
        </button>
      </div>
    `;

    document.getElementById("closeProfBtn").onclick = () => { modal.style.display = "none"; };
    document.getElementById("logoutStudentBtn").onclick = () => {
      modal.style.display = "none";
      setSession(null);
      showLoginGate();
    };
  }

  function showLoginGate(initialErr) {
    let gate = document.getElementById("studentLoginGate");
    if (!gate) {
      gate = document.createElement("div");
      gate.id = "studentLoginGate";
      gate.style.cssText =
        "position:fixed;inset:0;background:rgba(15,23,42,.85);backdrop-filter:blur(5px);display:flex;align-items:center;justify-content:center;padding:16px;z-index:9999;";
      document.body.appendChild(gate);
    }

    gate.style.display = "flex";
    gate.innerHTML = `
      <div style="background:#fff;border-radius:18px;max-width:390px;width:100%;padding:24px;box-shadow:0 20px 45px rgba(0,0,0,.35);">
        <div style="text-align:center;margin-bottom:16px;">
          <div style="font-size:32px;">🔐</div>
          <h2 style="margin:6px 0 4px;font-size:20px;font-weight:800;color:#0f172a;letter-spacing:0.5px;">CEFR IMTIXONI</h2>
          <p style="margin:0;font-size:13px;color:#64748b;">Faqat ro‘yxatga kiritilgan o‘quvchilar kira oladi</p>
        </div>

        <label style="display:block;font-size:13px;font-weight:600;color:#334155;margin-bottom:4px;">
          Login:
        </label>
        <input type="text" id="loginUserField" placeholder="Ismingizni kiriting" autocomplete="off"
          style="width:100%;padding:10px 12px;border:1.5px solid #cbd5e1;border-radius:10px;font-size:14px;margin-bottom:12px;" />

        <label style="display:block;font-size:13px;font-weight:600;color:#334155;margin-bottom:4px;">
          Parol:
        </label>
        <input type="password" id="loginPassField" placeholder="Tug'ilgan yilingizni kiriting" inputmode="numeric"
          style="width:100%;padding:10px 12px;border:1.5px solid #cbd5e1;border-radius:10px;font-size:14px;margin-bottom:14px;" />

        <div id="loginGateError" style="display:${initialErr ? "block" : "none"};background:#fef2f2;color:#dc2626;border:1px solid #fecaca;padding:9px 11px;border-radius:8px;font-size:13px;margin-bottom:12px;">
          ${initialErr || ""}
        </div>

        <button type="button" id="loginSubmitBtn"
          style="width:100%;padding:11px;border:none;border-radius:10px;background:#0f766e;color:#fff;font-size:15px;font-weight:700;cursor:pointer;">
          Test oynasiga kirish
        </button>
      </div>
    `;

    const loginInp = document.getElementById("loginUserField");
    const passInp = document.getElementById("loginPassField");
    const errBox = document.getElementById("loginGateError");
    const btn = document.getElementById("loginSubmitBtn");

    async function doLogin() {
      const login = normalizeNameNewAlphabet(loginInp.value);
      const password = passInp.value.replace(/\D/g, "").trim();
      errBox.style.display = "none";

      if (!login || !password) {
        errBox.textContent = "Ismingiz va tug'ilgan yilingizni kiriting.";
        errBox.style.display = "block";
        return;
      }

      btn.disabled = true;
      btn.textContent = "Tekshirilmoqda...";

      try {
        const res = await apiCall({
          action: "login",
          login,
          password,
          system: getActiveSystem(),
          level: getActiveDarajaLevel()
        });
        if (!res || !res.ok) {
          errBox.textContent = (res && res.error) || "Kirish rad etildi.";
          errBox.style.display = "block";
          return;
        }
        setSession({
          login,
          password,
          systems: res.systems
        });
        gate.style.display = "none";
      } catch (err) {
        errBox.textContent = "Ulanish xatosi: " + err.message;
        errBox.style.display = "block";
      } finally {
        btn.disabled = false;
        btn.textContent = "Test oynasiga kirish";
      }
    }

    btn.onclick = doLogin;
    passInp.addEventListener("keydown", (e) => { if (e.key === "Enter") doLogin(); });
  }

  async function boot() {
    startAutoScoreWatcher();
    const sess = getSession();
    if (sess && sess.login && sess.password) {
      renderTopStudentBar();
      try {
        const check = await apiCall({
          action: "login",
          login: sess.login,
          password: sess.password,
          system: getActiveSystem(),
          level: getActiveDarajaLevel()
        });
        if (!check || !check.ok) {
          setSession(null);
          showLoginGate((check && check.error) || "Kirish huquqingiz bekor qilingan.");
        } else {
          setSession({
            login: sess.login,
            password: sess.password,
            systems: check.systems
          });
        }
      } catch (e) {}
    } else {
      showLoginGate();
    }
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot);
  } else {
    boot();
  }
})();
