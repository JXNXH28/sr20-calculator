// Local development only: stands in for /auth.js when the dev server runs with FAKE_AUTH=1 (see server.js).
// Signs in a fake user with tokens, answers the database calls with nothing, and "calculates" without a server.
// Sample flight (KGYR -> KBXK, N402AV, already calculated): loaded when there is no saved draft, or with ?sample in the URL.
(function () {
  'use strict';
  const user = { id: 'dev-user', email: 'dev@localhost', name: 'Dev user', role: 'user', tokens: 99 };
  const now = () => new Date().toISOString();
  window.Auth = {
    signIn: async () => ({}), signOut: async () => { location.href = '/'; }, sendReset: async () => {}, setPassword: async () => {},
    consumeUrl: async () => null, token: () => 'dev-token', session: () => ({ user }), hasSession: () => true,
    requireUser: async () => ({ profile: user }),
    requireAdmin: async () => { throw new Error('Not an admin (fake login)'); },
    profile: async () => user,
    rest: async (path, opts) => (opts && opts.method && opts.method !== 'GET' ? {} : []),
    rpc: async (fn) => (fn === 'calculate' ? { id: 'dev-' + Date.now(), created_at: now(), balance: user.tokens, charged: false }
      : fn === 'finalize_ofp' ? { id: 1, balance: user.tokens, charged: false } : {})
  };

  const KEY = 'sr20calc.v2';
  if (localStorage.getItem(KEY) && !/[?&]sample\b/.test(location.search)) return;
  const pt = (x) => Object.assign({ elev: 1125, rwy: '21', hdg: 210, len: 8500, surf: 'paved', wdir: 240, wspd: 12, wgust: 18, qnh: 29.85, oat: 27,
    slope: 0, eflaps: '100', dur: 60, trip: 15, gnd: 30, ac: false }, x);
  const s = {
    reg: 'N402AV', bem: 2201, bemCg: 143.9, date: now().slice(0, 10), time: '15:00', w1: 180, w2: 170, bag: 18, fuelTO: 50,
    trim: 'T/O 0', vrbWorst: true, sheetMode: 'lat', nR: 2, R0: 'KGYR', R1: 'KBXK',
    mode: 'result', calcId: 'dev-sample', calcAt: now(), edited: { 'L0.oat': true }
  };
  const points = { L0: pt({ ac: true }), D: pt({ elev: 853, rwy: '05', hdg: 50, len: 5300, wdir: 90, wspd: 4, wgust: '', qnh: 29.8, oat: 33 }) };
  for (const p in points) for (const k in points[p]) s[p + '.' + k] = points[p][k];
  localStorage.setItem(KEY, JSON.stringify(s));
})();
