/* ============================================================
   الساعة — eighteen clock faces
   ============================================================ */
'use strict';

const AR_WD = ['الأحد', 'الاتنين', 'التلاتا', 'الأربعا', 'الخميس', 'الجمعة', 'السبت'];
const AR_MONTH = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'];
const AR_HOUR = ['اتناشر', 'واحدة', 'اتنين', 'تلاتة', 'أربعة', 'خمسة', 'ستة', 'سبعة', 'تمانية', 'تسعة', 'عشرة', 'حداشر'];
const AR_NUM = ['صفر', 'واحد', 'اتنين', 'تلاتة', 'أربعة', 'خمسة', 'ستة', 'سبعة', 'تمانية', 'تسعة', 'عشرة'];
const AR_TEEN = ['حداشر', 'اتناشر', 'تلاتاشر', 'أربعتاشر', 'خمستاشر', 'ستاشر', 'سبعتاشر', 'تمنتاشر', 'تسعتاشر'];
const AR_TENS = ['عشرين', 'تلاتين', 'أربعين', 'خمسين'];

/* 1..59 in Egyptian Arabic */
function numWord(n) {
  if (n <= 10) return AR_NUM[n];
  if (n < 20) return AR_TEEN[n - 11];
  if (n === 20) return 'عشرين';
  if (n < 20) return AR_TEEN[n - 11];
  const tens = Math.floor(n / 10);
  const ones = n % 10;
  const tensWord = AR_TENS[tens - 2];
  if (!ones) return tensWord;
  return `${AR_NUM[ones]} و${tensWord}`;
}

/* Egyptian Arabic plurals for minutes and hours */
function minutesWord(n) {
  if (n === 1) return 'دقيقة';
  if (n === 2) return 'دقيقتين';
  if (n >= 3 && n <= 10) return `${numWord(n)} دقايق`;
  return `${numWord(n)} دقيقة`;
}
function hoursWord(n) {
  if (n === 1) return 'ساعة';
  if (n === 2) return 'ساعتين';
  if (n >= 3 && n <= 10) return `${numWord(n)} ساعات`;
  return `${numWord(n)} ساعة`;
}

const pad2 = (n) => String(n).padStart(2, '0');
const arabicDate = (d) => `${AR_WD[d.getDay()]} ${d.getDate()} ${AR_MONTH[d.getMonth()]}`;

function periodWord(h, st) {
  if (st.hour24) return '';
  const p = h < 12 ? 'ص' : 'م';
  return p;
}

function parts(d, st) {
  let h = d.getHours();
  const ampm = st.hour24 ? '' : (h < 12 ? 'ص' : 'م');
  if (!st.hour24) h = h % 12 || 12;
  return { h, m: d.getMinutes(), s: d.getSeconds(), ms: d.getMilliseconds(), ampm };
}

/* Main time line honouring the hour/minute/second toggles. */
function timeLine(d, st, opts = {}) {
  const { h, m, s, ampm } = parts(d, st);
  const sep = '<span class="sep">:</span>';
  const bits = [];
  if (st.showHours) bits.push(pad2(h));
  if (st.showMinutes) bits.push(pad2(m));
  let html = bits.join(sep);
  if (!st.showHours && !st.showMinutes && st.showSeconds) html = pad2(s);
  if (st.showSeconds) html += `<span class="sec">${pad2(s)}</span>`;
  if (ampm) html += `<span class="mer">${ampm}</span>`;
  return html;
}

