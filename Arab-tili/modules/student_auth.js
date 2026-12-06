(function () {
  const SHEET_API_URL = "https://script.google.com/macros/s/AKfycbyFIsfIFoPC_sbRN07zUkIBG94TsyHVUagXXD_3kb3qUYpdsLHB17IDAAdLhUMHKAs8/exec";

  const SESSION_KEY = "arab_exam_session_v9";
  const ACTIVE_ATTEMPT_KEY = "arab_active_attempt_v9";

  const SYSTEM_SECTIONS = {
    "Milliy CEFR": [
      { key: "oqish", tab: "tarjima", secId: "sec-tarjima", title: "1. O‘qib tushunish", icon: "📖" },
      { key: "tinglash", tab: "tinglash", secId: "sec-tinglash", title: "2. Eshitib tushunish", icon: "🎧" },
      { key: "gapirish", tab: "gapirish", secId: "sec-gapirish", title: "3. Gapirish mahorati", icon: "🎙️" },
      { key: "yozish", tab: "kitaba", secId: "sec-kitaba", title: "4. Yozuv mahorati", icon: "✍️" }
    ],
    "Attanal": [
      { key: "oqish", tab: "tarjima", secId: "sec-tarjima", title: "1. O‘qib tushunish", icon: "📖" },
      { key: "tinglash", tab: "tinglash", secId: "sec-tinglash", title: "2. Eshitib tushunish", icon: "🎧" },
      { key: "gapirish", tab: "gapirish", secId: "sec-gapirish", title: "3. Gapirish mahorati", icon: "🎙️" },
      { key: "yozish", tab: "kitaba", secId: "sec-kitaba", title: "4. Yozuv mahorati", icon: "✍️" },
      { key: "grammatika", tab: "grammatika", secId: "sec-grammatika", title: "5. Grammatika", icon: "📐" }
    ],
    "Darajaviy": [
      { key: "oqish", tab: "tarjima", secId: "sec-tarjima", title: "1. O‘qib tushunish", icon: "📖" },
      { key: "tinglash", tab: "tinglash", secId: "sec-tinglash", title: "2. Eshitib tushunish", icon: "🎧" },
      { key: "gapirish", tab: "gapirish", secId: "sec-gapirish", title: "3. Gapirish mahorati", icon: "🎙️" },
      { key: "yozish", tab: "kitaba", secId: "sec-kitaba", title: "4. Yozuv mahorati", icon: "✍️" },
      { key: "grammatika", tab: "grammatika", secId: "sec-grammatika", title: "5. Grammatika", icon: "📐" }
    ]
  };

  const SYSTEM_RULES = {
    "Milliy CEFR": {
      title: "🇺🇿 Milliy CEFR — Baholash mezonlari va Qoidalar",
      criteria: [
        "Imtihon 4 ta ko‘nikmadan iborat: <b>O‘qib tushunish (75 ball)</b>, <b>Eshitib tushunish (75 ball)</b>, <b>Gapirish (75 ball)</b> va <b>Yozuv (75 ball)</b> — jami <b>300 ball</b>.",
        "Daraja shkalasi: <b>255+ ball = C1</b> | <b>195–254 = B2</b> | <b>135–194 = B1</b> | <b>75–134 = A2</b> | <b>0–74 = A1</b>.",
        "Har bir bo‘lim uchun qat'iy vaqt (taymer) belgilangan. Vaqt tugashi bilan javoblar avtomatik yopiladi.",
        "Eshitib tushunish bo‘limida audio fayl faqat belgilangan limit miqdorida qo‘yiladi.",
        "Bo‘limga kirib chiqqaningizdan so‘ng uni qayta topshirish imkoni bo‘lmaydi."
      ]
    },
    "Attanal": {
      title: "🇸🇦 Attanal — Baholash mezonlari va Qoidalar",
      criteria: [
        "Imtihon 5 ta bo‘limdan iborat: <b>O‘qish (100)</b>, <b>Tinglash (100)</b>, <b>Gapirish (100)</b>, <b>Yozuv (100)</b> va <b>Grammatika (100)</b> — jami <b>500 ball</b>.",
        "Daraja shkalasi: <b>425+ = C1+</b> | <b>350–424 = B2</b> | <b>260–349 = B1</b> | <b>175–259 = A2</b> | <b>0–174 = A1</b>.",
        "Barcha ko‘rsatmalar va savollar xalqaro arab tili imtihon standartiga asoslangan.",
        "Har bir bo‘lim yakunlangach ball avtomatik qayd etiladi va bo‘lim yopiladi."
      ]
    },
    "Darajaviy": {
      title: "🎯 Darajaviy Imtihon — Baholash mezonlari va Qoidalar",
      criteria: [
        "O‘quvchi o‘z bilimiga mos <b>A1, A2, B1, B2, C1 yoki C2</b> bosqichlaridan birini tanlaydi.",
        "Tanlangan daraja bo‘yicha <b>5 ta yo‘nalish</b> (O‘qish, Tinglash, Gapirish, Yozuv, Grammatika) topshiriladi.",
        "O‘tish mezonlari: <b>240+ ball = A'lo (O‘tdi ✅)</b> | <b>180+ ball = Yaxshi (O‘tdi ✅)</b> | <b>120+ ball = Qoniqarli (O‘tdi ✅)</b>.",
        "Test jarayonida internet uzilsa vaqt to‘xtab turadi, sahifa yangilansa belgilangan javoblar saqlanib qoladi."
      ]
    }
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

  // O'quvchining eng yuqori darajasini va unga mos 3D kubik dizaynini aniqlash
  function getHighestRankBadge(systemsObj) {
    const order = ["A1", "A2", "B1", "B2", "C1", "C2"];
    let bestIdx = 0;

    if (systemsObj) {
      ["Milliy CEFR", "Attanal", "Darajaviy"].forEach(sys => {
        const st = systemsObj[sys];
        if (!st || !st.level) return;
        const m = String(st.level).toUpperCase().match(/\b(C2|C1|B2|B1|A2|A1)\b/);
        if (m) {
          const idx = order.indexOf(m[1]);
          if (idx > bestIdx) bestIdx = idx;
        }
      });
    }

    const code = order[bestIdx];
    const styles = {
      "C2": {
        label: "Olmos",
        cardBg: "linear-gradient(135deg, #1e1b4b, #312e81)",
        cardBorder: "#818cf8",
        cubeBg: "linear-gradient(145deg, #60a5fa, #2563eb)",
        cubeTop: "#93c5fd",
        cubeSide: "#1d4ed8",
        textColor: "#ffffff"
      },
      "C1": {
        label: "Platina",
        cardBg: "linear-gradient(135deg, #0f172a, #1e293b)",
        cardBorder: "#38bdf8",
        cubeBg: "linear-gradient(145deg, #38bdf8, #0284c7)",
        cubeTop: "#bae6fd",
        cubeSide: "#0369a1",
        textColor: "#ffffff"
      },
      "B2": {
        label: "Oltin",
        cardBg: "linear-gradient(135deg, #451a03, #78350f)",
        cardBorder: "#facc15",
        cubeBg: "linear-gradient(145deg, #fde047, #eab308)",
        cubeTop: "#fef08a",
        cubeSide: "#a16207",
        textColor: "#422006"
      },
      "B1": {
        label: "Kumush",
        cardBg: "linear-gradient(135deg, #1e293b, #334155)",
        cardBorder: "#cbd5e1",
        cubeBg: "linear-gradient(145deg, #f1f5f9, #94a3b8)",
        cubeTop: "#ffffff",
        cubeSide: "#64748b",
        textColor: "#0f172a"
      },
      "A2": {
        label: "Bronza",
        cardBg: "linear-gradient(135deg, #3b1d0e, #5c2d16)",
        cardBorder: "#d97706",
        cubeBg: "linear-gradient(145deg, #e09f67, #b45309)",
        cubeTop: "#f3c39b",
        cubeSide: "#78350f",
        textColor: "#ffffff"
      },
      "A1": {
        label: "Boshlang‘ich",
        cardBg: "linear-gradient(135deg, #292524, #3f3a36)",
        cardBorder: "#78716c",
        cubeBg: "linear-gradient(145deg, #78716c, #57534e)",
        cubeTop: "#a8a29e",
        cubeSide: "#44403c",
        textColor: "#e7e5e4"
      }
    };

    const st = styles[code];
    return {
      code,
      ...st,
      html: `
        <div style="background:${st.cardBg};border:2px solid ${st.cardBorder};border-radius:16px;padding:10px 14px;display:flex;align-items:center;gap:11px;box-shadow:0 4px 12px rgba(0,0,0,0.18);flex-shrink:0;">
          <div style="position:relative;width:44px;height:44px;display:flex;align-items:center;justify-content:center;background:${st.cubeBg};border-radius:10px;border-top:4px solid ${st.cubeTop};border-right:4px solid ${st.cubeSide};border-bottom:4px solid ${st.cubeSide};box-shadow:0 4px 8px rgba(0,0,0,0.35);transform:rotate(-4deg);">
            <span style="font-size:16px;font-weight:900;color:${st.textColor};letter-spacing:0.5px;transform:rotate(4deg);">
              ${code}
            </span>
          </div>
          <div style="line-height:1.25;">
            <div style="font-size:11px;color:#cbd5e1;font-weight:700;text-transform:uppercase;">Daraja</div>
            <div style="font-size:15px;font-weight:900;color:#ffffff;">${st.label}</div>
          </div>
        </div>
      `
    };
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
        "position:sticky;top:0;z-index:250;background:#0f172a;color:#fff;padding:10px 14px;border-radius:12px;margin-bottom:14px;display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:10px;box-shadow:0 4px 14px rgba(0,0,0,0.2);";
      const main = document.querySelector("main");
      if (main) main.insertBefore(bar, main.firstChild);
    }

    const sess = getSession();
    const upperName = String((sess && sess.login) || "").replace(/_/g, " ").toUpperCase();

    bar.innerHTML = `
      <div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap;">
        <span style="background:#1e293b;border:1px solid #334155;padding:4px 10px;border-radius:8px;font-weight:800;font-size:13px;color:#e2e8f0;">
          👤 ${upperName}
        </span>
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
          ← Ortga (Bo‘limni yopish)
        </button>
      </div>
    `;

    document.getElementById("finishSectionBtn").onclick = () => completeCurrentAttempt(false);
    document.getElementById("earlyExitSectionBtn").onclick = () => {
      if (confirm("Ortga qaytmoqchimisiz? Shu yergacha yechgan ballingiz hisoblanadi va bu bo‘lim yopiladi (qayta kirib bo‘lmaydi).")) {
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

    const st = sess.systems[att.system];
    const requiredSecs = SYSTEM_SECTIONS[att.system] || [];
    const allCompleted = requiredSecs.every(s => (st.completed || []).includes(s.key));

    if (allCompleted) {
      showGrandFinalModal(att.system, st);
    } else {
      openExamHub(att.system, att.darajaLevel, true);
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

  // ASOSIY HUB:
  // 1) Bosh ekran (Tizimlar)
  // 2) Baholash mezonlari va Qoidalar sahifasi (rulesAccepted === false)
  // 3) Bo'limlarni tanlash sahifasi (rulesAccepted === true)
  function openExamHub(selectedSys, selectedDaraja, rulesAccepted) {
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
    const rankBadge = getHighestRankBadge(sess.systems);

    // 1-EKRAN: BOSH SAHIFA (3 ta toza tizim kartasi + Lug'atlar)
    if (!activeSys) {
      hub.innerHTML = `
        <div style="max-width:720px;margin:0 auto;">
          <!-- Yuqori panel: 2 ta alohida katak -->
          <div style="display:flex;align-items:stretch;gap:10px;margin-bottom:20px;flex-wrap:wrap;">
            <!-- 1-katak: Imtihon topshiruvchi + KATTA HARFLARDA ISM -->
            <div style="flex:1;min-width:220px;display:flex;align-items:center;justify-content:space-between;background:linear-gradient(135deg,#0f766e,#0d9488);color:#fff;padding:13px 18px;border-radius:16px;box-shadow:0 4px 12px rgba(15,118,110,0.22);">
              <div>
                <div style="font-size:12px;opacity:0.9;font-weight:500;">Imtihon topshiruvchi</div>
                <div style="font-size:21px;font-weight:900;letter-spacing:0.8px;margin-top:2px;">${upperName}</div>
              </div>
              <div style="display:flex;gap:7px;flex-wrap:wrap;">
                ${sess.isAdmin ? `<button type="button" id="openAdminPanelBtn" style="background:#facc15;color:#0f172a;border:none;padding:8px 12px;border-radius:10px;font-weight:800;cursor:pointer;">⚙️ Admin</button>` : ""}
                ${sess.isAdmin ? `<button type="button" id="openAiSettingsBtn" style="background:#fff;color:#0f172a;border:none;padding:8px 11px;border-radius:10px;font-weight:800;cursor:pointer;">🤖 AI</button>` : ""}
                <button type="button" id="hubLogoutBtn" style="background:rgba(255,255,255,0.2);color:#fff;border:none;padding:8px 12px;border-radius:10px;font-weight:700;cursor:pointer;">Chiqish</button>
              </div>
            </div>

            <!-- 2-katak: Kichikroq ajralgan kubik daraja katagi -->
            ${rankBadge.html}
          </div>

          <h3 style="margin:0 0 12px;font-size:16px;color:#334155;">Imtihon tizimini tanlang:</h3>
          <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(195px,1fr));gap:12px;margin-bottom:20px;">
            <button type="button" class="hub-sys-card" data-sys="Milliy CEFR"
              style="background:#fff;border:2px solid #cbd5e1;border-radius:18px;padding:24px 18px;text-align:center;cursor:pointer;box-shadow:0 2px 8px rgba(0,0,0,0.04);">
              <div style="font-size:38px;margin-bottom:8px;">🇺🇿</div>
              <div style="font-size:19px;font-weight:900;color:#0f172a;">Milliy CEFR</div>
            </button>

            <button type="button" class="hub-sys-card" data-sys="Attanal"
              style="background:#fff;border:2px solid #cbd5e1;border-radius:18px;padding:24px 18px;text-align:center;cursor:pointer;box-shadow:0 2px 8px rgba(0,0,0,0.04);">
              <div style="font-size:38px;margin-bottom:8px;">🇸🇦</div>
              <div style="font-size:19px;font-weight:900;color:#0f172a;">Attanal</div>
            </button>

            <button type="button" class="hub-sys-card" data-sys="Darajaviy"
              style="background:#fff;border:2px solid #cbd5e1;border-radius:18px;padding:24px 18px;text-align:center;cursor:pointer;box-shadow:0 2px 8px rgba(0,0,0,0.04);">
              <div style="font-size:38px;margin-bottom:8px;">🎯</div>
              <div style="font-size:19px;font-weight:900;color:#0f172a;">Darajaviy</div>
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
        btn.onclick = () => openExamHub(btn.getAttribute("data-sys"), null, false);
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
      const aiBtn = document.getElementById("openAiSettingsBtn");
      if (aiBtn) aiBtn.onclick = () => {
        hub.style.display = "none";
        const setNav = document.querySelector('.nav-item[data-tab="sozlamalar"]');
        if (setNav) setNav.click();
      };
      return;
    }

    // 2-EKRAN: BAHOLASH MEZONLARI VA QOIDALAR SAHIFASI ("O'qib chiqdim" tugmasi bilan)
    if (!rulesAccepted) {
      const ruleObj = SYSTEM_RULES[activeSys] || SYSTEM_RULES["Milliy CEFR"];
      hub.innerHTML = `
        <div style="max-width:660px;margin:0 auto;">
          <div style="margin-bottom:14px;">
            <button type="button" id="backFromRulesBtn"
              style="background:#fff;border:1.5px solid #cbd5e1;padding:8px 14px;border-radius:10px;font-weight:700;cursor:pointer;">
              ← Tizimlarga qaytish
            </button>
          </div>

          <div style="background:#fff;border-radius:18px;padding:22px;border:1.5px solid #cbd5e1;box-shadow:0 6px 20px rgba(0,0,0,0.06);">
            <h2 style="margin:0 0 14px;font-size:20px;font-weight:900;color:#0f766e;">${ruleObj.title}</h2>
            <ul style="margin:0 0 20px;padding-left:20px;font-size:14.5px;line-height:1.8;color:#1e293b;">
              ${ruleObj.criteria.map(line => `<li style="margin-bottom:8px;">${line}</li>`).join("")}
            </ul>

            <button type="button" id="acceptRulesBtn"
              style="width:100%;padding:13px;border:none;border-radius:12px;background:#0f766e;color:#fff;font-size:16px;font-weight:900;cursor:pointer;box-shadow:0 4px 12px rgba(15,118,110,0.28);">
              ✅ O‘qib chiqdim — Bo‘limlarga o‘tish
            </button>
          </div>
        </div>
      `;

      document.getElementById("backFromRulesBtn").onclick = () => openExamHub(null);
      document.getElementById("acceptRulesBtn").onclick = () => openExamHub(activeSys, darajaLvl, true);
      return;
    }

    // 3-EKRAN: BO'LIMLARNI TANLASH SAHIFASI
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
            Yo‘nalishni tanlang. Kirib chiqqaningizdan so‘ng bu yo‘nalish yopiladi va keyingisiga o‘tishingiz mumkin bo‘ladi.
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
        openExamHub("Darajaviy", chosen, true);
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

    const backVocab = document.getElementById("backFromVocabBtn");
    if (backVocab) backVocab.onclick = () => openExamHub();

    const backAi = document.getElementById("backFromAiSettingsBtn");
    if (backAi) backAi.onclick = () => openExamHub();

    const sess = getSession();
    const activeAttempt = getAttempt();

    if (sess && sess.login && sess.password) {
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
