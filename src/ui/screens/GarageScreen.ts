import { credits, num } from '../../core/format';
import { getModel } from '../../data/vehicles';
import { garageLevel } from '../../data/garages';
import { PAINT_COLORS, SPOILER_STYLES, UPGRADE_GROUPS, UPGRADE_PARTS, WHEEL_COLORS, WHEEL_STYLES } from '../../data/upgrades';
import {
  activeVehicle, capacity, nextGarageLevel, renameVehicle, repairQuote, repairVehicle, sellVehicle, setActive, totalCost, upgradeGarage,
} from '../../systems/GarageSystem';
import { applyVisual, installBlocker, installNext, installedLevel, partPrice, uninstallPart, visualPrice } from '../../systems/UpgradeSystem';
import { styleScore } from '../../systems/MeetSystem';
import { computeStats, computeStatsFor } from '../../vehicles/VehicleStats';
import { marketValue, sellPrice } from '../../vehicles/VehicleValue';
import { displayName } from '../../vehicles/VehicleFactory';
import { renderSideView, topDownCanvas } from '../../vehicles/CarRenderer';
import { carItem, classTag, conditionTag, effectChips, piTag, rarityTag, specGrid, statRows } from '../components';
import { ICONS } from '../icons';
import { esc } from '../dom';
import type { Screen, UIContext } from '../App';
import type { OwnedVehicle, UpgradeGroup, UpgradePartId, VisualConfig, WheelStyle } from '../../types';

type Tab = 'overview' | 'tuning' | 'style';

const state = {
  selected: '' as string,
  tab: 'overview' as Tab,
  group: 'engine' as UpgradeGroup,
  view: 'side' as 'side' | 'top',
  preview: {} as Partial<VisualConfig>,
};

function selected(ctx: UIContext): OwnedVehicle | null {
  const s = ctx.save;
  return s.garage.vehicles.find((v) => v.uid === state.selected) ?? activeVehicle(s);
}

function wheelPreview(style: WheelStyle, color: string): string {
  // reuse the side renderer's wheel by rendering a tiny car and cropping to the front wheel area is overkill;
  // a dedicated mini drawing keeps it light.
  const spokes: Record<WheelStyle, number> = { stock: 0, fivespoke: 5, sixspoke: 6, mesh: 12, deepdish: 4, split: 10, turbine: 12 };
  const n = spokes[style];
  let lines = '';
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2;
    const w = style === 'mesh' ? 1.2 : style === 'fivespoke' ? 4 : style === 'split' ? 1.6 : 2.4;
    if (style === 'turbine') {
      lines += `<path d="M22 22 Q${22 + Math.cos(a + 0.2) * 9} ${22 + Math.sin(a + 0.2) * 9} ${22 + Math.cos(a + 0.5) * 13} ${22 + Math.sin(a + 0.5) * 13}" stroke="${color}" stroke-width="1.8" fill="none"/>`;
    } else {
      lines += `<line x1="22" y1="22" x2="${22 + Math.cos(a) * 13}" y2="${22 + Math.sin(a) * 13}" stroke="${color}" stroke-width="${w}" stroke-linecap="round"/>`;
    }
  }
  const lip = style === 'deepdish' ? `<circle cx="22" cy="22" r="14.5" fill="none" stroke="${color}" stroke-width="2.4"/>` : '';
  const stock = style === 'stock' ? `<circle cx="22" cy="22" r="12" fill="${color}" opacity="0.7"/>` : '';
  return `<svg class="wheel-preview" viewBox="0 0 44 44"><circle cx="22" cy="22" r="21" fill="#0c0d10"/><circle cx="22" cy="22" r="15" fill="#2a2e35"/>${stock}${lines}${lip}<circle cx="22" cy="22" r="3" fill="${color}"/></svg>`;
}

function previewVisual(v: OwnedVehicle): VisualConfig {
  return { ...v.visual, ...state.preview };
}