/* ---------------------------------------------------------------- analog dial */
let dialSeq = 0;
function analogDial(o) {
  const id = 'dg' + (++dialSeq);
  const { numerals = false, subdial = false, arc = false, smooth = true, glow = true } = o;
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('viewBox', '0 0 200 200');
  const ns = 'http://www.w3.org/2000/svg';

  let inner = '';
  inner += `<defs>
    <radialGradient id="${id}h" cx="50%" cy="34%" r="62%">
      <stop offset="0%" stop-color="rgba(91,140,255,0.16)"/>
      <stop offset="70%" stop-color="rgba(91,140,255,0.02)"/>
      <stop offset="100%" stop-color="rgba(91,140,255,0)"/>
    </radialGradient>
    <linearGradient id="${id}a" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#5b8cff"/>
      <stop offset="100%" stop-color="#7fe3d4"/>
    </linearGradient>
  </defs>`;
  if (glow) inner += `<circle cx="100" cy="100" r="96" fill="url(#${id}h)"/>`;
  inner += `<circle cx="100" cy="100" r="93" fill="none" stroke="rgba(255,255,255,0.09)" stroke-width="1"/>`;
  if (arc) {
    inner += `<circle id="${id}arc" cx="100" cy="100" r="93" fill="none" stroke="url(#${id}a)" stroke-width="2.4"
      stroke-linecap="round" stroke-dasharray="584" stroke-dashoffset="584"
      transform="rotate(-90 100 100)"/>`;
  }

  for (let i = 0; i < 60; i++) {
    if (i % 5 !== 0) continue; // airy dial: five-minute marks only
    const a = (i / 60) * Math.PI * 2 - Math.PI / 2;
    const r1 = i % 15 === 0 ? 74 : 80;
    const r2 = 87;
    const x1 = 100 + Math.cos(a) * r1, y1 = 100 + Math.sin(a) * r1;
    const x2 = 100 + Math.cos(a) * r2, y2 = 100 + Math.sin(a) * r2;
    inner += `<line class="dial-tick ${i % 15 === 0 ? 'major' : ''}" x1="${x1.toFixed(2)}" y1="${y1.toFixed(2)}" x2="${x2.toFixed(2)}" y2="${y2.toFixed(2)}" stroke-width="${i % 15 === 0 ? 2.4 : 1.4}"/>`;
  }

  if (numerals) {
    for (let n = 1; n <= 12; n++) {
      const a = (n / 12) * Math.PI * 2 - Math.PI / 2;
      const x = 100 + Math.cos(a) * 63;
      const y = 100 + Math.sin(a) * 63;
      inner += `<text class="dial-num" x="${x.toFixed(2)}" y="${y.toFixed(2)}" font-size="14">${n}</text>`;
    }
  }

  if (subdial) {
    inner += `<circle cx="100" cy="146" r="21" fill="rgba(255,255,255,0.04)" stroke="rgba(255,255,255,0.10)"/>`;
    inner += `<line id="${id}sub" class="dial-sec" x1="100" y1="146" x2="100" y2="131" stroke-width="1.6"/>`;
    inner += `<circle cx="100" cy="146" r="1.8" fill="var(--accent)"/>`;
  }

  inner += `<line id="${id}h" class="dial-hand hour" x1="100" y1="100" x2="100" y2="44"/>`;
  inner += `<line id="${id}m" class="dial-hand minute" x1="100" y1="100" x2="100" y2="26"/>`;
  inner += `<line id="${id}s" class="dial-sec" x1="100" y1="112" x2="100" y2="22"/>`;
  inner += `<circle class="dial-cap" cx="100" cy="100" r="4.2"/>`;
  inner += `<circle cx="100" cy="100" r="8.6" fill="none" stroke="rgba(255,255,255,0.16)"/>`;

  svg.innerHTML = inner;

  const hh = svg.querySelector('#' + id + 'h');
  const mm = svg.querySelector('#' + id + 'm');
  const ss = svg.querySelector('#' + id + 's');
  const sub = subdial ? svg.querySelector('#' + id + 'sub') : null;
  const arcEl = arc ? svg.querySelector('#' + id + 'arc') : null;

  function update(d) {
    const sec = smooth ? d.getSeconds() + d.getMilliseconds() / 1000 : d.getSeconds();
    const min = d.getMinutes() + sec / 60;
    const hr = (d.getHours() % 12) + min / 60;
    hh.setAttribute('transform', `rotate(${(hr * 30).toFixed(3)} 100 100)`);
    mm.setAttribute('transform', `rotate(${(min * 6).toFixed(3)} 100 100)`);
    ss.setAttribute('transform', `rotate(${(sec * 6).toFixed(3)} 100 100)`);
    if (sub) sub.setAttribute('transform', `rotate(${(sec * 6).toFixed(3)} 100 146)`);
    if (arcEl) arcEl.setAttribute('stroke-dashoffset', (584 * (1 - min / 60)).toFixed(1));
  }

  return { svg, update };
}

/* ================================================================ faces */
const FACES = [];
const reg = (id, name, build) => FACES.push({ id, name, build });

