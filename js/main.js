/**
 * js/main.js
 * Интерактивная логика исторического портала
 * «Рубежи стойкости: Города, принявшие удар врага» (1941–1942 гг.)
 */

document.addEventListener("DOMContentLoaded", () => {
  const DATA = window.PORTAL_DATA;
  if (!DATA) return;

  refreshIcons();
  initNavigationAndProgress();
  initSnowCanvas();
  initRevealAndCounters();
  initTacticalMap(DATA);
  initTimeline(DATA);
  initBeforeAfterSlider(DATA);
  initForcesTabs(DATA);
  initDigitalArchive(DATA);
  initCinemaHall(DATA);
  initQuiz(DATA);
  initRadioWidget(DATA);
});

/** Безопасная инициализация иконок Lucide */
function refreshIcons() {
  if (window.lucide && typeof window.lucide.createIcons === "function") {
    window.lucide.createIcons();
  }
}

/* ==========================================================================
   1. Навигация, мобильное меню и прогресс чтения
   ========================================================================== */
function initNavigationAndProgress() {
  const progressBar = document.getElementById("reading-progress");
  const navToggle = document.getElementById("nav-toggle");
  const mainNav = document.getElementById("main-nav");
  const navLinks = document.querySelectorAll(".nav-link");

  // Прогресс чтения страницы
  const updateProgress = () => {
    const scrollTop = window.scrollY || document.documentElement.scrollTop;
    const docHeight = document.documentElement.scrollHeight - window.innerHeight;
    const percent = docHeight > 0 ? Math.min(100, Math.max(0, (scrollTop / docHeight) * 100)) : 0;
    if (progressBar) {
      progressBar.style.width = `${percent.toFixed(2)}%`;
    }
  };

  window.addEventListener("scroll", updateProgress, { passive: true });
  updateProgress();

  // Мобильное меню
  if (navToggle && mainNav) {
    navToggle.addEventListener("click", () => {
      const isOpen = mainNav.classList.toggle("is-open");
      navToggle.setAttribute("aria-expanded", String(isOpen));
    });

    navLinks.forEach((link) => {
      link.addEventListener("click", () => {
        mainNav.classList.remove("is-open");
        navToggle.setAttribute("aria-expanded", "false");
      });
    });
  }

  // Подсветка активного пункта навигации
  const sections = document.querySelectorAll("main section[id]");
  if ("IntersectionObserver" in window && sections.length) {
    const navObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            const id = entry.target.getAttribute("id");
            navLinks.forEach((link) => {
              link.classList.toggle("is-active", link.getAttribute("href") === `#${id}`);
            });
          }
        });
      },
      { rootMargin: "-35% 0px -55% 0px" }
    );
    sections.forEach((sec) => navObserver.observe(sec));
  }
}

/* ==========================================================================
   2. Слой падающего снега на Canvas в Hero-секции
   ========================================================================== */
