/* Alkyon · om-route (wx-proxy-srv 1.14.192, Κ5.1 + Κ1.40, Dinos 7/12 16:39–16:41 «ναι», τρόπος Β): οι κλήσεις του SERVER μας στο Open-Meteo
   (Supabase functions quick-processor / watch / water-clarity / wind-grid και GitHub Actions safety-job) περνούν από τον Worker «wx»
   (κοινή μνήμη + ένας μετρητής) με την κεφαλίδα x-alkyon-srv. ΜΟΝΙΜΗ εφεδρεία: αν ο Worker δεν απαντά → απευθείας στο Open-Meteo, με το
   εμπορικό κλειδί (customer-…, OM_KEY) αν υπάρχει — επιτρέπεται, γιατί ο server είναι δικός μας. Οι ειδοποιήσεις ασφαλείας δεν εξαρτώνται
   ποτέ μόνο από τον Worker.
   wx-srv-on (7/12 20:41, Dinos «ό,τι μου πεις, να τελειώσουμε γρήγορα»): μέσω Worker ΑΠΟ ΠΡΟΕΠΙΛΟΓΗ, χωρίς να χρειάζεται secret. Ο server μας
   κάνει λίγες κλήσεις (πολύ κάτω από τα όρια IP 1.200/300 του Worker)· αν ξεπεραστούν ή πέσει ο Worker → απευθείας (μόνιμη εφεδρεία).
   Ρυθμίσεις (προαιρετικές): WX_SRV_KEY (= SRV_KEY του Worker → χωρίς όρια IP) · OM_KEY (μετά τη συνδρομή) · WX_BASE · WX_OFF=1 (απευθείας, όπως πριν).
   Πηγή: om-route.js — μπαίνει αυτόματα από το build_edge.py. */
(function () {
  var G = globalThis; if (G.__alkyonOmRoute || typeof G.fetch !== 'function') return; G.__alkyonOmRoute = 1;
  var F = G.fetch.bind(G);
  var env = function (k) { try { if (typeof Deno !== 'undefined' && Deno.env) return (Deno.env.get(k) || '').trim(); } catch (e) {} try { return String((G.process && G.process.env && G.process.env[k]) || '').trim(); } catch (e) { return ''; } };
  var RE = /^https:\/\/(api|archive-api|marine-api|geocoding-api)\.open-meteo\.com\/v1\/([a-z_]+)\?(.*)$/;
  G.__alkyonOmStat = { worker: 0, direct: 0 };
  G.fetch = function (input, init) {
    var u = typeof input === 'string' ? input : (input && input.url) || '', m = RE.exec(u), meth = (init && init.method) || (input && input.method) || 'GET';
    if (!m || String(meth).toUpperCase() !== 'GET') return F(input, init);
    var sk = env('WX_SRV_KEY'), key = env('OM_KEY'), base = env('WX_BASE') || 'https://alkyonfishing.com/wx', off = env('WX_OFF') === '1';
    var direct = function () { G.__alkyonOmStat.direct++;
      if (key && m[1] !== 'geocoding-api') return F('https://customer-' + m[1] + '.open-meteo.com/v1/' + m[2] + '?' + m[3] + '&apikey=' + encodeURIComponent(key), init);
      return F(u, init); };
    if (off) return direct();
    var h = {}; try { var ih = init && init.headers; if (ih && typeof ih.forEach === 'function' && !Array.isArray(ih)) ih.forEach(function (v, k) { h[k] = v; }); else if (ih) Object.assign(h, ih); } catch (e) {}
    if (sk) h['x-alkyon-srv'] = sk;
    return F(base.replace(/\/$/, '') + '/om/' + m[1] + '/v1/' + m[2] + '?' + m[3], Object.assign({}, init || {}, { headers: h }))
      .then(function (r) { if (r.ok) { G.__alkyonOmStat.worker++; return r; } return direct(); },
        function (e) { if (init && init.signal && init.signal.aborted) throw e; return direct(); });
  };
})();