/* 1 — big digital */
reg('big', 'رقمي كبير', () => {
  const el = document.createElement('div');
  el.className = 'face-inner';
  el.style.cssText = 'align-content:center;justify-items:center;gap:0;grid-auto-rows:min-content';
  el.innerHTML = `
    <div class="digits" style="font-size:min(30cqw,52cqh)"></div>
    <div class="caption" style="font-size:min(3.4cqw,4.6cqh);margin-top:min(2.4cqh,1.6cqw);letter-spacing:.04em"></div>`;
  const t = el.querySelector('.digits');
  const c = el.querySelector('.caption');
  return {
    el,
    update(d, st) {
      t.innerHTML = timeLine(d, st);
      c.textContent = st.showDays ? arabicDate(d) : '';
    }
  };
});

/* shared analog face wrapper: dial + optional date line, symmetric margins */
function analogFace(dialOpts, withDate) {
  const el = document.createElement('div');
  el.className = 'face-inner';
  el.style.cssText = 'align-content:center;justify-items:center;grid-auto-rows:min-content';
  const dial = analogDial(dialOpts);
  el.appendChild(dial.svg);
  let cap = null;
  if (withDate) {
    cap = document.createElement('div');
    cap.className = 'caption';
    cap.style.cssText = 'margin-top:min(2.2cqh,1.6cqw);font-size:min(2.6cqw,3.4cqh);letter-spacing:.06em';
    el.appendChild(cap);
  }
  const fit = () => {
    const s = Math.min(el.clientWidth, el.clientHeight * (withDate ? 0.86 : 0.98));
    dial.svg.setAttribute('width', s);
    dial.svg.setAttribute('height', s);
  };
  new ResizeObserver(fit).observe(el);
  setTimeout(fit, 0);
  return {
    el,
    update(d, st) {
      dial.update(d);
      if (cap) cap.textContent = st && st.showDays ? arabicDate(d) : '';
    }
  };
}

/* 2 — minimal analog */
reg('analog', 'عقارب بسيطة', () => analogFace({}, true));

/* 3 — analog with numerals */
reg('analog-num', 'عقارب بأرقام', () => analogFace({ numerals: true, glow: false }, true));

/* 4 — flip cards */
reg('flip', 'قلاب', () => {
  const el = document.createElement('div');
  el.className = 'face-inner';
  el.innerHTML = `
    <div style="display:grid;gap:min(3cqh,2cqw);justify-items:center">
      <div class="flip-row"></div>
      <div class="caption" style="font-size:min(2.6cqw,3.4cqh);letter-spacing:.06em"></div>
    </div>`;
  const row = el.querySelector('.flip-row');
  const cap = el.querySelector('.caption');
  const cells = {};
  const mk = (k) => {
    const c = document.createElement('div');
    c.className = 'flip-card';
    c.style.cssText = 'width:min(24cqw,34cqh);height:min(32cqw,46cqh)';
    const n = document.createElement('div');
    n.className = 'n';
    n.style.fontSize = 'min(17cqw,24cqh)';
    c.appendChild(n);
    cells[k] = { card: c, n };
    return c;
  };
  const colon = () => {
    const c = document.createElement('div');
    c.className = 'flip-colon';
    c.innerHTML = '<i></i><i></i>';
    return c;
  };
  const partsKeys = ['h', 'm', 's'];
  row.appendChild(mk('h'));
  row.appendChild(colon());
  row.appendChild(mk('m'));
  row.appendChild(colon());
  row.appendChild(mk('s'));

  const last = {};
  return {
    el,
    update(d, st) {
      const p = parts(d, st);
      const vals = { h: pad2(p.h), m: pad2(p.m), s: pad2(p.s) };
      for (const k of partsKeys) {
        if (last[k] !== vals[k]) {
          cells[k].n.textContent = vals[k];
          cells[k].n.classList.remove('flip');
          void cells[k].n.offsetWidth;
          cells[k].n.classList.add('flip');
          last[k] = vals[k];
        }
      }
      cells.h.card.style.display = st.showHours ? '' : 'none';
      cells.m.card.style.display = st.showMinutes ? '' : 'none';
      cells.s.card.style.display = st.showSeconds ? '' : 'none';
      cap.textContent = st.showDays ? arabicDate(d) : '';
    }
  };
});

