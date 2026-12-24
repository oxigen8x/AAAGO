// Legge il sito con lo stesso lettore dell'app e scrive docs/dati.json.
// Se la lettura fallisce, dati.json resta com'era e le TV continuano con gli ultimi dati validi.
// "letto" e' il giorno dell'ultima lettura riuscita: cambia una volta al giorno e tiene attivo il repository.
import { readFile, writeFile } from 'node:fs/promises';
import vm from 'node:vm';
import { JSDOM } from 'jsdom';

const SITO = process.env.SITO || 'https://www.artistiassociatigorizia.it';
const FILE = new URL('../docs/dati.json', import.meta.url);
const pausa = (ms) => new Promise((ok) => setTimeout(ok, ms));
const location = new URL(SITO + '/');

let falliti = 0;
async function leggi(u) {
  const attese = falliti >= 4 ? [0] : u === '/' ? [0, 10, 30, 60] : [0, 5, 15]; // se il sito non risponde piu', non si insiste
  let ultimo;
  for (const s of attese) {
    await pausa(s * 1000);
    try {
      const r = await fetch(new URL(u, location), { signal: AbortSignal.timeout(20000), headers: { 'user-agent': 'ArtistiAssociatiTV/1.0 (schermate dei teatri)', 'accept-language': 'it' } });
      if (r.status === 200 || r.status === 404) { falliti = 0; await pausa(300); return r; }
      ultimo = new Error((r.status === 202 || r.status === 403 || r.status === 429 ? `il sito ha bloccato la richiesta (codice ${r.status})` : `il sito ha risposto con codice ${r.status}`) + ' su ' + u);
    } catch (e) { ultimo = new Error(`nessuna risposta dal sito su ${u} (${(e.cause && e.cause.code) || e.name})`); }
  }
  falliti++;
  throw ultimo;
}

const { DOMParser } = new JSDOM('', { url: location.href }).window;
const ctx = vm.createContext({ window: {}, location, DOMParser, fetch: leggi, URL, AbortController, setTimeout, clearTimeout, console });
vm.runInContext(await readFile(new URL('./lettore.js', import.meta.url), 'utf8'), ctx);

const oggi = new Date().toLocaleDateString('sv-SE', { timeZone: 'Europe/Rome' });
let prima = null, vecchio = '';
try { vecchio = await readFile(FILE, 'utf8'); prima = JSON.parse(vecchio); } catch {}
async function principale() {
const n = await ctx.window.AA_DATI.carica(prima || undefined);
const eventi = Object.values(n.sezioni).reduce((s, x) => s + x.eventi.length, 0);
if (n.errori.length) console.log('Avvisi:\n- ' + n.errori.join('\n- '));
if (!eventi) throw new Error('nessun evento trovato nelle pagine');
// niente orari di lettura nel file: cambia solo quando cambia la programmazione
for (const g of [n.dettagli, n.film]) for (const v of Object.values(g)) delete v.letto;
const ord = (o) => Object.fromEntries(Object.keys(o).sort().map((k) => [k, o[k]]));
const testo = JSON.stringify({ letto: oggi, sezioni: ord(n.sezioni), dettagli: ord(n.dettagli), film: ord(n.film) }, null, 1) + '\n';
if (testo !== vecchio) await writeFile(FILE, testo);
console.log(`${eventi} eventi, ${Object.values(n.film).reduce((s, x) => s + x.lista.length, 0)} film. ${testo === vecchio ? 'Nessuna novità.' : 'dati.json aggiornato.'}`);
}

try { await principale(); } catch (e) {
  // Una lettura mancata non e' un guasto: errore (X rossa) solo se i dati sono fermi da piu' di due giorni.
  const giorni = prima && prima.letto ? Math.round((Date.parse(oggi) - Date.parse(prima.letto)) / 86400000) : 0;
  const testo = `Lettura non riuscita: ${e.message}. Restano gli ultimi dati validi${prima && prima.letto ? ' del ' + prima.letto : ''}.`;
  console.log(`::${giorni > 2 ? 'error' : 'warning'}::${testo}`);
  process.exitCode = giorni > 2 ? 1 : 0;
}
