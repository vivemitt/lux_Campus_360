import {html, svg, css, nothing} from 'lit';
import {customElement, property, state, query} from 'lit/decorators.js';
import {classMap} from 'lit/directives/class-map.js';
import {repeat} from 'lit/directives/repeat.js';
import {styleMap} from 'lit/directives/style-map.js';
import {AIUXElement} from '@servicenow/aiux/aiux-components-core';
import {i18n} from '@servicenow/aiux/aiux-services';
import {buildScene, project, roomBounds, SCENE_WIDTH as W, SCENE_HEIGHT as H} from '../data/campus-scene.js';
import {ciTypeLabel, statusLabel, roomLabel} from './campus-labels.js';
import './campus-ci-card.js';

const SCENE = buildScene();
const CARD_W = 340;
const ZOOM_MIN = 0.75;
const ZOOM_MAX = 4;
const PAN_STEP = 60;

/**
 * Interactive isometric floor plan with CI status markers.
 *
 * Owns the pan/zoom transform. Selection is controlled by the parent through
 * `selectedCiId`; marker clicks emit `campus-map:select`.
 *
 * @fires campus-map:select - detail: {ciId: string | null}
 * @fires campus-map:view-change - detail: {zoomed: boolean, roomId: string | null}
 *
 * `impactFocus` (a CI id with a direct issue) highlights that CI, its
 * downstream dependants and the relationship lines between them; everything
 * else is dimmed. `filter` changes marker visibility only.
 */
@customElement('x-vmk-campus-360-e-floor-plan')
export default class CampusFloorPlan extends AIUXElement {
  @property({attribute: false}) store = null;
  @property({type: String}) selectedCiId = '';
  /** Bumped by the parent whenever the store changes, to trigger a re-render. */
  @property({type: Number}) version = 0;
  @property({type: Number}) now = 0;
  /** all | infrastructure | endpoint | impacted */
  @property({type: String}) filter = 'all';
  @property({type: String}) impactFocus = '';

  @state() _s = 1;
  @state() _tx = 0;
  @state() _ty = 0;
  @state() _fit = 1;
  @state() _vw = 0;
  @state() _vh = 0;
  @state() _animate = false;
  @state() _dragging = false;
  @state() _focusRoom = null;
  @state() _hoverRoom = null;

  @query('.viewport') _viewport;

  _drag = null;
  _suppressClick = false;
  _ro = null;
  _animTimer = null;