/* 5 — progress rings */
reg('rings', 'حلقات', () => {
  const el = document.createElement('div');
  el.className = 'face-inner';
  el.innerHTML = `
    <div class="rings-wrap" style="width:min(86cqmin,80cqh);height:min(86cqmin,80cqh)">
      <svg viewBox="0 0 200 200" style="width:100%;height:100%">
        <circle class="ring-track" cx="100" cy="100" r="86" stroke-width="7"/>
        <circle class="ring-val" id="r1" cx="100" cy="100" r="86" stroke-width="7" stroke="#5b8cff" stroke-dasharray="540" stroke-dashoffset="540" transform="rotate(-90 100 100)"/>
        <circle class="ring-track" cx="100" cy="100" r="70" stroke-width="7"/>
        <circle class="ring-val" id="r2" cx="100" cy="100" r="70" stroke-width="7" stroke="#7fe3d4" stroke-dasharray="440" stroke-dashoffset="440" transform="rotate(-90 100 100)"/>
        <circle class="ring-track" cx="100" cy="100" r="54" stroke-width="7"/>
        <circle class="ring-val" id="r3" cx="100" cy="100" r="54" stroke-width="7" stroke="rgba(255,255,255,.75)" stroke-dasharray="339" stroke-dashoffset="339" transform="rotate(-90 100 100)"/>
      </svg>
      <div class="rings-center">
        <div>
          <div class="t" style="font-size:min(15cqmin,20cqh)"></div>
          <div class="caption" style="font-size:min(2.6cqw,3.2cqh);margin-top:6px"></div>
        </div>
      </div>
    </div>`;
  const r1 = el.querySelector('#r1'), r2 = el.querySelector('#r2'), r3 = el.querySelector('#r3');
  const t = el.querySelector('.t'), c = el.querySelector('.caption');
  return {
    el,
    update(d, st) {
      const p = parts(d, st);
      r1.setAttribute('stroke-dashoffset', (540 * (1 - p.h / 12)).toFixed(1));
      r2.setAttribute('stroke-dashoffset', (440 * (1 - p.m / 60)).toFixed(1));
      r3.setAttribute('stroke-dashoffset', (339 * (1 - p.s / 60)).toFixed(1));
      t.innerHTML = timeLine(d, st);
      c.textContent = st.showDays ? arabicDate(d) : '';
    }
  };
});

/* 6 — word clock */
reg('words', 'بالحروف', () => {
  const el = document.createElement('div');
  el.className = 'face-inner';
  el.innerHTML = `<div class="words" style="font-size:min(8.4cqmin,11cqh)"></div>`;
  const w = el.querySelector('.words');
  let lastKey = '';
  return {
    el,
    update(d) {
      const h24 = d.getHours();
      const h = h24 % 12 || 12;
      const m = d.getMinutes();
      const key = h24 + ':' + m;
      if (key === lastKey) return;
      lastKey = key;
      let tail = '';
      if (m === 0) tail = '<span class="soft">بالظبط</span>';
      else if (m === 15) tail = 'و <span class="hl">ربع</span>';
      else if (m === 30) tail = 'و <span class="hl">نص</span>';
      else if (m === 45) tail = '<span class="hl">إلا ربع</span>';
      else if (m < 30) tail = `و <span class="hl">${minutesWord(m)}</span>`;
      else tail = `<span class="hl">إلا ${minutesWord(60 - m)}</span>`;
      const hourWord = AR_HOUR[(m > 45 ? h + 1 : h) % 12];
      const day = h24 < 12 ? 'الصبح' : (h24 < 17 ? 'بعد الضهر' : 'بالليل');
      w.innerHTML = `الساعة <span class="hl">${hourWord}</span> ${tail}<br><span class="soft" style="font-size:.6em">${day}</span>`;
    }
  };
});

