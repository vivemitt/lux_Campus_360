/**
 * Campus 360 — centralised simulated data store.
 *
 * Holds the building model (rooms), simulated CMDB configuration items,
 * CMDB-style dependency relationships, incidents and a recent-activity feed.
 * Everything is client-side demo data; there are no backend tables or scripts.
 *
 * Plan coordinates: x runs along the building width (0–40), y along its depth
 * (0–26). z is height in the same units. The floor-plan component projects
 * these to isometric screen space.
 *
 * CI status is DERIVED, never stored:
 *   critical  (red)    — CI has an active "Unavailable" incident
 *   warning   (amber)  — CI has an active "Degraded" / "Intermittent" incident
 *   impacted  (orange) — no own incident, but downstream of a CI that has one
 *   healthy   (green)  — none of the above
 * A direct issue always wins over an inherited impact.
 */

export const BUILDING = {width: 40, depth: 26};

export const ROOMS = [
  {id: 'lecture', name: 'Lecture Theatre', x: 0, y: 0, w: 14, d: 11, floor: '#e9e4da'},
  {id: 'lab', name: 'Computer Lab', x: 14, y: 0, w: 12, d: 11, floor: '#e3e7ea'},
  {id: 'server', name: 'Server Room', x: 26, y: 0, w: 6, d: 11, floor: '#dfe3e8'},
  {id: 'support', name: 'IT Support', x: 32, y: 0, w: 8, d: 11, floor: '#e6e8e4'},
  {id: 'corridor', name: 'Corridor', x: 0, y: 11, w: 40, d: 4, floor: '#f1efea', hidden: true},
  {id: 'classA', name: 'Classroom A', x: 0, y: 15, w: 10, d: 11, floor: '#ebe6dc'},
  {id: 'classB', name: 'Classroom B', x: 10, y: 15, w: 10, d: 11, floor: '#e8e5df'},
  {id: 'library', name: 'Library', x: 20, y: 15, w: 12, d: 11, floor: '#ede5d8'},
  {id: 'reception', name: 'Reception', x: 32, y: 15, w: 8, d: 11, floor: '#e7e9e6'}
];

/** CI types grouped for the inventory filter. */
export const INFRASTRUCTURE_TYPES = new Set([
  'server',
  'switch',
  'firewall',
  'access_point',
  'av_controller',
  'audio_processor'
]);

const ci = (id, name, type, model, room, ip, pos) => ({
  id,
  name,
  type,
  model,
  room,
  ip,
  pos,
  category: INFRASTRUCTURE_TYPES.has(type) ? 'infrastructure' : 'endpoint'
});