  static styles = css`
    :host {
      display: block;
      position: absolute;
      inset: 0;
      --c360-impacted: #ea580c;
    }
    .viewport {
      position: absolute;
      inset: 0;
      overflow: hidden;
      cursor: grab;
      touch-action: none;
      outline: none;
      background:
        radial-gradient(ellipse at 50% 45%, var(--color-base-100, #ffffff) 0%, transparent 70%),
        var(--color-base-200, #f2f1ed);
    }
    .viewport:focus-visible {
      box-shadow: inset 0 0 0 3px var(--color-primary, #032d42);
    }
    .viewport.dragging {
      cursor: grabbing;
    }
    .stage {
      position: absolute;
      left: 0;
      top: 0;
      transform-origin: 0 0;
      will-change: transform;
    }
    .stage.animate {
      transition: transform var(--duration-3xl, 500ms) var(--ease-medium-accel, cubic-bezier(0.3, 0, 0.29, 1));
    }
    .stage svg {
      display: block;
      overflow: visible;
    }
    .floor {
      transition: fill var(--duration-sm, 200ms) linear;
      cursor: pointer;
    }
    .room-focus {
      fill: var(--color-primary, #032d42);
      fill-opacity: 0.08;
      stroke: var(--color-primary, #032d42);
      stroke-opacity: 0.55;
      stroke-width: 2;
      pointer-events: none;
    }
    .room-hover {
      fill: var(--color-primary, #032d42);
      fill-opacity: 0.04;
      pointer-events: none;
    }
    .no-pe {
      pointer-events: none;
    }
    .dep {
      fill: none;
      stroke-linecap: round;
      vector-effect: non-scaling-stroke;
      transition: opacity var(--duration-md, 250ms) linear;
    }
    .dep.idle {
      stroke: var(--color-text-tertiary, #656462);
      stroke-width: 1;
      stroke-dasharray: 1 4;
      opacity: 0.35;
    }
    .dep.flow {
      stroke-width: 1.8;
      stroke-dasharray: 5 6;
      opacity: 0.7;
      animation: flow 1.4s linear infinite;
    }
    .dep.focus {
      stroke-width: 2.6;
      opacity: 0.95;
    }
    .dep.dim {
      opacity: 0.1;
    }
    .dep.critical {
      stroke: var(--color-error, #be0003);
    }
    .dep.warning {
      stroke: var(--color-warning, #f2b01e);
    }
    .dep.impacted {
      stroke: var(--c360-impacted);
    }
    @keyframes flow {
      to {
        stroke-dashoffset: -22;
      }
    }

    /* ── HTML overlays inside the stage (counter-scaled) ── */
    .pin {
      position: absolute;
      width: 0;
      height: 0;
    }
    .pin > * {
      position: absolute;
      transform: translate(-50%, -50%) scale(var(--inv, 1));
    }
    .marker {
      width: 30px;
      height: 30px;
      border-radius: 9999px;
      border: 2px solid var(--color-base-100, #fff);
      display: grid;
      place-items: center;
      cursor: pointer;
      color: #fff;
      box-shadow: 0 2px 6px rgb(0 0 0 / 0.25);
      transition: box-shadow var(--duration-sm, 200ms) linear;
      padding: 0;
    }
    .marker.healthy {
      background: var(--color-success, #16a34a);
    }
    .marker.warning {
      background: var(--color-warning, #f2b01e);
    }
    .marker.critical {
      background: var(--color-error, #be0003);
    }
    .marker.impacted {
      background: var(--c360-impacted);
      border-style: dashed;
    }
    .pin.dim {
      opacity: 0.35;
    }
    .pin {
      transition: opacity var(--duration-md, 250ms) linear;
    }
    .marker.highlight {
      box-shadow: 0 0 0 3px color-mix(in srgb, var(--c360-impacted) 45%, transparent), 0 3px 10px rgb(0 0 0 / 0.3);
    }
    .marker:hover {
      box-shadow: 0 0 0 4px rgb(255 255 255 / 0.7), 0 3px 10px rgb(0 0 0 / 0.3);
    }
    .marker:focus-visible {
      outline: 3px solid var(--color-primary, #032d42);
      outline-offset: 3px;
    }
    .marker.selected {
      box-shadow: 0 0 0 4px var(--color-primary, #032d42), 0 3px 10px rgb(0 0 0 / 0.3);
    }
    .pulse {
      width: 30px;
      height: 30px;
      border-radius: 9999px;
      pointer-events: none;
      animation: pulse 1.8s var(--ease-enter, ease-out) infinite;
    }
    .pulse.impacted {
      background: var(--c360-impacted);
      animation-duration: 3.4s;
    }
    .pulse.warning {
      background: var(--color-warning, #f2b01e);
      animation-duration: 2.6s;
    }
    .pulse.critical {
      background: var(--color-error, #be0003);
    }
    @keyframes pulse {
      from {
        transform: translate(-50%, -50%) scale(calc(var(--inv, 1) * 1));
        opacity: 0.55;
      }
      to {
        transform: translate(-50%, -50%) scale(calc(var(--inv, 1) * 2.4));
        opacity: 0;
      }
    }
    .stem {
      width: 2px;
      height: 14px;
      background: rgb(30 41 59 / 0.35);
      transform: translate(-50%, 0) scale(var(--inv, 1));
      transform-origin: top center;
      pointer-events: none;
    }
    .room-label {
      white-space: nowrap;
      font-size: 11px;
      font-weight: 600;
      letter-spacing: 0.02em;
      padding: 3px 9px;
      border-radius: 9999px;
      border: 1px solid var(--color-base-300, #e5e7eb);
      background: rgb(255 255 255 / 0.88);
      color: var(--color-text-secondary, #4d4c4a);
      cursor: pointer;
      box-shadow: 0 1px 3px rgb(0 0 0 / 0.08);
      transition: background-color var(--duration-sm, 200ms) linear, color var(--duration-sm, 200ms) linear;
    }
    .room-label:hover,
    .room-label.active {
      background: var(--color-primary, #032d42);
      border-color: var(--color-primary, #032d42);
      color: var(--color-primary-content, #fff);
    }
    .room-label:focus-visible {
      outline: 3px solid var(--color-primary, #032d42);
      outline-offset: 2px;
    }

    .card-wrap {
      position: absolute;
      left: 0;
      top: 0;
      width: min(${CARD_W}px, calc(100% - 32px));
      z-index: 5;
      animation: card-in var(--duration-lg, 300ms) var(--ease-enter, ease-out);
    }
    .card-wrap.animate {
      transition: transform var(--duration-3xl, 500ms) var(--ease-medium-accel, cubic-bezier(0.3, 0, 0.29, 1));
    }
    @keyframes card-in {
      from {
        opacity: 0;
      }
      to {
        opacity: 1;
      }
    }

    @media (prefers-reduced-motion: reduce) {
      .stage.animate,
      .card-wrap.animate {
        transition: none;
      }
      .dep.flow,
      .pulse {
        animation: none;
      }
      .pulse {
        display: none;
      }
      .card-wrap {
        animation: none;
      }
    }
    @media (forced-colors: active) {
      .marker {
        forced-color-adjust: none;
        border-color: CanvasText;
      }
      .marker:focus-visible,
      .room-label:focus-visible {
        outline-color: Highlight;
      }
      .room-label {
        border-color: ButtonBorder;
      }
    }
  `;

