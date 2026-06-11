// ────────── Mock data ──────────
const PATIENTS = [
  { id: 1, name: 'Anna Vogel',   age: 68, last: '09:40',  count: 3, dot: 'pink' },
  { id: 2, name: 'Hans Müller',  age: 74, last: '09:05',  count: 4, dot: 'yellow' },
  { id: 3, name: 'Sofia Russo',  age: 59, last: '09:20',  count: 2, dot: 'blue' },
  { id: 4, name: 'Meera Patel',  age: 71, last: '10:17',  count: 5, dot: 'pink' },
  { id: 5, name: "Liam O'Connor",age: 63, last: '08:50',  count: 2, dot: 'pink' },
  { id: 6, name: 'Greta Schulz', age: 80, last: 'queued', count: 3, dot: 'pink' },
  { id: 7, name: 'Omar Haddad',  age: 55, last: '08:15',  count: 1, dot: 'yellow' },
  { id: 8, name: 'Elena Costa',  age: 77, last: '07:55',  count: 1, dot: 'blue' }
];

const END_SHIFT = [
  { name: 'Anna Vogel',  n: 11 },
  { name: 'Hans Müller', n: 14 },
  { name: 'Sofia Russo', n: 7 },
  { name: 'Meera Patel', n: 12 },
  { name: "Liam O'Connor", n: 6 },
  { name: 'Greta Schulz', n: 9 },
  { name: 'Omar Haddad', n: 8 },
  { name: 'Elena Costa', n: 5 }
];

const CATEGORY_DATA = {
  medicine: {
    label: 'Medicine',
    rows: [
      ['Drug',  'Paracetamol'],
      ['Dose',  '1 g'],
      ['Route', 'Oral (PO)'],
      ['Time',  '10:18']
    ]
  },
  vitals: {
    label: 'Vitals',
    rows: [
      ['BP',          '138/82 mmHg'],
      ['Pulse',       '76 bpm'],
      ['Temperature', '37.0 °C'],
      ['Resp',        '16 /min'],
      ['SpO₂',        '97 %'],
      ['Pain',        '2 /10']
    ]
  },
  assessment: {
    label: 'Assessment',
    rows: [
      ['Neuro',   'Alert, GCS 15'],
      ['Cardiac', 'Regular rhythm'],
      ['GI/GU',   'Tolerating diet'],
      ['Skin',    'IV site clean']
    ]
  },
  notes: {
    label: 'Notes',
    rows: [
      ['Note', 'Comfortable, no overnight complaints. Family visited this morning.']
    ]
  }
};

// ────────── Shared state ──────────
let pendingReportPatient = 'Meera Patel';
let currentScreen = 'login';
const navStack = [];
const NO_BACK_ON = new Set(['login', 'home']);

// ────────── Navigation ──────────
const screens = document.querySelectorAll('.screen');
const showScreen = (name, opts = {}) => {
  if (!opts.isBack && currentScreen !== name) navStack.push(currentScreen);
  if (opts.replace) navStack.pop();
  currentScreen = name;

  screens.forEach(s => s.classList.toggle('hidden', s.dataset.screen !== name));
  const phone = document.getElementById('phone');
  if (phone) phone.scrollTop = 0;
  document.querySelectorAll('.scroll').forEach(el => el.scrollTop = 0);

  // Toggle back chevron on visible topbar
  document.querySelectorAll('.back-btn').forEach(b => {
    b.hidden = NO_BACK_ON.has(name);
  });

  // per-screen lifecycle
  if (name === 'session')  startSession();
  if (name === 'captured') startCountdown();
  if (name === 'sending')  startSending();
  if (name === 'history') {
    const el = document.getElementById('historyPatient');
    if (el) el.textContent = pendingReportPatient || 'Meera Patel';
  }
};

const goBack = () => {
  const prev = navStack.length ? navStack.pop() : 'home';
  showScreen(prev, { isBack: true });
};

// Inject back button into every topbar
document.querySelectorAll('.topbar').forEach(tb => {
  if (tb.querySelector('.back-btn')) return;
  const btn = document.createElement('button');
  btn.className = 'back-btn';
  btn.setAttribute('aria-label', 'Back');
  btn.innerHTML = '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M15 18l-6-6 6-6"/></svg>';
  btn.addEventListener('click', (e) => { e.stopPropagation(); goBack(); });
  tb.insertBefore(btn, tb.firstChild);
  btn.hidden = true;
});

// Connected pill → tap handshake
document.querySelectorAll('.topbar .pill.pill-green').forEach(p => {
  p.addEventListener('click', (e) => {
    e.stopPropagation();
    showScreen('tap-detect');
  });
  p.setAttribute('role', 'button');
  p.setAttribute('tabindex', '0');
});

// Mobile / Tablet toggle
const deviceToggle = document.getElementById('deviceToggle');
if (deviceToggle) {
  deviceToggle.addEventListener('click', (e) => {
    const btn = e.target.closest('.dt-btn');
    if (!btn) return;
    const dev = btn.dataset.device;
    document.body.classList.toggle('tablet', dev === 'tablet');
    document.body.classList.toggle('mobile', dev === 'mobile');
    deviceToggle.querySelectorAll('.dt-btn').forEach(b => b.classList.toggle('active', b === btn));
  });
}