/** Simulated configuration items (cmdb_ci-like). `pos` = marker anchor in plan coordinates. */
const CIS = [
  // Lecture Theatre
  ci('avc-lt-01', 'AVC-LT-01', 'av_controller', 'Crestron CP4N', 'lecture', '10.20.4.10', {x: 12.8, y: 1.05, z: 2.2}),
  ci('prj-lt-01', 'PRJ-LT-01', 'projector', 'Epson EB-PU2010B', 'lecture', '10.20.4.21', {x: 7.05, y: 4.55, z: 3.75}),
  ci('aud-lt-01', 'AUD-LT-01', 'audio_processor', 'Biamp TesiraFORTÉ', 'lecture', '10.20.4.12', {x: 1.5, y: 1.05, z: 2.1}),
  ci('lcs-lt-01', 'LCS-LT-01', 'lecture_capture', 'Panopto Capture Appliance', 'lecture', '10.20.4.30', {x: 12.95, y: 9.6, z: 2.5}),
  // Classroom A
  ci('ap-cra-01', 'AP-CRA-01', 'access_point', 'Aruba AP-535', 'classA', '10.30.1.41', {x: 3.5, y: 22.5, z: 3.6}),
  ci('ifp-cra-01', 'IFP-CRA-01', 'display', 'Promethean ActivPanel 9 86"', 'classA', '10.20.5.15', {x: 5.0, y: 15.3, z: 1.85}),
  ci('ws-cra-01', 'WS-CRA-01', 'workstation', 'Dell OptiPlex 7010', 'classA', '10.20.5.20', {x: 2.1, y: 16.55, z: 1.65}),
  // Classroom B
  ci('ap-crb-01', 'AP-CRB-01', 'access_point', 'Aruba AP-535', 'classB', '10.30.1.42', {x: 13.5, y: 22.5, z: 3.6}),
  ci('ifp-crb-01', 'IFP-CRB-01', 'display', 'Promethean ActivPanel 9 86"', 'classB', '10.20.6.15', {x: 15.0, y: 15.3, z: 1.85}),
  ci('ws-crb-01', 'WS-CRB-01', 'workstation', 'Dell OptiPlex 7010', 'classB', '10.20.6.20', {x: 12.1, y: 16.55, z: 1.65}),
  // Computer Lab
  ci('sw-lab-02', 'SW-LAB-02', 'switch', 'Cisco Catalyst 9200-48P', 'lab', '10.10.40.2', {x: 15.2, y: 1.05, z: 2.75}),
  ci('wsg-lab-01', 'WSG-LAB-01', 'workstation_group', 'HP EliteDesk 800 G9 ×12', 'lab', '10.10.40.0/26', {x: 21.25, y: 5.3, z: 1.8}),
  ci('prn-lab-01', 'PRN-LAB-01', 'printer', 'HP LaserJet Enterprise M611', 'lab', '10.10.40.60', {x: 25.1, y: 9.8, z: 1.6}),
  ci('ap-lab-01', 'AP-LAB-01', 'access_point', 'Aruba AP-535', 'lab', '10.30.1.40', {x: 20.0, y: 9.0, z: 3.6}),
  // Server Room
  ci('srv-app-01', 'SRV-APP-01', 'server', 'Dell PowerEdge R760', 'server', '10.10.1.11', {x: 27.65, y: 2.25, z: 3.25}),
  ci('sw-core-01', 'SW-CORE-01', 'switch', 'Cisco Catalyst 9500-48Y4C', 'server', '10.10.0.1', {x: 30.55, y: 1.1, z: 3.25}),
  ci('fw-edge-01', 'FW-EDGE-01', 'firewall', 'Palo Alto PA-3420', 'server', '10.10.0.254', {x: 30.55, y: 4.55, z: 3.25}),
  // Library
  ci('ksk-lib-01', 'KSK-LIB-01', 'kiosk', 'Bibliotheca selfCheck 1000', 'library', '10.20.8.31', {x: 30.95, y: 19.9, z: 2.0}),
  ci('prn-lib-01', 'PRN-LIB-01', 'printer', 'Ricoh IM C3000', 'library', '10.20.8.40', {x: 21.5, y: 25.0, z: 1.6}),
  // IT Support
  ci('ws-its-04', 'WS-ITS-04', 'workstation', 'HP EliteDesk 800 G9', 'support', '10.10.8.104', {x: 34.5, y: 3.37, z: 1.85}),
  ci('srv-mgt-01', 'SRV-MGT-01', 'server', 'Dell PowerEdge T560', 'support', '10.10.8.5', {x: 39.1, y: 6.9, z: 2.25}),
  // Reception
  ci('prn-rec-01', 'PRN-REC-01', 'printer', 'HP Color LaserJet Pro 4301', 'reception', '10.20.9.40', {x: 34.7, y: 16.8, z: 1.6}),
  ci('ksk-rec-01', 'KSK-REC-01', 'kiosk', 'Envoy Visitor Kiosk', 'reception', '10.20.9.31', {x: 38.65, y: 22.3, z: 2.0})
];

/**
 * CMDB-style relationships — `source` "Depends on" `target`
 * (equivalently, `target` is "Used by" `source`). An issue on a target
 * potentially impacts every CI that transitively depends on it.
 */
export const RELATIONSHIPS = [
  {source: 'sw-core-01', target: 'fw-edge-01', type: 'Depends on::Used by'},
  {source: 'sw-lab-02', target: 'sw-core-01', type: 'Depends on::Used by'},
  {source: 'srv-app-01', target: 'sw-core-01', type: 'Depends on::Used by'},
  {source: 'srv-mgt-01', target: 'sw-core-01', type: 'Depends on::Used by'},
  {source: 'avc-lt-01', target: 'sw-core-01', type: 'Depends on::Used by'},
  {source: 'ap-cra-01', target: 'sw-core-01', type: 'Depends on::Used by'},
  {source: 'ap-crb-01', target: 'sw-core-01', type: 'Depends on::Used by'},
  {source: 'ap-lab-01', target: 'sw-lab-02', type: 'Depends on::Used by'},
  {source: 'wsg-lab-01', target: 'sw-lab-02', type: 'Depends on::Used by'},
  {source: 'prn-lab-01', target: 'sw-lab-02', type: 'Depends on::Used by'},
  {source: 'prj-lt-01', target: 'avc-lt-01', type: 'Depends on::Used by'},
  {source: 'aud-lt-01', target: 'avc-lt-01', type: 'Depends on::Used by'},
  {source: 'lcs-lt-01', target: 'srv-app-01', type: 'Depends on::Used by'},
  {source: 'ifp-cra-01', target: 'ap-cra-01', type: 'Depends on::Used by'},
  {source: 'ifp-crb-01', target: 'ap-crb-01', type: 'Depends on::Used by'},
  {source: 'ksk-lib-01', target: 'srv-app-01', type: 'Depends on::Used by'},
  {source: 'prn-lib-01', target: 'srv-mgt-01', type: 'Depends on::Used by'}
];

