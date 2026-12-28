'use strict';
/* La Bibliothèque — logique du mini-jeu Steve (testable sans navigateur). */
(function (root, factory) {
  var api = factory();
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (root) root.BIBLIO_GAME = api;
})(typeof window !== 'undefined' ? window : null, function () {
  var W = 390, H = 640;
  function rng(seed) {
    var s = seed >>> 0 || 123456789;
    return function () {
      s ^= s << 13; s ^= s >>> 17; s ^= s << 5;
      return ((s >>> 0) / 4294967296);
    };
  }
  function speedFor(score) { return Math.min(362, 168 + score * 3.2); }
  function createState(seed) {
    var rand = rng(seed || 20261228);
    var state = {
      w: W, h: H, time: 0, score: 0, emeralds: 0, speed: speedFor(0),
      running: false, over: false, paused: false,
      steve: { x: 72, y: 356, w: 42, h: 84, vy: 0, grounded: true },
      pillars: [], gems: [], rand: rand, nextId: 1,
      endermanAt: -10, endermanCount: 0, lastMilestone: 0, jumpBuffer: 0
    };
    state.pillars.push({ id: 0, x: -30, w: 190, top: 440, scored: true });
    var x = 160;
    while (x < W + 260) x = spawnPillar(state, x);
    return state;
  }
  function spawnPillar(state, x) {
    var gap = 76 + state.rand() * 42 + Math.min(82, state.score * 1.45);
    var px = x + gap;
    var w = 96 + state.rand() * 44;
    var prev = state.pillars[state.pillars.length - 1];
    var top = prev ? prev.top + (state.rand() * 68 - 34) : 440;
    top = Math.max(392, Math.min(512, top));
    var pillar = { id: state.nextId++, x: px, w: w, top: top, scored: false };
    state.pillars.push(pillar);
    if (state.rand() < 0.72) {
      state.gems.push({
        x: x + gap / 2, y: Math.min(prev ? prev.top : top, top) - 92 - state.rand() * 38,
        r: 17, taken: false
      });
    }
    return px + w;
  }
  function jump(state) {
    if (!state.running || state.over || state.paused) return false;
    if (!state.steve.grounded) { state.jumpBuffer = 0.14; return false; }
    state.steve.vy = -855;
    state.steve.grounded = false;
    return true;
  }
  function overlaps(a, b) {
    return a.x < b.x + b.w && a.x + a.w > b.x;
  }
  function step(state, dt) {
    if (!state.running || state.over || state.paused) return state;
    dt = Math.min(0.033, Math.max(0, dt || 0));
    state.time += dt;
    if (state.jumpBuffer > 0) state.jumpBuffer -= dt;
    state.speed = speedFor(state.score);
    var dx = state.speed * dt;
    var s = state.steve;
    var prevBottom = s.y + s.h;
    state.pillars.forEach(function (p) { p.x -= dx; });
    state.gems.forEach(function (g) { g.x -= dx; });

    if (!s.grounded) {
      s.vy += 1760 * dt;
      s.y += s.vy * dt;
    }
    var bottom = s.y + s.h;
    var support = null;
    state.pillars.forEach(function (p) {
      if (overlaps(s, p) && prevBottom <= p.top + 8 && bottom >= p.top && s.vy >= 0) support = p;
    });
    if (support) {
      s.y = support.top - s.h;
      s.vy = 0;
      if (!s.grounded && !support.scored) {
        support.scored = true;
        state.score += 1;
        if (state.score % 50 === 0 && state.score !== state.lastMilestone) {
          state.lastMilestone = state.score;
          state.endermanAt = state.time;
          state.endermanCount += 1;
        }
      }
      s.grounded = true;
      if (state.jumpBuffer > 0) { state.jumpBuffer = 0; jump(state); }
    } else if (s.grounded) {
      var still = state.pillars.some(function (p) {
        return overlaps(s, p) && Math.abs((s.y + s.h) - p.top) < 2;
      });
      if (still) {
        var p0 = state.pillars.filter(function (p) { return overlaps(s, p); })[0];
        if (p0) s.y = p0.top - s.h;
      } else {
        s.grounded = false;
        s.vy = 30;
      }
    }
    // Collision latérale avec un pilier plus haut que les pieds.
    if (!state.over) {
      var hit = state.pillars.some(function (p) {
        return overlaps(s, p) && s.y + s.h > p.top + 30 && s.y < p.top + 120;
      });
      if (hit) state.over = true;
    }
    var cx = s.x + s.w / 2, cy = s.y + s.h / 2;
    state.gems.forEach(function (g) {
      if (!g.taken && Math.hypot(g.x - cx, g.y - cy) < g.r + 34) {
        g.taken = true;
        state.emeralds += 1;
      }
    });
    if (s.y > H + 40) state.over = true;
    state.pillars = state.pillars.filter(function (p) { return p.x + p.w > -80; });
    state.gems = state.gems.filter(function (g) { return !g.taken && g.x > -50; });
    var last = state.pillars[state.pillars.length - 1];
    while (last && last.x + last.w < W + 280) {
      spawnPillar(state, last.x + last.w);
      last = state.pillars[state.pillars.length - 1];
    }
    return state;
  }
  function endermanVisible(state) {
    return state.time - state.endermanAt >= 0 && state.time - state.endermanAt < 3.2;
  }
  return {
    W: W, H: H, createState: createState, jump: jump, step: step,
    speedFor: speedFor, endermanVisible: endermanVisible
  };
});
