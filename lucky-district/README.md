# LUCKY DISTRICT – Premium Slot Arcade

Ein Slot-Arcade-Spiel im Stil einer hochwertigen Casino-Spielhalle – als installierbare, offline-fähige Progressive Web App für iPhone, Android und Desktop.

> **Reine Spielsimulation.** Es gibt kein Echtgeld, keine Einzahlungen, keine Auszahlungen, keine Käufe, keine Werbung und keine übertragbaren oder handelbaren Gegenstände. Credits sind virtuell und haben keinen Geldwert.

## Features

| Bereich | Umfang |
|---|---|
| **5 Spielautomaten** | Golden Classic (10 Linien), Neon City (20), Treasure Island (20), Royal Palace (25), Space Odyssey (20) – jeweils 5 Walzen × 3 Reihen, eigenes Design, eigene SVG-Symbole, eigene Gewinntabelle, eigene Walzenbänder, eigene Musik/Klangfarbe |
| **Bonusspiele** | *Goldene Freispiele* (8/12/20 Freispiele, alle Gewinne ×3) · *Neon-Wilds* (expandieren über die ganze Walze) + *Neon Grid* (Zufalls-Bonus, Knoten hacken bis zum Kurzschluss) · *Schatzsuche* (Schatzkarte umgraben + eine von drei Multiplikator-Truhen) · *Royal-Bonus* (Thronsaal: Karte wählen → Multiplikator-Freispiele, Krone als Wild ×2) · *Galaxy-Bonus* (Freispiele mit Planeten-Sammlung und Meilensteinen) |
| **Spin-Animation** | Wind-up, Walzen laufen über die *echten* Walzenbänder, gestaffelter Stopp mit Bounce, Gewinnlinien-Zeichnung, Symbol-Highlights, Linien-Zyklus, Big/Mega/Epic-Win-Overlay, Credit-Count-up. Web Animations API (nur `transform`) → flüssig auch auf schwachen Geräten |
| **Fortschritt** | Level 1–100, XP pro Runde (bewusst **unabhängig vom Einsatz**), Automaten-Freischaltung (Level 1/3/5/8/12), 13 Avatare, 10 Titel, 15 Automaten-Skins, 7 Hintergründe, 25 Auszeichnungen |
| **Ziele** | 3 tägliche + 3 wöchentliche Herausforderungen – freiwillig, nur XP-Belohnung, keine Serien, keine Strafen |
| **Sammlung** | 35 Symbole werden durch Gewinne entdeckt (mit 3–5-Sterne-Wertung), Avatare, Titel, Skins, Hintergründe |
| **Statistik** | Spins, Spielzeit, Gewinn-/Verlustrunden, Einsatz, Gewinn, Netto, größter Einzelgewinn, Lieblingsautomat, Bonusspiele, eigene Quote vs. RTP, Credit-Verlauf (interaktives Liniendiagramm), Automatenvergleich (Balken + Tabellenansicht) |
| **Sound** | Vollständig synthetisiert (Web Audio): Walzen-Start/-Stopp, Buttons, Gewinne in Stufen, Scatter, Bonus, Level-up, Menü, generative Hintergrundmusik je Automat. Musik/Effekte getrennt schalt- und regelbar |
| **Bewusst spielen** | Spielzeit-Erinnerung (15/30/60 Min/aus) mit Sitzungsbilanz, freiwilliger Pausenbildschirm mit Atemübung, keine Push-Nachrichten, kein Autoplay, kein „Max Bet“, keine Nachfüll-Boni |
| **Credits** | Start mit 10.000 virtuellen Credits; klar gekennzeichneter Trainings-Reset (mit Bestätigung); kompletter Spielstand-Reset (doppelte Bestätigung) |
| **PWA** | Installierbar (Manifest + Icons inkl. Apple Touch Icon), Service Worker cached alle Dateien → offline spielbar, Safe-Area-Support für iPhone-Notch |

## Mathematik & Fairness

Jeder Automat ist vollständig in `src/machines/math.ts` definiert (Symbole, Auszahlungen, Walzenbänder, Linien, Bonusparameter). Es gibt keine weiteren, versteckten Einstellungen.

- **Zufall:** `crypto.getRandomValues` mit verzerrungsfreier Bereichsabbildung (Rejection Sampling). Jede Walze stoppt gleichverteilt auf ihrem Band. Die Chancen hängen nie von vorherigen Ergebnissen, Einsatz, Spielzeit oder Level ab.
- **Keine Near-Miss-Tricks:** Die Walzen zeigen beim Drehen die echte Symbolfolge ihres Bandes; es gibt keine künstliche Verzögerung bei „fast“-Treffern.
- **Exakter RTP:** `src/engine/math.ts` berechnet den RTP analytisch – alle Symbolkombinationen jeder Linie werden mit ihrer exakten Wahrscheinlichkeit aufsummiert, Scatter per Faltung, Boni in geschlossener Form. Diese Werte werden im Spiel unter *Info → Fairness* angezeigt.
- **Bonus-Auswahlspiele:** Verdeckte Preise werden beim Start gemischt und gespeichert; ein angetipptes Feld zeigt wirklich, was darunter liegt. Die Wahl ändert den Erwartungswert nicht – das wird auch so angezeigt.
- **Überprüft:** Tests simulieren pro Automat 400.000 Spins und tausende Bonusrunden mit genau dem Spielcode und prüfen, dass Ergebnis, Bonus-Häufigkeit und Bonus-Durchschnitt innerhalb von 4,5 Standardfehlern der angezeigten Werte liegen.

