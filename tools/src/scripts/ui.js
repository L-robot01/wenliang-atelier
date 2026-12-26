/* =========================================================
   Kirameku — 交互外壳
   主题 / 导航 / 搜索 / 灯箱 / 播放器 / 阅读进度
   ========================================================= */
(function () {
  'use strict';

  const $ = function (s, r) { return (r || document).querySelector(s); };
  const $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  const root = document.documentElement;

  /* ---------------- Toast ---------------- */
  function toast(msg) {
    const wrap = $('#toastWrap');
    if (!wrap) return;
    const el = document.createElement('div');
    el.className = 'toast';
    el.innerHTML = '<span>✦</span>' + MD.esc(msg);
    wrap.appendChild(el);
    setTimeout(function () {
      el.classList.add('out');
      setTimeout(function () { el.remove(); }, 400);
    }, 2400);
  }

  /* ---------------- 主题：固定明亮日间（不再随夜晚自动变暗） ---------------- */
  function currentTheme() { return 'light'; }
  function applyAutoTheme() {
    const theme = 'light';
    if (root.getAttribute('data-theme') !== theme) {
      root.setAttribute('data-theme', theme);
      syncMeta(theme);
    }
    return theme;
  }
  function initTheme() {
    try { localStorage.removeItem('kr_theme'); } catch (e) {}
    applyAutoTheme();
  }

  /* ---------- 固定的清透色温：始终明亮，不因时间变暗 ---------- */
  const DAY_PARTS = [
    { from: 0, to: 24, name: '日间', tint: 'rgba(238,243,248,.05)', depth: 1.04, hue: 0 }
  ];
  function applyDayPart() {
    const p = DAY_PARTS[0];
    root.setAttribute('data-daypart', p.name);
    root.style.setProperty('--time-tint', p.tint);
    root.style.setProperty('--time-depth', p.depth);
    root.style.setProperty('--time-hue', p.hue + 'deg');
  }
  function initDayPart() {
    applyDayPart();
  }
  function syncMeta(theme) {
    const m = document.querySelector('meta[name="theme-color"]');
    if (m) m.setAttribute('content', theme === 'dark' ? '#070912' : '#eef1fb');
  }
  function toggleTheme() {
    const theme = applyAutoTheme();
    toast('现在是固定的明亮配色，不会自动变暗了');
    return theme;
  }

  /* ---------------- 导航 ---------------- */
  let navPillRaf = null;
  function syncNav() {
    if (navPillRaf) cancelAnimationFrame(navPillRaf);
    function apply() {
      const pill = $('#navPill');
      const links = $('#navLinks');
      if (!pill || !links) return;
      const active = links.querySelector('a.active');
      if (!active || window.innerWidth <= 860) { pill.classList.remove('on'); return; }
      pill.style.width = active.offsetWidth + 'px';
      pill.style.transform = 'translateX(' + active.offsetLeft + 'px)';
      pill.classList.add('on');
    }
    apply();
    navPillRaf = requestAnimationFrame(apply);
  }

  /* 页面内锚点滚动：首页四大模块 + 返回顶部按钮 */
  let pendingScroll = null;
  function scrollToSection(id) {
    const el = document.getElementById(id);
    if (!el) return;
    const navH = ($('#nav') || {}).offsetHeight || 62;
    const top = el.getBoundingClientRect().top + window.scrollY - navH - 10;
    window.scrollTo({ top: Math.max(0, top), behavior: 'smooth' });
  }
  function goSection(id) {
    const onHome = !location.hash || location.hash === '#/' || location.hash === '#/#home';
    if (onHome) {
      scrollToSection(id);
      $$('.nav-links > a').forEach(function (a) { a.classList.toggle('active', a.dataset.scroll === id); });
      syncNav();
    } else {
      pendingScroll = id;
      location.hash = '#/';
    }
  }

  /* 滚动时的导航高亮：根据当前所在模块自动切换（首页四大区块） */
  function spySections() {
    if (document.body.dataset.view !== 'home') return;
    const nav = $('#nav');
    const links = $('#navLinks');
    if (!links) return;
    const navH = nav ? nav.offsetHeight : 62;
    const ids = ['home', 'about', 'works', 'contact'];
    let cur = 'home';
    for (let i = 0; i < ids.length; i++) {
      const el = document.getElementById(ids[i]);
      if (el && el.getBoundingClientRect().top <= navH + 140) cur = ids[i];
    }
    links.querySelectorAll('a[data-scroll]').forEach(function (a) {
      a.classList.toggle('active', a.dataset.scroll === cur);
    });
    syncNav();
  }

  function initNav() {
    const nav = $('#nav');
    const burger = $('#hamburger');
    const links = $('#navLinks');

    /* 三项 JS 交互之一：导航高亮 —— 鼠标移入切换 class 背景高亮，移出取消 */
    links.addEventListener('mouseover', function (e) {
      const a = e.target.closest('a');
      if (a) a.classList.add('nav-hover');
    });
    links.addEventListener('mouseout', function (e) {
      const a = e.target.closest('a');
      if (a) a.classList.remove('nav-hover');
    });
    document.addEventListener('click', function (e) {
      const a = e.target.closest('[data-scroll]');
      if (a) {
        e.preventDefault();
        goSection(a.dataset.scroll);
      }
    });

    function onScroll() {
      nav.classList.toggle('scrolled', window.scrollY > 12);
      spySections();
    }
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();

    burger.addEventListener('click', function () {
      const open = links.classList.toggle('open');
      burger.classList.toggle('on', open);
    });
    links.addEventListener('click', function (e) {
      if (e.target.closest('a')) {
        links.classList.remove('open');
        burger.classList.remove('on');
      }
    });
    window.addEventListener('hashchange', function () {
      links.classList.remove('open');
      burger.classList.remove('on');
    });
    window.addEventListener('resize', syncNav);
    syncNav();

    /* 路由渲染完成后：处理从别的页面跳回来的锚点定位 & 导航高亮 */
    KR.onRendered = function (key) {
      if (key !== 'home') return;
      const seg = (location.hash.replace(/^#\/?/, '') || '').split('/')[0];
      if (seg !== '' && seg !== 'home') return;
      if (pendingScroll) {
        const id = pendingScroll; pendingScroll = null;
        setTimeout(function () { scrollToSection(id); }, 60);
        $$('.nav-links > a').forEach(function (a) { a.classList.toggle('active', a.dataset.scroll === id); });
        syncNav();
      } else {
        spySections();
      }
    };
  }

  /* ---------------- 阅读进度 ---------------- */
  let progressRaf = null;
  function updateProgress() {
    const bar = $('#scrollProgress');
    if (!bar) return;
    const inner = bar.firstElementChild;
    let pct = 0;
    if (document.body.dataset.view === 'post') {
      const art = $('.article');
      if (art) {
        const top = art.offsetTop;
        const total = art.offsetHeight - window.innerHeight + 260;
        pct = (window.scrollY - top + 200) / Math.max(total, 1);
      }
    } else {
      const h = document.documentElement.scrollHeight - window.innerHeight;
      pct = h > 0 ? window.scrollY / h : 0;
    }
    inner.style.width = Math.max(0, Math.min(1, pct)) * 100 + '%';
  }
  function initProgress() {
    window.addEventListener('scroll', function () {
      if (progressRaf) return;
      progressRaf = requestAnimationFrame(function () {
        progressRaf = null;
        updateProgress();
      });
    }, { passive: true });
    window.addEventListener('resize', updateProgress);
    updateProgress();
  }

  /* ---------------- 首屏打字机 ---------------- */
  function initTyper() {
    const phrases = [
      '一套能上生产的玻璃拟态系统',
      '一个不卡顿的评论组件',
      '一条会流动的时间河流',
      '一张能展开的照片墙'
    ];
    const state = { p: 0, c: 0, mode: 'type', wait: 0 };
    setInterval(function () {
      const el = document.getElementById('typer');
      if (!el) return;
      const full = phrases[state.p];
      if (state.mode === 'hold') {
        state.wait--;
        if (state.wait <= 0) state.mode = 'del';
        return;
      }
      if (state.mode === 'type') {
        state.c++;
        el.textContent = full.slice(0, state.c);
        if (state.c >= full.length) {
          state.mode = 'hold';
          state.wait = 16;
        }
      } else {
        state.c--;
        el.textContent = full.slice(0, Math.max(0, state.c));
        if (state.c <= 0) {
          state.mode = 'type';
          state.p = (state.p + 1) % phrases.length;
          state.wait = 0;
        }
      }
    }, 110);
  }

  /* ---------------- 搜索 ---------------- */
  function buildIndex() {
    const posts = KR.Store.posts().map(function (p) {
      return { type: '文章', title: p.title, desc: p.excerpt, href: '#/post/' + p.slug, key: (p.title + p.excerpt + (p.tags || []).join('')).toLowerCase() };
    });
    const moments = KR.Store.moments().map(function (m) {
      return { type: '说说', title: m.text.replace(/\n/g, ' ').slice(0, 42), desc: m.date, href: '#/404', key: m.text.toLowerCase() };
    });
    const photos = ALBUMS.map(function (a) {
      return { type: '相册', title: a.name, desc: a.desc, href: '#/404', key: (a.name + a.desc).toLowerCase() };
    });
    return posts.concat(moments, photos);
  }

  function initSearch() {
    const modal = $('#searchModal');
    const input = $('#searchInput');
    const results = $('#searchResults');
    let index = [];
    let sel = 0;
    let list = [];

    function open() {
      index = buildIndex();
      modal.classList.add('open');
      modal.setAttribute('aria-hidden', 'false');
      input.value = '';
      renderTip();
      setTimeout(function () { input.focus(); }, 60);
    }
    function close() {
      modal.classList.remove('open');
      modal.setAttribute('aria-hidden', 'true');
    }
    function renderTip() {
      list = [];
      results.innerHTML = '<p class="search-tip">输入关键词，试试「毛玻璃」「FastAPI」「摄影」</p>';
    }
    function renderList(q) {
      list = index.filter(function (x) { return x.key.indexOf(q) >= 0; }).slice(0, 8);
      sel = 0;
      if (!list.length) {
        results.innerHTML = '<p class="search-tip">没有找到「' + MD.esc(q) + '」，换个词试试</p>';
        return;
      }
      results.innerHTML = list.map(function (x, i) {
        return '<div class="sr-item' + (i === 0 ? ' sel' : '') + '" data-href="' + x.href + '">' +
          '<span class="sr-type">' + x.type + '</span>' +
          '<div><b>' + MD.esc(x.title) + '</b><span class="sr-desc">' + MD.esc(x.desc || '') + '</span></div>' +
          '<span class="go">↵</span></div>';
      }).join('');
    }
    function go(i) {
      const item = list[i];
      if (!item) return;
      close();
      location.hash = item.href;
    }

    $('#searchBtn').addEventListener('click', open);
    modal.addEventListener('click', function (e) {
      if (e.target.closest('[data-close]')) close();
      const it = e.target.closest('.sr-item');
      if (it) { close(); location.hash = it.dataset.href; }
    });
    input.addEventListener('input', function () {
      const q = input.value.trim().toLowerCase();
      if (!q) { renderTip(); return; }
      renderList(q);
    });
    input.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
        e.preventDefault();
        if (!list.length) return;
        sel = (sel + (e.key === 'ArrowDown' ? 1 : -1) + list.length) % list.length;
        $$('.sr-item', results).forEach(function (it, i) { it.classList.toggle('sel', i === sel); });
      } else if (e.key === 'Enter') {
        e.preventDefault();
        go(sel);
      }
    });

    document.addEventListener('keydown', function (e) {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        open();
      }
      if (e.key === 'Escape') close();
    });
  }

  /* ---------------- 灯箱 ---------------- */
  let lbList = [];
  let lbIndex = 0;

  function openLightbox(list, i) {
    const box = $('#lightbox');
    lbList = list || [];
    lbIndex = i || 0;
    paintLightbox();
    box.classList.add('open');
    box.setAttribute('aria-hidden', 'false');
  }
  function paintLightbox() {
    const item = lbList[lbIndex];
    if (!item) return;
    const img = $('#lbImg');
    img.src = item.src;
    img.alt = item.cap || '';
    $('#lbCap').textContent = (item.cap ? item.cap + ' · ' : '') + (lbIndex + 1) + ' / ' + lbList.length;
    const multi = lbList.length > 1;
    $('#lbPrev').style.display = multi ? 'grid' : 'none';
    $('#lbNext').style.display = multi ? 'grid' : 'none';
  }
  function stepLightbox(d) {
    if (!lbList.length) return;
    lbIndex = (lbIndex + d + lbList.length) % lbList.length;
    paintLightbox();
  }
  function closeLightbox() {
    $('#lightbox').classList.remove('open');
    $('#lightbox').setAttribute('aria-hidden', 'true');
  }

  function initLightbox() {
    const box = $('#lightbox');
    box.addEventListener('click', function (e) {
      if (e.target.closest('[data-close]')) closeLightbox();
    });
    $('#lbPrev').addEventListener('click', function (e) { e.stopPropagation(); stepLightbox(-1); });
    $('#lbNext').addEventListener('click', function (e) { e.stopPropagation(); stepLightbox(1); });

    document.addEventListener('click', function (e) {
      const el = e.target.closest('[data-lb]');
      if (!el) return;
      const group = el.dataset.group;
      const nodes = $$('[data-lb][data-group="' + group + '"]');
      const list = nodes.map(function (n) {
        const img = n.querySelector('img');
        return { src: img ? img.src : '', cap: n.dataset.cap || '' };
      });
      openLightbox(list, Math.max(0, nodes.indexOf(el)));
    });

    document.addEventListener('keydown', function (e) {
      if (!box.classList.contains('open')) return;
      if (e.key === 'Escape') closeLightbox();
      if (e.key === 'ArrowLeft') stepLightbox(-1);
      if (e.key === 'ArrowRight') stepLightbox(1);
    });
  }

  /* ---------------- 二维码放大 ---------------- */
  function openQr(src, name) {
    const box = $('#qrModal');
    if (!box) return;
    const img = $('#qrBig'), tip = $('#qrTip');
    if (img) img.src = src;
    if (tip) tip.textContent = (name || '') + ' · 扫码联系我';
    box.classList.add('open');
    box.setAttribute('aria-hidden', 'false');
  }
  function closeQr() {
    const box = $('#qrModal');
    if (!box) return;
    box.classList.remove('open');
    box.setAttribute('aria-hidden', 'true');
  }
  function initQrModal() {
    const box = $('#qrModal');
    if (!box) return;
    box.addEventListener('click', function (e) { if (e.target.closest('[data-close]')) closeQr(); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') closeQr(); });
  }

  /* ---------------- 播放器 ---------------- */
  const SCALES = [0, 3, 5, 7, 10, 12];
  const ROOTS = [220.0, 196.0, 174.61, 246.94, 261.63, 146.83];

  const Player = {
    index: 0,
    playing: false,
    elapsed: 0,
    duration: TRACKS[0].dur,
    volume: 62,
    muted: false,
    ctx: null,
    master: null,
    delay: null,
    timer: null,
    noteTimer: null,
    startedAt: 0,
    step: 0,
    panelOpen: false,
    audio: null,        // 在线音源 <audio>
    online: false,      // 当前是否使用在线音乐音源

    /* 在线音源：网易云音乐外链（经公开解析接口跳转 mp3，点一下才播） */
    apiUrl: function (t) {
      return (t && t.preview) || '';
    },

    /* 尝试在线播放；成功返回 true，失败降级为合成音源
       注意：play() 必须在用户点击的同步调用栈里发起，否则真实浏览器
       会因「丢失用户手势」拒绝自动播放。所以这里设置 src 后立即 play()。*/
    tryOnline: function (t) {
      const self = this;
      if (!t || !t.preview) return Promise.resolve(false);
      return new Promise(function (resolve) {
        const a = self.audio || (self.audio = new Audio());
        a.referrerPolicy = 'no-referrer';
        a.volume = (self.muted ? 0 : self.volume / 100);
        let done = false;
        const finish = function (ok) {
          if (done) return; done = true;
          clearTimeout(timer);
          a.oncanplay = a.onerror = a.onstalled = a.onplaying = null;
          resolve(ok);
        };
        const timer = setTimeout(function () { finish(false); }, 12000);
        a.oncanplay = function () {
          self.online = true;
          self.duration = (a.duration && isFinite(a.duration)) ? a.duration : (t.dur || 240);
          finish(true);
        };
        a.onplaying = function () { self.online = true; finish(true); };
        a.onerror = function () { self.online = false; finish(false); };
        try {
          a.src = self.apiUrl(t);
          a.load();
          const pr = a.play();               // 同步发起，保留用户手势
          if (pr && pr.catch) pr.catch(function () {});
        } catch (e) { finish(false); }
      });
    },

    stopOnline: function () {
      if (this.audio) { try { this.audio.pause(); } catch (e) {} }
      this.online = false;
    },

    ensure: function () {
      if (this.ctx) return;
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      this.ctx = new AC();
      this.master = this.ctx.createGain();
      this.master.gain.value = this.muted ? 0 : (this.volume / 100) * 0.32;

      // 一点空间感
      const delay = this.ctx.createDelay(1.0);
      delay.delayTime.value = 0.28;
      const fb = this.ctx.createGain();
      fb.gain.value = 0.28;
      const wet = this.ctx.createGain();
      wet.gain.value = 0.35;
      delay.connect(fb);
      fb.connect(delay);
      delay.connect(wet);
      wet.connect(this.ctx.destination);

      this.master.connect(this.ctx.destination);
      this.master.connect(delay);
      this.delay = delay;
    },

    note: function (freq, when, dur, gain, type) {
      if (!this.ctx) return;
      const t = when || this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = type || 'triangle';
      osc.frequency.value = freq;
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(gain || 0.14, t + 0.03);
      g.gain.exponentialRampToValueAtTime(0.0001, t + (dur || 1.4));
      osc.connect(g);
      g.connect(this.master);
      osc.start(t);
      osc.stop(t + (dur || 1.4) + 0.05);
    },

    startAudio: function () {
      const self = this;
      if (!this.ctx) return;
      const rootHz = ROOTS[this.index % ROOTS.length];

      // 低频铺底
      this.note(rootHz / 2, this.ctx.currentTime, 7, 0.09, 'sine');

      // 琶音
      this.step = 0;
      this.noteTimer = setInterval(function () {
        const s = SCALES[self.step % SCALES.length];
        const oct = self.step % 8 < 4 ? 1 : 2;
        const f = rootHz * Math.pow(2, s / 12) * oct;
        self.note(f, self.ctx.currentTime, 1.5, 0.1, self.step % 3 === 0 ? 'sine' : 'triangle');
        if (self.step % 8 === 0) self.note(rootHz / 2, self.ctx.currentTime, 4.5, 0.07, 'sine');
        self.step++;
      }, 480);
    },

    stopAudio: function () {
      if (this.noteTimer) { clearInterval(this.noteTimer); this.noteTimer = null; }
    },

    play: function () {
      const self = this;
      if (this.playing || !TRACKS.length) return;
      this.playing = true;
      if (this.openPanel) this.openPanel(true);
      this.syncUI();
      // 先试网易云在线音源，失败则回退合成音源（保证一定有声音）
      this.tryOnline(TRACKS[this.index]).then(function (ok) {
        if (!self.playing) { self.stopOnline(); return; }
        if (ok) {
          if (self.elapsed > 0) { try { self.audio.currentTime = self.elapsed; } catch (e) {} }
          self.duration = isFinite(self.audio.duration) && self.audio.duration > 0 ? self.audio.duration : TRACKS[self.index].dur;
          self.startedAt = performance.now() / 1000 - self.elapsed;
          self.timer = setInterval(self.tick.bind(self), 250);
          toast('♪ 正在播放 · ' + TRACKS[self.index].title);
        } else {
          self.online = false;
          self.ensure();
          if (!self.ctx) { toast('浏览器不支持音频播放'); self.playing = false; self.syncUI(); return; }
          if (self.ctx.state === 'suspended') self.ctx.resume();
          self.startedAt = performance.now() / 1000 - self.elapsed;
          self.startAudio();
          self.timer = setInterval(self.tick.bind(self), 250);
          toast('在线音源不可用 · 使用演示音源');
        }
        self.syncUI();
      });
    },

    pause: function () {
      if (!this.playing) return;
      this.playing = false;
      this.elapsed = Math.min(this.duration, performance.now() / 1000 - this.startedAt);
      if (this.timer) { clearInterval(this.timer); this.timer = null; }
      if (this.online) this.stopOnline(); else this.stopAudio();
      this.syncUI();
    },

    toggle: function () {
      if (this.playing) this.pause(); else this.play();
    },

    tick: function () {
      this.elapsed = performance.now() / 1000 - this.startedAt;
      if (this.elapsed >= this.duration) {
        this.elapsed = 0;
        this.index = (this.index + 1) % TRACKS.length;
        this.duration = TRACKS[this.index].dur;
        this.startedAt = performance.now() / 1000;
        if (this.online) { this.stopOnline(); this.tryOnline(TRACKS[this.index]).then(function () {}); }
        else { this.stopAudio(); this.startAudio(); }
      }
      this.syncUI();
    },

    playIndex: function (i) {
      const wasPlaying = this.playing;
      const wasOnline = this.online;
      this.index = (i + TRACKS.length) % TRACKS.length;
      this.elapsed = 0;
      this.startedAt = performance.now() / 1000;
      this.duration = TRACKS[this.index].dur;
      this.stopOnline();
      this.stopAudio();
      if (wasPlaying) {
        if (wasOnline) {
          const self = this;
          this.tryOnline(TRACKS[this.index]).then(function (ok) {
            if (ok && self.playing) {
              self.duration = isFinite(self.audio.duration) && self.audio.duration > 0 ? self.audio.duration : TRACKS[self.index].dur;
              self.startedAt = performance.now() / 1000 - (isFinite(self.audio.currentTime) ? self.audio.currentTime : 0);
            } else if (self.playing) {
              self.online = false; self.ensure();
              if (self.ctx && self.ctx.state === 'suspended') self.ctx.resume();
              self.startAudio(); self.startedAt = performance.now() / 1000;
            }
            self.syncUI();
          });
        } else {
          this.ensure();
          if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume();
          this.startAudio();
          this.startedAt = performance.now() / 1000;
        }
      }
      this.syncUI();
      if (!wasPlaying) this.play();
    },

    next: function () { this.playIndex((this.index + 1) % TRACKS.length); },
    prev: function () { this.playIndex((this.index - 1 + TRACKS.length) % TRACKS.length); },

    seek: function (pct) {
      this.elapsed = Math.max(0, Math.min(1, pct)) * this.duration;
      this.startedAt = performance.now() / 1000 - this.elapsed;
      if (this.online && this.audio && isFinite(this.audio.duration)) {
        try { this.audio.currentTime = this.elapsed; } catch (e) {}
      }
      this.syncUI();
    },

    setVolume: function (v) {
      this.volume = v;
      this.muted = v === 0;
      if (this.master) this.master.gain.value = this.muted ? 0 : (v / 100) * 0.32;
      if (this.audio) this.audio.volume = this.muted ? 0 : v / 100;
      this.syncUI();
    },

    syncUI: function () {
      const t = TRACKS[this.index];
      const pct = Math.min(1, this.elapsed / this.duration) * 100;
      const isPlaying = this.playing;

      const mini = {
        title: $('#pcTitle'),
        sub: $('#pcSub'),
        fill: $('#pcFill'),
        cover: $('#pcCover'),
        play: $('#pcPlay')
      };
      if (mini.title) mini.title.textContent = t.title;
      if (mini.sub) mini.sub.textContent = t.artist + ' · ' + (isPlaying ? '正在播放' : '已暂停');
      if (mini.fill) mini.fill.style.width = pct + '%';
      const curEl = $('#pcCur'), durEl = $('#pcDur');
      if (curEl) curEl.textContent = KR.fmtDur(this.elapsed);
      if (durEl) durEl.textContent = KR.fmtDur(this.duration);
      if (mini.cover) {
        mini.cover.classList.toggle('spinning', isPlaying);
        const img = qqCover(t);
        if (img && mini.cover.dataset.pic !== img) {
          mini.cover.dataset.pic = img;
          mini.cover.style.backgroundImage = 'url("' + img + '")';
          mini.cover.style.backgroundSize = 'cover';
          mini.cover.style.backgroundPosition = 'center';
        }
      }
      if (mini.play) mini.play.innerHTML = isPlaying
        ? '<svg viewBox="0 0 24 24"><path d="M7 5h3.6v14H7zM13.4 5H17v14h-3.6z"/></svg>'
        : '<svg viewBox="0 0 24 24"><path d="M7.5 4.8l12 7.2-12 7.2z"/></svg>';
      if (mini.play) mini.play.setAttribute('aria-label', isPlaying ? '暂停' : '播放');

      const nt = $('#nowTitle');
      if (nt) {
        nt.textContent = t.title;
        const na = $('#nowArtist');
        if (na) na.innerHTML = '<span class="qq-badge">网易云音乐</span> ' + MD.esc(t.artist);
        const nc = $('#nowCover');
        if (nc) {
          const img = qqCover(t);
          if (img && nc.dataset.pic !== img) {
            nc.dataset.pic = img;
            nc.innerHTML = '<img src="' + img + '" alt="" referrerpolicy="no-referrer" />';
          }
        }
        $('#nowFill').style.width = pct + '%';
        $('#nowCur').textContent = KR.fmtDur(this.elapsed);
        $('#nowDur').textContent = KR.fmtDur(this.duration);
        const play = $('#nowPlay');
        play.innerHTML = isPlaying
          ? '<svg viewBox="0 0 24 24"><path d="M7 5h3.6v14H7zM13.4 5H17v14h-3.6z"/></svg>'
          : '<svg viewBox="0 0 24 24"><path d="M7.5 4.8l12 7.2-12 7.2z"/></svg>';
        const disc = $('#nowDisc');
        if (disc) disc.classList.toggle('spinning', isPlaying);
      }

      $$('.track').forEach(function (row) {
        const i = +row.dataset.track;
        row.classList.toggle('on', i === this.index);
        const no = row.querySelector('.no');
        if (no) no.textContent = i === this.index && isPlaying ? '▮▮' : (i < 9 ? '0' + (i + 1) : i + 1);
      }, this);

      /* 右下角音乐键跟着播放状态切换图标 / 提示 */
      const fab = $('#playerFab');
      if (fab) {
        fab.classList.toggle('playing', isPlaying);
        fab.setAttribute('aria-label', isPlaying ? '暂停音乐' : '播放音乐');
        fab.setAttribute('title', isPlaying ? '暂停音乐' : '播放音乐');
      }
    },

    openPanel: function (open) {
      const p = $('#player');
      this.panelOpen = open;
      if (open) {
        p.classList.add('open');
        $('#playerFab').classList.remove('show');
        localStorage.setItem('kr_player', '1');
        if (this.armAutoHide) this.armAutoHide();
      } else {
        p.classList.remove('open');
        $('#playerFab').classList.add('show');
        localStorage.setItem('kr_player', '0');
        if (this.clearAutoHide) this.clearAutoHide();
      }
    }
  };

  function loadStoredTracks() {
    try {
      const raw = localStorage.getItem('kr_tracks_v2');
      if (!raw) return;
      const list = JSON.parse(raw);
      if (Array.isArray(list) && list.length) {
        const coverById = {};
        TRACKS.forEach(function (t) { coverById[t.id] = t.art; });
        list.forEach(function (t) {
          if (coverById[t.id] && (!t.art || /^https?:/.test(t.art))) t.art = coverById[t.id];
        });
        TRACKS.length = 0;
        list.forEach(function (t) { TRACKS.push(t); });
        if (typeof Player !== 'undefined') Player.index = 0;
      }
    } catch (e) {}
  }

  function refreshTracks() {
    loadStoredTracks();
    const listHost = $('#playerList');
    if (listHost) {
      listHost.innerHTML = TRACKS.map(function (t, i) {
        return '<div class="track" data-track="' + i + '">' +
          '<span class="no">' + (i + 1) + '</span>' +
          '<div class="t-cover"><img src="' + qqCover(t) + '" alt="" referrerpolicy="no-referrer" /></div>' +
          '<div class="t-meta"><b>' + MD.esc(t.title) + '</b><span>' + MD.esc(t.artist) + '</span></div>' +
          '<span class="t-dur">' + KR.fmtDur(t.dur) + '</span></div>';
      }).join('');
    }
    if (Player.index >= TRACKS.length) Player.index = 0;
    Player.syncUI();
  }

  function initPlayer() {
    loadStoredTracks();
    const listHost = $('#playerList');
    if (listHost) {
      listHost.innerHTML = TRACKS.map(function (t, i) {
        return '<div class="track" data-track="' + i + '">' +
          '<span class="no">' + (i + 1) + '</span>' +
          '<div class="t-cover"><img src="' + qqCover(t) + '" alt="" referrerpolicy="no-referrer" /></div>' +
          '<div class="t-meta"><b>' + MD.esc(t.title) + '</b><span>' + MD.esc(t.artist) + '</span></div>' +
          '<span class="t-dur">' + KR.fmtDur(t.dur) + '</span></div>';
      }).join('');
    }

    /* 播放时 10 秒无操作自动下拉收起，右下角音乐键点一下可重新展开 */
    let hideTimer = null;
    Player.clearAutoHide = function () { if (hideTimer) { clearTimeout(hideTimer); hideTimer = null; } };
    Player.armAutoHide = function () {
      Player.clearAutoHide();
      hideTimer = setTimeout(function () {
        const panel = $('#player');
        if (Player.playing && panel.classList.contains('open') && !panel.matches(':hover')) {
          Player.openPanel(false);
        }
      }, 10000);
    };
    ['pointerdown', 'mousemove', 'wheel', 'touchstart'].forEach(function (ev) {
      $('#player').addEventListener(ev, Player.armAutoHide, { passive: true });
    });

    $('#pcPlay').addEventListener('click', function () { Player.toggle(); });
    $('#pcNext').addEventListener('click', function () { Player.next(); });
    $('#pcPrev').addEventListener('click', function () { Player.prev(); });
    $('#pcList').addEventListener('click', function () {
      $('#playerList').classList.toggle('show');
    });
    $('#pcClose').addEventListener('click', function () { Player.openPanel(false); });
    /* 右下角音乐键：正在播放时点它就是暂停；没在播放时展开播放器并开始播放 */
    $('#playerFab').addEventListener('click', function () {
      if (Player.playing) { Player.openPanel(true); return; }
      Player.openPanel(true);
      Player.play();
    });

    const vol = $('#pcVol');
    vol.addEventListener('input', function () { Player.setVolume(+vol.value); });

    $('#pcMute').addEventListener('click', function () {
      Player.muted = !Player.muted;
      if (Player.master) Player.master.gain.value = Player.muted ? 0 : (Player.volume / 100) * 0.32;
      if (Player.audio) Player.audio.volume = Player.muted ? 0 : Player.volume / 100;
      vol.value = Player.muted ? 0 : Player.volume;
      toast(Player.muted ? '已静音' : '已取消静音');
    });

    const bar = $('#pcBar');
    bar.addEventListener('click', function (e) {
      const r = bar.getBoundingClientRect();
      Player.seek((e.clientX - r.left) / r.width);
    });

    document.addEventListener('click', function (e) {
      const row = e.target.closest('#playerList .track');
      if (row) Player.playIndex(+row.dataset.track);
    });

    // 默认收起，不遮挡主界面；只有用户主动打开过才记住
    const saved = localStorage.getItem('kr_player');
    if (saved === '1') {
      $('#player').classList.add('open');
      $('#playerFab').classList.remove('show');
    } else {
      $('#player').classList.remove('open');
      $('#playerFab').classList.add('show');
    }
    Player.syncUI();
  }

  /* ---------------- 背景视频控制 ---------------- */
  function initBgVideo() {
    /* 背景已改为静态线稿图，按钮切换「显示背景 / 纯净模式」 */
    const v = $('#bgVideo');
    const btn = $('#bgVideoToggle');
    if (!v) return;
    function show(on) {
      v.style.opacity = on ? '' : '0';
      if (v.tagName === 'VIDEO') { try { on ? v.play() : v.pause(); } catch (e) {} }
      if (btn) btn.classList.toggle('paused', !on);
      document.body.classList.toggle('bg-hidden', !on);
    }
    if (btn) btn.addEventListener('click', function (e) {
      e.stopPropagation();
      show(v.style.opacity === '0' ? true : false);
    });
    /* 背景视频 1080p 约 2.6MB（720p WebM 兜底）：页面解析完就开始下载（开场动画期间网络空闲），
       开场结束或点 Skip 后立即播放；万一浏览器拦截自动播放，首次点击/触摸时再补播一次 */
    v.preload = 'auto';
    try { v.load(); } catch (e) {}
    function startPlay() {
      if (v.style.opacity === '0') return;
      try {
        var pr = v.play();
        if (pr && pr.catch) pr.catch(function () {});
      } catch (e) {}
    }
    document.addEventListener('startup:done', function () { setTimeout(startPlay, 120); }, { once: true });
    document.addEventListener('pointerdown', function () { if (v.paused) startPlay(); }, { passive: true });
    KR.bgVideo = {
      toggle: function () { if (btn) btn.click(); },
      play: function () { show(true); },
      pause: function () { show(false); }
    };
  }

  /* ---------------- 右键全局菜单 ---------------- */
  const MENU_ITEMS = [
    { icon: '<path d="M3 11l9-8 9 8"/><path d="M5 10v10h14V11"/>', label: '回到首页', scroll: 'home' },
    { icon: '<circle cx="12" cy="8" r="3.6"/><path d="M4.5 20c1.6-3.4 4.3-5 7.5-5s5.9 1.6 7.5 5"/>', label: '关于我', scroll: 'about' },
    { icon: '<rect x="3.5" y="4.5" width="17" height="15" rx="3"/><path d="M3.5 9.5h17M8.5 4.5v15"/>', label: '作品展示', scroll: 'works' },
    { icon: '<path d="M4 5h16v11H8l-4 4V5z"/><path d="M8 10h8M8 12.5h5"/>', label: '留言联系', scroll: 'contact' },
    { icon: '<path d="M9 18V6l10-2v12"/><circle cx="6.5" cy="18" r="2.6"/><circle cx="16.5" cy="16" r="2.6"/>', label: '背景音乐', route: '#/music' },
    { sep: true },
    { icon: '<circle cx="11" cy="11" r="6.4"/><path d="M16 16l4.5 4.5"/>', label: '搜索', act: 'search' },
    { icon: '<path d="M7.5 4.8l12 7.2-12 7.2z"/><path d="M19 5v14"/>', label: '播放 / 暂停音乐', act: 'music' },
    { icon: '<path d="M12 4v10M8 10l4 4 4-4M5 19h14"/>', label: '让坤坤跳一段', act: 'dance' },
    { icon: '<rect x="3.5" y="5" width="17" height="14" rx="3"/><path d="M10 9.5l5 2.5-5 2.5z"/>', label: '暂停 / 播放背景', act: 'video' },
    { sep: true },
    { icon: '<circle cx="12" cy="12" r="3"/><path d="M12 3v2.4M12 18.6V21M3 12h2.4M18.6 12H21M5.6 5.6l1.7 1.7M16.7 16.7l1.7 1.7M18.4 5.6l-1.7 1.7M7.3 16.7l-1.7 1.7"/>', label: '管理后台', route: '#/admin' },
    { icon: '<path d="M12 19V5M6 11l6-6 6 6"/>', label: '回到顶部', act: 'top' }
  ];

  function initContextMenu() {
    let menu = $('#ctxMenu');
    if (!menu) {
      menu = document.createElement('div');
      menu.id = 'ctxMenu';
      menu.className = 'ctx-menu';
      menu.innerHTML = '<div class="ctx-head">✦ 王文亮的博客</div><div class="ctx-items"></div>';
      document.body.appendChild(menu);
    }
    const host = menu.querySelector('.ctx-items');
    if (!host.dataset.built) {
      host.innerHTML = MENU_ITEMS.map(function (it) {
        if (it.sep) return '<div class="ctx-sep"></div>';
        return '<button class="ctx-item" data-route="' + (it.route || '') + '" data-act="' + (it.act || '') + '" data-scroll="' + (it.scroll || '') + '">' +
          '<svg viewBox="0 0 24 24">' + it.icon + '</svg><span>' + it.label + '</span></button>';
      }).join('');
      host.dataset.built = '1';
    }

    function hide() { menu.classList.remove('show'); }
    function show(x, y) {
      menu.classList.add('show');
      const r = menu.getBoundingClientRect();
      const nx = Math.min(x, window.innerWidth - r.width - 12);
      const ny = Math.min(y, window.innerHeight - r.height - 12);
      menu.style.left = Math.max(8, nx) + 'px';
      menu.style.top = Math.max(8, ny) + 'px';
    }

    document.addEventListener('contextmenu', function (e) {
      // 输入框内保留原生右键
      if (e.target.closest('input, textarea, [contenteditable="true"]')) return;
      e.preventDefault();
      show(e.clientX, e.clientY);
    });
    document.addEventListener('click', function (e) {
      if (!menu.contains(e.target)) hide();
    });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') hide(); });
    window.addEventListener('scroll', hide, { passive: true });

    host.addEventListener('click', function (e) {
      const btn = e.target.closest('.ctx-item');
      if (!btn) return;
      const route = btn.dataset.route, act = btn.dataset.act, scroll = btn.dataset.scroll;
      hide();
      if (route) { location.hash = route; return; }
      if (scroll) { if (KR.goSection) KR.goSection(scroll); return; }
      if (act === 'dance') { if (KR.pet && KR.pet.dance) KR.pet.dance(false); }
      else if (act === 'theme') toggleTheme();
      else if (act === 'search') { const s = $('#searchBtn'); if (s) s.click(); }
      else if (act === 'music') { const p = $('#pcPlay'); if (p) p.click(); }
      else if (act === 'video') { if (KR.bgVideo) KR.bgVideo.toggle(); }
      else if (act === 'top') window.scrollTo({ top: 0, behavior: 'smooth' });
    });
  }


  /* ---------------- 全站模块滚动入场动画 ---------------- */
  let revealObserver = null;
  function revealModules() {
    // 已有专属动画的元素排除：sticky(便利贴)、moment(首页卡由 animateMoments 处理)
    const sels = '.card, .album-card, .timeline-node, .river-item, .comment-card, .gb-card, .chart-card, .stat-card, .about-block, .about-hero, .now-card, .playlist, .page-head, .section-title, .sec-head, .post-nav, .track';
    const els = Array.prototype.slice.call(document.querySelectorAll(sels));
    if (!('IntersectionObserver' in window)) {
      els.forEach(function (el) { el.classList.add('reveal-in'); });
      return;
    }
    if (revealObserver) revealObserver.disconnect();
    revealObserver = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) {
          en.target.classList.add('reveal-in');
          revealObserver.unobserve(en.target);
        }
      });
    }, { threshold: 0.08, rootMargin: '0px 0px -30px 0px' });
    els.forEach(function (el, i) {
      if (el.classList.contains('reveal-in')) return;
      // 同组元素错峰
      el.style.setProperty('--rd', Math.min(i % 6, 5) * 60 + 'ms');
      // 已经在首屏可视区内的元素直接显示，避免等待观察器回调
      const r = el.getBoundingClientRect();
      if (r.top < window.innerHeight && r.bottom > 0) { el.classList.add('reveal-in'); return; }
      revealObserver.observe(el);
    });
  }

  /* ---------------- 3D 裸眼视差：鼠标跟随立体倾斜 ---------------- */
  let tiltBound = false;
  function initTilt() {
    if (tiltBound || window.matchMedia && window.matchMedia('(pointer: coarse)').matches) return;
    tiltBound = true;
    const MAX = 9; // 最大倾斜角
    let raf = null;

    // 背景光晕随鼠标反向轻移，制造裸眼纵深
    const orbs = $$('.orb');
    document.addEventListener('mousemove', function (e) {
      if (raf) return;
      raf = requestAnimationFrame(function () {
        raf = null;
        const nx = (e.clientX / window.innerWidth - .5) * 2;   // -1 ~ 1
        const ny = (e.clientY / window.innerHeight - .5) * 2;
        orbs.forEach(function (o, i) {
          const d = (i + 1) * 14;
          o.style.transform = 'translate3d(' + (-nx * d) + 'px,' + (-ny * d) + 'px,0)';
        });
      });
    }, { passive: true });

    // 卡片 tilt：用事件委托，路由切换后无需重复绑定
    document.addEventListener('mousemove', function (e) {
      const card = e.target.closest('.tilt-card');
      if (!card) return;
      const r = card.getBoundingClientRect();
      const px = (e.clientX - r.left) / r.width - .5;
      const py = (e.clientY - r.top) / r.height - .5;
      const ry = px * MAX * 2;
      const rx = -py * MAX * 2;
      const ang = parseFloat(card.style.getPropertyValue('--ang')) || 0;
      card.style.setProperty('--rx', rx.toFixed(2) + 'deg');
      card.style.setProperty('--ry', ry.toFixed(2) + 'deg');
      card.style.transform =
        'perspective(900px) rotateX(' + rx.toFixed(2) + 'deg) rotateY(' + ry.toFixed(2) + 'deg) ' +
        'rotateZ(' + ang + 'deg) translateY(-8px) scale(1.04)';
      // 高光跟随
      card.style.setProperty('--gx', ((px + .5) * 100).toFixed(1) + '%');
      card.style.setProperty('--gy', ((py + .5) * 100).toFixed(1) + '%');
    }, { passive: true });

    document.addEventListener('mouseout', function (e) {
      const card = e.target.closest && e.target.closest('.tilt-card');
      if (!card) return;
      const related = e.relatedTarget;
      if (related && card.contains(related)) return;
      const ang = parseFloat(card.style.getPropertyValue('--ang')) || 0;
      card.style.transform = '';
      card.style.removeProperty('--rx');
      card.style.removeProperty('--ry');
    });
  }

  /* ---------------- 电脑温度监测 ----------------
     优先读本机「温度服务」（WMI 热区传感器，真实温度）；
     服务没开时退化为负载估算（帧耗时抖动 + 核数），不会瞎编一个固定值。 */
  const Temp = { value: null, source: 'unknown' };

  function measureLoad() {
    return new Promise(function (resolve) {
      let n = 0, last = performance.now(), sum = 0, worst = 0;
      function step(t) {
        const dt = t - last; last = t;
        if (n > 2) {
          const dev = Math.abs(dt - 16.7);
          sum += dev; if (dev > worst) worst = dev;
        }
        n++;
        if (n < 45) requestAnimationFrame(step);
        else resolve(Math.min(1, (sum / Math.max(1, n - 2)) / 10 + worst / 140));
      }
      requestAnimationFrame(step);
    });
  }

  function publishTemp(c, source) {
    Temp.value = c; Temp.source = source;
    document.dispatchEvent(new CustomEvent('kr:temp', { detail: { c: c, source: source } }));
  }

  async function probeTemp() {
    try {
      const r = await fetch('http://127.0.0.1:8790/temp', { cache: 'no-store' });
      if (r.ok) {
        const j = await r.json();
        if (typeof j.c === 'number' && j.c > 0) { publishTemp(Math.round(j.c * 10) / 10, 'sensor'); return; }
      }
    } catch (e) { /* 服务未启动，走估算 */ }
    const load = await measureLoad();
    const cores = navigator.hardwareConcurrency || 4;
    const base = 40 + (1 - Math.min(cores, 16) / 16) * 8;
    publishTemp(Math.round((base + load * 26) * 10) / 10, 'estimate');
  }

  function tempMood(c) {
    if (c == null) return { label: '平静且有点困', mood: 'sleepy', dot: '' };
    if (c < 30) return { label: '凉飕飕，冷静专注', mood: 'cool', dot: '' };
    if (c < 44) return { label: '温度刚好，平静舒适', mood: 'happy', dot: '' };
    if (c < 56) return { label: '有点温，脑子转得快', mood: 'happy', dot: 'warm' };
    if (c < 68) return { label: '烫手了，我有点躁', mood: 'shy', dot: 'hot' };
    return { label: '太烫了！要冒烟啦', mood: 'sleepy', dot: 'hot' };
  }

  function initTemp() {
    probeTemp();
    setInterval(probeTemp, 20 * 1000);
  }

  /* ---------------- 返回顶部按钮（JS 交互二） ----------------
     固定在右下角：页面向下滚动超过 200px 后显示，点击平滑回到页面顶部 */
  function initBackTop() {
    const btn = $('#backTop');
    if (!btn) return;
    function toggle() {
      btn.classList.toggle('show', window.scrollY > 200);
    }
    window.addEventListener('scroll', toggle, { passive: true });
    toggle();
    btn.addEventListener('click', function () {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });
  }

  /* ---------------- 启动 ---------------- */
  initTheme();
  initDayPart();
  initNav();
  initBackTop();
  initProgress();
  initSearch();
  initLightbox();
  initQrModal();
  initPlayer();
  initBgVideo();
  initContextMenu();

  KR.toast = toast;
  KR.openLightbox = openLightbox;
  KR.openQr = openQr;
  KR.Player = Player;
  KR.refreshTracks = refreshTracks;
  KR.goSection = goSection;
  KR.syncNav = syncNav;
  KR.reveal = revealModules;
  KR.toggleTheme = toggleTheme;
  KR.Temp = Temp;
  KR.tempMood = tempMood;
  KR.probeTemp = probeTemp;
  KR.updateProgress = updateProgress;
  initTilt();
  initTemp();
  KR.start();
  initTyper();
})();
