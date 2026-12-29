# Real Ferentino Calcio a 5 · sito di presentazione

## Scaricarlo e provarlo
1. In alto su GitHub: pulsante verde **Code → Download ZIP**, poi estrai la cartella.
   (Oppure: `git clone https://github.com/leosste021/ferentino-c5-sito.git`)
2. Apri il Terminale **dentro la cartella** del sito e lancia:
   ```
   python3 tools/serve.py . 127.0.0.1 8767
   ```
3. Apri **http://localhost:8767/** nel browser.
   Serve il server: aperto con doppio clic su `index.html` il 3D e i dati non partono.
   Dal telefono (stessa rete Wi-Fi): `python3 tools/serve.py . 0.0.0.0 8767` e poi `http://<indirizzo del computer>:8767/`.

## Font (non inclusi)
Gotham, Impact, ABC Bingo e Reey sono font **a pagamento**: per licenza non possono stare in un progetto pubblico.
Senza di loro il sito usa font sostitutivi simili. Chi ha la licenza (es. in Dopamina) copia i file in `assets/fonts/`
con questi nomi: `Gotham-Book/BookItalic/Medium/Bold/Black` (.woff2 + .ttf/.otf), `Impact.woff2/.ttf`,
`ABCBingo-Bold-Trial.woff2/.otf`, `Reey-Regular.woff2/.otf`. La cartella e' esclusa da git (`.gitignore`).

## Prima di modificare
- Dopo ogni modifica a CSS/JS alza il numero `?v=` nel link del file in tutte le pagine `.html` (il browser non tiene vecchie copie).
- Controllo collisioni CSS: `node tools/check_classes.js` (serve `puppeteer-core`). Le regole di una sezione vanno sotto il suo id (`#societa .x`).

---

## Storia del progetto (bozza 1)

Sito statico: `index.html` (home) e `calendario.html` (calendario completo). Nessun build.
Per vederlo in locale: `python3 -m http.server` in questa cartella, poi http://localhost:8000
(aperto con doppio clic il 3D e i dati non partono, serve un server).

## Da dove vengono i dati
Tutto da `ds/ferentino-c5` del repo dopamina-app, copiato da `tools/build_assets.py`:
font, stemma (anche lo SVG usato per il 3D), stemmi avversarie, 56 loghi sponsor in oro, maglie, cifre.
Classifiche e partite: `assets/data/campionato-2026-27.json` del DS (tuttocampo, al 10/12/2026).
Dopo ogni aggiornamento del DS: `python3 tools/build_assets.py`.

## Segnaposto da sostituire
- **Contatti, social e prezzo maglia: `data/config.js`** (unico file da compilare). Finché è vuoto, «Richiedi la tua», «Diventa partner» e «Contattaci» portano alla sezione Contatti.
- Rosa (1° Squadra, Under 21, Under 19): numeri, ruoli, nomi e statistiche sono finti, in `tools/build_assets.py` (ROSA_P / ROSA_G).
- Under 19: calendario e classifica non trovati, il sito mostra «sarà pubblicato a breve».
- Calendario 1° Squadra e Under 21 parziale (solo le partite trovate su tuttocampo).

## Note
- Il 3D usa three.js da CDN (jsdelivr); se WebGL non c'è resta lo stemma PNG.
- ABC Bingo è la versione **Trial** del DS: per la pubblicazione serve la licenza (vale anche per Gotham e Impact).

## Sezioni aggiunte (bozza 2)
- Il club: numeri, salita Serie D → C2 → C1 e schede (dati da `campionato-2026-27.json` del DS: `club.storico`, `club.capocannoniere`).
- Merch: le 3 maglie 2026/27 fronte/retro (`assets/merch`, dal DS). Niente carrello: si richiedono al club.
- Diventa partner (sotto gli sponsor) e fascia CTA prima del footer.
- Anno di fondazione e storia del club non sono nel DS: da aggiungere quando il club li fornisce.

