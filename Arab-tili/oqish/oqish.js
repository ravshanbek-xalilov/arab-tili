(function () {
  var STRATEGIES = {
    cefr: {
      name: "Milliy CEFR strategiyasi",
      durationMinutes: 60,
      maxScore: 75,
      thresholds: [
        { minPercent: 86, level: "C1 (Yuqori daraja)" },
        { minPercent: 65, level: "B2 (Mustaqil foydalanuvchi)" },
        { minPercent: 45, level: "B1 (O‘rta daraja)" },
        { minPercent: 25, level: "A2 (Boshlang‘ichdan yuqori)" },
        { minPercent: 0, level: "A1 (Boshlang‘ich)" }
      ]
    },
    attanal: {
      name: "Attanal al-Arobiy strategiyasi",
      durationMinutes: 45,
      maxScore: 100,
      thresholds: [
        { minPercent: 85, level: "مُتَقَدِّمٌ جِدًّا (C1)" },
        { minPercent: 70, level: "مُتَقَدِّمٌ (B2)" },
        { minPercent: 55, level: "مُتَوَسِّطٌ (B1)" },
        { minPercent: 40, level: "أَسَاسِيٌّ (A2)" },
        { minPercent: 0, level: "مُبْتَدِئٌ (A1)" }
      ]
    },
    darajaviy: {
      name: "Darajaviy o‘qish testi",
      durationMinutes: 30,
      maxScore: 100,
      thresholds: [
        { minPercent: 85, level: "Daraja C2" },
        { minPercent: 72, level: "Daraja C1" },
        { minPercent: 58, level: "Daraja B2" },
        { minPercent: 44, level: "Daraja B1" },
        { minPercent: 28, level: "Daraja A2" },
        { minPercent: 0, level: "Daraja A1" }
      ]
    }
  };

  var STORAGE_PREFIX = "arab_oqish_results_v2_";
  var timerInterval = null;

  function isAdminUser() {
    try {
      var sess = JSON.parse(localStorage.getItem("arab_exam_session_v20") || "null");
      return !!(sess && sess.isAdmin);
    } catch (e) {
      return false;
    }
  }

  function getUserStorageKey() {
    try {
      var sess = JSON.parse(localStorage.getItem("arab_exam_session_v20") || "null");
      if (sess && sess.login) {
        return STORAGE_PREFIX + String(sess.login).trim().toLowerCase();
      }
    } catch (e) {}
    return STORAGE_PREFIX + "guest";
  }

  function hasActiveExamAttempt() {
    try {
      var att = JSON.parse(localStorage.getItem("arab_active_attempt_v20") || "null");
      return !!(att && att.sectionKey === "oqish");
    } catch (e) {
      return false;
    }
  }

  function stripTashkil(text) {
    return (text || "").replace(/[\u064B-\u065F\u0670]/g, "");
  }
  function fmt(text, show) {
    return show ? (text || "") : stripTashkil(text || "");
  }
  function formatTime(sec) {
    var m = Math.floor(Math.max(0, sec) / 60);
    var s = Math.max(0, sec) % 60;
    return String(m).padStart(2, "0") + ":" + String(s).padStart(2, "0");
  }
  function loadResults() {
    try { return JSON.parse(localStorage.getItem(getUserStorageKey())) || {}; } catch (e) { return {}; }
  }
  function saveResults(obj) {
    localStorage.setItem(getUserStorageKey(), JSON.stringify(obj));
  }

  function formatCorrectAnswer(q, showTashkil) {
    var ans = String(q.answer || "");
    if (q.qType === "tfni") {
      if (ans === "T") return fmt("صَحِيحٌ (To‘g‘ri)", showTashkil);
      if (ans === "F") return fmt("خَطَأٌ (Noto‘g‘ri)", showTashkil);
      if (ans === "NI") return fmt("لَا تُوجَدُ مَعْلُومَاتٌ (Ma’lumot yo‘q)", showTashkil);
    }
    var letters = ["A", "B", "C", "D", "E", "F"];
    var idx = letters.indexOf(ans);
    if (idx !== -1 && Array.isArray(q.options) && q.options[idx]) {
      return ans + ") " + fmt(q.options[idx], showTashkil);
    }
    return fmt(ans, showTashkil);
  }

  function findReadingData(sysMode, bookName, lessonName) {
    var root = window.OQISH_LESSONS || {};
    var pools = [root[sysMode], root.cefr, root.attanal, root.darajaviy, root];
    var bLow = (bookName || "").trim().toLowerCase();
    var lLow = (lessonName || "").trim().toLowerCase();
    for (var i = 0; i < pools.length; i++) {
      var p = pools[i];
      if (!p || typeof p !== "object") continue;
      var bk = Object.keys(p).find(function (k) { return k.trim().toLowerCase() === bLow; });
      if (bk && p[bk]) {
        var lk = Object.keys(p[bk]).find(function (k) { return k.trim().toLowerCase() === lLow; });
        if (lk && p[bk][lk] && p[bk][lk].parts) return p[bk][lk];
      }
    }
    return null;
  }

  window.renderOqish = function (containerEl, bookName, lessonName, opts) {
    if (timerInterval) { clearInterval(timerInterval); timerInterval = null; }
    var sysMode = (opts && opts.system) || "cefr";
    var strategy = STRATEGIES[sysMode] || STRATEGIES.cefr;
    var exam = findReadingData(sysMode, bookName, lessonName);
    var isAdmin = isAdminUser();

    if (!exam) {
      containerEl.innerHTML =
        '<div style="background:#fff;border:1px solid #e2e8f0;border-radius:14px;padding:18px;">' +
        "<b>" + bookName + "</b> — <b>" + lessonName + "</b> uchun o‘qish matnlari hali qo‘shilmagan.</div>";
      return;
    }

    var key = sysMode + "__" + bookName + "__" + lessonName;
    var allSaved = loadResults();
    var saved = allSaved[key];

    if (!isAdmin && saved && saved.submitted && hasActiveExamAttempt()) {
      delete allSaved[key];
      saveResults(allSaved);
      saved = null;
    }

    var activePart = 0;
    var showTashkil = localStorage.getItem("arab_admin_harakat_enabled") !== "0";
    var fontSize = 1.24;
    var passageOpen = true;
    var userAnswers = (saved && saved.answers) ? saved.answers : {};
    var isSubmitted = isAdmin ? false : Boolean(saved && saved.submitted && !hasActiveExamAttempt());
    var secondsLeft = (exam.durationMinutes || strategy.durationMinutes) * 60;

    var allQuestions = [];
    var answerByNum = {};
    exam.parts.forEach(function (p) {
      (p.questions || []).forEach(function (q) {
        allQuestions.push(q);
        answerByNum[q.num] = q.answer;
      });
    });

    function persistProgress(submittedFlag) {
      if (isAdmin) return;
      var all = loadResults();
      all[key] = {
        answers: userAnswers,
        submitted: !!submittedFlag,
        date: Date.now()
      };
      saveResults(all);
    }

    function startTimer() {
      if (isAdmin || isSubmitted || secondsLeft <= 0) return;
      timerInterval = setInterval(function () {
        if (!document.body.contains(containerEl)) { clearInterval(timerInterval); return; }
        var sec = document.getElementById("sec-tarjima");
        if (sec && !sec.classList.contains("active")) return;
        secondsLeft--;
        var tEl = document.getElementById("o-timer-el");
        if (tEl) tEl.textContent = "⏱️ " + formatTime(secondsLeft);
        if (secondsLeft <= 0) {
          clearInterval(timerInterval);
          isSubmitted = true;
          persistProgress(true);
          render();
        }
      }, 1000);
    }

    function render() {
      var part = exam.parts[activePart];
      var correctCount = 0;
      allQuestions.forEach(function (q) {
        if (String(userAnswers[q.num]) === String(q.answer)) correctCount++;
      });
      var total = allQuestions.length || 1;
      var percent = Math.round((correctCount / total) * 100);
      var scaled = Math.round((correctCount / total) * strategy.maxScore * 10) / 10;
      var lvlObj = strategy.thresholds.find(function (t) { return percent >= t.minPercent; });

      var tabsHtml = exam.parts.map(function (p, idx) {
        var qs = p.questions || [];
        var done = isAdmin ? qs.length : qs.filter(function (q) { return !!userAnswers[q.num]; }).length;
        return '<button type="button" class="o-part-tab ' + (idx === activePart ? "active" : "") + '" data-pidx="' + idx + '">' +
          "<span>" + p.title + "</span>" +
          '<span class="o-part-count">' + done + "/" + qs.length + "</span></button>";
      }).join("");

      var passageHtml = "";
      if (part.passage) {
        var pFormatted = fmt(part.passage, showTashkil).replace(/\[(\d+)\]/g, function (_, n) {
          var val = isAdmin ? answerByNum[Number(n)] : userAnswers[Number(n)];
          return '<span class="o-inline-gap ' + (val ? "filled" : "") + '">' + (val ? fmt(val, showTashkil) : "(" + n + ")") + "</span>";
        });
        passageHtml =
          '<div style="background:var(--o-card-bg);border:1px solid var(--o-border);border-radius:14px;padding:16px;">' +
          '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;">' +
          '<strong style="font-size:14px;color:#0f766e;">📄 O‘qish matni</strong>' +
          '<button type="button" class="o-tool-btn" id="o-toggle-passage">' + (passageOpen ? "Matnni yashirish" : "Matnni ko‘rsatish") + "</button>" +
          "</div>" +
          (passageOpen ? '<div class="o-passage-text" style="font-size:' + fontSize + 'rem;">' + pFormatted + "</div>" : "") +
          "</div>";
      }

      var letters = ["A", "B", "C", "D", "E", "F"];
      var questionsHtml = (part.questions || []).map(function (q) {
        var ansCode = String(q.answer || "");
        var currentVal = isAdmin ? ansCode : userAnswers[q.num];
        var ok = isAdmin || (isSubmitted && String(userAnswers[q.num]) === ansCode);
        var bad = !isAdmin && isSubmitted && String(userAnswers[q.num]) !== ansCode;
        var locked = isAdmin || isSubmitted;
        var inputHtml = "";

        var bankList = part.wordBank || part.choices || q.options || null;

        if (q.qType === "tfni") {
          var tfOpts = [
            { val: "T", label: "صَحِيحٌ (To‘g‘ri)" },
            { val: "F", label: "خَطَأٌ (Noto‘g‘ri)" },
            { val: "NI", label: "لَا تُوجَدُ مَعْلُومَاتٌ (Ma’lumot yo‘q)" }
          ];
          inputHtml = '<div class="o-tfni-group">' + tfOpts.map(function (o) {
            var isRightOpt = isAdmin && ansCode === o.val;
            var selClass = (currentVal === o.val || isRightOpt) ? "selected" : "";
            var rightStyle = isRightOpt ? ' style="background:#dcfce7;border-color:#16a34a;color:#166534;font-weight:800;"' : "";
            return '<button type="button" class="o-tfni-btn ' + selClass +
              '" data-qnum="' + q.num + '" data-val="' + o.val + '" ' + (locked ? "disabled" : "") + rightStyle + ">" +
              fmt(o.label, showTashkil) + "</button>";
          }).join("") + "</div>";
        } else if (Array.isArray(q.options) && q.options.length > 0 && !part.wordBank && !part.choices) {
          inputHtml = '<div class="o-options">' + q.options.map(function (opt, i) {
            var l = letters[i];
            var isRightChoice = isAdmin && ansCode === l;
            var isChecked = isAdmin ? isRightChoice : (currentVal === l);
            var rowStyle = isRightChoice ? ' style="background:#dcfce7;border-color:#16a34a;color:#166534;font-weight:700;"' : "";
            return '<label class="o-opt-label"' + rowStyle + '>' +
              '<input type="radio" name="oq-' + q.num + '" value="' + l + '" ' + (isChecked ? "checked" : "") + " " + (locked ? "disabled" : "") + "/>" +
              "<span><b>" + l + ")</b> " + fmt(opt, showTashkil) + "</span></label>";
          }).join("") + "</div>";
        } else if (Array.isArray(bankList) && bankList.length > 0) {
          var matchedWord = bankList.find(function (w) {
            return w === ansCode || stripTashkil(w) === stripTashkil(ansCode);
          }) || ansCode;
          var selVal = isAdmin ? matchedWord : (currentVal || "");
          inputHtml = '<select class="o-select" data-qnum="' + q.num + '" ' + (locked ? "disabled" : "") +
            ' style="width:100%;padding:9px;border:1.5px solid ' + (isAdmin ? "#16a34a" : "#cbd5e1") + ';border-radius:10px;background:' + (isAdmin ? "#f0fdf4" : "#fff") + ';font-weight:' + (isAdmin ? "700" : "400") + ';direction:rtl;">' +
            '<option value="">-- Tanlang --</option>' +
            bankList.map(function (w) {
              var isSel = (selVal === w || stripTashkil(selVal) === stripTashkil(w));
              return '<option value="' + w + '" ' + (isSel ? "selected" : "") + ">" + fmt(w, showTashkil) + "</option>";
            }).join("") + "</select>";
        } else {
          // Variantlar ro'yxati bo'sh bo'lgan savollar (masalan 21-23 bo'shliqlar) uchun yozish maydoni
          var txtVal = isAdmin ? ansCode : (currentVal || "");
          inputHtml = '<input type="text" class="o-text-inp" data-qnum="' + q.num + '" value="' + fmt(txtVal, showTashkil) + '" ' +
            (locked ? "disabled" : "") +
            ' placeholder="Javobni kiriting..." dir="auto" ' +
            'style="width:100%;padding:10px 12px;border:1.5px solid ' + (isAdmin ? "#16a34a" : "#cbd5e1") + ';border-radius:10px;background:' + (isAdmin ? "#f0fdf4" : "#fff") + ';font-size:14px;box-sizing:border-box;" />';
        }

        var explainBlock = "";
        if (isAdmin) {
          explainBlock = '<div class="o-explain" style="background:#f0fdf4;border-color:#86efac;color:#166534;">' +
            "<div>✅ To‘g‘ri javob: <b>" + formatCorrectAnswer(q, showTashkil) + "</b></div>" +
            (q.explanation ? "<div>📘 Izoh: " + q.explanation + "</div>" : "") +
            "</div>";
        } else if (isSubmitted && (bad || q.explanation)) {
          explainBlock = '<div class="o-explain">' +
            (bad ? "<div>❌ To‘g‘ri javob: <b>" + formatCorrectAnswer(q, showTashkil) + "</b></div>" : "") +
            (q.explanation ? "<div>📘 Izoh: " + q.explanation + "</div>" : "") +
            "</div>";
        }

        var qLabel = fmt(q.text, showTashkil).replace(/^bo'shliq-\d+\s*/i, "");

        return '<div class="o-q-item ' + (ok ? "correct" : bad ? "wrong" : "") + '">' +
          '<div class="o-q-title" style="font-size:' + fontSize + 'rem;font-weight:700;margin-bottom:8px;">' + q.num + ". " + qLabel + "</div>" +
          inputHtml +
          explainBlock +
          "</div>";
      }).join("");

      containerEl.innerHTML =
        '<div class="oqish-wrap">' +
          '<div class="o-topbar">' +
            '<div class="o-exam-title" style="font-weight:800;font-size:1.1rem;direction:rtl;">' + fmt(exam.title, showTashkil) + "</div>" +
            (!isAdmin ? (
              '<div style="display:flex;align-items:center;flex-wrap:wrap;gap:8px;">' +
                '<button type="button" class="o-tool-btn ' + (showTashkil ? "active" : "") + '" id="o-tashkil">' + (showTashkil ? "Harakatlar: Yoniq" : "Harakatlar: O‘chiq") + "</button>" +
                '<button type="button" class="o-tool-btn" id="o-fdec">A-</button>' +
                '<button type="button" class="o-tool-btn" id="o-finc">A+</button>' +
                (!isSubmitted ? '<span id="o-timer-el" style="background:#f0fdfa;border:1px solid #99f6e4;color:#0f766e;padding:6px 11px;border-radius:8px;font-weight:800;">⏱️ ' + formatTime(secondsLeft) + "</span>" : "") +
              "</div>"
            ) : "") +
          "</div>" +
          (!isAdmin && isSubmitted
            ? '<div class="o-result-card"><div><div class="o-result-score">Natija: ' + correctCount + " / " + total + " (" + scaled + " / " + strategy.maxScore + " ball • " + percent + '%)</div></div><div class="o-cefr-badge">' + (lvlObj ? lvlObj.level : "A1") + "</div></div>"
            : "") +
          '<div class="o-part-tabs">' + tabsHtml + "</div>" +
          '<div class="o-workspace ' + (part.passage ? "" : "single-col") + '">' +
            passageHtml +
            '<div style="background:var(--o-card-bg);border:1px solid var(--o-border);border-radius:14px;padding:16px;">' +
              '<div class="o-instruction" style="direction:rtl;font-weight:700;margin-bottom:12px;color:#0f766e;">' + fmt(part.instruction, showTashkil) + "</div>" +
              questionsHtml +
            "</div>" +
          "</div>" +
          (!isAdmin ? (
            '<div class="o-bottom-bar">' +
              (!isSubmitted
                ? '<button type="button" class="btn-primary" id="o-finish-btn">O‘qish testini yakunlash (' + strategy.maxScore + " ball)</button>"
                : '<button type="button" class="btn-ghost" id="o-reset-btn">Qayta topshirish</button>') +
            "</div>"
          ) : "") +
        "</div>";

      var tshBtn = document.getElementById("o-tashkil");
      if (tshBtn) tshBtn.onclick = function () { showTashkil = !showTashkil; render(); };
      var fdBtn = document.getElementById("o-fdec");
      if (fdBtn) fdBtn.onclick = function () { fontSize = Math.max(0.95, fontSize - 0.1); render(); };
      var fiBtn = document.getElementById("o-finc");
      if (fiBtn) fiBtn.onclick = function () { fontSize = Math.min(1.85, fontSize + 0.1); render(); };
      var tpBtn = document.getElementById("o-toggle-passage");
      if (tpBtn) tpBtn.onclick = function () { passageOpen = !passageOpen; render(); };

      containerEl.querySelectorAll(".o-part-tab").forEach(function (b) {
        b.onclick = function () { activePart = Number(b.dataset.pidx); render(); };
      });
      if (!isAdmin) {
        containerEl.querySelectorAll("input[type='radio']").forEach(function (r) {
          r.onchange = function () {
            userAnswers[Number(r.name.replace("oq-", ""))] = r.value;
            persistProgress(false);
            render();
          };
        });
        containerEl.querySelectorAll(".o-tfni-btn").forEach(function (b) {
          b.onclick = function () {
            userAnswers[Number(b.dataset.qnum)] = b.dataset.val;
            persistProgress(false);
            render();
          };
        });
        containerEl.querySelectorAll(".o-select").forEach(function (s) {
          s.onchange = function () {
            userAnswers[Number(s.dataset.qnum)] = s.value;
            persistProgress(false);
            render();
          };
        });
        containerEl.querySelectorAll(".o-text-inp").forEach(function (inp) {
          inp.oninput = function () {
            userAnswers[Number(inp.dataset.qnum)] = inp.value;
            persistProgress(false);
          };
        });
      }

      var fin = document.getElementById("o-finish-btn");
      if (fin) {
        fin.onclick = function () {
          if (timerInterval) clearInterval(timerInterval);
          isSubmitted = true;
          persistProgress(true);
          render();
        };
      }
      var rst = document.getElementById("o-reset-btn");
      if (rst) {
        rst.onclick = function () {
          var all = loadResults();
          delete all[key];
          saveResults(all);
          userAnswers = {};
          isSubmitted = false;
          secondsLeft = (exam.durationMinutes || strategy.durationMinutes) * 60;
          render();
          startTimer();
        };
      }
    }

    render();
    startTimer();
  };
})();
