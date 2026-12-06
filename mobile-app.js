/* ==========================================================================
   MENTAL HEALTH APP — LIVE NATIVE-GRADE MOBILE ENGINE
   120fps GPU GSAP Animations · Web Audio Synth · Full localStorage State
   ========================================================================== */

(function () {
  'use strict';

  // Ensure GSAP defaults to GPU-composited transforms for 120fps fluidity
  gsap.config({ force3D: true });

  const STORAGE_KEY = 'mha_sanctuary_v1';
  const TODAY_ISO = new Date().toISOString().slice(0, 10);

  const DEFAULT_RITUALS = [
    { id: 'r1', title: '2-Minute Morning Breath', sub: 'Steady your nervous system' },
    { id: 'r2', title: 'Look Up at the Sky', sub: 'Take 30 seconds away from screens' },
    { id: 'r3', title: 'Release One Heavy Thought', sub: 'Float a worry away in Release' },
    { id: 'r4', title: 'Evening Gratitude Spark', sub: 'Save one quiet line in Journal' }
  ];

  const PROMPTS = [
    'What felt lighter today, even for a moment?',
    'Name one quiet thing you noticed with your senses today.',
    'If you spoke to yourself like a dear friend right now, what would you say?',
    'What is one boundary that protected your peace today?',
    'Which small moment today are you secretly grateful for?',
    'What can you gently leave behind before tomorrow begins?',
    'Where in your body are you holding tension — and what happens when you exhale?'
  ];

  const AFFIRMATIONS = [
    'You don’t have to carry that anymore.',
    'The sky is wide enough to hold this for you.',
    'Exhale slowly. You are lighter already.',
    'Released with kindness. Return to this breath.'
  ];

  const THEMES = {
    dawn: { name: 'Dawn Calm', bg: '#fdf8f5', stops: ['#E06D7A', '#E59365', '#7D6FD8'] },
    forest: { name: 'Forest Stillness', bg: '#f2faf5', stops: ['#257D63', '#48A784', '#C29B52'] },
    dusk: { name: 'Golden Dusk', bg: '#fbf2ee', stops: ['#DE6D4D', '#CF5786', '#6D5EC4'] },
    midnight: { name: 'Midnight Sanctuary', bg: '#0a0d1a', stops: ['#5EEAD4', '#A78BFA', '#F472B6'] }
  };
  const THEME_ORDER = ['dawn', 'forest', 'dusk', 'midnight'];

  // -------------------------------------------------------------------------
  // 1. PERSISTENT LOCALSTORAGE STATE
  // -------------------------------------------------------------------------
  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        return {
          userName: parsed.userName || 'Friend',
          theme: parsed.theme || 'midnight',
          streak: parsed.streak || 1,
          lastVisitDate: parsed.lastVisitDate || TODAY_ISO,
          moodHistory: parsed.moodHistory || {},
          ritualsDone: parsed.ritualsDone || {},
          totalBreaths: parsed.totalBreaths || 0,
          releasedCount: parsed.releasedCount || 0,
          soundMix: parsed.soundMix || { rain: 65, wind: 40, pad: 50, chimes: 35 },
          journal: Array.isArray(parsed.journal) ? parsed.journal : [],
          nutritionByDate: parsed.nutritionByDate || {}
        };
      }
    } catch (e) {
      // Fallback to defaults if storage unavailable
    }
    return {
      userName: 'Friend',
      theme: 'midnight',
      streak: 1,
      lastVisitDate: TODAY_ISO,
      moodHistory: {},
      ritualsDone: {},
      totalBreaths: 0,
      releasedCount: 0,
      soundMix: { rain: 65, wind: 40, pad: 50, chimes: 35 },
      journal: [],
      nutritionByDate: {}
    };
  }

  let state = loadState();

  // Update daily streak if user returns on a new day
  if (state.lastVisitDate !== TODAY_ISO) {
    const prev = new Date(state.lastVisitDate);
    const curr = new Date(TODAY_ISO);
    const diffDays = Math.round((curr - prev) / 86400000);
    state.streak = diffDays === 1 ? state.streak + 1 : 1;
    state.lastVisitDate = TODAY_ISO;
  }

  function saveState() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (e) {
      // Ignore quota errors
    }
    syncStatsUI();
  }

  // -------------------------------------------------------------------------
  // 2. AUTO-FIT SVG HYDRATION (ZERO CLIPPING, CONSISTENT STROKE WEIGHT)
  // -------------------------------------------------------------------------
  function fitSvgViewBox(svgEl) {
    try {
      const bbox = svgEl.getBBox();
      if (!bbox || bbox.width === 0 || bbox.height === 0) return;
      const maxDim = Math.max(bbox.width, bbox.height);
      const pad = maxDim * 0.16;
      const size = maxDim + pad * 2;
      const cx = bbox.x + bbox.width / 2;
      const cy = bbox.y + bbox.height / 2;
      svgEl.setAttribute('viewBox', `${(cx - size / 2).toFixed(2)} ${(cy - size / 2).toFixed(2)} ${size.toFixed(2)} ${size.toFixed(2)}`);
      svgEl.setAttribute('preserveAspectRatio', 'xMidYMid meet');
    } catch (e) {
      // Element may be in an inactive tab; refitted on tab reveal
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

  // Retired lily-pad lotus (art 78) always resolves to the symmetric "bloom" mark.
  const RETIRED_ART = { 78: 'bloom' };

  function hydrateSvg(svgEl) {
    let artId = svgEl.getAttribute('data-art');
    if (RETIRED_ART[artId]) {
      artId = RETIRED_ART[artId];
      svgEl.setAttribute('data-art', artId);
    }
    const gradId = svgEl.getAttribute('data-grad') || 'grad-theme';
    const raw = window.SVG_LIBRARY && window.SVG_LIBRARY[artId];
    if (!raw) return;
    svgEl.innerHTML = raw;
    svgEl.querySelectorAll('.svg-stroke').forEach((n) => {
      n.setAttribute('stroke', `url(#${gradId})`);
    });
    fitSvgViewBox(svgEl);
    watchOpticalStroke(svgEl);
  }

  function hydrateAll(scope = document) {
    scope.querySelectorAll('svg.art-svg[data-art]').forEach(hydrateSvg);
  }

  hydrateAll(document);

  // -------------------------------------------------------------------------
  // 3. TOAST FEEDBACK HELPER
  // -------------------------------------------------------------------------
  const toastEl = document.getElementById('appToast');
  let toastTimer = null;

  // Colorful SVG icons from assets/icons (no emoji glyphs anywhere in the UI)
  function uiIcon(name) {
    return `<img class="ui-icon" src="assets/icons/${name}.svg" alt="" aria-hidden="true">`;
  }

  function foodIcon(item) {
    if (item.icon) return item.icon;
    const known = MIND_FOODS.find((f) => f.name === item.name);
    if (known) return known.icon;
    return item.sodium > 500 ? 'interdiction' : 'apple';
  }

  function showToast(msg, icon) {
    if (!toastEl) return;
    toastEl.textContent = '';
    if (icon) toastEl.insertAdjacentHTML('beforeend', uiIcon(icon) + ' ');
    toastEl.appendChild(document.createTextNode(msg));
    clearTimeout(toastTimer);
    gsap.killTweensOf(toastEl);
    gsap.fromTo(
      toastEl,
      { opacity: 0, y: -16, scale: 0.94 },
      { opacity: 1, y: 0, scale: 1, duration: 0.35, ease: 'back.out(1.6)' }
    );
    toastTimer = setTimeout(() => {
      gsap.to(toastEl, { opacity: 0, y: -12, duration: 0.3, ease: 'power2.in' });
    }, 2200);
  }

  // -------------------------------------------------------------------------
  // 4. ATMOSPHERE THEME ENGINE (PERSISTED)
  // -------------------------------------------------------------------------
  const stop1 = document.getElementById('gt-stop-1');
  const stop2 = document.getElementById('gt-stop-2');
  const stop3 = document.getElementById('gt-stop-3');
  const metaTheme = document.getElementById('metaThemeColor');

  function applyTheme(key, announce = false) {
    const cfg = THEMES[key] || THEMES.dawn;
    state.theme = key;
    document.documentElement.setAttribute('data-theme', key);
    if (metaTheme) metaTheme.setAttribute('content', cfg.bg);

    gsap.to(stop1, { attr: { 'stop-color': cfg.stops[0] }, duration: 0.65, ease: 'power2.out' });
    gsap.to(stop2, { attr: { 'stop-color': cfg.stops[1] }, duration: 0.65, ease: 'power2.out' });
    gsap.to(stop3, { attr: { 'stop-color': cfg.stops[2] }, duration: 0.65, ease: 'power2.out' });

    document.querySelectorAll('.atmo-card-btn').forEach((b) => {
      b.classList.toggle('active', b.dataset.setTheme === key);
    });

    saveState();
    if (announce) showToast(`Atmosphere · ${cfg.name}`);
  }

  document.getElementById('atmoCycleBtn').addEventListener('click', () => {
    const nextIdx = (THEME_ORDER.indexOf(state.theme) + 1) % THEME_ORDER.length;
    applyTheme(THEME_ORDER[nextIdx], true);
  });

  document.querySelectorAll('.atmo-card-btn').forEach((btn) => {
    btn.addEventListener('click', () => applyTheme(btn.dataset.setTheme, true));
  });

  // Living GPU Aurora Orbs
  gsap.to('.a-orb-1', { x: 45, y: 35, scale: 1.12, duration: 12, repeat: -1, yoyo: true, ease: 'sine.inOut' });
  gsap.to('.a-orb-2', { x: -45, y: 40, scale: 1.14, duration: 15, repeat: -1, yoyo: true, ease: 'sine.inOut' });
  gsap.to('.a-orb-3', { x: 35, y: -35, scale: 1.1, duration: 17, repeat: -1, yoyo: true, ease: 'sine.inOut' });

  // -------------------------------------------------------------------------
  // 5. NATIVE 120FPS TAB NAVIGATION
  // -------------------------------------------------------------------------
  const TAB_TITLES = {
    today: 'Today',
    breathe: 'Breathe',
    release: 'Release',
    nutrition: 'Nourish',
    sounds: 'Soundscapes',
    journal: 'Journal & Insights'
  };
  const topbarTitle = document.getElementById('topbarTitle');
  let activeTab = 'today';

  function switchTab(tabKey) {
    if (tabKey === activeTab) return;
    const prevScreen = document.getElementById(`screen-${activeTab}`);
    const nextScreen = document.getElementById(`screen-${tabKey}`);
    if (!nextScreen) return;

    activeTab = tabKey;
    topbarTitle.textContent = TAB_TITLES[tabKey] || 'Sanctuary';

    document.querySelectorAll('.tab-btn').forEach((btn) => {
      const isMatch = btn.dataset.tab === tabKey;
      btn.classList.toggle('active', isMatch);
      btn.setAttribute('aria-selected', String(isMatch));
      if (isMatch) {
        gsap.fromTo(btn.querySelector('.tab-icon'), { scale: 0.82 }, { scale: 1, duration: 0.4, ease: 'back.out(2.2)' });
      }
    });

    if (prevScreen) prevScreen.classList.remove('active');
    nextScreen.classList.add('active');
    nextScreen.scrollTop = 0;

    // Fit SVGs inside newly visible screen (so getBBox works accurately!)
    nextScreen.querySelectorAll('svg.art-svg[data-art]').forEach(fitSvgViewBox);

    // Silky 120fps native spring entrance
    gsap.fromTo(
      nextScreen,
      { opacity: 0, y: 18 },
      { opacity: 1, y: 0, duration: 0.36, ease: 'power3.out', clearProps: 'transform' }
    );
  }

  document.querySelectorAll('.tab-btn').forEach((btn) => {
    btn.addEventListener('click', () => switchTab(btn.dataset.tab));
  });

  document.querySelectorAll('[data-goto]').forEach((btn) => {
    btn.addEventListener('click', () => switchTab(btn.dataset.goto));
  });

  // -------------------------------------------------------------------------
  // 6. SCREEN 1: TODAY — GREETING, INNER WEATHER & DAILY RITUALS
  // -------------------------------------------------------------------------
  const hour = new Date().getHours();
  document.getElementById('timeGreeting').textContent =
    hour < 12 ? 'Good morning,' : hour < 18 ? 'Good afternoon,' : 'Good evening,';

  const dateFmt = new Intl.DateTimeFormat('en-US', { weekday: 'long', month: 'short', day: 'numeric' }).format(new Date());
  document.getElementById('todayDateLabel').textContent = dateFmt.toUpperCase();

  const userNameDisplay = document.getElementById('userNameDisplay');
  userNameDisplay.textContent = state.userName;

  document.getElementById('nameEditBtn').addEventListener('click', () => {
    const updated = window.prompt('What should your sanctuary call you?', state.userName);
    if (updated && updated.trim()) {
      state.userName = updated.trim().slice(0, 24);
      userNameDisplay.textContent = state.userName;
      saveState();
      showToast(`Welcome home, ${state.userName}`);
    }
  });

  // Living pulse on Today's Sky Hero SVG
  gsap.to('#todayWeatherSvg', {
    scale: 1.08,
    y: -3,
    duration: 2.8,
    repeat: -1,
    yoyo: true,
    ease: 'sine.inOut'
  });

  function renderTodayWeather() {
    const entry = state.moodHistory[TODAY_ISO];
    const svgEl = document.getElementById('todayWeatherSvg');
    const badge = document.getElementById('todayWeatherBadge');
    const headline = document.getElementById('todayWeatherHeadline');
    const suggestion = document.getElementById('todayWeatherSuggestion');

    document.querySelectorAll('.w-tile').forEach((t) => {
      t.classList.toggle('active', Boolean(entry && t.dataset.mood === entry.mood));
    });

    if (entry) {
      svgEl.setAttribute('data-art', entry.art);
      svgEl.setAttribute('data-grad', entry.grad);
      hydrateSvg(svgEl);
      badge.textContent = `TODAY'S SKY · LOGGED`;
      headline.textContent = `Feeling ${entry.mood}`;
      suggestion.textContent = entry.tip;
    }
  }

  document.querySelectorAll('.w-tile').forEach((tile) => {
    tile.addEventListener('click', () => {
      const moodData = {
        mood: tile.dataset.mood,
        art: tile.dataset.art,
        grad: tile.dataset.grad,
        tip: tile.dataset.tip,
        time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      };
      state.moodHistory[TODAY_ISO] = moodData;
      if (tile.dataset.theme) applyTheme(tile.dataset.theme, false);
      renderTodayWeather();
      saveState();

      gsap.fromTo('#skyHeroCard', { scale: 0.96 }, { scale: 1, duration: 0.45, ease: 'elastic.out(1, 0.55)' });
      showToast(`Inner weather saved · ${moodData.mood}`);
    });
  });

  // Daily Rituals Checklist (persisted per date)
  function renderRituals() {
    const doneIds = state.ritualsDone[TODAY_ISO] || [];
    const listEl = document.getElementById('ritualList');
    const count = doneIds.length;
    document.getElementById('ritualProgressLabel').textContent = `${count} / ${DEFAULT_RITUALS.length} done`;
    document.getElementById('ritualBarFill').style.width = `${(count / DEFAULT_RITUALS.length) * 100}%`;

    listEl.innerHTML = DEFAULT_RITUALS.map((r) => {
      const isDone = doneIds.includes(r.id);
      return `
        <button class="ritual-item ${isDone ? 'done' : ''}" data-rid="${r.id}" type="button">
          <span class="ritual-check">${isDone ? uiIcon('star') : ''}</span>
          <span class="ritual-text">
            <strong>${r.title}</strong>
            <span>${r.sub}</span>
          </span>
        </button>
      `;
    }).join('');

    listEl.querySelectorAll('.ritual-item').forEach((btn) => {
      btn.addEventListener('click', () => {
        const rid = btn.dataset.rid;
        const curr = new Set(state.ritualsDone[TODAY_ISO] || []);
        if (curr.has(rid)) {
          curr.delete(rid);
        } else {
          curr.add(rid);
          showToast('Ritual completed', 'star');
        }
        state.ritualsDone[TODAY_ISO] = [...curr];
        saveState();
        renderRituals();
      });
    });
  }

  // -------------------------------------------------------------------------
  // 7. WEB AUDIO ENGINE (CHIMES + 4-CHANNEL REALTIME SOUNDSCAPE SYNTH)
  // -------------------------------------------------------------------------
  let audioCtx = null;
  function getAudioCtx() {
    if (!audioCtx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) audioCtx = new AC();
    }
    if (audioCtx && audioCtx.state === 'suspended') {
      audioCtx.resume();
    }
    return audioCtx;
  }

  // Soft warm sine bell chime for breathing phase transitions
  function playBreathChime(freq = 432) {
    const ctx = getAudioCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, now);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(0.09, now + 0.06);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 1.4);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 1.45);
  }

  // 4-Channel Real-Time Ambient Soundscape Synthesizer
  let soundPlaying = false;
  let soundNodes = null;
  let chimeInterval = null;

  function createNoiseBuffer(ctx, type = 'pink') {
    const len = ctx.sampleRate * 3;
    const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    let b0 = 0, b1 = 0, b2 = 0, lastOut = 0;
    for (let i = 0; i < len; i++) {
      const white = Math.random() * 2 - 1;
      if (type === 'pink') {
        b0 = 0.99765 * b0 + white * 0.099046;
        b1 = 0.963 * b1 + white * 0.2965164;
        b2 = 0.57 * b2 + white * 1.0526913;
        data[i] = (b0 + b1 + b2 + white * 0.1848) * 0.06;
      } else {
        // Brown noise for deep alpine wind
        data[i] = (lastOut + 0.02 * white) / 1.02;
        lastOut = data[i];
        data[i] *= 0.25;
      }
    }
    return buffer;
  }

  function startSoundscape() {
    const ctx = getAudioCtx();
    if (!ctx) return;

    // 1. Soft Rain (Pink noise + bandpass)
    const rainSrc = ctx.createBufferSource();
    rainSrc.buffer = createNoiseBuffer(ctx, 'pink');
    rainSrc.loop = true;
    const rainFilter = ctx.createBiquadFilter();
    rainFilter.type = 'bandpass';
    rainFilter.frequency.value = 1100;
    const rainGain = ctx.createGain();
    rainGain.gain.value = (state.soundMix.rain / 100) * 0.35;
    rainSrc.connect(rainFilter).connect(rainGain).connect(ctx.destination);
    rainSrc.start();

    // 2. Alpine Wind (Brown noise + gentle lowpass)
    const windSrc = ctx.createBufferSource();
    windSrc.buffer = createNoiseBuffer(ctx, 'brown');
    windSrc.loop = true;
    const windFilter = ctx.createBiquadFilter();
    windFilter.type = 'lowpass';
    windFilter.frequency.value = 380;
    const windGain = ctx.createGain();
    windGain.gain.value = (state.soundMix.wind / 100) * 0.45;
    windSrc.connect(windFilter).connect(windGain).connect(ctx.destination);
    windSrc.start();

    // 3. Warm 432Hz Harmonic Pad (two detuned gentle sine waves)
    const padOsc1 = ctx.createOscillator();
    const padOsc2 = ctx.createOscillator();
    padOsc1.type = 'sine';
    padOsc2.type = 'sine';
    padOsc1.frequency.value = 216;
    padOsc2.frequency.value = 324;
    const padGain = ctx.createGain();
    padGain.gain.value = (state.soundMix.pad / 100) * 0.065;
    padOsc1.connect(padGain);
    padOsc2.connect(padGain);
    padGain.connect(ctx.destination);
    padOsc1.start();
    padOsc2.start();

    // 4. Starlight Chimes (random gentle pentatonic notes)
    const pentatonic = [528, 594, 660, 792, 880];
    chimeInterval = setInterval(() => {
      if (!soundPlaying || state.soundMix.chimes <= 2) return;
      const note = pentatonic[Math.floor(Math.random() * pentatonic.length)];
      const now = ctx.currentTime;
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.type = 'sine';
      o.frequency.value = note;
      const amp = (state.soundMix.chimes / 100) * 0.055;
      g.gain.setValueAtTime(0.0001, now);
      g.gain.exponentialRampToValueAtTime(amp, now + 0.08);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 2.4);
      o.connect(g).connect(ctx.destination);
      o.start(now);
      o.stop(now + 2.5);
    }, 3200);

    soundNodes = { rainSrc, windSrc, padOsc1, padOsc2, rainGain, windGain, padGain };
    soundPlaying = true;
    document.getElementById('soundMasterLabel').innerHTML = `${uiIcon('audio')} Pause Soundscape`;

    // Animate sound wave rings at 120fps
    gsap.to('.sw-1', { scale: 1.25, opacity: 0.55, duration: 2.2, repeat: -1, yoyo: true, ease: 'sine.inOut' });
    gsap.to('.sw-2', { scale: 1.32, opacity: 0.4, duration: 2.8, delay: 0.4, repeat: -1, yoyo: true, ease: 'sine.inOut' });
  }

  function stopSoundscape() {
    if (soundNodes) {
      try {
        soundNodes.rainSrc.stop();
        soundNodes.windSrc.stop();
        soundNodes.padOsc1.stop();
        soundNodes.padOsc2.stop();
      } catch (e) { }
      soundNodes = null;
    }
    clearInterval(chimeInterval);
    soundPlaying = false;
    document.getElementById('soundMasterLabel').innerHTML = `${uiIcon('right')} Play Soundscape`;
    gsap.killTweensOf(['.sw-1', '.sw-2']);
    gsap.to(['.sw-1', '.sw-2'], { scale: 1, opacity: 0.25, duration: 0.5 });
  }

  document.getElementById('soundMasterBtn').addEventListener('click', () => {
    if (soundPlaying) stopSoundscape();
    else startSoundscape();
  });

  ['rain', 'wind', 'pad', 'chimes'].forEach((ch) => {
    const slider = document.getElementById(`slider-${ch}`);
    const label = document.getElementById(`val-${ch}`);
    slider.value = state.soundMix[ch];
    label.textContent = `${state.soundMix[ch]}%`;

    slider.addEventListener('input', () => {
      const val = parseInt(slider.value, 10);
      state.soundMix[ch] = val;
      label.textContent = `${val}%`;
      if (soundNodes) {
        if (ch === 'rain') soundNodes.rainGain.gain.value = (val / 100) * 0.35;
        if (ch === 'wind') soundNodes.windGain.gain.value = (val / 100) * 0.45;
        if (ch === 'pad') soundNodes.padGain.gain.value = (val / 100) * 0.065;
      }
      saveState();
    });
  });

  // -------------------------------------------------------------------------
  // 8. SCREEN 2: 120FPS KINETIC BREATHING ENGINE
  // -------------------------------------------------------------------------
  const APP_ARC_LEN = 728.85;
  const appArc = document.getElementById('appBreathArc');
  const appPhaseEl = document.getElementById('appBreathPhase');
  const appTimerEl = document.getElementById('appBreathTimer');
  const appStartBtn = document.getElementById('appBreathStartBtn');
  const appBtnText = document.getElementById('appBreathBtnText');
  const hudSteps = document.querySelectorAll('.hud-step');

  let breathRunning = false;
  let chimeEnabled = true;
  let breathPattern = [4, 4, 4, 4];
  let breathTl = null;

  gsap.to('#appSunHalo', { rotation: 360, duration: 48, repeat: -1, ease: 'none' });
  const idleBreathTl = gsap.timeline({ repeat: -1, yoyo: true });
  idleBreathTl
    .to('#appCoreDisc', { scale: 1.05, duration: 3.2, ease: 'sine.inOut' }, 0)
    .to('#appLotusWrap', { scale: 1.08, duration: 3.2, ease: 'sine.inOut' }, 0);

  function setHudStep(idx) {
    hudSteps.forEach((s) => s.classList.toggle('active', parseInt(s.dataset.step, 10) === idx));
  }

  function runCountdown(label, sec, stepIdx, chimeFreq) {
    setHudStep(stepIdx);
    appPhaseEl.textContent = label;
    if (chimeEnabled && chimeFreq) playBreathChime(chimeFreq);
    const obj = { t: sec };
    appTimerEl.textContent = `${sec}s`;
    gsap.to(obj, {
      t: 1,
      duration: sec,
      ease: 'none',
      onUpdate: () => {
        if (breathRunning) appTimerEl.textContent = `${Math.ceil(obj.t)}s`;
      }
    });
  }

  function startAppBreath() {
    idleBreathTl.pause();
    if (breathTl) breathTl.kill();
    breathRunning = true;
    appBtnText.textContent = 'Pause Breathing';

    const [inhale, hold1, exhale, hold2] = breathPattern;
    breathTl = gsap.timeline({
      repeat: -1,
      onRepeat: () => {
        state.totalBreaths += 1;
        saveState();
      }
    });

    breathTl.call(() => runCountdown('Inhale Slowly', inhale, 0, 432));
    breathTl.fromTo(appArc, { strokeDashoffset: APP_ARC_LEN }, { strokeDashoffset: 0, duration: inhale, ease: 'sine.inOut' }, '<');
    breathTl.to('#appCoreDisc', { scale: 1.2, duration: inhale, ease: 'sine.inOut' }, '<');
    breathTl.to('#appLotusWrap', { scale: 1.18, duration: inhale, ease: 'sine.inOut' }, '<');
    breathTl.to('#appSunHalo', { scale: 1.12, opacity: 0.54, duration: inhale, ease: 'sine.inOut' }, '<');
    breathTl.to('#appBreathGlow', { scale: 1.48, opacity: 0.48, duration: inhale, ease: 'sine.inOut' }, '<');

    if (hold1 > 0) {
      breathTl.call(() => runCountdown('Hold Gently', hold1, 1, 528));
      breathTl.to('#appBreathGlow', { opacity: 0.54, duration: hold1, ease: 'sine.inOut' });
    }

    breathTl.call(() => runCountdown('Exhale & Soften', exhale, 2, 396));
    breathTl.to(appArc, { strokeDashoffset: APP_ARC_LEN, duration: exhale, ease: 'sine.inOut' }, '<');
    breathTl.to('#appCoreDisc', { scale: 0.95, duration: exhale, ease: 'sine.inOut' }, '<');
    breathTl.to('#appLotusWrap', { scale: 0.94, duration: exhale, ease: 'sine.inOut' }, '<');
    breathTl.to('#appSunHalo', { scale: 0.95, opacity: 0.28, duration: exhale, ease: 'sine.inOut' }, '<');
    breathTl.to('#appBreathGlow', { scale: 0.95, opacity: 0.2, duration: exhale, ease: 'sine.inOut' }, '<');

    if (hold2 > 0) {
      breathTl.call(() => runCountdown('Rest Still', hold2, 3, 0));
      breathTl.to('#appLotusWrap', { scale: 0.96, duration: hold2, ease: 'sine.inOut' });
    }
  }

  function stopAppBreath() {
    breathRunning = false;
    if (breathTl) breathTl.kill();
    setHudStep(-1);
    appBtnText.textContent = 'Start Breathing';
    appPhaseEl.textContent = 'Ready';
    appTimerEl.textContent = 'Tap start to begin your calm';
    gsap.to(appArc, { strokeDashoffset: APP_ARC_LEN, duration: 0.5 });
    gsap.to(['#appCoreDisc', '#appLotusWrap', '#appSunHalo', '#appBreathGlow'], {
      scale: 1,
      duration: 0.65,
      ease: 'power2.out',
      onComplete: () => idleBreathTl.restart()
    });
  }

  appStartBtn.addEventListener('click', () => {
    if (breathRunning) stopAppBreath();
    else startAppBreath();
  });

  document.getElementById('chimeToggleBtn').addEventListener('click', function () {
    chimeEnabled = !chimeEnabled;
    this.classList.toggle('active', chimeEnabled);
    this.querySelector('span:last-child').textContent = chimeEnabled ? 'Chime On' : 'Muted';
    if (chimeEnabled) playBreathChime(528);
  });

  document.querySelectorAll('.r-pill').forEach((pill) => {
    pill.addEventListener('click', () => {
      document.querySelectorAll('.r-pill').forEach((p) => p.classList.remove('active'));
      pill.classList.add('active');
      breathPattern = pill.dataset.pattern.split(',').map(Number);
      if (breathRunning) startAppBreath();
    });
  });

  // -------------------------------------------------------------------------
  // 9. SCREEN 3: INTERACTIVE SKY VESSEL THOUGHT RELEASE
  // -------------------------------------------------------------------------
  const vesselCarrier = document.getElementById('vesselCarrier');
  const activeVesselSvg = document.getElementById('activeVesselSvg');
  const vesselThoughtTag = document.getElementById('vesselThoughtTag');
  const thoughtInput = document.getElementById('thoughtInput');
  const releaseAffirmation = document.getElementById('releaseAffirmation');
  let isLaunching = false;

  // Ambient bob for the waiting vessel + drifting clouds
  const vesselIdle = gsap.to(vesselCarrier, {
    y: -12,
    rotation: 3,
    duration: 3.2,
    repeat: -1,
    yoyo: true,
    ease: 'sine.inOut'
  });
  gsap.to('.sky-cloud-l', { x: 24, duration: 8, repeat: -1, yoyo: true, ease: 'sine.inOut' });
  gsap.to('.sky-cloud-r', { x: -24, duration: 9, repeat: -1, yoyo: true, ease: 'sine.inOut' });

  thoughtInput.addEventListener('input', () => {
    const txt = thoughtInput.value.trim();
    vesselThoughtTag.textContent = txt || 'Ready to lift';
  });

  document.querySelectorAll('.v-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.v-btn').forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      activeVesselSvg.setAttribute('data-art', btn.dataset.art);
      hydrateSvg(activeVesselSvg);
      gsap.fromTo(vesselCarrier, { scale: 0.85 }, { scale: 1, duration: 0.45, ease: 'back.out(2)' });
    });
  });

  document.getElementById('releaseLaunchBtn').addEventListener('click', () => {
    if (isLaunching) return;
    const worry = thoughtInput.value.trim();
    if (!worry) {
      showToast('Write a thought first to release it');
      thoughtInput.focus();
      return;
    }

    isLaunching = true;
    vesselIdle.pause();
    vesselThoughtTag.textContent = worry;
    playBreathChime(528);

    const aff = AFFIRMATIONS[state.releasedCount % AFFIRMATIONS.length];
    releaseAffirmation.textContent = aff;

    const tl = gsap.timeline({
      onComplete: () => {
        state.releasedCount += 1;
        thoughtInput.value = '';
        vesselThoughtTag.textContent = 'Ready to lift';
        saveState();

        gsap.set(vesselCarrier, { y: 40, x: 0, scale: 0.85, rotation: 0, opacity: 0 });
        gsap.to(vesselCarrier, {
          y: 0,
          scale: 1,
          opacity: 1,
          duration: 0.75,
          ease: 'back.out(1.4)',
          onComplete: () => {
            isLaunching = false;
            vesselIdle.restart();
          }
        });
      }
    });

    tl.to(vesselCarrier, { scale: 1.08, duration: 0.3, ease: 'power2.out' })
      .to(vesselCarrier, {
        y: -260,
        x: 24,
        rotation: -12,
        scale: 0.55,
        opacity: 0,
        duration: 2.1,
        ease: 'power2.in'
      })
      .fromTo(releaseAffirmation, { opacity: 0, y: 12 }, { opacity: 1, y: 0, duration: 0.7, ease: 'power2.out' }, '-=0.9')
      .to(releaseAffirmation, { opacity: 0, duration: 0.6, delay: 1.3 });
  });

  // -------------------------------------------------------------------------
  // 9B. SCREEN 4: NOURISH — EVIDENCE-BASED MIND-PEACE FOOD & SODIUM TRACKER
  // -------------------------------------------------------------------------
  const MIND_FOODS = [
    { id: 'f1', icon: 'clean-water', name: 'Wild Salmon', sodium: 65, tag: 'omega3', tags: ['omega3', 'low-sodium'], benefit: 'EPA/DHA · Neuro-calm', score: 18 },
    { id: 'f2', icon: 'leaf', name: 'Spinach & Seeds', sodium: 70, tag: 'magnesium', tags: ['magnesium', 'low-sodium'], benefit: 'Magnesium · Cortisol balance', score: 16 },
    { id: 'f3', icon: 'intestines', name: 'Kefir & Berries', sodium: 95, tag: 'gut', tags: ['gut', 'low-sodium'], benefit: 'Psychobiotics · Gut-brain', score: 16 },
    { id: 'f4', icon: 'brain', name: 'Unsalted Walnuts', sodium: 5, tag: 'omega3', tags: ['omega3', 'low-sodium', 'magnesium'], benefit: 'Plant ALA · Ultra-low Na', score: 15 },
    { id: 'f5', icon: 'biological-heart', name: 'Avocado & Olive Oil', sodium: 10, tag: 'low-sodium', tags: ['low-sodium', 'magnesium'], benefit: 'Potassium · Steady BP', score: 14 },
    { id: 'f6', icon: 'stomach', name: 'Steel-Cut Oats', sodium: 15, tag: 'gut', tags: ['gut', 'low-sodium'], benefit: 'Prebiotic fiber · Even glucose', score: 14 },
    { id: 'f7', icon: 'coffee-mug', name: 'Chamomile Tea', sodium: 0, tag: 'sleep', tags: ['sleep', 'low-sodium'], benefit: 'Apigenin · Sleep calm', score: 12 },
    { id: 'f8', icon: 'heart', name: '70%+ Dark Cocoa', sodium: 12, tag: 'magnesium', tags: ['magnesium', 'low-sodium'], benefit: 'Polyphenols · Magnesium', score: 12 },
    { id: 'f9', icon: 'erlenmeyer-flask', name: 'Kimchi / Kraut', sodium: 280, tag: 'gut', tags: ['gut'], benefit: 'Live ferments · Watch Na', score: 12 },
    { id: 'f10', icon: 'shopping-bag', name: 'Salty Takeout Meal', sodium: 1150, tag: 'alert', tags: ['all'], benefit: 'High Na · Track honestly', score: -15 }
  ];

  let activeFoodFilter = 'all';

  function getTodayNutrition() {
    if (!state.nutritionByDate[TODAY_ISO]) {
      state.nutritionByDate[TODAY_ISO] = { foods: [], water: 0, caffeineCutoff: false };
    }
    return state.nutritionByDate[TODAY_ISO];
  }

  function renderFoodPicker() {
    const grid = document.getElementById('foodPickerGrid');
    if (!grid) return;
    const list =
      activeFoodFilter === 'all'
        ? MIND_FOODS
        : MIND_FOODS.filter((f) => f.tags.includes(activeFoodFilter));

    grid.innerHTML = list
      .map(
        (f) => `
      <button class="fp-card" data-fid="${f.id}" type="button">
        <div class="fp-head">
          <span class="fp-emoji">${uiIcon(f.icon)}</span>
          <span class="fp-na ${f.sodium > 400 ? 'high-na' : ''}">${f.sodium} mg Na</span>
        </div>
        <strong>${f.name}</strong>
        <span class="fp-benefit">${f.benefit}</span>
      </button>
    `
      )
      .join('');

    grid.querySelectorAll('.fp-card').forEach((btn) => {
      btn.addEventListener('click', () => {
        const food = MIND_FOODS.find((x) => x.id === btn.dataset.fid);
        if (!food) return;
        const todayN = getTodayNutrition();
        todayN.foods.unshift({
          uid: String(Date.now() + Math.random()),
          icon: food.icon,
          name: food.name,
          sodium: food.sodium,
          benefit: food.benefit,
          score: food.score,
          time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
        });
        saveState();
        renderNutritionUI();
        showToast(`Logged ${food.name} (${food.sodium} mg Na)`);
      });
    });
  }

  function renderNutritionUI() {
    const todayN = getTodayNutrition();
    const totalSodium = todayN.foods.reduce((sum, item) => sum + (item.sodium || 0), 0);

    // Compute Mind-Peace Nutrition Score (0 - 100)
    let rawScore = 0;
    rawScore += todayN.foods.reduce((sum, item) => sum + (item.score || 10), 0);
    rawScore += Math.min(todayN.water, 8) * 3; // up to 24 pts for hydration
    if (todayN.caffeineCutoff) rawScore += 14;
    if (totalSodium > 2000) rawScore -= 25;
    else if (totalSodium > 1500) rawScore -= 10;
    const score = Math.max(0, Math.min(100, Math.round(rawScore)));

    // Animate circular score ring
    const RING_LEN = 289.03;
    const arc = document.getElementById('nutriScoreArc');
    if (arc) {
      gsap.to(arc, {
        strokeDashoffset: RING_LEN - (RING_LEN * score) / 100,
        duration: 0.7,
        ease: 'power2.out'
      });
    }
    document.getElementById('nutriScoreNum').textContent = String(score);

    const statusEl = document.getElementById('nutriScoreStatus');
    const hintEl = document.getElementById('nutriScoreHint');
    if (todayN.foods.length === 0 && todayN.water === 0) {
      statusEl.textContent = 'Start logging today';
      hintEl.textContent = 'Log calming whole foods, stay under 1,500–2,000 mg sodium, and hydrate.';
    } else if (totalSodium > 2000) {
      statusEl.textContent = 'High Sodium Alert';
      hintEl.textContent = 'Balance the rest of today with potassium-rich greens, berries, and water.';
    } else if (score >= 70) {
      statusEl.textContent = 'Deep Vascular Calm';
      hintEl.textContent = 'Optimal DASH/SMILES rhythm — steady blood pressure and brain-calming nutrients.';
    } else {
      statusEl.textContent = 'Steady Nourishment';
      hintEl.textContent = 'Add magnesium, omega-3s, or fermented foods to boost gut-brain calm.';
    }

    // Sodium Guardrail Bar (0 -> 2000 mg scale; 75% marker = AHA 1500 mg)
    const sodiumFill = document.getElementById('sodiumBarFill');
    const sodiumReadout = document.getElementById('sodiumReadout');
    const pct = Math.min(100, (totalSodium / 2000) * 100);
    sodiumFill.style.width = `${pct}%`;
    sodiumFill.classList.remove('warn', 'high');
    sodiumReadout.classList.remove('warn', 'high');
    if (totalSodium > 2000) {
      sodiumFill.classList.add('high');
      sodiumReadout.classList.add('high');
      sodiumReadout.textContent = `${totalSodium.toLocaleString()} mg · Over WHO limit`;
    } else if (totalSodium > 1500) {
      sodiumFill.classList.add('warn');
      sodiumReadout.classList.add('warn');
      sodiumReadout.textContent = `${totalSodium.toLocaleString()} mg · Above AHA ideal`;
    } else {
      sodiumReadout.textContent = `${totalSodium.toLocaleString()} / 1,500 mg ideal`;
    }

    // Hydration & Caffeine Cutoff
    document.getElementById('waterCountLabel').textContent = `${todayN.water} / 8 cups`;
    const caffBtn = document.getElementById('caffeineCutoffBtn');
    const caffLbl = document.getElementById('caffeineStatusLabel');
    caffBtn.classList.toggle('active', Boolean(todayN.caffeineCutoff));
    caffLbl.innerHTML = todayN.caffeineCutoff ? `${uiIcon('owl')} Kept today` : 'Tap if kept';

    // Today's Logged Foods List
    document.getElementById('loggedFoodCount').textContent = `${todayN.foods.length} ${todayN.foods.length === 1 ? 'item' : 'items'}`;
    const listEl = document.getElementById('foodLogList');
    if (!todayN.foods.length) {
      listEl.innerHTML = `<div class="empty-state">Tap any brain-calming food above to log today's nourishment.</div>`;
    } else {
      listEl.innerHTML = todayN.foods
        .map(
          (item) => `
        <div class="flog-item">
          <div class="flog-left">
            <span class="fp-emoji">${uiIcon(foodIcon(item))}</span>
            <div>
              <strong>${item.name.replace(/</g, '&lt;')}</strong>
              <span>${item.sodium} mg Na · ${item.benefit} · ${item.time}</span>
            </div>
          </div>
          <button class="flog-del" data-fdel="${item.uid}" type="button" aria-label="Remove ${item.name.replace(/"/g, '&quot;')}">${uiIcon('x-button')}</button>
        </div>
      `
        )
        .join('');

      listEl.querySelectorAll('.flog-del').forEach((btn) => {
        btn.addEventListener('click', () => {
          todayN.foods = todayN.foods.filter((x) => x.uid !== btn.dataset.fdel);
          saveState();
          renderNutritionUI();
        });
      });
    }
  }

  document.querySelectorAll('.ff-pill').forEach((pill) => {
    pill.addEventListener('click', () => {
      document.querySelectorAll('.ff-pill').forEach((p) => p.classList.remove('active'));
      pill.classList.add('active');
      activeFoodFilter = pill.dataset.filter;
      renderFoodPicker();
    });
  });

  document.getElementById('waterPlusBtn').addEventListener('click', () => {
    const todayN = getTodayNutrition();
    if (todayN.water < 16) todayN.water += 1;
    saveState();
    renderNutritionUI();
    showToast(`${todayN.water} cups logged`, 'drop');
  });

  document.getElementById('waterMinusBtn').addEventListener('click', () => {
    const todayN = getTodayNutrition();
    if (todayN.water > 0) todayN.water -= 1;
    saveState();
    renderNutritionUI();
  });

  document.getElementById('caffeineCutoffBtn').addEventListener('click', () => {
    const todayN = getTodayNutrition();
    todayN.caffeineCutoff = !todayN.caffeineCutoff;
    saveState();
    renderNutritionUI();
    showToast(todayN.caffeineCutoff ? 'Sleep-safe caffeine cutoff kept!' : 'Caffeine cutoff unchecked', todayN.caffeineCutoff ? 'owl' : '');
  });

  document.getElementById('customFoodForm').addEventListener('submit', (e) => {
    e.preventDefault();
    const nameEl = document.getElementById('cfName');
    const sodEl = document.getElementById('cfSodium');
    const name = nameEl.value.trim();
    const sodium = Math.max(0, parseInt(sodEl.value || '0', 10));
    if (!name) return;

    const todayN = getTodayNutrition();
    todayN.foods.unshift({
      uid: String(Date.now() + Math.random()),
      icon: sodium > 500 ? 'interdiction' : 'apple',
      name,
      sodium,
      benefit: sodium <= 200 ? 'Low-Sodium Custom' : 'Custom Meal',
      score: sodium > 600 ? -8 : 12,
      time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    });
    nameEl.value = '';
    sodEl.value = '120';
    saveState();
    renderNutritionUI();
    showToast(`Added ${name} (${sodium} mg Na)`);
  });

  // -------------------------------------------------------------------------
  // 10. SCREEN 5: JOURNAL, INSIGHTS & DATA EXPORT/RESET
  // -------------------------------------------------------------------------
  let promptIdx = 0;
  const promptTextEl = document.getElementById('journalPromptText');
  const journalTextarea = document.getElementById('journalTextarea');

  document.getElementById('shufflePromptBtn').addEventListener('click', () => {
    promptIdx = (promptIdx + 1) % PROMPTS.length;
    gsap.fromTo(promptTextEl, { opacity: 0, y: 8 }, { opacity: 1, y: 0, duration: 0.35 });
    promptTextEl.textContent = PROMPTS[promptIdx];
  });

  function renderJournal() {
    const list = document.getElementById('journalEntriesList');
    if (!state.journal.length) {
      list.innerHTML = `<div class="empty-state">Your saved reflections will appear here privately on this device.</div>`;
      return;
    }

    list.innerHTML = state.journal
      .map(
        (item) => `
      <article class="entry-card">
        <div class="entry-head">
          <span>${item.date} · <span class="entry-mood-pill">${item.mood}</span></span>
          <button class="entry-delete-btn" data-del-id="${item.id}" type="button">Delete</button>
        </div>
        <div class="entry-prompt-mini">${item.prompt}</div>
        <p class="entry-body">${item.text.replace(/</g, '&lt;')}</p>
      </article>
    `
      )
      .join('');

    list.querySelectorAll('.entry-delete-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.journal = state.journal.filter((j) => j.id !== btn.dataset.delId);
        saveState();
        renderJournal();
        showToast('Reflection removed');
      });
    });
  }

  document.getElementById('saveJournalBtn').addEventListener('click', () => {
    const txt = journalTextarea.value.trim();
    if (!txt) {
      showToast('Write a few words first');
      journalTextarea.focus();
      return;
    }
    const todayMood = state.moodHistory[TODAY_ISO]?.mood || 'Peaceful';
    state.journal.unshift({
      id: String(Date.now()),
      date: new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' }).format(new Date()),
      mood: todayMood,
      prompt: promptTextEl.textContent,
      text: txt
    });
    journalTextarea.value = '';
    saveState();
    renderJournal();
    showToast('Reflection saved locally', 'note-edit');
  });

  document.getElementById('exportDataBtn').addEventListener('click', () => {
    const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `mental-health-app-sanctuary-${TODAY_ISO}.json`;
    a.click();
    URL.revokeObjectURL(url);
    showToast('Sanctuary data exported');
  });

  document.getElementById('resetDataBtn').addEventListener('click', () => {
    if (!window.confirm('Clear all saved check-ins, rituals, and reflections from this device?')) return;
    localStorage.removeItem(STORAGE_KEY);
    state = loadState();
    applyTheme('midnight', false);
    renderTodayWeather();
    renderRituals();
    renderNutritionUI();
    renderJournal();
    syncStatsUI();
    showToast('Local data reset');
  });

  function syncStatsUI() {
    document.getElementById('homeStreakChip').innerHTML = `${uiIcon('prize')} ${state.streak} day streak`;
    document.getElementById('totalBreathsDisplay').textContent = `${state.totalBreaths} cycles`;
    document.getElementById('releasedCountDisplay').textContent = String(state.releasedCount);
    document.getElementById('statStreak').textContent = String(state.streak);
    document.getElementById('statBreaths').textContent = String(state.totalBreaths);
    document.getElementById('statReleased').textContent = String(state.releasedCount);
    document.getElementById('statEntries').textContent = String(state.journal.length);
  }

  // Initial Hydration & Render
  applyTheme(state.theme, false);
  renderTodayWeather();
  renderRituals();
  renderFoodPicker();
  renderNutritionUI();
  renderJournal();
  syncStatsUI();

  // Support deep-linking straight to a tab (e.g., mobile-app.html#nutrition)
  const initialHash = window.location.hash.replace('#', '');
  if (initialHash && TAB_TITLES[initialHash]) {
    switchTab(initialHash);
  }
})();