## Bozza 3 (18/12)
- Hero: video di sfondo da Drive (`Clients/Ferentino C5`): orizzontale = 20 s della partita Ferentino-Gaeta (dal minuto 36:45), verticale = «Video Presentazione 2» senza la chiusa col logo. Esportati senza audio con `tools/vexport.swift` + `tools/vbitrate.swift` (AVFoundation, niente ffmpeg). Scelta del video desktop: `hero_video` in `data/config.js`.
- Scritta FERENTINO C5 in Impact in alto al centro; stemma 3D più spesso (oro 150 + smusso 28, smalti in rilievo lucidi).
- Navbar: voci nell'ordine della pagina, centrate; sottolineatura oro sulla sezione attiva.
- Il club: niente schede; foto della finale scudetto U21 (Drive, Materiale/Foto/26-06-02, DSC08444) esportata da `tools/build_assets.py`.
- Merch: solo la sciarpa (foto dal post IG del 12/02/2026, nel DS `assets/merch`).

## Bozza 4 (18/12)
- 3D dal vettoriale UFFICIALE: `Brand ID/Logo/Stemma Ferentino C5.pdf` convertito in SVG con ruoli dei livelli (`assets/logo/stemma-ufficiale.svg`, `giglio-ufficiale.svg`; copie nel DS come `stemma-vettoriale.svg`/`giglio-vettoriale.svg`). Il vecchio `stemma.svg` del DS era un ricalco automatico di un PNG. Modulo condiviso `js/crest3d.js` (hero + classifica).
- Hero: stemma subito sotto la scritta (posizione calcolata), niente pulsante pausa; cinta del DS (stile-nuovo/elementi) come soglia verso il sito.
- Classifica in due colonne con il giglio 3D inclinato a destra.
- Il club: 4 foto dal Drive a rotazione come sfondo, numeri e salita in box di vetro.
- Giocatori: titolo e tab sulla stessa riga, testi più grandi; scheda con il tessuto della maglia (home / portiere).
- URL di stemmi e sponsor con impronta del file (?v=...): niente più immagini vecchie in cache.

## Bozza 5 (18/12)
- Classifica a tutta larghezza, testi e righe più grandi; giglio 3D nella testata a destra.
- Niente titoletti piccoli sopra le sezioni; merch = «Indossa i nostri colori», sponsor = «Scopri i nostri sponsor» (21/12); tolto il doppione «Diventa partner» sotto gli sponsor.
- Icone su Contattaci, Indicazioni, Instagram, Facebook (anche footer e menu) e borsa sul pulsante Merch; voce «Club».
- Strisce giocatori/sponsor: copie del loop cliccabili; dopo uno scorrimento proseguono nel verso dell'utente.
- Club: ritaglio esplicito dello sfondo (lo zoom della foto sbordava sotto la sezione).
- Calendario: sfondo mura chiare (DS muro-pietre-beige, mattonella specchiata) e box in vetro.

## Prestazioni e dispositivi (18/12)
- Cursore bloccato: l'hover sulle celle sponsor (cambio di sfondo con transizione) faceva ridisegnare tutta la striscia a ogni fotogramma (misurato: ~1,1 s di raster ogni 2,5 s). Tolto; sui giocatori solo transform. Sfumature ai bordi spostate dal contenitore che scorre a uno esterno.
- 3D: canvas grande solo quanto lo stemma (prima tutto lo schermo), tetto di ~2,2 milioni di pixel, 30 fps e materiali semplici su dispositivi deboli; si ferma fuori schermo o a scheda nascosta.
- Strisce: niente letture di layout nel ciclo di animazione; club senza zoom continuo sotto il vetro.
- Compatibilita': fallback a immagine se il browser non supporta i moduli/WebGL; anteprima del video subito visibile; prefissi Safari per il vetro; 100vh di riserva.
- Verificato con Chrome headless su 8 formati (iPhone SE/14, telefono orizzontale, iPad verticale/orizzontale, 1280, 1920, 2560): nessuno sbordamento, nessun errore. Script di verifica in /tmp/fc5-tools (devices.js, trace.js).