function previewCost(v: OwnedVehicle): number {
  let total = 0;
  for (const [k, val] of Object.entries(state.preview) as [keyof VisualConfig, never][]) {
    if (v.visual[k] !== val) total += visualPrice(v, k, val);
  }
  return total;
}

function renderStage(v: OwnedVehicle, ctx: UIContext): string {
  const m = getModel(v.modelId);
  const lvl = ctx.save.garage.level;
  const visual = state.tab === 'style' ? previewVisual(v) : v.visual;
  const wear = v.condition < 60 ? (60 - v.condition) / 60 : 0;
  const view = state.view === 'side'
    ? renderSideView({ body: m.body, visual, upgrades: v.upgrades, wear }, { headlights: lvl >= 3 })
    : '<div class="topdown-wrap" id="topdown"></div>';
  return `<div class="stage idle garage-${lvl}" style="padding:44px 6px 8px">
    <div class="stage-label"><div class="tiny dim upper">${esc(garageLevel(lvl).name)}</div><div style="font-weight:900;font-size:17px">${esc(displayName(v))}</div></div>
    <div class="stage-tr"><button class="icon-btn" data-action="toggle-view" aria-label="Ansicht wechseln">${state.view === 'side' ? ICONS.down : ICONS.right}</button></div>
    ${lvl >= 5 ? '<div class="turntable"></div>' : ''}
    ${view}
  </div>`;
}

function overviewTab(v: OwnedVehicle, ctx: UIContext): string {
  const s = ctx.save;
  const m = getModel(v.modelId);
  const st = computeStats(v);
  const now = ctx.store.now();
  const quick = repairQuote(v, 'quick');
  const full = repairQuote(v, 'full');
  const profit = sellPrice(v, now) - totalCost(v);
  const isActive = s.garage.activeUid === v.uid;
  return `
    <div class="card">
      <div class="row wrap" style="gap:6px">${classTag(m.class)}${piTag(st.pi)}${rarityTag(m.rarity)}${conditionTag(v.condition)}</div>
      <p class="small muted" style="margin:10px 0 0">${esc(m.description)}</p>
      <div class="kv" style="margin-top:12px">
        <div><small>Hersteller</small><strong>${esc(m.make)}</strong></div>
        <div><small>Baujahr</small><strong>${m.year}</strong></div>
        <div><small>Motor</small><strong class="small">${esc(m.engine)}</strong></div>
        <div><small>Antrieb</small><strong>${m.drivetrain}</strong></div>
        <div><small>Getriebe</small><strong class="small">${esc(m.gearbox)}</strong></div>
        <div><small>Kilometer</small><strong>${num(v.mileage)}</strong></div>
        <div><small>Tuning-Pot.</small><strong>${m.tuningPotential}</strong></div>
        <div><small>Style</small><strong>${styleScore(v)}</strong></div>
      </div>
    </div>
    <div class="card"><div class="h-section" style="margin-top:0">Performance</div>${specGrid(st, s.settings.units)}<div style="margin-top:12px">${statRows(st)}</div></div>
    <div class="card">
      <div class="h-section" style="margin-top:0">Werkstatt</div>
      ${v.hiddenDamage > 0 && v.hiddenDamageKnown ? `<div class="notice" style="margin-bottom:10px">Versteckte Schäden entdeckt: ${credits(v.hiddenDamage)} zusätzliche Reparaturkosten bei Komplettrestaurierung.</div>` : ''}
      <div class="grid-2">
        <button class="btn" data-action="repair" data-mode="quick" ${quick.target <= v.condition ? 'disabled' : ''}>${ICONS.wrench} +${Math.max(0, Math.round(quick.target - v.condition))}% · ${credits(quick.cost)}</button>
        <button class="btn" data-action="repair" data-mode="full" ${full.cost <= 0 ? 'disabled' : ''}>Restaurieren · ${credits(full.cost)}</button>
      </div>
      <p class="tiny dim">Zustand beeinflusst Leistung, Handling, Zuverlässigkeit und Wert. Rennen verschleißen das Fahrzeug.</p>
    </div>
    <div class="card">
      <div class="h-section" style="margin-top:0">Wert</div>
      <div class="kv">
        <div><small>Marktwert</small><strong>${credits(marketValue(v, now))}</strong></div>
        <div><small>Ankauf Händler</small><strong>${credits(sellPrice(v, now))}</strong></div>
        <div><small>Investiert</small><strong>${credits(totalCost(v))}</strong></div>
        <div><small>Bilanz</small><strong class="${profit >= 0 ? 'good' : 'bad'}">${profit >= 0 ? '+' : ''}${credits(profit)}</strong></div>
      </div>
      <div class="grid-2" style="margin-top:12px">
        <button class="btn ${isActive ? 'disabled' : 'primary'}" data-action="set-active">${isActive ? 'Aktives Auto' : 'Als aktiv setzen'}</button>
        <button class="btn" data-action="rename">Umbenennen</button>
      </div>
      <button class="btn danger block" style="margin-top:10px" data-action="sell" ${s.garage.vehicles.length <= 1 ? 'disabled' : ''}>${ICONS.sell} Verkaufen für ${credits(sellPrice(v, now))}</button>
    </div>`;
}

