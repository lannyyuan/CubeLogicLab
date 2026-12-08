<img src="assets/logo.png" alt="Cube Logic Lab" width="96">

# Cube Logic Lab

**Play. Reason. Discover.** — Spielen. Schlussfolgern. Entdecken.

[English](README.md) · [简体中文](README.zh-CN.md) · [繁體中文](README.zh-TW.md) · [日本語](README.ja.md) · [한국어](README.ko.md) · [Français](README.fr.md) · **Deutsch** · [Español](README.es.md) · [Português](README.pt.md) · [Italiano](README.it.md) · [Русский](README.ru.md)

Ein interaktives Labor für Würfellogik und räumliches Denken durch spielerisches Erkunden. Verstehen Sie, wie unterschiedliche Wege zum selben gelösten Zustand führen, statt nur Züge nachzumachen.

[Online ausprobieren](https://cube-logic-lab.lanny-aistudio.chatgpt.site/) · [CubeLogicLab-v0.6.11.html](CubeLogicLab-v0.6.11.html)

![Cube Logic Lab V0.6.10](assets/lab.png)

## Schnellstart

Laden Sie die einzelne HTML-Datei herunter und öffnen Sie sie in einem aktuellen Chromium-Browser. Die getesteten Offline-Lern- und Lösefunktionen benötigen weder Installation noch Internet. Die Oberfläche unterstützt Englisch und vereinfachtes Chinesisch. Für die modulare Entwicklung stellen Sie `dist/` mit Python 3 bereit.

Beim ersten Start ist Englisch voreingestellt; die Sprachwahl bleibt bei verfügbarem Browserspeicher erhalten.

```sh
python3 -m http.server 8000 --directory dist
```

http://localhost:8000/

## Funktionen

Erkunden Sie die synchronisierte Neun-Ringe-Ansicht und den 3D-Würfel. Eine Drehung der Kamera verändert den Würfelzustand nicht. Kehren Sie zu früheren Zuständen zurück, erstellen Sie Verzweigungen, spielen Sie Züge nach und vergleichen Sie LBL, CFOP und die Kürzeste-Wege-Suche mit derselben HTM-Metrik. Lernen Sie ausgehend vom aktuellen Zustand. Das integrierte Beispiel ergibt 124 / 57 / 4 HTM; dies ist ein verifizierter Einzelfall, keine allgemeine Garantie. Geben Sie Farben ein oder prüfen Sie die Rekonstruktion aus zwei Fotos gegenüberliegender Ecken. Fotos werden lokal verarbeitet. Fälle lassen sich importieren und exportieren. Kompatible GAN-Geräte können die Web-Bluetooth-Beta nutzen.

![Screenshots: Labor, Tastaturübersicht, Wegevergleich, Lernen.](assets/routes.png)

## Bedienung

Öffnen Sie mit ! die Tastaturübersicht. Jede Taste führt eine Vierteldrehung aus, der Apostroph kennzeichnet die inverse Bewegung. Pfeiltasten navigieren Verlauf und Zweige, Page Up / Page Down gegebenenfalls Kapitel; Escape schließt die Übersicht.

| Taste | Zug |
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

## Lernen

Wählen Sie Learn oder starten Sie eine Lektion aus einem unterstützten Experimentzustand. Vergleichen Sie Soll- und Ist-Zustand, üben Sie Züge und folgen Sie den Prüfpunkten.

![Cube Logic Lab · Learn](assets/learning.png)

## Architektur und Grenzen

Modell und Oberfläche laufen im Browser, die Solver in Workern. Die einzelne HTML-Datei enthält sämtliche Laufzeitressourcen einschließlich Pruning-Tabellen. Das HUD unterscheidet bewiesen optimale Ergebnisse von Schätzungen. Für beliebige Zustände wird kein globales Optimum garantiert. Die modulare Version 0.6.10 bestand 38 Regressionstestsuiten; für das Offline-Paket gibt es separate Chromium-Tests. Die GAN-Hardware wurde vom Eigentümer in der modularen Version geprüft; die Einzeldatei ist nicht separat hardwarezertifiziert. Web Bluetooth benötigt einen unterstützten Browser, ein kompatibles Gerät und einen sicheren Kontext. Natives Safari/iOS und die Leistung auf schwächeren Geräten sind nicht zertifiziert; im Querformat ist eine Einschränkung des Tastaturfokus bekannt.

## Entwicklung und Build

Der modulare Quellcode liegt in `dist/`. Die Build-Anleitung beschreibt festgelegte Abhängigkeiten, die Einzeldatei-Erzeugung und Smoke-Tests.

[Build-Anleitung](docs/BUILD.md)

## Danksagung und Lizenzen

Vielen Dank an die Maintainer und Mitwirkenden folgender Projekte:

- [neichen/cube-solver](https://github.com/neichen/cube-solver) — Basis für Würfelmodell und Neun-Ringe-Ansicht.
- [cubejs](https://github.com/ldez/cubejs) — Solver und Pruning-Tabellen.
- [ductm54/rubik_solver](https://github.com/ductm54/rubik_solver) — LBL- und CFOP-Solveradapter.
- [gan-web-bluetooth](https://github.com/afedotov/gan-web-bluetooth) — Smart-Cube-Kommunikation.

Die ursprünglichen Urheberrechtshinweise bleiben erhalten. Jede eingebundene Abhängigkeit behält ihre Lizenz; Herkunft und Bedingungen stehen in den Drittanbieterhinweisen.

[LICENSE](LICENSE) · [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md)
