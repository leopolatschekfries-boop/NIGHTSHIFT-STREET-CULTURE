# NIGHTSHIFT – STREET CULTURE · Architektur

## Leitentscheidungen

| Entscheidung | Begründung |
|---|---|
| **Hybrid-Rendering: Phaser 3 für Welt & Rennen, DOM für Menüs** | Menüs mit viel Text, Listen, Scrollen, Safe-Areas und Formularen (Import, Settings) sind im DOM deutlich lesbarer, barriereärmer und günstiger als im Canvas. Phaser rendert die lebendige Hintergrundwelt (Regen, Neon, Lichter) und die Rennszenen. |
| **Reine Logik ohne Phaser/DOM** (`src/systems`, `src/vehicles`, `src/racing/*Logic`) | Testbar mit Vitest in Node. UI und Szenen rufen nur Systemfunktionen auf. |
| **Eine zentrale, serialisierbare `SaveData`** | Ein Objekt = ein Spielstand. Jede Mutation läuft über Systeme → `Store.commit()` → Autosave (IndexedDB) mit Debounce. |
| **Alle Preise/Balancing in `src/data`** | Keine Zahlen im UI. `balance.ts` bündelt Wirtschaftskonstanten. |
| **Deterministische Zufälle (seeded RNG im Save)** | Markt, Challenges und Renn-KI können durch Neuladen nicht neu „gewürfelt“ werden. |
| **Prozedurale Assets** | Fahrzeuge als parametrische SVGs (Seitenansicht) bzw. Canvas (Draufsicht), Sound per WebAudio-Synthese. Keine Lizenzrisiken, sehr kleine Bundle-Größe, Customization sichtbar. |
| **Eigener Service Worker statt Plugin** | Ein kleines Vite-Plugin schreibt die Precache-Liste beim Build. Keine zusätzliche Abhängigkeit, volle Kontrolle über den GitHub-Pages-Unterpfad. |

## Ordnerstruktur

```
src/
  main.ts                  Bootstrap: Save laden, Systeme starten, UI mounten, SW registrieren
  core/                    EventBus, Store, RNG, Zeit, Formatierung
  types/                   Alle gemeinsamen Interfaces
  data/                    Fahrzeuge, Upgrades, Rennen, Distrikte, Achievements, Challenges, Balance
  vehicles/                Statistik-Berechnung, Wert, Factory, SVG-/Canvas-Renderer
  systems/                 Economy, Market, Garage, Upgrade, Progression, Achievements,
                           Challenges, Meets, Save, Audio, Settings
  racing/                  Strecken-Geometrie, Physik, KI, RaceManager, Drag-Logik, Belohnungen
  game/                    Phaser-Konfiguration + Szenen (Ambient, Race, Drag)
  ui/                      App-Shell, Navigation, Screens, Komponenten, Race-HUD
  styles/                  Designsystem (CSS-Variablen, Komponenten)
public/                    manifest.webmanifest, Icons
tests/                     Vitest-Suites
```

## Datenfluss

```
UI-Event → System-Funktion (pure, validiert) → Store.commit(mutatedSave, reason)
         → EventBus 'state:changed' → UI re-render der aktiven Ansicht
         → SaveSystem.scheduleSave() → IndexedDB (main + backup)
         → AchievementSystem.evaluate() / ChallengeSystem.track()
```

Systeme werfen bei ungültigen Aktionen einen `GameError` mit verständlicher Meldung
(z. B. „Nicht genug Credits“). Die UI zeigt diese als Toast. Credits können dadurch nie negativ werden.

## Kernmodelle

* `VehicleModel` (statisch, `data/vehicles.ts`): Hersteller, Modell, Baujahr, Klasse D–X, Seltenheit,
  Basispreis, Motor, PS, Nm, Gewicht, Antrieb, Getriebe, Basis-Handling/Bremse/Traktion, Tuning-Potenzial,
  Karosserie-Parameter für den Renderer.
* `OwnedVehicle` (im Save): Zustand 0–100, km, Upgrade-Stufen je Teil, Optik, versteckte Schäden,
  Investitionen, Rennstatistik.
* `VehicleStats` (berechnet): effektive PS/Nm/Gewicht, 0–100, Vmax, Handling, Bremse, Traktion,
  Zuverlässigkeit, Performance-Index (PI). Quelle: `vehicles/VehicleStats.ts` – genutzt von UI, Physik, KI und Markt.

## Rennen

* **Top-Down-Strecken** (Sprint, Circuit, Touge, Drift, Time Attack): Catmull-Rom-Spline → abgetastete
  Mittellinie mit Breite. Darstellung über Phaser `Rope` (Asphaltband), Randsteine, Gebäude, Laternen, Neon.
  Kollision und Fortschritt über nächstgelegenen Spline-Punkt.
* **Spielerphysik**: Arcade-Fahrradmodell mit Leistung/Widerstand/Gewicht, Reifengrip aus Traktion,
  Schräglaufwinkel, Handbremse, Antriebsart (FWD untersteuert, RWD driftet, AWD stabil).
* **KI**: fährt auf der Ideallinie, Kurvengeschwindigkeit aus Krümmung + Grip; Schwierigkeit skaliert Grip,
  Präzision, Fehlerquote und Aggressivität. KI-Fahrzeuge stammen aus der Fahrzeugdatenbank.