function tuningTab(v: OwnedVehicle, ctx: UIContext): string {
  const s = ctx.save;
  const m = getModel(v.modelId);
  const before = computeStats(v);
  const parts = UPGRADE_PARTS.filter((p) => p.group === state.group);
  return `
    <div class="segmented" style="margin-bottom:12px">${UPGRADE_GROUPS.map((g) => `<button class="${g.id === state.group ? 'active' : ''}" data-action="group" data-id="${g.id}">${g.name}</button>`).join('')}</div>
    <div class="card tight" style="margin-bottom:12px">${statRows(before)}</div>
    <div class="list">${parts.map((p) => {
    const lvl = installedLevel(v, p.id);
    const max = p.levels.length;
    const next = lvl < max ? p.levels[lvl] : null;
    const blocker = installBlocker(s, v, p.id);
    let effects = '';
    let price = 0;
    if (next) {
      const after = computeStatsFor(m, { condition: v.condition, upgrades: { ...v.upgrades, [p.id]: lvl + 1 }, visual: v.visual });
      effects = effectChips(before, after);
      price = partPrice(v, p.id, lvl + 1);
    }
    return `<div class="upgrade-item">
      <div>
        <div class="title" style="font-weight:800">${esc(p.name)}</div>
        <div class="tiny dim">${lvl > 0 ? `Verbaut: ${esc(p.levels[lvl - 1].name)}` : esc(p.description)}</div>
        <div class="levels">${p.levels.map((_, i) => `<i class="${i < lvl ? 'on' : ''}"></i>`).join('')}</div>
      </div>
      <div style="text-align:right">
        ${next ? `<div class="tiny dim">${esc(next.name)}</div>
          <button class="btn sm ${blocker ? '' : 'primary'}" style="margin-top:4px" data-action="install" data-id="${p.id}" ${blocker || s.player.credits < price ? 'disabled' : ''}>${credits(price)}</button>`
    : '<span class="tag good">MAX</span>'}
        ${lvl > 0 ? `<div><button class="btn sm ghost" style="margin-top:6px;min-height:28px" data-action="uninstall" data-id="${p.id}">Ausbauen</button></div>` : ''}
      </div>
      ${next ? `<div class="effects">${blocker ? `<span class="tag locked">${ICONS.lock.replace('<svg', '<svg style="width:12px;height:12px;margin-right:4px"')}${esc(blocker)}</span>` : effects}</div>` : ''}
    </div>`;
  }).join('')}</div>`;
}

