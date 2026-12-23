/* =========================================================
   坤坤 · 动作系统 (pet-rig.js v4 · 照片皮肤)
   ---------------------------------------------------------
   还原 kun.png 照片形象；用分块遮罩模拟关节，做：
   站立 / 走动（整屏漫游）/ 跳 / 挥手 / 躺下 / 趴下 / 篮球舞。
   只有「点击坤坤」才会叫「哎哟你干嘛」，其他动作一律不出声。
   ========================================================= */
(function () {
  'use strict';
  var $ = function (s) { return document.querySelector(s); };

  var BONES = ['body', 'head', 'armL', 'armR', 'legL', 'legR', 'ball'];

  var REST = {
    body: { x: 0, y: 0, rot: 0, sx: 1, sy: 1 },
    head: { rot: 0, y: 0 },
    armL: { rot: 0 },
    armR: { rot: 0 },
    legL: { rot: 0, y: 0 },
    legR: { rot: 0, y: 0 },
    ball: { x: 0, y: 0, rot: 0, sc: 1 }
  };

  var ACTIONS = {
    idle: {
      loop: true, dur: 3200, frames: [
        { t: 0,   p: {} },
        { t: .5,  p: { body: { y: -4, sy: 1.01 }, head: { rot: -1.5 } } },
        { t: 1,   p: {} }
      ]
    },
    /* 走路：照片是单张正面图，腿不能分块旋转（会裂开分叉）。
       改用「重心左右转移 + 上下起伏 + 手臂小幅摆动」表现步态，腿部保持整体。 */
    walk: {
      loop: true, dur: 780, frames: [
        { t: 0,    p: { body: { y: 0, x: 0, rot: 0, sy: 1 },            armL: { rot: -6 }, armR: { rot: 6 },  head: { rot: 0 } } },
        { t: .2,   p: { body: { y: -7, x: 3, rot: -2, sy: 1.012 },      armL: { rot: -9 }, armR: { rot: 3 },  head: { rot: -2 } } },
        { t: .42,  p: { body: { y: -1, x: 3.5, rot: -.6, sy: .997 },    armL: { rot: -3 }, armR: { rot: 8 },  head: { rot: -.5 } } },
        { t: .5,   p: { body: { y: 0, x: 0, rot: 0, sy: .99 },          armL: { rot: 6 },  armR: { rot: -6 }, head: { rot: 0 } } },
        { t: .7,   p: { body: { y: -7, x: -3, rot: 2, sy: 1.012 },      armL: { rot: 3 },  armR: { rot: -9 }, head: { rot: 2 } } },
        { t: .92,  p: { body: { y: -1, x: -3.5, rot: .6, sy: .997 },    armL: { rot: 8 },  armR: { rot: -3 }, head: { rot: .5 } } },
        { t: 1,    p: { body: { y: 0, x: 0, rot: 0, sy: 1 },            armL: { rot: -6 }, armR: { rot: 6 },  head: { rot: 0 } } }
      ]
    },
    jump: {
      loop: false, dur: 900, frames: [
        { t: 0,   p: {} },
        { t: .18, p: { body: { y: 10, sy: .9, sx: 1.06 }, legL: { rot: 6 }, legR: { rot: -6 } } },
        { t: .5,  p: { body: { y: -58, sy: 1.08, sx: .96, rot: -3 }, legL: { rot: -22, y: -8 }, legR: { rot: 20, y: -8 }, armL: { rot: -30 }, armR: { rot: 28 }, ball: { y: -18, sc: 1.08 } } },
        { t: .78, p: { body: { y: 6, sy: .92, sx: 1.05 }, legL: { rot: 8 }, legR: { rot: -8 } } },
        { t: 1,   p: {} }
      ]
    },
    wave: {
      loop: false, dur: 1400, frames: [
        { t: 0,   p: {} },
        { t: .2,  p: { armR: { rot: -26 }, head: { rot: 5 }, body: { y: -4, rot: -3 } } },
        { t: .4,  p: { armR: { rot: -18 }, head: { rot: -1 }, body: { y: -2, rot: 2 } } },
        { t: .6,  p: { armR: { rot: -28 }, head: { rot: 5 }, body: { y: -4, rot: -3 } } },
        { t: .8,  p: { armR: { rot: -20 }, head: { rot: -1 }, body: { y: -2, rot: 2 } } },
        { t: 1,   p: {} }
      ]
    },
    /* 篮球舞：整套节拍动作，球由 CSS 弹跳 */
    dance: {
      loop: false, dur: 4200, frames: [
        { t: 0,    p: {} },
        { t: .08,  p: { body: { y: 8, sy: .94, sx: 1.04 } } },
        { t: .18,  p: { body: { y: -18, rot: -10, sx: 1.05 }, ball: { y: -30, rot: -20, sc: 1.1 }, armL: { rot: -16 } } },
        { t: .28,  p: { body: { y: 2, rot: 9, sy: .96 }, ball: { y: 20, rot: 16 }, armL: { rot: 8 } } },
        { t: .38,  p: { body: { y: -22, rot: -12, sx: 1.06 }, ball: { y: -34, rot: -24, sc: 1.12 }, head: { rot: 6 } } },
        { t: .48,  p: { body: { y: 0, rot: 10, sy: .96 }, ball: { y: 18, rot: 20 } } },
        { t: .58,  p: { body: { y: -26, rot: -8, sx: 1.06 }, ball: { y: -40, rot: -18, sc: 1.14 }, armR: { rot: -20 } } },
        { t: .66,  p: { body: { y: 4, rot: 12, sy: .95 }, ball: { y: 22, rot: 24 } } },
        { t: .74,  p: { body: { y: -14, rot: -6 }, ball: { y: -22, rot: -12 } } },
        { t: .82,  p: { body: { y: 0, rot: 6, sy: .97 }, ball: { y: 10, rot: 12 } } },
        { t: .90,  p: { body: { y: -8, rot: -3 }, ball: { y: -10, rot: -6 } } },
        { t: 1,    p: {} }
      ]
    }
  };

  var state = {
    action: 'idle', startTime: 0, raf: 0,
    current: clone(REST), enabled: false,
    facing: 1, autoTimer: 0,
    walkTimer: 0, voicePending: false
  };

  function clone(o) { return JSON.parse(JSON.stringify(o)); }

  function fullPose(partial) {
    var out = clone(REST);
    BONES.forEach(function (bone) {
      if (partial[bone]) Object.keys(partial[bone]).forEach(function (k) { out[bone][k] = partial[bone][k]; });
    });
    return out;
  }

  function lerp(a, b, t) { return a + (b - a) * t; }
  function easeInOut(t) { return t < .5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2; }

  function lerpPose(a, b, t) {
    var out = {};
    BONES.forEach(function (bone) {
      out[bone] = {};
      Object.keys(a[bone]).forEach(function (k) { out[bone][k] = lerp(a[bone][k], b[bone][k], t); });
    });
    return out;
  }

  function poseAt(action, t) {
    var frames = action.frames;
    if (t <= frames[0].t) return fullPose(frames[0].p);
    for (var i = 1; i < frames.length; i++) {
      if (t <= frames[i].t) {
        var f0 = frames[i - 1], f1 = frames[i];
        var span = f1.t - f0.t || 1;
        var k = easeInOut((t - f0.t) / span);
        return lerpPose(fullPose(f0.p), fullPose(f1.p), k);
      }
    }
    return fullPose(frames[frames.length - 1].p);
  }

  function applyPose(p) {
    var pet = $('#lbPet');
    if (!pet) return;
    pet.style.setProperty('--rig-x', p.body.x.toFixed(2) + 'px');
    pet.style.setProperty('--rig-y', p.body.y.toFixed(2) + 'px');
    pet.style.setProperty('--rig-rot', p.body.rot.toFixed(2) + 'deg');
    pet.style.setProperty('--rig-sx', p.body.sx.toFixed(3));
    pet.style.setProperty('--rig-sy', p.body.sy.toFixed(3));
    pet.style.setProperty('--rig-head', p.head.rot.toFixed(2) + 'deg');
    pet.style.setProperty('--rig-head-y', p.head.y.toFixed(2) + 'px');
    pet.style.setProperty('--rig-arm-l', p.armL.rot.toFixed(2) + 'deg');
    pet.style.setProperty('--rig-arm-r', p.armR.rot.toFixed(2) + 'deg');
    pet.style.setProperty('--rig-leg-l', p.legL.rot.toFixed(2) + 'deg');
    pet.style.setProperty('--rig-leg-r', p.legR.rot.toFixed(2) + 'deg');
    pet.style.setProperty('--rig-leg-l-y', p.legL.y.toFixed(2) + 'px');
    pet.style.setProperty('--rig-leg-r-y', p.legR.y.toFixed(2) + 'px');
    pet.style.setProperty('--rig-ball-x', p.ball.x.toFixed(2) + 'px');
    pet.style.setProperty('--rig-ball-y', p.ball.y.toFixed(2) + 'px');
    pet.style.setProperty('--rig-ball-rot', p.ball.rot.toFixed(2) + 'deg');
    pet.style.setProperty('--rig-ball-sc', p.ball.sc.toFixed(3));
  }

  /* ---------- 音效：只有点击坤坤时才说话 ----------
     音频直接内嵌为 base64（Opus/WebM，约 15KB），不依赖网络，点击立即发声 */
  var VOICE_SRC = 'data:audio/webm;base64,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';
  var voiceAudio = null;
  function ensureVoice() {
    if (voiceAudio) return voiceAudio;
    try {
      voiceAudio = new Audio(VOICE_SRC);
      voiceAudio.preload = 'auto';
      voiceAudio.load();
    } catch (e) { voiceAudio = null; }
    return voiceAudio;
  }
  function playVoice() {
    try {
      var a = ensureVoice();
      if (!a) return;
      a.currentTime = 0;
      a.volume = 0.5;
      var pr = a.play();
      if (pr && pr.catch) pr.catch(function () {});
    } catch (e) {}
  }
  setTimeout(ensureVoice, 1200);

  function tick(now) {
    if (!state.enabled) return;
    var act = ACTIONS[state.action] || ACTIONS.idle;
    var elapsed = now - state.startTime;
    var t = (elapsed % act.dur) / act.dur;
    if (!act.loop && elapsed >= act.dur) t = 1;

    var target = poseAt(act, t);
    state.current = lerpPose(state.current, target, .3);
    applyPose(state.current);

    if (!act.loop && elapsed >= act.dur + (act.hold || 900)) {
      play('idle');
      return;
    }
    state.raf = requestAnimationFrame(tick);
  }

  function play(name, opt) {
    if (!ACTIONS[name]) return;
    cancelAnimationFrame(state.raf);
    state.action = name;
    state.startTime = performance.now();
    state.voicePending = !!(opt && opt.voice);
    applyPose(clone(REST));
    state.current = clone(REST);
    state.raf = requestAnimationFrame(tick);
    var pet = $('#lbPet');
    if (pet) pet.setAttribute('data-action', name);
    var root = $('#lingbao');
    if (root) root.setAttribute('data-action', name);
    if (name === 'dance' && state.voicePending) playVoice();
  }

  /* ---------- 满屏走动 ---------- */
  function walkTo(nx, ny, dur) {
    var root = $('#lingbao');
    if (!root) return;
    var r = root.getBoundingClientRect();
    var dist = Math.sqrt(Math.pow(nx - r.left, 2) + Math.pow(ny - r.top, 2));
    if (dist < 40) { play('idle'); return; }
    dur = dur || Math.max(650, Math.min(2800, dist * 8));

    /* 目标点限制在视口内，避免走到屏幕外卡边 */
    var maxL = Math.max(8, window.innerWidth - root.offsetWidth - 8);
    var maxT = Math.max(60, window.innerHeight - root.offsetHeight - 8);
    nx = Math.max(8, Math.min(nx, maxL));
    ny = Math.max(60, Math.min(ny, maxT));

    /* 朝向：往左走就水平翻转 */
    var facing = nx < r.left ? -1 : 1;
    state.facing = facing;
    root.style.setProperty('--rig-flip', facing);

    root.style.right = 'auto'; root.style.bottom = 'auto';
    root.style.transition = 'left ' + dur + 'ms linear, top ' + dur + 'ms linear';
    root.style.left = nx + 'px';
    root.style.top = ny + 'px';

    play('walk');
    clearTimeout(state.walkTimer);
    state.walkTimer = setTimeout(function () {
      root.style.transition = '';
      play('idle');
      document.dispatchEvent(new CustomEvent('pet:move', { detail: { x: Math.round(nx), y: Math.round(ny) } }));
    }, dur + 60);
  }

  function roam() {
    var root = $('#lingbao');
    if (!root) return;
    var w = window.innerWidth, h = window.innerHeight;
    var pad = 40;
    var maxX = Math.max(pad, w - root.offsetWidth - pad);
    var maxY = Math.max(pad, h - root.offsetHeight - pad);
    var nx = pad + Math.random() * Math.max(1, maxX - pad);
    var ny = Math.max(90, pad + 20 + Math.random() * Math.max(1, maxY - pad - 60));
    walkTo(Math.round(nx), Math.round(ny));
  }

  /* 自主活动：多数时候四处溜达，偶尔挥个手 / 跳一下；不做倒地动作 */
  function startAuto() {
    clearTimeout(state.autoTimer);
    state.autoTimer = setTimeout(function () {
      if (!document.hidden && state.action === 'idle') {
        var r = Math.random();
        if (r < .8) roam();
        else if (r < .92) play('wave');
        else if (r < .98) play('jump');
      }
      startAuto();
    }, 7000 + Math.random() * 7000);
  }

  /* 窗口尺寸变化 / 首次载入：把宠物收回可视区域，避免整只跑出屏幕 */
  function clampIntoView(instant) {
    var root = $('#lingbao');
    if (!root) return;
    var maxL = Math.max(8, window.innerWidth - root.offsetWidth - 8);
    var maxT = Math.max(56, window.innerHeight - root.offsetHeight - 8);
    var r = root.getBoundingClientRect();
    var nx = Math.max(8, Math.min(r.left, maxL));
    var ny = Math.max(56, Math.min(r.top, maxT));
    if (Math.abs(nx - r.left) < 1 && Math.abs(ny - r.top) < 1) return;
    if (instant) root.style.transition = 'none';
    root.style.right = 'auto'; root.style.bottom = 'auto';
    root.style.left = Math.round(nx) + 'px';
    root.style.top = Math.round(ny) + 'px';
    document.dispatchEvent(new CustomEvent('pet:move', { detail: { x: Math.round(nx), y: Math.round(ny) } }));
  }

  function bindRouteReset() {
    window.addEventListener('hashchange', function () {
      if (state.action !== 'idle') setTimeout(function () { play('idle'); }, 400);
    });
    window.addEventListener('resize', function () { clampIntoView(true); });
  }

  function init() {
    if (!document.querySelector('#lbPet')) { setTimeout(init, 200); return; }
    state.enabled = true;
    applyPose(clone(REST));
    play('idle');
    clampIntoView(true);
    bindRouteReset();
    startAuto();
    window.KR = window.KR || {};
    window.KR.petRig = {
      play: play,
      walkTo: walkTo,
      roam: roam,
      actions: Object.keys(ACTIONS),
      current: function () { return state.action; }
    };
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
