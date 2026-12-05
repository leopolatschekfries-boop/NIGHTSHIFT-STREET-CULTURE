import { useState } from 'react';
import { Modal } from '../ui/Modal';
import { symbolUrl } from '../art/symbols';
import { getReport } from '../engine/math';
import { linesFor } from '../engine/paylines';
import type { MachineMath } from '../engine/types';
import type { MachineTheme } from '../machines/themes';
import { fmt, oneIn, pct } from '../lib/format';
import simStats from '../machines/simStats.json';
import { LINE_COLORS } from './WinLayer';

type Tab = 'pay' | 'lines' | 'bonus' | 'fair';

export function InfoModal({ open, onClose, m, theme, lineBet }: { open: boolean; onClose: () => void; m: MachineMath; theme: MachineTheme; lineBet: number }) {
  const [tab, setTab] = useState<Tab>('pay');
  const tabs: [Tab, string][] = [['pay', 'Gewinne'], ['lines', 'Linien'], ['bonus', 'Bonus'], ['fair', 'Fairness']];
  return (
    <Modal open={open} onClose={onClose} title={`${theme.name}`} wide>
      <div className="sticky top-0 z-10 -mx-1 mb-4 flex gap-1 rounded-2xl bg-black/40 p-1">
        {tabs.map(([k, label]) => (
          <button
            key={k}
            onClick={() => setTab(k)}
            className={`flex-1 rounded-xl py-2 text-xs font-bold transition-colors ${tab === k ? 'btn-gold' : 'text-white/60'}`}
          >
            {label}
          </button>
        ))}
      </div>
      {tab === 'pay' && <PayTab m={m} lineBet={lineBet} />}
      {tab === 'lines' && <LinesTab m={m} />}
      {tab === 'bonus' && <BonusTab m={m} theme={theme} lineBet={lineBet} />}
      {tab === 'fair' && <FairTab m={m} />}
    </Modal>
  );
}