function styleTab(v: OwnedVehicle): string {
  const vis = previewVisual(v);
  const cost = previewCost(v);
  const changes = Object.entries(state.preview).filter(([k, val]) => v.visual[k as keyof VisualConfig] !== val).length;
  const opt = (key: keyof VisualConfig, value: unknown, label: string, extra = '') => {
    const active = vis[key] === value;
    const owned = v.visual[key] === value;
    const price = owned ? 0 : visualPrice(v, key, value as never);
    return `<button class="option ${active ? 'active' : ''}" data-action="preview" data-key="${key}" data-value='${JSON.stringify(value)}'>
      ${extra}<div style="font-weight:800;font-size:13px">${label}</div><div class="price">${owned ? 'Verbaut' : price ? credits(price) : 'Gratis'}</div></button>`;
  };
  const swatch = (key: 'paint' | 'wheelColor', hex: string, name: string) =>
    `<button class="swatch ${vis[key].toLowerCase() === hex.toLowerCase() ? 'active' : ''}" style="background:${hex}" title="${name}" data-action="preview" data-key="${key}" data-value='"${hex}"' aria-label="${name}"></button>`;
  return `
    ${changes ? `<div class="card" style="position:sticky;top:0;z-index:3;border-color:rgba(255,138,66,0.4);margin-bottom:12px">
      <div class="row between wrap"><div><div class="tiny dim upper">${changes} Änderung${changes > 1 ? 'en' : ''}</div><div style="font-weight:900;font-size:18px" class="orange">${credits(cost)}</div></div>
      <div class="row" style="flex:1;justify-content:flex-end;min-width:180px"><button class="btn sm ghost" data-action="preview-reset">Verwerfen</button><button class="btn sm orange" data-action="preview-apply">Kaufen</button></div></div>
    </div>` : '<p class="small dim" style="margin-top:0">Tippe auf eine Option für die Vorschau. Bezahlt wird erst beim Kaufen.</p>'}
    <div class="h-section">Lackierung</div>
    <div class="swatches">${PAINT_COLORS.map((c) => swatch('paint', c.hex, c.name)).join('')}</div>
    <div class="option-grid" style="margin-top:10px">${opt('paintFinish', 'gloss', 'Glanz')}${opt('paintFinish', 'metallic', 'Metallic')}${opt('paintFinish', 'matte', 'Matt')}</div>
    <div class="h-section">Felgen</div>
    <div class="option-grid">${WHEEL_STYLES.map((w) => opt('wheelStyle', w.id, w.name, wheelPreview(w.id, vis.wheelColor))).join('')}</div>
    <div class="h-section">Felgenfarbe</div>
    <div class="swatches">${WHEEL_COLORS.map((c) => swatch('wheelColor', c.hex, c.name)).join('')}</div>
    <div class="h-section">Tieferlegung</div>
    <div class="option-grid">${[0, 1, 2, 3].map((h) => opt('rideHeight', h, ['Serie', '-20 mm', '-40 mm', 'Slammed'][h])).join('')}</div>
    <div class="h-section">Aerodynamik</div>
    <div class="option-grid">
      ${opt('frontLip', !v.visual.frontLip, v.visual.frontLip ? 'Frontlippe entfernen' : 'Frontlippe')}
      ${opt('sideSkirts', !v.visual.sideSkirts, v.visual.sideSkirts ? 'Seitenschweller entfernen' : 'Seitenschweller')}
      ${opt('diffuser', !v.visual.diffuser, v.visual.diffuser ? 'Diffusor entfernen' : 'Heckdiffusor')}
    </div>
    <div class="h-section">Heckspoiler</div>
    <div class="option-grid">${SPOILER_STYLES.map((sp) => opt('spoiler', sp.id, sp.name)).join('')}</div>
    <div class="h-section">Auspuffblenden</div>
    <div class="option-grid">${opt('exhaustTips', 'stock', 'Serie')}${opt('exhaustTips', 'dual', 'Doppelrohr')}${opt('exhaustTips', 'quad', 'Vierrohr')}${opt('exhaustTips', 'center', 'Zentral')}</div>
    <div class="h-section">Scheibentönung</div>
    <div class="option-grid">${[0, 1, 2, 3].map((t) => opt('tint', t, ['Keine', 'Leicht', 'Dunkel', 'Limo'][t])).join('')}</div>`;
}

