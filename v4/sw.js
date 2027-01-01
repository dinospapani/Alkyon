/* Alkyon 4 · service worker (μόνο για τον φάκελο v4/).
   Δικά μας αρχεία: πρώτα δίκτυο, αλλιώς αποθηκευμένο αντίγραφο. Γραμματοσειρές: αποθηκευμένο αντίγραφο πρώτα. */
const V = 'alkyon4-1.14.398';
const PACKS = ['../packs/index.json', '../packs/country-CY.json', '../packs/country-EU.json', '../packs/country-EU-MED.json', '../packs/country-GR.json', '../packs/emergency.json', '../packs/laws-local.json', '../packs/laws-world.json', '../packs/laws2-CY.json', '../packs/laws2-EU.json', '../packs/laws2-GR.json', '../packs/region-cy.json', '../packs/region-gr.json', '../packs/region-gr-local.json', '../packs/region/CY.json', '../packs/region/EU.json', '../packs/region/EU-MED.json', '../packs/region/GR.json', '../packs/species-cy100.json', '../packs/species-cy100-en.json']; /* @generated: node tools/build-packs.mjs (από packs/index.json) */
/* r-model: τα packs της εφαρμογής (CY, GR, ΕΕ, νόμοι, index) βγαίνουν από το packs/index.json με το tools/build-packs.mjs — όχι με το χέρι */
const SHELL = ['./', 'index.html', 'errlog.js', 'wxsrc.js', 'wxstore.js', 'app.css', 'forecast.css', 'country.js', 'country.bin', 'core.js', 'flags.js', 'syncmerge.js', 'fishctx.js', 'methods.js', 'wheresheet.js', 'freshlim.js', 'vessels.js', 'notif-i18n.js', 'data-el.js', 'spcanon.js', 'sections.js', 'sounder.js', 'baro.js', 'pdyn.js', 'cdyn.js', 'spgroup.js', 'effort.js', 'rate.js', 'admin-cond.js', 'sounder-parse.js', 'mydepth.js', 'legdock.js', 'sphab.js', 'section.js', 'castsim.js', 'sectaim.js', 'sectrec.js', 'sectui.js', 'sectgeo.js', 'sectcfg.js', 'sectrack.js', 'sectdrift.js', 'sectdb.js', 'sectev.js', 'sectlock.js', 'sectgrid.js', 'sectzone.js', 'sectcalc.js', 'sectsnd.js', 'sectanchor.js', 'sectcast.js', 'sectpass.js', 'sectpoint.js', 'sectmag.js', 'sectfish.js', 'sectjog.js', 'secthab.js', 'sectpic.js', 'sectshore.js', 'img/sect/posidonia.webp', 'img/sect/reef.webp', 'img/sect/sand.webp', 'img/sect/sea.webp', 'ui.js', 'shell.js', 'lazy.js', 'bgmem.js', 'clarity.js', 'forecast-view.js', 'condat.js', 'waveat.js', 'landpt.js', '../seastate-core.js', 'forecast-more.js', 'tide.js', 'pwchart.js', 'advise.js', 'tripfill.js', 'common.js', 'store.js', 'account.js', 'bite-form.js', 'quicklog.js', 'tripgear.js', 'phcrop.js', 'log-view.js', 'bitewin.js', 'profile-view.js', 'contrib.js', 'myspots.js', 'autospot.js', 'baglimit.js', 'log.css', 'map.css', 'polish.css', 'refine.css', 'polish.js', 'fonts/commissioner-greek.woff2', 'fonts/commissioner-latin.woff2', 'fonts/commissioner-latin-ext.woff2', 'map-view.js', 'worldland.js', 'worldland.bin', 'medland.js', 'wxfx.js', 'wxtop.js', 'wxpill.js', 'wxcard.js', 'tripwx.js', 'tripcard.js', 'ownzone.js', '../hab/cy.png', 'data/own-zone.json', 'opps.js', 'coordpick.js', 'extras.js', 'seabed.js', 'wrecks.js', 'seamarks.js', 'habitat.js', 'shallows.js', 'seafloor.js', 'bestspot.js', 'seacal.js', 'seareports.js', 'coordscan.js', 'portnotes.js', 'tackle-view.js', 'tackle-browse.js', 'tklabel.js', 'import-registry.js', 'tackle-core.js', 'tackle-art.js', 'tackle-match.js', 'gear-view.js', 'boat-view.js', 'vessels-view.js', 'friends-view.js', 'community-view.js', 'trip.js', 'wavetell.js', 'sosnear.js', 'say.js', 'troll.js', 'trip-extra.js', 'autostart.js', 'night.js', 'bigtrip.js', 'rodkey.js', 'records.js', 'live.js', 'help.js', 'sea-tools.js', 'storm-trip.js', 'smart.js', '../ext.js', '../divelog.js', '../coords.js', '../regions.js', '../windwatch.js', '../coastgrid.js', '../exposure.js', '../bitewx.js', 'alerts-view.js', 'cards.js', 'datatools.js', 'import-view.js', 'insights.js', 'years.js', 'backup.js', 'garmin.js', 'prefetch.js', 'plan.js', 'syscheck.js', 'start-pick.js', 'alk-hero-boat.jpg', 'alk-hero.jpg', 'alk-card-shore.jpg', 'alk-card-boat.jpg', 'alk-hero-spear.jpg', 'alk-th-boatrod.jpg', 'alk-th-spear.jpg', 'alk-th-lake.jpg', 'alk-th-shorerod.jpg', '../species.js', '../rules.js', 'guide-core.js', 'guide-view.js', '../cy100.js', '../bathy-lines.js', '../windmap.js', '../windlocal.js', '../seastate.js', '../ruler.js', '../ports.js', '../orient.js', '../navigator.js', '../route.js', '../coast/bw_cy.json', '../leaflet.js', '../leaflet.css', '../zones.js', '../zones-gr.js', '../gr-local.js', '../shoals.js', '../gr-places.js', '../laws-world.js', '../laws-local.js', '../packs.js', '../laws2.js', '../region.js', '../dams_levels.json', '../version.js', '../hist.js', 'manifest.webmanifest', '../units.js', '../knowledge.js', '../i18n.js', '../i18n-en.js', '../score-config.js', '../score-config2.js', '../score-core.js', '../forecast.js', '../snapshot.js', '../similar.js', '../spdepth.js', 'tzh.js', 'whycatch.js', 'tripsum.js', 'spotbest.js', 'fishlive.js', 'dq.js', 'offline.js', 'navsafe.js', 'lure.js', 'lure-sug.js', 'lure-adv.js', 'species-spots.js', 'lock-actions.js', 'lure-watch.js', '../personal.js', '../icon-192.png', '../migrate.js', '../tackle-lib-rod.js', '../tackle-lib-reel.js', '../tackle-lib-line.js', '../tackle-lib-leader.js', '../tackle-lib-hook.js', '../tackle-lib-lure.js', '../tackle-lib-acc.js', '../tackle-guide.js', '../fish-photos.js', '../cy100-en.js', '../push-config.js', 'zone-rules.js', 'tackle-suggest.js', 'trip-watch.js', 'depthbest.js', 'dlsnames.js', 'dlszones.js', 'tzfix.js'].concat(PACKS);
self.addEventListener('install', e => {
  e.waitUntil(caches.open(V).then(c => Promise.all(SHELL.map(u => c.add(new Request(u, { cache: 'reload' })).catch(() => {})) /* 1.3.3: χωρίς την HTTP cache, ώστε να μη μπουν παλιά αρχεία στη νέα έκδοση */)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => (k.startsWith('alkyon4-') && k !== V) || k === 'alkyon-knots').map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  const u = new URL(e.request.url);
  /* m-sysmap: οι σελίδες υγείας των server μας ζητούνται πάντα από το δίκτυο: ούτε αποθηκεύονται ούτε δίνονται από αποθήκη (παλιό «όλα καλά» = λάθος) */
  if (/(^|\.)alkyonfishing\.com$/.test(u.hostname) && /^\/(guard|wx|depth|live)\/(status|health|log)$/.test(u.pathname)) return;
  if (/^fonts\.(googleapis|gstatic)\.com$/.test(u.hostname)) {
    e.respondWith(caches.open(V).then(c => c.match(e.request).then(r => r || fetch(e.request).then(n => { if (n.ok || n.type === 'opaque') c.put(e.request, n.clone()); return n; }))));
    return;
  }
  /* πλακίδια χάρτη: πρώτα όσα κατέβασες για χρήση χωρίς σήμα (κοινή αποθήκη με την κλασική) */
  if (/(^|\.)(arcgisonline\.com|tile\.openstreetmap\.org|openseamap\.org)$/.test(u.hostname)) {
    e.respondWith(caches.open('alkyon-tiles').then(c => c.match(e.request.url, { ignoreVary: true })).then(r => r || fetch(e.request)));
    return;
  }
  /* depth 1.14.266: πακέτα βάθους (alkyonfishing.com/depth/…): το index.json πρώτα από το δίκτυο (αλλάζει κάθε πρωί), τα PNG πρώτα από την αποθήκη· χωρίς σήμα ό,τι κατέβηκε */
  if (u.hostname === 'alkyonfishing.com' && u.pathname.indexOf('/depth/') === 0) {
    const isIdx = /index\.json$/.test(u.pathname);
    const put = r => { if (r.ok) { const cp = r.clone(); caches.open('alkyon-depth').then(c => c.put(e.request.url, cp).then(() => { if (Math.random() < 0.03) c.keys().then(ks => { const n = ks.length - 1500; for (let i = 0; i < n; i++) c.delete(ks[i]); }); })); } return r; };
    const fromC = () => caches.open('alkyon-depth').then(c => c.match(e.request.url)); /* τα PNG έχουν ?v=<έκδοση index> → νέα μετά από κάθε ανέβασμα */
    /* index.json: ό,τι υπάρχει αμέσως και ανανέωση στο παρασκήνιο (2 MB — να μην περιμένει η Τομή) */
    e.respondWith(isIdx ? fromC().then(hit => { const net = fetch(e.request).then(put); if (hit) { e.waitUntil(net.catch(() => {})); return hit; } return net; }) : fromC().then(hit => hit || fetch(e.request).then(put)));
    return;
  }
  /* v31z521: βάθη (EMODnet) και καιρός (Open-Meteo): πρώτα ό,τι κατέβασες, μετά το δίκτυο· χωρίς σήμα, η τελευταία απάντηση για το ίδιο αίτημα */
  /* wx-proxy-app (1.14.190): και οι απαντήσεις του Worker καιρού (alkyonfishing.com/wx/om/…), αφού από 1.14.167 ο καιρός έρχεται από εκεί */
  if (/(^|\.)(emodnet-bathymetry\.eu|open-meteo\.com)$/.test(u.hostname) || (u.hostname === 'alkyonfishing.com' && u.pathname.indexOf('/wx/om/') === 0)) {
    /* m-storm-trip: κάθε αποθηκευμένη απάντηση καιρού έχει την ώρα λήψης (x-alk-at)· όποια βγαίνει από αποθήκη γράφει x-alk-cached. Χωρίς x-alk-at = άγνωστη ηλικία */
    const wx = !/emodnet/.test(u.hostname), old = r => wx && r && r.type !== 'opaque' ? restamp(r, { 'x-alk-cached': '1' }) : r;
    e.respondWith(caches.open('alkyon-tiles').then(c => c.match(e.request.url, { ignoreVary: true })).then(hit => hit ? old(hit) : fetch(e.request).then(r => {
      if (r.ok) { const cp = wx && r.type !== 'opaque' ? restamp(r.clone(), r.headers.get('x-wx-stale') ? {} : { 'x-alk-at': String(Date.now()) }) : r.clone(); caches.open('alkyon-offdata').then(c => c.put(e.request.url, cp).then(() => { if (Math.random() < 0.04) c.keys().then(ks => { const n = ks.length - 900; for (let i = 0; i < n; i++) c.delete(ks[i]); }); })); }
      return r;
    }).catch(err => caches.open('alkyon-offdata').then(c => c.match(e.request.url)).then(r => { if (r) return old(r); throw err; }))));
    return;
  }
  /* 1.9.65: φωτογραφίες της Κοινότητας: δεν αλλάζουν ποτέ (κάθε αρχείο έχει μοναδικό όνομα) → πρώτα η αποθήκη, ανοίγουν αμέσως και χωρίς σήμα */
  if (u.hostname === 'sgfohmqwdwtkhtrebnix.supabase.co' && u.pathname.indexOf('/storage/v1/object/public/community/') === 0) {
    e.respondWith(caches.open('alkyon-comm-img').then(c => c.match(e.request.url).then(hit => hit || fetch(e.request).then(r => {
      if (r.ok) { const cp = r.clone(); c.put(e.request.url, cp).then(() => { if (Math.random() < 0.05) c.keys().then(ks => { const n = ks.length - 400; for (let i = 0; i < n; i++) c.delete(ks[i]); }); }); }
      return r; }))));
    return;
  }
  /* r-model: πακέτα περιοχής που ΔΕΝ είναι ενσωματωμένα (άλλες χώρες): ζητούνται με ?h=<hash> από το region.js και μένουν στην αποθήκη
     «alkyon-region», που δεν σβήνεται στις αναβαθμίσεις (τη συμμαζεύει το region.js με το index). Πρώτα η αποθήκη, μετά το δίκτυο. */
  if (u.origin === location.origin && /\/packs\//.test(u.pathname) && u.searchParams.has('h')) {
    e.respondWith(caches.open('alkyon-region').then(c => c.match(e.request.url).then(hit => hit || fetch(e.request).then(r => { if (r.ok) c.put(e.request.url, r.clone()); return r; }))));
    return;
  }
  if (u.origin !== location.origin) return;
  /* m-depth-land: ακριβής ακτή (cx_*.json) σε δική της αποθήκη, ώστε να υπάρχει χωρίς σήμα και μετά από νέα έκδοση. Δίκτυο πρώτα (ως 2,5″), μετά ό,τι κατέβηκε */
  if (u.origin === location.origin && /\/cx_[NS]\d+[EW]\d+\.json$/.test(u.pathname)) {
    const old = () => caches.open('alkyon-coast').then(c => c.match(e.request.url, { ignoreVary: true }));
    const net = fetch(new Request(e.request, { cache: 'no-cache' })).then(r => { return r; });
    e.waitUntil(net.then(r => { if (!r.ok) return; const cp = r.clone(); return caches.open('alkyon-coast').then(c => c.put(e.request.url, cp)); }).catch(() => {}));
    e.respondWith(new Promise(res => { let d = false; const f = r => { if (!d && r) { d = true; res(r); } };
      const t = setTimeout(() => old().then(f), 2500);
      net.then(r => { clearTimeout(t); if (r.ok) f(r); else old().then(h => f(h || r)); }, () => { clearTimeout(t); old().then(h => f(h || Response.error())); }); }));
    return;
  }
  e.respondWith(own(e));
});
function restamp(r, add) { const h = new Headers(r.headers); h.delete('content-encoding'); h.delete('content-length'); Object.keys(add).forEach(k => h.set(k, add[k])); return new Response(r.body, { status: r.status, statusText: r.statusText, headers: h }); }
function knotFile(req) {
  return caches.open('alkyon-knots').then(c => c.match(req.url)).then(hit => {
    if (!hit) return fetch(req);
    const rg = req.headers.get('range');
    if (!rg) return hit;
    return hit.arrayBuffer().then(buf => {
      const m = /bytes=(\d*)-(\d*)/.exec(rg) || [], n = buf.byteLength;
      let s = m[1] ? +m[1] : 0, en = m[2] ? Math.min(+m[2], n - 1) : n - 1;
      if (!m[1] && m[2]) { s = Math.max(0, n - +m[2]); en = n - 1; }
      return new Response(buf.slice(s, en + 1), { status: 206, headers: { 'Content-Type': hit.headers.get('Content-Type') || 'video/mp4',
        'Content-Range': 'bytes ' + s + '-' + en + '/' + n, 'Content-Length': String(en - s + 1), 'Accept-Ranges': 'bytes' } });
    });
  });
}
/* v31z550: δικά μας αρχεία — πρώτα δίκτυο για να έρχονται αμέσως οι ενημερώσεις, ΑΛΛΑ αν το δίκτυο αργεί (αδύναμο σήμα στη θάλασσα)
   ή δεν υπάρχει, ανοίγει αμέσως από το αποθηκευμένο αντίγραφο και το δίκτυο συνεχίζει στο παρασκήνιο να ενημερώνει την αποθήκη. */
function own(e) {
  const nav = e.request.mode === 'navigate';
  /* 1.14.58: σελίδα HTML στη θέση αρχείου .js/.css (το είδαμε σε παλιό WebView: «Unexpected token '<'» σε κάθε αρχείο που φορτώνει αργότερα).
     Τέτοια απάντηση δεν αποθηκεύεται και δεν δίνεται ποτέ· αν είχε αποθηκευτεί, σβήνεται και ζητείται ξανά. */
  const asset = /\.(js|css)$/.test(new URL(e.request.url).pathname);
  const wrong = r => !!(r && asset && /text\/html/i.test(r.headers.get('Content-Type') || ''));
  const cached = () => caches.open(V).then(c => c.match(e.request, { ignoreSearch: nav }).then(r => { if (wrong(r)) { c.delete(e.request); return undefined; } return r || (nav ? c.match('index.html') : undefined); }));
  const net = fetch(new Request(e.request, { cache: 'no-cache' })).then(r => { if (wrong(r)) return fetch(new Request(e.request.url, { cache: 'reload' })).then(r2 => wrong(r2) ? Response.error() : r2); if (r.ok) { const cp = r.clone(); caches.open(V).then(c => c.put(e.request, cp)); } return r; });
  e.waitUntil(net.then(() => {}, () => {}));
  if (self.navigator && self.navigator.onLine === false) return cached().then(r => r || net);
  /* 1.6.1: αρχεία της εφαρμογής (js, css, εικόνες, η σελίδα): πρώτα από τη μνήμη της ίδιας έκδοσης, αμέσως· το δίκτυο ανανεώνει στο παρασκήνιο.
     Η αποθήκη ανήκει σε μία έκδοση (V) και γεμίζει ολόκληρη στην εγκατάσταση, άρα τα αρχεία ταιριάζουν πάντα μεταξύ τους· μια νέα έκδοση
     έρχεται με το νέο sw.js και η εφαρμογή ξαναφορτώνει («Ενημερώθηκε»). Τα δεδομένα (.json) μένουν πρώτα δίκτυο. */
  if (!/\.json(\?|$)/.test(new URL(e.request.url).pathname)) return cached().then(r => r || net);
  return new Promise(resolve => {
    let done = false; const fin = r => { if (!done && r) { done = true; resolve(r); } };
    const t = setTimeout(() => cached().then(fin), nav ? 2500 : 2000);
    net.then(r => { clearTimeout(t); fin(r); }, () => { clearTimeout(t); cached().then(r => { if (r) fin(r); else if (!done) { done = true; resolve(Response.error()); } }); });
  });
}

/* v31z521: ειδοποίηση εξόδου με κουμπιά «Ψάρι εδώ» / «Χάθηκε». Φαίνεται και στο ρολόι (Garmin, Wear OS).
   Το πάτημα γράφεται εδώ (IndexedDB bc4q) χωρίς να ανοίξει η εφαρμογή· η εφαρμογή το περνά στο Ημερολόγιο με την ώρα του και τη θέση της διαδρομής. */
function qdb() { return new Promise((res, rej) => { const r = indexedDB.open('bc4q', 1); r.onupgradeneeded = () => r.result.createObjectStore('q', { autoIncrement: true }); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); }); }
function qadd(v) { return qdb().then(db => new Promise((res, rej) => { const tx = db.transaction('q', 'readwrite'); tx.objectStore('q').add(v); tx.oncomplete = () => res(); tx.onerror = () => rej(tx.error); })); }
self.addEventListener('notificationclick', e => {
  const n = e.notification, d = n.data || {};
  if (!d.bc4trip) return;
  const en = d.lang === 'en', T = (a, b) => en ? b : a;
  if (e.action === 'fish' || e.action === 'lost') {
    const miss = e.action === 'lost', t = Date.now(), hm = new Date(t).toLocaleTimeString(en ? 'en-GB' : 'el-GR', { hour: '2-digit', minute: '2-digit', hour12: false });
    e.waitUntil(qadd({ t: t, miss: miss }).then(() => self.registration.showNotification(miss ? T('✕ Χάθηκε, ', '✕ Lost, ') + hm : T('🐟 Ψάρι, ', '🐟 Catch, ') + hm, {
      body: T('Γράφτηκε στο Ημερολόγιο. Πάτα ξανά για το επόμενο.', 'Saved to the Logbook. Tap again for the next one.'), tag: 'alkyon-trip', renotify: true, silent: false, requireInteraction: true, vibrate: [80],
      icon: '../icon-192.png', badge: '../badge-96.png', data: d, actions: n.actions && n.actions.length ? n.actions : [{ action: 'fish', title: T('🐟 Ψάρι εδώ', '🐟 Fish here') }, { action: 'lost', title: T('✕ Χάθηκε', '✕ Lost') }] }))
      .then(() => self.clients.matchAll({ type: 'window', includeUncontrolled: true })).then(cs => cs.forEach(c => c.postMessage({ type: 'bc4q' }))));
    return;
  }
  n.close();
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(cs => { const c = cs.find(x => /\/v4\//.test(x.url)); if (c) { c.postMessage({ type: 'bc4q' }); return c.focus(); } return self.clients.openWindow('./#map'); }));
});

