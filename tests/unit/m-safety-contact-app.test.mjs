/* m-safety-contact-app (24/12/2026): η επαφή ασφαλείας ανήκει στον λογαριασμό. Τρέχει τον ΠΡΑΓΜΑΤΙΚΟ κώδικα του v4/trip.js (το κομμάτι ανάμεσα στα @@CONTACT και το
   B.tripSignOut) πάνω σε ψεύτικο server που ακολουθεί τους κανόνες του sql/2026-12-24-safety-contact.sql. Κάθε «κινητό» έχει δική του αποθήκη και δική του μνήμη. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { ROOT } from './harness.mjs';
const TR = fs.readFileSync(path.join(ROOT, 'v4/trip.js'), 'utf8');
const BLOCK = TR.slice(TR.indexOf('/*@@CONTACT*/'), TR.indexOf('/*@@CONTACT-END*/'));
const SIGN = TR.slice(TR.indexOf('B.tripSignOut=function(run){'), TR.indexOf('B.tripContact={'));
const HEAD = TR.slice(TR.indexOf('function hasContact(d){'), TR.indexOf('B.tripContactLine='));
const tick = (ms = 0) => new Promise(r => setTimeout(r, ms));

/* ---------- ψεύτικος server: μία γραμμή επαφής ανά λογαριασμό, έξοδοι, και η συνάρτηση safety_contact_set ---------- */
class Srv {
  constructor({ old = false } = {}) { this.c = {}; this.trips = []; this.off = false; this.old = old; this.log = []; this.slow = 0; }
  row(uid) { return this.c[uid] || null; }
  bot(uid, f) { const r = this.c[uid] = this.c[uid] || { rev: 0 }; Object.assign(r, f); r.rev++; }   /* ο server (bot Telegram): κάθε αλλαγή ανεβάζει το rev */
  openTrip(uid) { return this.trips.some(t => t.uid === uid && (t.status === 'active' || t.status === 'alerted')); }
  async rest(uid, p, o = {}) {
    const m = o.method || 'GET'; this.log.push(m + ' ' + p + (o.body ? ' ' + o.body : ''));
    if (this.slow) await tick(this.slow);
    if (this.off) throw new Error('Failed to fetch');
    const js = v => ({ ok: true, json: async () => v });
    if (p.startsWith('safety_contacts?select=')) {
      if (this.old && /,name,|,rev,/.test(p)) throw new Error('HTTP 400 {"code":"42703","message":"column safety_contacts.name does not exist"}');
      const r = this.row(uid); return js(r ? [{ ...r }] : []);
    }
    if (p === 'rpc/safety_contact_set') {
      if (this.old) throw new Error('HTTP 404 {"code":"PGRST202","message":"Could not find the function"}');
      const { p: f, p_rev } = JSON.parse(o.body);
      for (const k of Object.keys(f)) if (!['email', 'name', 'phone', 'tg_code', 'self_code'].includes(k)) return js({ ok: false, why: 'bad' });
      if (f.email && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(f.email)) return js({ ok: false, why: 'bad' });
      const c = this.c[uid] = this.c[uid] || { rev: 0 };
      if (p_rev !== c.rev) return js({ ok: false, why: 'rev', contact: { ...c } });
      const n = { ...c }; for (const k of Object.keys(f)) n[k] = (f[k] || '').trim() || null;
      if ((c.email || c.tg_chat_id) && !n.email && !c.tg_chat_id && this.openTrip(uid)) return js({ ok: false, why: 'open_trip', contact: { ...c } });
      const ch = ['email', 'name', 'phone', 'tg_code', 'self_code'].some(k => (n[k] || null) !== (c[k] || null)); if (ch) n.rev = c.rev + 1;
      this.c[uid] = n; return js({ ok: true, contact: { ...n } });
    }
    if (p === 'safety_contacts' && m === 'POST') { const b = JSON.parse(o.body); const c = this.c[uid] = this.c[uid] || { rev: 0 }; for (const k of Object.keys(b)) if (k !== 'updated_at') c[k] = b[k]; return js(null); }
    if (p.startsWith('safety_trips?select=id,status')) return js(this.trips.filter(t => t.uid === uid && (t.status === 'active' || t.status === 'alerted')).map(t => ({ id: t.id, status: t.status, due_at: t.due_at, created_at: t.created_at, alerted_at: t.alerted_at || null })));
    const mm = p.match(/^safety_trips\?id=eq\.([^&]+)(.*)$/);
    if (mm) { const t = this.trips.find(x => x.uid === uid && x.id === decodeURIComponent(mm[1])), c = mm[2], eq = (c.match(/status=eq\.(\w+)/) || [])[1], inn = (c.match(/status=in\.\(([^)]+)\)/) || [])[1];
      if (m === 'PATCH') { if (this.failPatch) throw new Error('HTTP 500'); const okS = t && (eq ? t.status === eq : inn ? inn.split(',').includes(t.status) : true), okA = /alerted_at=not\.is\.null/.test(c) ? !!(t && t.alerted_at) : /alerted_at=is\.null/.test(c) ? !(t && t.alerted_at) : true;
        if (okS && okA) Object.assign(t, JSON.parse(o.body)); return js(null); }
      return js(t ? [{ status: t.status, closed_other: t.closed_other || null }] : []); }
    throw new Error('HTTP 404 unknown ' + p);
  }
}
/* ---------- ψεύτικο «κινητό» ---------- */
function el(tag, props, ...kids) {
  const e = { tag, props: props || {}, kids: [], ls: {}, disabled: false, hidden: false, textContent: (props && props.text) || '', classList: { add() {}, remove() {}, toggle() {} },
    addEventListener(n, f) { (e.ls[n] = e.ls[n] || []).push(f); }, append(...k) { e.kids.push(...k.filter(Boolean)); },
    click() { if (e.disabled) return; (e.ls.click || []).forEach(f => f()); if (e.props.onclick) e.props.onclick(); } };
  e.kids.push(...kids.filter(Boolean)); return e;
}
const find = (e, cls) => { if (!e || typeof e !== 'object') return null; if (e.props && String(e.props.class || '').split(' ').includes(cls)) return e; for (const k of e.kids || []) { const r = find(k, cls); if (r) return r; } return null; };
const text = e => !e || typeof e !== 'object' ? '' : (e.textContent || '') + ' ' + (e.kids || []).map(text).join(' ');
function phone(srv, { uid = 'u1', safe = {} } = {}) {
  const st = { safe: JSON.parse(JSON.stringify(safe)), pend: [], uid, toasts: [], sheets: [], asks: [], answers: [], backs: 0, online: true };
  const cl = { session: () => ({ uid: st.uid }), rest: (p, o) => srv.rest(st.uid, p, o) };
  const Cl = () => (st.uid ? cl : null), load = () => JSON.parse(JSON.stringify(st.safe)), save = s => { st.safe = JSON.parse(JSON.stringify(s)); };
  const ls = { get: (k, d) => (k === 'alkyon-trip-pend' ? st.pend : d), set() {} };
  const B = { toast: t => st.toasts.push(t), emit() {}, ask: (q) => { st.asks.push(q); return Promise.resolve(st.answers.length ? st.answers.shift() : false); },
    sheet: o => { const sh = { o, open: true, close() { if (!sh.open) return; sh.open = false; if (o.onclose) o.onclose(); } }; st.sheets.push(sh); return sh; } };
  const T = a => a, hm = ms => { const d = new Date(ms); return String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0'); };
  const nav = { get onLine() { return st.online; } };
  const back = () => { st.backs++; const s = load(); st.syncedAtBack = s.synced; s.active = false; save(s); if (st.onBack) st.onBack(); };
  const api = new Function('Cl', 'load', 'save', 'ls', 'B', 'T', 'h', 'hm', 'navigator', 'PEND', 'vib', 'back', 'dueTxt',
    'var quietEnd=false; function sid(s){ return s.srvId||s.id||""; }' + HEAD + '\n' + BLOCK + '\n' + SIGN +
    '\nreturn {pull:pullContact,edit:cEdit,flush:cFlush,stat:function(){ return cStat(load()); },line:function(){ return contactLine(load()); },clear:cClear,guard:cGuard,legYes:cLegYes,legNo:cLegNo,otherOpen:otherOpen,closeOther:closeOther,o2Sheet:o2Sheet,o2After:o2After,coCheck:coCheck,hasContact:hasContact,chanOk:chanOk,signOut:B.tripSignOut,old:function(){ return cOld; }};')(
    Cl, load, save, ls, B, T, el, hm, nav, 'alkyon-trip-pend', () => {}, back, ms => 'ΜΕΡΑ · ' + hm(ms));
  return { st, api, sheet: () => st.sheets.filter(s => s.open).pop() };
}
const ANNA = { email: 'anna@x.com', name: 'Άννα', phone: '+35799000000', rev: 3, tg_chat_id: 77, tg_name: 'Anna T', tg_code: 'TG1' };

test('διάβασμα: η επαφή του λογαριασμού έρχεται από τον server σε κάθε κινητό, με cuid και rev· το δεύτερο κινητό με ΑΔΕΙΑ επαφή δεν σβήνει τίποτα', async () => {
  const srv = new Srv(); srv.c.u1 = { ...ANNA };
  const b = phone(srv); await b.api.pull();
  assert.equal(b.st.safe.email, 'anna@x.com'); assert.equal(b.st.safe.name, 'Άννα'); assert.equal(b.st.safe.phone, '+35799000000'); assert.equal(b.st.safe.tgLinked, true); assert.equal(b.st.safe.cuid, 'u1'); assert.equal(b.st.safe.crev, 3);
  assert.equal(srv.c.u1.email, 'anna@x.com'); assert.ok(!srv.log.some(l => /^(POST|PATCH)/.test(l)), 'κανένα γράψιμο');
  assert.deepEqual(b.api.stat(), { k: 'ok', t: 'Άννα · email ✓ · Telegram ✓' });
  assert.equal(b.api.line().ok, true);
});
test('η Έναρξη δεν γράφει πια επαφή· ο μόνος δρόμος εγγραφής είναι η συνάρτηση του server', () => {
  assert.ok(!/pushContact|pollTg/.test(TR));
  const start = TR.slice(TR.indexOf('function start(o){'), TR.indexOf('function cond0('));
  assert.ok(!/safety_contacts|cEdit|cFlush|cSend/.test(start), 'η start() δεν αγγίζει την επαφή');
  const posts = TR.match(/rest\('safety_contacts',\{method:'POST'/g) || []; assert.equal(posts.length, 1, 'άμεση εγγραφή μόνο στο cSendOld (βάση χωρίς τη συνάρτηση)');
  assert.ok(BLOCK.indexOf("rest('safety_contacts',{method:'POST'") > BLOCK.indexOf('function cSendOld('));
  assert.match(BLOCK, /rest\('rpc\/safety_contact_set',\{method:'POST',body:JSON\.stringify\(\{p:p,p_rev:c\?\+c\.rev\|\|0:0\}\)\}\)/);
});
test('αποθήκευση με σήμα: φεύγουν ΜΟΝΟ τα πεδία που άλλαξαν, με το rev που μόλις διαβάστηκε· «ok» μόνο όταν απαντήσει ο server', async () => {
  const srv = new Srv(); srv.c.u1 = { ...ANNA }; const a = phone(srv); await a.api.pull(); srv.log.length = 0;
  const r = await a.api.edit({ phone: '+35799111111' });
  assert.deepEqual(r, { st: 'ok' }); assert.equal(srv.c.u1.phone, '+35799111111'); assert.equal(srv.c.u1.email, 'anna@x.com'); assert.equal(srv.c.u1.rev, 4);
  assert.deepEqual(srv.log.map(l => l.split(' ').slice(0, 2).join(' ')), ['GET safety_contacts?select=email,name,phone,rev,tg_code,self_code,tg_chat_id,tg_name,self_chat_id', 'POST rpc/safety_contact_set'], 'διάβασμα πριν από κάθε εγγραφή');
  assert.deepEqual(JSON.parse(srv.log[1].split(' ').slice(2).join(' ')), { p: { phone: '+35799111111' }, p_rev: 3 });
  assert.equal(a.st.safe.cpend, undefined); assert.equal(a.st.safe.crev, 4);
});
test('παλιά γραμμή με rev 0: η εφαρμογή διαβάζει πρώτα και γράφει με 0', async () => {
  const srv = new Srv(); srv.c.u1 = { email: 'old@x.com', rev: 0 }; const a = phone(srv); await a.api.pull();
  assert.deepEqual(await a.api.edit({ name: 'Μαρία' }), { st: 'ok' }); assert.equal(srv.c.u1.name, 'Μαρία'); assert.equal(srv.c.u1.rev, 1);
});
test('αποθήκευση ΧΩΡΙΣ σήμα: «εκκρεμεί», καμία ένδειξη ✓, οι αποφάσεις γίνονται με την προηγούμενη επαφή· με το σήμα φεύγει μόνη της', async () => {
  const srv = new Srv(); srv.c.u1 = { email: 'anna@x.com', name: 'Άννα', rev: 2 }; const a = phone(srv); await a.api.pull();
  srv.off = true; const r = await a.api.edit({ email: 'new@x.com', name: 'Ελένη' });
  assert.deepEqual(r, { st: 'pend' }); assert.equal(a.st.safe.email, 'new@x.com', 'η φόρμα δείχνει τη νέα');
  assert.deepEqual(a.st.safe.cpend.p, { email: 'new@x.com', name: 'Ελένη' }); assert.deepEqual(a.st.safe.cpend.b, { email: 'anna@x.com', name: 'Άννα' }); assert.equal(a.st.safe.cpend.uid, 'u1'); assert.equal(a.st.safe.cpend.rev0, 2);
  const s = a.api.stat(); assert.equal(s.k, 'pend'); assert.match(s.t, /Εκκρεμεί αλλαγή · οι ειδοποιήσεις πηγαίνουν ακόμη στην προηγούμενη επαφή/); assert.ok(!/✓/.test(s.t));
  assert.match(a.api.line().t, /Άννα/, 'η γραμμή «θα ειδοποιηθεί» γράφει την επαφή που ξέρει ο server');
  assert.equal(srv.c.u1.email, 'anna@x.com');
  srv.off = false; await a.api.pull();
  assert.equal(srv.c.u1.email, 'new@x.com'); assert.equal(srv.c.u1.name, 'Ελένη'); assert.equal(a.st.safe.cpend, undefined); assert.equal(a.api.stat().t, 'Ελένη · email ✓');
});
test('αλλαγή που περιμένει + το ΙΔΙΟ πεδίο άλλαξε από άλλη συσκευή → δεν γράφει από πάνω, ρωτά ποια κρατάς', async () => {
  const srv = new Srv(); srv.c.u1 = { email: 'anna@x.com', name: 'Άννα', rev: 2 }; const a = phone(srv), b = phone(srv); await a.api.pull(); await b.api.pull();
  srv.off = true; await a.api.edit({ email: 'mine@x.com' }); srv.off = false;
  assert.deepEqual(await b.api.edit({ email: 'other@x.com' }), { st: 'ok' });
  await a.api.pull(); assert.equal(srv.c.u1.email, 'other@x.com', 'δεν γράφτηκε από πάνω');
  let sh = a.sheet(); assert.equal(sh.o.title, 'Η επαφή άλλαξε από άλλη συσκευή'); assert.match(text(sh.o.body), /other@x\.com/); assert.match(text(sh.o.body), /mine@x\.com/);
  find(sh.o.body, 'ccsrv').click(); assert.equal(a.st.safe.email, 'other@x.com'); assert.equal(a.st.safe.cpend, undefined);
  /* ξανά, και αυτή τη φορά «Κράτα τη δική μου αλλαγή» */
  srv.off = true; await a.api.edit({ email: 'mine2@x.com' }); srv.off = false; await b.api.edit({ email: 'other2@x.com' }); await a.api.pull();
  sh = a.sheet(); find(sh.o.body, 'ccmine').click(); await tick(5); await a.api.pull(); await tick(5);
  assert.equal(srv.c.u1.email, 'mine2@x.com'); assert.equal(a.st.safe.cpend, undefined);
});
test('άλλο πεδίο άλλαξε στο μεταξύ (π.χ. η επαφή πάτησε Start στο Telegram και το rev ανέβηκε) → καμία ερώτηση, γράφει με το νέο rev', async () => {
  const srv = new Srv(); srv.c.u1 = { email: 'anna@x.com', rev: 2 }; const a = phone(srv); await a.api.pull();
  srv.off = true; await a.api.edit({ phone: '+3579' }); srv.off = false; srv.bot('u1', { tg_chat_id: 5, tg_name: 'A' });
  await a.api.pull(); assert.equal(srv.c.u1.phone, '+3579'); assert.equal(a.st.sheets.length, 0); assert.equal(a.st.safe.tgLinked, true);
});
test('rev που αλλάζει ανάμεσα στο διάβασμα και στην εγγραφή → μία επανάληψη με νέο διάβασμα', async () => {
  const srv = new Srv(); srv.c.u1 = { email: 'anna@x.com', rev: 2 }; const a = phone(srv); await a.api.pull();
  const rest0 = srv.rest.bind(srv); let once = true;
  srv.rest = async (uid, p, o) => { if (p === 'rpc/safety_contact_set' && once) { once = false; srv.bot('u1', { tg_name: 'x' }); } return rest0(uid, p, o); };
  assert.deepEqual(await a.api.edit({ name: 'Νέα' }), { st: 'ok' }); assert.equal(srv.c.u1.name, 'Νέα');
});
test('σβήσιμο του τελευταίου καναλιού με έξοδο σε εξέλιξη: ο server αρνείται, το κινητό γυρίζει στην επαφή του server και το λέει', async () => {
  const srv = new Srv(); srv.c.u1 = { email: 'anna@x.com', name: 'Άννα', rev: 2 }; srv.trips.push({ uid: 'u1', id: 't1', status: 'active' });
  const a = phone(srv); await a.api.pull(); const r = await a.api.edit({ email: '' });
  assert.deepEqual(r, { st: 'fail', why: 'open_trip' }); assert.equal(srv.c.u1.email, 'anna@x.com'); assert.equal(a.st.safe.email, 'anna@x.com'); assert.equal(a.st.safe.cpend, undefined);
  assert.match(a.st.toasts.pop(), /Δεν σβήστηκε: έχεις έξοδο σε εξέλιξη/);
  /* χωρίς ανοιχτή έξοδο σβήνεται */
  srv.trips[0].status = 'done'; assert.deepEqual(await a.api.edit({ email: '' }), { st: 'ok' }); assert.equal(srv.c.u1.email, null);
  assert.equal(a.api.stat().t, 'Άννα · χωρίς Telegram ή email');
});
test('η κάρτα ρωτά πριν σβηστεί το email, με ειδικό κείμενο όταν είναι το μόνο κανάλι', () => {
  const card = TR.slice(TR.indexOf('B.safetyCard=function(opt){'), TR.indexOf('B.tripSignOut='));
  assert.match(card, /'email' in ch&&!v\.email&&w\.email&&B\.ask/);
  assert.match(card, /Το email είναι ο μόνος τρόπος να ειδοποιηθεί /); assert.match(card, /Αν σβηστεί, δεν θα ειδοποιηθεί καθόλου\. Να σβηστεί το email;/);
  assert.match(card, /\[T\('Σβήσε το','Remove it'\),T\('Κράτα το','Keep it'\)\],true,true/);
  assert.match(card, /Αποθηκεύτηκε στο κινητό · θα σταλεί όταν βρεις σήμα/);
  assert.ok(!/pushContact|save\(x\); B\.toast\(T\('Αποθηκεύτηκε/.test(card), '«Αποθηκεύτηκε» μόνο από την απάντηση του cEdit');
});
test('άλλος λογαριασμός στο ίδιο κινητό: η επαφή του προηγούμενου φεύγει ΑΜΕΣΩΣ, πριν απαντήσει ο server, και έρχεται του νέου', async () => {
  const srv = new Srv(); srv.c.u1 = { ...ANNA }; srv.c.u2 = { email: 'bob@x.com', name: 'Bob', rev: 1 };
  const a = phone(srv); await a.api.pull(); a.st.safe.active = true; a.st.safe.id = 'trip-9';
  a.st.uid = 'u2'; srv.off = true; assert.equal(a.api.guard(), true);
  assert.equal(a.st.safe.email, undefined); assert.equal(a.st.safe.name, undefined); assert.equal(a.st.safe.cuid, undefined); assert.equal(a.st.safe.active, true, 'η ενεργή έξοδος δεν αγγίζεται'); assert.equal(a.st.safe.id, 'trip-9');
  assert.equal(a.api.stat().k, 'chk', 'δεν έχει ρωτήσει ακόμη'); await a.api.pull(); assert.equal(a.api.stat().k, 'unk');
  srv.off = false; await a.api.pull(); assert.equal(a.st.safe.email, 'bob@x.com'); assert.equal(a.st.safe.cuid, 'u2');
  /* χωρίς σήμα και χωρίς αποθηκευμένη επαφή: «δεν έλεγξα», όχι «Χωρίς επαφή» */
  const b = phone(srv, { uid: 'u3' }); srv.off = true; await b.api.pull();
  assert.equal(b.api.stat().t, 'Χωρίς σήμα: δεν έλεγξα την επαφή σου'); assert.deepEqual(b.api.line(), { ok: false, unk: true, t: 'Χωρίς σήμα: δεν έλεγξα την επαφή σου' });
});
test('η σύνδεση έληξε μόνη της (401): η επαφή ΜΕΝΕΙ στο κινητό· και ξανά ο ίδιος λογαριασμός τη βρίσκει όπως ήταν', async () => {
  const srv = new Srv(); srv.c.u1 = { ...ANNA }; const a = phone(srv); await a.api.pull();
  a.st.uid = ''; assert.equal(a.api.guard(), false); assert.equal(await a.api.pull(), null); assert.equal(a.st.safe.email, 'anna@x.com'); assert.equal(a.st.safe.cuid, 'u1');
  assert.match(a.api.line().t, /Χωρίς λογαριασμό: μόνο υπενθύμιση στο κινητό · Ρύθμιση ›/);
  a.st.uid = 'u1'; assert.equal(a.api.guard(), false); assert.equal(a.st.safe.email, 'anna@x.com');
  const SJ = fs.readFileSync(path.join(ROOT, 'v4/store.js'), 'utf8'); assert.ok(!/cClear|tripSignOut/.test(SJ) && !/(removeItem|rmk|ls\.set)\('alkyon-safe'/.test(SJ), 'το store.js δεν αγγίζει την επαφή'); /* δηλωμένη αλλαγή DOT-M14-FINAL3: το store.js διαλέγει ποια θέση εξόδου διαβάζεται, δεν γράφει επαφή */
});
test('αργή απάντηση του ΠΡΟΗΓΟΥΜΕΝΟΥ λογαριασμού δεν γράφεται στο κινητό του νέου', async () => {
  const srv = new Srv(); srv.c.u1 = { ...ANNA }; srv.slow = 30; const a = phone(srv); const p = a.api.pull(); a.st.uid = 'u2'; await p;
  assert.equal(a.st.safe.email, undefined); assert.equal(a.st.safe.cuid, undefined);
  /* το ίδιο για αλλαγή που περίμενε: δεν φεύγει ποτέ με τη συνεδρία άλλου */
  const srv2 = new Srv(); srv2.c.u1 = { email: 'a@x.com', rev: 1 }; const b = phone(srv2); await b.api.pull(); srv2.off = true; await b.api.edit({ email: 'z@x.com' }); srv2.off = false;
  b.st.uid = 'u2'; b.st.safe.cuid = 'u1'; await b.api.flush(); assert.equal(srv2.c.u2, undefined); assert.equal(srv2.c.u1.email, 'a@x.com');
});
test('παλιά επαφή χωρίς cuid (1): ο λογαριασμός έχει ήδη επαφή με το ίδιο email → κρατιέται του server, και όνομα / τηλέφωνο του κινητού τη συμπληρώνουν', async () => {
  const srv = new Srv(); srv.c.u1 = { email: 'Anna@x.com', rev: 0 };
  const a = phone(srv, { safe: { name: 'Άννα', phone: '+3579', email: 'anna@x.com', tgLinked: true, tgCode: 'OLD' } }); await a.api.pull();
  assert.equal(srv.c.u1.name, 'Άννα'); assert.equal(srv.c.u1.phone, '+3579'); assert.equal(srv.c.u1.email, 'Anna@x.com'); assert.equal(a.st.safe.cuid, 'u1'); assert.equal(a.st.safe.tgLinked, false, 'το «συνδεδεμένο» το λέει μόνο ο server');
  assert.equal(a.st.toasts.length, 0, 'ίδια επαφή: κανένα μήνυμα'); assert.equal(a.st.sheets.length, 0);
});
test('παλιά επαφή χωρίς cuid (2): ο λογαριασμός έχει ΑΛΛΗ επαφή → κρατιέται του λογαριασμού, με μήνυμα· όνομα / τηλέφωνο του κινητού ΔΕΝ μπαίνουν', async () => {
  const srv = new Srv(); srv.c.u1 = { email: 'server@x.com', rev: 5 };
  const a = phone(srv, { safe: { name: 'Τοπική', phone: '+3579', email: 'local@x.com' } }); await a.api.pull();
  assert.equal(a.st.safe.email, 'server@x.com'); assert.equal(a.st.safe.name, ''); assert.equal(srv.c.u1.name, undefined); assert.equal(srv.c.u1.rev, 5);
  assert.deepEqual(a.st.toasts, ['Κρατήθηκε η επαφή του λογαριασμού: server@x.com']);
});
test('παλιά επαφή χωρίς cuid (3): ο λογαριασμός είναι άδειος → ερώτηση· ώσπου να απαντήσεις ΔΕΝ μετρά ως κανάλι· «Ναι» τη γράφει, «Όχι» τη σβήνει, το ✕ δεν σβήνει τίποτα', async () => {
  const srv = new Srv(); const mk = () => phone(srv, { safe: { name: 'Άννα', phone: '+3579', email: 'anna@x.com', tgLinked: true, active: true, id: 't5' } });
  let a = mk(); await a.api.pull(); await tick(650);
  assert.equal(a.st.safe.cleg, 'ask'); assert.equal(a.api.chanOk(a.st.safe), false); assert.match(a.api.line().t, /μόνο σε αυτό το κινητό: δεν ειδοποιείται αυτόματα/); assert.equal(a.api.stat().k, 'leg');
  let sh = a.sheet(); assert.equal(sh.o.title, 'Να γίνει επαφή του λογαριασμού σου;'); assert.match(text(sh.o.body), /«Άννα»/);
  sh.close(); assert.equal(a.st.safe.email, 'anna@x.com', '✕: τίποτα δεν σβήνεται'); assert.equal(srv.c.u1, undefined);
  await a.api.pull(); await tick(650); assert.equal(a.st.sheets.length, 1, 'δεν ξαναρωτά μόνη της στην ίδια εκτέλεση');
  assert.deepEqual(await a.api.legYes(), { st: 'ok' }); assert.equal(srv.c.u1.email, 'anna@x.com'); assert.equal(srv.c.u1.name, 'Άννα'); assert.equal(a.st.safe.cuid, 'u1'); assert.equal(a.st.safe.cleg, undefined); assert.equal(a.api.chanOk(a.st.safe), true);
  delete srv.c.u1; a = mk(); await a.api.pull(); await tick(650); find(a.sheet().o.body, 'clno').click(); await tick(5);
  assert.equal(a.st.safe.email, ''); assert.equal(a.st.safe.name, ''); assert.equal(a.st.safe.cuid, 'u1'); assert.equal(a.st.safe.active, true); assert.equal(a.st.safe.id, 't5'); assert.equal(srv.c.u1, undefined);
});
test('χωρίς σήμα: «όπως ήταν … · χωρίς σήμα, δεν ελέγχθηκε», ποτέ ✓· παλιά επαφή που δεν έχει ελεγχθεί ποτέ: «όπως είναι στο κινητό»', async () => {
  const srv = new Srv(); srv.c.u1 = { ...ANNA }; const a = phone(srv); await a.api.pull(); srv.off = true; await a.api.pull();
  const s = a.api.stat(); assert.equal(s.k, 'old'); assert.match(s.t, /^Άννα · όπως ήταν \d+\/\d+ \d\d:\d\d · χωρίς σήμα, δεν ελέγχθηκε$/); assert.ok(!/✓/.test(s.t));
  const b = phone(srv, { safe: { name: 'Μαρία', email: 'm@x.com' } }); await b.api.pull();
  assert.equal(b.api.stat().t, 'Μαρία · όπως είναι στο κινητό · χωρίς σήμα, δεν ελέγχθηκε'); assert.equal(b.st.safe.email, 'm@x.com');
  assert.deepEqual(b.api.line(), { ok: false, unk: true, t: 'Η επαφή σου δεν ελέγχθηκε ακόμη στον λογαριασμό (χωρίς σήμα)' }, 'κανένα ✓ πριν την επιβεβαιώσει ο λογαριασμός'); assert.equal(b.api.chanOk(b.st.safe), true, 'αλλά δεν μπλοκάρει την Έναρξη με «ΔΕΝ θα ειδοποιηθεί»');
});
test('χωρίς λογαριασμό: η αλλαγή μένει μόνο στο κινητό και δεν φεύγει τίποτα', async () => {
  const srv = new Srv(); const a = phone(srv, { uid: '' }); assert.deepEqual(await a.api.edit({ name: 'Άννα', email: 'a@x.com' }), { st: 'local' });
  assert.equal(a.st.safe.email, 'a@x.com'); assert.equal(a.st.safe.cpend, undefined); assert.equal(srv.log.length, 0); assert.equal(a.api.stat(), null);
});
test('βάση χωρίς τη συνάρτηση (παλιά): γράφει όπως πριν, αλλά ΠΟΤΕ κενό πεδίο', async () => {
  const srv = new Srv({ old: true }); srv.c.u1 = { email: 'anna@x.com', tg_chat_id: 3 }; const a = phone(srv); await a.api.pull();
  assert.equal(a.api.old(), true); assert.equal(a.st.safe.email, 'anna@x.com'); assert.equal(a.st.safe.tgLinked, true);
  srv.log.length = 0; assert.deepEqual(await a.api.edit({ email: '' }), { st: 'fail', why: 'old' }); assert.equal(srv.c.u1.email, 'anna@x.com', 'το κενό δεν φεύγει ποτέ'); assert.ok(!srv.log.some(l => l.startsWith('POST'))); assert.equal(a.st.safe.email, 'anna@x.com', 'και το κινητό μένει με ό,τι έχει ο server');
  assert.deepEqual(await a.api.edit({ email: 'new@x.com' }), { st: 'ok' }); assert.equal(srv.c.u1.email, 'new@x.com');
});
/* ---------- δεύτερη έξοδος ---------- */
const T0 = '2026-12-24T05:34:00Z', D0 = '2026-12-24T10:47:00Z';
test('δεύτερη έξοδος: ο έλεγχος βρίσκει μόνο ανοιχτές εξόδους ΑΛΛΗΣ συσκευής· χωρίς σήμα ή με αργή απάντηση δεν ξέρει (null) και η Έναρξη προχωρά', async () => {
  const srv = new Srv(); srv.trips.push({ uid: 'u1', id: 'mine', status: 'active' }, { uid: 'u1', id: 'old-pend', status: 'active' }, { uid: 'u1', id: 'other', status: 'alerted', created_at: T0, due_at: D0 }, { uid: 'u1', id: 'done', status: 'done' }, { uid: 'u2', id: 'x', status: 'active' });
  const a = phone(srv, { safe: { id: 'mine' } }); a.st.pend = ['old-pend'];
  assert.deepEqual((await a.api.otherOpen(3000)).map(r => r.id), ['other']);
  a.st.online = false; assert.equal(await a.api.otherOpen(3000), null); a.st.online = true;
  srv.off = true; assert.equal(await a.api.otherOpen(3000), null); srv.off = false;
  srv.slow = 80; assert.equal(await a.api.otherOpen(20), null, 'αργή απάντηση → δεν περιμένει'); srv.slow = 0;
  const rest0 = srv.rest.bind(srv); srv.rest = async (u, p, o) => (p.startsWith('safety_trips?select=id') ? { json: async () => [{ status: 'done' }, null, { id: 5, status: 'active' }] } : rest0(u, p, o));
  assert.deepEqual(await a.api.otherOpen(0), [], 'γραμμές χωρίς id ή μη ανοιχτές δεν μετρούν');
});
test('δεύτερη έξοδος, φύλλο πριν από την έναρξη: τρία κουμπιά· «Εκείνη τελείωσε» ρωτά ξανά και κλείνει με closed_other (alerted χωρίς done_sent)· «Πίσω» δεν ξεκινά τίποτα', async () => {
  const srv = new Srv(); srv.c.u1 = { ...ANNA }; srv.trips.push({ uid: 'u1', id: 'o1', status: 'alerted', done_sent: false, created_at: T0, due_at: D0 }, { uid: 'u1', id: 'o2', status: 'active', done_sent: false, created_at: T0, due_at: D0 });
  const a = phone(srv); await a.api.pull(); const rows = await a.api.otherOpen(0); let how = null;
  a.api.o2Sheet(rows, false, h => { how = h; }); let sh = a.sheet();
  assert.equal(sh.o.title, 'Υπάρχει ήδη ανοιχτή έξοδος'); const tx = text(sh.o.body);
  assert.match(tx, /Άλλη συσκευή · ξεκίνησε (?:\S+ · )?\d\d:\d\d · επιστροφή (?:\S+ · )?\d\d:\d\d/); /* 25/12/2026: μετά τα μεσάνυχτα η εφαρμογή γράφει και τη μέρα («ξεκίνησε Πέμ · 07:34»)· το test έπεφτε κάθε νύχτα ώσπου το T0 να ξαναπέσει στη σημερινή μέρα */ assert.match(tx, /Άννα έχει ήδη ειδοποιηθεί ότι δεν γύρισες\./); assert.match(tx, /Κλείσε την άλλη έξοδο · ξεκίνα νέα/); assert.match(tx, /Κράτα και τις δύο/); assert.match(tx, /Άννα θα ειδοποιηθεί για όποια δεν κλείσει\./);
  find(sh.o.body, 'o2back').click(); assert.equal(how, null); assert.equal(sh.open, false); assert.equal(srv.trips[0].status, 'alerted');
  a.api.o2Sheet(rows, false, h => { how = h; }); sh = a.sheet(); find(sh.o.body, 'o2end').click(); await tick(5);
  let cf = a.sheet(); assert.equal(cf.o.title, 'Να κλείσει η άλλη έξοδος;'); assert.match(text(cf.o.body), /Αν κάποιος είναι ακόμη στη θάλασσα με το άλλο κινητό, μην την κλείσεις\. Οι ειδοποιήσεις θα σταματήσουν και Άννα θα λάβει μήνυμα ότι γύρισες\./); assert.ok(!/δεν θα ειδοποιηθεί/.test(text(cf.o.body)));
  assert.match(find(cf.o.body, 'o2keep').props.class, /pri/, 'τονισμένο το ασφαλές'); find(cf.o.body, 'o2keep').click(); await tick(5); assert.equal(how, null, '«Κράτα την ανοιχτή»: τίποτα'); assert.equal(srv.trips[0].status, 'alerted');
  find(sh.o.body, 'o2end').click(); await tick(5); a.sheet().close(); await tick(5); assert.equal(srv.trips[0].status, 'alerted', 'το ✕ δεν κλείνει τίποτα');
  find(sh.o.body, 'o2end').click(); await tick(5); find(a.sheet().o.body, 'o2close').click(); await tick(20);
  assert.equal(how, 'closed'); assert.equal(srv.trips[0].status, 'done'); assert.ok(srv.trips[0].closed_other); assert.equal(srv.trips[0].done_sent, false, 'alerted: η επαφή παίρνει «γύρισε»');
  assert.equal(srv.trips[1].status, 'done'); assert.equal(srv.trips[1].done_sent, true); assert.ok(srv.trips[1].closed_other);
  a.api.o2Sheet([{ id: 'z', status: 'active', created_at: T0, due_at: D0 }], false, h => { how = h; }); sh = a.sheet(); assert.ok(!/έχει ήδη ειδοποιηθεί/.test(text(sh.o.body))); find(sh.o.body, 'o2both').click(); assert.equal(how, 'both');
});
test('δεύτερη έξοδος: αν το κλείσιμο δεν φτάσει στον server, το φύλλο μένει και το λέει· βάση χωρίς τη στήλη closed_other → κλείνει χωρίς αυτήν', async () => {
  const srv = new Srv(); srv.trips.push({ uid: 'u1', id: 'o1', status: 'active' }); const a = phone(srv); let how = null;
  a.api.o2Sheet([{ id: 'o1', status: 'active' }], false, h => { how = h; }); srv.off = true; const s0 = a.sheet(); find(s0.o.body, 'o2end').click(); await tick(5); assert.match(text(a.sheet().o.body), /μην την κλείσεις\. Η επαφή σου δεν θα ειδοποιηθεί για αυτήν\./); find(a.sheet().o.body, 'o2close').click(); await tick(20);
  assert.equal(how, null); assert.equal(s0.open, true); assert.match(a.st.toasts.pop(), /Δεν έκλεισε/);
  srv.off = false; const rest0 = srv.rest.bind(srv); srv.rest = async (u, p, o) => { if (o && o.method === 'PATCH' && /closed_other/.test(o.body)) throw new Error('HTTP 400 {"code":"PGRST204","message":"closed_other"}'); return rest0(u, p, o); };
  assert.equal(await a.api.closeOther([{ id: 'o1' }]), true); assert.equal(srv.trips[0].status, 'done'); assert.equal(srv.trips[0].closed_other, undefined);
});
test('μετά την έναρξη: ο έλεγχος ξαναγίνεται (και όταν γυρίσει το σήμα)· το φύλλο βγαίνει μία φορά ανά έξοδο, «Πίσω» = «Κράτα και τις δύο», η έξοδος δεν σταματά· όχι για έξοδο από ρολόι', async () => {
  const srv = new Srv(); srv.trips.push({ uid: 'u1', id: 'other', status: 'active', created_at: T0, due_at: D0 });
  const a = phone(srv, { safe: { active: true, id: 'mine', o2: 0, o2ids: [] } });
  srv.off = true; await a.api.o2After(); assert.equal(a.st.safe.o2, 0, 'χωρίς απάντηση: θα ξαναδοκιμάσει'); assert.equal(a.st.sheets.length, 0);
  srv.off = false; await a.api.o2After(); assert.equal(a.st.safe.o2, 2); assert.deepEqual(a.st.safe.o2ids, ['other']);
  const sh = a.sheet(); assert.match(text(sh.o.body), /Κλείσε την άλλη έξοδο/); assert.ok(!/ξεκίνα νέα/.test(text(sh.o.body)));
  assert.equal(find(sh.o.body, 'o2back'), null, 'μετά την έναρξη δεν υπάρχει «Πίσω»'); sh.close(); assert.equal(a.st.safe.active, true); assert.equal(a.st.backs, 0);
  await a.api.o2After(); assert.equal(a.st.sheets.length, 1, 'δεν ξαναρωτά');
  /* «Κράτα και τις δύο» ΠΡΙΝ από την έναρξη → μετά δεν ξαναρωτά για την ίδια, αλλά ρωτά για νέα */
  const b = phone(srv, { safe: { active: true, id: 'mine2', o2: 0, o2ids: ['other'] } }); await b.api.o2After(); assert.equal(b.st.sheets.length, 0);
  const c = phone(srv, { safe: { active: true, id: 'w', fromWatch: 1, o2: 0 } }); await c.api.o2After(); assert.equal(c.st.sheets.length, 0); assert.equal(c.st.safe.o2, 0);
  const start = TR.slice(TR.indexOf('function start(o){'), TR.indexOf('function cond0('));
  assert.match(start, /s\.o2=0; s\.o2ids=\(!o\.fromWatch&&startO2\)\|\|\[\]; startO2=null;/); assert.match(start, /setTimeout\(o2After,15000\);/);
  assert.match(TR, /if\(s\.o2!==2\) o2After\(\);/); assert.match(TR, /setTimeout\(o2After,4000\);/);
});
test('το ▶ γράφει «Έλεγχος…» έως 3″ και ανοίγει το φύλλο· χωρίς απάντηση ξεκινά κανονικά', () => {
  const go = TR.slice(TR.indexOf("var gpsAsked=false, olOk=null, ncOk=false, o2Ok=false;"), TR.indexOf('pcLink=B.offline'));
  assert.match(go, /if\(!o2Ok&&Cl\(\)&&B\.sheet\)\{[^\n]*T\('Έλεγχος…','Checking…'\);\n\s*otherOpen\(3000\)\.then\(function\(rows\)\{/);
  assert.match(go, /o2Ok=rows\?'none':'unk'; go\.click\(\);/);
  assert.ok(go.indexOf('otherOpen(3000)') < go.indexOf("ls.set('alkyon-gps',gp.checked?'1':'0')"), 'πριν ξεκινήσει οτιδήποτε');
  assert.ok(!/otherOpen|o2Sheet/.test(TR.slice(TR.indexOf('B.tripJoin=function'), TR.indexOf('B.tripStart=function'))), 'η έξοδος από το ρολόι δεν περνά από τον έλεγχο');
});
test('η πρώτη συσκευή μαθαίνει στον κύκλο ότι η έξοδός της έκλεισε από άλλη: τελειώνει τοπικά και το γράφει', async () => {
  const srv = new Srv(); srv.trips.push({ uid: 'u1', id: 'mine', status: 'active' }); const a = phone(srv, { safe: { active: true, id: 'mine', onSrv: 1, start: Date.now() - 3600e3 } });
  await a.api.coCheck(); assert.equal(a.st.backs, 0);
  srv.trips[0].status = 'done'; await a.api.coCheck(); assert.equal(a.st.backs, 0, 'κλειστή χωρίς closed_other (π.χ. από το ρολόι): δεν είναι δική του δουλειά');
  srv.trips[0].closed_other = '2026-12-24T09:00:00Z'; await a.api.coCheck(); assert.equal(a.st.backs, 1); assert.equal(a.st.safe.active, false); assert.equal(a.st.safe.closedOther, 1);
  await tick(1000); assert.equal(a.sheet().o.title, 'Η έξοδος έκλεισε από άλλη συσκευή'); assert.match(text(a.sheet().o.body), /Αν είσαι ακόμη έξω, ξεκίνα νέα έξοδο\./);
  assert.match(TR, /if\(Date\.now\(\)-coAt>=170000\) coCheck\(\);/);
  const b = phone(srv, { safe: { active: true, id: 'local-only', onSrv: 0 } }); srv.log.length = 0; await b.api.coCheck(); assert.equal(srv.log.length, 0, 'έξοδος που δεν είναι στον server: καμία ερώτηση');
});
test('έξοδος που ξαναγράφτηκε «active» πάνω σε alerted (alerted_at): κλείνει ΧΩΡΙΣ done_sent και το φύλλο γράφει ότι η επαφή έχει ειδοποιηθεί', async () => {
  const srv = new Srv(); srv.c.u1 = { ...ANNA }; srv.trips.push({ uid: 'u1', id: 'o1', status: 'active', alerted_at: T0, done_sent: false, created_at: '2026-12-23T05:34:00Z', due_at: D0 });
  const a = phone(srv); await a.api.pull(); const rows = await a.api.otherOpen(0); a.api.o2Sheet(rows, false, () => {});
  assert.match(text(a.sheet().o.body), /έχει ήδη ειδοποιηθεί/); assert.match(text(a.sheet().o.body), /ξεκίνησε ΜΕΡΑ · \d\d:\d\d/, 'άλλη μέρα: γράφει και τη μέρα');
  assert.equal(await a.api.closeOther(rows), true); assert.equal(srv.trips[0].status, 'done'); assert.equal(srv.trips[0].done_sent, false); assert.ok(srv.trips[0].closed_other);
});
test('ο server την κάνει alerted ανάμεσα στα PATCH → δεύτερος γύρος, κλείνει με «γύρισε»', async () => {
  const srv = new Srv(); srv.trips.push({ uid: 'u1', id: 'o1', status: 'active', done_sent: false }); const a = phone(srv); const rest0 = srv.rest.bind(srv); let n = 0;
  srv.rest = async (u, p, o) => { if (o && o.method === 'PATCH' && ++n === 3) { srv.trips[0].status = 'alerted'; srv.trips[0].alerted_at = T0; return { ok: true, json: async () => null }; } return rest0(u, p, o); };
  assert.equal(await a.api.closeOther([{ id: 'o1' }]), true); assert.equal(srv.trips[0].status, 'done'); assert.equal(srv.trips[0].done_sent, false);
});
test('το ✓ λήγει: χωρίς σήμα (ή μετά από 10′) η ένδειξη γίνεται «όπως ήταν … δεν ελέγχθηκε»· πρώτη επαφή που περιμένει αποστολή: «κανείς δεν ειδοποιείται»', async () => {
  const srv = new Srv(); srv.c.u1 = { ...ANNA }; const a = phone(srv); await a.api.pull(); assert.equal(a.api.stat().k, 'ok');
  a.st.online = false; assert.equal(a.api.stat().k, 'old'); a.st.online = true; assert.equal(a.api.stat().k, 'ok');
  assert.match(BLOCK, /fresh=tried&&cSeen\.ok&&navigator\.onLine!==false&&Date\.now\(\)-cSeen\.t<CFRESH/); assert.match(BLOCK, /CFRESH=600000/);
  const srv2 = new Srv(); const b = phone(srv2); await b.api.pull(); srv2.off = true; await b.api.edit({ name: 'Νέα', email: 'n@x.com' });
  assert.equal(b.api.stat().t, 'Δεν στάλθηκε ακόμη · ώσπου να βρεις σήμα, κανείς δεν ειδοποιείται'); assert.equal(b.api.hasContact(b.st.safe), false);
});
test('νέα αλλαγή όσο η προηγούμενη είναι στον δρόμο: η απάντηση της παλιάς δεν τη σβήνει, φεύγει και η νέα', async () => {
  const srv = new Srv(); srv.c.u1 = { email: 'a@x.com', rev: 1 }; const a = phone(srv); await a.api.pull(); srv.slow = 25;
  const p1 = a.api.edit({ name: 'Πρώτη' }); await tick(35); const p2 = a.api.edit({ phone: '+3571' }); await p1; await p2; await tick(120);
  assert.equal(srv.c.u1.name, 'Πρώτη'); assert.equal(srv.c.u1.phone, '+3571'); assert.equal(a.st.safe.cpend, undefined);
});
test('παλιά επαφή μόνο με Telegram και στις δύο πλευρές: όνομα και τηλέφωνο του κινητού δεν χάνονται', async () => {
  const srv = new Srv(); srv.c.u1 = { tg_chat_id: 9, tg_name: 'M', rev: 0 }; const a = phone(srv, { safe: { name: 'Μαρία', phone: '+3579', tgLinked: true } }); await a.api.pull();
  assert.equal(srv.c.u1.name, 'Μαρία'); assert.equal(srv.c.u1.phone, '+3579'); assert.equal(a.st.safe.name, 'Μαρία'); assert.equal(a.st.safe.tgLinked, true);
});
test('η έξοδος μένει δεμένη με τον λογαριασμό που την ξεκίνησε· διάβασμα που κολλά ελευθερώνεται και δεν μπλοκάρει άλλον λογαριασμό', async () => {
  assert.match(TR, /s\.tuid=cUid\(\)\|\|'';/); assert.match(TR, /if\(!uid\|\|!s\.active\|\|tripMine\(Object\.assign\(\{\},s,\{sosAt:0\}\),uid\)\|\|s\.noAlert\) return false; s\.noAlert=true;/); /* δηλωμένη αλλαγή DOT-M14-REVIEW-01 */ /* εκτελείται στο m14-trip-ack */ assert.match(TR, /cGuard\(\); tripOwner\(\); setTimeout\(pullContact,400\);/);
  assert.match(BLOCK, /if\(cBusy&&cBusy\.uid===uid\) return cBusy\.p;/); assert.match(BLOCK, /rej\(new Error\('timeout'\)\); \},12000\)/);
  const srv = new Srv(); srv.c.u1 = { ...ANNA }; srv.c.u2 = { email: 'bob@x.com', rev: 1 }; srv.slow = 30; const a = phone(srv); const p = a.api.pull(); a.st.uid = 'u2'; const p2 = a.api.pull(); await p; await p2;
  assert.equal(a.st.safe.email, 'bob@x.com', 'το διάβασμα του νέου λογαριασμού δεν περίμενε το παλιό');
  assert.match(TR, /if\(go\.isConnected===false\) return;/);
});
/* ---------- αποσύνδεση ---------- */
test('Αποσύνδεση με αλλαγή επαφής που δεν έχει σταλεί: το λέει πρώτα· «Πίσω» δεν αποσυνδέει', async () => {
  const srv = new Srv(); srv.c.u1 = { ...ANNA }; const a = phone(srv); await a.api.pull(); srv.off = true; await a.api.edit({ phone: '+1' }); let ran = 0; const run = async () => { ran++; return {}; };
  a.st.answers.push(false); assert.deepEqual(await a.api.signOut(run), { cancel: true }); assert.equal(ran, 0); assert.match(a.st.asks[0], /δεν έχει σταλεί ακόμη και θα χαθεί με την αποσύνδεση/);
  a.st.answers.push(true); await a.api.signOut(run); assert.equal(ran, 1); assert.equal(a.st.safe.cpend, undefined);
});
test('ρητή Αποσύνδεση χωρίς έξοδο: τρέχει και ΜΕΤΑ φεύγει η επαφή από το κινητό', async () => {
  const srv = new Srv(); srv.c.u1 = { ...ANNA }; const a = phone(srv); await a.api.pull(); let ran = 0;
  const r = await a.api.signOut(async () => { ran++; assert.equal(a.st.safe.email, 'anna@x.com', 'όχι πριν τελειώσει η αποσύνδεση'); return { synced: true }; });
  assert.deepEqual(r, { synced: true }); assert.equal(ran, 1); assert.equal(a.st.safe.email, undefined); assert.equal(a.st.safe.cuid, undefined); assert.equal(a.st.sheets.length, 0);
});
test('Αποσύνδεση με έξοδο σε εξέλιξη: ρωτά· «Πίσω» δεν αλλάζει τίποτα· «Τέλος εξόδου και αποσύνδεση» σβήνει μόνο αφού ο server μάθει το τέλος', async () => {
  const srv = new Srv(); srv.c.u1 = { ...ANNA }; srv.trips.push({ uid: 'u1', id: 't1', status: 'active' });
  const a = phone(srv); await a.api.pull(); Object.assign(a.st.safe, { active: true, id: 't1', onSrv: 1 }); let ran = 0; const run = async () => { ran++; return {}; };
  let p = a.api.signOut(run); let sh = a.sheet(); assert.equal(sh.o.title, 'Έχεις έξοδο σε εξέλιξη'); assert.match(text(sh.o.body), /Τέλος εξόδου και αποσύνδεση/); assert.match(text(sh.o.body), /Η επαφή σου μαθαίνει ότι γύρισες\./);
  find(sh.o.body, 'sotback').click(); assert.deepEqual(await p, { cancel: true }); assert.equal(ran, 0); assert.equal(a.st.safe.active, true); assert.equal(a.st.safe.email, 'anna@x.com'); assert.equal(a.st.backs, 0);
  p = a.api.signOut(run); sh = a.sheet(); sh.close(); assert.deepEqual(await p, { cancel: true }, 'το ✕ = Πίσω');
  a.st.safe.synced = true;   /* από την τελευταία «active» αποστολή */
  a.st.onBack = () => { srv.trips[0].status = 'done'; a.st.safe.synced = true; }; p = a.api.signOut(run); find(a.sheet().o.body, 'sotgo').click(); await p;
  assert.equal(a.st.backs, 1); assert.equal(a.st.syncedAtBack, null, 'το παλιό synced μηδενίζεται πριν από το τέλος'); assert.equal(ran, 1); assert.equal(a.st.safe.active, false); assert.equal(a.st.safe.email, undefined);
});
test('Αποσύνδεση με έξοδο: το τέλος ΔΕΝ έφτασε στον server (παλιό synced:true, η αποστολή αποτυγχάνει ή ο server τη δείχνει ακόμη ανοιχτή) → καμία αποσύνδεση, η επαφή μένει', async () => {
  for (const mode of ['fail', 'stillopen']) { const srv = new Srv(); srv.c.u1 = { ...ANNA }; srv.trips.push({ uid: 'u1', id: 't1', status: 'active' });
    const a = phone(srv); await a.api.pull(); Object.assign(a.st.safe, { active: true, id: 't1', onSrv: 1, synced: true }); let ran = 0;
    a.st.onBack = () => { a.st.safe.synced = mode === 'fail' ? false : true; };   /* stillopen: το κινητό νομίζει ότι έφτασε, ο server όχι */
    const p = a.api.signOut(async () => { ran++; return {}; }); const sh = a.sheet(); find(sh.o.body, 'sotgo').click(); await tick(900);
    assert.equal(ran, 0, mode); assert.equal(a.st.safe.email, 'anna@x.com'); assert.equal(sh.open, true); assert.match(find(sh.o.body, 'sottx').textContent, /το κλείσιμο δεν επιβεβαιώθηκε στον server\. Η επαφή σου μπορεί να ειδοποιηθεί\./);
    find(sh.o.body, 'sotback').click(); assert.deepEqual(await p, { cancel: true }); }
});
test('Αποσύνδεση με έξοδο και ΧΩΡΙΣ σήμα: η έξοδος δεν τελειώνει και τίποτα δεν σβήνεται· «Αποσύνδεση έτσι κι αλλιώς» είναι ρητή δεύτερη επιλογή', async () => {
  const srv = new Srv(); srv.c.u1 = { ...ANNA }; const a = phone(srv); await a.api.pull(); Object.assign(a.st.safe, { active: true, id: 't1', onSrv: 1 }); let ran = 0; const run = async () => { ran++; return {}; };
  srv.off = true; const p = a.api.signOut(run); const sh = a.sheet(); find(sh.o.body, 'sotgo').click(); await tick(20);
  assert.equal(a.st.backs, 0); assert.equal(ran, 0); assert.equal(a.st.safe.email, 'anna@x.com'); assert.equal(sh.open, true);
  assert.equal(find(sh.o.body, 'sottx').textContent, 'Δεν μπορώ να κλείσω την έξοδο χωρίς σήμα. Η επαφή σου θα ειδοποιηθεί αν δεν κλείσει. Για να την κλείσεις, συνδέσου ξανά όταν βρεις σήμα.'); assert.equal(find(sh.o.body, 'sotgo').textContent, 'Αποσύνδεση έτσι κι αλλιώς');
  find(sh.o.body, 'sotgo').click(); await p; assert.equal(ran, 1); assert.equal(a.st.safe.active, true, 'η έξοδος μένει ανοιχτή'); assert.equal(a.st.safe.email, undefined);
});
test('οι δύο κλήσεις αποσύνδεσης περνούν από το B.tripSignOut· η αποσύνδεση με έξοδο δεν ανοίγει τις ερωτήσεις μετά την έξοδο', () => {
  assert.match(fs.readFileSync(path.join(ROOT, 'v4/account.js'), 'utf8'), /\(B\.tripSignOut\?B\.tripSignOut\(run\):run\(\)\)\.then\(function\(r\)\{ if\(r&&r\.cancel\) return; sh\.close\(\); remount\(\); \}\)/);
  assert.match(fs.readFileSync(path.join(ROOT, 'v4/profile-view.js'), 'utf8'), /\(B\.tripSignOut\?B\.tripSignOut\(run\):run\(\)\)\.then\(function\(r\)\{ r=r\|\|\{\}; if\(r\.cancel\)\{ lock\(false\); msg\.textContent=''; return; \}/);
  assert.match(TR, /quiet=quietEnd; quietEnd=false;/); assert.match(TR, /if\(quiet\) return;[^\n]*if\(B\.speciesFill\) B\.speciesFill\(s\.id,next\); else next\(\);/); assert.match(TR, /if\(s\.recw\.k\|\|quiet\|\|!B\.ask\)\{ keep\(\); return; \}/);
});
test('Έναρξη χωρίς λογαριασμό: η γραμμή είναι κουμπί προς την κάρτα επαφής, και μετά την αποθήκευση η Έναρξη ξαναζωγραφίζεται', () => {
  assert.match(TR, /if\(!logged\)\{ lines\.push\(h\('button',\{type:'button',class:'linkbtn tsl warn tsnoacc',text:cl\.t,onclick:openContact\}\)\); \}/);
  assert.match(TR, /B\.safetyCard\(\{onSaved:function\(\)\{ try\{ cs\.close\(\); \}catch\(e\)\{\} \}\}\),stack:true,onclose:function\(\)\{ setTimeout\(scFresh,60\); \}/);
  assert.match(TR, /if\(Cl\(\)\) pullContact\(\)\.then\(scFresh,scFresh\);/);
});
test('privacy: η αυτόματη ειδοποίηση φεύγει και με email (ΕΛ και EN)', () => {
  const P = fs.readFileSync(path.join(ROOT, 'privacy.html'), 'utf8');
  assert.match(P, /Automatic alerts to your contact are sent through Telegram and\/or by email, depending on what you have set up for your contact\./);
  assert.match(P, /Οι αυτόματες ειδοποιήσεις στην επαφή πηγαίνουν μέσω Telegram ή\/και με email, ανάλογα με το τι έχεις ορίσει για την επαφή\./);
  assert.match(P, /Δεν μπορείς να αφαιρέσεις το τελευταίο κανάλι ειδοποίησης όσο έχεις ανοιχτή έξοδο\./); assert.match(P, /You cannot remove the last alert channel while you have a trip in progress\./);
  /* Dinos 24/12 16:15 «Ναι»: όνομα του Resend, τι λαμβάνουν οι πάροχοι, ενημέρωση της επαφής */
  assert.match(P, /μέσω της υπηρεσίας αποστολής email που χρησιμοποιούμε \(Resend\)\. Ανάλογα με την ειδοποίηση, κάθε υπηρεσία λαμβάνει το αναγνωριστικό συνομιλίας Telegram ή το email της επαφής σου/); assert.match(P, /through our email delivery service \(Resend\)\. Depending on the alert/);
  assert.match(P, /Ενημέρωσε την επαφή σου ότι την πρόσθεσες\./); assert.match(P, /Please tell your contact that you have added them\./);
});
