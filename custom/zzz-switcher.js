/* ==========================================================================
 * zzz-sunbringer-newapi-theme (v3.3) · 外观切换器、4K 预加载、0ms 乐观行内切分组与双 iframe 桥接
 * ========================================================================== */
(function () {
  "use strict";

  /* 轻量只读 XHR 旁听器：仅内存缓存同源鉴权头、当前密钥列表与可用分组，不写磁盘、不改原请求 */
  var apiState = {
    authHeader: "",
    tokens: [],
    groups: null,
    lastTokenFetchAt: 0,
  };

  function captureAuthHeader(url, name, value) {
    if (!url || !name || !value) return;
    if (String(name).toLowerCase() !== "authorization") return;
    var u = String(url);
    if (u.indexOf("/api/") === 0 || u.indexOf(window.location.origin + "/api/") === 0) {
      if (String(value).indexOf("Bearer ") === 0) apiState.authHeader = String(value);
    }
  }

  function handleApiResponse(url, text) {
    if (!url || !text) return;
    var u = String(url);
    if (u.indexOf(window.location.origin) === 0) u = u.slice(window.location.origin.length);
    if (/^\/api\/token\/(?:\?|$)|^\/api\/token\/search\?/.test(u)) {
      try {
        var j = JSON.parse(text);
        if (j && j.success && j.data) {
          var list = Array.isArray(j.data.items) ? j.data.items : Array.isArray(j.data) ? j.data : null;
          if (list) {
            apiState.tokens = list;
            apiState.lastTokenFetchAt = Date.now();
          }
        }
      } catch (e) {}
    } else if (/^\/api\/user\/self\/groups(?:\?|$)/.test(u)) {
      try {
        var g = JSON.parse(text);
        if (g && g.success && g.data && typeof g.data === "object") {
          apiState.groups = g.data;
        }
      } catch (e) {}
    }
  }

  (function installApiTap() {
    try {
      var XHR = window.XMLHttpRequest;
      if (XHR && XHR.prototype && !XHR.prototype.__zzzTapped) {
        XHR.prototype.__zzzTapped = true;
        var origOpen = XHR.prototype.open;
        var origSetHeader = XHR.prototype.setRequestHeader;
        var origSend = XHR.prototype.send;

        XHR.prototype.open = function (method, url) {
          this.__zzzMethod = String(method || "GET").toUpperCase();
          this.__zzzUrl = String(url || "");
          return origOpen.apply(this, arguments);
        };
        XHR.prototype.setRequestHeader = function (name, value) {
          captureAuthHeader(this.__zzzUrl, name, value);
          return origSetHeader.apply(this, arguments);
        };
        XHR.prototype.send = function () {
          var self = this;
          if (self.__zzzMethod === "GET" && self.__zzzUrl && self.__zzzUrl.indexOf("/api/") !== -1) {
            self.addEventListener("load", function () {
              if (self.status === 200 && typeof self.responseText === "string") {
                handleApiResponse(self.__zzzUrl, self.responseText);
              }
            });
          }
          return origSend.apply(this, arguments);
        };
      }
    } catch (e) {}
  })();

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
          };
        } else {
          cachedStatus = { online: false, version: "", systemName: "Sunbringer API", registerEnabled: true, docsLink: "/custom/docs.html" };
        }
        syncCustomIframes();
      })
      .catch(function () {
        cachedStatus = { online: false, version: "", systemName: "Sunbringer API", registerEnabled: true, docsLink: "/custom/docs.html" };
        syncCustomIframes();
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
  var GROUP_IDS = ["auto", "default", "deepseek", "glm", "kimi", "minimax", "hunyuan", "lite", "routing", "npu", "vip"];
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

  /* 轻量标注分组筛选胶囊（仅写 data 属性，不改动原生 GroupBadge 胶囊，杜绝双框双圆点） */
  function annotateGroups() {
    var route = docEl.dataset.zzzRoute || "";
    if (route !== "pricing") return;
    var aside = document.querySelector("aside.bg-card");
    if (!aside) return;
    aside.querySelectorAll("button").forEach(function (btn) {
      var txt = (btn.textContent || "").replace(/\s+/g, " ").trim();
      var g = matchGroupId(txt);
      if (g && btn.dataset.zzzGroup !== g) {
        btn.dataset.zzzGroup = g;
        btn.dataset.zzzGroupKind = "filter";
      }
    });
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
      annotateGroups();
    }

    if (route === "keys") {
      annotateKeysGroupCells();
    } else if (groupMenuEl && !groupMenuEl.hidden) {
      closeGroupMenu();
    }

    // 检测到弹窗或右侧抽屉打开时自动收起外观面板，彻底避免遮挡
    if (panelEl && !panelEl.hidden) {
      if (document.querySelector('[data-slot="sheet-content"], [data-slot="dialog-content"], [data-slot="drawer-content"]')) {
        setOpen(false);
      }
    }
  }

  /* /keys 表格行内一键切分组（零修改 React 单元格 DOM，弹窗独立挂在 body） */
  var GROUP_COLORS = {
    auto: "#38bdf8",
    lite: "#34d399",
    hunyuan: "#3b82f6",
    glm: "#a78bfa",
    minimax: "#f472b6",
    kimi: "#2dd4bf",
    deepseek: "#60a5fa",
    default: "#38bdf8",
    routing: "#fbbf24",
    npu: "#f43f5e",
    vip: "#f59e0b",
  };

  var groupMenuEl = null;
  var groupToastEl = null;
  var groupToastTimer = null;
  var activeGroupCtx = null;

  function showToast(msg, isError) {
    if (!document.body) return;
    if (!groupToastEl) {
      groupToastEl = document.createElement("div");
      groupToastEl.id = "zzz-toast";
      groupToastEl.setAttribute("role", "status");
      groupToastEl.setAttribute("aria-live", "polite");
      document.body.appendChild(groupToastEl);
    }
    groupToastEl.textContent = msg;
    groupToastEl.dataset.tone = isError ? "error" : "ok";
    groupToastEl.dataset.show = "1";
    if (groupToastTimer) clearTimeout(groupToastTimer);
    groupToastTimer = setTimeout(function () {
      if (groupToastEl) delete groupToastEl.dataset.show;
    }, 2600);
  }

  function findKeysTableColumns(table) {
    var groupIdx = -1;
    var nameIdx = -1;
    var ths = table.querySelectorAll("thead tr th");
    for (var i = 0; i < ths.length; i++) {
      var txt = (ths[i].textContent || "").trim().toLowerCase();
      if (txt === "分组" || txt === "group") groupIdx = i;
      if (txt === "名称" || txt === "name") nameIdx = i;
    }
    return { groupIdx: groupIdx, nameIdx: nameIdx };
  }

  function annotateKeysGroupCells() {
    var tables = document.querySelectorAll("main table");
    for (var t = 0; t < tables.length; t++) {
      var cols = findKeysTableColumns(tables[t]);
      if (cols.groupIdx === -1) continue;
      var rows = tables[t].querySelectorAll("tbody tr");
      for (var r = 0; r < rows.length; r++) {
        var cells = rows[r].children;
        if (cols.groupIdx >= cells.length) continue;
        var td = cells[cols.groupIdx];
        if (!td || td.dataset.zzzGroupSwitch === "1") continue;
        if (td.getAttribute("colspan")) continue;
        td.dataset.zzzGroupSwitch = "1";
        td.title = "点击直接切换此密钥的分组";
      }
    }
  }

  function resolveTokenForRow(tr, table) {
    var rows = Array.prototype.slice.call(table.querySelectorAll("tbody tr"));
    var rowIdx = rows.indexOf(tr);
    var cols = findKeysTableColumns(table);
    var rowName = cols.nameIdx !== -1 && tr.children[cols.nameIdx]
      ? (tr.children[cols.nameIdx].textContent || "").trim()
      : "";

    var list = apiState.tokens || [];
    if (rowIdx >= 0 && rowIdx < list.length) {
      var byIdx = list[rowIdx];
      if (!rowName || (byIdx && String(byIdx.name || "").trim() === rowName)) {
        return byIdx;
      }
    }
    if (rowName) {
      var matches = list.filter(function (it) { return it && String(it.name || "").trim() === rowName; });
      if (matches.length === 1) return matches[0];
    }
    return rowIdx >= 0 && rowIdx < list.length ? list[rowIdx] : null;
  }

  function apiFetchJson(url, opts) {
    var headers = Object.assign({ "Accept": "application/json" }, (opts && opts.headers) || {});
    if (apiState.authHeader) headers["Authorization"] = apiState.authHeader;
    return fetch(url, Object.assign({ credentials: "include" }, opts || {}, { headers: headers }))
      .then(function (resp) {
        return resp.json().catch(function () { return { success: false, message: "HTTP " + resp.status }; })
          .then(function (data) { return { status: resp.status, data: data }; });
      });
  }

  function ensureGroupsAndTokens() {
    var tasks = [];
    if (!apiState.groups) {
      tasks.push(
        apiFetchJson("/api/user/self/groups").then(function (res) {
          if (res.status === 200 && res.data && res.data.success && res.data.data) {
            apiState.groups = res.data.data;
          }
        })
      );
    }
    if (!apiState.tokens || !apiState.tokens.length) {
      tasks.push(
        apiFetchJson("/api/token/?p=1&size=100").then(function (res) {
          if (res.status === 200 && res.data && res.data.success && res.data.data) {
            var list = Array.isArray(res.data.data.items) ? res.data.data.items : Array.isArray(res.data.data) ? res.data.data : [];
            apiState.tokens = list;
            apiState.lastTokenFetchAt = Date.now();
          }
        })
      );
    }
    return Promise.all(tasks);
  }

  function formatRatio(val) {
    var n = Number(val);
    if (!isFinite(n)) return "1x";
    return (Math.round(n * 100) / 100) + "x";
  }

  function closeGroupMenu() {
    if (groupMenuEl) groupMenuEl.hidden = true;
    activeGroupCtx = null;
  }

  function ensureGroupMenu() {
    if (groupMenuEl || !document.body) return groupMenuEl;
    var el = document.createElement("div");
    el.id = "zzz-group-menu";
    el.hidden = true;
    el.setAttribute("role", "dialog");
    el.setAttribute("aria-label", "快捷切换 API 密钥分组");
    el.innerHTML =
      '<div class="zzz-gm-search-wrap">' +
      '<svg class="zzz-gm-search-ico" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/></svg>' +
      '<input class="zzz-gm-search" type="search" placeholder="搜索分组或说明..." autocomplete="off">' +
      '</div>' +
      '<div class="zzz-gm-list" role="listbox"></div>';

    var input = el.querySelector(".zzz-gm-search");
    input.addEventListener("input", function () {
      renderGroupMenuList(input.value || "");
    });
    el.addEventListener("click", function (ev) { ev.stopPropagation(); });
    document.body.appendChild(el);
    groupMenuEl = el;
    return el;
  }

  function renderGroupMenuList(keyword) {
    if (!groupMenuEl || !activeGroupCtx) return;
    var listEl = groupMenuEl.querySelector(".zzz-gm-list");
    var groupsMap = apiState.groups || {};
    var kw = String(keyword || "").trim().toLowerCase();
    var currentGroup = String(activeGroupCtx.token.group || "").trim();

    var entries = Object.keys(groupsMap)
      .filter(function (key) {
        var info = groupsMap[key] || {};
        // 隐藏已关闭默认分组仅因用户组身份带出的孤儿项
        if (key === "default" && String(info.desc || "").trim() === "User group") return false;
        return true;
      })
      .map(function (key) {
        var info = groupsMap[key] || {};
        var isAuto = key === "auto" || String(info.ratio || "").toLowerCase() === "auto";
        var ratio = isAuto ? -1 : (typeof info.ratio === "number" ? info.ratio : parseFloat(info.ratio));
        if (!isAuto && !isFinite(ratio)) ratio = 1;
        return { id: key, desc: String(info.desc || ""), ratio: ratio, isAuto: isAuto };
      });

    entries.sort(function (a, b) {
      if (a.isAuto !== b.isAuto) return a.isAuto ? -1 : 1;
      if (a.ratio !== b.ratio) return a.ratio - b.ratio;
      if (a.id === "default") return -1;
      if (b.id === "default") return 1;
      return a.id.localeCompare(b.id);
    });

    if (kw) {
      entries = entries.filter(function (it) {
        return it.id.toLowerCase().indexOf(kw) !== -1 || it.desc.toLowerCase().indexOf(kw) !== -1;
      });
    }

    listEl.innerHTML = "";
    if (!entries.length) {
      var empty = document.createElement("div");
      empty.className = "zzz-gm-empty";
      empty.textContent = "未找到匹配分组";
      listEl.appendChild(empty);
      return;
    }

    entries.forEach(function (it) {
      var btn = document.createElement("button");
      btn.type = "button";
      btn.className = "zzz-gm-item";
      btn.setAttribute("role", "option");
      var isCurrent = it.id === currentGroup;
      btn.setAttribute("aria-selected", isCurrent ? "true" : "false");

      var tone = it.isAuto ? "auto" : (it.ratio < 1 ? "discount" : it.ratio > 1 ? "premium" : "base");
      var dotColor = GROUP_COLORS[it.id] || "var(--zzz-accent, #5ec8e5)";

      var left = document.createElement("span");
      left.className = "zzz-gm-left";

      var dot = document.createElement("span");
      dot.className = "zzz-gm-dot";
      dot.style.backgroundColor = dotColor;
      dot.style.boxShadow = "0 0 8px " + dotColor;

      var textWrap = document.createElement("span");
      textWrap.className = "zzz-gm-text";
      var nameEl = document.createElement("span");
      nameEl.className = "zzz-gm-name";
      nameEl.textContent = it.id;
      textWrap.appendChild(nameEl);
      if (it.desc) {
        var descEl = document.createElement("span");
        descEl.className = "zzz-gm-desc";
        descEl.textContent = it.desc;
        textWrap.appendChild(descEl);
      }

      left.appendChild(dot);
      left.appendChild(textWrap);

      var right = document.createElement("span");
      right.className = "zzz-gm-right";
      var ratioEl = document.createElement("span");
      ratioEl.className = "zzz-gm-ratio";
      ratioEl.dataset.tone = tone;
      ratioEl.textContent = it.isAuto ? "智能匹配" : (formatRatio(it.ratio) + " 倍率");
      right.appendChild(ratioEl);

      if (isCurrent) {
        var chk = document.createElement("span");
        chk.className = "zzz-gm-check";
        chk.innerHTML =
          '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 6 9 17l-5-5"/></svg>';
        right.appendChild(chk);
      }

      btn.appendChild(left);
      btn.appendChild(right);
      btn.addEventListener("click", function () {
        switchTokenGroup(activeGroupCtx.token, activeGroupCtx.td, it);
      });
      listEl.appendChild(btn);
    });
  }

  function positionGroupMenu(anchorEl) {
    if (!groupMenuEl || !anchorEl) return;
    var rect = anchorEl.getBoundingClientRect();
    var menuW = Math.min(316, window.innerWidth - 20);
    var left = Math.max(10, Math.min(rect.left, window.innerWidth - menuW - 10));
    var spaceBelow = window.innerHeight - rect.bottom - 12;
    var spaceAbove = rect.top - 12;
    groupMenuEl.style.width = menuW + "px";
    groupMenuEl.style.left = Math.round(left) + "px";

    if (spaceBelow >= 260 || spaceBelow >= spaceAbove) {
      groupMenuEl.style.top = Math.round(rect.bottom + 6) + "px";
      groupMenuEl.style.bottom = "auto";
      groupMenuEl.style.maxHeight = Math.max(200, Math.min(380, Math.round(spaceBelow))) + "px";
    } else {
      groupMenuEl.style.top = "auto";
      groupMenuEl.style.bottom = Math.round(window.innerHeight - rect.top + 6) + "px";
      groupMenuEl.style.maxHeight = Math.max(200, Math.min(380, Math.round(spaceAbove))) + "px";
    }
  }

  /* 沿 React Fiber 树只读查找原生 QueryClient 与 ApiKeysContext.triggerRefresh，实现 0ms 乐观更新与零闪屏原位同步 */
  function findReactHandles(domEl) {
    var result = { queryClient: null, triggerRefresh: null };
    if (!domEl) return result;
    try {
      var keys = Object.keys(domEl);
      var fiber = null;
      for (var i = 0; i < keys.length; i++) {
        if (keys[i].indexOf("__reactFiber$") === 0 || keys[i].indexOf("__reactInternalInstance$") === 0) {
          fiber = domEl[keys[i]];
          break;
        }
      }
      var steps = 0;
      while (fiber && steps < 80) {
        var props = fiber.memoizedProps;
        if (props) {
          var v = props.value;
          if (v && typeof v === "object") {
            if (!result.triggerRefresh && typeof v.triggerRefresh === "function") {
              result.triggerRefresh = v.triggerRefresh;
            }
            if (!result.queryClient && typeof v.setQueriesData === "function" && typeof v.invalidateQueries === "function") {
              result.queryClient = v;
            }
          }
          if (!result.queryClient && props.client && typeof props.client.setQueriesData === "function") {
            result.queryClient = props.client;
          }
        }
        if (result.queryClient && result.triggerRefresh) break;
        fiber = fiber.return;
        steps++;
      }
    } catch (e) {}
    return result;
  }

  function patchKeysQueryCache(queryClient, tokenId, patch) {
    if (!queryClient || typeof queryClient.setQueriesData !== "function") return false;
    var patched = false;
    try {
      queryClient.setQueriesData({ queryKey: ["keys"] }, function (old) {
        if (!old || !Array.isArray(old.items)) return old;
        var changed = false;
        var nextItems = old.items.map(function (it) {
          if (!it || it.id !== tokenId) return it;
          changed = true;
          return Object.assign({}, it, patch);
        });
        if (!changed) return old;
        patched = true;
        return Object.assign({}, old, { items: nextItems });
      });
    } catch (e) {}
    return patched;
  }

  function patchLocalToken(tokenId, patch) {
    for (var i = 0; i < apiState.tokens.length; i++) {
      if (apiState.tokens[i] && apiState.tokens[i].id === tokenId) {
        apiState.tokens[i] = Object.assign({}, apiState.tokens[i], patch);
        return;
      }
    }
  }

  var switchingTokenIds = {};

  function switchTokenGroup(token, td, target) {
    if (!token || !target) return;
    var prevGroup = String(token.group || "").trim();
    if (prevGroup === target.id) {
      closeGroupMenu();
      return;
    }
    if (switchingTokenIds[token.id]) {
      closeGroupMenu();
      return;
    }
    if (!apiState.authHeader) {
      closeGroupMenu();
      showToast("会话尚未就绪，请稍后再试", true);
      return;
    }

    closeGroupMenu();
    switchingTokenIds[token.id] = true;

    var handles = findReactHandles(td || document.querySelector("main table"));
    var isTargetAuto = target.id === "auto" || !!target.isAuto;
    var nextPatch = { group: target.id, auto_groups: [], cross_group_retry: isTargetAuto };
    var prevPatch = {
      group: token.group || "",
      auto_groups: token.auto_groups || [],
      cross_group_retry: !!token.cross_group_retry,
    };

    // 0ms 乐观更新 React Query 缓存与本地状态：零等待、零白屏闪屏
    var optimisticallyPatched = patchKeysQueryCache(handles.queryClient, token.id, nextPatch);
    patchLocalToken(token.id, nextPatch);
    if (!optimisticallyPatched && td) td.dataset.zzzSwitching = "1";

    var payload = {
      id: token.id,
      name: token.name || "",
      remain_quota: Number(token.remain_quota || 0),
      expired_time: typeof token.expired_time === "number" ? token.expired_time : -1,
      unlimited_quota: !!token.unlimited_quota,
      model_limits_enabled: !!token.model_limits_enabled,
      model_limits: String(token.model_limits || ""),
      allow_ips: String(token.allow_ips || ""),
      allow_user_quota_query: !!token.allow_user_quota_query,
      group: target.id,
      auto_groups: [],
      cross_group_retry: isTargetAuto,
    };

    apiFetchJson("/api/token/", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    })
      .then(function (res) {
        delete switchingTokenIds[token.id];
        if (td) delete td.dataset.zzzSwitching;
        if (res.status === 200 && res.data && res.data.success) {
          showToast(
            isTargetAuto
              ? "已切换至 auto（按模型专区分组计费，不含 Kimi）"
              : "已切换至 " + target.id + "（" + formatRatio(target.ratio) + "）",
            false
          );
          // 后台静默无感对账（绝不整页 reload 闪屏）
          if (handles.queryClient) {
            handles.queryClient.invalidateQueries({ queryKey: ["keys"] });
          } else if (handles.triggerRefresh) {
            handles.triggerRefresh();
          }
        } else {
          // 失败自动回滚乐观状态
          patchKeysQueryCache(handles.queryClient, token.id, prevPatch);
          patchLocalToken(token.id, prevPatch);
          if (res.status === 401) {
            showToast("登录凭据已刷新，请再试一次", true);
          } else {
            showToast("切换分组失败：" + ((res.data && res.data.message) || "请稍后再试"), true);
          }
        }
      })
      .catch(function () {
        delete switchingTokenIds[token.id];
        if (td) delete td.dataset.zzzSwitching;
        patchKeysQueryCache(handles.queryClient, token.id, prevPatch);
        patchLocalToken(token.id, prevPatch);
        showToast("网络异常，已恢复原分组", true);
      });
  }

  function showGroupMenuNow(td, tr, table) {
    var token = resolveTokenForRow(tr, table);
    if (!token) {
      showToast("暂未读取到密钥信息，请点右侧编辑按钮切换", true);
      return;
    }
    if (!apiState.groups || !Object.keys(apiState.groups).length) {
      showToast("暂未获取到可用分组列表", true);
      return;
    }
    var menu = ensureGroupMenu();
    activeGroupCtx = { token: token, td: td };
    var input = menu.querySelector(".zzz-gm-search");
    if (input) input.value = "";
    renderGroupMenuList("");
    menu.hidden = false;
    positionGroupMenu(td);
    if (input) setTimeout(function () { try { input.focus(); } catch (e) {} }, 10);
  }

  function openGroupMenuForCell(td) {
    if (!td || td.dataset.zzzSwitching === "1") return;
    var tr = td.closest("tr");
    var table = td.closest("table");
    if (!tr || !table) return;

    // 缓存已就绪时 0ms 同步秒开菜单，不再等异步微任务
    if (apiState.groups && apiState.tokens && apiState.tokens.length) {
      showGroupMenuNow(td, tr, table);
      return;
    }
    ensureGroupsAndTokens().then(function () {
      showGroupMenuNow(td, tr, table);
    });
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
      if (docEl.dataset.zzzRoute === "keys") {
        var groupTd = ev.target && ev.target.closest ? ev.target.closest('td[data-zzz-group-switch="1"]') : null;
        if (groupTd) {
          ev.stopPropagation();
          if (groupMenuEl && !groupMenuEl.hidden && activeGroupCtx && activeGroupCtx.td === groupTd) {
            closeGroupMenu();
          } else {
            openGroupMenuForCell(groupTd);
          }
          return;
        }
      }
      if (groupMenuEl && !groupMenuEl.hidden && !groupMenuEl.contains(ev.target)) {
        closeGroupMenu();
      }
      if (!panel.hidden && !root.contains(ev.target)) {
        setOpen(false);
      } else if (pureMode && !root.contains(ev.target)) {
        setPureMode(false);
      }
    });

    window.addEventListener("resize", function () {
      if (groupMenuEl && !groupMenuEl.hidden) closeGroupMenu();
    }, { passive: true });

    document.addEventListener("keydown", function (ev) {
      if (ev.key === "Escape") {
        if (groupMenuEl && !groupMenuEl.hidden) {
          closeGroupMenu();
        } else if (!panel.hidden) {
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
