import { credits, num } from '../../core/format';
import { formatDuration } from '../../core/time';
import { BALANCE } from '../../data/balance';
import { DISTRICTS, getDistrict } from '../../data/districts';
import {
  acceptChance, buyListing, dealLabel, getListing, inspect, inspectionFee, modelOf, negotiate, NEGOTIATION_STEPS, paidRefresh, refreshesLeft,
} from '../../systems/MarketSystem';
import { freeSlots } from '../../systems/GarageSystem';
import { computeStats } from '../../vehicles/VehicleStats';
import { marketTrend } from '../../vehicles/VehicleValue';
import { renderOwnedSide } from '../../vehicles/CarRenderer';
import { classTag, conditionTag, piTag, rarityTag, specGrid, statRows } from '../components';
import { ICONS } from '../icons';
import { esc } from '../dom';
import type { Screen, UIContext } from '../App';
import type { DistrictId, MarketListing, VehicleClass } from '../../types';

const state = { district: 'industrial' as DistrictId };

function chanceLabel(p: number): string {
  return p >= 0.6 ? 'hoch' : p >= 0.3 ? 'mittel' : 'gering';
}

function listingCard(l: MarketListing, ctx: UIContext): string {
  const m = modelOf(l);
  const now = ctx.store.now();
  const st = computeStats(l.vehicle);
  const diff = l.price - l.marketValue;
  return `<div class="card listing">
    <div class="row between"><div class="row" style="gap:6px">${classTag(m.class)}${rarityTag(m.rarity)}<span class="tag ${l.deal}">${dealLabel(l.deal)}</span></div>
      <span class="timer" data-countdown="${l.expiresAt}">${formatDuration(l.expiresAt - now)}</span></div>
    <div style="margin:6px -6px 0">${renderOwnedSide(l.vehicle)}</div>
    <div style="font-weight:900;font-size:16px">${esc(m.make)} ${esc(m.model)} <span class="dim small">${m.year}</span></div>
    <div class="row wrap" style="gap:6px;margin-top:6px">${piTag(st.pi)}${conditionTag(l.vehicle.condition)}<span class="tag">${num(l.vehicle.mileage)} km</span>${Object.keys(l.vehicle.upgrades).length ? '<span class="tag mode">Getunt</span>' : ''}</div>
    <p class="small muted" style="margin:8px 0 0">„${esc(l.description)}“ <span class="dim">– ${esc(l.seller)}</span></p>
    <div class="price-row">
      <div><div class="price">${credits(l.price)}</div><div class="value">Marktwert ${credits(l.marketValue)} <span class="${diff <= 0 ? 'good' : 'bad'}">(${diff <= 0 ? '' : '+'}${Math.round((diff / l.marketValue) * 100)}%)</span></div></div>
      <button class="btn primary sm" data-action="details" data-id="${l.id}">Details</button>
    </div>
  </div>`;
}

function trendChips(now: number): string {
  const classes: VehicleClass[] = ['D', 'C', 'B', 'A', 'S', 'X'];
  return classes.map((c) => {
    const t = (marketTrend(c, now) - 1) * 100;
    return `<span class="tag" style="gap:4px">${c} <span class="${t >= 0 ? 'good' : 'bad'}">${t >= 0 ? '▲' : '▼'}${Math.abs(t).toFixed(1)}%</span></span>`;
  }).join('');
}

