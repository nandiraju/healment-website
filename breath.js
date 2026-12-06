/* ==========================================================================
   BREATHING SANCTUARY ("Breathe with the living sun")

   One canvas scene driven by a single number, S.b (0 = fully exhaled, 1 = full inhale):
     - three rings of lotus petals that open on the inhale and fold on the exhale
     - aurora light whose colour changes with each phase (inhale, hold, exhale, rest)
     - ripples that gather inward on the inhale and flow outward on the exhale
     - motes that orbit, drawn toward the core as the breath fills
     - a progress ring with a comet head and tick marks, with phase markers
     - a small burst of sparkles each time a full breath cycle completes
   The core disc and lotus icon stay in the page (crisp text and line art); the canvas
   is drawn behind them. It only draws while the stage is on screen.

   Pressing Begin opens the same scene full screen on a deep night sky (stars, drifting
   light, a small end button, Esc to leave). The controls fade away after a few seconds
   so nothing competes with the breathing.
   ========================================================================== */
(function () {
  'use strict';

  if (!window.gsap) return;
  requestAnimationFrame(function () { setTimeout(boot, 0); });

  function boot() {
    const stage = document.getElementById('breathStage');
    const core = document.getElementById('mandalaCoreDisc');
    const lotus = document.getElementById('mandalaLotus');
    if (!stage || !core) return;
    if (window.ScrollTrigger) gsap.registerPlugin(ScrollTrigger);

    const html = document.documentElement;
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const coarse = window.matchMedia('(pointer: coarse)').matches;
    const setCoreScale = gsap.quickSetter(core, 'scale');
    const setCoreOpacity = gsap.quickSetter(core, 'opacity');
    const setLotusScale = lotus ? gsap.quickSetter(lotus, 'scale') : null;
    const pavilion = stage.closest('.breathing-pavilion') || stage;

    const btn = document.getElementById('breathToggleBtn');
    const btnLabel = document.getElementById('breathBtnLabel');
    const phaseEl = document.getElementById('breathPhase');
    const countEl = document.getElementById('breathCount');
    const cyclesEl = document.getElementById('breathCycles');
    const dots = document.querySelectorAll('.bp-dot');
    const pills = document.querySelectorAll('.mode-pill');

    // -----------------------------------------------------------------------
    // Canvas
    // -----------------------------------------------------------------------
    const SIZE = 560;
    const C = SIZE / 2;
    const TAU = Math.PI * 2;
    const dpr = Math.min(window.devicePixelRatio || 1, coarse ? 1.4 : 1.75);
    const canvas = document.createElement('canvas');
    canvas.className = 'breath-canvas';
    canvas.setAttribute('aria-hidden', 'true');
    canvas.width = Math.round(SIZE * dpr);
    canvas.height = Math.round(SIZE * dpr);
    stage.prepend(canvas);
    const inlineCtx = canvas.getContext('2d');
    if (!inlineCtx) return;
    inlineCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
    let ctx = inlineCtx; // the full screen view swaps this while it is open

    // -----------------------------------------------------------------------
    // State
    // -----------------------------------------------------------------------
    const S = {
      b: 0.3,        // breath fill, 0..1
      cp: 0,         // progress through the current cycle, 0..1
      intro: 0,      // entrance, 0..1
      immIntro: 0,   // full screen entrance, 0..1
      mode: 'idle',  // idle | lead | run
      phase: -1,
      cycles: 0
    };
    let pattern = [4, 4, 4, 4];
    let marks = [0, 0.25, 0.5, 0.75];
    let tl = null;
    let countTween = null;
    let visible = false;

    // -----------------------------------------------------------------------
    // Full screen view
    // -----------------------------------------------------------------------
    const imm = { open: false, closing: false, fs: false, w: 0, h: 0, k: 1, dpr: 1, ctx: null, calmT: null, prevFocus: null, closeT: null };
    const immEl = document.createElement('div');
    immEl.className = 'breath-immersive';
    immEl.id = 'breathImmersive';
    immEl.hidden = true;
    immEl.setAttribute('role', 'dialog');
    immEl.setAttribute('aria-modal', 'true');
    immEl.setAttribute('aria-label', 'Guided breathing session');
    immEl.innerHTML =
      '<canvas class="imm-canvas" aria-hidden="true"></canvas>' +
      '<div class="imm-core" id="immCore"></div>' +
      '<button type="button" class="imm-close" aria-label="End breathing session">' +
        '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></button>' +
      '<div class="imm-hud">' +
        '<span class="imm-phase" aria-live="polite">Get comfortable</span>' +
        '<span class="imm-count"></span>' +
        '<span class="imm-cycles"></span></div>' +
      '<div class="imm-foot">' +
        '<div class="imm-dots" aria-hidden="true"><span>Inhale</span><span>Hold</span><span>Exhale</span><span>Rest</span></div>' +
        '<button type="button" class="imm-sound" role="switch" aria-checked="true" aria-label="Sound">' +
          '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5H4z"/><path class="imm-waves" d="M15.5 9a4 4 0 010 6M18 6.5a7.5 7.5 0 010 11"/></svg>' +
          '<span class="imm-sound-label">Sound</span><span class="imm-switch" aria-hidden="true"><i></i></span></button>' +
        '<button type="button" class="imm-end">End session</button>' +
        '<p class="imm-hint">Esc to leave</p></div>';
    document.body.appendChild(immEl);
    const immCanvas = immEl.querySelector('.imm-canvas');
    imm.ctx = immCanvas.getContext('2d');
    const immCore = immEl.querySelector('#immCore');
    const immClose = immEl.querySelector('.imm-close');
    const immEnd = immEl.querySelector('.imm-end');
    const immSound = immEl.querySelector('.imm-sound');
    const immPhase = immEl.querySelector('.imm-phase');
    const immCount = immEl.querySelector('.imm-count');
    const immCycles = immEl.querySelector('.imm-cycles');
    const immDots = immEl.querySelectorAll('.imm-dots span');
    const setImmCoreScale = gsap.quickSetter(immCore, 'scale');
    const setImmCoreOpacity = gsap.quickSetter(immCore, 'opacity');
    let setImmLotusScale = null;

    // a soft starfield and a few large drifting lights behind the scene
    const stars = Array.from({ length: reduce ? 60 : coarse ? 70 : 130 }, () => ({
      x: Math.random(), y: Math.random(), r: 0.5 + Math.random() * 1.2,
      tw: Math.random() * 6.28, sp: 0.004 + Math.random() * 0.012
    }));
    const lights = [
      { x: 0.2, y: 0.3, s: 0.34, c: 0, ph: 0 },
      { x: 0.82, y: 0.6, s: 0.4, c: 1, ph: 2 },
      { x: 0.5, y: 0.98, s: 0.5, c: 0, ph: 4 }
    ];

    function sizeImm() {
      imm.w = window.innerWidth;
      imm.h = window.innerHeight;
      imm.dpr = Math.min(window.devicePixelRatio || 1, coarse ? 1.25 : 1.5);
      immCanvas.width = Math.round(imm.w * imm.dpr);
      immCanvas.height = Math.round(imm.h * imm.dpr);
      imm.k = Math.min(imm.w * 1.1, imm.h * 0.8) / SIZE * 1.06;
      immEl.style.setProperty('--imm-core', Math.round(146 * imm.k) + 'px');
    }

    // Two colours per state: [r, g, b, r, g, b]. Dark scene uses bright light, the
    // light themes use deeper, more saturated tones so it stays visible on pale paper.
    const PAL = {
      d: {
        idle: [150, 140, 255, 244, 114, 182],
        0: [80, 225, 255, 120, 130, 255],
        1: [170, 130, 255, 255, 140, 210],
        2: [255, 160, 122, 255, 111, 160],
        3: [255, 214, 160, 170, 160, 255]
      },
      l: {
        idle: [224, 109, 122, 125, 111, 216],
        0: [22, 170, 210, 96, 92, 225],
        1: [122, 92, 226, 224, 84, 168],
        2: [238, 128, 90, 222, 82, 127],
        3: [226, 166, 74, 143, 122, 224]
      }
    };
    const ACCENT = {
      d: { 0: '#5fe3ff', 1: '#b79bff', 2: '#ffa07a', 3: '#ffd6a0' },
      l: { 0: '#13a0c8', 1: '#7a5ce2', 2: '#e8704a', 3: '#cf8f2a' }
    };
    const cur = PAL.d.idle.slice();
    let palTween = null;
    let palKey = 'idle';
    let palDark = null;

    // the full screen view is always a night sky, whatever theme the page uses
    const isDark = () => imm.open || html.getAttribute('data-theme') === 'midnight';

    function setPalette(key, dur) {
      const dark = isDark();
      palKey = key;
      palDark = dark;
      const to = PAL[dark ? 'd' : 'l'][key];
      const from = cur.slice();
      if (palTween) palTween.kill();
      const p = { t: 0 };
      palTween = gsap.to(p, {
        t: 1,
        duration: dur,
        ease: 'sine.inOut',
        onUpdate: () => { for (let i = 0; i < 6; i++) cur[i] = from[i] + (to[i] - from[i]) * p.t; }
      });
    }
    setPalette('idle', 0.01);

    const col = (i, a) => 'rgba(' + (cur[i * 3] | 0) + ',' + (cur[i * 3 + 1] | 0) + ',' + (cur[i * 3 + 2] | 0) + ',' + a + ')';

    // -----------------------------------------------------------------------
    // Scene objects
    // -----------------------------------------------------------------------
    const rand = gsap.utils.random;
    const motes = Array.from({ length: reduce ? 0 : coarse ? 60 : 96 }, () => ({
      a: rand(0, TAU),
      r0: rand(104, 256),
      sp: rand(0.05, 0.26) * (Math.random() < 0.8 ? 1 : -1),
      size: rand(0.8, 2.3),
      tw: rand(0, TAU),
      c: Math.random() < 0.5 ? 0 : 1,
      big: Math.random() < 0.12
    }));
    const ripples = [];
    const sparks = [];

    const RINGS = [
      { n: 8,  base: 40, len: [92, 150], wid: [24, 40], spd: 0.05,  off: 0,          a: 0.5 },
      { n: 12, base: 38, len: [74, 120], wid: [17, 27], spd: -0.08, off: Math.PI / 12, a: 0.42 },
      { n: 16, base: 36, len: [54, 90],  wid: [11, 17], spd: 0.12,  off: 0,          a: 0.36 }
    ];

    function spawnRipple(dir, delay) {
      if (reduce) return;
      ripples.push({ t0: performance.now() / 1000 + (delay || 0), dir: dir });
      if (ripples.length > 10) ripples.shift();
    }

    function burst() {
      if (reduce) return;
      for (let i = 0; i < 34; i++) {
        const ang = rand(0, TAU);
        const sp = rand(60, 200);
        sparks.push({
          x: C + Math.cos(ang) * 90, y: C + Math.sin(ang) * 90,
          vx: Math.cos(ang) * sp, vy: Math.sin(ang) * sp,
          age: 0, life: rand(1.1, 1.9), size: rand(2.2, 5.2), c: i % 2
        });
      }
    }

    // -----------------------------------------------------------------------
    // Drawing
    // -----------------------------------------------------------------------
    function petalPath(base, len, wid) {
      ctx.beginPath();
      ctx.moveTo(base, 0);
      ctx.bezierCurveTo(base + len * 0.25, -wid, base + len * 0.72, -wid * 0.78, base + len, 0);
      ctx.bezierCurveTo(base + len * 0.72, wid * 0.78, base + len * 0.25, wid, base, 0);
      ctx.closePath();
    }

    function polyStar(n, step, r, rot) {
      ctx.beginPath();
      for (let i = 0; i <= n; i++) {
        const a = rot + ((i * step) % n) * (TAU / n);
        const x = C + Math.cos(a) * r;
        const y = C + Math.sin(a) * r;
        if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
      }
    }

    let lastT = 0;
    function render(time) {
      const dt = Math.min(0.05, time - lastT || 0.016);
      lastT = time;
      const now = performance.now() / 1000;
      const dark = isDark();
      if (palDark !== null && palDark !== dark) {
        setPalette(palKey, 0.6);
        if (S.phase >= 0) pavilion.style.setProperty('--phase-accent', ACCENT[dark ? 'd' : 'l'][S.phase]);
      }

      // idle: the scene breathes gently by itself, and the ring drifts
      if (S.mode === 'idle') {
        const target = reduce ? 0.4 : 0.34 + 0.2 * Math.sin(time * 0.62);
        S.b += (target - S.b) * Math.min(1, dt * 3);
        S.cp = (S.cp + dt / 28) % 1;
      }
      const b = S.b;
      const running = S.mode === 'run';
      const full = imm.open;
      ctx = full ? imm.ctx : inlineCtx;

      // core disc + lotus follow the breath
      const intro = full ? S.immIntro : S.intro;
      const coreS = (0.96 + 0.22 * b) * (0.72 + 0.28 * intro);
      if (full) {
        setImmCoreScale(coreS);
        setImmCoreOpacity(Math.min(1, intro * 1.6));
        if (setImmLotusScale) setImmLotusScale(0.94 + 0.2 * b);
      } else {
        setCoreScale(coreS);
        setCoreOpacity(Math.min(1, intro * 1.6));
        if (setLotusScale) setLotusScale(0.94 + 0.2 * b);
      }

      if (full) {
        ctx.setTransform(imm.dpr, 0, 0, imm.dpr, 0, 0);
        ctx.clearRect(0, 0, imm.w, imm.h);
        if (intro <= 0.01) return;
        drawAmbience(time, b, intro);
        ctx.save();
        ctx.translate(imm.w / 2, imm.h * 0.42);
        ctx.scale(imm.k, imm.k);
        ctx.translate(-C, -C);
      } else {
        ctx.clearRect(0, 0, SIZE, SIZE);
        if (intro <= 0.01) return;
      }
      ctx.save();
      const sc = 0.84 + 0.16 * intro;
      ctx.translate(C, C); ctx.scale(sc, sc); ctx.translate(-C, -C);
      ctx.globalAlpha = Math.min(1, intro);
      ctx.globalCompositeOperation = dark ? 'lighter' : 'source-over';

      // 1. aurora light
      for (let k = 0; k < 3; k++) {
        const ang = (reduce ? 0 : time * 0.16) * (k % 2 ? -1 : 1) + k * 2.094;
        const rad = 42 + 30 * b;
        const x = C + Math.cos(ang) * rad;
        const y = C + Math.sin(ang) * rad;
        const R = 150 + 52 * b;
        const g = ctx.createRadialGradient(x, y, 0, x, y, R);
        g.addColorStop(0, col(k % 2, (dark ? 0.3 : 0.22) * (0.7 + 0.3 * b)));
        g.addColorStop(1, col(k % 2, 0));
        ctx.fillStyle = g;
        ctx.fillRect(x - R, y - R, R * 2, R * 2);
      }
      // core halo
      {
        const R = 96 + 120 * b;
        const g = ctx.createRadialGradient(C, C, 20, C, C, R);
        g.addColorStop(0, col(0, dark ? 0.5 : 0.36));
        g.addColorStop(0.55, col(1, dark ? 0.16 : 0.1));
        g.addColorStop(1, col(1, 0));
        ctx.fillStyle = g;
        ctx.beginPath(); ctx.arc(C, C, R, 0, TAU); ctx.fill();
      }

      // 2. sacred geometry: two slow counter-rotating stars
      ctx.lineWidth = 1;
      ctx.strokeStyle = col(1, dark ? 0.2 : 0.2);
      polyStar(12, 5, 150 + 12 * b, reduce ? 0 : time * 0.05); ctx.stroke();
      ctx.strokeStyle = col(0, dark ? 0.22 : 0.22);
      polyStar(8, 3, 122 + 10 * b, reduce ? 0 : -time * 0.07); ctx.stroke();

      // 3. lotus petals, three rings, opening with the breath
      const shimmer = S.phase === 1 ? 0.1 * Math.sin(time * 7) : 0;
      for (let r = 0; r < RINGS.length; r++) {
        const R = RINGS[r];
        const len = R.len[0] + (R.len[1] - R.len[0]) * b;
        const wid = R.wid[0] + (R.wid[1] - R.wid[0]) * b;
        const alpha = R.a + shimmer + (dark ? 0 : 0.06);
        const rot = R.off + (reduce ? 0 : time * R.spd);
        const grad = ctx.createLinearGradient(R.base, 0, R.base + len, 0);
        grad.addColorStop(0, col(0, 0));
        grad.addColorStop(0.45, col(0, alpha * 0.8));
        grad.addColorStop(1, col(1, alpha));
        ctx.fillStyle = grad;
        ctx.strokeStyle = col(r % 2 ? 0 : 1, dark ? 0.55 : 0.62);
        ctx.lineWidth = 1;
        ctx.save();
        ctx.translate(C, C);
        ctx.rotate(rot);
        for (let i = 0; i < R.n; i++) {
          ctx.save();
          ctx.rotate((i / R.n) * TAU);
          petalPath(R.base, len, wid);
          ctx.fill();
          ctx.stroke();
          ctx.restore();
        }
        ctx.restore();
      }

      // 4. ripples: soft gradient bands that fade in, travel and fade out. They gather
      // inward on the inhale and flow outward on the exhale.
      const rmax = full ? Math.max(268, Math.hypot(imm.w, imm.h * 1.16) / 2 / imm.k) : 268;
      const life = 2.8 * Math.min(2.2, rmax / 268);
      for (let i = ripples.length - 1; i >= 0; i--) {
        const rp = ripples[i];
        const age = now - rp.t0;
        if (age < 0) continue;
        const k = age / life;
        if (k >= 1) { ripples.splice(i, 1); continue; }
        const e = 1 - Math.pow(1 - k, 3);
        const rad = rp.dir > 0 ? 96 + (rmax - 96) * e : rmax - (rmax - 100) * e;
        // fade in over the first fifth, then ease out; larger rings are dimmer
        const env = Math.min(1, k / 0.2) * Math.pow(1 - k, 1.3) * (1 - 0.35 * e);
        const peak = (dark ? 0.34 : 0.26) * env;
        const half = (full ? 26 : 16) + (full ? 54 : 30) * k;
        const inner = Math.max(1, rad - half);
        const outer = rad + half;
        const g = ctx.createRadialGradient(C, C, inner, C, C, outer);
        g.addColorStop(0, col(0, 0));
        g.addColorStop(0.45, col(0, peak * 0.7));
        g.addColorStop(0.62, col(1, peak));
        g.addColorStop(1, col(1, 0));
        ctx.fillStyle = g;
        ctx.beginPath(); ctx.arc(C, C, outer, 0, TAU); ctx.fill();
      }

      // 5. progress ring: ticks + comet head + phase markers
      {
        const N = 90;
        const Rr = 184;
        const head = S.cp;
        ctx.lineCap = 'round';
        for (let i = 0; i < N; i++) {
          const f = i / N;
          const ang = -Math.PI / 2 + f * TAU;
          const long = i % 5 === 0;
          const behind = (head - f + 1) % 1;
          const tail = behind < 0.3 ? Math.pow(1 - behind / 0.3, 1.6) : 0;
          const filled = running && f <= head;
          const a = (filled ? 0.42 : 0.14) + 0.58 * tail;
          const len = long ? 12 : 7;
          const r1 = Rr - len / 2 - (tail > 0.6 ? 2 : 0);
          const r2 = Rr + len / 2 + (tail > 0.6 ? 2 : 0);
          ctx.strokeStyle = (tail > 0.05 || filled) ? col(f < head ? 0 : 1, a) : (dark ? 'rgba(255,255,255,' + a * 0.55 + ')' : 'rgba(60,40,80,' + a * 0.55 + ')');
          ctx.lineWidth = long ? 1.8 : 1.2;
          ctx.beginPath();
          ctx.moveTo(C + Math.cos(ang) * r1, C + Math.sin(ang) * r1);
          ctx.lineTo(C + Math.cos(ang) * r2, C + Math.sin(ang) * r2);
          ctx.stroke();
        }
        // phase markers
        if (running) {
          for (let i = 0; i < marks.length; i++) {
            const ang = -Math.PI / 2 + marks[i] * TAU;
            ctx.fillStyle = col(1, 0.85);
            ctx.beginPath();
            ctx.arc(C + Math.cos(ang) * (Rr + 17), C + Math.sin(ang) * (Rr + 17), 2.4, 0, TAU);
            ctx.fill();
          }
        }
        // comet head
        const ha = -Math.PI / 2 + head * TAU;
        const hx = C + Math.cos(ha) * Rr;
        const hy = C + Math.sin(ha) * Rr;
        const hg = ctx.createRadialGradient(hx, hy, 0, hx, hy, 26);
        hg.addColorStop(0, col(0, 0.95));
        hg.addColorStop(0.4, col(1, 0.4));
        hg.addColorStop(1, col(1, 0));
        ctx.fillStyle = hg;
        ctx.beginPath(); ctx.arc(hx, hy, 26, 0, TAU); ctx.fill();
        ctx.globalCompositeOperation = 'source-over';
        ctx.fillStyle = dark ? '#ffffff' : col(0, 1);
        ctx.beginPath(); ctx.arc(hx, hy, 3.4, 0, TAU); ctx.fill();
        ctx.globalCompositeOperation = dark ? 'lighter' : 'source-over';
      }

      // 6. motes: orbit, and are drawn toward the core as the breath fills
      if (motes.length) {
        ctx.lineCap = 'round';
        const speed = 1 + 1.5 * b;
        for (let i = 0; i < motes.length; i++) {
          const m = motes[i];
          m.a += m.sp * dt * speed;
          const r = m.r0 * (1 - 0.36 * b) + Math.sin(time * 0.8 + m.tw) * 6;
          const x = C + Math.cos(m.a) * r;
          const y = C + Math.sin(m.a) * r;
          const tw = 0.55 + 0.45 * Math.sin(time * 2.2 + m.tw);
          const edge = 1 - Math.min(1, Math.max(0, (r - 215) / 55));
          const al = (0.22 + 0.5 * b) * tw * edge;
          const trail = m.sp * 0.22 * speed;
          ctx.strokeStyle = col(m.c, al);
          ctx.lineWidth = m.size * (1 + 0.6 * b);
          ctx.beginPath();
          ctx.moveTo(C + Math.cos(m.a - trail) * r, C + Math.sin(m.a - trail) * r);
          ctx.lineTo(x, y);
          ctx.stroke();
          if (m.big) {
            const g = ctx.createRadialGradient(x, y, 0, x, y, 11);
            g.addColorStop(0, col(m.c, al));
            g.addColorStop(1, col(m.c, 0));
            ctx.fillStyle = g;
            ctx.beginPath(); ctx.arc(x, y, 11, 0, TAU); ctx.fill();
          }
        }
      }

      // 7. celebration sparkles
      for (let i = sparks.length - 1; i >= 0; i--) {
        const s = sparks[i];
        s.age += dt;
        if (s.age >= s.life) { sparks.splice(i, 1); continue; }
        const k = s.age / s.life;
        s.vx *= 0.985; s.vy *= 0.985;
        s.x += s.vx * dt; s.y += s.vy * dt;
        const a = Math.pow(1 - k, 1.2);
        const z = s.size * (1 - k * 0.5);
        ctx.strokeStyle = col(s.c, a);
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(s.x - z, s.y); ctx.lineTo(s.x + z, s.y);
        ctx.moveTo(s.x, s.y - z); ctx.lineTo(s.x, s.y + z);
        ctx.stroke();
        ctx.fillStyle = col(s.c, a * 0.9);
        ctx.beginPath(); ctx.arc(s.x, s.y, z * 0.28, 0, TAU); ctx.fill();
      }

      ctx.restore();
      if (full) ctx.restore();
    }

    // stars and large drifting lights, drawn in screen space behind the scene
    function drawAmbience(time, b, intro) {
      const t = reduce ? 0 : time;
      const m = Math.max(imm.w, imm.h);
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = intro;
      for (let i = 0; i < lights.length; i++) {
        const o = lights[i];
        const x = (o.x + Math.sin(t * 0.05 + o.ph) * 0.05) * imm.w;
        const y = (o.y + Math.cos(t * 0.04 + o.ph) * 0.04) * imm.h;
        const R = o.s * m * (0.9 + 0.2 * b);
        const g = ctx.createRadialGradient(x, y, 0, x, y, R);
        g.addColorStop(0, col(o.c, 0.17));
        g.addColorStop(1, col(o.c, 0));
        ctx.fillStyle = g;
        ctx.fillRect(x - R, y - R, R * 2, R * 2);
      }
      for (let i = 0; i < stars.length; i++) {
        const st = stars[i];
        const y = (((st.y - t * st.sp) % 1) + 1) % 1;
        const a = 0.22 + 0.55 * (0.5 + 0.5 * Math.sin(t * 1.6 + st.tw));
        ctx.fillStyle = 'rgba(255,255,255,' + a + ')';
        ctx.beginPath();
        ctx.arc(st.x * imm.w, y * imm.h, st.r, 0, TAU);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
    }

    // draw only while the stage (or the full screen view) is on screen
    const tick = (time) => { if (visible || imm.open) render(time); };
    gsap.ticker.add(tick);
    if (window.ScrollTrigger) {
      ScrollTrigger.create({
        trigger: stage,
        start: 'top bottom',
        end: 'bottom top',
        onToggle: (self) => { visible = self.isActive; if (visible) lastT = gsap.ticker.time; }
      });
      ScrollTrigger.create({
        trigger: stage,
        start: 'top 85%',
        once: true,
        onEnter: () => gsap.to(S, { intro: 1, duration: reduce ? 0.01 : 2.2, ease: 'expo.out' })
      });
    } else {
      visible = true;
      S.intro = 1;
    }

    // -----------------------------------------------------------------------
    // Sound: the same chimes as the HealMent app. A soft chime marks each phase
    // (432 Hz inhale, 528 Hz hold, 396 Hz exhale, silent rest). Nothing else plays.
    // Web Audio; the three tiny files are fetched only when needed.
    // -----------------------------------------------------------------------
    const SOUND_KEY = 'healment_breath_sound';
    const sound = { on: true, ac: null, master: null, buf: {}, loading: null, offT: null };
    try { sound.on = localStorage.getItem(SOUND_KEY) !== 'off'; } catch (e) { /* private mode */ }
    const AudioCtor = window.AudioContext || window.webkitAudioContext;
    const CHIME_FOR_PHASE = ['c432', 'c528', 'c396', null];

    function syncSoundUI() {
      immSound.setAttribute('aria-checked', sound.on ? 'true' : 'false');
      immSound.classList.toggle('is-off', !sound.on);
    }
    syncSoundUI();
    if (!AudioCtor) immSound.hidden = true;

    function audioCtx() {
      if (!AudioCtor) return null;
      if (!sound.ac) {
        sound.ac = new AudioCtor();
        sound.master = sound.ac.createGain();
        sound.master.gain.value = 0;
        sound.master.connect(sound.ac.destination);
      }
      return sound.ac;
    }

    function loadSounds() {
      if (sound.loading) return sound.loading;
      const ac = audioCtx();
      if (!ac) return Promise.resolve();
      const files = { c432: 'chime_432.mp3', c528: 'chime_528.mp3', c396: 'chime_396.mp3' };
      sound.loading = Promise.all(Object.keys(files).map((k) =>
        fetch('assets/audio/' + files[k])
          .then((r) => r.arrayBuffer())
          .then((ab) => new Promise((res, rej) => ac.decodeAudioData(ab, res, rej)))
          .then((buf) => { sound.buf[k] = buf; })
          .catch(() => {})
      ));
      return sound.loading;
    }

    function fadeMaster(to, tc) {
      if (!sound.ac) return;
      sound.master.gain.setTargetAtTime(to, sound.ac.currentTime, tc);
    }

    // browsers only allow audio after a tap or click, so this is called from one
    function unlockSound() {
      const ac = audioCtx();
      if (ac && ac.state === 'suspended') ac.resume().catch(() => {});
      loadSounds();
    }

    function soundUp() {
      if (!sound.on || !AudioCtor) return;
      clearTimeout(sound.offT);
      unlockSound();
      loadSounds().then(() => {
        if (imm.open && !imm.closing && sound.on) fadeMaster(1, 0.2);
      });
    }

    function soundDown() {
      if (!sound.ac) return;
      fadeMaster(0, 0.35);
      clearTimeout(sound.offT);
      sound.offT = setTimeout(() => {
        if (!imm.open || imm.closing) { if (sound.ac && sound.ac.state === 'running') sound.ac.suspend().catch(() => {}); }
      }, 1200);
    }

    function playChime(key) {
      if (!key || !sound.on || !sound.ac || sound.ac.state !== 'running' || !sound.buf[key]) return;
      const src = sound.ac.createBufferSource();
      src.buffer = sound.buf[key];
      const g = sound.ac.createGain();
      g.gain.value = 0.45;
      src.connect(g); g.connect(sound.master);
      src.start();
    }

    function setSound(on) {
      sound.on = on;
      try { localStorage.setItem(SOUND_KEY, on ? 'on' : 'off'); } catch (e) { /* private mode */ }
      syncSoundUI();
      if (!imm.open || imm.closing) return;
      if (on) soundUp(); else soundDown();
    }

    document.addEventListener('visibilitychange', () => {
      if (!sound.ac) return;
      if (document.hidden) sound.ac.suspend().catch(() => {});
      else if (imm.open && sound.on) sound.ac.resume().catch(() => {});
    });

    // -----------------------------------------------------------------------
    // Session control
    // -----------------------------------------------------------------------
    function setDot(idx) {
      dots.forEach((d) => d.classList.toggle('active', parseInt(d.dataset.step, 10) === idx));
      immDots.forEach((d, i) => d.classList.toggle('active', i === idx));
    }

    const LABELS = ['Inhale Slowly', 'Hold Gently', 'Exhale & Release', 'Rest in Stillness'];

    function enter(idx, secs) {
      S.phase = idx;
      setDot(idx);
      if (phaseEl) phaseEl.textContent = LABELS[idx];
      immPhase.textContent = LABELS[idx];
      immEl.style.setProperty('--phase-accent', ACCENT.d[idx]);
      pavilion.style.setProperty('--phase-accent', ACCENT[isDark() ? 'd' : 'l'][idx]);
      setPalette(idx, Math.min(1.4, secs * 0.6));
      playChime(CHIME_FOR_PHASE[idx]);
      if (idx === 0) { spawnRipple(-1, 0); spawnRipple(-1, 0.28); }
      if (idx === 2) { spawnRipple(1, 0); spawnRipple(1, 0.28); }
      if (countTween) countTween.kill();
      const o = { t: secs };
      if (countEl) countEl.textContent = secs + 's remaining';
      immCount.textContent = secs + 's remaining';
      countTween = gsap.to(o, {
        t: 0,
        duration: secs,
        ease: 'none',
        onUpdate: () => {
          const txt = Math.max(1, Math.ceil(o.t)) + 's remaining';
          if (countEl) countEl.textContent = txt;
          immCount.textContent = txt;
        }
      });
    }

    function cycleDone() {
      S.cycles++;
      burst();
      spawnRipple(1, 0.1);
      const label = S.cycles === 1 ? '1 calm breath' : S.cycles + ' calm breaths';
      immCycles.textContent = label;
      immCycles.classList.add('show');
      if (cyclesEl) {
        cyclesEl.textContent = label;
        cyclesEl.classList.add('show');
      }
    }

    function begin() {
      const [inh, h1, exh, h2] = pattern;
      const total = inh + h1 + exh + h2;
      marks = [0, inh / total, (inh + h1) / total, (inh + h1 + exh) / total];
      S.mode = 'run';
      S.cp = 0;
      tl = gsap.timeline({ repeat: -1, onRepeat: cycleDone });
      tl.fromTo(S, { cp: 0 }, { cp: 1, duration: total, ease: 'none' }, 0);
      let t = 0;
      tl.call(enter, [0, inh], t);
      tl.fromTo(S, { b: 0 }, { b: 1, duration: inh, ease: 'sine.inOut' }, t);
      t += inh;
      if (h1 > 0) { tl.call(enter, [1, h1], t); t += h1; }
      tl.call(enter, [2, exh], t);
      tl.fromTo(S, { b: 1 }, { b: 0, duration: exh, ease: 'sine.inOut' }, t);
      t += exh;
      if (h2 > 0) { tl.call(enter, [3, h2], t); }
    }

    function start() {
      if (tl) tl.kill();
      if (countTween) countTween.kill();
      S.cycles = 0;
      if (cyclesEl) { cyclesEl.textContent = ''; cyclesEl.classList.remove('show'); }
      immCycles.textContent = '';
      immCycles.classList.remove('show');
      immPhase.textContent = 'Get comfortable';
      immCount.textContent = '';
      openImm();
      S.mode = 'lead';
      if (btnLabel) btnLabel.textContent = 'Pause Breathing Session';
      if (btn) btn.setAttribute('aria-pressed', 'true');
      gsap.killTweensOf(S, 'b');
      gsap.to(S, { b: 0, duration: 0.5, ease: 'sine.out', onComplete: () => { if (S.mode === 'lead') begin(); } });
    }

    function stop() {
      if (tl) tl.kill();
      if (countTween) countTween.kill();
      tl = null;
      S.mode = 'idle';
      S.phase = -1;
      setDot(-1);
      setPalette('idle', 1.2);
      if (btnLabel) btnLabel.textContent = 'Begin Breathing Session';
      if (btn) btn.setAttribute('aria-pressed', 'false');
      if (phaseEl) phaseEl.textContent = 'Ready to Breathe';
      if (countEl) countEl.textContent = 'Select a rhythm and press begin';
      if (cyclesEl) { cyclesEl.textContent = ''; cyclesEl.classList.remove('show'); }
      closeImm();
    }

    // -----------------------------------------------------------------------
    // Full screen open / close
    // -----------------------------------------------------------------------
    function wake() {
      immEl.classList.remove('calm');
      clearTimeout(imm.calmT);
      imm.calmT = setTimeout(() => immEl.classList.add('calm'), 4200);
    }

    function onKey(e) {
      if (!imm.open || imm.closing) return;
      wake();
      if (e.key === 'Escape') { e.preventDefault(); stop(); return; }
      if ((e.key === 'm' || e.key === 'M') && !immSound.hidden) { setSound(!sound.on); return; }
      if (e.key === 'Tab') {
        const items = [immClose, immSound, immEnd].filter((el) => !el.hidden);
        const i = items.indexOf(document.activeElement);
        e.preventDefault();
        items[(i + (e.shiftKey ? -1 : 1) + items.length) % items.length].focus();
      }
    }

    function openImm() {
      clearTimeout(imm.closeT);
      imm.closing = false;
      if (imm.open) { wake(); return; }
      imm.prevFocus = document.activeElement;
      // a fresh copy of the lotus icon for the core
      immCore.innerHTML = '';
      if (lotus) {
        const lc = lotus.cloneNode(true);
        lc.removeAttribute('id');
        immCore.appendChild(lc);
        setImmLotusScale = gsap.quickSetter(lc, 'scale');
      }
      sizeImm();
      imm.open = true;
      S.immIntro = 0;
      immEl.hidden = false;
      void immEl.offsetWidth;
      immEl.classList.add('open');
      html.classList.add('breath-lock');
      if (window.__lenis && window.__lenis.stop) window.__lenis.stop();
      gsap.to(S, { immIntro: 1, duration: reduce ? 0.01 : 2.6, ease: 'expo.out', overwrite: true });
      wake();
      soundUp();
      setTimeout(() => immClose.focus({ preventScroll: true }), 80);
      document.addEventListener('keydown', onKey);
      window.addEventListener('resize', sizeImm);
      // real browser full screen where it is supported (desktop); the overlay already fills the page elsewhere
      if (!coarse && immEl.requestFullscreen) {
        immEl.requestFullscreen({ navigationUI: 'hide' }).then(() => { imm.fs = true; }).catch(() => {});
      }
    }

    function closeImm() {
      if (!imm.open || imm.closing) return;
      imm.closing = true;
      clearTimeout(imm.calmT);
      soundDown();
      immEl.classList.remove('open', 'calm');
      gsap.to(S, { immIntro: 0, duration: reduce ? 0.01 : 0.9, ease: 'sine.in', overwrite: true });
      if (imm.fs && document.fullscreenElement) { imm.fs = false; document.exitFullscreen().catch(() => {}); }
      imm.fs = false;
      document.removeEventListener('keydown', onKey);
      window.removeEventListener('resize', sizeImm);
      imm.closeT = setTimeout(() => {
        imm.open = false;
        imm.closing = false;
        immEl.hidden = true;
        html.classList.remove('breath-lock');
        if (window.__lenis && window.__lenis.start) window.__lenis.start();
        if (imm.prevFocus && imm.prevFocus.focus) imm.prevFocus.focus({ preventScroll: true });
      }, reduce ? 50 : 950);
    }

    immEl.addEventListener('pointermove', wake);
    immEl.addEventListener('pointerdown', wake);
    immEl.addEventListener('wheel', (e) => e.preventDefault(), { passive: false });
    immEl.addEventListener('touchmove', (e) => e.preventDefault(), { passive: false });
    immClose.addEventListener('click', () => stop());
    immEnd.addEventListener('click', () => stop());
    immSound.addEventListener('click', () => setSound(!sound.on));
    // start fetching the small sound files as soon as the visitor shows interest in Begin
    if (btn) {
      btn.addEventListener('pointerenter', () => { if (sound.on) loadSounds(); }, { once: true });
      btn.addEventListener('focus', () => { if (sound.on) loadSounds(); }, { once: true });
    }
    document.addEventListener('fullscreenchange', () => {
      // the visitor left browser full screen (for example with Esc): end the session too
      if (!document.fullscreenElement && imm.fs && imm.open && !imm.closing) { imm.fs = false; stop(); }
    });

    const isActive = () => S.mode !== 'idle';

    if (btn) btn.addEventListener('click', () => (isActive() ? stop() : start()));

    pills.forEach((pill) => {
      pill.addEventListener('click', () => {
        pills.forEach((p) => { p.classList.remove('active'); p.setAttribute('aria-selected', 'false'); });
        pill.classList.add('active');
        pill.setAttribute('aria-selected', 'true');
        pattern = pill.dataset.pattern.split(',').map(Number);
        if (isActive()) start();
      });
    });

    window.MHA = window.MHA || {};
    window.MHA.breath = { start: start, stop: stop, isActive: isActive, unlock: unlockSound };
  }
})();