## Bozza 6 (18/12)
- Partite: testata su una riga (titolo | countdown grande | Sincronizza), sotto tab e frecce; tolta la scritta «Prossima partita».
- Classifica: giglio 3D più grande che segue il mouse (stessa prontezza dello stemma in home).
- Giocatori: carosello di carte stile draft (centrale frontale, laterali di sbieco), avanza ogni 3 s finché l'utente non interagisce; sfondo = tessuto della maglia della carta centrale. Sostituisce striscia + scheda grande.
- Sponsor: loghi senza riquadri, più grandi.
- Giocatori (rev.): 2 carte per lato (la seconda sfocata), frecce ai lati, trascinamento mouse/dito, nome e «n / tot» sopra; carte dimensionate su larghezza e altezza dello schermo. Dopo un'interazione lo scorrimento automatico riparte dopo 10 s.

## Bozza 7 (21/12) — hero «zoom nello stemma» (rif. zooproductions.de)
- All'apertura: mura chiare (DS muro-pietre-beige, solo parte chiara) con una finestra a forma di stemma (sagoma dal vettoriale ufficiale, `assets/logo/stemma-sagoma.svg`) sul video; contorni concentrici dello stemma (`stemma-echi.svg`); FERENTINO C5 in Impact bordeaux. Niente piu' stemma 3D nell'hero (`js/hero3d.js` tolto; il 3D resta per il giglio della classifica).
- Scorrendo, l'hero resta fermo e le mura si ingrandiscono verso lo stemma (un solo transform) finche' il video riempie lo schermo; header bordeaux sopra le mura, scuro quando si apre il video.
- 3 video a rotazione in dissolvenza: partita (20 s), presentazione (31,5 s), allenamento (17,6 s, nuovo, da Drive Materiale/Video). Su schermi verticali parte la presentazione.
- Carte giocatori: limite di 1 passo ogni 280 ms; mouse sopra le carte laterali = scorrimento verso quel lato (1 passo ogni 0,7 s); sfondo carte con il motivo a gigli ufficiale in oro (`pattern-gigli-oro.webp`).

## Bozza 8 (21/12)
- Hero: SVG unico costruito da `js/home.js` (mura = UNA immagine `mura-hero.webp`, niente ripetizioni; finestra a forma di scudo dal vettoriale ufficiale; velo amaranto all'80% con il giglio aperto; filo d'oro). Contorni dello scudo in un canvas: si espandono in loop e si spostano verso il cursore (effetto tunnel). Scorrendo: zoom verso il giglio (0–50%), poi FERENTINO C5 bianco da 0 a 100% (50–85%), poi si prosegue. Durante l'apertura niente header: solo il pulsante menu in alto a destra (su desktop tendina).
- Partite: colonne che si allargano fino al bordo destro; tutte le partite giocate scorribili a sinistra.
- Giocatori: posizione continua con velocità massima (niente scatti), rilascio morbido sulla carta più vicina; motivo a gigli a tutta carta (niente ripetizione) al 90%.

## Server locale e prova sul telefono (21/12)
- `python3 tools/serve.py ~/Desktop/ferentino-c5-sito 0.0.0.0` → http://<ip del Mac>:8767 (niente cache: ogni ricarica prende l'ultima versione).
- Se il telefono vuole https: `python3 tools/serve_https.py ~/Desktop/ferentino-c5-sito` → https://<ip del Mac>:8768 (certificato autofirmato in tools/.cert, 30 giorni; da accettare sul telefono).

## Pesi (21/12)
- Apertura su telefono: 6,7 MB (era 13,4). Il secondo video si scarica solo negli ultimi secondi del primo; in verticale parte il video più leggero.
- Maglie e stemmi squadre in webp, stemma 320 px, grana in webp, font in woff2 (generati da build_assets se c'è fonttools), three.js solo dove si vede il giglio 3D.
