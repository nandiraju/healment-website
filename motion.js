/* ==========================================================================
   MENTAL HEALTH APP — CINEMATIC MOTION LAYER
   GSAP 3.13 (ScrollTrigger, SplitText, ScrambleText, CustomEase) + Lenis

   1.  Smooth inertial scroll (Lenis on the GSAP ticker) + anchor routing
   2.  Opening breath preloader -> split-curtain exit
   3.  Hero intro: 3D split-character title, phone fly-in, line-art bloom
   4.  Hero depth: mouse parallax shells + scroll fly-through
   5.  Phone 3D tilt
   6.  Navigation: hide-on-scroll, progress filament, sliding section indicator
   7.  Custom cursor with contextual labels + magnetic buttons
   8.  Editorial text: masked line reveals, gradient-safe word splits, scrambled kickers
   9.  Breathing sanctuary: clip-path unveil + breath-synced particle field
   10. Bento worlds: 3D card entrances + hover tilt
   11. App explorer: pinned scroll-driven chapters with progress
   12. Emotional atlas: scroll-velocity marquee
   Performance: ambient loops pause off screen; no scrubbed effects on
   backdrop-filter surfaces; no per-mousemove paint effects.
   13. Stories, metrics, finale horizon, footer
   ========================================================================== */

(function () {
  'use strict';

  if (!window.gsap) return;

  const MHA = (window.MHA = window.MHA || {});
  MHA.motionReady = true;

  const html = document.documentElement;
  const plugins = [window.ScrollTrigger, window.SplitText, window.ScrambleTextPlugin, window.CustomEase].filter(Boolean);
  gsap.registerPlugin(...plugins);
  const hasSplit = !!window.SplitText;
  const hasScramble = !!window.ScrambleTextPlugin;

  const reduceMotion = !html.classList.contains('motion-ok');
  const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  const SHAPES = 'path, line, circle, ellipse, rect, polyline, polygon';
  const preloader = document.getElementById('preloader');

  if (window.CustomEase) {
    CustomEase.create('breath', 'M0,0 C0.45,0 0.2,1 1,1');
  }

  // ---------------------------------------------------------------------------
  // Shared helpers
  // ---------------------------------------------------------------------------

  // Dash-prepare SVG shapes for line drawing. Lengths are scaled to the rendered
  // size so strokes using vector-effect: non-scaling-stroke still draw fully.
  function prepDraw(svgs) {
    const out = [];
    gsap.utils.toArray(svgs).forEach((svg) => {
      const vb = svg.viewBox && svg.viewBox.baseVal;
      const w = svg.getBoundingClientRect().width;
      const scale = vb && vb.width && w ? Math.max(1, w / vb.width) : 1;
      svg.querySelectorAll(SHAPES).forEach((shape) => {
        if (typeof shape.getTotalLength !== 'function') return;
        let len;
        try {
          len = shape.getTotalLength();
        } catch (e) {
          return;
        }
        len = Math.ceil(len * scale) + 4;
        shape.style.strokeDasharray = `${len} ${len}`;
        shape.style.strokeDashoffset = `${len}`;
        out.push(shape);
      });
    });
    return out;
  }

  function drawIn(shapes, vars) {
    if (!shapes || !shapes.length) return gsap.timeline();
    return gsap.to(shapes, Object.assign({
      strokeDashoffset: 0,
      duration: 1.6,
      ease: 'power2.inOut',
      stagger: 0.02,
      onComplete: () => gsap.set(shapes, { clearProps: 'strokeDasharray,strokeDashoffset' })
    }, vars || {}));
  }

  // background-clip:text on an <em> does not survive transformed children, so each
  // split piece inside an <em> paints its own slice of one continuous gradient.
  const paintedSets = [];
  function paintGradient(root, pieces, remember) {
    const list = Array.from(pieces || []);
    if (!list.length) return;
    const saved = list.map((p) => p.style.transform);
    list.forEach((p) => (p.style.transform = 'none'));
    root.querySelectorAll('em').forEach((em) => {
      const inEm = list.filter((p) => em.contains(p));
      if (!inEm.length) return;
      em.classList.add('st-painted');
      const er = em.getBoundingClientRect();
      inEm.forEach((p) => {
        const r = p.getBoundingClientRect();
        p.classList.add('st-paint');
        p.style.backgroundSize = `${er.width.toFixed(1)}px ${er.height.toFixed(1)}px`;
        p.style.backgroundPosition = `${(er.left - r.left).toFixed(1)}px ${(er.top - r.top).toFixed(1)}px`;
      });
    });
    list.forEach((p, i) => (p.style.transform = saved[i]));
    if (remember) paintedSets.push({ root, pieces: list });
  }

  let resizeTimer = null;
  window.addEventListener('resize', () => {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(() => paintedSets.forEach((s) => paintGradient(s.root, s.pieces, false)), 180);
  });

  function fontsReady(maxWait) {
    const ready = document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve();
    return Promise.race([ready, new Promise((r) => setTimeout(r, maxWait))]);
  }

  // ---------------------------------------------------------------------------
  // REDUCED MOTION: show everything in its final state and stop here
  // ---------------------------------------------------------------------------
  if (reduceMotion) {
    if (preloader) preloader.remove();
    html.classList.remove('is-loading');
    if (MHA.heroShapes) gsap.set(MHA.heroShapes, { strokeDashoffset: 0 });
    return;
  }

  if ('scrollRestoration' in history && !location.hash) {
    history.scrollRestoration = 'manual';
    window.scrollTo(0, 0);
  }

  // ---------------------------------------------------------------------------
  // 1. LENIS SMOOTH SCROLL
  // ---------------------------------------------------------------------------
  let lenis = null;
  if (window.Lenis) {
    lenis = new Lenis({
      duration: 1.2,
      easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      smoothWheel: true
    });
    window.__lenis = lenis;
    lenis.on('scroll', ScrollTrigger.update);
    gsap.ticker.add((time) => lenis.raf(time * 1000));
    gsap.ticker.lagSmoothing(0);
    lenis.stop();
  }

  function smoothScrollTo(target, opts) {
    if (lenis) lenis.scrollTo(target, Object.assign({ duration: 1.8 }, opts || {}));
    else if (typeof target === 'number') window.scrollTo({ top: target, behavior: 'smooth' });
    else target.scrollIntoView({ behavior: 'smooth' });
  }

  document.querySelectorAll('a[href^="#"]').forEach((a) => {
    if (a.classList.contains('store-btn')) return;
    a.addEventListener('click', (e) => {
      const id = a.getAttribute('href');
      if (id === '#' || id === '#top') {
        e.preventDefault();
        smoothScrollTo(0);
        return;
      }
      const target = document.querySelector(id);
      if (!target) return;
      e.preventDefault();
      smoothScrollTo(target, { offset: -24 });
    });
  });

  // ---------------------------------------------------------------------------
  // Hero depth shells (must exist before any timeline references them)
  // ---------------------------------------------------------------------------
  const heroSection = document.querySelector('.hero-section');
  const depthShells = [];
  document.querySelectorAll('.hero-diorama .diorama-item').forEach((item) => {
    const shell = document.createElement('div');
    shell.className = 'depth-shell';
    while (item.firstChild) shell.appendChild(item.firstChild);
    item.appendChild(shell);
    depthShells.push({
      shell,
      depth: parseFloat(item.dataset.depth || '0.1'),
      qx: gsap.quickTo(shell, 'x', { duration: 1.4, ease: 'power3.out' }),
      qy: gsap.quickTo(shell, 'y', { duration: 1.4, ease: 'power3.out' })
    });
  });

  // Fresh, size-aware dash prep for the hero line art (overrides app.js prep)
  const heroShapes = prepDraw(document.querySelectorAll('.draw-hero'));

  // ---------------------------------------------------------------------------
  // BOOT (after fonts so split measurements are exact)
  // ---------------------------------------------------------------------------
  fontsReady(2200).then(() => {
    // The pinned explorer is created first so every trigger below it is measured
    // with its pin-spacer already in place.
    buildExplorer();
    const heroIntro = buildHeroIntro();
    buildHeroDepth();
    buildPhoneTilt();
    buildNav();
    buildCursor();
    buildMagnetic();
    buildEditorialText();
    buildBreathing();
    buildBento();
    buildMarquee();
    buildStoriesAndMetrics();
    buildFinale();

    runPreloader(heroIntro);
  });

  // ---------------------------------------------------------------------------
  // 2. OPENING BREATH PRELOADER
  // ---------------------------------------------------------------------------
  // app.js runs dozens of infinite ambient tweens; off screen they still cost a
  // style/paint pass every frame, so park them until their section is visible.
  function pauseAmbientOffscreen() {
    ['.hero-section', '.breathing-section', '.landscapes-section', '.app-explorer-section', '.stories-section', '.cta-section']
      .forEach((sel) => {
        const section = document.querySelector(sel);
        if (!section) return;
        const tweens = gsap.getTweensOf([section, ...section.querySelectorAll('*')])
          .filter((t) => t.repeat() === -1 && t.parent === gsap.globalTimeline);
        if (!tweens.length) return;
        const st = ScrollTrigger.create({
          trigger: section,
          start: 'top bottom',
          end: 'bottom top',
          onToggle: (self) => tweens.forEach((t) => (self.isActive ? t.resume() : t.pause()))
        });
        if (!st.isActive) tweens.forEach((t) => t.pause());
      });
  }

  function finishLoading() {
    if (preloader && preloader.parentNode) preloader.remove();
    html.classList.remove('is-loading');
    if (lenis) lenis.start();
    if (ScrollTrigger.sort) ScrollTrigger.sort();
    ScrollTrigger.refresh();
    pauseAmbientOffscreen();
    // Scrollbar may have appeared: re-slice gradient text once layout settles.
    requestAnimationFrame(() => paintedSets.forEach((s) => paintGradient(s.root, s.pieces, false)));
  }

  function runPreloader(heroIntro) {
    if (!preloader) {
      finishLoading();
      heroIntro.play();
      return;
    }
    preloader.style.animation = 'none';

    const lotus = preloader.querySelector('.pl-lotus');
    const lotusShapes = lotus ? prepDraw(lotus) : [];
    const countEl = document.getElementById('plCount');
    const counter = { v: 0 };

    const tl = gsap.timeline({ defaults: { ease: 'breath' } });
    tl.to('.pl-center', { opacity: 1, duration: 0.4, ease: 'power1.out' }, 0)
      .from('.pl-ring', { scale: 0.4, opacity: 0, duration: 1.4, stagger: 0.18, ease: 'expo.out' }, 0)
      .fromTo('.pl-lotus-wrap', { scale: 0.78, rotation: -12 }, { scale: 1.08, rotation: 0, duration: 1.3 }, 0)
      .to(lotusShapes, { strokeDashoffset: 0, duration: 1.5, stagger: 0.035, ease: 'power2.inOut' }, 0)
      .from('#plWord', { opacity: 0, y: 14, filter: 'blur(6px)', duration: 0.8, ease: 'power2.out' }, 0.1)
      .from('.pl-meter, .pl-count', { opacity: 0, duration: 0.6 }, 0.2)
      .to(counter, {
        v: 100,
        duration: 2.1,
        ease: 'power2.inOut',
        onUpdate: () => {
          if (countEl) countEl.textContent = String(Math.round(counter.v)).padStart(3, '0');
        }
      }, 0)
      .to('#plMeter', { scaleX: 1, duration: 2.1, ease: 'power2.inOut' }, 0)
      .to('.pl-lotus-wrap', { scale: 0.94, duration: 0.9 }, 1.3)
      .to('.pl-ring-2', { rotation: 90, duration: 2.2, ease: 'none' }, 0);

    if (hasScramble) {
      tl.to('#plWord', { duration: 0.8, scrambleText: { text: 'breathe out', chars: 'lowerCase', speed: 0.6 } }, 1.25);
    }

    tl.addLabel('exit', 2.2)
      .to('.pl-center', { opacity: 0, scale: 1.18, filter: 'blur(10px)', duration: 0.6, ease: 'power2.in' }, 'exit')
      .to('.pl-panel-top', { yPercent: -101, duration: 1.15, ease: 'expo.inOut' }, 'exit+=0.25')
      .to('.pl-panel-bottom', { yPercent: 101, duration: 1.15, ease: 'expo.inOut' }, 'exit+=0.25')
      .add(() => heroIntro.play(), 'exit+=0.55')
      .add(finishLoading);

    // Impatient? Click to fast-forward the breath.
    preloader.addEventListener('click', () => tl.timeScale(4), { once: true });
  }

  // ---------------------------------------------------------------------------
  // 3. HERO INTRO
  // ---------------------------------------------------------------------------
  function buildHeroIntro() {
    const tl = gsap.timeline({ paused: true, defaults: { ease: 'expo.out' } });

    const title = document.querySelector('.hero-title');
    let chars = [];
    if (title && hasSplit) {
      const split = SplitText.create(title, { type: 'words,chars', wordsClass: 'st-word', charsClass: 'st-char' });
      chars = split.chars;
      paintGradient(title, chars, true);
    }

    let subLines = [];
    const subtitle = document.querySelector('.hero-subtitle');
    if (subtitle && hasSplit) {
      subLines = SplitText.create(subtitle, { type: 'lines', linesClass: 'st-line', mask: 'lines' }).lines;
    }

    const phone = document.getElementById('heroPhone');

    tl.from('.nav-shell', { yPercent: -180, opacity: 0, duration: 1.4 }, 0);

    if (chars.length) {
      gsap.set(chars, { transformPerspective: 600, transformOrigin: '50% 100%' });
      tl.from(chars, {
        yPercent: 120,
        rotationX: -100,
        opacity: 0,
        duration: 1.3,
        stagger: 0.024
      }, 0.05);
    } else if (title) {
      tl.from(title, { y: 40, opacity: 0, duration: 1.1 }, 0.05);
    }

    tl.from('.hero-copy .eyebrow-pill', { y: 24, opacity: 0, scale: 0.92, duration: 1.1 }, 0);

    if (subLines.length) tl.from(subLines, { yPercent: 105, duration: 1.2, stagger: 0.09 }, 0.5);
    else if (subtitle) tl.from(subtitle, { y: 24, opacity: 0, duration: 1 }, 0.5);

    tl.from('.hero-cta-group > *', { y: 34, opacity: 0, scale: 0.9, duration: 1.1, stagger: 0.1 }, 0.7)
      .from('.hero-trust > *', { y: 18, opacity: 0, duration: 1, stagger: 0.06 }, 0.85);

    if (phone) {
      gsap.set(phone, { transformPerspective: 1400 });
      tl.from(phone, {
        y: 260,
        rotationX: 42,
        rotationY: -22,
        rotationZ: -9,
        scale: 0.8,
        opacity: 0,
        duration: 2,
        ease: 'expo.out'
      }, 0.12)
        .from('.hero-device-stage .device-halo', { scale: 0.15, opacity: 0, duration: 2.4 }, 0.25)
        .from('.phone-greeting > *, .phone-lotus-stage, .weather-chip, .phone-session-card', {
          y: 18,
          opacity: 0,
          duration: 0.9,
          stagger: 0.06,
          ease: 'power3.out'
        }, 0.75)
        .add(() => {
          MHA.phoneSettled = true;
          gsap.to(phone, { y: -10, duration: 3.6, repeat: -1, yoyo: true, ease: 'sine.inOut' });
        });
    }

    tl.add(drawIn(heroShapes, { duration: 2.4, stagger: { each: 0.012, from: 'random' } }), 0.3);

    return tl;
  }

  // ---------------------------------------------------------------------------
  // 4. HERO DEPTH: mouse parallax, scroll fly-through
  // ---------------------------------------------------------------------------
  function buildHeroDepth() {
    if (!heroSection) return;

    if (finePointer) {
      heroSection.addEventListener('pointermove', (e) => {
        const rect = heroSection.getBoundingClientRect();
        const nx = (e.clientX - rect.left) / rect.width - 0.5;
        const ny = (e.clientY - rect.top) / rect.height - 0.5;
        depthShells.forEach((s) => {
          s.qx(nx * s.depth * 170);
          s.qy(ny * s.depth * 120);
        });
      });
    }

    const scrollTl = gsap.timeline({
      scrollTrigger: { trigger: heroSection, start: 'top top', end: 'bottom top', scrub: true }
    });
    depthShells.forEach((s) => {
      scrollTl.to(s.shell, { yPercent: -s.depth * 560, ease: 'none' }, 0);
    });
    scrollTl
      .to('.hero-copy', { yPercent: -26, opacity: 0, ease: 'power1.in' }, 0)
      .to('.hero-device-stage', { yPercent: -14, scale: 0.9, rotation: -4, ease: 'none' }, 0);
  }

  // ---------------------------------------------------------------------------
  // 5. PHONE 3D TILT
  // ---------------------------------------------------------------------------
  function buildPhoneTilt() {
    const phone = document.getElementById('heroPhone');
    if (!phone) return;
    if (!finePointer || !heroSection) return;

    gsap.set(phone, { transformPerspective: 1400 });
    const rx = gsap.quickTo(phone, 'rotationX', { duration: 1, ease: 'power3.out' });
    const ry = gsap.quickTo(phone, 'rotationY', { duration: 1, ease: 'power3.out' });

    heroSection.addEventListener('pointermove', (e) => {
      if (!MHA.phoneSettled) return;
      const r = phone.getBoundingClientRect();
      const nx = gsap.utils.clamp(-1, 1, (e.clientX - (r.left + r.width / 2)) / (window.innerWidth / 2));
      const ny = gsap.utils.clamp(-1, 1, (e.clientY - (r.top + r.height / 2)) / (window.innerHeight / 2));
      rx(-ny * 12);
      ry(nx * 16);
    });
    heroSection.addEventListener('pointerleave', () => {
      rx(0);
      ry(0);
    });
  }

  // ---------------------------------------------------------------------------
  // 6. NAVIGATION
  // ---------------------------------------------------------------------------
  function buildNav() {
    gsap.to('.scroll-filament-fill', {
      scaleX: 1,
      ease: 'none',
      scrollTrigger: { start: 0, end: 'max', scrub: 0.3 }
    });

    // Hide on scroll down, reveal on scroll up
    let hidden = false;
    ScrollTrigger.create({
      start: 0,
      end: 'max',
      onUpdate: (self) => {
        const shouldHide = self.direction === 1 && self.scroll() > window.innerHeight * 0.7;
        if (shouldHide !== hidden) {
          hidden = shouldHide;
          gsap.to('.site-header', { yPercent: hidden ? -170 : 0, duration: 0.7, ease: 'expo.out', overwrite: true });
        }
      }
    });

    // Sliding active-section indicator
    const navList = document.querySelector('.nav-links');
    if (!navList) return;
    const indicator = document.createElement('span');
    indicator.className = 'nav-indicator';
    navList.appendChild(indicator);
    const links = Array.from(navList.querySelectorAll('a[href^="#"]'));
    const activeSet = new Set();

    function refreshIndicator() {
      const current = links.find((a) => activeSet.has(a));
      links.forEach((a) => a.classList.toggle('is-current', a === current));
      if (!current) {
        gsap.to(indicator, { opacity: 0, duration: 0.4 });
        return;
      }
      gsap.to(indicator, {
        x: current.offsetLeft,
        width: current.offsetWidth,
        opacity: 1,
        duration: 0.7,
        ease: 'expo.out'
      });
    }

    links.forEach((a) => {
      const section = document.querySelector(a.getAttribute('href'));
      if (!section) return;
      ScrollTrigger.create({
        trigger: section,
        start: 'top 55%',
        end: 'bottom 55%',
        onToggle: (self) => {
          if (self.isActive) activeSet.add(a);
          else activeSet.delete(a);
          refreshIndicator();
        }
      });
    });
  }

  // ---------------------------------------------------------------------------
  // 7. CUSTOM CURSOR + MAGNETIC BUTTONS
  // ---------------------------------------------------------------------------
  function buildCursor() {
    if (!finePointer) return;

    const labels = [
      ['.bento-card', 'Explore'],
      ['.atlas-medallion', 'Feel'],
      ['.breath-mandala-stage', 'Breathe'],
      ['.story-card', 'Read']
    ];
    labels.forEach(([sel, text]) => {
      document.querySelectorAll(sel).forEach((el) => {
        if (!el.hasAttribute('data-cursor')) el.setAttribute('data-cursor', text);
      });
    });

    const dot = document.createElement('div');
    dot.className = 'cursor-dot';
    const ring = document.createElement('div');
    ring.className = 'cursor-ring';
    const label = document.createElement('span');
    label.className = 'cursor-label';
    ring.appendChild(label);
    document.body.append(ring, dot);
    html.classList.add('has-cursor');

    gsap.set([dot, ring], { xPercent: -50, yPercent: -50 });
    const dx = gsap.quickTo(dot, 'x', { duration: 0.12, ease: 'power3' });
    const dy = gsap.quickTo(dot, 'y', { duration: 0.12, ease: 'power3' });
    const rxTo = gsap.quickTo(ring, 'x', { duration: 0.55, ease: 'power3' });
    const ryTo = gsap.quickTo(ring, 'y', { duration: 0.55, ease: 'power3' });

    let visible = false;
    window.addEventListener('pointermove', (e) => {
      if (e.pointerType !== 'mouse') return;
      dx(e.clientX);
      dy(e.clientY);
      rxTo(e.clientX);
      ryTo(e.clientY);
      if (!visible) {
        visible = true;
        gsap.to([dot, ring], { opacity: 1, duration: 0.3 });
      }
    });
    html.addEventListener('mouseleave', () => {
      visible = false;
      gsap.to([dot, ring], { opacity: 0, duration: 0.3 });
    });

    let state = '';
    function setState(next, text) {
      if (next === state && (next !== 'label' || text === label.textContent)) return;
      state = next;
      ring.classList.toggle('is-hover', next === 'hover');
      ring.classList.toggle('is-label', next === 'label');
      if (next === 'label') {
        label.textContent = text;
        gsap.to(ring, { width: 84, height: 84, duration: 0.6, ease: 'expo.out', overwrite: 'auto' });
        gsap.to(label, { opacity: 1, duration: 0.3, delay: 0.1 });
        gsap.to(dot, { scale: 0, duration: 0.3 });
      } else {
        const size = next === 'hover' ? 58 : next === 'text' ? 8 : 38;
        gsap.to(ring, { width: size, height: size, duration: 0.6, ease: 'expo.out', overwrite: 'auto' });
        gsap.to(label, { opacity: 0, duration: 0.15 });
        gsap.to(dot, { scale: next === 'hover' ? 0.5 : 1, duration: 0.3 });
      }
    }

    document.addEventListener('pointerover', (e) => {
      const t = e.target;
      if (!(t instanceof Element)) return;
      if (t.closest('input, textarea')) return setState('text');
      if (t.closest('a, button, [role="button"]')) return setState('hover');
      const labelled = t.closest('[data-cursor]');
      if (labelled) return setState('label', labelled.getAttribute('data-cursor'));
      setState('default');
    });

    window.addEventListener('pointerdown', () => gsap.to(ring, { scale: 0.82, duration: 0.2 }));
    window.addEventListener('pointerup', () => gsap.to(ring, { scale: 1, duration: 0.5, ease: 'elastic.out(1, 0.4)' }));
  }

  function buildMagnetic() {
    if (!finePointer) return;
    document.querySelectorAll('.btn, .store-btn').forEach((el) => {
      el.classList.add('is-magnetic');
      const xTo = gsap.quickTo(el, 'x', { duration: 0.9, ease: 'elastic.out(1, 0.35)' });
      const yTo = gsap.quickTo(el, 'y', { duration: 0.9, ease: 'elastic.out(1, 0.35)' });
      const kids = Array.from(el.children).map((k) => ({
        x: gsap.quickTo(k, 'x', { duration: 0.9, ease: 'elastic.out(1, 0.35)' }),
        y: gsap.quickTo(k, 'y', { duration: 0.9, ease: 'elastic.out(1, 0.35)' })
      }));
      el.addEventListener('pointermove', (e) => {
        const r = el.getBoundingClientRect();
        const mx = e.clientX - (r.left + r.width / 2);
        const my = e.clientY - (r.top + r.height / 2);
        xTo(mx * 0.3);
        yTo(my * 0.4);
        kids.forEach((k) => {
          k.x(mx * 0.12);
          k.y(my * 0.12);
        });
      });
      el.addEventListener('pointerleave', () => {
        xTo(0);
        yTo(0);
        kids.forEach((k) => {
          k.x(0);
          k.y(0);
        });
      });
    });
  }

  // ---------------------------------------------------------------------------
  // 8. EDITORIAL TEXT
  // ---------------------------------------------------------------------------
  function buildEditorialText() {
    if (hasSplit) {
      document.querySelectorAll('.section-title, .cta-title').forEach((title) => {
        SplitText.create(title, {
          type: 'lines,words',
          linesClass: 'st-line',
          wordsClass: 'st-word',
          mask: 'lines',
          autoSplit: true,
          onSplit(self) {
            paintGradient(title, self.words, false);
            return gsap.from(self.words, {
              yPercent: 125,
              rotation: 7,
              transformOrigin: '0% 100%',
              duration: 1.4,
              stagger: 0.055,
              ease: 'expo.out',
              scrollTrigger: { trigger: title, start: 'top 88%', once: true }
            });
          }
        });
      });

      document.querySelectorAll('.section-lead, .cta-lead').forEach((lead) => {
        SplitText.create(lead, {
          type: 'lines',
          linesClass: 'st-line',
          mask: 'lines',
          autoSplit: true,
          onSplit(self) {
            return gsap.from(self.lines, {
              yPercent: 110,
              duration: 1.2,
              stagger: 0.08,
              ease: 'expo.out',
              scrollTrigger: { trigger: lead, start: 'top 90%', once: true }
            });
          }
        });
      });
    }

    // Kickers: accent line grows, then the label decodes itself
    document.querySelectorAll('.section-kicker').forEach((kicker) => {
      const text = kicker.textContent.trim();
      kicker.textContent = '';
      const line = document.createElement('span');
      line.className = 'kicker-line';
      line.setAttribute('aria-hidden', 'true');
      const label = document.createElement('span');
      label.textContent = text;
      kicker.append(line, label);

      const tl = gsap.timeline({ scrollTrigger: { trigger: kicker, start: 'top 90%', once: true } });
      tl.from(line, { scaleX: 0, duration: 0.9, ease: 'expo.out' });
      if (hasScramble) {
        tl.to(label, {
          duration: 1.2,
          scrambleText: { text, chars: 'ABCDEFGHIJKLMNOPQRSTUVWXYZ', revealDelay: 0.25, speed: 0.7 }
        }, 0.05);
      } else {
        tl.from(label, { opacity: 0, x: -10, duration: 0.8 }, 0.1);
      }
    });
  }

  // ---------------------------------------------------------------------------
  // 9. BREATHING SANCTUARY
  // ---------------------------------------------------------------------------
  function buildBreathing() {
    const pavilion = document.querySelector('.breathing-pavilion');
    if (pavilion) {
      gsap.from(pavilion, {
        y: 70,
        opacity: 0,
        duration: 1.3,
        ease: 'expo.out',
        scrollTrigger: { trigger: pavilion, start: 'top 90%', once: true }
      });

      const tl = gsap.timeline({ scrollTrigger: { trigger: '#breathStage', start: 'top 82%', once: true } });
      tl.from('#breathRing3, #breathRing2, #breathRing1', {
        scale: 0.2,
        opacity: 0,
        duration: 1.8,
        stagger: -0.15,
        ease: 'elastic.out(1, 0.55)'
      })
        .from('.breath-progress-svg', { opacity: 0, scale: 0.6, duration: 1.4, ease: 'expo.out' }, 0.2)
        .from('.mode-pill', { y: 20, opacity: 0, duration: 0.9, stagger: 0.08, ease: 'expo.out' }, 0)
        .from('.breath-hud, .breath-controls', { y: 24, opacity: 0, duration: 1, stagger: 0.1, ease: 'expo.out' }, 0.4);
    }

    buildBreathParticles();
  }

  // Particles orbit the mandala and are drawn inward (brighter, faster) as the
  // core disc swells on the inhale, then drift back out on the exhale. They read
  // the live scale GSAP is already driving, so they stay in sync with any rhythm.
  function buildBreathParticles() {
    const stage = document.getElementById('breathStage');
    const core = document.getElementById('mandalaCoreDisc');
    if (!stage || !core) return;

    const canvas = document.createElement('canvas');
    canvas.className = 'breath-particles';
    canvas.setAttribute('aria-hidden', 'true');
    stage.prepend(canvas);
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const SIZE = 560;
    const dpr = Math.min(1.5, window.devicePixelRatio || 1);
    canvas.width = SIZE * dpr;
    canvas.height = SIZE * dpr;
    ctx.scale(dpr, dpr);
    const C = SIZE / 2;

    const rand = gsap.utils.random;
    const particles = Array.from({ length: 64 }, () => ({
      a: rand(0, Math.PI * 2),
      r0: rand(96, 262),
      sp: rand(0.0012, 0.0045) * (Math.random() < 0.82 ? 1 : -1),
      size: rand(0.9, 2.4),
      tw: rand(0, Math.PI * 2),
      c: rand(0, 2, 1)
    }));

    const stops = ['gt-stop-1', 'gt-stop-2', 'gt-stop-3'].map((id) => document.getElementById(id));
    let colors = ['#E06D7A', '#E59365', '#7D6FD8'];
    let frame = 0;
    let visible = false;
    let ease = 0;

    ScrollTrigger.create({
      trigger: stage,
      start: 'top bottom',
      end: 'bottom top',
      onToggle: (self) => (visible = self.isActive)
    });

    let lastDraw = 0;
    gsap.ticker.add((time) => {
      if (!visible || time - lastDraw < 1 / 30) return;
      lastDraw = time;
      if (frame++ % 8 === 0) {
        colors = stops.map((s, i) => (s && s.getAttribute('stop-color')) || colors[i]);
      }
      const scale = gsap.getProperty(core, 'scale') || 1;
      const target = gsap.utils.clamp(0, 1, (scale - 0.96) / 0.22);
      ease += (target - ease) * 0.15;

      ctx.clearRect(0, 0, SIZE, SIZE);
      for (let i = 0; i < particles.length; i++) {
        const p = particles[i];
        p.a += p.sp * 2 * (1 + ease * 2.2);
        const r = p.r0 * (1.12 - ease * 0.52) + Math.sin(time * 0.9 + p.tw) * 7;
        const x = C + Math.cos(p.a) * r;
        const y = C + Math.sin(p.a) * r;
        const edge = 1 - gsap.utils.clamp(0, 1, (r - 200) / 70);
        const twinkle = 0.55 + 0.45 * Math.sin(time * 2.2 + p.tw);
        ctx.globalAlpha = (0.22 + 0.6 * ease) * twinkle * edge;
        ctx.fillStyle = colors[p.c];
        ctx.beginPath();
        ctx.arc(x, y, p.size * (1 + ease * 0.7), 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
    });
  }

  // ---------------------------------------------------------------------------
  // 10. BENTO WORLDS
  // ---------------------------------------------------------------------------
  // Light 3D tilt. Only transform changes, so the card stays on its own compositor layer.
  function attachTilt(card, opts) {
    const o = Object.assign({ rx: 6, ry: 8, lift: -8 }, opts);
    card.classList.add('is-tilt');
    gsap.set(card, { transformPerspective: 1100 });
    const rx = gsap.quickTo(card, 'rotationX', { duration: 0.9, ease: 'power3.out' });
    const ry = gsap.quickTo(card, 'rotationY', { duration: 0.9, ease: 'power3.out' });

    card.addEventListener('pointerenter', () => {
      if (!card.dataset.entered) return;
      gsap.to(card, { y: o.lift, duration: 0.7, ease: 'expo.out', overwrite: 'auto' });
    });
    card.addEventListener('pointermove', (e) => {
      if (!card.dataset.entered) return;
      const r = card.getBoundingClientRect();
      rx(-((e.clientY - r.top) / r.height - 0.5) * o.rx);
      ry(((e.clientX - r.left) / r.width - 0.5) * o.ry);
    });
    card.addEventListener('pointerleave', () => {
      rx(0);
      ry(0);
      gsap.to(card, { y: 0, duration: 0.9, ease: 'expo.out', overwrite: 'auto' });
    });
  }

  function buildBento() {
    const cards = gsap.utils.toArray('.bento-card');
    if (!cards.length) return;

    cards.forEach((card) => {
      card._shapes = prepDraw(card.querySelectorAll('.draw-scroll'));
      if (finePointer) attachTilt(card);
    });

    gsap.set(cards, {
      opacity: 0,
      y: 150,
      rotationX: -16,
      transformPerspective: 1100,
      transformOrigin: '50% 100%',
      clipPath: 'inset(16% 5% 0% 5% round 36px)'
    });
    gsap.set('.bento-content > *', { y: 30, opacity: 0 });

    ScrollTrigger.batch(cards, {
      start: 'top 90%',
      once: true,
      onEnter: (batch) => {
        gsap.to(batch, {
          opacity: 1,
          y: 0,
          rotationX: 0,
          clipPath: 'inset(0% 0% 0% 0% round 36px)',
          duration: 1.5,
          stagger: 0.14,
          ease: 'expo.out',
          onComplete: () => batch.forEach((c) => {
            c.dataset.entered = '1';
            gsap.set(c, { clearProps: 'clipPath' });
          })
        });
        batch.forEach((card, i) => {
          gsap.to(card.querySelectorAll('.bento-content > *'), {
            y: 0,
            opacity: 1,
            duration: 1.1,
            stagger: 0.07,
            delay: 0.25 + i * 0.14,
            ease: 'expo.out'
          });
          drawIn(card._shapes, { duration: 2, stagger: 0.03, delay: 0.35 + i * 0.14 });
        });
      }
    });
  }

  // ---------------------------------------------------------------------------
  // 11. APP EXPLORER: pinned, scroll-driven chapters
  // ---------------------------------------------------------------------------
  function buildExplorer() {
    const section = document.querySelector('.app-explorer-section');
    const grid = document.querySelector('.explorer-grid');
    if (!section || !grid) return;

    const chapters = gsap.utils.toArray('.chapter-item');
    chapters.forEach((btn) => {
      const bar = document.createElement('span');
      bar.className = 'chapter-progress';
      bar.setAttribute('aria-hidden', 'true');
      bar.appendChild(document.createElement('span'));
      btn.appendChild(bar);
    });
    const bars = chapters.map((b) => b.querySelector('.chapter-progress span'));

    // Entrance
    gsap.set('.phone-explorer', { transformPerspective: 1400 });
    const enter = gsap.timeline({ scrollTrigger: { trigger: section, start: 'top 72%', once: true } });
    enter
      .from(chapters, {
        x: -60,
        opacity: 0,
        duration: 1.2,
        stagger: 0.1,
        ease: 'expo.out',
        // their CSS transform transition (for the hover nudge) would fight the tween
        onStart: () => chapters.forEach((c) => (c.style.transition = 'none')),
        onComplete: () => {
          gsap.set(chapters, { clearProps: 'transform,opacity' });
          chapters.forEach((c) => (c.style.transition = ''));
        }
      })
      .from('.phone-explorer', {
        y: 160,
        rotationY: -32,
        rotationX: 12,
        scale: 0.86,
        opacity: 0,
        duration: 1.8,
        ease: 'expo.out'
      }, 0)
      .from('#explorerHalo', { scale: 0.2, opacity: 0, duration: 2, ease: 'expo.out' }, 0.1);

    const mm = gsap.matchMedia();
    mm.add('(min-width: 981px)', () => {
      if (grid.offsetHeight > window.innerHeight - 40 || !MHA.activateChapter) return undefined;
      const keys = chapters.map((b) => b.dataset.screen);
      let lock = false;
      section.classList.add('is-pinned-explorer');

      const st = ScrollTrigger.create({
        trigger: grid,
        start: 'center center',
        end: () => `+=${window.innerHeight * keys.length * 0.75}`,
        pin: true,
        anticipatePin: 1,
        onUpdate: (self) => {
          const seg = self.progress * keys.length;
          const idx = Math.min(keys.length - 1, Math.floor(seg));
          const local = self.progress >= 1 ? 1 : seg - idx;
          bars.forEach((b, i) => gsap.set(b, { scaleX: i < idx ? 1 : i === idx ? local : 0 }));
          if (!lock && keys[idx] !== MHA.getActiveChapter()) MHA.activateChapter(keys[idx]);
        }
      });

      MHA.onChapterClick = (key) => {
        const i = keys.indexOf(key);
        if (i < 0) return false;
        lock = true;
        MHA.activateChapter(key);
        const y = st.start + ((i + 0.5) / keys.length) * (st.end - st.start);
        const release = () => (lock = false);
        if (lenis) lenis.scrollTo(y, { duration: 1.3, onComplete: release });
        else {
          window.scrollTo({ top: y, behavior: 'smooth' });
          setTimeout(release, 1100);
        }
        return true;
      };

      return () => {
        section.classList.remove('is-pinned-explorer');
        MHA.onChapterClick = null;
      };
    });
  }

  // ---------------------------------------------------------------------------
  // 12. EMOTIONAL ATLAS: scroll-velocity marquee
  // ---------------------------------------------------------------------------
  function buildMarquee() {
    const tweens = MHA.marquees || [];
    const wrapper = document.querySelector('.marquee-wrapper');
    if (!tweens.length || !wrapper) return;

    let target = 0;
    let current = 0;
    let base = 1;
    let baseTarget = 1;
    let active = false;

    ScrollTrigger.create({
      trigger: '.atlas-section',
      start: 'top bottom',
      end: 'bottom top',
      onToggle: (self) => (active = self.isActive),
      onUpdate: (self) => {
        target = gsap.utils.clamp(-7, 7, self.getVelocity() / 260);
      }
    });

    wrapper.addEventListener('pointerenter', () => (baseTarget = 0.18));
    wrapper.addEventListener('pointerleave', () => (baseTarget = 1));

    gsap.ticker.add(() => {
      if (!active) return;
      target *= 0.9;
      current += (target - current) * 0.12;
      base += (baseTarget - base) * 0.06;
      tweens.forEach((t) => t.timeScale(base + current));
    });

    gsap.from('.marquee-wrapper', {
      opacity: 0,
      y: 60,
      duration: 1.4,
      ease: 'expo.out',
      scrollTrigger: { trigger: '.marquee-wrapper', start: 'top 92%', once: true }
    });
  }

  // ---------------------------------------------------------------------------
  // 13. STORIES, METRICS, FINALE, FOOTER
  // ---------------------------------------------------------------------------
  function buildStoriesAndMetrics() {
    const metrics = gsap.utils.toArray('.metric-item');
    if (metrics.length) {
      gsap.from(metrics, {
        y: 70,
        scale: 0.9,
        opacity: 0,
        duration: 1.3,
        stagger: 0.12,
        ease: 'expo.out',
        scrollTrigger: { trigger: '.metrics-strip', start: 'top 86%', once: true }
      });
    }

    const stories = gsap.utils.toArray('.story-card');
    stories.forEach((card, i) => {
      gsap.set(card, { opacity: 0, y: 100, rotation: (i - 1) * 3 });
    });
    if (stories.length) {
      ScrollTrigger.batch(stories, {
        start: 'top 90%',
        once: true,
        onEnter: (batch) => {
          gsap.to(batch, {
            opacity: 1,
            y: 0,
            rotation: 0,
            duration: 1.5,
            stagger: 0.13,
            ease: 'expo.out',
            onComplete: () => batch.forEach((c) => (c.dataset.entered = '1'))
          });
        }
      });
    }
  }

  function buildFinale() {
    const card = document.querySelector('.cta-horizon-card');
    if (card) {
      gsap.from(card, {
        y: 80,
        opacity: 0,
        duration: 1.4,
        ease: 'expo.out',
        scrollTrigger: { trigger: card, start: 'top 90%', once: true }
      });

      gsap.fromTo('.cta-sunrise-emblem', { y: 90, scale: 0.5 }, {
        y: 0,
        scale: 1,
        ease: 'none',
        scrollTrigger: { trigger: card, start: 'top 90%', end: 'top 30%', scrub: true }
      });

      const ctaShapes = prepDraw(card.querySelectorAll('.cta-diorama .art-svg'));
      ScrollTrigger.create({
        trigger: card,
        start: 'top 75%',
        once: true,
        onEnter: () => drawIn(ctaShapes, { duration: 2.2, stagger: { each: 0.02, from: 'random' } })
      });

      gsap.from('.store-buttons > *, .calm-newsletter', {
        y: 40,
        opacity: 0,
        duration: 1.2,
        stagger: 0.08,
        ease: 'expo.out',
        scrollTrigger: { trigger: '.store-buttons', start: 'top 92%', once: true }
      });
    }

    gsap.from('.footer-inner > *', {
      y: 30,
      opacity: 0,
      duration: 1.1,
      stagger: 0.1,
      ease: 'expo.out',
      scrollTrigger: { trigger: '.site-footer', start: 'top 98%', once: true }
    });
  }
})();