  disconnectedCallback() {
    super.disconnectedCallback();
    this._ro?.disconnect();
    this._viewport?.removeEventListener('wheel', this._onWheel);
    clearTimeout(this._animTimer);
  }

  firstUpdated() {
    this._viewport.addEventListener('wheel', this._onWheel, {passive: false});
    this._ro = new ResizeObserver(() => this._measure());
    this._ro.observe(this._viewport);
    this._measure(true);
  }

  willUpdate(changed) {
    if (changed.has('selectedCiId') && this._vw) {
      const ci = this.selectedCiId && this.store?.getCi(this.selectedCiId);
      if (ci) this.zoomToRoom(ci.room, true);
    }
  }

  updated(changed) {
    if (changed.has('selectedCiId') && changed.get('selectedCiId') && !this.selectedCiId) {
      // Card closed → return focus to the marker that opened it.
      const prev = changed.get('selectedCiId');
      this.renderRoot.querySelector(`[data-ci="${prev}"]`)?.focus({preventScroll: true});
    }
  }

  // ── Public API ────────────────────────────────────────────────────────
  get zoomed() {
    return this._s > this._fit * 1.05 || Boolean(this._focusRoom);
  }

  resetView() {
    this._focusRoom = null;
    this._setTransform(this._fit, (this._vw - W * this._fit) / 2, (this._vh - H * this._fit) / 2, true);
  }

  zoomBy(factor, cx = this._vw / 2, cy = this._vh / 2, animate = true) {
    const ns = this._clampScale(this._s * factor);
    const k = ns / this._s;
    this._setTransform(ns, cx - (cx - this._tx) * k, cy - (cy - this._ty) * k, animate);
  }

  zoomToRoom(roomId, withCard = false) {
    const room = this.store?.getRoom(roomId);
    if (!room) return;
    const b = roomBounds(room);
    const narrow = this._vw < 720;
    const reserve = withCard && !narrow ? CARD_W + 40 : 0;
    const availW = Math.max(200, this._vw - reserve);
    const availH = narrow && withCard ? this._vh * 0.45 : this._vh;
    const s = this._clampScale(Math.min((availW * 0.78) / b.w, (availH * 0.72) / b.h, this._fit * 3.2));
    const cx = availW / 2;
    const cy = availH / 2;
    this._focusRoom = roomId;
    this._setTransform(Math.max(s, this._fit * 1.25), 0, 0, true, () => {
      const ss = this._s;
      return [cx - (b.x + b.w / 2) * ss, cy - (b.y + b.h / 2) * ss];
    });
  }

  // ── Internals ─────────────────────────────────────────────────────────
  _clampScale(s) {
    return Math.min(this._fit * ZOOM_MAX, Math.max(this._fit * ZOOM_MIN, s));
  }

