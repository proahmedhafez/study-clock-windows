/* ============================================================
   الساعة — app shell, state, sheets
   ============================================================ */
'use strict';

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));

/* ---------------------------------------------------------------- state */
const DEFAULTS = {
  settings: {
    hour24: false,
    showHours: true,
    showMinutes: true,
    showSeconds: true,
    showDays: true,
    night: 'off',
    tickMode: 'off',
    tickSound: 'tick',
    displayAwake: true,
    alwaysOnTop: false,
    face: 0
  },
  subjects: [],
  exam: { name: '', iso: '' },
  studyLog: {},
  pomo: { focusMin: 25, breakMin: 5, remaining: 25 * 60, running: false, phase: 'focus', session: 1 },
  sounds: { master: 0.7, rain: { on: false, vol: 0.55 }, nature: { on: false, vol: 0.5 }, water: { on: false, vol: 0.5 }, fire: { on: false, vol: 0.5 } }
};

const STORE_KEY = 'saa.state.v1';

function deepMerge(base, patch) {
  const out = Array.isArray(base) ? base.slice() : { ...base };
  for (const k of Object.keys(patch || {})) {
    const v = patch[k];
    if (v && typeof v === 'object' && !Array.isArray(v) && base && typeof base[k] === 'object' && !Array.isArray(base[k])) {
      out[k] = deepMerge(base[k], v);
    } else {
      out[k] = v;
    }
  }
  return out;
}

let state = deepMerge(DEFAULTS, {});
try {
  const raw = localStorage.getItem(STORE_KEY);
  if (raw) state = deepMerge(DEFAULTS, JSON.parse(raw));
} catch (_) {}

let saveTimer = null;
function save() {
  clearTimeout(saveTimer);
  saveTimer = setTimeout(() => {
    try { localStorage.setItem(STORE_KEY, JSON.stringify(state)); } catch (_) {}
  }, 180);
}

