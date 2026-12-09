(function () {
  const SHEET_API_URL = "https://script.google.com/macros/s/AKfycbzJbtRbDOOmwfRgdyf6bc1hQoHwlLrz_YBEd571Ozy5cX3Ywh6MtzV9r5mwAXAVBnld/exec";
  const CACHE_KEY = "arab_drive_audios_cache_v3";
  const SESSION_KEY = "arab_exam_session_v20";
  const ATTEMPT_KEY = "arab_active_attempt_v20";
  const PICKED_TEST_KEY = "arab_picked_test_v1";

  function normStr(s) {
    return String(s || "")
      .toLowerCase()
      .replace(/[‘’`ʻʼ´′']/g, "'")
      .replace(/[^a-z0-9\u0400-\u04ff\u0600-\u06ff]+/g, " ")
      .replace(/\s+/g, " ")
      .trim();
  }

  function normLogin(s) {
    return normStr(s).replace(/\s+/g, "_");
  }

  function findListeningSection() {
    return (
      document.getElementById("sec-tinglash") ||
      document.querySelector('[data-section="tinglash"], .tinglash-section, #tinglashBox')
    );
  }

  function getActiveTestBlockInfo(secEl) {
    let sys = "Milliy CEFR";
    let lvl = (localStorage.getItem("arab_daraja_lvl") || "").toUpperCase();
    let login = "guest";

    try {
      const sess = JSON.parse(localStorage.getItem(SESSION_KEY) || "null");
      if (sess && sess.login) login = sess.login;
      if (sess && sess.selectedSystem) sys = sess.selectedSystem;
    } catch (e) {}

    try {
      const att = JSON.parse(localStorage.getItem(ATTEMPT_KEY) || "null");
      if (att && att.system) sys = att.system;
      if (att && att.darajaLevel) lvl = String(att.darajaLevel).toUpperCase();
      if (att && att.selectedTest) {
        return { sys, lvl, testBlock: String(att.selectedTest).trim() };
      }
    } catch (e) {}

    try {
      const pickedMap = JSON.parse(localStorage.getItem(PICKED_TEST_KEY) || "{}");
      const entry = pickedMap[`${normLogin(login)}__${sys}`];
      if (entry && entry.name) {
        return { sys, lvl, testBlock: String(entry.name).trim() };
      }
    } catch (e) {}

    const hubSel = document.getElementById("hubTestSelect");
    if (hubSel && hubSel.value) {
      return { sys, lvl, testBlock: String(hubSel.value).trim() };
    }

    const lessonSel = document.getElementById("lessonSelect");
    if (lessonSel && lessonSel.value) {
      return { sys, lvl, testBlock: String(lessonSel.value).trim() };
    }

    if (secEl) {
      const h = Array.from(secEl.querySelectorAll("h1, h2, h3, h4, .test-title, .exam-title, strong"))
        .map(el => (el.innerText || "").trim())
        .find(t => t && t.length < 120 && !/eshitib tushunish|tinglash|audio|vaqt|ball|natija/i.test(t));
      if (h) return { sys, lvl, testBlock: h };
    }

    return { sys, lvl, testBlock: "" };
  }

  function matchAudioByTestBlock(audios, info) {
    if (!Array.isArray(audios) || !audios.length || !info || !info.testBlock) return null;

    const targetNorm = normStr(info.testBlock);
    const targetTokens = targetNorm.split(" ").filter(Boolean);
    const sysCode = info.sys === "Attanal" ? "attanal" : (info.sys === "Darajaviy" ? "darajaviy" : "cefr");
    const lvlNorm = normStr(info.lvl);

    let best = null;
    let bestScore = 0;

    audios.forEach(aud => {
      const fileNorm = normStr(aud.title || aud.name);
      if (!fileNorm) return;

      let score = 0;
      if (fileNorm === targetNorm) {
        score += 120;
      } else if (fileNorm.includes(targetNorm) || targetNorm.includes(fileNorm)) {
        score += 70;
      }

      targetTokens.forEach(tok => {
        if (fileNorm.includes(tok)) {
          score += tok.length >= 2 ? 18 : 8;
        }
      });

      if (fileNorm.includes(sysCode) || (sysCode === "cefr" && fileNorm.includes("milliy"))) {
        score += 8;
      }
      if (lvlNorm && fileNorm.includes(lvlNorm)) {
        score += 10;
      }

      if (score > bestScore) {
        bestScore = score;
        best = aud;
      }
    });

    return bestScore >= 12 ? best : null;
  }

  function applyMatchedAudioToUI(secEl, audios) {
    if (!secEl) return;
    const info = getActiveTestBlockInfo(secEl);
    const matched = matchAudioByTestBlock(audios, info);

    let bar = document.getElementById("driveAutoTestAudioBar");
    if (!bar) {
      bar = document.createElement("div");
      bar.id = "driveAutoTestAudioBar";
      bar.style.cssText =
        "margin:10px 0 14px;padding:12px 14px;border-radius:12px;background:#f0fdfa;border:1.5px solid #5eead4;box-sizing:border-box;";
      secEl.insertBefore(bar, secEl.firstChild);
    }

    if (!info.testBlock) {
      bar.innerHTML = `<div style="font-size:13px;font-weight:800;color:#475569;">🎧 Avval test blokini tanlang — unga mos audio avtomatik ulanadi.</div>`;
      return;
    }

    if (!matched) {
      bar.innerHTML = `
        <div style="font-size:13px;font-weight:800;color:#b45309;">
          🎧 Test bloki: <b>${info.testBlock}</b> — Google Drive’da shu nom bilan audio topilmadi.
        </div>
      `;
      return;
    }

    secEl.querySelectorAll("audio").forEach(el => {
      if (el.id === "driveAutoTestAudioPlayer") return;
      el.src = matched.url;
      el.load();
    });

    bar.innerHTML = `
      <div style="font-size:12.5px;font-weight:800;color:#0f766e;margin-bottom:6px;">
        🎧 Test bloki: <b>${info.testBlock}</b> • Audio: <b>${matched.title}</b>
      </div>
      <audio id="driveAutoTestAudioPlayer" controls preload="metadata" src="${matched.url}"
        style="width:100%;border-radius:10px;outline:none;"></audio>
    `;
  }

  async function syncDriveAudioForTestBlock(force) {
    const secEl = findListeningSection();
    if (!secEl) return;

    let audios = [];
    if (!force) {
      try {
        const cached = JSON.parse(localStorage.getItem(CACHE_KEY) || "null");
        if (cached && Array.isArray(cached.audios)) audios = cached.audios;
      } catch (e) {}
    }

    if (audios.length) {
      applyMatchedAudioToUI(secEl, audios);
    }

    try {
      const resp = await fetch(SHEET_API_URL, {
        method: "POST",
        headers: { "Content-Type": "text/plain;charset=utf-8" },
        body: JSON.stringify({
          action: "list_audios",
          login: "guest",
          password: "0000"
        })
      });
      const data = await resp.json();
      if (data && data.ok && Array.isArray(data.audios)) {
        localStorage.setItem(CACHE_KEY, JSON.stringify({ audios: data.audios, updatedAt: Date.now() }));
        applyMatchedAudioToUI(secEl, data.audios);
      }
    } catch (e) {}
  }

  const observer = new MutationObserver(() => {
    const secEl = findListeningSection();
    if (!secEl) return;
    try {
      const cached = JSON.parse(localStorage.getItem(CACHE_KEY) || "null");
      if (cached && Array.isArray(cached.audios) && cached.audios.length) {
        applyMatchedAudioToUI(secEl, cached.audios);
      }
    } catch (e) {}
  });

  function init() {
    const secEl = findListeningSection();
    if (secEl) {
      observer.observe(secEl, { childList: true, subtree: true });
    }
    syncDriveAudioForTestBlock(false);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }

  document.addEventListener("change", function (e) {
    if (e.target && (e.target.id === "hubTestSelect" || e.target.id === "lessonSelect" || e.target.id === "bookSelect")) {
      setTimeout(() => syncDriveAudioForTestBlock(false), 150);
    }
  });

  document.addEventListener("click", function (e) {
    const t = e.target && e.target.closest ? e.target.closest("button, a, .nav-item, .hub-sec-btn, #acceptSecRuleAndStartBtn") : null;
    if (t) {
      setTimeout(() => syncDriveAudioForTestBlock(false), 300);
    }
  });
})();
