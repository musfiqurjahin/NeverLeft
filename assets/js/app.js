const KL = 'packtrip_last', KT = 'packtrip_trips';
let tasks = [], tripKey = '';

function loadAll() { try { return JSON.parse(localStorage.getItem(KT)) || {} } catch { return {} } }
function saveAll(a) { try { localStorage.setItem(KT, JSON.stringify(a)) } catch { } }
function save() {
    if (!tripKey) return;
    const a = loadAll(); a[tripKey] = tasks; saveAll(a);
    const el = document.getElementById('s-lbl');
    if (el) { el.textContent = 'saved'; setTimeout(() => el.textContent = '', 1000) }
}

function show(id) {
    document.querySelectorAll('.screen').forEach(s => s.classList.remove('active'));
    document.getElementById(id).classList.add('active');
}
function mkKey(f, d) { return 'tp_' + f.toLowerCase().replace(/\s+/g, '_') + '_to_' + d.toLowerCase().replace(/\s+/g, '_') }

function checkResume() {
    try {
        const l = JSON.parse(localStorage.getItem(KL));
        if (!l || !l.from || !l.dest) return;
        window._L = l;
        document.getElementById('r-label').textContent = l.from + ' → ' + l.dest;
        document.getElementById('r-strip').style.display = 'flex';
    } catch { }
}

function resumeTrip() {
    const l = window._L; if (!l) return;
    document.getElementById('inp-from').value = l.from;
    document.getElementById('inp-dest').value = l.dest;
    document.getElementById('inp-date').value = l.date || '';
    startTrip();
}

function startTrip() {
    const fE = document.getElementById('inp-from'), dE = document.getElementById('inp-dest'), dtE = document.getElementById('inp-date');
    const f = fE.value.trim(), d = dE.value.trim(), dt = dtE.value;
    if (!f) { shake(document.getElementById('start-card')); toast('Enter departure city'); fE.focus(); return }
    if (!d) { shake(document.getElementById('start-card')); toast('Enter destination'); dE.focus(); return }
    tripKey = mkKey(f, d);
    tasks = loadAll()[tripKey] || [];
    try { localStorage.setItem(KL, JSON.stringify({ from: f, dest: d, date: dt, tripKey })) } catch { }
    document.getElementById('d-from').textContent = f;
    document.getElementById('d-dest').textContent = d;
    document.getElementById('d-date').textContent = dt ? '📅 ' + fmtDate(dt) : 'No date set';
    show('screen-app'); render();
    setTimeout(() => document.getElementById('add-inp').focus(), 200);
}

function goBack() { show('screen-start'); checkResume() }
function newTrip() {
    try { localStorage.removeItem(KL) } catch { }
    window._L = null;
    ['inp-from', 'inp-dest'].forEach(id => document.getElementById(id).value = '');
    document.getElementById('inp-date').value = new Date().toISOString().slice(0, 10);
    document.getElementById('r-strip').style.display = 'none';
    tasks = []; tripKey = ''; show('screen-start');
}

function addTask() {
    const inp = document.getElementById('add-inp'), t = inp.value.trim();
    if (!t) { shake(inp); return }
    tasks.push({ id: Date.now(), text: t, done: false });
    save(); inp.value = ''; render(); inp.focus();
}

function toggleDone(id) {
    const t = tasks.find(t => t.id === id); if (!t) return;
    t.done = !t.done; save();
    const el = document.getElementById('i-' + id); if (el) el.classList.toggle('tk', t.done);
    if (t.done) setTimeout(render, 300);
    updateProg();
}

function del(id) { tasks = tasks.filter(t => t.id !== id); save(); render() }

function clearDone() {
    const n = tasks.filter(t => t.done).length;
    if (!n) { toast('Nothing packed yet'); return }
    tasks = tasks.filter(t => !t.done); save(); render(); toast(n + ' item' + (n > 1 ? 's' : '') + ' cleared');
}

function render() { renderList(); updateProg() }

function renderList() {
    const c = document.getElementById('task-list');
    if (!tasks.length) {
        c.innerHTML = '<div class="empty"><div class="ei">🧳</div>Add your first item above</div>';
        return;
    }
    const s = [...tasks.filter(t => !t.done), ...tasks.filter(t => t.done)];
    let html = '', divShown = false;
    s.forEach(t => {
        if (t.done && !divShown) { html += '<div class="divider"><span>Packed</span></div>'; divShown = true }
        html += `<div class="task${t.done ? ' tk' : ''}" id="i-${t.id}">
      <input type="checkbox" id="c-${t.id}" ${t.done ? 'checked' : ''} onchange="toggleDone(${t.id})"/>
      <label class="chk" for="c-${t.id}">✓</label>
      <span class="task-txt">${esc(t.text)}</span>
      <button class="del" onclick="del(${t.id})">✕</button>
    </div>`;
    });
    c.innerHTML = html;
}

function updateProg() {
    const tot = tasks.length, done = tasks.filter(t => t.done).length;
    const pct = tot ? Math.round(done / tot * 100) : 0;
    // sidebar
    document.getElementById('n-done').textContent = done;
    document.getElementById('n-tot').textContent = tot;
    const bar = document.getElementById('p-bar');
    bar.style.width = pct + '%'; bar.classList.toggle('full', pct === 100 && tot > 0);
    // mobile
    document.getElementById('pm-done').textContent = done;
    document.getElementById('pm-tot').textContent = tot;
    const mb = document.getElementById('pm-bar');
    mb.style.width = pct + '%'; mb.classList.toggle('full', pct === 100 && tot > 0);
    // message
    const k = tot === 0 ? 'e' : pct === 100 ? 'f' : pct < 30 ? 'l' : pct < 70 ? 'm' : 'h';
    const msgs = { e: '', l: pct + '% — keep going', m: pct + '% packed', h: pct + '% — almost there', f: 'All packed ✓' };
    document.getElementById('p-msg').textContent = msgs[k];
}

function esc(s) { return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;') }
function fmtDate(d) { return new Date(d + 'T00:00:00').toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) }
function shake(el) { el.classList.remove('shake'); void el.offsetWidth; el.classList.add('shake'); setTimeout(() => el.classList.remove('shake'), 380) }
let _tt;
function toast(msg) { const t = document.getElementById('toast'); t.textContent = msg; t.classList.add('on'); clearTimeout(_tt); _tt = setTimeout(() => t.classList.remove('on'), 2100) }

document.addEventListener('keydown', e => {
    if (e.key !== 'Enter') return;
    if (document.getElementById('screen-start').classList.contains('active')) startTrip();
    if (document.getElementById('screen-app').classList.contains('active')) addTask();
});

/* ── INIT ── */
document.getElementById('inp-date').value = new Date().toISOString().slice(0, 10);
(function init() {
    try {
        const l = JSON.parse(localStorage.getItem(KL));
        if (l && l.from && l.dest) {
            document.getElementById('inp-from').value = l.from;
            document.getElementById('inp-dest').value = l.dest;
            document.getElementById('inp-date').value = l.date || new Date().toISOString().slice(0, 10);
            window._L = l; startTrip(); return;
        }
    } catch { }
    checkResume();
})();