function PayTab({ m, lineBet }: { m: MachineMath; lineBet: number }) {
  const totalBet = lineBet * m.lines;
  const symbols = [...m.symbols].sort((a, b) => (b.pays[5] ?? 0) - (a.pays[5] ?? 0));
  return (
    <div>
      <p className="mb-3 text-xs text-white/55">
        Werte in virtuellen Credits beim aktuellen Einsatz ({fmt(totalBet)} = {m.lines} Linien × {fmt(lineBet)}). Gewinne zählen von links nach rechts auf aktiven
        Linien; pro Linie wird nur der höchste Gewinn gezahlt. Linien- und Scatter-Gewinne werden addiert.
      </p>
      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
        {symbols.map((s) => {
          const mult = s.kind === 'scatter' ? totalBet : lineBet;
          const entries = ([5, 4, 3, 2] as const).filter((n) => s.pays[n]);
          return (
            <div key={s.id} className="flex items-center gap-3 rounded-2xl bg-white/5 p-2.5">
              <img src={symbolUrl(s.id)} alt="" className="h-14 w-14 shrink-0" />
              <div className="min-w-0 flex-1">
                <div className="truncate text-sm font-bold">{s.name}</div>
                {entries.length ? (
                  <div className="mt-0.5 grid grid-cols-[auto_1fr] gap-x-2 text-xs">
                    {entries.map((n) => (
                      <div key={n} className="contents">
                        <span className="text-white/50">{n}×</span>
                        <span className="tabular gold-text font-bold">{fmt((s.pays[n] ?? 0) * mult)}</span>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="text-xs text-white/55">Ersetzt alle Symbole außer Scatter</div>
                )}
                {s.kind === 'wild' && entries.length > 0 && (
                  <div className="mt-0.5 text-[11px] text-white/50">
                    Ersetzt alle Symbole außer Scatter{m.wild.multiplier > 1 ? ` · Gewinne mit Wild ×${m.wild.multiplier}` : ''}
                    {m.wild.expandsOnReels.length ? ' · expandiert auf Walze 2–4' : ''}
                  </div>
                )}
                {s.kind === 'wild' && !entries.length && m.wild.expandsOnReels.length > 0 && (
                  <div className="text-[11px] text-white/50">Erscheint nur auf Walze 2–4 und füllt die ganze Walze</div>
                )}
                {s.kind === 'scatter' && <div className="mt-0.5 text-[11px] text-white/50">Zählt überall · Vielfache des Gesamteinsatzes</div>}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function LinesTab({ m }: { m: MachineMath }) {
  return (
    <div>
      <p className="mb-3 text-xs text-white/55">{m.lines} feste Gewinnlinien. Gewinne beginnen immer auf der ersten Walze links.</p>
      <div className="grid grid-cols-4 gap-2 sm:grid-cols-5">
        {linesFor(m.lines).map((rows, i) => (
          <div key={i} className="rounded-xl bg-white/5 p-1.5">
            <div className="mb-1 text-center text-[10px] font-bold text-white/60">Linie {i + 1}</div>
            <svg viewBox="0 0 50 30" className="w-full">
              {Array.from({ length: 15 }, (_, k) => (
                <rect key={k} x={(k % 5) * 10 + 1} y={Math.floor(k / 5) * 10 + 1} width="8" height="8" rx="1.5" fill="rgba(255,255,255,.08)" />
              ))}
              {rows.map((row, r) => (
                <rect key={r} x={r * 10 + 1} y={row * 10 + 1} width="8" height="8" rx="1.5" fill={LINE_COLORS[i % LINE_COLORS.length]} />
              ))}
              <polyline points={rows.map((row, r) => `${r * 10 + 5},${row * 10 + 5}`).join(' ')} fill="none" stroke={LINE_COLORS[i % LINE_COLORS.length]} strokeWidth="1" />
            </svg>
          </div>
        ))}
      </div>
    </div>
  );
}

function BonusTab({ m, theme, lineBet }: { m: MachineMath; theme: MachineTheme; lineBet: number }) {
  const f = m.scatter.feature;
  const report = getReport(m);
  const scatterName = m.symbols.find((s) => s.id === m.scatter.id)?.name.replace(' (Scatter)', '');
  const Row = ({ k, v }: { k: string; v: string }) => (
    <div className="flex justify-between gap-3 border-b border-white/5 py-1.5 text-sm">
      <span className="text-white/60">{k}</span>
      <span className="text-right font-semibold">{v}</span>
    </div>
  );
  return (
    <div className="space-y-4 text-sm leading-relaxed text-white/75">
      <div className="rounded-2xl bg-white/5 p-4">
        <h3 className="gold-text mb-1 text-base font-bold">{theme.bonusName}</h3>
        {m.randomBonus ? (
          <>
            <p>
              Nach jedem normalen Spin wird unabhängig mit fester Wahrscheinlichkeit von {oneIn(report.randomBonusProbability)} das Neon Grid gestartet. Im Grid
              liegen {m.randomBonus.prizes.length} Gewinnfelder und {m.randomBonus.endTiles} Kurzschluss-Felder verdeckt. Decke Felder auf, bis ein Kurzschluss
              erscheint – alle aufgedeckten Gewinne werden ausgezahlt.
            </p>
            <div className="mt-3">
              <Row k="Auslöse-Wahrscheinlichkeit" v={oneIn(report.randomBonusProbability)} />
              <Row k="Gewinnfelder (Credits)" v={m.randomBonus.prizes.map((p) => fmt(p * lineBet)).join(' · ')} />
              <Row k="Durchschnittlicher Bonusgewinn" v={`${fmt((report.randomBonusRtp / report.randomBonusProbability) * lineBet * m.lines)} Credits`} />
            </div>
            <p className="mt-3 text-xs text-white/50">Die Verteilung der Felder wird beim Start zufällig gemischt. Welches Feld du wählst, ändert den Erwartungswert nicht.</p>
          </>
        ) : f.kind === 'freeSpins' ? (
          <>
            <p>3 oder mehr {scatterName}-Symbole irgendwo auf den Walzen starten Freispiele. Alle Gewinne in den Freispielen werden mit ×{f.multiplier} multipliziert. Freispiele kosten keinen Einsatz und können nicht erneut ausgelöst werden.</p>
            <div className="mt-3">
              {Object.entries(f.spinsByCount).map(([k, n]) => <Row key={k} k={`${k} Scatter`} v={`${n} Freispiele`} />)}
              <Row k="Multiplikator" v={`×${f.multiplier}`} />
            </div>
          </>
        ) : f.kind === 'royal' ? (
          <>
            <p>
              3 oder mehr {scatterName}-Symbole öffnen den Thronsaal. Wähle eine von {f.multipliers.length} verdeckten Karten – sie bestimmt den Multiplikator für alle
              folgenden Freispiele.
            </p>
            <div className="mt-3">
              {Object.entries(f.spinsByCount).map(([k, n]) => <Row key={k} k={`${k} Scatter`} v={`${n} Freispiele`} />)}
              <Row k="Karten-Multiplikatoren" v={f.multipliers.map((x) => `×${x}`).join(' · ')} />
            </div>
          </>
        ) : f.kind === 'galaxy' ? (
          <>
            <p>
              3 oder mehr Galaxien starten den Galaxy-Bonus. In den Freispielen wird jeder Planet, der auf den Walzen landet, gesammelt. Am Ende zahlt jeder Planet{' '}
              {fmt(f.collectValue * lineBet)} Credits, und erreichte Sammel-Meilensteine zahlen zusätzlich.
            </p>
            <div className="mt-3">
              {Object.entries(f.spinsByCount).map(([k, n]) => <Row key={k} k={`${k} Galaxien`} v={`${n} Freispiele`} />)}
              <Row k="Wert pro Planet" v={`${fmt(f.collectValue * lineBet)} Credits`} />
              {f.milestones.map((ms) => <Row key={ms.at} k={`Meilenstein ${ms.at} Planeten`} v={`+${fmt(ms.award * lineBet)} Credits`} />)}
            </div>
          </>
        ) : (
          <>
            <p>
              3 oder mehr Schatztruhen öffnen die Schatzkarte. Grabe an so vielen Stellen, wie du Schaufeln hast. Danach wählst du eine von drei Truhen – ihr
              Multiplikator wird auf die Summe deiner Funde angewendet.
            </p>
            <div className="mt-3">
              {Object.entries(f.picksByCount).map(([k, n]) => <Row key={k} k={`${k} Truhen`} v={`${n} Schaufeln`} />)}
              <Row k="Verstecke auf der Karte (Credits)" v={f.pool.map((p) => (p ? fmt(p * lineBet) : 'leer')).join(' · ')} />
              <Row k="Truhen-Multiplikatoren" v={f.chests.map((x) => `×${x}`).join(' · ')} />
            </div>
          </>
        )}
        {!m.randomBonus && (
          <div className="mt-1">
            <Row k="Auslöse-Wahrscheinlichkeit pro Spin" v={oneIn(report.featureProbability)} />
            <Row k="Durchschnittlicher Bonusgewinn" v={`${fmt(report.featureAverage * lineBet * m.lines)} Credits`} />
          </div>
        )}
      </div>
    </div>
  );
}

function FairTab({ m }: { m: MachineMath }) {
  const r = getReport(m);
  const sim = (simStats as Record<string, { spins: number; hitFrequency: number; stdDev: number }>)[m.id];
  const vol = sim.stdDev > 2.2 ? 'Mittel–hoch' : sim.stdDev > 1.7 ? 'Mittel' : 'Niedrig–mittel';
  const names = Object.fromEntries(m.symbols.map((s) => [s.id, s.name]));
  const Row = ({ k, v, strong }: { k: string; v: string; strong?: boolean }) => (
    <div className="flex justify-between gap-3 border-b border-white/5 py-1.5 text-sm">
      <span className="text-white/60">{k}</span>
      <span className={`tabular text-right font-semibold ${strong ? 'gold-text text-base' : ''}`}>{v}</span>
    </div>
  );
  const counts = m.reels.map((strip) => {
    const c: Record<string, number> = {};
    strip.forEach((s) => (c[s] = (c[s] ?? 0) + 1));
    return c;
  });
  return (
    <div className="space-y-4">
      <div className="rounded-2xl bg-white/5 p-4">
        <h3 className="mb-2 text-sm font-bold">Theoretische Spielparameter</h3>
        <Row k="Auszahlungsquote (RTP) gesamt" v={pct(r.totalRtp)} strong />
        <Row k="… davon Liniengewinne" v={pct(r.lineRtp)} />
        <Row k="… davon Scatter-Gewinne" v={pct(r.scatterRtp)} />
        {r.featureRtp > 0 && <Row k="… davon Bonusspiel" v={pct(r.featureRtp)} />}
        {r.randomBonusRtp > 0 && <Row k="… davon Neon Grid" v={pct(r.randomBonusRtp)} />}
        <Row k="Bonus-Wahrscheinlichkeit" v={oneIn(r.featureProbability || r.randomBonusProbability)} />
        <Row k="Trefferquote (irgendein Gewinn)" v={`≈ ${pct(sim.hitFrequency, 1)}`} />
        <Row k="Volatilität" v={vol} />
        <p className="mt-3 text-xs leading-relaxed text-white/50">
          Der RTP wird exakt aus Walzenbändern und Gewinntabelle berechnet (alle Kombinationen, keine Schätzung). Die Trefferquote stammt aus einer Simulation mit{' '}
          {fmt(sim.spins)} Spins und enthält auch Gewinne, die kleiner als der Einsatz sind. RTP ist ein langfristiger Durchschnitt – einzelne Sitzungen können stark
          abweichen.
        </p>
      </div>
      <div className="rounded-2xl bg-white/5 p-4 text-xs leading-relaxed text-white/60">
        <h3 className="mb-1 text-sm font-bold text-white">Zufall & Fairness</h3>
        Jede Walze stoppt gleichverteilt auf einer Position ihres Walzenbandes. Der Zufall stammt aus dem kryptografischen Zufallsgenerator deines Geräts
        (crypto.getRandomValues) mit verzerrungsfreier Bereichsabbildung. Die Chancen sind fest und ändern sich niemals abhängig von vorherigen Gewinnen,
        Verlusten, Einsatz, Spielzeit oder Level. Es gibt keine künstlichen Beinahe-Gewinne: Die Walzen zeigen beim Drehen die echte Symbolfolge des Bandes.
      </div>
      <div className="rounded-2xl bg-white/5 p-4">
        <h3 className="mb-2 text-sm font-bold">Wahrscheinlichkeit pro Linie und Spin</h3>
        <div className="grid grid-cols-[1fr_auto_auto] gap-x-3 gap-y-1 text-xs">
          <span className="text-white/45">Kombination</span>
          <span className="text-right text-white/45">Chance</span>
          <span className="text-right text-white/45">RTP-Anteil</span>
          {r.symbolStats
            .filter((s) => s.probPerLine > 0)
            .sort((a, b) => b.rtp - a.rtp)
            .map((s) => (
              <div key={`${s.symbol}${s.count}`} className="contents">
                <span className="truncate">
                  {s.count}× {names[s.symbol]}
                </span>
                <span className="tabular text-right">{oneIn(s.probPerLine)}</span>
                <span className="tabular text-right">{pct(s.rtp)}</span>
              </div>
            ))}
        </div>
      </div>
      <div className="rounded-2xl bg-white/5 p-4">
        <h3 className="mb-2 text-sm font-bold">Walzenbänder (Anzahl Symbole)</h3>
        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead>
              <tr className="text-white/45">
                <th className="py-1 text-left font-normal">Symbol</th>
                {m.reels.map((_, i) => (
                  <th key={i} className="text-right font-normal">W{i + 1}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {m.symbols.map((s) => (
                <tr key={s.id} className="border-t border-white/5">
                  <td className="flex items-center gap-1.5 py-1">
                    <img src={symbolUrl(s.id)} className="h-5 w-5" alt="" /> {s.name}
                  </td>
                  {counts.map((c, i) => (
                    <td key={i} className="tabular text-right">{c[s.id] ?? 0}</td>
                  ))}
                </tr>
              ))}
              <tr className="border-t border-white/10 font-bold">
                <td className="py-1">Gesamt</td>
                {m.reels.map((s, i) => (
                  <td key={i} className="tabular text-right">{s.length}</td>
                ))}
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
