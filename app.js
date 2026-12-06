/* ==========================================================================
   MENTAL HEALTH APP — GSAP MOTION CHOREOGRAPHY & INTERACTIVE ENGINE
   ========================================================================== */

(function () {
  'use strict';

  if (!window.gsap || !window.ScrollTrigger) return;

  // Set everything up after the first frame has painted, so visitors see the page first.
  requestAnimationFrame(function () { setTimeout(main, 0); });

  function main() {
  gsap.registerPlugin(ScrollTrigger);

  // -------------------------------------------------------------------------
  // 1. HYDRATE ALL CURATED SVG ARTBOARDS WITH TIGHT AUTO-FIT VIEWBOX & GRADIENT
  // -------------------------------------------------------------------------
  function fitSvgViewBox(svgEl) {
    try {
      const bbox = svgEl.getBBox();
      if (!bbox || bbox.width === 0 || bbox.height === 0) return;

      // Build a padded, centered square viewBox around the actual vector artwork
      const maxDim = Math.max(bbox.width, bbox.height);
      const pad = maxDim * 0.16;
      const size = maxDim + pad * 2;
      const cx = bbox.x + bbox.width / 2;
      const cy = bbox.y + bbox.height / 2;
      const vx = cx - size / 2;
      const vy = cy - size / 2;

      svgEl.setAttribute('viewBox', `${vx.toFixed(2)} ${vy.toFixed(2)} ${size.toFixed(2)} ${size.toFixed(2)}`);
      svgEl.setAttribute('preserveAspectRatio', 'xMidYMid meet');
    } catch (e) {
      // Fallback if element is currently display:none (e.g. inactive tab); will refit when shown
    }
  }

  // Optical stroke sizing. Line art uses a fixed screen-pixel stroke
  // (vector-effect: non-scaling-stroke), so the same 1.5-1.65px line is ~8% of a
  // 20px icon but <1% of a 300px one: small icons clog, and thickening the stroke
  // only makes that worse. Each icon instead keeps its CSS-designed weight at
  // normal/large sizes and thins proportionally below ~85px rendered, so detail stays
  // open. It never exceeds the designed width. Sized from the layout box, so
  // animation transforms do not affect it.
  const OPTICAL_FULL_AT = 85; // px at which the designed stroke applies in full
  const OPTICAL_MIN_PX = 1; // floor keeps hairlines solid on 1x displays
  function applyOpticalStroke(svgEl) {
    const size = svgEl.clientWidth;
    if (!size) return;
    const mult = parseFloat(svgEl.getAttribute('data-stroke-mult') || '1');
    const optical = Math.min(1, 0.52 + (0.48 * size) / OPTICAL_FULL_AT);
    svgEl.querySelectorAll('.svg-stroke').forEach((node) => {
      node.style.strokeWidth = '';
      const designed = parseFloat(getComputedStyle(node).strokeWidth) || 1.65;
      node.style.strokeWidth = `${Math.max(OPTICAL_MIN_PX, designed * optical * mult).toFixed(2)}px`;
    });
  }
  const opticalObserver = 'ResizeObserver' in window
    ? new ResizeObserver((entries) => entries.forEach((e) => applyOpticalStroke(e.target)))
    : null;
  function watchOpticalStroke(svgEl) {
    applyOpticalStroke(svgEl);
    if (opticalObserver) opticalObserver.observe(svgEl);
  }

  // The lily-pad lotus (art 78) was retired as the app mark in favour of the
  // symmetric "bloom"; anything still asking for 78 (e.g. newly added markup) gets the bloom.
  const RETIRED_ART = { 78: 'bloom' };

  function hydrateSvg(svgEl) {
    let artId = svgEl.getAttribute('data-art');
    if (RETIRED_ART[artId]) {
      artId = RETIRED_ART[artId];
      svgEl.setAttribute('data-art', artId);
    }
    const gradId = svgEl.getAttribute('data-grad') || 'grad-theme';
    const rawInner = window.SVG_LIBRARY && window.SVG_LIBRARY[artId];
    if (!rawInner) return;

    svgEl.innerHTML = rawInner;
    svgEl.querySelectorAll('.svg-stroke').forEach((node) => {
      node.setAttribute('stroke', `url(#${gradId})`);
    });
    fitSvgViewBox(svgEl);
    watchOpticalStroke(svgEl);
  }

  function hydrateAllSvgs(scope = document) {
    scope.querySelectorAll('svg.art-svg[data-art]').forEach(hydrateSvg);
  }

  // Helper: prepare any SVG for GSAP stroke-dashoffset line-drawing
  function prepareStrokeDraw(svgEl) {
    const shapes = svgEl.querySelectorAll('path, line, circle, ellipse, rect, polyline, polygon');
    shapes.forEach((shape) => {
      if (typeof shape.getTotalLength === 'function') {
        const len = Math.ceil(shape.getTotalLength()) + 2;
        shape.style.strokeDasharray = `${len}`;
        shape.style.strokeDashoffset = `${len}`;
      }
    });
    return shapes;
  }

  // -------------------------------------------------------------------------
  // 2. BUILD DUAL-ROW IRIDESCENT EMOTIONAL ATLAS MARQUEE
  // -------------------------------------------------------------------------
  const atlasRow1 = [
    { art: 'bloom', word: 'Stillness', grad: 'grad-dawn' },
    { art: 97, word: 'Elevation', grad: 'grad-gold' },
    { art: 16, word: 'Rest', grad: 'grad-midnight' },
    { art: 32, word: 'Lightness', grad: 'grad-iridescent' },
    { art: 46, word: 'Hope', grad: 'grad-dawn' },
    { art: 80, word: 'Flow', grad: 'grad-sky' },
    { art: 38, word: 'Sanctuary', grad: 'grad-forest' },
    { art: 20, word: 'Wonder', grad: 'grad-midnight' },
    { art: 60, word: 'Pause', grad: 'grad-forest' },
    { art: 31, word: 'Release', grad: 'grad-sky' },
    { art: 25, word: 'Clarity', grad: 'grad-gold' },
    { art: 76, word: 'Bloom', grad: 'grad-iridescent' }
  ];

  const atlasRow2 = [
    { art: 19, word: 'Wish', grad: 'grad-midnight' },
    { art: 56, word: 'Grounded', grad: 'grad-forest' },
    { art: 1, word: 'Softness', grad: 'grad-sky' },
    { art: 99, word: 'Perspective', grad: 'grad-dusk' },
    { art: 6, word: 'Infinite', grad: 'grad-midnight' },
    { art: 29, word: 'Freedom', grad: 'grad-dawn' },
    { art: 84, word: 'Rooted', grad: 'grad-forest' },
    { art: 7, word: 'Dreaming', grad: 'grad-iridescent' },
    { art: 51, word: 'Momentum', grad: 'grad-gold' },
    { art: 35, word: 'Renewal', grad: 'grad-dawn' },
    { art: 96, word: 'Breeze', grad: 'grad-sky' },
    { art: 89, word: 'Kindness', grad: 'grad-dusk' }
  ];

  function populateMarquee(containerId, items) {
    const track = document.getElementById(containerId);
    if (!track) return;
    // Duplicate list twice for seamless GSAP infinite loop
    const combined = [...items, ...items];
    track.innerHTML = combined
      .map(
        (item) => `
        <div class="atlas-medallion">
          <svg class="art-svg" data-art="${item.art}" data-grad="${item.grad}" viewBox="0 0 256 256"></svg>
          <span class="atlas-word">${item.word}</span>
        </div>
      `
      )
      .join('');
    hydrateAllSvgs(track);
  }

  populateMarquee('marqueeRow1', atlasRow1);
  populateMarquee('marqueeRow2', atlasRow2);
  hydrateAllSvgs(document);

  // -------------------------------------------------------------------------
  // 3. MOOD / ATMOSPHERE SWITCHER (4 CURATED COLOR VARIATIONS)
  // -------------------------------------------------------------------------
  const THEMES = {
    dawn: {
      name: 'Dawn Calm',
      stops: ['#E06D7A', '#E59365', '#7D6FD8'],
      bg: '#fdf8f5'
    },
    forest: {
      name: 'Forest Stillness',
      stops: ['#257D63', '#48A784', '#C29B52'],
      bg: '#f4faf6'
    },
    dusk: {
      name: 'Golden Dusk',
      stops: ['#DE6D4D', '#CF5786', '#6D5EC4'],
      bg: '#fbf4f0'
    },
    midnight: {
      name: 'Midnight Sanctuary',
      stops: ['#5EEAD4', '#A78BFA', '#F472B6'],
      bg: '#0b0e1c'
    }
  };

  const stop1 = document.getElementById('gt-stop-1');
  const stop2 = document.getElementById('gt-stop-2');
  const stop3 = document.getElementById('gt-stop-3');
  const atmoNameLive = document.getElementById('atmoNameLive');

  function applyAtmosphere(themeKey, instant) {
    const cfg = THEMES[themeKey] || THEMES.dawn;
    document.documentElement.setAttribute('data-theme', themeKey);
    const themeMeta = document.querySelector('meta[name="theme-color"]');
    if (themeMeta) themeMeta.setAttribute('content', cfg.bg);

    // Smoothly morph SVG primary linearGradient stops with GSAP
    // (instant mode is used inside a View Transition, where the new state must be final immediately)
    [stop1, stop2, stop3].forEach((stop, i) => {
      if (!stop) return;
      if (instant) gsap.set(stop, { attr: { 'stop-color': cfg.stops[i] } });
      else gsap.to(stop, { attr: { 'stop-color': cfg.stops[i] }, duration: 0.75, ease: 'power2.out' });
    });

    if (atmoNameLive) atmoNameLive.textContent = cfg.name;

    document.querySelectorAll('.atmo-btn').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.setTheme === themeKey);
    });

    document.dispatchEvent(new CustomEvent('atmosphere:change', { detail: { theme: themeKey } }));
  }

  // Cinematic "ink bloom" theme switch: the new atmosphere expands as a circle
  // from whatever was clicked, using the View Transitions API (graceful fallback).
  let atmoSwitching = false;
  function switchAtmosphere(themeKey, originEl) {
    const html = document.documentElement;
    if (html.getAttribute('data-theme') === themeKey) return;
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (!document.startViewTransition || reduce || atmoSwitching) {
      applyAtmosphere(themeKey);
      return;
    }

    const rect = originEl ? originEl.getBoundingClientRect() : null;
    const x = rect ? rect.left + rect.width / 2 : window.innerWidth / 2;
    const y = rect ? rect.top + rect.height / 2 : 0;
    const radius = Math.hypot(Math.max(x, window.innerWidth - x), Math.max(y, window.innerHeight - y));

    atmoSwitching = true;
    html.classList.add('vt-switching');
    const vt = document.startViewTransition(() => applyAtmosphere(themeKey, true));
    vt.ready
      .then(() => {
        html.animate(
          { clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${radius}px at ${x}px ${y}px)`] },
          { duration: 1100, easing: 'cubic-bezier(0.76, 0, 0.24, 1)', pseudoElement: '::view-transition-new(root)' }
        );
      })
      .catch(() => {});
    vt.finished.finally(() => {
      html.classList.remove('vt-switching');
      atmoSwitching = false;
    });
  }

  // The chosen mood is remembered and used by every page of the site.
  const THEME_KEY = 'healment_atmosphere';
  document.querySelectorAll('.atmo-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      try { localStorage.setItem(THEME_KEY, btn.dataset.setTheme); } catch (e) { /* private mode */ }
      switchAtmosphere(btn.dataset.setTheme, btn);
    });
  });
  try {
    const savedTheme = localStorage.getItem(THEME_KEY);
    if (savedTheme && THEMES[savedTheme] && savedTheme !== 'midnight') {
      applyAtmosphere(savedTheme, true);
      // keep the hero phone's mood chips in step with the restored mood
      document.querySelectorAll('.weather-chip').forEach((chip) => {
        const match = chip.dataset.themeHint === savedTheme;
        chip.classList.toggle('active', match);
        const tag = document.getElementById('heroWeatherTag');
        if (match && tag) tag.textContent = chip.dataset.weather;
      });
    }
  } catch (e) { /* private mode */ }

  // Hero phone quick weather selector also gently harmonizes theme!
  const heroWeatherTag = document.getElementById('heroWeatherTag');
  document.querySelectorAll('.weather-chip').forEach((chip) => {
    chip.addEventListener('click', () => {
      document.querySelectorAll('.weather-chip').forEach((c) => c.classList.remove('active'));
      chip.classList.add('active');
      if (heroWeatherTag) {
        heroWeatherTag.textContent = chip.dataset.weather;
      }
      if (chip.dataset.themeHint) {
        switchAtmosphere(chip.dataset.themeHint, chip);
      }
      // Subtle lotus bloom pulse inside phone
      gsap.fromTo(
        '.phone-lotus-svg',
        { scale: 0.9, rotation: -6 },
        { scale: 1.06, rotation: 0, duration: 0.65, ease: 'elastic.out(1, 0.5)' }
      );
    });
  });

  // -------------------------------------------------------------------------
  // 4. AMBIENT AURORA ORBS & CONTINUOUS LIVING DIORAMA MOTION
  // -------------------------------------------------------------------------
  gsap.to('.aurora-orb-1', {
    x: 70,
    y: 45,
    scale: 1.12,
    duration: 14,
    repeat: -1,
    yoyo: true,
    ease: 'sine.inOut'
  });

  gsap.to('.aurora-orb-2', {
    x: -65,
    y: 55,
    scale: 1.15,
    duration: 17,
    repeat: -1,
    yoyo: true,
    ease: 'sine.inOut'
  });

  gsap.to('.aurora-orb-3', {
    x: 45,
    y: -50,
    scale: 1.08,
    duration: 19,
    repeat: -1,
    yoyo: true,
    ease: 'sine.inOut'
  });

  // Continuous living GSAP SVG motion for Hero Diorama
  gsap.to('.float-cloud-slow', {
    x: 42,
    duration: 11,
    repeat: -1,
    yoyo: true,
    ease: 'sine.inOut',
    stagger: 1.4
  });

  gsap.to('.float-cloud-med', {
    x: -44,
    duration: 9.5,
    repeat: -1,
    yoyo: true,
    ease: 'sine.inOut'
  });

  // Hot Air Balloon: graceful rise + pendulum sway
  gsap.to('.float-vertical', {
    y: -26,
    rotation: 5,
    duration: 4.8,
    repeat: -1,
    yoyo: true,
    ease: 'sine.inOut',
    transformOrigin: '50% 60%'
  });

  // Gliding birds + individual bird wing-bob
  gsap.to('.float-drift', {
    x: 34,
    y: -14,
    duration: 6.2,
    repeat: -1,
    yoyo: true,
    ease: 'sine.inOut'
  });
  gsap.to('.item-birds .svg-stroke', {
    y: -4,
    scaleY: 0.82,
    duration: 0.75,
    repeat: -1,
    yoyo: true,
    stagger: 0.18,
    ease: 'sine.inOut',
    transformOrigin: '50% 50%'
  });

  // Butterflies: organic flight + rapid gentle wing-flutter
  gsap.to('.float-flutter', {
    y: -20,
    x: 16,
    rotation: -8,
    duration: 3.2,
    repeat: -1,
    yoyo: true,
    ease: 'sine.inOut'
  });
  gsap.to('.item-butterflies .art-svg', {
    scaleX: 0.78,
    duration: 0.42,
    repeat: -1,
    yoyo: true,
    ease: 'sine.inOut',
    transformOrigin: '50% 50%'
  });

  // Twinkling Hero Stars (per-path staggered sparkle)
  gsap.to('.item-stars-1 .svg-stroke, .item-stars-2 .svg-stroke', {
    opacity: 0.25,
    scale: 0.82,
    duration: 1.6,
    repeat: -1,
    yoyo: true,
    stagger: 0.35,
    ease: 'sine.inOut',
    transformOrigin: '50% 50%'
  });

  // Sun continuous rotation + radiant pulse; Moon gentle tilt
  gsap.to('.item-sun .art-svg', {
    rotation: 360,
    duration: 42,
    repeat: -1,
    ease: 'none',
    transformOrigin: '50% 50%'
  });
  gsap.to('.item-sun', {
    scale: 1.09,
    duration: 3.2,
    repeat: -1,
    yoyo: true,
    ease: 'sine.inOut'
  });
  gsap.to('.item-moon .art-svg', {
    rotation: 10,
    scale: 1.06,
    duration: 4.5,
    repeat: -1,
    yoyo: true,
    ease: 'sine.inOut',
    transformOrigin: '50% 50%'
  });

  // Hero Phone Lotus: living petal-by-petal bloom + expanding breath aura rings
  gsap.to('.phone-lotus-svg', {
    scale: 1.1,
    y: -4,
    duration: 2.8,
    repeat: -1,
    yoyo: true,
    ease: 'sine.inOut'
  });
  gsap.to('.phone-lotus-svg .svg-stroke', {
    opacity: 0.65,
    duration: 1.8,
    repeat: -1,
    yoyo: true,
    stagger: 0.14,
    ease: 'sine.inOut'
  });
  gsap.fromTo(
    '.phone-lotus-ring.ring-outer',
    { scale: 0.92, opacity: 0.75 },
    { scale: 1.24, opacity: 0.18, duration: 2.8, repeat: -1, yoyo: true, ease: 'sine.inOut' }
  );
  gsap.fromTo(
    '.phone-lotus-ring.ring-inner',
    { scale: 0.95, opacity: 0.85 },
    { scale: 1.14, opacity: 0.35, duration: 2.8, delay: 0.3, repeat: -1, yoyo: true, ease: 'sine.inOut' }
  );

  // =========================================================================
  // CONTINUOUS LIVING GSAP SVG MICRO-WORLDS INSIDE ALL 4 BENTO CARDS
  // =========================================================================
  // Card 1: Guided Stillness — rocking rowboat, blooming lotus, gliding birds
  gsap.to('.sc-boat', {
    rotation: 4.5,
    y: -6,
    x: 6,
    duration: 3.4,
    repeat: -1,
    yoyo: true,
    ease: 'sine.inOut',
    transformOrigin: '50% 70%'
  });
  gsap.to('.sc-lotus', {
    scale: 1.09,
    y: -5,
    duration: 3.0,
    repeat: -1,
    yoyo: true,
    ease: 'sine.inOut'
  });
  gsap.to('.sc-rainbow', {
    scale: 1.06,
    opacity: 0.98,
    duration: 3.8,
    repeat: -1,
    yoyo: true,
    ease: 'sine.inOut'
  });

  // Card 2: Thought Release — rising balloons, swaying hot air balloon, drifting clouds
  gsap.to('.sc-hotair', {
    y: -18,
    rotation: -4,
    duration: 3.8,
    repeat: -1,
    yoyo: true,
    ease: 'sine.inOut',
    transformOrigin: '50% 60%'
  });
  gsap.to('.sc-balloons', {
    y: -22,
    rotation: 6,
    duration: 3.1,
    repeat: -1,
    yoyo: true,
    ease: 'sine.inOut',
    transformOrigin: '50% 80%'
  });
  gsap.to('.sc-cloud-a', {
    x: -16,
    duration: 6.5,
    repeat: -1,
    yoyo: true,
    ease: 'sine.inOut'
  });
  gsap.to('.sc-cloud-b', {
    x: 18,
    duration: 7.5,
    repeat: -1,
    yoyo: true,
    ease: 'sine.inOut'
  });

  // Card 3: Sleep Constellations — streaking shooting star, twinkling stars, orbiting Saturn
  const cometTl = gsap.timeline({ repeat: -1, repeatDelay: 1.8 });
  cometTl
    .fromTo(
      '.sc-comet',
      { x: 34, y: -26, opacity: 0, scale: 0.8 },
      { x: -32, y: 24, opacity: 1, scale: 1.08, duration: 1.35, ease: 'power2.out' }
    )
    .to('.sc-comet', { opacity: 0, duration: 0.45, ease: 'power1.in' });

  gsap.to('.sc-moon', {
    rotation: -10,
    scale: 1.07,
    duration: 4.2,
    repeat: -1,
    yoyo: true,
    ease: 'sine.inOut'
  });
  gsap.to('.sc-saturn', {
    rotation: 9,
    y: -8,
    duration: 5.0,
    repeat: -1,
    yoyo: true,
    ease: 'sine.inOut'
  });
  gsap.to('.sc-constellation .svg-stroke', {
    opacity: 0.35,
    duration: 1.5,
    repeat: -1,
    yoyo: true,
    stagger: 0.22,
    ease: 'sine.inOut'
  });

  // Card 4: Grounded Daily Rituals — fluttering butterfly, swaying pine & flower
  gsap.to('.sc-butterfly', {
    y: -14,
    x: -10,
    rotation: -8,
    duration: 2.6,
    repeat: -1,
    yoyo: true,
    ease: 'sine.inOut'
  });
  gsap.to('.sc-butterfly .svg-stroke', {
    scaleX: 0.78,
    duration: 0.4,
    repeat: -1,
    yoyo: true,
    ease: 'sine.inOut',
    transformOrigin: '50% 50%'
  });
  gsap.to('.sc-pine, .sc-flower', {
    rotation: 3.5,
    duration: 3.4,
    repeat: -1,
    yoyo: true,
    stagger: 0.6,
    ease: 'sine.inOut',
    transformOrigin: '50% 100%'
  });

  // Interactive GSAP Stroke-Redraw on Hover for Emotional Atlas Medallions
  document.querySelectorAll('.atlas-medallion').forEach((card) => {
    card.addEventListener('mouseenter', () => {
      const svg = card.querySelector('.art-svg');
      if (!svg) return;
      const shapes = prepareStrokeDraw(svg);
      gsap.to(shapes, {
        strokeDashoffset: 0,
        duration: 0.95,
        stagger: 0.03,
        ease: 'power2.out',
        overwrite: true
      });
    });
  });

  // -------------------------------------------------------------------------
  // 5. HERO ENTRANCE: SVG LINE-DRAWING + EDITORIAL STAGGER
  // -------------------------------------------------------------------------
  // The hero entrance runs in CSS (motion.css); motion.js prepares and draws the line art.
  window.MHA = window.MHA || {};

  // -------------------------------------------------------------------------
  // 6. INTERACTIVE BREATHING SANCTUARY ("BREATHE WITH THE SUN")
  // -------------------------------------------------------------------------
  let breathActive = false;
  let breathTl = null;
  let breathPattern = [4, 4, 4, 4];

  const breathBtn = document.getElementById('breathToggleBtn');
  const breathBtnLabel = document.getElementById('breathBtnLabel');
  const breathPhaseEl = document.getElementById('breathPhase');
  const breathCountEl = document.getElementById('breathCount');

  // Always-alive ambient mandala choreography (clean concentric breathing)
  const ARC_LEN = 678.58;
  const breathArc = document.getElementById('breathProgressArc');
  const phaseDots = document.querySelectorAll('.bp-dot');

  function setActivePhaseDot(idx) {
    phaseDots.forEach((dot) => {
      dot.classList.toggle('active', parseInt(dot.dataset.step, 10) === idx);
    });
  }

  gsap.to('#mandalaSunOuter', {
    rotation: 360,
    duration: 48,
    repeat: -1,
    ease: 'none'
  });

  const idleMandalaTl = gsap.timeline({ repeat: -1, yoyo: true });
  idleMandalaTl
    .to('#mandalaCoreDisc', { scale: 1.05, duration: 3.4, ease: 'sine.inOut' }, 0)
    .to('#mandalaLotus', { scale: 1.08, duration: 3.4, ease: 'sine.inOut' }, 0)
    .to('#breathGlow', { scale: 1.16, opacity: 0.34, duration: 3.4, ease: 'sine.inOut' }, 0);

  function updateCountdown(phaseLabel, seconds, stepIdx) {
    if (!breathPhaseEl || !breathCountEl) return;
    setActivePhaseDot(stepIdx);
    breathPhaseEl.textContent = phaseLabel;
    const obj = { t: seconds };
    breathCountEl.textContent = `${seconds}s remaining`;
    gsap.to(obj, {
      t: 1,
      duration: seconds,
      ease: 'none',
      onUpdate: () => {
        if (breathActive) {
          breathCountEl.textContent = `${Math.ceil(obj.t)}s remaining`;
        }
      }
    });
  }

  function startBreathing() {
    idleMandalaTl.pause();
    if (breathTl) breathTl.kill();
    breathActive = true;
    if (breathBtnLabel) breathBtnLabel.textContent = 'Pause Breathing Session';

    const [inhale, hold1, exhale, hold2] = breathPattern;

    breathTl = gsap.timeline({ repeat: -1 });

    // INHALE: Core disc, lotus, rings, aurora expand & progress arc fills smoothly
    breathTl.call(() => updateCountdown('Inhale Slowly', inhale, 0));
    breathTl.fromTo(breathArc, { strokeDashoffset: ARC_LEN }, { strokeDashoffset: 0, duration: inhale, ease: 'sine.inOut' }, '<');
    breathTl.to('#mandalaCoreDisc', { scale: 1.18, duration: inhale, ease: 'sine.inOut' }, '<');
    breathTl.to('#mandalaLotus', { scale: 1.16, duration: inhale, ease: 'sine.inOut' }, '<');
    breathTl.to('#mandalaSunOuter', { scale: 1.1, opacity: 0.52, duration: inhale, ease: 'sine.inOut' }, '<');
    breathTl.to('#breathGlow', { scale: 1.5, opacity: 0.45, duration: inhale, ease: 'sine.inOut' }, '<');
    breathTl.to('#breathRing1', { scale: 1.24, duration: inhale, ease: 'sine.inOut' }, '<');
    breathTl.to('#breathRing2', { scale: 1.14, rotation: '+=18', duration: inhale, ease: 'sine.inOut' }, '<');

    // HOLD 1
    if (hold1 > 0) {
      breathTl.call(() => updateCountdown('Hold Gently', hold1, 1));
      breathTl.to('#breathGlow', { opacity: 0.52, duration: hold1, ease: 'sine.inOut' });
    }

    // EXHALE: Everything settles softly inward & progress arc unwinds
    breathTl.call(() => updateCountdown('Exhale & Release', exhale, 2));
    breathTl.to(breathArc, { strokeDashoffset: ARC_LEN, duration: exhale, ease: 'sine.inOut' }, '<');
    breathTl.to('#mandalaCoreDisc', { scale: 0.96, duration: exhale, ease: 'sine.inOut' }, '<');
    breathTl.to('#mandalaLotus', { scale: 0.94, duration: exhale, ease: 'sine.inOut' }, '<');
    breathTl.to('#mandalaSunOuter', { scale: 0.96, opacity: 0.28, duration: exhale, ease: 'sine.inOut' }, '<');
    breathTl.to('#breathGlow', { scale: 0.94, opacity: 0.18, duration: exhale, ease: 'sine.inOut' }, '<');
    breathTl.to('#breathRing1', { scale: 0.95, duration: exhale, ease: 'sine.inOut' }, '<');
    breathTl.to('#breathRing2', { scale: 0.97, rotation: '+=12', duration: exhale, ease: 'sine.inOut' }, '<');

    // HOLD 2 (Rest)
    if (hold2 > 0) {
      breathTl.call(() => updateCountdown('Rest in Stillness', hold2, 3));
      breathTl.to('#mandalaLotus', { scale: 0.96, duration: hold2, ease: 'sine.inOut' });
    }
  }

  function stopBreathing() {
    breathActive = false;
    if (breathTl) breathTl.kill();
    setActivePhaseDot(-1);
    if (breathBtnLabel) breathBtnLabel.textContent = 'Begin Breathing Session';
    if (breathPhaseEl) breathPhaseEl.textContent = 'Ready to Breathe';
    if (breathCountEl) breathCountEl.textContent = 'Select a rhythm and press begin';

    gsap.to(breathArc, { strokeDashoffset: ARC_LEN, duration: 0.6, ease: 'power2.out' });
    gsap.to(['#mandalaCoreDisc', '#mandalaLotus', '#mandalaSunOuter', '#breathGlow', '#breathRing1', '#breathRing2'], {
      scale: 1,
      duration: 0.8,
      ease: 'power2.out',
      onComplete: () => idleMandalaTl.restart()
    });
  }

  if (breathBtn) {
    breathBtn.addEventListener('click', () => {
      if (breathActive) stopBreathing();
      else startBreathing();
    });
  }

  document.querySelectorAll('.mode-pill').forEach((pill) => {
    pill.addEventListener('click', () => {
      document.querySelectorAll('.mode-pill').forEach((p) => p.classList.remove('active'));
      pill.classList.add('active');
      breathPattern = pill.dataset.pattern.split(',').map(Number);
      if (breathActive) startBreathing();
    });
  });

  // Hero "Try a 16s Breath" button scrolls smoothly & auto-starts the session!
  const heroBreathTrigger = document.getElementById('heroBreathTrigger');
  if (heroBreathTrigger) {
    heroBreathTrigger.addEventListener('click', () => {
      const target = document.getElementById('breathe');
      if (target) {
        const begin = () => {
          if (!breathActive) startBreathing();
        };
        if (window.__lenis) {
          const stage = document.getElementById('breathStage') || target;
          window.__lenis.scrollTo(stage, {
            offset: -(window.innerHeight / 2 - stage.offsetHeight / 2),
            duration: 1.6,
            onComplete: begin
          });
        } else {
          target.scrollIntoView({ behavior: 'smooth', block: 'center' });
          setTimeout(begin, 650);
        }
      }
    });
  }

  // -------------------------------------------------------------------------
  // 7. SCROLL-TRIGGERED REVEALS & BENTO SVG STROKE-DRAWING
  // -------------------------------------------------------------------------
  // Reveals for .reveal-up / .reveal-card (incl. bento stroke-drawing) are choreographed in motion.js.
  window.MHA.prepareStrokeDraw = prepareStrokeDraw;
  window.MHA.fitSvgViewBox = fitSvgViewBox;

  // -------------------------------------------------------------------------
  // 8. 3D CONCAVE REFLECTION AMPHITHEATER (GSAP DRAGGABLE + FLOOR MIRROR)
  // -------------------------------------------------------------------------
  const arcViewport = document.getElementById('arcViewport');
  const arcRing = document.getElementById('arcRing');

  if (arcViewport && arcRing) {
    // Auto-clone each portal's live frame into a clean mirrored floor reflection
    arcRing.querySelectorAll('.portal').forEach((portal) => {
      const frame = portal.querySelector('.portal__frame');
      if (!frame) return;
      const reflection = document.createElement('div');
      reflection.className = 'portal__reflection';
      reflection.setAttribute('aria-hidden', 'true');
      const clone = frame.cloneNode(true);
      reflection.appendChild(clone);
      portal.appendChild(reflection);
    });

    const proxy = document.createElement('div');
    const MIN_ROT = -75;
    const MAX_ROT = 75;
    const DEG_PER_PX = 0.14;

    let currentRot = 0;
    let targetRot = 0;
    const portals = Array.from(arcRing.querySelectorAll('.portal'));

    function updateFocusedPortal(rotDeg) {
      let best = null;
      let bestDist = Infinity;
      portals.forEach((p) => {
        const ang = parseFloat(p.dataset.ang || '0');
        const dist = Math.abs(ang + rotDeg);
        if (dist < bestDist) {
          bestDist = dist;
          best = p;
        }
      });
      portals.forEach((p) => p.classList.toggle('is-focused', p === best));
      return best;
    }

    const rotTo = gsap.quickTo(arcRing, 'rotationY', {
      duration: 0.65,
      ease: 'power3.out',
      force3D: true,
      onUpdate() {
        currentRot = gsap.getProperty(arcRing, 'rotationY');
        updateFocusedPortal(currentRot);
      }
    });

    function clampRot(deg) {
      return Math.max(MIN_ROT, Math.min(MAX_ROT, deg));
    }

    function rotateTo(deg) {
      targetRot = clampRot(deg);
      rotTo(targetRot);
      updateFocusedPortal(targetRot);
    }

    function setupDrag() {
      gsap.registerPlugin(Draggable);
      let lastX = 0;
      let lastTime = 0;
      let velocityX = 0;
      let startRot = 0;

      Draggable.create(proxy, {
        trigger: arcViewport,
        type: 'x',
        dragClickables: true,
        allowNativeTouchScrolling: true,
        onPress() {
          gsap.killTweensOf(arcRing);
          currentRot = gsap.getProperty(arcRing, 'rotationY');
          startRot = currentRot;
          lastX = this.x;
          lastTime = performance.now();
          velocityX = 0;
        },
        onDrag() {
          const now = performance.now();
          const dt = Math.max(8, now - lastTime);
          velocityX = 0.6 * velocityX + 0.4 * ((this.x - lastX) / dt);
          lastX = this.x;
          lastTime = now;

          const nextRot = clampRot(startRot - (this.x - this.startX) * DEG_PER_PX);
          targetRot = nextRot;
          currentRot = nextRot;
          gsap.set(arcRing, { rotationY: nextRot, force3D: true });
        },
        onDragEnd() {
          const momentumDeg = -velocityX * 260 * DEG_PER_PX;
          rotateTo(currentRot + momentumDeg);
        },
        onClick(e) {
          const portal = e.target.closest('.portal');
          if (!portal) return;
          const ang = parseFloat(portal.dataset.ang || '0');
          if (Math.abs(ang + currentRot) < 5 && typeof window.__openShotLightbox === 'function') {
            window.__openShotLightbox(portal.dataset.shotSrc);
            return;
          }
          rotateTo(-ang);
        }
      });
    }


    // Draggable is only needed here, so it is fetched shortly before the gallery scrolls into view.
    function enableDrag() {
      new Promise((resolve, reject) => {
        if (window.Draggable) return resolve();
        const sc = document.createElement('script');
        sc.src = 'assets/vendor/Draggable.min.js';
        sc.onload = resolve;
        sc.onerror = reject;
        document.head.appendChild(sc);
      })
        .then(setupDrag)
        .catch(() => {
          // Without drag, a tap still swings a screen into focus
          arcRing.addEventListener('click', (e) => {
            const portal = e.target.closest('.portal');
            if (!portal) return;
            const ang = parseFloat(portal.dataset.ang || '0');
            if (Math.abs(ang + currentRot) < 5 && typeof window.__openShotLightbox === 'function') {
              window.__openShotLightbox(portal.dataset.shotSrc);
            } else {
              rotateTo(-ang);
            }
          });
        });
    }
    if ('IntersectionObserver' in window) {
      const dragIO = new IntersectionObserver((entries, obs) => {
        if (!entries.some((en) => en.isIntersecting)) return;
        obs.disconnect();
        enableDrag();
      }, { rootMargin: '900px 0px' });
      dragIO.observe(arcViewport);
    } else {
      enableDrag();
    }

    // Horizontal trackpad/wheel swipe rotates the concave arc without blocking vertical page scroll
    arcViewport.addEventListener(
      'wheel',
      (e) => {
        if (Math.abs(e.deltaX) > Math.abs(e.deltaY) && Math.abs(e.deltaX) > 2) {
          e.preventDefault();
          rotateTo(targetRot + e.deltaX * 0.08);
        }
      },
      { passive: false }
    );
  }

  // -------------------------------------------------------------------------
  // 9. INFINITE GSAP DUAL-ROW EMOTIONAL ATLAS MARQUEE
  // -------------------------------------------------------------------------
  function animateMarquee(selector, direction = -1, duration = 38) {
    const el = document.querySelector(selector);
    if (!el) return null;
    const tween =
      direction === -1
        ? gsap.to(el, { xPercent: -50, duration, repeat: -1, ease: 'none' })
        : gsap.fromTo(el, { xPercent: -50 }, { xPercent: 0, duration, repeat: -1, ease: 'none' });
    // Start deep inside the repeat cycle so scroll-velocity can also run it backwards.
    tween.totalTime(duration * 200);
    return tween;
  }

  window.MHA.marquees = [
    animateMarquee('#marqueeRow1', -1, 95),
    animateMarquee('#marqueeRow2', 1, 105)
  ].filter(Boolean);

  // -------------------------------------------------------------------------
  // 10. COUNT-UP METRICS & FINALE HORIZON SCROLL PARALLAX
  // -------------------------------------------------------------------------
  document.querySelectorAll('.count-up').forEach((el) => {
    const target = parseFloat(el.dataset.target || '0');
    const decimals = parseInt(el.dataset.decimals || '0', 10);
    const counter = { val: 0 };
    let started = false;

    ScrollTrigger.create({
      trigger: el.closest('.metric-item') || el,
      start: 'top 86%',
      onEnter: () => {
        if (started) return;
        started = true;
        gsap.to(counter, {
          val: target,
          duration: 1.8,
          ease: 'power2.out',
          onUpdate: () => {
            el.textContent = counter.val.toFixed(decimals);
          }
        });
      }
    });
  });

  // Finale scenic valley: only fetched when the visitor is within about two screens of it
  const finaleScene = document.querySelector('.finale-scenic');
  if (finaleScene) {
    const showScene = () => finaleScene.classList.add('is-loaded');
    if ('IntersectionObserver' in window) {
      const sceneIO = new IntersectionObserver((entries) => {
        if (entries.some((e) => e.isIntersecting)) { showScene(); sceneIO.disconnect(); }
      }, { rootMargin: '1800px 0px' });
      sceneIO.observe(finaleScene.parentElement);
    } else {
      showScene();
    }
  }

  // Rising sunrise emblem & balloon in Grand Finale CTA
  gsap.from('.cta-sunrise', {
    y: 18,
    opacity: 0,
    duration: 1.1,
    ease: 'power3.out',
    scrollTrigger: {
      trigger: '.cta-horizon-card',
      start: 'top 80%',
      toggleActions: 'play none none none'
    }
  });

  gsap.to('.cta-balloon', {
    y: -22,
    rotation: 5,
    duration: 4.2,
    repeat: -1,
    yoyo: true,
    ease: 'sine.inOut'
  });
  gsap.to('.cta-stars .svg-stroke', {
    opacity: 0.25,
    scale: 0.82,
    duration: 1.5,
    repeat: -1,
    yoyo: true,
    stagger: 0.3,
    ease: 'sine.inOut',
    transformOrigin: '50% 50%'
  });
  gsap.to('.cta-sunrise .svg-stroke', {
    opacity: 0.45,
    duration: 2.8,
    repeat: -1,
    yoyo: true,
    stagger: 0.08,
    ease: 'sine.inOut'
  });

  // Fullscreen iOS Screenshot Lightbox (all 12 real iOS screens)
  const ALL_IOS_SHOTS = [
    { src: 'assets/screenshots/ios/01_today_midnight.webp', title: 'Today Sanctuary · Midnight' },
    { src: 'assets/screenshots/ios/02_today_dawn.webp', title: 'Today Sanctuary · Dawn' },
    { src: 'assets/screenshots/ios/04_breathe_stillness.webp', title: 'Breathe with Stillness' },
    { src: 'assets/screenshots/ios/05_release_worry.webp', title: 'Thought Release' },
    { src: 'assets/screenshots/ios/06_nourish_gut_brain.webp', title: 'Nourish & Gut-Brain' },
    { src: 'assets/screenshots/ios/07_sounds_soundscapes.webp', title: 'Spatial Soundscapes' },
    { src: 'assets/screenshots/ios/08_journal_write.webp', title: 'Mindful Journal' },
    { src: 'assets/screenshots/ios/09_journal_prompts.webp', title: '200+ Guided Prompts' },
    { src: 'assets/screenshots/ios/03_insights_dashboard.webp', title: 'Insights Dashboard' },
    { src: 'assets/screenshots/ios/10_sos_calm_rescue.webp', title: 'SOS Calm Rescue' },
    { src: 'assets/screenshots/ios/11_wellness_quiz.webp', title: 'Wellness Check-In' },
    { src: 'assets/screenshots/ios/12_settings_themes.webp', title: 'Atmospheres & Privacy' }
  ];

  const lightbox = document.getElementById('shotLightbox');
  const lbImg = document.getElementById('shotLightboxImg');
  const lbCaption = document.getElementById('shotLightboxCaption');
  const lbClose = document.getElementById('shotLightboxClose');
  const lbPrev = document.getElementById('shotLightboxPrev');
  const lbNext = document.getElementById('shotLightboxNext');
  let lbIndex = 0;
  let lbLastFocus = null;

  function renderLightbox(idx) {
    lbIndex = (idx + ALL_IOS_SHOTS.length) % ALL_IOS_SHOTS.length;
    const item = ALL_IOS_SHOTS[lbIndex];
    if (lbImg) {
      lbImg.src = item.src;
      lbImg.alt = item.title;
    }
    if (lbCaption) lbCaption.textContent = item.title;
  }

  function openLightbox(src) {
    if (!lightbox) return;
    const found = ALL_IOS_SHOTS.findIndex((s) => s.src === src);
    renderLightbox(found >= 0 ? found : 0);
    lbLastFocus = document.activeElement;
    lightbox.classList.add('is-open');
    document.body.style.overflow = 'hidden';
    if (window.__lenis) window.__lenis.stop();
    // the dialog is still visibility:hidden for the first instant of its fade-in, so focus just after
    if (lbClose) setTimeout(() => lbClose.focus(), 60);
  }

  function closeLightbox() {
    if (!lightbox) return;
    lightbox.classList.remove('is-open');
    document.body.style.overflow = '';
    if (window.__lenis) window.__lenis.start();
    if (lbLastFocus && lbLastFocus.focus) lbLastFocus.focus();
  }

  window.__openShotLightbox = openLightbox;

  if (lbClose) lbClose.addEventListener('click', closeLightbox);
  if (lbPrev) lbPrev.addEventListener('click', () => renderLightbox(lbIndex - 1));
  if (lbNext) lbNext.addEventListener('click', () => renderLightbox(lbIndex + 1));
  if (lightbox) {
    lightbox.addEventListener('click', (e) => {
      if (e.target === lightbox) closeLightbox();
    });
  }
  document.addEventListener('keydown', (e) => {
    if (!lightbox || !lightbox.classList.contains('is-open')) return;
    if (e.key === 'Escape') closeLightbox();
    else if (e.key === 'ArrowLeft') renderLightbox(lbIndex - 1);
    else if (e.key === 'ArrowRight') renderLightbox(lbIndex + 1);
    else if (e.key === 'Tab') {
      // keep keyboard focus inside the dialog
      const f = [lbClose, lbPrev, lbNext].filter(Boolean);
      const first = f[0];
      const last = f[f.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    }
  });

  // Reduced motion: stop every endless ambient loop (drifting orbs, floating art, marquee)
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    gsap.globalTimeline.getChildren(false, true, true).forEach((t) => {
      if (t.repeat && t.repeat() === -1) t.pause();
    });
  }

  }
})();
