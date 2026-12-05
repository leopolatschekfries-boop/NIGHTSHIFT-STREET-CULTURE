import { AnimatePresence, motion } from 'framer-motion';
import { useEffect, useState } from 'react';
import { useGame } from './state/store';
import { useUi } from './state/ui';
import { sound } from './audio/sound';
import { LoadingScreen } from './screens/LoadingScreen';
import { Onboarding } from './screens/Onboarding';
import { Lobby } from './screens/Lobby';
import { MachineScreen } from './screens/MachineScreen';
import { ChallengesScreen } from './screens/ChallengesScreen';
import { CollectionScreen } from './screens/CollectionScreen';
import { StatsScreen } from './screens/StatsScreen';
import { SettingsScreen } from './screens/SettingsScreen';
import { BottomNav } from './ui/BottomNav';
import { Toasts } from './ui/Toasts';
import { Wellbeing } from './screens/Wellbeing';
import { BACKGROUNDS } from './state/progression';

export function App() {
  const [loaded, setLoaded] = useState(false);
  const onboarded = useGame((s) => s.onboarded);
  const settings = useGame((s) => s.settings);
  const bg = useGame((s) => s.profile.background);
  const screen = useUi((s) => s.screen);
  const tutorialOpen = useUi((s) => s.tutorialOpen);
  const paused = useUi((s) => s.paused);

  // keep the sound engine in sync with the settings
  useEffect(() => {
    sound.setVolumes({ master: settings.masterVolume, music: settings.musicVolume, sfx: settings.sfxVolume, musicOn: settings.music, sfxOn: settings.sfx });
  }, [settings]);

  // music follows the current screen
  useEffect(() => {
    if (!loaded) return;
    sound.playMusic(paused ? null : screen.name === 'machine' ? screen.id : 'menu');
  }, [screen, loaded, paused]);

  // browsers only allow audio after a user gesture
  useEffect(() => {
    const unlock = () => sound.unlock();
    window.addEventListener('pointerdown', unlock);
    window.addEventListener('keydown', unlock);
    return () => {
      window.removeEventListener('pointerdown', unlock);
      window.removeEventListener('keydown', unlock);
    };
  }, []);

  // play-time statistics (only while the page is visible)
  useEffect(() => {
    let last = Date.now();
    const id = setInterval(() => {
      const now = Date.now();
      if (!document.hidden) useGame.getState().addPlayTime(Math.min(now - last, 10_000));
      last = now;
    }, 5000);
    return () => clearInterval(id);
  }, []);

  const reduced = settings.reducedMotion;
  const bgCss = BACKGROUNDS.find((b) => b.id === bg)?.css ?? BACKGROUNDS[0].css;
  const inMenu = screen.name !== 'machine';

  return (
    <div className={`relative h-full w-full overflow-hidden ${reduced ? 'reduced-motion' : ''}`} style={{ background: bgCss }}>
      <div className="sparkle-field pointer-events-none absolute inset-0 opacity-50" />
      <AnimatePresence mode="wait">
        {!loaded ? (
          <LoadingScreen key="loading" onDone={() => setLoaded(true)} />
        ) : (
          <motion.div key="app" className="absolute inset-0 flex flex-col" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.5 }}>
            <div className="relative min-h-0 flex-1">
              <AnimatePresence mode="wait" initial={false}>
                <motion.div
                  key={screen.name === 'machine' ? `m-${screen.id}` : screen.name}
                  className="absolute inset-0"
                  initial={{ opacity: 0, y: screen.name === 'machine' ? 0 : 10, scale: screen.name === 'machine' ? 1.03 : 1 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.985 }}
                  transition={{ duration: 0.28, ease: 'easeOut' }}
                >
                  {screen.name === 'lobby' && <Lobby />}
                  {screen.name === 'machine' && <MachineScreen id={screen.id} />}
                  {screen.name === 'challenges' && <ChallengesScreen />}
                  {screen.name === 'collection' && <CollectionScreen />}
                  {screen.name === 'stats' && <StatsScreen />}
                  {screen.name === 'settings' && <SettingsScreen />}
                </motion.div>
              </AnimatePresence>
            </div>
            {inMenu && <BottomNav />}
            {(!onboarded || tutorialOpen) && <Onboarding />}
            <Wellbeing />
            <Toasts />
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
