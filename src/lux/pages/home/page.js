import {html, css, nothing, isServer} from 'lit';
import {customElement, state, query} from 'lit/decorators.js';
import {AIUXElement} from '@servicenow/aiux/aiux-components-core';
import {i18n} from '@servicenow/aiux/aiux-services';
import '@servicenow/aiux/aiux-components-icon';
import {setDocumentTitle} from '../../utils/document-title.js';
import {campusStore} from './data/campus-store.js';
import {roomLabel, impactLabel, statusLabel} from './components/campus-labels.js';
import './components/campus-floor-plan.js';
import './components/campus-kpi-tile.js';
import './components/campus-activity-feed.js';
import './components/campus-impact-card.js';

@customElement('x-vmk-campus-360-e-home-page')
export default class HomePage extends AIUXElement {
  static styles = css`
    :host {
      display: block;
      container-type: inline-size;
    }
    .shell {
      position: relative;
      height: calc(100dvh - var(--c360-top, 56px));
      min-height: 420px;
      overflow: hidden;
    }
    .overlay {
      position: absolute;
      z-index: 4;
    }
    .glass {
      backdrop-filter: blur(10px);
      background: rgb(255 255 255 / 0.9);
    }
    .title {
      top: 16px;
      left: 16px;
      max-width: calc(100% - 32px);
    }
    .kpis {
      top: 16px;
      right: 16px;
      display: grid;
      grid-template-columns: repeat(3, minmax(150px, 190px));
      gap: 10px;
    }
    .feed {
      left: 16px;
      bottom: 16px;
      width: min(330px, calc(100% - 32px));
    }
    .controls {
      right: 16px;
      bottom: 16px;
      display: flex;
      flex-direction: column;
      align-items: flex-end;
      gap: 10px;
    }
    .impact {
      top: 84px;
      left: 16px;
      width: min(300px, calc(100% - 32px));
    }
    .filters {
      display: flex;
      flex-wrap: wrap;
      justify-content: flex-end;
    }
    .filter-btn[aria-pressed='true'] {
      background: var(--color-primary, #032d42);
      color: var(--color-primary-content, #fff);
    }
    .filter-btn:focus-visible {
      outline: 3px solid var(--color-primary, #032d42);
      outline-offset: 2px;
    }
    .legend-dot.impacted {
      background: #ea580c;
    }
    .back {
      left: 50%;
      top: 16px;
      transform: translateX(-50%);
      animation: drop var(--duration-lg, 300ms) var(--ease-enter, ease-out);
    }
    @keyframes drop {
      from {
        opacity: 0;
      }
      to {
        opacity: 1;
      }
    }
    .legend-dot {
      width: 9px;
      height: 9px;
      border-radius: 9999px;
      display: inline-block;
    }
    .micro {
      font-size: 11px;
      line-height: 1.3;
    }
    .zoom-btn:focus-visible,
    .back-btn:focus-visible {
      outline: 3px solid var(--color-primary, #032d42);
      outline-offset: 2px;
    }
    /* Medium widths: KPIs drop below the title; feed stays bottom-left. */
    @container (max-width: 1100px) {
      .kpis {
        top: 92px;
        left: 16px;
        right: auto;
        grid-template-columns: repeat(3, minmax(120px, 170px));
      }
      .back {
        top: auto;
        bottom: 16px;
      }
      .impact {
        top: 172px;
      }
    }
    @container (max-width: 640px) {
      .kpis {
        top: 84px;
        grid-template-columns: repeat(3, minmax(0, 1fr));
        right: 16px;
        gap: 6px;
      }
      .legend {
        display: none;
      }
      .impact {
        top: 160px;
      }
      .back {
        bottom: auto;
        top: 16px;
        left: auto;
        right: 16px;
        transform: none;
      }
    }
    @media (prefers-reduced-motion: reduce) {
      .back {
        animation: none;
      }
    }
    @media (forced-colors: active) {
      .glass {
        border: 1px solid CanvasText;
      }
      .zoom-btn {
        border: 1px solid ButtonBorder;
      }
      .legend-dot {
        forced-color-adjust: none;
      }
    }
  `;

