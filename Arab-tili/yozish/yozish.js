(function () {
  const STRATEGIES = {
    cefr: {
      name: "Milliy CEFR strategiyasi",
      examDurationMinutes: 45,
      maxScore: 75,
      wordLimits: { part1Min: 80, part1Max: 100, part2Min: 150, part2Max: 200 },
      part1Label: "1-qism: Xat yozish",
      part2Label: "2-qism: Esse yozish"
    },
    attanal: {
      name: "Attanal al-Arobiy strategiyasi",
      examDurationMinutes: 45,
      maxScore: 100,
      wordLimits: { part1Min: 80, part1Max: 110, part2Min: 160, part2Max: 220 },
      part1Label: '1-qism: Rasmiy murojaat <span dir="rtl" lang="ar">(الْمُخَاطَبَةُ الرَّسْمِيَّةُ)</span>',
      part2Label: '2-qism: Fikriy maqola <span dir="rtl" lang="ar">(التَّعْبِيرُ الْإِنْشَائِيُّ)</span>'
    },
    darajaviy: {
      name: "Darajaviy test",
      examDurationMinutes: 40,
      maxScore: 100,
      wordLimits: { part1Min: 40, part1Max: 80, part2Min: 60, part2Max: 120 },
      part1Label: "1-qism: Qisqa xat",
      part2Label: "2-qism: Qisqa insho"
    }
  };

  const CONFIG = {
    defaultFontSizeRem: 1.24,
    showTashkilByDefault: true,
    labels: {
      tashkilOn: "Harakatlar: Yoniq",
      tashkilOff: "Harakatlar: O‘chiq",
      showPhrasesBtn: "💡 Tayyor kirish-xulosa iboralari"
    },
    usefulPhrases: {
      part1: [
        "السَّلَامُ عَلَيْكُمْ وَ رَحْمَةُ اللَّهِ وَ بَرَكَاتُهُ،",
        "تَحِيَّةً طَيِّبَةً وَ بَعْدُ،",
        "أَتَمَنَّى أَنْ تَكُونَ بِخَيْرٍ وَ عَافِيَةٍ.",
        "أَكْتُبُ إِلَيْكَ هَذِهِ الرِّسَالَةَ لِأُخْبِرَكَ بِأَنَّ...",
        "فِي الْخِتَامِ، أَنْتَظِرُ رَدَّكَ بِفَارِغِ الصَّبْرِ.",
        "وَ تَفَضَّلُوا بِقَبُولِ فَائِقِ الِاحْتِرَامِ وَ التَّقْدِيرِ."
      ],
      part2: [
        "مِمَّا لَا شَكَّ فِيهِ أَنَّ هَذَا الْمَوْضُوعَ ذُو أَهَمِّيَّةٍ كَبِيرَةٍ فِي حَيَاتِنَا.",
        "مِنْ نَاحِيَةٍ أُولَى، يَرَى الْبَعْضُ أَنَّ...",
        "مِنْ نَاحِيَةٍ أُخْرَى، يَعْتَقِدُ آخَرُونَ أَنَّ...",
        "عَلَاوَةً عَلَى ذَلِكَ،",
        "لَا سِيَّمَا أَنَّ...",
        "وَ صَفْوَةُ الْقَوْلِ، أَرَى أَنَّ..."
      ]
    }
  };

  function stripTashkil(text) {
    return (text || "").replace(/[\u064B-\u065F\u0670]/g, "");
  }

  function formatText(text, showTashkil) {
    return showTashkil ? (text || "") : stripTashkil(text || "");
  }

  function findWritingData(sysMode, bookName, lessonName) {
    const root = window.YOZISH_LESSONS || {};
    const tBook = (bookName || "").trim().toLowerCase();
    const tLesson = (lessonName || "").trim().toLowerCase();

    const pools = [root[sysMode], root.cefr, root.attanal, root.darajaviy, root];
    for (let i = 0; i < pools.length; i++) {
      const pool = pools[i];
      if (!pool || typeof pool !== "object") continue;
      const bKey = Object.keys(pool).find(k => k.trim().toLowerCase() === tBook);
      if (bKey && pool[bKey] && typeof pool[bKey] === "object") {
        const lessons = pool[bKey];
        const lKey = Object.keys(lessons).find(k => k.trim().toLowerCase() === tLesson);
        if (lKey && lessons[lKey] && lessons[lKey].part1) return lessons[lKey];
      }
    }
    return null;
  }

  window.renderYozish = function (containerEl, bookName, lessonName, opts) {
    const sysMode = (opts && opts.system === "attanal")
      ? "attanal"
      : (opts && opts.system === "darajaviy" ? "darajaviy" : "cefr");
    const strategy = STRATEGIES[sysMode];
    const strategyLabel = (sysMode === "darajaviy" && opts && opts.level)
      ? `${strategy.name} (${opts.level})`
      : strategy.name;
    const exam = findWritingData(sysMode, bookName, lessonName);

    if (!exam) {
      containerEl.innerHTML = `<div class="y-card"><b>${bookName}</b> — <b>${lessonName}</b> uchun <b>${strategyLabel}</b> yozish topshiriqlari hali qo‘shilmagan.</div>`;
      return;
    }

    let activePart = 1;
    let showTashkil = localStorage.getItem("arab_admin_harakat_enabled") !== "0";
    let fontSize = CONFIG.defaultFontSizeRem;
    let showPhrases = false;
    let selectedPhrase = "";

    function render() {
      const limits = strategy.wordLimits;
      const partData = activePart === 1 ? exam.part1 : exam.part2;
      const minW = activePart === 1 ? limits.part1Min : limits.part2Min;
      const maxW = activePart === 1 ? limits.part1Max : limits.part2Max;
      const phrases = activePart === 1 ? CONFIG.usefulPhrases.part1 : CONFIG.usefulPhrases.part2;

      const editorCardHtml = !partData
        ? `<div class="y-card">Bu dars uchun ${activePart}-qism topshirig‘i hali qo‘shilmagan.</div>`
        : `
          <div class="y-card">
            <div class="y-instruction">${formatText(partData.instruction, showTashkil)}</div>

            <div class="y-prompt-box">
              <div class="y-prompt-situation" style="font-size:${fontSize}rem">${formatText(partData.situation, showTashkil)}</div>
              <ul class="y-prompt-bullets" style="font-size:${fontSize * 0.95}rem">
                ${(partData.bullets || []).map(b => `<li>${formatText(b, showTashkil)}</li>`).join("")}
              </ul>
            </div>

            <div class="y-helpers-row">
              <button type="button" class="y-helper-btn" id="y-toggle-phrases">${CONFIG.labels.showPhrasesBtn}</button>
            </div>

            <div class="y-helper-box ${showPhrases ? "open" : ""}">
              <div style="font-size:0.82rem;color:#475569;direction:ltr;text-align:left;margin-bottom:6px;">
                Iborani bosing:
              </div>
              ${phrases.map(ph => {
                const formattedPh = formatText(ph, showTashkil);
                const isPicked = selectedPhrase === formattedPh;
                return `<span class="y-phrase-chip" data-phrase="${ph}" style="${isPicked ? "background:#dcfce7;border-color:#16a34a;color:#166534;font-weight:700;" : ""}">${formattedPh}</span>`;
              }).join("")}
            </div>
          </div>
        `;

      containerEl.innerHTML = `
        <div class="yozish-wrap">
          <div class="y-topbar">
            <div class="y-exam-title">${formatText(exam.title, showTashkil)}</div>
            <div class="y-controls">
              <span class="sys-pill">${strategyLabel} • ${strategy.maxScore} ball</span>
              <button type="button" class="y-tool-btn ${showTashkil ? "active" : ""}" id="y-toggle-tashkil">
                ${showTashkil ? CONFIG.labels.tashkilOn : CONFIG.labels.tashkilOff}
              </button>
              <button type="button" class="y-tool-btn" id="y-font-dec">A-</button>
              <button type="button" class="y-tool-btn" id="y-font-inc">A+</button>
            </div>
          </div>

          <div class="y-part-tabs">
            <button type="button" class="y-part-tab ${activePart === 1 ? "active" : ""}" data-part="1">
              <span>${strategy.part1Label} <span dir="ltr">(${minW}–${maxW} so‘z)</span></span>
            </button>
            <button type="button" class="y-part-tab ${activePart === 2 ? "active" : ""}" data-part="2">
              <span>${strategy.part2Label} <span dir="ltr">(${limits.part2Min}–${limits.part2Max} so‘z)</span></span>
            </button>
          </div>

          ${editorCardHtml}
        </div>
      `;

      document.getElementById("y-toggle-tashkil").onclick = () => { showTashkil = !showTashkil; render(); };
      document.getElementById("y-font-dec").onclick = () => { fontSize = Math.max(0.95, Math.round((fontSize - 0.1) * 100) / 100); render(); };
      document.getElementById("y-font-inc").onclick = () => { fontSize = Math.min(1.85, Math.round((fontSize + 0.1) * 100) / 100); render(); };

      containerEl.querySelectorAll(".y-part-tab").forEach(btn => {
        btn.onclick = () => {
          activePart = Number(btn.dataset.part);
          selectedPhrase = "";
          render();
        };
      });

      const phBtn = document.getElementById("y-toggle-phrases");
      if (phBtn) phBtn.onclick = () => { showPhrases = !showPhrases; render(); };

      containerEl.querySelectorAll(".y-phrase-chip").forEach(chip => {
        chip.onclick = () => {
          selectedPhrase = formatText(chip.dataset.phrase, showTashkil);
          render();
        };
      });
    }

    render();
  };
})();