const todayKey = (d = new Date()) => `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
function studyToday() {
  return state.studyLog[todayKey()] || 0;
}

/* ---------------------------------------------------------------- toast */
let toastTimer = null;
function toast(msg) {
  const t = $('#toast');
  t.textContent = msg;
  t.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.classList.remove('show'), 2100);
}

/* ---------------------------------------------------------------- audio */
const engine = new SoundEngine();
engine.state.master = state.sounds.master;
['rain', 'nature', 'water', 'fire'].forEach((id) => { engine.state[id] = { ...state.sounds[id] }; });
engine.tick.mode = state.settings.tickMode;
engine.tick.sound = state.settings.tickSound;

let audioReady = false;
async function initAudio() {
  if (audioReady) return;
  audioReady = true;
  try {
    await engine.preload();
    ['rain', 'nature', 'water', 'fire'].forEach((id) => {
      if (state.sounds[id].on) engine.startLoop(id);
    });
    if (state.settings.tickMode !== 'off') engine.setTick(state.settings.tickMode, state.settings.tickSound);
  } catch (e) {
    audioReady = false;
    toast('الصوت مش جاهز، حاول تاني');
  }
}
document.addEventListener('pointerdown', initAudio, { once: true });
document.addEventListener('keydown', initAudio, { once: true });

/* ---------------------------------------------------------------- dock */
const ICONS = {
  clock: '<svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.5"><circle cx="10" cy="10" r="7.2"/><path d="M10 6.2V10l2.6 1.7" stroke-linecap="round"/></svg>',
  timer: '<svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.5"><circle cx="10" cy="11" r="6.4"/><path d="M10 7.6V11l2.2 1.4M7.6 2.6h4.8" stroke-linecap="round"/></svg>',
  sounds: '<svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M4 8v4h2.6L11 15.4V4.6L6.6 8H4z" stroke-linejoin="round"/><path d="M14 7.4a3.6 3.6 0 010 5.2" stroke-linecap="round"/></svg>',
  subjects: '<svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M4 4.6h5.2a1.8 1.8 0 011.8 1.8V16a1.4 1.4 0 00-1.4-1.4H4z" stroke-linejoin="round"/><path d="M16 4.6h-5.2A1.8 1.8 0 009 6.4V16a1.4 1.4 0 011.4-1.4H16z" stroke-linejoin="round"/></svg>',
  settings: '<svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.5"><circle cx="10" cy="10" r="2.6"/><path d="M10 3.2v1.6M10 15.2v1.6M3.2 10h1.6M15.2 10h1.6M5.2 5.2l1.1 1.1M13.7 13.7l1.1 1.1M14.8 5.2l-1.1 1.1M6.3 13.7l-1.1 1.1" stroke-linecap="round"/></svg>'
};

const DOCK = [
  { id: 'clock', label: 'الساعة', icon: ICONS.clock },
  { id: 'timer', label: 'المؤقت', icon: ICONS.timer },
  { id: 'sounds', label: 'الأصوات', icon: ICONS.sounds },
  { id: 'subjects', label: 'المواد', icon: ICONS.subjects },
  { id: 'settings', label: 'الإعدادات', icon: ICONS.settings }
];

function buildDock() {
  const dock = $('#dock');
  dock.innerHTML = '';
  DOCK.forEach((d) => {
    const b = document.createElement('button');
    b.className = 'dock-item';
    b.dataset.id = d.id;
    b.innerHTML = `${d.icon}<span>${d.label}</span>`;
    b.addEventListener('click', () => {
      initAudio();
      if (d.id === 'clock') closeSheet();
      else openSheet(d.id);
    });
    dock.appendChild(b);
  });
}

/* ---------------------------------------------------------------- faces */
const track = $('#track');
const dots = $('#face-dots');
const faceName = $('#face-name');
const mounted = [];
let index = 0;

function buildFaces() {
  track.innerHTML = '';
  FACES.forEach((f, i) => {
    const holder = document.createElement('div');
    holder.className = 'face';
    const built = f.build();
    holder.appendChild(built.el);
    track.appendChild(holder);
    mounted.push({ ...built, holder });

    const dot = document.createElement('i');
    dot.addEventListener('click', () => go(i));
    dots.appendChild(dot);
  });
}

function faceState() {
  return {
    ...state.settings,
    subjects: state.subjects,
    exam: state.exam,
    studyToday: studyToday(),
    pomo: { ...state.pomo, session: state.pomo.session }
  };
}

function layoutTrack(offset = 0, animate = true) {
  const w = $('#stage').clientWidth;
  track.style.transition = animate ? 'transform 460ms cubic-bezier(.22,1,.36,1)' : 'none';
  track.style.transform = `translateX(${index * w + offset}px)`;
}

function go(i, animate = true) {
  const n = FACES.length;
  index = ((i % n) + n) % n;
  state.settings.face = index;
  save();
  layoutTrack(0, animate);
  mounted.forEach((m, k) => {
    m.holder.classList.toggle('active', k === index);
    m.holder.classList.toggle('near', Math.abs(k - index) === 1);
  });
  faceName.textContent = FACES[index].name;
  $$('#face-dots i').forEach((d, k) => d.classList.toggle('on', k === index));
  const st = faceState();
  const now = new Date();
  mounted[index].update(now, st);
  if (mounted[(index + 1) % n]) mounted[(index + 1) % n].update(now, st);
  if (mounted[(index - 1 + n) % n]) mounted[(index - 1 + n) % n].update(now, st);
}

/* swipe / drag with a magnetic feel */
function wireSwipe() {
  const stage = $('#stage');
  let down = false, startX = 0, dx = 0, dragging = false, longPress = null, moved = false;

  stage.addEventListener('pointerdown', (e) => {
    if (e.button !== 0) return;
    down = true; startX = e.clientX; dx = 0; dragging = false; moved = false;
    longPress = setTimeout(() => {
      if (!moved) {
        go(0);
        toast('رجعت للساعة');
        longPress = null;
      }
    }, 760);
    stage.setPointerCapture(e.pointerId);
  });

  stage.addEventListener('pointermove', (e) => {
    if (!down) return;
    dx = e.clientX - startX;
    if (Math.abs(dx) > 8) {
      moved = true;
      if (longPress) { clearTimeout(longPress); longPress = null; }
      dragging = true;
      const w = stage.clientWidth;
      // rubber band past the ends
      let eff = dx;
      if ((index === 0 && dx < 0) || (index === FACES.length - 1 && dx > 0)) eff = dx * 0.32;
      layoutTrack(eff, false);
    }
  });

  const end = () => {
    if (!down) return;
    down = false;
    if (longPress) { clearTimeout(longPress); longPress = null; }
    if (!dragging) return;
    dragging = false;
    const w = stage.clientWidth;
    if (dx > w * 0.16) go(index + 1);
    else if (dx < -w * 0.16) go(index - 1);
    else layoutTrack(0, true);
  };
  stage.addEventListener('pointerup', end);
  stage.addEventListener('pointercancel', end);
  stage.addEventListener('pointerleave', end);

  // wheel / trackpad
  let wheelAcc = 0, wheelLock = false;
  stage.addEventListener('wheel', (e) => {
    const d = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY;
    wheelAcc += d;
    if (wheelLock) return;
    if (Math.abs(wheelAcc) > 60) {
      go(index + (wheelAcc > 0 ? -1 : 1));
      wheelAcc = 0;
      wheelLock = true;
      setTimeout(() => { wheelLock = false; }, 480);
    }
  }, { passive: true });
}

/* ---------------------------------------------------------------- clock loop */
function tick() {
  const now = new Date();
  const st = faceState();
  if (mounted[index]) mounted[index].update(now, st);
  if (state.settings.tickMode !== 'off') {
    // keep the dock/study counters fresh when a tick happens
  }
}
setInterval(tick, 180);

/* pomodoro engine */
let pomoAccum = 0;
setInterval(() => {
  const p = state.pomo;
  if (!p.running) return;
  p.remaining = Math.max(0, p.remaining - 1);
  if (p.phase === 'focus') {
    pomoAccum += 1;
    if (pomoAccum >= 60) {
      pomoAccum = 0;
      const k = todayKey();
      state.studyLog[k] = (state.studyLog[k] || 0) + 1;
    }
  }
  if (p.remaining <= 0) {
    if (p.phase === 'focus') {
      p.phase = 'break';
      p.remaining = p.breakMin * 60;
      p.session += 1;
      engine.playTick();
      toast('خلصت جلسة تركيز، خد راحة');
    } else {
      p.phase = 'focus';
      p.remaining = p.focusMin * 60;
      engine.playTick();
      toast('الراحة خلصت، نرجع نذاكر');
    }
    pomoAccum = 0;
    if (currentSheet === 'timer') refreshSheet();
  }
  save();
  if (currentSheet === 'timer') updateSheetLive();
}, 1000);

/* ---------------------------------------------------------------- sheets */
let currentSheet = null;
let sheetLive = null;

const SHEET_TITLES = {
  timer: 'المؤقت',
  sounds: 'أصوات التركيز',
  subjects: 'المواد',
  settings: 'الإعدادات'
};

function openSheet(id) {
  currentSheet = id;
  $('#sheet-title').textContent = SHEET_TITLES[id] || '';
  $('#sheet-body').innerHTML = '';
  const builders = { timer: buildTimerSheet, sounds: buildSoundsSheet, subjects: buildSubjectsSheet, settings: buildSettingsSheet };
  builders[id]($('#sheet-body'));
  $('#sheet-host').classList.add('open');
  $$('.dock-item').forEach((b) => b.classList.toggle('on', b.dataset.id === id));
}

function closeSheet() {
  currentSheet = null;
  sheetLive = null;
  $('#sheet-host').classList.remove('open');
  $$('.dock-item').forEach((b) => b.classList.remove('on'));
}

function refreshSheet() {
  if (currentSheet) openSheet(currentSheet);
}
function updateSheetLive() {
  if (sheetLive) sheetLive();
}

/* --- shared control builders --- */
function rowSwitch(label, hint, get, set) {
  const r = document.createElement('div');
  r.className = 'row';
  r.innerHTML = `<div><div class="label">${label}</div>${hint ? `<div class="hint">${hint}</div>` : ''}</div>
    <div class="switch ${get() ? 'on' : ''}"></div>`;
  const sw = r.querySelector('.switch');
  r.addEventListener('click', () => {
    const v = !get();
    set(v);
    sw.classList.toggle('on', v);
    save();
  });
  return r;
}

function rowSeg(label, options, get, set) {
  const r = document.createElement('div');
  r.className = 'row stack-row';
  const head = document.createElement('div');
  head.className = 'label';
  head.textContent = label;
  const seg = document.createElement('div');
  seg.className = 'seg';
  options.forEach((o) => {
    const b = document.createElement('button');
    b.textContent = o.label;
    b.className = get() === o.value ? 'on' : '';
    b.addEventListener('click', () => {
      set(o.value);
      $$('button', seg).forEach((x) => x.classList.remove('on'));
      b.classList.add('on');
      save();
    });
    seg.appendChild(b);
  });
  r.appendChild(head);
  r.appendChild(seg);
  return r;
}

/* --- timer sheet --- */
function buildTimerSheet(body) {
  const wrap = document.createElement('div');
  wrap.style.cssText = 'display:grid;gap:18px;justify-items:center;padding-top:6px';
  wrap.innerHTML = `
    <div class="pomo-phase" style="font-size:12px;letter-spacing:.22em;color:var(--accent);font-weight:500"></div>
    <div class="pomo-time" style="font-size:74px"></div>
    <div class="pomo-actions">
      <button class="btn" data-a="toggle"></button>
      <button class="btn ghost" data-a="reset">صفّر</button>
      <button class="btn ghost" data-a="skip">بدّل</button>
    </div>`;
  const phase = wrap.querySelector('.pomo-phase');
  const time = wrap.querySelector('.pomo-time');
  const toggle = wrap.querySelector('[data-a="toggle"]');

  const stats = document.createElement('div');
  stats.className = 'row';
  stats.style.width = '100%';
  stats.innerHTML = `<div><div class="label">النهاردة</div><div class="hint"></div></div>`;

  const dur = document.createElement('div');
  dur.style.cssText = 'display:grid;grid-template-columns:1fr 1fr;gap:10px;width:100%';
  dur.innerHTML = `
    <div class="row" style="flex-direction:column;align-items:stretch;gap:8px">
      <div class="label" style="font-size:12.5px">مدة التركيز (دقايق)</div>
      <input class="num-input" type="number" min="1" max="180" data-k="focusMin">
    </div>
    <div class="row" style="flex-direction:column;align-items:stretch;gap:8px">
      <div class="label" style="font-size:12.5px">مدة الراحة (دقايق)</div>
      <input class="num-input" type="number" min="1" max="60" data-k="breakMin">
    </div>`;

  body.appendChild(wrap);
  body.appendChild(stats);
  body.appendChild(dur);

  const focusInput = dur.querySelector('[data-k="focusMin"]');
  const breakInput = dur.querySelector('[data-k="breakMin"]');

  const paint = () => {
    const p = state.pomo;
    phase.textContent = p.phase === 'focus' ? 'وقت التركيز' : 'وقت الراحة';
    const left = Math.max(0, p.remaining);
    time.textContent = `${pad2(Math.floor(left / 60))}:${pad2(left % 60)}`;
    toggle.textContent = p.running ? 'وقّف' : (p.remaining === p.focusMin * 60 || p.remaining === p.breakMin * 60 ? 'ابدأ' : 'كمّل');
    stats.querySelector('.hint').textContent = `${minutesWord(studyToday())} مذاكرة · الجلسة ${p.session}`;
    if (document.activeElement !== focusInput) focusInput.value = p.focusMin;
    if (document.activeElement !== breakInput) breakInput.value = p.breakMin;
  };
  paint();
  sheetLive = paint;

  toggle.addEventListener('click', () => {
    initAudio();
    state.pomo.running = !state.pomo.running;
    paint();
    save();
  });
  wrap.querySelector('[data-a="reset"]').addEventListener('click', () => {
    state.pomo.running = false;
    state.pomo.remaining = (state.pomo.phase === 'focus' ? state.pomo.focusMin : state.pomo.breakMin) * 60;
    paint();
    save();
  });
  wrap.querySelector('[data-a="skip"]').addEventListener('click', () => {
    if (state.pomo.phase === 'focus') {
      state.pomo.phase = 'break';
      state.pomo.remaining = state.pomo.breakMin * 60;
    } else {
      state.pomo.phase = 'focus';
      state.pomo.remaining = state.pomo.focusMin * 60;
    }
    paint();
    save();
  });

  focusInput.addEventListener('change', () => {
    const v = Math.max(1, Math.min(180, parseInt(focusInput.value, 10) || 25));
    state.pomo.focusMin = v;
    if (!state.pomo.running && state.pomo.phase === 'focus') state.pomo.remaining = v * 60;
    save();
    paint();
  });
  breakInput.addEventListener('change', () => {
    const v = Math.max(1, Math.min(60, parseInt(breakInput.value, 10) || 5));
    state.pomo.breakMin = v;
    if (!state.pomo.running && state.pomo.phase === 'break') state.pomo.remaining = v * 60;
    save();
    paint();
  });
}

/* --- sounds sheet --- */
function buildSoundsSheet(body) {
  const master = document.createElement('div');
  master.className = 'row stack-row';
  master.innerHTML = `<div class="label">الصوت العام</div>`;
  const ms = document.createElement('input');
  ms.type = 'range'; ms.min = '0'; ms.max = '100'; ms.value = String(Math.round(state.sounds.master * 100));
  ms.addEventListener('input', () => {
    state.sounds.master = Number(ms.value) / 100;
    engine.setMaster(state.sounds.master);
    save();
  });
  master.appendChild(ms);
  body.appendChild(master);

  const grid = document.createElement('div');
  grid.className = 'sound-grid';
  SOUND_DEFS.forEach((d) => {
    const tile = document.createElement('div');
    tile.className = 'sound-tile' + (state.sounds[d.id].on ? ' on' : '');
    tile.innerHTML = `
      <div class="top">
        <div class="nm">${ICONS.sounds}<span>${d.name}</span></div>
        <div class="switch ${state.sounds[d.id].on ? 'on' : ''}"></div>
      </div>
      <input type="range" min="0" max="100" value="${Math.round(state.sounds[d.id].vol * 100)}">
      <div class="lv">مستوى ${Math.round(state.sounds[d.id].vol * 100)}%</div>`;
    const sw = tile.querySelector('.switch');
    const slider = tile.querySelector('input');
    const lv = tile.querySelector('.lv');
    tile.querySelector('.nm').addEventListener('click', async () => {
      await initAudio();
      const on = engine.toggle(d.id);
      state.sounds[d.id].on = on;
      tile.classList.toggle('on', on);
      sw.classList.toggle('on', on);
      save();
    });
    sw.addEventListener('click', async (e) => {
      e.stopPropagation();
      await initAudio();
      const on = engine.toggle(d.id);
      state.sounds[d.id].on = on;
      tile.classList.toggle('on', on);
      sw.classList.toggle('on', on);
      save();
    });
    slider.addEventListener('input', () => {
      const v = Number(slider.value) / 100;
      state.sounds[d.id].vol = v;
      lv.textContent = `مستوى ${Math.round(v * 100)}%`;
      engine.setVolume(d.id, v);
      save();
    });
    grid.appendChild(tile);
  });
  body.appendChild(grid);

  const note = document.createElement('div');
  note.className = 'hint';
  note.style.cssText = 'color:var(--muted);font-size:12px;line-height:1.7;padding:2px 4px';
  note.textContent = 'تقدر تشغّل أكتر من صوت مع بعض — جرّب مطر + نار. التكة شغالة لوحدها ومش بتوقف الأصوات.';
  body.appendChild(note);
}

/* --- subjects sheet --- */
function buildSubjectsSheet(body) {
  const add = document.createElement('div');
  add.style.cssText = 'display:flex;gap:8px';
  add.innerHTML = `<input class="text-input" placeholder="اسم المادة"><button class="btn">ضيف</button>`;
  const input = add.querySelector('input');
  const btn = add.querySelector('button');
  const commit = () => {
    const v = input.value.trim();
    if (!v) return;
    state.subjects.push({ id: 's' + Date.now(), name: v, current: state.subjects.length === 0 });
    input.value = '';
    save();
    render();
  };
  btn.addEventListener('click', commit);
  input.addEventListener('keydown', (e) => { if (e.key === 'Enter') commit(); });
  body.appendChild(add);

  const list = document.createElement('div');
  list.className = 'subj-list';
  body.appendChild(list);

  const hint = document.createElement('div');
  hint.className = 'hint';
  hint.style.cssText = 'color:var(--muted);font-size:12px;padding:2px 4px';
  hint.textContent = 'النجمة = المادة اللي بتذاكرها دلوقتي. اسحب من المقبض عشان ترتّب.';
  body.appendChild(hint);

  let dragFrom = null;
  function render() {
    list.innerHTML = '';
    if (!state.subjects.length) {
      const e = document.createElement('div');
      e.className = 'empty-note';
      e.textContent = 'لسه مفيش مواد. ضيف أول مادة من فوق.';
      list.appendChild(e);
      return;
    }
    state.subjects.forEach((s, i) => {
      const r = document.createElement('div');
      r.className = 'subj' + (s.current ? ' current' : '');
      r.draggable = true;
      r.innerHTML = `
        <div class="grip"><svg viewBox="0 0 14 14" fill="none" stroke="currentColor" stroke-width="1.3"><path d="M4 3.4h6M4 7h6M4 10.6h6" stroke-linecap="round"/></svg></div>
        <div><div class="nm">${s.name}</div><div class="meta">${s.current ? 'المادة الحالية' : ''}</div></div>
        <div class="star ${s.current ? 'on' : ''}"><svg viewBox="0 0 16 16" fill="${s.current ? 'currentColor' : 'none'}" stroke="currentColor" stroke-width="1.3"><path d="M8 1.8l1.9 3.9 4.3.6-3.1 3 .7 4.3L8 11.6 4.2 13.6l.7-4.3-3.1-3 4.3-.6z" stroke-linejoin="round"/></svg></div>
        <div class="del"><svg viewBox="0 0 14 14" fill="none" stroke="currentColor" stroke-width="1.4"><path d="M3.4 4.4h7.2M5.6 4.4V3.2h2.8v1.2M4.6 4.4l.5 6.2h3.8l.5-6.2" stroke-linecap="round"/></svg></div>`;
      r.querySelector('.star').addEventListener('click', () => {
        state.subjects.forEach((x) => { x.current = false; });
        s.current = true;
        save();
        render();
      });
      r.querySelector('.del').addEventListener('click', () => {
        state.subjects = state.subjects.filter((x) => x.id !== s.id);
        if (!state.subjects.some((x) => x.current) && state.subjects[0]) state.subjects[0].current = true;
        save();
        render();
      });
      r.addEventListener('dragstart', () => { dragFrom = i; r.style.opacity = '.4'; });
      r.addEventListener('dragend', () => { r.style.opacity = '1'; });
      r.addEventListener('dragover', (e) => e.preventDefault());
      r.addEventListener('drop', (e) => {
        e.preventDefault();
        if (dragFrom === null || dragFrom === i) return;
        const [m] = state.subjects.splice(dragFrom, 1);
        state.subjects.splice(i, 0, m);
        dragFrom = null;
        save();
        render();
      });
      list.appendChild(r);
    });
  }
  render();
}

/* --- settings sheet --- */
function buildSettingsSheet(body) {
  const s = state.settings;

  body.appendChild(sectionTitle('الشكل'));
  body.appendChild(rowSeg('وضع ليلي', [
    { label: 'مقفول', value: 'off' },
    { label: 'دافي', value: 'warm' },
    { label: 'خافت', value: 'dim' }
  ], () => s.night, (v) => { s.night = v; applyNight(); }));

  const picker = document.createElement('div');
  picker.className = 'row stack-row';
  picker.innerHTML = '<div class="label">الوش</div>';
  const grid = document.createElement('div');
  grid.style.cssText = 'display:grid;grid-template-columns:repeat(3,1fr);gap:6px;margin-top:4px';
  FACES.forEach((f, i) => {
    const b = document.createElement('button');
    b.textContent = f.name;
    b.className = 'seg-btn';
    b.style.cssText = `font-family:inherit;font-size:11.5px;padding:9px 6px;border-radius:10px;border:1px solid ${i === index ? 'rgba(91,140,255,.6)' : 'var(--stroke)'};background:${i === index ? 'rgba(91,140,255,.14)' : 'transparent'};color:${i === index ? 'var(--text)' : 'var(--muted)'};cursor:pointer`;
    b.addEventListener('click', () => {
      go(i);
      $$('button', grid).forEach((x, k) => {
        x.style.borderColor = k === i ? 'rgba(91,140,255,.6)' : 'var(--stroke)';
        x.style.background = k === i ? 'rgba(91,140,255,.14)' : 'transparent';
        x.style.color = k === i ? 'var(--text)' : 'var(--muted)';
      });
    });
    grid.appendChild(b);
  });
  picker.appendChild(grid);
  body.appendChild(picker);

  body.appendChild(sectionTitle('الوقت'));
  body.appendChild(rowSwitch('نظام 24 ساعة', '', () => s.hour24, (v) => { s.hour24 = v; go(index, false); }));
  body.appendChild(rowSwitch('الساعات', '', () => s.showHours, (v) => { s.showHours = v; go(index, false); }));
  body.appendChild(rowSwitch('الدقايق', '', () => s.showMinutes, (v) => { s.showMinutes = v; go(index, false); }));
  body.appendChild(rowSwitch('الثواني', 'الثواني بتظهر في كل الأوشة', () => s.showSeconds, (v) => { s.showSeconds = v; go(index, false); }));
  body.appendChild(rowSwitch('الأيام', 'التاريخ والعدّاد بالأيام', () => s.showDays, (v) => { s.showDays = v; go(index, false); }));

  body.appendChild(sectionTitle('التكة'));
  body.appendChild(rowSeg('كل قد إيه', [
    { label: 'مقفولة', value: 'off' },
    { label: 'كل ثانية', value: 'sec' },
    { label: 'كل دقيقة', value: 'min' },
    { label: 'كل ساعة', value: 'hour' }
  ], () => s.tickMode, (v) => {
    s.tickMode = v;
    initAudio();
    engine.setTick(v, s.tickSound);
  }));
  body.appendChild(rowSeg('نوع التكة', [
    { label: 'تكة', value: 'tick' },
    { label: 'رنة خفيفة', value: 'chime' },
    { label: 'جرس', value: 'bell' },
    { label: 'عقارب', value: 'hands' }
  ], () => s.tickSound, (v) => {
    s.tickSound = v;
    initAudio();
    engine.setTick(s.tickMode, v);
  }));

  body.appendChild(sectionTitle('الشاشة'));
  body.appendChild(rowSwitch('الشاشة ما تفصلش', 'تمنع الشاشة إنها تنام والتطبيق شغال', () => s.displayAwake, (v) => {
    s.displayAwake = v;
    if (window.saa) window.saa.displayAwake(v);
  }));
  body.appendChild(rowSwitch('فوق كل النوافذ', '', () => s.alwaysOnTop, (v) => {
    s.alwaysOnTop = v;
    if (window.saa) window.saa.alwaysOnTop(v);
  }));

  body.appendChild(sectionTitle('الامتحان'));
  const examWrap = document.createElement('div');
  examWrap.className = 'row stack-row';
  examWrap.innerHTML = `
    <div class="label">اسم الامتحان</div>
    <input class="text-input" data-k="name" placeholder="مثال: قانون مدني">
    <div class="label" style="margin-top:6px">التاريخ والوقت</div>
    <input class="text-input" type="datetime-local" data-k="iso">`;
  const nameIn = examWrap.querySelector('[data-k="name"]');
  const isoIn = examWrap.querySelector('[data-k="iso"]');
  nameIn.value = state.exam.name || '';
  isoIn.value = state.exam.iso || '';
  nameIn.addEventListener('change', () => { state.exam.name = nameIn.value; save(); go(index, false); });
  isoIn.addEventListener('change', () => { state.exam.iso = isoIn.value; save(); go(index, false); });
  body.appendChild(examWrap);

  body.appendChild(sectionTitle('عن التطبيق'));
  const about = document.createElement('div');
  about.className = 'row';
  about.innerHTML = `<div><div class="label">الساعة</div><div class="hint">الإصدار <span id="ver">1.0.0</span> · جميع الحقوق محفوظة © أحمد عبد الحافظ</div></div>`;
  body.appendChild(about);
  if (window.saa && window.saa.version) window.saa.version().then((v) => { const el = $('#ver'); if (el) el.textContent = v; });
}

function sectionTitle(t) {
  const d = document.createElement('div');
  d.className = 'mono-label';
  d.style.cssText = 'font-size:10.5px;letter-spacing:.22em;color:var(--faint);padding:8px 4px 0';
  d.textContent = t;
  return d;
}

/* ---------------------------------------------------------------- night / chrome */
function applyNight() {
  document.body.classList.toggle('night', state.settings.night !== 'off');
  document.body.classList.toggle('dim', state.settings.night === 'dim');
}

let chromeTimer = null;
function showChrome() {
  document.body.classList.add('chrome-visible');
  clearTimeout(chromeTimer);
  chromeTimer = setTimeout(() => document.body.classList.remove('chrome-visible'), 2600);
}

/* ---------------------------------------------------------------- boot */
function boot() {
  buildDock();
  buildFaces();
  wireSwipe();
  applyNight();
  go(state.settings.face || 0, false);

  const q = new URLSearchParams(location.search);
  if (q.get('face')) go(parseInt(q.get('face'), 10) || 0, false);
  if (q.get('night') === '1') { state.settings.night = 'warm'; applyNight(); }
  if (q.get('sheet')) setTimeout(() => openSheet(q.get('sheet')), 120);

  window.addEventListener('resize', () => layoutTrack(0, false));
  document.addEventListener('mousemove', showChrome);
  document.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowLeft') go(index - 1);
    else if (e.key === 'ArrowRight') go(index + 1);
    else if (e.key === 'Escape') closeSheet();
    else if (e.key === 'F11') {
      e.preventDefault();
      if (window.saa) window.saa.fullscreen().then((on) => document.body.classList.toggle('zen', on));
    } else if (e.key === ' ' && currentSheet === null) {
      e.preventDefault();
      state.pomo.running = !state.pomo.running;
      save();
      toast(state.pomo.running ? 'المؤقت شغال' : 'المؤقت وقف');
    }
  });

  $('#btn-min').addEventListener('click', () => window.saa && window.saa.minimize());
  $('#btn-max').addEventListener('click', () => window.saa && window.saa.maximize());
  $('#btn-close').addEventListener('click', () => window.saa && window.saa.close());
  $('#btn-full').addEventListener('click', () => {
    if (!window.saa) return;
    window.saa.fullscreen().then((on) => document.body.classList.toggle('zen', on));
  });
  $('#sheet-close').addEventListener('click', closeSheet);
  $('#sheet-backdrop').addEventListener('click', closeSheet);

  if (window.saa) {
    if (state.settings.displayAwake) window.saa.displayAwake(true);
    if (state.settings.alwaysOnTop) window.saa.alwaysOnTop(true);
  }

  showChrome();
}

document.addEventListener('DOMContentLoaded', boot);

/* headless audio check hook */
window.__audioTest = async () => {
  await initAudio();
  if (!audioReady) throw new Error('audio not ready');
  engine.toggle('rain');
  engine.toggle('fire');
  engine.setTick('sec', 'tick');
  const ok = Object.keys(engine.buffers).length === 4 && Object.keys(engine.tickBuffers).length === 4;
  engine.toggle('rain');
  engine.toggle('fire');
  engine.setTick('off');
  if (!ok) throw new Error('buffers missing');
  return true;
};

/* hooks for automated screenshots / checks */
window.__saa = {
  go: (i) => go(i, false),
  open: (id) => openSheet(id),
  close: closeSheet,
  get index() { return index; },
  get faces() { return FACES.map((f) => f.name); },
  state: () => state
};