  @state() _selectedCiId = '';
  @state() _zoomed = false;
  @state() _now = campusStore.loadedAt;
  @state() _events = campusStore.events;
  @state() _announce = '';
  @state() _version = 0;
  @state() _filter = 'all';
  /** CI id with a direct issue whose downstream impact is highlighted. */
  @state() _impactFocus = '';

  @query('x-vmk-campus-360-e-floor-plan') _plan;

  _unsub = null;
  _clock = null;

  connectedCallback() {
    super.connectedCallback();
    if (!isServer) {
      this._unsub = campusStore.subscribe(store => {
        this._events = store.events;
        this._now = Date.now();
        this._version += 1;
      });
      campusStore.startSimulation();
      this._clock = setInterval(() => (this._now = Date.now()), 30000);
      window.addEventListener('resize', this._measureTop);
      document.addEventListener('keydown', this._onDocKeyDown);
    }
  }

  disconnectedCallback() {
    super.disconnectedCallback();
    this._unsub?.();
    campusStore.stopSimulation();
    clearInterval(this._clock);
    window.removeEventListener('resize', this._measureTop);
    document.removeEventListener('keydown', this._onDocKeyDown);
  }

  firstUpdated() {
    setDocumentTitle(i18n.getMessage('Campus 360'));
    this._measureTop();
  }

  _measureTop = () => {
    const top = Math.max(0, this.getBoundingClientRect().top + window.scrollY);
    this.style.setProperty('--c360-top', `${top}px`);
  };

  _onDocKeyDown = e => {
    if (e.key === 'Escape' && (this._selectedCiId || this._zoomed)) this._backToOverview();
  };

  _onSelect = e => this._selectCi(e.detail.ciId || '');

  _selectCi(ciId) {
    this._selectedCiId = ciId;
    const ci = ciId && campusStore.getCi(ciId);
    if (!ci) return;
    // Selecting a CI with its own issue focuses its impact; selecting an
    // impacted CI focuses (one of) its upstream sources.
    if (ci.status === 'critical' || ci.status === 'warning') {
      this._impactFocus = ci.id;
    } else if (ci.status === 'impacted') {
      const sources = campusStore.getImpactSources(ci.id);
      if (!sources.includes(this._impactFocus)) this._impactFocus = sources[0] ?? '';
    }
    const room = campusStore.getRoom(ci.room);
    this._announce = i18n.getMessage('Zoomed to {0}. Showing details for {1}.', [roomLabel(room.id), ci.name]);
  }

  _onReport = e => {
    const {ciId, impact, description} = e.detail;
    const inc = campusStore.reportIssue(ciId, {impact, description});
    if (!inc) return;
    this._impactFocus = ciId;
    const n = campusStore.getImpactedFrom(ciId).length;
    this._announce = i18n.getMessage('{0} created for {1}: {2}, priority {3}. {4} devices potentially impacted.', [
      inc.number,
      campusStore.getCi(ciId).name,
      impactLabel(impact),
      inc.priority,
      n
    ]);
  };

  _onResolve = e => {
    const inc = campusStore.resolveIncident(e.detail.number);
    if (!inc) return;
    const sources = campusStore.getActiveSources();
    if (!sources.includes(this._impactFocus)) this._impactFocus = '';
    const ci = campusStore.getCi(inc.ci);
    this._announce = i18n.getMessage('{0} resolved. {1} is now {2}.', [inc.number, ci.name, statusLabel(ci.status)]);
  };

  _onFocusCi = e => this._selectCi(e.detail.ciId);

  _onImpactStep = e => {
    const sources = campusStore.getActiveSources();
    if (!sources.length) return;
    const i = Math.max(0, sources.indexOf(this._impactFocus));
    this._impactFocus = sources[(i + e.detail.delta + sources.length) % sources.length];
  };

  _onImpactClose = () => {
    this._impactFocus = '';
  };

  _onFilter = e => {
    this._filter = e.currentTarget.dataset.filter;
    const counts = this._filterCounts();
    this._announce = i18n.getMessage('{0} devices shown.', [counts[this._filter]]);
  };

