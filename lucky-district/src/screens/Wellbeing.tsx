import { AnimatePresence, motion } from 'framer-motion';
import { Coffee, Play } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useGame } from '../state/store';
import { useUi } from '../state/ui';
import { Modal } from '../ui/Modal';
import { Button } from '../ui/Button';
import { fmt, fmtDuration } from '../lib/format';

/**
 * Responsible-play helpers: a play-time reminder at a user-chosen interval
 * and a voluntary pause screen. Neither ever nudges the player to keep going.
 */
export function Wellbeing() {
  const reminderMin = useGame((s) => s.settings.reminderMin);
  const { sessionStart, sessionSpins, sessionNet, paused, setPaused } = useUi();
  const [reminder, setReminder] = useState(false);
  const [now, setNow] = useState(Date.now());

  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);

  // Fire a reminder every `reminderMin` minutes of session time.
  const [nextAt, setNextAt] = useState(() => sessionStart + reminderMin * 60000);
  useEffect(() => setNextAt(Date.now() + reminderMin * 60000), [reminderMin]);
  useEffect(() => {
    if (reminderMin > 0 && !paused && !reminder && now >= nextAt) {
      setReminder(true);
    }
  }, [now, nextAt, reminderMin, paused, reminder]);

  const closeReminder = () => {
    setReminder(false);
    setNextAt(Date.now() + reminderMin * 60000);
  };

  return (
    <>
      <Modal open={reminder} title="Kurzer Check-in" modal>
        <p className="text-sm leading-relaxed text-white/75">
          Du spielst seit <b className="text-white">{fmtDuration(now - sessionStart)}</b>. In dieser Sitzung: <b className="text-white">{fmt(sessionSpins)}</b> Runden,
          Ergebnis <b className={sessionNet >= 0 ? 'text-emerald-300' : 'text-rose-300'}>{sessionNet >= 0 ? '+' : ''}{fmt(sessionNet)}</b> virtuelle Credits.
        </p>
        <p className="mt-2 text-xs text-white/50">Die Erinnerung lässt sich in den Optionen anpassen oder abschalten.</p>
        <div className="mt-5 grid grid-cols-2 gap-3">
          <Button onClick={() => { closeReminder(); setPaused(true); }}>
            <span className="inline-flex items-center gap-2"><Coffee size={16} /> Pause</span>
          </Button>
          <Button variant="gold" onClick={closeReminder}>Weiterspielen</Button>
        </div>
      </Modal>
      <AnimatePresence>{paused && <PauseScreen onResume={() => setPaused(false)} />}</AnimatePresence>
    </>
  );
}

function PauseScreen({ onResume }: { onResume: () => void }) {
  const takeBreak = useGame((s) => s.takeBreak);
  const [start] = useState(Date.now());
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    takeBreak();
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, [takeBreak]);
  const secs = Math.floor((now - start) / 1000);
  return (
    <motion.div className="fixed inset-0 z-[70] flex flex-col items-center justify-center gap-8 bg-[#04060c]/95 p-6 text-center" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
      <div className="relative grid h-56 w-56 place-items-center">
        <motion.div
          className="absolute inset-0 rounded-full"
          style={{ background: 'radial-gradient(circle, rgba(94,200,255,.35), rgba(94,200,255,0) 70%)' }}
          animate={{ scale: [0.75, 1.1, 0.75] }}
          transition={{ duration: 10, repeat: Infinity, ease: 'easeInOut' }}
        />
        <motion.div
          className="h-28 w-28 rounded-full border border-sky-200/40"
          animate={{ scale: [0.8, 1.25, 0.8] }}
          transition={{ duration: 10, repeat: Infinity, ease: 'easeInOut' }}
        />
        <BreathLabel />
      </div>
      <div>
        <h2 className="font-display text-3xl font-bold text-sky-100">Pause</h2>
        <p className="mx-auto mt-2 max-w-xs text-sm text-white/60">Atme ruhig mit dem Kreis. Dein Spielstand ist gesichert – nimm dir so viel Zeit, wie du möchtest.</p>
        <p className="tabular mt-3 text-xs text-white/40">
          {Math.floor(secs / 60)}:{String(secs % 60).padStart(2, '0')}
        </p>
      </div>
      <Button onClick={onResume}>
        <span className="inline-flex items-center gap-2"><Play size={16} /> Fortsetzen</span>
      </Button>
    </motion.div>
  );
}

function BreathLabel() {
  const [inhale, setInhale] = useState(true);
  useEffect(() => {
    const id = setInterval(() => setInhale((v) => !v), 5000);
    return () => clearInterval(id);
  }, []);
  return <span className="relative text-sm tracking-[0.3em] text-sky-100/80 uppercase">{inhale ? 'Einatmen' : 'Ausatmen'}</span>;
}
