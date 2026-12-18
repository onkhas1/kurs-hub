(() => {
  "use strict";

  const dict = window.KURS_I18N || {};
  const params = new URLSearchParams(window.location.search);
  let currentLang = params.get("lang") === "zh" ? "zh" : "ru";

  let routeMode = "full";
  let activeStage = 0;
  let activeZone = -1;
  let followCar = false;
  let motionPaused = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  let progress = 0;
  let lastTs = 0;

  const header = document.getElementById("siteHeader");
  const routeSvg = document.getElementById("routeSvg");
  const motionPath = document.getElementById("motionPath");
  const carMarker = document.getElementById("carMarker");
  const progressFill = document.getElementById("progressFill");
  const progressStatus = document.getElementById("progressStatus");
  const segEls = [0, 1, 2, 3].map((i) => document.getElementById(`seg${i}`));
  const stageTabs = Array.from(document.querySelectorAll(".stage-item"));
  const modeFullBtn = document.getElementById("modeFullBtn");
  const modeHubBtn = document.getElementById("modeHubBtn");
  const replayBtn = document.getElementById("replayBtn");
  const cameraBtn = document.getElementById("cameraBtn");
  const motionToggleBtn = document.getElementById("motionToggleBtn");

  const blueprintSvg = document.getElementById("blueprintSvg");
  const bpZones = Array.from(document.querySelectorAll(".bp-zone"));
  const zoneTabs = Array.from(document.querySelectorAll(".zone-tab"));

  const TOTAL_LEN = motionPath ? motionPath.getTotalLength() : 0;
  const SEG_BOUNDS = [0, 0.34, 0.45, 0.78, 1.0];

  // Smooth SVG viewBox animation for blueprint
  let currentVb = [0, 0, 1000, 620];
  let vbAnimId = null;

  function animateBlueprintViewBox(targetVb) {
    if (!blueprintSvg) return;
    if (motionPaused) {
      currentVb = targetVb.slice();
      blueprintSvg.setAttribute("viewBox", currentVb.join(" "));
      return;
    }
    if (vbAnimId) cancelAnimationFrame(vbAnimId);
    const startVb = currentVb.slice();
    const startTime = performance.now();
    const dur = 420;

    function step(now) {
      const t = Math.min(1, (now - startTime) / dur);
      const ease = 1 - Math.pow(1 - t, 3);
      currentVb = startVb.map((v, i) => v + (targetVb[i] - v) * ease);
      blueprintSvg.setAttribute("viewBox", currentVb.map((n) => n.toFixed(1)).join(" "));
      if (t < 1) vbAnimId = requestAnimationFrame(step);
    }
    vbAnimId = requestAnimationFrame(step);
  }

  function getByPath(obj, path) {
    return path.split(".").reduce((acc, k) => (acc && acc[k] !== undefined ? acc[k] : null), obj);
  }

  function applyTranslations() {
    const t = dict[currentLang] || dict.ru;
    document.documentElement.lang = currentLang === "zh" ? "zh-CN" : "ru";
    document.title = t.metaTitle;
    const metaDesc = document.querySelector('meta[name="description"]');
    if (metaDesc) metaDesc.setAttribute("content", t.metaDescription);

    document.querySelectorAll("[data-i18n]").forEach((el) => {
      const val = getByPath(t, el.getAttribute("data-i18n"));
      if (typeof val === "string") el.textContent = val;
    });

    t.hero.specs.forEach((sp, idx) => {
      const v = document.querySelector(`[data-spec-val="${idx}"]`);
      const l = document.querySelector(`[data-spec-label="${idx}"]`);
      if (v) v.textContent = sp.value;
      if (l) l.textContent = sp.label;
    });

    document.querySelectorAll("[data-map-label]").forEach((el) => {
      const key = el.getAttribute("data-map-label");
      if (t.route.mapLabels[key]) el.textContent = t.route.mapLabels[key];
    });

    document.querySelectorAll("[data-bp-label]").forEach((el) => {
      const key = el.getAttribute("data-bp-label");
      if (t.campus.bpLabels && t.campus.bpLabels[key]) {
        el.textContent = t.campus.bpLabels[key];
      }
    });

    t.route.stages.forEach((st, idx) => {
      const shortEl = document.querySelector(`[data-stage-short="${idx}"]`);
      const durEl = document.querySelector(`[data-stage-dur="${idx}"]`);
      if (shortEl) shortEl.textContent = st.short;
      if (durEl) durEl.textContent = st.duration;
    });

    t.campus.zones.forEach((z, idx) => {
      const el = document.querySelector(`[data-zone-title="${idx}"]`);
      if (el) el.textContent = z.title;
    });

    t.model.sides.forEach((s, idx) => {
      const tag = document.querySelector(`[data-side-tag="${idx}"]`);
      const title = document.querySelector(`[data-side-title="${idx}"]`);
      const text = document.querySelector(`[data-side-text="${idx}"]`);
      if (tag) tag.textContent = s.tag;
      if (title) title.textContent = s.title;
      if (text) text.textContent = s.text;
    });

    t.model.steps.forEach((s, idx) => {
      const title = document.querySelector(`[data-step-title="${idx}"]`);
      const text = document.querySelector(`[data-step-text="${idx}"]`);
      if (title) title.textContent = s.title;
      if (text) text.textContent = s.text;
    });

    t.model.conditions.forEach((c, idx) => {
      const title = document.querySelector(`[data-cond-title="${idx}"]`);
      const text = document.querySelector(`[data-cond-text="${idx}"]`);
      if (title) title.textContent = c.title;
      if (text) text.textContent = c.text;
    });

    t.contacts.cards.forEach((c, idx) => {
      const set = (attr, val) => {
        const node = document.querySelector(`[${attr}="${idx}"]`);
        if (node) node.textContent = val;
      };
      set("data-contact-name", c.name);
      set("data-contact-org", c.org);
      set("data-contact-pl", c.phoneLabel);
      set("data-contact-phone", c.phone);
      set("data-contact-wl", c.waLabel);
      set("data-contact-wa", c.wa);
      set("data-contact-tl", c.tgLabel);
      set("data-contact-tg", c.tg);
    });

    const condBtn = document.getElementById("condBtn");
    if (condBtn) {
      const expanded = condBtn.getAttribute("aria-expanded") === "true";
      condBtn.querySelector("span").textContent = expanded ? t.model.conditionsToggleOpen : t.model.conditionsToggle;
    }

    cameraBtn.textContent = followCar ? t.route.wholeMap : t.route.followCar;
    motionToggleBtn.textContent = motionPaused ? t.footer.resumeMotion : t.footer.pauseMotion;

    document.querySelectorAll(".lang-btn").forEach((btn) => {
      btn.classList.toggle("is-active", btn.getAttribute("data-lang") === currentLang);
    });

    renderStageDetail();
    renderZoneDetail(false);
  }

  function renderStageDetail() {
    const t = dict[currentLang] || dict.ru;
    const st = t.route.stages[activeStage] || t.route.stages[0];
    document.getElementById("detailTag").textContent = st.timingTag;
    document.getElementById("detailTitle").textContent = st.title;
    document.getElementById("detailDesc").textContent = st.desc;
    progressStatus.textContent = st.statusText;

    stageTabs.forEach((tab, idx) => {
      const active = idx === activeStage;
      tab.classList.toggle("is-active", active);
      tab.setAttribute("aria-selected", active ? "true" : "false");
    });

    segEls.forEach((seg, idx) => {
      if (!seg) return;
      seg.classList.toggle("is-dim", routeMode === "hub" ? idx !== 3 : idx > activeStage);
    });
  }

  function renderZoneDetail(zoomToZone = true) {
    const t = dict[currentLang] || dict.ru;
    const displayIdx = activeZone >= 0 ? activeZone : 0;
    const z = t.campus.zones[displayIdx] || t.campus.zones[0];

    document.getElementById("zoneDetailTitle").textContent = z.title;
    document.getElementById("zoneDetailDesc").textContent = z.desc;
    document.getElementById("zoneMetric0").textContent = z.metrics[0];
    document.getElementById("zoneMetric1").textContent = z.metrics[1];

    zoneTabs.forEach((tab, idx) => tab.classList.toggle("is-active", idx === displayIdx));
    bpZones.forEach((g, idx) => {
      g.classList.toggle("is-active", activeZone >= 0 && idx === activeZone);
      g.classList.toggle("is-dim", activeZone >= 0 && idx !== activeZone);
    });

    if (zoomToZone && activeZone >= 0) {
      animateBlueprintViewBox(z.viewBox);
    }
  }

  function resetZoneOverview() {
    activeZone = -1;
    bpZones.forEach((g) => {
      g.classList.remove("is-active", "is-dim");
    });
    animateBlueprintViewBox([0, 0, 1000, 620]);
  }

  function setStage(idx, jumpCar = true) {
    activeStage = Math.max(0, Math.min(3, idx));
    if (jumpCar) {
      progress = SEG_BOUNDS[activeStage];
      updateCarPosition();
    }
    renderStageDetail();
  }

  function setRouteMode(mode) {
    routeMode = mode;
    modeFullBtn.classList.toggle("is-active", mode === "full");
    modeHubBtn.classList.toggle("is-active", mode === "hub");

    if (mode === "hub") {
      activeStage = 3;
      progress = SEG_BOUNDS[3];
      routeSvg.setAttribute("viewBox", "35 45 360 235");
    } else {
      activeStage = 0;
      progress = 0;
      if (!followCar) routeSvg.setAttribute("viewBox", "0 0 920 430");
    }
    updateCarPosition();
    renderStageDetail();
  }

  function updateCarPosition() {
    if (!motionPath || !TOTAL_LEN) return;
    const clamped = Math.max(0, Math.min(1, progress));
    const len = clamped * TOTAL_LEN;
    const pt = motionPath.getPointAtLength(len);
    const ptNext = motionPath.getPointAtLength(Math.min(TOTAL_LEN, len + 2));
    const angle = Math.atan2(ptNext.y - pt.y, ptNext.x - pt.x) * (180 / Math.PI);

    carMarker.setAttribute("transform", `translate(${pt.x.toFixed(1)}, ${pt.y.toFixed(1)}) rotate(${angle.toFixed(1)})`);
    progressFill.style.width = `${(clamped * 100).toFixed(1)}%`;

    if (followCar && routeMode === "full") {
      const vbW = 380;
      const vbH = 210;
      const vx = Math.max(0, Math.min(920 - vbW, pt.x - vbW / 2));
      const vy = Math.max(0, Math.min(430 - vbH, pt.y - vbH / 2));
      routeSvg.setAttribute("viewBox", `${vx.toFixed(1)} ${vy.toFixed(1)} ${vbW} ${vbH}`);
    }

    if (!motionPaused) {
      let nextStage = 0;
      if (clamped >= SEG_BOUNDS[3]) nextStage = 3;
      else if (clamped >= SEG_BOUNDS[2]) nextStage = 2;
      else if (clamped >= SEG_BOUNDS[1]) nextStage = 1;
      if (nextStage !== activeStage) {
        activeStage = nextStage;
        renderStageDetail();
      }
    }
  }

  function tick(ts) {
    if (!lastTs) lastTs = ts;
    const dt = Math.min(0.05, (ts - lastTs) / 1000);
    lastTs = ts;

    if (!motionPaused) {
      const minP = routeMode === "hub" ? SEG_BOUNDS[3] : 0;
      const speed = routeMode === "hub" ? 0.08 : 0.065;
      progress += dt * speed;
      if (progress >= 1) progress = minP;
      updateCarPosition();
    }
    requestAnimationFrame(tick);
  }

  // Events
  window.addEventListener("scroll", () => {
    header.classList.toggle("is-scrolled", window.scrollY > 40);
  }, { passive: true });

  document.querySelectorAll(".lang-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      const next = btn.getAttribute("data-lang");
      if (next && next !== currentLang) {
        currentLang = next;
        const url = new URL(window.location.href);
        url.searchParams.set("lang", currentLang);
        window.history.replaceState({}, "", url.toString());
        applyTranslations();
      }
    });
  });

  stageTabs.forEach((tab, idx) => {
    tab.addEventListener("click", () => {
      if (routeMode === "hub" && idx < 3) setRouteMode("full");
      setStage(idx, true);
    });
  });

  document.querySelectorAll(".map-node").forEach((node) => {
    node.style.cursor = "pointer";
    node.addEventListener("click", () => {
      const idx = Number(node.getAttribute("data-stage"));
      if (routeMode === "hub" && idx < 3) setRouteMode("full");
      setStage(idx, true);
    });
  });

  modeFullBtn.addEventListener("click", () => setRouteMode("full"));
  modeHubBtn.addEventListener("click", () => setRouteMode("hub"));

  replayBtn.addEventListener("click", () => {
    progress = routeMode === "hub" ? SEG_BOUNDS[3] : 0;
    activeStage = routeMode === "hub" ? 3 : 0;
    updateCarPosition();
    renderStageDetail();
  });

  cameraBtn.addEventListener("click", () => {
    followCar = !followCar;
    const t = dict[currentLang] || dict.ru;
    cameraBtn.textContent = followCar ? t.route.wholeMap : t.route.followCar;
    if (!followCar) {
      routeSvg.setAttribute("viewBox", routeMode === "hub" ? "35 45 360 235" : "0 0 920 430");
    } else {
      updateCarPosition();
    }
  });

  motionToggleBtn.addEventListener("click", () => {
    motionPaused = !motionPaused;
    const t = dict[currentLang] || dict.ru;
    motionToggleBtn.textContent = motionPaused ? t.footer.resumeMotion : t.footer.pauseMotion;
  });

  bpZones.forEach((g) => {
    g.addEventListener("click", () => {
      activeZone = Number(g.getAttribute("data-zone"));
      renderZoneDetail(true);
    });
  });

  zoneTabs.forEach((btn, idx) => {
    btn.addEventListener("click", () => {
      activeZone = idx;
      renderZoneDetail(true);
    });
  });

  document.getElementById("zoneOverviewBtn").addEventListener("click", resetZoneOverview);

  const condBtn = document.getElementById("condBtn");
  const condPanel = document.getElementById("condPanel");
  condBtn.addEventListener("click", () => {
    const next = condBtn.getAttribute("aria-expanded") !== "true";
    condBtn.setAttribute("aria-expanded", next ? "true" : "false");
    condPanel.hidden = !next;
    const t = dict[currentLang] || dict.ru;
    condBtn.querySelector("span").textContent = next ? t.model.conditionsToggleOpen : t.model.conditionsToggle;
  });

  // Vector Lightbox
  const lightbox = document.getElementById("lightbox");
  const lbCanvas = document.getElementById("lbCanvas");
  const lbStage = document.getElementById("lbStage");
  const lbClose = document.getElementById("lbClose");
  let scale = 1;
  let panX = 0;
  let panY = 0;
  let dragging = false;
  let dragX = 0;
  let dragY = 0;
  let opener = null;

  function applyLbTransform() {
    lbCanvas.style.transform = `translate(${panX}px, ${panY}px) scale(${scale})`;
  }

  function resetLb() {
    scale = 1;
    panX = 0;
    panY = 0;
    applyLbTransform();
  }

  function openLightbox(el) {
    opener = el || null;
    lbCanvas.replaceChildren();
    const clone = blueprintSvg.cloneNode(true);
    clone.removeAttribute("id");
    clone.setAttribute("viewBox", "0 0 1000 620");
    lbCanvas.appendChild(clone);
    resetLb();
    lightbox.hidden = false;
    lbClose.focus();
  }

  function closeLightbox() {
    lightbox.hidden = true;
    if (opener && typeof opener.focus === "function") opener.focus();
  }

  document.getElementById("openFullscreenBtn").addEventListener("click", (e) => openLightbox(e.currentTarget));
  lbClose.addEventListener("click", closeLightbox);
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && !lightbox.hidden) closeLightbox();
  });

  document.getElementById("lbZoomIn").addEventListener("click", () => {
    scale = Math.min(3, +(scale + 0.35).toFixed(2));
    applyLbTransform();
  });
  document.getElementById("lbZoomOut").addEventListener("click", () => {
    scale = Math.max(1, +(scale - 0.35).toFixed(2));
    if (scale === 1) {
      panX = 0;
      panY = 0;
    }
    applyLbTransform();
  });
  document.getElementById("lbReset").addEventListener("click", resetLb);

  lbStage.addEventListener("pointerdown", (e) => {
    dragging = true;
    dragX = e.clientX - panX;
    dragY = e.clientY - panY;
    lbStage.setPointerCapture(e.pointerId);
  });
  lbStage.addEventListener("pointermove", (e) => {
    if (!dragging) return;
    panX = e.clientX - dragX;
    panY = e.clientY - dragY;
    applyLbTransform();
  });
  lbStage.addEventListener("pointerup", () => {
    dragging = false;
  });

  applyTranslations();
  updateCarPosition();
  requestAnimationFrame(tick);
})();
