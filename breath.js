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
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    // -----------------------------------------------------------------------
    // State
    // -----------------------------------------------------------------------
    const S = {
      b: 0.3,        // breath fill, 0..1
      cp: 0,         // progress through the current cycle, 0..1
      intro: 0,      // entrance, 0..1
      mode: 'idle',  // idle | lead | run
      phase: -1,
      cycles: 0
    };
    let pattern = [4, 4, 4, 4];
    let marks = [0, 0.25, 0.5, 0.75];
    let tl = null;
    let countTween = null;
    let visible = false;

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

    const isDark = () => html.getAttribute('data-theme') === 'midnight';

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

      // core disc + lotus follow the breath
      const intro = S.intro;
      const coreS = (0.96 + 0.22 * b) * (0.72 + 0.28 * intro);
      setCoreScale(coreS);
      setCoreOpacity(Math.min(1, intro * 1.6));
      if (setLotusScale) setLotusScale(0.94 + 0.2 * b);

      ctx.clearRect(0, 0, SIZE, SIZE);
      if (intro <= 0.01) return;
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

      // 4. ripples: gather inward on the inhale, flow outward on the exhale
      for (let i = ripples.length - 1; i >= 0; i--) {
        const rp = ripples[i];
        const age = now - rp.t0;
        if (age < 0) continue;
        const k = age / 2.8;
        if (k >= 1) { ripples.splice(i, 1); continue; }
        const e = 1 - Math.pow(1 - k, 3);
        const rad = rp.dir > 0 ? 96 + (268 - 96) * e : 268 - (268 - 100) * e;
        ctx.strokeStyle = col(rp.dir > 0 ? 1 : 0, 0.5 * Math.pow(1 - k, 1.4));
        ctx.lineWidth = 1.6 * (1 - k) + 0.4;
        ctx.beginPath(); ctx.arc(C, C, rad, 0, TAU); ctx.stroke();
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
    }

    // draw only while the stage is on screen
    const tick = (time) => { if (visible) render(time); };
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
    // Session control
    // -----------------------------------------------------------------------
    function setDot(idx) {
      dots.forEach((d) => d.classList.toggle('active', parseInt(d.dataset.step, 10) === idx));
    }

    const LABELS = ['Inhale Slowly', 'Hold Gently', 'Exhale & Release', 'Rest in Stillness'];

    function enter(idx, secs) {
      S.phase = idx;
      setDot(idx);
      if (phaseEl) phaseEl.textContent = LABELS[idx];
      pavilion.style.setProperty('--phase-accent', ACCENT[isDark() ? 'd' : 'l'][idx]);
      setPalette(idx, Math.min(1.4, secs * 0.6));
      if (idx === 0) { spawnRipple(-1, 0); spawnRipple(-1, 0.28); }
      if (idx === 2) { spawnRipple(1, 0); spawnRipple(1, 0.28); }
      if (countTween) countTween.kill();
      const o = { t: secs };
      if (countEl) countEl.textContent = secs + 's remaining';
      countTween = gsap.to(o, {
        t: 0,
        duration: secs,
        ease: 'none',
        onUpdate: () => { if (countEl) countEl.textContent = Math.max(1, Math.ceil(o.t)) + 's remaining'; }
      });
    }

    function cycleDone() {
      S.cycles++;
      burst();
      spawnRipple(1, 0.1);
      if (cyclesEl) {
        cyclesEl.textContent = S.cycles === 1 ? '1 calm breath' : S.cycles + ' calm breaths';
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
    }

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
    window.MHA.breath = { start: start, stop: stop, isActive: isActive };
  }
})();
