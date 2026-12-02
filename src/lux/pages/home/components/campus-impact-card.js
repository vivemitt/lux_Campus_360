import {html, css, nothing} from 'lit';
import {customElement, property} from 'lit/decorators.js';
import {AIUXElement} from '@servicenow/aiux/aiux-components-core';
import {i18n} from '@servicenow/aiux/aiux-services';
import '@servicenow/aiux/aiux-components-icon';
import {statusLabel, STATUS_BADGE, priorityLabel} from './campus-labels.js';

const MAX_CHIPS = 6;

/**
 * Compact floating Service Impact summary for one impact source.
 *
 * @fires campus-impact:select-ci - detail: {ciId}
 * @fires campus-impact:step - detail: {delta: -1 | 1}
 * @fires campus-impact:close
 */
@customElement('x-vmk-campus-360-e-impact-card')
export default class CampusImpactCard extends AIUXElement {
  /** {id, name, status} */
  @property({attribute: false}) source = null;
  /** Most severe active incident on the source. */
  @property({attribute: false}) incident = null;
  /** [{id, name, status}] potentially impacted downstream CIs. */
  @property({attribute: false}) impacted = [];
  @property({type: Number}) index = 0;
  @property({type: Number}) total = 1;

  static styles = css`
    :host {
      display: block;
      --c360-impacted: #ea580c;
    }
    .panel {
      backdrop-filter: blur(10px);
      background: color-mix(in srgb, var(--color-base-100, #fff) 92%, transparent);
      animation: in var(--duration-lg, 300ms) var(--ease-enter, ease-out);
    }
    @keyframes in {
      from {
        opacity: 0;
      }
      to {
        opacity: 1;
      }
    }
    .badge-impacted {
      color: #c2410c;
      background: color-mix(in srgb, var(--c360-impacted) 14%, transparent);
      border-color: transparent;
    }
    .count {
      color: var(--c360-impacted);
      font-variant-numeric: tabular-nums;
    }
    .dot {
      width: 7px;
      height: 7px;
      border-radius: 9999px;
      background: var(--c360-impacted);
      display: inline-block;
    }
    .micro {
      font-size: 11px;
      line-height: 1.3;
    }
    .chip:focus-visible,
    .src:focus-visible {
      outline: 2px solid var(--color-primary, #032d42);
      outline-offset: 2px;
    }
    @media (prefers-reduced-motion: reduce) {
      .panel {
        animation: none;
      }
    }
    @media (forced-colors: active) {
      .panel {
        border: 1px solid CanvasText;
      }
      .dot {
        forced-color-adjust: none;
      }
    }
  `;

  _fire(name, detail) {
    this.dispatchEvent(new CustomEvent(name, {detail, bubbles: true, composed: true}));
  }

  _select = e => this._fire('campus-impact:select-ci', {ciId: e.currentTarget.dataset.ci});
  _prev = () => this._fire('campus-impact:step', {delta: -1});
  _next = () => this._fire('campus-impact:step', {delta: 1});
  _close = () => this._fire('campus-impact:close');

  render() {
    const src = this.source;
    if (!src) return nothing;
    const shown = this.impacted.slice(0, MAX_CHIPS);
    const more = this.impacted.length - shown.length;
    return html`
      <section class="panel rounded-2xl border border-base-300 p-3 shadow-lg" aria-labelledby="impact-title">
        <div class="flex items-center gap-2">
          <aiux-icon name="chart-dependency" size="sm" aria-hidden="true"></aiux-icon>
          <h2 id="impact-title" class="flex-1 text-sm font-semibold text-text-primary">${i18n.getMessage('Service Impact')}</h2>
          ${this.total > 1
            ? html`<div class="flex items-center gap-0.5" role="group" aria-label=${i18n.getMessage('Impact sources')}>
                <button type="button" class="aiux-btn aiux-btn-ghost aiux-btn-xs aiux-btn-square" aria-label=${i18n.getMessage('Previous impact source')} @click=${this._prev}>
                  <aiux-icon name="chevron-left" size="xs" aria-hidden="true"></aiux-icon>
                </button>
                <span class="micro text-text-tertiary">${i18n.getMessage('{0} of {1}', [this.index + 1, this.total])}</span>
                <button type="button" class="aiux-btn aiux-btn-ghost aiux-btn-xs aiux-btn-square" aria-label=${i18n.getMessage('Next impact source')} @click=${this._next}>
                  <aiux-icon name="chevron-right" size="xs" aria-hidden="true"></aiux-icon>
                </button>
              </div>`
            : nothing}
          <button type="button" class="aiux-btn aiux-btn-ghost aiux-btn-xs aiux-btn-square" aria-label=${i18n.getMessage('Close service impact')} @click=${this._close}>
            <aiux-icon name="close" size="xs" aria-hidden="true"></aiux-icon>
          </button>
        </div>

        <div class="mt-2 flex items-center gap-2">
          <span class="micro text-text-tertiary">${i18n.getMessage('Source')}</span>
          <button
            type="button"
            class="src aiux-btn aiux-btn-xs aiux-btn-ghost px-1 font-mono font-semibold"
            data-ci=${src.id}
            aria-label=${i18n.getMessage('Focus source {0}', [src.name])}
            @click=${this._select}
          >
            ${src.name}
          </button>
          <span class="aiux-badge aiux-badge-xs aiux-badge-soft ${STATUS_BADGE[src.status]}">${statusLabel(src.status)}</span>
        </div>
        ${this.incident
          ? html`<p class="micro mt-0.5 text-text-secondary break-words">
              ${this.incident.number} · ${priorityLabel(this.incident.priority)}
            </p>`
          : nothing}

        <p class="mt-2 flex items-baseline gap-1.5 text-sm text-text-primary">
          <span class="count text-xl font-semibold leading-none">${this.impacted.length}</span>
          ${i18n.getMessage('devices potentially impacted')}
        </p>
        ${shown.length
          ? html`<div class="mt-2 flex flex-wrap gap-1">
              ${shown.map(
                c => html`<button
                  type="button"
                  class="chip aiux-badge aiux-badge-sm aiux-badge-outline gap-1 font-mono"
                  data-ci=${c.id}
                  aria-label=${i18n.getMessage('Show {0}', [c.name])}
                  @click=${this._select}
                >
                  <span class="dot" aria-hidden="true"></span>${c.name}
                </button>`
              )}
              ${more > 0 ? html`<span class="aiux-badge aiux-badge-sm aiux-badge-ghost">${i18n.getMessage('+{0} more', [more])}</span>` : nothing}
            </div>`
          : html`<p class="micro mt-1 text-text-tertiary">${i18n.getMessage('No downstream dependencies affected.')}</p>`}
      </section>
    `;
  }
}