export const GarageScreen: Screen = {
  id: 'garage',
  title: 'Garage',
  music: 'garage',
  ambient: () => ({ district: 'industrial', mode: 'garage' }),

  onEnter(params) {
    if (params?.uid) state.selected = params.uid as string;
    if (params?.tab) state.tab = params.tab as Tab;
    state.preview = {};
  },

  render(ctx) {
    const s = ctx.save;
    const v = selected(ctx);
    if (!v) return '<div class="empty">Keine Fahrzeuge.</div>';
    state.selected = v.uid;
    const g = garageLevel(s.garage.level);
    const next = nextGarageLevel(s);
    const slots = capacity(s);
    setTimeout(() => {
      const host = document.getElementById('topdown');
      if (host && state.view === 'top') {
        const m = getModel(v.modelId);
        const c = topDownCanvas(m.body, state.tab === 'style' ? previewVisual(v) : v.visual, 28);
        c.style.width = `${c.width / 2}px`;
        host.appendChild(c);
      }
    });
    return `
      <div class="row between" style="margin-bottom:12px">
        <div><div class="h-display">${esc(g.name)}</div>
        <div class="row small muted" style="margin-top:6px">Stellplätze ${s.garage.vehicles.length}/${slots}
          <span class="slots">${Array.from({ length: slots }, (_, i) => `<i class="${i < s.garage.vehicles.length ? 'on' : ''}"></i>`).join('')}</span></div></div>
        ${next ? `<button class="btn sm" data-action="garage-upgrade">Ausbau</button>` : '<span class="tag good">MAX</span>'}
      </div>
      ${renderStage(v, ctx)}
      <div class="segmented" style="margin:12px 0">
        <button class="${state.tab === 'overview' ? 'active' : ''}" data-action="tab" data-id="overview">Übersicht</button>
        <button class="${state.tab === 'tuning' ? 'active' : ''}" data-action="tab" data-id="tuning">Tuning</button>
        <button class="${state.tab === 'style' ? 'active' : ''}" data-action="tab" data-id="style">Style</button>
      </div>
      ${state.tab === 'overview' ? overviewTab(v, ctx) : state.tab === 'tuning' ? tuningTab(v, ctx) : styleTab(v)}
      <div class="h-section">Deine Fahrzeuge</div>
      <div class="list">${s.garage.vehicles.map((x) => carItem(x, {
    active: x.uid === v.uid,
    extra: x.uid === s.garage.activeUid ? '<span class="tag mode">Aktiv</span>' : '',
  })).join('')}</div>
      ${s.garage.vehicles.length < slots ? `<button class="btn block ghost" style="margin-top:10px" data-action="nav" data-tab="market">${ICONS.market} Freier Stellplatz – zum Markt</button>` : ''}
    `;
  },

  action(action, data, ctx) {
    const v = selected(ctx);
    if (!v) return;
    switch (action) {
      case 'select-car':
        state.selected = data.id!;
        state.preview = {};
        ctx.audio.ui('click');
        ctx.rerender();
        document.querySelector('.screen')?.scrollTo({ top: 0 });
        break;
      case 'tab':
        state.tab = data.id as Tab;
        state.preview = {};
        ctx.audio.ui('click');
        ctx.rerender();
        break;
      case 'group':
        state.group = data.id as UpgradeGroup;
        ctx.audio.ui('click');
        ctx.rerender();
        break;
      case 'toggle-view':
        state.view = state.view === 'side' ? 'top' : 'side';
        ctx.rerender();
        break;
      case 'set-active':
        ctx.act('garage:active', (s) => setActive(s, v.uid), { sound: 'click', success: 'Aktives Fahrzeug gewechselt' });
        break;
      case 'repair':
        ctx.act('garage:repair', (s) => repairVehicle(s, v.uid, data.mode as 'quick' | 'full'), {
          sound: 'wrench', success: (r) => `Repariert für ${credits(r.cost)}`,
        });
        break;
      case 'install':
        ctx.act('upgrade:install', (s, now) => installNext(s, v.uid, data.id as UpgradePartId, now), {
          sound: 'wrench', success: (r) => `Installiert (Stufe ${r.level}) – ${credits(r.price)}`,
        });
        break;
      case 'uninstall':
        void ctx.confirm('Teil ausbauen?', 'Das Teil wird entfernt und <b>nicht erstattet</b>. Abhängige Teile werden ebenfalls ausgebaut. Sinnvoll, um unter ein PI-Limit zu kommen.', 'Ausbauen', true)
          .then((ok) => ok && ctx.act('upgrade:remove', (s) => uninstallPart(s, v.uid, data.id as UpgradePartId), { sound: 'wrench', success: 'Ausgebaut' }));
        break;
      case 'preview': {
        const key = data.key as keyof VisualConfig;
        const value = JSON.parse(data.value!);
        if (v.visual[key] === value) delete state.preview[key];
        else (state.preview as Record<string, unknown>)[key] = value;
        ctx.audio.ui('click');
        ctx.rerender();
        break;
      }
      case 'preview-reset':
        state.preview = {};
        ctx.rerender();
        break;
      case 'preview-apply': {
        const entries = Object.entries(state.preview) as [keyof VisualConfig, never][];
        const total = previewCost(v);
        const r = ctx.act('visual:apply', (s, now) => {
          for (const [k, val] of entries) if (s.garage.vehicles.find((x) => x.uid === v.uid)!.visual[k] !== val) applyVisual(s, v.uid, k, val, now);
          return total;
        }, { sound: 'buy', success: (t) => `Neuer Look für ${credits(t)}` });
        if (r !== undefined) {
          state.preview = {};
          ctx.rerender();
        }
        break;
      }
      case 'garage-upgrade': {
        const next = nextGarageLevel(ctx.save);
        if (!next) return;
        void ctx.confirm(`${next.name} kaufen?`, `${esc(next.description)}<br><br><b>${next.slots} Stellplätze</b> · Kosten <b>${credits(next.cost)}</b> · Benötigt Level ${next.requiredLevel}`, `Kaufen`)
          .then((ok) => ok && ctx.act('garage:upgrade', (s) => upgradeGarage(s), { sound: 'buy', success: `Willkommen in deiner ${next.name}!` }));
        break;
      }
      case 'rename':
        ctx.modal(`<h2>Umbenennen</h2><input class="input" id="nick" maxlength="24" value="${esc(v.nickname ?? '')}" placeholder="${esc(displayName({ ...v, nickname: undefined }))}">
          <div class="actions"><button class="btn ghost" data-close>Abbrechen</button><button class="btn primary" id="nick-ok">Speichern</button></div>`, (root, close) => {
          const input = root.querySelector<HTMLInputElement>('#nick')!;
          input.focus();
          root.querySelector('#nick-ok')!.addEventListener('click', () => {
            ctx.act('garage:rename', (s) => renameVehicle(s, v.uid, input.value), { sound: 'click' });
            close();
          });
        });
        break;
      case 'sell': {
        const now = ctx.store.now();
        const price = sellPrice(v, now);
        const profit = price - totalCost(v);
        void ctx.confirm('Fahrzeug verkaufen?', `${esc(displayName(v))} für <b>${credits(price)}</b> an den Händler verkaufen?<br>Bilanz: <b class="${profit >= 0 ? 'good' : 'bad'}">${profit >= 0 ? '+' : ''}${credits(profit)}</b>`, 'Verkaufen', true)
          .then((ok) => {
            if (!ok) return;
            const r = ctx.act('garage:sell', (s, n) => sellVehicle(s, v.uid, n), { sound: 'sell', success: (x) => `Verkauft für ${credits(x.price)}` });
            if (r) state.selected = '';
          });
        break;
      }
    }
  },
};

