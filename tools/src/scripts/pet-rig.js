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

  /* ---------- 音效：只有点击坤坤时才说话 ---------- */
  var voiceAudio = null;
  function playVoice() {
    try {
      if (!voiceAudio) {
        voiceAudio = new Audio('./images/media/aiyo.wav');
        voiceAudio.preload = 'auto';
      }
      voiceAudio.currentTime = 0;
      voiceAudio.volume = 1;
      var pr = voiceAudio.play();
      if (pr && pr.catch) pr.catch(function () {});
    } catch (e) {}
  }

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
