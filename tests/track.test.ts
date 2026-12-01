import { describe, expect, it } from 'vitest';
import { TRACKS, getTrack, locate, pointAt, selfClearance } from '../src/racing/Track';
import { RACE_EVENTS } from '../src/data/races';
import { DRAG_THEMES } from '../src/racing/Track';

describe('Tracks', () => {
  it('every race event references an existing track', () => {
    for (const e of RACE_EVENTS) {
      expect(TRACKS.some((t) => t.id === e.trackId) || e.trackId in DRAG_THEMES).toBe(true);
    }
  });

  for (const def of TRACKS) {
    it(`${def.id} builds, has sensible length and does not overlap itself`, () => {
      const t = getTrack(def.id);
      expect(t.length).toBeGreaterThan(300);
      expect(t.length).toBeLessThan(4000);
      // distinct parts of the track must be separated by at least road width + a margin
      expect(selfClearance(t)).toBeGreaterThan(def.width * 1.6);
      // closed tracks: end connects to start
      if (def.closed) {
        const a = t.samples[0];
        const b = t.samples[t.samples.length - 1];
        expect(Math.hypot(a.x - b.x, a.y - b.y)).toBeLessThan(t.spacing * 1.5);
      }
    });
  }

  it('locate / pointAt are consistent', () => {
    const t = getTrack('plaza_circuit');
    for (const s of [10, 200, 555, 1000]) {
      const p = pointAt(t, s, 3);
      const pos = locate(t, p.x, p.y);
      expect(Math.abs(pos.lateral - 3)).toBeLessThan(0.6);
      expect(Math.abs(pos.s - s)).toBeLessThan(3);
    }
  });
});
