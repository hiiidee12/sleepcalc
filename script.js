/* ============================================
   SleepCalc — Sleep Cycle Calculator Logic
   ============================================ */

(function () {
  'use strict';

  // --- Constants ---
  const CYCLE_MINUTES = 90;
  const FALL_ASLEEP_MINUTES = 14;
  const STORAGE_KEY = 'sleepcalc_prefs';

  const QUALITY_MAP = {
    3: { stars: '★★☆☆☆', label: 'Minimum', color: '#e74c3c' },
    4: { stars: '★★★☆☆', label: 'Good', color: '#f39c12' },
    5: { stars: '★★★★☆', label: 'Great', color: '#2ecc71' },
    6: { stars: '★★★★★', label: 'Optimal', color: '#27ae60' }
  };

  const SLEEP_TIPS = [
    "Keep your bedroom cool — around 65°F (18°C) is ideal for most people. Your body temperature naturally drops during sleep.",
    "Avoid screens 30-60 minutes before bed. Blue light suppresses melatonin, the hormone that signals your body it's time to sleep.",
    "Try the 4-7-8 breathing technique: inhale for 4 seconds, hold for 7, exhale for 8. It helps calm your nervous system.",
    "Consistency is king. Going to bed and waking up at the same time every day — even weekends — regulates your circadian rhythm.",
    "Caffeine has a half-life of ~5 hours. That afternoon coffee at 3pm means half the caffeine is still in you at 8pm.",
    "A warm shower 1-2 hours before bed helps. The post-shower temperature drop mimics your body's natural pre-sleep cooling.",
    "Your bed should be for sleep only. Working or watching TV in bed trains your brain to associate it with wakefulness.",
    "Try journaling before bed. Writing down tomorrow's to-dos or today's worries helps your brain 'let go' of them.",
    "Natural light exposure in the morning helps set your circadian clock. Try to get 10-15 minutes of sunlight after waking.",
    "Napping after 3pm can disrupt nighttime sleep. If you must nap, keep it under 20 minutes.",
    "Magnesium-rich foods like almonds, bananas, and spinach can promote relaxation and better sleep quality.",
    "White noise or nature sounds can mask disruptive environmental noises and help you fall asleep faster."
  ];

  // --- Moon Phase Calculation ---
  function getMoonPhase() {
    const now = new Date();
    const year = now.getFullYear();
    const month = now.getMonth() + 1;
    const day = now.getDate();

    // Simple moon phase calculation
    let c = Math.floor(365.25 * year);
    let e = Math.floor(30.6 * month);
    const jd = c + e + day - 694039.09;
    const phase = jd / 29.5305882;
    const frac = phase - Math.floor(phase);

    if (frac < 0.0625) return { icon: '🌑', name: 'New Moon' };
    if (frac < 0.1875) return { icon: '🌒', name: 'Waxing Crescent' };
    if (frac < 0.3125) return { icon: '🌓', name: 'First Quarter' };
    if (frac < 0.4375) return { icon: '🌔', name: 'Waxing Gibbous' };
    if (frac < 0.5625) return { icon: '🌕', name: 'Full Moon' };
    if (frac < 0.6875) return { icon: '🌖', name: 'Waning Gibbous' };
    if (frac < 0.8125) return { icon: '🌗', name: 'Last Quarter' };
    if (frac < 0.9375) return { icon: '🌘', name: 'Waning Crescent' };
    return { icon: '🌑', name: 'New Moon' };
  }

  // --- Daily Sleep Tip ---
  function getDailyTip() {
    const today = new Date();
    const dayOfYear = Math.floor((today - new Date(today.getFullYear(), 0, 0)) / 86400000);
    return SLEEP_TIPS[dayOfYear % SLEEP_TIPS.length];
  }

  // --- Create Stars ---
  function createStars() {
    const container = document.getElementById('stars');
    const starCount = window.innerWidth < 600 ? 80 : 150;
    const fragment = document.createDocumentFragment();

    for (let i = 0; i < starCount; i++) {
      const star = document.createElement('div');
      const size = Math.random();
      let className = 'star ';
      if (size < 0.5) className += 'star-tiny';
      else if (size < 0.8) className += 'star-small';
      else if (size < 0.95) className += 'star-medium';
      else className += 'star-bright';

      star.className = className;
      star.style.left = Math.random() * 100 + '%';
      star.style.top = Math.random() * 100 + '%';
      star.style.setProperty('--duration', (2 + Math.random() * 4) + 's');
      star.style.setProperty('--delay', (Math.random() * 5) + 's');
      fragment.appendChild(star);
    }

    container.appendChild(fragment);
  }

  // --- Time Helpers ---
  function formatTime12(hour24, minute) {
    const ampm = hour24 >= 12 ? 'PM' : 'AM';
    let h = hour24 % 12;
    if (h === 0) h = 12;
    const m = String(minute).padStart(2, '0');
    return { time: `${h}:${m}`, ampm };
  }

  function to24Hour(hour12, ampm) {
    if (ampm === 'AM' && hour12 === 12) return 0;
    if (ampm === 'PM' && hour12 !== 12) return hour12 + 12;
    return hour12;
  }

  // --- Calculate Sleep Times (wake up mode) ---
  function calcSleepTimes(wakeHour24, wakeMinute) {
    const results = [];
    const wakeDate = new Date();
    wakeDate.setHours(wakeHour24, wakeMinute, 0, 0);

    for (let cycles = 6; cycles >= 3; cycles--) {
      const sleepMinutes = cycles * CYCLE_MINUTES + FALL_ASLEEP_MINUTES;
      const sleepDate = new Date(wakeDate.getTime() - sleepMinutes * 60000);
      const formatted = formatTime12(sleepDate.getHours(), sleepDate.getMinutes());

      results.push({
        time: formatted.time,
        ampm: formatted.ampm,
        cycles: cycles,
        quality: QUALITY_MAP[cycles],
        hours: (cycles * CYCLE_MINUTES / 60).toFixed(1)
      });
    }

    return results;
  }

  // --- Calculate Wake Times (sleep now mode) ---
  function calcWakeTimes() {
    const now = new Date();
    const results = [];
    // Add fall-asleep time
    const fallAsleepDate = new Date(now.getTime() + FALL_ASLEEP_MINUTES * 60000);

    for (let cycles = 3; cycles <= 6; cycles++) {
      const wakeMinutes = cycles * CYCLE_MINUTES;
      const wakeDate = new Date(fallAsleepDate.getTime() + wakeMinutes * 60000);
      const formatted = formatTime12(wakeDate.getHours(), wakeDate.getMinutes());

      results.push({
        time: formatted.time,
        ampm: formatted.ampm,
        cycles: cycles,
        quality: QUALITY_MAP[cycles],
        hours: (cycles * CYCLE_MINUTES / 60).toFixed(1)
      });
    }

    return results;
  }

  // --- Render Results ---
  function renderResults(results, isWakeUpMode) {
    const grid = document.getElementById('resultsGrid');
    const resultsSection = document.getElementById('results');
    const title = document.getElementById('resultsTitle');
    const note = document.getElementById('resultsNote');

    grid.innerHTML = '';

    title.textContent = isWakeUpMode
      ? '🛏️ Go to Bed at These Times'
      : '⏰ Recommended Wake-Up Times';

    note.textContent = isWakeUpMode
      ? 'Each time includes 14 minutes to fall asleep. Choose one and rest easy!'
      : 'Wake up at the end of a cycle for maximum freshness. Sweet dreams!';

    results.forEach((r, i) => {
      const card = document.createElement('div');
      card.className = 'result-card' + (r.cycles === 5 ? ' recommended' : '');
      card.style.animationDelay = (i * 0.1) + 's';

      card.innerHTML = `
        <span class="result-badge">Best</span>
        <div class="result-time">${r.time}</div>
        <div class="result-ampm">${r.ampm}</div>
        <div class="result-cycles"><strong>${r.cycles}</strong> sleep cycles · ${r.hours}h</div>
        <div class="result-quality">
          <span class="quality-stars">${r.quality.stars}</span>
          <span class="quality-label">${r.quality.label}</span>
        </div>
      `;

      grid.appendChild(card);
    });

    resultsSection.classList.remove('hidden');
    resultsSection.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }

  // --- Update Current Time Display ---
  function updateCurrentTime() {
    const el = document.getElementById('currentTime');
    const now = new Date();
    const formatted = formatTime12(now.getHours(), now.getMinutes());
    el.textContent = `${formatted.time} ${formatted.ampm}`;
  }

  // --- localStorage ---
  function savePreferences(hour, minute, ampm, mode) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({ hour, minute, ampm, mode }));
    } catch (e) { /* ignore */ }
  }

  function loadPreferences() {
    try {
      const data = JSON.parse(localStorage.getItem(STORAGE_KEY));
      return data || null;
    } catch (e) {
      return null;
    }
  }

  // --- Input State ---
  let state = {
    mode: 'wakeUp',
    hour: 7,
    minute: 0,
    ampm: 'AM'
  };

  // --- DOM References ---
  const els = {};

  function cacheDom() {
    els.modeWakeUp = document.getElementById('modeWakeUp');
    els.modeSleepNow = document.getElementById('modeSleepNow');
    els.wakeUpSection = document.getElementById('wakeUpSection');
    els.sleepNowSection = document.getElementById('sleepNowSection');
    els.hourInput = document.getElementById('hourInput');
    els.minInput = document.getElementById('minInput');
    els.amBtn = document.getElementById('amBtn');
    els.pmBtn = document.getElementById('pmBtn');
    els.calculateBtn = document.getElementById('calculateBtn');
    els.calculateNowBtn = document.getElementById('calculateNowBtn');
    els.results = document.getElementById('results');
    els.moonPhaseIcon = document.getElementById('moonPhaseIcon');
    els.moonPhaseText = document.getElementById('moonPhaseText');
    els.tipText = document.getElementById('tipText');
  }

  // --- Event Handlers ---
  function setMode(mode) {
    state.mode = mode;

    els.modeWakeUp.classList.toggle('active', mode === 'wakeUp');
    els.modeSleepNow.classList.toggle('active', mode === 'sleepNow');
    els.wakeUpSection.classList.toggle('hidden', mode !== 'wakeUp');
    els.sleepNowSection.classList.toggle('hidden', mode !== 'sleepNow');
    els.results.classList.add('hidden');

    if (mode === 'sleepNow') {
      updateCurrentTime();
    }
  }

  function setTimeFromInputs() {
    let h = parseInt(els.hourInput.value) || 1;
    let m = parseInt(els.minInput.value) || 0;
    if (h < 1) h = 1;
    if (h > 12) h = 12;
    if (m < 0) m = 0;
    if (m > 59) m = 59;
    state.hour = h;
    state.minute = m;
    els.hourInput.value = h;
    els.minInput.value = String(m).padStart(2, '0');
  }

  function setAmpm(ampm) {
    state.ampm = ampm;
    els.amBtn.classList.toggle('active', ampm === 'AM');
    els.pmBtn.classList.toggle('active', ampm === 'PM');
  }

  function adjustHour(delta) {
    setTimeFromInputs();
    let h = state.hour + delta;
    if (h > 12) h = 1;
    if (h < 1) h = 12;
    state.hour = h;
    els.hourInput.value = h;
  }

  function adjustMin(delta) {
    setTimeFromInputs();
    let m = state.minute + delta;
    if (m > 59) m = 0;
    if (m < 0) m = 55;
    state.minute = m;
    els.minInput.value = String(m).padStart(2, '0');
  }

  function handleCalculate() {
    setTimeFromInputs();
    const hour24 = to24Hour(state.hour, state.ampm);
    const results = calcSleepTimes(hour24, state.minute);
    renderResults(results, true);
    savePreferences(state.hour, state.minute, state.ampm, state.mode);
  }

  function handleCalculateNow() {
    const results = calcWakeTimes();
    renderResults(results, false);
    savePreferences(state.hour, state.minute, state.ampm, state.mode);
  }

  // --- Initialize ---
  function init() {
    cacheDom();
    createStars();

    // Moon phase
    const moon = getMoonPhase();
    els.moonPhaseIcon.textContent = moon.icon;
    els.moonPhaseText.textContent = moon.name;

    // Daily tip
    els.tipText.textContent = getDailyTip();

    // Load preferences
    const prefs = loadPreferences();
    if (prefs) {
      state.hour = prefs.hour || 7;
      state.minute = prefs.minute || 0;
      state.ampm = prefs.ampm || 'AM';
      els.hourInput.value = state.hour;
      els.minInput.value = String(state.minute).padStart(2, '0');
      setAmpm(state.ampm);
      if (prefs.mode === 'sleepNow') {
        setMode('sleepNow');
      }
    }

    // Mode buttons
    els.modeWakeUp.addEventListener('click', () => setMode('wakeUp'));
    els.modeSleepNow.addEventListener('click', () => setMode('sleepNow'));

    // Time arrows
    document.getElementById('hourUp').addEventListener('click', () => adjustHour(1));
    document.getElementById('hourDown').addEventListener('click', () => adjustHour(-1));
    document.getElementById('minUp').addEventListener('click', () => adjustMin(5));
    document.getElementById('minDown').addEventListener('click', () => adjustMin(-5));

    // AM/PM
    els.amBtn.addEventListener('click', () => setAmpm('AM'));
    els.pmBtn.addEventListener('click', () => setAmpm('PM'));

    // Input validation
    els.hourInput.addEventListener('change', setTimeFromInputs);
    els.minInput.addEventListener('change', setTimeFromInputs);
    els.hourInput.addEventListener('blur', setTimeFromInputs);
    els.minInput.addEventListener('blur', setTimeFromInputs);

    // Calculate buttons
    els.calculateBtn.addEventListener('click', handleCalculate);
    els.calculateNowBtn.addEventListener('click', handleCalculateNow);

    // Update current time display periodically
    if (state.mode === 'sleepNow') {
      updateCurrentTime();
    }
    setInterval(() => {
      if (state.mode === 'sleepNow') {
        updateCurrentTime();
      }
    }, 10000);

    // Keyboard support for time inputs
    els.hourInput.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowUp') { e.preventDefault(); adjustHour(1); }
      if (e.key === 'ArrowDown') { e.preventDefault(); adjustHour(-1); }
    });

    els.minInput.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowUp') { e.preventDefault(); adjustMin(1); }
      if (e.key === 'ArrowDown') { e.preventDefault(); adjustMin(-1); }
    });
  }

  // Run when DOM is ready
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
