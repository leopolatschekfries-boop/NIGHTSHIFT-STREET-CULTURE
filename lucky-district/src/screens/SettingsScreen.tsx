import { useState } from 'react';
import { BookOpen, Coffee, RotateCcw, Trash2, ShieldCheck } from 'lucide-react';
import { useGame } from '../state/store';
import { useUi } from '../state/ui';
import { ScreenHeader } from '../ui/ScreenHeader';
import { Button } from '../ui/Button';
import { ConfirmDialog } from '../ui/Modal';
import { fmt } from '../lib/format';
import { START_CREDITS } from '../state/progression';
import { sound } from '../audio/sound';

export function SettingsScreen() {
  const s = useGame();
  const { setPaused, setTutorial } = useUi();
  const set = s.updateSettings;
  const [confirm, setConfirm] = useState<null | 'credits' | 'all' | 'all2'>(null);
  const st = s.settings;
  return (
    <div className="scroll-y no-scrollbar h-full">
      <div className="pt-safe mx-auto max-w-xl px-4 pb-8">
        <ScreenHeader title="Optionen" />

        <Group title="Sound">
          <Toggle label="Hintergrundmusik" value={st.music} onChange={(v) => set({ music: v })} />
          <Toggle label="Soundeffekte" value={st.sfx} onChange={(v) => set({ sfx: v })} />
          <Slider label="Gesamtlautstärke" value={st.masterVolume} onChange={(v) => set({ masterVolume: v })} />
          <Slider label="Musik" value={st.musicVolume} onChange={(v) => set({ musicVolume: v })} disabled={!st.music} />
          <Slider label="Effekte" value={st.sfxVolume} onChange={(v) => set({ sfxVolume: v })} disabled={!st.sfx} onCommit={() => sound.win(2)} />
        </Group>

        <Group title="Bewusst spielen">
          <div className="py-2">
            <div className="mb-2 text-sm">Spielzeit-Erinnerung</div>
            <div className="grid grid-cols-4 gap-2">
              {[0, 15, 30, 60].map((m) => (
                <button
                  key={m}
                  onClick={() => {
                    sound.click();
                    set({ reminderMin: m });
                  }}
                  className={`rounded-xl py-2 text-xs font-bold ${st.reminderMin === m ? 'btn-gold' : 'btn-glass text-white/70'}`}
                >
                  {m ? `${m} Min` : 'Aus'}
                </button>
              ))}
            </div>
          </div>
          <Button className="mt-2 w-full" onClick={() => setPaused(true)}>
            <span className="inline-flex items-center gap-2"><Coffee size={16} /> Jetzt eine Pause einlegen</span>
          </Button>
        </Group>

        <Group title="Darstellung">
          <Toggle label="Reduzierte Animationen" hint="Kürzere Walzen-Animation, keine Partikel" value={st.reducedMotion} onChange={(v) => set({ reducedMotion: v })} />
          <Button className="mt-2 w-full" onClick={() => setTutorial(true)}>
            <span className="inline-flex items-center gap-2"><BookOpen size={16} /> Einführung erneut ansehen</span>
          </Button>
        </Group>

        <Group title="Virtuelle Credits">
          <p className="mb-3 text-xs leading-relaxed text-white/55">
            Aktueller Stand: <b className="text-white">{fmt(s.credits)}</b> virtuelle Credits. Der Trainings-Reset setzt deine Credits auf {fmt(START_CREDITS)} zurück.
            Level, Sammlung und Statistik bleiben erhalten. Credits können nicht gekauft, ausgezahlt oder übertragen werden.
          </p>
          <Button className="w-full" onClick={() => setConfirm('credits')} disabled={!!s.pending}>
            <span className="inline-flex items-center gap-2"><RotateCcw size={16} /> Trainings-Reset der Credits</span>
          </Button>
          {s.pending && <p className="mt-2 text-[11px] text-white/45">Beende zuerst das offene Bonusspiel.</p>}
        </Group>

        <Group title="Daten">
          <p className="mb-3 text-xs leading-relaxed text-white/55">
            Dein Spielstand wird ausschließlich lokal auf diesem Gerät gespeichert. Es gibt kein Konto, keinen Server und keine Datenübertragung.
          </p>
          <Button variant="danger" className="w-full" onClick={() => setConfirm('all')}>
            <span className="inline-flex items-center gap-2"><Trash2 size={16} /> Gesamten Spielstand löschen</span>
          </Button>
        </Group>

        <div className="glass mt-4 flex gap-3 rounded-3xl p-4 text-xs leading-relaxed text-white/55">
          <ShieldCheck size={28} className="shrink-0 text-amber-300" />
          <div>
            <b className="text-white/80">LUCKY DISTRICT</b> ist eine reine Spielsimulation zu Unterhaltungszwecken. Es gibt kein Echtgeld, keine Einzahlungen, keine
            Auszahlungen, keine Käufe und keine Werbung. Erfolge in diesem Spiel bedeuten keine Gewinnchancen beim echten Glücksspiel. Hilfe bei Glücksspielproblemen
            bietet z. B. die BZgA unter check-dein-spiel.de.
          </div>
        </div>
        <p className="mt-3 text-center text-[10px] text-white/30">Version 1.0.0</p>
      </div>

      <ConfirmDialog
        open={confirm === 'credits'}
        title="Trainings-Reset"
        text={`Deine virtuellen Credits werden auf ${fmt(START_CREDITS)} gesetzt. Level, Sammlung und Statistiken bleiben erhalten.`}
        confirmLabel="Zurücksetzen"
        onCancel={() => setConfirm(null)}
        onConfirm={() => {
          s.trainingReset();
          setConfirm(null);
        }}
      />
      <ConfirmDialog
        open={confirm === 'all'}
        title="Spielstand löschen?"
        text="Level, XP, Sammlung, Auszeichnungen, Statistiken und Credits werden unwiderruflich gelöscht."
        confirmLabel="Weiter"
        danger
        onCancel={() => setConfirm(null)}
        onConfirm={() => setConfirm('all2')}
      />
      <ConfirmDialog
        open={confirm === 'all2'}
        title="Wirklich alles löschen?"
        text="Dieser Schritt kann nicht rückgängig gemacht werden."
        confirmLabel="Endgültig löschen"
        danger
        onCancel={() => setConfirm(null)}
        onConfirm={() => {
          s.fullReset();
          setConfirm(null);
        }}
      />
    </div>
  );
}

