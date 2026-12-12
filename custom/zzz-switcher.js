/* ==========================================================================
 * zzz-sunbringer-newapi-theme (v3) · 外观切换器、4K 预加载、分组语义着色与快捷端点条
 * ========================================================================== */
(function () {
  "use strict";

  var KEYS = {
    skin: "sunbringer:zzz:skin",
    scrim: "sunbringer:zzz:scrim",
    blur: "sunbringer:zzz:blur",
    mode: "newapi:theme:v1:mode",
  };

  var DEFAULT_SKIN = "sunbringer-dusk";

  var SKINS = [
    { id: "sunbringer-dusk", name: "暮色百叶", dot: "#5ec8e5", thumb: "/custom/bg/thumb-sunbringer-dusk.webp", full: "/custom/bg/sunbringer-dusk.webp" },
    { id: "sunbringer-starlight", name: "星芒静坐", dot: "#ecc865", thumb: "/custom/bg/thumb-sunbringer-starlight.webp", full: "/custom/bg/sunbringer-starlight.webp" },
    { id: "sunbringer-spear", name: "苍穹长枪", dot: "#82b8ea", thumb: "/custom/bg/thumb-sunbringer-spear.webp", full: "/custom/bg/sunbringer-spear.webp" },
    { id: "sunbringer-matrix", name: "次元立方", dot: "#63acff", thumb: "/custom/bg/thumb-sunbringer-matrix.webp", full: "/custom/bg/sunbringer-matrix.webp" },
    { id: "sunbringer-amber", name: "琥珀余晖", dot: "#f0b066", thumb: "/custom/bg/thumb-sunbringer-amber.webp", full: "/custom/bg/sunbringer-amber.webp" },
    { id: "sunbringer-azure", name: "苍焰双影", dot: "#38d3f7", thumb: "/custom/bg/thumb-sunbringer-azure.webp", full: "/custom/bg/sunbringer-azure.webp" },
  ];

  var VALID_SKINS = SKINS.map(function (s) { return s.id; }).concat(["native"]);
  var SCRIMS = [
    { id: "light", label: "通透" },
    { id: "balanced", label: "标准" },
    { id: "focus", label: "专注" },
  ];
  var BLURS = [
    { id: "soft", label: "轻盈" },
    { id: "medium", label: "标准" },
    { id: "strong", label: "柔和" },
  ];

  var docEl = document.documentElement;
  var cachedStatus = null;
  var cachedAuth = { checked: false, isAuth: false };
  var statusFetching = false;
  var thumbsLoaded = false;
  var preloadedFull = {};
  var pureMode = false;

  function readPref(key, allowed, fallback) {
    try {
      var v = localStorage.getItem(key);
      if (v && allowed.indexOf(v) !== -1) return v;
    } catch (e) {}
    return fallback;
  }

  function writePref(key, value) {
    try {
      localStorage.setItem(key, value);
    } catch (e) {}
  }

  function currentMode() {
    return docEl.classList.contains("dark") ? "dark" : "light";
  }

  function getState() {
    return {
      skin: docEl.dataset.zzzSkin || readPref(KEYS.skin, VALID_SKINS, DEFAULT_SKIN),
      scrim: docEl.dataset.zzzScrim || readPref(KEYS.scrim, ["light", "balanced", "focus"], "balanced"),
      blur: docEl.dataset.zzzBlur || readPref(KEYS.blur, ["soft", "medium", "strong"], "medium"),
      mode: currentMode(),
      pure: pureMode,
    };
  }

  function preloadFullBg(url) {
    if (!url || preloadedFull[url]) return;
    preloadedFull[url] = true;
    var img = new Image();
    img.decoding = "async";
    img.src = url;
  }

  function getCustomIframes() {
    return Array.prototype.slice.call(
      document.querySelectorAll('iframe[src*="/custom/home.html"], iframe[src*="/custom/about.html"]')
    );
  }

  function postToFrames(payload) {
    getCustomIframes().forEach(function (frame) {
      if (!frame || !frame.contentWindow) return;
      try {
        frame.contentWindow.postMessage(payload, "*");
      } catch (e) {}
    });
  }

  function syncCustomIframes() {
    var st = getState();
    var frames = getCustomIframes();
    frames.forEach(function (frame) {
      frame.style.colorScheme = st.mode;
    });
    postToFrames({
      type: "sunbringer:state",
      skin: st.skin,
      scrim: st.scrim,
      blur: st.blur,
      mode: st.mode,
      pure: st.pure,
      origin: window.location.origin,
      status: cachedStatus,
      isAuth: cachedAuth.isAuth,
    });
  }

  function ensureSiteData() {
    if (statusFetching || cachedStatus) return;
    statusFetching = true;
    fetch("/api/status", { credentials: "same-origin" })
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (j) {
        if (j && j.success && j.data) {
          cachedStatus = {
            online: true,
            version: j.data.version || "",
            systemName: j.data.system_name || "Sunbringer API",
            registerEnabled: !!j.data.register_enabled,
            docsLink: j.data.docs_link || "/custom/docs.html",
            apiInfoEnabled: j.data.api_info_enabled !== false,
            apiInfo: Array.isArray(j.data.api_info) ? j.data.api_info : [],
          };
        } else {
          cachedStatus = { online: false, version: "", systemName: "Sunbringer API", registerEnabled: true, docsLink: "/custom/docs.html", apiInfoEnabled: true, apiInfo: [] };
        }
        syncCustomIframes();
        renderKeysEndpointBar();
      })
      .catch(function () {
        cachedStatus = { online: false, version: "", systemName: "Sunbringer API", registerEnabled: true, docsLink: "/custom/docs.html", apiInfoEnabled: true, apiInfo: [] };
        syncCustomIframes();
        renderKeysEndpointBar();
      })
      .finally(function () {
        statusFetching = false;
      });

    if (!cachedAuth.checked) {
      cachedAuth.checked = true;
      try {
        var raw = localStorage.getItem("user") || localStorage.getItem("auth-storage") || "";
        if (raw && raw.indexOf("access_token") !== -1 && raw.indexOf('"access_token":null') === -1) {
          cachedAuth.isAuth = true;
        }
      } catch (e) {}
    }
  }

  var AUTH_RE = /^\/(sign-in|sign-up|register|forgot-password|reset|user\/reset|otp|setup)(\/|$)/;
  var GROUP_IDS = ["default", "deepseek", "glm", "kimi", "minimax", "hunyuan", "lite", "routing", "vip"];
  var GROUP_RE = new RegExp("(?:^|[\\s(\\[/·|])(" + GROUP_IDS.join("|") + ")(?:$|[\\s)\\]/·|:])", "i");

  function detectRoute(path) {
    if (AUTH_RE.test(path)) return "auth";
    if (/^\/pricing(\/|$)/.test(path)) return "pricing";
    if (/^\/rankings(\/|$)/.test(path)) return "rankings";
    if (/^\/about(\/|$)/.test(path)) return "about";
    if (/^\/playground(\/|$)/.test(path)) return "playground";
    if (/^\/keys(\/|$)/.test(path)) return "keys";
    if (/^\/(dashboard|overview|console)(\/|$)/.test(path)) return "dashboard";
    return "";
  }

  /* 从胶囊/下拉项文本中提取规范分组 ID（仅打 data 属性，绝不增删 React 节点） */
  function matchGroupId(raw) {
    if (!raw) return "";
    var s = String(raw).trim().toLowerCase();
    if (!s || s.length > 96) return "";
    for (var i = 0; i < GROUP_IDS.length; i++) {
      var id = GROUP_IDS[i];
      if (s === id || s.indexOf(id + " ") === 0 || s.indexOf(id + ":") === 0 || s.indexOf(id + "1x") === 0) {
        return id;
      }
    }
    var m = s.match(GROUP_RE);
    return m ? m[1].toLowerCase() : "";
  }

  function annotateGroups() {
    var route = docEl.dataset.zzzRoute || "";
    var openPopup = document.querySelector('[data-slot="select-content"], [data-slot="popover-content"], [data-slot="combobox-content"], [role="listbox"]');
    if (route !== "keys" && route !== "pricing" && !openPopup) return;

    // 1. /keys 表格中的分组徽章单元格
    if (route === "keys") {
      document.querySelectorAll("tbody td").forEach(function (td) {
        var txt = (td.textContent || "").replace(/\s+/g, " ").trim();
        if (!txt || txt.length > 48 || !/\d+(?:\.\d+)?x\b/i.test(txt)) return;
        var g = matchGroupId(txt);
        if (!g) return;
        var pill = td.querySelector('[tabindex="0"], [data-slot="badge"], button') || td.firstElementChild;
        if (pill && pill.dataset.zzzGroup !== g) {
          pill.dataset.zzzGroup = g;
          pill.dataset.zzzGroupKind = "cell";
        }
      });
    }

    // 2. 分组选择下拉项（创建/编辑 Key 或模型广场分组筛选下拉）
    if (openPopup) {
      document.querySelectorAll('[role="option"], [data-slot="select-item"], [data-slot="combobox-item"]').forEach(function (item) {
        var txt = (item.textContent || "").replace(/\s+/g, " ").trim();
        var g = matchGroupId(txt);
        if (g) {
          if (item.dataset.zzzGroup !== g) {
            item.dataset.zzzGroup = g;
            item.dataset.zzzGroupKind = "option";
          }
        } else if (item.dataset.zzzGroup) {
          delete item.dataset.zzzGroup;
          delete item.dataset.zzzGroupKind;
        }
      });
    }

    // 3. /pricing 左侧筛选栏与卡片中的分组胶囊
    if (route === "pricing") {
      var aside = document.querySelector("aside.bg-card");
      if (aside) {
        aside.querySelectorAll("button").forEach(function (btn) {
          var txt = (btn.textContent || "").replace(/\s+/g, " ").trim();
          var g = matchGroupId(txt);
          if (g && btn.dataset.zzzGroup !== g) {
            btn.dataset.zzzGroup = g;
            btn.dataset.zzzGroupKind = "filter";
          }
        });
      }
    }
  }

  /* 模型广场轻量 DOM 降噪标记（仅加 data 属性，不增删 React 节点） */
  function annotatePricingNoise() {
    if (docEl.dataset.zzzRoute !== "pricing") return;
    var aside = document.querySelector("aside.bg-card");
    if (aside) {
      aside.querySelectorAll("button").forEach(function (btn) {
        if (btn.getAttribute("aria-pressed") === "true") {
          if (btn.dataset.zzzZero) delete btn.dataset.zzzZero;
          return;
        }
        var spans = btn.querySelectorAll("span");
        var last = spans.length ? spans[spans.length - 1] : null;
        if (last && last.textContent && last.textContent.trim() === "0") {
          btn.dataset.zzzZero = "1";
        } else if (btn.dataset.zzzZero) {
          delete btn.dataset.zzzZero;
        }
      });
    }
    document.querySelectorAll('[data-slot="card-footer"]').forEach(function (footer) {
      var dl = footer.querySelector("dl");
      if (!dl) return;
      var txt = (dl.textContent || "").replace(/\s+/g, "");
      if (txt.indexOf("—s") !== -1 && txt.indexOf("—t/s") !== -1) {
        dl.dataset.zzzEmptyMetrics = "1";
      } else if (dl.dataset.zzzEmptyMetrics) {
        delete dl.dataset.zzzEmptyMetrics;
      }
    });
  }

  function updateRouteFlags() {
    var path = window.location.pathname || "/";
    var isRoot = path === "/" || path === "/index.html";
    var route = detectRoute(path);

    if (route) {
      if (docEl.dataset.zzzRoute !== route) docEl.dataset.zzzRoute = route;
    } else if (docEl.dataset.zzzRoute) {
      delete docEl.dataset.zzzRoute;
    }

    var frames = getCustomIframes();
    var hasHome = false;
    frames.forEach(function (frame) {
      if ((frame.getAttribute("src") || "").indexOf("/custom/home.html") !== -1) hasHome = true;
      if (!frame.dataset.zzzBound) {
        frame.dataset.zzzBound = "1";
        frame.addEventListener("load", syncCustomIframes);
      }
    });

    if (isRoot && hasHome) {
      if (docEl.dataset.zzzHome !== "1") docEl.dataset.zzzHome = "1";
    } else if (!isRoot && docEl.dataset.zzzHome) {
      delete docEl.dataset.zzzHome;
    }

    if (frames.length > 0) {
      ensureSiteData();
      syncCustomIframes();
    }

    if (route === "pricing") {
      annotatePricingNoise();
    }

    if (route === "keys") {
      ensureSiteData();
      mountKeysEndpointBar();
      positionKeysEndpointBar();
    }

    annotateGroups();

    // 检测到弹窗或右侧抽屉打开时自动收起外观面板，彻底避免遮挡
    if (panelEl && !panelEl.hidden) {
      if (document.querySelector('[data-slot="sheet-content"], [data-slot="dialog-content"], [data-slot="drawer-content"]')) {
        setOpen(false);
      }
    }
  }

  /* /keys 专属 API 端点快捷复制条（独立挂载于 body，与 React #root 物理隔离） */
  var keysBarEl = null;
  var keysBarRenderedSig = "";
  var keysBarRO = null;
  var keysBarObservedInset = null;

  function getEndpointItems() {
    var origin = window.location.origin.replace(/\/$/, "");
    var raw = cachedStatus && Array.isArray(cachedStatus.apiInfo) && cachedStatus.apiInfo.length
      ? cachedStatus.apiInfo
      : [
          { route: "OpenAI 兼容", url: origin + "/v1", description: "DSH / Cursor / ChatBox / Python SDK", color: "blue" },
          { route: "根域名地址", url: origin, description: "Cherry Studio / Claude Code 自动补 /v1", color: "green" },
        ];
    return raw.filter(function (it) { return it && it.url; }).slice(0, 3);
  }

  function renderKeysEndpointBar() {
    if (!keysBarEl) return;
    var items = getEndpointItems();
    var sig = JSON.stringify(items);
    if (sig === keysBarRenderedSig) return;
    keysBarRenderedSig = sig;

    keysBarEl.innerHTML = "";
    var inner = document.createElement("div");
    inner.className = "zzz-ep-inner";

    var label = document.createElement("span");
    label.className = "zzz-ep-heading";
    label.textContent = "API 端点";
    inner.appendChild(label);

    var chips = document.createElement("div");
    chips.className = "zzz-ep-chips";

    items.forEach(function (it) {
      var btn = document.createElement("button");
      btn.type = "button";
      btn.className = "zzz-ep-chip";
      btn.dataset.epTone = (it.color || "blue").toLowerCase();
      btn.title = (it.description ? it.description + " · " : "") + "点击复制 " + it.url;

      var tag = document.createElement("span");
      tag.className = "zzz-ep-tag";
      tag.textContent = (it.route || "默认").replace(/（.*?）|\(.*?\)/g, "").trim() || "端点";

      var sep = document.createElement("span");
      sep.className = "zzz-ep-sep";
      sep.setAttribute("aria-hidden", "true");

      var urlEl = document.createElement("code");
      urlEl.className = "zzz-ep-url";
      urlEl.textContent = it.url;

      var ico = document.createElement("span");
      ico.className = "zzz-ep-copy";
      ico.innerHTML =
        '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
        '<rect width="14" height="14" x="8" y="8" rx="2" ry="2"/><path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2"/></svg>';

      btn.appendChild(tag);
      btn.appendChild(sep);
      btn.appendChild(urlEl);
      btn.appendChild(ico);

      var timer = null;
      btn.addEventListener("click", function () {
        copyText(it.url).then(function (ok) {
          if (!ok) return;
          btn.dataset.copied = "1";
          if (timer) clearTimeout(timer);
          timer = setTimeout(function () {
            delete btn.dataset.copied;
          }, 1500);
        });
      });
      chips.appendChild(btn);
    });

    inner.appendChild(chips);

    var guideLink = document.createElement("a");
    guideLink.className = "zzz-ep-pricing";
    guideLink.href = "/pricing";
    guideLink.textContent = "分组与价格 →";
    inner.appendChild(guideLink);

    keysBarEl.appendChild(inner);
  }

  function positionKeysEndpointBar() {
    if (!keysBarEl || docEl.dataset.zzzRoute !== "keys") return;
    var inset = document.querySelector('[data-slot="sidebar-inset"]') || document.querySelector("main");
    var header = document.querySelector("header.sticky");
    if (!inset) return;
    if (keysBarRO && inset !== keysBarObservedInset) {
      try {
        keysBarRO.disconnect();
        keysBarRO.observe(inset);
        keysBarObservedInset = inset;
      } catch (e) {}
    }
    var rect = inset.getBoundingClientRect();
    var topPx = header ? Math.max(0, Math.round(header.getBoundingClientRect().bottom)) + 10 : 66;
    keysBarEl.style.left = Math.round(rect.left) + "px";
    keysBarEl.style.width = Math.round(rect.width) + "px";
    keysBarEl.style.top = topPx + "px";
  }

  function mountKeysEndpointBar() {
    if (keysBarEl || !document.body) return;
    var bar = document.createElement("aside");
    bar.id = "zzz-keys-endpoints";
    bar.setAttribute("aria-label", "快捷 API 端点复制条");
    document.body.appendChild(bar);
    keysBarEl = bar;
    if (typeof ResizeObserver !== "undefined") {
      keysBarRO = new ResizeObserver(positionKeysEndpointBar);
    }
    renderKeysEndpointBar();
    positionKeysEndpointBar();

    window.addEventListener("resize", positionKeysEndpointBar, { passive: true });
    window.addEventListener("scroll", function () {
      if (!keysBarEl || docEl.dataset.zzzRoute !== "keys") return;
      if (window.scrollY > 48) {
        keysBarEl.dataset.scrolled = "1";
      } else {
        delete keysBarEl.dataset.scrolled;
      }
    }, { passive: true });
  }

  function setPureMode(next) {
    var active = !!next && getState().skin !== "native";
    pureMode = active;
    if (active) {
      docEl.dataset.zzzPure = "1";
      setOpen(false);
    } else if (docEl.dataset.zzzPure) {
      delete docEl.dataset.zzzPure;
    }
    syncCustomIframes();
  }

  function applyState(next, persist) {
    if (next.skin && VALID_SKINS.indexOf(next.skin) !== -1) {
      docEl.dataset.zzzSkin = next.skin;
      if (persist) writePref(KEYS.skin, next.skin);
      if (next.skin === "native" && pureMode) setPureMode(false);
    }
    if (next.scrim && ["light", "balanced", "focus"].indexOf(next.scrim) !== -1) {
      docEl.dataset.zzzScrim = next.scrim;
      if (persist) writePref(KEYS.scrim, next.scrim);
    }
    if (next.blur && ["soft", "medium", "strong"].indexOf(next.blur) !== -1) {
      docEl.dataset.zzzBlur = next.blur;
      if (persist) writePref(KEYS.blur, next.blur);
    }
    refreshPanelButtons();
    syncCustomIframes();
  }

  function copyText(text) {
    if (navigator.clipboard && window.isSecureContext) {
      return navigator.clipboard.writeText(text).then(function () { return true; }).catch(fallbackCopy);
    }
    return Promise.resolve(fallbackCopy());

    function fallbackCopy() {
      try {
        var ta = document.createElement("textarea");
        ta.value = text;
        ta.setAttribute("readonly", "");
        ta.style.position = "fixed";
        ta.style.opacity = "0";
        document.body.appendChild(ta);
        ta.select();
        var ok = document.execCommand("copy");
        document.body.removeChild(ta);
        return !!ok;
      } catch (e) {
        return false;
      }
    }
  }

  // 构建右边缘极简贴边耳标与纯享恢复提示条
  var panelEl = null;
  var toggleEl = null;

  function refreshPanelButtons() {
    if (!panelEl) return;
    var st = getState();
    panelEl.querySelectorAll("[data-set-skin]").forEach(function (btn) {
      btn.setAttribute("aria-pressed", btn.dataset.setSkin === st.skin ? "true" : "false");
    });
    panelEl.querySelectorAll("[data-set-scrim]").forEach(function (btn) {
      btn.setAttribute("aria-pressed", btn.dataset.setScrim === st.scrim ? "true" : "false");
    });
    panelEl.querySelectorAll("[data-set-blur]").forEach(function (btn) {
      btn.setAttribute("aria-pressed", btn.dataset.setBlur === st.blur ? "true" : "false");
    });
  }

  function setOpen(open) {
    if (!panelEl || !toggleEl) return;
    panelEl.hidden = !open;
    toggleEl.setAttribute("aria-expanded", open ? "true" : "false");
    if (open && !thumbsLoaded) {
      thumbsLoaded = true;
      panelEl.querySelectorAll("img[data-src]").forEach(function (img) {
        img.src = img.dataset.src;
        img.removeAttribute("data-src");
      });
    }
  }

  function mountSwitcher() {
    if (document.getElementById("zzz-skin-root") || !document.body) return;
    var root = document.createElement("div");
    root.id = "zzz-skin-root";

    var panel = document.createElement("div");
    panel.id = "zzz-skin-panel";
    panel.hidden = true;
    panel.setAttribute("role", "dialog");
    panel.setAttribute("aria-label", "切换挽昼主题外观");

    var head = document.createElement("div");
    head.className = "zzz-panel-head";
    head.innerHTML = '<span class="zzz-panel-title">挽昼外观</span><span class="zzz-panel-sub">4K 官方壁纸</span>';
    panel.appendChild(head);

    var grid = document.createElement("div");
    grid.className = "zzz-skin-grid";
    SKINS.forEach(function (s) {
      var btn = document.createElement("button");
      btn.type = "button";
      btn.className = "zzz-skin-item";
      btn.dataset.setSkin = s.id;
      btn.setAttribute("aria-pressed", "false");
      btn.innerHTML =
        '<img class="zzz-skin-thumb" alt="' + s.name + '" data-src="' + s.thumb + '" decoding="async">' +
        '<span class="zzz-skin-meta"><span>' + s.name + '</span><span class="zzz-skin-dot" style="background:' + s.dot + '"></span></span>';
      btn.addEventListener("mouseenter", function () { preloadFullBg(s.full); });
      btn.addEventListener("focus", function () { preloadFullBg(s.full); });
      btn.addEventListener("click", function () {
        preloadFullBg(s.full);
        applyState({ skin: s.id }, true);
      });
      grid.appendChild(btn);
    });

    var nativeBtn = document.createElement("button");
    nativeBtn.type = "button";
    nativeBtn.className = "zzz-skin-item zzz-skin-native";
    nativeBtn.dataset.setSkin = "native";
    nativeBtn.setAttribute("aria-pressed", "false");
    nativeBtn.innerHTML = '<span>原生样式</span><span class="zzz-panel-sub">关闭壁纸覆写</span>';
    nativeBtn.addEventListener("click", function () {
      applyState({ skin: "native" }, true);
    });
    grid.appendChild(nativeBtn);
    panel.appendChild(grid);

    function makeSegRow(label, options, attrKey, stateKey) {
      var row = document.createElement("div");
      row.className = "zzz-ctrl-row";
      var lb = document.createElement("span");
      lb.className = "zzz-ctrl-label";
      lb.textContent = label;
      var seg = document.createElement("div");
      seg.className = "zzz-seg";
      options.forEach(function (opt) {
        var b = document.createElement("button");
        b.type = "button";
        b.textContent = opt.label;
        b.dataset[attrKey] = opt.id;
        b.setAttribute("aria-pressed", "false");
        b.addEventListener("click", function () {
          var patch = {};
          patch[stateKey] = opt.id;
          applyState(patch, true);
        });
        seg.appendChild(b);
      });
      row.appendChild(lb);
      row.appendChild(seg);
      return row;
    }

    panel.appendChild(makeSegRow("遮罩", SCRIMS, "setScrim", "scrim"));
    panel.appendChild(makeSegRow("磨砂", BLURS, "setBlur", "blur"));

    // 纯享壁纸模式收进外观面板底栏，平时零占位
    var pureBtn = document.createElement("button");
    pureBtn.id = "zzz-pure-toggle";
    pureBtn.className = "zzz-pure-btn";
    pureBtn.type = "button";
    pureBtn.innerHTML =
      '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
      '<path d="M2.062 12.348a1 1 0 0 1 0-.696 10.75 10.75 0 0 1 19.876 0 1 1 0 0 1 0 .696 10.75 10.75 0 0 1-19.876 0"/>' +
      '<circle cx="12" cy="12" r="3"/></svg>' +
      "<span>纯享壁纸 · 隐藏界面</span>";
    pureBtn.addEventListener("click", function (ev) {
      ev.stopPropagation();
      setPureMode(true);
    });
    panel.appendChild(pureBtn);

    var toggle = document.createElement("button");
    toggle.id = "zzz-skin-toggle";
    toggle.type = "button";
    toggle.setAttribute("aria-expanded", "false");
    toggle.setAttribute("aria-controls", "zzz-skin-panel");
    toggle.setAttribute("aria-label", "打开挽昼外观面板");
    toggle.setAttribute("title", "挽昼外观设置");
    toggle.innerHTML =
      '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
      '<circle cx="12" cy="12" r="9"/><path d="M12 3a9 9 0 0 0 0 18 2.5 2.5 0 0 0 2.5-2.5c0-.66-.25-1.26-.66-1.72-.4-.44-.62-1.02-.62-1.63A2.15 2.15 0 0 1 15.37 13H17a4 4 0 0 0 4-4"/>' +
      '<circle cx="7.5" cy="10.5" r="0.9" fill="currentColor"/><circle cx="11.5" cy="7.5" r="0.9" fill="currentColor"/><circle cx="16" cy="8.5" r="0.9" fill="currentColor"/></svg>';

    toggle.addEventListener("click", function (ev) {
      ev.stopPropagation();
      if (pureMode) setPureMode(false);
      setOpen(panel.hidden);
    });

    // 纯享模式底部极轻恢复胶囊
    var purePill = document.createElement("button");
    purePill.id = "zzz-pure-pill";
    purePill.type = "button";
    purePill.innerHTML = '<span>点击恢复界面</span><span style="opacity:.65">Esc</span>';
    purePill.addEventListener("click", function (ev) {
      ev.stopPropagation();
      setPureMode(false);
    });

    document.addEventListener("click", function (ev) {
      if (!panel.hidden && !root.contains(ev.target)) {
        setOpen(false);
      } else if (pureMode && !root.contains(ev.target)) {
        setPureMode(false);
      }
    });

    document.addEventListener("keydown", function (ev) {
      if (ev.key === "Escape") {
        if (!panel.hidden) {
          setOpen(false);
          toggle.focus();
        } else if (pureMode) {
          setPureMode(false);
        }
      }
    });

    root.appendChild(panel);
    root.appendChild(toggle);
    document.body.appendChild(root);
    document.body.appendChild(purePill);
    panelEl = panel;
    toggleEl = toggle;
    refreshPanelButtons();
  }

  // 与首页 / 关于页 sandbox iframe 通信（iframe 无 allow-same-origin，需由父层校验 source）
  window.addEventListener("message", function (ev) {
    var matched = getCustomIframes().some(function (f) { return f && ev.source === f.contentWindow; });
    if (!matched) return;
    var msg = ev.data;
    if (!msg || typeof msg !== "object") return;
    if (msg.type === "sunbringer:ready") {
      ensureSiteData();
      syncCustomIframes();
    } else if (msg.type === "sunbringer:copy" && typeof msg.text === "string") {
      if (msg.text.length > 2048) return;
      copyText(msg.text).then(function (ok) {
        postToFrames({ type: "sunbringer:copied", id: msg.id || "", ok: ok });
      });
    } else if (msg.type === "sunbringer:nav" && typeof msg.path === "string") {
      if (/^\/[a-zA-Z0-9/._-]*$/.test(msg.path)) {
        window.location.assign(msg.path);
      }
    }
  });

  // 多标签页同步
  window.addEventListener("storage", function (ev) {
    if (ev.key === KEYS.skin || ev.key === KEYS.scrim || ev.key === KEYS.blur) {
      applyState({
        skin: readPref(KEYS.skin, VALID_SKINS, DEFAULT_SKIN),
        scrim: readPref(KEYS.scrim, ["light", "balanced", "focus"], "balanced"),
        blur: readPref(KEYS.blur, ["soft", "medium", "strong"], "medium"),
      }, false);
    }
  });

  // 监听 html.dark / html.light 变化以实时同步首页与关于页 iframe
  new MutationObserver(function () {
    syncCustomIframes();
  }).observe(docEl, { attributes: true, attributeFilter: ["class"] });

  // 监听 SPA 路由切换与页面挂载
  ["pushState", "replaceState"].forEach(function (fn) {
    var orig = history[fn];
    history[fn] = function () {
      var ret = orig.apply(this, arguments);
      setTimeout(updateRouteFlags, 0);
      return ret;
    };
  });
  window.addEventListener("popstate", updateRouteFlags);

  var checkScheduled = false;
  function scheduleRouteCheck() {
    if (checkScheduled) return;
    checkScheduled = true;
    (window.requestAnimationFrame || setTimeout)(function () {
      checkScheduled = false;
      updateRouteFlags();
    });
  }

  function boot() {
    applyState(getState(), false);
    mountSwitcher();
    updateRouteFlags();
    new MutationObserver(scheduleRouteCheck).observe(document.body, { childList: true, subtree: true });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot, { once: true });
  } else {
    boot();
  }
})();
