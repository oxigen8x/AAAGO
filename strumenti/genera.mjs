// Legge il sito con lo stesso lettore dell'app e scrive docs/dati.json.
// Se la lettura fallisce, dati.json resta com'era e le TV continuano con gli ultimi dati validi.
import { readFile, writeFile } from 'node:fs/promises';
import vm from 'node:vm';
import { JSDOM } from 'jsdom';

const SITO = process.env.SITO || 'https://www.artistiassociatigorizia.it';
const FILE = new URL('../docs/dati.json', import.meta.url);
const pausa = (ms) => new Promise((ok) => setTimeout(ok, ms));
const location = new URL(SITO + '/');

async function leggi(u, o = {}) { // tre tentativi, senza fretta
  let ultimo;
  for (let i = 0; i < 3; i++) {
    if (i) await pausa(4000 * i);
    try {
      const r = await fetch(new URL(u, location), { signal: o.signal, headers: { 'user-agent': 'ArtistiAssociatiTV/1.0 (schermate dei teatri)', 'accept-language': 'it' } });
      if (r.ok || r.status === 404) { await pausa(150); return r; }
      ultimo = new Error(r.status + ' ' + u);
    } catch (e) { ultimo = e; if (o.signal && o.signal.aborted) break; }
  }
  throw ultimo;
}

const { DOMParser } = new JSDOM('', { url: location.href }).window;
const ctx = vm.createContext({ window: {}, location, DOMParser, fetch: leggi, URL, AbortController, setTimeout, clearTimeout, console });
vm.runInContext(await readFile(new URL('./lettore.js', import.meta.url), 'utf8'), ctx);

let prima = null, vecchio = '';
try { vecchio = await readFile(FILE, 'utf8'); prima = JSON.parse(vecchio); } catch {}
const n = await ctx.window.AA_DATI.carica(prima || undefined);
const eventi = Object.values(n.sezioni).reduce((s, x) => s + x.eventi.length, 0);
if (n.errori.length) console.log('Avvisi:\n- ' + n.errori.join('\n- '));
if (!eventi) throw new Error('Nessun evento letto: dati.json non viene toccato');
// niente orari di lettura nel file: cambia solo quando cambia la programmazione
for (const g of [n.dettagli, n.film]) for (const v of Object.values(g)) delete v.letto;
const ord = (o) => Object.fromEntries(Object.keys(o).sort().map((k) => [k, o[k]]));
const testo = JSON.stringify({ sezioni: ord(n.sezioni), dettagli: ord(n.dettagli), film: ord(n.film) }, null, 1) + '\n';
if (testo !== vecchio) await writeFile(FILE, testo);
console.log(`${eventi} eventi, ${Object.values(n.film).reduce((s, x) => s + x.lista.length, 0)} film. ${testo === vecchio ? 'Nessuna novità.' : 'dati.json aggiornato.'}`);
