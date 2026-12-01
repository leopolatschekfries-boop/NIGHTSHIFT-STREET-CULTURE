# Release-Checkliste v1.0.0

Legende: ✅ implementiert **und** getestet · ⚠️ implementiert, Test nur eingeschränkt möglich (siehe Hinweis)

## Definition of Done

| Kriterium | Status | Nachweis |
|---|---|---|
| App startet lokal | ✅ | `npm run dev` / `npm run preview` |
| App funktioniert auf einem Smartphone | ⚠️ | Chromium-Geräteemulation (iPhone SE, iPhone 13 Hoch/Quer, Touch) via `scripts/e2e-smoke.cjs`; **Test auf physischem Gerät steht aus** (TODO.md) |
| Hauptmenü ist vollständig | ✅ | HOME, CITY, GARAGE, MARKET, RACE, PROFILE – Screenshots im Smoke-Test |
| Fahrzeugdatenbank ≥ 25 Fahrzeuge | ✅ | 33 Fahrzeuge, `tests/vehicles.test.ts` |
| Spieler kann Fahrzeuge kaufen | ✅ | `tests/garage-market.test.ts`, Smoke-Test „buy car“ |
| Spieler kann Fahrzeuge verkaufen | ✅ | `tests/garage-market.test.ts`, Browser-Flow |
| Fahrzeuge werden in der Garage angezeigt | ✅ | Garage-Screen mit Bühne, Liste, Seiten-/Draufsicht |
| Fahrzeugzustand funktioniert | ✅ | `tests/vehicles.test.ts` (Leistung, Wert, Zuverlässigkeit), Verschleiß in `tests/races.test.ts` |
| Tuning-System funktioniert | ✅ | `tests/upgrades.test.ts`, Smoke-Test „install upgrade“ |
| Optische Upgrades verändern die Darstellung | ✅ | Renderer-Kontaktbogen aller Fahrzeuge mit Felgen/Tieferlegung/Spoiler/Diffusor/Tönung geprüft; Smoke-Test „apply visual“ |
| Performance-Upgrades verändern Fahrzeugwerte | ✅ | `tests/upgrades.test.ts` (Turbo, Fahrwerk, Reifen, Gewicht) |
| Mindestens ein Rennmodus vollständig spielbar | ✅ | Alle 6 Modi; Drag Race im Browser komplett durchgespielt, Sprint/Circuit/Time Attack headless simuliert (`tests/racing.test.ts`) |
| Touch-Steuerung funktioniert | ✅ | Multi-Touch-Pointer-Events (`src/ui/hud/Controls.ts`), emulierter Touch-Test; Feintuning am echten Gerät empfohlen |
| Gegner-KI funktioniert | ✅ | 4 Stufen, `tests/racing.test.ts` („AI difficulty matters“) |
| Rennbelohnungen korrekt | ✅ | `tests/races.test.ts` |
| Credits-System funktioniert | ✅ | `tests/economy.test.ts` (nie negativ, atomare Aktionen) |
| Reputation-System funktioniert | ✅ | `tests/progression.test.ts` |
| Fortschritt wird gespeichert | ✅ | `tests/save.test.ts` (IndexedDB), Smoke-Test „state survives reload“ |
| Savegame Export/Import | ✅ | `tests/save.test.ts` (Round-Trip, Prüfsumme, fremde Dateien) |
| ≥ 30 Achievements | ✅ | 38 Achievements, `tests/progression.test.ts` |
| PWA installierbar | ✅ | Manifest (Name, Icons 192/512/maskable, Standalone, Theme), Service Worker aktiv |
| Offline nach initialem Laden | ✅ | Smoke-Test „offline reload“ unter GitHub-Pages-Unterpfad |
| GitHub-Pages-Build funktioniert | ✅ | `base: './'`, Test unter `/NIGHTSHIFT-STREET-CULTURE/` |
| GitHub Actions Workflow eingerichtet | ✅ | `.github/workflows/deploy.yml` (Test → Build → Deploy bei Push auf `main`) – Pages-Quelle muss einmalig auf „GitHub Actions“ gestellt werden |
| README mit vollständigen Anleitungen | ✅ | `README.md` |
| Build und Tests fehlerfrei | ✅ | `npm test` (94 Tests), `npm run build` (TypeScript strict) |

## Vor jedem Release

1. `npm ci && npm test && npm run build`
2. `npx vite preview --port 4173` und `node scripts/e2e-smoke.cjs http://localhost:4173/` → alle Checks grün
3. Version in `package.json` erhöhen (fließt in die Service-Worker-Build-ID und die Einstellungsseite ein)
4. Bei Änderungen am Save-Format: `SAVE_VERSION` erhöhen und Migration in `src/systems/SaveValidation.ts` ergänzen + Test
5. Merge nach `main` → GitHub Action prüfen → Live-URL auf Smartphone öffnen, einmal online laden, dann im Flugmodus erneut starten