function openDetails(id: string, ctx: UIContext): void {
  const s = ctx.save;
  const now = ctx.store.now();
  let l: MarketListing;
  try {
    l = getListing(s, id, now);
  } catch {
    ctx.toast('Angebot nicht mehr verfügbar.', 'error');
    return;
  }
  const m = modelOf(l);
  const st = computeStats(l.vehicle);
  const full = freeSlots(s) <= 0;
  const html = `
    <div class="row between"><h2>${esc(m.make)} ${esc(m.model)}</h2><button class="icon-btn" data-close aria-label="Schließen">${ICONS.close}</button></div>
    <div class="row wrap" style="gap:6px;margin-top:8px">${classTag(m.class)}${rarityTag(m.rarity)}${conditionTag(l.vehicle.condition)}<span class="tag">${num(l.vehicle.mileage)} km</span><span class="tag">${m.drivetrain}</span></div>
    <div class="stage" style="margin-top:12px;padding:16px 4px 4px">${renderOwnedSide(l.vehicle, { headlights: true })}</div>
    <p class="small muted">${esc(m.description)}</p>
    ${specGrid(st, s.settings.units)}
    <div style="margin-top:12px">${statRows(st)}</div>
    <div class="divider"></div>
    <div class="row between"><div><div class="tiny dim upper">Preis</div><div class="big-num">${credits(l.price)}</div><div class="small muted">Marktwert ${credits(l.marketValue)} · ${dealLabel(l.deal)}</div></div>
      <div style="text-align:right" class="small muted">Verkäufer<br><b>${esc(l.seller)}</b></div></div>
    ${l.vehicle.condition < 45 ? '<div class="notice" style="margin-top:10px">Projektfahrzeug: Es können versteckte Reparaturkosten anfallen.</div>' : ''}
    ${l.inspected ? `<div class="notice info" style="margin-top:10px">Inspektion: ${l.vehicle.hiddenDamage > 0 ? `versteckte Schäden – ca. <b>${credits(l.vehicle.hiddenDamage)}</b> zusätzliche Reparaturkosten.` : 'keine versteckten Schäden gefunden.'}</div>` : ''}
    <div class="h-section">Verhandeln</div>
    ${l.negotiated === 'none'
    ? `<div class="grid-3">${NEGOTIATION_STEPS.map((d) => `<button class="btn sm" data-negotiate="${d}">-${d * 100}%<br><span class="tiny dim" style="text-transform:none">Chance ${chanceLabel(acceptChance(l, d))}</span></button>`).join('')}</div>
       <p class="tiny dim">Nur ein Versuch pro Angebot. Lehnt der Verkäufer ab, bleibt der Preis bestehen.</p>`
    : `<p class="small ${l.negotiated === 'accepted' ? 'good' : 'bad'}">${l.negotiated === 'accepted' ? 'Der Verkäufer hat dein Angebot angenommen.' : 'Der Verkäufer verhandelt nicht weiter.'}</p>`}
    <div class="actions">
      <button class="btn" data-inspect ${l.inspected ? 'disabled' : ''}>${ICONS.search} Inspektion ${l.inspected ? '' : credits(inspectionFee(l))}</button>
      <button class="btn orange" data-buy ${full || s.player.credits < l.price ? 'disabled' : ''}>Kaufen</button>
    </div>
    ${full ? '<p class="small bad" style="margin-top:8px">Deine Garage ist voll. Verkaufe ein Fahrzeug oder baue die Garage aus.</p>' : s.player.credits < l.price ? '<p class="small bad" style="margin-top:8px">Nicht genug Credits.</p>' : ''}`;
  ctx.modal(html, (root, close) => {
    root.querySelectorAll<HTMLElement>('[data-negotiate]').forEach((b) => b.addEventListener('click', () => {
      const d = Number(b.dataset.negotiate);
      const r = ctx.act('market:negotiate', (sv, n) => negotiate(sv, id, d, n));
      if (r) {
        ctx.audio.ui(r.accepted ? 'reward' : 'error');
        ctx.toast(r.accepted ? `Angenommen! Neuer Preis: ${credits(r.price)}` : 'Abgelehnt. Der Preis bleibt.', r.accepted ? 'success' : 'error');
      }
      close();
      openDetails(id, ctx);
    }));
    root.querySelector('[data-inspect]')?.addEventListener('click', () => {
      const r = ctx.act('market:inspect', (sv, n) => inspect(sv, id, n), { sound: 'wrench' });
      if (r) {
        close();
        openDetails(id, ctx);
      }
    });
    root.querySelector('[data-buy]')?.addEventListener('click', () => {
      void ctx.confirm('Kauf bestätigen', `${esc(m.make)} ${esc(m.model)} für <b>${credits(l.price)}</b> kaufen?`, 'Kaufen').then((ok) => {
        if (!ok) return;
        const r = ctx.act('market:buy', (sv, n) => buyListing(sv, id, n), { sound: 'buy' });
        if (r) {
          close();
          ctx.toast(r.revealedDamage > 0 && !l.inspected
            ? `Gekauft! Leider: versteckte Schäden (${credits(r.revealedDamage)}) entdeckt.`
            : `Gekauft! ${m.make} ${m.model} steht in deiner Garage.`, r.revealedDamage > 0 && !l.inspected ? 'error' : 'success');
          ctx.navigate('garage', { uid: r.vehicle.uid, tab: 'overview' });
        }
      });
    });
  });
}

