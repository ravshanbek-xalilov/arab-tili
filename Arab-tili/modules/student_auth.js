(function () {
  const SHEET_API_URL = "https://script.google.com/macros/s/AKfycbzJbtRbDOOmwfRgdyf6bc1hQoHwlLrz_YBEd571Ozy5cX3Ywh6MtzV9r5mwAXAVBnld/exec";

  const SESSION_KEY = "arab_exam_session_v20";
  const ACTIVE_ATTEMPT_KEY = "arab_active_attempt_v20";
  const DARAJA_LOCK_PREFIX = "arab_daraja_locked_lvl_v21_";
  const FONT_SIZE_KEY = "arab_exam_font_scale_v20";
  const HARAKAT_ADMIN_KEY = "arab_admin_harakat_enabled";
  const SAVED_ANSWERS_ARCHIVE_KEY = "arab_student_answers_archive_v1";
  const PICKED_TEST_KEY = "arab_picked_test_v1";

  function applyCloudAiKeys(settingsObj) {
    if (!settingsObj || typeof settingsObj !== "object") return;
    const keysList = ["arab_key_groq", "arab_key_gemini", "arab_key_cohere", "arab_key_openrouter"];
    keysList.forEach(k => {
      if (settingsObj[k] !== undefined) {
        const cleanVal = String(settingsObj[k] || "").replace(/^Bearer\s+/i, "").replace(/\s+/g, "");
        if (cleanVal) localStorage.setItem(k, cleanVal);
        else localStorage.removeItem(k);
      }
    });
    if (settingsObj.arab_active_ai) {
      localStorage.setItem("arab_active_ai", String(settingsObj.arab_active_ai).trim());
    }
  }

  function getSystemDisplayName(sysKey) {
    if (sysKey === "Attanal") return "Attanal al-Arobiy";
    if (sysKey === "Darajaviy") return "Darajaviy Imtihon";
    return "Milliy CEFR";
  }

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
          "<b>Tuzilmasi:</b> 5 ta qismdan iborat, jami <b>35 ta test savoli</b>.",
          "<b>Baholash:</b> Maksimal ball — <b>75 ball</b>.",
          STRICT_ENTRY_RULE
        ]
      },
      tinglash: {
        title: '🎧 Eshitib tushunish <span dir="rtl" lang="ar">(فَهْمُ الْمَسْمُوعِ)</span> — Rasmiy qoida',
        items: [
          "<b>Ajratilgan vaqt:</b> 35 daqiqa (o‘zgarmas).",
          "<b>Audio qoidasi:</b> Har bir audio yozuv faqat <b>1 marta</b> eshittiriladi.",
          "<b>Baholash:</b> Maksimal ball — <b>75 ball</b>.",
          STRICT_ENTRY_RULE
        ]
      },
      gapirish: {
        title: '🎙️ Gapirish mahorati <span dir="rtl" lang="ar">(مَهَارَةُ التَّحَدُّثِ)</span> — Rasmiy qoida',
        items: [
          "<b>Ajratilgan vaqt:</b> 15 daqiqa (o‘zgarmas).",
          "<b>Baholash:</b> Maksimal ball — <b>75 ball</b>.",
          STRICT_ENTRY_RULE
        ]
      },
      yozish: {
        title: '✍️ Yozuv mahorati <span dir="rtl" lang="ar">(مَهَارَةُ الْكِتَابَةِ)</span> — Rasmiy qoida',
        items: [
          "<b>Ajratilgan vaqt:</b> 45 daqiqa (o‘zgarmas).",
          "<b>Tuzilmasi:</b> 1-topshiriq: Xat/murojaat (80–100 so‘z); 2-topshiriq: Tahliliy insho/esse (150–200 so‘z).",
          "<b>Baholash:</b> Maksimal ball — <b>75 ball</b>.",
          STRICT_ENTRY_RULE
        ]
      }
    },
    "Attanal": {
      oqish: {
        title: '📖 O‘qib tushunish <span dir="rtl" lang="ar">(فَهْمُ الْمَقْرُوءِ)</span> — Attanal al-Arobiy rasmiy qoidasi',
        items: [
          "<b>Ajratilgan vaqt:</b> 50 daqiqa (o‘zgarmas). Maksimal ball — <b>100 ball</b>.",
          STRICT_ENTRY_RULE
        ]
      },
      tinglash: {
        title: '🎧 Eshitib tushunish <span dir="rtl" lang="ar">(فَهْمُ الْمَسْمُوعِ)</span> — Attanal al-Arobiy rasmiy qoidasi',
        items: [
          "<b>Ajratilgan vaqt:</b> 35 daqiqa (o‘zgarmas). Audio faqat <b>2 marta</b> tinglanadi. Maksimal ball — <b>100 ball</b>.",
          STRICT_ENTRY_RULE
        ]
      },
      gapirish: {
        title: '🎙️ Gapirish mahorati <span dir="rtl" lang="ar">(مَهَارَةُ التَّحَدُّثِ)</span> — Attanal al-Arobiy rasmiy qoidasi',
        items: [
          "<b>Ajratilgan vaqt:</b> 15 daqiqa (o‘zgarmas). Maksimal ball — <b>100 ball</b>.",
          STRICT_ENTRY_RULE
        ]
      },
      yozish: {
        title: '✍️ Yozuv mahorati <span dir="rtl" lang="ar">(مَهَارَةُ الْكِتَابَةِ)</span> — Attanal al-Arobiy rasmiy qoidasi',
        items: [
          "<b>Ajratilgan vaqt:</b> 45 daqiqa (o‘zgarmas). Maksimal ball — <b>100 ball</b>.",
          STRICT_ENTRY_RULE
        ]
      },
      grammatika: {
        title: '📐 Grammatika <span dir="rtl" lang="ar">(الْقَوَاعِدُ)</span> — Attanal al-Arobiy rasmiy qoidasi',
        items: [
          "<b>Ajratilgan vaqt:</b> 30 daqiqa (o‘zgarmas). Maksimal ball — <b>100 ball</b>.",
          STRICT_ENTRY_RULE
        ]
      }
    },
    "Darajaviy": {
      oqish: { title: "📖 O‘qib tushunish — Darajaviy Imtihon qoidasi", items: ["<b>Baholash:</b> Maksimal ball — <b>100 ball</b>.", STRICT_ENTRY_RULE] },
      tinglash: { title: "🎧 Eshitib tushunish — Darajaviy Imtihon qoidasi", items: ["<b>Baholash:</b> Maksimal ball — <b>100 ball</b>.", STRICT_ENTRY_RULE] },
      gapirish: { title: "🎙️ Gapirish mahorati — Darajaviy Imtihon qoidasi", items: ["<b>Baholash:</b> Maksimal ball — <b>100 ball</b>.", STRICT_ENTRY_RULE] },
      yozish: { title: "✍️ Yozuv mahorati — Darajaviy Imtihon qoidasi", items: ["<b>Baholash:</b> Maksimal ball — <b>100 ball</b>.", STRICT_ENTRY_RULE] },
      grammatika: { title: "📐 Grammatika — Darajaviy Imtihon qoidasi", items: ["<b>Baholash:</b> Maksimal ball — <b>100 ball</b>.", STRICT_ENTRY_RULE] }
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

  function getPickedTestMap() {
    try { return JSON.parse(localStorage.getItem(PICKED_TEST_KEY) || "{}"); } catch (e) { return {}; }
  }

  function setPickedTest(login, sysName, testName, locked) {
    const map = getPickedTestMap();
    const k = `${normalizeName(login || "guest")}__${sysName}`;
    if (testName) {
      map[k] = { name: String(testName).trim(), locked: !!locked };
    } else {
      delete map[k];
    }
    localStorage.setItem(PICKED_TEST_KEY, JSON.stringify(map));
  }

  function clearPickedTest(login, sysName) {
    const map = getPickedTestMap();
    if (sysName === "all") {
      const prefix = `${normalizeName(login || "guest")}__`;
      Object.keys(map).forEach(k => {
        if (k.startsWith(prefix)) delete map[k];
      });
    } else {
      delete map[`${normalizeName(login || "guest")}__${sysName}`];
    }
    localStorage.setItem(PICKED_TEST_KEY, JSON.stringify(map));
  }

  function getAvailableTestBlocks(sysName, darajaLvl) {
    const lessonSel = document.getElementById("lessonSelect");
    const items = [];
    if (lessonSel && lessonSel.options && lessonSel.options.length > 0) {
      Array.from(lessonSel.options).forEach(opt => {
        const v = String(opt.value || opt.textContent || "").trim();
        if (v && !/tanlang|barchasi/i.test(v)) items.push(v);
      });
    }
    if (items.length > 0) return Array.from(new Set(items));
    if (sysName === "Darajaviy") {
      return [`${darajaLvl || "A1"} — 1-test`, `${darajaLvl || "A1"} — 2-test`, `${darajaLvl || "A1"} — 3-test`];
    }
    if (sysName === "Attanal") {
      return ["Attanal 1-test", "Attanal 2-test", "Attanal 3-test"];
    }
    return ["CEFR 1-test", "CEFR 2-test", "CEFR 3-test"];
  }

  function getDarajaLockKey(login) {
    return DARAJA_LOCK_PREFIX + normalizeName(login || "guest");
  }

  function getSession() {
    try { return JSON.parse(localStorage.getItem(SESSION_KEY) || "null"); } catch (e) { return null; }
  }
  function setSession(obj) {
    if (obj) {
      if (obj.isAdmin) {
        localStorage.removeItem(ACTIVE_ATTEMPT_KEY);
      }
      localStorage.setItem(SESSION_KEY, JSON.stringify(obj));
    } else {
      localStorage.removeItem(SESSION_KEY);
      localStorage.removeItem(ACTIVE_ATTEMPT_KEY);
    }
    applyRoleState(obj);
  }

  function getAttempt() {
    const sess = getSession();
    if (sess && sess.isAdmin) {
      localStorage.removeItem(ACTIVE_ATTEMPT_KEY);
      return null;
    }
    try { return JSON.parse(localStorage.getItem(ACTIVE_ATTEMPT_KEY) || "null"); } catch (e) { return null; }
  }
  function setAttempt(obj) {
    const sess = getSession();
    if (sess && sess.isAdmin) {
      localStorage.removeItem(ACTIVE_ATTEMPT_KEY);
      return;
    }
    if (obj) localStorage.setItem(ACTIVE_ATTEMPT_KEY, JSON.stringify(obj));
    else localStorage.removeItem(ACTIVE_ATTEMPT_KEY);
  }

  function isGlobalHarakatOn(sess) {
    if (sess && sess.settings && sess.settings.default_harakat !== undefined) {
      return sess.settings.default_harakat !== "0";
    }
    return localStorage.getItem(HARAKAT_ADMIN_KEY) !== "0";
  }

  function syncModuleHarakatToGlobal(sess) {
    const wantOn = isGlobalHarakatOn(sess);
    document.querySelectorAll("button").forEach(b => {
      const txt = (b.innerText || "").trim();
      if (/^Harakatlar:\s*(Yoniq|O‘chiq|O'chiq)$/i.test(txt)) {
        const curOn = /Yoniq/i.test(txt);
        if (curOn !== wantOn) {
          try { b.click(); } catch (e) {}
        }
      }
    });
  }

  function hideStudentExamOverlays() {
    ["examHubOverlay", "activeExamTopBar", "examBottomFinishWrap", "examExitWarnModal", "studentSettingsModal", "grandFinalResultModal", "sysBreakdownModal"].forEach(id => {
      const el = document.getElementById(id);
      if (el) el.style.display = "none";
    });
  }

  let adminGuardTimer = null;
  function startAdminLockGuard() {
    if (adminGuardTimer) clearInterval(adminGuardTimer);
    adminGuardTimer = setInterval(() => {
      const curSess = getSession();
      if (!curSess || !curSess.isAdmin) {
        clearInterval(adminGuardTimer);
        adminGuardTimer = null;
        return;
      }
      localStorage.removeItem(ACTIVE_ATTEMPT_KEY);
      document.body.classList.add("role-admin");
      document.body.classList.remove("role-student");
      hideStudentExamOverlays();
    }, 400);
  }

  function applyRoleState(sess) {
    const isAdmin = !!(sess && sess.isAdmin);
    document.body.classList.toggle("role-admin", isAdmin);
    document.body.classList.toggle("role-student", !isAdmin);

    const harakatOn = isGlobalHarakatOn(sess);
    localStorage.setItem(HARAKAT_ADMIN_KEY, harakatOn ? "1" : "0");

    if (isAdmin) {
      localStorage.removeItem(ACTIVE_ATTEMPT_KEY);
      hideStudentExamOverlays();
      startAdminLockGuard();
      const titleEl = document.getElementById("adminShellTitle");
      if (titleEl && sess && sess.login) {
        titleEl.textContent = `🛡️ ADMIN PANEL • ${String(sess.login).replace(/_/g, " ").toUpperCase()}`;
      }
    } else {
      if (adminGuardTimer) {
        clearInterval(adminGuardTimer);
        adminGuardTimer = null;
      }
      const setSec = document.getElementById("sec-sozlamalar");
      if (setSec) setSec.classList.remove("active");
      applyStudentRestrictedUI(sess);
    }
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

    syncModuleHarakatToGlobal(sess);

    document.querySelectorAll("button, a").forEach(el => {
      const txt = (el.innerText || "").trim();
      if (/AI\s*Ekspert|E'rob va Sarf tahlili|Namuna javob|Namuna insho|Tayyor kirish-xulosa|Audio matnini|Transcript|^Harakatlar:/i.test(txt)) {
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

  function openAdminWorkspace(targetTab) {
    const sess = getSession();
    if (!sess || !sess.isAdmin) return;

    localStorage.removeItem(ACTIVE_ATTEMPT_KEY);
    const bar = document.getElementById("activeExamTopBar");
    if (bar) bar.remove();
    const bottomWrap = document.getElementById("examBottomFinishWrap");
    if (bottomWrap) bottomWrap.remove();

    const hub = document.getElementById("examHubOverlay");
    if (hub) hub.style.display = "none";

    applyRoleState(sess);
    applyExamFontScale(Number(localStorage.getItem(FONT_SIZE_KEY) || 100));

    const tabToOpen = targetTab || localStorage.getItem("arab_last_tab") || "tarjima";
    const navBtn = document.querySelector(`.nav-item[data-tab="${tabToOpen}"]`);
    if (navBtn) {
      navBtn.click();
    } else {
      const firstNav = document.querySelector('.nav-item[data-tab="tarjima"]');
      if (firstNav) firstNav.click();
    }

    setTimeout(() => {
      const sNow = getSession();
      if (sNow && sNow.isAdmin) {
        applyRoleState(sNow);
        syncModuleHarakatToGlobal(sNow);
      }
    }, 350);
  }

  function saveArchivedStudentAnswer(login, sysName, secKey, text) {
    try {
      const all = JSON.parse(localStorage.getItem(SAVED_ANSWERS_ARCHIVE_KEY) || "{}");
      const k = `${normalizeName(login)}__${sysName}__${secKey}`;
      all[k] = { text, updatedAt: new Date().toLocaleString() };
      localStorage.setItem(SAVED_ANSWERS_ARCHIVE_KEY, JSON.stringify(all));
    } catch (e) {}
  }

  function getArchivedStudentAnswer(login, sysName, secKey) {
    try {
      const all = JSON.parse(localStorage.getItem(SAVED_ANSWERS_ARCHIVE_KEY) || "{}");
      const k = `${normalizeName(login)}__${sysName}__${secKey}`;
      return all[k] ? all[k].text : "";
    } catch (e) {
      return "";
    }
  }

  function findMatchedLessonExam(rootObj, sysCode, bookName, lessonName) {
    if (!rootObj || typeof rootObj !== "object") return null;
    const pools = [rootObj[sysCode], rootObj.cefr, rootObj.attanal, rootObj.darajaviy, rootObj];
    const bLow = String(bookName || "").trim().toLowerCase();
    const lLow = String(lessonName || "").trim().toLowerCase();

    for (let i = 0; i < pools.length; i++) {
      const p = pools[i];
      if (!p || typeof p !== "object") continue;
      const bk = Object.keys(p).find(k => k.trim().toLowerCase() === bLow);
      if (bk && p[bk]) {
        const lk = Object.keys(p[bk]).find(k => k.trim().toLowerCase() === lLow);
        if (lk && p[bk][lk]) return p[bk][lk];
      }
    }
    return null;
  }

  function collectStudentSectionAnswers(att, login) {
    const uLogin = normalizeName(login || (getSession() || {}).login || "guest");
    const sysCode = att.system === "Attanal" ? "attanal" : (att.system === "Darajaviy" ? "darajaviy" : "cefr");
    const lines = [];

    if (att.selectedTest) {
      lines.push(`【Tanlangan test bloki】: ${att.selectedTest}`);
    }

    if (att.sectionKey === "oqish") {
      try {
        const store = JSON.parse(localStorage.getItem("arab_oqish_results_v2_" + uLogin) || "{}");
        const entryKey = Object.keys(store).find(k => k.startsWith(sysCode + "__"));
        const ansMap = (entryKey && store[entryKey] && store[entryKey].answers) || {};
        const bookSel = document.getElementById("bookSelect");
        const lessonSel = document.getElementById("lessonSelect");
        const bName = bookSel ? bookSel.value : "";
        const lName = att.selectedTest || (lessonSel ? lessonSel.value : "");
        const exam = findMatchedLessonExam(window.OQISH_LESSONS, sysCode, bName, lName);

        if (exam && Array.isArray(exam.parts)) {
          exam.parts.forEach(part => {
            lines.push(`【${part.title}】`);
            (part.questions || []).forEach(q => {
              const userVal = ansMap[q.num] !== undefined ? String(ansMap[q.num]) : "(Belgilanmagan)";
              const isOk = String(userVal) === String(q.answer);
              const mark = isOk ? "✅ To‘g‘ri" : `❌ Xato (To‘g‘risi: ${q.answer})`;
              lines.push(`${q.num}-savol: ${q.text}\n   ↳ O‘quvchi tanlovi: ${userVal} — ${mark}`);
            });
          });
        } else {
          Object.keys(ansMap).forEach(qNum => {
            lines.push(`${qNum}-savol: ${ansMap[qNum]}`);
          });
        }
      } catch (e) {}
    }

    if (att.sectionKey === "grammatika") {
      try {
        const store = JSON.parse(localStorage.getItem("grammatika_results_v2_" + uLogin) || "{}");
        const entryKey = Object.keys(store).find(k => k.startsWith(sysCode + "__"));
        const ansMap = (entryKey && store[entryKey] && store[entryKey].answers) || {};
        const bookSel = document.getElementById("bookSelect");
        const lessonSel = document.getElementById("lessonSelect");
        const bName = bookSel ? bookSel.value : "";
        const lName = att.selectedTest || (lessonSel ? lessonSel.value : "");
        const exam = findMatchedLessonExam(window.GRAMMATIKA_LESSONS, sysCode, bName, lName);

        if (exam && Array.isArray(exam.parts)) {
          exam.parts.forEach(part => {
            lines.push(`【${part.title}】`);
            (part.questions || []).forEach(q => {
              const userVal = ansMap[q.num] !== undefined ? String(ansMap[q.num]) : "(Belgilanmagan)";
              const isOk = String(userVal) === String(q.answer);
              const mark = isOk ? "✅ To‘g‘ri" : `❌ Xato (To‘g‘risi: ${q.answer})`;
              lines.push(`${q.num}-savol: ${q.text}\n   ↳ O‘quvchi tanlovi: ${userVal} — ${mark}`);
            });
          });
        } else {
          Object.keys(ansMap).forEach(qNum => {
            lines.push(`${qNum}-savol: ${ansMap[qNum]}`);
          });
        }
      } catch (e) {}
    }

    if (att.sectionKey === "tinglash" && sysCode !== "darajaviy") {
      try {
        const store = JSON.parse(localStorage.getItem("exam_tinglash_results_v3_" + uLogin) || "{}");
        const entryKey = Object.keys(store).find(k => k.startsWith(sysCode + "__"));
        const ansMap = (entryKey && store[entryKey] && store[entryKey].answers) || {};
        const bookSel = document.getElementById("bookSelect");
        const lessonSel = document.getElementById("lessonSelect");
        const bName = bookSel ? bookSel.value : "";
        const lName = att.selectedTest || (lessonSel ? lessonSel.value : "");
        const exam = findMatchedLessonExam(window.EXAM_TINGLASH_LESSONS, sysCode, bName, lName);

        if (exam && Array.isArray(exam.parts)) {
          exam.parts.forEach(part => {
            lines.push(`【${part.title}】`);
            (part.questions || []).forEach(q => {
              const userVal = ansMap[q.num] !== undefined ? String(ansMap[q.num]) : "(Belgilanmagan)";
              const isOk = String(userVal) === String(q.answer);
              const mark = isOk ? "✅ To‘g‘ri" : `❌ Xato (To‘g‘risi: ${q.answer})`;
              lines.push(`${q.num}-savol: ${q.text}\n   ↳ O‘quvchi tanlovi: ${userVal} — ${mark}`);
            });
          });
        } else {
          Object.keys(ansMap).forEach(qNum => {
            lines.push(`${qNum}-savol: ${ansMap[qNum]}`);
          });
        }
      } catch (e) {}
    }

    if (att.sectionKey === "yozish") {
      try {
        const store = JSON.parse(localStorage.getItem("yozish_state_v3_" + uLogin) || "{}");
        const firstEntry = Object.values(store)[0];
        if (firstEntry && firstEntry.texts) {
          if (firstEntry.texts.p1) lines.push("【1-QISM (Xat)】:\n" + firstEntry.texts.p1);
          if (firstEntry.texts.p2) lines.push("【2-QISM (Insho/Maqola)】:\n" + firstEntry.texts.p2);
        }
      } catch (e) {}
    }

    if (att.sectionKey === "gapirish") {
      try {
        const store = JSON.parse(localStorage.getItem("gapirish_state_v3_" + uLogin) || "{}");
        const firstEntry = Object.values(store)[0];
        if (firstEntry && firstEntry.answers) {
          Object.keys(firstEntry.answers).forEach(k => {
            if (firstEntry.answers[k]) {
              lines.push(`【${k}】: ${firstEntry.answers[k]}`);
            }
          });
        }
      } catch (e) {}
    }

    if (!lines.length) {
      const secEl = document.getElementById(att.secId);
      if (secEl) {
        secEl.querySelectorAll("textarea").forEach((ta, i) => {
          if ((ta.value || "").trim()) lines.push(`【Yozma javob #${i + 1}】:\n${ta.value.trim()}`);
        });
        secEl.querySelectorAll("select").forEach((sel, i) => {
          if (sel.offsetParent !== null) {
            lines.push(`${i + 1}-savol: ${sel.value || "(Tanlanmagan)"}`);
          }
        });
        const checkedRadios = secEl.querySelectorAll('input[type="radio"]:checked');
        checkedRadios.forEach(r => {
          const qNum = (r.name || "").replace(/\D+/g, "");
          const labelTxt = r.parentElement ? r.parentElement.innerText.trim() : r.value;
          lines.push(`${qNum || "?"}-savol: ${labelTxt}`);
        });
      }
    }

    return lines.join("\n");
  }

  function analyzeSectionIncompleteDetails(secId, att) {
    const curAtt = att || getAttempt();
    const sess = getSession();
    const uLogin = normalizeName((sess && sess.login) || "guest");
    const sysCode = curAtt
      ? (curAtt.system === "Attanal" ? "attanal" : (curAtt.system === "Darajaviy" ? "darajaviy" : "cefr"))
      : "cefr";

    const bookSel = document.getElementById("bookSelect");
    const lessonSel = document.getElementById("lessonSelect");
    const bName = bookSel ? bookSel.value : "";
    const lName = (curAtt && curAtt.selectedTest) || (lessonSel ? lessonSel.value : "");

    const partBreakdown = [];
    let totalMissing = 0;

    function checkPartsExam(rootObj, storagePrefix) {
      const exam = findMatchedLessonExam(rootObj, sysCode, bName, lName);
      if (!exam || !Array.isArray(exam.parts) || !exam.parts.length) return false;

      let ansMap = {};
      try {
        const store = JSON.parse(localStorage.getItem(storagePrefix + uLogin) || "{}");
        const entryKey = Object.keys(store).find(k => k.startsWith(sysCode + "__")) || Object.keys(store)[0];
        ansMap = (entryKey && store[entryKey] && store[entryKey].answers) || {};
      } catch (e) {}

      exam.parts.forEach((part, idx) => {
        const qs = part.questions || [];
        let missingInPart = 0;
        qs.forEach(q => {
          const val = ansMap[q.num];
          if (val === undefined || val === null || String(val).trim() === "") {
            missingInPart++;
          }
        });
        if (missingInPart > 0) {
          totalMissing += missingInPart;
          partBreakdown.push({
            partName: part.title || `${idx + 1}-qism`,
            missingCount: missingInPart
          });
        }
      });

      return true;
    }

    if (curAtt && curAtt.sectionKey === "oqish") {
      if (checkPartsExam(window.OQISH_LESSONS, "arab_oqish_results_v2_")) {
        return { totalMissing, partsCount: partBreakdown.length, partBreakdown };
      }
    }

    if (curAtt && curAtt.sectionKey === "tinglash" && sysCode !== "darajaviy") {
      if (checkPartsExam(window.EXAM_TINGLASH_LESSONS, "exam_tinglash_results_v3_")) {
        return { totalMissing, partsCount: partBreakdown.length, partBreakdown };
      }
    }

    if (curAtt && curAtt.sectionKey === "grammatika") {
      if (checkPartsExam(window.GRAMMATIKA_LESSONS, "grammatika_results_v2_")) {
        return { totalMissing, partsCount: partBreakdown.length, partBreakdown };
      }
    }

    if (curAtt && curAtt.sectionKey === "yozish") {
      let texts = {};
      try {
        const store = JSON.parse(localStorage.getItem("yozish_state_v3_" + uLogin) || "{}");
        const firstEntry = Object.values(store)[0] || {};
        texts = firstEntry.texts || {};
      } catch (e) {}

      if (!String(texts.p1 || "").trim()) {
        totalMissing += 1;
        partBreakdown.push({ partName: "1-qism (Xat yozish)", missingCount: 1 });
      }
      if (!String(texts.p2 || "").trim()) {
        totalMissing += 1;
        partBreakdown.push({ partName: "2-qism (Esse / Insho)", missingCount: 1 });
      }
      return { totalMissing, partsCount: partBreakdown.length, partBreakdown };
    }

    if (curAtt && curAtt.sectionKey === "gapirish") {
      const exam = findMatchedLessonExam(window.GAPIRISH_LESSONS, sysCode, bName, lName);
      if (exam && exam.part1) {
        let ansMap = {};
        try {
          const store = JSON.parse(localStorage.getItem("gapirish_state_v3_" + uLogin) || "{}");
          const firstEntry = Object.values(store)[0] || {};
          ansMap = firstEntry.answers || {};
        } catch (e) {}

        const p1Keys = [
          ...(exam.part1.sub1 || []).map((_, i) => "p1_1_" + i),
          ...(exam.part1.sub2 || []).map((_, i) => "p1_2_" + i)
        ];
        let p1Miss = 0;
        p1Keys.forEach(k => { if (!String(ansMap[k] || "").trim()) p1Miss++; });
        if (p1Miss > 0) {
          totalMissing += p1Miss;
          partBreakdown.push({ partName: "1-qism (Savol-javob)", missingCount: p1Miss });
        }

        if (exam.part2 && !String(ansMap["p2_monologue"] || "").trim()) {
          totalMissing += 1;
          partBreakdown.push({ partName: "2-qism (Monolog)", missingCount: 1 });
        }
        if (exam.part3 && !String(ansMap["p3_discussion"] || "").trim()) {
          totalMissing += 1;
          partBreakdown.push({ partName: "3-qism (Munozara)", missingCount: 1 });
        }

        return { totalMissing, partsCount: partBreakdown.length, partBreakdown };
      }
    }

    const secEl = document.getElementById(secId);
    if (!secEl) return { totalMissing: 0, partsCount: 0, partBreakdown: [] };

    let domMiss = 0;
    const radioGroups = new Set();
    const checkedGroups = new Set();
    secEl.querySelectorAll('input[type="radio"]').forEach(r => {
      if (!r.name) return;
      radioGroups.add(r.name);
      if (r.checked) checkedGroups.add(r.name);
    });
    radioGroups.forEach(name => {
      if (!checkedGroups.has(name)) domMiss++;
    });

    secEl.querySelectorAll("select").forEach(sel => {
      if (sel.id === "hubTestSelect") return;
      if (sel.offsetParent === null) return;
      if (!String(sel.value || "").trim()) domMiss++;
    });

    secEl.querySelectorAll('textarea, input[type="text"]').forEach(inp => {
      if (inp.offsetParent === null) return;
      if (!String(inp.value || "").trim()) domMiss++;
    });

    if (domMiss > 0) {
      partBreakdown.push({ partName: "Joriy oyna", missingCount: domMiss });
    }
    return { totalMissing: domMiss, partsCount: partBreakdown.length, partBreakdown };
  }

  function openStudentInspectByCredentialsModal() {
    const sess = getSession();
    if (!sess || !sess.isAdmin) return;

    let modal = document.getElementById("adminInspectCredentialsModal");
    if (!modal) {
      modal = document.createElement("div");
      modal.id = "adminInspectCredentialsModal";
      modal.style.cssText =
        "position:fixed;inset:0;background:rgba(15,23,42,.9);backdrop-filter:blur(5px);overflow-y:auto;padding:12px;z-index:10030;box-sizing:border-box;";
      document.body.appendChild(modal);
    }

    let stuLoginInput = "";
    let stuPassInput = "";
    let lookupLoading = false;
    let lookupError = "";
    let inspectedData = null;
    let selectedSys = "Milliy CEFR";
    let selectedSec = "oqish";
    let editableAnswerText = "";
    let aiAnalysisText = "";
    let aiAnalysisBusy = false;

    function syncSelectedSectionText() {
      if (!inspectedData) return;
      const key = `${selectedSys}__${selectedSec}`;
      const fromBackend = (inspectedData.answersMap && inspectedData.answersMap[key]) || "";
      const fromLocal = getArchivedStudentAnswer(inspectedData.login, selectedSys, selectedSec);
      editableAnswerText = fromBackend || fromLocal || "";
    }

    function renderInspectModal() {
      modal.style.display = "block";

      let resultAreaHtml = "";
      if (inspectedData) {
        const stObj = (inspectedData.systems && inspectedData.systems[selectedSys]) || {
          oqish: 0, tinglash: 0, gapirish: 0, yozish: 0, grammatika: 0, total: 0
        };
        const earned = getEarnedLevelInfo(selectedSys, stObj);
        const maxSec = selectedSys === "Milliy CEFR" ? 75 : 100;
        const maxTot = selectedSys === "Milliy CEFR" ? 300 : 500;
        const secs = SYSTEM_SECTIONS[selectedSys] || [];

        resultAreaHtml = `
          <div style="background:#f0fdfa;border:1.5px solid #5eead4;border-radius:14px;padding:14px;margin-top:14px;">
            <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;margin-bottom:10px;">
              <div>
                <div style="font-size:12px;color:#0f766e;font-weight:700;">Topilgan o‘quvchi:</div>
                <div style="font-size:18px;font-weight:900;color:#0f172a;">🎓 ${inspectedData.studentName.toUpperCase()}</div>
              </div>
              <span style="background:#0f766e;color:#fff;padding:6px 13px;border-radius:20px;font-size:13px;font-weight:900;">
                ${earned.label} (${stObj.total || 0} / ${maxTot} ball)
              </span>
            </div>

            <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:6px;margin-bottom:10px;">
              <button type="button" class="insp-sys-btn" data-isys="Milliy CEFR"
                style="padding:8px 6px;border-radius:9px;font-size:12.5px;font-weight:800;cursor:pointer;${selectedSys === "Milliy CEFR" ? "background:#0f766e;color:#fff;border:none;" : "background:#fff;color:#0f172a;border:1.5px solid #cbd5e1;"}">
                🇺🇿 Milliy CEFR
              </button>
              <button type="button" class="insp-sys-btn" data-isys="Attanal"
                style="padding:8px 6px;border-radius:9px;font-size:12.5px;font-weight:800;cursor:pointer;${selectedSys === "Attanal" ? "background:#0f766e;color:#fff;border:none;" : "background:#fff;color:#0f172a;border:1.5px solid #cbd5e1;"}">
                🇸🇦 Attanal
              </button>
              <button type="button" class="insp-sys-btn" data-isys="Darajaviy"
                style="padding:8px 6px;border-radius:9px;font-size:12.5px;font-weight:800;cursor:pointer;${selectedSys === "Darajaviy" ? "background:#0f766e;color:#fff;border:none;" : "background:#fff;color:#0f172a;border:1.5px solid #cbd5e1;"}">
                🎯 Darajaviy
              </button>
            </div>

            <div style="display:flex;flex-wrap:wrap;gap:6px;background:#fff;padding:10px;border-radius:10px;border:1px solid #cbd5e1;font-size:12.5px;margin-bottom:12px;">
              <span>📖 O‘qish: <b>${stObj.oqish || 0}/${maxSec}</b></span> •
              <span>🎧 Tinglash: <b>${stObj.tinglash || 0}/${maxSec}</b></span> •
              <span>🎙️ Gapirish: <b>${stObj.gapirish || 0}/${maxSec}</b></span> •
              <span>✍️ Yozuv: <b>${stObj.yozish || 0}/${maxSec}</b></span>
              ${selectedSys !== "Milliy CEFR" ? ` • <span>📐 Grammatika: <b>${stObj.grammatika || 0}/${maxSec}</b></span>` : ""}
            </div>

            <label style="display:block;font-size:13px;font-weight:800;color:#0f172a;margin-bottom:5px;">
              Bo‘limni tanlang (o‘quvchi belgilagan javoblarni ko‘rish):
            </label>
            <div style="display:flex;flex-wrap:wrap;gap:6px;margin-bottom:10px;">
              ${secs.map(s => {
                const isDone = (stObj.completed || []).includes(s.key);
                const active = selectedSec === s.key;
                return `
                  <button type="button" class="insp-sec-btn" data-isec="${s.key}"
                    style="padding:7px 11px;border-radius:9px;font-size:12.5px;font-weight:800;cursor:pointer;${active ? "background:#0f172a;color:#facc15;border:1.5px solid #0f172a;" : "background:#fff;color:#1e293b;border:1.5px solid #cbd5e1;"}">
                    ${s.icon} ${s.title} ${isDone ? "✅" : ""}
                  </button>
                `;
              }).join("")}
            </div>

            <div style="font-size:12.5px;font-weight:800;color:#334155;margin-bottom:4px;">
              📋 O‘quvchining belgilagan test javoblari / yozma ishi:
            </div>
            <textarea id="inspAnswerDetailArea" rows="7" dir="auto"
              placeholder="Bu bo‘lim bo‘yicha saqlangan batafsil javoblar topilmadi yoki o‘quvchi hali topshirmagan (xohlasangiz javob matnini shu yerga qo‘yib AI tahlil qilishingiz mumkin)..."
              style="width:100%;padding:11px;border:1.5px solid #cbd5e1;border-radius:11px;font-size:13.5px;line-height:1.65;background:#fff;color:#0f172a;margin-bottom:10px;box-sizing:border-box;">${editableAnswerText}</textarea>

            <button type="button" id="inspRunAiAnalysisBtn" ${aiAnalysisBusy ? "disabled" : ""}
              style="width:100%;padding:13px;border:none;border-radius:12px;background:linear-gradient(135deg,#0284c7,#0f766e);color:#fff;font-size:15px;font-weight:900;cursor:pointer;box-shadow:0 6px 18px rgba(2,132,199,0.28);">
              ${aiAnalysisBusy ? "⏳ AI o‘quvchi testini tahlil qilmoqda..." : "🤖 O‘quvchi ishlagan testni AI orqali tahlil qilish"}
            </button>

            ${aiAnalysisText ? `
              <div style="margin-top:12px;background:#ffffff;border:2px solid #0284c7;border-radius:12px;padding:14px;font-size:14px;line-height:1.8;color:#0f172a;white-space:pre-wrap;">${aiAnalysisText}</div>
            ` : ""}
          </div>
        `;
      }

      modal.innerHTML = `
        <div style="max-width:740px;width:100%;margin:0 auto;background:#fff;border-radius:18px;padding:18px;box-shadow:0 24px 60px rgba(0,0,0,.45);box-sizing:border-box;">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:12px;">
            <h2 style="margin:0;font-size:18px;font-weight:900;color:#0f172a;">🔍 O‘quvchi testini tekshirish va AI tahlil</h2>
            <button type="button" id="closeInspectModalBtn" style="border:none;background:#f1f5f9;padding:6px 12px;border-radius:8px;font-weight:800;cursor:pointer;">✕</button>
          </div>

          <p style="margin:0 0 12px;font-size:13px;color:#475569;">
            Test topshirgan o‘quvchining <b>logini</b> va <b>parolini</b> kiriting — uning barcha belgilagan javoblari ochiladi va AI orqali tahlil qilishingiz mumkin bo‘ladi:
          </p>

          <div style="display:flex;flex-wrap:wrap;gap:8px;align-items:flex-end;">
            <div style="flex:1 1 140px;min-width:0;">
              <label style="display:block;font-size:12px;font-weight:800;color:#334155;margin-bottom:3px;">O‘quvchi logini:</label>
              <input type="text" id="inspStuLoginInp" value="${stuLoginInput}" placeholder="Ism" autocomplete="off"
                style="width:100%;padding:10px;border:1.5px solid #cbd5e1;border-radius:10px;font-size:14px;box-sizing:border-box;" />
            </div>
            <div style="flex:1 1 120px;min-width:0;">
              <label style="display:block;font-size:12px;font-weight:800;color:#334155;margin-bottom:3px;">O‘quvchi paroli:</label>
              <input type="text" id="inspStuPassInp" value="${stuPassInput}" placeholder="Tug'ilgan yili" inputmode="numeric"
                style="width:100%;padding:10px;border:1.5px solid #cbd5e1;border-radius:10px;font-size:14px;box-sizing:border-box;" />
            </div>
            <button type="button" id="inspFetchBtn" ${lookupLoading ? "disabled" : ""}
              style="flex:1 1 100%;padding:10px 16px;border:none;border-radius:10px;background:#0f766e;color:#fff;font-size:14px;font-weight:900;cursor:pointer;">
              ${lookupLoading ? "⏳ Yuklanmoqda..." : "Ochish →"}
            </button>
          </div>

          ${lookupError ? `
            <div style="margin-top:10px;background:#fef2f2;color:#dc2626;border:1px solid #fecaca;padding:10px 12px;border-radius:9px;font-size:13px;font-weight:700;">
              ${lookupError}
            </div>
          ` : ""}

          ${resultAreaHtml}
        </div>
      `;

      document.getElementById("closeInspectModalBtn").onclick = () => { modal.style.display = "none"; };

      const lInp = document.getElementById("inspStuLoginInp");
      const pInp = document.getElementById("inspStuPassInp");
      if (lInp) lInp.oninput = () => { stuLoginInput = lInp.value; };
      if (pInp) pInp.oninput = () => { stuPassInput = pInp.value; };

      async function handleFetchStudent() {
        const cleanLogin = normalizeName(stuLoginInput);
        const cleanPass = String(stuPassInput || "").replace(/\D/g, "").trim();
        lookupError = "";
        aiAnalysisText = "";

        if (!cleanLogin || !cleanPass) {
          lookupError = "O‘quvchining logini va parolini kiriting!";
          renderInspectModal();
          return;
        }

        lookupLoading = true;
        renderInspectModal();

        try {
          const res = await apiCall({
            action: "inspect_student",
            login: sess.login,
            password: sess.password,
            targetLogin: cleanLogin,
            targetPassword: cleanPass
          });

          if (!res || !res.ok) {
            lookupError = (res && res.error) || "O‘quvchi ma’lumotlari topilmadi yoki Code.gs yangilanmagan.";
            inspectedData = null;
          } else {
            inspectedData = {
              studentName: res.displayName || cleanLogin,
              login: cleanLogin,
              systems: res.systems || {},
              answersMap: res.answersMap || {}
            };
            syncSelectedSectionText();
          }
        } catch (err) {
          lookupError = "Ulanish xatosi: " + err.message;
          inspectedData = null;
        } finally {
          lookupLoading = false;
          renderInspectModal();
        }
      }

      document.getElementById("inspFetchBtn").onclick = handleFetchStudent;
      if (pInp) {
        pInp.addEventListener("keydown", e => { if (e.key === "Enter") handleFetchStudent(); });
      }

      modal.querySelectorAll(".insp-sys-btn").forEach(b => {
        b.onclick = () => {
          selectedSys = b.dataset.isys;
          const validSecs = SYSTEM_SECTIONS[selectedSys] || [];
          if (!validSecs.some(s => s.key === selectedSec)) {
            selectedSec = validSecs[0] ? validSecs[0].key : "oqish";
          }
          aiAnalysisText = "";
          syncSelectedSectionText();
          renderInspectModal();
        };
      });

      modal.querySelectorAll(".insp-sec-btn").forEach(b => {
        b.onclick = () => {
          selectedSec = b.dataset.isec;
          aiAnalysisText = "";
          syncSelectedSectionText();
          renderInspectModal();
        };
      });

      const ansArea = document.getElementById("inspAnswerDetailArea");
      if (ansArea) {
        ansArea.oninput = () => { editableAnswerText = ansArea.value; };
      }

      const runAiBtn = document.getElementById("inspRunAiAnalysisBtn");
      if (runAiBtn) {
        runAiBtn.onclick = async () => {
          if (!editableAnswerText.trim()) {
            alert("Tahlil qilish uchun avval o‘quvchi javoblari mavjud bo‘lgan bo‘limni tanlang yoki javob matnini kiriting.");
            return;
          }
          if (typeof window.askAI !== "function") {
            alert("Avval «Admin Panel → Sozlamalar → AI Kalitlar» bo‘limida API kalitini kiriting.");
            return;
          }

          aiAnalysisBusy = true;
          aiAnalysisText = "⏳ AI o‘quvchi belgilagan javoblar va xatolarini tahlil qilmoqda...";
          renderInspectModal();

          const stObj = (inspectedData && inspectedData.systems && inspectedData.systems[selectedSys]) || {};
          const maxSec = selectedSys === "Milliy CEFR" ? 75 : 100;
          const gotScore = stObj[selectedSec] || 0;

          const prompt = [
            `Sen arab tili imtihonining rasmiy eksperti va o‘qituvchisi san.`,
            `O‘quvchi: ${inspectedData.studentName.toUpperCase()}`,
            `Imtihon tizimi: ${getSystemDisplayName(selectedSys)}`,
            `Bo‘lim: ${selectedSec} (To‘plagan balli: ${gotScore} / ${maxSec} ball)`,
            ``,
            `Quyida o‘quvchining test savollariga belgilagan javoblari yoki yozma/og‘zaki ishi keltirilgan. Shularga asoslanib o‘zbek tilida batafsil pedagogik tahlil ber:`,
            `1. Umumiy natija va daraja bahosi.`,
            `2. O‘quvchi yo‘l qo‘ygan asosiy xatolar tahlili (qaysi grammatik qoida, so‘z boyligi yoki tushunish qismida qiynalgan).`,
            `3. Agar yozma/og‘zaki javob bo‘lsa — xatolarini ko‘rsatib, to‘liq harakatli (tashkil) mukammal variantini yozib ber.`,
            `4. Keyingi tayyorgarlik uchun o‘quvchiga aniq tavsiyalar.`,
            ``,
            `O‘quvchining belgilagan javoblari:\n${editableAnswerText}`
          ].join("\n");

          try {
            aiAnalysisText = await window.askAI(prompt);
          } catch (err) {
            aiAnalysisText = "Xato: " + (err && err.message ? err.message : String(err));
          } finally {
            aiAnalysisBusy = false;
            renderInspectModal();
          }
        };
      }
    }

    renderInspectModal();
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
    if (!sess || sess.isAdmin || !sess.systems) return;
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
      const sess = getSession();
      const att = getAttempt();
      if (!navigator.onLine && att && !(sess && sess.isAdmin)) {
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
      if (!att || !sess || sess.isAdmin) return;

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
    const sess = getSession();
    if (sess && sess.isAdmin) return;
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
    const sess = getSession();
    if (sess && sess.isAdmin) return;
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

  function applyExamFontScale(scale) {
    const s = Math.max(85, Math.min(135, Number(scale) || 100));
    localStorage.setItem(FONT_SIZE_KEY, String(s));
    const main = document.querySelector("main");
    if (main) {
      main.style.fontSize = s + "%";
    }
  }

  function openStudentSettingsModal() {
    const sess = getSession();
    if (sess && sess.isAdmin) return;
    let modal = document.getElementById("studentSettingsModal");
    if (!modal) {
      modal = document.createElement("div");
      modal.id = "studentSettingsModal";
      modal.style.cssText =
        "position:fixed;inset:0;background:rgba(15,23,42,.65);backdrop-filter:blur(4px);display:flex;align-items:center;justify-content:center;padding:16px;z-index:9996;";
      document.body.appendChild(modal);
    }
    const curScale = Number(localStorage.getItem(FONT_SIZE_KEY) || 100);

    modal.style.display = "flex";
    modal.innerHTML = `
      <div style="background:#fff;border-radius:18px;max-width:350px;width:100%;padding:22px;box-shadow:0 20px 45px rgba(0,0,0,.3);box-sizing:border-box;">
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:16px;">
          <h3 style="margin:0;font-size:18px;font-weight:900;color:#0f172a;">⚙️ Shrift o‘lchami</h3>
          <button type="button" id="closeStuSetBtn" style="border:none;background:#f1f5f9;border-radius:8px;padding:6px 11px;font-weight:800;cursor:pointer;">✕</button>
        </div>

        <div style="margin-bottom:18px;">
          <div style="font-size:14px;font-weight:800;color:#334155;margin-bottom:10px;">🔤 Matn kattaligi: <span id="stuFontVal">${curScale}%</span></div>
          <div style="display:grid;grid-template-columns:1fr 1fr 1fr;gap:8px;">
            <button type="button" id="stuFontMinus" style="padding:10px;border:1.5px solid #cbd5e1;border-radius:10px;background:#f8fafc;font-size:16px;font-weight:900;cursor:pointer;">A-</button>
            <button type="button" id="stuFontReset" style="padding:10px;border:1.5px solid #cbd5e1;border-radius:10px;background:#f8fafc;font-size:14px;font-weight:800;cursor:pointer;">100%</button>
            <button type="button" id="stuFontPlus" style="padding:10px;border:1.5px solid #cbd5e1;border-radius:10px;background:#f8fafc;font-size:16px;font-weight:900;cursor:pointer;">A+</button>
          </div>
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
    document.getElementById("closeStuSetBtn").onclick = () => { modal.style.display = "none"; };
    document.getElementById("doneStuSetBtn").onclick = () => { modal.style.display = "none"; };
    modal.onclick = (e) => { if (e.target === modal) modal.style.display = "none"; };
  }

  function showExamExitWarningModal(details, isTimeout) {
    const sess = getSession();
    if (sess && sess.isAdmin) return;
    let modal = document.getElementById("examExitWarnModal");
    if (!modal) {
      modal = document.createElement("div");
      modal.id = "examExitWarnModal";
      modal.style.cssText =
        "position:fixed;inset:0;background:rgba(15,23,42,.88);backdrop-filter:blur(6px);display:flex;align-items:center;justify-content:center;padding:16px;z-index:99998;";
      document.body.appendChild(modal);
    }

    const info = details || { totalMissing: 0, partsCount: 0, partBreakdown: [] };
    const listHtml = (info.partBreakdown || []).length
      ? `<div style="background:#fffbeb;border:1.5px solid #fcd34d;border-radius:12px;padding:11px 14px;text-align:left;font-size:13.5px;line-height:1.7;color:#78350f;margin-bottom:14px;">
           <div style="font-weight:900;margin-bottom:4px;">📋 Qolib ketgan oynalar / qismlar (${info.partsCount} ta oynada jami ${info.totalMissing} ta savol):</div>
           ${info.partBreakdown.map(p => `<div>• <b>${p.partName}</b> — <b>${p.missingCount} ta</b> savol qolgan</div>`).join("")}
         </div>`
      : "";

    modal.style.display = "flex";
    if (isTimeout) {
      modal.innerHTML = `
        <div style="background:#fff;border-radius:20px;max-width:450px;width:100%;padding:26px 22px;text-align:center;border:3px solid #dc2626;box-shadow:0 25px 60px rgba(0,0,0,.45);box-sizing:border-box;">
          <div style="font-size:50px;margin-bottom:8px;">⏰⚠️</div>
          <h2 style="margin:0 0 10px;font-size:21px;font-weight:900;color:#dc2626;">VAQTINGIZ TUGADI!</h2>
          <p style="margin:0 0 14px;font-size:15px;line-height:1.65;color:#1e293b;">
            ${info.totalMissing > 0
              ? `Jami <b>${info.partsCount} ta</b> oynada <b>${info.totalMissing} ta</b> savol javobsiz qolgan edi va ajratilgan vaqt tugadi. Javoblaringiz saqlanib, bo‘lim yopilmoqda.`
              : `Ajratilgan vaqtingiz tugadi. Barcha javoblaringiz avtomatik saqlanmoqda.`}
          </p>
          ${listHtml}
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
      <div style="background:#fff;border-radius:20px;max-width:450px;width:100%;padding:26px 22px;text-align:center;border:3px solid #f59e0b;box-shadow:0 25px 60px rgba(0,0,0,.45);box-sizing:border-box;">
        <div style="font-size:48px;margin-bottom:8px;">⚠️</div>
        <h2 style="margin:0 0 10px;font-size:20.5px;font-weight:900;color:#b45309;">QATʼIY OGOHLANTIRISH!</h2>
        <p style="margin:0 0 12px;font-size:15px;line-height:1.65;color:#1e293b;">
          Siz <b>${info.partsCount} ta</b> oynada (qismda) jami <b>${info.totalMissing} ta</b> savolni yechmadingiz!
        </p>
        ${listHtml}
        <p style="margin:0 0 20px;font-size:13.5px;color:#dc2626;font-weight:700;">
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
    const isAdmin = !!(sess && sess.isAdmin);
    if (isAdmin) return;
    const secEl = document.getElementById(att.secId);
    if (!secEl) return;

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
      if (/AI\s*Ekspert|E'rob va Sarf tahlili|Namuna javob|Namuna insho|Tayyor kirish-xulosa|Audio matnini|Transcript|^Tekshirish\s*\(/i.test(txt)) {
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

    // Faqat kitob/dars almashtirish selectlarini bloklaymiz, test savollarining selectlari ochiq qoladi
    secEl.querySelectorAll("select").forEach(sel => {
      if (sel.id === "bookSelect" || sel.id === "lessonSelect") {
        sel.disabled = true;
      } else {
        sel.disabled = false;
      }
    });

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
    bottomWrap.style.display = "block";
    bottomWrap.innerHTML = `
      <button type="button" id="bottomFinishExamBtn" class="custom-exam-btn"
        style="width:100%;max-width:440px;padding:15px 24px;border:none;border-radius:16px;background:linear-gradient(135deg,#0f766e,#16a34a);color:#fff;font-size:17px;font-weight:900;letter-spacing:0.5px;cursor:pointer;box-shadow:0 8px 22px rgba(15,118,110,0.32);">
        ✅ Testni yakunlash
      </button>
    `;

    document.getElementById("bottomFinishExamBtn").onclick = () => {
      const details = analyzeSectionIncompleteDetails(att.secId, att);
      if (details.totalMissing > 0) {
        showExamExitWarningModal(details, false);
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

    const sess = getSession();
    if (!sess || sess.isAdmin) {
      localStorage.removeItem(ACTIVE_ATTEMPT_KEY);
      if (sess && sess.isAdmin) openAdminWorkspace();
      return;
    }

    const att = getAttempt();
    if (!att) return;

    applyRoleState(sess);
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

    const secEl = document.getElementById(att.secId);
    if (secEl) {
      secEl.addEventListener("change", saveFormAnswersToAttempt);
      secEl.addEventListener("input", saveFormAnswersToAttempt);

      sectionObserver = new MutationObserver(() => {
        const curSess = getSession();
        if (curSess && curSess.isAdmin) return;
        const curAtt = getAttempt();
        if (curAtt) customizeActiveSectionDOM(curAtt, curSess);
      });
      sectionObserver.observe(secEl, { childList: true, subtree: true });

      setTimeout(() => {
        const curSess = getSession();
        if (curSess && curSess.isAdmin) return;
        restoreFormAnswersFromAttempt();
        customizeActiveSectionDOM(att, curSess);
      }, 300);
      setTimeout(() => {
        const curSess = getSession();
        if (curSess && curSess.isAdmin) return;
        customizeActiveSectionDOM(att, curSess);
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
    bar.style.display = "flex";

    const dispSys = getSystemDisplayName(att.system) + (att.system === "Darajaviy" ? " (" + att.darajaLevel + ")" : "");
    const upperSectionTitle = String(att.title || "").toUpperCase();
    const arTitle = att.arTitle || "";
    const testBadge = att.selectedTest ? ` • ${att.selectedTest}` : "";
    const initSec = Math.max(0, Number(att.remainingSec) || 0);
    const initTimeStr = `${String(Math.floor(initSec / 60)).padStart(2, "0")}:${String(initSec % 60).padStart(2, "0")}`;

    bar.innerHTML = `
      <div style="width:100%;text-align:center;padding-bottom:6px;border-bottom:1px solid rgba(255,255,255,0.15);">
        <div style="font-size:20px;font-weight:900;color:#ffffff;line-height:1.25;letter-spacing:0.6px;text-transform:uppercase;">${upperSectionTitle}${testBadge}</div>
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
          <button type="button" id="openStuSettingsBtn" title="Shrift sozlamasi"
            style="background:rgba(255,255,255,0.14);border:1.5px solid rgba(255,255,255,0.28);color:#fff;width:32px;height:32px;border-radius:9px;font-size:15px;cursor:pointer;display:flex;align-items:center;justify-content:center;flex-shrink:0;padding:0;">
            ⚙️
          </button>
        </div>
      </div>
    `;

    document.getElementById("openStuSettingsBtn").onclick = openStudentSettingsModal;

    timerInterval = setInterval(() => {
      const curSess = getSession();
      if (curSess && curSess.isAdmin) {
        clearInterval(timerInterval);
        localStorage.removeItem(ACTIVE_ATTEMPT_KEY);
        return;
      }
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
        const details = analyzeSectionIncompleteDetails(cur.secId, cur);
        showExamExitWarningModal(details, true);
      }
    }, 1000);
  }

  async function completeCurrentAttempt(isEarlyOrTimeout) {
    const sess = getSession();
    if (!sess || sess.isAdmin) {
      localStorage.removeItem(ACTIVE_ATTEMPT_KEY);
      return;
    }
    const att = getAttempt();
    if (!att) return;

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

    await new Promise(r => setTimeout(r, 380));
    const score = extractCurrentSectionScore(att.secId, att.system);
    const answersDetail = collectStudentSectionAnswers(att, sess.login);
    if (answersDetail) {
      saveArchivedStudentAnswer(sess.login, att.system, att.sectionKey, answersDetail);
    }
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
        level: att.darajaLevel || "A1",
        answersDetail: answersDetail
      });
      if (res && res.ok && res.systems) {
        sess.systems = res.systems;
        if (res.allStudents) sess.allStudents = res.allStudents;
        setSession(sess);
      }
    } catch (e) {}

    setAttempt(null);
    if (bar) bar.remove();
    const bottomWrap = document.getElementById("examBottomFinishWrap");
    if (bottomWrap) bottomWrap.remove();

    const st = sess.systems[att.system] || { completed: [], total: 0 };
    const requiredSecs = SYSTEM_SECTIONS[att.system] || [];
    const allCompleted = requiredSecs.every(s => (st.completed || []).includes(s.key));

    if (allCompleted) {
      showGrandFinalModal(att.system, st);
    } else {
      openExamHub(att.system, att.darajaLevel, true, null);
    }
  }

  function showGrandFinalModal(sysName, st) {
    const sess = getSession();
    if (sess && sess.isAdmin) return;
    let modal = document.getElementById("grandFinalResultModal");
    if (!modal) {
      modal = document.createElement("div");
      modal.id = "grandFinalResultModal";
      modal.style.cssText =
        "position:fixed;inset:0;background:rgba(15,23,42,.92);backdrop-filter:blur(6px);display:flex;align-items:center;justify-content:center;padding:16px;z-index:9998;";
      document.body.appendChild(modal);
    }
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

    if (sess.isAdmin) {
      localStorage.removeItem(ACTIVE_ATTEMPT_KEY);
      openAdminWorkspace();
      return;
    }

    applyRoleState(sess);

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
              <div style="font-size:12px;opacity:0.9;font-weight:500;">🎓 Imtihon topshiruvchi</div>
              <div style="font-size:20px;font-weight:900;letter-spacing:0.8px;margin-top:2px;">${upperName}</div>
            </div>
            <button type="button" id="hubLogoutBtn" style="background:rgba(255,255,255,0.2);color:#fff;border:none;padding:8px 14px;border-radius:10px;font-weight:700;cursor:pointer;">Chiqish</button>
          </div>

          <h3 style="margin:0 0 12px;font-size:16px;color:#334155;">Imtihon tizimini tanlang:</h3>
          <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:14px;margin-bottom:22px;">
            ${systemsList.map(item => `
              <div style="display:flex;flex-direction:column;gap:8px;">
                ${buildSystemLevelRibbon(item.key, (sess.systems && sess.systems[item.key]) || {})}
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
          openExamHub(sys, null, false, null);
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
      return;
    }

    const pickedMap = getPickedTestMap();
    const pickedEntry = pickedMap[`${normalizeName(sess.login)}__${activeSys}`] || null;
    const chosenTest = (pickedEntry && pickedEntry.name) || "";
    const isTestLocked = Boolean(pickedEntry && pickedEntry.locked && chosenTest);
    const hasChosenTest = Boolean(chosenTest);
    const testBlocks = getAvailableTestBlocks(activeSys, darajaLvl);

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
      if (!chosenTest) {
        openExamHub(activeSys, darajaLvl, true, null);
        return;
      }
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
              ${getSystemDisplayName(activeSys)} • ${chosenTest} • ⏱️ Ajratilgan vaqt: ${mins} daqiqa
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
        setPickedTest(sess.login, activeSys, chosenTest, true);
        if (activeSys === "Darajaviy") {
          localStorage.setItem(getDarajaLockKey(sess.login), darajaLvl);
          localStorage.setItem("arab_daraja_lvl", darajaLvl);
        }
        setAttempt({
          system: activeSys,
          darajaLevel: darajaLvl,
          selectedTest: chosenTest,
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

    const st = (sess.systems && sess.systems[activeSys]) || { completed: [], total: 0, level: "A1" };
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

        <div style="background:#fff;border-radius:16px;padding:14px;border:2px solid ${hasChosenTest ? "#0f766e" : "#f59e0b"};margin-bottom:16px;box-sizing:border-box;">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:8px;">
            <span style="font-size:14.5px;font-weight:900;color:#0f172a;">📝 Test blokini tanlang:</span>
            <span style="font-size:12px;font-weight:800;padding:3px 10px;border-radius:20px;background:${isTestLocked ? "#fef3c7" : (hasChosenTest ? "#dcfce7" : "#fffbeb")};color:${isTestLocked ? "#92400e" : (hasChosenTest ? "#166534" : "#b45309")};">
              ${isTestLocked ? "🔒 Tanlangan test qulflangan" : (hasChosenTest ? "✅ Test tanlandi" : "⚠️ Avval testni tanlang")}
            </span>
          </div>

          <select id="hubTestSelect" ${isTestLocked ? "disabled" : ""}
            style="width:100%;padding:11px 12px;border:1.5px solid #cbd5e1;border-radius:11px;font-size:14.5px;font-weight:800;color:#0f172a;background:${isTestLocked ? "#f1f5f9" : "#fff"};box-sizing:border-box;">
            <option value="">— Testni tanlang —</option>
            ${testBlocks.map(t => `<option value="${t}" ${chosenTest === t ? "selected" : ""}>${t}</option>`).join("")}
          </select>

          ${!hasChosenTest
            ? `<div style="margin-top:8px;font-size:12.5px;font-weight:700;color:#b45309;">Pastdagi bo‘limlar ishlashi uchun avval bitta test blokini tanlang. Tanlagach boshqa testga o‘tib bo‘lmaydi.</div>`
            : `<div style="margin-top:8px;font-size:12.5px;font-weight:700;color:#0f766e;">Tanlangan test: <b>${chosenTest}</b> — shu test bo‘yicha bo‘limlarni yakunlang.</div>`
          }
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
            const disabledSec = isDone || !hasChosenTest;
            return `
              <button type="button" class="hub-sec-btn" data-key="${sec.key}" ${disabledSec ? "disabled" : ""}
                style="width:100%;box-sizing:border-box;background:${isDone ? "#f8fafc" : "#fff"};border:2px solid ${isDone ? "#86efac" : "#cbd5e1"};border-radius:16px;padding:15px 16px;display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:10px;cursor:${disabledSec ? "not-allowed" : "pointer"};opacity:${disabledSec ? "0.48" : "1"};box-shadow:0 2px 8px rgba(0,0,0,0.03);text-align:left;">
                <div style="flex:1 1 200px;min-width:0;">
                  <div style="font-size:17.5px;font-weight:900;color:#0f172a;line-height:1.35;">${sec.icon} ${sec.title}</div>
                  <div style="font-size:13.5px;font-weight:600;color:#475569;margin-top:4px;">⏱️ Vaqt: ${mins} daqiqa • Maksimal: ${maxSec} ball</div>
                </div>
                <div style="flex-shrink:0;">
                  ${isDone
                    ? `<span style="display:inline-block;background:#dcfce7;color:#166534;padding:7px 12px;border-radius:10px;font-weight:900;font-size:13.5px;">✅ Topshirildi (${secScore}/${maxSec})</span>`
                    : `<span style="display:inline-block;background:${hasChosenTest ? "#0f766e" : "#94a3b8"};color:#fff;padding:9px 16px;border-radius:10px;font-weight:900;font-size:14px;">Boshlash →</span>`
                  }
                </div>
              </button>
            `;
          }).join("")}
        </div>
      </div>
    `;

    document.getElementById("backToSystemsBtn").onclick = () => openExamHub(null);

    const hubTestSel = document.getElementById("hubTestSelect");
    if (hubTestSel && !isTestLocked) {
      hubTestSel.onchange = () => {
        const val = hubTestSel.value;
        if (val) {
          setPickedTest(sess.login, activeSys, val, true);
          openExamHub(activeSys, darajaLvl, true, null);
        }
      };
    }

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
        if (!secObj || !chosenTest) return;

        setPickedTest(sess.login, activeSys, chosenTest, true);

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
          selectedTest: chosenTest,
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

  function openAdminPanel(initialTab) {
    const sess = getSession();
    if (!sess || !sess.isAdmin) return;
    const cfg = sess.settings || {};
    const studentsBySys = sess.allStudents || {};

    let modal = document.getElementById("adminControlModal");
    if (!modal) {
      modal = document.createElement("div");
      modal.id = "adminControlModal";
      modal.style.cssText =
        "position:fixed;inset:0;background:rgba(15,23,42,.88);overflow-y:auto;padding:12px;z-index:10010;box-sizing:border-box;";
      document.body.appendChild(modal);
    }

    function getAllStudentLogins() {
      return Array.from(new Set(
        ["Milliy CEFR", "Attanal", "Darajaviy"].flatMap(s => (studentsBySys[s] || []).map(x => x.login))
      ));
    }

    let activePanelTab = initialTab || "retake";
    let retakeSys = "Milliy CEFR";
    let retakeStudent = getAllStudentLogins()[0] || "";
    let resTableSys = "Milliy CEFR";

    function getStudentObj(sysKey, login) {
      const list = studentsBySys[sysKey] || [];
      return list.find(x => normalizeName(x.login) === normalizeName(login)) || {
        login,
        oqish: 0,
        tinglash: 0,
        gapirish: 0,
        yozish: 0,
        grammatika: 0,
        total: 0,
        completed: []
      };
    }

    function renderPanel() {
      const allLogins = getAllStudentLogins();
      if (allLogins.length && !allLogins.includes(retakeStudent)) {
        retakeStudent = allLogins[0];
      }

      const tabStyle = (t) => activePanelTab === t
        ? "background:#0f766e;color:#fff;border:1.5px solid #0f766e;"
        : "background:#f8fafc;color:#1e293b;border:1.5px solid #cbd5e1;";

      let tabContentHtml = "";

      if (activePanelTab === "retake") {
        const stObj = getStudentObj(retakeSys, retakeStudent);
        const secs = SYSTEM_SECTIONS[retakeSys] || [];
        const maxSec = retakeSys === "Milliy CEFR" ? 75 : 100;

        tabContentHtml = `
          <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(170px,1fr));gap:10px;margin-bottom:14px;">
            <div>
              <label style="display:block;font-size:12.5px;font-weight:800;color:#475569;margin-bottom:4px;">O‘quvchini tanlang:</label>
              <select id="admRetakeStudentSel" style="width:100%;padding:9px;border:1.5px solid #cbd5e1;border-radius:10px;font-weight:700;box-sizing:border-box;">
                ${allLogins.map(l => `<option value="${l}" ${l === retakeStudent ? "selected" : ""}>${l.toUpperCase()}</option>`).join("")}
              </select>
            </div>
            <div>
              <label style="display:block;font-size:12.5px;font-weight:800;color:#475569;margin-bottom:4px;">Imtihon tizimi:</label>
              <select id="admRetakeSysSel" style="width:100%;padding:9px;border:1.5px solid #cbd5e1;border-radius:10px;font-weight:700;box-sizing:border-box;">
                <option value="Milliy CEFR" ${retakeSys === "Milliy CEFR" ? "selected" : ""}>🇺🇿 Milliy CEFR</option>
                <option value="Attanal" ${retakeSys === "Attanal" ? "selected" : ""}>🇸🇦 Attanal al-Arobiy</option>
                <option value="Darajaviy" ${retakeSys === "Darajaviy" ? "selected" : ""}>🎯 Darajaviy Imtihon</option>
              </select>
            </div>
          </div>

          <div style="display:flex;flex-direction:column;gap:9px;margin-bottom:14px;">
            ${secs.map(s => {
              const isDone = (stObj.completed || []).includes(s.key);
              const sc = stObj[s.key] || 0;
              return `
                <div style="display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:8px;padding:11px 13px;border:1.5px solid ${isDone ? "#86efac" : "#e2e8f0"};background:${isDone ? "#f0fdf4" : "#f8fafc"};border-radius:12px;">
                  <div>
                    <div style="font-size:14.5px;font-weight:900;color:#0f172a;">${s.icon} ${s.title}</div>
                    <div style="font-size:12.5px;color:#475569;margin-top:2px;">
                      ${isDone ? `✅ Topshirilgan: <b>${sc} / ${maxSec} ball</b>` : "⏳ Hali topshirilmagan (Ochiq)"}
                    </div>
                  </div>
                  <button type="button" class="adm-sec-retake-btn" data-seckey="${s.key}"
                    style="padding:8px 13px;border:none;border-radius:9px;background:${isDone ? "#dc2626" : "#0f766e"};color:#fff;font-size:12.5px;font-weight:800;cursor:pointer;">
                    🔄 Qayta imkon berish
                  </button>
                </div>
              `;
            }).join("")}
          </div>

          <button type="button" id="admRetakeAllBtn"
            style="width:100%;padding:11px;border:2px solid #dc2626;border-radius:11px;background:#fef2f2;color:#dc2626;font-size:13.5px;font-weight:900;cursor:pointer;">
            ⚠️ Ushbu tizimdagi BARCHA bo‘limlarini noldan ochish
          </button>
        `;
      }

      if (activePanelTab === "settings") {
        const backupAdmins = sess.backupAdmins || [];
        const curScale = Number(localStorage.getItem(FONT_SIZE_KEY) || 100);
        const curHarakat = isGlobalHarakatOn(sess);
        tabContentHtml = `
          <div style="display:flex;flex-wrap:wrap;gap:8px;align-items:center;justify-content:space-between;background:#eff6ff;border:1.5px solid #93c5fd;border-radius:12px;padding:12px 14px;margin-bottom:12px;">
            <div>
              <div style="font-size:14.5px;font-weight:900;color:#1e3a8a;">🔑 AI Kalitlar va Ulanishlar</div>
              <div style="font-size:12.5px;color:#1d4ed8;">Groq, Gemini, Cohere va OpenRouter API kalitlarini sozlash</div>
            </div>
            <button type="button" id="admOpenAiKeysFromSetBtn"
              style="padding:8px 14px;border:none;border-radius:9px;font-size:13px;font-weight:900;cursor:pointer;background:#0284c7;color:#fff;">
              Ochish →
            </button>
          </div>

          <div style="display:flex;flex-wrap:wrap;gap:8px;align-items:center;justify-content:space-between;background:#f8fafc;border:1.5px solid #cbd5e1;border-radius:12px;padding:12px 14px;margin-bottom:12px;">
            <div style="font-size:14px;font-weight:900;color:#0f172a;">🔤 Shrift o‘lchami: <span id="admFontScaleVal">${curScale}%</span></div>
            <div style="display:flex;gap:6px;">
              <button type="button" id="admFontMinus" style="padding:6px 12px;border:1.5px solid #cbd5e1;border-radius:8px;background:#fff;font-weight:900;cursor:pointer;">A-</button>
              <button type="button" id="admFontReset" style="padding:6px 10px;border:1.5px solid #cbd5e1;border-radius:8px;background:#fff;font-weight:800;cursor:pointer;">100%</button>
              <button type="button" id="admFontPlus" style="padding:6px 12px;border:1.5px solid #cbd5e1;border-radius:8px;background:#fff;font-weight:900;cursor:pointer;">A+</button>
            </div>
          </div>

          <div style="display:flex;flex-wrap:wrap;gap:8px;align-items:center;justify-content:space-between;background:#f0fdf4;border:1.5px solid #86efac;border-radius:12px;padding:12px 14px;margin-bottom:14px;">
            <div>
              <div style="font-size:14.5px;font-weight:900;color:#065f46;">✍️ Arabcha harakatlar (Tashkil) boshqaruvi</div>
              <div style="font-size:12.5px;color:#047857;">Barcha o‘quvchi va bo‘limlarda harakatlarni yoqish yoki o‘chirish</div>
            </div>
            <button type="button" id="admToggleHarakatBtn"
              style="padding:8px 15px;border:none;border-radius:9px;font-size:13.5px;font-weight:900;cursor:pointer;background:${curHarakat ? "#16a34a" : "#64748b"};color:#fff;">
              ${curHarakat ? "✅ Yoniq" : "⭕ O‘chiq"}
            </button>
          </div>

          <h4 style="margin:0 0 8px;color:#0f766e;">🎯 Darajaviy Imtihon vaqtlari va Audio limiti</h4>
          <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(130px,1fr));gap:9px;margin-bottom:12px;font-size:13px;">
            <label>📖 O‘qish (daq): <input type="number" id="adm_min_oqish" value="${cfg.daraja_min_oqish || 45}" style="width:100%;padding:7px;border:1px solid #cbd5e1;border-radius:8px;box-sizing:border-box;"/></label>
            <label>🎧 Tinglash (daq): <input type="number" id="adm_min_tinglash" value="${cfg.daraja_min_tinglash || 30}" style="width:100%;padding:7px;border:1px solid #cbd5e1;border-radius:8px;box-sizing:border-box;"/></label>
            <label>🎙️ Gapirish (daq): <input type="number" id="adm_min_gapirish" value="${cfg.daraja_min_gapirish || 15}" style="width:100%;padding:7px;border:1px solid #cbd5e1;border-radius:8px;box-sizing:border-box;"/></label>
            <label>✍️ Yozuv (daq): <input type="number" id="adm_min_yozish" value="${cfg.daraja_min_yozish || 40}" style="width:100%;padding:7px;border:1px solid #cbd5e1;border-radius:8px;box-sizing:border-box;"/></label>
            <label>📐 Grammatika (daq): <input type="number" id="adm_min_grammatika" value="${cfg.daraja_min_grammatika || 25}" style="width:100%;padding:7px;border:1px solid #cbd5e1;border-radius:8px;box-sizing:border-box;"/></label>
            <label>🔊 Audio soni: <input type="number" id="adm_max_audio" value="${cfg.daraja_max_audio || 2}" style="width:100%;padding:7px;border:1px solid #cbd5e1;border-radius:8px;box-sizing:border-box;"/></label>
          </div>
          <button type="button" id="saveAdminCfgBtn" style="width:100%;padding:11px;border:none;border-radius:10px;background:#0f766e;color:#fff;font-weight:900;cursor:pointer;margin-bottom:18px;">
            💾 Sozlamalarni saqlash
          </button>

          <h4 style="margin:0 0 8px;color:#0f172a;">🛡️ Zaxira Adminlar (Google Sheets «Adminlar» sahifasi)</h4>
          <p style="margin:0 0 10px;font-size:12.5px;color:#475569;">
            Google Jadvaldagi <b>«Adminlar»</b> varag‘iga yozilgan yoki shu yerdan qo‘shilgan shaxslar Admin huquqiga ega bo‘ladi:
          </p>
          <div style="display:flex;flex-wrap:wrap;gap:7px;margin-bottom:10px;">
            <input type="text" id="newBackupAdmLogin" placeholder="Ism (Login)" style="flex:1 1 120px;min-width:0;padding:9px;border:1px solid #cbd5e1;border-radius:8px;font-size:13px;box-sizing:border-box;" />
            <input type="text" id="newBackupAdmPass" placeholder="Parol (Yil)" inputmode="numeric" style="flex:1 1 100px;min-width:0;padding:9px;border:1px solid #cbd5e1;border-radius:8px;font-size:13px;box-sizing:border-box;" />
            <button type="button" id="addBackupAdmBtn" style="flex:1 1 100%;padding:9px 12px;border:none;border-radius:8px;background:#0f172a;color:#facc15;font-weight:800;cursor:pointer;">+ Admin qo‘shish</button>
          </div>
          ${backupAdmins.length ? `
            <div style="display:flex;flex-direction:column;gap:6px;">
              ${backupAdmins.map(a => `
                <div style="display:flex;justify-content:space-between;align-items:center;padding:8px 10px;background:#f8fafc;border:1px solid #e2e8f0;border-radius:8px;font-size:13px;">
                  <span>🛡️ <b>${String(a.login || "").toUpperCase()}</b></span>
                  <button type="button" class="del-backup-adm-btn" data-admlogin="${a.login}" style="border:none;background:#fee2e2;color:#dc2626;padding:4px 9px;border-radius:6px;font-weight:800;cursor:pointer;">O‘chirish</button>
                </div>
              `).join("")}
            </div>
          ` : `<div style="font-size:12.5px;color:#64748b;">Hozircha qo‘shimcha zaxira adminlar ro‘yxati bo‘sh.</div>`}
        `;
      }

      if (activePanelTab === "results") {
        const list = studentsBySys[resTableSys] || [];
        const maxTot = resTableSys === "Milliy CEFR" ? 300 : 500;
        tabContentHtml = `
          <div style="background:#f8fafc;border:1.5px solid #cbd5e1;border-radius:12px;padding:11px;margin-bottom:12px;box-sizing:border-box;">
            <div style="font-size:13px;font-weight:900;color:#0f172a;margin-bottom:7px;">➕ Yangi o‘quvchi qo‘shish:</div>
            <div style="display:flex;flex-wrap:wrap;gap:7px;">
              <input type="text" id="newStudentLoginInp" placeholder="Ism (Login)" style="flex:1 1 120px;min-width:0;padding:9px;border:1px solid #cbd5e1;border-radius:8px;font-size:13px;box-sizing:border-box;" />
              <input type="text" id="newStudentPassInp" placeholder="Parol (Yil)" inputmode="numeric" style="flex:1 1 100px;min-width:0;padding:9px;border:1px solid #cbd5e1;border-radius:8px;font-size:13px;box-sizing:border-box;" />
              <button type="button" id="addStudentBtn" style="flex:1 1 100%;padding:9px 12px;border:none;border-radius:8px;background:#0f766e;color:#fff;font-weight:800;cursor:pointer;">+ Qo‘shish</button>
            </div>
          </div>

          <div style="display:flex;gap:6px;margin-bottom:10px;">
            <button type="button" class="adm-res-sys-btn" data-rsys="Milliy CEFR" style="flex:1;padding:8px 4px;border-radius:8px;font-size:12px;font-weight:800;cursor:pointer;${resTableSys === "Milliy CEFR" ? "background:#0f766e;color:#fff;border:none;" : "background:#f1f5f9;color:#0f172a;border:1px solid #cbd5e1;"}">Milliy CEFR</button>
            <button type="button" class="adm-res-sys-btn" data-rsys="Attanal" style="flex:1;padding:8px 4px;border-radius:8px;font-size:12px;font-weight:800;cursor:pointer;${resTableSys === "Attanal" ? "background:#0f766e;color:#fff;border:none;" : "background:#f1f5f9;color:#0f172a;border:1px solid #cbd5e1;"}">Attanal</button>
            <button type="button" class="adm-res-sys-btn" data-rsys="Darajaviy" style="flex:1;padding:8px 4px;border-radius:8px;font-size:12px;font-weight:800;cursor:pointer;${resTableSys === "Darajaviy" ? "background:#0f766e;color:#fff;border:none;" : "background:#f1f5f9;color:#0f172a;border:1px solid #cbd5e1;"}">Darajaviy</button>
          </div>

          <div style="overflow-x:auto;border:1px solid #cbd5e1;border-radius:10px;max-width:100%;">
            <table style="width:100%;border-collapse:collapse;font-size:12.5px;text-align:left;">
              <thead>
                <tr style="background:#f1f5f9;color:#0f172a;border-bottom:1.5px solid #cbd5e1;">
                  <th style="padding:8px;">O‘quvchi</th>
                  <th style="padding:8px;">O‘q</th>
                  <th style="padding:8px;">Ti</th>
                  <th style="padding:8px;">Ga</th>
                  <th style="padding:8px;">Yo</th>
                  ${resTableSys !== "Milliy CEFR" ? `<th style="padding:8px;">Gr</th>` : ""}
                  <th style="padding:8px;">Jami</th>
                  <th style="padding:8px;">Daraja</th>
                  <th style="padding:8px;">Amal</th>
                </tr>
              </thead>
              <tbody>
                ${list.map(st => {
                  const earned = getEarnedLevelInfo(resTableSys, st);
                  return `
                    <tr style="border-bottom:1px solid #e2e8f0;">
                      <td style="padding:8px;font-weight:800;color:#0f172a;">${String(st.displayName || st.login || "").toUpperCase()}</td>
                      <td style="padding:8px;">${st.oqish || 0}</td>
                      <td style="padding:8px;">${st.tinglash || 0}</td>
                      <td style="padding:8px;">${st.gapirish || 0}</td>
                      <td style="padding:8px;">${st.yozish || 0}</td>
                      ${resTableSys !== "Milliy CEFR" ? `<td style="padding:8px;">${st.grammatika || 0}</td>` : ""}
                      <td style="padding:8px;font-weight:900;color:#0f766e;">${st.total || 0}/${maxTot}</td>
                      <td style="padding:8px;font-weight:800;">${earned.label}</td>
                      <td style="padding:8px;">
                        <button type="button" class="del-student-row-btn" data-stulogin="${st.login}"
                          style="border:none;background:#fee2e2;color:#dc2626;padding:4px 9px;border-radius:6px;font-weight:800;cursor:pointer;">O‘chirish</button>
                      </td>
                    </tr>
                  `;
                }).join("")}
              </tbody>
            </table>
          </div>
        `;
      }

      modal.style.display = "block";
      modal.innerHTML = `
        <div style="max-width:740px;width:100%;margin:0 auto;background:#fff;border-radius:18px;padding:16px;box-sizing:border-box;overflow:hidden;">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:12px;">
            <h2 style="margin:0;font-size:18px;font-weight:900;color:#0f172a;">⚙️ Admin Boshqaruv Paneli</h2>
            <button type="button" id="closeAdminBtn" style="border:none;background:#f1f5f9;padding:6px 12px;border-radius:8px;font-weight:800;cursor:pointer;">✕</button>
          </div>

          <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:6px;margin-bottom:14px;">
            <button type="button" class="adm-main-tab" data-mtab="retake" style="padding:9px 4px;border-radius:10px;font-size:12px;font-weight:800;cursor:pointer;${tabStyle("retake")}">🔄 Qayta imkon</button>
            <button type="button" class="adm-main-tab" data-mtab="settings" style="padding:9px 4px;border-radius:10px;font-size:12px;font-weight:800;cursor:pointer;${tabStyle("settings")}">⚙️ Sozlamalar</button>
            <button type="button" class="adm-main-tab" data-mtab="results" style="padding:9px 4px;border-radius:10px;font-size:12px;font-weight:800;cursor:pointer;${tabStyle("results")}">📊 Natijalar</button>
          </div>

          ${tabContentHtml}
        </div>
      `;

      document.getElementById("closeAdminBtn").onclick = () => { modal.style.display = "none"; };
      modal.querySelectorAll(".adm-main-tab").forEach(b => {
        b.onclick = () => { activePanelTab = b.dataset.mtab; renderPanel(); };
      });

      const rStuSel = document.getElementById("admRetakeStudentSel");
      if (rStuSel) rStuSel.onchange = () => { retakeStudent = rStuSel.value; renderPanel(); };
      const rSysSel = document.getElementById("admRetakeSysSel");
      if (rSysSel) rSysSel.onchange = () => { retakeSys = rSysSel.value; renderPanel(); };

      modal.querySelectorAll(".adm-sec-retake-btn").forEach(btn => {
        btn.onclick = async () => {
          const secKey = btn.dataset.seckey;
          btn.disabled = true;
          btn.textContent = "Ochilmoqda...";
          const res = await apiCall({
            action: "reset_section",
            login: sess.login,
            password: sess.password,
            targetLogin: retakeStudent,
            targetSystem: retakeSys,
            targetSection: secKey
          });
          if (res && res.ok) {
            sess.allStudents = res.allStudents;
            Object.assign(studentsBySys, res.allStudents);
            clearPickedTest(retakeStudent, retakeSys);
            setSession(sess);
            alert(`✅ ${retakeStudent.toUpperCase()} uchun tanlangan bo‘lim va test qulfi ochildi!`);
            renderPanel();
          } else {
            btn.disabled = false;
            btn.textContent = "🔄 Qayta imkon berish";
          }
        };
      });

      const retakeAllBtn = document.getElementById("admRetakeAllBtn");
      if (retakeAllBtn) {
        retakeAllBtn.onclick = async () => {
          retakeAllBtn.disabled = true;
          retakeAllBtn.textContent = "Bajarilmoqda...";
          const res = await apiCall({
            action: "reset_section",
            login: sess.login,
            password: sess.password,
            targetLogin: retakeStudent,
            targetSystem: retakeSys,
            targetSection: "all"
          });
          if (res && res.ok) {
            sess.allStudents = res.allStudents;
            Object.assign(studentsBySys, res.allStudents);
            if (retakeSys === "Darajaviy") {
              localStorage.removeItem(getDarajaLockKey(retakeStudent));
            }
            clearPickedTest(retakeStudent, retakeSys);
            setSession(sess);
            alert(`✅ ${retakeStudent.toUpperCase()} uchun barcha bo‘limlar va test bloki qayta ochildi!`);
            renderPanel();
          }
        };
      }

      const aiKeysBtn = document.getElementById("admOpenAiKeysFromSetBtn");
      if (aiKeysBtn) {
        aiKeysBtn.onclick = () => {
          modal.style.display = "none";
          openAdminWorkspace("sozlamalar");
        };
      }

      const fVal = document.getElementById("admFontScaleVal");
      const fMin = document.getElementById("admFontMinus");
      const fRes = document.getElementById("admFontReset");
      const fPls = document.getElementById("admFontPlus");
      if (fMin) fMin.onclick = () => {
        const next = Math.max(85, Number(localStorage.getItem(FONT_SIZE_KEY) || 100) - 10);
        applyExamFontScale(next);
        if (fVal) fVal.textContent = next + "%";
      };
      if (fRes) fRes.onclick = () => {
        applyExamFontScale(100);
        if (fVal) fVal.textContent = "100%";
      };
      if (fPls) fPls.onclick = () => {
        const next = Math.min(135, Number(localStorage.getItem(FONT_SIZE_KEY) || 100) + 10);
        applyExamFontScale(next);
        if (fVal) fVal.textContent = next + "%";
      };

      const harBtn = document.getElementById("admToggleHarakatBtn");
      if (harBtn) {
        harBtn.onclick = () => {
          const nextVal = isGlobalHarakatOn(sess) ? "0" : "1";
          localStorage.setItem(HARAKAT_ADMIN_KEY, nextVal);
          sess.settings = sess.settings || {};
          sess.settings.default_harakat = nextVal;
          setSession(sess);

          const isOn = nextVal === "1";
          harBtn.style.background = isOn ? "#16a34a" : "#64748b";
          harBtn.textContent = isOn ? "✅ Yoniq" : "⭕ O‘chiq";

          setTimeout(() => syncModuleHarakatToGlobal(sess), 10);
          apiCall({
            action: "save_settings",
            login: sess.login,
            password: sess.password,
            settings: sess.settings
          }).catch(() => {});
        };
      }

      const saveCfgBtn = document.getElementById("saveAdminCfgBtn");
      if (saveCfgBtn) {
        saveCfgBtn.onclick = async () => {
          saveCfgBtn.textContent = "Saqlanmoqda...";
          const nextSettings = Object.assign({}, sess.settings || {}, {
            daraja_min_oqish: Number(document.getElementById("adm_min_oqish").value),
            daraja_min_tinglash: Number(document.getElementById("adm_min_tinglash").value),
            daraja_min_gapirish: Number(document.getElementById("adm_min_gapirish").value),
            daraja_min_yozish: Number(document.getElementById("adm_min_yozish").value),
            daraja_min_grammatika: Number(document.getElementById("adm_min_grammatika").value),
            daraja_max_audio: Number(document.getElementById("adm_max_audio").value),
            default_harakat: isGlobalHarakatOn(sess) ? "1" : "0"
          });
          const res = await apiCall({
            action: "save_settings",
            login: sess.login,
            password: sess.password,
            settings: nextSettings
          });
          if (res && res.ok) {
            sess.settings = res.settings;
            setSession(sess);
            alert("✅ Barcha sozlamalar saqlandi!");
          }
          saveCfgBtn.textContent = "💾 Sozlamalarni saqlash";
        };
      }

      const addAdmBtn = document.getElementById("addBackupAdmBtn");
      if (addAdmBtn) {
        addAdmBtn.onclick = async () => {
          const l = normalizeName(document.getElementById("newBackupAdmLogin").value);
          const p = document.getElementById("newBackupAdmPass").value.replace(/\D/g, "").trim();
          if (!l || !p) {
            alert("Zaxira admin ismi va parolini kiriting.");
            return;
          }
          addAdmBtn.disabled = true;
          try {
            const res = await apiCall({
              action: "add_backup_admin",
              login: sess.login,
              password: sess.password,
              adminLogin: l,
              adminPassword: p
            });
            if (res && res.ok) {
              sess.backupAdmins = res.backupAdmins || [];
              setSession(sess);
              alert("✅ Zaxira admin «Adminlar» sahifasiga qo‘shildi!");
              renderPanel();
            } else {
              alert((res && res.error) || "Google Sheets Code.gs yangilanishi kerak.");
              addAdmBtn.disabled = false;
            }
          } catch (err) {
            alert("Ulanish xatosi: " + err.message);
            addAdmBtn.disabled = false;
          }
        };
      }

      modal.querySelectorAll(".del-backup-adm-btn").forEach(b => {
        b.onclick = async () => {
          const targetAdm = b.dataset.admlogin;
          b.disabled = true;
          try {
            const res = await apiCall({
              action: "remove_backup_admin",
              login: sess.login,
              password: sess.password,
              adminLogin: targetAdm
            });
            if (res && res.ok) {
              sess.backupAdmins = res.backupAdmins || [];
              setSession(sess);
              renderPanel();
            } else {
              b.disabled = false;
            }
          } catch (err) {
            b.disabled = false;
          }
        };
      });

      modal.querySelectorAll(".adm-res-sys-btn").forEach(b => {
        b.onclick = () => { resTableSys = b.dataset.rsys; renderPanel(); };
      });

      const addStuBtn = document.getElementById("addStudentBtn");
      if (addStuBtn) {
        addStuBtn.onclick = async () => {
          const l = (document.getElementById("newStudentLoginInp").value || "").trim();
          const p = (document.getElementById("newStudentPassInp").value || "").replace(/\D/g, "").trim();
          if (!l || !p) {
            alert("O‘quvchi ismi va parolini kiriting.");
            return;
          }
          addStuBtn.disabled = true;
          addStuBtn.textContent = "⏳ Qo‘shilmoqda...";
          try {
            const res = await apiCall({
              action: "add_student",
              login: sess.login,
              password: sess.password,
              studentLogin: l,
              studentPassword: p
            });
            if (res && res.ok) {
              sess.allStudents = res.allStudents || {};
              Object.assign(studentsBySys, sess.allStudents);
              setSession(sess);
              alert(`✅ ${l.toUpperCase()} ro‘yxatga qo‘shildi!`);
              renderPanel();
            } else {
              alert((res && res.error) || "Xatolik: Google Apps Script (Code.gs) ni New version qilib Deploy qiling.");
              addStuBtn.disabled = false;
              addStuBtn.textContent = "+ Qo‘shish";
            }
          } catch (err) {
            alert("Ulanish xatosi: " + err.message);
            addStuBtn.disabled = false;
            addStuBtn.textContent = "+ Qo‘shish";
          }
        };
      }

      modal.querySelectorAll(".del-student-row-btn").forEach(b => {
        b.onclick = async () => {
          const targetStu = b.dataset.stulogin;
          if (!nativeConfirm(`${targetStu.toUpperCase()} ismli o‘quvchini barcha jadvallardan o‘chirmoqchimisiz?`)) return;
          b.disabled = true;
          b.textContent = "...";
          try {
            const res = await apiCall({
              action: "remove_student",
              login: sess.login,
              password: sess.password,
              studentLogin: targetStu
            });
            if (res && res.ok) {
              sess.allStudents = res.allStudents || {};
              Object.assign(studentsBySys, sess.allStudents);
              setSession(sess);
              renderPanel();
            } else {
              alert((res && res.error) || "O‘chirishda xatolik: Code.gs ni New version qilib Deploy qiling.");
              b.disabled = false;
              b.textContent = "O‘chirish";
            }
          } catch (err) {
            alert("Ulanish xatosi: " + err.message);
            b.disabled = false;
            b.textContent = "O‘chirish";
          }
        };
      });
    }

    renderPanel();
  }

  function showLoginGate(initialErr) {
    setSession(null);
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
          <p style="margin:0;font-size:13px;color:#64748b;">Faqat ro‘yxatga kiritilgan foydalanuvchilar kira oladi</p>
        </div>

        <label style="display:block;font-size:13px;font-weight:600;color:#334155;margin-bottom:4px;">Login:</label>
        <input type="text" id="loginUserField" placeholder="Ismingizni kiriting" autocomplete="off"
          style="width:100%;padding:10px 12px;border:1.5px solid #cbd5e1;border-radius:10px;font-size:14px;margin-bottom:12px;box-sizing:border-box;" />

        <label style="display:block;font-size:13px;font-weight:600;color:#334155;margin-bottom:4px;">Parol:</label>
        <input type="password" id="loginPassField" placeholder="Parolni kiriting" inputmode="numeric"
          style="width:100%;padding:10px 12px;border:1.5px solid #cbd5e1;border-radius:10px;font-size:14px;margin-bottom:14px;box-sizing:border-box;" />

        <div id="loginGateError" style="display:${initialErr ? "block" : "none"};background:#fef2f2;color:#dc2626;border:1px solid #fecaca;padding:9px 11px;border-radius:8px;font-size:13px;margin-bottom:12px;">
          ${initialErr || ""}
        </div>

        <button type="button" id="loginSubmitBtn"
          style="width:100%;padding:11px;border:none;border-radius:10px;background:#0f766e;color:#fff;font-size:15px;font-weight:800;cursor:pointer;">
          Tizimga kirish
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
        errBox.textContent = "Ismingiz va parolingizni kiriting.";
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
        localStorage.removeItem(ACTIVE_ATTEMPT_KEY);
        const nextSess = {
          login,
          password,
          isAdmin: !!res.isAdmin,
          settings: res.settings || {},
          systems: res.systems || {},
          allStudents: res.allStudents || {},
          backupAdmins: res.backupAdmins || []
        };
        setSession(nextSess);
        if (nextSess.isAdmin) applyCloudAiKeys(nextSess.settings);
        gate.style.display = "none";

        if (nextSess.isAdmin) {
          openAdminWorkspace("tarjima");
        } else {
          openExamHub();
        }
      } catch (err) {
        errBox.textContent = "Ulanish xatosi: " + err.message;
        errBox.style.display = "block";
      } finally {
        btn.disabled = false;
        btn.textContent = "Tizimga kirish";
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
    if (backAi) backAi.onclick = () => openAdminWorkspace("tarjima");

    const studioPanelBtn = document.getElementById("studioOpenAdminPanelBtn");
    if (studioPanelBtn) studioPanelBtn.onclick = () => openAdminPanel("retake");

    const studioInspectBtn = document.getElementById("studioInspectStudentBtn");
    if (studioInspectBtn) studioInspectBtn.onclick = openStudentInspectByCredentialsModal;

    const studioLogoutBtn = document.getElementById("studioLogoutBtn");
    if (studioLogoutBtn) {
      studioLogoutBtn.onclick = () => {
        localStorage.removeItem("arab_daraja_lvl");
        setSession(null);
        showLoginGate();
      };
    }

    const sess = getSession();
    const activeAttempt = getAttempt();

    if (sess && sess.login && sess.password) {
      if (sess.isAdmin && sess.settings) applyCloudAiKeys(sess.settings);
      applyRoleState(sess);

      if (sess.isAdmin) {
        localStorage.removeItem(ACTIVE_ATTEMPT_KEY);
        openAdminWorkspace();
      } else if (activeAttempt) {
        startAttemptRunner();
      } else {
        openExamHub();
      }

      try {
        const check = await apiCall({ action: "login", login: sess.login, password: sess.password });
        if (!check || !check.ok) {
          setSession(null);
          showLoginGate((check && check.error) || "Kirish huquqingiz bekor qilingan.");
        } else {
          const isAdmNow = !!check.isAdmin;
          const updatedSess = {
            login: sess.login,
            password: sess.password,
            isAdmin: isAdmNow,
            settings: check.settings || {},
            systems: check.systems || {},
            allStudents: check.allStudents || {},
            backupAdmins: check.backupAdmins || []
          };
          setSession(updatedSess);
          if (isAdmNow) {
            applyCloudAiKeys(updatedSess.settings);
            localStorage.removeItem(ACTIVE_ATTEMPT_KEY);
            openAdminWorkspace();
          } else if (!getAttempt()) {
            openExamHub();
          }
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