| Automat | RTP | Bonus-Chance |
|---|---|---|
| Golden Classic | 95,66 % | 1 : 76 |
| Neon City | 96,90 % | 1 : 150 (Neon Grid) |
| Treasure Island | 94,89 % | 1 : 76 |
| Royal Palace | 96,01 % | 1 : 76 |
| Space Odyssey | 94,57 % | 1 : 76 |

`npm run rtp` gibt die komplette Aufschlüsselung aus; `npm run rtp -- --write` erneuert die simulierten Trefferquoten in `src/machines/simStats.json`.

## Online spielen

Nach dem Merge in `main` baut der Workflow `.github/workflows/deploy.yml` beide Spiele und veröffentlicht LUCKY DISTRICT auf GitHub Pages unter
**https://leopolatschekfries-boop.github.io/NIGHTSHIFT-STREET-CULTURE/lucky-district/** (installierbar, offline spielbar).

## Installation & Start

Voraussetzung: Node.js ≥ 20.

```bash
cd lucky-district
npm install
npm run dev        # Entwicklungsserver: http://localhost:5173 (auch im LAN erreichbar)
```

Produktionsbuild und lokale Vorschau (inkl. Service Worker / Offline-Modus):

```bash
npm run build
npm run preview    # http://localhost:4173
```

Der Build in `dist/` ist rein statisch und kann auf jedem Webhoster (z. B. GitHub Pages, Netlify) liegen; alle Pfade sind relativ.

### Auf dem Smartphone installieren

1. `npm run dev` oder `npm run preview` starten und die angezeigte Netzwerk-URL am Handy öffnen (gleiches WLAN). Für Service Worker/Offline-Modus ist HTTPS nötig – also über einen Webhoster bereitstellen.
2. **iPhone (Safari):** Teilen → „Zum Home-Bildschirm“. **Android (Chrome):** Menü → „App installieren“.

## Tests

```bash
npm test           # Engine: Linienauswertung, Wilds, Scatter, Boni, RNG, Monte-Carlo-Abgleich mit dem exakten RTP
npm run typecheck  # TypeScript strict
npm run dev &      # dann:
npm run e2e        # Playwright: iPhone- und Desktop-Durchlauf aller Automaten und Bonusspiele,
                   # Credit-Buchhaltung, Persistenz, Trainings-Reset, Pause, Konsolenfehler
```

Screenshots des E2E-Laufs landen in `test-results/`. `npm run icons` erzeugt die PNG-Icons aus `public/icons/icon.svg`.

## Technik

React 19 · TypeScript (strict) · Vite · Tailwind CSS 4 · Framer Motion · Lucide Icons · Zustand (lokaler Spielstand in `localStorage`, versioniert, mit defensivem Merge) · Web Audio API · eigener Service Worker. Kein Backend, kein Login, keine externen Requests (Schriften sind eingebettet).

```
src/
  engine/      RNG, Linienauswertung, Wild-Expansion, exakte RTP-Berechnung, Bonus-Zustandsautomaten (rein, testbar)
  machines/    Mathematik (math.ts), Themes, simulierte Trefferquoten
  art/         SVG-Symbole (als gecachte Bilder für flüssige Walzen)
  audio/       Synthesizer für Effekte und Musik
  state/       Spielstand (store.ts), Level/Freischaltungen, Auszeichnungen, Herausforderungen
  machine/     Walzen, Gewinnlinien-Layer, Info-/Paytable-Dialog, Big-Win-Overlay
  bonus/       Freispiel-Layer, Neon Grid, Schatzsuche, Thronsaal
  screens/     Laden, Einführung, Lobby, Automat, Ziele, Sammlung, Statistik, Optionen, Wellbeing
  ui/          Buttons, Dialoge, Diagramme, Avatare, Logo, Toasts
```

Ein unterbrochenes Bonusspiel (App geschlossen, Seite neu geladen) wird gespeichert und beim nächsten Betreten des Automaten exakt fortgesetzt.

## Hinweis

Erfolge in dieser Simulation sagen nichts über Chancen beim echten Glücksspiel aus. Hilfe bei Glücksspielproblemen: [check-dein-spiel.de](https://www.check-dein-spiel.de) (BZgA).