/* 7 — time + calendar cards */
reg('duo', 'وقت وتاريخ', () => {
  const el = document.createElement('div');
  el.className = 'face-inner';
  el.innerHTML = `
    <div class="duo">
      <div class="glass-card">
        <div>
          <div class="big-time" style="font-size:min(13cqw,17cqh)"></div>
          <div class="caption" style="font-size:min(2.8cqw,3.4cqh);margin-top:min(2cqh,1.4cqw)"></div>
        </div>
      </div>
      <div class="glass-card" style="display:grid;align-content:center;justify-items:center;gap:min(1.4cqh,1cqw)">
        <div class="cal-head" style="font-size:min(2.4cqw,3cqh)"></div>
        <div style="font-weight:300;font-size:min(7cqw,9cqh);line-height:1"></div>
        <div class="cal-grid" style="max-width:240px"></div>
      </div>
    </div>`;
  const time = el.querySelector('.big-time');
  const sub = el.querySelector('.glass-card .caption');
  const head = el.querySelector('.cal-head');
  const bigDay = el.querySelectorAll('.glass-card')[1].querySelector('div:nth-child(2)');
  const grid = el.querySelector('.cal-grid');
  let calKey = '';
  return {
    el,
    update(d, st) {
      time.innerHTML = timeLine(d, st);
      sub.textContent = `${AR_WD[d.getDay()]} · ${AR_MONTH[d.getMonth()]}`;
      const key = d.getFullYear() + '-' + d.getMonth();
      if (key !== calKey) {
        calKey = key;
        head.textContent = `${AR_MONTH[d.getMonth()]} ${d.getFullYear()}`;
        grid.innerHTML = '';
        ['ح', 'ن', 'ث', 'ر', 'خ', 'ج', 'س'].forEach((w) => {
          const s = document.createElement('span');
          s.textContent = w;
          s.style.opacity = '.55';
          grid.appendChild(s);
        });
        const first = new Date(d.getFullYear(), d.getMonth(), 1).getDay();
        for (let i = 0; i < first; i++) grid.appendChild(document.createElement('span'));
        const days = new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate();
        for (let i = 1; i <= days; i++) {
          const s = document.createElement('span');
          s.textContent = i;
          if (i === d.getDate()) s.className = 'today';
          grid.appendChild(s);
        }
      } else {
        const today = grid.querySelector('.today');
        if (today) today.classList.remove('today');
        const cells = grid.children;
        const offset = new Date(d.getFullYear(), d.getMonth(), 1).getDay() + 7;
        const cell = cells[offset + d.getDate() - 1];
        if (cell) cell.classList.add('today');
      }
      bigDay.textContent = d.getDate();
    }
  };
});

/* 8 — stacked */
reg('stack', 'عمودي', () => {
  const el = document.createElement('div');
  el.className = 'face-inner';
  el.innerHTML = `<div class="stack" style="font-size:min(17cqmin,26cqh)"></div>`;
  const s = el.querySelector('.stack');
  return {
    el,
    update(d, st) {
      const p = parts(d, st);
      let html = '';
      if (st.showHours) html += `<div class="srow">${pad2(p.h)}</div>`;
      if (st.showMinutes) html += `<div class="srow">${pad2(p.m)}</div>`;
      if (st.showSeconds) html += `<div class="srow" style="color:var(--accent)">${pad2(p.s)}</div>`;
      if (!html) html = `<div class="srow">${pad2(p.m)}</div>`;
      s.innerHTML = html;
    }
  };
});

