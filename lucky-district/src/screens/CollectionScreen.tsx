import { motion } from 'framer-motion';
import { Check, Lock, Pencil } from 'lucide-react';
import { useState } from 'react';
import { useGame, TOTAL_SYMBOLS } from '../state/store';
import { AVATARS, BACKGROUNDS, SKINS, TITLES, levelInfo } from '../state/progression';
import { MACHINE_ORDER, THEMES } from '../machines/themes';
import { MACHINE_MATH } from '../machines/math';
import { symbolUrl } from '../art/symbols';
import { Avatar } from '../ui/Avatar';
import { ScreenHeader } from '../ui/ScreenHeader';
import { sound } from '../audio/sound';

type Tab = 'symbols' | 'avatars' | 'titles' | 'skins' | 'backgrounds';

export function CollectionScreen() {
  const s = useGame();
  const level = levelInfo(s.xp).level;
  const [tab, setTab] = useState<Tab>('symbols');
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState(s.profile.name);
  const found = Object.keys(s.discovered).length;
  const tabs: [Tab, string][] = [['symbols', 'Symbole'], ['avatars', 'Avatare'], ['titles', 'Titel'], ['skins', 'Skins'], ['backgrounds', 'Hintergründe']];

  return (
    <div className="scroll-y no-scrollbar h-full">
      <div className="pt-safe mx-auto max-w-xl px-4 pb-8">
        <ScreenHeader title="Sammlung" subtitle="Alles wird ausschließlich durch Spielfortschritt freigeschaltet." />

        {/* profile */}
        <div className="glass mb-4 flex items-center gap-3 rounded-3xl p-4">
          <Avatar id={s.profile.avatar} size={64} />
          <div className="min-w-0 flex-1">
            {editing ? (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  s.setName(name);
                  setEditing(false);
                }}
                className="flex gap-2"
              >
                <input
                  autoFocus
                  value={name}
                  maxLength={16}
                  onChange={(e) => setName(e.target.value)}
                  onBlur={() => {
                    s.setName(name);
                    setEditing(false);
                  }}
                  className="w-full rounded-xl border border-white/15 bg-black/40 px-3 py-1.5 text-base font-bold outline-none focus:border-amber-300"
                  aria-label="Spielername"
                />
              </form>
            ) : (
              <button onClick={() => setEditing(true)} className="flex items-center gap-2 text-lg font-bold">
                {s.profile.name} <Pencil size={14} className="text-white/40" />
              </button>
            )}
            <div className="text-xs text-white/55">{TITLES.find((t) => t.id === s.profile.title)?.name} · Level {level}</div>
            <div className="mt-1 text-[11px] text-white/40">
              {found} / {TOTAL_SYMBOLS} Symbole entdeckt
            </div>
          </div>
        </div>

        <div className="no-scrollbar -mx-4 mb-4 flex gap-1.5 overflow-x-auto px-4">
          {tabs.map(([k, l]) => (
            <button
              key={k}
              onClick={() => {
                sound.click();
                setTab(k);
              }}
              className={`shrink-0 rounded-full px-4 py-2 text-xs font-bold ${tab === k ? 'btn-gold' : 'btn-glass text-white/70'}`}
            >
              {l}
            </button>
          ))}
        </div>

        {tab === 'symbols' && (
          <div className="space-y-4">
            <p className="text-[11px] text-white/45">Ein Symbol wird entdeckt, sobald du damit einen Gewinn erzielst. Sterne zeigen die längste Kombination (3–5).</p>
            {MACHINE_ORDER.map((m) => (
              <div key={m} className="glass rounded-3xl p-3">
                <div className="mb-2 text-sm font-bold" style={{ color: THEMES[m].accent }}>{THEMES[m].name}</div>
                <div className="grid grid-cols-4 gap-2 sm:grid-cols-7">
                  {MACHINE_MATH[m].symbols.map((sym) => {
                    const best = s.discovered[sym.id] ?? 0;
                    return (
                      <div key={sym.id} className="flex flex-col items-center rounded-2xl bg-black/30 p-1.5 text-center" title={sym.name}>
                        <img src={symbolUrl(sym.id)} alt={sym.name} className="h-12 w-12" style={best ? undefined : { filter: 'grayscale(1) brightness(.25)' }} />
                        <div className="mt-0.5 line-clamp-1 text-[9px] text-white/60">{best ? sym.name.replace(/ \(.*\)/, '') : '???'}</div>
                        <div className="text-[9px] tracking-tighter text-amber-300">{best ? '★'.repeat(Math.max(1, best - 2)) : ''}</div>
                      </div>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        )}

        {tab === 'avatars' && (
          <div className="grid grid-cols-3 gap-3 sm:grid-cols-4">
            {AVATARS.map((a) => {
              const ok = level >= a.level;
              const on = s.profile.avatar === a.id;
              return (
                <Item key={a.id} ok={ok} on={on} level={a.level} onClick={() => s.equip('avatar', a.id)} label={a.name}>
                  <Avatar id={a.id} size={60} ring={on} />
                </Item>
              );
            })}
          </div>
        )}

        {tab === 'titles' && (
          <div className="space-y-2">
            {TITLES.map((t) => {
              const ok = level >= t.level;
              const on = s.profile.title === t.id;
              return (
                <button
                  key={t.id}
                  disabled={!ok}
                  onClick={() => {
                    sound.click();
                    s.equip('title', t.id);
                  }}
                  className={`glass flex w-full items-center justify-between rounded-2xl px-4 py-3 text-left ${on ? 'ring-1 ring-amber-300' : ''} ${ok ? '' : 'opacity-45'}`}
                >
                  <span className={`font-semibold ${on ? 'gold-text' : ''}`}>{t.name}</span>
                  <span className="text-xs text-white/50">{ok ? on ? <Check size={16} className="text-amber-300" /> : 'Auswählen' : `Level ${t.level}`}</span>
                </button>
              );
            })}
          </div>
        )}

        {tab === 'skins' && (
          <div className="space-y-4">
            {MACHINE_ORDER.map((m) => (
              <div key={m}>
                <div className="mb-2 text-sm font-bold" style={{ color: THEMES[m].accent }}>{THEMES[m].name}</div>
                <div className="grid grid-cols-3 gap-3">
                  {SKINS.filter((sk) => sk.machine === m).map((sk) => {
                    const ok = level >= sk.level;
                    const on = s.profile.skins[m] === sk.id;
                    return (
                      <Item key={sk.id} ok={ok} on={on} level={sk.level} onClick={() => s.equipSkin(m, sk.id)} label={sk.name}>
                        <div className="h-14 w-full rounded-xl p-[4px]" style={{ background: sk.frame }}>
                          <div className="h-full w-full rounded-lg" style={{ background: THEMES[m].reelBg }} />
                        </div>
                      </Item>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        )}

        {tab === 'backgrounds' && (
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            {BACKGROUNDS.map((b) => {
              const ok = level >= b.level;
              const on = s.profile.background === b.id;
              return (
                <Item key={b.id} ok={ok} on={on} level={b.level} onClick={() => s.equip('background', b.id)} label={b.name}>
                  <div className="h-20 w-full rounded-xl border border-white/10" style={{ background: b.css }} />
                </Item>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}

function Item({ ok, on, level, onClick, label, children }: { ok: boolean; on: boolean; level: number; onClick: () => void; label: string; children: React.ReactNode }) {
  return (
    <motion.button
      whileTap={ok ? { scale: 0.95 } : undefined}
      disabled={!ok}
      onClick={() => {
        sound.click();
        onClick();
      }}
      className={`glass relative flex flex-col items-center gap-1.5 rounded-2xl p-2.5 ${on ? 'ring-2 ring-amber-300' : ''}`}
      aria-label={ok ? `${label} auswählen` : `${label} – ab Level ${level}`}
    >
      <div className={ok ? '' : 'opacity-30 grayscale'}>{children}</div>
      <span className={`text-[11px] font-semibold ${on ? 'gold-text' : 'text-white/70'}`}>{label}</span>
      {!ok && (
        <span className="absolute top-2 right-2 flex items-center gap-0.5 rounded-full bg-black/70 px-1.5 py-0.5 text-[9px] font-bold text-white/80">
          <Lock size={9} /> {level}
        </span>
      )}
      {on && <Check size={14} className="absolute top-2 right-2 text-amber-300" />}
    </motion.button>
  );
}