/** Reported issue type → direct CI status. */
export const IMPACT_STATUS = {unavailable: 'critical', degraded: 'warning', intermittent: 'warning'};

/**
 * Demonstration priority mapping (impact × CI category):
 *
 *   | Reported issue | Infrastructure | Endpoint |
 *   | -------------- | -------------- | -------- |
 *   | Unavailable    | P1             | P2       |
 *   | Degraded       | P2             | P3       |
 *   | Intermittent   | P3             | P4       |
 */
export const PRIORITY_MATRIX = {
  unavailable: {infrastructure: 1, endpoint: 2},
  degraded: {infrastructure: 2, endpoint: 3},
  intermittent: {infrastructure: 3, endpoint: 4}
};

const ASSIGNMENT_GROUP = {
  switch: 'Network Operations',
  firewall: 'Network Security',
  access_point: 'Campus Wireless',
  server: 'Server Operations',
  av_controller: 'AV Services',
  audio_processor: 'AV Services',
  projector: 'AV Services',
  lecture_capture: 'AV Services',
  display: 'AV Services'
};
const DEFAULT_GROUP = 'End User Services';

/** Seed incidents. `ageMinutes` is relative to page load. */
const INCIDENTS = [
  {
    number: 'INC0012041',
    ci: 'sw-lab-02',
    short: 'Computer Lab switch uplink down — 12 workstations offline',
    impact: 'unavailable',
    priority: 1,
    state: 'In Progress',
    group: 'Network Operations',
    ageMinutes: 18
  },
  {
    number: 'INC0012038',
    ci: 'sw-lab-02',
    short: 'Intermittent packet loss on Lab VLAN 40',
    impact: 'intermittent',
    priority: 3,
    state: 'On Hold',
    group: 'Network Operations',
    ageMinutes: 96
  },
  {
    number: 'INC0012029',
    ci: 'srv-app-01',
    short: 'Student portal response times degraded (CPU at 92%)',
    impact: 'degraded',
    priority: 2,
    state: 'In Progress',
    group: 'Server Operations',
    ageMinutes: 42
  },
  {
    number: 'INC0012033',
    ci: 'prn-lib-01',
    short: 'Library printer intermittently drops off the network',
    impact: 'intermittent',
    priority: 4,
    state: 'New',
    group: 'End User Services',
    ageMinutes: 27
  },
  {
    number: 'INC0011990',
    ci: 'ksk-lib-01',
    short: 'Self-checkout kiosk receipt printer jammed',
    impact: 'degraded',
    priority: 3,
    state: 'Resolved',
    group: 'End User Services',
    ageMinutes: 2880
  },
  {
    number: 'INC0011987',
    ci: 'prj-lt-01',
    short: 'Projector lamp replacement required',
    impact: 'degraded',
    priority: 4,
    state: 'Closed',
    group: 'AV Services',
    ageMinutes: 4320
  }
];

const ACTIVE_STATES = new Set(['New', 'In Progress', 'On Hold']);
const SEVERITY_RANK = {critical: 2, warning: 1};

/** Seed activity feed. `ageMinutes` is relative to page load. */
const EVENTS = [
  {id: 'e1', ci: 'sw-lab-02', severity: 'critical', text: 'Uplink Gi1/0/48 down on SW-LAB-02', ageMinutes: 18},
  {id: 'e2', ci: 'prn-lib-01', severity: 'warning', text: 'PRN-LIB-01 missed 3 consecutive SNMP polls', ageMinutes: 27},
  {id: 'e3', ci: 'srv-app-01', severity: 'warning', text: 'CPU utilisation 92% on SRV-APP-01', ageMinutes: 42},
  {id: 'e4', ci: 'ws-its-04', severity: 'healthy', text: 'Patch compliance check passed on WS-ITS-04', ageMinutes: 64},
  {id: 'e5', ci: 'prj-lt-01', severity: 'healthy', text: 'PRJ-LT-01 lamp hours reset after service', ageMinutes: 130}
];