/* 9 — dot matrix */
reg('dots', 'نقطي', () => {
  const el = document.createElement('div');
  el.className = 'face-inner';
  el.innerHTML = `<div class="dotmatrix"></div>`;
  const grid = el.querySelector('.dotmatrix');
  const FONT = {
    '0': ['111', '101', '101', '101', '111'],
    '1': ['010', '110', '010', '010', '111'],
    '2': ['111', '001', '111', '100', '111'],
    '3': ['111', '001', '111', '001', '111'],
    '4': ['101', '101', '111', '001', '001'],
    '5': ['111', '100', '111', '001', '111'],
    '6': ['111', '100', '111', '101', '111'],
    '7': ['111', '001', '010', '010', '010'],
    '8': ['111', '101', '111', '101', '111'],
    '9': ['111', '101', '111', '001', '111'],
    ':': ['000', '010', '000', '010', '000']
  };
  const COLS = 8 * 3 + 2 * 2 + 8; // up to HH:MM:SS with gaps
  const ROWS = 5;
  const cells = [];
  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c < COLS; c++) {
      const d = document.createElement('i');
      d.className = 'cell';
      grid.appendChild(d);
      cells.push(d);
    }
  }
  grid.style.gridTemplateColumns = `repeat(${COLS}, 1fr)`;
  const fit = () => {
    const w = el.clientWidth, h = el.clientHeight;
    const g = 0.22;
    const cell = Math.min((w * 0.92) / (COLS + g * (COLS - 1)), (h * 0.42) / ROWS);
    grid.style.gap = Math.max(2, cell * g) + 'px';
    cells.forEach((c) => { c.style.width = cell + 'px'; c.style.height = cell + 'px'; });
  };
  new ResizeObserver(fit).observe(el);
  setTimeout(fit, 0);

  return {
    el,
    update(d, st) {
      const p = parts(d, st);
      let str = '';
      if (st.showHours) str += pad2(p.h) + (st.showMinutes ? ':' : '');
      if (st.showMinutes) str += pad2(p.m) + (st.showSeconds ? ':' : '');
      if (st.showSeconds) str += pad2(p.s);
      if (!str) str = pad2(p.m);
      const chars = str.split('');
      const widths = chars.map((ch) => (ch === ':' ? 1 : 3));
      const total = widths.reduce((a, b) => a + b, 0) + (chars.length - 1);
      let col = Math.max(0, Math.floor((COLS - total) / 2));
      cells.forEach((c) => c.classList.remove('on'));
      chars.forEach((ch, idx) => {
        const glyph = FONT[ch] || FONT['0'];
        const w = widths[idx];
        for (let r = 0; r < 5; r++) {
          for (let k = 0; k < w; k++) {
            if (glyph[r][k] === '1') {
              const i = r * COLS + col + k;
              if (cells[i]) cells[i].classList.add('on');
            }
          }
        }
        col += w + 1;
      });
    }
  };
});

/* 10 — pomodoro face */
reg('pomo', 'بومودورو', () => {
  const el = document.createElement('div');
  el.className = 'face-inner';
  el.innerHTML = `
    <div class="pomo-wrap">
      <div style="position:relative;display:grid;place-items:center;width:min(64cqmin,72cqh);height:min(64cqmin,72cqh)">
        <svg viewBox="0 0 200 200" style="position:absolute;inset:0;width:100%;height:100%">
          <circle cx="100" cy="100" r="92" fill="none" stroke="rgba(255,255,255,.07)" stroke-width="6"/>
          <circle id="pomo-arc" cx="100" cy="100" r="92" fill="none" stroke="var(--accent)" stroke-width="6"
            stroke-linecap="round" stroke-dasharray="578" stroke-dashoffset="0" transform="rotate(-90 100 100)"
            style="filter:drop-shadow(0 0 10px var(--accent-glow));transition:stroke-dashoffset 900ms linear"/>
        </svg>
        <div style="display:grid;justify-items:center;gap:min(1.4cqh,1cqw)">
          <div class="pomo-phase"></div>
          <div class="pomo-time" style="font-size:min(16cqmin,22cqh)"></div>
        </div>
      </div>
      <div class="caption" style="font-size:min(2.8cqw,3.4cqh)"></div>
    </div>`;
  const phase = el.querySelector('.pomo-phase');
  const time = el.querySelector('.pomo-time');
  const cap = el.querySelector('.caption');
  const arc = el.querySelector('#pomo-arc');
  return {
    el,
    update(d, st) {
      const p = st.pomo;
      phase.textContent = p.running ? (p.phase === 'focus' ? 'وقت التركيز' : 'وقت الراحة') : 'مستني تبدأ';
      const left = Math.max(0, p.remaining);
      time.textContent = `${pad2(Math.floor(left / 60))}:${pad2(Math.floor(left % 60))}`;
      const total = (p.phase === 'focus' ? p.focusMin : p.breakMin) * 60 || 1;
      arc.setAttribute('stroke-dashoffset', (578 * (1 - left / total)).toFixed(1));
      cap.textContent = `الجلسة ${p.session} · مذاكرة النهاردة ${minutesWord(st.studyToday)}`;
    }
  };
});

