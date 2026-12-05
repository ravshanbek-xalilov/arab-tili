(function () {
  var BADGE_LABELS = {
    cloudflare: 'AI: Cloudflare Workers Ai',
    gemini: 'AI: Google Gemini Ai',
    cohere: 'AI: Cohere - Command Ai',
    openrouter: 'AI: OpenRouter Ai'
  };

  function cleanKey(val) {
    return String(val || '').replace(/^Bearer\s+/i, '').replace(/\s+/g, '');
  }

  function syncBadge(aiVal) {
    var badge = document.getElementById('aiStatusBadge');
    if (badge) {
      badge.textContent = BADGE_LABELS[aiVal] || 'AI: Cloudflare Workers Ai';
    }
  }

  function showBox(el, text, isErr) {
    if (!el) return;
    el.style.display = 'block';
    el.textContent = text;
    if (isErr) {
      el.style.background = '#fef2f2';
      el.style.color = '#dc2626';
      el.style.border = '1px solid #fecaca';
    } else {
      el.style.background = '#f0fdf4';
      el.style.color = '#15803d';
      el.style.border = '1px solid #bbf7d0';
    }
  }

  // Internet yoki bepul model sekin ishlasa belgilangan vaqtdan keyin to'xtatish
  async function fetchWithTimeout(url, options, ms) {
    var controller = new AbortController();
    var timer = setTimeout(function () { controller.abort(); }, ms || 60000);
    try {
      options = Object.assign({}, options, { signal: controller.signal });
      return await fetch(url, options);
    } catch (err) {
      if (err && err.name === 'AbortError') {
        throw new Error('Javob kelishi juda uzoq cho‘zildi. Internetingizni tekshiring.');
      }
      throw err;
    } finally {
      clearTimeout(timer);
    }
  }

  function getSavedKeys() {
    var valOf = function (id, storageKey) {
      var el = document.getElementById(id);
      var v = el ? cleanKey(el.value) : '';
      return v || cleanKey(localStorage.getItem(storageKey));
    };
    return {
      gemini: valOf('geminiKey', 'arab_key_gemini'),
      cohere: valOf('cohereKey', 'arab_key_cohere'),
      openrouter: valOf('openrouterKey', 'arab_key_openrouter'),
      cfAccountId: valOf('cfAccountId', 'cf_account_id'),
      cfToken: valOf('cfApiToken', 'cf_api_token')
    };
  }

  function bindInput(id, storageKey) {
    var el = document.getElementById(id);
    if (!el) return;
    el.value = cleanKey(localStorage.getItem(storageKey));
    el.addEventListener('input', function () {
      localStorage.setItem(storageKey, cleanKey(el.value));
    });
  }

  function initSettingsUI() {
    var sel = document.getElementById('activeAiSelect');

    bindInput('cfAccountId', 'cf_account_id');
    bindInput('cfApiToken', 'cf_api_token');
    bindInput('geminiKey', 'arab_key_gemini');
    bindInput('cohereKey', 'arab_key_cohere');
    bindInput('openrouterKey', 'arab_key_openrouter');

    if (sel) {
      var savedAi = localStorage.getItem('arab_active_ai') || sel.value || 'cloudflare';
      if (sel.querySelector('option[value="' + savedAi + '"]')) {
        sel.value = savedAi;
      }
      syncBadge(sel.value);
      sel.onchange = function () {
        localStorage.setItem('arab_active_ai', sel.value);
        syncBadge(sel.value);
      };
    }

    var saveBtn = document.getElementById('saveKeysBtn');
    if (saveBtn) {
      saveBtn.onclick = function () {
        var k = getSavedKeys();
        var aiVal = sel ? sel.value : 'cloudflare';
        localStorage.setItem('arab_active_ai', aiVal);
        localStorage.setItem('cf_account_id', k.cfAccountId);
        localStorage.setItem('cf_api_token', k.cfToken);
        localStorage.setItem('arab_key_gemini', k.gemini);
        localStorage.setItem('arab_key_cohere', k.cohere);
        localStorage.setItem('arab_key_openrouter', k.openrouter);
        syncBadge(aiVal);
        showBox(document.getElementById('aiTestResult'), 'Sozlamalar muvaffaqiyatli saqlandi!', false);
      };
    }

    var testBtn = document.getElementById('testAiBtn');
    if (testBtn) {
      testBtn.onclick = async function () {
        var resBox = document.getElementById('aiTestResult');
        testBtn.disabled = true;
        testBtn.textContent = 'Tekshirilmoqda...';
        showBox(resBox, 'AI bilan bog‘lanilmoqda...', false);
        try {
          var ans = await askAI('Arab tilida qisqa salomlashib, o‘zbekcha tarjimasini yoz (1 qator).');
          showBox(resBox, ans || 'Ulanish muvaffaqiyatli.', false);
        } catch (err) {
          showBox(resBox, 'Xato: ' + (err && err.message ? err.message : String(err)), true);
        } finally {
          testBtn.disabled = false;
          testBtn.textContent = 'AI ni tekshirish';
        }
      };
    }
  }

  async function callCloudflareProxy(payload) {
    var r = await fetchWithTimeout('/api/cloudflare', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    var d = await r.json().catch(function () { return {}; });
    if (!r.ok || d.error) {
      var msg = (d.error && d.error.message) || (typeof d.error === 'string' ? d.error : '') || ('Cloudflare xatosi (HTTP ' + r.status + ')');
      throw new Error(msg);
    }
    return d.text || d.reply || '';
  }

  async function callGeminiParts(key, parts) {
    var models = ['gemini-2.5-flash', 'gemini-2.0-flash', 'gemini-flash-latest'];
    var lastErr = 'Gemini xatosi';
    for (var i = 0; i < models.length; i++) {
      try {
        var r = await fetchWithTimeout(
          'https://generativelanguage.googleapis.com/v1beta/models/' + models[i] + ':generateContent?key=' + encodeURIComponent(key),
          {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ contents: [{ parts: parts }] })
          },
          25000
        );
        var d = await r.json().catch(function () { return {}; });
        var txt = d.candidates && d.candidates[0] && d.candidates[0].content && d.candidates[0].content.parts && d.candidates[0].content.parts[0] && d.candidates[0].content.parts[0].text;
        if (r.ok && txt) {
          return txt;
        }
        lastErr = (d.error && d.error.message) || ('Gemini javob qaytarmadi (HTTP ' + r.status + ')');
      } catch (e) {
        lastErr = (e && e.message) || 'Tarmoq xatosi';
      }
    }
    throw new Error(lastErr);
  }

  async function askAI(prompt, systemPrompt) {
    var sel = document.getElementById('activeAiSelect');
    var ai = (sel && sel.value) || localStorage.getItem('arab_active_ai') || 'cloudflare';
    var keys = getSavedKeys();
    syncBadge(ai);

    if (ai === 'cloudflare') {
      if (!keys.cfAccountId || !keys.cfToken) {
        throw new Error('Avval Cloudflare Account ID va API Token maydonlarini to‘ldiring');
      }
      var cfMsgs = [];
      if (systemPrompt) cfMsgs.push({ role: 'system', content: systemPrompt });
      cfMsgs.push({ role: 'user', content: prompt });
      return await callCloudflareProxy({
        accountId: keys.cfAccountId,
        token: keys.cfToken,
        mode: 'chat',
        messages: cfMsgs
      });
    }

    if (ai === 'gemini') {
      if (!keys.gemini) throw new Error('Avval Gemini API kalit maydonini to‘ldiring');
      var full = systemPrompt ? systemPrompt + '\n\n' + prompt : prompt;
      return await callGeminiParts(keys.gemini, [{ text: full }]);
    }

    var msgs = [];
    if (systemPrompt) msgs.push({ role: 'system', content: systemPrompt });
    msgs.push({ role: 'user', content: prompt });

    if (ai === 'cohere') {
      if (!keys.cohere) throw new Error('Avval Cohere API kalit maydonini to‘ldiring');
      var cModels = ['command-a-03-2025', 'command-r-plus-08-2024', 'command-r-08-2024'];
      var cErr = 'Cohere xatosi';
      for (var i = 0; i < cModels.length; i++) {
        try {
          var r2 = await fetchWithTimeout('https://api.cohere.com/compatibility/v1/chat/completions', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'Authorization': 'Bearer ' + keys.cohere
            },
            body: JSON.stringify({ model: cModels[i], messages: msgs, temperature: 0.3 })
          }, 25000);
          var d2 = await r2.json().catch(function () { return {}; });
          if (r2.ok && d2.choices && d2.choices[0] && d2.choices[0].message) {
            return d2.choices[0].message.content;
          }
          cErr = (d2.error && d2.error.message) || d2.message || ('Cohere HTTP ' + r2.status);
        } catch (e) {
          cErr = (e && e.message) || 'Tarmoq xatosi';
        }
      }
      throw new Error(cErr);
    }

    if (!keys.openrouter) throw new Error('Avval OpenRouter API kalit maydonini to‘ldiring');
    var orModels = ['openrouter/free', 'google/gemma-3-27b-it:free', 'meta-llama/llama-3.3-70b-instruct:free'];
    var orHeaders = {
      'Content-Type': 'application/json',
      'Authorization': 'Bearer ' + keys.openrouter,
      'X-Title': 'Arab Tili Ilova'
    };
    if (window.location && /^https?:\/\//i.test(window.location.origin)) {
      orHeaders['HTTP-Referer'] = window.location.origin;
    }

    var orErr = 'OpenRouter xatosi';
    for (var j = 0; j < orModels.length; j++) {
      try {
        var r3 = await fetchWithTimeout('https://openrouter.ai/api/v1/chat/completions', {
          method: 'POST',
          headers: orHeaders,
          body: JSON.stringify({ model: orModels[j], messages: msgs })
        }, 25000);
        var d3 = await r3.json().catch(function () { return {}; });
        if (r3.ok && d3.choices && d3.choices[0] && d3.choices[0].message) {
          var txt = (d3.choices[0].message.content || d3.choices[0].message.reasoning || '').trim();
          if (txt) return txt;
        }
        orErr = (d3.error && d3.error.message) || ('OpenRouter HTTP ' + r3.status);
      } catch (e) {
        orErr = (e && e.message) || 'Tarmoq xatosi';
      }
    }
    throw new Error(orErr);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initSettingsUI);
  } else {
    initSettingsUI();
  }

  window.askAI = askAI;
  window.showFeedbackBox = showBox;
})();
