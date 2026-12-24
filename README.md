# Artisti Associati TV

Schermate a ciclo per le TV dei teatri. GitHub legge ogni ora la programmazione da artistiassociatigorizia.it, la salva in `docs/dati.json` e aggiorna la pagina. Logo e foto si caricano dal sito.

## Pubblicazione

1. Crea un repository **pubblico** e carica tutto il contenuto di questa cartella, compresa `.github`.
2. **Settings > Pages > Build and deployment > Source: GitHub Actions**.
3. **Actions > Aggiorna le TV > Run workflow**. Al termine l'indirizzo compare in **Settings > Pages**: `https://NOMEUTENTE.github.io/NOMEREPOSITORY/`.

Se `.github` non si carica con il trascinamento (su alcuni computer è una cartella nascosta): **Add file > Create new file**, come nome scrivi `.github/workflows/aggiorna.yml` e incolla il testo di `aggiorna.yml` che trovi nella cartella `strumenti/copia-workflow`.

Se il passaggio "Salva le novità" dà errore 403: **Settings > Actions > General > Workflow permissions > Read and write permissions**.

## Uso

- F11 schermo intero, frecce per cambiare schermata, spazio per la pausa. `?secondi=20` in fondo all'indirizzo cambia la durata.
- `docs/config.js`: durata, numero di spettacoli in evidenza, colori di stagione.
- Se il sito non risponde, l'operazione risulta in rosso in **Actions** e le TV continuano con gli ultimi dati validi.
- I cortometraggi non sono mostrati. Se elenco e scheda di uno spettacolo hanno date diverse, vale la scheda.
