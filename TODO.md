# TODO – wirklich offene Punkte

Stand: Version 1.0.0. Alles hier ist **nicht** oder nur teilweise umgesetzt. Was in README und Release-Checkliste als fertig markiert ist, ist implementiert und getestet.

## Testen

- [ ] **Test auf echten Geräten.** Getestet wurde in Chromium mit Geräteemulation (iPhone SE, iPhone 13 Hoch-/Querformat) inkl. Touch-Events, Offline-Modus und GitHub-Pages-Unterpfad. Ein Test auf einem physischen iPhone (Safari, Home-Bildschirm-App) und einem Android-Gerät steht aus – insbesondere Performance, Safe Areas mit Dynamic Island, Audio-Freigabe und Speicher-Persistenz unter iOS.
- [ ] **Drift-Medaillen per Playtest kalibrieren.** Die Time-Attack-Ziele wurden mit einem Simulations-Fahrer gemessen; die Drift-Ziele (Punkte) sind aus der Punkteformel abgeschätzt, weil der Test-Autopilot nicht driftet.
- [ ] Langzeit-Balancing (Level 20–40, Endgame-Wirtschaft) mit echten Spielsessions prüfen.

## Gameplay

- [ ] **Frei befahrbare Stadt.** Laut Vorgabe für v1 optional – umgesetzt ist eine interaktive Hub-Karte mit Standorten und einzelnen Rennstrecken.
- [ ] KI mit eigener Fahrphysik (aktuell kinematisches Folgen der Strecke mit physikalischen Grenzen; die KI driftet und kollidiert nicht untereinander).
- [ ] Drift-Battles / Tandem gegen KI.
- [ ] Mehrere Spielstand-Slots (aktuell ein Slot + automatisches Backup + Export/Import).
- [ ] Fahrzeug-Rotation ist als Umschaltung Seitenansicht ↔ Draufsicht umgesetzt, nicht als 3D-Drehteller.

## Technik

- [ ] Bundle-Größe: Phaser macht ~340 KB (gzip) aus. Ein Custom-Build von Phaser mit nur den genutzten Modulen könnte das deutlich verkleinern.
- [ ] Hinweis „Neue Version verfügbar – neu laden“, wenn der Service Worker ein Update installiert hat (aktuell greift das Update beim nächsten Start).
- [ ] Barrierefreiheit: Screenreader-Labels sind nur teilweise vorhanden; Rennen sind naturgemäß nicht barrierefrei.
- [ ] Zeitmanipulation: Ein Zurückstellen der Uhr wird abgefangen (Spielzeit läuft nie rückwärts). Ein **Vorstellen** der Gerätezeit kann offline ohne Server nicht erkannt werden und schaltet Challenges/Markt früher frei.
- [ ] iOS erlaubt kein programmatisches Sperren auf Querformat – dort erscheint ein Hinweis; Rennen sind auch im Hochformat spielbar.
- [ ] Lokalisierung (aktuell nur Deutsch).

## Audio

- [ ] Motor- und Musiksound sind vollständig synthetisiert. Gesampelte, lizenzfreie Motorgeräusche je Motortyp (R4, R6, V8, V10, V12) würden die Fahrzeuge noch stärker unterscheiden.