/** Benign heartbeat-style events the simulation cycles through (never change status). */
const SIMULATED_EVENTS = [
  {ci: 'sw-core-01', severity: 'healthy', text: 'Heartbeat OK from SW-CORE-01'},
  {ci: 'ap-crb-01', severity: 'healthy', text: 'AP-CRB-01 serving 41 wireless clients'},
  {ci: 'fw-edge-01', severity: 'healthy', text: 'FW-EDGE-01 threat signatures updated'},
  {ci: 'avc-lt-01', severity: 'healthy', text: 'AVC-LT-01 room schedule synced'},
  {ci: 'srv-mgt-01', severity: 'healthy', text: 'Nightly backup verified on SRV-MGT-01'},
  {ci: 'ksk-rec-01', severity: 'healthy', text: 'KSK-REC-01 checked in 3 visitors'}
];

const MAX_EVENTS = 10;

class CampusStore {
  constructor() {
    const now = Date.now();
    this.loadedAt = now;
    this.rooms = ROOMS;
    this.relationships = RELATIONSHIPS;
    this.cis = CIS.map(c => ({...c, status: 'healthy', lastSeenAt: now - 60000}));
    this.incidents = INCIDENTS.map(i => ({...i, openedAt: now - i.ageMinutes * 60000}));
    this.events = EVENTS.map(e => ({...e, at: now - e.ageMinutes * 60000}));
    this._listeners = new Set();
    this._timer = null;
    this._simIndex = 0;
    this._eventSeq = EVENTS.length;
    this._nextInc = Math.max(...INCIDENTS.map(i => Number(i.number.slice(3)))) + 1;
    this._impactedBy = new Map();
    this._recompute();
  }

  // ── Lookups ───────────────────────────────────────────────────────────
  getRoom(id) {
    return this.rooms.find(r => r.id === id);
  }

  getCi(id) {
    return this.cis.find(c => c.id === id);
  }

  getIncidentsForCi(ciId) {
    return this.incidents.filter(i => i.ci === ciId).sort((a, b) => b.openedAt - a.openedAt);
  }

  isActive(incident) {
    return ACTIVE_STATES.has(incident.state);
  }

  /** CIs this CI depends on (one hop upstream). */
  getDependsOn(ciId) {
    return this.relationships.filter(r => r.source === ciId).map(r => r.target);
  }

  /** CIs that depend on this CI (one hop downstream). */
  getUsedBy(ciId) {
    return this.relationships.filter(r => r.target === ciId).map(r => r.source);
  }

  /**
   * All CIs transitively downstream of `ciId` (BFS). The visited set gives
   * cycle protection, so a misconfigured circular relationship cannot loop.
   */
  getDownstream(ciId) {
    const visited = new Set([ciId]);
    const queue = [ciId];
    const out = [];
    while (queue.length) {
      const current = queue.shift();
      for (const next of this.getUsedBy(current)) {
        if (visited.has(next)) continue;
        visited.add(next);
        out.push(next);
        queue.push(next);
      }
    }
    return out;
  }

  /** Relationship edges inside the downstream tree of `ciId` (for highlighting). */
  getImpactEdges(ciId) {
    const set = new Set([ciId, ...this.getDownstream(ciId)]);
    return this.relationships.filter(r => set.has(r.source) && set.has(r.target));
  }

  /** Upstream CIs with a direct issue that potentially impact `ciId`. */
  getImpactSources(ciId) {
    return [...(this._impactedBy.get(ciId) ?? [])];
  }

  /** CIs that currently have their own active incident (impact sources). */
  getActiveSources() {
    return this.cis.filter(c => c.status === 'critical' || c.status === 'warning').map(c => c.id);
  }

  /** Potentially impacted CIs (orange) downstream of a given source. */
  getImpactedFrom(sourceId) {
    return this.getDownstream(sourceId).filter(id => this.getCi(id)?.status === 'impacted');
  }