/* 11 — exam countdown */
reg('exam', 'الامتحان', () => {
  const el = document.createElement('div');
  el.className = 'face-inner';
  el.innerHTML = `
    <div class="study">
      <div class="mono-label" style="font-size:min(2.4cqw,3cqh)">فاضل على الامتحان</div>
      <div class="exam-days" style="font-size:min(22cqmin,30cqh)"></div>
      <div class="exam-sub" style="font-size:min(6cqw,8cqh)"></div>
      <div class="caption" style="font-size:min(2.8cqw,3.4cqh)"></div>
    </div>`;
  const days = el.querySelector('.exam-days');
  const sub = el.querySelector('.exam-sub');
  const cap = el.querySelector('.caption');
  return {
    el,
    update(d, st) {
      if (!st.exam || !st.exam.iso) {
        days.textContent = '';
        sub.innerHTML = '<div style="color:var(--muted);font-size:.5em">مفيش امتحان متحدد</div>';
        cap.textContent = 'ضيفه من الإعدادات';
        return;
      }
      const target = new Date(st.exam.iso);
      let diff = Math.floor((target - d) / 1000);
      if (diff <= 0) {
        days.textContent = 'خلص';
        sub.innerHTML = '';
        cap.textContent = st.exam.name || '';
        return;
      }
      const dd = Math.floor(diff / 86400); diff -= dd * 86400;
      const hh = Math.floor(diff / 3600); diff -= hh * 3600;
      const mm = Math.floor(diff / 60);
      const ss = diff - mm * 60;
      days.innerHTML = st.showDays ? `${dd}<span style="font-size:.34em;color:var(--muted);margin-inline-start:.2em">يوم</span>` : '';
      sub.innerHTML = `
        <div><div class="v">${pad2(hh)}</div><div class="k">ساعة</div></div>
        <div><div class="v">${pad2(mm)}</div><div class="k">دقيقة</div></div>
        <div><div class="v">${pad2(ss)}</div><div class="k">ثانية</div></div>`;
      cap.textContent = st.exam.name || '';
    }
  };
});

/* 12 — analog + seconds subdial + digital */
reg('analog-sub', 'عقارب وثواني', () => {
  const el = document.createElement('div');
  el.className = 'face-inner';
  el.style.cssText = 'align-content:center;justify-items:center';
  const dial = analogDial({ subdial: true, glow: true });
  el.appendChild(dial.svg);
  const fit = () => {
    const s = Math.min(el.clientWidth, el.clientHeight) * 0.96;
    dial.svg.setAttribute('width', s);
    dial.svg.setAttribute('height', s);
  };
  new ResizeObserver(fit).observe(el);
  setTimeout(fit, 0);
  return {
    el,
    update(d, st) {
      dial.update(d);
    }
  };
});

/* 13 — day progress */
reg('day', 'يومك', () => {
  const el = document.createElement('div');
  el.className = 'face-inner';
  el.innerHTML = `
    <div class="daybar-wrap">
      <div class="digits" style="font-size:min(22cqmin,30cqh)"></div>
      <div class="daybar"><i style="width:0%"></i></div>
      <div class="daybar-meta"><span class="pct"></span><span class="left"></span></div>
    </div>`;
  const t = el.querySelector('.digits');
  const bar = el.querySelector('.daybar i');
  const pct = el.querySelector('.pct');
  const left = el.querySelector('.left');
  return {
    el,
    update(d, st) {
      t.innerHTML = timeLine(d, st);
      const secs = d.getHours() * 3600 + d.getMinutes() * 60 + d.getSeconds();
      const p = (secs / 86400) * 100;
      bar.style.width = p.toFixed(2) + '%';
      pct.textContent = `عدّى ${Math.round(p)}% من اليوم`;
      const rem = 86400 - secs;
      const rh = Math.floor(rem / 3600);
      const rm = Math.floor((rem % 3600) / 60);
      left.textContent = rm ? `فاضل ${hoursWord(rh)} و ${minutesWord(rm)}` : `فاضل ${hoursWord(rh)}`;
    }
  };
});

