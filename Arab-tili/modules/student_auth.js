(function () {
  const SHEET_API_URL = "https://script.google.com/macros/s/AKfycbzgw6wYwc_LJbmwFrcxRdQ4yiREFCXRdsgVPnRbQvRbM3ktFf6hFa9g-xLAQtmFAvVW/exec";

  const SESSION_KEY = "arab_exam_session_v20";
  const ACTIVE_ATTEMPT_KEY = "arab_active_attempt_v20";
  const DARAJA_LOCK_PREFIX = "arab_daraja_locked_lvl_v21_";
  const FONT_SIZE_KEY = "arab_exam_font_scale_v20";
  const HARAKAT_ADMIN_KEY = "arab_admin_harakat_enabled";

  function getSystemDisplayName(sysKey) {
    if (sysKey === "Attanal") return "Attanal al-Arobiy";
    if (sysKey === "Darajaviy") return "Darajaviy Imtihon";
    return "Milliy CEFR";
  }

  // O'ZGARMAS RASMIY STANDARTLAR (Milliy CEFR va Attanal al-Arobiy)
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

  // Barcha tizimlarda bo'lim nomlari raqamsiz
  const SYSTEM_SECTIONS = {
    "Milliy CEFR": [
      { key: "oqish", tab: "tarjima", secId: "sec-tarjima", title: "O‘qib tushunish", arTitle: "فَهْمُ الْمَقْرُوءِ", icon: "📖" },
      { key: "tinglash", tab: "tinglash", secId: "sec-tinglash", title: "Eshitib tushunish", arTitle: "فَهْمُ الْمَسْمُوعِ", icon: "🎧" },
      { key: "gapirish", tab: "gapirish", secId: "sec-gapirish", title: "Gapirish mahorati", arTitle: "مَهَارَةُ التَّحَدُّثِ", icon: "🎙️" },
      { key: "yozish", tab: "kitaba", secId: "sec-kitaba", title: "Yozuv mahorati", arTitle: "مَهَارَةُ الْكِتَابَةِ", icon: "✍️" }
    ],
    "Attanal": [
      { key: "oqish", tab: "tarjima", secId: "sec-tarjima", title: "O‘qib tushunish", arTitle: "فَهْمُ الْمَقْرُوءِ", icon: "📖" },
      { key: "tinglash", tab: "tinglash", secId: "sec-tinglash", title: "Eshitib tushunish", arTitle: "فَهْمُ الْمَسْمُوعِ", icon: "🎧" },
      { key: "gapirish", tab: "gapirish", secId: "sec-gapirish", title: "Gapirish mahorati", arTitle: "مَهَارَةُ التَّحَدُّثِ", icon: "🎙️" },
      { key: "yozish", tab: "kitaba", secId: "sec-kitaba", title: "Yozuv mahorati", arTitle: "مَهَارَةُ الْكِتَابَةِ", icon: "✍️" },
      { key: "grammatika", tab: "grammatika", secId: "sec-grammatika", title: "Grammatika", arTitle: "الْقَوَاعِدُ", icon: "📐" }
    ],
    "Darajaviy": [
      { key: "oqish", tab: "tarjima", secId: "sec-tarjima", title: "O‘qib tushunish", arTitle: "فَهْمُ الْمَقْرُوءِ", icon: "📖" },
      { key: "tinglash", tab: "tinglash", secId: "sec-tinglash", title: "Eshitib tushunish", arTitle: "فَهْمُ الْمَسْمُوعِ", icon: "🎧" },
      { key: "gapirish", tab: "gapirish", secId: "sec-gapirish", title: "Gapirish mahorati", arTitle: "مَهَارَةُ التَّحَدُّثِ", icon: "🎙️" },
      { key: "yozish", tab: "kitaba", secId: "sec-kitaba", title: "Yozuv mahorati", arTitle: "مَهَارَةُ الْكِتَابَةِ", icon: "✍️" },
      { key: "grammatika", tab: "grammatika", secId: "sec-grammatika", title: "Grammatika", arTitle: "الْقَوَاعِدُ", icon: "📐" }
    ]
  };

  const SYSTEM_RULES = {
    "Milliy CEFR": {
      title: "🇺🇿 Milliy CEFR (Multilevel) — Rasmiy qoidalar va baholash tartibi",
      criteria: [
        "<b>Imtihon tuzilmasi:</b> 4 ta bo‘limdan iborat — <b>O‘qish (60 daq)</b>, <b>Tinglash (35 daq)</b>, <b>Gapirish (15 daq)</b> va <b>Yozuv (45 daq)</b>.",
        "<b>Yangilangan baholash tizimi (75 ballik shkala):</b> Har bir ko‘nikma alohida <b>0 dan 75 ballgacha</b> baholanadi, jami maksimal ball — <b>300 ball</b>.",
        "<b>Umumiy daraja mezonlari (4 ta bo‘lim yig‘indisi):</b><br>• <b>C1 daraja:</b> 255 – 300 ball<br>• <b>B2 daraja:</b> 195 – 254 ball<br>• <b>B1 daraja:</b> 135 – 194 ball<br>• <b>A2 daraja:</b> 75 – 134 ball<br>• <b>A1:</b> 0 – 74 ball",
        "<b>Qatʼiy rasmiy tartib:</b> Barcha vaqt va ball mezonlari o‘zgarmas Milliy CEFR dasturi asosida ishlaydi."
      ]
    },
    "Attanal": {
      title: '🇸🇦 Attanal al-Arobiy <span dir="rtl" lang="ar">(التَّنَالُ الْعَرَبِيُّ)</span> — Rasmiy qoidalar va baholash tartibi',
      criteria: [
        "<b>Xalqaro standart:</b> 5 ta bo‘limdan iborat — <b>O‘qish (50 daq)</b>, <b>Tinglash (35 daq)</b>, <b>Gapirish (15 daq)</b>, <b>Yozuv (45 daq)</b> va <b>Grammatika (30 daq)</b>.",
        '<b>Baholash shkalasi (500 ball):</b> Har bir bo‘lim <b>100 balldan</b> baholanadi:<br>• <b>425 – 500 ball:</b> <span dir="rtl" lang="ar">مُتَقَدِّم جِدًّا</span> (C1+)<br>• <b>350 – 424 ball:</b> <span dir="rtl" lang="ar">مُتَقَدِّم</span> (B2)<br>• <b>260 – 349 ball:</b> <span dir="rtl" lang="ar">مُتَوَسِّط</span> (B1)<br>• <b>175 – 259 ball:</b> <span dir="rtl" lang="ar">أَسَاسِي</span> (A2)<br>• <b>0 – 174 ball:</b> <span dir="rtl" lang="ar">مُبْتَدِئ</span> (A1)',
        "<b>Qatʼiy rasmiy tartib:</b> Barcha vaqt va ball mezonlari o‘zgarmas xalqaro standart asosida ishlaydi."
      ]
    }
  };

  const STRICT_ENTRY_RULE =
    "<b>Qatʼiy qoida:</b> Kirib chiqqaningizdan so‘ng bu yo‘nalish yopiladi va qayta topshirish imkoni bo‘lmaydi; shundan keyin navbatdagi yo‘nalishga o‘tishingiz mumkin bo‘ladi.";

  const SECTION_RULES = {
    "Milliy CEFR": {
      oqish: {
        title: '📖 O‘qib tushunish <span dir="rtl" lang="ar">(فَهْمُ الْمَقْرُوءِ)</span> — Rasmiy qoida',
        items: [
          "<b>Ajratilgan vaqt:</b> 60 daqiqa (o‘zgarmas).",
          "<b>Tuzilmasi:</b> 5 ta qismdan iborat, jami <b>35 ta test savoli</b> (bo‘shliqlarni to‘ldirish, moslashtirish, sarlavha tanlash, ko‘p tanlovli va To‘g‘ri/Noto‘g‘ri savollar).",
          "<b>Baholash:</b> Maksimal ball — <b>75 ball</b>.",
          STRICT_ENTRY_RULE
        ]
      },
      tinglash: {
        title: '🎧 Eshitib tushunish <span dir="rtl" lang="ar">(فَهْمُ الْمَسْمُوعِ)</span> — Rasmiy qoida',
        items: [
          "<b>Ajratilgan vaqt:</b> 35 daqiqa (o‘zgarmas).",
          "<b>Audio qoidasi:</b> Har bir audio yozuv rasmiy imtihon tartibiga ko‘ra faqat <b>1 marta</b> eshittiriladi — diqqat bilan tinglang.",
          "<b>Baholash:</b> 35 ta savol natijasi <b>75 ballik</b> shkalada baholanadi.",
          STRICT_ENTRY_RULE
        ]
      },
      gapirish: {
        title: '🎙️ Gapirish mahorati <span dir="rtl" lang="ar">(مَهَارَةُ التَّحَدُّثِ)</span> — Rasmiy qoida',
        items: [
          "<b>Ajratilgan vaqt:</b> 15 daqiqa (o‘zgarmas).",
          "<b>Tuzilmasi:</b> 3 bosqichli suhbat va monolog (qisqa savol-javob, rasm/vaziyat tasviri, muammoli mavzu muhokamasi).",
          "<b>Baholash:</b> Maksimal ball — <b>75 ball</b>.",
          STRICT_ENTRY_RULE
        ]
      },
      yozish: {
        title: '✍️ Yozuv mahorati <span dir="rtl" lang="ar">(مَهَارَةُ الْكِتَابَةِ)</span> — Rasmiy qoida',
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
        title: '📖 O‘qib tushunish <span dir="rtl" lang="ar">(فَهْمُ الْمَقْرُوءِ)</span> — Attanal al-Arobiy rasmiy qoidasi',
        items: [
          "<b>Ajratilgan vaqt:</b> 50 daqiqa (o‘zgarmas).",
          "<b>Tuzilmasi:</b> 30 ta savol. Maksimal ball — <b>100 ball</b>.",
          STRICT_ENTRY_RULE
        ]
      },
      tinglash: {
        title: '🎧 Eshitib tushunish <span dir="rtl" lang="ar">(فَهْمُ الْمَسْمُوعِ)</span> — Attanal al-Arobiy rasmiy qoidasi',
        items: [
          "<b>Ajratilgan vaqt:</b> 35 daqiqa (o‘zgarmas).",
          "<b>Audio qoidasi:</b> Audio yozuv faqat <b>2 marta</b> tinglanadi. Maksimal ball — <b>100 ball</b>.",
          STRICT_ENTRY_RULE
        ]
      },
      gapirish: {
        title: '🎙️ Gapirish mahorati <span dir="rtl" lang="ar">(مَهَارَةُ التَّحَدُّثِ)</span> — Attanal al-Arobiy rasmiy qoidasi',
        items: [
          "<b>Ajratilgan vaqt:</b> 15 daqiqa (o‘zgarmas).",
          '<b>Talab:</b> Adabiy arab tilida <span dir="rtl" lang="ar">(الفُصْحَى)</span> javob berish. Maksimal ball — <b>100 ball</b>.',
          STRICT_ENTRY_RULE
        ]
      },
      yozish: {
        title: '✍️ Yozuv mahorati <span dir="rtl" lang="ar">(مَهَارَةُ الْكِتَابَةِ)</span> — Attanal al-Arobiy rasmiy qoidasi',
        items: [
          "<b>Ajratilgan vaqt:</b> 45 daqiqa (o‘zgarmas).",
          "<b>Topshiriqlar:</b> Rasmiy xat va tahliliy maqola. Maksimal ball — <b>100 ball</b>.",
          STRICT_ENTRY_RULE
        ]
      },
      grammatika: {
        title: '📐 Grammatika <span dir="rtl" lang="ar">(الْقَوَاعِدُ)</span> — Attanal al-Arobiy rasmiy qoidasi',
        items: [
          "<b>Ajratilgan vaqt:</b> 30 daqiqa (o‘zgarmas).",
          "<b>Tuzilmasi:</b> Nahv va Sarf qoidalari bo‘yicha 30 ta savol. Maksimal ball — <b>100 ball</b>.",
          STRICT_ENTRY_RULE
        ]
      }
    },
    "Darajaviy": {
      oqish: {
        title: "📖 O‘qib tushunish — Darajaviy Imtihon qoidasi",
        items: [
          "<b>Baholash:</b> Maksimal ball — <b>100 ball</b>.",
          STRICT_ENTRY_RULE
        ]
      },
      tinglash: {
        title: "🎧 Eshitib tushunish — Darajaviy Imtihon qoidasi",
        items: [
          "<b>Baholash:</b> Maksimal ball — <b>100 ball</b>.",
          STRICT_ENTRY_RULE
        ]
      },
      gapirish: {
        title: "🎙️ Gapirish mahorati — Darajaviy Imtihon qoidasi",
        items: [
          "<b>Baholash:</b> Maksimal ball — <b>100 ball</b>.",
          STRICT_ENTRY_RULE
        ]
      },
      yozish: {
        title: "✍️ Yozuv mahorati — Darajaviy Imtihon qoidasi",
        items: [
          "<b>Baholash:</b> Maksimal ball — <b>100 ball</b>.",
          STRICT_ENTRY_RULE
        ]
      },
      grammatika: {
        title: "📐 Grammatika — Darajaviy Imtihon qoidasi",
        items: [
          "<b>Baholash:</b> Maksimal ball — <b>100 ball</b>.",
          STRICT_ENTRY_RULE
        ]
      }
    }
  };

  function getEarnedLevelInfo(sysName, stObj) {
    const total = Number((stObj && stObj.total) || 0);

    if (sysName === "Milliy CEFR") {
      if (total >= 255) return { code: "C1", label: "Daraja C1" };
      if (total >= 195) return { code: "B2", label: "Daraja B2" };
      if (total >= 135) return { code: "B1", label: "Daraja B1" };
      if (total >= 75) return { code: "A2", label: "Daraja A2" };
      return { code: "A1", label: "Daraja A1" };
    }

    if (sysName === "Attanal") {
      if (total >= 425) return { code: "C1", label: "مُتَقَدِّم جِدًّا (C1+)" };
      if (total >= 350) return { code: "B2", label: "مُتَقَدِّم (B2)" };
      if (total >= 260) return { code: "B1", label: "مُتَوَسِّط (B1)" };
      if (total >= 175) return { code: "A2", label: "أَسَاسِي (A2)" };
      return { code: "A1", label: "مُبْتَدِئ (A1)" };
    }

    if (total >= 450) return { code: "C2", label: "Daraja C2" };
    if (total >= 385) return { code: "C1", label: "Daraja C1" };
    if (total >= 310) return { code: "B2", label: "Daraja B2" };
    if (total >= 230) return { code: "B1", label: "Daraja B1" };
    if (total >= 140) return { code: "A2", label: "Daraja A2" };
    return { code: "A1", label: "Daraja A1" };
  }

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

  function getDarajaLockKey(login) {
    return DARAJA_LOCK_PREFIX + normalizeName(login || "guest");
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

  const nativeConfirm = window.confirm.bind(window);
  let bypassConfirmOnce = false;
  window.confirm = function (msg) {
    if (bypassConfirmOnce) {
      bypassConfirmOnce = false;
      return true;
    }
    if (getAttempt()) {
      return true;
    }
    return nativeConfirm(msg);
  };

  async function apiCall(payload) {
    const resp = await fetch(SHEET_API_URL, {
      method: "POST",
      headers: { "Content-Type": "text/plain;charset=utf-8" },
      body: JSON.stringify(payload)
    });
    return await resp.json();
  }

  function applyStudentRestrictedUI(sess) {
    const isAdmin = !!(sess && sess.isAdmin);
    if (isAdmin) return;

    document.querySelectorAll("button, a").forEach(el => {
      const txt = (el.innerText || "").trim();
      if (/AI\s*Ekspert|E'rob va Sarf tahlili|Namuna javob|Namuna insho|Tayyor kirish-xulosa|Audio matnini|Transcript/i.test(txt)) {
        el.style.display = "none";
      }
    });

    document.querySelectorAll("div, section, article").forEach(el => {
      if (
        el.id === "examHubOverlay" ||
        el.id === "activeExamTopBar" ||
        el.id === "examBottomFinishWrap" ||
        el.id === "examExitWarnModal" ||
        el.id === "studentSettingsModal" ||
        el.id === "grandFinalResultModal" ||
        el.id === "sysBreakdownModal"
      ) return;
      if (el.closest && el.closest("#examHubOverlay")) return;

      const txt = (el.innerText || "").trim();
      if (!txt) return;
      const isAiOutputBlock =
        /AI\s*Ekspert bilan baholash/i.test(txt) ||
        (/\*\*1\.\s*Umumiy baho\*\*/i.test(txt) && /Mezon\s*\|\s*Maksimal ball/i.test(txt));

      if (isAiOutputBlock && txt.length < 4000) {
        const hasQuestions = el.querySelectorAll("textarea, input, select").length > 2;
        if (!hasQuestions) {
          el.style.display = "none";
        }
      }
    });
  }

  function openAdminErobSarfModal() {
    const sess = getSession();
    if (!sess || !sess.isAdmin) return;

    let modal = document.getElementById("adminErobSarfModal");
    if (!modal) {
      modal = document.createElement("div");
      modal.id = "adminErobSarfModal";
      modal.style.cssText =
        "position:fixed;inset:0;background:rgba(15,23,42,.88);overflow-y:auto;padding:16px;z-index:10000;";
      document.body.appendChild(modal);
    }

    modal.style.display = "block";
    modal.innerHTML = `
      <div style="max-width:660px;margin:0 auto;background:#fff;border-radius:18px;padding:22px;box-shadow:0 20px 50px rgba(0,0,0,.4);box-sizing:border-box;">
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:14px;">
          <h3 style="margin:0;font-size:19px;font-weight:900;color:#0f172a;">🤖 AI E'rob va Sarf tahlili (Admin)</h3>
          <button type="button" id="closeAdmErobBtn" style="border:none;background:#f1f5f9;padding:6px 12px;border-radius:8px;font-weight:800;cursor:pointer;">✕</button>
        </div>

        <p lang="ar" dir="rtl" style="margin:0 0 10px;font-size:15px;font-weight:700;color:#0f766e;">
          أَكْتُبْ جُمْلَةً أَوْ نَصًّا عَرَبِيًّا لِتَحْلِيلِهِ نَحْوِيًّا (الْإِعْرَابَ) وَ صَرْفِيًّا:
        </p>

        <textarea id="admErobSarfInput" rows="4" placeholder="...E'rob va sarf tahlili qilinadigan arabcha gapni kiriting"
          style="width:100%;padding:12px;border:1.5px solid #cbd5e1;border-radius:12px;font-size:15px;margin-bottom:12px;box-sizing:border-box;"></textarea>

        <div style="display:flex;gap:10px;flex-wrap:wrap;margin-bottom:14px;">
          <button type="button" id="admRunErobSarfBtn"
            style="padding:10px 18px;border:none;border-radius:10px;background:#16a34a;color:#fff;font-size:14px;font-weight:800;cursor:pointer;">
            AI bilan E'rob va Sarf tahlili
          </button>
          <button type="button" id="admClearErobSarfBtn"
            style="padding:10px 14px;border:1.5px solid #cbd5e1;border-radius:10px;background:#f8fafc;color:#334155;font-size:14px;font-weight:700;cursor:pointer;">
            🧹 Matnni tozalash
          </button>
        </div>

        <div id="admErobSarfResult"
          style="display:none;background:#f8fafc;border:1.5px solid #cbd5e1;border-radius:12px;padding:14px;font-size:14.5px;line-height:1.8;color:#0f172a;white-space:pre-wrap;"></div>
      </div>
    `;

    document.getElementById("closeAdmErobBtn").onclick = () => { modal.style.display = "none"; };
    document.getElementById("admClearErobSarfBtn").onclick = () => {
      document.getElementById("admErobSarfInput").value = "";
      const out = document.getElementById("admErobSarfResult");
      out.style.display = "none";
      out.textContent = "";
    };

    document.getElementById("admRunErobSarfBtn").onclick = async () => {
      const inp = document.getElementById("admErobSarfInput");
      const out = document.getElementById("admErobSarfResult");
      const text = (inp.value || "").trim();
      if (!text) {
        alert("Avval arabcha gap yoki matn kiriting.");
        return;
      }

      const origArea = Array.from(document.querySelectorAll("textarea")).find(
        t => !t.closest("#adminErobSarfModal") && /E'rob|sarf/i.test(t.placeholder || "")
      );
      const origBtn = Array.from(document.querySelectorAll("button")).find(
        b => !b.closest("#adminErobSarfModal") && /AI bilan E'rob va Sarf tahlili/i.test(b.innerText || "")
      );

      if (origArea && origBtn) {
        origArea.value = text;
        origArea.dispatchEvent(new Event("input", { bubbles: true }));
        origBtn.click();
        out.style.display = "block";
        out.textContent = "⏳ Tahlil tayyorlanmoqda...";
        setTimeout(() => {
          const parentBox = origBtn.parentElement;
          const resText = parentBox ? (parentBox.innerText || "").replace(/AI bilan E'rob va Sarf tahlili/i, "").trim() : "";
          out.textContent = resText || "Tahlil natijasi sahifadagi E'rob va Sarf oynasida ko‘rsatildi.";
        }, 1200);
      } else {
        out.style.display = "block";
        out.textContent = "Matn qabul qilindi: " + text;
      }
    };
  }

  function buildSystemLevelRibbon(sysName, stObj) {
    const info = getEarnedLevelInfo(sysName, stObj);
    const code = info.code;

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

    if (code === "B2") {
      return `
        <button type="button" class="sys-rank-pill" data-sys="${sysName}" title="Bo‘lim ballarini ko‘rish uchun bosing"
          style="width:100%;padding:9px 12px;border:2px solid #eab308;border-radius:12px;background:linear-gradient(135deg,#fde047,#facc15,#eab308);color:#422006;font-size:14px;font-weight:900;letter-spacing:0.6px;cursor:pointer;box-shadow:0 4px 12px rgba(234,179,8,0.32);">
          <span style="display:inline-block;background:rgba(254,249,195,0.92);padding:2px 13px;border-radius:20px;border:1.5px solid #ca8a04;color:#422006;">
            Daraja B2
          </span>
        </button>
      `;
    }

    if (code === "B1") {
      return `
        <button type="button" class="sys-rank-pill" data-sys="${sysName}" title="Bo‘lim ballarini ko‘rish uchun bosing"
          style="width:100%;padding:9px 12px;border:2px solid #94a3b8;border-radius:12px;background:linear-gradient(135deg,#e2e8f0,#cbd5e1,#94a3b8);color:#0f172a;font-size:14px;font-weight:900;letter-spacing:0.6px;cursor:pointer;box-shadow:0 3px 10px rgba(100,116,139,0.28);">
          <span style="display:inline-block;background:rgba(248,250,252,0.92);padding:2px 13px;border-radius:20px;border:1.5px solid #64748b;color:#1e293b;">
            Daraja B1
          </span>
        </button>
      `;
    }

    if (code === "A2") {
      return `
        <button type="button" class="sys-rank-pill" data-sys="${sysName}" title="Bo‘lim ballarini ko‘rish uchun bosing"
          style="width:100%;padding:9px 12px;border:2px solid #8c4f1f;border-radius:12px;background:linear-gradient(135deg,#cd7f32,#b87333,#8c4f1f);color:#fff7ed;font-size:14px;font-weight:900;letter-spacing:0.6px;cursor:pointer;box-shadow:0 3px 10px rgba(140,79,31,0.3);">
          <span style="display:inline-block;background:rgba(92,47,14,0.88);padding:2px 13px;border-radius:20px;border:1.5px solid #f3cfa4;color:#fff7ed;">
            Daraja A2
          </span>
        </button>
      `;
    }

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
    const earned = getEarnedLevelInfo(sysName, st);
    const upperName = String(sess.login || "").replace(/_/g, " ").toUpperCase();
    const dispName = getSystemDisplayName(sysName);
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
      <div style="background:#fff;border-radius:18px;max-width:410px;width:100%;padding:22px;box-shadow:0 20px 45px rgba(0,0,0,.3);box-sizing:border-box;">
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;">
          <h3 style="margin:0;font-size:18px;font-weight:900;color:#0f172a;">📊 ${dispName} natijalari</h3>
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
          <span>${earned.label}</span>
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
        alert(`⛔ Audioni eshitish limiti tugadi (${getSystemDisplayName(att.system)} qoidasiga ko‘ra maksimal ${maxPlays} marta ruxsat etilgan).`);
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

  function countUnansweredQuestions(secId) {
    const secEl = document.getElementById(secId);
    if (!secEl) return 0;
    let unanswered = 0;

    const radioGroups = new Set();
    const checkedGroups = new Set();
    secEl.querySelectorAll('input[type="radio"]').forEach(r => {
      if (!r.name) return;
      radioGroups.add(r.name);
      if (r.checked) checkedGroups.add(r.name);
    });
    radioGroups.forEach(name => {
      if (!checkedGroups.has(name)) unanswered++;
    });

    secEl.querySelectorAll("select").forEach(sel => {
      if (sel.offsetParent === null) return;
      if (!String(sel.value || "").trim()) unanswered++;
    });

    secEl.querySelectorAll('textarea, input[type="text"]').forEach(inp => {
      if (inp.offsetParent === null) return;
      if (!String(inp.value || "").trim()) unanswered++;
    });

    return unanswered;
  }

  function applyExamFontScale(scale) {
    const s = Math.max(85, Math.min(135, Number(scale) || 100));
    localStorage.setItem(FONT_SIZE_KEY, String(s));
    const main = document.querySelector("main");
    if (main) {
      main.style.fontSize = s + "%";
    }
  }

  function isHarakatEnabledInPage() {
    const att = getAttempt();
    if (!att) return localStorage.getItem(HARAKAT_ADMIN_KEY) !== "0";
    const secEl = document.getElementById(att.secId);
    if (!secEl) return true;
    const hBtn = Array.from(secEl.querySelectorAll("button")).find(b => /Harakatlar/i.test(b.innerText || ""));
    if (!hBtn) return true;
    return !/O‘chiq|O'chiq/i.test(hBtn.innerText || "");
  }

  function toggleHarakatInPage() {
    const att = getAttempt();
    if (!att) return;
    const secEl = document.getElementById(att.secId);
    if (!secEl) return;
    const hBtn = Array.from(secEl.querySelectorAll("button")).find(b => /Harakatlar/i.test(b.innerText || ""));
    if (hBtn) {
      try { hBtn.click(); } catch (e) {}
    }
  }

  function openStudentSettingsModal() {
    let modal = document.getElementById("studentSettingsModal");
    if (!modal) {
      modal = document.createElement("div");
      modal.id = "studentSettingsModal";
      modal.style.cssText =
        "position:fixed;inset:0;background:rgba(15,23,42,.65);backdrop-filter:blur(4px);display:flex;align-items:center;justify-content:center;padding:16px;z-index:9996;";
      document.body.appendChild(modal);
    }
    const curScale = Number(localStorage.getItem(FONT_SIZE_KEY) || 100);
    const harakatOn = isHarakatEnabledInPage();

    modal.style.display = "flex";
    modal.innerHTML = `
      <div style="background:#fff;border-radius:18px;max-width:370px;width:100%;padding:22px;box-shadow:0 20px 45px rgba(0,0,0,.3);box-sizing:border-box;">
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:16px;">
          <h3 style="margin:0;font-size:18px;font-weight:900;color:#0f172a;">⚙️ Test sozlamalari</h3>
          <button type="button" id="closeStuSetBtn" style="border:none;background:#f1f5f9;border-radius:8px;padding:6px 11px;font-weight:800;cursor:pointer;">✕</button>
        </div>

        <div style="margin-bottom:16px;">
          <div style="font-size:14px;font-weight:800;color:#334155;margin-bottom:10px;">🔤 Shrift o‘lchami: <span id="stuFontVal">${curScale}%</span></div>
          <div style="display:grid;grid-template-columns:1fr 1fr 1fr;gap:8px;">
            <button type="button" id="stuFontMinus" style="padding:10px;border:1.5px solid #cbd5e1;border-radius:10px;background:#f8fafc;font-size:16px;font-weight:900;cursor:pointer;">A-</button>
            <button type="button" id="stuFontReset" style="padding:10px;border:1.5px solid #cbd5e1;border-radius:10px;background:#f8fafc;font-size:14px;font-weight:800;cursor:pointer;">100%</button>
            <button type="button" id="stuFontPlus" style="padding:10px;border:1.5px solid #cbd5e1;border-radius:10px;background:#f8fafc;font-size:16px;font-weight:900;cursor:pointer;">A+</button>
          </div>
        </div>

        <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;background:#f8fafc;border:1.5px solid #e2e8f0;border-radius:12px;padding:11px 13px;margin-bottom:18px;">
          <span style="font-size:14px;font-weight:800;color:#0f172a;">✍️ Arabcha harakatlar:</span>
          <button type="button" id="stuToggleHarakatBtn"
            style="padding:7px 14px;border:none;border-radius:9px;font-size:13.5px;font-weight:800;cursor:pointer;background:${harakatOn ? "#0f766e" : "#64748b"};color:#fff;">
            ${harakatOn ? "✅ Yoniq" : "⭕ O‘chiq"}
          </button>
        </div>

        <button type="button" id="doneStuSetBtn" style="width:100%;padding:12px;border:none;border-radius:11px;background:#0f766e;color:#fff;font-size:15px;font-weight:800;cursor:pointer;">
          Saqlash va yopish
        </button>
      </div>
    `;

    const valEl = document.getElementById("stuFontVal");
    document.getElementById("stuFontMinus").onclick = () => {
      const next = Math.max(85, Number(localStorage.getItem(FONT_SIZE_KEY) || 100) - 10);
      applyExamFontScale(next);
      valEl.textContent = next + "%";
    };
    document.getElementById("stuFontReset").onclick = () => {
      applyExamFontScale(100);
      valEl.textContent = "100%";
    };
    document.getElementById("stuFontPlus").onclick = () => {
      const next = Math.min(135, Number(localStorage.getItem(FONT_SIZE_KEY) || 100) + 10);
      applyExamFontScale(next);
      valEl.textContent = next + "%";
    };
    document.getElementById("stuToggleHarakatBtn").onclick = () => {
      toggleHarakatInPage();
      const nowOn = isHarakatEnabledInPage();
      const btn = document.getElementById("stuToggleHarakatBtn");
      btn.style.background = nowOn ? "#0f766e" : "#64748b";
      btn.textContent = nowOn ? "✅ Yoniq" : "⭕ O‘chiq";
    };
    document.getElementById("closeStuSetBtn").onclick = () => { modal.style.display = "none"; };
    document.getElementById("doneStuSetBtn").onclick = () => { modal.style.display = "none"; };
    modal.onclick = (e) => { if (e.target === modal) modal.style.display = "none"; };
  }

  function showExamExitWarningModal(unansweredCount, isTimeout) {
    let modal = document.getElementById("examExitWarnModal");
    if (!modal) {
      modal = document.createElement("div");
      modal.id = "examExitWarnModal";
      modal.style.cssText =
        "position:fixed;inset:0;background:rgba(15,23,42,.88);backdrop-filter:blur(6px);display:flex;align-items:center;justify-content:center;padding:16px;z-index:99998;";
      document.body.appendChild(modal);
    }

    modal.style.display = "flex";
    if (isTimeout) {
      modal.innerHTML = `
        <div style="background:#fff;border-radius:20px;max-width:440px;width:100%;padding:28px 24px;text-align:center;border:3px solid #dc2626;box-shadow:0 25px 60px rgba(0,0,0,.45);box-sizing:border-box;">
          <div style="font-size:52px;margin-bottom:8px;">⏰⚠️</div>
          <h2 style="margin:0 0 10px;font-size:22px;font-weight:900;color:#dc2626;">VAQTINGIZ TUGADI!</h2>
          <p style="margin:0 0 20px;font-size:15.5px;line-height:1.65;color:#1e293b;">
            ${unansweredCount > 0
              ? `Siz <b>${unansweredCount} ta</b> savolni yechmadingiz va ajratilgan vaqtingiz tugadi. Hozirgacha belgilangan javoblaringiz avtomatik saqlanib, bo‘lim yopilmoqda.`
              : `Ajratilgan vaqtingiz tugadi. Barcha javoblaringiz avtomatik saqlanmoqda.`}
          </p>
          <button type="button" id="timeoutConfirmExitBtn"
            style="width:100%;padding:13px;border:none;border-radius:12px;background:#dc2626;color:#fff;font-size:16px;font-weight:900;cursor:pointer;">
            Natijani saqlash va chiqish
          </button>
        </div>
      `;
      document.getElementById("timeoutConfirmExitBtn").onclick = () => {
        modal.style.display = "none";
        completeCurrentAttempt(true);
      };
      return;
    }

    modal.innerHTML = `
      <div style="background:#fff;border-radius:20px;max-width:440px;width:100%;padding:28px 24px;text-align:center;border:3px solid #f59e0b;box-shadow:0 25px 60px rgba(0,0,0,.45);box-sizing:border-box;">
        <div style="font-size:50px;margin-bottom:8px;">⚠️</div>
        <h2 style="margin:0 0 10px;font-size:21px;font-weight:900;color:#b45309;">QATʼIY OGOHLANTIRISH!</h2>
        <p style="margin:0 0 12px;font-size:15.5px;line-height:1.65;color:#1e293b;">
          Siz testni oxirigacha yechmadingiz (<b>${unansweredCount} ta</b> savol javobsiz qolgan).
        </p>
        <p style="margin:0 0 22px;font-size:14px;color:#dc2626;font-weight:700;">
          Testdan chiqishga ishonchingiz komilmi? Chiqqaningizdan so‘ng bu bo‘lim yopiladi va qayta kira olmaysiz!
        </p>
        <div style="display:flex;flex-direction:column;gap:10px;">
          <button type="button" id="warnReturnToTestBtn"
            style="width:100%;padding:13px;border:none;border-radius:12px;background:#0f766e;color:#fff;font-size:16px;font-weight:900;cursor:pointer;">
            ← Testga qaytib davom ettirish
          </button>
          <button type="button" id="warnForceFinishBtn"
            style="width:100%;padding:12px;border:2px solid #dc2626;border-radius:12px;background:#fff;color:#dc2626;font-size:15px;font-weight:800;cursor:pointer;">
            Ha, testni yakunlab chiqish
          </button>
        </div>
      </div>
    `;
    document.getElementById("warnReturnToTestBtn").onclick = () => { modal.style.display = "none"; };
    document.getElementById("warnForceFinishBtn").onclick = () => {
      modal.style.display = "none";
      completeCurrentAttempt(true);
    };
  }

  function customizeActiveSectionDOM(att, sess) {
    const secEl = document.getElementById(att.secId);
    if (!secEl) return;

    const isAdmin = !!(sess && sess.isAdmin);

    secEl.querySelectorAll("button").forEach(btn => {
      if (btn.classList.contains("custom-exam-btn")) return;
      const txt = (btn.innerText || "").trim();

      if (/^(A-|A\+)$/i.test(txt) || /Harakatlar/i.test(txt)) {
        btn.style.display = "none";
      }
      if (/Taymerni boshlash|^\s*⏱️?\s*\d{1,2}:\d{2}\s*$/i.test(txt)) {
        btn.style.display = "none";
      }
      if (/Imtihonni yakunlash|testini yakunlash|Qayta topshirish|Qayta mashq|Qayta ishlash/i.test(txt)) {
        btn.style.display = "none";
      }
      if (!isAdmin && /AI\s*Ekspert|E'rob va Sarf tahlili|Namuna javob|Namuna insho|Tayyor kirish-xulosa|Audio matnini|Transcript|^Tekshirish\s*\(/i.test(txt)) {
        btn.style.display = "none";
      }
      if (/Barcha javoblarni tozalash|Matnlarni tozalash/i.test(txt)) {
        btn.style.display = "none";
      }
    });

    secEl.querySelectorAll("span, div").forEach(el => {
      if (el.children.length === 0) {
        const t = (el.textContent || "").trim();
        if (/^⏱️?\s*\d{1,2}:\d{2}$/.test(t)) {
          el.style.display = "none";
        }
      }
    });

    applyStudentRestrictedUI(sess);

    secEl.querySelectorAll(".card, div").forEach(box => {
      if (box.querySelector("input, textarea, select, audio, table, p, h1, h2, h3, h4, ul, ol")) return;
      const btns = Array.from(box.querySelectorAll("button"));
      if (btns.length > 0 && btns.every(b => b.style.display === "none")) {
        box.style.display = "none";
      }
    });

    if (att.sectionKey === "gapirish" || att.sectionKey === "yozish") {
      secEl.querySelectorAll("textarea").forEach(ta => {
        if (ta.dataset.hasClearBtn === "1") return;
        ta.dataset.hasClearBtn = "1";
        const clearBtn = document.createElement("button");
        clearBtn.type = "button";
        clearBtn.className = "custom-exam-btn";
        clearBtn.textContent = "🧹 Matnni tozalash";
        clearBtn.style.cssText =
          "margin-top:8px;margin-bottom:6px;padding:7px 13px;border:1.5px solid #cbd5e1;border-radius:9px;background:#f8fafc;color:#475569;font-size:13px;font-weight:700;cursor:pointer;display:inline-flex;align-items:center;gap:5px;";
        clearBtn.onclick = () => {
          ta.value = "";
          ta.dispatchEvent(new Event("input", { bubbles: true }));
          ta.dispatchEvent(new Event("change", { bubbles: true }));
        };
        ta.insertAdjacentElement("afterend", clearBtn);
      });
    }

    let bottomWrap = document.getElementById("examBottomFinishWrap");
    if (!bottomWrap) {
      bottomWrap = document.createElement("div");
      bottomWrap.id = "examBottomFinishWrap";
      bottomWrap.style.cssText = "margin:24px 0 36px;text-align:center;";
      const main = document.querySelector("main");
      if (main) main.appendChild(bottomWrap);
    }
    bottomWrap.innerHTML = `
      <button type="button" id="bottomFinishExamBtn" class="custom-exam-btn"
        style="width:100%;max-width:440px;padding:15px 24px;border:none;border-radius:16px;background:linear-gradient(135deg,#0f766e,#16a34a);color:#fff;font-size:17px;font-weight:900;letter-spacing:0.5px;cursor:pointer;box-shadow:0 8px 22px rgba(15,118,110,0.32);">
        ✅ Testni yakunlash
      </button>
    `;

    document.getElementById("bottomFinishExamBtn").onclick = () => {
      const unanswered = countUnansweredQuestions(att.secId);
      if (unanswered > 0) {
        showExamExitWarningModal(unanswered, false);
      } else {
        completeCurrentAttempt(false);
      }
    };
  }

  let timerInterval = null;
  let sectionObserver = null;

  function startAttemptRunner() {
    if (timerInterval) clearInterval(timerInterval);
    if (sectionObserver) sectionObserver.disconnect();

    const att = getAttempt();
    if (!att) return;

    applyExamFontScale(Number(localStorage.getItem(FONT_SIZE_KEY) || 100));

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

    const sess = getSession();
    const secEl = document.getElementById(att.secId);
    if (secEl) {
      secEl.addEventListener("change", saveFormAnswersToAttempt);
      secEl.addEventListener("input", saveFormAnswersToAttempt);

      sectionObserver = new MutationObserver(() => {
        const curAtt = getAttempt();
        if (curAtt) customizeActiveSectionDOM(curAtt, getSession());
      });
      sectionObserver.observe(secEl, { childList: true, subtree: true });

      setTimeout(() => {
        restoreFormAnswersFromAttempt();
        customizeActiveSectionDOM(att, sess);
      }, 300);
      setTimeout(() => {
        customizeActiveSectionDOM(att, sess);
      }, 1100);
    }

    let bar = document.getElementById("activeExamTopBar");
    if (!bar) {
      bar = document.createElement("div");
      bar.id = "activeExamTopBar";
      bar.style.cssText =
        "position:sticky;top:0;z-index:250;background:linear-gradient(135deg,#0f172a,#1e293b);color:#fff;padding:10px 10px 9px;border-radius:14px;margin-bottom:14px;display:flex;flex-direction:column;gap:8px;box-shadow:0 6px 18px rgba(15,23,42,0.28);box-sizing:border-box;width:100%;max-width:100%;overflow:hidden;";
      const main = document.querySelector("main");
      if (main) main.insertBefore(bar, main.firstChild);
    }

    const dispSys = getSystemDisplayName(att.system) + (att.system === "Darajaviy" ? " (" + att.darajaLevel + ")" : "");
    const upperSectionTitle = String(att.title || "").toUpperCase();
    const arTitle = att.arTitle || "";
    const initSec = Math.max(0, Number(att.remainingSec) || 0);
    const initTimeStr = `${String(Math.floor(initSec / 60)).padStart(2, "0")}:${String(initSec % 60).padStart(2, "0")}`;

    bar.innerHTML = `
      <div style="width:100%;text-align:center;padding-bottom:6px;border-bottom:1px solid rgba(255,255,255,0.15);">
        <div style="font-size:20px;font-weight:900;color:#ffffff;line-height:1.25;letter-spacing:0.6px;text-transform:uppercase;">${upperSectionTitle}</div>
        ${arTitle ? `<div lang="ar" dir="rtl" style="font-size:22px;font-weight:800;color:#fde047;margin-top:3px;line-height:1.35;">${arTitle}</div>` : ""}
      </div>

      <div style="display:flex;align-items:center;justify-content:space-between;gap:5px;width:100%;min-width:0;">
        <div style="background:linear-gradient(135deg,#0f766e,#0d9488);border:1.5px solid #5eead4;color:#fff;padding:5px 8px;border-radius:9px;font-size:12px;font-weight:900;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;min-width:0;">
          ${dispSys}
        </div>

        <div style="display:flex;align-items:center;gap:5px;flex-shrink:0;">
          <div id="examCountdownClock"
            style="background:rgba(250,204,21,0.16);border:1.5px solid #facc15;color:#fde047;padding:4px 8px;border-radius:9px;font-size:14.5px;font-weight:900;font-variant-numeric:tabular-nums;white-space:nowrap;">
            ${initTimeStr}
          </div>
          <button type="button" id="openStuSettingsBtn" title="Sozlamalar"
            style="background:rgba(255,255,255,0.14);border:1.5px solid rgba(255,255,255,0.28);color:#fff;width:32px;height:32px;border-radius:9px;font-size:15px;cursor:pointer;display:flex;align-items:center;justify-content:center;flex-shrink:0;padding:0;">
            ⚙️
          </button>
        </div>
      </div>
    `;

    document.getElementById("openStuSettingsBtn").onclick = openStudentSettingsModal;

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
        if (cur.remainingSec <= 60) {
          clockEl.style.color = "#fca5a5";
          clockEl.style.borderColor = "#ef4444";
        }
      }

      if (cur.remainingSec <= 0) {
        clearInterval(timerInterval);
        const unanswered = countUnansweredQuestions(cur.secId);
        showExamExitWarningModal(unanswered, true);
      }
    }, 1000);
  }

  async function completeCurrentAttempt(isEarlyOrTimeout) {
    const att = getAttempt();
    const sess = getSession();
    if (!att || !sess) return;

    if (timerInterval) clearInterval(timerInterval);
    if (sectionObserver) sectionObserver.disconnect();

    const secEl = document.getElementById(att.secId);
    if (secEl) {
      const checkBtn = Array.from(secEl.querySelectorAll("button")).find(b =>
        /tekshirish|yakunlash|baholash/i.test(b.innerText || "") && !b.classList.contains("custom-exam-btn")
      );
      if (checkBtn && !checkBtn.disabled) {
        try {
          bypassConfirmOnce = true;
          checkBtn.click();
        } catch (e) {}
      }
    }

    await new Promise(r => setTimeout(r, 350));
    const score = extractCurrentSectionScore(att.secId, att.system);
    customizeActiveSectionDOM(att, sess);

    const bar = document.getElementById("activeExamTopBar");
    if (bar) bar.innerHTML = `<span style="font-weight:700;width:100%;text-align:center;">⏳ Natija Google Jadvalga saqlanmoqda...</span>`;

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
    const bottomWrap = document.getElementById("examBottomFinishWrap");
    if (bottomWrap) bottomWrap.remove();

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
    const earnedInfo = getEarnedLevelInfo(sysName, st);
    const upperName = String((sess && sess.login) || "").replace(/_/g, " ").toUpperCase();
    const dispName = getSystemDisplayName(sysName);
    const maxSec = sysName === "Milliy CEFR" ? 75 : 100;
    const maxTot = sysName === "Milliy CEFR" ? 300 : 500;

    modal.style.display = "flex";
    modal.innerHTML = `
      <div style="background:#fff;border-radius:22px;max-width:460px;width:100%;padding:28px 24px;text-align:center;box-shadow:0 25px 60px rgba(0,0,0,.45);box-sizing:border-box;">
        <div style="font-size:52px;margin-bottom:8px;">🏆</div>
        <div style="font-size:13px;font-weight:800;color:#0f766e;text-transform:uppercase;letter-spacing:1px;">
          ${dispName} • YAKUNIY NATIJA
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
            ${earnedInfo.label.toUpperCase()}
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

    applyStudentRestrictedUI(sess);

    if (selectedSys) {
      sess.selectedSystem = selectedSys;
      setSession(sess);
    }

    let hub = document.getElementById("examHubOverlay");
    if (!hub) {
      hub = document.createElement("div");
      hub.id = "examHubOverlay";
      hub.style.cssText =
        "position:fixed;inset:0;background:#f1f5f9;overflow-y:auto;padding:16px 12px;z-index:9000;box-sizing:border-box;";
      document.body.appendChild(hub);
    }
    hub.style.display = "block";

    const upperName = String(sess.login || "").replace(/_/g, " ").toUpperCase();
    const activeSys = selectedSys || null;
    const cfg = sess.settings || {};

    const stDaraja = (sess.systems && sess.systems["Darajaviy"]) || {};
    const userLockKey = getDarajaLockKey(sess.login);
    const hasCompletedDarajaAny = Boolean(stDaraja.completed && stDaraja.completed.length > 0);

    if (!hasCompletedDarajaAny) {
      localStorage.removeItem(userLockKey);
    }

    const savedDarajaLock = hasCompletedDarajaAny ? (localStorage.getItem(userLockKey) || "") : "";
    const backendSubMatch = String(stDaraja.subLevel || "").toUpperCase().match(/\b(C2|C1|B2|B1|A2|A1)\b/);
    const backendSubCode = backendSubMatch ? backendSubMatch[1] : "";
    const lockedDarajaLvl = hasCompletedDarajaAny
      ? (backendSubCode || savedDarajaLock || "A1")
      : "";
    const isLevelLocked = Boolean(lockedDarajaLvl);
    const darajaLvl = isLevelLocked
      ? lockedDarajaLvl
      : (selectedDaraja || "A1");

    if (!activeSys) {
      const systemsList = [
        { key: "Milliy CEFR", label: "Milliy CEFR", flag: "🇺🇿" },
        { key: "Attanal", label: "Attanal al-Arobiy", flag: "🇸🇦" },
        { key: "Darajaviy", label: "Darajaviy Imtihon", flag: "🎯" }
      ];

      hub.innerHTML = `
        <div style="max-width:740px;margin:0 auto;width:100%;box-sizing:border-box;">
          <div style="display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:10px;background:linear-gradient(135deg,#0f766e,#0d9488);color:#fff;padding:14px 16px;border-radius:16px;margin-bottom:18px;box-shadow:0 4px 12px rgba(15,118,110,0.22);box-sizing:border-box;">
            <div>
              <div style="font-size:12px;opacity:0.9;font-weight:500;">Imtihon topshiruvchi</div>
              <div style="font-size:20px;font-weight:900;letter-spacing:0.8px;margin-top:2px;">${upperName}</div>
            </div>
            <div style="display:flex;gap:7px;flex-wrap:wrap;">
              ${sess.isAdmin ? `<button type="button" id="openAdminPanelBtn" style="background:#facc15;color:#0f172a;border:none;padding:8px 12px;border-radius:10px;font-weight:800;cursor:pointer;">⚙️ Admin</button>` : ""}
              ${sess.isAdmin ? `<button type="button" id="openAiSettingsBtn" style="background:#fff;color:#0f172a;border:none;padding:8px 11px;border-radius:10px;font-weight:800;cursor:pointer;">🤖 AI</button>` : ""}
              <button type="button" id="hubLogoutBtn" style="background:rgba(255,255,255,0.2);color:#fff;border:none;padding:8px 12px;border-radius:10px;font-weight:700;cursor:pointer;">Chiqish</button>
            </div>
          </div>

          <h3 style="margin:0 0 12px;font-size:16px;color:#334155;">Imtihon tizimini tanlang:</h3>
          <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:14px;margin-bottom:22px;">
            ${systemsList.map(item => `
              <div style="display:flex;flex-direction:column;gap:8px;">
                ${buildSystemLevelRibbon(item.key, sess.systems[item.key])}
                <button type="button" class="hub-sys-card" data-sys="${item.key}"
                  style="background:#fff;border:2px solid #cbd5e1;border-radius:18px;padding:22px 14px;text-align:center;cursor:pointer;box-shadow:0 2px 8px rgba(0,0,0,0.04);">
                  <div style="font-size:40px;margin-bottom:8px;">${item.flag}</div>
                  <div style="font-size:18px;font-weight:900;color:#0f172a;">${item.label}</div>
                </button>
              </div>
            `).join("")}
          </div>

          <h3 style="margin:0 0 10px;font-size:16px;color:#334155;">Qo‘shimcha mashq bo‘limi:</h3>
          <button type="button" id="openVocabStandaloneBtn"
            style="width:100%;box-sizing:border-box;background:#fff;border:2px solid #99f6e4;border-radius:16px;padding:15px 16px;display:flex;align-items:center;justify-content:space-between;gap:10px;cursor:pointer;">
            <div style="text-align:left;">
              <div style="font-size:16px;font-weight:900;color:#0f766e;">📚 Lug‘atlar <span dir="rtl" lang="ar">(الْمُفْرَدَاتُ)</span></div>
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
        localStorage.removeItem("arab_daraja_lvl");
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

    if (!rulesAccepted && SYSTEM_RULES[activeSys]) {
      const ruleObj = SYSTEM_RULES[activeSys];
      hub.innerHTML = `
        <div style="max-width:660px;margin:0 auto;width:100%;box-sizing:border-box;">
          <div style="margin-bottom:14px;">
            <button type="button" id="backFromRulesBtn"
              style="background:#fff;border:1.5px solid #cbd5e1;padding:9px 15px;border-radius:10px;font-weight:700;cursor:pointer;">
              ← Tizimlarga qaytish
            </button>
          </div>

          <div style="background:#fff;border-radius:18px;padding:22px;border:1.5px solid #cbd5e1;box-shadow:0 6px 20px rgba(0,0,0,0.06);box-sizing:border-box;">
            <h2 style="margin:0 0 16px;font-size:19.5px;font-weight:900;color:#0f766e;line-height:1.4;">${ruleObj.title}</h2>
            <ul style="margin:0 0 22px;padding-left:20px;font-size:14.5px;line-height:1.8;color:#1e293b;">
              ${ruleObj.criteria.map(line => `<li style="margin-bottom:11px;">${line}</li>`).join("")}
            </ul>

            <button type="button" id="acceptRulesBtn"
              style="width:100%;padding:14px;border:none;border-radius:12px;background:#0f766e;color:#fff;font-size:16px;font-weight:900;cursor:pointer;box-shadow:0 4px 12px rgba(15,118,110,0.28);">
              ✅ O‘qib chiqdim — Bo‘limlarga o‘tish
            </button>
          </div>
        </div>
      `;

      document.getElementById("backFromRulesBtn").onclick = () => openExamHub(null);
      document.getElementById("acceptRulesBtn").onclick = () => openExamHub(activeSys, darajaLvl, true, null);
      return;
    }

    if (pendingSecKey && SECTION_RULES[activeSys] && SECTION_RULES[activeSys][pendingSecKey]) {
      const secObj = (SYSTEM_SECTIONS[activeSys] || []).find(s => s.key === pendingSecKey);
      const secRule = SECTION_RULES[activeSys][pendingSecKey];
      const mins = getSectionMinutes(activeSys, pendingSecKey, cfg);

      hub.innerHTML = `
        <div style="max-width:660px;margin:0 auto;width:100%;box-sizing:border-box;">
          <div style="margin-bottom:14px;">
            <button type="button" id="backFromSecRuleBtn"
              style="background:#fff;border:1.5px solid #cbd5e1;padding:9px 15px;border-radius:10px;font-weight:700;cursor:pointer;">
              ← Bo‘limlarga qaytish
            </button>
          </div>

          <div style="background:#fff;border-radius:18px;padding:22px;border:2px solid #0f766e;box-shadow:0 8px 24px rgba(15,118,110,0.12);box-sizing:border-box;">
            <div style="display:inline-block;background:#f0fdfa;color:#0f766e;border:1px solid #99f6e4;padding:6px 14px;border-radius:20px;font-size:13.5px;font-weight:800;margin-bottom:12px;">
              ${getSystemDisplayName(activeSys)} • ⏱️ Ajratilgan vaqt: ${mins} daqiqa
            </div>
            <h2 style="margin:0 0 16px;font-size:19px;font-weight:900;color:#0f172a;line-height:1.4;">${secRule.title}</h2>
            <ul style="margin:0 0 22px;padding-left:20px;font-size:14.5px;line-height:1.8;color:#1e293b;">
              ${secRule.items.map(line => `<li style="margin-bottom:11px;">${line}</li>`).join("")}
            </ul>

            <button type="button" id="acceptSecRuleAndStartBtn"
              style="width:100%;padding:14px;border:none;border-radius:12px;background:#16a34a;color:#fff;font-size:16px;font-weight:900;cursor:pointer;box-shadow:0 4px 12px rgba(22,163,74,0.3);">
              ✅ O‘qib chiqdim — Testni boshlash
            </button>
          </div>
        </div>
      `;

      document.getElementById("backFromSecRuleBtn").onclick = () => openExamHub(activeSys, darajaLvl, true, null);
      document.getElementById("acceptSecRuleAndStartBtn").onclick = () => {
        if (!secObj) return;
        if (activeSys === "Darajaviy") {
          localStorage.setItem(getDarajaLockKey(sess.login), darajaLvl);
          localStorage.setItem("arab_daraja_lvl", darajaLvl);
        }
        setAttempt({
          system: activeSys,
          darajaLevel: darajaLvl,
          sectionKey: secObj.key,
          tab: secObj.tab,
          secId: secObj.secId,
          title: secObj.title,
          arTitle: secObj.arTitle || "",
          remainingSec: mins * 60,
          savedAnswers: [],
          audioCounts: {}
        });
        hub.style.display = "none";
        startAttemptRunner();
      };
      return;
    }

    const st = sess.systems[activeSys] || { completed: [], total: 0, level: "A1" };
    const earnedInfo = getEarnedLevelInfo(activeSys, st);
    const sections = SYSTEM_SECTIONS[activeSys] || [];
    const headerTitle = getSystemDisplayName(activeSys).toUpperCase();

    const headerBadgeBg = activeSys === "Attanal"
      ? "linear-gradient(135deg,#065f46,#047857)"
      : (activeSys === "Darajaviy" ? "linear-gradient(135deg,#1d4ed8,#2563eb)" : "linear-gradient(135deg,#0f766e,#0d9488)");

    hub.innerHTML = `
      <div style="max-width:720px;margin:0 auto;width:100%;box-sizing:border-box;">
        <div style="display:flex;flex-direction:column;gap:10px;margin-bottom:16px;">
          <div style="width:100%;background:${headerBadgeBg};color:#fff;padding:11px 16px;border-radius:13px;font-size:18px;font-weight:900;text-align:center;letter-spacing:0.6px;box-shadow:0 4px 12px rgba(15,118,110,0.22);border:1.5px solid rgba(255,255,255,0.3);box-sizing:border-box;">
            ${headerTitle}
          </div>

          <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;width:100%;">
            <button type="button" id="backToSystemsBtn"
              style="background:#fff;border:1.5px solid #cbd5e1;padding:8px 11px;border-radius:10px;font-size:13px;font-weight:800;cursor:pointer;white-space:nowrap;flex-shrink:0;">
              ← Tizimlarga qaytish
            </button>

            <span style="background:#facc15;color:#0f172a;padding:7px 11px;border-radius:18px;font-weight:900;font-size:12.5px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:54%;text-align:center;">
              ${earnedInfo.label} (${st.total} ball)
            </span>
          </div>
        </div>

        ${activeSys === "Darajaviy" ? `
          <div style="background:#fff;border-radius:16px;padding:14px;border:1.5px solid #cbd5e1;margin-bottom:16px;box-sizing:border-box;">
            <div style="margin-bottom:12px;">
              ${isLevelLocked
                ? `<span style="display:inline-block;font-size:14.5px;font-weight:900;color:#0f766e;background:#f0fdfa;padding:5px 12px;border-radius:10px;border:1.5px solid #99f6e4;">🔒 ${darajaLvl} daraja tanlandi</span>`
                : `<span style="font-size:15px;font-weight:900;color:#0f172a;">🎯 Darajangizni tanlang:</span>`
              }
            </div>
            <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:8px;width:100%;">
              ${["A1", "A2", "B1", "B2", "C1", "C2"].map(lvl => {
                const isSelected = (darajaLvl === lvl);
                const disabledAttr = (isLevelLocked && !isSelected) ? "disabled" : "";
                return `
                  <button type="button" class="hub-lvl-btn" data-lvl="${lvl}" ${disabledAttr}
                    style="width:100%;padding:11px 4px;border-radius:11px;font-size:15px;font-weight:900;cursor:${disabledAttr ? "not-allowed" : "pointer"};border:2px solid ${isSelected ? "#0f766e" : "#cbd5e1"};background:${isSelected ? "#0f766e" : "#f8fafc"};color:${isSelected ? "#fff" : "#334155"};opacity:${disabledAttr ? "0.42" : "1"};">
                    ${lvl}
                  </button>
                `;
              }).join("")}
            </div>
          </div>
        ` : ""}

        <div style="display:flex;flex-direction:column;gap:12px;width:100%;">
          ${sections.map(sec => {
            const isDone = (st.completed || []).includes(sec.key);
            const mins = getSectionMinutes(activeSys, sec.key, cfg);
            const secScore = st[sec.key] || 0;
            const maxSec = activeSys === "Milliy CEFR" ? 75 : 100;
            return `
              <button type="button" class="hub-sec-btn" data-key="${sec.key}" ${isDone ? "disabled" : ""}
                style="width:100%;box-sizing:border-box;background:${isDone ? "#f8fafc" : "#fff"};border:2px solid ${isDone ? "#86efac" : "#cbd5e1"};border-radius:16px;padding:15px 16px;display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:10px;cursor:${isDone ? "not-allowed" : "pointer"};opacity:${isDone ? "0.9" : "1"};box-shadow:0 2px 8px rgba(0,0,0,0.03);text-align:left;">
                <div style="flex:1 1 200px;min-width:0;">
                  <div style="font-size:17.5px;font-weight:900;color:#0f172a;line-height:1.35;">${sec.icon} ${sec.title}</div>
                  <div style="font-size:13.5px;font-weight:600;color:#475569;margin-top:4px;">⏱️ Vaqt: ${mins} daqiqa • Maksimal: ${maxSec} ball</div>
                </div>
                <div style="flex-shrink:0;">
                  ${isDone
                    ? `<span style="display:inline-block;background:#dcfce7;color:#166534;padding:7px 12px;border-radius:10px;font-weight:900;font-size:13.5px;">✅ Topshirildi (${secScore}/${maxSec})</span>`
                    : `<span style="display:inline-block;background:#0f766e;color:#fff;padding:9px 16px;border-radius:10px;font-weight:900;font-size:14px;">Boshlash →</span>`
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
        openExamHub("Darajaviy", chosen, true, null);
      };
    });

    hub.querySelectorAll(".hub-sec-btn:not([disabled])").forEach(b => {
      b.onclick = () => {
        const key = b.getAttribute("data-key");
        const secObj = sections.find(s => s.key === key);
        if (!secObj) return;

        if (SECTION_RULES[activeSys] && SECTION_RULES[activeSys][key]) {
          openExamHub(activeSys, darajaLvl, true, key);
          return;
        }

        if (activeSys === "Darajaviy") {
          localStorage.setItem(getDarajaLockKey(sess.login), darajaLvl);
          localStorage.setItem("arab_daraja_lvl", darajaLvl);
        }

        const mins = getSectionMinutes(activeSys, key, cfg);
        setAttempt({
          system: activeSys,
          darajaLevel: darajaLvl,
          sectionKey: secObj.key,
          tab: secObj.tab,
          secId: secObj.secId,
          title: secObj.title,
          arTitle: secObj.arTitle || "",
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
    const harakatOn = localStorage.getItem(HARAKAT_ADMIN_KEY) !== "0";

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
      <div style="max-width:640px;margin:0 auto;background:#fff;border-radius:18px;padding:20px;box-sizing:border-box;">
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:14px;">
          <h2 style="margin:0;font-size:19px;">⚙️ O‘qituvchi Admin Paneli</h2>
          <button type="button" id="closeAdminBtn" style="border:none;background:#f1f5f9;padding:6px 12px;border-radius:8px;font-weight:800;cursor:pointer;">✕</button>
        </div>

        <div style="background:#f0fdfa;border:1px solid #99f6e4;border-radius:10px;padding:10px 12px;font-size:12.5px;color:#0f766e;margin-bottom:14px;">
          🔒 <b>Milliy CEFR</b> (60/35/15/45 daq, audio 1x) va <b>Attanal al-Arobiy</b> (50/35/15/45/30 daq, audio 2x) rasmiy qoidalar asosida o‘zgarmas qilib qulflangan.
        </div>

        <div style="display:flex;flex-wrap:wrap;gap:8px;align-items:center;justify-content:space-between;background:#ecfdf5;border:1.5px solid #6ee7b7;border-radius:12px;padding:11px 14px;margin-bottom:12px;">
          <span style="font-size:14px;font-weight:800;color:#065f46;">🤖 AI E'rob va Sarf tahlili (Admin vositasi)</span>
          <button type="button" id="admOpenErobSarfBtn"
            style="padding:7px 14px;border:none;border-radius:8px;font-weight:800;cursor:pointer;background:#0f766e;color:#fff;">
            Ochish →
          </button>
        </div>

        <div style="display:flex;flex-wrap:wrap;gap:8px;align-items:center;justify-content:space-between;background:#f8fafc;border:1.5px solid #cbd5e1;border-radius:12px;padding:11px 14px;margin-bottom:16px;">
          <span style="font-size:14px;font-weight:800;color:#0f172a;">✍️ Arabcha harakatlar (tashkil) holati:</span>
          <button type="button" id="admToggleHarakatBtn"
            style="padding:7px 14px;border:none;border-radius:8px;font-weight:800;cursor:pointer;background:${harakatOn ? "#16a34a" : "#64748b"};color:#fff;">
            ${harakatOn ? "✅ Yoniq" : "⭕ O‘chiq"}
          </button>
        </div>

        <h4 style="margin:0 0 8px;color:#0f766e;">1. 🎯 Darajaviy Imtihon daqiqalari va Audio cheklovi</h4>
        <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(140px,1fr));gap:10px;margin-bottom:12px;font-size:13px;">
          <label>📖 O‘qish (daqiqa): <input type="number" id="adm_min_oqish" value="${cfg.daraja_min_oqish || 45}" style="width:100%;padding:7px;border:1px solid #cbd5e1;border-radius:8px;box-sizing:border-box;"/></label>
          <label>🎧 Tinglash (daqiqa): <input type="number" id="adm_min_tinglash" value="${cfg.daraja_min_tinglash || 30}" style="width:100%;padding:7px;border:1px solid #cbd5e1;border-radius:8px;box-sizing:border-box;"/></label>
          <label>🎙️ Gapirish (daqiqa): <input type="number" id="adm_min_gapirish" value="${cfg.daraja_min_gapirish || 15}" style="width:100%;padding:7px;border:1px solid #cbd5e1;border-radius:8px;box-sizing:border-box;"/></label>
          <label>✍️ Yozuv (daqiqa): <input type="number" id="adm_min_yozish" value="${cfg.daraja_min_yozish || 40}" style="width:100%;padding:7px;border:1px solid #cbd5e1;border-radius:8px;box-sizing:border-box;"/></label>
          <label>📐 Grammatika (daqiqa): <input type="number" id="adm_min_grammatika" value="${cfg.daraja_min_grammatika || 25}" style="width:100%;padding:7px;border:1px solid #cbd5e1;border-radius:8px;box-sizing:border-box;"/></label>
          <label>🔊 Audio eshitish soni: <input type="number" id="adm_max_audio" value="${cfg.daraja_max_audio || 2}" style="width:100%;padding:7px;border:1px solid #cbd5e1;border-radius:8px;box-sizing:border-box;"/></label>
        </div>
        <button type="button" id="saveAdminCfgBtn" style="width:100%;padding:10px;border:none;border-radius:10px;background:#0f766e;color:#fff;font-weight:800;cursor:pointer;margin-bottom:18px;">
          💾 Darajaviy Imtihon sozlamalarini saqlash
        </button>

        <h4 style="margin:0 0 8px;color:#dc2626;">2. O‘quvchi bo‘limini qayta topshirishga ochish (o‘chirish)</h4>
        <div style="display:flex;flex-direction:column;gap:8px;font-size:13.5px;">
          <select id="admTargetStudent" style="padding:8px;border:1px solid #cbd5e1;border-radius:8px;">
            ${allLogins.map(l => `<option value="${l}">${l.toUpperCase()}</option>`).join("")}
          </select>
          <select id="admTargetSys" style="padding:8px;border:1px solid #cbd5e1;border-radius:8px;">
            <option value="Milliy CEFR">Milliy CEFR</option>
            <option value="Attanal">Attanal al-Arobiy</option>
            <option value="Darajaviy">Darajaviy Imtihon</option>
          </select>
          <select id="admTargetSec" style="padding:8px;border:1px solid #cbd5e1;border-radius:8px;">
            <option value="oqish">O‘qib tushunish (qayta ochish)</option>
            <option value="tinglash">Eshitib tushunish (qayta ochish)</option>
            <option value="gapirish">Gapirish mahorati (qayta ochish)</option>
            <option value="yozish">Yozuv mahorati (qayta ochish)</option>
            <option value="grammatika">Grammatika (qayta ochish)</option>
            <option value="all">⚠️ Barcha bo‘limlarini noldan ochish</option>
          </select>
          <button type="button" id="resetStudentSecBtn" style="padding:10px;border:none;border-radius:10px;background:#dc2626;color:#fff;font-weight:800;cursor:pointer;">
            🔄 Tanlangan bo‘limni qayta ochish
          </button>
        </div>
      </div>
    `;

    document.getElementById("closeAdminBtn").onclick = () => { modal.style.display = "none"; };
    document.getElementById("admOpenErobSarfBtn").onclick = openAdminErobSarfModal;

    document.getElementById("admToggleHarakatBtn").onclick = () => {
      const cur = localStorage.getItem(HARAKAT_ADMIN_KEY) !== "0";
      const next = !cur;
      localStorage.setItem(HARAKAT_ADMIN_KEY, next ? "1" : "0");
      document.querySelectorAll("button").forEach(b => {
        if (/Harakatlar/i.test(b.innerText || "")) {
          try { b.click(); } catch (e) {}
        }
      });
      openAdminPanel();
    };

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
        alert("✅ Darajaviy Imtihon sozlamalari saqlandi!");
      }
      btn.textContent = "💾 Darajaviy Imtihon sozlamalarini saqlash";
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
        if (targetSys === "Darajaviy" && targetSec === "all") {
          localStorage.removeItem(getDarajaLockKey(targetUser));
          if (targetUser === sess.login) {
            localStorage.removeItem("arab_daraja_lvl");
          }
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
      <div style="background:#fff;border-radius:18px;max-width:390px;width:100%;padding:24px;box-shadow:0 20px 45px rgba(0,0,0,.35);box-sizing:border-box;">
        <div style="text-align:center;margin-bottom:16px;">
          <div style="font-size:32px;">🔐</div>
          <h2 style="margin:6px 0 4px;font-size:21px;font-weight:900;color:#0f172a;letter-spacing:0.6px;">CEFR IMTIXONI</h2>
          <p style="margin:0;font-size:13px;color:#64748b;">Faqat ro‘yxatga kiritilgan o‘quvchilar kira oladi</p>
        </div>

        <label style="display:block;font-size:13px;font-weight:600;color:#334155;margin-bottom:4px;">Login:</label>
        <input type="text" id="loginUserField" placeholder="Ismingizni kiriting" autocomplete="off"
          style="width:100%;padding:10px 12px;border:1.5px solid #cbd5e1;border-radius:10px;font-size:14px;margin-bottom:12px;box-sizing:border-box;" />

        <label style="display:block;font-size:13px;font-weight:600;color:#334155;margin-bottom:4px;">Parol:</label>
        <input type="password" id="loginPassField" placeholder="Tug'ilgan yilingizni kiriting" inputmode="numeric"
          style="width:100%;padding:10px 12px;border:1.5px solid #cbd5e1;border-radius:10px;font-size:14px;margin-bottom:14px;box-sizing:border-box;" />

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
        localStorage.removeItem("arab_daraja_lvl");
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