  _setTransform(s, tx, ty, animate, computeT) {
    this._s = s;
    [this._tx, this._ty] = computeT ? computeT() : [tx, ty];
    this._animate = animate;
    clearTimeout(this._animTimer);
    if (animate) this._animTimer = setTimeout(() => (this._animate = false), 560);
    this.dispatchEvent(
      new CustomEvent('campus-map:view-change', {
        detail: {zoomed: this.zoomed, roomId: this._focusRoom},
        bubbles: true,
        composed: true
      })
    );
  }

  _measure(initial = false) {
    const r = this._viewport.getBoundingClientRect();
    if (!r.width || !r.height) return;
    const wasZoomed = !initial && this.zoomed;
    this._vw = r.width;
    this._vh = r.height;
    this._fit = Math.min(r.width / W, r.height / H) * 0.97;
    const ci = this.selectedCiId && this.store?.getCi(this.selectedCiId);
    if (ci) this.zoomToRoom(ci.room, true);
    else if (wasZoomed && this._focusRoom) this.zoomToRoom(this._focusRoom);
    else this.resetView();
    this._animate = false;
  }

  _onWheel = e => {
    if (e.composedPath().some(n => n.classList?.contains('card-wrap'))) return;
    e.preventDefault();
    const r = this._viewport.getBoundingClientRect();
    const factor = Math.exp(-e.deltaY * (e.deltaMode === 1 ? 0.05 : 0.0018));
    this.zoomBy(factor, e.clientX - r.left, e.clientY - r.top, false);
  };

  _onPointerDown = e => {
    if (e.button !== 0) return;
    if (e.composedPath().some(n => n.classList?.contains('no-pan'))) return;
    this._drag = {id: e.pointerId, x: e.clientX, y: e.clientY, tx: this._tx, ty: this._ty, moved: false};
    this._suppressClick = false;
  };

  _onPointerMove = e => {
    const d = this._drag;
    if (!d || d.id !== e.pointerId) return;
    const dx = e.clientX - d.x;
    const dy = e.clientY - d.y;
    if (!d.moved && Math.hypot(dx, dy) < 4) return;
    if (!d.moved) {
      d.moved = true;
      this._dragging = true;
      this._viewport.setPointerCapture(e.pointerId);
    }
    this._animate = false;
    this._tx = d.tx + dx;
    this._ty = d.ty + dy;
  };

  _onPointerUp = e => {
    const d = this._drag;
    if (!d || d.id !== e.pointerId) return;
    if (d.moved) {
      this._suppressClick = true;
      this._viewport.releasePointerCapture?.(e.pointerId);
      this.dispatchEvent(new CustomEvent('campus-map:view-change', {detail: {zoomed: true, roomId: this._focusRoom}, bubbles: true, composed: true}));
    }
    this._drag = null;
    this._dragging = false;
  };

  _onKeyDown = e => {
    if (e.target !== this._viewport) return;
    const map = {
      ArrowLeft: [PAN_STEP, 0],
      ArrowRight: [-PAN_STEP, 0],
      ArrowUp: [0, PAN_STEP],
      ArrowDown: [0, -PAN_STEP]
    };
    if (map[e.key]) {
      e.preventDefault();
      const [dx, dy] = map[e.key];
      this._setTransform(this._s, this._tx + dx, this._ty + dy, true);
    } else if (e.key === '+' || e.key === '=') {
      e.preventDefault();
      this.zoomBy(1.25);
    } else if (e.key === '-' || e.key === '_') {
      e.preventDefault();
      this.zoomBy(0.8);
    }
  };

  _onFloorClick = e => {
    if (this._suppressClick) return;
    const roomId = e.currentTarget.dataset.room;
    if (roomId && roomId !== 'corridor') this._selectRoom(roomId);
  };

  _selectRoom(roomId) {
    this.dispatchEvent(new CustomEvent('campus-map:select', {detail: {ciId: null}, bubbles: true, composed: true}));
    this.zoomToRoom(roomId);
  }

  _onRoomLabelClick = e => {
    this._selectRoom(e.currentTarget.dataset.room);
  };

  _onMarkerClick = e => {
    const ciId = e.currentTarget.dataset.ci;
    this.dispatchEvent(new CustomEvent('campus-map:select', {detail: {ciId}, bubbles: true, composed: true}));
  };

