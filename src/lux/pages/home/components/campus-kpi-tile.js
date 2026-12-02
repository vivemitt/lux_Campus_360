import {html, css, nothing} from 'lit';
import {customElement, property} from 'lit/decorators.js';
import {AIUXElement} from '@servicenow/aiux/aiux-components-core';
import '@servicenow/aiux/aiux-components-icon';

/** Compact floating KPI tile. `tone`: success | warning | error | neutral. */
@customElement('x-vmk-campus-360-e-kpi-tile')
export default class CampusKpiTile extends AIUXElement {
  @property({type: String}) label = '';
  @property({type: String}) value = '';
  @property({type: String}) caption = '';
  @property({type: String}) icon = '';
  @property({type: String}) tone = 'neutral';

  static styles = css`
    :host {
      display: block;
    }
    .micro {
      font-size: 11px;
      line-height: 1.3;
    }
    .tile {
      backdrop-filter: blur(10px);
      background: rgb(255 255 255 / 0.9);
    }
    .chip {
      width: 34px;
      height: 34px;
    }
    .chip.success {
      color: var(--color-success, #16a34a);
      background: color-mix(in srgb, var(--color-success, #16a34a) 14%, transparent);
    }
    .chip.warning {
      color: var(--color-warning, #d97706);
      background: color-mix(in srgb, var(--color-warning, #d97706) 14%, transparent);
    }
    .chip.error {
      color: var(--color-error, #be0003);
      background: color-mix(in srgb, var(--color-error, #be0003) 12%, transparent);
    }
    .chip.neutral {
      color: var(--color-text-secondary, #4d4c4a);
      background: var(--color-base-200, #f2f2f2);
    }
    .value {
      font-variant-numeric: tabular-nums;
    }
    @media (forced-colors: active) {
      .tile {
        border: 1px solid CanvasText;
      }
    }
  `;

  render() {
    return html`
      <div class="tile flex items-center gap-3 rounded-2xl border border-base-300 px-3 py-2.5 shadow-md" role="group" aria-label=${`${this.label}: ${this.value}`}>
        ${this.icon
          ? html`<span class="chip ${this.tone} grid shrink-0 place-items-center rounded-xl">
              <aiux-icon name=${this.icon} size="md" aria-hidden="true"></aiux-icon>
            </span>`
          : nothing}
        <div class="min-w-0" aria-hidden="true">
          <div class="value text-xl font-semibold leading-none text-text-primary">${this.value}</div>
          <div class="mt-1 truncate text-xs text-text-secondary">${this.label}</div>
          ${this.caption ? html`<div class="truncate micro text-text-tertiary">${this.caption}</div>` : nothing}
        </div>
      </div>
    `;
  }
}