export const MarketScreen: Screen = {
  id: 'market',
  title: 'Market',
  music: 'menu',
  ambient: () => ({ district: state.district, mode: 'city' }),

  onEnter(params, ctx) {
    if (params?.district && ctx.save.districts.includes(params.district as DistrictId)) state.district = params.district as DistrictId;
    if (!ctx.save.districts.includes(state.district)) state.district = 'industrial';
  },

  render(ctx) {
    const s = ctx.save;
    const now = ctx.store.now();
    const d = getDistrict(state.district);
    const listings = s.market.listings.filter((l) => l.district === state.district && l.expiresAt > now);
    const left = refreshesLeft(s, now);
    return `
      <div class="h-display">Gebrauchtwagen</div>
      <p class="small muted" style="margin:4px 0 12px">Kaufe günstig, restauriere, tune – oder verkaufe mit Gewinn.</p>
      <div class="segmented">${DISTRICTS.map((x) => {
    const unlocked = s.districts.includes(x.id);
    return `<button class="${x.id === state.district ? 'active' : ''} ${unlocked ? '' : 'locked'}" data-action="district" data-id="${x.id}">${unlocked ? '' : '🔒 '}${x.dealer.name}</button>`;
  }).join('')}</div>
      <div class="card" style="margin-top:12px">
        <div class="row between"><div><div style="font-weight:900">${esc(d.dealer.name)}</div><div class="small muted">${esc(d.dealer.description)}</div></div></div>
        <div class="row wrap" style="gap:6px;margin-top:10px"><span class="tiny dim upper">Markttrend heute</span>${trendChips(now)}</div>
        <div class="row between" style="margin-top:12px">
          <span class="small muted">Neue Angebote: ${left}/${BALANCE.market.maxRefreshesPerDay} heute</span>
          <button class="btn sm" data-action="refresh" ${left <= 0 ? 'disabled' : ''}>${ICONS.refresh} Neue Angebote · ${credits(BALANCE.market.refreshCost)}</button>
        </div>
      </div>
      <div class="h-section">${listings.length} Angebote</div>
      <div class="cards">${listings.map((l) => listingCard(l, ctx)).join('') || '<div class="empty">Keine Angebote. Schau später wieder vorbei.</div>'}</div>
    `;
  },

  action(action, data, ctx) {
    if (action === 'district') {
      const id = data.id as DistrictId;
      if (!ctx.save.districts.includes(id)) {
        ctx.audio.ui('error');
        ctx.toast(`${getDistrict(id).name} wird mit Level ${getDistrict(id).unlockLevel} freigeschaltet.`, 'error');
        return;
      }
      state.district = id;
      ctx.audio.ui('click');
      ctx.rerender();
    } else if (action === 'details') {
      ctx.audio.ui('click');
      openDetails(data.id!, ctx);
    } else if (action === 'refresh') {
      ctx.act('market:paid-refresh', (s, now) => paidRefresh(s, now), { sound: 'buy', success: 'Neue Angebote eingetroffen' });
    }
  },
};