function Group({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="glass mb-4 rounded-3xl p-4">
      <h2 className="mb-2 text-[11px] font-bold tracking-[0.25em] text-amber-200/70 uppercase">{title}</h2>
      {children}
    </section>
  );
}

function Toggle({ label, hint, value, onChange }: { label: string; hint?: string; value: boolean; onChange: (v: boolean) => void }) {
  return (
    <button
      role="switch"
      aria-checked={value}
      onClick={() => {
        sound.click();
        onChange(!value);
      }}
      className="flex w-full items-center justify-between gap-3 py-2.5 text-left"
    >
      <span>
        <span className="block text-sm">{label}</span>
        {hint && <span className="block text-[11px] text-white/45">{hint}</span>}
      </span>
      <span className={`relative h-7 w-12 shrink-0 rounded-full transition-colors ${value ? 'bg-gradient-to-r from-amber-500 to-amber-300' : 'bg-white/15'}`}>
        <span className={`absolute top-1 h-5 w-5 rounded-full bg-white shadow transition-all ${value ? 'left-6' : 'left-1'}`} />
      </span>
    </button>
  );
}

function Slider({ label, value, onChange, disabled, onCommit }: { label: string; value: number; onChange: (v: number) => void; disabled?: boolean; onCommit?: () => void }) {
  return (
    <label className={`block py-2 ${disabled ? 'opacity-40' : ''}`}>
      <div className="mb-1.5 flex justify-between text-sm">
        <span>{label}</span>
        <span className="tabular text-white/50">{Math.round(value * 100)} %</span>
      </div>
      <input
        type="range"
        min={0}
        max={1}
        step={0.05}
        value={value}
        disabled={disabled}
        onChange={(e) => onChange(Number(e.target.value))}
        onPointerUp={onCommit}
        className="ld-range w-full"
        style={{ ['--val' as string]: `${value * 100}%` }}
        aria-label={label}
      />
    </label>
  );
}
