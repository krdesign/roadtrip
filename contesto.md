# Contesto

## Richieste (in ordine)
1. Disegnare il cruscotto Figma (file `RTwVGMARJrVtam6ZEJEusH`, nodo `dashboard 6 cover` 21:599 / 41:918) su una DeLorean 3D moderna; accelerazione al tap, realistica, con tutti i pezzi visibili; shader, WebGL, luci, ombre, profondità.
2. Contatori temporali nel cruscotto centrale (riferimento: foto dell'auto del film).
3. Ambientazione come nel film: partenza nel parcheggio, a 88 MHP l'auto sparisce e riappare in altre due epoche.
4. Contatori nello stesso stile futuristico del cruscotto.
5. Poi: riportare i contatori anche su Figma.
6. Provare la versione interattiva appena pronta.

## Preferenze
Spiegazioni brevi. Tenere aggiornato questo file.

## Dove sta il codice
`delorean/` (three.js da CDN, nessuna build): `index.html`, `src/main.js` (scena, post, salto), `car.js` (auto), `dash.js` (quadro Figma), `timecircuits.js` (contatori), `worlds.js` (3 epoche), `cockpit.js` (abitacolo), `physics.js`, `audio.js`, `assets/` (esportati da Figma).

Avvio locale: `cd delorean && python3 -m http.server`.

## Scelte
- Scenografie e insegne originali, ispirate al film (es. "Pini Gemelli").
- Cicli: 1985 → 1955 → 2055 → 1985.
- Branch: `claude/laughing-fermi-8sbwmu`.

## Stato
- Artefatto (privato): https://claude.ai/artifact/VHzhRqh6xwVPDGrMaSJ8gx (file: `index.html` + `src/*`; le immagini stanno in `src/assets.js`).
- Figma: componente `time-circuits` nella pagina "Project Delorean". SF Pro non è caricabile da plugin (licenza Apple non accettata): usati Roboto Condensed / Encode Sans Expanded.
- Vista interna rifatta: plancia, portiere, montanti, cofano; interni schiariti; contatori appoggiati alla plancia a destra del quadro (in verticale sopra).
- Volante: cloche futuristica stile F1 senza pulsanti (`delorean/src/yoke.js`).
- Volante ridimensionato (0,35 m), centrato sotto il quadro e interamente visibile.
- Mobile: date a destra del quadro come su desktop; si vedono con swipe (testa che gira) o col tasto "Date ›" (frecce ←→ da tastiera).
- Città: shader per facciate, vetrine, ologrammi e skyline (`src/facades.js`).
- Velocità: scie (`src/speed.js`), sfocatura radiale, FOV che si allarga, paracarri, paesaggio a 1,35×.
- Ergonomia da pilota seduto: occhio a ~85 cm dal quadro, volante davanti al quadro (~57 cm), quadro ridotto a 48 cm (mani usate solo per verificare le proporzioni, poi rimosse).
- Carrozzeria rifatta: DMC-12 futuristica con superfici arrotondate (`src/body.js`). Vista "Pezzi", meccanica interna e contatore pezzi rimossi (richiesta: niente effetto Lego).
- Porte ad ali di gabbiano apribili col tasto "Porte" (si chiudono se si accelera). Rimosso il vecchio telaio che sporgeva dal vetro; vetri più scuri.
- Render statici isometrici: `delorean/renders/` (normale e con flash), generati da `delorean/still.html` (`?flash`).
- Tutte le ambientazioni sono in notturna (richiesta: sempre di notte, anche 1955).
- Cambio: pomello animato con quadrante, griglia con asola intagliata per ogni marcia, spia, clic e vibrazione all'innesto (`src/shifter.js`).
- Suoni reali (domanda aperta): quelli del film sono di Universal; fonti suggerite: Sonniss "(1981) DeLorean", Freesound. In attesa di eventuali file da integrare al posto del suono sintetizzato.
- Salto nel tempo: fulmini, scie di fuoco, scintille e bagliore da 76 mph, in cockpit ed esterno (`src/jumpfx.js`).
- Interni rifiniti (impunture, trapunta, carbonio, bocchette, paratia) e sedili sportivi (`src/seats.js`, `src/trim.js`); vista "Interni" a tetto scoperchiato.
- Leva del cambio abbassata e accorciata rispetto al volante.
- Tolto il piano di lamiera sopra l'abitacolo; sedili avanti (x -0,36), cambio più lontano dal volante.
- Piantone dello sterzo fino alla paratia (soffietto, flangia, leve); pedali con braccio, basi sotto i sedili, moquette. Il motore DeLorean è posteriore: lo sterzo va verso l'anteriore.
- Step 1 (città): `src/city.js`, un InstancedMesh per tipo, seme fisso 1985, 8 blocchi da 24 m riciclati. Draw call del solo scenario: 164/265/143 → 48/10/22 (1985/1955/2055).
- Step 2 (fatto): `src/textures.js`, materiali PBR con mappe da canvas (sRGB solo sul colore). La carrozzeria resta senza graffi né ruggine.
- Step 3 (fatto): `src/reflect.js`, riflesso planare a metà risoluzione (strada esclusa). Draw call totali in esterno ~775 → ~1170.
- Step 4 (fatto): luci emissive PBR, finestre con intensità varie, insegne che tremolano, bloom soglia 1.2 e forza 0.18-0.24, 7 luci vere che seguono lampioni e insegne vicine.
- Step 5 (fatto): `src/volumetric.js`, coni additivi sotto i lampioni e davanti ai fari (senza scrittura in profondità), nebbia che cresce con distanza e bassa quota.
- Da verificare: fluidità su telefono reale (riflesso planare + 7 luci aggiunte pesano).
