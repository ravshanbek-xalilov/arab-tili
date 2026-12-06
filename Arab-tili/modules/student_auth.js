(function () {
  const SHEET_API_URL = "https://script.google.com/macros/s/AKfycbyFIsfIFoPC_sbRN07zUkIBG94TsyHVUagXXD_3kb3qUYpdsLHB17IDAAdLhUMHKAs8/exec";

  const SESSION_KEY = "arab_exam_session_v5";
  const ACTIVE_ATTEMPT_KEY = "arab_active_attempt_v5";

  const SYSTEM_SECTIONS = {
    "Milliy CEFR": [
      { key: "oqish", tab: "tarjima", secId: "sec-tarjima", title: "1. O‘qib tushunish", ar: "فَهْمُ الْمَقْرُوءِ", icon: "📖" },
      { key: "tinglash", tab: "tinglash", secId: "sec-tinglash", title: "2. Eshitib tushunish", ar: "فَهْمُ الْمَسْمُوعِ", icon: "🎧" },
      { key: "gapirish", tab: "gapirish", secId: "sec-gapirish", title: "3. Gapirish mahorati", ar: "مَهَارَةُ التَّحَدُّثِ", icon: "🎙️" },
      { key: "yozish", tab: "kitaba", secId: "sec-kitaba", title: "4. Yozuv mahorati", ar: "مَهَارَةُ الْكِتَابَةِ", icon: "✍️" }
    ],
    "Attanal": [
      { key: "oqish", tab: "tarjima", secId: "sec-tarjima", title: "1. O‘qib tushunish", ar: "فَهْمُ الْمَقْرُوءِ", icon: "📖" },
      { key: "tinglash", tab: "tinglash", secId: "sec-tinglash", title: "2. Eshitib tushunish", ar: "فَهْمُ الْمَسْمُوعِ", icon: "🎧" },
      { key: "gapirish", tab: "gapirish", secId: "sec-gapirish", title: "3. Gapirish mahorati", ar: "مَهَارَةُ التَّحَدُّثِ", icon: "🎙️" },
      { key: "yozish", tab: "kitaba", secId: "sec-kitaba", title: "4. Yozuv mahorati", ar: "مَهَارَةُ الْكِتَابَةِ", icon: "✍️" },
      { key: "grammatika", tab: "grammatika", secId: "sec-grammatika", title: "5. Grammatika", ar: "الْقَوَاعِدُ", icon: "📐" }
    ],
    "Darajaviy": [
      { key: "oqish", tab: "tarjima", secId: "sec-tarjima", title: "1. O‘qib tushunish", ar: "فَهْمُ الْمَقْرُوءِ", icon: "📖" },
      { key: "tinglash", tab: "tinglash", secId: "sec-tinglash", title: "2. Eshitib tushunish", ar: "فَهْمُ الْمَسْمُوعِ", icon: "🎧" },
      { key: "gapirish", tab: "gapirish", secId: "sec-gapirish", title: "3. Gapirish mahorati", ar: "مَهَارَةُ التَّحَدُّثِ", icon: "🎙️" },
      { key: "yozish", tab: "kitaba", secId: "sec-kitaba", title: "4. Yozuv mahorati", ar: "مَهَارَةُ الْكِتَابَةِ", icon: "✍️" },
      { key: "grammatika", tab: "grammatika", secId: "sec-grammatika", title: "5. Grammatika", ar: "الْقَوَاعِدُ", icon: "📐" }
    ]
  };

  function normalizeName(str) {
    let s = String(str || "").trim().toLowerCase();
    s = s.replace(/[‘’`ʻʼ´′']/g, "'");
    s = s.replace(/o'/g, "ŏ").replace(/g'/g, "ğ");
    s = s.replace(/sh/g, "ş").replace(/ch/g, "ç");
    s = s.replace(/\s+/g, "_").replace(/^_+|_+$/g, "");
    return s;
  }

  function getSession() {
    try { return JSON.parse(localStorage.getItem(SESSION_KEY) || "null"); } catch (e) { return null; }
  }
  function setSession(obj) {
    if (obj) localStorage.setItem(SESSION_KEY, JSON.stringify(obj));
    else localStorage.removeItem(SESSION_KEY);
    renderBrandHeader();
  }

  function getAttempt() {
    try { return JSON.parse(localStorage.getItem(ACTIVE_ATTEMPT_KEY) || "null"); } catch (e) { return null; }
  }
  function setAttempt(obj) {
    if (obj) localStorage.setItem(ACTIVE_ATTEMPT_KEY, JSON.stringify(obj));
    else localStorage.removeItem(ACTIVE_ATTEMPT_KEY);
  }

  async function apiCall(payload) {
    const resp = await fetch(SHEET_API_URL, {
      method: "POST",
      headers: { "Content-Type": "text/plain;charset=utf-8" },
      body: JSON.stringify(payload)
    });
    return await resp.json();
  }

  function renderBrandHeader() {
    const brandEl = document.querySelector("aside .brand");
    if (!brandEl) return;
    const sess = getSession();
    if (!sess || !sess.systems) {
      brandEl.innerHTML = "📚 Arab Tili";
      brandEl.style.cssText = "";
      return;
    }
    const sys = sess.selectedSystem || "Milliy CEFR";
    const st = sess.systems[sys] || sess.systems["Milliy CEFR"];
    const upperName = String(sess.login || "").replace(/_/g, " ").toUpperCase();

    brandEl.style.cssText =
      "display:flex;align-items:center;justify-content:space-between;gap:8px;width:100%;padding:8px 11px;border-radius:12px;background:linear-gradient(135deg,#0f766e,#0d9488);color:#fff;cursor:pointer;box-shadow:0 3px 10px rgba(15,118,110,0.28);";
    brandEl.onclick = () => {
      if (getAttempt()) return;
      openExamHub();
    };
    brandEl.innerHTML = `
      <span style="font-size:15px;font-weight:900;letter-spacing:0.6px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">
        👤 ${upperName}
      </span>
      <span style="background:#facc15;color:#0f172a;padding:3px 9px;border-radius:9px;font-size:13px;font-weight:900;white-space:nowrap;flex-shrink:0;">
        ${st.level} (${st.total} ball)
      </span>
    `;
  }

  function setupNetworkGuard() {
    let netModal = document.getElementById("offlineFreezeModal");
    if (!netModal) {
      netModal = document.createElement("div");
      netModal.id = "offlineFreezeModal";
      netModal.style.cssText =
        "position:fixed;inset:0;background:rgba(15,23,42,.92);color:#fff;display:none;flex-direction:column;align-items:center;justify-content:center;text-align:center;padding:24px;z-index:99999;";
      netModal.innerHTML = `
        <div style="font-size:48px;margin-bottom:12px;">📡⚠️</div>
        <h2 style="margin:0 0 8px;font-size:22px;">Internet aloqasi uzildi!</h2>
        <p style="margin:0;font-size:15px;color:#cbd5e1;max-width:360px;">
          Xavotir olmang, imtihon vaqti to‘xtatildi va javoblaringiz saqlandi. Internet tiklanishi bilan ayni shu soniyadan davom etadi...
        </p>
      `;
      document.body.appendChild(netModal);
    }

    function updateNetState() {
      const att = getAttempt();
      if (!navigator.onLine && att) {
        netModal.style.display = "flex";
      } else {
        netModal.style.display = "none";
      }
    }
    window.addEventListener("offline", updateNetState);
    window.addEventListener("online", updateNetState);
    updateNetState();
  }

  function setupAudioLimiter() {
    document.addEventListener("play", function (e) {
      const target = e.target;
      if (!target || target.tagName !== "AUDIO") return;
      const att = getAttempt();
      const sess = getSession();
      if (!att || !sess) return;

      const maxPlays = Number((sess.settings && sess.settings.max_audio_plays) || 2);
      const srcKey = target.currentSrc || "audio_main";
      att.audioCounts = att.audioCounts || {};
      const used = Number(att.audioCounts[srcKey] || 0);

      if (used >= maxPlays) {
        target.pause();
        target.currentTime = 0;
        alert(`⛔ Audioni eshitish limiti tugadi (maksimal ${maxPlays} marta ruxsat etilgan).`);
        return;
      }
      att.audioCounts[srcKey] = used + 1;
      setAttempt(att);
    }, true);
  }

  function saveFormAnswersToAttempt() {
    const att = getAttempt();
    if (!att) return;
    const secEl = document.getElementById(att.secId);
    if (!secEl) return;

    const answers = [];
    secEl.querySelectorAll("select, input, textarea").forEach((el, idx) => {
      if (el.type === "radio" || el.type === "checkbox") {
        answers.push({ idx, type: el.type, checked: el.checked });
      } else {
        answers.push({ idx, type: "val", value: el.value });
      }
    });
    att.savedAnswers = answers;
    setAttempt(att);
  }

  function restoreFormAnswersFromAttempt() {
    const att = getAttempt();
    if (!att || !att.savedAnswers) return;
    const secEl = document.getElementById(att.secId);
    if (!secEl) return;

    const fields = secEl.querySelectorAll("select, input, textarea");
    att.savedAnswers.forEach(item => {
      const el = fields[item.idx];
      if (!el) return;
      if (item.type === "radio" || item.type === "checkbox") {
        el.checked = !!item.checked;
      } else {
        el.value = item.value;
      }
      el.dispatchEvent(new Event("change", { bubbles: true }));
    });
  }

  function extractCurrentSectionScore(secId) {
    const secEl = document.getElementById(secId);
    if (!secEl) return 0;
    const text = secEl.innerText || "";
    const m =
      text.match(/\((\d+(?:\.\d+)?)\s*\/\s*\d+\s*ball/i) ||
      text.match(/(\d+(?:\.\d+)?)\s*\/\s*\d+\s*ball/i) ||
      text.match(/(?:Jami\s*ball|Umumiy\s*ball|Natija\s*ball|Ball)\s*[:\-]\s*(\d+(?:\.\d+)?)/i);
    return m ? (Number(m[1]) || 0) : 0;
  }

  let timerInterval = null;
  function startAttemptRunner() {
    if (timerInterval) clearInterval(timerInterval);
    const att = getAttempt();
    if (!att) return;

    const sysCode = att.system === "Attanal" ? "attanal" : (att.system === "Darajaviy" ? "darajaviy" : "cefr");
    const sysBtn = document.querySelector(`.sys-btn[data-sys="${sysCode}"]`);
    if (sysBtn) sysBtn.click();

    if (att.system === "Darajaviy" && att.darajaLevel) {
      localStorage.setItem("arab_daraja_lvl", att.darajaLevel);
      const lvlBtn = document.querySelector(`.lvl-btn[data-lvl="${att.darajaLevel}"]`);
      if (lvlBtn) lvlBtn.click();
    }

    const navBtn = document.querySelector(`.nav-item[data-tab="${att.tab}"]`);
    if (navBtn) navBtn.click();

    const aside = document.querySelector("aside");
    if (aside) aside.style.pointerEvents = "none";

    const secEl = document.getElementById(att.secId);
    if (secEl) {
      secEl.addEventListener("change", saveFormAnswersToAttempt);
      secEl.addEventListener("input", saveFormAnswersToAttempt);
      setTimeout(restoreFormAnswersFromAttempt, 400);
    }

    let bar = document.getElementById("activeExamTopBar");
    if (!bar) {
      bar = document.createElement("div");
      bar.id = "activeExamTopBar";
      bar.style.cssText =
        "position:sticky;top:0;z-index:250;background:#0f172a;color:#fff;padding:10px 14px;border-radius:12px;margin-bottom:12px;display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:10px;box-shadow:0 4px 14px rgba(0,0,0,0.2);";
      const main = document.querySelector("main");
      if (main) main.insertBefore(bar, main.firstChild);
    }

    bar.innerHTML = `
      <div style="display:flex;align-items:center;gap:10px;">
        <span style="background:#0f766e;padding:4px 10px;border-radius:8px;font-weight:800;font-size:13px;">
          ${att.system}${att.system === "Darajaviy" ? " (" + att.darajaLevel + ")" : ""} • ${att.title}
        </span>
        <span id="examCountdownClock" style="font-size:18px;font-weight:900;color:#facc15;font-variant-numeric:tabular-nums;">
          --:--
        </span>
      </div>
      <div style="display:flex;gap:8px;flex-wrap:wrap;">
        <button type="button" id="finishSectionBtn"
          style="background:#16a34a;color:#fff;border:none;padding:7px 14px;border-radius:8px;font-weight:800;font-size:13px;cursor:pointer;">
          ✅ Testni tugatish
        </button>
        <button type="button" id="earlyExitSectionBtn"
          style="background:#dc2626;color:#fff;border:none;padding:7px 12px;border-radius:8px;font-weight:700;font-size:13px;cursor:pointer;">
          🚪 Testdan chiqish
        </button>
      </div>
    `;

    document.getElementById("finishSectionBtn").onclick = () => completeCurrentAttempt(false);
    document.getElementById("earlyExitSectionBtn").onclick = () => {
      if (confirm("Testdan muddatidan oldin chiqmoqchimisiz? Shu yergacha yechgan ballingiz hisoblanadi va bu bo‘lim yopiladi.")) {
        completeCurrentAttempt(true);
      }
    };

    timerInterval = setInterval(() => {
      if (!navigator.onLine) return;
      const cur = getAttempt();
      if (!cur) {
        clearInterval(timerInterval);
        return;
      }
      cur.remainingSec = Math.max(0, Number(cur.remainingSec) - 1);
      setAttempt(cur);

      const m = Math.floor(cur.remainingSec / 60);
      const s = cur.remainingSec % 60;
      const clockEl = document.getElementById("examCountdownClock");
      if (clockEl) {
        clockEl.textContent = `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
        if (cur.remainingSec <= 60) clockEl.style.color = "#f87171";
      }

      if (cur.remainingSec <= 0) {
        clearInterval(timerInterval);
        alert("⏰ Ajratilgan vaqt tugadi! Natijangiz avtomatik hisoblanmoqda...");
        completeCurrentAttempt(true);
      }
    }, 1000);
  }

  async function completeCurrentAttempt(isEarlyOrTimeout) {
    const att = getAttempt();
    const sess = getSession();
    if (!att || !sess) return;

    if (timerInterval) clearInterval(timerInterval);

    const secEl = document.getElementById(att.secId);
    if (secEl) {
      const checkBtn = Array.from(secEl.querySelectorAll("button")).find(b =>
        /tekshirish|yakunlash|baholash/i.test(b.innerText || "")
      );
      if (checkBtn && !checkBtn.disabled) {
        try { checkBtn.click(); } catch (e) {}
      }
    }

    await new Promise(r => setTimeout(r, 350));
    const score = extractCurrentSectionScore(att.secId);

    const bar = document.getElementById("activeExamTopBar");
    if (bar) bar.innerHTML = `<span style="font-weight:700;">⏳ Natija Google Jadvalga saqlanmoqda...</span>`;

    try {
      const res = await apiCall({
        action: "save_score",
        login: sess.login,
        password: sess.password,
        section: att.sectionKey,
        score: score,
        system: att.system,
        level: att.darajaLevel || "A1"
      });
      if (res && res.ok && res.systems) {
        sess.systems = res.systems;
        setSession(sess);
      }
    } catch (e) {}

    setAttempt(null);
    if (bar) bar.remove();
    const aside = document.querySelector("aside");
    if (aside) aside.style.pointerEvents = "auto";

    const st = sess.systems[att.system];
    const requiredSecs = SYSTEM_SECTIONS[att.system] || [];
    const allCompleted = requiredSecs.every(s => (st.completed || []).includes(s.key));

    if (allCompleted) {
      showGrandFinalModal(att.system, st);
    } else {
      openExamHub(att.system, att.darajaLevel);
    }
  }

  function showGrandFinalModal(sysName, st) {
    let modal = document.getElementById("grandFinalResultModal");
    if (!modal) {
      modal = document.createElement("div");
      modal.id = "grandFinalResultModal";
      modal.style.cssText =
        "position:fixed;inset:0;background:rgba(15,23,42,.92);backdrop-filter:blur(6px);display:flex;align-items:center;justify-content:center;padding:16px;z-index:9998;";
      document.body.appendChild(modal);
    }
    const sess = getSession();
    const upperName = String((sess && sess.login) || "").replace(/_/g, " ").toUpperCase();

    modal.style.display = "flex";
    modal.innerHTML = `
      <div style="background:#fff;border-radius:22px;max-width:460px;width:100%;padding:28px 24px;text-align:center;box-shadow:0 25px 60px rgba(0,0,0,.45);">
        <div style="font-size:52px;margin-bottom:8px;">🏆</div>
        <div style="font-size:13px;font-weight:800;color:#0f766e;text-transform:uppercase;letter-spacing:1px;">
          ${sysName} • YAKUNIY NATIJA
        </div>
        <h2 style="margin:6px 0 14px;font-size:22px;font-weight:900;color:#0f172a;">${upperName}</h2>

        <div style="background:#f8fafc;border:1.5px solid #e2e8f0;border-radius:14px;padding:14px;text-align:left;font-size:14px;line-height:1.85;margin-bottom:16px;">
          📖 O‘qib tushunish: <b>${st.oqish} ball</b><br/>
          🎧 Eshitib tushunish: <b>${st.tinglash} ball</b><br/>
          🎙️ Gapirish mahorati: <b>${st.gapirish} ball</b><br/>
          ✍️ Yozuv mahorati: <b>${st.yozish} ball</b>
          ${sysName !== "Milliy CEFR" ? `<br/>📐 Grammatika: <b>${st.grammatika || 0} ball</b>` : ""}
        </div>

        <div style="background:linear-gradient(135deg,#0f766e,#0d9488);color:#fff;border-radius:16px;padding:16px;margin-bottom:18px;">
          <div style="font-size:14px;opacity:0.9;">UMUMIY BALL</div>
          <div style="font-size:34px;font-weight:900;margin:2px 0;">${st.total} ball</div>
          <div style="display:inline-block;background:#facc15;color:#0f172a;padding:5px 16px;border-radius:20px;font-size:16px;font-weight:900;margin-top:4px;">
            DARAJA: ${st.level}
          </div>
        </div>

        <button type="button" id="closeGrandModalBtn"
          style="width:100%;padding:12px;border:none;border-radius:12px;background:#0f172a;color:#fff;font-size:15px;font-weight:800;cursor:pointer;">
          Bosh menyuga qaytish
        </button>
      </div>
    `;
    document.getElementById("closeGrandModalBtn").onclick = () => {
      modal.style.display = "none";
      openExamHub();
    };
  }

  function openExamHub(selectedSys, selectedDaraja) {
    const sess = getSession();
    if (!sess) return showLoginGate();

    if (selectedSys) {
      sess.selectedSystem = selectedSys;
      setSession(sess);
    }

    let hub = document.getElementById("examHubOverlay");
    if (!hub) {
      hub = document.createElement("div");
      hub.id = "examHubOverlay";
      hub.style.cssText =
        "position:fixed;inset:0;background:#f1f5f9;overflow-y:auto;padding:20px 16px;z-index:9000;";
      document.body.appendChild(hub);
    }
    hub.style.display = "block";

    const upperName = String(sess.login || "").replace(/_/g, " ").toUpperCase();
    const activeSys = selectedSys || null;
    const darajaLvl = selectedDaraja || localStorage.getItem("arab_daraja_lvl") || "A1";

    if (!activeSys) {
      hub.innerHTML = `
        <div style="max-width:680px;margin:0 auto;">
          <div style="display:flex;justify-content:space-between;align-items:center;background:#0f766e;color:#fff;padding:14px 18px;border-radius:16px;margin-bottom:18px;">
            <div>
              <div style="font-size:12px;opacity:0.85;">CEFR IMTIXONI</div>
              <div style="font-size:18px;font-weight:900;">👤 ${upperName}</div>
            </div>
            <div style="display:flex;gap:8px;">
              ${sess.isAdmin ? `<button type="button" id="openAdminPanelBtn" style="background:#facc15;color:#0f172a;border:none;padding:8px 14px;border-radius:10px;font-weight:800;cursor:pointer;">⚙️ Admin</button>` : ""}
              <button type="button" id="hubLogoutBtn" style="background:rgba(255,255,255,0.2);color:#fff;border:none;padding:8px 12px;border-radius:10px;font-weight:700;cursor:pointer;">Chiqish</button>
            </div>
          </div>

          <h3 style="margin:0 0 12px;font-size:16px;color:#334155;">Imtihon tizimini tanlang:</h3>
          <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:12px;margin-bottom:20px;">
            <button type="button" class="hub-sys-card" data-sys="Milliy CEFR"
              style="background:#fff;border:2px solid #cbd5e1;border-radius:16px;padding:18px;text-align:left;cursor:pointer;">
              <div style="font-size:28px;margin-bottom:6px;">🇺🇿</div>
              <div style="font-size:17px;font-weight:900;color:#0f172a;">Milliy CEFR</div>
              <div style="font-size:13px;color:#64748b;margin-top:4px;">4 ta yo‘nalish • 300 ballik tizim</div>
              <div style="margin-top:10px;font-size:13px;font-weight:800;color:#0f766e;">
                Natija: ${(sess.systems["Milliy CEFR"] || {}).level || "Aniqlanmagan"} (${(sess.systems["Milliy CEFR"] || {}).total || 0} ball)
              </div>
            </button>

            <button type="button" class="hub-sys-card" data-sys="Attanal"
              style="background:#fff;border:2px solid #cbd5e1;border-radius:16px;padding:18px;text-align:left;cursor:pointer;">
              <div style="font-size:28px;margin-bottom:6px;">🇸🇦</div>
              <div style="font-size:17px;font-weight:900;color:#0f172a;">Attanal</div>
              <div style="font-size:13px;color:#64748b;margin-top:4px;">5 ta yo‘nalish • Xalqaro test</div>
              <div style="margin-top:10px;font-size:13px;font-weight:800;color:#0f766e;">
                Natija: ${(sess.systems["Attanal"] || {}).level || "Aniqlanmagan"} (${(sess.systems["Attanal"] || {}).total || 0} ball)
              </div>
            </button>

            <button type="button" class="hub-sys-card" data-sys="Darajaviy"
              style="background:#fff;border:2px solid #cbd5e1;border-radius:16px;padding:18px;text-align:left;cursor:pointer;">
              <div style="font-size:28px;margin-bottom:6px;">🎯</div>
              <div style="font-size:17px;font-weight:900;color:#0f172a;">Darajaviy</div>
              <div style="font-size:13px;color:#64748b;margin-top:4px;">A1 – C2 daraja tanlash • 5 yo‘nalish</div>
              <div style="margin-top:10px;font-size:13px;font-weight:800;color:#0f766e;">
                Natija: ${(sess.systems["Darajaviy"] || {}).level || "Aniqlanmagan"} (${(sess.systems["Darajaviy"] || {}).total || 0} ball)
              </div>
            </button>
          </div>

          <h3 style="margin:0 0 10px;font-size:16px;color:#334155;">Qo‘shimcha mashq bo‘limi:</h3>
          <button type="button" id="openVocabStandaloneBtn"
            style="width:100%;background:#fff;border:2px solid #99f6e4;border-radius:16px;padding:16px 18px;display:flex;align-items:center;justify-content:space-between;cursor:pointer;">
            <div style="text-align:left;">
              <div style="font-size:16px;font-weight:900;color:#0f766e;">📚 Lug‘atlar (الْمُفْرَدَاتُ)</div>
              <div style="font-size:13px;color:#64748b;">Imtihondan mustaqil so‘z yodlash va mashqlar</div>
            </div>
            <span style="font-size:20px;">➡️</span>
          </button>
        </div>
      `;

      hub.querySelectorAll(".hub-sys-card").forEach(btn => {
        btn.onclick = () => openExamHub(btn.getAttribute("data-sys"));
      });
      document.getElementById("openVocabStandaloneBtn").onclick = () => {
        hub.style.display = "none";
        const vocabNav = document.querySelector('.nav-item[data-tab="lugat"]');
        if (vocabNav) vocabNav.click();
      };
      document.getElementById("hubLogoutBtn").onclick = () => {
        hub.style.display = "none";
        setSession(null);
        showLoginGate();
      };
      const admBtn = document.getElementById("openAdminPanelBtn");
      if (admBtn) admBtn.onclick = openAdminPanel;
      return;
    }

    const st = sess.systems[activeSys] || { completed: [] };
    const sections = SYSTEM_SECTIONS[activeSys] || [];
    const cfg = sess.settings || {};

    hub.innerHTML = `
      <div style="max-width:680px;margin:0 auto;">
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:14px;">
          <button type="button" id="backToSystemsBtn"
            style="background:#fff;border:1.5px solid #cbd5e1;padding:8px 14px;border-radius:10px;font-weight:700;cursor:pointer;">
            ← Tizimlarga qaytish
          </button>
          <span style="background:#facc15;color:#0f172a;padding:6px 14px;border-radius:20px;font-weight:900;font-size:14px;">
            ${st.level} (${st.total} ball)
          </span>
        </div>

        <div style="background:#fff;border-radius:16px;padding:18px;border:1px solid #e2e8f0;margin-bottom:16px;">
          <h2 style="margin:0 0 6px;font-size:20px;color:#0f172a;">${activeSys}</h2>
          <p style="margin:0;font-size:13.5px;color:#64748b;">
            Yo‘nalishni tanlang. Kirganingizdan so‘ng testni yakunlamaguncha boshqa yo‘nalishga o‘tib bo‘lmaydi.
          </p>

          ${activeSys === "Darajaviy" ? `
            <div style="margin-top:14px;padding-top:12px;border-top:1px solid #e2e8f0;">
              <div style="font-size:13px;font-weight:800;color:#334155;margin-bottom:8px;">🎯 Darajangizni tanlang:</div>
              <div style="display:flex;gap:8px;flex-wrap:wrap;">
                ${["A1", "A2", "B1", "B2", "C1", "C2"].map(lvl => `
                  <button type="button" class="hub-lvl-btn" data-lvl="${lvl}"
                    style="padding:8px 16px;border-radius:10px;font-weight:800;cursor:pointer;border:2px solid ${darajaLvl === lvl ? "#0f766e" : "#cbd5e1"};background:${darajaLvl === lvl ? "#0f766e" : "#f8fafc"};color:${darajaLvl === lvl ? "#fff" : "#334155"};">
                    ${lvl}
                  </button>
                `).join("")}
              </div>
            </div>
          ` : ""}
        </div>

        <div style="display:flex;flex-direction:column;gap:10px;">
          ${sections.map(sec => {
            const isDone = (st.completed || []).includes(sec.key);
            const mins = Number(cfg["min_" + sec.key] || 30);
            const secScore = st[sec.key] || 0;
            return `
              <button type="button" class="hub-sec-btn" data-key="${sec.key}" ${isDone ? "disabled" : ""}
                style="background:${isDone ? "#f8fafc" : "#fff"};border:2px solid ${isDone ? "#86efac" : "#cbd5e1"};border-radius:14px;padding:15px 18px;display:flex;align-items:center;justify-content:space-between;cursor:${isDone ? "not-allowed" : "pointer"};opacity:${isDone ? "0.85" : "1"};">
                <div style="text-align:left;">
                  <div style="font-size:16px;font-weight:800;color:#0f172a;">${sec.icon} ${sec.title}</div>
                  <div style="font-size:13px;color:#64748b;margin-top:2px;">⏱️ Vaqt: ${mins} daqiqa</div>
                </div>
                <div>
                  ${isDone
                    ? `<span style="background:#dcfce7;color:#166534;padding:6px 12px;border-radius:10px;font-weight:800;font-size:13px;">✅ Topshirildi (${secScore} ball)</span>`
                    : `<span style="background:#0f766e;color:#fff;padding:7px 14px;border-radius:10px;font-weight:800;font-size:13px;">Boshlash →</span>`
                  }
                </div>
              </button>
            `;
          }).join("")}
        </div>
      </div>
    `;

    document.getElementById("backToSystemsBtn").onclick = () => openExamHub(null);

    hub.querySelectorAll(".hub-lvl-btn").forEach(b => {
      b.onclick = () => {
        const chosen = b.getAttribute("data-lvl");
        localStorage.setItem("arab_daraja_lvl", chosen);
        openExamHub("Darajaviy", chosen);
      };
    });

    hub.querySelectorAll(".hub-sec-btn:not([disabled])").forEach(b => {
      b.onclick = () => {
        const key = b.getAttribute("data-key");
        const secObj = sections.find(s => s.key === key);
        if (!secObj) return;
        const mins = Number(cfg["min_" + key] || 30);

        setAttempt({
          system: activeSys,
          darajaLevel: darajaLvl,
          sectionKey: secObj.key,
          tab: secObj.tab,
          secId: secObj.secId,
          title: secObj.title,
          remainingSec: mins * 60,
          savedAnswers: [],
          audioCounts: {}
        });

        hub.style.display = "none";
        startAttemptRunner();
      };
    });
  }

  function openAdminPanel() {
    const sess = getSession();
    if (!sess || !sess.isAdmin) return;
    const cfg = sess.settings || {};
    const studentsBySys = sess.allStudents || {};

    let modal = document.getElementById("adminControlModal");
    if (!modal) {
      modal = document.createElement("div");
      modal.id = "adminControlModal";
      modal.style.cssText =
        "position:fixed;inset:0;background:rgba(15,23,42,.85);overflow-y:auto;padding:16px;z-index:9999;";
      document.body.appendChild(modal);
    }

    const allLogins = Array.from(new Set(
      ["Milliy CEFR", "Attanal", "Darajaviy"].flatMap(s => (studentsBySys[s] || []).map(x => x.login))
    ));

    modal.style.display = "block";
    modal.innerHTML = `
      <div style="max-width:640px;margin:0 auto;background:#fff;border-radius:18px;padding:20px;">
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:14px;">
          <h2 style="margin:0;font-size:19px;">⚙️ O‘qituvchi Admin Paneli</h2>
          <button type="button" id="closeAdminBtn" style="border:none;background:#f1f5f9;padding:6px 12px;border-radius:8px;font-weight:800;cursor:pointer;">✕</button>
        </div>

        <h4 style="margin:0 0 8px;color:#0f766e;">1. Imtihon daqiqalari va Audio cheklovi</h4>
        <div style="display:grid;grid-template-columns:repeat(2,1fr);gap:10px;margin-bottom:12px;font-size:13px;">
          <label>📖 O‘qish (daqiqa): <input type="number" id="adm_min_oqish" value="${cfg.min_oqish || 60}" style="width:100%;padding:7px;border:1px solid #cbd5e1;border-radius:8px;"/></label>
          <label>🎧 Tinglash (daqiqa): <input type="number" id="adm_min_tinglash" value="${cfg.min_tinglash || 35}" style="width:100%;padding:7px;border:1px solid #cbd5e1;border-radius:8px;"/></label>
          <label>🎙️ Gapirish (daqiqa): <input type="number" id="adm_min_gapirish" value="${cfg.min_gapirish || 15}" style="width:100%;padding:7px;border:1px solid #cbd5e1;border-radius:8px;"/></label>
          <label>✍️ Yozuv (daqiqa): <input type="number" id="adm_min_yozish" value="${cfg.min_yozish || 45}" style="width:100%;padding:7px;border:1px solid #cbd5e1;border-radius:8px;"/></label>
          <label>📐 Grammatika (daqiqa): <input type="number" id="adm_min_grammatika" value="${cfg.min_grammatika || 30}" style="width:100%;padding:7px;border:1px solid #cbd5e1;border-radius:8px;"/></label>
          <label>🔊 Audio eshitish soni: <input type="number" id="adm_max_audio" value="${cfg.max_audio_plays || 2}" style="width:100%;padding:7px;border:1px solid #cbd5e1;border-radius:8px;"/></label>
        </div>
        <button type="button" id="saveAdminCfgBtn" style="width:100%;padding:10px;border:none;border-radius:10px;background:#0f766e;color:#fff;font-weight:800;cursor:pointer;margin-bottom:18px;">
          💾 Vaqt va audio sozlamalarini saqlash
        </button>

        <h4 style="margin:0 0 8px;color:#dc2626;">2. O‘quvchi bo‘limini qayta topshirishga ochish (o‘chirish)</h4>
        <div style="display:flex;flex-direction:column;gap:8px;font-size:13.5px;">
          <select id="admTargetStudent" style="padding:8px;border:1px solid #cbd5e1;border-radius:8px;">
            ${allLogins.map(l => `<option value="${l}">${l.toUpperCase()}</option>`).join("")}
          </select>
          <select id="admTargetSys" style="padding:8px;border:1px solid #cbd5e1;border-radius:8px;">
            <option value="Milliy CEFR">Milliy CEFR</option>
            <option value="Attanal">Attanal</option>
            <option value="Darajaviy">Darajaviy</option>
          </select>
          <select id="admTargetSec" style="padding:8px;border:1px solid #cbd5e1;border-radius:8px;">
            <option value="oqish">1. O‘qib tushunish (qayta ochish)</option>
            <option value="tinglash">2. Eshitib tushunish (qayta ochish)</option>
            <option value="gapirish">3. Gapirish mahorati (qayta ochish)</option>
            <option value="yozish">4. Yozuv mahorati (qayta ochish)</option>
            <option value="grammatika">5. Grammatika (qayta ochish)</option>
            <option value="all">⚠️ Barcha bo‘limlarini noldan ochish</option>
          </select>
          <button type="button" id="resetStudentSecBtn" style="padding:10px;border:none;border-radius:10px;background:#dc2626;color:#fff;font-weight:800;cursor:pointer;">
            🔄 Tanlangan bo‘limni qayta ochish
          </button>
        </div>
      </div>
    `;

    document.getElementById("closeAdminBtn").onclick = () => { modal.style.display = "none"; };

    document.getElementById("saveAdminCfgBtn").onclick = async () => {
      const btn = document.getElementById("saveAdminCfgBtn");
      btn.textContent = "Saqlanmoqda...";
      const res = await apiCall({
        action: "save_settings",
        login: sess.login,
        password: sess.password,
        settings: {
          min_oqish: Number(document.getElementById("adm_min_oqish").value),
          min_tinglash: Number(document.getElementById("adm_min_tinglash").value),
          min_gapirish: Number(document.getElementById("adm_min_gapirish").value),
          min_yozish: Number(document.getElementById("adm_min_yozish").value),
          min_grammatika: Number(document.getElementById("adm_min_grammatika").value),
          max_audio_plays: Number(document.getElementById("adm_max_audio").value)
        }
      });
      if (res && res.ok) {
        sess.settings = res.settings;
        setSession(sess);
        alert("✅ Sozlamalar barcha o‘quvchilar uchun saqlandi!");
      }
      btn.textContent = "💾 Vaqt va audio sozlamalarini saqlash";
    };

    document.getElementById("resetStudentSecBtn").onclick = async () => {
      const btn = document.getElementById("resetStudentSecBtn");
      btn.textContent = "Bajarilmoqda...";
      const res = await apiCall({
        action: "reset_section",
        login: sess.login,
        password: sess.password,
        targetLogin: document.getElementById("admTargetStudent").value,
        targetSystem: document.getElementById("admTargetSys").value,
        targetSection: document.getElementById("admTargetSec").value
      });
      if (res && res.ok) {
        sess.allStudents = res.allStudents;
        setSession(sess);
        alert("✅ Tanlangan bo‘lim qayta topshirishga ochildi!");
      }
      btn.textContent = "🔄 Tanlangan bo‘limni qayta ochish";
    };
  }

  function showLoginGate(initialErr) {
    let gate = document.getElementById("studentLoginGate");
    if (!gate) {
      gate = document.createElement("div");
      gate.id = "studentLoginGate";
      gate.style.cssText =
        "position:fixed;inset:0;background:rgba(15,23,42,.9);backdrop-filter:blur(5px);display:flex;align-items:center;justify-content:center;padding:16px;z-index:99999;";
      document.body.appendChild(gate);
    }

    gate.style.display = "flex";
    gate.innerHTML = `
      <div style="background:#fff;border-radius:18px;max-width:390px;width:100%;padding:24px;box-shadow:0 20px 45px rgba(0,0,0,.35);">
        <div style="text-align:center;margin-bottom:16px;">
          <div style="font-size:32px;">🔐</div>
          <h2 style="margin:6px 0 4px;font-size:21px;font-weight:900;color:#0f172a;letter-spacing:0.6px;">CEFR IMTIXONI</h2>
          <p style="margin:0;font-size:13px;color:#64748b;">Faqat ro‘yxatga kiritilgan o‘quvchilar kira oladi</p>
        </div>

        <label style="display:block;font-size:13px;font-weight:600;color:#334155;margin-bottom:4px;">Login:</label>
        <input type="text" id="loginUserField" placeholder="Ismingizni kiriting" autocomplete="off"
          style="width:100%;padding:10px 12px;border:1.5px solid #cbd5e1;border-radius:10px;font-size:14px;margin-bottom:12px;" />

        <label style="display:block;font-size:13px;font-weight:600;color:#334155;margin-bottom:4px;">Parol:</label>
        <input type="password" id="loginPassField" placeholder="Tug'ilgan yilingizni kiriting" inputmode="numeric"
          style="width:100%;padding:10px 12px;border:1.5px solid #cbd5e1;border-radius:10px;font-size:14px;margin-bottom:14px;" />

        <div id="loginGateError" style="display:${initialErr ? "block" : "none"};background:#fef2f2;color:#dc2626;border:1px solid #fecaca;padding:9px 11px;border-radius:8px;font-size:13px;margin-bottom:12px;">
          ${initialErr || ""}
        </div>

        <button type="button" id="loginSubmitBtn"
          style="width:100%;padding:11px;border:none;border-radius:10px;background:#0f766e;color:#fff;font-size:15px;font-weight:800;cursor:pointer;">
          Test oynasiga kirish
        </button>
      </div>
    `;

    const loginInp = document.getElementById("loginUserField");
    const passInp = document.getElementById("loginPassField");
    const errBox = document.getElementById("loginGateError");
    const btn = document.getElementById("loginSubmitBtn");

    async function doLogin() {
      const login = normalizeName(loginInp.value);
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
        const res = await apiCall({ action: "login", login, password });
        if (!res || !res.ok) {
          errBox.textContent = (res && res.error) || "Kirish rad etildi.";
          errBox.style.display = "block";
          return;
        }
        setSession({
          login,
          password,
          isAdmin: !!res.isAdmin,
          settings: res.settings || {},
          systems: res.systems || {},
          allStudents: res.allStudents || {}
        });
        gate.style.display = "none";
        openExamHub();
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
    setupNetworkGuard();
    setupAudioLimiter();

    const sess = getSession();
    const activeAttempt = getAttempt();

    if (sess && sess.login && sess.password) {
      renderBrandHeader();
      if (activeAttempt) {
        startAttemptRunner();
        return;
      }
      openExamHub();
      try {
        const check = await apiCall({ action: "login", login: sess.login, password: sess.password });
        if (!check || !check.ok) {
          setSession(null);
          showLoginGate((check && check.error) || "Kirish huquqingiz bekor qilingan.");
        } else {
          setSession({
            login: sess.login,
            password: sess.password,
            isAdmin: !!check.isAdmin,
            settings: check.settings || {},
            systems: check.systems || {},
            allStudents: check.allStudents || {}
          });
          openExamHub();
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
