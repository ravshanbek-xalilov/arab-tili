(function () {
  const SHEET_API_URL = "https://script.google.com/macros/s/AKfycbzgw6wYwc_LJbmwFrcxRdQ4yiREFCXRdsgVPnRbQvRbM3ktFf6hFa9g-xLAQtmFAvVW/exec";

  const SESSION_KEY = "arab_exam_session_v16";
  const ACTIVE_ATTEMPT_KEY = "arab_active_attempt_v16";
  const DARAJA_LOCK_KEY = "arab_daraja_locked_lvl_v16";

  // O'ZGARMAS RASMIY STANDARTLAR (Milliy CEFR va Attanal)
  const FIXED_EXAM_STANDARDS = {
    "Milliy CEFR": {
      maxScorePerSection: 75,
      maxTotalScore: 300,
      maxAudioPlays: 1,
      minutes: {
        oqish: 60,
        tinglash: 35,
        gapirish: 15,
        yozish: 45
      }
    },
    "Attanal": {
      maxScorePerSection: 100,
      maxTotalScore: 500,
      maxAudioPlays: 2,
      minutes: {
        oqish: 50,
        tinglash: 35,
        gapirish: 15,
        yozish: 45,
        grammatika: 30
      }
    }
  };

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

  // 2- va 3-rasmdagi umumiy qoidalar (faqat R bosh harfda, oxirgi bandlar yangilangan)
  const SYSTEM_RULES = {
    "Milliy CEFR": {
      title: "🇺🇿 Milliy CEFR (Multilevel) — Rasmiy qoidalar va baholash tartibi",
      criteria: [
        "<b>Imtihon tuzilmasi:</b> 4 ta bo‘limdan iborat — <b>O‘qish (60 daq)</b>, <b>Tinglash (35 daq)</b>, <b>Gapirish (15 daq)</b> va <b>Yozuv (45 daq)</b>.",
        "<b>Yangilangan baholash tizimi (75 ballik shkala):</b> Har bir ko‘nikma alohida <b>0 dan 75 ballgacha</b> baholanadi, jami maksimal ball — <b>300 ball</b>.",
        "<b>Umumiy daraja mezonlari (4 ta bo‘lim yig‘indisi):</b><br>• <b>C1 daraja:</b> 255 – 300 ball<br>• <b>B2 daraja:</b> 195 – 254 ball<br>• <b>B1 daraja:</b> 135 – 194 ball<br>• <b>A2 daraja:</b> 75 – 134 ball<br>• <b>A1:</b> 0 – 74 ball",
        "<b>Qatʼiy rasmiy tartib:</b> Barcha vaqt va ball mezonlari o'zgarmas Milliy CEFR dasturi asosida ishlaydi."
      ]
    },
    "Attanal": {
      title: "🇸🇦 Attanal (التَّنَالُ الْعَرَبِيُّ) — Rasmiy qoidalar va baholash tartibi",
      criteria: [
        "<b>Xalqaro standart:</b> 5 ta bo‘limdan iborat — <b>O‘qish (50 daq)</b>, <b>Tinglash (35 daq)</b>, <b>Gapirish (15 daq)</b>, <b>Yozuv (45 daq)</b> va <b>Grammatika (30 daq)</b>.",
        "<b>Baholash shkalasi (500 ball):</b> Har bir bo‘lim <b>100 balldan</b> baholanadi:<br>• <b>425 – 500 ball:</b> مُتَقَدِّم جِدًّا (C1+)<br>• <b>350 – 424 ball:</b> مُتَقَدِّم (B2)<br>• <b>260 – 349 ball:</b> مُتَوَسِّط (B1)<br>• <b>175 – 259 ball:</b> أَسَاسِي (A2)<br>• <b>0 – 174 ball:</b> مُبْتَدِئ (A1)",
        "<b>Qatʼiy rasmiy tartib:</b> Barcha vaqt va ball mezonlari o'zgarmas xalqaro standart asosida ishlaydi."
      ]
    }
  };

  const STRICT_ENTRY_RULE =
    "<b>Qatʼiy qoida:</b> Kirib chiqqaningizdan so‘ng bu yo‘nalish yopiladi va qayta topshirish imkoni bo‘lmaydi; shundan keyin navbatdagi yo‘nalishga o‘tishingiz mumkin bo‘ladi.";

  const SECTION_RULES = {
    "Milliy CEFR": {
      oqish: {
        title: "📖 1. O‘qib tushunish (فَهْمُ الْمَقْرُوءِ) — Rasmiy qoida",
        items: [
          "<b>Ajratilgan vaqt:</b> 60 daqiqa (o‘zgarmas).",
          "<b>Tuzilmasi:</b> 5 ta qismdan iborat, jami <b>35 ta test savoli</b> (bo‘shliqlarni to‘ldirish, moslashtirish, sarlavha tanlash, ko‘p tanlovli va To‘g‘ri/Noto‘g‘ri savollar).",
          "<b>Baholash:</b> Maksimal ball — <b>75 ball</b>.",
          STRICT_ENTRY_RULE
        ]
      },
      tinglash: {
        title: "🎧 2. Eshitib tushunish (فَهْمُ الْمَسْمُوعِ) — Rasmiy qoida",
        items: [
          "<b>Ajratilgan vaqt:</b> 35 daqiqa (o‘zgarmas).",
          "<b>Audio qoidasi:</b> Har bir audio yozuv rasmiy imtihon tartibiga ko‘ra faqat <b>1 marta</b> eshittiriladi — diqqat bilan tinglang.",
          "<b>Baholash:</b> 35 ta savol natijasi <b>75 ballik</b> shkalada baholanadi.",
          STRICT_ENTRY_RULE
        ]
      },
      gapirish: {
        title: "🎙️ 3. Gapirish mahorati (مَهَارَةُ التَّحَدُّثِ) — Rasmiy qoida",
        items: [
          "<b>Ajratilgan vaqt:</b> 15 daqiqa (o‘zgarmas).",
          "<b>Tuzilmasi:</b> 3 bosqichli suhbat va monolog (qisqa savol-javob, rasm/vaziyat tasviri, muammoli mavzu muhokamasi).",
          "<b>Baholash:</b> Maksimal ball — <b>75 ball</b>.",
          STRICT_ENTRY_RULE
        ]
      },
      yozish: {
        title: "✍️ 4. Yozuv mahorati (مَهَارَةُ الْكِتَابَةِ) — Rasmiy qoida",
        items: [
          "<b>Ajratilgan vaqt:</b> 45 daqiqa (o‘zgarmas).",
          "<b>Tuzilmasi:</b> 2 ta topshiriq — 1-topshiriq: Xat/murojaat (80–100 so‘z); 2-topshiriq: Tahliliy insho/esse (150–200 so‘z).",
          "<b>Baholash:</b> Maksimal ball — <b>75 ball</b>.",
          STRICT_ENTRY_RULE
        ]
      }
    },
    "Attanal": {
      oqish: {
        title: "📖 1. O‘qib tushunish (فَهْمُ الْمَقْرُوءِ) — Attanal rasmiy qoidasi",
        items: [
          "<b>Ajratilgan vaqt:</b> 50 daqiqa (o‘zgarmas).",
          "<b>Tuzilmasi:</b> 30 ta savol. Maksimal ball — <b>100 ball</b>.",
          STRICT_ENTRY_RULE
        ]
      },
      tinglash: {
        title: "🎧 2. Eshitib tushunish (فَهْمُ الْمَسْمُوعِ) — Attanal rasmiy qoidasi",
        items: [
          "<b>Ajratilgan vaqt:</b> 35 daqiqa (o‘zgarmas).",
          "<b>Audio qoidasi:</b> Audio yozuv faqat <b>2 marta</b> tinglanadi. Maksimal ball — <b>100 ball</b>.",
          STRICT_ENTRY_RULE
        ]
      },
      gapirish: {
        title: "🎙️ 3. Gapirish mahorati (مَهَارَةُ التَّحَدُّثِ) — Attanal rasmiy qoidasi",
        items: [
          "<b>Ajratilgan vaqt:</b> 15 daqiqa (o‘zgarmas).",
          "<b>Talab:</b> Adabiy arab tilida (الفُصْحَى) javob berish. Maksimal ball — <b>100 ball</b>.",
          STRICT_ENTRY_RULE
        ]
      },
      yozish: {
        title: "✍️ 4. Yozuv mahorati (مَهَارَةُ الْكِتَابَةِ) — Attanal rasmiy qoidasi",
        items: [
          "<b>Ajratilgan vaqt:</b> 45 daqiqa (o‘zgarmas).",
          "<b>Topshiriqlar:</b> Rasmiy xat va tahliliy maqola. Maksimal ball — <b>100 ball</b>.",
          STRICT_ENTRY_RULE
        ]
      },
      grammatika: {
        title: "📐 5. Grammatika (الْقَوَاعِدُ) — Attanal rasmiy qoidasi",
        items: [
          "<b>Ajratilgan vaqt:</b> 30 daqiqa (o‘zgarmas).",
          "<b>Tuzilmasi:</b> Nahv va Sarf qoidalari bo‘yicha 30 ta savol. Maksimal ball — <b>100 ball</b>.",
          STRICT_ENTRY_RULE
        ]
      }
    },
    "Darajaviy": {
      oqish: {
        title: "📖 1. O‘qib tushunish — Darajaviy imtihon qoidasi",
        items: [
          "<b>Baholash:</b> Maksimal ball — <b>100 ball</b>.",
          STRICT_ENTRY_RULE
        ]
      },
      tinglash: {
        title: "🎧 2. Eshitib tushunish — Darajaviy imtihon qoidasi",
        items: [
          "<b>Baholash:</b> Maksimal ball — <b>100 ball</b>.",
          STRICT_ENTRY_RULE
        ]
      },
      gapirish: {
        title: "🎙️ 3. Gapirish mahorati — Darajaviy imtihon qoidasi",
        items: [
          "<b>Baholash:</b> Maksimal ball — <b>100 ball</b>.",
          STRICT_ENTRY_RULE
        ]
      },
      yozish: {
        title: "✍️ 4. Yozuv mahorati — Darajaviy imtihon qoidasi",
        items: [
          "<b>Baholash:</b> Maksimal ball — <b>100 ball</b>.",
          STRICT_ENTRY_RULE
        ]
      },
      grammatika: {
        title: "📐 5. Grammatika — Darajaviy imtihon qoidasi",
        items: [
          "<b>Baholash:</b> Maksimal ball — <b>100 ball</b>.",
          STRICT_ENTRY_RULE
        ]
      }
    }
  };

  function getSectionMinutes(sysName, secKey, adminCfg) {
    if (FIXED_EXAM_STANDARDS[sysName]) {
      return Number(FIXED_EXAM_STANDARDS[sysName].minutes[secKey] || 30);
    }
    const cfg = adminCfg || {};
    return Number(cfg["daraja_min_" + secKey] || 30);
  }

  function getAudioPlayLimit(sysName, adminCfg) {
    if (FIXED_EXAM_STANDARDS[sysName]) {
      return Number(FIXED_EXAM_STANDARDS[sysName].maxAudioPlays);
    }
    const cfg = adminCfg || {};
    return Number(cfg.daraja_max_audio || 2);
  }

  function normalizeScoreToSystemStandard(sysName, rawScore, rawMax) {
    const stdMax = FIXED_EXAM_STANDARDS[sysName] ? FIXED_EXAM_STANDARDS[sysName].maxScorePerSection : 100;
    if (rawMax > 0 && rawMax !== stdMax) {
      return Math.round((rawScore / rawMax) * stdMax * 10) / 10;
    }
    return Math.min(stdMax, Math.max(0, rawScore));
  }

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

  // 1-rasm: Belbog' faqat C1 va C2 da qoldi, B2 da sof tilla rang saqlanib belbog'i olib tashlandi
  function buildSystemLevelRibbon(sysName, stObj) {
    const rawLevel = String((stObj && stObj.level) || "A1").toUpperCase();
    const m = rawLevel.match(/\b(C2|C1|B2|B1|A2|A1)\b/);
    const code = m ? m[1] : "A1";

    // C1 va C2 — Belida tilla belbog'i bilan
    if (code === "C1" || code === "C2") {
      return `
        <button type="button" class="sys-rank-pill" data-sys="${sysName}" title="Bo‘lim ballarini ko‘rish uchun bosing"
          style="position:relative;width:100%;padding:9px 12px;border:2px solid #facc15;border-radius:12px;background:linear-gradient(135deg,#064e3b,#047857,#0f766e);color:#ffffff;font-size:14px;font-weight:900;letter-spacing:0.6px;cursor:pointer;overflow:hidden;box-shadow:0 4px 12px rgba(4,120,87,0.32);">
          <span style="position:absolute;left:0;right:0;top:50%;height:3px;background:linear-gradient(90deg,transparent,#fde047,#f59e0b,#fde047,transparent);transform:translateY(-50%);opacity:0.6;pointer-events:none;"></span>
          <span style="position:relative;z-index:2;background:rgba(6,78,59,0.92);padding:2px 13px;border-radius:20px;border:1.5px solid #fde047;color:#fef08a;">
            🎗️ Daraja ${code}
          </span>
        </button>
      `;
    }

    // B2 — Sof tilla rang saqlanib qoldi, belbog'siz toza dizayn
    if (code === "B2") {
      return `
        <button type="button" class="sys-rank-pill" data-sys="${sysName}" title="Bo‘lim ballarini ko‘rish uchun bosing"
          style="width:100%;padding:9px 12px;border:2px solid #eab308;border-radius:12px;background:linear-gradient(135deg,#fde047,#facc15,#eab308);color:#422006;font-size:14px;font-weight:900;letter-spacing:0.6px;cursor:pointer;box-shadow:0 4px 12px rgba(234,179,8,0.32);">
          Daraja B2
        </button>
      `;
    }

    // B1 — Kumush rang
    if (code === "B1") {
      return `
        <button type="button" class="sys-rank-pill" data-sys="${sysName}" title="Bo‘lim ballarini ko‘rish uchun bosing"
          style="width:100%;padding:9px 12px;border:2px solid #94a3b8;border-radius:12px;background:linear-gradient(135deg,#f8fafc,#e2e8f0,#cbd5e1);color:#1e293b;font-size:14px;font-weight:900;letter-spacing:0.6px;cursor:pointer;box-shadow:0 3px 8px rgba(100,116,139,0.22);">
          Daraja B1
        </button>
      `;
    }

    // A2 — Bronza rang
    if (code === "A2") {
      return `
        <button type="button" class="sys-rank-pill" data-sys="${sysName}" title="Bo‘lim ballarini ko‘rish uchun bosing"
          style="width:100%;padding:9px 12px;border:2px solid #b45309;border-radius:12px;background:linear-gradient(135deg,#fed7aa,#fdba74,#d97706);color:#431407;font-size:14px;font-weight:900;letter-spacing:0.6px;cursor:pointer;box-shadow:0 3px 8px rgba(180,83,9,0.22);">
          Daraja A2
        </button>
      `;
    }

    // A1 — Oq fonda qora yozuvda
    return `
      <button type="button" class="sys-rank-pill" data-sys="${sysName}" title="Bo‘lim ballarini ko‘rish uchun bosing"
        style="width:100%;padding:9px 12px;border:1.5px solid #cbd5e1;border-radius:12px;background:#f8fafc;color:#0f172a;font-size:14px;font-weight:900;letter-spacing:0.5px;cursor:pointer;">
        Daraja A1
      </button>
    `;
  }

  function showSystemScoreBreakdown(sysName) {
    const sess = getSession();
    if (!sess || !sess.systems) return;
    const st = sess.systems[sysName] || { oqish: 0, tinglash: 0, gapirish: 0, yozish: 0, grammatika: 0, total: 0, level: "A1" };
    const upperName = String(sess.login || "").replace(/_/g, " ").toUpperCase();
    const maxSec = sysName === "Milliy CEFR" ? 75 : 100;
    const maxTot = sysName === "Milliy CEFR" ? 300 : 500;

    let modal = document.getElementById("sysBreakdownModal");
    if (!modal) {
      modal = document.createElement("div");
      modal.id = "sysBreakdownModal";
      modal.style.cssText =
        "position:fixed;inset:0;background:rgba(15,23,42,.65);backdrop-filter:blur(3px);display:flex;align-items:center;justify-content:center;padding:16px;z-index:9995;";
      document.body.appendChild(modal);
    }

    modal.style.display = "flex";
    modal.innerHTML = `
      <div style="background:#fff;border-radius:18px;max-width:410px;width:100%;padding:22px;box-shadow:0 20px 45px rgba(0,0,0,.3);">
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;">
          <h3 style="margin:0;font-size:18px;font-weight:900;color:#0f172a;">📊 ${sysName} natijalari</h3>
          <button type="button" id="closeSysBreakBtn" style="border:none;background:#f1f5f9;border-radius:8px;padding:5px 10px;font-weight:800;cursor:pointer;">✕</button>
        </div>
        <div style="font-size:13.5px;color:#475569;margin-bottom:12px;">Imtihon topshiruvchi: <b>${upperName}</b></div>

        <div style="background:#f8fafc;border:1.5px solid #e2e8f0;border-radius:12px;padding:12px 14px;font-size:14.5px;line-height:1.9;margin-bottom:14px;">
          📖 O‘qib tushunish: <b>${st.oqish} / ${maxSec} ball</b><br/>
          🎧 Eshitib tushunish: <b>${st.tinglash} / ${maxSec} ball</b><br/>
          🎙️ Gapirish mahorati: <b>${st.gapirish} / ${maxSec} ball</b><br/>
          ✍️ Yozuv mahorati: <b>${st.yozish} / ${maxSec} ball</b>
          ${sysName !== "Milliy CEFR" ? `<br/>📐 Grammatika: <b>${st.grammatika || 0} / ${maxSec} ball</b>` : ""}
        </div>

        <div style="background:#f0fdfa;border:1.5px solid #99f6e4;border-radius:12px;padding:11px 14px;display:flex;justify-content:space-between;align-items:center;font-size:15px;color:#0f766e;font-weight:900;">
          <span>Umumiy: ${st.total} / ${maxTot}</span>
          <span>${st.level}</span>
        </div>
      </div>
    `;

    document.getElementById("closeSysBreakBtn").onclick = () => { modal.style.display = "none"; };
    modal.onclick = (e) => { if (e.target === modal) modal.style.display = "none"; };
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

      const maxPlays = getAudioPlayLimit(att.system, sess.settings);
      const srcKey = target.currentSrc || "audio_main";
      att.audioCounts = att.audioCounts || {};
      const used = Number(att.audioCounts[srcKey] || 0);

      if (used >= maxPlays) {
        target.pause();
        target.currentTime = 0;
        alert(`⛔ Audioni eshitish limiti tugadi (${att.system} qoidasiga ko‘ra maksimal ${maxPlays} marta ruxsat etilgan).`);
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

  function extractCurrentSectionScore(secId, sysName) {
    const secEl = document.getElementById(secId);
    if (!secEl) return 0;
    const text = secEl.innerText || "";
    const pair = text.match(/(\d+(?:\.\d+)?)\s*\/\s*(\d+(?:\.\d+)?)\s*ball/i);
    if (pair) {
      return normalizeScoreToSystemStandard(sysName, Number(pair[1]) || 0, Number(pair[2]) || 0);
    }
    const single = text.match(/(?:Jami\s*ball|Umumiy\s*ball|Natija\s*ball|Ball)\s*[:\-]\s*(\d+(?:\.\d+)?)/i);
    return single ? normalizeScoreToSystemStandard(sysName, Number(single[1]) || 0, 0) : 0;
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
    const score = extractCurrentSectionScore(att.secId, att.system);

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
      openExamHub(att.system, att.darajaLevel, true, null);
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
    const maxSec = sysName === "Milliy CEFR" ? 75 : 100;
    const maxTot = sysName === "Milliy CEFR" ? 300 : 500;

    modal.style.display = "flex";
    modal.innerHTML = `
      <div style="background:#fff;border-radius:22px;max-width:460px;width:100%;padding:28px 24px;text-align:center;box-shadow:0 25px 60px rgba(0,0,0,.45);">
        <div style="font-size:52px;margin-bottom:8px;">🏆</div>
        <div style="font-size:13px;font-weight:800;color:#0f766e;text-transform:uppercase;letter-spacing:1px;">
          ${sysName} • YAKUNIY NATIJA
        </div>
        <h2 style="margin:6px 0 14px;font-size:22px;font-weight:900;color:#0f172a;">${upperName}</h2>

        <div style="background:#f8fafc;border:1.5px solid #e2e8f0;border-radius:14px;padding:14px;text-align:left;font-size:14px;line-height:1.85;margin-bottom:16px;">
          📖 O‘qib tushunish: <b>${st.oqish} / ${maxSec} ball</b><br/>
          🎧 Eshitib tushunish: <b>${st.tinglash} / ${maxSec} ball</b><br/>
          🎙️ Gapirish mahorati: <b>${st.gapirish} / ${maxSec} ball</b><br/>
          ✍️ Yozuv mahorati: <b>${st.yozish} / ${maxSec} ball</b>
          ${sysName !== "Milliy CEFR" ? `<br/>📐 Grammatika: <b>${st.grammatika || 0} / ${maxSec} ball</b>` : ""}
        </div>

        <div style="background:linear-gradient(135deg,#0f766e,#0d9488);color:#fff;border-radius:16px;padding:16px;margin-bottom:18px;">
          <div style="font-size:14px;opacity:0.9;">UMUMIY BALL</div>
          <div style="font-size:34px;font-weight:900;margin:2px 0;">${st.total} / ${maxTot}</div>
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

  function openExamHub(selectedSys, selectedDaraja, rulesAccepted, pendingSecKey) {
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
    const cfg = sess.settings || {};

    // Darajaviy uchun tanlangan va qulflangan darajani tekshirish
    const stDaraja = (sess.systems && sess.systems["Darajaviy"]) || {};
    const savedDarajaLock = localStorage.getItem(DARAJA_LOCK_KEY) || "";
    const hasCompletedDarajaAny = (stDaraja.completed && stDaraja.completed.length > 0);
    const lockedDarajaLvl = hasCompletedDarajaAny
      ? (stDaraja.subLevel || savedDarajaLock || "A1")
      : (savedDarajaLock || "");
    const darajaLvl = selectedDaraja || lockedDarajaLvl || "A1";

    // 1-EKRAN: BOSH SAHIFA
    if (!activeSys) {
      const systemsList = [
        { name: "Milliy CEFR", flag: "🇺🇿" },
        { name: "Attanal", flag: "🇸🇦" },
        { name: "Darajaviy", flag: "🎯" }
      ];

      hub.innerHTML = `
        <div style="max-width:720px;margin:0 auto;">
          <div style="display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:10px;background:linear-gradient(135deg,#0f766e,#0d9488);color:#fff;padding:14px 18px;border-radius:16px;margin-bottom:20px;box-shadow:0 4px 12px rgba(15,118,110,0.22);">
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

          <h3 style="margin:0 0 12px;font-size:16px;color:#334155;">Imtihon tizimini tanlang:</h3>
          <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(195px,1fr));gap:14px;margin-bottom:22px;">
            ${systemsList.map(item => `
              <div style="display:flex;flex-direction:column;gap:8px;">
                ${buildSystemLevelRibbon(item.name, sess.systems[item.name])}
                <button type="button" class="hub-sys-card" data-sys="${item.name}"
                  style="background:#fff;border:2px solid #cbd5e1;border-radius:18px;padding:24px 16px;text-align:center;cursor:pointer;box-shadow:0 2px 8px rgba(0,0,0,0.04);">
                  <div style="font-size:40px;margin-bottom:8px;">${item.flag}</div>
                  <div style="font-size:19px;font-weight:900;color:#0f172a;">${item.name}</div>
                </button>
              </div>
            `).join("")}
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

      hub.querySelectorAll(".sys-rank-pill").forEach(pill => {
        pill.onclick = (e) => {
          e.stopPropagation();
          showSystemScoreBreakdown(pill.getAttribute("data-sys"));
        };
      });

      hub.querySelectorAll(".hub-sys-card").forEach(btn => {
        btn.onclick = () => {
          const sys = btn.getAttribute("data-sys");
          const skipRules = (sys === "Darajaviy");
          openExamHub(sys, null, skipRules, null);
        };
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

    // 2-EKRAN: UMUMIY QOIDALAR SAHIFASI
    if (!rulesAccepted && SYSTEM_RULES[activeSys]) {
      const ruleObj = SYSTEM_RULES[activeSys];
      hub.innerHTML = `
        <div style="max-width:660px;margin:0 auto;">
          <div style="margin-bottom:14px;">
            <button type="button" id="backFromRulesBtn"
              style="background:#fff;border:1.5px solid #cbd5e1;padding:9px 15px;border-radius:10px;font-weight:700;cursor:pointer;">
              ← Tizimlarga qaytish
            </button>
          </div>

          <div style="background:#fff;border-radius:18px;padding:24px;border:1.5px solid #cbd5e1;box-shadow:0 6px 20px rgba(0,0,0,0.06);">
            <h2 style="margin:0 0 16px;font-size:21px;font-weight:900;color:#0f766e;">${ruleObj.title}</h2>
            <ul style="margin:0 0 22px;padding-left:20px;font-size:15px;line-height:1.85;color:#1e293b;">
              ${ruleObj.criteria.map(line => `<li style="margin-bottom:11px;">${line}</li>`).join("")}
            </ul>

            <button type="button" id="acceptRulesBtn"
              style="width:100%;padding:14px;border:none;border-radius:12px;background:#0f766e;color:#fff;font-size:16.5px;font-weight:900;cursor:pointer;box-shadow:0 4px 12px rgba(15,118,110,0.28);">
              ✅ O‘qib chiqdim — Bo‘limlarga o‘tish
            </button>
          </div>
        </div>
      `;

      document.getElementById("backFromRulesBtn").onclick = () => openExamHub(null);
      document.getElementById("acceptRulesBtn").onclick = () => openExamHub(activeSys, darajaLvl, true, null);
      return;
    }

    // 4-EKRAN: BO'LIMNING ICHKI QOIDASI VA QAT'IY QOIDA
    if (pendingSecKey && SECTION_RULES[activeSys] && SECTION_RULES[activeSys][pendingSecKey]) {
      const secObj = (SYSTEM_SECTIONS[activeSys] || []).find(s => s.key === pendingSecKey);
      const secRule = SECTION_RULES[activeSys][pendingSecKey];
      const mins = getSectionMinutes(activeSys, pendingSecKey, cfg);

      hub.innerHTML = `
        <div style="max-width:660px;margin:0 auto;">
          <div style="margin-bottom:14px;">
            <button type="button" id="backFromSecRuleBtn"
              style="background:#fff;border:1.5px solid #cbd5e1;padding:9px 15px;border-radius:10px;font-weight:700;cursor:pointer;">
              ← Bo‘limlarga qaytish
            </button>
          </div>

          <div style="background:#fff;border-radius:18px;padding:24px;border:2px solid #0f766e;box-shadow:0 8px 24px rgba(15,118,110,0.12);">
            <div style="display:inline-block;background:#f0fdfa;color:#0f766e;border:1px solid #99f6e4;padding:5px 14px;border-radius:20px;font-size:13.5px;font-weight:800;margin-bottom:12px;">
              ${activeSys} • ⏱️ Ajratilgan vaqt: ${mins} daqiqa
            </div>
            <h2 style="margin:0 0 16px;font-size:20px;font-weight:900;color:#0f172a;">${secRule.title}</h2>
            <ul style="margin:0 0 22px;padding-left:20px;font-size:15px;line-height:1.85;color:#1e293b;">
              ${secRule.items.map(line => `<li style="margin-bottom:11px;">${line}</li>`).join("")}
            </ul>

            <button type="button" id="acceptSecRuleAndStartBtn"
              style="width:100%;padding:14px;border:none;border-radius:12px;background:#16a34a;color:#fff;font-size:16.5px;font-weight:900;cursor:pointer;box-shadow:0 4px 12px rgba(22,163,74,0.3);">
              ✅ O‘qib chiqdim — Testni boshlash
            </button>
          </div>
        </div>
      `;

      document.getElementById("backFromSecRuleBtn").onclick = () => openExamHub(activeSys, darajaLvl, true, null);
      document.getElementById("acceptSecRuleAndStartBtn").onclick = () => {
        if (!secObj) return;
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
      return;
    }

    // 3-EKRAN: YO'NALISHLARNI TANLASH SAHIFASI (4- va 5-rasm talablari asosida)
    const st = sess.systems[activeSys] || { completed: [] };
    const sections = SYSTEM_SECTIONS[activeSys] || [];
    const headerTitle = activeSys === "Darajaviy" ? "DARAJAVIY IMTIHON" : activeSys.toUpperCase();
    const isLevelLocked = Boolean(lockedDarajaLvl);

    hub.innerHTML = `
      <div style="max-width:720px;margin:0 auto;">
        <!-- Yuqori qator: chapda Ortga, o'rtada KATTA TIZIM NOMI, o'ngda Ball -->
        <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;margin-bottom:18px;">
          <button type="button" id="backToSystemsBtn"
            style="background:#fff;border:1.5px solid #cbd5e1;padding:9px 14px;border-radius:11px;font-size:14px;font-weight:800;cursor:pointer;flex-shrink:0;">
            ← Tizimlarga qaytish
          </button>

          <div style="font-size:22px;font-weight:900;color:#0f172a;text-align:center;letter-spacing:0.7px;flex:1;">
            ${headerTitle}
          </div>

          <span style="background:#facc15;color:#0f172a;padding:7px 14px;border-radius:20px;font-weight:900;font-size:14.5px;flex-shrink:0;">
            ${st.level} (${st.total} ball)
          </span>
        </div>

        <!-- 5-rasm: Faqat Darajaviyda — darajalarni bosganda qolganlari bloklanadi va qatorni to'ldiradi -->
        ${activeSys === "Darajaviy" ? `
          <div style="background:#fff;border-radius:16px;padding:16px 18px;border:1.5px solid #cbd5e1;margin-bottom:16px;">
            <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:12px;">
              <span style="font-size:15px;font-weight:900;color:#0f172a;">🎯 Darajangizni tanlang:</span>
              ${isLevelLocked ? `<span style="font-size:12.5px;font-weight:800;color:#0f766e;background:#f0fdfa;padding:3px 10px;border-radius:8px;border:1px solid #99f6e4;">🔒 ${lockedDarajaLvl} tanlandi</span>` : ""}
            </div>
            <div style="display:grid;grid-template-columns:repeat(6,1fr);gap:8px;width:100%;">
              ${["A1", "A2", "B1", "B2", "C1", "C2"].map(lvl => {
                const isSelected = (darajaLvl === lvl);
                const disabledAttr = (isLevelLocked && !isSelected) ? "disabled" : "";
                return `
                  <button type="button" class="hub-lvl-btn" data-lvl="${lvl}" ${disabledAttr}
                    style="width:100%;padding:13px 4px;border-radius:12px;font-size:16px;font-weight:900;cursor:${disabledAttr ? "not-allowed" : "pointer"};border:2px solid ${isSelected ? "#0f766e" : "#cbd5e1"};background:${isSelected ? "#0f766e" : "#f8fafc"};color:${isSelected ? "#fff" : "#334155"};opacity:${disabledAttr ? "0.42" : "1"};">
                    ${lvl}
                  </button>
                `;
              }).join("")}
            </div>
          </div>
        ` : ""}

        <!-- Yo'nalishlar ro'yxati (kattalashtirilgan, ko'zga aniq tashlanadigan shriftlar bilan) -->
        <div style="display:flex;flex-direction:column;gap:12px;">
          ${sections.map(sec => {
            const isDone = (st.completed || []).includes(sec.key);
            const mins = getSectionMinutes(activeSys, sec.key, cfg);
            const secScore = st[sec.key] || 0;
            const maxSec = activeSys === "Milliy CEFR" ? 75 : 100;
            return `
              <button type="button" class="hub-sec-btn" data-key="${sec.key}" ${isDone ? "disabled" : ""}
                style="background:${isDone ? "#f8fafc" : "#fff"};border:2px solid ${isDone ? "#86efac" : "#cbd5e1"};border-radius:16px;padding:18px 20px;display:flex;align-items:center;justify-content:space-between;gap:12px;cursor:${isDone ? "not-allowed" : "pointer"};opacity:${isDone ? "0.88" : "1"};box-shadow:0 2px 8px rgba(0,0,0,0.03);">
                <div style="text-align:left;">
                  <div style="font-size:19px;font-weight:900;color:#0f172a;line-height:1.35;">${sec.icon} ${sec.title}</div>
                  <div style="font-size:14.5px;font-weight:600;color:#475569;margin-top:4px;">⏱️ Vaqt: ${mins} daqiqa • Maksimal: ${maxSec} ball</div>
                </div>
                <div style="flex-shrink:0;">
                  ${isDone
                    ? `<span style="background:#dcfce7;color:#166534;padding:8px 14px;border-radius:11px;font-weight:900;font-size:14.5px;">✅ Topshirildi (${secScore}/${maxSec})</span>`
                    : `<span style="background:#0f766e;color:#fff;padding:10px 18px;border-radius:11px;font-weight:900;font-size:15px;">Boshlash →</span>`
                  }
                </div>
              </button>
            `;
          }).join("")}
        </div>
      </div>
    `;

    document.getElementById("backToSystemsBtn").onclick = () => openExamHub(null);

    hub.querySelectorAll(".hub-lvl-btn:not([disabled])").forEach(b => {
      b.onclick = () => {
        const chosen = b.getAttribute("data-lvl");
        localStorage.setItem("arab_daraja_lvl", chosen);
        localStorage.setItem(DARAJA_LOCK_KEY, chosen);
        openExamHub("Darajaviy", chosen, true, null);
      };
    });

    hub.querySelectorAll(".hub-sec-btn:not([disabled])").forEach(b => {
      b.onclick = () => {
        const key = b.getAttribute("data-key");
        const secObj = sections.find(s => s.key === key);
        if (!secObj) return;

        // Darajaviy tanlangan bo'lsa, daraja qulflanadi
        if (activeSys === "Darajaviy") {
          localStorage.setItem(DARAJA_LOCK_KEY, darajaLvl);
        }

        if (SECTION_RULES[activeSys] && SECTION_RULES[activeSys][key]) {
          openExamHub(activeSys, darajaLvl, true, key);
          return;
        }

        const mins = getSectionMinutes(activeSys, key, cfg);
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

        <div style="background:#f0fdfa;border:1px solid #99f6e4;border-radius:10px;padding:10px 12px;font-size:12.5px;color:#0f766e;margin-bottom:14px;">
          🔒 <b>Milliy CEFR</b> (60/35/15/45 daq, audio 1x) va <b>Attanal</b> (50/35/15/45/30 daq, audio 2x) rasmiy qoidalar asosida o‘zgarmas qilib qulflangan. Quyida faqat <b>Darajaviy</b> imtihon vaqtlarini sozlashingiz mumkin:
        </div>

        <h4 style="margin:0 0 8px;color:#0f766e;">1. 🎯 Darajaviy imtihon daqiqalari va Audio cheklovi</h4>
        <div style="display:grid;grid-template-columns:repeat(2,1fr);gap:10px;margin-bottom:12px;font-size:13px;">
          <label>📖 O‘qish (daqiqa): <input type="number" id="adm_min_oqish" value="${cfg.daraja_min_oqish || 45}" style="width:100%;padding:7px;border:1px solid #cbd5e1;border-radius:8px;"/></label>
          <label>🎧 Tinglash (daqiqa): <input type="number" id="adm_min_tinglash" value="${cfg.daraja_min_tinglash || 30}" style="width:100%;padding:7px;border:1px solid #cbd5e1;border-radius:8px;"/></label>
          <label>🎙️ Gapirish (daqiqa): <input type="number" id="adm_min_gapirish" value="${cfg.daraja_min_gapirish || 15}" style="width:100%;padding:7px;border:1px solid #cbd5e1;border-radius:8px;"/></label>
          <label>✍️ Yozuv (daqiqa): <input type="number" id="adm_min_yozish" value="${cfg.daraja_min_yozish || 40}" style="width:100%;padding:7px;border:1px solid #cbd5e1;border-radius:8px;"/></label>
          <label>📐 Grammatika (daqiqa): <input type="number" id="adm_min_grammatika" value="${cfg.daraja_min_grammatika || 25}" style="width:100%;padding:7px;border:1px solid #cbd5e1;border-radius:8px;"/></label>
          <label>🔊 Audio eshitish soni: <input type="number" id="adm_max_audio" value="${cfg.daraja_max_audio || 2}" style="width:100%;padding:7px;border:1px solid #cbd5e1;border-radius:8px;"/></label>
        </div>
        <button type="button" id="saveAdminCfgBtn" style="width:100%;padding:10px;border:none;border-radius:10px;background:#0f766e;color:#fff;font-weight:800;cursor:pointer;margin-bottom:18px;">
          💾 Darajaviy sozlamalarini saqlash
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
          daraja_min_oqish: Number(document.getElementById("adm_min_oqish").value),
          daraja_min_tinglash: Number(document.getElementById("adm_min_tinglash").value),
          daraja_min_gapirish: Number(document.getElementById("adm_min_gapirish").value),
          daraja_min_yozish: Number(document.getElementById("adm_min_yozish").value),
          daraja_min_grammatika: Number(document.getElementById("adm_min_grammatika").value),
          daraja_max_audio: Number(document.getElementById("adm_max_audio").value)
        }
      });
      if (res && res.ok) {
        sess.settings = res.settings;
        setSession(sess);
        alert("✅ Darajaviy imtihon sozlamalari saqlandi!");
      }
      btn.textContent = "💾 Darajaviy sozlamalarini saqlash";
    };

    document.getElementById("resetStudentSecBtn").onclick = async () => {
      const btn = document.getElementById("resetStudentSecBtn");
      btn.textContent = "Bajarilmoqda...";
      const targetUser = document.getElementById("admTargetStudent").value;
      const targetSys = document.getElementById("admTargetSys").value;
      const targetSec = document.getElementById("admTargetSec").value;
      const res = await apiCall({
        action: "reset_section",
        login: sess.login,
        password: sess.password,
        targetLogin: targetUser,
        targetSystem: targetSys,
        targetSection: targetSec
      });
      if (res && res.ok) {
        sess.allStudents = res.allStudents;
        if (targetSys === "Darajaviy" && targetSec === "all" && targetUser === sess.login) {
          localStorage.removeItem(DARAJA_LOCK_KEY);
        }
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
