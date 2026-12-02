import {html, css, nothing} from 'lit';
import {customElement, property, state} from 'lit/decorators.js';
import {repeat} from 'lit/directives/repeat.js';
import {styleMap} from 'lit/directives/style-map.js';
import {AIUXElement} from '@servicenow/aiux/aiux-components-core';
import {i18n} from '@servicenow/aiux/aiux-services';
import '@servicenow/aiux/aiux-components-icon';
import {
  ciTypeLabel,
  statusLabel,
  STATUS_BADGE,
  priorityLabel,
  PRIORITY_BADGE,
  stateLabel,
  relativeTime,
  roomLabel,
  impactLabel,
  categoryLabel
} from './campus-labels.js';

const TYPE_ICON = {
  server: 'serverbox',
  switch: 'chart-dependency',
  firewall: 'shield',
  access_point: 'signal',
  av_controller: 'chart-control',
  audio_processor: 'speaker',
  lecture_capture: 'video',
  projector: 'monitor',
  display: 'monitor',
  workstation: 'laptop',
  workstation_group: 'laptop',
  printer: 'printer',
  kiosk: 'tablet'
};

const ACTIVE = new Set(['New', 'In Progress', 'On Hold']);
const IMPACTS = ['degraded', 'unavailable', 'intermittent'];
const MAX_DESC = 120;

/**
 * Floating contextual card for a configuration item.
 *
 * @fires campus-card:close
 * @fires campus-card:report - detail: {ciId, impact, description}
 * @fires campus-card:resolve - detail: {number}
 * @fires campus-card:focus-ci - detail: {ciId} (jump to an upstream source / related CI)
 */
@customElement('x-vmk-campus-360-e-ci-card')
export default class CampusCiCard extends AIUXElement {
  @property({attribute: false}) ci = null;
  @property({attribute: false}) room = null;
  @property({attribute: false}) incidents = [];
  /** [{id, name, status}] upstream CIs this CI depends on. */
  @property({attribute: false}) dependsOn = [];
  /** [{id, name, status}] CIs that depend on this CI. */
  @property({attribute: false}) usedBy = [];
  /** [{id, name, status}] direct-issue CIs that potentially impact this CI. */
  @property({attribute: false}) impactSources = [];
  @property({type: Number}) downstreamCount = 0;
  @property({type: Number}) maxHeight = 520;
  @property({type: Number}) now = 0;

  @state() _reporting = false;
  @state() _impact = 'degraded';
  @state() _desc = '';

  static styles = css`
    :host {
      display: block;
      --c360-impacted: #ea580c;
    }
    .card {
      backdrop-filter: blur(10px);
      background: color-mix(in srgb, var(--color-base-100, #fff) 96%, transparent);
    }
    .scroll {
      max-height: var(--c360-card-max, 520px);
    }
    .accent {
      height: 4px;
    }
    .accent.healthy {
      background: var(--color-success, #16a34a);
    }
    .accent.warning {
      background: var(--color-warning, #f2b01e);
    }
    .accent.critical {
      background: var(--color-error, #be0003);
    }
    .accent.impacted {
      background: var(--c360-impacted);
    }
    .badge-impacted {
      color: #c2410c;
      background: color-mix(in srgb, var(--c360-impacted) 14%, transparent);
      border-color: transparent;
    }
    .dot {
      width: 8px;
      height: 8px;
      border-radius: 9999px;
      display: inline-block;
      flex-shrink: 0;
    }
    .dot.healthy {
      background: var(--color-success, #16a34a);
    }
    .dot.warning {
      background: var(--color-warning, #f2b01e);
    }
    .dot.critical {
      background: var(--color-error, #be0003);
    }
    .dot.impacted {
      background: var(--c360-impacted);
    }
    .micro {
      font-size: 11px;
      line-height: 1.3;
    }
    h2:focus {
      outline: none;
    }
    h2:focus-visible,
    .chip:focus-visible {
      outline: 2px solid var(--color-primary, #032d42);
      outline-offset: 2px;
    }
    .form-in {
      animation: form-in var(--duration-lg, 300ms) var(--ease-enter, ease-out);
    }
    @keyframes form-in {
      from {
        opacity: 0;
      }
      to {
        opacity: 1;
      }
    }
    @media (prefers-reduced-motion: reduce) {
      .form-in {
        animation: none;
      }
    }
    @media (forced-colors: active) {
      .card {
        border: 1px solid CanvasText;
      }
      .close-btn {
        border: 1px solid ButtonBorder;
      }
      .dot {
        forced-color-adjust: none;
      }
    }
  `;

