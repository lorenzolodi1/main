# ERRATA

Gacha a turni in verticale per Android. Titolo provvisorio.

| Cartella | Cosa contiene |
|---|---|
| `game/` | Il gioco: TypeScript, three.js e Vite. Una pagina HTML da 1,2 MB più circa 15 MB di pacchetti (personaggi 3D, musica, voci) |
| `app/` | Il guscio Android (Expo): salvataggio nativo, vibrazione, tasto Indietro, aggiornamenti via rete |
| `docs/` | [Mondo e trama](docs/mondo.md) · [Personaggi](docs/personaggi.md) · [Regole e arte](docs/gioco.md) · [Tecnica e pubblicazione](docs/tecnica.md) · [Consegna degli asset](docs/consegna.md) |

## Provarlo sul computer

```sh
cd game && npm install && npm run dev
```

Tasti: WASD per muoversi, spazio per lo scatto, E per interagire. Il mouse fa da dito.
Scorciatoie di sviluppo: `?dev` sblocca tutto, `?dev&nt&open=gacha` apre una schermata, `?bt=minio&team=rigo,alda,bodo` avvia una battaglia.

## Mandarlo sul telefono

L'APK si installa una volta. Dopo, ogni modifica al gioco arriva via rete:

```sh
cd app && npm install && npm run ota -- "cosa è cambiato"
```

Il telefono la scarica all'avvio (attende fino a 4 secondi, altrimenti la applica all'avvio successivo). Serve un nuovo APK (`npm run apk`) solo se cambia la parte nativa.
