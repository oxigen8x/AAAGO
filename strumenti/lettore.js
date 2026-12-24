// Legge la programmazione dalle pagine pubbliche del sito (usato da genera.mjs).
(function () {
  'use strict';
  var MESI = ['gennaio', 'febbraio', 'marzo', 'aprile', 'maggio', 'giugno', 'luglio', 'agosto', 'settembre', 'ottobre', 'novembre', 'dicembre'];
  var CONTENITORE = /^(presentazione\s+stagione|innesti\s+\d|teatro\s+ragazzi\s+\d)/i;
  var ORA_MS = 3600000;

  function pulisci(s) { return (s || '').replace(/\s+/g, ' ').trim(); }
  function percorso(u) { // solo indirizzi del sito, resi relativi (www e non-www)
    try {
      var x = new URL(u, location.href);
      if (x.hostname.replace(/^www\./, '') !== location.hostname.replace(/^www\./, '') && !/(^|\.)artistiassociatigorizia\.it$/.test(x.hostname)) return '';
      return x.pathname + x.search;
    } catch (e) { return ''; }
  }
  function iso(g, m, a) { a = +a; if (a < 100) a += 2000; return a + '-' + ('0' + m).slice(-2) + '-' + ('0' + g).slice(-2); }

  async function testo(u) {
    var ctl = new AbortController(), t = setTimeout(function () { ctl.abort(); }, 25000);
    try {
      var r = await fetch(u, { cache: 'no-cache', credentials: 'omit', signal: ctl.signal });
      if (!r.ok) throw new Error(r.status + ' ' + u);
      return await r.text();
    } finally { clearTimeout(t); }
  }
  async function pagina(u) { return new DOMParser().parseFromString(await testo(u), 'text/html'); }

  function ruolo(slug) {
    var r = [['scuola', /scuola/], ['ragazzi', /ragazzi/], ['innesti', /innesti|bergamas/], ['danza', /danza/], ['cinema', /cinema/],
      ['laboratori', /laborator/], ['altri', /altri-eventi/], ['cormons', /cormons/], ['gradisca', /gradisca/]];
    for (var i = 0; i < r.length; i++) if (r[i][1].test(slug)) return r[i][0];
    return 'altri';
  }
  function annoSlug(slug) { var m = slug.match(/(20)?(\d\d)-(20)?(\d\d)\/?$/); return m ? +m[2] : 0; }

  // Le categorie della stagione si ricavano dal menu: quando il menu cambia, l'app si adegua da sola.
  function categorie(doc) {
    var viste = {};
    [].forEach.call(doc.querySelectorAll('nav a[href*="/events/categories/"], header a[href*="/events/categories/"], .menu-item a[href*="/events/categories/"]'), function (a) {
      var p = percorso(a.getAttribute('href')); if (!p) return;
      var slug = p.replace(/\/$/, '').split('/').pop(), r = ruolo(slug), n = annoSlug(slug);
      if (!viste[r] || n > viste[r].anno) viste[r] = { ruolo: r, url: p, anno: n };
    });
    return Object.keys(viste).map(function (k) { return viste[k]; });
  }

  function elenco(doc) {
    var out = [];
    [].forEach.call(doc.querySelectorAll('.em-category .col, .em-category-single .col, .em-item .col'), function (c) {
      var links = c.querySelectorAll('a[href*="/events/"]'), a = links[links.length - 1];
      if (!a) return;
      var url = percorso(a.getAttribute('href')), titolo = pulisci(a.textContent), t = pulisci(c.textContent);
      var d = t.match(/(\d\d)\/(\d\d)\/(\d\d)(?:\s*-\s*(\d\d)\/(\d\d)\/(\d\d))?\s*$/);
      if (!url || !titolo || !d || out.some(function (e) { return e.url === url; })) return;
      var im = c.querySelector('img'), src = im ? percorso(im.getAttribute('data-src') || im.getAttribute('src')) : '';
      var da = iso(d[1], d[2], d[3]);
      out.push({ url: url, titolo: titolo, img: /\/wp-content\//.test(src) ? src : '', da: da, a: d[4] ? iso(d[4], d[5], d[6]) : da });
    });
    return out;
  }

  function feed(xml) {
    var out = {}, d = new DOMParser().parseFromString(xml.trim(), 'text/xml');
    [].forEach.call(d.querySelectorAll('item'), function (i) {
      var l = i.querySelector('link'), s = i.querySelector('description'); if (!l || !s) return;
      var r = s.textContent.split(/<br\s*\/?>/i).map(pulisci), h = r[0].match(/(\d\d):(\d\d)/);
      out[percorso(l.textContent.trim())] = { ora: h ? h[1] + ':' + h[2] : '', luogo: pulisci(new DOMParser().parseFromString(r[1] || '', 'text/html').body.textContent) };
    });
    return out;
  }

  function norma(s) { return s.toLowerCase().normalize('NFD').replace(/[^a-z0-9]+/g, ' ').trim(); }
  function senzaTitolo(sotto, titolo) { // toglie dal sottotitolo cio' che ripete il titolo
    var a = norma(titolo), b = norma(sotto); if (!b || a.indexOf(b) >= 0) return '';
    if (b.indexOf(a) !== 0) return sotto;
    for (var i = 1; i <= sotto.length; i++) if (norma(sotto.slice(0, i)) === a) { while (i < sotto.length && norma(sotto.slice(0, i + 1)) === a) i++; return sotto.slice(i).replace(/^[\s.,:;–-]+/, ''); }
    return sotto;
  }
  function dettaglio(doc, titolo) {
    var p = doc.querySelector('.post-content') || doc.body, t = pulisci(p.textContent), out = { ora: '', citta: '', biglietti: '', sotto: '', data: '' };
    [].some.call(p.querySelectorAll('[class*="cs-highlight"]'), function (e) { var m = e.textContent.match(/(\d{1,2})[:.](\d\d)/); if (m) out.ora = m[1] + ':' + m[2]; return !!m; });
    [].some.call(p.querySelectorAll('[class*="cs-highlight"]'), function (e) { var m = pulisci(e.textContent).match(new RegExp('^\\S+\\s+(\\d{1,2})\\s+(' + MESI.join('|') + ')\\s+(\\d{4})$', 'i')); if (m) out.data = iso(+m[1], MESI.indexOf(m[2].toLowerCase()) + 1, m[3]); return !!m; });
    if (!out.ora) { var h = t.match(/(?:\bore|\bh|\balle)\s*>?\s*(\d{1,2})[:.](\d\d)/i); if (h) out.ora = h[1] + ':' + h[2]; }
    var c = t.match(/(Gradisca|Cormons)(?:\s+d.Isonzo)?\s*[>@]/) || t.match(/(Gradisca|Cormons)/); if (c) out.citta = c[1];
    var b = p.querySelector('a[href*="bigliettoveloce.it"]'); if (b && /^https:\/\//.test(b.href)) out.biglietti = b.href;
    var h2 = p.querySelector('h2');
    if (h2) { // seconda riga del titolo, se c'e'
      var righe = h2.innerHTML.split(/<br\s*\/?>/i).map(function (x) { return pulisci(new DOMParser().parseFromString(x, 'text/html').body.textContent); }).filter(Boolean);
      if (righe.length > 1) out.sotto = righe.slice(1).join(' ');
    }
    if (!out.sotto) [].some.call(p.querySelectorAll('h3'), function (e) { var s = pulisci(e.textContent); if (s.length > 25 && s.length < 125 && !/^INNESTI/.test(s)) { out.sotto = s; return true; } return false; });
    out.sotto = senzaTitolo(out.sotto, titolo || '');
    return out;
  }

  // Film: un paragrafo con una data seguito da un titolo. I cortometraggi hanno due date e si saltano.
  function film(doc) {
    var out = [], data = null, ora = '', p = doc.querySelector('.post-content') || doc.body;
    var m = pulisci(p.textContent).match(/inizio proiezioni\s*>?\s*(?:h|ore)?\s*(\d{1,2})[:.](\d\d)/i); if (m) ora = m[1] + ':' + m[2];
    [].forEach.call(p.querySelectorAll('p,h2'), function (e) {
      var t = pulisci(e.textContent);
      if (e.tagName === 'P') {
        var x = t.match(new RegExp('^(?:luned|marted|mercoled|gioved|venerd|sabato|domenica)\\S*\\s+(\\d{1,2})\\s+(' + MESI.join('|') + ')\\s+(\\d{4})(.*)$', 'i'));
        data = x && !/corto/i.test(x[4]) ? iso(+x[1], MESI.indexOf(x[2].toLowerCase()) + 1, x[3]) : null;
      } else if (data && t) { out.push({ titolo: t, da: data, a: data, ora: ora, film: true }); data = null; }
    });
    return out;
  }

  async function aGruppi(lista, n, f) {
    var i = 0; async function uno() { while (i < lista.length) { var x = lista[i++]; await f(x); } }
    var w = []; for (var k = 0; k < n; k++) w.push(uno()); await Promise.all(w);
  }

  // prima: dati precedenti; se una pagina non risponde si tengono i suoi ultimi dati validi.
  async function carica(prima) {
    prima = prima || { sezioni: {}, dettagli: {}, film: {} };
    var ora = Date.now(), errori = [];
    var cats = categorie(await pagina('/'));
    if (!cats.length) throw new Error('Nessuna categoria trovata nel menu del sito');
    var nuovo = { quando: ora, sezioni: {}, dettagli: {}, film: {}, errori: errori };
    var orari = {}; try { orari = feed(await testo('/events/feed/')); } catch (e) { errori.push(String(e)); }
    await aGruppi(cats, 2, async function (c) {
      try {
        var l = elenco(await pagina(c.url)), vecchia = prima.sezioni[c.ruolo];
        if (!l.length && vecchia && vecchia.url === c.url) throw new Error('Elenco vuoto: ' + c.url);
        var cop = l.filter(function (e) { return CONTENITORE.test(e.titolo); }), mia = cop.filter(function (e) { return c.ruolo === 'innesti' || c.ruolo === 'ragazzi' || /^presentazione/i.test(e.titolo); })[0];
        nuovo.sezioni[c.ruolo] = { url: c.url, anno: c.anno, copertina: mia ? mia.img : '', eventi: l.filter(function (e) { return !CONTENITORE.test(e.titolo); }) };
      } catch (e) { errori.push(String(e)); if (prima.sezioni[c.ruolo]) nuovo.sezioni[c.ruolo] = prima.sezioni[c.ruolo]; }
    });
    var tutti = {}, oggi = new Date(ora).toISOString().slice(0, 10);
    Object.keys(nuovo.sezioni).forEach(function (r) { nuovo.sezioni[r].eventi.forEach(function (e) { if (!tutti[e.url] || r === 'cinema') tutti[e.url] = { e: e, r: r }; }); });
    await aGruppi(Object.keys(tutti), 2, async function (u) {
      var x = tutti[u], cinema = x.r === 'cinema', v = (cinema ? prima.film : prima.dettagli)[u], durata = (x.e.a >= oggi ? 2 : 72) * ORA_MS, firma = x.e.titolo + x.e.da + x.e.a;
      if (!v || v.firma !== firma || (v.letto ? ora - v.letto > durata : x.e.a >= oggi)) {
        try {
          var doc = await pagina(u);
          if (cinema) { var f = film(doc); if (!f.length && v) throw new Error('Film non trovati: ' + u); v = { letto: ora, firma: firma, lista: f }; }
          else { v = dettaglio(doc, x.e.titolo); v.letto = ora; v.firma = firma; }
        } catch (e) { errori.push(String(e)); }
      }
      if (v) (cinema ? nuovo.film : nuovo.dettagli)[u] = v;
    });
    Object.keys(orari).forEach(function (u) { var d = nuovo.dettagli[u]; if (d) { if (!d.ora) d.ora = orari[u].ora; if (orari[u].luogo) d.luogo = orari[u].luogo; } });
    // Se elenco e scheda di uno spettacolo di un solo giorno danno date diverse, vale la scheda.
    Object.keys(nuovo.sezioni).forEach(function (r) { if (r === 'cinema') return; nuovo.sezioni[r].eventi.forEach(function (e) {
      var d = nuovo.dettagli[e.url]; if (d && d.data && e.da === e.a && d.data !== e.da) { errori.push('Date diverse per ' + e.titolo + ': elenco ' + e.da + ', scheda ' + d.data); e.da = e.a = d.data; } }); });
    return nuovo;
  }
  window.AA_DATI = { carica: carica, MESI: MESI };
})();
