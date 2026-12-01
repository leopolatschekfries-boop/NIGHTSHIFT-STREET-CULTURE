import { ICONS } from '../icons';
import type { CarInput } from '../../racing/CarPhysics';
import type { ControlSource } from '../../game/RaceBridge';

type Btn = 'left' | 'right' | 'gas' | 'brake' | 'hand' | 'shift';

/**
 * Multi-touch on-screen controls + keyboard. Each button tracks its own pointers,
 * so steering and throttle can be held at the same time.
 */
export class Controls implements ControlSource {
  readonly root: HTMLElement;
  private pressed = new Set<Btn>();
  private keys = new Set<string>();
  private shiftQueued = false;
  private pointers = new Map<number, Btn>();

  constructor(private mode: 'circuit' | 'drag', layout: 'right' | 'left', private haptics: boolean) {
    const btns = mode === 'drag'
      ? [['gas', ICONS.pedal, 'GAS'], ['shift', ICONS.shift, 'SHIFT']]
      : [['left', ICONS.left, ''], ['right', ICONS.right, ''], ['gas', ICONS.pedal, 'GAS'], ['brake', ICONS.brakePedal, 'BREMSE'], ['hand', ICONS.handbrake, 'HAND']];
    this.root = document.createElement('div');
    this.root.className = `controls ${layout === 'left' ? 'lefty' : ''}`;
    this.root.innerHTML = btns.map(([id, icon, label]) => `<div class="ctrl ${id}" data-btn="${id}">${icon}${label ? `<span class="lbl">${label}</span>` : ''}</div>`).join('');
    if (mode === 'drag') {
      // in drag mode the gas pedal sits where the steering buttons would be for one-thumb play
      const gas = this.root.querySelector<HTMLElement>('.ctrl.gas')!;
      gas.style.cssText = layout === 'left'
        ? 'right:calc(var(--safe-right) + 14px);left:auto;width:110px;height:150px;'
        : 'left:calc(var(--safe-left) + 14px);right:auto;width:110px;height:150px;';
      const shift = this.root.querySelector<HTMLElement>('.ctrl.shift')!;
      shift.style.cssText = layout === 'left'
        ? 'left:calc(var(--safe-left) + 14px);right:auto;'
        : 'right:calc(var(--safe-right) + 14px);left:auto;';
    }
    this.root.addEventListener('pointerdown', this.onDown);
    this.root.addEventListener('pointerup', this.onUp);
    this.root.addEventListener('pointercancel', this.onUp);
    this.root.addEventListener('lostpointercapture', this.onUp);
    this.root.addEventListener('contextmenu', (e) => e.preventDefault());
    window.addEventListener('keydown', this.onKey);
    window.addEventListener('keyup', this.onKeyUp);
    window.addEventListener('blur', this.reset);
  }

  private onDown = (e: PointerEvent): void => {
    const el = (e.target as HTMLElement).closest<HTMLElement>('[data-btn]');
    if (!el) return;
    e.preventDefault();
    el.setPointerCapture(e.pointerId);
    const b = el.dataset.btn as Btn;
    this.pointers.set(e.pointerId, b);
    this.pressed.add(b);
    if (b === 'shift') this.shiftQueued = true;
    el.classList.add('on');
    if (this.haptics) navigator.vibrate?.(8);
  };

  private onUp = (e: PointerEvent): void => {
    const b = this.pointers.get(e.pointerId);
    if (!b) return;
    this.pointers.delete(e.pointerId);
    if (![...this.pointers.values()].includes(b)) {
      this.pressed.delete(b);
      this.root.querySelector(`[data-btn="${b}"]`)?.classList.remove('on');
    }
  };

  private onKey = (e: KeyboardEvent): void => {
    if (e.repeat) return;
    const k = e.key.toLowerCase();
    if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(k)) e.preventDefault();
    this.keys.add(k);
    if (this.mode === 'drag' && (k === 'e' || k === 'shift' || k === ' ' || k === 'arrowright' || k === 'd')) this.shiftQueued = true;
  };

  private onKeyUp = (e: KeyboardEvent): void => {
    this.keys.delete(e.key.toLowerCase());
  };

  private reset = (): void => {
    this.keys.clear();
    this.pressed.clear();
    this.pointers.clear();
    this.root.querySelectorAll('.on').forEach((x) => x.classList.remove('on'));
  };

  private key(...names: string[]): boolean {
    return names.some((n) => this.keys.has(n));
  }

  read(): CarInput {
    const left = this.pressed.has('left') || this.key('arrowleft', 'a');
    const right = this.pressed.has('right') || this.key('arrowright', 'd');
    const gas = this.pressed.has('gas') || this.key('arrowup', 'w');
    const brake = this.pressed.has('brake') || this.key('arrowdown', 's');
    return {
      throttle: gas ? 1 : 0,
      brake: brake ? 1 : 0,
      steer: this.mode === 'drag' ? 0 : (right ? 1 : 0) - (left ? 1 : 0),
      handbrake: this.mode === 'drag' ? false : this.pressed.has('hand') || this.key(' '),
    };
  }

  consumeShift(): boolean {
    const s = this.shiftQueued;
    this.shiftQueued = false;
    return s;
  }

  destroy(): void {
    window.removeEventListener('keydown', this.onKey);
    window.removeEventListener('keyup', this.onKeyUp);
    window.removeEventListener('blur', this.reset);
    this.root.remove();
  }
}