  getKpis() {
    const active = this.incidents.filter(i => this.isActive(i));
    return {
      healthy: this.cis.filter(c => c.status === 'healthy').length,
      impacted: this.cis.filter(c => c.status === 'impacted').length,
      total: this.cis.length,
      active: active.length,
      critical: active.filter(i => i.priority === 1).length,
      activeCis: new Set(active.map(i => i.ci)).size
    };
  }

  priorityFor(ciId, impact) {
    const c = this.getCi(ciId);
    return PRIORITY_MATRIX[impact]?.[c?.category ?? 'endpoint'] ?? 4;
  }

  // ── Mutations ─────────────────────────────────────────────────────────
  /** Creates a simulated incident on a CI and recalculates impact. */
  reportIssue(ciId, {impact, description = ''}) {
    const c = this.getCi(ciId);
    if (!c || !IMPACT_STATUS[impact]) return null;
    const words = {unavailable: 'unavailable', degraded: 'degraded', intermittent: 'intermittent issue'};
    const incident = {
      number: `INC${String(this._nextInc++).padStart(7, '0')}`,
      ci: ciId,
      short: description.trim() || `${c.name} reported ${words[impact]}`,
      impact,
      priority: this.priorityFor(ciId, impact),
      state: 'New',
      group: ASSIGNMENT_GROUP[c.type] ?? DEFAULT_GROUP,
      openedAt: Date.now()
    };
    this.incidents = [incident, ...this.incidents];
    this._recompute();
    const impacted = this.getImpactedFrom(ciId).length;
    this._pushEvent({
      ci: ciId,
      severity: IMPACT_STATUS[impact],
      text: `${incident.number} opened for ${c.name} (P${incident.priority})${impacted ? ` · ${impacted} CIs potentially impacted` : ''}`
    });
    return incident;
  }

  /** Resolves an incident and recalculates impact from the remaining active incidents. */
  resolveIncident(number) {
    const inc = this.incidents.find(i => i.number === number);
    if (!inc || !this.isActive(inc)) return null;
    this.incidents = this.incidents.map(i => (i.number === number ? {...i, state: 'Resolved', resolvedAt: Date.now()} : i));
    this._recompute();
    const c = this.getCi(inc.ci);
    this._pushEvent({
      ci: inc.ci,
      severity: c.status === 'healthy' ? 'healthy' : c.status,
      text: `${number} resolved on ${c.name}${c.status === 'healthy' ? ' — service restored' : ''}`
    });
    return this.incidents.find(i => i.number === number);
  }

  /** Recomputes every CI status from ALL active incidents (order-independent). */
  _recompute() {
    const direct = new Map();
    for (const inc of this.incidents) {
      if (!this.isActive(inc)) continue;
      const s = IMPACT_STATUS[inc.impact] ?? 'warning';
      if ((SEVERITY_RANK[s] ?? 0) > (SEVERITY_RANK[direct.get(inc.ci)] ?? 0)) direct.set(inc.ci, s);
    }
    const impactedBy = new Map();
    for (const sourceId of direct.keys()) {
      for (const id of this.getDownstream(sourceId)) {
        if (direct.has(id)) continue; // own direct issue wins
        if (!impactedBy.has(id)) impactedBy.set(id, new Set());
        impactedBy.get(id).add(sourceId);
      }
    }
    this._impactedBy = impactedBy;
    this.cis = this.cis.map(c => ({
      ...c,
      status: direct.get(c.id) ?? (impactedBy.has(c.id) ? 'impacted' : 'healthy')
    }));
  }

  _pushEvent(ev) {
    this._eventSeq += 1;
    this.events = [
      {...ev, id: `e${this._eventSeq}`, at: Date.now(), fresh: true},
      ...this.events.map(e => ({...e, fresh: false}))
    ].slice(0, MAX_EVENTS);
    this._emit();
  }

  subscribe(fn) {
    this._listeners.add(fn);
    return () => this._listeners.delete(fn);
  }

  _emit() {
    this._listeners.forEach(fn => fn(this));
  }

  /** Starts the lightweight heartbeat simulation (client only). */
  startSimulation(intervalMs = 12000) {
    if (this._timer) return;
    this._timer = setInterval(() => {
      const template = SIMULATED_EVENTS[this._simIndex % SIMULATED_EVENTS.length];
      this._simIndex += 1;
      this._pushEvent(template);
    }, intervalMs);
  }

  stopSimulation() {
    clearInterval(this._timer);
    this._timer = null;
  }
}

export {CampusStore};
export const campusStore = new CampusStore();