  firstUpdated() {
    this.renderRoot.querySelector('h2')?.focus({preventScroll: true});
  }

  willUpdate(changed) {
    if (changed.has('ci') && changed.get('ci')?.id !== this.ci?.id) {
      this._reporting = false;
      this._desc = '';
      this._impact = 'degraded';
    }
  }

  updated(changed) {
    if (changed.has('ci') && changed.get('ci') && changed.get('ci').id !== this.ci?.id) {
      this.renderRoot.querySelector('h2')?.focus({preventScroll: true});
    }
  }

  _fire(name, detail) {
    this.dispatchEvent(new CustomEvent(name, {detail, bubbles: true, composed: true}));
  }

  _close = () => this._fire('campus-card:close');

  _onKeyDown = e => {
    if (e.key === 'Escape') {
      e.stopPropagation();
      if (this._reporting) this._cancelReport();
      else this._close();
    }
  };

  _openReport = async () => {
    this._reporting = true;
    await this.updateComplete;
    this.renderRoot.querySelector('input[name="impact"]:checked')?.focus();
  };

  _cancelReport = async () => {
    this._reporting = false;
    await this.updateComplete;
    this.renderRoot.querySelector('.report-btn')?.focus();
  };

  _onImpactChange = e => {
    this._impact = e.target.value;
  };

  _onDescInput = e => {
    this._desc = e.target.value.slice(0, MAX_DESC);
  };

  _submit = async e => {
    e.preventDefault();
    this._fire('campus-card:report', {ciId: this.ci.id, impact: this._impact, description: this._desc});
    this._reporting = false;
    this._desc = '';
    await this.updateComplete;
    this.renderRoot.querySelector('.report-btn')?.focus();
  };

  _onResolve = e => {
    this._fire('campus-card:resolve', {number: e.currentTarget.dataset.number});
  };

  _onChip = e => {
    this._fire('campus-card:focus-ci', {ciId: e.currentTarget.dataset.ci});
  };

  _renderChips(list) {
    return html`<div class="flex flex-wrap gap-1.5">
      ${list.map(
        c => html`<button
          type="button"
          class="chip aiux-badge aiux-badge-sm aiux-badge-outline gap-1.5 font-mono"
          data-ci=${c.id}
          aria-label=${i18n.getMessage('Show {0}, {1}', [c.name, statusLabel(c.status)])}
          @click=${this._onChip}
        >
          <span class="dot ${c.status}" aria-hidden="true"></span>${c.name}
        </button>`
      )}
    </div>`;
  }

  _renderIncident(inc) {
    const active = ACTIVE.has(inc.state);
    return html`<li class="rounded-lg border border-base-300 bg-base-100 p-3 ${active ? '' : 'opacity-70'}">
      <div class="flex flex-wrap items-center justify-between gap-2">
        <span class="font-mono text-xs font-semibold text-text-primary">${inc.number}</span>
        <span class="aiux-badge aiux-badge-sm aiux-badge-soft ${PRIORITY_BADGE[inc.priority]}">${priorityLabel(inc.priority)}</span>
      </div>
      <p class="mt-1 text-sm leading-snug text-text-primary break-words">${inc.short}</p>
      <div class="mt-1 flex flex-wrap items-center justify-between gap-2">
        <p class="text-xs text-text-tertiary">
          ${stateLabel(inc.state)} · ${impactLabel(inc.impact)} · ${inc.group} · ${relativeTime(inc.openedAt, this.now)}
        </p>
        ${active
          ? html`<button
              type="button"
              class="aiux-btn aiux-btn-xs aiux-btn-outline aiux-btn-success"
              data-number=${inc.number}
              aria-label=${i18n.getMessage('Resolve incident {0}', [inc.number])}
              @click=${this._onResolve}
            >
              ${i18n.getMessage('Resolve Incident')}
            </button>`
          : nothing}
      </div>
    </li>`;
  }