  _onCardClose = () => {
    this.dispatchEvent(new CustomEvent('campus-map:select', {detail: {ciId: null}, bubbles: true, composed: true}));
  };

  // ── Rendering ─────────────────────────────────────────────────────────
  _renderPolys(polys) {
    return polys.map(p => {
      if (p.circle) return svg`<circle cx=${p.cx} cy=${p.cy} r=${p.r} fill=${p.fill}></circle>`;
      if (p.line) return svg`<line x1=${p.a[0]} y1=${p.a[1]} x2=${p.b[0]} y2=${p.b[1]} stroke="#c7ccd3" stroke-width="0.8"></line>`;
      return svg`<polygon points=${p.points} fill=${p.fill} stroke=${p.stroke ?? 'none'} stroke-width="0.6" stroke-linejoin="round"></polygon>`;
    });
  }

  /** Visible markers for the current filter (selection always stays visible). */
  _isVisible(ci) {
    if (ci.id === this.selectedCiId) return true;
    switch (this.filter) {
      case 'infrastructure':
        return ci.category === 'infrastructure';
      case 'endpoint':
        return ci.category === 'endpoint';
      case 'impacted':
        return ci.status !== 'healthy';
      default:
        return true;
    }
  }

  /** Ids highlighted by the current impact focus (source + downstream). */
  _focusSet() {
    if (!this.impactFocus || !this.store) return null;
    return new Set([this.impactFocus, ...this.store.getDownstream(this.impactFocus)]);
  }

  _renderDeps() {
    const store = this.store;
    if (!store) return nothing;
    const key = r => `${r.source}>${r.target}`;
    const focusEdges = this.impactFocus ? new Set(store.getImpactEdges(this.impactFocus).map(key)) : null;
    const activeEdges = new Set(store.getActiveSources().flatMap(id => store.getImpactEdges(id).map(key)));
    const focusStatus = this.impactFocus ? store.getCi(this.impactFocus)?.status : null;
    return store.relationships.map(r => {
      const from = store.getCi(r.target); // provider
      const to = store.getCi(r.source); // dependant
      if (!from || !to || !this._isVisible(from) || !this._isVisible(to)) return nothing;
      const k = key(r);
      const inFocus = focusEdges?.has(k);
      const active = !focusEdges && activeEdges.has(k);
      const tone = inFocus ? focusStatus : from.status === 'healthy' ? 'impacted' : from.status;
      const [x1, y1] = project(from.pos.x, from.pos.y, from.pos.z);
      const [x2, y2] = project(to.pos.x, to.pos.y, to.pos.z);
      const lift = 18 + Math.hypot(x2 - x1, y2 - y1) * 0.12;
      const mx = (x1 + x2) / 2;
      const my = Math.min(y1, y2) - lift;
      return svg`<path class=${classMap({
        dep: true,
        flow: inFocus || active,
        focus: Boolean(inFocus),
        idle: !inFocus && !active,
        dim: Boolean(focusEdges) && !inFocus,
        [tone]: inFocus || active
      })} d="M${x1.toFixed(1)},${y1.toFixed(1)} Q${mx.toFixed(1)},${my.toFixed(1)} ${x2.toFixed(1)},${y2.toFixed(1)}"></path>`;
    });
  }