function initSnowCanvas() {
  const canvas = document.getElementById("snow-canvas");
  if (!canvas) return;

  const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (prefersReducedMotion) return;

  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  let width = 0;
  let height = 0;
  let flakes = [];
  let animationId = null;
  let isHeroVisible = true;

  const FLAKES_COUNT = 55;

  function resize() {
    const hero = canvas.parentElement;
    width = canvas.width = hero ? hero.clientWidth : window.innerWidth;
    height = canvas.height = hero ? hero.clientHeight : window.innerHeight;
  }

  function createFlake() {
    return {
      x: Math.random() * width,
      y: Math.random() * height,
      radius: 0.8 + Math.random() * 1.9,
      speedY: 0.35 + Math.random() * 0.85,
      speedX: -0.25 + Math.random() * 0.5,
      alpha: 0.14 + Math.random() * 0.35
    };
  }

  function initFlakes() {
    flakes = Array.from({ length: FLAKES_COUNT }, createFlake);
  }

  function render() {
    if (!isHeroVisible) {
      animationId = null;
      return;
    }
    ctx.clearRect(0, 0, width, height);
    for (let i = 0; i < flakes.length; i++) {
      const f = flakes[i];
      f.y += f.speedY;
      f.x += f.speedX;

      if (f.y > height + 4) {
        f.y = -4;
        f.x = Math.random() * width;
      }
      if (f.x > width + 4) f.x = -4;
      if (f.x < -4) f.x = width + 4;

      ctx.beginPath();
      ctx.arc(f.x, f.y, f.radius, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(236, 232, 223, ${f.alpha})`;
      ctx.fill();
    }
    animationId = requestAnimationFrame(render);
  }

  resize();
  initFlakes();
  animationId = requestAnimationFrame(render);

  window.addEventListener("resize", () => {
    resize();
    initFlakes();
  }, { passive: true });

  // Приостановка отрисовки снега, когда Hero-секция вне экрана
  if ("IntersectionObserver" in window && canvas.parentElement) {
    const heroObs = new IntersectionObserver((entries) => {
      isHeroVisible = entries[0].isIntersecting;
      if (isHeroVisible && !animationId) {
        animationId = requestAnimationFrame(render);
      }
    });
    heroObs.observe(canvas.parentElement);
  }
}

/* ==========================================================================
   3. Плавное появление секций (IntersectionObserver) и счетчики
   ========================================================================== */
function initRevealAndCounters() {
  const reveals = document.querySelectorAll(".reveal");
  const counters = document.querySelectorAll("[data-count-to]");

  function animateCounter(el) {
    if (el.dataset.counted === "true") return;
    el.dataset.counted = "true";
    const target = parseInt(el.dataset.countTo, 10);
    const duration = 1200;
    const startTime = performance.now();

    function step(now) {
      const progress = Math.min(1, (now - startTime) / duration);
      const eased = 1 - Math.pow(1 - progress, 3);
      el.textContent = String(Math.round(target * eased));
      if (progress < 1) {
        requestAnimationFrame(step);
      } else {
        el.textContent = String(target);
      }
    }
    requestAnimationFrame(step);
  }

  if ("IntersectionObserver" in window) {
    const revealObs = new IntersectionObserver(
      (entries, obs) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-visible");
            entry.target.querySelectorAll("[data-count-to]").forEach(animateCounter);
            obs.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.12 }
    );
    reveals.forEach((el) => revealObs.observe(el));

    // На всякий случай запускаем счетчики, если они уже видны
    counters.forEach((c) => {
      const rect = c.getBoundingClientRect();
      if (rect.top < window.innerHeight) animateCounter(c);
    });
  } else {
    reveals.forEach((el) => el.classList.add("is-visible"));
    counters.forEach((el) => { el.textContent = el.dataset.countTo; });
  }
}

/* ==========================================================================
   4. Интерактивная штабная карта (реальные карты + SVG-маркеры + Zoom/Pan + Tour)
   ========================================================================== */
function initTacticalMap(DATA) {
  const phaseSlider = document.getElementById("map-phase-slider");
  const phaseButtons = document.querySelectorAll(".phase-btn");
  const phaseIndicator = document.getElementById("phase-indicator");
  const phaseDateText = document.getElementById("phase-date-text");
  const phaseTitleText = document.getElementById("phase-title-text");
  const mapSourceLabel = document.getElementById("map-source-label");
  const phaseFrontsText = document.getElementById("phase-fronts-text");
  const phaseSummaryText = document.getElementById("phase-summary-text");

  const moscowNode = document.getElementById("map-moscow-node");
  const cityNodes = document.querySelectorAll(".city-node");

  const phaseKeys = ["october", "november", "december"];
  const phaseLayers = phaseKeys.map((key) => document.getElementById(`phase-${key}`));

  let currentTourIdx = 0;

  if (moscowNode && DATA.moscowCoords) {
    moscowNode.setAttribute("transform", `translate(${DATA.moscowCoords.x}, ${DATA.moscowCoords.y})`);
  }
  cityNodes.forEach((node) => {
    const city = DATA.cities[node.dataset.city];
    if (city && city.mapPos) {
      node.setAttribute("transform", `translate(${city.mapPos.x}, ${city.mapPos.y})`);
    }
  });

  function setMapPhase(index) {
    const idx = Math.max(0, Math.min(2, Number(index)));
    const phaseKey = phaseKeys[idx];
    const phaseInfo = DATA.mapPhases[phaseKey];

    if (phaseSlider) phaseSlider.value = String(idx);
    phaseButtons.forEach((btn, i) => btn.classList.toggle("is-active", i === idx));
    phaseLayers.forEach((layer, i) => {
      if (layer) layer.classList.toggle("is-active", i === idx);
    });

    if (phaseInfo) {

      if (phaseDateText) phaseDateText.textContent = phaseInfo.dateLabel;
      if (phaseTitleText) phaseTitleText.textContent = phaseInfo.title;
      if (mapSourceLabel) mapSourceLabel.textContent = phaseInfo.mapSourceLabel || "";
      if (phaseFrontsText) phaseFrontsText.textContent = phaseInfo.fronts || "";
      if (phaseSummaryText) phaseSummaryText.textContent = phaseInfo.summary;
      if (phaseIndicator) {
        phaseIndicator.classList.toggle("is-counter", phaseKey === "december");
      }
    }
  }

  if (phaseSlider) {
    phaseSlider.addEventListener("input", (e) => setMapPhase(e.target.value));
  }
  phaseButtons.forEach((btn) => {
    btn.addEventListener("click", () => setMapPhase(btn.dataset.phase));
  });
  setMapPhase(0);

  // Справка по условным знакам
  const legendToggle = document.getElementById("map-legend-toggle");
  const legendPanel = document.getElementById("map-legend-panel");
  if (legendToggle && legendPanel) {
    legendToggle.addEventListener("click", () => {
      const isHidden = legendPanel.hasAttribute("hidden");
      if (isHidden) {
        legendPanel.removeAttribute("hidden");
      } else {
        legendPanel.setAttribute("hidden", "");
      }
      legendToggle.classList.toggle("is-active", isHidden);
      legendToggle.setAttribute("aria-expanded", String(isHidden));
    });
  }

  // Масштабирование (Zoom 1x / 1.5x / 2x) и перетаскивание карты (Pan)
  const mapWrap = document.getElementById("map-canvas-wrap");
  const panZoomEl = document.getElementById("map-panzoom");
  const zoomInBtn = document.getElementById("map-zoom-in");
  const zoomOutBtn = document.getElementById("map-zoom-out");
  const zoomResetBtn = document.getElementById("map-zoom-reset");

  let zoomScale = 1;
  let panX = 0;
  let panY = 0;
  let isPanning = false;
  let panMoved = false;
  let startX = 0;
  let startY = 0;

  function applyTransform() {
    if (!panZoomEl || !mapWrap) return;
    const maxPanX = ((zoomScale - 1) * mapWrap.clientWidth) / 2;
    const maxPanY = ((zoomScale - 1) * mapWrap.clientHeight) / 2;
    panX = Math.max(-maxPanX, Math.min(maxPanX, panX));
    panY = Math.max(-maxPanY, Math.min(maxPanY, panY));

    panZoomEl.style.transform = `translate(${panX}px, ${panY}px) scale(${zoomScale})`;
    mapWrap.classList.toggle("is-zoomed", zoomScale > 1);
    if (zoomResetBtn) {
      zoomResetBtn.textContent = `${Math.round(zoomScale * 100)}%`;
    }
  }

  if (zoomInBtn) {
    zoomInBtn.addEventListener("click", () => {
      zoomScale = Math.min(2, Number((zoomScale + 0.5).toFixed(2)));
      applyTransform();
      hideTooltip();
    });
  }
  if (zoomOutBtn) {
    zoomOutBtn.addEventListener("click", () => {
      zoomScale = Math.max(1, Number((zoomScale - 0.5).toFixed(2)));
      if (zoomScale === 1) {
        panX = 0;
        panY = 0;
      }
      applyTransform();
      hideTooltip();
    });
  }
  if (zoomResetBtn) {
    zoomResetBtn.addEventListener("click", () => {
      zoomScale = 1;
      panX = 0;
      panY = 0;
      applyTransform();
      hideTooltip();
    });
  }

  if (mapWrap) {
    mapWrap.addEventListener("pointerdown", (e) => {
      if (zoomScale <= 1 || e.button !== 0) return;
      isPanning = true;
      panMoved = false;
      startX = e.clientX - panX;
      startY = e.clientY - panY;
      mapWrap.classList.add("is-dragging");
      hideTooltip();
    });

    window.addEventListener("pointermove", (e) => {
      if (!isPanning) return;
      const nextX = e.clientX - startX;
      const nextY = e.clientY - startY;
      if (Math.hypot(nextX - panX, nextY - panY) > 4) {
        panMoved = true;
      }
      panX = nextX;
      panY = nextY;
      applyTransform();
    });

    window.addEventListener("pointerup", () => {
      if (!isPanning) return;
      isPanning = false;
      mapWrap.classList.remove("is-dragging");
      setTimeout(() => { panMoved = false; }, 40);
    });
  }

  // Тултип и клики по городам
  const tooltip = document.getElementById("map-tooltip");
  const tooltipImg = document.getElementById("tooltip-img");
  const tooltipSymbolCap = document.getElementById("tooltip-symbol-cap");
  const tooltipCity = document.getElementById("tooltip-city");
  const tooltipDate = document.getElementById("tooltip-date");
  const tooltipDist = document.getElementById("tooltip-dist");
  const quickPillsWrap = document.getElementById("city-quick-pills");

  // Предзагрузка миниатюр символов городов
  Object.values(DATA.cities).forEach((city) => {
    if (city.symbolImage) {
      const preload = new Image();
      preload.src = city.symbolImage;
    }
  });

  // Создаем быстрые кнопки городов под картой
  if (quickPillsWrap) {
    Object.values(DATA.cities).forEach((city) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "city-pill";
      btn.dataset.city = city.id;
      btn.textContent = city.name;
      btn.addEventListener("click", () => openCityDrawer(city.id));
      quickPillsWrap.appendChild(btn);
    });
  }

  function showTooltip(cityId, node) {
    const city = DATA.cities[cityId];
    if (!city || !tooltip || !mapWrap || isPanning) return;

    if (tooltipImg && city.symbolImage) {
      tooltipImg.src = city.symbolImage;
      tooltipImg.alt = `${city.name} — ${city.symbolLabel || ""}`;
    }
    if (tooltipSymbolCap) {
      tooltipSymbolCap.textContent = city.symbolLabel || "";
    }
    tooltipCity.textContent = city.name;
    tooltipDate.textContent = city.shortDate;
    if (tooltipDist) {
      tooltipDist.textContent = `${city.distanceKm} • ${city.frontSector}`;
    }

    // Позиционируем тултип точно по текущему положению маркера с учетом зума и панорамирования
    const wrapRect = mapWrap.getBoundingClientRect();
    const ringEl = node ? node.querySelector(".city-ring") : null;
    let relX = 50;
    let relY = 50;

    if (ringEl && wrapRect.width > 0 && wrapRect.height > 0) {
      const ringRect = ringEl.getBoundingClientRect();
      const centerX = ringRect.left + ringRect.width / 2 - wrapRect.left;
      const centerY = ringRect.top + ringRect.height / 2 - wrapRect.top;
      relX = (centerX / wrapRect.width) * 100;
      relY = (centerY / wrapRect.height) * 100;
    } else if (city.mapPos) {
      const pt = city.mapPos;
      relX = (pt.x / 1200) * 100;
      relY = (pt.y / 920) * 100;
    }

    const clampedLeft = Math.max(15, Math.min(85, relX));
    tooltip.classList.toggle("is-below", relY < 32);
    tooltip.style.left = `${clampedLeft}%`;
    tooltip.style.top = `${relY}%`;
    tooltip.classList.add("is-visible");
    tooltip.setAttribute("aria-hidden", "false");
  }

  function hideTooltip() {
    if (!tooltip) return;
    tooltip.classList.remove("is-visible");
    tooltip.setAttribute("aria-hidden", "true");
  }

  cityNodes.forEach((node) => {
    const cityId = node.dataset.city;
    node.addEventListener("mouseenter", () => showTooltip(cityId, node));
    node.addEventListener("mouseleave", hideTooltip);
    node.addEventListener("focus", () => showTooltip(cityId, node));
    node.addEventListener("blur", hideTooltip);
    node.addEventListener("click", () => {
      if (panMoved) return;
      openCityDrawer(cityId);
    });
    node.addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        openCityDrawer(cityId);
      }
    });
  });

  // Боковая панель (Drawer) + навигация экскурсии по 7 рубежам
  const drawer = document.getElementById("city-drawer");
  const drawerBody = document.getElementById("drawer-body");
  const drawerBackdrop = document.getElementById("drawer-backdrop");
  const drawerClose = document.getElementById("drawer-close");
  const tourBtn = document.getElementById("map-tour-btn");
  const prevCityBtn = document.getElementById("drawer-prev-city");
  const nextCityBtn = document.getElementById("drawer-next-city");
  const tourStepEl = document.getElementById("drawer-tour-step");
  const tourOrder = DATA.tourOrder || Object.keys(DATA.cities);

  function openCityDrawer(cityId) {
    const city = DATA.cities[cityId];
    if (!city || !drawer) return;

    const foundIdx = tourOrder.indexOf(cityId);
    currentTourIdx = foundIdx;
    if (tourStepEl) {
      tourStepEl.textContent = foundIdx !== -1
        ? `${currentTourIdx + 1} / ${tourOrder.length}`
        : "СТОЛИЦА • СТАВКА ВГК";
    }

    document.getElementById("drawer-badge").textContent = city.statusBadge;
    document.getElementById("drawer-city-name").textContent = city.name;
    document.getElementById("drawer-coords").textContent = `КООРДИНАТЫ: ${city.coords}`;
    const metaEl = document.getElementById("drawer-tactical-meta");
    if (metaEl) {
      metaEl.textContent = `${city.distanceKm} • ${city.frontSector}`;
    }

    const img = document.getElementById("drawer-image");
    img.src = city.image;
    img.alt = `${city.name} — архивное изображение рубежа обороны`;
    document.getElementById("drawer-image-caption").textContent = city.imageCaption;

    const datesEl = document.getElementById("drawer-dates");
    datesEl.innerHTML = city.keyDates
      .map(
        (item) => `
        <div class="drawer-date-item">
          <dt>${item.label}</dt>
          <dd>${item.value}</dd>
        </div>`
      )
      .join("");

    document.getElementById("drawer-role").textContent = city.role;
    document.getElementById("drawer-units").textContent = city.units;

    const heroesEl = document.getElementById("drawer-heroes");
    heroesEl.innerHTML = city.heroes.map((h) => `<li>${h}</li>`).join("");

    document.getElementById("drawer-quote-text").textContent = city.quote;
    document.getElementById("drawer-quote-source").textContent = city.quoteSource;

    if (drawerBody) drawerBody.scrollTop = 0;

    cityNodes.forEach((n) => n.classList.toggle("is-selected", n.dataset.city === cityId));
    document.querySelectorAll(".city-pill").forEach((p) => p.classList.toggle("is-active", p.dataset.city === cityId));

    drawer.classList.add("is-open");
    drawer.setAttribute("aria-hidden", "false");
    drawerBackdrop.classList.add("is-open");
    drawerBackdrop.setAttribute("aria-hidden", "false");
    document.body.classList.add("no-scroll");
    if (drawerClose) drawerClose.focus();
  }

  function closeCityDrawer() {
    if (!drawer) return;
    drawer.classList.remove("is-open");
    drawer.setAttribute("aria-hidden", "true");
    drawerBackdrop.classList.remove("is-open");
    drawerBackdrop.setAttribute("aria-hidden", "true");
    document.body.classList.remove("no-scroll");
  }

  if (tourBtn) {
    tourBtn.addEventListener("click", () => {
      openCityDrawer(tourOrder[0]);
    });
  }
  if (prevCityBtn) {
    prevCityBtn.addEventListener("click", () => {
      currentTourIdx = currentTourIdx < 0
        ? tourOrder.length - 1
        : (currentTourIdx - 1 + tourOrder.length) % tourOrder.length;
      openCityDrawer(tourOrder[currentTourIdx]);
    });
  }
  if (nextCityBtn) {
    nextCityBtn.addEventListener("click", () => {
      currentTourIdx = currentTourIdx < 0
        ? 0
        : (currentTourIdx + 1) % tourOrder.length;
      openCityDrawer(tourOrder[currentTourIdx]);
    });
  }

  if (drawerClose) drawerClose.addEventListener("click", closeCityDrawer);
  if (drawerBackdrop) drawerBackdrop.addEventListener("click", closeCityDrawer);
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && drawer && drawer.classList.contains("is-open")) {
      closeCityDrawer();
    }
  });

  window.openCityDossier = openCityDrawer;
}

/* ==========================================================================
   5. Интерактивная хронология (Timeline)
   ========================================================================== */
function initTimeline(DATA) {
  const listEl = document.getElementById("timeline-list");
  const filterBtns = document.querySelectorAll(".filter-btn");
  if (!listEl) return;

  function renderTimeline(stageFilter) {
    const items = stageFilter === "all"
      ? DATA.timeline
      : DATA.timeline.filter((item) => item.stage === stageFilter);

    listEl.innerHTML = items
      .map(
        (item, idx) => `
        <article class="timeline-item glass-card" data-stage="${item.stage}">
          <div class="timeline-top">
            <span class="timeline-date">${item.date}</span>
            <span class="timeline-stage-tag">${item.stageLabel}</span>
          </div>
          <h3 class="timeline-title">${item.title}</h3>
          <div class="timeline-location">${item.location}</div>
          <p class="timeline-brief">${item.brief}</p>
          <button type="button" class="timeline-toggle-btn" aria-expanded="false" data-tl-index="${idx}">
            Подробнее о событии ▾
          </button>
          <div class="timeline-details">
            <p>${item.details}</p>
          </div>
        </article>`
      )
      .join("");

    listEl.querySelectorAll(".timeline-toggle-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        const card = btn.closest(".timeline-item");
        const expanded = card.classList.toggle("is-expanded");
        btn.setAttribute("aria-expanded", String(expanded));
        btn.textContent = expanded ? "Свернуть справку ▴" : "Подробнее о событии ▾";
      });
    });
  }

  filterBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      filterBtns.forEach((b) => b.classList.remove("is-active"));
      btn.classList.add("is-active");
      renderTimeline(btn.dataset.stage);
    });
  });

  renderTimeline("all");
}

/* ==========================================================================
   6. Виджет «Тогда и Сейчас» (Before / After Slider)
   ========================================================================== */
function initBeforeAfterSlider(DATA) {
  const tabsWrap = document.getElementById("ba-location-tabs");
  const titleEl = document.getElementById("ba-title");
  const descEl = document.getElementById("ba-desc");
  const imgBefore = document.getElementById("ba-img-before");
  const imgAfter = document.getElementById("ba-img-after");
  const labelBefore = document.getElementById("ba-label-before");
  const labelAfter = document.getElementById("ba-label-after");
  const stage = document.getElementById("ba-stage");

  if (!tabsWrap || !stage) return;

  let currentPercent = 50;

  function setPosition(pct) {
    currentPercent = Math.max(4, Math.min(96, pct));
    stage.style.setProperty("--ba-pos", `${currentPercent}%`);
    stage.setAttribute("aria-valuenow", String(Math.round(currentPercent)));
  }

  function selectLocation(locId) {
    const loc = DATA.beforeAfter.find((l) => l.id === locId) || DATA.beforeAfter[0];
    if (!loc) return;

    titleEl.textContent = loc.title;
    descEl.textContent = loc.desc;
    imgBefore.src = loc.img1941;
    imgBefore.alt = `${loc.title} — ${loc.yearBefore}`;
    imgAfter.src = loc.img2026;
    imgAfter.alt = `${loc.title} — ${loc.yearAfter}`;
    labelBefore.textContent = loc.yearBefore;
    labelAfter.textContent = loc.yearAfter;

    tabsWrap.querySelectorAll(".ba-loc-btn").forEach((btn) => {
      btn.classList.toggle("is-active", btn.dataset.loc === loc.id);
    });
    setPosition(50);
  }

  DATA.beforeAfter.forEach((loc, idx) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = `ba-loc-btn${idx === 0 ? " is-active" : ""}`;
    btn.dataset.loc = loc.id;
    btn.textContent = loc.label;
    btn.addEventListener("click", () => selectLocation(loc.id));
    tabsWrap.appendChild(btn);
  });

  selectLocation(DATA.beforeAfter[0].id);

  // Поддержка мыши и touch через Pointer Events
  let isDragging = false;

  function updateFromClientX(clientX) {
    const rect = stage.getBoundingClientRect();
    if (!rect.width) return;
    const pct = ((clientX - rect.left) / rect.width) * 100;
    setPosition(pct);
  }

  stage.addEventListener("pointerdown", (e) => {
    isDragging = true;
    stage.setPointerCapture(e.pointerId);
    updateFromClientX(e.clientX);
  });

  stage.addEventListener("pointermove", (e) => {
    if (!isDragging) return;
    updateFromClientX(e.clientX);
  });

  stage.addEventListener("pointerup", (e) => {
    isDragging = false;
    if (stage.hasPointerCapture(e.pointerId)) {
      stage.releasePointerCapture(e.pointerId);
    }
  });

  stage.addEventListener("pointercancel", () => {
    isDragging = false;
  });

  // Клавиатурное управление шторкой
  stage.addEventListener("keydown", (e) => {
    if (e.key === "ArrowLeft") {
      e.preventDefault();
      setPosition(currentPercent - 4);
    } else if (e.key === "ArrowRight") {
      e.preventDefault();
      setPosition(currentPercent + 4);
    }
  });
}

/* ==========================================================================
   7. Техника и Герои (Вкладки + Анимированные полоски ТТХ)
   ========================================================================== */
function initForcesTabs(DATA) {
  const weaponsPanel = document.getElementById("panel-weapons");
  const heroesPanel = document.getElementById("panel-heroes");
  const tabButtons = document.querySelectorAll(".forces-tabs .tab-btn");

  if (!weaponsPanel || !heroesPanel) return;

  weaponsPanel.innerHTML = DATA.weapons
    .map(
      (w) => `
      <article class="force-card glass-card">
        <div class="force-media">
          <img src="${w.image}" alt="${w.name}" loading="lazy">
        </div>
        <div class="force-card-head">
          <div>
            <div class="force-cat">${w.category}</div>
            <h3 class="force-name">${w.name}</h3>
          </div>
          <span class="force-badge">${w.badge}</span>
        </div>
        <div class="force-summary">${w.specSummary}</div>
        <p class="force-desc">${w.description}</p>
        <div class="spec-bars">
          <div class="spec-row">
            <span>Броня / Стойкость</span>
            <div class="spec-track"><div class="spec-fill" style="--target-width: ${w.stats.armor}%"></div></div>
            <span>${w.stats.armor}%</span>
          </div>
          <div class="spec-row">
            <span>Огневая мощь</span>
            <div class="spec-track"><div class="spec-fill" style="--target-width: ${w.stats.firepower}%"></div></div>
            <span>${w.stats.firepower}%</span>
          </div>
          <div class="spec-row">
            <span>Мобильность</span>
            <div class="spec-track"><div class="spec-fill" style="--target-width: ${w.stats.mobility}%"></div></div>
            <span>${w.stats.mobility}%</span>
          </div>
        </div>
      </article>`
    )
    .join("");

  heroesPanel.innerHTML = DATA.heroes
    .map(
      (h) => `
      <article class="force-card glass-card">
        <div class="hero-card-top">
          <img class="hero-portrait" src="${h.image}" alt="${h.name}" loading="lazy">
          <div class="force-card-head">
            <div>
              <div class="hero-person-meta">${h.rank}</div>
              <h3 class="force-name">${h.name}</h3>
            </div>
            <span class="hero-person-years">${h.years}</span>
          </div>
        </div>
        <div class="force-summary">${h.role}</div>
        <p class="force-desc">${h.description}</p>
      </article>`
    )
    .join("");

  // Анимация полосок при попадании панели в область видимости
  if ("IntersectionObserver" in window) {
    const barObs = new IntersectionObserver(
      (entries, obs) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("bars-animated");
            obs.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.15 }
    );
    barObs.observe(weaponsPanel);
  } else {
    weaponsPanel.classList.add("bars-animated");
  }

  tabButtons.forEach((btn) => {
    btn.addEventListener("click", () => {
      const targetTab = btn.dataset.tab;
      tabButtons.forEach((b) => b.classList.toggle("is-active", b === btn));
      weaponsPanel.classList.toggle("is-active", targetTab === "weapons");
      heroesPanel.classList.toggle("is-active", targetTab === "heroes");
      if (targetTab === "weapons") {
        requestAnimationFrame(() => weaponsPanel.classList.add("bars-animated"));
      }
    });
  });
}

/* ==========================================================================
   8. Цифровой архив (Модальные документы)
   ========================================================================== */
function initDigitalArchive(DATA) {
  const grid = document.getElementById("archive-grid");
  const backdrop = document.getElementById("doc-modal-backdrop");
  const closeBtn = document.getElementById("doc-modal-close");

  if (!grid || !backdrop) return;

  grid.innerHTML = DATA.archiveDocs
    .map(
      (doc) => `
      <button type="button" class="archive-card" data-doc-id="${doc.id}">
        <span class="archive-stamp">${doc.stamp}</span>
        <div class="archive-meta">${doc.source} • ${doc.date}</div>
        <h3 class="archive-title">${doc.title}</h3>
        <p class="archive-preview">${doc.preview}</p>
        <span class="archive-open-cue">Открыть дело и прочесть документ →</span>
      </button>`
    )
    .join("");

  function openDocument(docId) {
    const doc = DATA.archiveDocs.find((d) => d.id === docId);
    if (!doc) return;

    document.getElementById("doc-modal-stamp").textContent = doc.stamp;
    document.getElementById("doc-modal-source").textContent = doc.source;
    document.getElementById("doc-modal-date").textContent = doc.date;
    document.getElementById("doc-modal-title").textContent = doc.title;
    document.getElementById("doc-modal-body").textContent = doc.fullText;
    document.getElementById("doc-modal-link").href = doc.archiveUrl;

    backdrop.classList.add("is-open");
    backdrop.setAttribute("aria-hidden", "false");
    document.body.classList.add("no-scroll");
    if (closeBtn) closeBtn.focus();
  }

  function closeDocument() {
    backdrop.classList.remove("is-open");
    backdrop.setAttribute("aria-hidden", "true");
    document.body.classList.remove("no-scroll");
  }

  grid.querySelectorAll(".archive-card").forEach((card) => {
    card.addEventListener("click", () => openDocument(card.dataset.docId));
  });

  if (closeBtn) closeBtn.addEventListener("click", closeDocument);
  backdrop.addEventListener("click", (e) => {
    if (e.target === backdrop) closeDocument();
  });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && backdrop.classList.contains("is-open")) {
      closeDocument();
    }
  });
}

/* ==========================================================================
   8b. Документальный кинозал (Rutube)
   ========================================================================== */
function initCinemaHall(DATA) {
  const films = DATA.documentaries || [];
  const playlistEl = document.getElementById("cinema-playlist-list");
  const filterBtns = document.querySelectorAll(".cinema-filter-btn");
  const iframeEl = document.getElementById("cinema-iframe");
  const reelEl = document.getElementById("cinema-active-reel");
  const platformEl = document.getElementById("cinema-active-platform");
  const durationEl = document.getElementById("cinema-active-duration");
  const titleEl = document.getElementById("cinema-active-title");
  const authorEl = document.getElementById("cinema-active-author");
  const summaryEl = document.getElementById("cinema-active-summary");
  const highlightsEl = document.getElementById("cinema-highlights-list");
  const cityChipsEl = document.getElementById("cinema-city-chips");
  const watchLinkEl = document.getElementById("cinema-watch-link");
  const watchedCountEl = document.getElementById("cinema-watched-count");
  const playlistCountEl = document.getElementById("cinema-playlist-count");
  const prevBtn = document.getElementById("cinema-prev-btn");
  const nextBtn = document.getElementById("cinema-next-btn");

  if (!films.length || !playlistEl || !iframeEl) return;

  let currentFilter = "all";
  let activeFilmId = films[0].id;
  const watchedIds = new Set([films[0].id]);

  function getFilteredFilms() {
    return currentFilter === "all"
      ? films
      : films.filter((film) => film.category === currentFilter);
  }

  function updateWatchedCounter() {
    if (watchedCountEl) {
      watchedCountEl.textContent = `ПРОСМОТРЕНО: ${watchedIds.size} / ${films.length}`;
    }
  }

  function selectFilm(filmId, reloadPlayer = true) {
    const film = films.find((item) => item.id === filmId) || films[0];
    if (!film) return;

    activeFilmId = film.id;
    watchedIds.add(film.id);
    updateWatchedCounter();

    const globalIdx = films.findIndex((item) => item.id === film.id);
    if (reelEl) reelEl.textContent = `ЛЕНТА №0${globalIdx + 1} / 0${films.length}`;
    if (platformEl) platformEl.textContent = `${film.platform.toUpperCase()} • ${film.year}`;
    if (durationEl) durationEl.textContent = film.duration.toUpperCase();
    if (titleEl) titleEl.textContent = film.title;
    if (authorEl) authorEl.textContent = `${film.author} • ${film.year}`;
    if (summaryEl) summaryEl.textContent = film.summary;

    if (highlightsEl) {
      highlightsEl.innerHTML = film.highlights.map((h) => `<li>${h}</li>`).join("");
    }

    if (watchLinkEl) {
      watchLinkEl.href = film.watchUrl;
    }

    if (cityChipsEl) {
      cityChipsEl.innerHTML = (film.relatedCities || [])
        .map((cityId) => {
          const city = DATA.cities[cityId];
          if (!city) return "";
          return `
            <button type="button" class="cinema-city-chip" data-city-id="${cityId}" title="Открыть досье рубежа">
              <i data-lucide="map-pin"></i>
              <span>${city.name}</span>
            </button>
          `;
        })
        .join("");

      cityChipsEl.querySelectorAll(".cinema-city-chip").forEach((chip) => {
        chip.addEventListener("click", () => {
          if (typeof window.openCityDossier === "function") {
            window.openCityDossier(chip.dataset.cityId);
          }
        });
      });
    }

    if (reloadPlayer && iframeEl.getAttribute("src") !== film.embedUrl) {
      iframeEl.src = film.embedUrl;
      iframeEl.title = `Документальный фильм: ${film.title}`;
    }

    renderPlaylist();
    refreshIcons();
  }

  function renderPlaylist() {
    const visibleFilms = getFilteredFilms();
    if (playlistCountEl) {
      const n = visibleFilms.length;
      const word = n === 1 ? "ЛЕНТА" : n < 5 ? "ЛЕНТЫ" : "ЛЕНТ";
      playlistCountEl.textContent = `${n} ${word}`;
    }

    playlistEl.innerHTML = visibleFilms
      .map((film) => {
        const isActive = film.id === activeFilmId;
        const isWatched = watchedIds.has(film.id);
        const stateText = isActive ? "ВЫБРАНО" : isWatched ? "ПРОСМОТРЕНО" : film.year;
        return `
          <button
            type="button"
            class="cinema-playlist-item${isActive ? " is-active" : ""}${isWatched ? " is-watched" : ""}"
            data-film-id="${film.id}"
          >
            <div class="cinema-thumb-wrap">
              <img src="${film.poster}" alt="${film.title}" loading="lazy">
              <span class="cinema-thumb-play" aria-hidden="true"><i data-lucide="play"></i></span>
              <span class="cinema-thumb-duration">${film.durationCode}</span>
            </div>
            <div class="cinema-item-meta">
              <div class="cinema-item-top">
                <span>${film.categoryLabel}</span>
                <span class="cinema-item-state">${stateText}</span>
              </div>
              <div class="cinema-item-title">${film.title}</div>
              <div class="cinema-item-author">${film.author}</div>
            </div>
          </button>
        `;
      })
      .join("");

    playlistEl.querySelectorAll(".cinema-playlist-item").forEach((btn) => {
      btn.addEventListener("click", () => selectFilm(btn.dataset.filmId, true));
    });

    refreshIcons();
  }

  filterBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      currentFilter = btn.dataset.filter || "all";
      filterBtns.forEach((b) => {
        const active = b === btn;
        b.classList.toggle("is-active", active);
        b.setAttribute("aria-selected", String(active));
      });
      const visible = getFilteredFilms();
      if (visible.length && !visible.some((f) => f.id === activeFilmId)) {
        selectFilm(visible[0].id, true);
      } else {
        renderPlaylist();
      }
    });
  });

  function stepFilm(delta) {
    const visible = getFilteredFilms();
    if (!visible.length) return;
    const idx = visible.findIndex((f) => f.id === activeFilmId);
    const nextIdx = (Math.max(0, idx) + delta + visible.length) % visible.length;
    selectFilm(visible[nextIdx].id, true);
  }

  if (prevBtn) prevBtn.addEventListener("click", () => stepFilm(-1));
  if (nextBtn) nextBtn.addEventListener("click", () => stepFilm(1));

  selectFilm(films[0].id, false);
}

/* ==========================================================================
   9. Интерактивный мини-квиз «Проверь себя» (со звуковыми эффектами)
   ========================================================================== */
function createQuizAudioEngine() {
  let ctx = null;
  let enabled = true;

  function getContext() {
    if (!enabled) return null;
    if (!ctx) {
      const AudioCtor = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtor) return null;
      ctx = new AudioCtor();
    }
    if (ctx.state === "suspended") {
      ctx.resume().catch(() => {});
    }
    return ctx;
  }

  function playTone({ freq, endFreq, duration, delay = 0, type = "sine", gain = 0.14, cutoff = 2800 }) {
    const audio = getContext();
    if (!audio) return;

    const start = audio.currentTime + delay;
    const osc = audio.createOscillator();
    const filter = audio.createBiquadFilter();
    const env = audio.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freq, start);
    if (endFreq && endFreq !== freq) {
      osc.frequency.exponentialRampToValueAtTime(endFreq, start + duration);
    }

    filter.type = "lowpass";
    filter.frequency.setValueAtTime(cutoff, start);

    env.gain.setValueAtTime(0.0001, start);
    env.gain.linearRampToValueAtTime(gain, start + 0.012);
    env.gain.exponentialRampToValueAtTime(0.0001, start + duration);

    osc.connect(filter);
    filter.connect(env);
    env.connect(audio.destination);

    osc.start(start);
    osc.stop(start + duration + 0.02);
  }

  return {
    isEnabled: () => enabled,
    toggle: () => {
      enabled = !enabled;
      return enabled;
    },
    // Щелчок штабного тумблера / клавиши телеграфа
    playClick: () => {
      playTone({ freq: 980, endFreq: 210, duration: 0.032, type: "triangle", gain: 0.11, cutoff: 2400 });
    },
    // Чистый двухнотный сигнал подтверждения
    playCorrect: () => {
      playTone({ freq: 587.33, duration: 0.14, delay: 0, type: "sine", gain: 0.15, cutoff: 3200 });
      playTone({ freq: 880, duration: 0.28, delay: 0.09, type: "sine", gain: 0.16, cutoff: 3400 });
      playTone({ freq: 880, duration: 0.24, delay: 0.09, type: "triangle", gain: 0.05, cutoff: 1800 });
    },
    // Сдержанный низкий сигнал ошибки
    playWrong: () => {
      playTone({ freq: 210, endFreq: 145, duration: 0.24, delay: 0, type: "triangle", gain: 0.15, cutoff: 750 });
      playTone({ freq: 145, endFreq: 120, duration: 0.22, delay: 0.11, type: "sine", gain: 0.12, cutoff: 600 });
    },
    // Итоговый сигнал завершения квиза
    playComplete: (isHighRank) => {
      if (isHighRank) {
        const notes = [440, 554.37, 659.25, 880];
        notes.forEach((n, idx) => {
          const isLast = idx === notes.length - 1;
          playTone({
            freq: n,
            duration: isLast ? 0.55 : 0.16,
            delay: idx * 0.11,
            type: "triangle",
            gain: isLast ? 0.15 : 0.11,
            cutoff: 2200
          });
          playTone({
            freq: n,
            duration: isLast ? 0.58 : 0.16,
            delay: idx * 0.11,
            type: "sine",
            gain: isLast ? 0.12 : 0.08,
            cutoff: 3200
          });
        });
      } else {
        playTone({ freq: 440, duration: 0.2, delay: 0, type: "sine", gain: 0.13, cutoff: 2000 });
        playTone({ freq: 329.63, duration: 0.38, delay: 0.15, type: "sine", gain: 0.13, cutoff: 1800 });
      }
    }
  };
}

function initQuiz(DATA) {
  const container = document.getElementById("quiz-container");
  if (!container) return;

  const questions = DATA.quiz;
  const sfx = createQuizAudioEngine();
  let currentIdx = 0;
  let score = 0;
  let answered = false;

  const optionLetters = ["А", "Б", "В", "Г"];

  function renderSoundToggleHtml() {
    const on = sfx.isEnabled();
    return `
      <button type="button" class="quiz-sound-btn${on ? "" : " is-muted"}" id="quiz-sound-toggle" aria-pressed="${on}" title="Включить или выключить звуковые эффекты квиза">
        <i data-lucide="${on ? "volume-2" : "volume-x"}"></i>
        <span>ЗВУК: ${on ? "ВКЛ" : "ВЫКЛ"}</span>
      </button>
    `;
  }

  function bindSoundToggle() {
    const btn = document.getElementById("quiz-sound-toggle");
    if (!btn) return;
    btn.addEventListener("click", () => {
      const enabled = sfx.toggle();
      btn.classList.toggle("is-muted", !enabled);
      btn.setAttribute("aria-pressed", String(enabled));
      btn.innerHTML = `
        <i data-lucide="${enabled ? "volume-2" : "volume-x"}"></i>
        <span>ЗВУК: ${enabled ? "ВКЛ" : "ВЫКЛ"}</span>
      `;
      refreshIcons();
      if (enabled) sfx.playClick();
    });
  }

  function getRank(points, total) {
    if (points === total) {
      return {
        rank: "Командующий фронтом",
        desc: "Блестящий результат! Вы досконально знаете хронологию, рубежи обороны и ключевые сражения Битвы за Москву."
      };
    }
    if (points >= Math.ceil(total * 0.6)) {
      return {
        rank: "Командир стрелковой дивизии",
        desc: "Уверенное владение материалом! Вы отлично ориентируетесь в событиях зимы 1941–1942 годов на подступах к столице."
      };
    }
    return {
      rank: "Боец народного ополчения",
      desc: "Хорошее начало! Изучите тактическую карту и архивные сводки портала, чтобы улучшить свой результат."
    };
  }

  function renderQuestion() {
    answered = false;
    const q = questions[currentIdx];
    const progressPct = ((currentIdx) / questions.length) * 100;

    container.innerHTML = `
      <div class="quiz-progress-row">
        <span>ВОПРОС ${currentIdx + 1} ИЗ ${questions.length}</span>
        <div class="quiz-meta-right">
          <span id="quiz-score-counter">ВЕРНЫХ ОТВЕТОВ: ${score}</span>
          ${renderSoundToggleHtml()}
        </div>
      </div>
      <div class="quiz-progress-bar">
        <div class="quiz-progress-fill" style="width: ${progressPct}%"></div>
      </div>
      <h3 class="quiz-question">${q.question}</h3>
      <div class="quiz-options">
        ${q.options
          .map(
            (opt, idx) => `
            <button type="button" class="quiz-option" data-opt-idx="${idx}">
              <span class="quiz-option-key">${optionLetters[idx]}</span>
              <span>${opt}</span>
            </button>`
          )
          .join("")}
      </div>
      <div id="quiz-feedback-slot"></div>
      <div class="quiz-actions" id="quiz-actions-slot"></div>
    `;

    refreshIcons();
    bindSoundToggle();

    const optionButtons = container.querySelectorAll(".quiz-option");
    optionButtons.forEach((btn) => {
      btn.addEventListener("click", () => {
        if (answered) return;
        answered = true;

        const chosen = Number(btn.dataset.optIdx);
        const isCorrect = chosen === q.correctIndex;
        if (isCorrect) {
          score += 1;
          const scoreCounter = document.getElementById("quiz-score-counter");
          if (scoreCounter) scoreCounter.textContent = `ВЕРНЫХ ОТВЕТОВ: ${score}`;
          sfx.playCorrect();
        } else {
          sfx.playWrong();
        }

        optionButtons.forEach((b, i) => {
          b.disabled = true;
          if (i === q.correctIndex) b.classList.add("is-correct");
          if (i === chosen && !isCorrect) b.classList.add("is-wrong");
        });

        const feedbackSlot = document.getElementById("quiz-feedback-slot");
        feedbackSlot.innerHTML = `
          <div class="quiz-feedback">
            <strong>${isCorrect ? "Верно." : "Историческая справка:"}</strong> ${q.explanation}
          </div>
        `;

        const actionsSlot = document.getElementById("quiz-actions-slot");
        const isLast = currentIdx === questions.length - 1;
        actionsSlot.innerHTML = `
          <button type="button" class="btn-primary" id="quiz-next-btn">
            <span>${isLast ? "Показать итог и звание" : "Следующий вопрос"}</span>
          </button>
        `;

        document.getElementById("quiz-next-btn").addEventListener("click", () => {
          currentIdx += 1;
          if (currentIdx < questions.length) {
            renderQuestion();
          } else {
            renderResult();
          }
        });
      });
    });
  }

  function renderResult() {
    const result = getRank(score, questions.length);
    sfx.playComplete(score >= Math.ceil(questions.length * 0.6));

    container.innerHTML = `
      <div class="quiz-progress-row">
        <span>ИСПЫТАНИЕ ЗАВЕРШЕНО</span>
        <div class="quiz-meta-right">
          ${renderSoundToggleHtml()}
        </div>
      </div>
      <div class="quiz-progress-bar">
        <div class="quiz-progress-fill" style="width: 100%"></div>
      </div>
      <div class="quiz-result">
        <span class="quiz-rank-badge">ПРИСВОЕНО ЗВАНИЕ: ${result.rank}</span>
        <h3 class="quiz-result-title">Результат: ${score} из ${questions.length}</h3>
        <p class="quiz-result-desc">${result.desc}</p>
        <button type="button" class="btn-primary" id="quiz-restart-btn">
          <span>Пройти заново</span>
        </button>
      </div>
    `;

    refreshIcons();
    bindSoundToggle();

    document.getElementById("quiz-restart-btn").addEventListener("click", () => {
      sfx.playClick();
      currentIdx = 0;
      score = 0;
      renderQuestion();
    });
  }

  renderQuestion();
}

/* ==========================================================================
   10. Плавающий ретро-виджет «Радиоприемник 6Н-1 • 1941» (records/ + Web Audio SFX)
   ========================================================================== */
function initRadioWidget(DATA) {
  const widget = document.getElementById("radio-widget");
  const collapseBtn = document.getElementById("radio-collapse-btn");
  const playBtn = document.getElementById("radio-play-btn");
  const miniPlayBtn = document.getElementById("radio-mini-play-btn");
  const volumeInput = document.getElementById("radio-volume");
  const staticToggleBtn = document.getElementById("radio-static-toggle");
  const seekInput = document.getElementById("radio-seek");
  const timeDisplayEl = document.getElementById("radio-time-display");
  const statusEl = document.getElementById("radio-status");
  const headerFreqEl = document.getElementById("radio-mode-label");
  const dialFreqEl = document.getElementById("radio-freq-readout");
  const stationTitleEl = document.getElementById("radio-station-title");
  const stationSubEl = document.getElementById("radio-station-sub");
  const eyeLabelEl = document.getElementById("radio-eye-label");
  const needleEl = document.getElementById("radio-dial-needle");
  const scaleTrackEl = document.getElementById("radio-scale-track");
  const scalePipsEl = document.getElementById("radio-scale-pips");
  const presetsEl = document.getElementById("radio-presets");
  const tunerKnobEl = document.getElementById("radio-tuner-knob");
  const tuneDownBtn = document.getElementById("radio-tune-down");
  const tuneUpBtn = document.getElementById("radio-tune-up");

  const stations = (DATA && DATA.radioStations) || [];
  if (!widget || !playBtn || !stations.length) return;

  const MIN_FREQ = 150;
  const MAX_FREQ = 560;
  const LOCK_WINDOW_KHZ = 14;

  const audioEl = document.getElementById("radio-audio") || new Audio();
  audioEl.loop = false;
  audioEl.volume = Number(volumeInput ? volumeInput.value : 0.7);

  let currentFreq = stations[stations.length - 1].freq; // старт на 535 кГц (Ю. Левитан, 13.12.1941)
  let lockedStationId = stations[stations.length - 1].id;
  let loadedSrc = "";
  let isPlaying = false;
  let staticEnabled = true;
  let isSeeking = false;
  let glideRafId = null;

  // Web Audio API: щелчки тумблера, свист гетеродина при настройке и шум лампового эфира
  let audioCtx = null;
  let sfxMaster = null;
  let hissGainNode = null;
  let hissSource = null;
  let lastSweepAt = 0;

  function ensureAudioCtx() {
    if (!audioCtx) {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (!Ctx) return null;
      audioCtx = new Ctx();
      sfxMaster = audioCtx.createGain();
      sfxMaster.gain.value = Number(volumeInput ? volumeInput.value : 0.7);
      sfxMaster.connect(audioCtx.destination);
    }
    if (audioCtx.state === "suspended") {
      audioCtx.resume().catch(() => {});
    }
    return audioCtx;
  }

  function createNoiseBuffer(ctx, seconds = 2) {
    const bufferSize = Math.floor(ctx.sampleRate * seconds);
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    let lastOut = 0;
    for (let i = 0; i < bufferSize; i++) {
      const white = Math.random() * 2 - 1;
      lastOut = (lastOut + 0.055 * white) / 1.055;
      const crackle = Math.random() > 0.9986 ? (Math.random() * 0.42 - 0.21) : 0;
      data[i] = lastOut * 0.85 + crackle;
    }
    return buffer;
  }

  function ensureTubeHiss() {
    const ctx = ensureAudioCtx();
    if (!ctx || hissSource) return;

    const src = ctx.createBufferSource();
    src.buffer = createNoiseBuffer(ctx, 2.5);
    src.loop = true;

    const bandpass = ctx.createBiquadFilter();
    bandpass.type = "bandpass";
    bandpass.frequency.value = 1150;
    bandpass.Q.value = 0.85;

    const gain = ctx.createGain();
    gain.gain.value = 0;

    src.connect(bandpass);
    bandpass.connect(gain);
    gain.connect(sfxMaster);
    src.start();

    hissSource = src;
    hissGainNode = gain;
  }

  function updateTubeHissLevel(locked) {
    if (!hissGainNode || !audioCtx) return;
    let target = 0;
    if (isPlaying) {
      if (!locked) {
        target = 0.22; // плотный эфирный шум между станциями
      } else if (staticEnabled) {
        target = 0.042; // мягкий ламповый фон поверх архивной речи
      }
    }
    hissGainNode.gain.setTargetAtTime(target, audioCtx.currentTime, 0.05);
  }

  function playMechanicalSwitch(heavy = false) {
    const ctx = ensureAudioCtx();
    if (!ctx) return;
    const now = ctx.currentTime;

    // Короткий удар бакелитового тумблера
    const osc = ctx.createOscillator();
    const env = ctx.createGain();
    osc.type = "triangle";
    osc.frequency.setValueAtTime(heavy ? 185 : 320, now);
    osc.frequency.exponentialRampToValueAtTime(48, now + (heavy ? 0.055 : 0.032));

    env.gain.setValueAtTime(0.001, now);
    env.gain.linearRampToValueAtTime(heavy ? 0.26 : 0.14, now + 0.003);
    env.gain.exponentialRampToValueAtTime(0.001, now + (heavy ? 0.06 : 0.035));

    osc.connect(env);
    env.connect(sfxMaster);
    osc.start(now);
    osc.stop(now + 0.07);

    // Короткий сухой щелчок контактов
    const clickBuf = createNoiseBuffer(ctx, 0.03);
    const clickSrc = ctx.createBufferSource();
    clickSrc.buffer = clickBuf;
    const hp = ctx.createBiquadFilter();
    hp.type = "highpass";
    hp.frequency.value = 1600;
    const clickEnv = ctx.createGain();
    clickEnv.gain.setValueAtTime(heavy ? 0.16 : 0.09, now);
    clickEnv.gain.exponentialRampToValueAtTime(0.001, now + 0.024);

    clickSrc.connect(hp);
    hp.connect(clickEnv);
    clickEnv.connect(sfxMaster);
    clickSrc.start(now);
  }

  function playTuningSweep(freqDelta, lockedNow) {
    const nowMs = performance.now();
    if (nowMs - lastSweepAt < 55) return;
    lastSweepAt = nowMs;

    const ctx = ensureAudioCtx();
    if (!ctx) return;
    const now = ctx.currentTime;

    // Короткий шорох перестройки диапазона + тон гетеродина
    const hiss = ctx.createBufferSource();
    hiss.buffer = createNoiseBuffer(ctx, 0.09);
    const bp = ctx.createBiquadFilter();
    bp.type = "bandpass";
    bp.frequency.value = 1350 + Math.min(900, Math.abs(freqDelta) * 45);
    bp.Q.value = 1.8;

    const hEnv = ctx.createGain();
    hEnv.gain.setValueAtTime(0.001, now);
    hEnv.gain.linearRampToValueAtTime(lockedNow ? 0.05 : 0.12, now + 0.01);
    hEnv.gain.exponentialRampToValueAtTime(0.001, now + 0.085);

    hiss.connect(bp);
    bp.connect(hEnv);
    hEnv.connect(sfxMaster);
    hiss.start(now);

    if (!lockedNow) {
      const whistle = ctx.createOscillator();
      const wEnv = ctx.createGain();
      const startPitch = 480 + ((currentFreq - MIN_FREQ) / (MAX_FREQ - MIN_FREQ)) * 720;
      whistle.type = "sine";
      whistle.frequency.setValueAtTime(startPitch, now);
      whistle.frequency.exponentialRampToValueAtTime(
        Math.max(220, startPitch + freqDelta * 12),
        now + 0.08
      );
      wEnv.gain.setValueAtTime(0.001, now);
      wEnv.gain.linearRampToValueAtTime(0.032, now + 0.012);
      wEnv.gain.exponentialRampToValueAtTime(0.001, now + 0.085);

      whistle.connect(wEnv);
      wEnv.connect(sfxMaster);
      whistle.start(now);
      whistle.stop(now + 0.09);
    }
  }

  function formatTime(sec) {
    if (!Number.isFinite(sec) || sec < 0) return "00:00";
    const total = Math.floor(sec);
    const mins = Math.floor(total / 60);
    const secs = total % 60;
    return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
  }

  function freqToPercent(freq) {
    return Math.max(0, Math.min(100, ((freq - MIN_FREQ) / (MAX_FREQ - MIN_FREQ)) * 100));
  }

  function getBandName(freq) {
    return freq < 250 ? "ДВ" : "СВ";
  }

  function findLockedStation(freq) {
    let best = null;
    let bestDiff = Infinity;
    for (const s of stations) {
      const diff = Math.abs(freq - s.freq);
      if (diff <= LOCK_WINDOW_KHZ && diff < bestDiff) {
        best = s;
        bestDiff = diff;
      }
    }
    return best;
  }

  function updatePlayUI(playing) {
    isPlaying = playing;
    widget.classList.toggle("is-playing", playing);
    const iconHtml = playing
      ? '<i data-lucide="pause"></i>'
      : '<i data-lucide="play"></i>';
    playBtn.innerHTML = iconHtml;
    if (miniPlayBtn) miniPlayBtn.innerHTML = iconHtml;
    refreshIcons();
  }

  function renderScaleAndPresets() {
    if (scalePipsEl) {
      scalePipsEl.innerHTML = stations
        .map(
          (s) => `
          <button
            type="button"
            class="radio-scale-pip"
            data-station-id="${s.id}"
            style="left: ${freqToPercent(s.freq).toFixed(2)}%"
            title="${s.freq} кГц — ${s.title}"
          >
            <span>${s.freq}</span>
            <span class="radio-scale-pip-dot"></span>
          </button>`
        )
        .join("");

      scalePipsEl.querySelectorAll(".radio-scale-pip").forEach((pip) => {
        pip.addEventListener("click", (e) => {
          e.stopPropagation();
          const target = stations.find((s) => s.id === pip.dataset.stationId);
          if (target) glideToFrequency(target.freq);
        });
      });
    }

    if (presetsEl) {
      presetsEl.innerHTML = stations
        .map(
          (s) => `
          <button
            type="button"
            class="radio-preset-btn"
            data-station-id="${s.id}"
            title="${s.title} (${s.subtitle})"
          >
            <span class="radio-preset-freq">${s.freq}</span>
            <span class="radio-preset-name">${s.shortDate} • ${s.title}</span>
          </button>`
        )
        .join("");

      presetsEl.querySelectorAll(".radio-preset-btn").forEach((btn) => {
        btn.addEventListener("click", () => {
          const target = stations.find((s) => s.id === btn.dataset.stationId);
          if (target) glideToFrequency(target.freq);
        });
      });
    }
  }

  function applyFrequency(nextFreq, withSweepSfx = false) {
    const clamped = Math.round(Math.max(MIN_FREQ, Math.min(MAX_FREQ, nextFreq)));
    const delta = clamped - currentFreq;
    currentFreq = clamped;

    const pct = freqToPercent(currentFreq);
    const band = getBandName(currentFreq);
    const station = findLockedStation(currentFreq);

    if (needleEl) needleEl.style.left = `${pct.toFixed(2)}%`;
    if (tunerKnobEl) {
      const deg = (currentFreq - MIN_FREQ) * 2.1;
      tunerKnobEl.style.setProperty("--knob-deg", `${deg.toFixed(1)}deg`);
      tunerKnobEl.setAttribute("aria-valuenow", String(currentFreq));
    }
    if (dialFreqEl) dialFreqEl.textContent = `${currentFreq} кГц • ${band}`;

    widget.classList.toggle("is-locked", Boolean(station));
    if (eyeLabelEl) eyeLabelEl.textContent = station ? "ПРИЁМ" : "ПОИСК";

    if (withSweepSfx && delta !== 0) {
      playTuningSweep(delta, Boolean(station));
    }

    if (scalePipsEl) {
      scalePipsEl.querySelectorAll(".radio-scale-pip").forEach((pip) => {
        pip.classList.toggle("is-active", Boolean(station && pip.dataset.stationId === station.id));
      });
    }
    if (presetsEl) {
      presetsEl.querySelectorAll(".radio-preset-btn").forEach((btn) => {
        btn.classList.toggle("is-active", Boolean(station && btn.dataset.stationId === station.id));
      });
    }

    if (station) {
      const isNewStation = lockedStationId !== station.id || loadedSrc !== station.src;
      lockedStationId = station.id;

      if (headerFreqEl) headerFreqEl.textContent = `${band} ${currentFreq} кГц • ${station.shortDate}`;
      if (stationTitleEl) stationTitleEl.textContent = station.title;
      if (stationSubEl) stationSubEl.textContent = station.subtitle;

      if (isNewStation) {
        loadedSrc = station.src;
        audioEl.src = station.src;
        audioEl.currentTime = 0;
        if (seekInput) seekInput.value = "0";
        if (timeDisplayEl) timeDisplayEl.textContent = "00:00 / 00:00";

        if (withSweepSfx) playMechanicalSwitch(false);
        if (isPlaying) {
          audioEl.play().catch(() => {});
          if (statusEl) statusEl.textContent = `ЭФИР ${currentFreq} кГц • ${station.title.toUpperCase()}`;
        } else if (statusEl) {
          statusEl.textContent = `ВОЛНА ${currentFreq} кГц • НАЖМИТЕ PLAY`;
        }
      } else if (!isPlaying && statusEl) {
        statusEl.textContent = `ВОЛНА ${currentFreq} кГц • НАЖМИТЕ PLAY`;
      }
      updateTubeHissLevel(true);
    } else {
      if (lockedStationId !== null) {
        lockedStationId = null;
        audioEl.pause();
      }
      if (headerFreqEl) headerFreqEl.textContent = `${band} ${currentFreq} кГц • МЕЖДУ ВОЛНАМИ`;
      if (stationTitleEl) stationTitleEl.textContent = "Свободный эфир (межстанционный шум)";
      if (stationSubEl) stationSubEl.textContent = "Крутите ручку настройки до совпадения с меткой на шкале";
      if (statusEl) {
        statusEl.textContent = isPlaying
          ? `ПОИСК СИГНАЛА • ${currentFreq} кГц (ШУМ ЭФИРА)`
          : `ЧАСТОТА ${currentFreq} кГц • НЕТ НЕСУЩЕЙ`;
      }
      updateTubeHissLevel(false);
    }
  }

  function glideToFrequency(targetFreq) {
    if (glideRafId) cancelAnimationFrame(glideRafId);
    const startFreq = currentFreq;
    const diff = targetFreq - startFreq;
    if (Math.abs(diff) < 1) {
      applyFrequency(targetFreq, true);
      return;
    }
    const duration = Math.min(420, Math.max(180, Math.abs(diff) * 1.4));
    const startTime = performance.now();

    function step(now) {
      const progress = Math.min(1, (now - startTime) / duration);
      const eased = 1 - Math.pow(1 - progress, 3);
      applyFrequency(startFreq + diff * eased, true);
      if (progress < 1) {
        glideRafId = requestAnimationFrame(step);
      } else {
        glideRafId = null;
        applyFrequency(targetFreq, false);
      }
    }

    glideRafId = requestAnimationFrame(step);
  }

  function snapIfCloseToStation() {
    const station = findLockedStation(currentFreq);
    if (station && Math.abs(currentFreq - station.freq) > 0) {
      glideToFrequency(station.freq);
    }
  }

  function startPlayback() {
    ensureAudioCtx();
    ensureTubeHiss();
    playMechanicalSwitch(true);

    const station = findLockedStation(currentFreq);
    updatePlayUI(true);

    if (station) {
      if (loadedSrc !== station.src) {
        loadedSrc = station.src;
        audioEl.src = station.src;
      }
      audioEl
        .play()
        .then(() => {
          if (statusEl) statusEl.textContent = `ЭФИР ${currentFreq} кГц • ${station.title.toUpperCase()}`;
        })
        .catch(() => {
          if (statusEl) statusEl.textContent = `ЛАМПОВЫЙ ФОН • ${station.title.toUpperCase()}`;
        });
      updateTubeHissLevel(true);
    } else {
      if (statusEl) statusEl.textContent = `ПОИСК СИГНАЛА • ${currentFreq} кГц (ШУМ ЭФИРА)`;
      updateTubeHissLevel(false);
    }
  }

  function stopPlayback() {
    playMechanicalSwitch(true);
    audioEl.pause();
    updatePlayUI(false);
    updateTubeHissLevel(Boolean(findLockedStation(currentFreq)));
    if (statusEl) statusEl.textContent = `ПРИЕМНИК ВЫКЛЮЧЕН • ${currentFreq} кГц`;
  }

  const togglePlayback = () => {
    if (isPlaying) {
      stopPlayback();
    } else {
      startPlayback();
    }
  };

  playBtn.addEventListener("click", togglePlayback);
  if (miniPlayBtn) miniPlayBtn.addEventListener("click", togglePlayback);

  // Крутилка частоты (перетаскивание мышью/пальцем, колесо мыши и клавиатура)
  if (tunerKnobEl) {
    let dragging = false;
    let lastX = 0;
    let lastY = 0;
    let dragFreq = currentFreq;

    tunerKnobEl.addEventListener("pointerdown", (e) => {
      if (glideRafId) cancelAnimationFrame(glideRafId);
      dragging = true;
      lastX = e.clientX;
      lastY = e.clientY;
      dragFreq = currentFreq;
      ensureAudioCtx();
      if (isPlaying) ensureTubeHiss();
      tunerKnobEl.setPointerCapture(e.pointerId);
    });

    tunerKnobEl.addEventListener("pointermove", (e) => {
      if (!dragging) return;
      const dx = e.clientX - lastX;
      const dy = lastY - e.clientY;
      lastX = e.clientX;
      lastY = e.clientY;
      dragFreq = Math.max(MIN_FREQ, Math.min(MAX_FREQ, dragFreq + (dx + dy) * 0.85));
      applyFrequency(dragFreq, true);
    });

    const endDrag = () => {
      if (!dragging) return;
      dragging = false;
      snapIfCloseToStation();
    };
    tunerKnobEl.addEventListener("pointerup", endDrag);
    tunerKnobEl.addEventListener("pointercancel", endDrag);

    tunerKnobEl.addEventListener(
      "wheel",
      (e) => {
        e.preventDefault();
        ensureAudioCtx();
        const step = e.deltaY < 0 ? 7 : -7;
        applyFrequency(currentFreq + step, true);
      },
      { passive: false }
    );

    tunerKnobEl.addEventListener("keydown", (e) => {
      if (e.key === "ArrowRight" || e.key === "ArrowUp") {
        e.preventDefault();
        applyFrequency(currentFreq + 8, true);
      } else if (e.key === "ArrowLeft" || e.key === "ArrowDown") {
        e.preventDefault();
        applyFrequency(currentFreq - 8, true);
      }
    });
  }

  // Клик/перетаскивание прямо по подсвеченной шкале частот
  if (scaleTrackEl) {
    scaleTrackEl.addEventListener("click", (e) => {
      const rect = scaleTrackEl.getBoundingClientRect();
      const ratio = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
      const freq = MIN_FREQ + ratio * (MAX_FREQ - MIN_FREQ);
      glideToFrequency(freq);
    });
  }

  if (tuneDownBtn) {
    tuneDownBtn.addEventListener("click", () => {
      ensureAudioCtx();
      applyFrequency(currentFreq - 10, true);
    });
  }
  if (tuneUpBtn) {
    tuneUpBtn.addEventListener("click", () => {
      ensureAudioCtx();
      applyFrequency(currentFreq + 10, true);
    });
  }

  // Прогресс записи и перемотка
  audioEl.addEventListener("loadedmetadata", () => {
    if (timeDisplayEl) {
      timeDisplayEl.textContent = `${formatTime(audioEl.currentTime)} / ${formatTime(audioEl.duration)}`;
    }
  });

  audioEl.addEventListener("timeupdate", () => {
    if (isSeeking || !Number.isFinite(audioEl.duration) || audioEl.duration <= 0) return;
    if (seekInput) {
      seekInput.value = String(Math.round((audioEl.currentTime / audioEl.duration) * 1000));
    }
    if (timeDisplayEl) {
      timeDisplayEl.textContent = `${formatTime(audioEl.currentTime)} / ${formatTime(audioEl.duration)}`;
    }
  });

  audioEl.addEventListener("ended", () => {
    const idx = stations.findIndex((s) => s.id === lockedStationId);
    const nextStation = stations[(idx + 1) % stations.length];
    if (nextStation) {
      glideToFrequency(nextStation.freq);
    }
  });

  if (seekInput) {
    seekInput.addEventListener("input", () => {
      isSeeking = true;
      if (Number.isFinite(audioEl.duration) && audioEl.duration > 0 && timeDisplayEl) {
        const previewSec = (Number(seekInput.value) / 1000) * audioEl.duration;
        timeDisplayEl.textContent = `${formatTime(previewSec)} / ${formatTime(audioEl.duration)}`;
      }
    });
    seekInput.addEventListener("change", () => {
      if (Number.isFinite(audioEl.duration) && audioEl.duration > 0) {
        audioEl.currentTime = (Number(seekInput.value) / 1000) * audioEl.duration;
      }
      isSeeking = false;
    });
  }

  if (volumeInput) {
    volumeInput.addEventListener("input", () => {
      const vol = Number(volumeInput.value);
      audioEl.volume = vol;
      if (sfxMaster && audioCtx) {
        sfxMaster.gain.setTargetAtTime(vol, audioCtx.currentTime, 0.03);
      }
    });
  }

  if (staticToggleBtn) {
    staticToggleBtn.addEventListener("click", () => {
      staticEnabled = !staticEnabled;
      staticToggleBtn.classList.toggle("is-on", staticEnabled);
      staticToggleBtn.setAttribute("aria-pressed", String(staticEnabled));
      playMechanicalSwitch(false);
      updateTubeHissLevel(Boolean(findLockedStation(currentFreq)));
    });
  }

  if (collapseBtn) {
    collapseBtn.addEventListener("click", () => {
      const collapsed = widget.classList.toggle("is-collapsed");
      collapseBtn.setAttribute("aria-expanded", String(!collapsed));
      playMechanicalSwitch(true);
    });
  }

  renderScaleAndPresets();
  applyFrequency(currentFreq, false);
}
