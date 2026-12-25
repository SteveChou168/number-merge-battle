(function () {
  'use strict';
  var $ = function (id) { return document.getElementById(id); };
  var C = JSON.parse($('copy').textContent), A = C.assets, T = C.t;
  var fill = function (s, o) { return s.replace(/\{(\w+)\}/g, function (_, k) { return o[k]; }); };
  var rnd = function (a, b) { return a + Math.random() * (b - a); };
  var pick = function (list) { return list[Math.floor(Math.random() * list.length)]; };
  var clamp = function (v, a, b) { return Math.max(a, Math.min(b, v)); };
  var calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---- sound: nothing is fetched until it is asked for ---- */
  var sound = { on: false, song: null, ctx: null, clips: {} };
  function playSong() {
    if (sound.song) sound.song.pause();
    sound.song = null;
    if (!sound.on) return;
    var song = sound.song = new Audio(A + 'audio/' + C.rivals[duel.round].song + '.m4a');
    song.loop = true; song.volume = .32;
    song.play().catch(function () { if (sound.song === song) setSound(false); });
  }
  function clip(name) {
    return sound.clips[name] || (sound.clips[name] = fetch(A + 'audio/' + name + '.m4a')
      .then(function (r) { return r.arrayBuffer(); })
      .then(function (b) { return new Promise(function (ok, no) { sound.ctx.decodeAudioData(b, ok, no); }); }));
  }
  function fx(name, volume) {
    if (!sound.on || !sound.ctx) return;
    clip(name).then(function (data) {
      if (!sound.on) return;
      var node = sound.ctx.createBufferSource(), gain = sound.ctx.createGain();
      node.buffer = data; gain.gain.value = volume || .5;
      node.connect(gain); gain.connect(sound.ctx.destination); node.start();
    }).catch(function () {});
  }
  function setSound(on) {
    sound.on = on;
    if (on && !sound.ctx) { var K = window.AudioContext || window.webkitAudioContext; if (K) sound.ctx = new K(); }
    if (on && sound.ctx) { sound.ctx.resume(); ['drop', 'merge', 'throw'].forEach(function (n) { clip(n).catch(function () {}); }); }
    $('sound').classList.toggle('on', on);
    $('sound').setAttribute('aria-pressed', on);
    $('sound').textContent = C.sound[on ? 1 : 0];
    playSong();
  }
  $('sound').addEventListener('click', function () { setSound(!sound.on); });
  function hush(quiet) {
    if (!sound.on || !sound.song) return;
    if (quiet) sound.song.pause(); else sound.song.play().catch(function () {});
  }
  document.addEventListener('visibilitychange', function () { hush(document.hidden || !$('trailer').paused); });
  $('trailer').addEventListener('play', function () { hush(true); });
  ['pause', 'ended'].forEach(function (e) { $('trailer').addEventListener(e, function () { hush(false); }); });

  /* ---- pieces, drawn once per look and value ---- */
  var LOOKS = {
    candy: ['62C2E4', '4AA3D8', '6DCB74', 'A6CF54', 'F2C14E', 'F29441', 'EB6A5C', 'D46AB0', '8E5FD6'],
    neon: ['00C2FF', '00E5A8', '65FF4F', 'D9FF2E', 'FFB300', 'FF5E3A', 'FF2E93', 'D53BFF', '6E56FF'],
    crystal: ['7DD3FC', '38BDF8', '2DD4BF', '34D399', '60A5FA', '818CF8', 'A78BFA', 'E879F9', '38D9A9'],
    magma: ['78716C', 'B45309', 'D97706', 'EA580C', 'EF4444', 'DC2626', 'E11D48', '9333EA', 'F59E0B'],
    royal: ['3B82F6', '10B981', '0EA5E9', '8B5CF6', 'D946EF', 'EC4899', 'F97316', 'EAB308', 'D97706']
  };
  var PX = 168, sprites = {}, strips = {};
  function picture(src) {
    if (!strips[src]) { strips[src] = new Image(); strips[src].onload = function () { sprites = {}; drawRow(); wake(); }; strips[src].src = A + src + '.webp'; }
    return strips[src].complete && strips[src].naturalWidth ? strips[src] : null;
  }
  function box(g, x, y, w, h, r) {
    g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath();
  }
  function sprite(look, level, bare) {
    var key = look + level + (bare ? 'b' : '');
    if (sprites[key]) return sprites[key];
    var c = document.createElement('canvas'), g = c.getContext('2d'), n = String(2 << level);
    c.width = c.height = PX;
    var m = 3, w = PX - m * 2, r = PX * .2;
    var write = function (size, y, color, edge) {
      g.font = '900 ' + size + 'px "NM Latin", sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
      if (edge) { g.lineWidth = size * .2; g.lineJoin = 'round'; g.strokeStyle = edge; g.strokeText(n, PX / 2, y); }
      g.fillStyle = color; g.fillText(n, PX / 2, y);
    };
    if (!LOOKS[look]) {
      var strip = picture('piece/' + look);
      if (!strip) return sprite('candy', level, bare);
      var grad = g.createLinearGradient(0, 0, 0, PX);
      grad.addColorStop(0, '#ffffff'); grad.addColorStop(1, '#dcd6f5');
      box(g, m, m, w, w, r); g.fillStyle = grad; g.fill();
      g.drawImage(strip, level * 160, 0, 160, 160, PX * .06, bare ? PX * .06 : PX * .01, PX * .88, PX * .88);
      if (!bare) write(PX * .27, PX * .84, '#ffffff', '#1a0f4a');
    } else {
      var hex = '#' + LOOKS[look][level], dark = look === 'neon' || look === 'magma', size = PX * [.56, .56, .56, .5, .5, .5, .4, .4, .4][level];
      box(g, m, m, w, w, r); g.fillStyle = dark ? '#140b2e' : hex; g.fill();
      g.save(); g.clip();
      if (dark) {
        var glow = g.createRadialGradient(PX / 2, PX / 2, PX * .1, PX / 2, PX / 2, PX * .75);
        glow.addColorStop(0, hex + '22'); glow.addColorStop(1, hex); g.fillStyle = glow; g.fillRect(0, 0, PX, PX);
      } else {
        g.fillStyle = 'rgba(0,0,0,.2)'; g.fillRect(0, PX * .9, PX, PX * .1);
        g.fillStyle = 'rgba(255,255,255,.2)'; box(g, PX * .08, PX * .07, PX * .84, PX * .34, PX * .15); g.fill();
        if (look === 'crystal') {
          g.fillStyle = 'rgba(255,255,255,.26)'; g.beginPath(); g.moveTo(0, PX * .72); g.lineTo(PX * .72, 0); g.lineTo(PX, 0); g.lineTo(0, PX); g.fill();
        }
      }
      g.restore();
      if (dark || look === 'royal') { box(g, m + 4, m + 4, w - 8, w - 8, r - 4); g.lineWidth = 9; g.strokeStyle = look === 'royal' ? '#FFE57F' : hex; g.stroke(); }
      if (!bare) write(size, PX * .53, '#ffffff', dark ? null : 'rgba(26,15,74,.22)');
    }
    return (sprites[key] = c);
  }

  /* ---- one board: the app's sizes, danger line, gravity and rules ---- */
  var W = 300, H = 430, LINE = 92, HALF = [20, 25, 30, 35, 40, 50, 55, 65, 75], STEP = 1 / 90, GOAL = 6;
  function Board(canvas, frame) {
    this.canvas = canvas; this.frame = frame; this.g = canvas.getContext('2d');
    this.look = 'candy'; this.clear();
  }
  Board.prototype = {
    clear: function () {
      this.p = []; this.marks = []; this.queue = []; this.aim = W / 2; this.next = [0, 1]; this.cool = 0; this.over = 0; this.best = 0;
      this.energy = 0; this.goal = 60; this.cards = []; this.flip = this.mono = this.pause = this.wind = this.shade = this.shake = 0;
      this.world = null; this.wave = null; this.dino = null; this.turned = 0; this.dead = false;
      this.frame.classList.remove('flip', 'mono');
    },
    add: function (l, x, y, kind) {
      var h = kind ? 23 : HALF[l], q = { l: kind ? -1 : l, kind: kind || '', h: h, x: clamp(x, h, W - h), y: y, vx: 0, vy: 0, px: 0, py: 0, age: 0, pop: 0, ice: 0, a: 0, low: 0 };
      this.p.push(q); return q;
    },
    drop: function (x) {
      if (this.cool > 0 || this.pause > 0 || this.dead) return false;
      this.add(this.next[0], x, 40); this.cool = .45;
      this.next = [this.next[1], pick([0, 0, 1, 1, 2])];
      return true;
    },
    top: function () { var y = H; this.p.forEach(function (q) { if (q.age > .8) y = Math.min(y, q.y - q.h); }); return y; },
    step: function (dt) {
      var self = this, p = this.p, i, j, k, a, b;
      this.cool -= dt; this.shake = Math.max(0, this.shake - dt);
      ['flip', 'mono'].forEach(function (n) { if (self[n] > 0) { self[n] -= dt; self.frame.classList.toggle(n, self[n] > 0); } });
      if (this.world && (this.world.t -= dt) <= 0) this.world = null;
      this.marks = this.marks.filter(function (m) { return (m.t += dt) < m.life; });
      if (this.pause > 0) {
        if ((this.pause -= dt) <= 0) p.filter(function (q) { return !q.kind; }).sort(function () { return Math.random() - .5; }).slice(0, 2).forEach(function (q) { q.kind = 'stone'; q.l = -1; q.age = 1; q.pop = .3; });
        return;
      }
      for (i = this.queue.length - 1; i >= 0; i--) if ((this.queue[i].t -= dt) <= 0) this.queue.splice(i, 1)[0].run();
      if (this.dino && (this.dino.t += dt) > 2.4) this.dino = null;
      if (this.wave) {
        this.wave.x += this.wave.d * 210 * dt;
        if (this.wave.x < -120 || this.wave.x > W + 120) this.wave = null;
      }
      if (this.wind > 0) this.wind -= dt;
      for (i = 0; i < p.length; i++) {
        a = p[i]; a.age += dt; a.pop = Math.max(0, a.pop - dt); if (a.ice > 0) a.ice -= dt;
        a.vy += 1500 * dt; a.vx *= 1 - 3.2 * dt;
        if (this.wind > 0) a.vx += Math.sin(this.wind * 4.2) * 2300 * dt;
        if (this.wave && Math.abs(a.x - this.wave.x) < 46) { a.vx += this.wave.d * 2600 * dt; a.vy -= 900 * dt; }
        a.vy = clamp(a.vy, -900, 900); a.vx = clamp(a.vx, -500, 500);
        a.px = a.x; a.py = a.y; a.x += a.vx * dt; a.y += a.vy * dt;
      }
      var pairs = [];
      for (k = 0; k < 7; k++) {
        for (i = 0; i < p.length; i++) for (j = i + 1; j < p.length; j++) {
          a = p[i]; b = p[j];
          var s = a.h + b.h, ox = s - Math.abs(a.x - b.x), oy = s - Math.abs(a.y - b.y);
          if (ox <= -1.2 || oy <= -1.2) continue;
          if (a.l === b.l && a.l >= 0 && a.ice <= 0 && b.ice <= 0 && a.l < 8) pairs.push([a, b]);
          if (ox <= 0 || oy <= 0) continue;
          var ma = 1 / (a.h * a.h), mb = 1 / (b.h * b.h), f = ma / (ma + mb), dir;
          if (oy <= ox || (Math.abs(a.py - b.py) >= s - 3)) {
            dir = a.y < b.y ? -1 : 1;
            a.y += dir * oy * f; b.y -= dir * oy * (1 - f);
            /* Barely perched on a corner: slide off rather than balance. */
            if (ox < Math.min(a.h, b.h) * .5) { var out = a.x < b.x ? -1 : 1, up = dir < 0 ? a : b; up.x += (up === a ? out : -out) * .22; }
          } else { dir = a.x < b.x ? -1 : 1; a.x += dir * ox * f; b.x -= dir * ox * (1 - f); }
        }
        for (i = 0; i < p.length; i++) { a = p[i]; a.x = clamp(a.x, a.h, W - a.h); if (a.y > H - a.h) a.y = H - a.h; }
      }
      for (i = 0; i < p.length; i++) {
        a = p[i];
        a.vx = (a.x - a.px) / dt; a.vy = (a.y - a.py) / dt;
        if (Math.abs(a.vx) < 6) a.vx = 0;
        /* A solver push must not turn into a launch. */
        a.vy = Math.max(a.vy, a.jump > 0 ? -900 : -60); if (a.jump > 0) a.jump -= dt;
      }
      pairs.forEach(function (q) {
        if (q[0].gone || q[1].gone) return;
        var keep = q[0].y > q[1].y ? q[0] : q[1], lose = keep === q[0] ? q[1] : q[0];
        lose.gone = true; keep.l++; keep.h = HALF[keep.l]; keep.pop = .24; keep.vx = 0; keep.vy = 0; keep.age = Math.min(keep.age, .5);
        keep.x = clamp((keep.x + lose.x) / 2, keep.h, W - keep.h);
        var v = 2 << keep.l;
        self.best = Math.max(self.best, keep.l); self.energy += v;
        self.marks.push({ t: 0, life: .7, x: keep.x, y: keep.y - keep.h, text: '+' + v, h: keep.h });
        if (self.onmerge) self.onmerge(keep.l);
      });
      this.p = p.filter(function (q) {
        if (q.kind === 'bomb' && q.age > 2.4) { self.blast(q); return false; }
        return !q.gone && !(q.kind === 'stone' && q.age > 20);
      });
      this.over = this.p.some(function (q) { return q.age > 1 && q.y - q.h < LINE; }) ? this.over + dt : 0;
    },
    blast: function (bomb) {
      this.shake = .35; fx('bomb', .5);
      this.marks.push({ t: 0, life: .5, x: bomb.x, y: bomb.y, boom: true });
      this.p.forEach(function (q) { if (q !== bomb) { q.jump = .4; q.vy = -rnd(480, 760); q.vx = clamp((q.x - bomb.x) * 5, -380, 380); } });
    },
    later: function (t, run) { this.queue.push({ t: t, run: run }); },
    fall: function (l, kind) { this.add(l, rnd(24, W - 24), -30, kind); },
    /* A trap lands on this board; from is the board that threw it. */
    hit: function (id, from) {
      var self = this, n;
      if (id === 'stone') for (n = 0; n < 3; n++) this.later(n * .22, function () { self.fall(0, 'stone'); });
      else if (id === 'bomb') this.fall(0, 'bomb');
      else if (id === 'rain') for (n = 0; n < 9; n++) (function (k) { self.later(k * .18, function () { self.fall(pick([0, 0, 1]), k % 4 === 3 ? 'stone' : ''); }); })(n);
      else if (id === 'freeze') this.p.filter(function (q) { return !q.kind; }).sort(function (a, b) { return a.y - b.y; }).slice(0, 4).forEach(function (q) { q.ice = 4.5; });
      else if (id === 'dino') { this.dino = { t: 0 }; this.later(2.1, function () { self.fall(0, 'stone'); self.fall(1); self.fall(0); }); }
      else if (id === 'mirror') this.flip = 6;
      else if (id === 'mono') this.mono = 6;
      else if (id === 'pause') this.pause = 2.6;
      else if (id === 'wind') this.wind = 3;
      else if (id === 'tsunami') { n = Math.random() < .5 ? 1 : -1; this.wave = { d: n, x: n > 0 ? -90 : W + 90 }; }
      else if (id === 'monkey') {
        var big = from && from.p.filter(function (q) { return !q.kind; }).sort(function (a, b) { return b.l - a.l; })[0], level = from ? big ? big.l : -1 : 4;
        if (big) big.gone = true, from.p = from.p.filter(function (q) { return !q.gone; });
        if (level >= 0) this.later(.2, function () { self.fall(level); });
      } else { picture('piece/' + id); this.world = { id: id, t: 8 }; }
      fx({ pets: 'world', beasts: 'world', fruit: 'world', funny: 'world', bomb: 'throw' }[id] || id, .45);
    },
    draw: function (live) {
      var c = this.canvas, g = this.g, dpr = Math.min(2, window.devicePixelRatio || 1), w = Math.round(c.clientWidth * dpr), self = this;
      if (!w) return;
      if (c.width !== w) { c.width = w; c.height = Math.round(w * H / W); }
      var s = w / W, still = this.pause > 0;
      g.setTransform(s, 0, 0, s, 0, 0); g.clearRect(0, 0, W, H);
      if (this.shake > 0 && !calm) g.translate(rnd(-5, 5), rnd(-5, 5));
      g.strokeStyle = 'rgba(255,255,255,.07)'; g.lineWidth = 1; g.beginPath();
      for (var x = 50; x < W; x += 50) { g.moveTo(x, 0); g.lineTo(x, H); }
      for (x = 30; x < H; x += 50) { g.moveTo(0, x); g.lineTo(W, x); }
      g.stroke();
      var hot = this.over > 0;
      g.strokeStyle = hot ? '#ff4b5c' : 'rgba(255,120,130,.6)'; g.lineWidth = hot ? 3 : 2; g.setLineDash([9, 7]);
      g.beginPath(); g.moveTo(0, LINE); g.lineTo(W, LINE); g.stroke(); g.setLineDash([]);
      if (hot) { g.font = '900 17px "NM Latin", "NM Round", sans-serif'; g.textAlign = 'center'; g.fillStyle = '#ff8b95'; g.fillText(fill(C.danger, { s: Math.max(0, 2.5 - this.over).toFixed(1) }), W / 2, LINE - 9); }
      var look = this.world ? this.world.id : this.look, bare = !!this.world;
      if (live && !still) {
        var l = this.next[0], h = HALF[l], ax = clamp(this.aim, h, W - h);
        g.strokeStyle = 'rgba(255,255,255,.35)'; g.lineWidth = 2; g.setLineDash([3, 8]); g.beginPath(); g.moveTo(ax, 40 + h); g.lineTo(ax, H); g.stroke(); g.setLineDash([]);
        g.globalAlpha = this.cool > 0 ? .4 : 1; g.drawImage(sprite(look, l, bare), ax - h, 40 - h, h * 2, h * 2); g.globalAlpha = 1;
      }
      this.p.forEach(function (q) {
        var h = q.h * (1 + (calm ? 0 : Math.sin(q.pop / .24 * Math.PI) * .13)), art;
        if (q.kind) {
          art = picture('trap/' + q.kind);
          if (!art) return;
          if (q.kind === 'stone' && q.age > 17) g.globalAlpha = .55;
          if (q.kind === 'bomb') h *= 1.15 + Math.sin(q.age * q.age * 9) * .1;
          var r = art.width / art.height, bw = h * 2.2 * Math.min(1, r), bh = h * 2.2 * Math.min(1, 1 / r);
          g.drawImage(art, q.x - bw / 2, q.y - bh / 2, bw, bh); g.globalAlpha = 1;
          return;
        }
        g.drawImage(sprite(look, q.l, bare), q.x - h, q.y - h, h * 2, h * 2);
        if (q.ice > 0) { g.fillStyle = 'rgba(190,240,255,.62)'; box(g, q.x - h, q.y - h, h * 2, h * 2, h * .35); g.fill(); g.strokeStyle = '#fff'; g.lineWidth = 3; g.stroke(); }
      });
      if (this.wave) { art(picture('trap/tsunami'), this.wave.x, H - 135, 290, this.wave.d > 0); }
      if (this.wind > 0) art(picture('trap/wind'), W / 2 + Math.sin(this.wind * 4.2 + 1) * 105, H - 170, 170);
      if (this.dino) { var t = this.dino.t; art(picture('trap/dino'), W / 2 + Math.sin(t * 7) * 12, H - 180 + Math.max(0, .35 - t) * 700 + Math.max(0, t - 2.05) * 900, 330); }
      function art(img, x, y, size, turn) {
        if (!img) return;
        g.save(); g.translate(x, y); if (turn) g.scale(-1, 1); g.drawImage(img, -size / 2, -size / 2 * img.height / img.width, size, size * img.height / img.width); g.restore();
      }
      this.marks.forEach(function (m) {
        var k = m.t / m.life; g.globalAlpha = 1 - k;
        if (m.boom) { g.fillStyle = '#ffd23c'; g.beginPath(); g.arc(m.x, m.y, 30 + k * 150, 0, 7); g.fill(); }
        else { g.font = '900 21px "NM Latin", sans-serif'; g.textAlign = 'center'; g.lineWidth = 5; g.strokeStyle = '#1a0f4a'; g.strokeText(m.text, m.x, m.y - 4 - k * 26); g.fillStyle = '#ffd23c'; g.fillText(m.text, m.x, m.y - 4 - k * 26); }
        g.globalAlpha = 1;
      });
      if (still) {
        g.fillStyle = 'rgba(26,15,74,.55)'; g.fillRect(-9, -9, W + 18, H + 18); art(picture('trap/pause'), W / 2, H / 2, 150);
      }
    }
  };

  /* ---- the duel ---- */
  var you = new Board($('mine').querySelector('canvas'), $('mine')), foe = new Board($('theirs').querySelector('canvas'), $('theirs'));
  var duel = { round: 0, started: false, done: true, idle: 0, think: 0, hold: 0, plan: null, seen: true };
  var slots = Array.prototype.slice.call($('hand').querySelectorAll('button'));
  var IDS = Object.keys(C.traps);
  you.onmerge = function (l) { fx('merge', .25 + l * .05); };
  function deal(b) {
    if (b.energy < b.goal || b.cards.length > 1) return;
    b.energy = 0; b.goal = 170;
    var pool = b === foe ? C.rivals[duel.round].traps : IDS;
    b.cards.push(pick(pool.filter(function (id) { return b.cards.indexOf(id) < 0; })));
    if (b === foe) duel.hold = rnd(1.5, 4);
  }
  var shown = '';
  function hand() {
    var charge = you.cards.length > 1 ? 0 : clamp(you.energy / you.goal, 0, 1), now = you.cards.join() + '|' + charge.toFixed(2) + '|' + you.best + '|' + foe.best;
    if (now === shown) return;
    shown = now;
    slots.forEach(function (b, i) {
      var id = you.cards[i], charging = i === you.cards.length;
      if (b.dataset.id !== (id || '')) {
        b.dataset.id = id || '';
        b.querySelector('img').hidden = !id;
        if (id) b.querySelector('img').src = A + 'trap/' + id + '.webp';
        b.classList.toggle('ready', !!id);
      }
      b.querySelector('b').textContent = id ? C.traps[id][0] : charging ? C.charge + ' ' + Math.round(charge * 100) + '%' : '';
      b.setAttribute('aria-disabled', !id);
      b.setAttribute('aria-label', id ? fill(T.throwIt, { t: C.traps[id][0] }) : T.empty);
      b.querySelector('i').style.transform = 'scaleY(' + (charging && !id ? charge : 0) + ')';
    });
    $('mybest').textContent = 2 << you.best; $('foebest').textContent = 2 << foe.best;
  }
  function say(text) { $('foesay').textContent = text; }
  function fly(id, from, to, done) {
    fx('throw', .4);
    if (calm) return done();
    var a = from.getBoundingClientRect(), b = to.getBoundingClientRect(), n = new Image(), s = 92;
    n.src = A + 'trap/' + id + '.webp'; n.alt = ''; n.className = 'fly';
    document.body.appendChild(n);
    var x0 = a.left + a.width / 2 - s / 2, y0 = a.top + a.height / 2 - s / 2, x1 = b.left + b.width / 2 - s / 2, y1 = b.top + b.height / 3 - s / 2;
    n.animate([{ transform: 'translate(' + x0 + 'px,' + y0 + 'px) scale(.7)' }, { transform: 'translate(' + (x0 + x1) / 2 + 'px,' + (Math.min(y0, y1) - 30) + 'px) scale(1.35) rotate(180deg)' }, { transform: 'translate(' + x1 + 'px,' + y1 + 'px) scale(1) rotate(360deg)' }], { duration: 430, easing: 'ease-in', fill: 'both' });
    setTimeout(function () { n.remove(); done(); }, 430);
  }
  function toss(who, i) {
    var id = who.cards[i], other = who === you ? foe : you, round = duel.round;
    if (!id || duel.done || who.pause > 0) return;
    duel.started = true; duel.idle = 0;
    who.cards.splice(i, 1);
    if (who === you) say(T.ouch); else { say(fill(T.incoming, { t: C.traps[id][0] })); $('say').textContent = C.traps[id][0] + ' ' + C.traps[id][1]; }
    fly(id, who === you ? slots[i] : $('face'), other.frame, function () { if (!duel.done && duel.round === round) other.hit(id, who); });
  }
  slots.forEach(function (b, i) { b.addEventListener('click', function () { toss(you, i); }); });

  /* The rival looks for a match on top, then for the lowest spot; how sloppily depends on who it is. */
  function choose(b, slop) {
    var l = b.next[0], h = HALF[l], best = -1e9, at = W / 2;
    for (var x = h; x <= W - h; x += 10) {
      var y = H, on = null, score;
      b.p.forEach(function (q) { if (Math.abs(q.x - x) < q.h + h - 3 && q.y - q.h < y) { y = q.y - q.h; on = q; } });
      score = y + (on && on.l === l ? 420 : 0) + Math.random() * slop;
      b.p.forEach(function (q) { if (q.l === l && q !== on && Math.abs(q.y - (y - h)) < h && Math.abs(q.x - x) < q.h + h + 8) score += 260; });
      if (score > best) { best = score; at = x; }
    }
    return at;
  }
  function rival(dt) {
    var r = C.rivals[duel.round];
    duel.idle += dt;
    if (duel.idle > 10) return;
    if ((duel.think -= dt) <= 0 && foe.pause <= 0) { foe.drop(choose(foe, r.slop * (foe.world || foe.flip > 0 || foe.mono > 0 ? 2.5 : 1))); duel.think = r.pace * rnd(.8, 1.25); }
    if (foe.cards.length && (duel.hold -= dt) <= 0) { toss(foe, 0); duel.hold = rnd(3, 5); }
  }
  function start(round) {
    var r = C.rivals[round];
    duel.round = round; duel.started = duel.done = false; duel.idle = 0; duel.think = 1; shown = '';
    [you, foe].forEach(function (b) {
      b.clear();
      [[3, 38, 0], [2, 105, 0], [1, 160, 0], [2, 262, 0], [0, 206, 0]].forEach(function (q) { b.add(q[0], q[1], H - HALF[q[0]]); });
      b.best = 3; b.next = [1, 0];
      b.frame.style.backgroundImage = 'url(' + A + 'arena/' + r.arena + '.webp)';
    });
    $('face').src = A + 'rival/' + r.id + '.webp'; $('foename').textContent = r.name; $('round').textContent = fill(T.round, { n: round + 1 });
    say(r.hello); $('say').textContent = ''; $('hint').hidden = false; $('over').hidden = true; $('duel').inert = false;
    if (sound.on) playSong();
    hand(); wake();
  }
  function finish(won, why) {
    duel.done = true; duel.won = won;
    var last = duel.round === C.rivals.length - 1;
    fx(won ? 'win' : 'lose', .6); hush(true);
    $('overart').src = A + (won ? 'win' : 'lose') + '.webp';
    $('overh').textContent = won ? last ? T.allH : fill(T.winH, { r: C.rivals[duel.round].name }) : T.loseH;
    $('overp').textContent = won ? last ? T.allP : T.winP[why] : T.loseP[why];
    $('again').textContent = won ? last ? T.replay : fill(T.nextUp, { r: C.rivals[duel.round + 1].name }) : T.retry;
    $('duel').inert = true;
    setTimeout(function () { $('over').hidden = false; $('again').focus({ preventScroll: true }); }, 700);
  }
  $('again').addEventListener('click', function () {
    start(duel.won ? (duel.round + 1) % C.rivals.length : duel.round);
    $('mine').focus({ preventScroll: true });
  });

  function aimAt(e) {
    var r = $('mine').getBoundingClientRect(), x = (e.clientX - r.left) / r.width * W;
    you.aim = you.flip > 0 ? W - x : x;
  }
  function letGo() {
    if (duel.done || !you.drop(you.aim)) return;
    duel.started = true; duel.idle = 0; $('hint').hidden = true; fx('drop', .35);
  }
  var held = false;
  $('mine').addEventListener('pointerdown', function (e) { if (e.button) return; held = true; aimAt(e); });
  $('mine').addEventListener('pointermove', function (e) { if (held || e.pointerType === 'mouse') aimAt(e); });
  $('mine').addEventListener('pointerup', function (e) { if (!held) return; held = false; aimAt(e); letGo(); });
  $('mine').addEventListener('pointercancel', function () { held = false; });
  $('mine').addEventListener('keydown', function (e) {
    var way = you.flip > 0 ? -1 : 1;
    if (e.key === 'ArrowLeft') you.aim = clamp(you.aim - 16 * way, 20, W - 20);
    else if (e.key === 'ArrowRight') you.aim = clamp(you.aim + 16 * way, 20, W - 20);
    else if (e.key === ' ' || e.key === 'Enter' || e.key === 'ArrowDown') { if (!e.repeat) letGo(); }
    else if (e.key === '1' || e.key === '2') toss(you, e.key - 1);
    else return;
    e.preventDefault();
  });

  /* ---- the trap table: pick one and watch it land ---- */
  var lab = new Board($('labboard').querySelector('canvas'), $('labboard')), labSeen = false, labClock = 0;
  var STACK = [[4, 40, 390], [3, 118, 395], [2, 186, 400], [4, 256, 390], [1, 30, 320], [2, 84, 320], [0, 140, 340], [3, 200, 330], [1, 262, 325], [3, 60, 255], [0, 240, 280]];
  function show(id) {
    lab.clear(); lab.best = 0; lab.cool = 1e9;
    STACK.forEach(function (q) { lab.add(q[0], q[1], q[2]).age = 1; });
    for (var i = 0; i < 90; i++) lab.step(STEP);
    lab.marks = [];
    Array.prototype.forEach.call($('traplist').children, function (li) { li.firstElementChild.setAttribute('aria-pressed', li.firstElementChild.dataset.id === id); });
    $('trapname').textContent = C.traps[id][0]; $('trapdoes').textContent = C.traps[id][1];
    lab.later(.35, function () { lab.hit(id, null); });
    labClock = 9.5; wake();
  }
  $('traplist').addEventListener('click', function (e) {
    var b = e.target.closest('button');
    if (!b) return;
    show(b.dataset.id);
    var r = $('labboard').getBoundingClientRect();
    if (r.top < 60 || r.bottom > innerHeight) $('labboard').scrollIntoView({ block: 'center', behavior: calm ? 'auto' : 'smooth' });
  });

  /* ---- looks: the row shows it, the first screen wears it ---- */
  var row = $('lookrow'), wearing = 'candy';
  function drawRow() {
    var dpr = Math.min(2, window.devicePixelRatio || 1), w = Math.round(row.clientWidth * dpr), g = row.getContext('2d');
    if (!w) return;
    var narrow = row.clientWidth < 620, total = 0, gap = 10, lines = narrow ? [[0, 1, 2, 3, 4], [5, 6, 7, 8]] : [[0, 1, 2, 3, 4, 5, 6, 7, 8]], tall = 0;
    lines.forEach(function (n) { var s = -gap; n.forEach(function (l) { s += HALF[l] * 2 + gap; }); total = Math.max(total, s); tall += HALF[n[n.length - 1]] * 2 + gap; });
    row.width = w; row.height = Math.round(w * tall / total);
    var k = w / total, y = 0; g.setTransform(k, 0, 0, k, 0, 0);
    lines.forEach(function (n) {
      var sum = -gap; n.forEach(function (l) { sum += HALF[l] * 2 + gap; });
      var x = (total - sum) / 2; y += HALF[n[n.length - 1]] * 2;
      n.forEach(function (l) { var s = HALF[l] * 2; g.drawImage(sprite(wearing, l), x, y - s, s, s); x += s + gap; });
      y += gap;
    });
  }
  $('looks').addEventListener('click', function (e) {
    var b = e.target.closest('button');
    if (!b) return;
    wearing = you.look = b.dataset.id;
    Array.prototype.forEach.call($('looks').querySelectorAll('button'), function (x) { x.setAttribute('aria-pressed', x === b); });
    $('lookhow').textContent = b.dataset.how; $('lookon').hidden = false;
    drawRow(); wake();
  });

  /* ---- one clock for everything, asleep when nothing is in view ---- */
  var last = 0, spare = 0, awake = false;
  function wake() { if (!awake) { awake = true; last = 0; requestAnimationFrame(tick); } }
  function tick(now) {
    var dt = last ? Math.min(.05, (now - last) / 1000) : 0; last = now; spare += dt;
    var fight = duel.seen && !duel.done;
    while (spare >= STEP) {
      spare -= STEP;
      if (fight) {
        you.step(STEP); foe.step(STEP); deal(you); deal(foe);
        if (duel.started) rival(STEP);
        if (you.best >= GOAL) { finish(true, 0); break; }
        if (foe.best >= GOAL) { finish(false, 0); break; }
        if (foe.over > 2.5) { finish(true, 1); break; }
        if (you.over > 2.5) { finish(false, 1); break; }
      }
      if (labSeen && labClock > 0) { lab.step(STEP); labClock -= STEP; }
    }
    if (duel.seen) { you.draw(!duel.done); foe.draw(false); hand(); }
    if (labSeen) lab.draw(false);
    if ((duel.seen && !duel.done) || (labSeen && labClock > 0)) requestAnimationFrame(tick); else awake = false;
  }
  new IntersectionObserver(function (e) { duel.seen = e[e.length - 1].isIntersecting; if (duel.seen) wake(); }, { threshold: .25 }).observe($('mine'));
  new IntersectionObserver(function (e) {
    labSeen = e[e.length - 1].isIntersecting;
    if (labSeen && !lab.p.length) show('stone');
    if (labSeen) wake();
  }, { threshold: .3 }).observe($('labboard'));
  addEventListener('resize', function () { drawRow(); wake(); });
  ['stone', 'bomb'].forEach(function (n) { picture('trap/' + n); });
  start(0); drawRow();
  if (document.fonts && document.fonts.load) document.fonts.load('900 40px "NM Latin"').then(function () { sprites = {}; drawRow(); wake(); });

  var menu = document.querySelector('.menu');
  document.addEventListener('click', function (e) { if (!menu.contains(e.target) || e.target.closest('a')) menu.open = false; });

  /* On a phone the download button follows once the first one has gone, but never over the trap board. */
  var inView = {}, watch = new IntersectionObserver(function (e) {
    e.forEach(function (x) { inView[x.target.className] = x.isIntersecting; });
    document.querySelector('.dock').classList.toggle('on', !inView.hero && !inView.end && !inView.traps);
  });
  ['.hero', '.end', '.traps'].forEach(function (s) { watch.observe(document.querySelector(s)); });
})();