  _filterCounts() {
    const cis = campusStore.cis;
    return {
      all: cis.length,
      infrastructure: cis.filter(c => c.category === 'infrastructure').length,
      endpoint: cis.filter(c => c.category === 'endpoint').length,
      impacted: cis.filter(c => c.status !== 'healthy').length
    };
  }

  _renderFilters() {
    const counts = this._filterCounts();
    const opts = [
      ['all', i18n.getMessage('All CIs')],
      ['infrastructure', i18n.getMessage('Infrastructure')],
      ['endpoint', i18n.getMessage('Endpoints')],
      ['impacted', i18n.getMessage('Impacted')]
    ];
    return html`<div class="filters glass gap-1 rounded-xl border border-base-300 p-1 shadow-sm" role="group" aria-label=${i18n.getMessage('Inventory filter')}>
      ${opts.map(
        ([key, label]) => html`<button
          type="button"
          class="filter-btn aiux-btn aiux-btn-ghost aiux-btn-xs gap-1"
          data-filter=${key}
          aria-pressed=${this._filter === key ? 'true' : 'false'}
          @click=${this._onFilter}
        >
          ${label}<span class="opacity-70">${counts[key]}</span>
        </button>`
      )}
    </div>`;
  }

  _renderImpactCard() {
    const id = this._impactFocus;
    const src = id && campusStore.getCi(id);
    if (!src || (src.status !== 'critical' && src.status !== 'warning')) return nothing;
    const sources = campusStore.getActiveSources();
    const rank = {1: 0, 2: 1, 3: 2, 4: 3};
    const incident = campusStore
      .getIncidentsForCi(id)
      .filter(i => campusStore.isActive(i))
      .sort((a, b) => rank[a.priority] - rank[b.priority])[0];
    const impacted = campusStore.getImpactedFrom(id).map(cid => {
      const c = campusStore.getCi(cid);
      return {id: c.id, name: c.name, status: c.status};
    });
    return html`<div class="overlay impact">
      <x-vmk-campus-360-e-impact-card
        .source=${{id: src.id, name: src.name, status: src.status}}
        .incident=${incident}
        .impacted=${impacted}
        .index=${Math.max(0, sources.indexOf(id))}
        .total=${sources.length}
        @campus-impact:select-ci=${this._onFocusCi}
        @campus-impact:step=${this._onImpactStep}
        @campus-impact:close=${this._onImpactClose}
      ></x-vmk-campus-360-e-impact-card>
    </div>`;
  }

  _onViewChange = e => {
    this._zoomed = e.detail.zoomed;
    if (e.detail.roomId && !this._selectedCiId) {
      const room = campusStore.getRoom(e.detail.roomId);
      if (room) this._announce = i18n.getMessage('Zoomed to {0}.', [roomLabel(room.id)]);
    }
  };

  _backToOverview = () => {
    this._selectedCiId = '';
    this._plan?.resetView();
    this._announce = i18n.getMessage('Showing building overview.');
    this._plan?.renderRoot?.querySelector('.viewport')?.focus({preventScroll: true});
  };

  _zoomIn = () => this._plan?.zoomBy(1.3);
  _zoomOut = () => this._plan?.zoomBy(1 / 1.3);

  _renderKpis() {
    const k = campusStore.getKpis();
    return html`<div class="overlay kpis" role="list" aria-label=${i18n.getMessage('Key metrics')}>
      <x-vmk-campus-360-e-kpi-tile
        role="listitem"
        label=${i18n.getMessage('Healthy Devices')}
        value=${i18n.getMessage('{0} / {1}', [k.healthy, k.total])}
        caption=${i18n.getMessage('{0} potentially impacted', [k.impacted])}
        icon="circle-check"
        tone="success"
      ></x-vmk-campus-360-e-kpi-tile>
      <x-vmk-campus-360-e-kpi-tile
        role="listitem"
        label=${i18n.getMessage('Active Incidents')}
        value=${String(k.active)}
        caption=${i18n.getMessage('Across {0} devices', [k.activeCis])}
        icon="triangle-exclamation"
        tone="warning"
      ></x-vmk-campus-360-e-kpi-tile>
      <x-vmk-campus-360-e-kpi-tile
        role="listitem"
        label=${i18n.getMessage('Critical Incidents')}
        value=${String(k.critical)}
        caption=${i18n.getMessage('Priority 1 open')}
        icon="circle-exclamation"
        tone="error"
      ></x-vmk-campus-360-e-kpi-tile>
    </div>`;
  }

