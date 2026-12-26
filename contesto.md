# Contesto chat

## 2026-12-26
- Richiesta: ricreare pezzo per pezzo il set LEGO 77256 (DeLorean, Ritorno al Futuro) con un making of animato.
- Manuale: https://assets.prod.dbix.i.lego.com/pdf/77256/6641464.pdf (136 pagine; inventario a pag. 134-135). Host aggiunto all'ambiente "Stefanofois.com".
- Fatto: `delorean/` completo (passi 1-117 + minifigure, 363 pezzi), adesivi come texture originali.
- Richieste dell'utente: arrivare al risultato finale, texture per gli sticker, seguire le istruzioni.
- Limiti: posizioni in gran parte stimate dai disegni (solo il telaio è ricavato con misure, pag. 15); telaio, parabrezza e cavi sono geometrie su misura; il numero pezzi non coincide esattamente con l'inventario.
- Prossimo: confronto passo per passo col manuale, a partire dai passi 1-30.
- Artefatto (privato) per verifica: https://claude.ai/artifact/SyhaBWRipkcvjJizBPL4g1
- Volti e busti: ritagliati dal manuale (`delorean/textures/`), immagini LEGO: solo uso privato.
- Aggiunta vista di verifica `viewer.manual(passo)` (angolazione del manuale); revisione passi 1-30 iniziata, posizioni non ancora corrette.
- Corretti pezzi ruotati (passaruota, spigoli cofano, strisce luminose, sedili); aggiunti Velocità e Zoom ×1/×2/×4.
- Rifatte turbine posteriori (passi 61-62), chiusi i fianchi (con alcuni pannelli aggiunti), tetto grigio. 375 pezzi: più dell'originale per via di riempitivi e sostituzioni.
- Velocità ×1/×2/×4/×10 con un unico pulsante a rotazione; inquadratura corretta in verticale (telefono).
- Revisione col manuale (segnalazioni utente): telaio con spigoli e supporto a U (passi 1-13 ok), un solo volante, specchietti (69/76), sedili, minifigure (capelli di Doc, chiave, busti), frontale, coda, parafanghi, cavi, adesivi.
- Strumento di confronto: `viewer.manual(passo)` usa la stessa angolazione del manuale.
- Aperto: passi dopo il 27 non ancora confrontati uno per uno; 401 pezzi, con vari riempitivi.
- Personaggi: stampe ridisegnate in alta risoluzione (aderenti al busto, niente più ritagli dal manuale); gilet 3D imbottito per Marty su busto blu.
- Interfaccia in stile glassmorphism (pannello sfocato, sfondo sfumato).
- Gilet di Marty rimodellato (guscio trapuntato, collo, tasche; era 10 unità fuori posto). Muso rifatto sulla foto di copertina: fari a doppia lente, griglia DMC a lamelle, paraurti argento su azzurro trasparente. Segnalazione utente chiusa.
- Controllo passi 24-125 col manuale e con la copertina: verde sabbia -> azzurro trasparente, parete lato +z (tolto pezzo sospeso), fiancate chiuse, reattore più basso, nastri lisci con striscia argento, copricerchi, luce più chiara.
- Differenze note: forme della carrozzeria ancora approssimate (fiancate, parabrezza, parafanghi), dettagli del reattore, adesivi sui nastri semplificati.
- Tettuccio/vetro rifatto come pezzo unico (pag. 126); ruote ingrandite con gomma liscia e copricerchio argento (generate, non LDraw).
- Pulsante «Sali in auto / Scendi»: minifigure sedute nell'abitacolo o fuori.
- Prospetti (delorean/prospetti.png, viewer.manual(999,'LATO'|'PIANTA'|'MUSO'|'CODA')). Cofano e fiancate sostituiti da pannelli continui ridisegnati (mesh nostre, non pezzi LDraw: cofano()/fiancata() in passi.py).
- Dalla copertina: dettaglio argento sul cofano, perni dei cavi, doppio cilindro sul tetto, cupola gialla con anello, nastri più larghi e puntinati, bottoni del tetto trasparenti.
- Nastri laterali ristretti (15 invece di 24) su richiesta.
- Muso come copertina: tolti archi 50745 sporgenti e blocchetti che bucavano il cofano; parafanghi a filo con cresta, frontale nero. 385 pezzi.
- Muso rifatto sulle istruzioni (pag. 104-107, passi 95-101): cornici fari con 4 lenti per lato, punte inclinate, griglia DMC sporgente, paraurti curvo in 4 segmenti (funzioni solido()/blocco() in passi.py). 381 pezzi.
