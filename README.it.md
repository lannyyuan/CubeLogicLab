<img src="assets/logo.png" alt="Cube Logic Lab" width="96">

# Cube Logic Lab

**Play. Reason. Discover.** — Gioca. Ragiona. Scopri.

[English](README.md) · [简体中文](README.zh-CN.md) · [繁體中文](README.zh-TW.md) · [日本語](README.ja.md) · [한국어](README.ko.md) · [Français](README.fr.md) · [Deutsch](README.de.md) · [Español](README.es.md) · [Português](README.pt.md) · **Italiano** · [Русский](README.ru.md)

Un laboratorio interattivo per esplorare la logica del cubo e il ragionamento spaziale attraverso il gioco. Comprendi come percorsi diversi conducano allo stesso stato risolto, anziché limitarti a seguire le mosse.

[Prova online](https://cube-logic-lab.lanny-aistudio.chatgpt.site/) · [CubeLogicLab-v0.6.11.html](CubeLogicLab-v0.6.11.html)

![Cube Logic Lab V0.6.10](assets/lab.png)

## Avvio rapido

Scarica il singolo file HTML e aprilo in un browser Chromium aggiornato. Le funzioni di apprendimento e risoluzione offline verificate non richiedono installazione né Internet. L’interfaccia è in inglese e cinese semplificato. Per lo sviluppo modulare, servi `dist/` con Python 3.

Al primo avvio la lingua predefinita è l’inglese; la scelta è conservata se la memoria del browser è disponibile.

```sh
python3 -m http.server 8000 --directory dist
```

http://localhost:8000/

## Funzionalità

Esplora le viste sincronizzate a nove anelli e del cubo 3D; ruotare la visuale non cambia lo stato del cubo. Torna a stati precedenti, crea rami, riproduci mosse, confronta LBL, CFOP e la ricerca del percorso più breve con la stessa metrica HTM e impara dallo stato corrente. L’esempio integrato dà 124 / 57 / 4 HTM; è un caso verificato, non una garanzia generale. Inserisci i colori o verifica la ricostruzione da due foto di angoli opposti, elaborate localmente. Importa ed esporta i casi. I dispositivi GAN compatibili possono usare Web Bluetooth in versione beta.

![Schermate: laboratorio, guida da tastiera, confronto dei percorsi, apprendimento.](assets/routes.png)

## Comandi

Apri la guida !; ogni tasto esegue un quarto di giro, l’apostrofo indica il movimento inverso. Le frecce navigano cronologia e rami; Page Up / Page Down cambiano capitolo quando disponibili; Escape chiude la guida.

| Tasto | Mossa |
|---|---|
| Q / W | F' / F |
| A / S | S' / S |
| Z / X | B / B' |
| E / R | U' / U |
| D / F | E / E' |
| C / V | D / D' |
| T / Y | R' / R |
| G / H | M / M' |
| B / N | L / L' |

![18 keys · 9 layers](assets/keyboard.png)

## Apprendimento

Scegli Learn o avvia una lezione da uno stato sperimentale supportato. Confronta il cubo atteso con quello attuale, esercitati con le mosse e segui i punti di controllo.

![Cube Logic Lab · Learn](assets/learning.png)

## Architettura e limiti

Modello e interfaccia funzionano nel browser, i risolutori nei worker. L’HTML contiene tutte le risorse di esecuzione, comprese le tabelle di potatura. L’HUD distingue risultati di ottimalità dimostrata da stime. L’ottimalità globale non è garantita per stati arbitrari. La versione modulare 0.6.10 ha superato 38 suite di regressione; il pacchetto offline dispone di test Chromium separati. Il proprietario ha verificato l’hardware GAN sulla versione modulare; il file singolo non è certificato separatamente su hardware. Web Bluetooth richiede browser, dispositivo e contesto sicuro compatibili. Safari/iOS nativo e le prestazioni su dispositivi poco potenti non sono certificati; è nota una limitazione del focus da tastiera in orizzontale.

## Sviluppo e compilazione

Il sorgente modulare è in `dist/`. La guida descrive le dipendenze fissate, la generazione del file singolo e gli smoke test.

[Guida alla compilazione](docs/BUILD.md)

## Ringraziamenti e licenze

Grazie ai manutentori e ai contributori dei seguenti progetti:

- [neichen/cube-solver](https://github.com/neichen/cube-solver) — base del modello e della vista a nove anelli.
- [cubejs](https://github.com/ldez/cubejs) — risolutore e tabelle di potatura.
- [ductm54/rubik_solver](https://github.com/ductm54/rubik_solver) — adattatori LBL e CFOP.
- [gan-web-bluetooth](https://github.com/afedotov/gan-web-bluetooth) — comunicazione con cubi intelligenti.

Le indicazioni originali di copyright sono conservate. Le dipendenze mantengono le rispettive licenze; consulta gli avvisi per provenienza e condizioni.

[LICENSE](LICENSE) · [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md)