  _renderReportForm() {
    return html`<form class="form-in flex flex-col gap-3 rounded-xl border border-base-300 bg-base-200 p-3" @submit=${this._submit}>
      <fieldset>
        <legend class="mb-1.5 text-xs font-semibold text-text-primary">${i18n.getMessage('What is happening?')}</legend>
        <div class="flex flex-wrap gap-x-4 gap-y-1.5">
          ${IMPACTS.map(
            imp => html`<label class="flex cursor-pointer items-center gap-1.5 text-sm text-text-primary">
              <input
                type="radio"
                class="aiux-radio aiux-radio-sm"
                name="impact"
                value=${imp}
                .checked=${this._impact === imp}
                @change=${this._onImpactChange}
              />
              ${impactLabel(imp)}
            </label>`
          )}
        </div>
      </fieldset>
      <label class="flex flex-col gap-1 text-xs text-text-secondary">
        <span>${i18n.getMessage('Short description (optional)')}</span>
        <input
          type="text"
          class="aiux-input aiux-input-sm w-full"
          maxlength=${MAX_DESC}
          .value=${this._desc}
          placeholder=${i18n.getMessage('e.g. No signal on HDMI input')}
          @input=${this._onDescInput}
        />
      </label>
      <p class="micro text-text-tertiary">
        ${i18n.getMessage('Creates a simulated P{0} incident for {1}.', [this._previewPriority(), this.ci.name])}
      </p>
      <div class="flex justify-end gap-2">
        <button type="button" class="aiux-btn aiux-btn-ghost aiux-btn-sm" @click=${this._cancelReport}>${i18n.getMessage('Cancel')}</button>
        <button type="submit" class="aiux-btn aiux-btn-primary aiux-btn-sm">${i18n.getMessage('Submit')}</button>
      </div>
    </form>`;
  }

  /** Mirrors PRIORITY_MATRIX in campus-store.js for the form preview. */
  _previewPriority() {
    const base = {unavailable: 1, degraded: 2, intermittent: 3}[this._impact] ?? 3;
    return this.ci.category === 'infrastructure' ? base : base + 1;
  }

