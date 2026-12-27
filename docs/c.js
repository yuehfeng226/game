(function () {
  "use strict";

  /* =====================================================================
     1. CONFIGURABLE RANDOM SCRATCHABILITY PROFILES (silent per-round RNG)
     ===================================================================== */
  var SCRATCH_PROFILES = [
    { id: "silk",        weight: 16, brushRadius: 22, scrapeAlpha: 1.00, layers: 1, label: "絲滑硬幣" },
    { id: "standard",    weight: 26, brushRadius: 16, scrapeAlpha: 0.90, layers: 1, label: "標準硬幣" },
    { id: "sticky",      weight: 20, brushRadius: 14, scrapeAlpha: 0.42, layers: 1, label: "黏手老漆" },
    { id: "tiny",        weight: 14, brushRadius: 9,  scrapeAlpha: 0.85, layers: 1, label: "迷你一塊錢" },
    { id: "double_coat", weight: 15, brushRadius: 15, scrapeAlpha: 0.88, layers: 2, label: "雙層黃金鍍膜" },
    { id: "hell_coat",   weight: 9,  brushRadius: 11, scrapeAlpha: 0.36, layers: 2, label: "十年頑固雙層漆" }
  ];

  var TIER_LABELS = { 1: "簡單", 2: "普通", 3: "困難" };

  var CANVAS_W = 540;
  var CANVAS_H = 960;
  var GRID_X = 18;
  var GRID_Y = 32;

  /* =====================================================================
     2. PURE-JS SHA-256 & ZERO-SPOILER PAYLOAD DECRYPTION
     ===================================================================== */
  var SHA256_K = [
    0x428a2f98,0x71374491,0xb5c0fbcf,0xe9b5dba5,0x3956c25b,0x59f111f1,0x923f82a4,0xab1c5ed5,
    0xd807aa98,0x12835b01,0x243185be,0x550c7dc3,0x72be5d74,0x80deb1fe,0x9bdc06a7,0xc19bf174,
    0xe49b69c1,0xefbe4786,0x0fc19dc6,0x240ca1cc,0x2de92c6f,0x4a7484aa,0x5cb0a9dc,0x76f988da,
    0x983e5152,0xa831c66d,0xb00327c8,0xbf597fc7,0xc6e00bf3,0xd5a79147,0x06ca6351,0x14292967,
    0x27b70a85,0x2e1b2138,0x4d2c6dfc,0x53380d13,0x650a7354,0x766a0abb,0x81c2c92e,0x92722c85,
    0xa2bfe8a1,0xa81a664b,0xc24b8b70,0xc76c51a3,0xd192e819,0xd6990624,0xf40e3585,0x106aa070,
    0x19a4c116,0x1e376c08,0x2748774c,0x34b0bcb5,0x391c0cb3,0x4ed8aa4a,0x5b9cca4f,0x682e6ff3,
    0x748f82ee,0x78a5636f,0x84c87814,0x8cc70208,0x90befffa,0xa4506ceb,0xbef9a3f7,0xc67178f2
  ];

  function sha256Bytes(bytes) {
    var l = bytes.length;
    var bitLen = l * 8;
    var paddedLen = (((l + 9) + 63) >> 6) << 6;
    var msg = new Uint8Array(paddedLen);
    msg.set(bytes);
    msg[l] = 0x80;
    var view = new DataView(msg.buffer);
    view.setUint32(paddedLen - 8, Math.floor(bitLen / 0x100000000), false);
    view.setUint32(paddedLen - 4, bitLen >>> 0, false);

    var h0 = 0x6a09e667, h1 = 0xbb67ae85, h2 = 0x3c6ef372, h3 = 0xa54ff53a;
    var h4 = 0x510e527f, h5 = 0x9b05688c, h6 = 0x1f83d9ab, h7 = 0x5be0cd19;
    var w = new Int32Array(64);

    for (var offset = 0; offset < paddedLen; offset += 64) {
      for (var i = 0; i < 16; i++) {
        w[i] = view.getInt32(offset + i * 4, false);
      }
      for (var j = 16; j < 64; j++) {
        var s0 = ((w[j - 15] >>> 7) | (w[j - 15] << 25)) ^ ((w[j - 15] >>> 18) | (w[j - 15] << 14)) ^ (w[j - 15] >>> 3);
        var s1 = ((w[j - 2] >>> 17) | (w[j - 2] << 15)) ^ ((w[j - 2] >>> 19) | (w[j - 2] << 13)) ^ (w[j - 2] >>> 10);
        w[j] = (w[j - 16] + s0 + w[j - 7] + s1) | 0;
      }
      var a = h0, b = h1, c = h2, d = h3, e = h4, f = h5, g = h6, h = h7;
      for (var k = 0; k < 64; k++) {
        var S1 = ((e >>> 6) | (e << 26)) ^ ((e >>> 11) | (e << 21)) ^ ((e >>> 25) | (e << 7));
        var ch = (e & f) ^ (~e & g);
        var t1 = (h + S1 + ch + SHA256_K[k] + w[k]) | 0;
        var S0 = ((a >>> 2) | (a << 30)) ^ ((a >>> 13) | (a << 19)) ^ ((a >>> 22) | (a << 10));
        var maj = (a & b) ^ (a & c) ^ (b & c);
        var t2 = (S0 + maj) | 0;
        h = g; g = f; f = e; e = (d + t1) | 0;
        d = c; c = b; b = a; a = (t1 + t2) | 0;
      }
      h0 = (h0 + a) | 0; h1 = (h1 + b) | 0; h2 = (h2 + c) | 0; h3 = (h3 + d) | 0;
      h4 = (h4 + e) | 0; h5 = (h5 + f) | 0; h6 = (h6 + g) | 0; h7 = (h7 + h) | 0;
    }

    var out = new Uint8Array(32);
    var dv = new DataView(out.buffer);
    dv.setUint32(0, h0 >>> 0, false); dv.setUint32(4, h1 >>> 0, false);
    dv.setUint32(8, h2 >>> 0, false); dv.setUint32(12, h3 >>> 0, false);
    dv.setUint32(16, h4 >>> 0, false); dv.setUint32(20, h5 >>> 0, false);
    dv.setUint32(24, h6 >>> 0, false); dv.setUint32(28, h7 >>> 0, false);
    return out;
  }

  function toHex(u8) {
    var s = "";
    for (var i = 0; i < u8.length; i++) {
      s += (u8[i] < 16 ? "0" : "") + u8[i].toString(16);
    }
    return s;
  }

  function fromHex(hex) {
    var out = new Uint8Array(hex.length / 2);
    for (var i = 0; i < out.length; i++) {
      out[i] = parseInt(hex.substr(i * 2, 2), 16);
    }
    return out;
  }

  function utf8Bytes(str) {
    return new TextEncoder().encode(str);
  }

  function normalizeAnswer(str) {
    return String(str || "")
      .normalize("NFKC")
      .trim()
      .toLowerCase()
      .replace(/[\s\-_.'’·・,，。!！?？/\\()（）\[\]]+/g, "");
  }

  function verifyAndDecrypt(entry, rawInput) {
    var norm = normalizeAnswer(rawInput);
    if (!norm) return null;
    var aHash = toHex(sha256Bytes(utf8Bytes("a:" + entry.s + ":" + norm)));
    for (var i = 0; i < entry.h.length; i++) {
      if (entry.h[i][0] === aHash) {
        var wrapped = fromHex(entry.h[i][1]);
        var mask = sha256Bytes(utf8Bytes("w:" + entry.s + ":" + norm));
        var key32 = new Uint8Array(32);
        for (var j = 0; j < 32; j++) key32[j] = wrapped[j] ^ mask[j];

        var cipher = fromHex(entry.p);
        var plain = new Uint8Array(cipher.length);
        var counter = 0;
        var pos = 0;
        while (pos < cipher.length) {
          var blockIn = new Uint8Array(36);
          blockIn.set(key32, 0);
          new DataView(blockIn.buffer).setUint32(32, counter, false);
          var ks = sha256Bytes(blockIn);
          for (var b = 0; b < 32 && pos < cipher.length; b++, pos++) {
            plain[pos] = cipher[pos] ^ ks[b];
          }
          counter++;
        }
        try {
          return JSON.parse(new TextDecoder().decode(plain));
        } catch (err) {
          return null;
        }
      }
    }
    return null;
  }

  /* =====================================================================
     3. UTILITY HELPERS
     ===================================================================== */
  function pickWeighted(items) {
    var total = 0;
    for (var i = 0; i < items.length; i++) total += items[i].weight;
    var r = Math.random() * total;
    for (var j = 0; j < items.length; j++) {
      r -= items[j].weight;
      if (r <= 0) return items[j];
    }
    return items[items.length - 1];
  }

  function pickOne(arr) {
    return arr[Math.floor(Math.random() * arr.length)];
  }

  function formatTime(ms) {
    var clamped = Math.max(0, Math.floor(ms));
    var mins = Math.floor(clamped / 60000);
    var secs = Math.floor((clamped % 60000) / 1000);
    var cs = Math.floor((clamped % 1000) / 10);
    return (
      (mins < 10 ? "0" : "") + mins + ":" +
      (secs < 10 ? "0" : "") + secs + "." +
      (cs < 10 ? "0" : "") + cs
    );
  }

  function resolveRouteKey() {
    if (window.__K) return window.__K;
    var params = new URLSearchParams(window.location.search);
    return params.get("q") || params.get("k") || null;
  }

  /* =====================================================================
     4. MAIN APP INITIALIZATION
     ===================================================================== */
  var appEl = document.getElementById("app");
  var fxRoot = document.getElementById("fx-root");
  var routeKey = resolveRouteKey();
  var entry = routeKey && window.__D ? window.__D[routeKey] : null;

  if (!entry) {
    if (Array.isArray(window.__MENU) && window.__MENU.length > 0) {
      document.title = "內部試玩選單｜視覺挑戰";
      var itemsHtml = window.__MENU.map(function (item) {
        var saved = null;
        try {
          var raw = localStorage.getItem("g3_done_" + item.k);
          if (raw) saved = JSON.parse(raw);
        } catch (_) {}
        var tLabel = TIER_LABELS[item.t] || "普通";
        var rightHtml = saved && typeof saved.t === "number"
          ? '<span class="menu-status">✓ ' + formatTime(saved.t) + '</span>'
          : '<span class="menu-code">' + item.k + '.html →</span>';
        return (
          '<a class="menu-item" href="' + item.k + '.html">' +
            '<div class="menu-item-left">' +
              '<span class="menu-num">第 ' + item.n + ' 題</span>' +
              '<span class="menu-tag tier-' + item.t + '">' + tLabel + '</span>' +
            '</div>' +
            rightHtml +
          '</a>'
        );
      }).join("");

      appEl.innerHTML =
        '<div class="menu-page">' +
          '<div class="menu-header">' +
            '<div>' +
              '<div class="menu-title">內部試玩選單</div>' +
              '<div class="menu-sub">不顯示國名方便盲測・點任一題開始刮卡</div>' +
            '</div>' +
            '<div style="display:flex;gap:8px;align-items:center;">' +
              '<a class="menu-reset-btn" href="admin.html" style="text-decoration:none;">🛠 特效預覽</a>' +
              '<button type="button" class="menu-reset-btn" id="menuResetBtn">重置紀錄</button>' +
            '</div>' +
          '</div>' +
          '<div class="menu-list">' + itemsHtml + '</div>' +
        '</div>';

      var resetBtn = document.getElementById("menuResetBtn");
      resetBtn.addEventListener("click", function () {
        window.__MENU.forEach(function (item) {
          try { localStorage.removeItem("g3_done_" + item.k); } catch (_) {}
        });
        location.reload();
      });
      return;
    }

    appEl.innerHTML =
      '<div class="empty-state">' +
        '<div style="font-size:38px;margin-bottom:10px;">📷</div>' +
        '<div style="font-size:17px;font-weight:700;color:#fff;margin-bottom:6px;">請掃描現場 QR Code</div>' +
        '<div style="font-size:13px;">掃描出題者公布的題目 QR Code 即可開始挑戰。</div>' +
      '</div>';
    return;
  }

  var tierNum = entry.t || 2;
  var tierLabel = TIER_LABELS[tierNum] || "普通";
  document.title = "視覺挑戰｜" + tierLabel;

  var STORAGE_KEY = "g3_done_" + routeKey;

  // Build ultra-clean DOM matching interface.png
  appEl.innerHTML =
    '<div class="phone-frame" id="phoneFrame">' +
      '<div class="card-stage" id="cardStage">' +
        '<img class="photo-layer" id="photoLayer" alt="" draggable="false" />' +
        '<canvas class="scratch-canvas" id="goldCanvas" width="' + CANVAS_W + '" height="' + CANVAS_H + '"></canvas>' +
        '<canvas class="scratch-canvas" id="silverCanvas" width="' + CANVAS_W + '" height="' + CANVAS_H + '"></canvas>' +
      '</div>' +
      '<div class="input-dock" id="inputDock">' +
        '<input class="answer-input" id="answerInput" type="text" inputmode="text" autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false" placeholder="輸入國家名稱（中／英）" />' +
        '<button class="submit-btn" id="submitBtn" type="button">送出</button>' +
      '</div>' +
    '</div>' +
    '<div class="start-overlay" id="startOverlay">' +
      '<div class="diff-pill tier-' + tierNum + '">難度：' + tierLabel + '</div>' +
      '<button class="start-btn" id="startBtn" type="button" disabled>載入中...</button>' +
      '<div class="start-sub">刮開畫面找線索，輸入中英文國名即可過關</div>' +
    '</div>' +
    '<div class="win-overlay" id="winOverlay">' +
      '<div class="win-card">' +
        '<div class="win-badge"><span class="live-dot"></span>答對了！</div>' +
        '<div class="win-country">' +
          '<div class="win-country-main" id="winZh"></div>' +
          '<div class="win-country-en" id="winEn"></div>' +
        '</div>' +
        '<div class="win-photo-wrap"><img class="win-photo" id="winPhoto" alt="" draggable="false" /></div>' +
        '<div class="win-timer-box">' +
          '<div class="win-timer-label">答題時間</div>' +
          '<div class="win-timer-val" id="winTime">00:00.00</div>' +
        '</div>' +
        '<div class="win-hint">🙋 請立刻舉手秀出畫面給工作人員確認！</div>' +
      '</div>' +
    '</div>';

  var phoneFrame = document.getElementById("phoneFrame");
  var cardStage = document.getElementById("cardStage");
  var photoLayer = document.getElementById("photoLayer");
  var goldCanvas = document.getElementById("goldCanvas");
  var silverCanvas = document.getElementById("silverCanvas");
  var inputDock = document.getElementById("inputDock");
  var answerInput = document.getElementById("answerInput");
  var submitBtn = document.getElementById("submitBtn");
  var startOverlay = document.getElementById("startOverlay");
  var startBtn = document.getElementById("startBtn");
  var winOverlay = document.getElementById("winOverlay");
  var winZh = document.getElementById("winZh");
  var winEn = document.getElementById("winEn");
  var winPhoto = document.getElementById("winPhoto");
  var winTime = document.getElementById("winTime");

  var goldCtx = goldCanvas.getContext("2d");
  var silverCtx = silverCanvas.getContext("2d");

  /* =====================================================================
     5. GAME STATE
     ===================================================================== */
  var profile = pickWeighted(SCRATCH_PROFILES);
  var state = {
    started: false,
    finished: false,
    startPerf: 0,
    frozenMs: 0,
    freezeUntil: 0,
    brushRadius: profile.brushRadius,
    scrapeAlpha: profile.scrapeAlpha,
    layers: profile.layers,
    hasShield: false,
    blockingFx: false,
    silverClearedCells: new Uint8Array(GRID_X * GRID_Y),
    goldClearedCells: new Uint8Array(GRID_X * GRID_Y),
    silverClearedCount: 0,
    goldHintShown: false,
    usedFx: {},
    midFxCount: 0,
    maxMidFx: 2 + Math.floor(Math.random() * 3), // 2~4 mid events
    nextScratchTrigger: 0.10 + Math.random() * 0.08,
    focusFxDone: false,
    submitPranksUsed: 0,
    maxSubmitPranks: 1 + Math.floor(Math.random() * 2), // 1~2 submit pranks
    autocorrectUsed: false,
    twinUsed: false,
    runawayCount: 0,
    runawayActive: false,
    isComposing: false,
    evaporateActive: false,
    evaporateTimer: null,
    genzArmed: false,
    genzUsed: false,
    genzTimer: null,
    englishOnlyUntil: 0,
    englishRejectedOnce: false,
    touchOffsetX: 0,
    touchOffsetY: 0,
    reverseTouch: false,
    flashlightEl: null,
    frostEl: null,
    frostHeat: 0,
    modalUsedCount: 0,
    heartTrailActive: false,
    lastHeartAt: 0,
    timers: []
  };

  function addTimeout(fn, ms) {
    var id = setTimeout(function () {
      if (!state.finished) fn();
    }, ms);
    state.timers.push(id);
    return id;
  }

  function clearAllTimers() {
    for (var i = 0; i < state.timers.length; i++) clearTimeout(state.timers[i]);
    state.timers = [];
    if (state.evaporateTimer) clearTimeout(state.evaporateTimer);
    if (state.genzTimer) clearTimeout(state.genzTimer);
  }

  function getElapsedMs() {
    if (!state.started) return 0;
    var now = performance.now();
    var extraFreeze = 0;
    if (state.freezeUntil > now) {
      extraFreeze = now - (state.freezeUntil - 3000);
      if (extraFreeze < 0) extraFreeze = 0;
    }
    return Math.max(0, now - state.startPerf - state.frozenMs - extraFreeze);
  }

  /* =====================================================================
     6. FOIL PAINTING & DUAL-LAYER SCRATCH ENGINE
     ===================================================================== */
  function paintFoil(ctx, isGold) {
    ctx.globalCompositeOperation = "source-over";
    ctx.globalAlpha = 1;
    var grad = ctx.createLinearGradient(0, 0, CANVAS_W, CANVAS_H);
    if (isGold) {
      grad.addColorStop(0, "#d4af37");
      grad.addColorStop(0.28, "#f7e27c");
      grad.addColorStop(0.55, "#b8860b");
      grad.addColorStop(0.82, "#f2d36b");
      grad.addColorStop(1, "#9c6f10");
    } else {
      grad.addColorStop(0, "#b8bec8");
      grad.addColorStop(0.25, "#e2e6ec");
      grad.addColorStop(0.5, "#9ea6b2");
      grad.addColorStop(0.75, "#d8dde5");
      grad.addColorStop(1, "#8f97a4");
    }
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);

    // Subtle brushed metallic sheen stripes
    ctx.save();
    ctx.strokeStyle = isGold ? "rgba(255,250,210,0.22)" : "rgba(255,255,255,0.2)";
    ctx.lineWidth = 2;
    for (var y = -CANVAS_W; y < CANVAS_H + CANVAS_W; y += 22) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(CANVAS_W, y + 180);
      ctx.stroke();
    }
    // Fine foil grain speckles
    for (var i = 0; i < 900; i++) {
      var sx = Math.random() * CANVAS_W;
      var sy = Math.random() * CANVAS_H;
      ctx.fillStyle = i % 2 === 0 ? "rgba(255,255,255,0.18)" : "rgba(0,0,0,0.08)";
      ctx.fillRect(sx, sy, 2, 2);
    }

    // Subtle center foil watermark (scratched away naturally)
    ctx.fillStyle = isGold ? "rgba(92,58,0,0.42)" : "rgba(35,42,54,0.34)";
    ctx.font = "700 32px -apple-system, BlinkMacSystemFont, PingFang TC, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(isGold ? "★ 加厚黃金塗層 ★" : "滑動刮開看線索", CANVAS_W / 2, CANVAS_H / 2);
    ctx.restore();
  }

  function initCanvases() {
    paintFoil(silverCtx, false);
    if (state.layers === 2) {
      goldCanvas.style.display = "block";
      paintFoil(goldCtx, true);
    } else {
      goldCanvas.style.display = "none";
      goldCtx.clearRect(0, 0, CANVAS_W, CANVAS_H);
    }
  }

  function getCanvasPos(e) {
    var rect = silverCanvas.getBoundingClientRect();
    var scaleX = CANVAS_W / rect.width;
    var scaleY = CANVAS_H / rect.height;
    var x = (e.clientX - rect.left) * scaleX + state.touchOffsetX;
    var y = (e.clientY - rect.top) * scaleY + state.touchOffsetY;
    if (state.reverseTouch) x = CANVAS_W - x;
    return { x: x, y: y };
  }

  function updatePhysicalTouch(e) {
    if (state.flashlightEl) {
      var r = cardStage.getBoundingClientRect();
      state.flashlightEl.style.setProperty("--fx", (e.clientX - r.left) + "px");
      state.flashlightEl.style.setProperty("--fy", (e.clientY - r.top) + "px");
    }
    if (state.frostEl) {
      state.frostHeat += 1;
      var leftOp = Math.max(0, 1 - state.frostHeat / 48);
      state.frostEl.style.opacity = leftOp.toFixed(2);
      if (leftOp <= 0.04) {
        if (state.frostEl.parentNode) state.frostEl.remove();
        state.frostEl = null;
        showToast("🔥 摩擦生熱成功！冰霜已融化！", "buff", 1500);
      }
    }
  }

  function eraseSegment(ctx, x0, y0, x1, y1, radius, alpha) {
    ctx.save();
    ctx.globalCompositeOperation = "destination-out";
    ctx.globalAlpha = alpha;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.lineWidth = radius * 2;
    ctx.beginPath();
    ctx.moveTo(x0, y0);
    ctx.lineTo(x1, y1);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(x1, y1, radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function markGrid(cx, cy, radius) {
    var cellW = CANVAS_W / GRID_X;
    var cellH = CANVAS_H / GRID_Y;
    var minGX = Math.max(0, Math.floor((cx - radius) / cellW));
    var maxGX = Math.min(GRID_X - 1, Math.floor((cx + radius) / cellW));
    var minGY = Math.max(0, Math.floor((cy - radius) / cellH));
    var maxGY = Math.min(GRID_Y - 1, Math.floor((cy + radius) / cellH));
    var hitAlreadyClearedSilver = false;

    for (var gy = minGY; gy <= maxGY; gy++) {
      for (var gx = minGX; gx <= maxGX; gx++) {
        var idx = gy * GRID_X + gx;
        if (state.silverClearedCells[idx] === 0) {
          state.silverClearedCells[idx] = 1;
          state.silverClearedCount++;
        } else {
          hitAlreadyClearedSilver = true;
        }
      }
    }
    return hitAlreadyClearedSilver;
  }

  var isDrawing = false;
  var activePointerId = null;
  var lastPt = null;

  function onPointerDown(e) {
    if (!state.started || state.finished || state.blockingFx) return;
    if (document.activeElement === answerInput) {
      answerInput.blur();
    }
    isDrawing = true;
    activePointerId = e.pointerId;
    if (silverCanvas.setPointerCapture) {
      try { silverCanvas.setPointerCapture(e.pointerId); } catch (_) {}
    }
    var pt = getCanvasPos(e);
    updatePhysicalTouch(e);
    lastPt = pt;
    scratchStep(pt.x, pt.y, pt.x + 0.1, pt.y + 0.1);
  }

  function onPointerMove(e) {
    if (!isDrawing || e.pointerId !== activePointerId || state.blockingFx || state.finished) return;
    updatePhysicalTouch(e);
    var pt = getCanvasPos(e);
    if (lastPt) {
      scratchStep(lastPt.x, lastPt.y, pt.x, pt.y);
    }
    if (state.heartTrailActive && performance.now() - state.lastHeartAt > 75) {
      state.lastHeartAt = performance.now();
      var pop = document.createElement("div");
      pop.className = "m-heart-pop";
      pop.textContent = pickOne(["💖", "✨", "🌟", "💕", "🩷"]);
      pop.style.left = e.clientX + "px";
      pop.style.top = e.clientY + "px";
      fxRoot.appendChild(pop);
      setTimeout(function () { if (pop.parentNode) pop.remove(); }, 860);
    }
    lastPt = pt;
  }

  function onPointerUp(e) {
    if (e.pointerId !== activePointerId) return;
    isDrawing = false;
    activePointerId = null;
    lastPt = null;
  }

  function scratchStep(x0, y0, x1, y1) {
    var radius = state.brushRadius;
    var alpha = state.scrapeAlpha;
    var alreadySilverCleared = markGrid(x1, y1, radius);

    eraseSegment(silverCtx, x0, y0, x1, y1, radius, alpha);

    if (state.layers === 2) {
      // Only rub off the gold under-layer once the top silver coating is already opened there (or mega coin penetrates!)
      if (alreadySilverCleared || radius >= 32) {
        eraseSegment(goldCtx, x0, y0, x1, y1, radius * 0.92, alpha);
        if (!state.goldHintShown && state.silverClearedCount > 18) {
          state.goldHintShown = true;
          showToast("✨ 恭喜刮中雙層黃金加厚鍍膜，同一處要刮兩遍！", "warn", 2600);
        }
      }
    }

    var ratio = state.silverClearedCount / (GRID_X * GRID_Y);
    if (ratio >= state.nextScratchTrigger && state.midFxCount < state.maxMidFx && !state.blockingFx) {
      state.nextScratchTrigger = ratio + 0.14 + Math.random() * 0.12;
      triggerRandomMidEvent();
    }
  }

  silverCanvas.addEventListener("pointerdown", onPointerDown);
  silverCanvas.addEventListener("pointermove", onPointerMove);
  silverCanvas.addEventListener("pointerup", onPointerUp);
  silverCanvas.addEventListener("pointercancel", onPointerUp);

  /* =====================================================================
     7. MOBILE KEYBOARD ADAPTATION (exact match to interface.png right)
     ===================================================================== */
  var baseHeight = window.innerHeight;
  var savedCardHeight = 0;

  function syncViewportLayout() {
    var vv = window.visualViewport;
    var vHeight = vv ? vv.height : window.innerHeight;
    var vTop = vv ? vv.offsetTop : 0;

    if (vHeight > baseHeight) baseHeight = vHeight;
    var kbOpen = baseHeight - vHeight > 110;

    if (!kbOpen) {
      phoneFrame.classList.remove("kb-open");
      cardStage.style.height = "";
      inputDock.style.top = "";
      inputDock.style.bottom = "";
      savedCardHeight = cardStage.getBoundingClientRect().height;
    } else {
      if (savedCardHeight > 0) {
        cardStage.style.height = savedCardHeight + "px";
      }
      phoneFrame.classList.add("kb-open");
      var dockH = inputDock.offsetHeight || 62;
      var targetTop = Math.max(8, vTop + vHeight - dockH - 8);
      inputDock.style.top = targetTop + "px";
    }
  }

  if (window.visualViewport) {
    window.visualViewport.addEventListener("resize", syncViewportLayout);
    window.visualViewport.addEventListener("scroll", syncViewportLayout);
  }
  window.addEventListener("resize", syncViewportLayout);
  answerInput.addEventListener("focus", function () {
    setTimeout(syncViewportLayout, 80);
    setTimeout(syncViewportLayout, 280);
    onInputFocus();
  });
  answerInput.addEventListener("blur", function () {
    setTimeout(syncViewportLayout, 100);
  });

  /* =====================================================================
     8. TOAST & EFFECT HELPERS
     ===================================================================== */
  var activeToast = null;
  var toastTimer = null;

  function showToast(text, kind, duration) {
    if (activeToast) activeToast.remove();
    if (toastTimer) clearTimeout(toastTimer);
    var el = document.createElement("div");
    el.className = "fx-toast" + (kind === "buff" ? " is-buff" : kind === "warn" ? " is-warn" : "");
    el.textContent = text;
    fxRoot.appendChild(el);
    activeToast = el;
    requestAnimationFrame(function () { el.classList.add("show"); });
    toastTimer = setTimeout(function () {
      el.classList.remove("show");
      setTimeout(function () { if (el.parentNode) el.remove(); }, 250);
    }, duration || 2200);
  }

  function tryBlockWithShield(prankName) {
    if (!state.hasShield) return false;
    state.hasShield = false;
    showToast("🛡️ VIP 免干擾護盾發動！已幫你擋掉一次干擾！", "buff", 2600);
    if (navigator.vibrate) navigator.vibrate([30, 40, 30]);
    return true;
  }

  /* =====================================================================
     9. LUCKY BUFF EFFECTS (歐皇爆擊)
     ===================================================================== */
  function fxBuffMegaCoin() {
    state.brushRadius = 34;
    state.scrapeAlpha = 1.0;
    showToast("🪙 歐皇爆擊！升級 500 元大硬幣，變好刮了！", "buff", 2600);
  }

  function fxBuffShield() {
    state.hasShield = true;
    showToast("🛡️ 歐皇爆擊！獲得 VIP 護盾，自動免疫下次干擾！", "buff", 2600);
  }

  function fxBuffBomb() {
    // Blast open ~20-25% of foil in a focused organic cluster
    var cx = CANVAS_W * (0.25 + Math.random() * 0.5);
    var cy = CANVAS_H * (0.22 + Math.random() * 0.55);
    for (var i = 0; i < 10; i++) {
      var ang = (Math.PI * 2 * i) / 10 + Math.random() * 0.35;
      var dist = 18 + Math.random() * 82;
      var bx = cx + Math.cos(ang) * dist;
      var by = cy + Math.sin(ang) * dist;
      var br = 30 + Math.random() * 26;
      eraseSegment(silverCtx, bx, by, bx + 1, by + 1, br, 1.0);
      eraseSegment(goldCtx, bx, by, bx + 1, by + 1, br, 1.0);
      markGrid(bx, by, br);
    }
    showToast("💣 幸運爆破！系統幫你炸開一塊銀漆！", "buff", 2500);
    if (navigator.vibrate) navigator.vibrate(60);
  }

  function fxBuffXray() {
    silverCanvas.classList.add("xray-peek");
    goldCanvas.classList.add("xray-peek");
    showToast("👁️ 歐皇透視眼！全圖透視 1.8 秒！", "buff", 2000);
    addTimeout(function () {
      silverCanvas.classList.remove("xray-peek");
      goldCanvas.classList.remove("xray-peek");
    }, 1800);
  }

  function fxBuffFreeze() {
    var now = performance.now();
    state.freezeUntil = now + 3000;
    cardStage.classList.add("fx-frozen");
    showToast("❄️ 時間凍結！計時器暫停 3 秒！", "buff", 2400);
    addTimeout(function () {
      state.frozenMs += 3000;
      state.freezeUntil = 0;
      cardStage.classList.remove("fx-frozen");
    }, 3000);
  }

  /* =====================================================================
     10. PRANK EFFECTS — OPENING & SCRATCHING (高仿真 OS / 品牌 UI 復刻)
     ===================================================================== */
  var BRAND_SVG = {
    apple: '<svg width="16" height="19" viewBox="0 0 170 170" fill="currentColor"><path d="M150.4 130.3c-3.4 7.7-5 11.1-9.4 17.9-6.1 9.3-14.7 20.9-25.4 21-9.5.1-11.9-6.2-24.7-6.1-12.8.1-15.5 6.2-25 6.1-10.7-.1-18.8-10.6-24.9-19.9-17-25.9-18.8-56.3-8.3-72.4 7.4-11.4 19.2-18.1 30.2-18.1 11.3 0 18.4 6.2 27.7 6.2 9.1 0 14.6-6.2 27.6-6.2 9.8 0 20.2 5.4 27.6 14.6-24.2 13.3-20.3 47.9 4.6 56.9zM119.3 31.1c5.2-6.7 9.1-16.1 7.7-25.6-8.4.6-18.3 5.9-24 12.9-5.2 6.3-9.5 15.9-7.9 25.1 9.2.3 18.9-5.2 24.2-12.4z"/></svg>',
    phone: '<svg width="30" height="30" viewBox="0 0 24 24" fill="currentColor"><path d="M6.62 10.79a15.05 15.05 0 0 0 6.59 6.59l2.2-2.2a1 1 0 0 1 1.01-.24c1.12.37 2.33.57 3.58.57a1 1 0 0 1 1 1V20a1 1 0 0 1-1 1C10.61 21 3 13.39 3 4a1 1 0 0 1 1-1h3.5a1 1 0 0 1 1 1c0 1.25.2 2.46.57 3.58a1 1 0 0 1-.25 1.01l-2.2 2.2z"/></svg>',
    bolt: '<svg class="magsafe-bolt" viewBox="0 0 24 24" fill="currentColor"><path d="M13 2L4.5 13.5h6L9.5 22l9.5-12h-6L13 2z"/></svg>',
    line: '<svg width="38" height="38" viewBox="0 0 38 38"><rect width="38" height="38" rx="9" fill="#06C755"/><path d="M19 9C12.9 9 8 13 8 17.9c0 4.4 3.9 8.1 9.2 8.8.4.1.8.3.9.6.1.3.1.8 0 1.2l-.2 1.2c-.1.4-.3 1.5 1.3.8 1.6-.7 8.5-5 11.6-8.6C32.9 19.6 30 9 19 9z" fill="#fff"/><text x="19" y="20.4" text-anchor="middle" fill="#06C755" font-family="-apple-system,sans-serif" font-weight="900" font-size="7.5">LINE</text></svg>',
    sms: '<svg width="38" height="38" viewBox="0 0 38 38"><rect width="38" height="38" rx="9" fill="#34C759"/><path d="M19 9.5c-5.8 0-10.5 3.9-10.5 8.7 0 2.7 1.5 5.1 3.8 6.7-.2 1.4-.9 2.7-1.6 3.5 1.9-.1 3.8-.8 5.2-1.7 1 .2 2 .4 3.1.4 5.8 0 10.5-3.9 10.5-8.7S24.8 9.5 19 9.5z" fill="#fff"/></svg>',
    findMy: '<svg width="38" height="38" viewBox="0 0 38 38"><rect width="38" height="38" rx="9" fill="#1C1C1E"/><circle cx="19" cy="19" r="13.5" fill="#30D158" opacity="0.28"/><circle cx="19" cy="19" r="9.5" fill="#30D158" opacity="0.55"/><path d="M19 19 L28 9 A14 14 0 0 1 32 19 Z" fill="#0A84FF" opacity="0.5"/><circle cx="19" cy="19" r="4.5" fill="#0A84FF" stroke="#fff" stroke-width="1.8"/></svg>',
    threads: '<svg width="38" height="38" viewBox="0 0 38 38"><rect width="38" height="38" rx="9" fill="#000"/><text x="19" y="25.5" text-anchor="middle" fill="#fff" font-family="-apple-system,sans-serif" font-weight="700" font-size="22">@</text></svg>',
    uberEats: '<svg width="38" height="38" viewBox="0 0 38 38"><rect width="38" height="38" rx="9" fill="#000"/><text x="19" y="17" text-anchor="middle" fill="#fff" font-family="-apple-system,sans-serif" font-weight="800" font-size="9.5">Uber</text><text x="19" y="27.5" text-anchor="middle" fill="#06C167" font-family="-apple-system,sans-serif" font-weight="800" font-size="10">Eats</text></svg>',
    airdrop: '<svg width="34" height="34" viewBox="0 0 36 36" fill="none" stroke="#0A84FF" stroke-width="2.4" stroke-linecap="round"><path d="M8.5 24.5a12.5 12.5 0 1 1 19 0"/><path d="M11.8 21.8a8.2 8.2 0 1 1 12.4 0"/><path d="M15 19.2a4.2 4.2 0 1 1 6 0"/><circle cx="18" cy="18" r="2.2" fill="#0A84FF" stroke="none"/></svg>',
    airpods: '<svg width="36" height="24" viewBox="0 0 44 28" fill="#fff"><rect x="4" y="4" width="11" height="10" rx="5"/><rect x="11" y="10" width="4" height="14" rx="2"/><circle cx="8" cy="9" r="1.5" fill="#1c1c1e"/><rect x="29" y="4" width="11" height="10" rx="5"/><rect x="29" y="10" width="4" height="14" rx="2"/><circle cx="36" cy="9" r="1.5" fill="#1c1c1e"/></svg>',
    claude: '<svg width="24" height="24" viewBox="0 0 24 24" fill="currentColor"><path d="M12 2l1.6 6.4 5.2-4-2.7 6 6.2 1.6-6.2 1.6 2.7 6-5.2-4L12 22l-1.6-6.4-5.2 4 2.7-6L1.7 12l6.2-1.6-2.7-6 5.2 4z"/></svg>',
    recaptcha: '<svg width="28" height="28" viewBox="0 0 32 32"><path d="M16 4a12 12 0 0 1 10.4 6H22l5.8 5.2L30 7.6l-2.1 1.6A14 14 0 0 0 16 2z" fill="#1C3AA9"/><path d="M28 16a12 12 0 0 1-12 12v-4a8 8 0 0 0 8-8z" fill="#4285F4"/><path d="M4 16a12 12 0 0 0 12 12l-1-4a8 8 0 0 1-7-8h3.5L6.2 10.5 1 16z" fill="#ABABAB"/></svg>',
    sadTab: '<svg width="52" height="52" viewBox="0 0 48 48" fill="none" stroke="#5f6368" stroke-width="2.5" stroke-linejoin="round"><path d="M8 6h22l10 10v26H8z"/><path d="M30 6v10h10"/><circle cx="18" cy="24" r="1.6" fill="#5f6368"/><circle cx="29" cy="24" r="1.6" fill="#5f6368"/><path d="M17 34c2-2.6 10-2.6 12 0" stroke-linecap="round"/></svg>',
    turnRight: '<svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M9 20V9a3 3 0 0 1 3-3h7"/><path d="M15 2l4 4-4 4"/></svg>',
    mic: '<svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor"><path d="M12 14a3 3 0 0 0 3-3V5a3 3 0 0 0-6 0v6a3 3 0 0 0 3 3zm5-3a5 5 0 0 1-10 0H5a7 7 0 0 0 6 6.92V21h2v-3.08A7 7 0 0 0 19 11h-2z"/></svg>',
    battery1: '<svg width="24" height="12" viewBox="0 0 26 12" fill="none"><rect x="1" y="1" width="21" height="10" rx="2.5" stroke="#ff453a" stroke-width="1.4"/><rect x="3" y="3" width="2.8" height="6" rx="1" fill="#ff453a"/><path d="M24 4v4" stroke="#ff453a" stroke-width="1.8" stroke-linecap="round"/></svg>',
    wifi: '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M5 12.55a11 11 0 0 1 14.08 0"/><path d="M8.53 16.11a6 6 0 0 1 6.95 0"/><circle cx="12" cy="20" r="1.2" fill="currentColor" stroke="none"/></svg>',
    bt: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M6.5 6.5l11 11L12 22V2l5.5 4.5-11 11"/></svg>',
    plane: '<svg width="21" height="21" viewBox="0 0 24 24" fill="currentColor"><path d="M21 16v-2l-8-5V3.5a1.5 1.5 0 0 0-3 0V9l-8 5v2l8-2.5V19l-2 1.5V22l3.5-1 3.5 1v-1.5L13 19v-5.5l8 2.5z"/></svg>',
    cell: '<svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor"><rect x="3" y="16" width="3" height="5" rx="1"/><rect x="8.5" y="12" width="3" height="9" rx="1"/><rect x="14" y="8" width="3" height="13" rx="1"/><rect x="19.5" y="4" width="3" height="17" rx="1"/></svg>',
    sun: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M4.93 19.07l1.41-1.41M17.66 6.34l1.41-1.41"/></svg>',
    vol: '<svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor"><path d="M3 9v6h4l5 5V4L7 9H3zm13.5 3A4.5 4.5 0 0 0 14 7.97v8.05c1.48-.73 2.5-2.25 2.5-4.02z"/></svg>',
    lens: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke-width="2.6" stroke-linecap="round"><path d="M7 3H5a2 2 0 0 0-2 2v2" stroke="#4285F4"/><path d="M17 3h2a2 2 0 0 1 2 2v2" stroke="#EA4335"/><path d="M7 21H5a2 2 0 0 1-2-2v-2" stroke="#FBBC05"/><path d="M17 21h2a2 2 0 0 0 2-2v-2" stroke="#34A853"/><circle cx="12" cy="12" r="3.2" fill="#4285F4"/></svg>',
    starOutline: '<svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="#007AFF" stroke-width="1.6"><path d="M12 2l3.1 6.3 6.9 1-5 4.9 1.2 6.8L12 17.8 5.8 21 7 14.2 2 9.3l6.9-1z"/></svg>',
    starFill: '<svg width="28" height="28" viewBox="0 0 24 24" fill="#007AFF"><path d="M12 2l3.1 6.3 6.9 1-5 4.9 1.2 6.8L12 17.8 5.8 21 7 14.2 2 9.3l6.9-1z"/></svg>'
  };

  function showIosNotification(iconSvg, title, msg, timeLabel, duration, onTap) {
    var old = fxRoot.querySelector(".ios-notif");
    if (old) old.remove();
    var el = document.createElement("div");
    el.className = "ios-notif";
    el.innerHTML =
      '<div class="ios-app-icon">' + iconSvg + '</div>' +
      '<div class="ios-notif-body">' +
        '<div class="ios-notif-top"><span class="ios-notif-title">' + title + '</span><span class="ios-notif-time">' + (timeLabel || "現在") + '</span></div>' +
        '<div class="ios-notif-msg">' + msg + '</div>' +
      '</div>';
    fxRoot.appendChild(el);
    requestAnimationFrame(function () { el.classList.add("is-visible"); });

    var startY = 0;
    function dismiss() {
      el.classList.remove("is-visible");
      setTimeout(function () { if (el.parentNode) el.remove(); }, 340);
    }
    el.addEventListener("click", function () {
      if (onTap) onTap();
      dismiss();
    });
    el.addEventListener("touchstart", function (e) { startY = e.touches[0].clientY; }, { passive: true });
    el.addEventListener("touchend", function (e) {
      if (e.changedTouches[0].clientY - startY < -18) dismiss();
    }, { passive: true });
    addTimeout(dismiss, duration || 5000);
  }
  var YT_ADS = [
    { emoji: "🔮", title: "AI 算命大師：準到發毛", desc: "經大數據分析，你這一題有 97.4% 的機率會拼錯國名。", cta: "免費算下一題" },
    { emoji: "🧠", title: "一鍵清理大腦記憶體", desc: "地理課本都還給老師了嗎？立即升級 512GB 世界地圖外掛！", cta: "立即加速大腦" },
    { emoji: "🪙", title: "VIP 頂級刮卡硬幣特賣", desc: "嫌手指太累？只要 999 即可獲得純金電鑽刮刮樂神器！", cta: "了解更多" }
  ];

  function fxYouTubeAd(seconds, allowDouble) {
    if (tryBlockWithShield("yt_ad")) return;
    state.blockingFx = true;
    var ad = pickOne(YT_ADS);
    var totalSec = seconds || (3 + Math.floor(Math.random() * 3));
    var hasSecondAd = allowDouble && Math.random() < 0.35;
    var adIndex = 1;
    var adTotal = hasSecondAd ? 2 : 1;

    var el = document.createElement("div");
    el.className = "fx-backdrop yt-ad";
    el.innerHTML =
      '<div class="yt-topbar">' +
        '<span class="yt-ad-pill"><span class="yt-yellow-tag">廣告</span> <span id="ytAdNum">1/' + adTotal + '</span> · 贊助內容</span>' +
        '<span>ⓘ</span>' +
      '</div>' +
      '<div class="yt-stage">' +
        '<div class="yt-ad-emoji">' + ad.emoji + '</div>' +
        '<div class="yt-ad-title">' + ad.title + '</div>' +
        '<div class="yt-ad-desc">' + ad.desc + '</div>' +
        '<div class="yt-cta">' + ad.cta + '</div>' +
      '</div>' +
      '<div class="yt-bottom">' +
        '<button type="button" class="yt-skip-btn" id="ytSkipBtn" disabled>' + totalSec + ' 秒後可略過廣告</button>' +
        '<div class="yt-progress-track"><div class="yt-progress-fill" id="ytBar"></div></div>' +
      '</div>';
    fxRoot.appendChild(el);

    var skipBtn = el.querySelector("#ytSkipBtn");
    var bar = el.querySelector("#ytBar");
    var adNum = el.querySelector("#ytAdNum");
    var dodged = false;

    function startCountdown(sec) {
      var left = sec;
      var elapsed = 0;
      skipBtn.disabled = true;
      skipBtn.textContent = left + " 秒後可略過廣告";
      bar.style.width = "0%";
      var iv = setInterval(function () {
        if (state.finished) { clearInterval(iv); el.remove(); return; }
        elapsed += 0.2;
        bar.style.width = Math.min(100, (elapsed / sec) * 100) + "%";
        var rem = Math.ceil(sec - elapsed);
        if (rem > 0) {
          skipBtn.textContent = rem + " 秒後可略過廣告";
        } else {
          clearInterval(iv);
          skipBtn.disabled = false;
          skipBtn.textContent = "略過廣告 ▶|";
        }
      }, 200);
    }

    skipBtn.addEventListener("click", function () {
      if (skipBtn.disabled) return;
      if (!dodged) {
        dodged = true;
        skipBtn.style.right = "auto";
        skipBtn.style.left = "14px";
        skipBtn.style.bottom = "110px";
        skipBtn.textContent = "差一點！再點一次 ▶|";
        return;
      }
      if (adIndex < adTotal) {
        adIndex++;
        adNum.textContent = adIndex + "/" + adTotal;
        skipBtn.style.left = "";
        skipBtn.style.right = "14px";
        skipBtn.style.bottom = "";
        var ad2 = pickOne(YT_ADS);
        el.querySelector(".yt-ad-emoji").textContent = ad2.emoji;
        el.querySelector(".yt-ad-title").textContent = ad2.title;
        el.querySelector(".yt-ad-desc").textContent = ad2.desc;
        startCountdown(2);
        return;
      }
      el.remove();
      state.blockingFx = false;
    });

    startCountdown(totalSec);
  }

  function fxLineBossBanner() {
    if (tryBlockWithShield("line_boss")) return;
    var msgs = [
      { sender: "老闆", text: "明天早上有空嗎？有些事想跟你私下聊一下..." },
      { sender: "媽媽", text: "你出門有記得關瓦斯嗎？我剛好像聞到味道" },
      { sender: "HR 部門", text: "關於你這個月的出勤紀錄，麻煩有空回我一下" },
      { sender: "主管", text: "那個檔案你剛剛是不是傳錯群組了？？" }
    ];
    var m = pickOne(msgs);
    showIosNotification(BRAND_SVG.line, m.sender, m.text, "現在", 5500);
  }

  function fxStorageFull() {
    if (tryBlockWithShield("storage_full")) return;
    state.blockingFx = true;
    var el = document.createElement("div");
    el.className = "fx-backdrop ios-backdrop";
    el.innerHTML =
      '<div class="ios-dialog">' +
        '<div class="ios-dialog-body">' +
          '<div class="ios-dialog-title">儲存空間幾乎已滿</div>' +
          '<div class="ios-dialog-msg" id="stMsg">手機空間不足，無法載入高畫質線索圖片，請選擇處理方式。</div>' +
        '</div>' +
        '<div class="ios-dialog-actions">' +
          '<button type="button" class="ios-btn" id="stManage">管理儲存空間</button>' +
          '<button type="button" class="ios-btn is-bold" id="stLow">降為 144p</button>' +
        '</div>' +
      '</div>';
    fxRoot.appendChild(el);

    el.querySelector("#stManage").addEventListener("click", function () {
      el.querySelector("#stMsg").textContent = "真的清不出空間了啦！先降畫質繼續猜吧 😭";
    });
    el.querySelector("#stLow").addEventListener("click", function () {
      el.remove();
      state.blockingFx = false;
      cardStage.classList.add("fx-blur144");
      showToast("📉 畫質已降至 144p（8 秒後恢復）", "warn", 2600);
      addTimeout(function () { cardStage.classList.remove("fx-blur144"); }, 8000);
    });
  }

  function fxCookieWall() {
    if (tryBlockWithShield("cookie_wall")) return;
    state.blockingFx = true;
    var lorem =
      "We value your privacy. By continuing to scratch this mystery postcard, you acknowledge that our 1,428 advertising partners may process your finger friction metrics, coin wear-and-tear telemetry, and geographical guesswork entropy.\n\n" +
      "Section 1. Essential Scratch Cookies: Strictly necessary to verify you are actually using a human finger and not a trained pigeon.\n\n" +
      "Section 2. Nostalgia & Confusion Analytics: Used to measure how long it takes before you realize which country this is.\n\n" +
      "Section 3. Third-Party Tourist Traps: Partners may offer unsolicited opinions about croissants, pyramids, and trams.\n\n" +
      "Section 4. Legal Scroll Verification: Yes, we really hid the Accept button behind scrolling all the way down here. Almost there...\n\n" +
      "Section 5. Congratulations! You reached the bottom of our European Cookie Consent Wall. Click the button below immediately!";

    var el = document.createElement("div");
    el.className = "fx-backdrop cookie-backdrop";
    el.innerHTML =
      '<div class="cookie-sheet">' +
        '<div style="font-size:18px;font-weight:900;">🍪 我們重視您的隱私權</div>' +
        '<div style="font-size:12px;color:#6b7280;margin-top:4px;">請詳閱完整條款並捲動至最底部才能繼續遊戲</div>' +
        '<div class="cookie-scroll" id="ckScroll">' + lorem.replace(/\n/g, "<br>") + '</div>' +
        '<button type="button" class="cookie-accept-btn" id="ckBtn" disabled>請先捲動條款至最底部...</button>' +
      '</div>';
    fxRoot.appendChild(el);

    var scroller = el.querySelector("#ckScroll");
    var btn = el.querySelector("#ckBtn");
    function checkBottom() {
      if (scroller.scrollTop + scroller.clientHeight >= scroller.scrollHeight - 24) {
        btn.disabled = false;
        btn.textContent = "全部同意並繼續猜題";
      }
    }
    scroller.addEventListener("scroll", checkBottom);
    btn.addEventListener("click", function () {
      if (btn.disabled) return;
      el.remove();
      state.blockingFx = false;
    });
  }

  function fxLoading99() {
    if (tryBlockWithShield("loading_99")) return;
    state.blockingFx = true;
    var taps = 0;
    var needed = 6;
    var el = document.createElement("div");
    el.className = "fx-backdrop ios-backdrop";
    el.innerHTML =
      '<div class="loading99-box">' +
        '<div class="spinner-ring"></div>' +
        '<div style="font-size:16px;font-weight:800;">AI 算力過載，圖片渲染中... (99%)</div>' +
        '<div style="font-size:13px;color:rgba(255,255,255,0.7);">伺服器卡住了！狂點下方按鈕手動幫 AI 發電</div>' +
        '<button type="button" class="tap-boost-btn" id="boostBtn">⚡ 手動發電加速 (0/' + needed + ')</button>' +
      '</div>';
    fxRoot.appendChild(el);

    function done() {
      if (el.parentNode) el.remove();
      state.blockingFx = false;
    }

    var btn = el.querySelector("#boostBtn");
    btn.addEventListener("click", function () {
      taps++;
      btn.textContent = "⚡ 手動發電加速 (" + taps + "/" + needed + ")";
      if (taps >= needed) done();
    });
    addTimeout(done, 6500);
  }

  function fxConfirmHell() {
    if (tryBlockWithShield("confirm_hell")) return;
    state.blockingFx = true;
    var step = 0;
    var steps = [
      { title: "系統確認 (1/3)", msg: "確定要繼續看這張圖嗎？", swap: false },
      { title: "再次確認 (2/3)", msg: "真的確定嗎？這題沒那麼簡單喔！", swap: true },
      { title: "最後確認 (3/3)", msg: "好吧，最後一次確認，你準備好了嗎？", swap: false }
    ];

    var el = document.createElement("div");
    el.className = "fx-backdrop ios-backdrop";
    fxRoot.appendChild(el);

    function render() {
      var cur = steps[step];
      var cancelBtn = '<button type="button" class="ios-btn is-danger" data-act="no">取消</button>';
      var okBtn = '<button type="button" class="ios-btn is-bold" data-act="yes">確定</button>';
      el.innerHTML =
        '<div class="ios-dialog">' +
          '<div class="ios-dialog-body">' +
            '<div class="ios-dialog-title">' + cur.title + '</div>' +
            '<div class="ios-dialog-msg">' + cur.msg + '</div>' +
          '</div>' +
          '<div class="ios-dialog-actions">' +
            (cur.swap ? okBtn + cancelBtn : cancelBtn + okBtn) +
          '</div>' +
        '</div>';

      el.querySelector('[data-act="no"]').addEventListener("click", function () {
        step = 0;
        render();
      });
      el.querySelector('[data-act="yes"]').addEventListener("click", function () {
        step++;
        if (step >= steps.length) {
          el.remove();
          state.blockingFx = false;
        } else {
          render();
        }
      });
    }
    render();
  }

  function fxTinyXAd() {
    if (tryBlockWithShield("tiny_x_ad")) return;
    state.blockingFx = true;
    var fakeTapped = false;
    var el = document.createElement("div");
    el.className = "fx-backdrop ios-backdrop";
    el.innerHTML =
      '<div class="game-ad-card">' +
        '<button type="button" class="tiny-x-btn" id="tinyX">✕</button>' +
        '<div style="font-size:44px;margin-bottom:6px;">⚔️</div>' +
        '<div style="font-size:23px;font-weight:900;text-shadow:0 2px 8px rgba(0,0,0,0.4);">一刀 999 猜國家</div>' +
        '<div style="font-size:14px;margin:10px 0 16px;opacity:0.95;" id="gameAdSub">開局就送 SSR 指南針！一秒通關不是夢！</div>' +
        '<div style="display:inline-block;padding:10px 24px;border-radius:999px;background:#fde047;color:#7c2d12;font-weight:900;font-size:15px;">立即領取神裝</div>' +
      '</div>';
    fxRoot.appendChild(el);

    var xBtn = el.querySelector("#tinyX");
    var sub = el.querySelector("#gameAdSub");
    el.querySelector(".game-ad-card").addEventListener("click", function (e) {
      if (e.target === xBtn && fakeTapped) return;
      if (!fakeTapped) {
        fakeTapped = true;
        sub.textContent = "🎉 感謝預約下載《一刀 999 猜國家》！正在導向商店...";
        setTimeout(function () {
          xBtn.classList.add("is-real");
          sub.textContent = "好啦騙你的，右上角現在可以關了 😜";
        }, 1100);
      }
    });
    xBtn.addEventListener("click", function (e) {
      if (!fakeTapped) return; // let first click trigger the misclick prank
      e.stopPropagation();
      el.remove();
      state.blockingFx = false;
    });
  }

  function fxFakeCrash() {
    if (tryBlockWithShield("fake_crash")) return;
    state.blockingFx = true;
    var el = document.createElement("div");
    el.className = "fx-backdrop crash-screen";
    el.innerHTML =
      '<div class="crash-icon">' + BRAND_SVG.sadTab + '</div>' +
      '<div style="font-size:22px;font-weight:700;letter-spacing:-0.01em;">喔，糟糕！</div>' +
      '<div style="font-size:14px;color:#5f6368;line-height:1.55;">顯示這個網頁時發生錯誤。<br><span style="font-family:monospace;font-size:12.5px;">錯誤代碼：STATUS_TOO_SMART</span><br>正在嘗試自動重新載入...</div>' +
      '<div class="crash-bar-wrap"><div class="crash-bar" id="crashBar"></div></div>';
    fxRoot.appendChild(el);

    var bar = el.querySelector("#crashBar");
    var p = 0;
    var iv = setInterval(function () {
      p += 6;
      bar.style.width = Math.min(100, p) + "%";
      if (p >= 100) {
        clearInterval(iv);
        el.remove();
        state.blockingFx = false;
        showToast("😜 嚇到了吧！你的刮卡進度完全沒不見！", "", 2200);
      }
    }, 150);
  }

  function fxPrivacyDim() {
    if (tryBlockWithShield("privacy_dim")) return;
    state.blockingFx = true;
    var el = document.createElement("div");
    el.className = "fx-backdrop privacy-screen";
    el.innerHTML =
      '<div style="font-size:18px;font-weight:800;color:#fff;">👀 偵測到旁邊有人在偷看！</div>' +
      '<div style="font-size:13px;color:rgba(255,255,255,0.72);">已自動開啟防窺暗屏，請長按指紋 1.5 秒驗證本人</div>' +
      '<button type="button" class="fp-btn" id="fpBtn">☝️</button>' +
      '<div class="fp-progress"><div class="fp-progress-fill" id="fpFill"></div></div>';
    fxRoot.appendChild(el);

    var fpBtn = el.querySelector("#fpBtn");
    var fpFill = el.querySelector("#fpFill");
    var holdStart = 0;
    var raf = 0;

    function tick() {
      if (!holdStart) return;
      var pct = Math.min(100, ((performance.now() - holdStart) / 1400) * 100);
      fpFill.style.width = pct + "%";
      if (pct >= 100) {
        holdStart = 0;
        el.remove();
        state.blockingFx = false;
        return;
      }
      raf = requestAnimationFrame(tick);
    }

    fpBtn.addEventListener("pointerdown", function (e) {
      e.preventDefault();
      holdStart = performance.now();
      fpBtn.classList.add("is-holding");
      tick();
    });
    function cancelHold() {
      holdStart = 0;
      cancelAnimationFrame(raf);
      fpBtn.classList.remove("is-holding");
      fpFill.style.width = "0%";
    }
    fpBtn.addEventListener("pointerup", cancelHold);
    fpBtn.addEventListener("pointercancel", cancelHold);
    fpBtn.addEventListener("pointerleave", cancelHold);
  }

  function fxSprayHeal() {
    if (tryBlockWithShield("spray_heal")) return;
    silverCtx.save();
    silverCtx.globalCompositeOperation = "source-over";
    silverCtx.globalAlpha = 0.96;
    silverCtx.strokeStyle = "#b9c0cb";
    silverCtx.lineCap = "round";
    for (var i = 0; i < 6; i++) {
      silverCtx.lineWidth = 34 + Math.random() * 26;
      silverCtx.beginPath();
      var sx = Math.random() * CANVAS_W;
      var sy = Math.random() * CANVAS_H;
      silverCtx.moveTo(sx, sy);
      silverCtx.lineTo(sx + (Math.random() - 0.5) * 320, sy + (Math.random() - 0.5) * 320);
      silverCtx.stroke();
    }
    silverCtx.restore();
    showToast("🧹 清潔工路過，順手幫你把剛刮開的銀漆補回去一半！", "warn", 2600);
  }

  function fxToothpick() {
    if (tryBlockWithShield("toothpick")) return;
    var prevR = state.brushRadius;
    state.brushRadius = 4;
    showToast("🥢 硬幣縮小術！筆刷變成牙籤（10 秒）", "warn", 2600);
    addTimeout(function () {
      state.brushRadius = Math.max(prevR, 12);
    }, 10000);
  }

  function fxDebrisStorm() {
    if (tryBlockWithShield("debris_storm")) return;
    state.blockingFx = true;
    var el = document.createElement("div");
    el.className = "debris-layer";
    var chips = [];
    for (var i = 0; i < 36; i++) {
      var c = document.createElement("div");
      c.className = "debris-chip";
      var sz = 16 + Math.random() * 34;
      c.style.width = sz + "px";
      c.style.height = (sz * (0.5 + Math.random() * 0.6)) + "px";
      c.style.left = (8 + Math.random() * 80) + "%";
      c.style.top = (10 + Math.random() * 72) + "%";
      c.style.transform = "rotate(" + Math.floor(Math.random() * 360) + "deg)";
      el.appendChild(c);
      chips.push(c);
    }
    var pill = document.createElement("div");
    pill.className = "debris-pill";
    var hits = 0;
    var needed = 5;
    pill.textContent = "💨 刮刮樂銀屑擋住畫面！搖晃手機或連點 5 下吹走 (0/5)";
    el.appendChild(pill);
    fxRoot.appendChild(el);

    function blowStep() {
      hits++;
      pill.textContent = "💨 搖晃手機或連點吹走銀屑 (" + Math.min(hits, needed) + "/" + needed + ")";
      var perStep = Math.ceil(chips.length / needed);
      for (var k = (hits - 1) * perStep; k < hits * perStep && k < chips.length; k++) {
        chips[k].style.transform = "translate(" + ((Math.random() - 0.5) * 260) + "px, -220px) rotate(180deg)";
        chips[k].style.opacity = "0";
      }
      if (hits >= needed) {
        window.removeEventListener("devicemotion", onMotion);
        setTimeout(function () {
          if (el.parentNode) el.remove();
          state.blockingFx = false;
        }, 260);
      }
    }

    var lastShake = 0;
    function onMotion(ev) {
      var acc = ev.accelerationIncludingGravity;
      if (!acc) return;
      var mag = Math.abs(acc.x || 0) + Math.abs(acc.y || 0) + Math.abs(acc.z || 0);
      if (mag > 26 && performance.now() - lastShake > 350) {
        lastShake = performance.now();
        blowStep();
      }
    }
    window.addEventListener("devicemotion", onMotion);
    el.addEventListener("click", blowStep);
  }

  function fxGrayscaleOrInvert() {
    if (tryBlockWithShield("filter")) return;
    var isInv = Math.random() < 0.45;
    var cls = isInv ? "fx-invert" : "fx-grayscale";
    cardStage.classList.add(cls);
    showToast(isInv ? "🌈 畫面誤觸負片反相濾鏡（12 秒）" : "📺 彩色墨水用完！切換黑白復古模式（12 秒）", "warn", 2500);
    addTimeout(function () { cardStage.classList.remove(cls); }, 12000);
  }

  function fxScreenShake() {
    if (tryBlockWithShield("shake")) return;
    cardStage.classList.add("is-shaking");
    showToast("🫨 發生規模 7.0 手震干擾（7 秒）！", "warn", 2200);
    addTimeout(function () { cardStage.classList.remove("is-shaking"); }, 7000);
  }

  function fxThanksScratch() {
    if (tryBlockWithShield("thanks_scratch")) return;
    state.blockingFx = true;
    var el = document.createElement("div");
    el.className = "fx-backdrop ios-backdrop";
    el.innerHTML =
      '<div class="ios-dialog">' +
        '<div class="ios-dialog-body">' +
          '<div class="ios-dialog-title">🎉 銘謝惠顧！</div>' +
          '<div class="ios-dialog-msg">恭喜刮中隱藏彩蛋：【免費觀賞 3 秒廣告】乙次！</div>' +
        '</div>' +
        '<div class="ios-dialog-actions">' +
          '<button type="button" class="ios-btn is-bold" id="thxOk">含淚領獎</button>' +
        '</div>' +
      '</div>';
    fxRoot.appendChild(el);
    el.querySelector("#thxOk").addEventListener("click", function () {
      el.remove();
      state.blockingFx = false;
      fxYouTubeAd(3, false);
    });
  }

  function fxMomCall() {
    if (tryBlockWithShield("mom_call")) return;
    state.blockingFx = true;
    isDrawing = false;
    activePointerId = null;
    lastPt = null;
    answerInput.blur();
    if (navigator.vibrate) navigator.vibrate([260, 180, 260, 180, 260]);

    var el = document.createElement("div");
    el.className = "fx-backdrop mom-call";
    el.innerHTML =
      '<div class="mom-call-head">' +
        '<div class="mom-poster-avatar">母</div>' +
        '<div class="mom-call-sub">行動電話</div>' +
        '<div class="mom-call-name">阿母</div>' +
        '<div class="mom-call-status" id="momStatus">未接第 3 通</div>' +
      '</div>' +
      '<div style="width:100%;display:flex;flex-direction:column;align-items:center;">' +
        '<div class="mom-mini-row" id="momMini">' +
          '<button type="button" class="mom-mini-btn" id="momRemind"><svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor"><path d="M12 22a2 2 0 0 0 2-2h-4a2 2 0 0 0 2 2zm6-6v-5a6 6 0 1 0-12 0v5l-2 2v1h16v-1l-2-2z"/></svg><span>提醒我</span></button>' +
          '<button type="button" class="mom-mini-btn" id="momMsg"><svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor"><path d="M20 2H4a2 2 0 0 0-2 2v18l4-4h14a2 2 0 0 0 2-2V4a2 2 0 0 0-2-2z"/></svg><span>訊息</span></button>' +
        '</div>' +
        '<div class="mom-call-btns" id="momBtns">' +
          '<div class="mom-btn-wrap">' +
            '<button type="button" class="mom-circle decline" id="momDecline">' + BRAND_SVG.phone + '</button>' +
            '<span>拒絕</span>' +
          '</div>' +
          '<div class="mom-btn-wrap">' +
            '<button type="button" class="mom-circle accept" id="momAccept">' + BRAND_SVG.phone + '</button>' +
            '<span>接聽</span>' +
          '</div>' +
        '</div>' +
      '</div>';
    fxRoot.appendChild(el);

    function hangup() {
      if (el.parentNode) el.remove();
      state.blockingFx = false;
    }

    el.querySelector("#momRemind").addEventListener("click", function () {
      el.querySelector("#momStatus").textContent = "阿母：還敢提醒？趕快接電話！";
    });
    el.querySelector("#momMsg").addEventListener("click", function () {
      el.querySelector("#momStatus").textContent = "已回覆「我在猜國家啦！」";
    });
    el.querySelector("#momDecline").addEventListener("click", function () {
      hangup();
      showToast("😱 你居然敢掛阿母電話！", "warn", 1800);
    });

    el.querySelector("#momAccept").addEventListener("click", function () {
      el.querySelector("#momStatus").textContent = "00:01  「啊你出門瓦斯有關嗎？沒事啦掛了喔！」";
      el.querySelector("#momBtns").style.visibility = "hidden";
      el.querySelector("#momMini").style.visibility = "hidden";
      setTimeout(hangup, 1700);
    });
  }

  /* =====================================================================
     10B. PHYSICAL & MODERN MOBILE DISTRACTIONS (8 NEW)
     ===================================================================== */
  function fxGravityDrift() {
    if (tryBlockWithShield("gravity_drift")) return;
    cardStage.classList.remove("fx-drift");
    void cardStage.offsetWidth;
    cardStage.classList.add("fx-drift");
    showToast("🧲 磁力失控！畫面正在冰面上漂移（9 秒）...", "warn", 2200);
    addTimeout(function () { cardStage.classList.remove("fx-drift"); }, 9000);
  }

  function fxRaindrops() {
    var wrap = document.createElement("div");
    wrap.className = "m-card-layer";
    for (var i = 0; i < 24; i++) {
      var d = document.createElement("div");
      d.className = "p-rain-drop";
      var sz = 10 + Math.random() * 18;
      d.style.width = sz + "px";
      d.style.height = (sz * 1.25) + "px";
      d.style.left = (4 + Math.random() * 90) + "%";
      d.style.top = (Math.random() * 45) + "%";
      d.style.animationDuration = (3.4 + Math.random() * 3.2) + "s";
      d.style.animationDelay = (Math.random() * 2.4) + "s";
      wrap.appendChild(d);
    }
    addCardMicroEl(wrap, 9200);
    showToast("🌧️ 下雨了！水滴正在螢幕上滑落...", "", 2200);
  }

  function fxFlashlight() {
    if (tryBlockWithShield("flashlight")) return;
    if (state.flashlightEl && state.flashlightEl.parentNode) state.flashlightEl.remove();
    var el = document.createElement("div");
    el.className = "p-flashlight";
    el.style.setProperty("--fx", "50%");
    el.style.setProperty("--fy", "45%");
    cardStage.appendChild(el);
    state.flashlightEl = el;
    showToast("🔦 現場停電！用手指當手電筒照亮畫面（12 秒）", "warn", 2400);
    addTimeout(function () {
      if (state.flashlightEl === el) {
        if (el.parentNode) el.remove();
        state.flashlightEl = null;
      }
    }, 12000);
  }

  function fxIceFrost() {
    if (tryBlockWithShield("ice_frost")) return;
    if (state.frostEl && state.frostEl.parentNode) state.frostEl.remove();
    var el = document.createElement("div");
    el.className = "p-frost";
    cardStage.appendChild(el);
    state.frostEl = el;
    state.frostHeat = 0;
    showToast("🧊 螢幕結霜了！快用手指來回搓揉融冰！", "warn", 2400);
    addTimeout(function () {
      if (state.frostEl === el) {
        if (el.parentNode) el.remove();
        state.frostEl = null;
      }
    }, 11000);
  }

  function fxReverseTouch() {
    if (tryBlockWithShield("reverse_touch")) return;
    state.reverseTouch = true;
    showToast("🌀 觸控左右反轉！刮左邊會開右邊（9 秒）", "warn", 2400);
    addTimeout(function () { state.reverseTouch = false; }, 9000);
  }

  function fxDynamicIsland() {
    var modes = [
      {
        html:
          '<div style="display:flex;align-items:center;gap:9px;">' +
            '<div class="di-art" style="background:#06c167;font-size:11px;font-weight:900;color:#000;">Uber</div>' +
            '<div style="text-align:left;line-height:1.2;"><div style="font-size:12.5px;font-weight:700;">外送員距離 80m</div><div style="font-size:10.5px;color:#86efac;">餐點：這題的提示</div></div>' +
          '</div>' +
          '<span style="color:#30d158;font-size:12px;font-weight:800;">1 分鐘</span>'
      },
      {
        html:
          '<div style="display:flex;align-items:center;gap:9px;">' +
            '<div class="di-art"><svg width="14" height="14" viewBox="0 0 24 24" fill="#fff"><path d="M9 18V5l12-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="18" cy="16" r="3"/></svg></div>' +
            '<div style="text-align:left;line-height:1.2;"><div style="font-size:12.5px;font-weight:700;">猜不出來.mp3</div><div style="font-size:10.5px;color:#a1a1aa;">隔壁已經舉手</div></div>' +
          '</div>' +
          '<div class="p-eq"><span></span><span></span><span></span><span></span></div>'
      },
      {
        html:
          '<div style="display:flex;align-items:center;gap:9px;">' +
            '<div class="di-art" style="background:#ff9f0a;color:#000;font-weight:900;font-size:11px;">⏱</div>' +
            '<span style="font-size:12.5px;font-weight:700;">計時器進行中</span>' +
          '</div>' +
          '<span style="color:#ff9f0a;font-family:ui-monospace,monospace;font-size:13px;font-weight:800;">00:09</span>'
      }
    ];
    var m = pickOne(modes);
    var el = document.createElement("div");
    el.className = "p-island";
    el.innerHTML = m.html;
    fxRoot.appendChild(el);
    requestAnimationFrame(function () { el.classList.add("is-open"); });
    addTimeout(function () {
      el.classList.remove("is-open");
      setTimeout(function () { if (el.parentNode) el.remove(); }, 340);
    }, 4200);
  }

  function fxControlCenter() {
    if (tryBlockWithShield("control_center")) return;
    var el = document.createElement("div");
    el.className = "p-cc-sheet";
    el.innerHTML =
      '<div class="cc-layout">' +
        '<div class="cc-box cc-conn-grid">' +
          '<div class="cc-circle">' + BRAND_SVG.plane + '</div>' +
          '<div class="cc-circle green">' + BRAND_SVG.cell + '</div>' +
          '<div class="cc-circle blue">' + BRAND_SVG.wifi + '</div>' +
          '<div class="cc-circle blue">' + BRAND_SVG.bt + '</div>' +
        '</div>' +
        '<div class="cc-sliders">' +
          '<div class="cc-vslider"><div class="cc-vslider-fill" style="height:76%;"></div><div class="cc-vslider-icon">' + BRAND_SVG.sun + '</div></div>' +
          '<div class="cc-vslider"><div class="cc-vslider-fill" style="height:48%;"></div><div class="cc-vslider-icon">' + BRAND_SVG.vol + '</div></div>' +
        '</div>' +
      '</div>' +
      '<div style="text-align:center;font-size:11.5px;color:rgba(255,255,255,0.55);margin-top:12px;">誤觸控制中心・點擊或上滑收起</div>' +
      '<div class="p-cc-handle"></div>';
    fxRoot.appendChild(el);
    requestAnimationFrame(function () { el.classList.add("is-open"); });
    var startY = 0;
    function closeCC() {
      el.classList.remove("is-open");
      setTimeout(function () { if (el.parentNode) el.remove(); }, 340);
    }
    el.addEventListener("click", closeCC);
    el.addEventListener("touchstart", function (e) { startY = e.touches[0].clientY; }, { passive: true });
    el.addEventListener("touchend", function (e) {
      if (e.changedTouches[0].clientY - startY < -18) closeCC();
    }, { passive: true });
    addTimeout(closeCC, 8000);
  }

  function fxSoapBubbles() {
    for (var i = 0; i < 12; i++) {
      (function (idx) {
        addTimeout(function () {
          var b = document.createElement("div");
          b.className = "p-bubble";
          var sz = 36 + Math.random() * 44;
          b.style.width = sz + "px";
          b.style.height = sz + "px";
          b.style.left = (6 + Math.random() * 82) + "vw";
          b.style.bottom = (-10 - Math.random() * 10) + "vh";
          var dur = 3.4 + Math.random() * 2.4;
          b.style.animationDuration = dur + "s";
          b.addEventListener("pointerdown", function (e) {
            e.stopPropagation();
            b.style.transform = "scale(1.5)";
            b.style.opacity = "0";
            setTimeout(function () { if (b.parentNode) b.remove(); }, 140);
          });
          fxRoot.appendChild(b);
          setTimeout(function () { if (b.parentNode) b.remove(); }, dur * 1000 + 150);
        }, idx * 220);
      })(i);
    }
  }

  /* =====================================================================
     11. PRANK EFFECTS — INPUT & SUBMIT (100% Chinese IME safe!)
     ===================================================================== */
  function fxFakeVipMic() {
    if (tryBlockWithShield("vip_mic")) return;
    answerInput.blur();
    state.blockingFx = true;
    var el = document.createElement("div");
    el.className = "fx-backdrop ios-backdrop";
    el.innerHTML =
      '<div class="vip-mic-card">' +
        '<div style="font-size:12px;letter-spacing:0.12em;color:#f9a8d4;font-weight:800;">VIP 專屬快速通關</div>' +
        '<div style="font-size:19px;font-weight:900;">不用打字！請大聲喊出答案</div>' +
        '<div style="font-size:13px;color:rgba(255,255,255,0.8);" id="micStatus">按住下方麥克風 1.5 秒並對手機喊出國家名稱</div>' +
        '<button type="button" class="vip-mic-btn" id="micBtn">🎤</button>' +
      '</div>';
    fxRoot.appendChild(el);

    var btn = el.querySelector("#micBtn");
    var st = el.querySelector("#micStatus");
    var timer = null;
    var revealed = false;

    function finishPrank() {
      if (revealed) return;
      revealed = true;
      btn.classList.remove("is-listening");
      st.textContent = "😜 哈哈騙你的！麥克風根本沒開，請乖乖打字！";
      setTimeout(function () {
        el.remove();
        state.blockingFx = false;
        answerInput.focus();
      }, 1500);
    }

    btn.addEventListener("pointerdown", function (e) {
      e.preventDefault();
      if (revealed) return;
      btn.classList.add("is-listening");
      st.textContent = "🔊 收音中... 再大聲一點！全場都還沒聽到！";
      timer = setTimeout(finishPrank, 1400);
    });
    btn.addEventListener("pointerup", function () {
      if (timer) clearTimeout(timer);
      if (!revealed) finishPrank();
    });
  }

  function onInputFocus() {
    if (!state.started || state.finished || state.focusFxDone || state.blockingFx) return;
    state.focusFxDone = true;
    var r = Math.random();
    if (r < 0.20) {
      // Invisible ink (auto restores after 10s or on submit)
      answerInput.classList.add("fx-invisible");
      showToast("👻 隱形墨水已啟動！盲打時間（10 秒）！", "warn", 2200);
      addTimeout(function () { answerInput.classList.remove("fx-invisible"); }, 10000);
    } else if (r < 0.38) {
      // Password mask mode via CSS (-webkit-text-security) so Chinese IME stays 100% usable!
      if (window.CSS && CSS.supports && CSS.supports("-webkit-text-security", "disc")) {
        answerInput.classList.add("fx-passmask");
      } else {
        answerInput.classList.add("fx-invisible");
      }
      showToast("🔒 防偷窺密碼輸入模式已啟用（12 秒）！", "warn", 2200);
      addTimeout(function () {
        answerInput.classList.remove("fx-passmask");
        answerInput.classList.remove("fx-invisible");
      }, 12000);
    } else if (r < 0.56) {
      fxFakeVipMic();
    } else if (r < 0.70) {
      state.evaporateActive = true;
      showToast("💨 注意！文字停頓 1.6 秒未送出會自動蒸發！", "warn", 2400);
    } else if (r < 0.88 && !state.genzUsed) {
      state.genzArmed = true;
    }
  }

  var GENZ_SUFFIXES_ZH = [
    "笑死😂", "啾咪😘", "確欸🤡", "真假啦🥺", "超派🔥",
    "有料✨", "尊嘟假嘟👀", "破防了😭", "芭比Q了💀", "先不要🙈",
    "急了🤪", "真的假的啦🤣", "愛了愛了💖", "蛤？🤨"
  ];

  var GENZ_SUFFIXES_EN = [
    " lol 😂", " fr fr 💀", " no cap 🧢", " bruh 💀", " slay ✨",
    " ong 🔥", " bestie 💖", " idk tho 🤷", " sus 👀", " lowkey 🤡",
    " vibes ✨", " trust 🙏", " lmao 🤣", " uwu 🥺"
  ];

  function applyGenzSuffixNow(forcePreview) {
    if (state.isComposing || state.finished) return;
    if (!forcePreview && state.genzUsed) return;
    var val = answerInput.value.trim();
    if (!val) {
      if (forcePreview) val = Math.random() < 0.5 ? "這題答案" : "Answer";
      else {
        state.genzArmed = true;
        return;
      }
    }
    var isEnglish = /^[a-zA-Z0-9\s\-_.'’]+$/.test(val);
    var suffix = pickOne(isEnglish ? GENZ_SUFFIXES_EN : GENZ_SUFFIXES_ZH);
    answerInput.value = val + suffix;
    if (!forcePreview) {
      state.genzUsed = true;
      state.genzArmed = false;
    }
    showToast("💅 AI 已自動幫你加上潮流語尾「" + suffix.trim() + "」", "warn", 2200);
  }

  function scheduleGenzSuffix() {
    if (!state.genzArmed || state.genzUsed || state.finished) return;
    if (state.genzTimer) clearTimeout(state.genzTimer);
    if (!answerInput.value.trim()) return;
    state.genzTimer = setTimeout(function () {
      if (!state.isComposing && state.genzArmed && !state.genzUsed && answerInput.value.trim()) {
        applyGenzSuffixNow(false);
      }
    }, 550);
  }

  // Chinese IME-safe evaporation, Gen-Z suffix & paste blocker
  answerInput.addEventListener("compositionstart", function () {
    state.isComposing = true;
    if (state.evaporateTimer) clearTimeout(state.evaporateTimer);
    if (state.genzTimer) clearTimeout(state.genzTimer);
  });
  answerInput.addEventListener("compositionend", function () {
    state.isComposing = false;
    scheduleEvaporate();
    scheduleGenzSuffix();
  });
  answerInput.addEventListener("input", function () {
    if (!state.isComposing) {
      scheduleEvaporate();
      scheduleGenzSuffix();
    }
  });

  function scheduleEvaporate() {
    if (!state.evaporateActive || state.finished) return;
    if (state.evaporateTimer) clearTimeout(state.evaporateTimer);
    if (!answerInput.value) return;
    state.evaporateTimer = setTimeout(function () {
      if (!state.isComposing && answerInput.value.length > 0 && !state.finished) {
        answerInput.value = answerInput.value.slice(0, -1);
        scheduleEvaporate();
      }
    }, 1600);
  }

  answerInput.addEventListener("paste", function (e) {
    e.preventDefault();
    answerInput.value = "";
    state.blockingFx = true;
    var el = document.createElement("div");
    el.className = "fx-backdrop ios-backdrop";
    el.innerHTML =
      '<div class="ios-dialog">' +
        '<div class="ios-dialog-body">' +
          '<div class="ios-dialog-title">🚨 抓包！禁止複製貼上</div>' +
          '<div class="ios-dialog-msg">系統已清空輸入框，請用尊貴的手指一個字一個字打 ✍️</div>' +
        '</div>' +
        '<div class="ios-dialog-actions">' +
          '<button type="button" class="ios-btn is-bold" id="pbOk" disabled>冷靜 2 秒...</button>' +
        '</div>' +
      '</div>';
    fxRoot.appendChild(el);
    var b = el.querySelector("#pbOk");
    setTimeout(function () { b.disabled = false; b.textContent = "我乖乖打字"; }, 2000);
    b.addEventListener("click", function () {
      if (b.disabled) return;
      el.remove();
      state.blockingFx = false;
      answerInput.focus();
    });
  });

  function fxFakeRecaptcha(onPassed) {
    if (tryBlockWithShield("recaptcha")) { onPassed(); return; }
    answerInput.blur();
    state.blockingFx = true;
    var needGrid = Math.random() < 0.65;
    var el = document.createElement("div");
    el.className = "fx-backdrop ios-backdrop";
    el.innerHTML =
      '<div class="captcha-card">' +
        '<div style="font-size:13px;color:#6b7280;margin-bottom:10px;">偵測到您的答題速度異常，請先完成驗證：</div>' +
        '<div class="captcha-check-row" id="capRow">' +
          '<div style="display:flex;align-items:center;gap:12px;">' +
            '<div class="captcha-box" id="capBox"></div>' +
            '<span style="font-size:14.5px;font-weight:500;color:#202124;">我不是機器人</span>' +
          '</div>' +
          '<div style="display:flex;flex-direction:column;align-items:center;gap:2px;">' +
            BRAND_SVG.recaptcha +
            '<span style="font-size:9px;color:#555;">reCAPTCHA</span>' +
            '<span style="font-size:8px;color:#777;">隱私權 - 條款</span>' +
          '</div>' +
        '</div>' +
        '<div id="capGridWrap" style="display:none;margin-top:12px;">' +
          '<div style="font-size:13px;font-weight:800;background:#2563eb;color:#fff;padding:10px;border-radius:6px;">請選取任 3 個包含「這題靈感」的方格</div>' +
          '<div class="captcha-grid" id="capGrid"></div>' +
          '<button type="button" class="cookie-accept-btn" id="capVerify" disabled>請選 3 格 (0/3)</button>' +
        '</div>' +
      '</div>';
    fxRoot.appendChild(el);

    var row = el.querySelector("#capRow");
    var box = el.querySelector("#capBox");
    var gridWrap = el.querySelector("#capGridWrap");
    var grid = el.querySelector("#capGrid");
    var verifyBtn = el.querySelector("#capVerify");
    var clicked = false;

    row.addEventListener("click", function () {
      if (clicked) return;
      clicked = true;
      box.textContent = "⏳";
      setTimeout(function () {
        if (!needGrid) {
          box.textContent = "✓";
          setTimeout(function () {
            el.remove();
            state.blockingFx = false;
            onPassed();
          }, 420);
        } else {
          box.textContent = "!";
          gridWrap.style.display = "block";
          var icons = ["🚦", "🥐", "🐪", "🌮", "🐑", "🧀", "🏮", "🚋", "🗿"];
          var picked = 0;
          icons.forEach(function (ic) {
            var cell = document.createElement("button");
            cell.type = "button";
            cell.className = "captcha-cell";
            cell.textContent = ic;
            cell.addEventListener("click", function () {
              cell.classList.toggle("is-selected");
              picked = grid.querySelectorAll(".is-selected").length;
              verifyBtn.disabled = picked < 3;
              verifyBtn.textContent = picked >= 3 ? "驗證並送出答案" : "請選 3 格 (" + picked + "/3)";
            });
            grid.appendChild(cell);
          });
        }
      }, 650);
    });

    verifyBtn.addEventListener("click", function () {
      if (verifyBtn.disabled) return;
      el.remove();
      state.blockingFx = false;
      onPassed();
    });
  }

  function fxTwinButtons(onRealSubmit) {
    if (tryBlockWithShield("twin")) { onRealSubmit(); return; }
    state.twinUsed = true;
    answerInput.blur();
    state.blockingFx = true;
    var leftIsReal = Math.random() < 0.5;
    var el = document.createElement("div");
    el.className = "fx-backdrop ios-backdrop";
    el.innerHTML =
      '<div class="twin-card">' +
        '<div style="font-size:17px;font-weight:800;color:#fff;">最後一步：確認送出</div>' +
        '<div style="font-size:12px;color:rgba(255,255,255,0.62);margin-top:6px;">小心！其中一顆其實是「清空重填」😈</div>' +
        '<div class="twin-row">' +
          '<button type="button" class="twin-btn" id="twinL">' + (leftIsReal ? "確認送出" : "確定送出") + '</button>' +
          '<button type="button" class="twin-btn" id="twinR">' + (leftIsReal ? "確定送出" : "確認送出") + '</button>' +
        '</div>' +
      '</div>';
    fxRoot.appendChild(el);

    function handle(isReal) {
      el.remove();
      state.blockingFx = false;
      if (isReal) {
        onRealSubmit();
      } else {
        answerInput.value = "";
        showToast("💥 按到清空鍵了！快重新輸入！", "warn", 2200);
        answerInput.focus();
      }
    }
    el.querySelector("#twinL").addEventListener("click", function () { handle(leftIsReal); });
    el.querySelector("#twinR").addEventListener("click", function () { handle(!leftIsReal); });
  }

  function triggerRunawaySubmit() {
    if (tryBlockWithShield("runaway")) return false;
    state.runawayCount++;
    state.runawayActive = true;
    submitBtn.classList.add("is-runaway");
    var vv = window.visualViewport;
    var vw = vv ? vv.width : window.innerWidth;
    var vh = vv ? vv.height : window.innerHeight;
    var left = Math.max(16, Math.floor(Math.random() * (vw - 120)));
    var top = Math.max(60, Math.floor(Math.random() * Math.max(120, vh - 160)));
    submitBtn.style.left = left + "px";
    submitBtn.style.top = top + "px";
    showToast("🏃 送出按鈕逃跑了！快抓到它！", "warn", 1500);
    return true;
  }

  function resetRunawaySubmit() {
    state.runawayActive = false;
    submitBtn.classList.remove("is-runaway");
    submitBtn.style.left = "";
    submitBtn.style.top = "";
  }

  /* =====================================================================
     11B. 6 INTERACTIVE CAPTCHA-STYLE MINI-GAMES
     ===================================================================== */
  function mgSliderPuzzle(onPassed) {
    if (tryBlockWithShield("mg_slider")) { if (onPassed) onPassed(); return; }
    answerInput.blur();
    state.blockingFx = true;
    isDrawing = false;
    var targetPct = 58 + Math.floor(Math.random() * 26); // 58% ~ 84%
    var el = document.createElement("div");
    el.className = "fx-backdrop ios-backdrop";
    el.innerHTML =
      '<div class="mg-card">' +
        '<div class="mg-badge">人類安全驗證</div>' +
        '<div class="mg-title">🧩 滑動拼圖對齊缺口</div>' +
        '<div class="mg-sub" id="mgSlSub">將下方藍色滑塊往右拖曳至虛線框內</div>' +
        '<div class="mg-puzzle-stage" id="mgSlStage">' +
          '<div class="mg-puzzle-slot" id="mgSlSlot">🧩</div>' +
          '<div class="mg-puzzle-piece" id="mgSlPiece">🧩</div>' +
        '</div>' +
        '<div class="mg-slider-track" id="mgSlTrack">' +
          '<div class="mg-slider-fill" id="mgSlFill"></div>' +
          '<span>向右滑動驗證 →</span>' +
          '<div class="mg-slider-knob" id="mgSlKnob">→</div>' +
        '</div>' +
      '</div>';
    fxRoot.appendChild(el);

    var stage = el.querySelector("#mgSlStage");
    var slot = el.querySelector("#mgSlSlot");
    var piece = el.querySelector("#mgSlPiece");
    var track = el.querySelector("#mgSlTrack");
    var fill = el.querySelector("#mgSlFill");
    var knob = el.querySelector("#mgSlKnob");
    var sub = el.querySelector("#mgSlSub");

    var maxSlide = Math.max(120, stage.clientWidth - 56);
    var targetX = Math.round((targetPct / 100) * maxSlide);
    slot.style.left = targetX + "px";
    piece.style.left = "4px";

    var dragging = false;
    var startClientX = 0;
    var curX = 0;

    function setPos(px) {
      var trackMax = Math.max(120, track.clientWidth - 44);
      curX = Math.max(0, Math.min(trackMax, px));
      var ratio = curX / trackMax;
      knob.style.left = (2 + curX) + "px";
      fill.style.width = (curX + 22) + "px";
      piece.style.left = Math.round(4 + ratio * (stage.clientWidth - 56)) + "px";
    }

    knob.addEventListener("pointerdown", function (e) {
      e.preventDefault();
      dragging = true;
      startClientX = e.clientX - curX;
      if (knob.setPointerCapture) { try { knob.setPointerCapture(e.pointerId); } catch (_) {} }
    });
    knob.addEventListener("pointermove", function (e) {
      if (!dragging) return;
      setPos(e.clientX - startClientX);
    });
    function release() {
      if (!dragging) return;
      dragging = false;
      var pieceX = parseInt(piece.style.left, 10) || 0;
      if (Math.abs(pieceX - targetX) <= 18) {
        sub.textContent = "✓ 拼圖對齊！驗證通過！";
        knob.style.background = "#16a34a";
        knob.textContent = "✓";
        setTimeout(function () {
          el.remove();
          state.blockingFx = false;
          if (onPassed) onPassed();
        }, 380);
      } else {
        sub.textContent = "❌ 差一點點！請重新對齊虛線框";
        setPos(0);
      }
    }
    knob.addEventListener("pointerup", release);
    knob.addEventListener("pointercancel", release);
  }

  function mgTimingBar(onPassed) {
    if (tryBlockWithShield("mg_timing")) { if (onPassed) onPassed(); return; }
    answerInput.blur();
    state.blockingFx = true;
    isDrawing = false;
    var el = document.createElement("div");
    el.className = "fx-backdrop ios-backdrop";
    el.innerHTML =
      '<div class="mg-card">' +
        '<div class="mg-badge">反應力驗證</div>' +
        '<div class="mg-title">🎯 讓指針停在綠色區域！</div>' +
        '<div class="mg-sub" id="mgTmSub">證明你不是機器人，抓準時機按下鎖定</div>' +
        '<div class="mg-bar-track">' +
          '<div class="mg-bar-zone" id="mgTmZone"></div>' +
          '<div class="mg-bar-needle" id="mgTmNeedle"></div>' +
        '</div>' +
        '<button type="button" class="cookie-accept-btn" id="mgTmBtn">🔒 鎖定！</button>' +
      '</div>';
    fxRoot.appendChild(el);

    var zone = el.querySelector("#mgTmZone");
    var needle = el.querySelector("#mgTmNeedle");
    var sub = el.querySelector("#mgTmSub");
    var btn = el.querySelector("#mgTmBtn");

    var zoneStart = 36;
    var zoneWidth = 26;
    var misses = 0;
    var pos = 0;
    var dir = 1;
    var alive = true;

    function updateZone() {
      zone.style.left = zoneStart + "%";
      zone.style.width = zoneWidth + "%";
    }
    updateZone();

    function loop() {
      if (!alive || state.finished) return;
      pos += dir * 2.4;
      if (pos >= 97) { pos = 97; dir = -1; }
      if (pos <= 0) { pos = 0; dir = 1; }
      needle.style.left = pos + "%";
      requestAnimationFrame(loop);
    }
    requestAnimationFrame(loop);

    btn.addEventListener("click", function () {
      if (!alive) return;
      if (pos >= zoneStart - 2 && pos <= zoneStart + zoneWidth + 2) {
        alive = false;
        sub.textContent = "✓ 完美命中人類反應區！";
        btn.style.background = "#16a34a";
        btn.textContent = "驗證通過！";
        setTimeout(function () {
          el.remove();
          state.blockingFx = false;
          if (onPassed) onPassed();
        }, 380);
      } else {
        misses++;
        if (misses >= 2) {
          zoneStart = 24;
          zoneWidth = 52;
          updateZone();
          sub.textContent = "😅 幫你把綠區放大了！再按一次！";
        } else {
          sub.textContent = "❌ 差一點！瞄準中間綠色區再按一次";
        }
      }
    });
  }

  function mgWhackMole(onPassed) {
    if (tryBlockWithShield("mg_mole")) { if (onPassed) onPassed(); return; }
    answerInput.blur();
    state.blockingFx = true;
    isDrawing = false;
    var hits = 0;
    var needed = 3;
    var el = document.createElement("div");
    el.className = "fx-backdrop ios-backdrop";
    el.innerHTML =
      '<div class="mg-card">' +
        '<div class="mg-badge">反機器人手速測驗</div>' +
        '<div class="mg-title">⚡ 快速點中 3 次「🧠」</div>' +
        '<div class="mg-sub" id="mgMlSub">進度：0 / 3（不要點到 🤖 喔！）</div>' +
        '<div class="mg-mole-grid" id="mgMlGrid"></div>' +
      '</div>';
    fxRoot.appendChild(el);

    var grid = el.querySelector("#mgMlGrid");
    var sub = el.querySelector("#mgMlSub");
    var cells = [];
    for (var i = 0; i < 9; i++) {
      var c = document.createElement("button");
      c.type = "button";
      c.className = "mg-mole-cell";
      grid.appendChild(c);
      cells.push(c);
    }

    var targetIdx = -1;
    var botIdx = -1;
    var done = false;

    function spawn() {
      if (done || state.finished) return;
      cells.forEach(function (c) {
        c.className = "mg-mole-cell";
        c.textContent = "";
      });
      targetIdx = Math.floor(Math.random() * 9);
      do { botIdx = Math.floor(Math.random() * 9); } while (botIdx === targetIdx);
      cells[targetIdx].classList.add("is-target");
      cells[targetIdx].textContent = "🧠";
      cells[botIdx].classList.add("is-bot");
      cells[botIdx].textContent = "🤖";
    }

    var iv = setInterval(spawn, 950);
    spawn();

    cells.forEach(function (c, idx) {
      c.addEventListener("click", function () {
        if (done) return;
        if (idx === targetIdx) {
          hits++;
          sub.textContent = "進度：" + hits + " / " + needed;
          if (hits >= needed) {
            done = true;
            clearInterval(iv);
            sub.textContent = "✓ 確認是聰明的人類！";
            setTimeout(function () {
              el.remove();
              state.blockingFx = false;
              if (onPassed) onPassed();
            }, 340);
          } else {
            spawn();
          }
        } else if (idx === botIdx) {
          sub.textContent = "🤖 抓到你點機器人！繼續點 🧠 (" + hits + "/3)";
          spawn();
        }
      });
    });
  }

  function mgOrder15(onPassed) {
    if (tryBlockWithShield("mg_order")) { if (onPassed) onPassed(); return; }
    answerInput.blur();
    state.blockingFx = true;
    isDrawing = false;
    var nextNum = 1;
    var el = document.createElement("div");
    el.className = "fx-backdrop ios-backdrop";
    el.innerHTML =
      '<div class="mg-card">' +
        '<div class="mg-badge">邏輯順序驗證</div>' +
        '<div class="mg-title">🔢 依序點擊 1 → 2 → 3 → 4 → 5</div>' +
        '<div class="mg-sub" id="mgOrSub">下一個請點：1</div>' +
        '<div class="mg-order-arena" id="mgOrArena"></div>' +
      '</div>';
    fxRoot.appendChild(el);

    var arena = el.querySelector("#mgOrArena");
    var sub = el.querySelector("#mgOrSub");
    // 5 well-separated slots shuffled randomly so buttons never overlap
    var slots = [
      { l: 10, t: 12 },
      { l: 68, t: 14 },
      { l: 38, t: 40 },
      { l: 12, t: 68 },
      { l: 70, t: 66 }
    ];
    for (var s = slots.length - 1; s > 0; s--) {
      var r = Math.floor(Math.random() * (s + 1));
      var tmp = slots[s]; slots[s] = slots[r]; slots[r] = tmp;
    }

    for (var n = 1; n <= 5; n++) {
      (function (num, pos) {
        var b = document.createElement("button");
        b.type = "button";
        b.className = "mg-num-btn";
        b.textContent = String(num);
        b.style.left = (pos.l + Math.floor(Math.random() * 8 - 4)) + "%";
        b.style.top = (pos.t + Math.floor(Math.random() * 8 - 4)) + "%";
        b.addEventListener("click", function () {
          if (num === nextNum) {
            b.classList.add("is-done");
            nextNum++;
            if (nextNum > 5) {
              sub.textContent = "✓ 順序正確！解鎖成功！";
              setTimeout(function () {
                el.remove();
                state.blockingFx = false;
                if (onPassed) onPassed();
              }, 300);
            } else {
              sub.textContent = "下一個請點：" + nextNum;
            }
          } else if (num > nextNum) {
            sub.textContent = "❌ 錯囉！現在要點的是：" + nextNum;
          }
        });
        arena.appendChild(b);
      })(n, slots[n - 1]);
    }
  }

  function mgRotateVerify(onPassed) {
    if (tryBlockWithShield("mg_rotate")) { if (onPassed) onPassed(); return; }
    answerInput.blur();
    state.blockingFx = true;
    isDrawing = false;
    var angle = pickOne([90, 180, 270]);
    var icon = pickOne(["🐧", "🚗", "🗽", "🏠", "🦊"]);
    var el = document.createElement("div");
    el.className = "fx-backdrop ios-backdrop";
    el.innerHTML =
      '<div class="mg-card">' +
        '<div class="mg-badge">空間方向驗證</div>' +
        '<div class="mg-title">🔄 把圖案轉回正向！</div>' +
        '<div class="mg-sub" id="mgRtSub">旋轉至頭朝上後按下確認</div>' +
        '<div class="mg-rot-stage" id="mgRtStage">' + icon + '</div>' +
        '<div class="mg-rot-controls">' +
          '<button type="button" class="mg-rot-btn" id="mgRtL">↺ 左轉 90°</button>' +
          '<button type="button" class="mg-rot-btn" id="mgRtR">↻ 右轉 90°</button>' +
        '</div>' +
        '<button type="button" class="cookie-accept-btn" id="mgRtOk">確認擺正</button>' +
      '</div>';
    fxRoot.appendChild(el);

    var stage = el.querySelector("#mgRtStage");
    var sub = el.querySelector("#mgRtSub");
    function draw() { stage.style.transform = "rotate(" + angle + "deg)"; }
    draw();

    el.querySelector("#mgRtL").addEventListener("click", function () { angle -= 90; draw(); });
    el.querySelector("#mgRtR").addEventListener("click", function () { angle += 90; draw(); });
    el.querySelector("#mgRtOk").addEventListener("click", function () {
      if (((angle % 360) + 360) % 360 === 0) {
        sub.textContent = "✓ 方向正確！驗證通過！";
        setTimeout(function () {
          el.remove();
          state.blockingFx = false;
          if (onPassed) onPassed();
        }, 320);
      } else {
        sub.textContent = "❌ 還是歪的喔！再轉一下！";
      }
    });
  }

  function mgPumpBalloon(onPassed) {
    if (tryBlockWithShield("mg_balloon")) { if (onPassed) onPassed(); return; }
    answerInput.blur();
    state.blockingFx = true;
    isDrawing = false;
    var pumps = 0;
    var needed = 8;
    var el = document.createElement("div");
    el.className = "fx-backdrop ios-backdrop";
    el.innerHTML =
      '<div class="mg-card">' +
        '<div class="mg-badge">人類手速測試</div>' +
        '<div class="mg-title">🎈 狂點把氣球打爆！</div>' +
        '<div class="mg-sub" id="mgBlSub">再打氣 8 下就爆了！</div>' +
        '<div class="mg-balloon-stage"><div class="mg-balloon" id="mgBlIcon">🎈</div></div>' +
        '<button type="button" class="cookie-accept-btn" id="mgBlBtn">💨 用力打氣！(0/' + needed + ')</button>' +
      '</div>';
    fxRoot.appendChild(el);

    var icon = el.querySelector("#mgBlIcon");
    var sub = el.querySelector("#mgBlSub");
    var btn = el.querySelector("#mgBlBtn");
    btn.addEventListener("click", function () {
      if (pumps >= needed) return;
      pumps++;
      var sc = 1 + pumps * 0.17;
      icon.style.transform = "scale(" + sc.toFixed(2) + ") rotate(" + ((pumps % 2 ? 6 : -6)) + "deg)";
      if (pumps >= needed) {
        icon.textContent = "💥";
        sub.textContent = "碰！！手速認證通過！";
        btn.style.background = "#16a34a";
        btn.textContent = "✓ 驗證通過";
        if (navigator.vibrate) navigator.vibrate(70);
        setTimeout(function () {
          el.remove();
          state.blockingFx = false;
          if (onPassed) onPassed();
        }, 420);
      } else {
        sub.textContent = "再打氣 " + (needed - pumps) + " 下就爆了！";
        btn.textContent = "💨 用力打氣！(" + pumps + "/" + needed + ")";
      }
    });
  }

  function mgChromeDino(onPassed) {
    if (tryBlockWithShield("mg_dino")) { if (onPassed) onPassed(); return; }
    answerInput.blur();
    state.blockingFx = true;
    isDrawing = false;
    activePointerId = null;
    lastPt = null;

    var el = document.createElement("div");
    el.className = "fx-backdrop dino-screen";
    el.innerHTML =
      '<div class="dino-canvas-wrap">' +
        '<div class="dino-score" id="dinoScore">HI 00087  00000</div>' +
        '<canvas class="dino-canvas" id="dinoCanvas" width="360" height="150"></canvas>' +
      '</div>' +
      '<div class="dino-title">沒有網際網路連線</div>' +
      '<ul class="dino-list">' +
        '<li>檢查網路線、數據機和路由器</li>' +
        '<li>點一下螢幕讓小恐龍跳過 <b>2 根仙人掌</b>即可恢復連線</li>' +
      '</ul>' +
      '<div class="dino-err">ERR_INTERNET_DISCONNECTED</div>' +
      '<div class="dino-tap-hint" id="dinoHint">👆 點擊畫面任何地方起跳！(已跳過 0 / 2)</div>';
    fxRoot.appendChild(el);

    var cvs = el.querySelector("#dinoCanvas");
    var ctx = cvs.getContext("2d");
    var scoreEl = el.querySelector("#dinoScore");
    var hintEl = el.querySelector("#dinoHint");

    var GROUND_Y = 124;
    var dino = { x: 34, y: GROUND_Y, vy: 0, jumping: false, legTick: 0 };
    var cacti = [{ x: 330, w: 16, h: 32, passed: false }, { x: 520, w: 18, h: 36, passed: false }];
    var clouds = [{ x: 90, y: 34 }, { x: 245, y: 22 }];
    var cleared = 0;
    var crashedCount = 0;
    var score = 0;
    var running = true;
    var rafId = 0;

    function jump() {
      if (!running) return;
      if (!dino.jumping) {
        dino.vy = -10.4;
        dino.jumping = true;
      }
    }

    function onKey(e) {
      if (e.code === "Space" || e.code === "ArrowUp") {
        e.preventDefault();
        jump();
      }
    }
    window.addEventListener("keydown", onKey);
    el.addEventListener("pointerdown", function (e) {
      e.preventDefault();
      jump();
    });

    function finishDino(msg) {
      if (!running) return;
      running = false;
      cancelAnimationFrame(rafId);
      window.removeEventListener("keydown", onKey);
      hintEl.style.background = "#16a34a";
      hintEl.style.color = "#ffffff";
      hintEl.textContent = msg;
      setTimeout(function () {
        if (el.parentNode) el.remove();
        state.blockingFx = false;
        if (onPassed) onPassed();
      }, 480);
    }

    function drawPixelDino(x, bottomY, legFrame) {
      ctx.fillStyle = "#535353";
      var y = bottomY - 38;
      // Head + snout
      ctx.fillRect(x + 14, y, 16, 12);
      ctx.fillRect(x + 12, y + 2, 20, 8);
      ctx.fillRect(x + 22, y + 10, 8, 3);
      // Eye
      ctx.fillStyle = "#f7f7f7";
      ctx.fillRect(x + 18, y + 3, 3, 3);
      // Body + tail + arm
      ctx.fillStyle = "#535353";
      ctx.fillRect(x + 10, y + 12, 12, 14);
      ctx.fillRect(x + 4, y + 15, 8, 10);
      ctx.fillRect(x, y + 12, 5, 8);
      ctx.fillRect(x + 22, y + 16, 5, 3);
      // Legs (alternating pixel run)
      if (dino.jumping) {
        ctx.fillRect(x + 10, y + 26, 4, 10);
        ctx.fillRect(x + 18, y + 26, 4, 10);
      } else if (legFrame % 2 === 0) {
        ctx.fillRect(x + 10, y + 26, 4, 12);
        ctx.fillRect(x + 18, y + 26, 4, 7);
      } else {
        ctx.fillRect(x + 10, y + 26, 4, 7);
        ctx.fillRect(x + 18, y + 26, 4, 12);
      }
    }

    function drawCactus(x, w, h) {
      ctx.fillStyle = "#535353";
      var topY = GROUND_Y - h;
      ctx.fillRect(x + 5, topY, 6, h);
      ctx.fillRect(x, topY + 8, 5, 10);
      ctx.fillRect(x, topY + 14, 7, 4);
      ctx.fillRect(x + 11, topY + 6, 5, 11);
      ctx.fillRect(x + 9, topY + 13, 7, 4);
    }

    var groundOffset = 0;
    function tick() {
      if (!running || state.finished) return;
      score += 0.25;
      var scStr = String(Math.floor(score)).padStart(5, "0");
      scoreEl.textContent = "HI 00087  " + scStr;

      // Physics
      if (dino.jumping) {
        dino.y += dino.vy;
        dino.vy += 0.62;
        if (dino.y >= GROUND_Y) {
          dino.y = GROUND_Y;
          dino.vy = 0;
          dino.jumping = false;
        }
      }
      dino.legTick++;
      groundOffset = (groundOffset + 4.4) % 24;

      // Clear & draw sky/clouds/ground
      ctx.clearRect(0, 0, 360, 150);
      ctx.fillStyle = "#dcdcdc";
      clouds.forEach(function (cl) {
        cl.x -= 0.7;
        if (cl.x < -40) cl.x = 380;
        ctx.fillRect(cl.x, cl.y, 28, 8);
        ctx.fillRect(cl.x + 6, cl.y - 5, 16, 6);
      });

      ctx.fillStyle = "#535353";
      ctx.fillRect(0, GROUND_Y, 360, 2);
      for (var gx = -groundOffset; gx < 360; gx += 24) {
        ctx.fillRect(gx, GROUND_Y + 6, 6, 2);
        ctx.fillRect(gx + 13, GROUND_Y + 10, 3, 2);
      }

      // Move & draw cacti + check collisions
      for (var i = 0; i < cacti.length; i++) {
        var c = cacti[i];
        c.x -= 4.4;
        drawCactus(c.x, c.w, c.h);

        // Forgiving hitbox
        var hitX = dino.x + 24 > c.x + 3 && dino.x + 8 < c.x + c.w - 2;
        var hitY = dino.y > GROUND_Y - c.h + 8;
        if (hitX && hitY) {
          crashedCount++;
          c.x = 380 + i * 160;
          c.passed = false;
          if (navigator.vibrate) navigator.vibrate(45);
          if (crashedCount >= 2) {
            finishDino("😅 撞了兩次！幫你免費重新連上網路！");
            return;
          }
          hintEl.textContent = "💥 撞到仙人掌！再跳過 " + (2 - cleared) + " 根即可連線！";
        } else if (!c.passed && c.x + c.w < dino.x) {
          c.passed = true;
          cleared++;
          hintEl.textContent = "👆 點擊畫面起跳！(已跳過 " + cleared + " / 2)";
          if (cleared >= 2) {
            finishDino("✓ 跳過 2 根仙人掌！網際網路已恢復連線！");
            return;
          }
        }
        if (c.x < -30) {
          c.x = 380 + Math.random() * 90;
          c.passed = false;
        }
      }

      drawPixelDino(dino.x, dino.y, Math.floor(dino.legTick / 6));
      rafId = requestAnimationFrame(tick);
    }
    rafId = requestAnimationFrame(tick);
  }

  /* =====================================================================
     11C. FAKE INPUT RESTRICTIONS, ERROR BOXES & MODERN AD PARODIES (7 NEW)
     ===================================================================== */
  function fxEnglishOnly() {
    state.englishOnlyUntil = performance.now() + 10000;
    state.englishRejectedOnce = false;
    answerInput.placeholder = "English ONLY! (限輸入英文 A-Z)";
    fxFakeErrorBox("⚠️ 系統已切換為國際模式：接下來 10 秒限輸入英文國名（Please enter in English）");
    addTimeout(function () {
      state.englishOnlyUntil = 0;
      answerInput.placeholder = "輸入國家名稱（中／英）";
    }, 10000);
  }

  function fxFakeErrorBox(customMsg) {
    var msgs = [
      "❌ Error 418：輸入欄位不可包含「太聰明」的字元，請重新確認",
      "⚠️ 密碼強度不足：國名需含 1 個大寫字母、1 個數字與 1 顆愛心（才怪）",
      "🚫 驗證失敗：偵測到您打字時沒有微笑，請調整表情後送出",
      "❗ 系統警告：您輸入的國家目前正在午休，請 2 秒後再試",
      "⚠️ 格式異常：偵測到您位於地球表面，請確認網路連線正常"
    ];
    answerInput.classList.add("is-wrong");
    setTimeout(function () { answerInput.classList.remove("is-wrong"); }, 420);

    var old = fxRoot.querySelector(".fake-err-box");
    if (old) old.remove();
    var el = document.createElement("div");
    el.className = "fake-err-box";
    el.innerHTML =
      '<span>' + (customMsg || pickOne(msgs)) + '</span>' +
      '<button type="button" style="border:none;background:none;color:#dc2626;font-weight:900;font-size:15px;cursor:pointer;padding:0 2px;">✕</button>';
    fxRoot.appendChild(el);
    function closeErr() { if (el.parentNode) el.remove(); }
    el.querySelector("button").addEventListener("click", closeErr);
    addTimeout(closeErr, 4800);
  }

  function adMathGate() {
    if (tryBlockWithShield("ad_math")) return;
    answerInput.blur();
    state.blockingFx = true;
    isDrawing = false;
    var leftBlue = Math.random() < 0.5;
    var el = document.createElement("div");
    el.className = "fx-backdrop ios-backdrop";
    el.innerHTML =
      '<div class="mg-card">' +
        '<div class="mg-badge">99% 的人都過不了這關！</div>' +
        '<div class="mg-title">🏃 幫小人選正確的門！</div>' +
        '<div class="mg-sub" id="mgMtSub">只有 IQ 140 才知道要選哪一扇門</div>' +
        '<div class="ad-gate-row">' +
          '<button type="button" class="ad-gate-btn ' + (leftBlue ? "blue" : "red") + '" data-good="' + (leftBlue ? "1" : "0") + '">' + (leftBlue ? "+100" : "÷50") + '<small style="font-size:12px;font-weight:700;">點我前進</small></button>' +
          '<button type="button" class="ad-gate-btn ' + (leftBlue ? "red" : "blue") + '" data-good="' + (leftBlue ? "0" : "1") + '">' + (leftBlue ? "÷50" : "+100") + '<small style="font-size:12px;font-weight:700;">點我前進</small></button>' +
        '</div>' +
        '<div style="font-size:28px;">🏃‍♂️🏃‍♂️🏃‍♂️</div>' +
      '</div>';
    fxRoot.appendChild(el);

    el.querySelectorAll(".ad-gate-btn").forEach(function (b) {
      b.addEventListener("click", function () {
        if (b.getAttribute("data-good") === "1") {
          el.querySelector("#mgMtSub").textContent = "🎉 太強了！IQ 180！其實這遊戲跟跑酷無關！";
          setTimeout(function () { el.remove(); state.blockingFx = false; }, 550);
        } else {
          el.querySelector("#mgMtSub").textContent = "💀 慘了選到 ÷50！快點藍色那邊啦！";
        }
      });
    });
  }

  function adShakeShop() {
    if (tryBlockWithShield("ad_shop")) return;
    answerInput.blur();
    state.blockingFx = true;
    isDrawing = false;
    var el = document.createElement("div");
    el.className = "fx-backdrop ad-shop-screen";
    el.innerHTML =
      '<svg width="62" height="62" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M6 2L3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4z"/><line x1="3" y1="6" x2="21" y2="6"/><path d="M16 10a4 4 0 0 1-8 0"/></svg>' +
      '<div style="font-size:24px;font-weight:900;letter-spacing:0.03em;">12.12 狂歡免運日</div>' +
      '<div style="font-size:13.5px;opacity:0.94;max-width:270px;line-height:1.5;">偵測到您剛剛微微晃動到手機<br>正在為您自動開啟購物賣場...</div>' +
      '<button type="button" class="start-btn" id="shopBack" style="height:46px;font-size:15px;color:#ee4d2d;" disabled>正在跳轉 App (2 秒)...</button>';
    fxRoot.appendChild(el);
    var btn = el.querySelector("#shopBack");
    setTimeout(function () {
      btn.disabled = false;
      btn.textContent = "← 氣死，返回猜國家";
    }, 1800);
    btn.addEventListener("click", function () {
      if (btn.disabled) return;
      el.remove();
      state.blockingFx = false;
    });
  }

  function adConfirmShame() {
    if (tryBlockWithShield("ad_paywall")) return;
    answerInput.blur();
    state.blockingFx = true;
    isDrawing = false;
    var el = document.createElement("div");
    el.className = "fx-backdrop ios-backdrop";
    el.innerHTML =
      '<div class="ad-paywall">' +
        '<div style="font-size:12px;color:#c4b5fd;font-weight:800;letter-spacing:0.12em;">GUESSCOUNTRY PRO MAX</div>' +
        '<div style="font-size:22px;font-weight:900;margin-top:6px;">升級尊榮會員解鎖刮卡</div>' +
        '<div style="font-size:13px;color:rgba(255,255,255,0.72);margin-top:6px;">免費試用 3 天，期滿自動續訂 NT$999 / 週</div>' +
        '<button type="button" class="ad-pay-cta" id="payCta">🚀 立即開啟免費試用</button>' +
        '<button type="button" class="ad-shame-link" id="payShame">不用了，我喜歡猜錯國家且甘於平庸</button>' +
      '</div>';
    fxRoot.appendChild(el);
    el.querySelector("#payCta").addEventListener("click", function () {
      showToast("💳 刷卡失敗！請點下面那行羞辱小字關閉啦 😂", "warn", 2200);
    });
    el.querySelector("#payShame").addEventListener("click", function () {
      el.remove();
      state.blockingFx = false;
    });
  }

  function adForce5Star() {
    if (tryBlockWithShield("ad_5star")) return;
    answerInput.blur();
    state.blockingFx = true;
    isDrawing = false;
    var el = document.createElement("div");
    el.className = "fx-backdrop ios-backdrop";
    el.innerHTML =
      '<div class="ios-dialog">' +
        '<div class="ios-dialog-body">' +
          '<div class="ios-dialog-title">喜歡「圖片猜國家」嗎？</div>' +
          '<div class="ios-dialog-msg" id="starMsg" style="margin-top:4px;">點一下星星即可在 App Store 中評分。</div>' +
          '<div class="ad-stars" id="starRow">' +
            '<button type="button" class="ad-star-btn">' + BRAND_SVG.starOutline + '</button>' +
            '<button type="button" class="ad-star-btn">' + BRAND_SVG.starOutline + '</button>' +
            '<button type="button" class="ad-star-btn">' + BRAND_SVG.starOutline + '</button>' +
            '<button type="button" class="ad-star-btn">' + BRAND_SVG.starOutline + '</button>' +
            '<button type="button" class="ad-star-btn">' + BRAND_SVG.starOutline + '</button>' +
          '</div>' +
        '</div>' +
      '</div>';
    fxRoot.appendChild(el);
    var stars = el.querySelectorAll(".ad-star-btn");
    var done = false;
    stars.forEach(function (st) {
      st.addEventListener("click", function () {
        if (done) return;
        done = true;
        stars.forEach(function (s) { s.innerHTML = BRAND_SVG.starFill; s.style.transform = "scale(1.15)"; });
        el.querySelector("#starMsg").textContent = "感謝您慷慨給予 5 顆星好評！";
        setTimeout(function () { el.remove(); state.blockingFx = false; }, 950);
      });
    });
  }

  function adLiveStream() {
    if (tryBlockWithShield("ad_live")) return;
    answerInput.blur();
    state.blockingFx = true;
    isDrawing = false;
    var el = document.createElement("div");
    el.className = "fx-backdrop ad-live-screen";
    el.innerHTML =
      '<div style="width:100%;display:flex;justify-content:space-between;align-items:center;">' +
        '<div class="ad-live-pill"><span class="ad-live-tag">LIVE</span> 地理帶貨直播間 · 9.8萬觀看</div>' +
        '<button type="button" id="liveClose" style="border:none;background:rgba(0,0,0,0.5);color:#fff;border-radius:999px;width:32px;height:32px;font-size:16px;cursor:pointer;">✕</button>' +
      '</div>' +
      '<div style="text-align:center;">' +
        '<div style="font-size:66px;">🕺</div>' +
        '<div style="font-size:21px;font-weight:900;margin-top:8px;">「寶寶們！這國家今天下單買一送一！」</div>' +
        '<div style="font-size:13px;color:rgba(255,255,255,0.72);margin-top:6px;">向上滑動或點右上角退出直播間</div>' +
      '</div>' +
      '<div class="ad-live-chat">' +
        '<div class="ad-live-msg"><b>小明：</b>+1 幫我留一個國家！</div>' +
        '<div class="ad-live-msg"><b>美華：</b>主播這題怎麼猜 上連結！！</div>' +
        '<div class="ad-live-msg"><b>路人甲：</b>不要買了快回去刮刮卡 😂</div>' +
        '<div class="live-shop-card">' +
          '<div style="text-align:left;"><div style="font-size:13px;font-weight:800;">01 號連結｜本題標準答案（限量）</div><div style="font-size:12px;color:#fe2c55;font-weight:900;">NT$ 0 · 僅剩 1 件</div></div>' +
          '<div class="live-buy-btn">去搶購</div>' +
        '</div>' +
      '</div>';
    fxRoot.appendChild(el);

    var startY = 0;
    function leave() { if (el.parentNode) el.remove(); state.blockingFx = false; }
    el.querySelector("#liveClose").addEventListener("click", leave);
    el.addEventListener("touchstart", function (e) { startY = e.touches[0].clientY; }, { passive: true });
    el.addEventListener("touchend", function (e) {
      if (e.changedTouches[0].clientY - startY < -35) leave();
    }, { passive: true });
  }

  function fxAiThinkingStack() {
    var old = fxRoot.querySelector(".ai-think-wrap");
    if (old) old.remove();

    var steps = [
      { type: "note", text: "正在確認玩家是否真的知道這國在哪。" },
      { type: "search", prefix: "Searched the web", query: "使用者地理課本去哪了 ›" },
      { type: "note", text: "Checking whether the player is just randomly guessing." },
      { type: "search", prefix: "Searched the web", query: "隔壁選手是不是已經舉手了 ›" },
      { type: "note", text: "結論：我也看不出來，你加油。" }
    ];

    var wrap = document.createElement("div");
    wrap.className = "ai-think-wrap";
    wrap.innerHTML =
      '<div class="ai-think-head" id="aiThinkHead">' +
        '<span id="aiThinkLabel">Thinking... ⌄</span>' +
        '<span style="font-size:11px;opacity:0.65;">點此收合</span>' +
      '</div>' +
      '<div class="ai-think-box" id="aiThinkBox"></div>';
    fxRoot.appendChild(wrap);

    var label = wrap.querySelector("#aiThinkLabel");
    var box = wrap.querySelector("#aiThinkBox");
    var alive = true;
    var sec = 1;

    function closeThink() {
      alive = false;
      if (wrap.parentNode) wrap.remove();
    }
    wrap.querySelector("#aiThinkHead").addEventListener("click", closeThink);

    steps.forEach(function (st, idx) {
      addTimeout(function () {
        if (!alive || !wrap.parentNode) return;
        label.textContent = idx === steps.length - 1 ? "Thought for " + sec + "s ⌄" : "Searched the web ⌄";
        sec++;
        var row = document.createElement("div");
        row.className = "ai-think-row";
        if (st.type === "search") {
          row.innerHTML = '<span>' + st.prefix + '</span><strong>' + st.query + '</strong>';
        } else {
          row.textContent = st.text;
        }
        box.appendChild(row);
      }, idx * 850);
    });

    addTimeout(closeThink, 8500);
  }

  function fxFaceIdFail() {
    var old = fxRoot.querySelector(".faceid-box");
    if (old) old.remove();
    var el = document.createElement("div");
    el.className = "faceid-box";
    el.innerHTML =
      '<svg class="faceid-svg" viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round">' +
        '<path d="M18 8H12a4 4 0 0 0-4 4v6M46 8h6a4 4 0 0 1 4 4v6M18 56H12a4 4 0 0 1-4-4v-6M46 56h6a4 4 0 0 0 4-4v-6"/>' +
        '<path d="M23 24v4M41 24v4M32 24v10h-2M24 41c2.5 3 13.5 3 16 0"/>' +
      '</svg>' +
      '<div class="faceid-title" id="fidTitle">Face ID</div>' +
      '<div class="faceid-sub" id="fidSub">正在辨識臉部...</div>';
    fxRoot.appendChild(el);

    addTimeout(function () {
      if (!el.parentNode) return;
      el.classList.add("is-fail");
      el.querySelector("#fidTitle").textContent = "Face ID 無法辨識";
      el.querySelector("#fidTitle").style.color = "#ff453a";
      el.querySelector("#fidSub").textContent = "（眉頭太深鎖，請放鬆表情）";
      if (navigator.vibrate) navigator.vibrate([50, 40, 50]);
    }, 1050);

    addTimeout(function () {
      if (el.parentNode) el.remove();
    }, 2900);
  }

  function fxGroupChat() {
    var old = fxRoot.querySelector(".gchat-wrap");
    if (old) old.remove();
    var chats = [
      { av: "😎", name: "阿明", text: "這題我一秒就看出來了欸，太簡單了吧" },
      { av: "🥺", name: "小美", text: "真的假的？？不要騙我喔" },
      { av: "👔", name: "主管", text: "@All 大家專心一點，我看誰最後一名" },
      { av: "🕵️", name: "路人甲", text: "提示：把銀漆刮開就會看到圖片喔（廢話）" },
      { av: "🤡", name: "阿明", text: "@你 還在刮喔笑死 😂 隔壁已經舉手了" }
    ];
    var wrap = document.createElement("div");
    wrap.className = "gchat-wrap";
    wrap.innerHTML =
      '<div class="gchat-head">' +
        '<span>💬 活動現場大群組 (99+)</span>' +
        '<button type="button" id="gcClose" style="border:none;background:none;color:#9ca3af;font-size:12px;cursor:pointer;">靜音 ✕</button>' +
      '</div>' +
      '<div class="gchat-body" id="gcBody"></div>';
    fxRoot.appendChild(wrap);

    var body = wrap.querySelector("#gcBody");
    var alive = true;
    function closeChat() {
      alive = false;
      if (wrap.parentNode) wrap.remove();
    }
    wrap.querySelector("#gcClose").addEventListener("click", closeChat);

    chats.forEach(function (c, idx) {
      addTimeout(function () {
        if (!alive || !wrap.parentNode) return;
        var row = document.createElement("div");
        row.className = "gchat-msg";
        row.innerHTML =
          '<div class="gchat-av">' + c.av + '</div>' +
          '<div class="gchat-bub"><div class="gchat-name">' + c.name + '</div>' + c.text + '</div>';
        body.appendChild(row);
      }, idx * 750);
    });
    addTimeout(closeChat, 8500);
  }

  /* =====================================================================
     11D. 20 ULTRA-MODERN 2026 MOBILE DISTRACTIONS
     ===================================================================== */
  // 1. Apple Intelligence 4-edge rainbow glow + Siri orb
  function nAppleIntel() {
    var glow = document.createElement("div");
    glow.className = "n-ai-glow";
    var bar = document.createElement("div");
    bar.className = "n-siri-bar";
    bar.style.display = "flex";
    bar.style.alignItems = "center";
    bar.style.gap = "10px";
    bar.innerHTML = '<div class="siri-orb"></div><span>Siri：「你剛剛說的是火星嗎？」</span>';
    fxRoot.appendChild(glow);
    fxRoot.appendChild(bar);
    addTimeout(function () {
      if (glow.parentNode) glow.remove();
      if (bar.parentNode) bar.remove();
    }, 5500);
  }

  // 2. AI Content Policy Blur Box
  function nContentPolicy() {
    var old = cardStage.querySelector(".n-policy-overlay");
    if (old) old.remove();
    var el = document.createElement("div");
    el.className = "n-policy-overlay";
    el.innerHTML =
      '<div style="font-size:36px;">🛡️</div>' +
      '<div style="font-size:16px;font-weight:900;">此圖片因違反地理安全政策已被隱藏</div>' +
      '<div style="font-size:12.5px;opacity:0.78;">審查原因：特徵太明顯了，怕你猜太快</div>' +
      '<button type="button" class="n-policy-btn" id="nPolBtn">提出申訴並顯示</button>';
    cardStage.appendChild(el);
    function dismiss() { if (el.parentNode) el.remove(); }
    el.querySelector("#nPolBtn").addEventListener("click", dismiss);
    addTimeout(dismiss, 7500);
  }

  // 3. Context Window Compacting
  function nCompacting() {
    var el = document.createElement("div");
    el.className = "n-compact-bar";
    el.innerHTML =
      '<div>⚡ Compacting conversation... 正在幫你遺忘剛刮開的線索 (68%)</div>' +
      '<div class="n-compact-track"><div class="n-compact-fill"></div></div>';
    fxRoot.appendChild(el);
    cardStage.style.opacity = "0.55";
    addTimeout(function () {
      cardStage.style.opacity = "";
      if (el.parentNode) el.remove();
    }, 5000);
  }

  // 4. Fake Bank OTP SMS (authentic iOS Messages banner)
  function nOtpSms() {
    showIosNotification(BRAND_SVG.sms, "系統驗證中心", "您的猜題一次驗證碼為 878787，請勿告知隔壁玩家（有效期限 3 秒）。", "現在", 4800);
  }

  // 5. iCloud Photo Sync Ring (authentic iOS Photos circular progress pie)
  function nIcloudSync() {
    var el = document.createElement("div");
    el.className = "n-icloud-wrap";
    el.innerHTML =
      '<div class="n-icloud-ring" style="border:none;animation:none;width:36px;height:36px;">' +
        '<svg viewBox="0 0 36 36" width="36" height="36">' +
          '<circle cx="18" cy="18" r="15" fill="rgba(0,0,0,0.45)" stroke="rgba(255,255,255,0.45)" stroke-width="2"/>' +
          '<circle cx="18" cy="18" r="10" fill="none" stroke="#fff" stroke-width="4" stroke-dasharray="63" stroke-dashoffset="42" transform="rotate(-90 18 18)" style="animation:spin 1.1s linear infinite;transform-origin:18px 18px;"/>' +
        '</svg>' +
      '</div>';
    addCardMicroEl(el, 6000);
    showToast("正在從 iCloud 照片下載原始影像...", "", 2200);
  }

  // 6. IG Stories 12-segment bar (authentic Instagram UI)
  function nIgStories() {
    var segs = "";
    for (var i = 0; i < 12; i++) {
      segs += '<div class="n-ig-seg' + (i < 5 ? " done" : i === 5 ? " active" : "") + '"></div>';
    }
    var el = document.createElement("div");
    el.className = "n-ig-top";
    el.innerHTML =
      '<div class="n-ig-bars">' + segs + '</div>' +
      '<div style="display:flex;align-items:center;justify-content:space-between;">' +
        '<div style="display:flex;align-items:center;gap:8px;">' +
          '<div class="ig-av-ring"><div class="ig-av-inner">G3</div></div>' +
          '<span style="font-size:13px;font-weight:700;color:#fff;">guess_country</span>' +
          '<span style="font-size:12px;color:rgba(255,255,255,0.65);">2分鐘</span>' +
        '</div>' +
        '<span style="font-size:16px;color:#fff;letter-spacing:2px;">•••</span>' +
      '</div>';
    addCardMicroEl(el, 7000);
  }

  // 7. Threads Viral Post Notification (authentic iOS notification)
  function nThreads() {
    showIosNotification(BRAND_SVG.threads, "Threads · @taiwan_netizen", "脆友熱議：剛剛看到有人連這國都猜不出來，真的笑死...", "剛剛", 5200);
  }

  // 8. Apple Find My Left Behind (authentic iOS Find My banner)
  function nFindMy() {
    showIosNotification(BRAND_SVG.findMy, "尋找", "已遺落「您的地理常識」・最後已知位置位於 12 公里外。", "現在", 5000);
  }

  // 9. Google Meet / Teams Mic-On Alert
  function nMeetMic() {
    var el = document.createElement("div");
    el.className = "n-meet-red";
    el.innerHTML =
      '<div style="display:flex;align-items:center;gap:9px;">' +
        BRAND_SVG.mic +
        '<span>會議中：您的麥克風目前為開啟狀態（42 人正在聽）</span>' +
      '</div>' +
      '<span style="background:rgba(0,0,0,0.32);padding:4px 10px;border-radius:999px;white-space:nowrap;font-size:12px;">靜音</span>';
    fxRoot.appendChild(el);
    function dismiss() { if (el.parentNode) el.remove(); }
    el.addEventListener("click", function () {
      showToast("😅 嚇到了吧！其實根本沒開會", "", 1800);
      dismiss();
    });
    addTimeout(dismiss, 6200);
  }

  // 10. Snapchat / IG Screenshot Alert
  function nSnapShot() {
    showCapsule("隔壁玩家已對您的畫面進行截圖", 4200);
  }

  // 11. Authentic Apple Pay Sheet
  function nApplePay() {
    var el = document.createElement("div");
    el.className = "n-pay-sheet";
    el.innerHTML =
      '<div class="ap-header">' +
        '<div style="display:flex;align-items:center;gap:4px;font-size:19px;font-weight:600;letter-spacing:-0.02em;">' + BRAND_SVG.apple + '<span>Pay</span></div>' +
        '<button type="button" class="ap-close-x" id="apClose">✕</button>' +
      '</div>' +
      '<div class="ap-row" id="apCard" style="cursor:pointer;">' +
        '<div style="display:flex;align-items:center;gap:10px;">' +
          '<div style="width:42px;height:28px;border-radius:5px;background:linear-gradient(135deg,#475569,#0f172a);border:0.5px solid rgba(255,255,255,0.3);display:flex;align-items:center;justify-content:center;font-size:9px;font-weight:800;">VISA</div>' +
          '<div><div style="font-weight:600;">Welfare Titanium</div><div style="font-size:12px;color:#9ca3af;">•••• 8787</div></div>' +
        '</div>' +
        '<span style="color:#9ca3af;">›</span>' +
      '</div>' +
      '<div class="ap-row">' +
        '<span style="color:#9ca3af;">支付 猜國家急救站</span>' +
        '<span style="font-size:18px;font-weight:700;">NT$50</span>' +
      '</div>' +
      '<div class="ap-sidebtn-hint" id="apMsg">' +
        '<div class="ap-ring-icon"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#0a84ff" stroke-width="2.2"><rect x="7" y="2" width="10" height="20" rx="2"/><line x1="19" y1="7" x2="19" y2="11"/></svg></div>' +
        '<span>連按兩下側邊按鈕以付款</span>' +
      '</div>';
    fxRoot.appendChild(el);
    requestAnimationFrame(function () { el.classList.add("is-open"); });
    function closePay() { el.classList.remove("is-open"); setTimeout(function () { if (el.parentNode) el.remove(); }, 340); }
    el.querySelector("#apClose").addEventListener("click", closePay);
    el.querySelector("#apCard").addEventListener("click", function () {
      el.querySelector("#apMsg").innerHTML = '<span style="color:#ff453a;">交易失敗：餘額不足（免費讓你繼續刮）</span>';
      setTimeout(closePay, 1000);
    });
    addTimeout(closePay, 6500);
  }

  // 12. Authentic Taiwan E-Invoice Barcode Card
  function nInvoice() {
    var el = document.createElement("div");
    el.className = "fx-backdrop ios-backdrop";
    el.innerHTML =
      '<div class="n-invoice-card">' +
        '<div class="inv-head"><span>財政部 雲端發票載具</span><span style="font-size:12px;opacity:0.9;">手機條碼</span></div>' +
        '<div class="inv-body">' +
          '<div class="n-barcode"></div>' +
          '<div style="font-family:ui-monospace,Menlo,monospace;font-size:20px;font-weight:800;letter-spacing:0.14em;color:#111827;">/AB87C99</div>' +
          '<div style="font-size:11.5px;color:#6b7280;margin-top:8px;">請出示給店員刷載具（點擊任意處關閉）</div>' +
        '</div>' +
      '</div>';
    fxRoot.appendChild(el);
    function closeInv() { if (el.parentNode) el.remove(); }
    el.addEventListener("click", closeInv);
    addTimeout(closeInv, 5800);
  }

  // 13. Authentic Uber Eats iOS Notification
  function nDelivery() {
    showIosNotification(BRAND_SVG.uberEats, "Uber Eats", "外送員已將「這題的答案」放在門口並拍照回傳（照片是空的）。", "現在", 5000);
  }

  // 14. Authentic Google Maps Emerald Nav Bar
  function nGmaps() {
    var el = document.createElement("div");
    el.className = "n-gmaps";
    el.innerHTML =
      BRAND_SVG.turnRight +
      '<div>' +
        '<div style="font-size:16px;font-weight:800;">300 公尺 · 向右轉往正確國家</div>' +
        '<div style="font-size:12px;opacity:0.88;margin-top:1px;">正在重新規劃路線...</div>' +
      '</div>';
    fxRoot.appendChild(el);
    addTimeout(function () { if (el.parentNode) el.remove(); }, 5500);
  }

  // 15. Authentic Convenience Store Pickup SMS
  function nCvsPickup() {
    showIosNotification(BRAND_SVG.sms, "7-ELEVEN 交貨便", "您訂購的「地理智商」今日為取貨最後一天，逾期將退回原門市！", "現在", 5000);
  }

  // 16. iOS NameDrop Liquid Top Glow
  function nNameDrop() {
    var el = document.createElement("div");
    el.className = "n-namedrop";
    el.innerHTML =
      '<div style="font-size:17px;font-weight:700;letter-spacing:0.02em;">NameDrop</div>' +
      '<div style="font-size:13px;margin-top:4px;opacity:0.92;" id="ndSub">正在與鄰近 iPhone 分享答案...</div>';
    fxRoot.appendChild(el);
    if (navigator.vibrate) navigator.vibrate([30, 50, 30]);
    addTimeout(function () {
      if (el.parentNode) el.querySelector("#ndSub").textContent = "無法共享：隔壁的 iPhone 也猜不出來";
    }, 1800);
    addTimeout(function () { if (el.parentNode) el.remove(); }, 5000);
  }

  // 17. Authentic iOS Split-Screen Calculator
  function nSplitCalc() {
    var el = document.createElement("div");
    el.className = "n-calc-sheet";
    el.innerHTML =
      '<div style="display:flex;justify-content:space-between;align-items:center;font-size:11.5px;color:#8e8e93;">' +
        '<span>計算機</span>' +
        '<button type="button" id="calcClose" style="border:none;background:none;color:#0a84ff;font-weight:700;font-size:13px;cursor:pointer;">完成</button>' +
      '</div>' +
      '<div style="text-align:right;font-size:15px;color:#8e8e93;padding:2px 8px 0;font-family:ui-monospace,monospace;">87 × 0</div>' +
      '<div class="n-calc-disp">0</div>' +
      '<div class="n-calc-grid">' +
        '<button class="n-calc-k fn">AC</button><button class="n-calc-k fn">±</button><button class="n-calc-k fn">%</button><button class="n-calc-k op">÷</button>' +
        '<button class="n-calc-k">7</button><button class="n-calc-k">8</button><button class="n-calc-k">9</button><button class="n-calc-k op">×</button>' +
        '<button class="n-calc-k">4</button><button class="n-calc-k">5</button><button class="n-calc-k">6</button><button class="n-calc-k op">−</button>' +
      '</div>';
    fxRoot.appendChild(el);
    function closeCalc() { if (el.parentNode) el.remove(); }
    el.querySelector("#calcClose").addEventListener("click", closeCalc);
    addTimeout(closeCalc, 6500);
  }

  // 18. Authentic Google Lens 4-Corner Brackets
  function nGoogleLens() {
    var el = document.createElement("div");
    el.className = "n-lens-box";
    el.style.left = (15 + Math.random() * 35) + "%";
    el.style.top = (22 + Math.random() * 36) + "%";
    el.innerHTML =
      '<div class="lens-corner tl"></div><div class="lens-corner tr"></div>' +
      '<div class="lens-corner bl"></div><div class="lens-corner br"></div>' +
      '<div class="lens-dot" style="top:34%;left:40%;"></div>' +
      '<div class="lens-dot" style="top:60%;left:64%;animation-delay:0.35s;"></div>' +
      '<div class="n-lens-tag" style="display:inline-flex;align-items:center;gap:6px;">' + BRAND_SVG.lens + '<span>銀色刮刮漆 · 信心度 99.8%</span></div>';
    addCardMicroEl(el, 6500);
  }

  // 19. Dark / Light Mode Sensor Glitch Flicker
  function nThemeFlicker() {
    var toggles = [0, 320, 640, 960, 1280, 1600];
    toggles.forEach(function (ms, idx) {
      addTimeout(function () {
        document.body.classList.toggle("n-light-flash", idx % 2 === 0);
      }, ms);
    });
    addTimeout(function () { document.body.classList.remove("n-light-flash"); }, 1950);
    showToast("🌗 環境光感測器異常！深淺模式瘋狂切換中", "warn", 2200);
  }

  // 20. iMessage White-Outline Sticker Slap
  function nStickers() {
    var emojis = ["🫡", "💀", "🗿", "🫠"];
    emojis.forEach(function (em, idx) {
      addTimeout(function () {
        var s = document.createElement("div");
        s.className = "n-sticker";
        s.textContent = em;
        s.style.left = (12 + Math.random() * 62) + "%";
        s.style.top = (14 + Math.random() * 58) + "%";
        s.style.setProperty("--rot", (Math.floor(Math.random() * 34) - 17) + "deg");
        s.addEventListener("click", function () { if (s.parentNode) s.remove(); });
        addCardMicroEl(s, 7500);
      }, idx * 280);
    });
  }

  /* =====================================================================
     12. RANDOM EVENT SCHEDULER (Opening + Mid-Game — Modern & Physical First!)
     ===================================================================== */
  function triggerOpeningEvent() {
    if (state.finished || state.blockingFx) return;
    var roll = Math.random();
    if (roll < 0.16) return; // lucky quiet start
    if (roll < 0.34) {
      pickOne([fxBuffMegaCoin, fxBuffShield])();
      return;
    }
    // Favor physical & modern non-popup openers over heavy modals
    var openers = [
      fxIceFrost,
      fxFlashlight,
      fxGravityDrift,
      fxControlCenter,
      fxDynamicIsland,
      fxLineBossBanner,
      fxGrayscaleOrInvert,
      function () {
        state.modalUsedCount++;
        fxYouTubeAd(3, false);
      }
    ];
    pickOne(openers)();
  }

  function triggerRandomMidEvent() {
    if (state.finished || state.blockingFx) return;
    state.midFxCount++;

    // ~28% chance for a Lucky Buff!
    if (Math.random() < 0.28) {
      var buffs = [fxBuffBomb, fxBuffXray, fxBuffFreeze, fxBuffMegaCoin, fxBuffShield];
      pickOne(buffs)();
      return;
    }

    // Physical & modern-OS interactions (primary pool!)
    var physicalPool = [
      { id: "gravity_drift",  fn: fxGravityDrift },
      { id: "raindrops",      fn: fxRaindrops },
      { id: "flashlight",     fn: fxFlashlight },
      { id: "ice_frost",      fn: fxIceFrost },
      { id: "reverse_touch",  fn: fxReverseTouch },
      { id: "control_center", fn: fxControlCenter },
      { id: "soap_bubbles",   fn: fxSoapBubbles },
      { id: "spray_heal",     fn: fxSprayHeal },
      { id: "toothpick",      fn: fxToothpick },
      { id: "debris",         fn: fxDebrisStorm },
      { id: "shake",          fn: fxScreenShake },
      { id: "filter",         fn: fxGrayscaleOrInvert },
      { id: "apple_charge",   fn: mAppleCharge },
      { id: "mom_call",       fn: fxMomCall },
      { id: "line_boss",      fn: fxLineBossBanner }
    ];

    // Interactive mini-games & occasional classic modals (capped so it never feels spammy!)
    var modalPool = [
      { id: "mg_slider",    fn: function () { mgSliderPuzzle(null); } },
      { id: "mg_timing",    fn: function () { mgTimingBar(null); } },
      { id: "mg_mole",      fn: function () { mgWhackMole(null); } },
      { id: "mg_order",     fn: function () { mgOrder15(null); } },
      { id: "mg_rotate",    fn: function () { mgRotateVerify(null); } },
      { id: "mg_balloon",   fn: function () { mgPumpBalloon(null); } },
      { id: "mg_dino",      fn: function () { mgChromeDino(null); } },
      { id: "claude_status", fn: fxClaudeStatusOutage },
      { id: "ad_math",      fn: adMathGate },
      { id: "ad_shop",      fn: adShakeShop },
      { id: "ad_paywall",   fn: adConfirmShame },
      { id: "ad_5star",     fn: adForce5Star },
      { id: "ad_live",      fn: adLiveStream },
      { id: "loading_99",   fn: fxLoading99 },
      { id: "fake_crash",   fn: fxFakeCrash },
      { id: "privacy_dim",  fn: fxPrivacyDim },
      { id: "yt_mid",       fn: function () { fxYouTubeAd(3, false); } }
    ];

    var useModal = state.modalUsedCount < 1 && Math.random() < 0.34;
    var pool = useModal ? modalPool : physicalPool;
    var available = pool.filter(function (item) { return !state.usedFx[item.id]; });
    if (available.length === 0) available = physicalPool;
    var chosen = pickOne(available);
    state.usedFx[chosen.id] = true;
    if (useModal) state.modalUsedCount++;
    chosen.fn();
  }

  /* =====================================================================
     12B. 30 HARMLESS MICRO-DISTRACTIONS + LIVELY DANMAKU ENGINE
     ===================================================================== */
  var DANMAKU_LINES = [
    "這題超簡單吧？",
    "你刮那邊幹嘛啦 😂",
    "隔壁已經快答出來了喔！",
    "提示：絕對不是火星",
    "這張圖好像在哪看過...",
    "手不要抖啊～",
    "再刮大力一點！！",
    "我阿嬤都猜得出來",
    "666666666",
    "前方高能注意 ⚠️",
    "這國家我去過（在夢裡）",
    "別看彈幕了快刮！",
    "地理老師正在背後看你",
    "哈哈哈哈哈抓到你在偷笑",
    "左上角好像有東西？（才怪）",
    "手速加快！計時在跑喔 ⏱️"
  ];

  var DANMAKU_COLORS = ["#ffffff", "#fde047", "#67e8f9", "#f9a8d4", "#86efac", "#fdba74"];

  function showCapsule(text, duration) {
    var el = document.createElement("div");
    el.className = "m-capsule";
    el.textContent = text;
    fxRoot.appendChild(el);
    requestAnimationFrame(function () { el.classList.add("is-visible"); });
    addTimeout(function () {
      el.classList.remove("is-visible");
      setTimeout(function () { if (el.parentNode) el.remove(); }, 320);
    }, duration || 2800);
  }

  function addCardMicroEl(el, duration) {
    cardStage.appendChild(el);
    addTimeout(function () { if (el.parentNode) el.remove(); }, duration);
    return el;
  }

  // 1. 畫面默默歪頭
  function mTilt() {
    cardStage.classList.add("m-tilt-r");
    addTimeout(function () {
      cardStage.classList.remove("m-tilt-r");
      cardStage.classList.add("m-tilt-l");
      addTimeout(function () { cardStage.classList.remove("m-tilt-l"); }, 4500);
    }, 4500);
  }

  // 2. 假螢幕保護貼裂痕（寫實雙層折射蜘蛛網裂痕）
  function mCrack() {
    var el = document.createElement("div");
    el.className = "m-card-layer";
    el.innerHTML =
      '<svg viewBox="0 0 300 500" width="100%" height="100%" preserveAspectRatio="none">' +
        '<g stroke="rgba(0,0,0,0.42)" stroke-width="2.2" fill="none">' +
          '<path d="M258,48 L220,76 L172,96 L112,158 L55,182" />' +
          '<path d="M258,48 L268,125 L235,212 L255,288" />' +
          '<path d="M258,48 L195,22 M258,48 L298,18 M258,48 L298,84" />' +
          '<path d="M220,76 L195,152 L138,248" />' +
          '<path d="M258,48 L244,62 L262,72 L248,42 Z" />' +
        '</g>' +
        '<g stroke="rgba(255,255,255,0.88)" stroke-width="1.15" fill="none">' +
          '<path d="M258,48 L220,76 L172,96 L112,158 L55,182" />' +
          '<path d="M258,48 L268,125 L235,212 L255,288" />' +
          '<path d="M258,48 L195,22 M258,48 L298,18 M258,48 L298,84" />' +
          '<path d="M220,76 L195,152 L138,248" />' +
          '<circle cx="258" cy="48" r="3" fill="rgba(255,255,255,0.9)" stroke="none"/>' +
        '</g>' +
      '</svg>';
    addCardMicroEl(el, 8000);
  }

  // 3. 畫面水平鏡像翻轉
  function mMirror() {
    cardStage.classList.add("m-mirror");
    addTimeout(function () { cardStage.classList.remove("m-mirror"); }, 9000);
  }

  // 4. 懷舊 CRT 掃描線
  function mCrt() {
    var el = document.createElement("div");
    el.className = "m-card-layer m-crt";
    addCardMicroEl(el, 8000);
  }

  // 5. 螢幕起霧水氣
  function mFog() {
    var el = document.createElement("div");
    el.className = "m-card-layer m-fog";
    addCardMicroEl(el, 8100);
  }

  // 6. 假電量 1% 紅字閃爍（真實 iOS 電池圖示）
  function mBattery() {
    var el = document.createElement("div");
    el.className = "m-battery";
    el.innerHTML = BRAND_SVG.battery1 + '<span>1%</span>';
    addCardMicroEl(el, 7500);
  }

  // 7. 假頭髮掉在螢幕上
  function mHair() {
    var el = document.createElement("div");
    el.className = "m-card-layer";
    el.innerHTML =
      '<svg viewBox="0 0 300 500" width="100%" height="100%">' +
        '<path d="M75,210 C115,175 155,255 198,215 C225,190 245,235 262,258" stroke="#111" stroke-width="1.35" stroke-linecap="round" fill="none" opacity="0.88"/>' +
      '</svg>';
    addCardMicroEl(el, 10000);
  }

  // 8. 蒼蠅／蚊子飛過
  function mBug() {
    var el = document.createElement("div");
    el.className = "m-bug";
    el.textContent = pickOne(["🪰", "🦟"]);
    function moveBug() {
      el.style.left = (15 + Math.random() * 70) + "vw";
      el.style.top = (15 + Math.random() * 55) + "vh";
      el.style.transform = "rotate(" + Math.floor(Math.random() * 360) + "deg)";
    }
    moveBug();
    fxRoot.appendChild(el);
    el.addEventListener("click", moveBug);
    var iv = setInterval(function () {
      if (state.finished || !el.parentNode) { clearInterval(iv); return; }
      moveBug();
    }, 1100);
    addTimeout(function () {
      clearInterval(iv);
      if (el.parentNode) el.remove();
    }, 10000);
  }

  // 9. 吃炸雞油膩指紋印
  function mGreasyPrints() {
    var wrap = document.createElement("div");
    wrap.className = "m-card-layer";
    for (var i = 0; i < 3; i++) {
      var fp = document.createElement("div");
      fp.className = "m-fingerprint";
      fp.style.left = (15 + Math.random() * 62) + "%";
      fp.style.top = (18 + Math.random() * 55) + "%";
      fp.style.transform = "rotate(" + Math.floor(Math.random() * 90 - 45) + "deg)";
      wrap.appendChild(fp);
    }
    addCardMicroEl(wrap, 9000);
  }

  // 10. 熱鬧吐槽彈幕（多條連發！）
  function mDanmaku() {
    var count = 5 + Math.floor(Math.random() * 3);
    for (var i = 0; i < count; i++) {
      (function (idx) {
        addTimeout(function () {
          var el = document.createElement("div");
          el.className = "m-danmaku";
          el.textContent = pickOne(DANMAKU_LINES);
          el.style.top = (10 + ((idx * 11 + Math.floor(Math.random() * 8)) % 62)) + "vh";
          el.style.fontSize = (15 + Math.floor(Math.random() * 8)) + "px";
          el.style.color = pickOne(DANMAKU_COLORS);
          var dur = 3.8 + Math.random() * 2.4;
          el.style.animationDuration = dur + "s";
          fxRoot.appendChild(el);
          setTimeout(function () { if (el.parentNode) el.remove(); }, dur * 1000 + 200);
        }, idx * 380);
      })(i);
    }
  }

  // 11. 假系統更新浮球
  function mUpdateBubble() {
    var el = document.createElement("div");
    el.className = "m-bubble";
    el.textContent = "系統更新 99%";
    el.addEventListener("click", function () { if (el.parentNode) el.remove(); });
    fxRoot.appendChild(el);
    addTimeout(function () { if (el.parentNode) el.remove(); }, 4800);
  }

  // 12. 假螢幕錄影紅點
  function mRecDot() {
    var el = document.createElement("div");
    el.className = "m-rec";
    el.innerHTML = '<span class="m-rec-dot"></span>REC 正在錄製你的困惑表情...';
    addCardMicroEl(el, 8000);
  }

  // 13. 浮誇愛心／星星刮痕尾跡
  function mHeartTrail() {
    state.heartTrailActive = true;
    addTimeout(function () { state.heartTrailActive = false; }, 9000);
  }

  // 14. 觸控微偏移 18px
  function mTouchOffset() {
    state.touchOffsetX = 18;
    state.touchOffsetY = -18;
    addTimeout(function () {
      state.touchOffsetX = 0;
      state.touchOffsetY = 0;
    }, 8500);
  }

  // 15. 銀漆強光反光掃過
  function mGlare() {
    var el = document.createElement("div");
    el.className = "m-card-layer m-glare";
    addCardMicroEl(el, 1300);
  }

  // 16. 局部「機密／🔞」小馬賽克貼紙
  function mMosaic() {
    var el = document.createElement("div");
    el.className = "m-mosaic-tag";
    el.textContent = pickOne(["🔞 機密線索", "🚧 施工遮擋", "🔒 會員限定"]);
    el.style.left = (15 + Math.random() * 45) + "%";
    el.style.top = (20 + Math.random() * 50) + "%";
    addCardMicroEl(el, 7500);
  }

  // 17. 銀漆浮現心理戰文字
  function mPsyText() {
    var el = document.createElement("div");
    el.className = "m-psy-text";
    el.style.top = (25 + Math.random() * 42) + "%";
    el.textContent = pickOne(["往左上刮（才怪）", "這題絕對不是台灣", "再刮 3 秒就猜到了吧？", "好像快看到了喔 👀"]);
    addCardMicroEl(el, 7500);
  }

  // 18. 廢話 AI 小提示氣泡
  function mUselessTip() {
    showToast(pickOne([
      "💡 小提示：這個國家在地球上",
      "💡 小提示：這張圖是彩色的",
      "💡 小提示：答案不是火星",
      "💡 小提示：刮開就會看到圖片喔"
    ]), "", 2800);
  }

  // 19. Placeholder 心理戰
  function mPlaceholderTroll() {
    var orig = "輸入國家名稱（中／英）";
    answerInput.placeholder = pickOne(["隔壁已經舉手了喔...", "手不要抖～", "不要猜火星", "你確定認識這國嗎？"]);
    addTimeout(function () { answerInput.placeholder = orig; }, 9000);
  }

  // 20. 「送出」按鈕改名
  function mSubmitRename() {
    submitBtn.textContent = pickOne(["放棄", "確定？", "就決定它", "點我啊"]);
    addTimeout(function () { submitBtn.textContent = "送出"; }, 9000);
  }

  // 21. 「送出」按鈕害羞縮水
  function mSubmitShrink() {
    submitBtn.classList.add("m-shrink");
    addTimeout(function () { submitBtn.classList.remove("m-shrink"); }, 9000);
  }

  // 22. 輸入框字距拉超開＋斜體微晃
  function mInputWobble() {
    answerInput.classList.add("m-wobble");
    addTimeout(function () { answerInput.classList.remove("m-wobble"); }, 9000);
  }

  // 23. 假「偷看中」小狀態
  function mPeekingStatus() {
    var el = document.createElement("div");
    el.className = "m-peek-pill";
    el.textContent = pickOne(["👀 AI 正在偷看你打什麼...", "⌨️ 隔壁玩家正在輸入中..."]);
    fxRoot.appendChild(el);
    addTimeout(function () { if (el.parentNode) el.remove(); }, 6500);
  }

  // 24. 輸入框夜店霓虹跑馬燈
  function mNeonBorder() {
    answerInput.classList.add("m-neon");
    addTimeout(function () { answerInput.classList.remove("m-neon"); }, 9000);
  }

  // 25. Authentic iOS AirDrop Sheet
  function mAirDrop() {
    var el = document.createElement("div");
    el.className = "fx-backdrop ios-backdrop";
    el.innerHTML =
      '<div class="airdrop-card">' +
        '<div style="padding:16px 16px 0;display:flex;flex-direction:column;align-items:center;gap:4px;">' +
          BRAND_SVG.airdrop +
          '<div style="font-size:16px;font-weight:700;">AirDrop</div>' +
          '<div style="font-size:13px;color:rgba(255,255,255,0.76);">「陌生人的 iPhone」想分享一張照片</div>' +
        '</div>' +
        '<div class="airdrop-preview">' +
          '<span style="position:relative;z-index:2;font-size:13px;font-weight:800;letter-spacing:0.08em;color:#fff;background:rgba(0,0,0,0.45);padding:4px 10px;border-radius:6px;">標準答案_絕密.jpg</span>' +
        '</div>' +
        '<div class="airdrop-actions">' +
          '<button type="button" class="airdrop-btn" id="adDecline" style="font-weight:400;">拒絕</button>' +
          '<button type="button" class="airdrop-btn" id="adAccept">接受</button>' +
        '</div>' +
      '</div>';
    fxRoot.appendChild(el);
    function dismiss() { if (el.parentNode) el.remove(); }
    el.querySelector("#adDecline").addEventListener("click", dismiss);
    el.querySelector("#adAccept").addEventListener("click", function () {
      showToast("😜 想得美！怎麼可能真的傳答案給你", "", 2200);
      dismiss();
    });
    addTimeout(dismiss, 5200);
  }

  // 26. 假 2G 訊號切換條
  function mFake2G() {
    showCapsule("行動數據訊號微弱・已切換為 EDGE (2G)", 3400);
  }

  // 27. 假自動截圖閃光
  function mFakeScreenshot() {
    var flash = document.createElement("div");
    flash.className = "m-flash";
    fxRoot.appendChild(flash);
    setTimeout(function () { if (flash.parentNode) flash.remove(); }, 280);
    var thumb = document.createElement("div");
    thumb.className = "m-shot-thumb";
    thumb.innerHTML = '<div style="height:56px;border-radius:6px;background:linear-gradient(135deg,#1e293b,#475569);margin-bottom:4px;display:flex;align-items:center;justify-content:center;color:#fff;font-size:10px;">截圖預覽</div>已儲存猶豫畫面';
    fxRoot.appendChild(thumb);
    addTimeout(function () { if (thumb.parentNode) thumb.remove(); }, 2800);
  }

  // 28. Authentic iOS AirPods Pro Connected Banner
  function mAirPods() {
    var el = document.createElement("div");
    el.className = "airpods-pill";
    el.innerHTML =
      BRAND_SVG.airpods +
      '<div style="text-align:left;line-height:1.25;">' +
        '<div style="font-size:13.5px;font-weight:700;">隔壁同學的 AirPods Pro</div>' +
        '<div style="font-size:11.5px;color:#9ca3af;">已連線</div>' +
      '</div>' +
      '<svg width="26" height="26" viewBox="0 0 28 28">' +
        '<circle cx="14" cy="14" r="11" fill="none" stroke="rgba(255,255,255,0.18)" stroke-width="2.5"/>' +
        '<circle cx="14" cy="14" r="11" fill="none" stroke="#30d158" stroke-width="2.5" stroke-dasharray="69" stroke-dashoffset="5" transform="rotate(-90 14 14)"/>' +
        '<text x="14" y="17.5" text-anchor="middle" fill="#fff" font-size="8.5" font-weight="700">96</text>' +
      '</svg>';
    fxRoot.appendChild(el);
    requestAnimationFrame(function () { el.classList.add("is-visible"); });
    addTimeout(function () {
      el.classList.remove("is-visible");
      setTimeout(function () { if (el.parentNode) el.remove(); }, 360);
    }, 3400);
  }

  // 29. Authentic iOS Left-Edge Volume HUD
  function mFakeVolume() {
    var el = document.createElement("div");
    el.className = "m-vol-wrap";
    el.innerHTML = '<div class="m-vol-track"><div class="m-vol-fill"></div></div>';
    fxRoot.appendChild(el);
    addTimeout(function () { if (el.parentNode) el.remove(); }, 2500);
  }

  // 30. 假戰報心理壓迫
  function mFakeLeaderboard() {
    var sec = 7 + Math.random() * 6;
    var secStr = (sec < 10 ? "00:0" : "00:") + sec.toFixed(2);
    showCapsule("🏆 剛才有人 " + secStr + " 過關了！（才怪）", 3200);
  }

  // 31. Authentic Apple MagSafe Charging Ring (blocks scratching until animation ends)
  function mAppleCharge() {
    if (state.blockingFx) return;
    state.blockingFx = true;
    isDrawing = false;
    activePointerId = null;
    lastPt = null;
    answerInput.blur();
    var pct = pickOne([12, 27, 68, 84, 99, 100]);
    var dashTo = Math.round(440 * (1 - pct / 100));
    var el = document.createElement("div");
    el.className = "m-magsafe";
    el.innerHTML =
      '<div class="magsafe-svg-wrap">' +
        '<svg viewBox="0 0 160 160" width="176" height="176">' +
          '<circle cx="80" cy="80" r="70" fill="rgba(22,24,30,0.72)" stroke="rgba(48,209,88,0.22)" stroke-width="11"/>' +
          '<circle class="magsafe-arc" style="--dash-to:' + dashTo + '" cx="80" cy="80" r="70" fill="none" stroke="#30d158" stroke-width="11" stroke-linecap="round" transform="rotate(-90 80 80)"/>' +
        '</svg>' +
        BRAND_SVG.bolt +
      '</div>' +
      '<div class="m-magsafe-text">' + pct + '% 已充電</div>';
    fxRoot.appendChild(el);
    if (navigator.vibrate) navigator.vibrate([25, 45, 25]);
    addTimeout(function () {
      if (el.parentNode) el.remove();
      state.blockingFx = false;
    }, 3850);
  }

  // 32. Authentic Claude Weekly Limit Toast
  function mClaudeLimit() {
    var el = document.createElement("div");
    el.className = "m-claude-limit";
    el.innerHTML =
      '<div class="m-claude-icon">' + BRAND_SVG.claude + '</div>' +
      '<div style="flex:1;min-width:0;">' +
        '<div class="m-claude-title">Claude</div>' +
        '<div class="m-claude-msg">You\'ve hit your weekly limit · resets 6pm (Asia/Taipei)</div>' +
      '</div>' +
      '<div class="claude-upgrade-pill">Upgrade</div>';
    fxRoot.appendChild(el);
    requestAnimationFrame(function () { el.classList.add("is-visible"); });
    function dismiss() {
      el.classList.remove("is-visible");
      setTimeout(function () { if (el.parentNode) el.remove(); }, 320);
    }
    el.addEventListener("click", dismiss);
    addTimeout(dismiss, 4600);
  }

  // 33. Authentic status.claude.com Major Outage Page
  function fxClaudeStatusOutage() {
    if (tryBlockWithShield("claude_status")) return;
    answerInput.blur();
    state.blockingFx = true;
    isDrawing = false;
    activePointerId = null;
    lastPt = null;

    function buildBars(tailStates) {
      var html = "";
      for (var i = 0; i < 30; i++) {
        var idxFromEnd = 29 - i;
        var cls = idxFromEnd < tailStates.length ? tailStates[tailStates.length - 1 - idxFromEnd] : "";
        html += '<div class="cs-bar' + (cls ? " " + cls : "") + '"></div>';
      }
      return html;
    }

    var el = document.createElement("div");
    el.className = "fx-backdrop cs-screen";
    el.innerHTML =
      '<div class="cs-wrap">' +
        '<div class="cs-header">' +
          '<div class="cs-brand"><span style="color:#d97757;display:inline-flex;">' + BRAND_SVG.claude + '</span><span>Claude Status</span></div>' +
          '<span class="cs-sub-pill">SUBSCRIBE</span>' +
        '</div>' +
        '<div class="cs-banner" id="csBanner">' +
          '<span id="csBannerTxt">Major System Outage</span>' +
          '<span style="font-size:12px;opacity:0.9;">HTTP 529</span>' +
        '</div>' +
        '<div class="cs-incident" id="csInc">' +
          '<div class="cs-inc-title">Elevated errors on Claude Opus &amp; ScratchCard API</div>' +
          '<div class="cs-inc-body"><b>Investigating</b> - We are investigating elevated <code>529 overloaded_error</code> rates caused by players scratching too aggressively.</div>' +
          '<div class="cs-inc-time">Just now · Asia/Taipei</div>' +
        '</div>' +
        '<div class="cs-components">' +
          '<div class="cs-row">' +
            '<div class="cs-row-top"><span class="cs-row-name">claude.ai</span><span class="cs-row-state red" data-st>Major Outage</span></div>' +
            '<div class="cs-bars">' + buildBars(["amber", "red", "red"]) + '</div>' +
          '</div>' +
          '<div class="cs-row">' +
            '<div class="cs-row-top"><span class="cs-row-name">Claude API</span><span class="cs-row-state red" data-st>Major Outage</span></div>' +
            '<div class="cs-bars">' + buildBars(["amber", "amber", "red"]) + '</div>' +
          '</div>' +
          '<div class="cs-row">' +
            '<div class="cs-row-top"><span class="cs-row-name">Claude Code</span><span class="cs-row-state amber" data-st>Degraded Performance</span></div>' +
            '<div class="cs-bars">' + buildBars(["amber", "amber"]) + '</div>' +
          '</div>' +
          '<div class="cs-row">' +
            '<div class="cs-row-top"><span class="cs-row-name">Player Geography Brain</span><span class="cs-row-state red" data-st>Major Outage</span></div>' +
            '<div class="cs-bars">' + buildBars(["red", "red", "red", "red"]) + '</div>' +
          '</div>' +
        '</div>' +
        '<button type="button" class="cs-refresh-btn" id="csRetry">Refresh Status（重試恢復連線）</button>' +
      '</div>';
    fxRoot.appendChild(el);

    var retrying = false;
    el.querySelector("#csRetry").addEventListener("click", function () {
      if (retrying) return;
      retrying = true;
      var btn = el.querySelector("#csRetry");
      btn.textContent = "Monitoring → Resolved...";
      setTimeout(function () {
        el.querySelector("#csBanner").classList.add("is-ok");
        el.querySelector("#csBannerTxt").textContent = "All Systems Operational";
        el.querySelectorAll("[data-st]").forEach(function (s) {
          s.className = "cs-row-state green";
          s.textContent = "Operational";
        });
        setTimeout(function () {
          if (el.parentNode) el.remove();
          state.blockingFx = false;
        }, 550);
      }, 450);
    });
  }

  var MICRO_FX_POOL = [
    { weight: 5, fn: mDanmaku }, // Extra lively Danmaku frequency!
    { weight: 2, fn: mAppleCharge },
    { weight: 2, fn: mClaudeLimit },
    { weight: 2, fn: fxAiThinkingStack },
    { weight: 2, fn: fxFaceIdFail },
    { weight: 2, fn: fxGroupChat },
    { weight: 2, fn: nAppleIntel },
    { weight: 2, fn: nContentPolicy },
    { weight: 2, fn: nCompacting },
    { weight: 2, fn: nFindMy },
    { weight: 2, fn: nMeetMic },
    { weight: 2, fn: nApplePay },
    { weight: 2, fn: nInvoice },
    { weight: 2, fn: nNameDrop },
    { weight: 2, fn: nGoogleLens },
    { weight: 2, fn: nStickers },
    { weight: 1, fn: nOtpSms },
    { weight: 1, fn: nIcloudSync },
    { weight: 1, fn: nIgStories },
    { weight: 1, fn: nThreads },
    { weight: 1, fn: nSnapShot },
    { weight: 1, fn: nDelivery },
    { weight: 1, fn: nGmaps },
    { weight: 1, fn: nCvsPickup },
    { weight: 1, fn: nSplitCalc },
    { weight: 1, fn: nThemeFlicker },
    { weight: 2, fn: fxDynamicIsland },
    { weight: 2, fn: fxRaindrops },
    { weight: 2, fn: fxSoapBubbles },
    { weight: 2, fn: fxGravityDrift },
    { weight: 2, fn: function () { applyGenzSuffixNow(false); } },
    { weight: 2, fn: function () { fxFakeErrorBox(); } },
    { weight: 1, fn: fxEnglishOnly },
    { weight: 1, fn: mTilt },
    { weight: 1, fn: mCrack },
    { weight: 1, fn: mMirror },
    { weight: 1, fn: mCrt },
    { weight: 1, fn: mFog },
    { weight: 1, fn: mBattery },
    { weight: 1, fn: mHair },
    { weight: 1, fn: mBug },
    { weight: 1, fn: mGreasyPrints },
    { weight: 1, fn: mUpdateBubble },
    { weight: 1, fn: mRecDot },
    { weight: 1, fn: mHeartTrail },
    { weight: 1, fn: mTouchOffset },
    { weight: 1, fn: mGlare },
    { weight: 1, fn: mMosaic },
    { weight: 1, fn: mPsyText },
    { weight: 1, fn: mUselessTip },
    { weight: 1, fn: mPlaceholderTroll },
    { weight: 1, fn: mSubmitRename },
    { weight: 1, fn: mSubmitShrink },
    { weight: 1, fn: mInputWobble },
    { weight: 1, fn: mPeekingStatus },
    { weight: 1, fn: mNeonBorder },
    { weight: 1, fn: mAirDrop },
    { weight: 1, fn: mFake2G },
    { weight: 1, fn: mFakeScreenshot },
    { weight: 1, fn: mAirPods },
    { weight: 1, fn: mFakeVolume },
    { weight: 1, fn: mFakeLeaderboard }
  ];

  function scheduleNextMicroFx(delayMs) {
    addTimeout(function () {
      if (!state.finished && !state.blockingFx) {
        pickWeighted(MICRO_FX_POOL).fn();
      }
      scheduleNextMicroFx(2400 + Math.random() * 2000);
    }, delayMs);
  }

  /* =====================================================================
     13. SUBMIT & VICTORY FLOW
     ===================================================================== */
  function evaluateAnswer() {
    answerInput.classList.remove("fx-invisible");
    answerInput.classList.remove("fx-passmask");
    resetRunawaySubmit();
    var raw = answerInput.value;
    if (!raw.trim()) {
      answerInput.classList.add("is-wrong");
      setTimeout(function () { answerInput.classList.remove("is-wrong"); }, 380);
      return;
    }

    // Fake English-only input restriction (blocks 1st Chinese submit, then laughs and lets 2nd pass!)
    if (state.englishOnlyUntil > performance.now() && /[^\x00-\x7F]/.test(raw)) {
      if (!state.englishRejectedOnce) {
        state.englishRejectedOnce = true;
        fxFakeErrorBox("❌ 格式錯誤：此欄位目前僅接受英文（A-Z）！請改打英文（或再按一次試試）");
        return;
      } else {
        state.englishOnlyUntil = 0;
        answerInput.placeholder = "輸入國家名稱（中／英）";
        showToast("😜 騙你的啦！其實中文也收！", "buff", 1800);
      }
    }

    var revealed = verifyAndDecrypt(entry, raw);
    if (revealed) {
      onVictory(revealed, getElapsedMs());
    } else {
      answerInput.classList.add("is-wrong");
      if (navigator.vibrate) navigator.vibrate([40, 30, 40]);
      showToast("❌ 猜錯了！再仔細刮刮看線索！", "warn", 1700);
      setTimeout(function () { answerInput.classList.remove("is-wrong"); }, 400);
    }
  }

  function onSubmitClick() {
    if (!state.started || state.finished || state.blockingFx) return;
    if (!answerInput.value.trim()) {
      answerInput.classList.add("is-wrong");
      setTimeout(function () { answerInput.classList.remove("is-wrong"); }, 380);
      answerInput.focus();
      return;
    }

    // If runaway button is mid-chase (max 2 dodges)
    if (state.runawayActive && state.runawayCount < 2) {
      triggerRunawaySubmit();
      return;
    }
    if (state.runawayActive) {
      resetRunawaySubmit();
    }

    // Random submit-stage pranks (bounded so player is never soft-locked)
    if (state.submitPranksUsed < state.maxSubmitPranks && Math.random() < 0.72) {
      state.submitPranksUsed++;
      var choices = [];
      if (!state.autocorrectUsed) choices.push("autocorrect");
      if (!state.twinUsed) choices.push("twin");
      choices.push("recaptcha", "mg_slider", "mg_timing", "mg_mole", "mg_order", "mg_rotate", "mg_balloon", "mg_dino");
      if (state.runawayCount === 0) choices.push("runaway");

      var picked = pickOne(choices);
      if (picked === "runaway") {
        if (triggerRunawaySubmit()) return;
      } else if (picked === "autocorrect") {
        state.autocorrectUsed = true;
        if (!tryBlockWithShield("autocorrect")) {
          var trollWord = pickOne(["火星", "法克", "義大利", "外太空", "亞特蘭提斯"]);
          answerInput.value = trollWord;
          answerInput.classList.remove("fx-invisible");
          answerInput.classList.remove("fx-passmask");
          showToast("✨ AI 智慧拼字修正已啟用！已貼心改為【" + trollWord + "】", "warn", 2800);
          answerInput.focus();
          return;
        }
      } else if (picked === "recaptcha") {
        fxFakeRecaptcha(evaluateAnswer);
        return;
      } else if (picked === "mg_slider") {
        mgSliderPuzzle(evaluateAnswer);
        return;
      } else if (picked === "mg_timing") {
        mgTimingBar(evaluateAnswer);
        return;
      } else if (picked === "mg_mole") {
        mgWhackMole(evaluateAnswer);
        return;
      } else if (picked === "mg_order") {
        mgOrder15(evaluateAnswer);
        return;
      } else if (picked === "mg_rotate") {
        mgRotateVerify(evaluateAnswer);
        return;
      } else if (picked === "mg_balloon") {
        mgPumpBalloon(evaluateAnswer);
        return;
      } else if (picked === "mg_dino") {
        mgChromeDino(evaluateAnswer);
        return;
      } else if (picked === "twin") {
        fxTwinButtons(evaluateAnswer);
        return;
      }
    }

    evaluateAnswer();
  }

  submitBtn.addEventListener("click", onSubmitClick);
  answerInput.addEventListener("keydown", function (e) {
    if (e.key === "Enter" && !state.isComposing) {
      e.preventDefault();
      onSubmitClick();
    }
  });

  function launchConfetti() {
    var c = document.getElementById("confetti-canvas");
    var ctx = c.getContext("2d");
    c.width = window.innerWidth;
    c.height = window.innerHeight;
    var colors = ["#4ade80", "#facc15", "#38bdf8", "#f472b6", "#fb923c", "#ffffff"];
    var parts = [];
    for (var i = 0; i < 95; i++) {
      parts.push({
        x: Math.random() * c.width,
        y: -20 - Math.random() * c.height * 0.4,
        vx: (Math.random() - 0.5) * 4,
        vy: 3 + Math.random() * 5,
        sz: 6 + Math.random() * 7,
        rot: Math.random() * Math.PI * 2,
        vrot: (Math.random() - 0.5) * 0.25,
        col: pickOne(colors)
      });
    }
    var frames = 0;
    function step() {
      frames++;
      ctx.clearRect(0, 0, c.width, c.height);
      for (var i = 0; i < parts.length; i++) {
        var p = parts[i];
        p.x += p.vx; p.y += p.vy; p.rot += p.vrot;
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        ctx.fillStyle = p.col;
        ctx.fillRect(-p.sz / 2, -p.sz / 2, p.sz, p.sz * 0.6);
        ctx.restore();
      }
      if (frames < 150) requestAnimationFrame(step);
      else ctx.clearRect(0, 0, c.width, c.height);
    }
    step();
  }

  function showVictoryScreen(revealed, elapsedMs, animateConfetti) {
    state.finished = true;
    clearAllTimers();
    fxRoot.innerHTML = "";
    cardStage.className = "card-stage";
    answerInput.blur();
    winZh.textContent = revealed.f + " " + revealed.z;
    winEn.textContent = revealed.e;
    winPhoto.src = entry.m;
    winTime.textContent = formatTime(elapsedMs);
    startOverlay.classList.add("is-hidden");
    winOverlay.classList.add("is-open");
    if (animateConfetti) launchConfetti();
  }

  function onVictory(revealed, elapsedMs) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({ r: revealed, t: elapsedMs }));
    } catch (_) {}
    showVictoryScreen(revealed, elapsedMs, true);
  }

  // Hidden staff reset: tap the victory timer 7 times quickly
  var resetTaps = 0;
  var resetTapTimer = null;
  winTime.addEventListener("click", function () {
    resetTaps++;
    if (resetTapTimer) clearTimeout(resetTapTimer);
    resetTapTimer = setTimeout(function () { resetTaps = 0; }, 1600);
    if (resetTaps >= 7) {
      try { localStorage.removeItem(STORAGE_KEY); } catch (_) {}
      location.reload();
    }
  });

  /* =====================================================================
     14. BOOTSTRAP: CHECK SAVED WIN + PRELOAD IMAGE + START
     ===================================================================== */
  var isAdminMode = new URLSearchParams(window.location.search).get("admin") === "1";
  var autoRngEnabled = !isAdminMode;

  var savedWin = null;
  if (!isAdminMode) {
    try {
      var rawSaved = localStorage.getItem(STORAGE_KEY);
      if (rawSaved) savedWin = JSON.parse(rawSaved);
    } catch (_) {}
  }

  if (savedWin && savedWin.r && typeof savedWin.t === "number") {
    showVictoryScreen(savedWin.r, savedWin.t, false);
    return;
  }

  initCanvases();
  photoLayer.addEventListener("contextmenu", function (e) { e.preventDefault(); });
  silverCanvas.addEventListener("contextmenu", function (e) { e.preventDefault(); });

  photoLayer.onload = function () {
    startBtn.disabled = false;
    startBtn.textContent = "點擊開始";
    syncViewportLayout();
    if (isAdminMode && !state.started) {
      state.started = true;
      state.startPerf = performance.now();
      startOverlay.classList.add("is-hidden");
      syncViewportLayout();
    }
  };
  photoLayer.onerror = function () {
    startBtn.disabled = false;
    startBtn.textContent = "點擊開始";
  };
  photoLayer.src = entry.m;

  startBtn.addEventListener("click", function () {
    if (startBtn.disabled || state.started) return;
    // Optional iOS DeviceMotion permission request on user gesture (never blocks if denied)
    if (typeof DeviceMotionEvent !== "undefined" && typeof DeviceMotionEvent.requestPermission === "function") {
      try { DeviceMotionEvent.requestPermission().catch(function () {}); } catch (_) {}
    }
    state.started = true;
    state.startPerf = performance.now();
    startOverlay.classList.add("is-hidden");
    syncViewportLayout();

    if (autoRngEnabled) {
      addTimeout(triggerOpeningEvent, 500 + Math.random() * 900);
      scheduleNextMicroFx(1800 + Math.random() * 1100);
      addTimeout(function () {
        if (state.midFxCount < state.maxMidFx && !state.blockingFx) triggerRandomMidEvent();
      }, 8500 + Math.random() * 3500);
    }
  });

  // Admin preview bridge (active ONLY when ?admin=1 is passed by admin.html)
  if (isAdminMode) {
    var FX_MAP = {
      // Buffs
      buff_mega_coin: fxBuffMegaCoin,
      buff_shield: fxBuffShield,
      buff_bomb: fxBuffBomb,
      buff_xray: fxBuffXray,
      buff_freeze: fxBuffFreeze,
      // Physical & Modern Mobile Distractions
      p_gravity_drift: fxGravityDrift,
      p_raindrops: fxRaindrops,
      p_flashlight: fxFlashlight,
      p_ice_frost: fxIceFrost,
      p_reverse_touch: fxReverseTouch,
      p_dynamic_island: fxDynamicIsland,
      p_control_center: fxControlCenter,
      p_soap_bubbles: fxSoapBubbles,
      // Interactive Captcha Mini-Games
      mg_slider: function () { mgSliderPuzzle(function () { showToast("✓ 拼圖驗證通過（預覽）", "buff", 1600); }); },
      mg_timing: function () { mgTimingBar(function () { showToast("✓ 反應力驗證通過（預覽）", "buff", 1600); }); },
      mg_mole: function () { mgWhackMole(function () { showToast("✓ 打地鼠驗證通過（預覽）", "buff", 1600); }); },
      mg_order: function () { mgOrder15(function () { showToast("✓ 順序驗證通過（預覽）", "buff", 1600); }); },
      mg_rotate: function () { mgRotateVerify(function () { showToast("✓ 旋轉驗證通過（預覽）", "buff", 1600); }); },
      mg_balloon: function () { mgPumpBalloon(function () { showToast("✓ 氣球爆破驗證通過（預覽）", "buff", 1600); }); },
      mg_dino: function () { mgChromeDino(function () { showToast("✓ 網路已恢復連線（預覽）", "buff", 1600); }); },
      // Heavy & Input Pranks
      yt_ad: function () { fxYouTubeAd(4, true); },
      line_boss: fxLineBossBanner,
      storage_full: fxStorageFull,
      cookie_wall: fxCookieWall,
      loading_99: fxLoading99,
      confirm_hell: fxConfirmHell,
      tiny_x_ad: fxTinyXAd,
      fake_crash: fxFakeCrash,
      privacy_dim: fxPrivacyDim,
      spray_heal: fxSprayHeal,
      toothpick: fxToothpick,
      debris_storm: fxDebrisStorm,
      grayscale_invert: fxGrayscaleOrInvert,
      screen_shake: fxScreenShake,
      thanks_scratch: fxThanksScratch,
      mom_call: fxMomCall,
      fake_vip_mic: fxFakeVipMic,
      runaway_submit: function () { triggerRunawaySubmit(); },
      fake_recaptcha: function () { fxFakeRecaptcha(function () { showToast("✓ 驗證通過（預覽模式）", "buff", 1800); }); },
      twin_buttons: function () { fxTwinButtons(function () { showToast("✓ 選中真送出鈕（預覽模式）", "buff", 1800); }); },
      ai_autocorrect: function () {
        var trollWord = pickOne(["火星", "法克", "義大利", "外太空", "亞特蘭提斯"]);
        answerInput.value = trollWord;
        showToast("✨ AI 智慧拼字修正已啟用！已貼心改為【" + trollWord + "】", "warn", 2600);
      },
      invisible_ink: function () {
        answerInput.classList.add("fx-invisible");
        showToast("👻 隱形墨水已啟動！（10 秒後還原）", "warn", 2200);
        addTimeout(function () { answerInput.classList.remove("fx-invisible"); }, 10000);
      },
      password_mask: function () {
        answerInput.classList.add("fx-passmask");
        showToast("🔒 密碼圓點遮罩已啟用（12 秒・中文可正常輸入）", "warn", 2200);
        addTimeout(function () { answerInput.classList.remove("fx-passmask"); }, 12000);
      },
      evaporate_text: function () {
        state.evaporateActive = true;
        if (!answerInput.value) answerInput.value = "試打文字會蒸發";
        scheduleEvaporate();
        showToast("💨 文字 1.6 秒後開始逐字蒸發！", "warn", 2200);
      },
      // 32 Harmless Micro-Distractions
      m_danmaku: mDanmaku,
      m_apple_charge: mAppleCharge,
      m_claude_limit: mClaudeLimit,
      fx_claude_status: fxClaudeStatusOutage,
      fx_ai_think: fxAiThinkingStack,
      fx_faceid_fail: fxFaceIdFail,
      fx_group_chat: fxGroupChat,
      n_apple_intel: nAppleIntel,
      n_content_policy: nContentPolicy,
      n_compacting: nCompacting,
      n_otp_sms: nOtpSms,
      n_icloud_sync: nIcloudSync,
      n_ig_stories: nIgStories,
      n_threads: nThreads,
      n_find_my: nFindMy,
      n_meet_mic: nMeetMic,
      n_snap_shot: nSnapShot,
      n_apple_pay: nApplePay,
      n_invoice: nInvoice,
      n_delivery: nDelivery,
      n_gmaps: nGmaps,
      n_cvs_pickup: nCvsPickup,
      n_namedrop: nNameDrop,
      n_split_calc: nSplitCalc,
      n_google_lens: nGoogleLens,
      n_theme_flicker: nThemeFlicker,
      n_stickers: nStickers,
      m_genz_suffix: function () { applyGenzSuffixNow(true); },
      fx_english_only: fxEnglishOnly,
      fx_fake_error: function () { fxFakeErrorBox(); },
      ad_math: adMathGate,
      ad_shop: adShakeShop,
      ad_paywall: adConfirmShame,
      ad_5star: adForce5Star,
      ad_live: adLiveStream,
      m_tilt: mTilt,
      m_crack: mCrack,
      m_mirror: mMirror,
      m_crt: mCrt,
      m_fog: mFog,
      m_battery: mBattery,
      m_hair: mHair,
      m_bug: mBug,
      m_greasy: mGreasyPrints,
      m_update_bubble: mUpdateBubble,
      m_rec: mRecDot,
      m_heart_trail: mHeartTrail,
      m_touch_offset: mTouchOffset,
      m_glare: mGlare,
      m_mosaic: mMosaic,
      m_psy_text: mPsyText,
      m_useless_tip: mUselessTip,
      m_placeholder: mPlaceholderTroll,
      m_submit_rename: mSubmitRename,
      m_submit_shrink: mSubmitShrink,
      m_input_wobble: mInputWobble,
      m_peeking: mPeekingStatus,
      m_neon: mNeonBorder,
      m_airdrop: mAirDrop,
      m_2g: mFake2G,
      m_screenshot: mFakeScreenshot,
      m_airpods: mAirPods,
      m_volume: mFakeVolume,
      m_leaderboard: mFakeLeaderboard
    };

    window.__FX_API = {
      profiles: SCRATCH_PROFILES,
      getProfileId: function () { return profile.id; },
      setProfile: function (id) {
        for (var i = 0; i < SCRATCH_PROFILES.length; i++) {
          if (SCRATCH_PROFILES[i].id === id) {
            profile = SCRATCH_PROFILES[i];
            state.brushRadius = profile.brushRadius;
            state.scrapeAlpha = profile.scrapeAlpha;
            state.layers = profile.layers;
            this.resetFoil();
            showToast("🎲 已切換手感：" + profile.label + " (r=" + profile.brushRadius + ")", "", 1800);
            return;
          }
        }
      },
      resetFoil: function () {
        state.silverClearedCells.fill(0);
        state.goldClearedCells.fill(0);
        state.silverClearedCount = 0;
        state.goldHintShown = false;
        initCanvases();
      },
      revealAll: function () {
        silverCtx.clearRect(0, 0, CANVAS_W, CANVAS_H);
        goldCtx.clearRect(0, 0, CANVAS_W, CANVAS_H);
      },
      clearFx: function () {
        fxRoot.innerHTML = "";
        state.blockingFx = false;
        state.heartTrailActive = false;
        state.touchOffsetX = 0;
        state.touchOffsetY = 0;
        state.reverseTouch = false;
        state.flashlightEl = null;
        state.frostEl = null;
        state.evaporateActive = false;
        cardStage.className = "card-stage";
        cardStage.style.opacity = "";
        document.body.classList.remove("n-light-flash");
        var extras = cardStage.querySelectorAll(".m-card-layer,.m-battery,.m-rec,.m-mosaic-tag,.m-psy-text,.p-flashlight,.p-frost,.n-policy-overlay,.n-icloud-wrap,.n-ig-top,.n-lens-box,.n-sticker");
        for (var i = 0; i < extras.length; i++) extras[i].remove();
        answerInput.classList.remove("fx-invisible", "fx-passmask", "m-wobble", "m-neon");
        answerInput.placeholder = "輸入國家名稱（中／英）";
        submitBtn.textContent = "送出";
        submitBtn.classList.remove("m-shrink");
        resetRunawaySubmit();
      },
      setAutoRng: function (enabled) {
        autoRngEnabled = !!enabled;
        if (autoRngEnabled) {
          state.maxMidFx = 99;
          scheduleNextMicroFx(800);
          showToast("▶ 已開啟自動隨機干擾", "buff", 1600);
        } else {
          clearAllTimers();
          showToast("⏸ 已暫停自動隨機干擾", "", 1600);
        }
      },
      trigger: function (id) {
        if (!state.started) {
          state.started = true;
          state.startPerf = performance.now();
          startOverlay.classList.add("is-hidden");
        }
        if (state.finished) {
          state.finished = false;
          winOverlay.classList.remove("is-open");
        }
        // Clear any blocking overlay first so you can rapidly click through effects!
        if (state.blockingFx) {
          fxRoot.innerHTML = "";
          state.blockingFx = false;
        }
        var fn = FX_MAP[id];
        if (fn) fn();
      }
    };
  }
})();
