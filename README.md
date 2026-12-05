# NIGHTSHIFT – STREET CULTURE

> Dieses Repository enthält außerdem **[LUCKY DISTRICT](lucky-district/README.md)** – eine eigenständige Slot-Arcade-PWA (virtuelle Credits, kein Echtgeld) im Ordner `lucky-district/`.

**BUY CARS. BUILD LEGENDS. OWN THE STREETS.**

Ein Car-Culture-, Street-Racing- und Garagen-Management-Spiel für Smartphone und Desktop-Browser.
Läuft als **Progressive Web App** direkt im Browser, ist installierbar (ohne App Store) und nach dem ersten Laden **offline spielbar**.
Kein Account, kein Login, kein Backend – der gesamte Fortschritt wird lokal im Browser gespeichert (IndexedDB).

---

## Inhalt

- [Features](#features)
- [Steuerung](#steuerung)
- [Schnellstart (lokal)](#schnellstart-lokal)
- [Tests](#tests)
- [Veröffentlichung auf GitHub Pages (Schritt für Schritt)](#veröffentlichung-auf-github-pages-schritt-für-schritt)
- [Als App installieren & Offline-Modus](#als-app-installieren--offline-modus)
- [Spielstand](#spielstand)
- [Projektstruktur & Architektur](#projektstruktur--architektur)
- [Assets & Lizenzen](#assets--lizenzen)

---

## Features

| Bereich | Umfang |
|---|---|
| **Fahrzeuge** | 33 fiktive Modelle in den Klassen D, C, B, A, S und X (u. a. Kompakte, Hot Hatches, Drift-Coupés, Muscle Cars, Rallye-Limousinen, Roadster, Supercars, ein Hypercar). Jedes hat eigene Daten (PS, Nm, Gewicht, Antrieb, Getriebe, Handling, Bremse, Traktion, Tuning-Potenzial) und eine eigene, prozedural gezeichnete Silhouette. |
| **Zustand** | 0–100 % (Excellent, Good, Used, Poor, Project Car). Beeinflusst Leistung, Handling, Zuverlässigkeit (Fehlzündungen im Rennen) und Marktwert. Rennen verschleißen das Auto. |
| **Gebrauchtwagenmarkt** | Vier Händler (je Distrikt), zeitlich ablaufende Angebote, Preislogik aus Klasse, Seltenheit, Zustand, Kilometerstand, Upgrades und täglichem Markttrend. Schnäppchen, faire und überteuerte Angebote, Projektautos mit versteckten Schäden, kostenpflichtige Inspektion und genau ein Verhandlungsversuch pro Angebot. |
| **Garage** | 5 Ausbaustufen (2 → 15 Stellplätze), die auch optisch mitwachsen. Fahrzeugdetails, Seiten- und Draufsicht, Reparatur (schnell/komplett), Umbenennen, Verkaufen mit Gewinn/Verlust-Bilanz. |
| **Tuning** | 20 Performance-Teile in 5 Gruppen (Motor, Fahrwerk, Antrieb, Reifen & Bremsen, Gewicht) mit insgesamt 47 Stufen. Jedes Teil verändert die berechneten Werte; Vorschau der Auswirkungen vor dem Kauf. |
| **Optik** | Lackfarbe (18) und Finish (Glanz, Metallic, Matt), 6 Felgendesigns plus Serie, Felgenfarbe, Tieferlegung (4 Stufen), Frontlippe, Seitenschweller, 4 Heckspoiler, Diffusor, Auspuffblenden, Scheibentönung – alles sichtbar am Fahrzeug, mit Vorschau vor dem Kauf. Bremssättel zeigen das Bremsen-Upgrade. |
| **Rennen** | 6 Modi: **Drag** (1/4 und 1/2 Meile, Start-Timing, Schalten), **Sprint**, **Circuit**, **Touge**, **Drift Challenge** (Winkel × Tempo × Kombo-Multiplikator), **Time Attack** (Medaillen). 24 Events auf 13 Strecken plus 3 Drag-Strips. |
| **Fahrphysik** | Arcade-Modell mit Leistung, Drehmoment, Luftwiderstand, Gewicht, Reifengrip, Schräglauf, Handbremse und Antriebsart (FWD untersteuert, RWD lässt sich mit Gas eindrehen, AWD bleibt stabil). Automatikgetriebe mit realen Schaltzeiten. |
| **Gegner-KI** | 4 Stufen (Anfänger, Normal, Fortgeschritten, Experte). Die KI fährt echte Fahrzeuge aus der Datenbank mit Tuning-Paketen passend zum Event, bremst physikalisch vor Kurven, wählt eine Ideallinie, überholt und macht je nach Stufe Fehler. |
| **Welt** | Interaktive Stadtkarte mit Industrial District, Downtown, Mountain Roads und Luxury Quarter – jeweils mit Händler, Tuning-Shop, Car Meet, eigenen Strecken und eigener Optik. |
| **Progression** | 40 Level, Reputation aus Rennen, Car Meets, Challenges und Bestleistungen. Level schalten Distrikte, Händlerfahrzeuge, Tuning-Teile, Events und Garagen frei. |
| **Challenges** | 3 tägliche und 3 wöchentliche Challenges (lokale Zeit), deterministisch pro Zeitraum, Belohnung nur einmal abholbar. |
| **Erfolge** | 38 Achievements mit Fortschrittsanzeige und Credit-Belohnungen. |
| **Audio** | Komplett im Browser synthetisiert: Motor (drehzahl- und lastabhängig), Reifenquietschen, Schalten, Countdown, Sieg/Niederlage, UI-Sounds sowie prozedurale Musik (Menü, Garage, Rennen). Lautstärke für Musik/Effekte, Stummschaltung. |
| **PWA** | Manifest, Icons, Service Worker mit Precache, Standalone-Modus, funktioniert unter jedem GitHub-Pages-Unterpfad. |

## Steuerung

**Smartphone (Touch):** links/rechts lenken, Gas, Bremse (auch Rückwärts), Handbremse. Im Drag Race: Gas und Schalten.
Die Seite der Pedale ist in den Einstellungen umstellbar („Gas links“). Rennen funktionieren im Hoch- und Querformat (Querformat empfohlen).

**Tastatur (Desktop):**

| Aktion | Tasten |
|---|---|
| Gas | `↑` / `W` |
| Bremse / Rückwärts | `↓` / `S` |
| Lenken | `←` `→` / `A` `D` |
| Handbremse | `Leertaste` |
| Schalten (Drag) | `E` / `Shift` / `Leertaste` |

**Drag-Race-Tipps:** Während der Start-Lichter Gas halten und die Drehzahl im grünen Bereich halten → *Perfect Launch*. Schalten, wenn das Schaltlicht grün leuchtet → *Perfect Shift*. Wer nicht schaltet, hängt im Drehzahlbegrenzer.

## Schnellstart (lokal)

Voraussetzung: **Node.js 20+** (getestet mit Node 22).

```bash
npm install
npm run dev        # Entwicklungsserver, auch im LAN erreichbar (z. B. vom iPhone im selben WLAN)
npm run build      # Typecheck + Produktionsbuild nach dist/
npm run preview    # Produktionsbuild lokal ansehen (inkl. Service Worker)
```

Hinweis: Der Service Worker wird nur im Produktionsbuild registriert (`npm run build && npm run preview`).

## Tests

```bash
npm test           # Vitest: 94 Unit- und Simulationstests
npm run typecheck  # TypeScript strict
```

Abgedeckt sind u. a. Kauf/Verkauf, Credits (nie negativ), doppelter Kauf, Garagenlimits, Upgrade-Kosten und -Wirkung, Zustand & Marktwert, Markt-Determinismus und Exploit-Schutz (kein Gewinn durch Kaufen/Verkaufen ohne Schnäppchen), Verhandlung, Inspektion, Reputation & Level, Challenges (einmalige Belohnung, Tageswechsel), Achievements, Car Meets (Cooldown), Rennbelohnungen (Platzierung, Medaillen, Erstsieg-Bonus, Wiederholungs-Abschlag), Verschleiß, Startbedingungen, Save/Load in IndexedDB, Backup-Fallback bei beschädigtem Spielstand, Validierung, Migration, Export/Import mit Prüfsumme sowie komplette, headless simulierte Rennen (Sprint, Circuit, Time Attack, Drag) und die Streckengeometrie.

**Browser-Smoke-Test (optional):** `scripts/e2e-smoke.cjs` prüft mit Playwright alle Screens, einen Marktkauf, Tuning, Optik, ein komplettes Drag Race, Persistenz nach Reload und den Offline-Modus. Playwright ist bewusst keine Projekt-Abhängigkeit:

```bash
npm run build && npx vite preview --port 4173 &
npx -y playwright@1 install chromium   # falls noch kein Chromium vorhanden ist
node scripts/e2e-smoke.cjs http://localhost:4173/
```

## Veröffentlichung auf GitHub Pages (Schritt für Schritt)

Das Repository enthält bereits den Workflow `.github/workflows/deploy.yml`. Er installiert die Abhängigkeiten, führt alle Tests aus, baut das Spiel und veröffentlicht `dist/` auf GitHub Pages – automatisch bei jedem Push auf `main` (oder manuell über *Actions → Run workflow*).

1. **Code auf `main` bringen** – z. B. den Entwicklungs-Branch per Pull Request in `main` mergen.
2. **Pages aktivieren:** Im Repository auf GitHub → **Settings → Pages** → unter *Build and deployment* bei **Source** „**GitHub Actions**“ auswählen. (Einmalig nötig.)
3. **Workflow abwarten:** Unter **Actions** läuft „Build & Deploy to GitHub Pages“. Nach ca. 1–2 Minuten ist er grün.
4. **Spiel öffnen:** Die URL steht im Workflow-Lauf und unter Settings → Pages, typischerweise
   `https://<benutzername>.github.io/<repository-name>/`.
5. **Aktualisieren:** Jeder weitere Push auf `main` veröffentlicht automatisch eine neue Version. Installierte Apps laden das Update beim nächsten Start mit Internetverbindung (der Service Worker cached jede Version unter einer neuen Build-ID).

**Warum es unter jedem Unterpfad funktioniert:** `vite.config.ts` nutzt `base: './'`, alle Pfade im HTML, Manifest und Service Worker sind relativ, und das Spiel verwendet keine URL-Routen – ein Refresh lädt immer die gleiche `index.html`.

## Als App installieren & Offline-Modus

- **iPhone (Safari):** Spiel-URL öffnen → Teilen-Symbol → **„Zum Home-Bildschirm“**.
- **Android (Chrome):** Spiel-URL öffnen → Menü (⋮) → **„App installieren“** bzw. „Zum Startbildschirm hinzufügen“.
- **Desktop (Chrome/Edge):** Installations-Symbol in der Adressleiste.

**Offline:** Beim ersten Aufruf mit Internet werden alle Dateien vom Service Worker gecacht. Danach startet das Spiel auch ohne Verbindung.
Wichtig: Der allererste Aufruf benötigt eine Internetverbindung – ohne vorheriges Laden kann kein Browser die App offline starten.

## Spielstand

- Gespeichert wird **automatisch** nach jeder wichtigen Aktion, beim Wechsel eines Menüs und beim Schließen/Verlassen der App.
- Speicherort: **IndexedDB** (`nightshift` → `saves`) mit zwei Slots: `main` und `backup` (der jeweils vorherige Stand). Ist `main` beschädigt, wird automatisch `backup` geladen. Falls IndexedDB nicht verfügbar ist (z. B. manche private Modi), wird auf `localStorage` ausgewichen und ein Hinweis angezeigt.
- Jeder Spielstand hat eine **Versionsnummer**; `src/systems/SaveValidation.ts` enthält das Migrationsgerüst und die Validierung (Werte werden geprüft und in gültige Bereiche gebracht).
- Der grüne Punkt oben rechts zeigt erfolgreiches Speichern. Schlägt das Speichern fehl, wird der Punkt rot und eine Meldung erscheint – es wird nie ein Erfolg angezeigt, der nicht stattgefunden hat.
- **Profil → Einstellungen:** Export als JSON-Datei, Import (mit Prüfsumme und Validierung) und Zurücksetzen (Bestätigung durch Eingabe von `RESET`).
- Tipp: Browser können Website-Daten löschen (z. B. iOS nach langer Nichtnutzung, „Verlauf löschen“). Regelmäßig exportieren lohnt sich. Das Spiel fordert beim Start persistenten Speicher an (`navigator.storage.persist`).

## Projektstruktur & Architektur

```
src/
  main.ts            Bootstrap (Save laden, UI, Phaser lazy, Service Worker)
  core/              EventBus, RNG (seedbar), Zeit, Formatierung, Fehler
  types/             Gemeinsame Interfaces
  data/              Fahrzeuge, Upgrades, Rennen, Distrikte, Garagen, Achievements, Challenges, Balancing
  vehicles/          Werte-Berechnung, Marktwert, Fahrzeug-Factory, SVG-/Canvas-Renderer
  systems/           Economy, Market, Garage, Upgrade, Progression, Achievement, Challenge, Meet,
                     Save (IndexedDB, Validierung, Migration), GameStore, Audio
  racing/            Strecken, Fahrphysik, KI, Gegnerwahl, RaceManager, Drag-Logik, Belohnungen
  game/              Phaser-Controller, Texturen, Szenen (Ambient, Race, Drag), Bridge-Typen
  ui/                App-Shell, Screens, Komponenten, Race-HUD, Touch-Controls, RaceController
  styles/            Designsystem
public/              Manifest & Icons
tests/               Vitest-Suites
scripts/             Icon-Generierung, Browser-Smoke-Test
docs/                Architektur, Release-Checkliste
```

Details und Begründungen der Architekturentscheidungen: **[docs/ARCHITECTURE.md](docs/ARCHITECTURE.md)**.
Offene Punkte: **[TODO.md](TODO.md)**. Release-Status: **[docs/RELEASE_CHECKLIST.md](docs/RELEASE_CHECKLIST.md)**.

**Balancing anpassen:** Alle Preise und Wirtschaftskonstanten stehen in `src/data/` (vor allem `balance.ts`, `upgrades.ts`, `races.ts`, `garages.ts`) – nie im UI-Code.

## Assets & Lizenzen

Alle Inhalte sind selbst erstellt:

- **Fahrzeuge, Marken und Modellnamen sind fiktiv.** Die Fahrzeuge orientieren sich nur an Fahrzeug-*Segmenten*, nicht an realen Designs.
- **Grafik:** Fahrzeuge werden parametrisch als SVG (Seitenansicht) bzw. Canvas (Draufsicht) gezeichnet; Strecken, Gebäude, Lichter, Skyline und Icons sind prozedural bzw. selbst gezeichnet.
- **Audio:** vollständig per Web Audio API synthetisiert, keine Audiodateien.
- **Bibliotheken:** [Phaser 3](https://phaser.io) (MIT), [Vite](https://vitejs.dev) (MIT), [TypeScript](https://www.typescriptlang.org) (Apache-2.0), [Vitest](https://vitest.dev) (MIT), [fake-indexeddb](https://github.com/dumbmatter/fakeIndexedDB) (Apache-2.0, nur für Tests).
