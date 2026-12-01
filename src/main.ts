import './styles/main.css';
import { formatDuration } from './core/time';
import { SaveSystem } from './systems/SaveSystem';
import { createNewSave } from './systems/SaveFactory';
import { GameStore } from './systems/GameStore';
import { refreshMarket } from './systems/MarketSystem';
import { AudioSystem } from './systems/AudioSystem';
import { App } from './ui/App';
import { RaceController } from './ui/RaceController';
import { HomeScreen } from './ui/screens/HomeScreen';
import { CityScreen } from './ui/screens/CityScreen';
import { GarageScreen } from './ui/screens/GarageScreen';
import { MarketScreen } from './ui/screens/MarketScreen';
import { RaceScreen } from './ui/screens/RaceScreen';
import { ProfileScreen } from './ui/screens/ProfileScreen';

async function boot(): Promise<void> {
  const saver = await SaveSystem.create();
  const loaded = await saver.load();
  const isNew = !loaded.save;
  const save = loaded.save ?? createNewSave(Date.now());
  const clockWarning = Date.now() < save.lastSeen - 5 * 60_000;

  const store = new GameStore(save, saver);
  store.mutate('boot', (s, now) => { refreshMarket(s, now); });
  const persisted = await store.flush();
  void navigator.storage?.persist?.().catch(() => undefined);

  const audio = new AudioSystem(store.save.settings);
  const app = new App(document.getElementById('app')!, store, audio, saver,
    [HomeScreen, CityScreen, GarageScreen, MarketScreen, RaceScreen, ProfileScreen]);
  const races = new RaceController(app);
  // Handle for automated browser tests and debugging.
  (window as unknown as Record<string, unknown>).__NIGHTSHIFT__ = { app, store, races };
  app.navigate('home');
  app.show(true);
  document.getElementById('splash')?.classList.add('out');
  setTimeout(() => document.getElementById('splash')?.remove(), 600);

  if (loaded.warning) app.toast(loaded.warning, 'error');
  if (!persisted) app.toast('Achtung: Speichern ist auf diesem Gerät nicht möglich (privater Modus?). Fortschritt kann verloren gehen.', 'error');
  if (clockWarning) app.toast('Die Gerätezeit liegt in der Vergangenheit. Zeitbasierte Inhalte warten, bis sie wieder stimmt.', 'error');
  if (isNew) app.toast('Neues Spiel gestartet. Willkommen!', 'success');

  // Audio may only start after a user gesture (autoplay policy).
  const unlock = () => audio.unlock();
  window.addEventListener('pointerdown', unlock, { passive: true });
  window.addEventListener('keydown', unlock);

  // Phaser is loaded lazily so the menus appear instantly.
  void import('./game/Game').then(({ GameController }) => {
    app.game = new GameController(document.getElementById('game')!, store.save.settings.quality);
    app.rerender();
  }).catch((err) => {
    console.error(err);
    app.toast('Grafik-Engine konnte nicht geladen werden. Rennen sind nicht verfügbar.', 'error');
  });

  // Live countdowns without re-rendering whole screens.
  setInterval(() => {
    const now = store.now();
    let expired = false;
    document.querySelectorAll<HTMLElement>('[data-countdown]').forEach((el) => {
      const left = Number(el.dataset.countdown) - now;
      if (left <= 0) expired = true;
      el.textContent = formatDuration(left);
    });
    if (expired) {
      store.mutate('tick', (s, n) => { refreshMarket(s, n); });
    }
  }, 1000);

  // Persist whenever the app is hidden or closed.
  const flush = () => { void store.flush(); };
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      flush();
      audio.suspend();
    } else {
      audio.resume();
    }
  });
  window.addEventListener('pagehide', flush);

  // FPS overlay (optional)
  let fpsEl: HTMLElement | null = null;
  let frames = 0;
  let last = performance.now();
  const loop = (t: number) => {
    frames++;
    if (t - last >= 1000) {
      if (store.save.settings.showFps) {
        fpsEl ??= Object.assign(document.body.appendChild(document.createElement('div')), { className: 'fps' });
        fpsEl.textContent = `${frames} FPS`;
      } else if (fpsEl) {
        fpsEl.remove();
        fpsEl = null;
      }
      frames = 0;
      last = t;
    }
    requestAnimationFrame(loop);
  };
  requestAnimationFrame(loop);

  // Prevent pinch-zoom / double-tap zoom gestures on iOS during play.
  document.addEventListener('gesturestart', (e) => e.preventDefault());
  document.addEventListener('dblclick', (e) => e.preventDefault());

  if ('serviceWorker' in navigator && import.meta.env.PROD) {
    navigator.serviceWorker.register('./sw.js').catch((err) => console.warn('SW registration failed', err));
  }
}

boot().catch((err) => {
  console.error(err);
  const splash = document.getElementById('splash');
  if (splash) splash.innerHTML = `<div class="brand"><div class="brand-mark">NIGHT<span>SHIFT</span></div><p style="color:#ff4d5e;margin-top:20px">Start fehlgeschlagen: ${String(err?.message ?? err)}</p></div>`;
});
