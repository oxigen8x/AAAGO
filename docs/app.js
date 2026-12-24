(function () {
  'use strict';
  var C = window.AA_CONFIG, MESI = ['gennaio', 'febbraio', 'marzo', 'aprile', 'maggio', 'giugno', 'luglio', 'agosto', 'settembre', 'ottobre', 'novembre', 'dicembre'], GIORNI = ['domenica', 'lunedì', 'martedì', 'mercoledì', 'giovedì', 'venerdì', 'sabato'];
  var NERO = '#161616', ROSSO = '#A3242A', SCURO = '#8A1C22', CHIAVE = 'aa-tv-github-1';
  var q = new URLSearchParams(location.search), SECONDI = Math.max(4, +q.get('secondi') || C.secondi);
  var palco = document.getElementById('palco'), schermo = document.getElementById('schermo'), barra = document.getElementById('barra'), avviso = document.getElementById('avviso');
  var dati = null, slides = [], indice = -1, timer = 0, fermo = false, daRifare = false, giorno = '';

  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function oggi() { var d = new Date(); return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); }
  function D(s) { var p = s.split('-'); return { a: +p[0], m: +p[1] - 1, g: +p[2], s: GIORNI[new Date(+p[0], +p[1] - 1, +p[2]).getDay()] }; }
  function maiu(s) { return s.charAt(0).toUpperCase() + s.slice(1); }
  function img(src, alt) { return src ? '<img src="' + esc(/^\//.test(src) ? C.sito + src : src) + '" alt="' + esc(alt || '') + '">' : ''; }
  function logo(cl) { return '<div class="logo ' + (cl || '') + '">' + img(C.logo, 'Artisti Associati') + '</div>'; }
  function ordina(l) { return l.slice().sort(function (x, y) { return x.da < y.da ? -1 : x.da > y.da ? 1 : 0; }); }
  function pagine(l, n) { var o = []; for (var i = 0; i < l.length; i += n) o.push(l.slice(i, i + n)); return o; }
  function giorniTesto(e, lungo) {
    var x = D(e.da), y = D(e.a), m = function (i) { return lungo ? MESI[i] : MESI[i].slice(0, 3); };
    if (e.da === e.a) return x.g + ' ' + m(x.m);
    return x.m === y.m ? x.g + ' – ' + y.g + ' ' + m(x.m) : x.g + ' ' + m(x.m) + ' – ' + y.g + ' ' + m(y.m);
  }
  function triangoli(w, y, b, d) {
    var h = 1080, k = y - Math.floor(w / 3);
    return '<svg class="tri" width="' + w + '" height="' + h + '" aria-hidden="true"><polygon fill="' + b + '" points="0,' + h + ' 0,' + y + ' ' + (h - y) + ',' + h + '"/><polygon fill="' + d + '" points="' + w + ',' + k + ' ' + w + ',' + h + ' ' + (w - (h - k) / 2) + ',' + (h + k) / 2 + '"/></svg>';
  }
  function sez(r) { return (dati.sezioni[r] && dati.sezioni[r].eventi) || []; }
  function det(e) { return dati.dettagli[e.url] || {}; }
  function luogo(e, r) {
    var c = det(e).citta;
    if (r === 'cormons') return 'Teatro di Cormons'; if (r === 'gradisca') return 'Teatro di Gradisca';
    if (r === 'innesti') return 'Sala Bergamas, Gradisca'; if (r === 'cinema') return 'Cinema, Teatro di Cormons';
    if (r === 'ragazzi') return c ? 'Teatro di ' + c : ''; return det(e).luogo || c || '';
  }
  function films() {
    var o = []; sez('cinema').forEach(function (e) { ((dati.film[e.url] || {}).lista || []).forEach(function (f) { if (!o.some(function (x) { return x.da === f.da && x.titolo === f.titolo; })) o.push(f); }); });
    return ordina(o);
  }
  // "AHI MARIA! Un teatro canzone per Rino Gaetano" -> titolo in maiuscolo + sottotitolo
  function parti(t) { var m = t.match(/^([^a-zà-öø-ÿ]{3,}?)\s+([A-ZÀ-Þ][a-zà-öø-ÿ].*)$/); return m ? [m[1].replace(/\.$/, ''), m[2]] : [t, '']; }
  function tit(e) { return parti(e.titolo)[0]; }
  function tutti(conFilm) { // ogni evento una sola volta
    var v = {}, o = [];
    ['cormons', 'gradisca', 'innesti', 'ragazzi', 'danza', 'altri'].forEach(function (r) { sez(r).forEach(function (e) { if (!v[e.url]) { v[e.url] = 1; o.push(Object.assign({ r: r }, e)); } }); });
    return ordina(conFilm ? o.concat(films().map(function (f) { return Object.assign({ r: 'cinema' }, f); })) : o);
  }

  function sAgenda() {
    var l = tutti(true).filter(function (e) { return e.a >= oggi(); }); if (!l.length) return [];
    var p = l[0], g = oggi(), x = D(p.da), ora = p.film ? p.ora : det(p).ora, inCorso = p.da <= g;
    var quando = p.da === g ? 'Oggi' : inCorso ? 'Fino a ' + D(p.a).s + ' ' + D(p.a).g + ' ' + MESI[D(p.a).m] : maiu(x.s) + ' ' + x.g + ' ' + MESI[x.m];
    var t = D(g);
    return ['<div class="riga"><div class="pan" style="width:760px;background:' + ROSSO + '">' + triangoli(760, 790, NERO, SCURO) +
      '<div class="corpo" style="padding:64px 60px 0 80px"><div class="occhiello">' + (p.da === g ? 'In programma oggi' : 'Prossimo appuntamento') + '</div><div class="quando">' + esc(quando + (ora ? ', ore ' + ora : '')) + '</div>' +
      '<h1 class="fit" style="font-size:112px;height:330px" data-min="52">' + esc(tit(p)) + '</h1><div class="dove">' + esc(luogo(p, p.r)) + '</div></div>' + logo('l560') + '</div>' +
      '<div class="lista"><div class="testa"><b>Poi, nei nostri teatri</b><span>Oggi è ' + t.s + ' ' + t.g + ' ' + MESI[t.m] + '</span></div>' +
      l.slice(1, 6).map(function (e) {
        var d = D(e.da), h = e.film ? e.ora : det(e).ora;
        return '<div class="voce"><div class="data"><b>' + d.g + '</b><i>' + MESI[d.m] + '</i></div><div class="txt"><h2 class="fit" style="font-size:44px;height:92px" data-min="26"><span>' + esc(tit(e)) + '</span></h2><p>' + esc([maiu(d.s) + (h ? ', ore ' + h : ''), luogo(e, e.r)].filter(Boolean).join('. ')) + '</p></div>' + (e.img ? '<div class="mini">' + img(e.img, e.titolo) + '</div>' : '') + '</div>';
      }).join('') + '</div></div>'];
  }

  function sEvidenza() {
    return tutti(false).filter(function (e) { return e.a >= oggi() && e.r !== 'altri'; }).slice(0, C.inEvidenza).map(function (e) {
      var c = C.colori[e.r] || C.colori.altro, d = D(e.da), y = D(e.a), dt = det(e), sotto = parti(e.titolo)[1] || dt.sotto, multi = e.da !== e.a, qr = '';
      if (dt.biglietti) { var k = qrcode(0, 'M'); k.addData(dt.biglietti); k.make(); qr = '<div class="qr"><span>Acquista<br>i biglietti</span><div>' + k.createSvgTag({ cellSize: 4, margin: 0, scalable: true }) + '</div></div>'; }
      var num = multi ? d.g + ' – ' + y.g : d.g, mese = multi && d.m !== y.m ? MESI[d.m] + ' – ' + MESI[y.m] : MESI[d.m];
      var striscia = c[0] === NERO ? ROSSO : NERO, et = { cormons: 'Stagione di Cormons', gradisca: 'Stagione di Gradisca', innesti: 'Innesti', ragazzi: 'Teatro Ragazzi', danza: 'Danza' }[e.r] || '';
      return '<div class="riga"><div class="foto' + (e.img ? '' : ' senza') + '" style="background:' + striscia + '">' + (e.img ? '<div class="grande">' + img(e.img, e.titolo) + '</div>' : '') +
        '<div class="striscia"><h1 class="fit" style="font-size:104px;height:' + (e.img ? 128 : 500) + 'px" data-min="44"><span>' + esc(tit(e)) + '</span></h1>' + (sotto ? '<p class="fit" style="font-size:30px;height:82px" data-min="22">' + esc(sotto) + '</p>' : '') + '</div></div>' +
        '<div class="pan" style="flex:1;background:' + c[0] + '">' + triangoli(680, 760, c[1], c[2]) + '<div class="corpo colonna" style="padding:64px 64px 48px"><div class="occhiello">' + et + '</div>' +
        '<div><div class="numero" style="font-size:' + (multi ? 160 : 270) + 'px">' + num + '</div><div class="mese">' + mese + '</div><div class="ora">' + esc([(multi ? '' : maiu(d.s) + (dt.ora ? ', ' : '')) + (dt.ora ? 'ore ' + dt.ora : '')].map(maiu)[0]) + '<br>' + esc(luogo(e, e.r)) + '</div></div>' + (qr || '<div></div>') + '</div>' + logo() + '</div></div>';
    });
  }

  function tessera(e, stato, col, h, prossimo) {
    return '<div class="tes ' + stato + '"' + (stato === 'pro' ? ' style="background:' + col + ';outline-color:' + col + '"' : '') + '>' + (e.img ? '<div class="im" style="height:' + h + 'px">' + img(e.img, e.titolo) + '</div>' : '') +
      '<div class="d"' + (stato === 'fut' ? ' style="color:' + col + '"' : '') + '>' + giorniTesto(e) + ({ pas: ', andato in scena', pro: ', prossimo' }[stato] || '') + '</div><h3 class="fit" style="font-size:30px;height:62px" data-min="18">' + esc(tit(e)) + '</h3></div>';
  }
  function stati(l) { var p = -1, g = oggi(); l.some(function (e, i) { if (e.a >= g) { p = i; return true; } return false; }); return l.map(function (e, i) { return e.a < g ? 'pas' : i === p ? 'pro' : 'fut'; }); }

  function sStagione(r, titolo, sotto) {
    var l = ordina(sez(r)); if (!l.length) return [];
    var c = C.colori[r], st = stati(l), a = dati.sezioni[r].anno, anni = a ? '20' + a + '/20' + (a + 1) : '', pg = pagine(l, 12), n = 0;
    return pg.map(function (p, i) {
      return '<div class="riga"><div class="pan" style="width:480px;background:' + c[0] + '">' + triangoli(480, 620, c[1], c[2]) + '<div class="corpo" style="padding:56px 40px 0 48px"><div class="occhiello">' + (r === 'innesti' ? 'Rassegna ' : 'Stagione ') + anni + (pg.length > 1 ? ' (' + (i + 1) + '/' + pg.length + ')' : '') + '</div><h1 style="font-size:84px">' + titolo + '</h1>' + (sotto ? '<div class="dove">' + sotto + '</div>' : '') +
        (dati.sezioni[r].copertina ? '<div class="cop">' + img(dati.sezioni[r].copertina) + '</div>' : '') + '</div>' + logo('l480') + '</div><div class="griglia">' + p.map(function (e) { return tessera(e, st[n++], c[0], 210); }).join('') + '</div></div>';
    });
  }

  function sRagazzi() {
    var gr = { Gradisca: [], Cormons: [] };
    ordina(sez('ragazzi')).forEach(function (e) { var c = /cormons/.test(e.url) ? 'Cormons' : /gradisca/.test(e.url) ? 'Gradisca' : det(e).citta; if (gr[c]) gr[c].push(e); });
    var A = pagine(gr.Gradisca, 5), B = pagine(gr.Cormons, 5), sa = stati(gr.Gradisca), sb = stati(gr.Cormons), o = [];
    function riga(t, l, s, i) { return l ? '<div><h2>' + t + '</h2><div class="cinque">' + l.map(function (e, k) { return tessera(e, s[i * 5 + k], ROSSO, 216); }).join('') + '</div></div>' : ''; }
    for (var i = 0; i < Math.max(A.length, B.length); i++) o.push('<div class="tr"><svg width="1920" height="176" aria-hidden="true"><polygon points="700,176 876,0 1052,176" fill="' + SCURO + '"/><polygon points="960,176 1136,0 1920,0 1920,176" fill="' + NERO + '"/></svg><h1>Teatro Ragazzi</h1>' + logo('l420') + '</div><div class="ragazzi">' + riga('Spazio Ragazzi, Gradisca d’Isonzo', A[i], sa, i) + riga('Sipario Ragazzi, Cormons', B[i], sb, i) + '</div>');
    return o;
  }

  function sCinema() {
    var l = films(); if (!l.length) return [];
    var st = stati(l), col = [];
    l.forEach(function (f, i) { var k = f.da.slice(0, 7), u = col[col.length - 1]; f = Object.assign({ s: st[i] }, f); if (u && u.k === k && u.f.length < 5) u.f.push(f); else col.push({ k: k, mesi: [D(f.da).m], f: [f] }); });
    if (col.length > 1) { var z = col[col.length - 1], w = col[col.length - 2]; if (z.f.length === 1 && w.f.length < 5) { w.f.push(z.f[0]); w.mesi.push(z.mesi[0]); col.pop(); } }
    var ora = (l.filter(function (f) { return f.ora; })[0] || {}).ora;
    return pagine(col, 4).map(function (p) {
      return '<div class="cin"><svg width="1920" height="230" aria-hidden="true"><polygon points="1010,230 1240,0 1470,230" fill="' + SCURO + '"/><polygon points="1210,230 1440,0 1920,0 1920,230" fill="' + NERO + '"/></svg><div class="ic">' + img(C.iconaCinema) + '</div><h1>Circuito Cinema</h1><div class="info">' + (ora ? '<b>Proiezioni alle ' + ora + '</b><br>' : '') + 'Teatro Comunale di Cormons</div></div><div class="mesi">' +
        p.map(function (c) { return '<div><h2>' + maiu(c.mesi.map(function (m) { return MESI[m]; }).join(' e ')) + '</h2>' + c.f.map(function (f) { var nota = f.s === 'pas' ? 'Già proiettato' : f.s === 'pro' ? 'Prossimo film' : c.mesi.length > 1 && D(f.da).m === c.mesi[1] ? maiu(MESI[c.mesi[1]]) : ''; return '<div class="fi ' + f.s + '"><b>' + D(f.da).g + '</b><div><h3 class="fit" style="font-size:34px;height:' + (nota ? 72 : 108) + 'px" data-min="22"><span>' + esc(f.titolo) + '</span></h3>' + (nota ? '<i>' + nota + '</i>' : '') + '</div></div>'; }).join('') + '</div>'; }).join('') + '</div>' + logo('cinlogo');
    });
  }

  function sAltri() {
    var g = oggi(), col = [['Danza', sez('danza')], ['Laboratori', sez('laboratori').concat(sez('scuola'))], ['Altri eventi', sez('altri')]], corsi = {};
    sez('laboratori').concat(sez('scuola')).forEach(function (e) { corsi[e.url] = 1; });
    col = col.map(function (c) { return [c[0], pagine(ordina(c[1]), 2)]; });
    var n = Math.max(col[0][1].length, col[1][1].length, col[2][1].length), o = [], cls = ['ne', 'ro', 'ch'], tri = ['<polygon points="640,0 640,640 0,640" fill="#2B2B2B"/>', '<polygon points="0,0 640,640 0,640" fill="' + SCURO + '"/>', '<polygon points="640,0 640,640 0,640" fill="#E2E2E0"/>'];
    for (var i = 0; i < n; i++) o.push('<div class="tre">' + col.map(function (c, k) {
      return '<div class="' + cls[k] + '"><svg width="640" height="640" aria-hidden="true">' + tri[k] + '</svg><h1>' + c[0] + '</h1>' + (c[1][i] || []).map(function (e) {
        var pas = e.a < g && !corsi[e.url], q = corsi[e.url] ? (e.da > g ? 'Dal ' : 'Iniziato il ') + giorniTesto({ da: e.da, a: e.da }, 1) : giorniTesto(e, 1) + (pas ? ', concluso' : e.da <= g ? ', in corso' : '');
        return '<div class="ev' + (pas ? ' pas' : '') + '">' + (e.img ? '<div class="im">' + img(e.img, e.titolo) + '</div>' : '') + '<div class="d">' + q + '</div><h3 class="fit" style="font-size:40px;height:82px" data-min="24">' + esc(e.titolo) + '</h3></div>';
      }).join('') + (k === 1 ? logo('l640') : '') + '</div>';
    }).join('') + '</div>');
    return o;
  }

  function costruisci() {
    var ev = sEvidenza(), base = [sAgenda(), sCinema(), sStagione('cormons', 'Teatro Comunale di&nbsp;Cormons'), sStagione('gradisca', 'Nuovo Teatro Comunale di&nbsp;Gradisca'), sStagione('innesti', 'Innesti', 'Sala Bergamas, Gradisca'), sRagazzi(), sAltri()], dopo = [0, 2, 3, 4], o = [];
    base.forEach(function (b, i) { o = o.concat(b); var k = dopo.indexOf(i); if (k >= 0 && ev[k]) o.push(ev[k]); });
    slides = o.concat(ev.slice(4)); giorno = oggi(); daRifare = false;
    barra.innerHTML = slides.map(function () { return '<i></i>'; }).join('');
  }

  function adatta(root) { [].forEach.call(root.querySelectorAll('.fit'), function (e) { var s = parseFloat(e.style.fontSize), m = +e.getAttribute('data-min') || 18; while ((e.scrollHeight > e.clientHeight + 2 || e.scrollWidth > e.clientWidth + 2) && s > m) { s -= 2; e.style.fontSize = s + 'px'; } }); }
  function pronte(el) { // aspetta le immagini (max 6 s); quelle che non si caricano spariscono
    return Promise.race([Promise.all([].map.call(el.querySelectorAll('img'), function (i) {
      return new Promise(function (ok) { function no() { var b = i.closest('.im,.mini,.grande,.cop,.ic'); if (b) b.style.display = 'none'; ok(); } if (i.complete) { if (i.naturalWidth) ok(); else no(); } else { i.onload = ok; i.onerror = no; } });
    })), new Promise(function (ok) { setTimeout(ok, 6000); })]);
  }
  var giro = 0;
  async function mostra(n) {
    var mio = ++giro; clearTimeout(timer);
    if (daRifare || giorno !== oggi()) { costruisci(); if (n >= slides.length) n = 0; }
    if (!slides.length) return messaggio('Nessun evento in programma sul sito.');
    n = (n + slides.length) % slides.length;
    var el = document.createElement('div'); el.className = 'slide'; el.innerHTML = slides[n]; schermo.appendChild(el);
    await pronte(el); if (document.fonts && document.fonts.ready) await document.fonts.ready;
    if (mio !== giro) { el.remove(); return; }
    adatta(el); avviso.style.display = 'none'; indice = n;
    [].forEach.call(schermo.querySelectorAll('.slide'), function (v) { if (v !== el) { v.classList.remove('su'); setTimeout(function () { v.remove(); }, 700); } });
    void el.offsetWidth; el.classList.add('su');
    [].forEach.call(barra.children, function (b, i) { b.className = i === n ? 'on' : ''; });
    prossima();
  }
  function prossima() { clearTimeout(timer); if (!fermo) timer = setTimeout(function () { mostra(indice + 1); }, SECONDI * 1000); }
  function messaggio(t) { avviso.style.display = 'flex'; avviso.querySelector('p').textContent = t; }

  // dati.json e' preparato da GitHub leggendo il sito (vedi .github/workflows/aggiorna.yml)
  async function leggi() { var r = await fetch('dati.json', { cache: 'no-cache' }); if (!r.ok) throw new Error('dati.json: ' + r.status); var n = await r.json(); if (!n || !n.sezioni) throw new Error('dati.json non valido'); return n; }
  async function aggiorna() {
    try {
      var n = await leggi(); dati = n; daRifare = true;
      try { localStorage.setItem(CHIAVE, JSON.stringify(n)); } catch (e) {}
      if (indice < 0) mostra(0);
    } catch (e) {
      console.warn('Aggiornamento non riuscito:', e);
      if (indice < 0) { messaggio('In attesa della programmazione. Nuovo tentativo tra un minuto.'); setTimeout(aggiorna, 60000); return; }
    }
    setTimeout(aggiorna, C.aggiornaMinuti * 60000);
  }

  function scala() { var s = Math.min(innerWidth / 1920, innerHeight / 1080); palco.style.transform = 'translate(' + (innerWidth - 1920 * s) / 2 + 'px,' + (innerHeight - 1080 * s) / 2 + 'px) scale(' + s + ')'; }
  addEventListener('resize', scala); scala();
  addEventListener('keydown', function (e) {
    if (indice < 0) return;
    if (e.key === 'ArrowRight') mostra(indice + 1); else if (e.key === 'ArrowLeft') mostra(indice - 1);
    else if (e.key === ' ' || e.key === 'Enter') { fermo = !fermo; palco.classList.toggle('fermo', fermo); prossima(); }
  });
  schermo.addEventListener('click', function (e) { if (indice >= 0) mostra(indice + (e.clientX < innerWidth / 3 ? -1 : 1)); });
  async function sveglio() { try { if (navigator.wakeLock) await navigator.wakeLock.request('screen'); } catch (e) {} }
  sveglio(); document.addEventListener('visibilitychange', function () { if (!document.hidden) sveglio(); });
  // Riavvio quotidiano verso le 4 del mattino, solo se c'e' rete: prende le nuove versioni dell'app.
  var avvio = Date.now(); setInterval(function () { if (new Date().getHours() === 4 && Date.now() - avvio > 2 * 3600000 && navigator.onLine) location.reload(); }, 600000);
  if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(function (e) { console.warn(e); });

  try { dati = JSON.parse(localStorage.getItem(CHIAVE)); } catch (e) {}
  if (dati && dati.sezioni) { costruisci(); mostra(0); } else dati = null;
  aggiorna();
})();