document.addEventListener('click', (e) => {
  const target = e.target.closest('[data-go]');
  if (!target) return;
  const next = target.dataset.go;
  const category = target.dataset.category;
  if (category) pendingCategory = category;
  showScreen(next);
});

// Login → home
document.getElementById('tapBadge').addEventListener('click', () => {
  showScreen('home');
});

// Toggle tasks view
document.querySelectorAll('.toggle .toggle-btn').forEach(btn => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('.toggle .toggle-btn').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
  });
});

// ────────── Patients list ──────────
const patientsList = document.getElementById('patientsList');
patientsList.innerHTML = PATIENTS.map((p, i) => `
  <button class="list-row" data-go="patient">
    <span class="list-num">${String(i+1).padStart(2,'0')}</span>
    <div class="body">
      <p class="name"><span class="dot dot-${p.dot}"></span> ${p.name}</p>
      <p class="sub">${p.age} · ${p.last === 'queued' ? 'queued' : 'last ' + p.last}</p>
    </div>
    <span class="right">${p.count} today</span>
  </button>
`).join('');

// ────────── End shift list ──────────
const endList = document.getElementById('endShiftList');
endList.innerHTML = END_SHIFT.map((p, i) => `
  <div class="list-row" style="cursor:default">
    <span class="list-num">${String(i+1).padStart(2,'0')}</span>
    <div class="body"><p class="name">${p.name}</p></div>
    <span class="right" style="font-weight:600;color:var(--text)">${p.n}</span>
  </div>
`).join('');

// ────────── Session (medicine/vitals/etc.) ──────────
let pendingCategory = 'medicine';
let sessionTickHandle = null;
let listenHandle = null;

function startSession() {
  const cat = CATEGORY_DATA[pendingCategory] || CATEGORY_DATA.medicine;

  // chip
  const chip = document.getElementById('catChip');
  chip.textContent = cat.label.toUpperCase();
  chip.className = 'cat-chip cat-' + pendingCategory;

  // CTA label
  document.getElementById('ctaCat').textContent = cat.label;

  // populate capture card
  const card = document.getElementById('captureCard');
  card.innerHTML = cat.rows.map((r, i) => `
    <div class="kv${i === cat.rows.length - 1 ? ' last' : ''}">
      <span>${r[0]}</span><strong>${r[1]}</strong>
    </div>
  `).join('');

  // animate session timer
  let secs = 202; // 03:22
  clearInterval(sessionTickHandle);
  const tick = () => {
    secs += 1;
    const mm = String(Math.floor(secs / 60)).padStart(2, '0');
    const ss = String(secs % 60).padStart(2, '0');
    const el = document.getElementById('sessionTime');
    if (el) el.textContent = `${mm}:${ss}`;
  };
  sessionTickHandle = setInterval(tick, 1000);

  // after a brief listening window, advance to captured (vitals capture flow)
  clearTimeout(listenHandle);
  listenHandle = setTimeout(() => {
    // only auto-advance the vitals capture so the user can see the listening state for the others
    if (pendingCategory === 'vitals') showScreen('captured');
  }, 3200);
}

// Stop capture button → go to confirm screen
document.getElementById('stopCapture').addEventListener('click', () => {
  // if user pressed stop while on medicine, jump to the confirm screen but show the captured data
  showScreen('captured');
});

// ────────── Glance countdown ──────────
let countdownHandle = null;
function startCountdown() {
  const bar = document.getElementById('countdownBar');
  const num = document.getElementById('countdownNum');
  if (!bar || !num) return;

  // reset
  bar.classList.remove('go');
  num.textContent = '4';
  void bar.offsetWidth; // reflow

  requestAnimationFrame(() => bar.classList.add('go'));
  let secs = 4;
  clearInterval(countdownHandle);
  countdownHandle = setInterval(() => {
    secs -= 1;
    if (secs <= 0) {
      clearInterval(countdownHandle);
      num.textContent = '0';
      // auto-advance to sending only if still on captured screen
      const captured = document.querySelector('[data-screen="captured"]');
      if (captured && !captured.classList.contains('hidden')) showScreen('sending');
    } else {
      num.textContent = String(secs);
    }
  }, 1000);
}

// ────────── Row tap → correction ──────────
document.querySelectorAll('[data-correct]').forEach(btn => {
  btn.addEventListener('click', (e) => {
    e.stopPropagation();
    const field = btn.dataset.correct;
    const val = btn.dataset.value || '';
    document.getElementById('correctField').textContent = field.toUpperCase();
    const [num, ...rest] = val.split(' ');
    document.getElementById('correctValue').textContent = num;
    document.getElementById('correctUnit').textContent = rest.join(' ');
    clearInterval(countdownHandle); // stop auto-send while editing
    showScreen('correction');
  });
});