  render() {
    return html`
      <div class="shell bg-base-200">
        <x-vmk-campus-360-e-floor-plan
          .store=${campusStore}
          .selectedCiId=${this._selectedCiId}
          .version=${this._version}
          .now=${this._now}
          .filter=${this._filter}
          .impactFocus=${this._impactFocus}
          @campus-map:select=${this._onSelect}
          @campus-map:view-change=${this._onViewChange}
          @campus-card:report=${this._onReport}
          @campus-card:resolve=${this._onResolve}
          @campus-card:focus-ci=${this._onFocusCi}
        ></x-vmk-campus-360-e-floor-plan>

        <header class="overlay title glass rounded-2xl border border-base-300 px-4 py-2.5 shadow-md">
          <h1 class="text-lg font-semibold leading-tight text-text-primary">${i18n.getMessage('Campus 360')}</h1>
          <p class="micro text-text-secondary">${i18n.getMessage('North Campus · Main Building · Level 1')}</p>
        </header>

        ${this._renderKpis()} ${this._renderImpactCard()}

        ${this._zoomed
          ? html`<div class="overlay back">
              <button type="button" class="back-btn aiux-btn aiux-btn-primary aiux-btn-sm gap-1.5 shadow-md" @click=${this._backToOverview}>
                <aiux-icon name="arrow-left" size="sm" aria-hidden="true"></aiux-icon>
                ${i18n.getMessage('Back to Overview')}
              </button>
            </div>`
          : nothing}

        <div class="overlay feed">
          <x-vmk-campus-360-e-activity-feed
            .events=${this._events}
            .now=${this._now}
            @campus-feed:select=${this._onSelect}
          ></x-vmk-campus-360-e-activity-feed>
        </div>

        <div class="overlay controls">
          ${this._renderFilters()}
          <div class="legend glass flex items-center gap-3 rounded-xl border border-base-300 px-3 py-1.5 shadow-sm micro text-text-secondary">
            <span class="flex items-center gap-1.5"><span class="legend-dot bg-success"></span>${i18n.getMessage('Healthy')}</span>
            <span class="flex items-center gap-1.5"><span class="legend-dot bg-warning"></span>${i18n.getMessage('Degraded')}</span>
            <span class="flex items-center gap-1.5"><span class="legend-dot bg-error"></span>${i18n.getMessage('Unavailable')}</span>
            <span class="flex items-center gap-1.5"><span class="legend-dot impacted"></span>${i18n.getMessage('Impacted')}</span>
          </div>
          <div class="glass flex flex-col overflow-hidden rounded-xl border border-base-300 shadow-md" role="group" aria-label=${i18n.getMessage('Map controls')}>
            <button type="button" class="zoom-btn aiux-btn aiux-btn-ghost aiux-btn-sm aiux-btn-square" aria-label=${i18n.getMessage('Zoom in')} @click=${this._zoomIn}>
              <aiux-icon name="plus" size="sm" aria-hidden="true"></aiux-icon>
            </button>
            <button type="button" class="zoom-btn aiux-btn aiux-btn-ghost aiux-btn-sm aiux-btn-square" aria-label=${i18n.getMessage('Zoom out')} @click=${this._zoomOut}>
              <aiux-icon name="minus" size="sm" aria-hidden="true"></aiux-icon>
            </button>
            <button type="button" class="zoom-btn aiux-btn aiux-btn-ghost aiux-btn-sm aiux-btn-square" aria-label=${i18n.getMessage('Back to Overview')} @click=${this._backToOverview}>
              <aiux-icon name="home" size="sm" aria-hidden="true"></aiux-icon>
            </button>
          </div>
        </div>

        <div class="sr-only" role="status" aria-live="polite">${this._announce}</div>
      </div>
    `;
  }
}
