import {html, css} from 'lit';
import {customElement, property, state} from 'lit/decorators.js';
import {classMap} from 'lit/directives/class-map.js';
import {repeat} from 'lit/directives/repeat.js';
import {AIUXElement} from '@servicenow/aiux/aiux-components-core';
import {i18n} from '@servicenow/aiux/aiux-services';
import '@servicenow/aiux/aiux-components-icon';
import {relativeTime, statusLabel} from './campus-labels.js';

/**
 * Compact recent-activity feed.
 *
 * @fires campus-feed:select - detail: {ciId: string}
 */
@customElement('x-vmk-campus-360-e-activity-feed')
export default class CampusActivityFeed extends AIUXElement {
  @property({attribute: false}) events = [];
  @property({type: Number}) now = 0;
  @state() _collapsed = false;

  static styles = css`
    :host {
      display: block;
    }
    .micro {
      font-size: 11px;
      line-height: 1.3;
    }
    .panel {
      backdrop-filter: blur(10px);
      background: rgb(255 255 255 / 0.9);
    }
    .list {
      max-height: min(240px, 32vh);
    }
    .dot {
      width: 8px;
      height: 8px;
      border-radius: 9999px;
      margin-top: 5px;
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
      background: #ea580c;
    }
    .live {
      width: 7px;
      height: 7px;
      border-radius: 9999px;
      background: var(--color-success, #16a34a);
      animation: blink 2s linear infinite;
    }
    @keyframes blink {
      50% {
        opacity: 0.25;
      }
    }
    .item {
      transition: background-color var(--duration-sm, 200ms) linear;
    }
    .item.fresh {
      animation: fresh var(--duration-3xl, 500ms) var(--ease-enter, ease-out);
    }
    @keyframes fresh {
      from {
        opacity: 0;
        transform: translateY(-6px);
      }
      to {
        opacity: 1;
        transform: none;
      }
    }
    .item:focus-visible,
    .toggle:focus-visible {
      outline: 2px solid var(--color-primary, #032d42);
      outline-offset: -2px;
    }
    .chev {
      transition: transform var(--duration-md, 250ms) var(--ease-medium-accel, ease);
    }
    .chev.collapsed {
      transform: rotate(-90deg);
    }
    @media (prefers-reduced-motion: reduce) {
      .live,
      .item.fresh {
        animation: none;
      }
      .chev {
        transition: none;
      }
    }
    @media (forced-colors: active) {
      .panel {
        border: 1px solid CanvasText;
      }
      .dot,
      .live {
        forced-color-adjust: none;
      }
    }
  `;

  _toggle = () => {
    this._collapsed = !this._collapsed;
  };

  _onSelect = e => {
    this.dispatchEvent(
      new CustomEvent('campus-feed:select', {detail: {ciId: e.currentTarget.dataset.ci}, bubbles: true, composed: true})
    );
  };

  render() {
    return html`
      <section class="panel rounded-2xl border border-base-300 shadow-md" aria-labelledby="feed-title">
        <button
          type="button"
          class="toggle flex w-full items-center gap-2 rounded-2xl px-3 py-2.5 text-left"
          aria-expanded=${this._collapsed ? 'false' : 'true'}
          aria-controls="feed-list"
          @click=${this._toggle}
        >
          <span class="live" aria-hidden="true"></span>
          <h2 id="feed-title" class="flex-1 text-sm font-semibold text-text-primary">${i18n.getMessage('Recent activity')}</h2>
          <span class="micro text-text-tertiary">${i18n.getMessage('Live')}</span>
          <aiux-icon class=${classMap({chev: true, collapsed: this._collapsed})} name="chevron-down" size="sm" aria-hidden="true"></aiux-icon>
        </button>
        <ul id="feed-list" class="list overflow-y-auto px-1.5 pb-1.5" ?hidden=${this._collapsed}>
          ${repeat(
            this.events,
            ev => ev.id,
            ev => html`<li>
              <button
                type="button"
                class=${classMap({item: true, fresh: Boolean(ev.fresh), 'flex w-full gap-2.5 rounded-xl px-2 py-1.5 text-left hover:bg-base-200': true})}
                data-ci=${ev.ci}
                aria-label=${i18n.getMessage('{0}. {1}. {2}. Show on map', [statusLabel(ev.severity), ev.text, relativeTime(ev.at, this.now)])}
                @click=${this._onSelect}
              >
                <span class="dot ${ev.severity}" aria-hidden="true"></span>
                <span class="min-w-0 flex-1">
                  <span class="block text-xs leading-snug text-text-primary break-words">${ev.text}</span>
                  <span class="block micro text-text-tertiary">${relativeTime(ev.at, this.now)}</span>
                </span>
              </button>
            </li>`
          )}
        </ul>
      </section>
    `;
  }
}
