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