* **Drag** (Seitenansicht): Start-Timing, Drehzahl, Schaltfenster, 1/4 und 1/2 Meile.

## Speicherung

IndexedDB `nightshift` → Store `saves` → Schlüssel `main` und `backup`. Jedes Save hat `version`;
`migrations.ts` hebt alte Stände schrittweise an. `validateSave()` prüft Struktur und Wertebereiche;
ist `main` beschädigt, wird `backup` geladen und der Nutzer informiert. Ein Speichervorgang gilt erst
nach `transaction.oncomplete` als erfolgreich.

## PWA / GitHub Pages

`vite.config.ts` setzt `base: './'` – alle Pfade relativ, daher funktioniert jeder Unterpfad.
Das Spiel ist eine Single-Page-App ohne Routen in der URL (Hash-freie interne Navigation) → Refresh funktioniert immer.
`sw.js` (generiert) cached die App-Shell beim Install, liefert Navigationen network-first mit Cache-Fallback
und Assets cache-first.

## Rendering-Pipeline

| Ebene | Technik |
|---|---|
| Menü-Hintergrund | `AmbientScene` (Phaser): Skyline-Parallax, Regen, Lichtstreifen vorbeifahrender Autos, Neon-Flackern; Garagen-Variante mit Leuchtstoffröhren. Texturen werden einmal pro Distrikt erzeugt und gecacht. |
| Menüs | DOM + CSS (`src/ui`), Event-Delegation über `data-action`, Re-Render nur des aktiven Screens nach Zustandsänderungen (per `requestAnimationFrame` gebündelt). |
| Fahrzeuge (Menü) | `CarRenderer.renderSideView` erzeugt pro Aufruf ein SVG aus Karosserieparametern + `VisualConfig` (Lack/Finish, 7 Felgentypen, Tieferlegung, Lippe, Schweller, 5 Spoiler, Diffusor, Endrohre, Tönung, Bremssättel, Verschmutzung bei schlechtem Zustand). |
| Fahrzeuge (Rennen) | `drawTopDown` zeichnet die Draufsicht in ein Canvas → Phaser-Textur. Für Drag Races wird die SVG-Seitenansicht gerastert. |
| Strecken | `Rope`-Objekte (Asphalt-Querschnitt entlang der Mittellinie), Mittelstreifen, Curbs in Kurven, Gebäude/Container/Bäume/Palmen, Laternen-Lichtkegel (Additive Blend), Neonschilder. Deko wird alle 0,2 s auf den Kamera-Ausschnitt gecullt. |
| Kamera | Folgt dem Spieler mit Vorausschau, dreht sich mit dem Fahrzeug (Auto zeigt immer nach oben) und zoomt bei Tempo heraus. Canvas läuft mit `devicePixelRatio` (max. 2, „Akku“-Modus 1,25) für scharfe Darstellung. |

## Physik & KI (kurz)

* `CarBody.step` (120 Hz Substeps): Antriebskraft = min(Leistung/Geschwindigkeit, Drehmoment im 1. Gang, Grip × Achslast-Anteil je Antriebsart); Widerstand = Luft + Rollreibung; automatische Gangwechsel unterbrechen die Zugkraft für die Schaltzeit des Getriebes (Upgrades verkürzen sie).
* Querdynamik: Gierrate strebt `v·tan(δ)/Radstand` an, begrenzt durch Seitengrip; Handbremse bzw. Gas-Übersteuern (RWD) reduziert den Heck-Grip → Drift. Schräglaufwinkel > ~13° zählt als Drift.
* `AIDriver`: bewegt sich in (Streckenposition, Querversatz). Zielgeschwindigkeit = Minimum über alle Kurven im Bremsweg-Horizont (`√(v_kurve² + 2·a_brems·d)`), Kurvengeschwindigkeit aus Krümmung und demselben Grip-Modell wie der Spieler, skaliert mit dem Schwierigkeitsprofil.
* `pickOpponents` wählt reale Datenbankfahrzeuge + Tuning-Paket, deren PI zum Event passt (deterministisch per Seed).

## Wirtschaft & Exploit-Schutz

* Händler zahlen 88 % des Marktwerts → Kaufen und sofort Verkaufen ist immer ein Verlust (Test: „flipping without bargains“). Gewinn entsteht nur durch Schnäppchen, Verhandlung, Restaurierung oder Markttrends – alle zeitlich begrenzt.
* Markt-Zufall und Verhandlungsergebnisse sind deterministisch aus dem gespeicherten RNG-Zustand bzw. einem Hash abgeleitet → Neuladen würfelt nichts neu.
* Wiederholt man dasselbe Event am selben Tag, sinken die Belohnungen um 10 % pro Wiederholung (min. 50 %).
* Challenges und Achievements zahlen genau einmal aus; Rennen verschleißen das Auto (Reparaturkosten als Credit-Senke), Startgelder werden beim Start fällig.
* Spielzeit = `max(Gerätezeit, zuletzt gesehen)` → das Zurückstellen der Uhr hat keinen Effekt.

## Test-Handle

`src/main.ts` stellt `window.__NIGHTSHIFT__ = { app, store, races }` bereit. Es wird vom Browser-Smoke-Test (`scripts/e2e-smoke.cjs`) genutzt und erlaubt Debugging in den DevTools. Es umgeht keine Spielregeln – Änderungen laufen über denselben `GameStore`.
