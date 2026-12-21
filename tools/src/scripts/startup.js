/* =========================================================
   Wenliang's Atelier · Three.js 粒子汇聚入场动画 (v3)
   ---------------------------------------------------------
   1) 全屏散点，缓慢漂浮（无爱心、无多余 HUD）
   2) 粒子按空间顺序逐个飞向人物锚点 —— 像被一笔一笔画出来
   3) 全部就位后，线段沿笔画顺序渐次点亮
   4) 颜色从冷色底逐段「渲染」成青→紫的粒子色，全程保持粒子质感
   5) 不出现浅色/白色背景，最后柔和淡出直接进入博客
   ========================================================= */
(function () {
  'use strict';
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var DURATION = 9400;

  var S = {
    active: false, t0: 0, raf: 0, done: false,
    renderer: null, scene: null, cam: null, composer: null, bloom: null,
    pGeo: null, pMat: null, pos: null, seed: null, target: null, initPos: null, order: null,
    lGeo: null, lMat: null, linePos: null, pairs: [], lineCount: 0,
    root: null, W: 0, H: 0, dpr: 1, N: 0
  };

  function build() {
    if ($('#startupOverlay')) return;
    var el = document.createElement('div');
    el.id = 'startupOverlay'; el.className = 'su su3';
    el.innerHTML =
      '<div class="su-window"><div class="su-scene su3-scene">' +
        '<canvas class="su3-gl"></canvas>' +
        '<div class="su3-vignette"></div>' +
        '<button type="button" class="su3-skip" aria-label="Skip">Skip</button>' +
      '</div></div>';
    document.body.appendChild(el);
    S.root = el;
    var boot = $('#suBoot');
    if (boot && boot.parentNode) boot.parentNode.removeChild(boot);
    initGL($('.su3-gl', el));
  }

  function initGL(canvas) {
    var W = S.W = canvas.clientWidth || window.innerWidth;
    var H = S.H = canvas.clientHeight || window.innerHeight;
    var dpr = S.dpr = Math.min(window.devicePixelRatio || 1, 2);
    var renderer = S.renderer = new THREE.WebGLRenderer({ canvas: canvas, alpha: true, antialias: true });
    renderer.setPixelRatio(dpr); renderer.setSize(W, H, false);
    renderer.setClearColor(0x010206, 0);
    var scene = S.scene = new THREE.Scene();
    var cam = S.cam = new THREE.OrthographicCamera(-W / 2, W / 2, H / 2, -H / 2, 1, 1000);
    cam.position.z = 10;

    /* 人物线稿锚点：按采样图比例铺满屏幕，不变形 */
    var data = window.EYE_POINTS;
    var pts = (data && data.points && data.points.length) ? data.points : fallbackPoints();
    var rawLinks = (data && data.links) ? data.links : [];
    var N = S.N = pts.length;
    var IMG_W = 520, IMG_H = 293;
    var fitW = Math.min(W * 0.94, H * 0.94 * IMG_W / IMG_H);
    var fitH = fitW * IMG_H / IMG_W;
    var pos = S.pos = new Float32Array(N * 3);
    var initPos = S.initPos = new Float32Array(N * 3);
    var seed = S.seed = new Float32Array(N * 3);
    var tgt = S.target = new Float32Array(N * 3);
    var order = S.order = new Float32Array(N);
    var tint = new Float32Array(N);

    for (var i = 0; i < N; i++) {
      var ix = (Math.random() - .5) * W * 1.12;
      var iy = (Math.random() - .5) * H * 1.12;
      pos[i * 3] = ix; pos[i * 3 + 1] = iy; pos[i * 3 + 2] = 0;
      initPos[i * 3] = ix; initPos[i * 3 + 1] = iy; initPos[i * 3 + 2] = 0;
      seed[i * 3] = Math.random() * 6.283;
      seed[i * 3 + 1] = .5 + Math.random() * 1.0;
      seed[i * 3 + 2] = Math.random();          /* 飞行延迟抖动 */
      tgt[i * 3] = (pts[i][0] - .5) * fitW;
      tgt[i * 3 + 1] = (.5 - pts[i][1]) * fitH;
      tgt[i * 3 + 2] = 0;
      /* 汇聚顺序：从上到下（头 → 脚），加一点随机抖动，避免机械排队 */
      order[i] = Math.max(0, Math.min(1, pts[i][1] * .86 + seed[i * 3 + 2] * .14));
      /* 颜色层次：左紫右青，渐次渲染 */
      tint[i] = Math.max(0, Math.min(1, .12 + pts[i][1] * .88 + (Math.random() - .5) * .10));
    }

    var pg = S.pGeo = new THREE.BufferGeometry();
    pg.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    pg.setAttribute('aOrder', new THREE.BufferAttribute(order, 1));
    pg.setAttribute('aTint', new THREE.BufferAttribute(tint, 1));
    var pm = S.pMat = new THREE.ShaderMaterial({
      uniforms: {
        uSize: { value: 5.6 * dpr },
        uOpacity: { value: 0 },
        uRender: { value: 0 },
        uCold: { value: new THREE.Color(0xbfcde8) },
        uCyan: { value: new THREE.Color(0xffffff) },
        uViolet: { value: new THREE.Color(0xa9c8ff) }
      },
      vertexShader:
        'attribute float aOrder;attribute float aTint;varying float vOrder;varying float vTint;uniform float uSize;' +
        'void main(){vOrder=aOrder;vTint=aTint;gl_PointSize=uSize;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}',
      fragmentShader:
        'uniform vec3 uCold;uniform vec3 uCyan;uniform vec3 uViolet;uniform float uOpacity;uniform float uRender;' +
        'varying float vOrder;varying float vTint;' +
        'void main(){float d=length(gl_PointCoord-0.5);float a=smoothstep(0.5,0.08,d);' +
        'vec3 warm=mix(uCyan,uViolet,clamp(vTint,0.0,1.0));' +
        'float rev=smoothstep(vOrder-0.10,vOrder+0.10,uRender);' +
        'vec3 c=mix(uCold,warm,rev);' +
        'gl_FragColor=vec4(c,a*uOpacity*(0.72+0.28*rev));}',
      transparent: true, depthWrite: false, blending: THREE.NormalBlending
    });
    S.points = new THREE.Points(pg, pm); scene.add(S.points);

    /* 连线：按「两端粒子都归位的先后」排序，逐段点亮，不会提前拉出乱线 */
    var bag = [];
    var maxLinkLen = Math.max(14, Math.min(W, H) * 0.026);
    for (var k = 0; k < rawLinks.length; k++) {
      var a = rawLinks[k][0], b = rawLinks[k][1];
      if (a >= N || b >= N) continue;
      var dx = tgt[a * 3] - tgt[b * 3], dy = tgt[a * 3 + 1] - tgt[b * 3 + 1];
      if (dx * dx + dy * dy <= maxLinkLen * maxLinkLen) bag.push({ a: a, b: b, k: Math.max(order[a], order[b]) });
    }
    bag.sort(function (x, y) { return x.k - y.k; });
    var pairs = [];
    for (var bi = 0; bi < bag.length; bi++) pairs.push(bag[bi].a, bag[bi].b);
    S.pairs = pairs;
    S.lineCount = pairs.length / 2;
    var lp = S.linePos = new Float32Array(pairs.length * 3);
    var lc = new Float32Array(pairs.length * 3);
    var cCyan = new THREE.Color(0xe6efff), cViolet = new THREE.Color(0x9db9f2);
    for (var q = 0; q < pairs.length; q++) {
      var idx = pairs[q];
      var c = cCyan.clone().lerp(cViolet, tint[idx]);
      lc[q * 3] = c.r; lc[q * 3 + 1] = c.g; lc[q * 3 + 2] = c.b;
    }
    var lg = S.lGeo = new THREE.BufferGeometry();
    lg.setAttribute('position', new THREE.BufferAttribute(lp, 3));
    lg.setAttribute('color', new THREE.BufferAttribute(lc, 3));
    var lm = S.lMat = new THREE.LineBasicMaterial({ vertexColors: true, transparent: true, opacity: 0, depthWrite: false });
    S.lines = new THREE.LineSegments(lg, lm); scene.add(S.lines);
    lg.setDrawRange(0, 0);

    createStars(W, H);

    if (THREE.EffectComposer && THREE.UnrealBloomPass) {
      var comp = S.composer = new THREE.EffectComposer(renderer);
      comp.addPass(new THREE.RenderPass(scene, cam));
      S.bloom = new THREE.UnrealBloomPass(new THREE.Vector2(W, H), 0.18, 0.3, 0.82);
      comp.addPass(S.bloom);
      comp.setSize(W * dpr, H * dpr);
    }
  }

  /* 纯黑星空：两层星点（细小白色 + 少量淡蓝亮星），随时间轻微闪烁 */
  function createStars(W, H) {
    function layer(count, size, color, opacity) {
      var arr = new Float32Array(count * 3);
      for (var i = 0; i < count; i++) {
        arr[i * 3] = (Math.random() - .5) * W * 1.1;
        arr[i * 3 + 1] = (Math.random() - .5) * H * 1.1;
        arr[i * 3 + 2] = 0;
      }
      var g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.BufferAttribute(arr, 3));
      var m = new THREE.PointsMaterial({
        color: color, size: size, sizeAttenuation: false,
        transparent: true, opacity: opacity, depthWrite: false
      });
      var pts = new THREE.Points(g, m);
      S.scene.add(pts);
      return pts;
    }
    S.stars = [
      layer(900, 1.6, 0xffffff, 0.72),
      layer(180, 2.4, 0xbcd4ff, 0.8)
    ];
  }

  function fallbackPoints() {
    var a = [];
    for (var i = 0; i < 600; i++) {
      var t = i / 600 * Math.PI * 2;
      a.push([.5 + Math.cos(t) * .3, .5 + Math.sin(t) * .18]);
    }
    return a;
  }

  function clamp(n) { return Math.max(0, Math.min(1, n)); }
  function smooth(n) { var t = clamp(n); return t * t * (3 - 2 * t); }

  /* 粒子：散点 → 逐个归位 → 轻微呼吸 */
  function updateParticles(s) {
    var N = S.N, pos = S.pos, init = S.initPos, seed = S.seed, tgt = S.target, order = S.order;
    var appear = smooth((s - .1) / .45);
    for (var i = 0; i < N; i++) {
      var k = i * 3;
      /* 每个粒子有自己的出发时间：头先脚后，末尾带随机 */
      var delay = order[i] * 3.3 + seed[k + 2] * .6;
      var p = smooth((s - 0.65 - delay) / 2.55);
      var back = 1 - p;

      /* 散点阶段的缓慢漂浮 */
      var driftX = init[k] + Math.sin(s * seed[k + 1] * .55 + seed[k]) * 16 * back;
      var driftY = init[k + 1] + Math.cos(s * seed[k + 1] * .5 + seed[k] * 1.3) * 14 * back;

      /* 飞行时带一点弧线，不是直线插值 */
      var arcX = Math.sin(Math.PI * p) * Math.sin(seed[k] + i) * 26 * back;
      var arcY = Math.sin(Math.PI * p) * Math.cos(seed[k] * 1.7 + i) * 20 * back;

      var x = driftX + (tgt[k] - driftX) * p + arcX;
      var y = driftY + (tgt[k + 1] - driftY) * p + arcY;

      /* 就位后极轻微的呼吸，保持「粒子还活着」 */
      if (p > .92) {
        var b = (p - .92) / .08;
        x += Math.sin(s * .9 + seed[k]) * .45 * b;
        y += Math.cos(s * .75 + seed[k + 1]) * .45 * b;
      }
      pos[k] = x; pos[k + 1] = y; pos[k + 2] = 0;
    }
    S.pGeo.attributes.position.needsUpdate = true;

    /* 颜色渲染：从头到脚扫过一遍，再留一点点呼吸 */
    var render = smooth((s - 4.7) / 2.9);
    S.pMat.uniforms.uRender.value = render;
    S.pMat.uniforms.uOpacity.value = appear * .86;

    /* 连线：等人物基本成形后，沿笔画顺序一点点亮起来 */
    var draw = smooth((s - 4.9) / 2.7);
    var visible = Math.floor(S.lineCount * draw);
    S.lGeo.setDrawRange(0, visible * 2);
    S.lMat.opacity = draw * .42;
    if (visible > 0) {
      var pr = S.pairs, lp = S.linePos, pp = 0;
      for (var c = 0; c < visible * 2; c++) {
        var aa = pr[c] * 3;
        lp[pp++] = pos[aa]; lp[pp++] = pos[aa + 1]; lp[pp++] = 0;
      }
      S.lGeo.attributes.position.needsUpdate = true;
    }
    S.lMat.color.setRGB(1, 1, 1);
  }

  function render(now) {
    if (!S.active) return;
    var t = Math.min(DURATION, now - S.t0), s = t / 1000;
    if (typeof window.__suFreeze === 'number') s = window.__suFreeze;
    var fadeOut = smooth((s - 8.5) / .85);

    updateParticles(s);

    /* 星空轻微闪烁 */
    if (S.stars) {
      var tw = 0.72 + 0.16 * Math.sin(s * 1.8);
      S.stars[0].material.opacity = tw;
      S.stars[1].material.opacity = 0.62 + 0.26 * Math.sin(s * 1.1 + 1.7);
    }

    /* 保持纯黑星空，全程不切换到浅色/白色背景 */
    $('.su3-scene', S.root).style.opacity = String(1 - fadeOut);

    if (S.composer) S.composer.render(); else S.renderer.render(S.scene, S.cam);
    if (typeof window.__suFreeze === 'number') { S.raf = requestAnimationFrame(render); return; }
    if (t >= DURATION) { finish(); return; }
    S.raf = requestAnimationFrame(render);
  }

  function finish() {
    if (S.done) return;
    S.done = true; S.active = false; cancelAnimationFrame(S.raf);
    if (S.root) S.root.classList.add('done');
    document.body.classList.remove('startup-on');
    setTimeout(function () {
      if (S.root && S.root.parentNode) S.root.parentNode.removeChild(S.root);
      S.root = null;
      if (S.renderer) { try { S.renderer.dispose(); } catch (e) {} }
      document.dispatchEvent(new CustomEvent('startup:done'));
    }, 460);
  }

  function skip() { if (!S.active) return; S.t0 = performance.now() - (DURATION - 220); }

  function start(force) {
    if (S.active) return;
    if (typeof THREE === 'undefined' || !THREE.WebGLRenderer) {
      var boot0 = $('#suBoot'); if (boot0 && boot0.parentNode) boot0.parentNode.removeChild(boot0);
      document.dispatchEvent(new CustomEvent('startup:done')); return;
    }
    build();
    S.active = true; S.done = false; S.t0 = performance.now();
    document.body.classList.add('startup-on');
    S.raf = requestAnimationFrame(render);
    var skipBtn = $('.su3-skip', S.root);
    if (skipBtn) skipBtn.addEventListener('click', function (e) {
      e.stopPropagation();
      skip();
    });
    document.addEventListener('keydown', function esc(e) { if (e.key === 'Escape') { skip(); document.removeEventListener('keydown', esc); } });
  }

  window.KR = window.KR || {};
  window.KR.startup = { start: start, skip: skip, replay: function () { start(true); } };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', function () { start(false); });
  else start(false);
})();
