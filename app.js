// ============================================================================
// 搵食口袋 — 主程式邏輯
// 支援按香港地區瀏覽、狀態與菜式/價位篩選、本地標記已試與評分、隨機抽籤
// ============================================================================

(function () {
  "use strict";

  const STORAGE_KEY = "hk_food_pocket_overrides_v1";
  const DEMO_DISMISSED_KEY = "hk_food_pocket_demo_dismissed";

  const rawData = window.FOOD_POCKET_DATA || { meta: {}, restaurants: [] };
  const regions = window.HK_REGIONS || [];

  // 應用程式狀態
  const state = {
    region: "all",
    district: null,
    status: "all", // "all" | "want" | "visited"
    cuisine: "all",
    price: "all",
    sort: "newest",
    search: "",
    showAllDistricts: false,
    overrides: loadOverrides(),
    lastPickedId: null,
    isSpinning: false
  };

  // DOM 參考
  const el = {
    brandHomeBtn: document.getElementById("brandHomeBtn"),
    headerStats: document.getElementById("headerStats"),
    openPickerBtn: document.getElementById("openPickerBtn"),
    openPickerLabel: document.getElementById("openPickerLabel"),
    demoBanner: document.getElementById("demoBanner"),
    dismissDemoBanner: document.getElementById("dismissDemoBanner"),
    searchInput: document.getElementById("searchInput"),
    clearSearchBtn: document.getElementById("clearSearchBtn"),
    toggleAllDistrictsBtn: document.getElementById("toggleAllDistrictsBtn"),
    regionTabs: document.getElementById("regionTabs"),
    districtGrid: document.getElementById("districtGrid"),
    districtSpotlight: document.getElementById("districtSpotlight"),
    spotlightRegion: document.getElementById("spotlightRegion"),
    spotlightDistrictName: document.getElementById("spotlightDistrictName"),
    spotlightDistrictEn: document.getElementById("spotlightDistrictEn"),
    spotlightMeta: document.getElementById("spotlightMeta"),
    spotlightPickBtn: document.getElementById("spotlightPickBtn"),
    clearDistrictBtn: document.getElementById("clearDistrictBtn"),
    statusFilter: document.getElementById("statusFilter"),
    countAll: document.getElementById("countAll"),
    countWant: document.getElementById("countWant"),
    countVisited: document.getElementById("countVisited"),
    priceFilter: document.getElementById("priceFilter"),
    sortFilter: document.getElementById("sortFilter"),
    cuisineStrip: document.getElementById("cuisineStrip"),
    resultsSummary: document.getElementById("resultsSummary"),
    resetFiltersBtn: document.getElementById("resetFiltersBtn"),
    restaurantList: document.getElementById("restaurantList"),
    emptyState: document.getElementById("emptyState"),
    emptyTitle: document.getElementById("emptyTitle"),
    emptyDesc: document.getElementById("emptyDesc"),
    emptyResetBtn: document.getElementById("emptyResetBtn"),
    lastUpdatedText: document.getElementById("lastUpdatedText"),
    copyStatusBtn: document.getElementById("copyStatusBtn"),
    installHelpBtn: document.getElementById("installHelpBtn"),

    // 抽籤 Modal
    pickerModal: document.getElementById("pickerModal"),
    closePickerBtn: document.getElementById("closePickerBtn"),
    pickerScopeKicker: document.getElementById("pickerScopeKicker"),
    pickerModalTitle: document.getElementById("pickerModalTitle"),
    pickerWantOnly: document.getElementById("pickerWantOnly"),
    pickerPoolCount: document.getElementById("pickerPoolCount"),
    pickerStage: document.getElementById("pickerStage"),
    confettiLayer: document.getElementById("confettiLayer"),
    pickerSlot: document.getElementById("pickerSlot"),
    slotDistrict: document.getElementById("slotDistrict"),
    slotName: document.getElementById("slotName"),
    slotHint: document.getElementById("slotHint"),
    pickerWinner: document.getElementById("pickerWinner"),
    winnerTags: document.getElementById("winnerTags"),
    winnerName: document.getElementById("winnerName"),
    winnerSubtitle: document.getElementById("winnerSubtitle"),
    winnerMustTry: document.getElementById("winnerMustTry"),
    winnerNotes: document.getElementById("winnerNotes"),
    winnerLocation: document.getElementById("winnerLocation"),
    spinBtn: document.getElementById("spinBtn"),
    winnerCtaRow: document.getElementById("winnerCtaRow"),
    winnerMapsLink: document.getElementById("winnerMapsLink"),
    winnerSourceLink: document.getElementById("winnerSourceLink"),

    // 安裝 Modal & Toast
    installModal: document.getElementById("installModal"),
    closeInstallBtn: document.getElementById("closeInstallBtn"),
    toast: document.getElementById("toast")
  };

  // ---------- 工具函式 ----------
  function loadOverrides() {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      return saved ? JSON.parse(saved) : {};
    } catch {
      return {};
    }
  }

  function saveOverrides() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state.overrides));
    } catch {
      // 忽略私密瀏覽模式儲存錯誤
    }
  }

  function getRestaurants() {
    return (rawData.restaurants || []).map((item) => {
      const ov = state.overrides[item.id];
      if (!ov) return item;
      return {
        ...item,
        status: ov.status !== undefined ? ov.status : item.status,
        rating: ov.rating !== undefined ? ov.rating : item.rating
      };
    });
  }

  function escapeHtml(str) {
    return String(str || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function getDistrictMeta(districtName) {
    for (const region of regions) {
      const found = region.districts.find((d) => d.name === districtName);
      if (found) {
        return { ...found, regionId: region.id, regionShort: region.shortName };
      }
    }
    return { name: districtName, en: "", regionId: "海外", regionShort: "其他" };
  }

  function buildMapsUrl(r) {
    if (r.mapsUrl) return r.mapsUrl;
    const query = r.mapsQuery || `${r.name} ${r.district || ""} ${r.address || ""} 香港`;
    return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query.trim())}`;
  }

  function formatPlatformLabel(platform) {
    if (!platform) return "原帖來源";
    const map = {
      Instagram: "IG 原帖",
      Threads: "Threads",
      OpenRice: "OpenRice",
      YouTube: "YouTube",
      小紅書: "小紅書",
      網頁: "相關網頁"
    };
    return map[platform] || platform;
  }

  function priceToNumber(price) {
    return (price || "").length || 99;
  }

  let toastTimer = null;
  function showToast(message) {
    el.toast.textContent = message;
    el.toast.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      el.toast.hidden = true;
    }, 2400);
  }

  // ---------- 篩選核心 ----------
  function filterRestaurants(list, { ignoreStatus = false } = {}) {
    const q = state.search.trim().toLowerCase();

    return list.filter((r) => {
      if (state.region !== "all" && r.region !== state.region) return false;
      if (state.district && r.district !== state.district) return false;
      if (!ignoreStatus && state.status !== "all" && r.status !== state.status) return false;
      if (state.cuisine !== "all" && r.cuisine !== state.cuisine) return false;
      if (state.price !== "all" && r.price !== state.price) return false;

      if (q) {
        const meta = getDistrictMeta(r.district);
        const haystack = [
          r.name,
          r.subtitle,
          r.region,
          r.district,
          meta.en,
          r.cuisine,
          r.address,
          r.mtr,
          r.notes,
          ...(r.mustTry || []),
          ...(r.tags || [])
        ]
          .filter(Boolean)
          .join(" ")
          .toLowerCase();

        if (!haystack.includes(q)) return false;
      }

      return true;
    });
  }

  function sortRestaurants(list) {
    const copy = [...list];
    switch (state.sort) {
      case "wantFirst":
        copy.sort((a, b) => {
          if (a.status !== b.status) return a.status === "want" ? -1 : 1;
          return (b.addedAt || "").localeCompare(a.addedAt || "");
        });
        break;
      case "priceAsc":
        copy.sort((a, b) => priceToNumber(a.price) - priceToNumber(b.price));
        break;
      case "ratingDesc":
        copy.sort((a, b) => (b.rating || 0) - (a.rating || 0));
        break;
      case "newest":
      default:
        copy.sort((a, b) => (b.addedAt || "").localeCompare(a.addedAt || ""));
        break;
    }
    return copy;
  }

  // ---------- 渲染函式 ----------
  function renderHeader(allList) {
    const total = allList.length;
    const wantCount = allList.filter((r) => r.status === "want").length;
    const districtCount = new Set(allList.map((r) => r.district)).size;
    el.headerStats.textContent = `${total} 間私藏 · ${districtCount} 個地區 · ${wantCount} 間想去`;

    if (state.district) {
      el.openPickerLabel.textContent = `${state.district}幫我揀`;
    } else {
      el.openPickerLabel.textContent = "今日食咩好";
    }

    el.lastUpdatedText.textContent = (rawData.meta && rawData.meta.lastUpdated) || "-";

    const isDemo = Boolean(rawData.meta && rawData.meta.isDemoData);
    const dismissed = sessionStorage.getItem(DEMO_DISMISSED_KEY) === "1";
    el.demoBanner.hidden = !isDemo || dismissed;
  }

  function renderRegionTabs(allList) {
    const countsByRegion = {};
    allList.forEach((r) => {
      countsByRegion[r.region] = (countsByRegion[r.region] || 0) + 1;
    });

    const visibleRegions = regions.filter(
      (reg) => reg.id !== "海外" || countsByRegion[reg.id] > 0 || state.showAllDistricts
    );

    const tabsHtml = [
      `<button type="button" class="region-tab ${state.region === "all" ? "active" : ""}" data-region="all" role="tab" aria-selected="${state.region === "all"}">
        <span>全部地區</span>
        <span class="tab-count">${allList.length}</span>
      </button>`
    ];

    visibleRegions.forEach((reg) => {
      const c = countsByRegion[reg.id] || 0;
      const isActive = state.region === reg.id;
      tabsHtml.push(`
        <button type="button" class="region-tab ${isActive ? "active" : ""}" data-region="${escapeHtml(reg.id)}" role="tab" aria-selected="${isActive}">
          <span>${escapeHtml(reg.name)}</span>
          <span class="tab-count">${c}</span>
        </button>
      `);
    });

    el.regionTabs.innerHTML = tabsHtml.join("");
  }

  function renderDistrictGrid(allList) {
    const countsByDistrict = {};
    allList.forEach((r) => {
      countsByDistrict[r.district] = (countsByDistrict[r.district] || 0) + 1;
    });

    // 收集當前選定大區下的地區清單
    const targetRegions =
      state.region === "all"
        ? regions.filter((r) => r.id !== "海外" || allList.some((x) => x.region === "海外"))
        : regions.filter((r) => r.id === state.region);

    let districtItems = [];
    const seen = new Set();

    targetRegions.forEach((reg) => {
      reg.districts.forEach((d) => {
        seen.add(d.name);
        districtItems.push({
          ...d,
          regionId: reg.id,
          count: countsByDistrict[d.name] || 0
        });
      });
    });

    // 把資料內有但未列在 districts.js 的自訂地區也加進去
    allList.forEach((r) => {
      if ((state.region === "all" || r.region === state.region) && !seen.has(r.district)) {
        seen.add(r.district);
        districtItems.push({
          name: r.district,
          en: "",
          popular: true,
          regionId: r.region,
          count: countsByDistrict[r.district] || 0
        });
      }
    });

    if (!state.showAllDistricts) {
      const withRestaurants = districtItems.filter((d) => d.count > 0 || d.name === state.district);
      if (withRestaurants.length > 0) {
        districtItems = withRestaurants.sort((a, b) => b.count - a.count);
      } else {
        // 如果該大區暫時未有餐廳，顯示熱門分區
        districtItems = districtItems.filter((d) => d.popular).slice(0, 8);
      }
    } else {
      districtItems.sort((a, b) => {
        if (b.count !== a.count) return b.count - a.count;
        if (a.popular !== b.popular) return a.popular ? -1 : 1;
        return 0;
      });
    }

    el.toggleAllDistrictsBtn.textContent = state.showAllDistricts
      ? "只睇有私藏嘅地區"
      : "顯示全部香港分區";

    el.districtGrid.innerHTML = districtItems
      .map((d) => {
        const activeClass = state.district === d.name ? "active" : "";
        const emptyClass = d.count === 0 ? "empty-district" : "";
        return `
          <button type="button" class="district-chip ${activeClass} ${emptyClass}" data-district="${escapeHtml(d.name)}" data-region="${escapeHtml(d.regionId)}">
            <div class="district-chip-top">
              <span class="district-name">${escapeHtml(d.name)}</span>
              <span class="district-count">${d.count}</span>
            </div>
            <span class="district-en">${escapeHtml(d.en || d.regionId)}</span>
          </button>
        `;
      })
      .join("");
  }

  function renderSpotlight(allList) {
    if (!state.district) {
      el.districtSpotlight.hidden = true;
      return;
    }

    const meta = getDistrictMeta(state.district);
    const inDistrict = allList.filter((r) => r.district === state.district);
    const wantInDistrict = inDistrict.filter((r) => r.status === "want").length;
    const visitedInDistrict = inDistrict.length - wantInDistrict;

    el.spotlightRegion.textContent = `${meta.regionId} · 地區專區`;
    el.spotlightDistrictName.textContent = state.district;
    el.spotlightDistrictEn.textContent = meta.en || "";
    el.spotlightMeta.textContent =
      inDistrict.length > 0
        ? `共 ${inDistrict.length} 間私藏（${wantInDistrict} 間想去・${visitedInDistrict} 間已試）`
        : "呢區暫時未有私藏餐廳，見到正嘢記得 Dump 俾 AI！";

    el.spotlightPickBtn.disabled = inDistrict.length === 0;
    el.spotlightPickBtn.textContent = `🎲 ${state.district}幫我揀！`;
    el.districtSpotlight.hidden = false;
  }

  function renderCuisineStrip(allList) {
    const scopeList = allList.filter((r) => {
      if (state.region !== "all" && r.region !== state.region) return false;
      if (state.district && r.district !== state.district) return false;
      return true;
    });

    const cuisineCounts = {};
    scopeList.forEach((r) => {
      if (r.cuisine) {
        cuisineCounts[r.cuisine] = (cuisineCounts[r.cuisine] || 0) + 1;
      }
    });

    const cuisines = Object.keys(cuisineCounts).sort((a, b) => cuisineCounts[b] - cuisineCounts[a]);

    // 如果目前選中的菜式在切換地區後無資料，保留按鈕讓使用者看得到或切回全部
    if (state.cuisine !== "all" && !cuisines.includes(state.cuisine)) {
      cuisines.unshift(state.cuisine);
    }

    const chips = [
      `<button type="button" class="cuisine-chip ${state.cuisine === "all" ? "active" : ""}" data-cuisine="all">全部菜式</button>`
    ];

    cuisines.forEach((c) => {
      const active = state.cuisine === c ? "active" : "";
      const count = cuisineCounts[c] || 0;
      chips.push(
        `<button type="button" class="cuisine-chip ${active}" data-cuisine="${escapeHtml(c)}">${escapeHtml(c)} (${count})</button>`
      );
    });

    el.cuisineStrip.innerHTML = chips.join("");
  }

  function renderStatusCounts(allList) {
    const baseFiltered = filterRestaurants(allList, { ignoreStatus: true });
    const want = baseFiltered.filter((r) => r.status === "want").length;
    const visited = baseFiltered.filter((r) => r.status === "visited").length;

    el.countAll.textContent = baseFiltered.length;
    el.countWant.textContent = want;
    el.countVisited.textContent = visited;

    el.statusFilter.querySelectorAll(".seg-btn").forEach((btn) => {
      btn.classList.toggle("active", btn.dataset.status === state.status);
    });
  }

  function renderCards(filteredList) {
    const hasFilters =
      state.region !== "all" ||
      state.district !== null ||
      state.status !== "all" ||
      state.cuisine !== "all" ||
      state.price !== "all" ||
      state.search.trim() !== "";

    el.resetFiltersBtn.hidden = !hasFilters;

    const scopeLabel = state.district
      ? `「${state.district}」`
      : state.region !== "all"
      ? `「${state.region}」`
      : "全港";

    el.resultsSummary.textContent = `${scopeLabel}顯示 ${filteredList.length} 間餐廳`;

    if (filteredList.length === 0) {
      el.restaurantList.innerHTML = "";
      el.emptyState.hidden = false;
      el.emptyTitle.textContent = state.district
        ? `「${state.district}」暫時未有符合條件嘅餐廳`
        : "暫時搵唔到符合條件嘅餐廳";
      el.emptyDesc.textContent = state.district
        ? `下次喺網上面見到${state.district}正嘢食，直接 Dump 俾 AI 就會幫你加入呢一區！`
        : "試下清除部分篩選條件，或者轉去其他地區睇睇。";
      return;
    }

    el.emptyState.hidden = true;

    el.restaurantList.innerHTML = filteredList
      .map((r) => {
        const isVisited = r.status === "visited";
        const meta = getDistrictMeta(r.district);
        const mapsUrl = buildMapsUrl(r);

        const mustTryHtml =
          r.mustTry && r.mustTry.length
            ? `<div class="must-try-block">
                <span class="must-try-label">必食推介</span>
                <div class="must-try-pills">
                  ${r.mustTry.map((dish) => `<span class="must-try-pill">${escapeHtml(dish)}</span>`).join("")}
                </div>
              </div>`
            : "";

        const notesHtml = r.notes
          ? `<p class="card-notes">${escapeHtml(r.notes)}</p>`
          : "";

        const locationLines = [];
        if (r.mtr) {
          locationLines.push(`<div class="location-line"><span>🚇</span><span>${escapeHtml(r.mtr)}</span></div>`);
        }
        if (r.address) {
          locationLines.push(`<div class="location-line"><span>📍</span><span>${escapeHtml(r.address)}</span></div>`);
        }

        const tagsHtml =
          r.tags && r.tags.length
            ? `<div class="card-tags">${r.tags.map((t) => `<span class="tag-pill">#${escapeHtml(t)}</span>`).join("")}</div>`
            : "";

        const ratingHtml = isVisited
          ? `<div class="rating-row">
              <span>已試個人評分</span>
              <div class="star-group" role="group" aria-label="評分">
                ${[1, 2, 3, 4, 5]
                  .map(
                    (n) => `<button type="button" class="star-btn ${(r.rating || 0) >= n ? "filled" : ""}" data-action="rate" data-id="${escapeHtml(r.id)}" data-rating="${n}" aria-label="${n} 星">★</button>`
                  )
                  .join("")}
              </div>
            </div>`
          : "";

        const sourceBtnHtml = r.sourceUrl
          ? `<a href="${escapeHtml(r.sourceUrl)}" target="_blank" rel="noopener noreferrer" class="btn-card-source">
              <span>🔗</span>
              <span>${escapeHtml(formatPlatformLabel(r.sourcePlatform))}</span>
            </a>`
          : "";

        return `
          <article class="food-card ${isVisited ? "is-visited" : ""}" data-id="${escapeHtml(r.id)}">
            <div class="card-top">
              <div class="card-badges">
                <button type="button" class="badge-district" data-action="jump-district" data-district="${escapeHtml(r.district)}" data-region="${escapeHtml(r.region)}">
                  ${escapeHtml(meta.regionShort)} · ${escapeHtml(r.district)}
                </button>
                ${r.cuisine ? `<span class="badge-cuisine">${escapeHtml(r.cuisine)}</span>` : ""}
                ${r.price ? `<span class="badge-price" title="${escapeHtml(r.priceLabel || r.price)}">${escapeHtml(r.price)}${r.priceLabel ? ` · ${escapeHtml(r.priceLabel)}` : ""}</span>` : ""}
              </div>

              <button
                type="button"
                class="status-toggle-btn ${isVisited ? "status-visited" : "status-want"}"
                data-action="toggle-status"
                data-id="${escapeHtml(r.id)}"
                title="撳一下切換想去／已試"
              >
                ${isVisited ? "✅ 已試" : "✨ 想去"}
              </button>
            </div>

            <div class="card-heading">
              <h3>${escapeHtml(r.name)}</h3>
              ${r.subtitle ? `<p class="card-subtitle">${escapeHtml(r.subtitle)}</p>` : ""}
            </div>

            ${mustTryHtml}
            ${notesHtml}

            ${locationLines.length ? `<div class="card-location">${locationLines.join("")}</div>` : ""}
            ${tagsHtml}
            ${ratingHtml}

            <div class="card-actions">
              <a href="${escapeHtml(mapsUrl)}" target="_blank" rel="noopener noreferrer" class="btn-card-maps">
                <span>📍</span>
                <span>Google Maps</span>
              </a>
              ${sourceBtnHtml}
            </div>
          </article>
        `;
      })
      .join("");
  }

  function renderAll() {
    const allList = getRestaurants();
    const filtered = sortRestaurants(filterRestaurants(allList));

    renderHeader(allList);
    renderRegionTabs(allList);
    renderDistrictGrid(allList);
    renderSpotlight(allList);
    renderStatusCounts(allList);
    renderCuisineStrip(allList);
    renderCards(filtered);
  }

  // ---------- 隨機抽籤功能 ----------
  function getPickerCandidates() {
    const allList = getRestaurants();
    let pool = filterRestaurants(allList, { ignoreStatus: true });

    // 如果開啟「只抽想去」，先過濾 want；若該範圍全部已試，則提示並退回全範圍
    if (el.pickerWantOnly.checked) {
      const wantPool = pool.filter((r) => r.status === "want");
      if (wantPool.length > 0) return { pool: wantPool, fellBack: false };
      return { pool, fellBack: pool.length > 0 };
    }
    return { pool, fellBack: false };
  }

  function updatePickerMeta() {
    const { pool, fellBack } = getPickerCandidates();
    const scopeName = state.district
      ? `「${state.district}」`
      : state.region !== "all"
      ? `「${state.region}」`
      : "目前篩選範圍";

    el.pickerScopeKicker.textContent = `${scopeName} · 隨機搵食抽籤`;
    el.pickerModalTitle.textContent = state.district
      ? `去${state.district}食咩好？`
      : "今日食咩好？";

    el.pickerPoolCount.textContent = `候選 ${pool.length} 間`;

    if (pool.length === 0) {
      el.slotDistrict.textContent = "未有候選餐廳";
      el.slotName.textContent = "目前範圍冇餐廳可以抽";
      el.slotHint.textContent = "試下轉去「全部地區」或者放寬篩選條件";
      el.spinBtn.disabled = true;
    } else {
      el.spinBtn.disabled = false;
      if (fellBack) {
        el.slotHint.textContent = "呢個範圍全部都已經試過晒，改為從全部私藏入面抽！";
      }
    }
  }

  function openPickerModal() {
    el.pickerWinner.hidden = true;
    el.pickerSlot.hidden = false;
    el.winnerCtaRow.hidden = true;
    el.pickerStage.classList.remove("spinning", "won");
    el.confettiLayer.innerHTML = "";
    el.slotDistrict.textContent = state.district ? `📍 ${state.district}` : "📍 搵食口袋";
    el.slotName.textContent = "撳下面掣幫你揀！";
    el.slotHint.textContent = "唔使再諗到頭爆，交俾命運決定";
    el.spinBtn.textContent = "🎲 開始抽籤！";

    updatePickerMeta();
    el.pickerModal.hidden = false;
    el.pickerModal.setAttribute("aria-hidden", "false");
    document.body.style.overflow = "hidden";
  }

  function closePickerModal() {
    el.pickerModal.hidden = true;
    el.pickerModal.setAttribute("aria-hidden", "true");
    document.body.style.overflow = "";
    state.isSpinning = false;
  }

  function triggerConfetti() {
    const colors = ["#D94E28", "#E89B1A", "#237A57", "#F27D52", "#3B82F6"];
    el.confettiLayer.innerHTML = "";

    for (let i = 0; i < 24; i++) {
      const dot = document.createElement("span");
      dot.className = "confetti-dot";
      dot.style.left = `${45 + Math.random() * 10}%`;
      dot.style.top = `${42 + Math.random() * 10}%`;
      dot.style.background = colors[i % colors.length];
      dot.style.setProperty("--tx", `${(Math.random() - 0.5) * 280}px`);
      dot.style.setProperty("--ty", `${(Math.random() - 0.65) * 220}px`);
      dot.style.setProperty("--rot", `${(Math.random() - 0.5) * 540}deg`);
      el.confettiLayer.appendChild(dot);
    }
  }

  function spinPicker() {
    if (state.isSpinning) return;
    const { pool } = getPickerCandidates();
    if (pool.length === 0) return;

    state.isSpinning = true;
    el.spinBtn.disabled = true;
    el.spinBtn.textContent = "揀緊今日心水...";
    el.pickerWinner.hidden = true;
    el.winnerCtaRow.hidden = true;
    el.pickerSlot.hidden = false;
    el.pickerStage.classList.remove("won");
    el.pickerStage.classList.add("spinning");

    // 盡量避免連續兩次抽到同一間
    let selectable = pool;
    if (pool.length > 1 && state.lastPickedId) {
      selectable = pool.filter((r) => r.id !== state.lastPickedId);
    }
    const winner = selectable[Math.floor(Math.random() * selectable.length)];
    state.lastPickedId = winner.id;

    // 漸慢式輪盤動畫
    const steps = pool.length === 1 ? 6 : 14;
    let step = 0;

    function tick() {
      const sample = pool[Math.floor(Math.random() * pool.length)];
      el.slotDistrict.textContent = `📍 ${sample.district}`;
      el.slotName.textContent = sample.name;
      el.slotHint.textContent = (sample.mustTry && sample.mustTry[0]) || sample.cuisine || "";

      step++;
      if (step < steps) {
        const delay = 55 + Math.pow(step / steps, 2.2) * 180;
        setTimeout(tick, delay);
      } else {
        showWinner(winner);
      }
    }

    tick();
  }

  function showWinner(r) {
    state.isSpinning = false;
    el.pickerStage.classList.remove("spinning");
    el.pickerStage.classList.add("won");
    el.pickerSlot.hidden = true;
    el.pickerWinner.hidden = false;

    const tags = [
      `<span class="badge-district">${escapeHtml(r.district)}</span>`,
      r.cuisine ? `<span class="badge-cuisine">${escapeHtml(r.cuisine)}</span>` : "",
      r.price ? `<span class="badge-price">${escapeHtml(r.price)}${r.priceLabel ? ` ${escapeHtml(r.priceLabel)}` : ""}</span>` : ""
    ].filter(Boolean);

    el.winnerTags.innerHTML = tags.join("");
    el.winnerName.textContent = r.name;
    el.winnerSubtitle.textContent = r.subtitle || "";
    el.winnerSubtitle.hidden = !r.subtitle;

    el.winnerMustTry.innerHTML = (r.mustTry || [])
      .map((d) => `<span class="must-try-pill">${escapeHtml(d)}</span>`)
      .join("");
    el.winnerMustTry.hidden = !(r.mustTry && r.mustTry.length);

    el.winnerNotes.textContent = r.notes || "";
    el.winnerNotes.hidden = !r.notes;

    const locParts = [r.mtr, r.address].filter(Boolean);
    el.winnerLocation.textContent = locParts.length ? `📍 ${locParts.join(" · ")}` : "";
    el.winnerLocation.hidden = locParts.length === 0;

    el.winnerMapsLink.href = buildMapsUrl(r);
    if (r.sourceUrl) {
      el.winnerSourceLink.href = r.sourceUrl;
      el.winnerSourceLink.textContent = `🔗 ${formatPlatformLabel(r.sourcePlatform)}`;
      el.winnerSourceLink.hidden = false;
    } else {
      el.winnerSourceLink.hidden = true;
    }

    el.winnerCtaRow.hidden = false;
    el.spinBtn.disabled = false;
    el.spinBtn.textContent = "🔄 唔啱心水，再抽過！";
    triggerConfetti();
  }

  // ---------- 互動事件綁定 ----------
  function resetAllFilters() {
    state.region = "all";
    state.district = null;
    state.status = "all";
    state.cuisine = "all";
    state.price = "all";
    state.search = "";
    el.searchInput.value = "";
    el.clearSearchBtn.hidden = true;
    el.priceFilter.value = "all";
    renderAll();
  }

  el.brandHomeBtn.addEventListener("click", resetAllFilters);
  el.brandHomeBtn.addEventListener("keydown", (e) => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      resetAllFilters();
    }
  });

  el.dismissDemoBanner.addEventListener("click", () => {
    sessionStorage.setItem(DEMO_DISMISSED_KEY, "1");
    el.demoBanner.hidden = true;
  });

  el.searchInput.addEventListener("input", (e) => {
    state.search = e.target.value;
    el.clearSearchBtn.hidden = state.search.length === 0;
    renderAll();
  });

  el.clearSearchBtn.addEventListener("click", () => {
    state.search = "";
    el.searchInput.value = "";
    el.clearSearchBtn.hidden = true;
    el.searchInput.focus();
    renderAll();
  });

  el.toggleAllDistrictsBtn.addEventListener("click", () => {
    state.showAllDistricts = !state.showAllDistricts;
    renderAll();
  });

  el.regionTabs.addEventListener("click", (e) => {
    const tab = e.target.closest(".region-tab");
    if (!tab) return;
    const nextRegion = tab.dataset.region;
    state.region = nextRegion;
    // 如果選中的分區唔屬於新大區，自動取消分區選取
    if (state.district && nextRegion !== "all") {
      const meta = getDistrictMeta(state.district);
      if (meta.regionId !== nextRegion) {
        state.district = null;
      }
    }
    renderAll();
  });

  el.districtGrid.addEventListener("click", (e) => {
    const chip = e.target.closest(".district-chip");
    if (!chip) return;
    const picked = chip.dataset.district;
    if (state.district === picked) {
      state.district = null;
    } else {
      state.district = picked;
    }
    renderAll();
    if (state.district) {
      el.districtSpotlight.scrollIntoView({ behavior: "smooth", block: "nearest" });
    }
  });

  el.clearDistrictBtn.addEventListener("click", () => {
    state.district = null;
    renderAll();
  });

  el.statusFilter.addEventListener("click", (e) => {
    const btn = e.target.closest(".seg-btn");
    if (!btn) return;
    state.status = btn.dataset.status;
    renderAll();
  });

  el.priceFilter.addEventListener("change", (e) => {
    state.price = e.target.value;
    renderAll();
  });

  el.sortFilter.addEventListener("change", (e) => {
    state.sort = e.target.value;
    renderAll();
  });

  el.cuisineStrip.addEventListener("click", (e) => {
    const chip = e.target.closest(".cuisine-chip");
    if (!chip) return;
    state.cuisine = chip.dataset.cuisine;
    renderAll();
  });

  el.resetFiltersBtn.addEventListener("click", resetAllFilters);
  el.emptyResetBtn.addEventListener("click", resetAllFilters);

  // 餐廳卡片互動（切換想去/已試、評分、點選地區）
  el.restaurantList.addEventListener("click", (e) => {
    const target = e.target.closest("[data-action]");
    if (!target) return;

    const action = target.dataset.action;
    if (action === "toggle-status") {
      const id = target.dataset.id;
      const current = getRestaurants().find((r) => r.id === id);
      if (!current) return;
      const nextStatus = current.status === "visited" ? "want" : "visited";
      state.overrides[id] = {
        ...(state.overrides[id] || {}),
        status: nextStatus
      };
      saveOverrides();
      renderAll();
      showToast(nextStatus === "visited" ? `已標記「${current.name}」為已試 ✅` : `已放回「想去」清單 ✨`);
    } else if (action === "rate") {
      const id = target.dataset.id;
      const rating = Number(target.dataset.rating);
      state.overrides[id] = {
        ...(state.overrides[id] || {}),
        status: "visited",
        rating
      };
      saveOverrides();
      renderAll();
      showToast(`已更新評分為 ${rating} 粒星 ★`);
    } else if (action === "jump-district") {
      state.district = target.dataset.district;
      state.region = target.dataset.region || "all";
      renderAll();
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  });

  // 抽籤視窗事件
  el.openPickerBtn.addEventListener("click", openPickerModal);
  el.spotlightPickBtn.addEventListener("click", openPickerModal);
  el.closePickerBtn.addEventListener("click", closePickerModal);
  el.spinBtn.addEventListener("click", spinPicker);
  el.pickerWantOnly.addEventListener("change", updatePickerMeta);

  el.pickerModal.addEventListener("click", (e) => {
    if (e.target === el.pickerModal) closePickerModal();
  });

  // 安裝指南 Modal
  el.installHelpBtn.addEventListener("click", () => {
    el.installModal.hidden = false;
    el.installModal.setAttribute("aria-hidden", "false");
    document.body.style.overflow = "hidden";
  });

  function closeInstallModal() {
    el.installModal.hidden = true;
    el.installModal.setAttribute("aria-hidden", "true");
    document.body.style.overflow = "";
  }

  el.closeInstallBtn.addEventListener("click", closeInstallModal);
  el.installModal.addEventListener("click", (e) => {
    if (e.target === el.installModal) closeInstallModal();
  });

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
      if (!el.pickerModal.hidden) closePickerModal();
      if (!el.installModal.hidden) closeInstallModal();
    }
  });

  // 複製本地標記俾 AI 同步
  el.copyStatusBtn.addEventListener("click", async () => {
    const keys = Object.keys(state.overrides);
    if (keys.length === 0) {
      showToast("你暫時未喺呢部裝置改過「已試／評分」狀態");
      return;
    }

    const all = getRestaurants();
    const lines = keys
      .map((id) => {
        const r = all.find((x) => x.id === id);
        if (!r) return null;
        const ov = state.overrides[id];
        const statusText = ov.status === "visited" ? "已試" : "想去";
        const ratingText = ov.rating ? `，評分 ${ov.rating}/5` : "";
        return `- ${r.name}（${r.district}）：${statusText}${ratingText}`;
      })
      .filter(Boolean);

    const payload = `幫我同步以下搵食口袋狀態更新：\n${lines.join("\n")}`;

    try {
      await navigator.clipboard.writeText(payload);
      showToast("已複製狀態更新！直接貼俾 AI 就可以永久寫入資料庫");
    } catch {
      window.prompt("複製以下文字貼俾 AI：", payload);
    }
  });

  // 註冊 PWA Service Worker（僅於 HTTP/HTTPS 環境）
  if ("serviceWorker" in navigator && /^https?:$/.test(window.location.protocol)) {
    window.addEventListener("load", () => {
      navigator.serviceWorker.register("./sw.js").catch(() => {
        // 離線或受限環境下忽略註冊錯誤
      });
    });
  }

  // 初始渲染
  renderAll();
})();
