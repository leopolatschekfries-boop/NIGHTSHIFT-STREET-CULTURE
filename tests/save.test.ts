import 'fake-indexeddb/auto';
import { describe, expect, it } from 'vitest';
import { IDBFactory } from 'fake-indexeddb';
import { IndexedDbBackend, SaveSystem } from '../src/systems/SaveSystem';
import { exportSave, importSave, validateSave, SaveError } from '../src/systems/SaveValidation';
import { SAVE_VERSION } from '../src/systems/SaveFactory';
import { freshSave } from './helpers';

const newSystem = () => new SaveSystem(new IndexedDbBackend(new IDBFactory()));

describe('Save system (IndexedDB)', () => {
  it('saves and loads the full state', async () => {
    const sys = newSystem();
    const s = freshSave((x) => { x.player.credits = 12345; x.player.name = 'Kai'; });
    await sys.saveNow(s);
    const loaded = await sys.load();
    expect(loaded.source).toBe('main');
    expect(loaded.save!.player.credits).toBe(12345);
    expect(loaded.save!.player.name).toBe('Kai');
    expect(loaded.save!.garage.vehicles).toHaveLength(1);
    expect(loaded.save!.version).toBe(SAVE_VERSION);
  });

  it('returns no save on first start', async () => {
    expect((await newSystem().load()).source).toBe('none');
  });

  it('falls back to backup when the main save is corrupt', async () => {
    const backend = new IndexedDbBackend(new IDBFactory());
    const sys = new SaveSystem(backend);
    await sys.saveNow(freshSave((x) => { x.player.credits = 111; }));
    await sys.saveNow(freshSave((x) => { x.player.credits = 222; }));
    // Corrupt main
    await backend.writeWithBackup({ garbage: true } as never);
    const loaded = await sys.load();
    expect(loaded.source).toBe('backup');
    expect(loaded.save!.player.credits).toBe(222);
    expect(loaded.warning).toBeTruthy();
  });
});

describe('Save validation', () => {
  it('clamps invalid values', () => {
    const s = freshSave() as unknown as Record<string, any>;
    s.player.credits = -500;
    s.garage.vehicles[0].condition = 300;
    const v = validateSave(s);
    expect(v.player.credits).toBe(0);
    expect(v.garage.vehicles[0].condition).toBe(100);
  });

  it('drops unknown vehicles and rejects saves without vehicles', () => {
    const s = freshSave() as unknown as Record<string, any>;
    s.garage.vehicles.push({ uid: 'x', modelId: 'does_not_exist' });
    expect(validateSave(s).garage.vehicles).toHaveLength(1);
    s.garage.vehicles = [];
    expect(() => validateSave(s)).toThrow(SaveError);
  });

  it('rejects saves from a newer version', () => {
    const s = freshSave() as unknown as Record<string, any>;
    s.version = SAVE_VERSION + 1;
    expect(() => validateSave(s)).toThrow(/neueren/);
  });

  it('fills missing sections with defaults', () => {
    const s = freshSave() as unknown as Record<string, any>;
    delete s.stats;
    delete s.settings;
    const v = validateSave(s);
    expect(v.stats.racesRun).toBe(0);
    expect(v.settings.musicVolume).toBeGreaterThan(0);
  });
});

describe('Export / Import', () => {
  it('round-trips a save', () => {
    const s = freshSave((x) => { x.player.credits = 777; });
    const text = exportSave(s);
    const back = importSave(text);
    expect(back.player.credits).toBe(777);
    expect(back.garage.vehicles[0].uid).toBe(s.garage.vehicles[0].uid);
  });

  it('rejects tampered or foreign files', () => {
    const s = freshSave();
    const obj = JSON.parse(exportSave(s));
    obj.data.player.credits = 99999999;
    expect(() => importSave(JSON.stringify(obj))).toThrow(/Prüfsumme/);
    expect(() => importSave('{"foo":1}')).toThrow(/kein NIGHTSHIFT/);
    expect(() => importSave('not json')).toThrow(/JSON/);
  });
});