  render() {
    const ci = this.ci;
    if (!ci) return nothing;
    const activeCount = this.incidents.filter(i => ACTIVE.has(i.state)).length;
    return html`
      <section
        class="card aiux-card overflow-hidden border border-base-300 shadow-xl"
        role="dialog"
        aria-modal="false"
        aria-labelledby="ci-title"
        @keydown=${this._onKeyDown}
        style=${styleMap({'--c360-card-max': `${this.maxHeight - 4}px`})}
      >
        <div class="accent ${ci.status}"></div>
        <div class="scroll flex flex-col gap-4 overflow-y-auto p-4">
          <header class="flex items-start gap-3">
            <span class="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-base-200 text-text-secondary">
              <aiux-icon name=${TYPE_ICON[ci.type] ?? 'monitor'} size="md" aria-hidden="true"></aiux-icon>
            </span>
            <div class="min-w-0 flex-1">
              <h2 id="ci-title" tabindex="-1" class="text-lg font-semibold leading-tight text-text-primary break-words">${ci.name}</h2>
              <p class="text-xs text-text-tertiary">${ciTypeLabel(ci.type)} · ${ci.model}</p>
            </div>
            <button
              type="button"
              class="close-btn aiux-btn aiux-btn-ghost aiux-btn-sm aiux-btn-square"
              aria-label=${i18n.getMessage('Close details for {0}', [ci.name])}
              @click=${this._close}
            >
              <aiux-icon name="close" size="sm" aria-hidden="true"></aiux-icon>
            </button>
          </header>

          <dl class="grid grid-cols-2 gap-x-4 gap-y-3 text-sm">
            <div>
              <dt class="text-xs text-text-tertiary">${i18n.getMessage('Status')}</dt>
              <dd class="mt-0.5"><span class="aiux-badge aiux-badge-sm aiux-badge-soft ${STATUS_BADGE[ci.status]}">${statusLabel(ci.status)}</span></dd>
            </div>
            <div>
              <dt class="text-xs text-text-tertiary">${i18n.getMessage('Type')}</dt>
              <dd class="mt-0.5 text-text-primary">${ciTypeLabel(ci.type)} <span class="text-text-tertiary">· ${categoryLabel(ci.category)}</span></dd>
            </div>
            <div>
              <dt class="text-xs text-text-tertiary">${i18n.getMessage('Location')}</dt>
              <dd class="mt-0.5 text-text-primary break-words">${i18n.getMessage('{0}, Main Building L1', [roomLabel(this.room?.id)])}</dd>
            </div>
            <div>
              <dt class="text-xs text-text-tertiary">${i18n.getMessage('IP address')}</dt>
              <dd class="mt-0.5 font-mono text-text-primary break-words">${ci.ip}</dd>
            </div>
          </dl>

          ${this.impactSources.length
            ? html`<div class="rounded-xl border border-base-300 bg-base-200 p-3">
                <p class="mb-2 text-xs font-semibold text-text-primary">
                  ${i18n.getMessage('Potentially impacted by an upstream issue')}
                </p>
                ${this._renderChips(this.impactSources)}
              </div>`
            : nothing}

          ${this.dependsOn.length || this.usedBy.length
            ? html`<div class="flex flex-col gap-2">
                ${this.dependsOn.length
                  ? html`<div>
                      <p class="mb-1 text-xs text-text-tertiary">${i18n.getMessage('Depends on')}</p>
                      ${this._renderChips(this.dependsOn)}
                    </div>`
                  : nothing}
                ${this.usedBy.length
                  ? html`<div>
                      <p class="mb-1 text-xs text-text-tertiary">
                        ${i18n.getMessage('Used by ({0} downstream in total)', [this.downstreamCount])}
                      </p>
                      ${this._renderChips(this.usedBy)}
                    </div>`
                  : nothing}
              </div>`
            : nothing}

          ${this._reporting
            ? this._renderReportForm()
            : html`<button
                type="button"
                class="report-btn aiux-btn aiux-btn-sm aiux-btn-outline aiux-btn-error w-full gap-1.5"
                @click=${this._openReport}
              >
                <aiux-icon name="triangle-exclamation" size="sm" aria-hidden="true"></aiux-icon>
                ${i18n.getMessage('Report Issue')}
              </button>`}

          <div>
            <h3 class="mb-2 flex items-center justify-between text-sm font-semibold text-text-primary">
              ${i18n.getMessage('Related incidents')}
              <span class="aiux-badge aiux-badge-sm aiux-badge-ghost">${i18n.getMessage('{0} active', [activeCount])}</span>
            </h3>
            ${this.incidents.length
              ? html`<ul class="flex flex-col gap-2">
                  ${repeat(this.incidents, i => i.number, i => this._renderIncident(i))}
                </ul>`
              : html`<p class="rounded-lg bg-base-200 p-3 text-sm text-text-secondary">
                  ${i18n.getMessage('No incidents reported for this device.')}
                </p>`}
          </div>
        </div>
      </section>
    `;
  }
}
