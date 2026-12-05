import { AnimatePresence, motion } from 'framer-motion';
import { useState } from 'react';
import { ShieldCheck, Sparkles, Trophy, HeartPulse } from 'lucide-react';
import { useGame } from '../state/store';
import { useUi } from '../state/ui';
import { Button } from '../ui/Button';
import { Logo } from '../ui/Logo';
import { symbolUrl } from '../art/symbols';

const SLIDES = [
  {
    icon: Sparkles,
    title: 'Willkommen im District',
    body: (
      <>
        Du startest mit <b className="gold-text">10.000 virtuellen Credits</b>. Credits sind reines Spielgeld: Es gibt
        keine Käufe, keine Auszahlungen und keine Möglichkeit, Credits zu übertragen.
      </>
    ),
    art: ['seven', 'diamond', 'cherry'],
  },
  {
    icon: Sparkles,
    title: 'So wird gespielt',
    body: (
      <>
        Wähle deinen Einsatz und tippe auf <b>SPIN</b>. Gleiche Symbole auf einer Gewinnlinie zählen von links nach rechts.
        Wilds ersetzen Symbole, Scatter zählen überall und starten Bonusspiele.
      </>
    ),
    art: ['n7', 'nwild', 'jackpot'],
  },
  {
    icon: ShieldCheck,
    title: 'Transparent & fair',
    body: (
      <>
        Jeder Automat zeigt seine exakte Auszahlungsquote (RTP), Bonus-Wahrscheinlichkeiten und Walzenbänder. Jeder Spin ist
        unabhängig – die Chancen ändern sich nie abhängig von früheren Gewinnen oder Verlusten.
      </>
    ),
    art: ['chest', 'compass', 'tdiamond'],
  },
  {
    icon: Trophy,
    title: 'Fortschritt & Sammlung',
    body: (
      <>
        Jede Runde bringt XP – unabhängig vom Einsatz. Steige bis Level 100 auf, schalte neue Automaten, Avatare, Titel,
        Skins und Hintergründe frei und entdecke alle Symbole.
      </>
    ),
    art: ['crown', 'king', 'r7'],
  },
  {
    icon: HeartPulse,
    title: 'Spiel bewusst',
    body: (
      <>
        Auf Wunsch erinnert dich das Spiel an deine Spielzeit, und du kannst jederzeit eine Pause einlegen. Herausforderungen
        sind freiwillig – es gibt keine Login-Pflicht und keine Strafen.
      </>
    ),
    art: ['planet', 'astronaut', 'galaxy'],
  },
];

export function Onboarding() {
  const [i, setI] = useState(0);
  const complete = useGame((s) => s.completeOnboarding);
  const setTutorial = useUi((s) => s.setTutorial);
  const slide = SLIDES[i];
  const last = i === SLIDES.length - 1;
  const finish = () => {
    complete();
    setTutorial(false);
  };
  return (
    <motion.div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4" initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
      <div className="glass-solid relative w-full max-w-md overflow-hidden rounded-3xl p-6 pt-8">
        {i === 0 && <div className="mb-4"><Logo size="sm" animate={false} /></div>}
        <AnimatePresence mode="wait">
          <motion.div key={i} initial={{ opacity: 0, x: 30 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -30 }} transition={{ duration: 0.25 }}>
            <div className="mb-5 flex justify-center gap-2">
              {slide.art.map((s, k) => (
                <motion.img
                  key={s}
                  src={symbolUrl(s)}
                  alt=""
                  className="h-20 w-20 rounded-2xl bg-black/30 p-1.5"
                  initial={{ y: 20, opacity: 0, rotate: (k - 1) * 8 }}
                  animate={{ y: k === 1 ? -6 : 0, opacity: 1, rotate: (k - 1) * 6 }}
                  transition={{ delay: 0.05 * k, type: 'spring', stiffness: 260, damping: 18 }}
                />
              ))}
            </div>
            <h2 className="font-display gold-text text-center text-2xl font-bold">{slide.title}</h2>
            <p className="mt-3 text-center text-sm leading-relaxed text-white/75">{slide.body}</p>
          </motion.div>
        </AnimatePresence>
        <div className="mt-6 flex justify-center gap-1.5">
          {SLIDES.map((_, k) => (
            <span key={k} className={`h-1.5 rounded-full transition-all ${k === i ? 'w-6 bg-gold-400' : 'w-1.5 bg-white/25'}`} />
          ))}
        </div>
        <div className="mt-6 grid grid-cols-2 gap-3">
          <Button onClick={() => (i === 0 ? finish() : setI(i - 1))}>{i === 0 ? 'Überspringen' : 'Zurück'}</Button>
          <Button variant="gold" onClick={() => (last ? finish() : setI(i + 1))}>
            {last ? 'Los geht’s' : 'Weiter'}
          </Button>
        </div>
      </div>
    </motion.div>
  );
}
