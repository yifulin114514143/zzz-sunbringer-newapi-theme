/* ==========================================================================
 * zzz-sunbringer-newapi-theme · 外观切换器与首页 iframe 双向桥接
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

  // 扩展新角色时仅需在此处与 zzz-skin.css / home.html 同步追加一项即可
  var SKINS = [
    { id: "sunbringer-dusk", name: "暮色百叶", dot: "#5ec8e5", thumb: "/custom/bg/thumb-sunbringer-dusk.webp" },
    { id: "sunbringer-starlight", name: "星芒静坐", dot: "#ecc865", thumb: "/custom/bg/thumb-sunbringer-starlight.webp" },
    { id: "sunbringer-spear", name: "苍穹长枪", dot: "#82b8ea", thumb: "/custom/bg/thumb-sunbringer-spear.webp" },
    { id: "sunbringer-matrix", name: "次元立方", dot: "#63acff", thumb: "/custom/bg/thumb-sunbringer-matrix.webp" },
    { id: "sunbringer-amber", name: "琥珀余晖", dot: "#f0b066", thumb: "/custom/bg/thumb-sunbringer-amber.webp" },
    { id: "sunbringer-azure", name: "苍焰双影", dot: "#38d3f7", thumb: "/custom/bg/thumb-sunbringer-azure.webp" },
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
    };
  }

  function getHomeIframe() {
    return document.querySelector('iframe[src*="/custom/home.html"]');
  }

  function postToHome(payload) {
    var frame = getHomeIframe();
    if (!frame || !frame.contentWindow) return;
    try {
      frame.contentWindow.postMessage(payload, "*");
    } catch (e) {}
  }

  function syncHomeIframe() {
    var st = getState();
    var frame = getHomeIframe();
    if (frame) {
      frame.style.colorScheme = st.mode;
    }
    postToHome({
      type: "sunbringer:state",
      skin: st.skin,
      scrim: st.scrim,
      blur: st.blur,
      mode: st.mode,
      origin: window.location.origin,
      status: cachedStatus,
      isAuth: cachedAuth.isAuth,
    });
  }

  function ensureHomeData() {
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
          };
        } else {
          cachedStatus = { online: false, version: "", systemName: "Sunbringer API" };
        }
        syncHomeIframe();
      })
      .catch(function () {
        cachedStatus = { online: false, version: "", systemName: "Sunbringer API" };
        syncHomeIframe();
      })
      .finally(function () {
        statusFetching = false;
      });

    if (!cachedAuth.checked) {
      cachedAuth.checked = true;
      // 仅基于本地缓存标记判断是否已登录，避免未登录访客在控制台产生额外 401 报错
      try {
        var raw = localStorage.getItem("user") || localStorage.getItem("auth-storage") || "";
        if (raw && raw.indexOf("access_token") !== -1 && raw.indexOf('"access_token":null') === -1) {
          cachedAuth.isAuth = true;
        }
      } catch (e) {}
    }
  }

  var AUTH_RE = /^\/(sign-in|sign-up|register|forgot-password|reset|user\/reset|otp|setup)(\/|$)/;

  function updateHomeFlag() {
    var path = window.location.pathname || "/";
    var isRoot = path === "/" || path === "/index.html";
    if (AUTH_RE.test(path)) {
      if (docEl.dataset.zzzRoute !== "auth") docEl.dataset.zzzRoute = "auth";
    } else if (docEl.dataset.zzzRoute) {
      delete docEl.dataset.zzzRoute;
    }
    var frame = getHomeIframe();
    if (isRoot && frame) {
      if (docEl.dataset.zzzHome !== "1") {
        docEl.dataset.zzzHome = "1";
      }
      if (!frame.dataset.zzzBound) {
        frame.dataset.zzzBound = "1";
        frame.addEventListener("load", syncHomeIframe);
      }
      ensureHomeData();
      syncHomeIframe();
    } else if (!isRoot && docEl.dataset.zzzHome) {
      delete docEl.dataset.zzzHome;
    }
  }

  function applyState(next, persist) {
    if (next.skin && VALID_SKINS.indexOf(next.skin) !== -1) {
      docEl.dataset.zzzSkin = next.skin;
      if (persist) writePref(KEYS.skin, next.skin);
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
    syncHomeIframe();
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

  // 构建右下角折叠式换肤胶囊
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
      btn.addEventListener("click", function () {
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

    var toggle = document.createElement("button");
    toggle.id = "zzz-skin-toggle";
    toggle.type = "button";
    toggle.setAttribute("aria-expanded", "false");
    toggle.setAttribute("aria-controls", "zzz-skin-panel");
    toggle.setAttribute("aria-label", "打开外观切换面板");
    toggle.innerHTML =
      '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
      '<circle cx="12" cy="12" r="9"/><path d="M12 3a9 9 0 0 0 0 18 2.5 2.5 0 0 0 2.5-2.5c0-.66-.25-1.26-.66-1.72-.4-.44-.62-1.02-.62-1.63A2.15 2.15 0 0 1 15.37 13H17a4 4 0 0 0 4-4"/>' +
      '<circle cx="7.5" cy="10.5" r="0.9" fill="currentColor"/><circle cx="11.5" cy="7.5" r="0.9" fill="currentColor"/><circle cx="16" cy="8.5" r="0.9" fill="currentColor"/></svg>' +
      "<span>外观</span>";

    toggle.addEventListener("click", function (ev) {
      ev.stopPropagation();
      setOpen(panel.hidden);
    });

    document.addEventListener("click", function (ev) {
      if (!panel.hidden && !root.contains(ev.target)) {
        setOpen(false);
      }
    });

    document.addEventListener("keydown", function (ev) {
      if (ev.key === "Escape" && !panel.hidden) {
        setOpen(false);
        toggle.focus();
      }
    });

    root.appendChild(panel);
    root.appendChild(toggle);
    document.body.appendChild(root);
    panelEl = panel;
    toggleEl = toggle;
    refreshPanelButtons();
  }

  // 与首页 sandbox iframe 通信（iframe 无 allow-same-origin，需由父层校验 source）
  window.addEventListener("message", function (ev) {
    var frame = getHomeIframe();
    if (!frame || ev.source !== frame.contentWindow) return;
    var msg = ev.data;
    if (!msg || typeof msg !== "object") return;
    if (msg.type === "sunbringer:ready") {
      ensureHomeData();
      syncHomeIframe();
    } else if (msg.type === "sunbringer:copy" && typeof msg.text === "string") {
      if (msg.text.length > 2048) return;
      copyText(msg.text).then(function (ok) {
        postToHome({ type: "sunbringer:copied", id: msg.id || "", ok: ok });
      });
    } else if (msg.type === "sunbringer:nav" && typeof msg.path === "string") {
      if (/^\/[a-zA-Z0-9/_-]*$/.test(msg.path)) {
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

  // 监听 html.dark / html.light 变化以实时同步首页 iframe
  new MutationObserver(function () {
    syncHomeIframe();
  }).observe(docEl, { attributes: true, attributeFilter: ["class"] });

  // 监听 SPA 路由切换与首页 iframe 挂载
  ["pushState", "replaceState"].forEach(function (fn) {
    var orig = history[fn];
    history[fn] = function () {
      var ret = orig.apply(this, arguments);
      setTimeout(updateHomeFlag, 0);
      return ret;
    };
  });
  window.addEventListener("popstate", updateHomeFlag);

  var homeCheckScheduled = false;
  function scheduleHomeFlag() {
    if (homeCheckScheduled) return;
    homeCheckScheduled = true;
    (window.requestAnimationFrame || setTimeout)(function () {
      homeCheckScheduled = false;
      updateHomeFlag();
    });
  }

  function boot() {
    applyState(getState(), false);
    mountSwitcher();
    updateHomeFlag();
    new MutationObserver(scheduleHomeFlag).observe(document.body, { childList: true, subtree: true });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot, { once: true });
  } else {
    boot();
  }
})();