/* 14 — world cities */
reg('cities', 'مدن', () => {
  const el = document.createElement('div');
  el.className = 'face-inner';
  el.innerHTML = `<div class="cities"></div>`;
  const wrap = el.querySelector('.cities');
  const CITY_DEF = [
    { name: 'القاهرة', tz: 'Africa/Cairo', me: true },
    { name: 'الرياض', tz: 'Asia/Riyadh' },
    { name: 'لندن', tz: 'Europe/London' },
    { name: 'نيويورك', tz: 'America/New_York' }
  ];
  const rows = CITY_DEF.map((c) => {
    const r = document.createElement('div');
    r.className = 'city-row' + (c.me ? ' me' : '');
    r.innerHTML = `<div class="name">${c.name}</div><div class="t"></div>`;
    wrap.appendChild(r);
    return { ...c, el: r.querySelector('.t') };
  });
  return {
    el,
    update(d, st) {
      for (const c of rows) {
        let str;
        try {
          const fp = new Intl.DateTimeFormat('en-GB', {
            timeZone: c.tz, hour: '2-digit', minute: '2-digit', hour12: true
          }).formatToParts(d);
          const hh = (fp.find((x) => x.type === 'hour') || {}).value || '--';
          const mm = (fp.find((x) => x.type === 'minute') || {}).value || '--';
          const dp = ((fp.find((x) => x.type === 'dayPeriod') || {}).value || '').toLowerCase();
          str = st.hour24
            ? `${pad2(Number(hh) % 24)}:${mm}`
            : `${hh}:${mm} ${dp.startsWith('p') ? 'م' : 'ص'}`;
        } catch (_) {
          str = '--:--';
        }
        c.el.textContent = str;
      }
    }
  };
});

/* 15 — glow */
reg('glow', 'توهج', () => {
  const el = document.createElement('div');
  el.className = 'face-inner';
  el.innerHTML = `
    <div style="display:grid;justify-items:center;gap:min(2.6cqh,1.8cqw)">
      <div class="digits glow-time" style="font-size:min(28cqw,44cqh)"></div>
      <div class="caption" style="font-size:min(2.8cqw,3.6cqh);letter-spacing:.06em"></div>
    </div>`;
  const t = el.querySelector('.glow-time');
  const c = el.querySelector('.caption');
  return {
    el,
    update(d, st) {
      t.innerHTML = timeLine(d, st);
      t.style.textShadow = '0 0 min(4cqw,6cqh) var(--accent-glow), 0 0 min(9cqw,13cqh) rgba(91,140,255,.18)';
      c.textContent = st.showDays ? arabicDate(d) : '';
    }
  };
});

/* 16 — single line */
reg('line', 'سطر واحد', () => {
  const el = document.createElement('div');
  el.className = 'face-inner';
  el.innerHTML = `
    <div style="display:flex;align-items:baseline;gap:min(3cqw,2.4cqh);justify-content:center">
      <div class="digits" style="font-size:min(20cqw,30cqh);letter-spacing:.02em"></div>
      <div class="caption" style="font-size:min(3cqw,4cqh)"></div>
    </div>`;
  const t = el.querySelector('.digits');
  const c = el.querySelector('.caption');
  return {
    el,
    update(d, st) {
      t.innerHTML = timeLine(d, st);
      c.textContent = st.showDays ? `${AR_WD[d.getDay()]} · ${d.getDate()} ${AR_MONTH[d.getMonth()]}` : '';
    }
  };
});

/* 17 — study */
reg('study', 'مذاكرة', () => {
  const el = document.createElement('div');
  el.className = 'face-inner';
  el.innerHTML = `
    <div class="study">
      <div class="digits" style="font-size:min(20cqmin,28cqh)"></div>
      <div class="glass-card" style="padding:min(2.6cqh,1.8cqw) min(4cqw,3cqh);display:grid;gap:6px;justify-items:center">
        <div class="mono-label" style="font-size:min(2.2cqw,2.8cqh)">المادة الحالية</div>
        <div class="subj-name" style="font-size:min(4.4cqw,5.6cqh);font-weight:500"></div>
      </div>
      <div class="caption" style="font-size:min(2.8cqw,3.4cqh)"></div>
    </div>`;
  const t = el.querySelector('.digits');
  const name = el.querySelector('.subj-name');
  const c = el.querySelector('.caption');
  return {
    el,
    update(d, st) {
      t.innerHTML = timeLine(d, st);
      const cur = (st.subjects || []).find((s) => s.current);
      name.textContent = cur ? cur.name : 'مفيش مادة متحددة';
      c.textContent = `مذاكرة النهاردة ${minutesWord(st.studyToday)}`;
    }
  };
});

/* 18 — analog arc */
reg('arc', 'قوس', () => analogFace({ arc: true, glow: true }, true));

window.FACES = FACES;
window.AR_WD = AR_WD;
window.AR_MONTH = AR_MONTH;
window.arabicDate = arabicDate;
window.timeLine = timeLine;
window.parts = parts;
window.pad2 = pad2;