  _renderSvg() {
    const focus = this._focusRoom && SCENE.floors.find(f => f.id === this._focusRoom);
    const hover = this._hoverRoom && this._hoverRoom !== this._focusRoom && SCENE.floors.find(f => f.id === this._hoverRoom);
    return html`
      <svg width=${W} height=${H} viewBox="0 0 ${W} ${H}" aria-hidden="true" focusable="false">
        <defs>
          <filter id="c360-shadow" x="-10%" y="-10%" width="120%" height="130%">
            <feDropShadow dx="0" dy="14" stdDeviation="14" flood-color="#1e293b" flood-opacity="0.16"></feDropShadow>
          </filter>
        </defs>
        <g filter="url(#c360-shadow)">${this._renderPolys(SCENE.slab)}</g>
        <g>
          ${SCENE.floors.map(
            f => svg`<polygon class="floor" data-room=${f.id} points=${f.points} fill=${f.fill}
              stroke="#d3cfc6" stroke-width="0.6"
              @click=${this._onFloorClick}
              @pointerenter=${() => (this._hoverRoom = f.id)}
              @pointerleave=${() => (this._hoverRoom = null)}></polygon>`
          )}
          ${hover ? svg`<polygon class="room-hover" points=${hover.points}></polygon>` : nothing}
          ${focus ? svg`<polygon class="room-focus" points=${focus.points}></polygon>` : nothing}
        </g>
        <g class="no-pe">${this._renderPolys(SCENE.back)}</g>
        ${SCENE.rooms.map(r => svg`<g class="no-pe">${this._renderPolys(r.polys)}</g>`)}
        <g class="no-pe">${this._renderPolys(SCENE.front)}</g>
        <g class="no-pe">${this._renderDeps()}</g>
      </svg>
    `;
  }

  _renderRoomLabels() {
    const rooms = (this.store?.rooms ?? []).filter(r => !r.hidden);
    return rooms.map(room => {
      const [lx, ly] = project(room.x + room.w / 2, room.y + room.d - 0.9, 0);
      return html`<div class="pin" style=${styleMap({left: `${lx}px`, top: `${ly}px`})}>
        <button
          type="button"
          class=${classMap({'room-label': true, 'no-pan': true, active: this._focusRoom === room.id})}
          data-room=${room.id}
          aria-label=${i18n.getMessage('Zoom to {0}', [roomLabel(room.id)])}
          @click=${this._onRoomLabelClick}
        >
          ${roomLabel(room.id)}
        </button>
      </div>`;
    });
  }

  _renderMarkers() {
    const cis = (this.store?.cis ?? []).filter(ci => this._isVisible(ci));
    const focus = this._focusSet();
    return repeat(
      cis,
      ci => ci.id,
      ci => {
        const [mx, my] = project(ci.pos.x, ci.pos.y, ci.pos.z);
        const selected = ci.id === this.selectedCiId;
        const inFocus = focus?.has(ci.id);
        return html`<div class=${classMap({pin: true, dim: Boolean(focus) && !inFocus && !selected})} style=${styleMap({left: `${mx}px`, top: `${my}px`})}>
          ${ci.status !== 'healthy' ? html`<span class="pulse ${ci.status}"></span>` : nothing}
          <span class="stem"></span>
          <button
            type="button"
            class=${classMap({marker: true, 'no-pan': true, [ci.status]: true, selected, highlight: Boolean(inFocus) && !selected})}
            data-ci=${ci.id}
            aria-label=${i18n.getMessage('{0}, {1}, {2}, {3}', [ci.name, ciTypeLabel(ci.type), statusLabel(ci.status), roomLabel(ci.room)])}
            aria-expanded=${selected ? 'true' : 'false'}
            @click=${this._onMarkerClick}
          >
            ${this._markerGlyph(ci.type)}
          </button>
        </div>`;
      }
    );
  }