// ────────── Sending → KIS auto-advance ──────────
let sendingHandle = null;
function startSending() {
  clearTimeout(sendingHandle);
  sendingHandle = setTimeout(() => showScreen('sent'), 2400);
}

// ────────── Manual patient picker (NFC fail) ──────────
const manualList = document.getElementById('manualPatientList');
if (manualList) {
  manualList.innerHTML = PATIENTS.slice(0, 6).map((p, i) => `
    <button class="list-row" data-go="session">
      <span class="list-num">${String(i+1).padStart(2,'0')}</span>
      <div class="body">
        <p class="name"><span class="dot dot-${p.dot}"></span> ${p.name}</p>
        <p class="sub">${p.age} · Bed 0${i+1}</p>
      </div>
      <span class="right">pick</span>
    </button>
  `).join('');
}

// ────────── Patient history timeline ──────────
const TIMELINE_TODAY = [
  { t: '10:18', cat: 'vitals',   label: 'VITALS',     body: 'BP 138/82 · Pulse 76 · Temp 37.0 °C · Resp 16 · SpO₂ 97% · Pain 2/10' },
  { t: '10:00', cat: 'medicine', label: 'MEDICINE',   body: 'Paracetamol 1 g PO · Enoxaparin 40 mg SC · administered on time' },
  { t: '09:15', cat: 'assess',   label: 'ASSESSMENT', body: 'Neuro alert and oriented x3, GCS 15. Cardiac regular rhythm, no chest pain.' },
  { t: '08:40', cat: 'notes',    label: 'NOTES',      body: 'Comfortable, no overnight complaints. Family visited this morning.' }
];
const TIMELINE_YESTERDAY = [
  { t: '21:30', cat: 'medicine', label: 'MEDICINE',   body: 'Amoxicillin/Clav 1.2 g IV · Enoxaparin 40 mg SC' },
  { t: '20:00', cat: 'vitals',   label: 'VITALS',     body: 'BP 132/80 · Pulse 76 · Temp 37.3 °C · Resp 16 · SpO₂ 96%' },
  { t: '14:00', cat: 'assess',   label: 'ASSESSMENT', body: 'GI/GU tolerating soft diet, voiding clear urine. Skin intact.' }
];

const renderTimeline = (id, data) => {
  const host = document.getElementById(id);
  if (!host) return;
  host.innerHTML = data.map(m => `
    <div class="tl-item cat-${m.cat}">
      <div class="tl-head">
        <span class="tl-cat ${m.cat}">${m.label}</span>
        <span class="tl-time">${m.t}</span>
      </div>
      <p class="tl-body">${m.body}</p>
    </div>
  `).join('');
};
renderTimeline('timelineToday', TIMELINE_TODAY);
renderTimeline('timelineYesterday', TIMELINE_YESTERDAY);

// ────────── End-shift rows → daily report ──────────
endList.querySelectorAll('.list-row').forEach((row, i) => {
  row.style.cursor = 'pointer';
  row.addEventListener('click', () => {
    pendingReportPatient = END_SHIFT[i].name;
    const el = document.getElementById('reportPatient');
    if (el) el.textContent = pendingReportPatient;
    showScreen('report');
  });
});

// Edge-case dev chips can also set the patient context
document.querySelectorAll('[data-patient]').forEach(el => {
  el.addEventListener('click', () => {
    pendingReportPatient = el.dataset.patient;
    const r = document.getElementById('reportPatient');
    const h = document.getElementById('historyPatient');
    if (r) r.textContent = pendingReportPatient;
    if (h) h.textContent = pendingReportPatient;
  });
});

// ────────── PIN entry ──────────
const pinDots = document.querySelectorAll('#pinDots .pin-dot');
let pinFilled = 0;
document.querySelectorAll('.pin-key').forEach(k => {
  if (k.classList.contains('invisible')) return;
  k.addEventListener('click', () => {
    if (k.id === 'pinBack') {
      if (pinFilled > 0) {
        pinFilled -= 1;
        pinDots[pinFilled].classList.remove('filled');
      }
      return;
    }
    if (pinFilled < 4) {
      pinDots[pinFilled].classList.add('filled');
      pinFilled += 1;
      if (pinFilled === 4) {
        setTimeout(() => {
          pinFilled = 0;
          pinDots.forEach(d => d.classList.remove('filled'));
          showScreen('home');
        }, 350);
      }
    }
  });
});

// ────────── Tap handshake auto-advance ──────────
const _tapHandshakeAutoAdvance = (name) => {
  if (name === 'tap-detect') {
    setTimeout(() => {
      const screen = document.querySelector('[data-screen="tap-detect"]');
      if (screen && !screen.classList.contains('hidden')) showScreen('patient');
    }, 2200);
  }
};

// Hook into existing nav listener: patch showScreen path
const _originalNav = (e) => {};
document.addEventListener('click', (e) => {
  const target = e.target.closest('[data-go]');
  if (!target) return;
  _tapHandshakeAutoAdvance(target.dataset.go);
});
