import { useState } from 'react';
import { motion } from 'framer-motion';
import { Table2, BarChart3 } from 'lucide-react';
import { useGame } from '../state/store';
import { MACHINE_ORDER, THEMES } from '../machines/themes';
import { MACHINE_MATH } from '../machines/math';
import { getReport } from '../engine/math';
import { levelInfo } from '../state/progression';
import { fmt, fmtDuration, pct } from '../lib/format';
import { BarChart, LineChart } from '../ui/charts';
import { ScreenHeader } from '../ui/ScreenHeader';

export function StatsScreen() {
  const { stats, xp } = useGame();
  const [table, setTable] = useState(false);
  const li = levelInfo(xp);
  const fav = [...MACHINE_ORDER].sort((a, b) => stats.perMachine[b].spins - stats.perMachine[a].spins)[0];
  const favName = stats.perMachine[fav].spins > 0 ? THEMES[fav].name : '–';
  const net = stats.won - stats.wagered;
  const tiles: [string, string, string?][] = [
    ['Spins gesamt', fmt(stats.spins)],
    ['Spielzeit', fmtDuration(stats.playTimeMs)],
    ['Level', `${li.level}`, `${fmt(xp)} XP gesamt`],
    ['Bonusspiele', fmt(stats.bonuses)],
    ['Gewinnrunden', fmt(stats.wins)],
    ['Runden ohne Gewinn', fmt(stats.losses)],
    ['Größter Einzelgewinn', fmt(stats.biggestWin), stats.biggestWinMachine ? THEMES[stats.biggestWinMachine].name : undefined],
    ['Lieblingsautomat', favName],
    ['Gesamteinsatz', fmt(stats.wagered)],
    ['Gesamtgewinn', fmt(stats.won)],
    ['Netto-Ergebnis', `${net > 0 ? '+' : net < 0 ? '−' : ''}${fmt(Math.abs(net))}`],
    ['Deine Quote', stats.wagered ? pct(stats.won / stats.wagered, 1) : '–', 'Gewinn ÷ Einsatz'],
  ];
  return (
    <div className="scroll-y no-scrollbar h-full">
      <div className="pt-safe mx-auto max-w-xl px-4 pb-8">
        <ScreenHeader title="Statistik" subtitle="Alle Werte in virtuellen Credits" />
        <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
          {tiles.map(([k, v, sub], i) => (
            <motion.div key={k} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.02 }} className="glass rounded-2xl p-3">
              <div className="text-[10px] font-semibold tracking-wider text-white/45 uppercase">{k}</div>
              <div className="tabular mt-0.5 truncate text-lg font-bold text-white">{v}</div>
              {sub && <div className="truncate text-[10px] text-white/40">{sub}</div>}
            </motion.div>
          ))}
        </div>

        <section className="glass mt-4 rounded-3xl p-4">
          <h3 className="text-sm font-bold">Credit-Verlauf</h3>
          <p className="mb-2 text-[11px] text-white/45">Stand nach jeder Runde (letzte {stats.history.length} Werte, inkl. Trainings-Resets)</p>
          <LineChart values={stats.history} label="Credit-Verlauf über die letzten Runden" />
        </section>

        <section className="glass mt-4 rounded-3xl p-4">
          <div className="mb-3 flex items-center justify-between">
            <h3 className="text-sm font-bold">Automaten im Vergleich</h3>
            <button onClick={() => setTable((t) => !t)} className="btn-glass flex items-center gap-1.5 rounded-full px-3 py-1 text-[11px]">
              {table ? <BarChart3 size={13} /> : <Table2 size={13} />} {table ? 'Diagramm' : 'Tabelle'}
            </button>
          </div>
          {table ? (
            <div className="overflow-x-auto">
              <table className="w-full text-xs">
                <thead>
                  <tr className="text-white/45">
                    <th className="py-1 text-left font-normal">Automat</th>
                    <th className="text-right font-normal">Spins</th>
                    <th className="text-right font-normal">Einsatz</th>
                    <th className="text-right font-normal">Gewinn</th>
                    <th className="text-right font-normal">Quote</th>
                    <th className="text-right font-normal">RTP</th>
                  </tr>
                </thead>
                <tbody>
                  {MACHINE_ORDER.map((m) => {
                    const s = stats.perMachine[m];
                    return (
                      <tr key={m} className="border-t border-white/5">
                        <td className="py-1.5">{THEMES[m].name}</td>
                        <td className="tabular text-right">{fmt(s.spins)}</td>
                        <td className="tabular text-right">{fmt(s.wagered)}</td>
                        <td className="tabular text-right">{fmt(s.won)}</td>
                        <td className="tabular text-right">{s.wagered ? pct(s.won / s.wagered, 1) : '–'}</td>
                        <td className="tabular text-right text-white/60">{pct(getReport(MACHINE_MATH[m]).totalRtp, 1)}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          ) : (
            <>
              <div className="mb-1 text-[11px] font-semibold text-white/55">Gespielte Spins</div>
              <BarChart label="Spins pro Automat" data={MACHINE_ORDER.map((m) => ({ label: THEMES[m].name, value: stats.perMachine[m].spins }))} />
              <div className="mt-4 mb-1 text-[11px] font-semibold text-white/55">Netto-Ergebnis (Gewinn − Einsatz)</div>
              <BarChart diverging label="Netto-Ergebnis pro Automat" data={MACHINE_ORDER.map((m) => ({ label: THEMES[m].name, value: stats.perMachine[m].won - stats.perMachine[m].wagered }))} />
              <div className="mt-4 mb-1 text-[11px] font-semibold text-white/55">Bonusspiele</div>
              <BarChart label="Bonusspiele pro Automat" data={MACHINE_ORDER.map((m) => ({ label: THEMES[m].name, value: stats.perMachine[m].bonuses }))} />
            </>
          )}
        </section>

        <p className="mt-4 px-2 text-center text-[11px] leading-relaxed text-white/40">
          Deine tatsächliche Quote schwankt zufällig um den theoretischen RTP. Je mehr Runden, desto näher liegt sie in der Regel daran – vergangene Ergebnisse
          beeinflussen künftige Spins nicht. Trainings-Resets: {fmt(stats.resets)}.
        </p>
      </div>
    </div>
  );
}