  _markerGlyph(type) {
    const paths = {
      server: svg`<rect x="3" y="2.5" width="10" height="4" rx="1"></rect><rect x="3" y="9.5" width="10" height="4" rx="1"></rect>`,
      switch: svg`<rect x="2" y="5" width="12" height="6" rx="1.2"></rect><path d="M5 8h1M8 8h1M11 8h1"></path>`,
      access_point: svg`<path d="M3 7a7 7 0 0 1 10 0M5.2 9.2a4 4 0 0 1 5.6 0"></path><circle cx="8" cy="11.8" r="1"></circle>`,
      projector: svg`<rect x="2" y="5" width="12" height="6.5" rx="1.5"></rect><circle cx="10.5" cy="8.2" r="1.8"></circle>`,
      workstation: svg`<rect x="2.5" y="2.5" width="11" height="7.5" rx="1"></rect><path d="M6 13.5h4M8 10v3.5"></path>`,
      workstation_group: svg`<rect x="1.5" y="3" width="7" height="5" rx="0.8"></rect><rect x="7.5" y="7" width="7" height="5" rx="0.8"></rect>`,
      firewall: svg`<path d="M8 2l5 2v4c0 3-2.2 5-5 6-2.8-1-5-3-5-6V4z"></path>`,
      av_controller: svg`<rect x="2" y="3" width="12" height="10" rx="1.5"></rect><circle cx="6" cy="8" r="1.6"></circle><path d="M10 6.5h2M10 9.5h2"></path>`,
      audio_processor: svg`<path d="M3 6.5h2.5L9 3.5v9L5.5 9.5H3z"></path><path d="M11.5 6a3 3 0 0 1 0 4"></path>`,
      lecture_capture: svg`<rect x="2" y="4.5" width="8.5" height="7" rx="1.2"></rect><path d="M10.5 7l3.5-2v6l-3.5-2"></path>`,
      display: svg`<rect x="1.5" y="3" width="13" height="8" rx="1"></rect><path d="M8 11v2.5M5.5 13.5h5"></path>`,
      printer: svg`<path d="M4.5 6V2.5h7V6"></path><rect x="2" y="6" width="12" height="5" rx="1"></rect><path d="M4.5 9.5h7v4h-7z"></path>`,
      kiosk: svg`<rect x="4" y="1.5" width="8" height="8" rx="1"></rect><path d="M8 9.5v4M5 14.5h6"></path>`
    };
    return html`<svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6"
      stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths[type]}</svg>`;
  }

  _renderCard() {
    const ci = this.selectedCiId && this.store?.getCi(this.selectedCiId);
    if (!ci) return nothing;
    const [px, py] = project(ci.pos.x, ci.pos.y, ci.pos.z);
    const sx = this._tx + px * this._s;
    const sy = this._ty + py * this._s;
    const cardW = Math.min(CARD_W, this._vw - 32);
    let left;
    let top;
    if (this._vw < 720) {
      left = 16;
      top = Math.max(16, this._vh * 0.45);
    } else {
      left = sx + 36 + cardW < this._vw - 16 ? sx + 36 : sx - 36 - cardW;
      left = Math.max(16, Math.min(left, this._vw - cardW - 16));
      top = Math.max(16, Math.min(sy - 90, this._vh - 460));
    }
    const st = this.store;
    const brief = id => {
      const c = st.getCi(id);
      return {id: c.id, name: c.name, status: c.status};
    };
    const maxHeight = Math.max(200, this._vh - top - 16);
    return html`<div
      class=${classMap({'card-wrap': true, 'no-pan': true, animate: this._animate})}
      style=${styleMap({transform: `translate(${left}px, ${top}px)`, maxHeight: `${maxHeight}px`})}
    >
      <x-vmk-campus-360-e-ci-card
        .ci=${ci}
        .room=${st.getRoom(ci.room)}
        .incidents=${st.getIncidentsForCi(ci.id)}
        .dependsOn=${st.getDependsOn(ci.id).map(brief)}
        .usedBy=${st.getUsedBy(ci.id).map(brief)}
        .impactSources=${st.getImpactSources(ci.id).map(brief)}
        .downstreamCount=${st.getDownstream(ci.id).length}
        .maxHeight=${maxHeight}
        .now=${this.now}
        @campus-card:close=${this._onCardClose}
      ></x-vmk-campus-360-e-ci-card>
    </div>`;
  }

  render() {
    return html`
      <div
        class=${classMap({viewport: true, dragging: this._dragging})}
        tabindex="0"
        role="region"
        aria-roledescription=${i18n.getMessage('interactive map')}
        aria-label=${i18n.getMessage('Campus floor plan. Use arrow keys to pan and plus or minus to zoom.')}
        @pointerdown=${this._onPointerDown}
        @pointermove=${this._onPointerMove}
        @pointerup=${this._onPointerUp}
        @pointercancel=${this._onPointerUp}
        @keydown=${this._onKeyDown}
      >
        <div
          class=${classMap({stage: true, animate: this._animate})}
          style=${styleMap({
            width: `${W}px`,
            height: `${H}px`,
            transform: `translate(${this._tx}px, ${this._ty}px) scale(${this._s})`,
            '--inv': String(1 / this._s)
          })}
        >
          ${this._renderSvg()} ${this._renderRoomLabels()} ${this._renderMarkers()}
        </div>
        ${this._renderCard()}
      </div>
    `;
  }
}
