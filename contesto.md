# Contesto chat

## Progetto: Rompi l'uovo (`uovo-pentola/index.html`)
Artefatto: https://claude.ai/artifact/BiiMaDicJfn7Zg4LGJtfpw

Cronologia richieste:
- v1: gioco cartoon Three.js, uovo su pentola.
- v2: "più gommoso, rimbalzi esagerati" (superata).
- v3: "più realistico, meno giocoso, anche visivamente".
- v4: padella al posto della pentola.
- v5: tuorlo e albume più realistici (heightfield, calaze, cottura, bollicine).
- v6 (attuale): l'accelerometro del telefono fa saltare la padella e l'uovo (capability `motion`). Funziona solo nel browser del telefono, non dentro l'app Claude. Pulsante "Salta" come alternativa.

Stack: file unico, Three.js 0.160 (CDN jsDelivr), fisica custom, audio WebAudio.
Stato: in attesa di prova su telefono.

## Preferenze utente
- Italiano, risposte brevi.
- Mantenere sempre aggiornato questo file.
