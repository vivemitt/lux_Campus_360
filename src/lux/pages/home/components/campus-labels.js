import {i18n} from '@servicenow/aiux/aiux-services';

/** Localised display labels shared by the Campus 360 components. */
export function ciTypeLabel(type) {
  switch (type) {
    case 'server':
      return i18n.getMessage('Server');
    case 'switch':
      return i18n.getMessage('Network switch');
    case 'access_point':
      return i18n.getMessage('Wi-Fi access point');
    case 'projector':
      return i18n.getMessage('Projector');
    case 'workstation':
      return i18n.getMessage('Workstation');
    case 'workstation_group':
      return i18n.getMessage('Workstation group');
    case 'firewall':
      return i18n.getMessage('Firewall');
    case 'av_controller':
      return i18n.getMessage('AV controller');
    case 'audio_processor':
      return i18n.getMessage('Audio processor');
    case 'lecture_capture':
      return i18n.getMessage('Lecture capture system');
    case 'display':
      return i18n.getMessage('Interactive display');
    case 'printer':
      return i18n.getMessage('Printer');
    case 'kiosk':
      return i18n.getMessage('Kiosk');
    default:
      return type;
  }
}

export function statusLabel(status) {
  switch (status) {
    case 'healthy':
      return i18n.getMessage('Healthy');
    case 'warning':
      return i18n.getMessage('Degraded');
    case 'critical':
      return i18n.getMessage('Unavailable');
    case 'impacted':
      return i18n.getMessage('Potentially impacted');
    default:
      return status;
  }
}

export const STATUS_BADGE = {
  healthy: 'aiux-badge-success',
  warning: 'aiux-badge-warning',
  critical: 'aiux-badge-error',
  impacted: 'badge-impacted'
};

/** Reported-issue options offered by the Report Issue form. */
export function impactLabel(impact) {
  switch (impact) {
    case 'unavailable':
      return i18n.getMessage('Unavailable');
    case 'degraded':
      return i18n.getMessage('Degraded');
    case 'intermittent':
      return i18n.getMessage('Intermittent');
    default:
      return impact;
  }
}

export function categoryLabel(category) {
  return category === 'infrastructure' ? i18n.getMessage('Infrastructure') : i18n.getMessage('Endpoint');
}

export function priorityLabel(priority) {
  switch (priority) {
    case 1:
      return i18n.getMessage('P1 · Critical');
    case 2:
      return i18n.getMessage('P2 · High');
    case 3:
      return i18n.getMessage('P3 · Moderate');
    default:
      return i18n.getMessage('P4 · Low');
  }
}

export const PRIORITY_BADGE = {
  1: 'aiux-badge-error',
  2: 'aiux-badge-warning',
  3: 'aiux-badge-info',
  4: 'aiux-badge-neutral'
};

export function stateLabel(state) {
  switch (state) {
    case 'New':
      return i18n.getMessage('New');
    case 'In Progress':
      return i18n.getMessage('In Progress');
    case 'On Hold':
      return i18n.getMessage('On Hold');
    case 'Resolved':
      return i18n.getMessage('Resolved');
    case 'Closed':
      return i18n.getMessage('Closed');
    default:
      return state;
  }
}

/** Locale-aware "n minutes ago" style formatting. */
export function relativeTime(timestamp, now) {
  const locale = typeof navigator === 'undefined' ? undefined : navigator.language;
  const rtf = new Intl.RelativeTimeFormat(locale, {numeric: 'auto', style: 'short'});
  const mins = Math.round((timestamp - now) / 60000);
  if (Math.abs(mins) < 1) return rtf.format(0, 'minute');
  if (Math.abs(mins) < 60) return rtf.format(mins, 'minute');
  const hours = Math.round(mins / 60);
  if (Math.abs(hours) < 24) return rtf.format(hours, 'hour');
  return rtf.format(Math.round(hours / 24), 'day');
}

/** Localised room names (static keys so they can be extracted for translation). */
export function roomLabel(id) {
  switch (id) {
    case 'lecture':
      return i18n.getMessage('Lecture Theatre');
    case 'lab':
      return i18n.getMessage('Computer Lab');
    case 'server':
      return i18n.getMessage('Server Room');
    case 'support':
      return i18n.getMessage('IT Support');
    case 'corridor':
      return i18n.getMessage('Corridor');
    case 'classA':
      return i18n.getMessage('Classroom A');
    case 'classB':
      return i18n.getMessage('Classroom B');
    case 'library':
      return i18n.getMessage('Library');
    case 'reception':
      return i18n.getMessage('Reception');
    default:
      return id;
  }
}
