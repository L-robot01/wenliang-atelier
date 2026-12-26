/* =========================================================
   Kirameku — 前台应用
   ========================================================= */
(function () {
  'use strict';

  /* ---------------- 基础工具 ---------------- */
  const $ = function (sel, root) { return (root || document).querySelector(sel); };
  const $$ = function (sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); };
  const esc = MD.esc;

  function readJSON(key, fallback) {
    try {
      const v = localStorage.getItem(key);
      return v ? JSON.parse(v) : fallback;
    } catch (e) { return fallback; }
  }
  function writeJSON(key, val) {
    try { localStorage.setItem(key, JSON.stringify(val)); return true; }
    catch (e) { return false; }
  }

  function pad(n) { return n < 10 ? '0' + n : '' + n; }
  function fmtNum(n) {
    if (n >= 10000) return (n / 10000).toFixed(1).replace(/\.0$/, '') + 'w';
    if (n >= 1000) return (n / 1000).toFixed(1).replace(/\.0$/, '') + 'k';
    return '' + n;
  }
  function fmtDate(str) {
    const d = new Date(str.replace(/-/g, '/'));
    return d.getFullYear() + ' 年 ' + (d.getMonth() + 1) + ' 月 ' + d.getDate() + ' 日';
  }
  function timeAgo(str) {
    const t = new Date(str.replace(/-/g, '/')).getTime();
    const diff = Date.now() - t;
    const m = Math.floor(diff / 60000);
    if (m < 1) return '刚刚';
    if (m < 60) return m + ' 分钟前';
    const h = Math.floor(m / 60);
    if (h < 24) return h + ' 小时前';
    const d = Math.floor(h / 24);
    if (d < 30) return d + ' 天前';
    const mo = Math.floor(d / 30);
    if (mo < 12) return mo + ' 个月前';
    return Math.floor(mo / 12) + ' 年前';
  }
  function readTime(md) {
    const len = String(md || '').replace(/\s/g, '').length;
    return Math.max(1, Math.round(len / 420));
  }
  function hashCode(s) {
    let h = 0;
    for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0;
    return Math.abs(h);
  }
  const AV_GRADS = [
    'linear-gradient(135deg,#7b6cf6,#4ec5f1)',
    'linear-gradient(135deg,#f49ad4,#a78bfa)',
    'linear-gradient(135deg,#34c9a3,#4ec5f1)',
    'linear-gradient(135deg,#ff9a6c,#f49ad4)',
    'linear-gradient(135deg,#5f6df0,#9b8cff)',
    'linear-gradient(135deg,#f0b429,#ff9a6c)'
  ];
  function avatarGrad(name) { return AV_GRADS[hashCode(name || 'anon') % AV_GRADS.length]; }

  /* ---------------- 程序化封面 ---------------- */
  function mulberry(seed) {
    let a = typeof seed === 'string' ? hashCode(seed) : seed;
    return function () {
      a |= 0; a = (a + 0x6D2B79F5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function art(palette, seed, w, h) {
    w = w || 800; h = h || 520;
    const c = PALETTES[palette] || PALETTES.violet;
    const rnd = mulberry(String(seed));
    const layers = [];
    for (let i = 0; i < 4; i++) {
      const cx = Math.round(w * (0.1 + rnd() * 0.85));
      const cy = Math.round(h * (0.05 + rnd() * 0.9));
      const r = Math.round((0.22 + rnd() * 0.42) * Math.max(w, h));
      const col = i % 2 === 0 ? '#ffffff' : (i === 1 ? c[1] : '#c9b8ff');
      layers.push('<circle cx="' + cx + '" cy="' + cy + '" r="' + r + '" fill="' + col + '" opacity="' + (0.18 + rnd() * 0.22).toFixed(2) + '"/>');
    }
    layers.push('<circle cx="' + Math.round(w * 0.72) + '" cy="' + Math.round(h * 0.24) + '" r="' + Math.round(w * 0.1) +
      '" fill="#ffffff" opacity=".38"/>');
    const rings = [];
    for (let i = 0; i < 3; i++) {
      const cx = Math.round(w * (0.2 + rnd() * 0.6));
      const cy = Math.round(h * (0.2 + rnd() * 0.6));
      rings.push('<circle cx="' + cx + '" cy="' + cy + '" r="' + Math.round((0.1 + rnd() * 0.25) * w) + '" fill="none" stroke="#ffffff" stroke-width="1.4" opacity="' + (0.18 + rnd() * 0.16).toFixed(2) + '"/>');
    }
    const svg =
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + w + ' ' + h + '" width="' + w + '" height="' + h + '">' +
        '<defs>' +
          '<linearGradient id="g" x1="0" y1="0" x2="1" y2="1">' +
            '<stop offset="0" stop-color="' + c[0] + '"/><stop offset="1" stop-color="' + c[1] + '"/>' +
          '</linearGradient>' +
          '<filter id="b" x="-30%" y="-30%" width="160%" height="160%">' +
            '<feGaussianBlur stdDeviation="' + Math.round(w / 16) + '"/>' +
          '</filter>' +
          '<radialGradient id="v" cx="50%" cy="42%" r="72%">' +
            '<stop offset="55%" stop-color="#000" stop-opacity="0"/><stop offset="100%" stop-color="#0a0c18" stop-opacity=".42"/>' +
          '</radialGradient>' +
        '</defs>' +
        '<rect width="100%" height="100%" fill="url(#g)"/>' +
        '<g filter="url(#b)">' + layers.join('') + '</g>' +
        '<g>' + rings.join('') + '</g>' +
        '<rect width="100%" height="100%" fill="url(#v)"/>' +
      '</svg>';
    return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
  }

  /* 文章封面：真实图片（按封面色调 key 映射到 images/covers） */
  var COVER_IMG = {
    violet: './images/covers/violin.jpg',
    sunset: './images/covers/video.jpg',
    sky:    './images/covers/web.jpg',
    mint:   './images/covers/sound.jpg',
    night:  './images/covers/biplane.jpg',
    rose:   './images/covers/glass.jpg'
  };
  function coverStyle(palette, seed, w, h) {
    var src = COVER_IMG[palette];
    if (src) return "background-image:url('" + src + "');background-size:cover;background-position:center";
    return "background-image:url('" + art(palette, seed, w, h) + "');background-size:cover;background-position:center";
  }

  function photo(seed, w, h) {
    return 'https://picsum.photos/seed/' + encodeURIComponent(seed) + '/' + w + '/' + h;
  }
  function photoFallback(palette, seed) {
    return art(palette, seed, 600, 700);
  }

  /* ---------------- 数据仓库 ---------------- */
  const Store = {
    posts: function () {
      const saved = readJSON('kr_posts', null);
      const ver = localStorage.getItem('kr_posts_ver') || '';
      // 只有后台在「当前作品集版本」下改过的数据才覆盖默认，避免旧缓存把新作品顶掉
      if (Array.isArray(saved) && ver === POSTS_VER) return saved;
      return POSTS.slice();
    },
    post: function (slug) {
      return this.posts().filter(function (p) { return p.slug === slug; })[0] || null;
    },
    content: function (slug) {
      const p = this.post(slug);
      if (p && typeof p.content === 'string' && p.content.trim()) return p.content;
      const c = CONTENT[slug];
      return Array.isArray(c) ? c.join('\n') : (c || '');
    },
    moments: function () {
      const saved = readJSON('kr_moments', null);
      return Array.isArray(saved) ? saved : MOMENTS.slice();
    },
    albums: function () { return ALBUMS; },
    album: function (id) { return ALBUMS.filter(function (a) { return a.id === id; })[0] || null; },
    settings: function () {
      return Object.assign({}, DEFAULT_SETTINGS, readJSON('kr_settings', {}));
    },
    comments: function (slug) {
      const all = readJSON('kr_comments', null);
      if (all && Array.isArray(all[slug])) return all[slug];
      return (DEFAULT_COMMENTS[slug] || []).map(function (c) { return JSON.parse(JSON.stringify(c)); });
    },
    saveComments: function (slug, list) {
      const all = readJSON('kr_comments', {}) || {};
      all[slug] = list;
      writeJSON('kr_comments', all);
    },
    messages: function () {
      const saved = readJSON('kr_messages', null);
      if (Array.isArray(saved)) return saved;
      return [
        { id: 'g1', name: '小满', text: '第一次来，站点的玻璃质感太舒服了，收藏了！', date: '2026-11-15 14:20', likes: 6 },
        { id: 'g2', name: '阿泽', text: '临沂老乡前来报到，加油！', date: '2026-11-16 09:08', likes: 3 },
        { id: 'g3', name: 'Nova', text: '音乐居然能真放出来，细节拉满 👍', date: '2026-11-16 20:31', likes: 4 }
      ];
    },
    saveMessages: function (list) { writeJSON('kr_messages', list); },
    likes: function () { return readJSON('kr_likes', {}); },
    toggleLike: function (id) {
      const l = this.likes();
      if (l[id]) delete l[id]; else l[id] = 1;
      writeJSON('kr_likes', l);
      return !!l[id];
    },
    liked: function (id) { return !!this.likes()[id]; },
    favs: function () { return readJSON('kr_favs', {}); },
    toggleFav: function (id) {
      const f = this.favs();
      if (f[id]) delete f[id]; else f[id] = 1;
      writeJSON('kr_favs', f);
      return !!f[id];
    },
    faved: function (id) { return !!this.favs()[id]; },
    replies: function () { return readJSON('kr_replies', {}); },
    repliesOf: function (id) { return this.replies()[id] || []; },
    addReply: function (id, text) {
      const all = this.replies();
      const now = new Date();
      const pad2 = function (n) { return n < 10 ? '0' + n : '' + n; };
      const date = pad2(now.getMonth() + 1) + '-' + pad2(now.getDate()) + ' ' + pad2(now.getHours()) + ':' + pad2(now.getMinutes());
      const item = { id: 'r' + Date.now(), name: SITE.author, text: text, date: date, author: true };
      (all[id] = all[id] || []).push(item);
      writeJSON('kr_replies', all);
      return item;
    },
    addMoment: function (text) {
      const list = this.moments().slice();
      const now = new Date();
      const stamp = now.getFullYear() + '-' + pad(now.getMonth() + 1) + '-' + pad(now.getDate()) +
        ' ' + pad(now.getHours()) + ':' + pad(now.getMinutes());
      list.unshift({ id: 'm' + Date.now(), date: stamp, text: text, images: [], likes: 0, location: '', own: true });
      writeJSON('kr_moments', list);
      return list;
    }
  };

  /* ---------------- 图标 ---------------- */
  const I = {
    arrow: '<svg viewBox="0 0 24 24"><path d="M5 12h13M12 5l7 7-7 7"/></svg>',
    clock: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/></svg>',
    eye: '<svg viewBox="0 0 24 24"><path d="M2.5 12S6 5.8 12 5.8 21.5 12 21.5 12 18 18.2 12 18.2 2.5 12 2.5 12z"/><circle cx="12" cy="12" r="2.8"/></svg>',
    heart: '<svg viewBox="0 0 24 24"><path d="M12 20s-7.5-4.7-7.5-9.6A4.4 4.4 0 0112 7.4a4.4 4.4 0 017.5 3c0 4.9-7.5 9.6-7.5 9.6z"/></svg>',
    tag: '<svg viewBox="0 0 24 24"><path d="M3.5 12.4V4.5h7.9l9 9-7.9 7.9z"/><circle cx="7.8" cy="8.2" r="1.3"/></svg>',
    chat: '<svg viewBox="0 0 24 24"><path d="M20 12.5a7 7 0 01-7 7H8l-4 3v-4.2A7 7 0 0111 4.5h2a7 7 0 017 7z"/></svg>',
    github: '<svg viewBox="0 0 24 24"><path d="M12 2a10 10 0 00-3.16 19.49c.5.09.68-.22.68-.48v-1.7c-2.78.6-3.37-1.34-3.37-1.34-.45-1.16-1.1-1.47-1.1-1.47-.9-.62.07-.6.07-.6 1 .07 1.53 1.03 1.53 1.03.9 1.52 2.34 1.08 2.9.83.09-.65.35-1.09.63-1.34-2.22-.25-4.56-1.11-4.56-4.95 0-1.1.39-2 1.03-2.7-.1-.25-.45-1.28.1-2.66 0 0 .84-.27 2.75 1.02a9.5 9.5 0 015 0c1.9-1.3 2.74-1.02 2.74-1.02.55 1.38.2 2.41.1 2.66.64.7 1.03 1.6 1.03 2.7 0 3.85-2.34 4.7-4.57 4.94.36.31.68.92.68 1.85v2.74c0 .27.18.58.69.48A10 10 0 0012 2z"/></svg>',
    bilibili: '<svg viewBox="0 0 24 24"><path d="M5 6.5h14a2 2 0 012 2v9a2 2 0 01-2 2H5a2 2 0 01-2-2v-9a2 2 0 012-2z"/><path d="M7 3.5L9.5 6M17 3.5L14.5 6" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/><circle cx="9" cy="12.5" r="1.2" fill="#fff"/><circle cx="15" cy="12.5" r="1.2" fill="#fff"/></svg>',
    x: '<svg viewBox="0 0 24 24"><path d="M17.6 3h3.2l-7 8 8.2 10h-6.4l-5-6.1L4.9 21H1.7l7.5-8.6L1.3 3h6.6l4.5 5.6z"/></svg>',
    mail: '<svg viewBox="0 0 24 24"><path d="M3 7a3 3 0 013-3h12a3 3 0 013 3v.5l-9 5.6-9-5.6V7zm0 2.9V17a3 3 0 003 3h12a3 3 0 003-3V9.9l-9 5.6-9-5.6z"/></svg>',
    camera: '<svg viewBox="0 0 24 24"><path d="M4 8.5h3l1.5-2h7L17 8.5h3a1.5 1.5 0 011.5 1.5v8A1.5 1.5 0 0120 19.5H4A1.5 1.5 0 012.5 18v-8A1.5 1.5 0 014 8.5z" fill="none" stroke="currentColor" stroke-width="1.7"/><circle cx="12" cy="13.5" r="3.2" fill="none" stroke="currentColor" stroke-width="1.7"/></svg>',
    music: '<svg viewBox="0 0 24 24"><path d="M9 18V6l10-2v12" fill="none" stroke="currentColor" stroke-width="1.8"/><circle cx="6.5" cy="18" r="2.6"/><circle cx="16.5" cy="16" r="2.6"/></svg>',
    spark: '<svg viewBox="0 0 24 24"><path d="M12 2.6l2.2 6.2 6.2 2.2-6.2 2.2L12 19.4l-2.2-6.2L3.6 11l6.2-2.2z"/></svg>',
    back: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M15 5l-7 7 7 7"/></svg>',
    drag: '<svg viewBox="0 0 24 24"><path d="M8 9l-4 3 4 3M16 9l4 3-4 3M3.5 12h17"/></svg>',
    pin: '<svg viewBox="0 0 24 24"><path d="M12 21s6-5.7 6-10a6 6 0 10-12 0c0 4.3 6 10 6 10z"/><circle cx="12" cy="11" r="2.2"/></svg>',
    bookmark: '<svg viewBox="0 0 24 24"><path d="M6 4.5h12v16l-6-4-6 4z"/></svg>',
    star: '<svg viewBox="0 0 24 24"><path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1-5.4-2.9-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z"/></svg>',
    reply: '<svg viewBox="0 0 24 24"><path d="M9 7L4 12l5 5M4 12h10a6 6 0 016 6"/></svg>'
  };

  /* ---------------- 组件 ---------------- */
  function postCard(p) {
    const mins = readTime(Store.content(p.slug));
    return '' +
      '<article class="card">' +
        '<a class="card-cover" href="#/post/' + esc(p.slug) + '" data-link aria-label="' + esc(p.title) + '">' +
          '<div class="cov" style="' + coverStyle(p.cover, p.seed || p.slug, 760, 480) + '">' +
            (p.image ? '<img class="work-img" src="' + esc(p.image) + '" alt="' + esc(p.title) + '" loading="lazy" />' : '') +
          '</div>' +
          '<div class="tagline"><span>' + esc(p.category) + '</span><span>' + esc((p.tags || [])[0] || '笔记') + '</span></div>' +
        '</a>' +
        '<div class="card-body">' +
          '<h3><a href="#/post/' + esc(p.slug) + '" data-link>' + esc(p.title) + '</a></h3>' +
          '<p>' + esc(p.excerpt) + '</p>' +
          '<div class="card-meta">' +
            '<span class="m">' + I.clock + mins + ' 分钟</span>' +
            '<span class="m">' + I.eye + fmtNum(p.views || 0) + '</span>' +
            '<span class="read">阅读 →</span>' +
          '</div>' +
        '</div>' +
      '</article>';
  }

  /* 稳定随机角度：同一条说说每次渲染角度一致 */
  function stickyAngle(id) {
    let h = 2166136261;
    for (let i = 0; i < id.length; i++) { h ^= id.charCodeAt(i); h = Math.imul(h, 16777619); }
    h ^= h >>> 13; h = Math.imul(h, 0x5bd1e995); h ^= h >>> 15;
    const a = (h >>> 0) % 1400 / 100; // 0 ~ 14
    return Math.round((a - 7) * 10) / 10; // -7deg ~ 7deg
  }
  /* 照片墙拍立得：稳定随机角度 + 胶带位置 */
  function polaroidAngle(id) {
    let h = 2166136261;
    for (let i = 0; i < id.length; i++) { h ^= id.charCodeAt(i); h = Math.imul(h, 16777619); }
    h ^= h >>> 13; h = Math.imul(h, 0x5bd1e995); h ^= h >>> 15;
    const a = (h >>> 0) % 1600 / 100; // 0 ~ 16
    return Math.round((a - 8) * 10) / 10; // -8deg ~ 8deg
  }
  function polaroidTape(id) {
    let h = 0;
    for (let i = 0; i < id.length; i++) h = (h * 31 + id.charCodeAt(i)) | 0;
    return ['tape-c', 'tape-l', 'tape-r'][Math.abs(h) % 3];
  }

  function stickyTone(id) {
    const tones = ['#fffdf3', '#fff8e6', '#fff5f0', '#f7fbff', '#f6fff7', '#fff6fb'];
    let h = 0;
    for (let i = 0; i < id.length; i++) h = (h * 17 + id.charCodeAt(i)) | 0;
    return tones[Math.abs(h) % tones.length];
  }

  function momentCard(m) {
    const imgs = m.images || [];
    const cls = imgs.length === 1 ? 'one' : imgs.length === 2 ? 'two' : 'three';
    const imgHtml = imgs.length
      ? '<div class="m-imgs ' + cls + '">' + imgs.map(function (im, k) {
          const pal = ['violet', 'rose', 'mint'][k % 3];
          return '<div class="ph" data-lb data-group="moment-' + esc(m.id) + '" data-index="' + k +
            '" data-cap="' + esc(m.text.slice(0, 40)) + '">' +
            '<img src="' + photo(im.seed, 700, 700) + '" alt="" loading="lazy" ' +
            'onerror="this.onerror=null;this.src=\'' + photoFallback(pal, im.seed) + '\'" /></div>';
        }).join('') + '</div>'
      : '';
    const liked = Store.liked(m.id);
    const faved = Store.faved(m.id);
    const reps = Store.repliesOf(m.id);
    const html = m.text.replace(/#([^\s#]+)/g, '<span class="hash">#$1</span>');
    const ang = stickyAngle(m.id);
    const tone = stickyTone(m.id);
    const pinClass = (Math.abs(Math.round(ang * 10)) % 2 === 0) ? 'pin-red' : 'pin-blue';
    return '' +
      '<article class="sticky" data-moment="' + esc(m.id) + '" style="--rot:' + ang + 'deg;--paper:' + tone + '">' +
        '<span class="sticky-tape ' + pinClass + '"></span>' +
        '<div class="m-head">' +
          '<div class="m-av"><img src="' + esc(SITE.avatar) + '" alt="" /></div>' +
          '<div><b>' + esc(SITE.author) + '</b><time>' + esc(timeAgo(m.date)) + '</time></div>' +
          (m.location ? '<span class="loc">' + I.pin + esc(m.location) + '</span>' : '') +
        '</div>' +
        '<p class="m-text">' + html + '</p>' +
        imgHtml +
        '<div class="m-foot">' +
          '<button class="act reply-btn' + (reps.length ? ' has' : '') + '" data-replytoggle="' + esc(m.id) + '" title="回复">' +
            I.reply + '<span>' + reps.length + '</span></button>' +
          '<button class="act like' + (liked ? ' on' : '') + '" data-like="' + esc(m.id) + '" title="点赞">' +
            I.heart + '<span>' + ((m.likes || 0) + (liked ? 1 : 0)) + '</span></button>' +
          '<button class="act fav' + (faved ? ' on' : '') + '" data-fav="' + esc(m.id) + '" title="收藏">' +
            I.bookmark + '</button>' +
          '<time class="sticky-date">' + esc(m.date.slice(5, 10).replace('-', '/')) + '</time>' +
        '</div>' +
        '<div class="reply-zone" data-replyzone="' + esc(m.id) + '">' +
          (reps.length ? '<div class="reply-list">' + reps.map(function (r) {
            return '<div class="reply-item"><div class="r-av">' + esc((r.name || '我').slice(0, 1)) + '</div>' +
              '<div><b>' + esc(r.name || '我') + (r.author ? ' <em>博主</em>' : '') + '</b>' +
              '<p>' + esc(r.text) + '</p><time>' + esc(r.date) + '</time></div></div>';
          }).join('') + '</div>' : '') +
          '<form class="reply-form" data-replyform="' + esc(m.id) + '">' +
            '<input name="text" placeholder="回复这条说说…" maxlength="200" required />' +
            '<button type="submit">发送</button>' +
          '</form>' +
        '</div>' +
      '</article>';
  }

  function sectionHead(title, sub, moreHref, moreText) {
    return '<div class="sec-head"><div><h2>' + title + '<span>' + sub + '</span></h2></div>' +
      (moreHref ? '<a class="more" href="' + moreHref + '" data-link>' + moreText + ' ' + I.arrow + '</a>' : '') +
      '</div>';
  }

  /* 首页交互：每日一言换一句 */
  /* 单页式首页（静态写在 index.html 里）：
     个人简介 / 关于我 / 作品展示 / 留言联系 都在 main 中。
     这里只负责首页上的交互：二维码弹层、留言表单校验（alert + 阻止提交）。 */
  function bindHomeStatic() {
    /* 每日一言便签：当天按日期取一句，点击切换下一句并记住当天选择 */
    const QUOTES = [
      ['业精于勤，荒于嬉；行成于思，毁于随。', '— 韩愈《进学解》'],
      ['不积跬步，无以至千里；不积小流，无以成江海。', '— 荀子《劝学》'],
      ['路漫漫其修远兮，吾将上下而求索。', '— 屈原《离骚》'],
      ['纸上得来终觉浅，绝知此事要躬行。', '— 陆游《冬夜读书示子聿》'],
      ['天行健，君子以自强不息。', '—《周易》'],
      ['知之为知之，不知为不知，是知也。', '—《论语·为政》'],
      ['凡是过往，皆为序章。', '— 莎士比亚《暴风雨》'],
      ['世界上只有一种真正的英雄主义，那就是在认清生活的真相后依然热爱生活。', '— 罗曼·罗兰《米开朗基罗传》'],
      ['我们都在阴沟里，但仍有人仰望星空。', '— 奥斯卡·王尔德']
    ];
    const note = $('#dailyNote');
    if (note) {
      const day = Math.floor(Date.now() / 86400000);
      let saved = null;
      try { saved = JSON.parse(localStorage.getItem('kr_daily_note') || 'null'); } catch (e) {}
      let idx = (saved && saved.day === day) ? saved.idx : (day % QUOTES.length);
      const paint = function () {
        $('#dailyNoteText').textContent = QUOTES[idx][0];
        $('#dailyNoteFrom').textContent = QUOTES[idx][1];
      };
      paint();
      note.addEventListener('click', function () {
        idx = (idx + 1) % QUOTES.length;
        try { localStorage.setItem('kr_daily_note', JSON.stringify({ day: day, idx: idx })); } catch (e) {}
        paint();
      });
    }
    /* 作品卡整卡可点：进入对应文章详情（#/post/...），键盘 Enter / 空格同样可进入 */
    $$('.work-card[data-href]').forEach(function (card) {
      function go() { location.hash = card.dataset.href; }
      card.addEventListener('click', function (e) {
        if (e.target.closest('a,button')) return;
        go();
      });
      card.addEventListener('keydown', function (e) {
        if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); go(); }
      });
    });
    $$('.qr-dot').forEach(function (q) {
      q.addEventListener('click', function () {
        if (KR.openQr) KR.openQr(q.dataset.qr, q.dataset.qrname);
      });
    });
    renderGbList();

    const form = $('#gbForm');
    const listHost = $('#gbList');
    const ta = form && form.querySelector('textarea');
    const counter = $('#gbCount');
    if (ta && counter) {
      const upd = function () { counter.textContent = ta.value.length + ' / 500'; };
      ta.addEventListener('input', upd); upd();
    }
    if (form) form.addEventListener('submit', function (e) {
      const name = (form.name.value || '').trim();
      const mail = (form.mail.value || '').trim();
      const text = (form.text.value || '').trim();
      /* 三项 JavaScript 交互之一：表单非空验证，为空 alert 提示并阻止提交 */
      if (name === '' || mail === '') {
        e.preventDefault();
        alert('姓名和邮箱不能为空！');
        return;
      }
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(mail)) {
        e.preventDefault();
        alert('邮箱格式不正确，请检查！');
        return;
      }
      if (text === '') {
        e.preventDefault();
        alert('留言内容不能为空！');
        return;
      }
      e.preventDefault();
      const list = Store.messages();
      const stamp = new Date();
      const pad2 = function (n) { return n < 10 ? '0' + n : '' + n; };
      const date = stamp.getFullYear() + '-' + pad2(stamp.getMonth() + 1) + '-' + pad2(stamp.getDate()) +
        ' ' + pad2(stamp.getHours()) + ':' + pad2(stamp.getMinutes());
      list.push({ id: 'g' + Date.now(), name: name, mail: mail, text: text, date: date, likes: 0 });
      Store.saveMessages(list);
      form.reset(); if (counter) counter.textContent = '0 / 500';
      KR.toast('留言已贴上，谢谢！');
      renderGbList();
    });
    if (listHost) listHost.addEventListener('click', function (e) {
      const likeBtn = e.target.closest('[data-glike]');
      if (likeBtn) {
        Store.toggleLike('g-' + likeBtn.dataset.glike);
        renderGbList();
      }
    });
  }

  function renderGbList() {
    const listHost = $('#gbList');
    if (!listHost) return;
    const list = Store.messages().slice().reverse();
    listHost.innerHTML = list.length
      ? list.map(gbItem).join('')
      : '<div class="gb-empty glass">还没有留言，来当第一个吧。</div>';
  }

  /* 今日心情挂件：跟着电脑温度走 */
  function bindMoodCard() {
    const card = $('#moodCard');
    if (!card) return;
    function render(detail) {
      const c = (detail && typeof detail.c === 'number') ? detail.c : (window.KR && KR.Temp ? KR.Temp.value : null);
      const m = (window.KR && KR.tempMood) ? KR.tempMood(c) : { label: '平静且有点困', dot: '' };
      const t = $('#moodText'), tmp = $('#moodTemp');
      if (t) t.textContent = m.label;
      // 温度只在内部驱动心情，界面不显示数值
      if (tmp) tmp.innerHTML = '<i class="mc-dot ' + (m.dot || '') + '"></i>随设备状态自动调整';
    }
    render(null);
    document.addEventListener('kr:temp', function (e) { render(e.detail); });
    card.addEventListener('click', function () {
      card.classList.remove('bump'); void card.offsetWidth; card.classList.add('bump');
      if (window.KR && KR.probeTemp) KR.probeTemp();
    });
  }

  /* 每日一言卡片：同一天固定，点换一句切换 */
  function dailyQuoteCard() {
    const day = Math.floor(Date.now() / 86400000) % DAILY_QUOTES.length;
    const q = DAILY_QUOTES[day];
    return '<aside class="daily-quote tilt-card" id="dailyQuote">' +
      '<div class="dq-top"><span class="dq-mark">✦</span><span>每日一言</span><time id="dqDate">' +
        new Date().getMonth() + 1 + '月' + new Date().getDate() + '日</time></div>' +
      '<blockquote id="dqText">“' + esc(q.text) + '”</blockquote>' +
      '<div class="dq-bottom"><cite id="dqBy">—— ' + esc(q.by) + '</cite>' +
      '<button class="dq-refresh" id="dqRefresh" title="换一句" aria-label="换一句">' +
      '<svg viewBox="0 0 24 24"><path d="M20 11a8 8 0 10-2.3 5.7M20 5v6h-6"/></svg></button></div>' +
      '<span class="dq-deco">”</span></aside>';
  }

  /* ---------------- 首页 ---------------- */
  function viewHome() {
    const posts = Store.posts().slice().sort(function (a, b) { return a.date < b.date ? 1 : -1; });
    const featured = posts.filter(function (p) { return p.featured; }).slice(0, 3);
    const moments = Store.moments().slice(0, 3);
    const album = ALBUMS[0];
    const totalWords = posts.reduce(function (s, p) { return s + String(Store.content(p.slug)).replace(/\s/g, '').length; }, 0);
    const s = Store.settings();

    return '<section class="view"><div class="wrap">' +
      '<div class="hero">' +
        '<div class="hero-copy">' +
          '<span class="eyebrow"><i class="dot"></i>' + esc(SITE.ja) + ' · ' + esc(SITE.tagline) + '</span>' +
          '<h1><span class="line">你好，我是 <span class="grad-text">' + esc(s.author) + '</span></span>' +
          '<span class="line">一个认真做界面的普通人</span></h1>' +
          '<div class="hero-type">正在做 <b id="typer">一套能上生产的玻璃拟态系统</b><span class="caret"></span></div>' +
          '<div class="hero-cta">' +
            '<a class="btn btn-primary" href="#/posts" data-link>开始阅读 ' + I.arrow + '</a>' +
            '<a class="btn btn-ghost" href="#/about" data-link>' + I.spark + '关于我</a>' +
          '</div>' +
          '<div class="hero-socials qr-socials">' +
            SITE.socials.map(function (x) {
              if (x.qr) {
                return '<button class="qr-dot" data-qr="' + esc(x.qr) + '" data-qrname="' + esc(x.name) + '" title="' + esc(x.tip || x.name) + '">' +
                  '<img src="' + x.qr + '" alt="' + esc(x.name) + '二维码" /><span>' + esc(x.name) + '</span></button>';
              }
              return '<a class="social-dot" href="' + x.url + '" title="' + esc(x.name) + '" ' +
                (x.url.indexOf('http') === 0 ? 'target="_blank" rel="noopener"' : '') + '>' + (I[x.icon] || I.spark) + '</a>';
            }).join('') +
            '<small>扫码找到我</small>' +
          '</div>' +
        '</div>' +
        '<div class="hero-card">' +
          '<div class="glass">' +
            '<div class="avatar-wrap">' +
              '<div class="avatar"><div class="avatar-ring"></div><img src="' + esc(SITE.avatar) + '" alt="' + esc(s.author) + '" /></div>' +
              '<div class="avatar-meta"><h3>' + esc(s.author) + '</h3><p>前端 / 全栈 · ' + esc(SITE.location) + '</p>' +
                '<span class="online"><i></i>正在写代码</span></div>' +
            '</div>' +
            '<div class="hero-stats">' +
              '<div><b>' + posts.length + '</b><span>篇文章</span></div>' +
              '<div><b>' + Store.moments().length + '</b><span>条说说</span></div>' +
              '<div><b>' + fmtNum(totalWords) + '</b><span>字记录</span></div>' +
            '</div>' +
          '</div>' +
          '<div class="float-card fc-1 mood-card" id="moodCard" title="点击刷新心情"><span class="fc-ico">✦</span><div><small>今日心情</small><span id="moodText">平静且有点困</span></div></div>' +
          '<div class="float-card fc-2"><span class="fc-ico">♪</span><div><small>正在听</small>网易云音乐 · 点一下播放</div></div>' +
        '</div>' +
      '</div>' +

      '<section style="margin-top:64px">' +
        sectionHead('精选文章', 'Selected Writing', '#/posts', '全部文章') +
        '<div class="post-grid">' + featured.map(postCard).join('') + '</div>' +
      '</section>' +

      '<section style="margin-top:64px">' +
        sectionHead('最近说说', 'Moments', '#/moments', '查看全部') +
        '<div class="moment-wall">' + moments.map(momentCard).join('') + '</div>' +
      '</section>' +

      /* 每日一言 + 照片墙 两栏 */
      '<section style="margin-top:64px" class="home-photo-zone">' +
        '<div class="home-photo-main">' +
          sectionHead('照片墙', 'Photowall', '#/photowall', '进入相册') +
          '<div class="polaroid-wall">' +
            album.photos.slice(0, 4).map(function (p, i) {
              const ang = polaroidAngle(p.seed);
              const tape = polaroidTape(p.seed);
              return '<a href="#/album/' + esc(album.id) + '" data-link class="polaroid tilt-card" ' +
                'style="--ang:' + ang + 'deg;--d:' + (i * 70) + 'ms">' +
                '<span class="tape ' + tape + '"></span>' +
                '<span class="polaroid-photo pg-blank"><span class="pg-blank-tip">待上传</span></span>' +
                '<span class="polaroid-cap">' + esc(p.cap) + '</span></a>';
            }).join('') +
          '</div>' +
        '</div>' +
        dailyQuoteCard() +
      '</section>' +
    '</div></section>';
  }

  /* ---------------- 文章列表 ---------------- */
  function viewPosts() {
    const posts = Store.posts().slice().sort(function (a, b) { return a.date < b.date ? 1 : -1; });
    const cats = ['全部'].concat(posts.map(function (p) { return p.category; }).filter(function (v, i, a) { return a.indexOf(v) === i; }));
    return '<section class="view"><div class="wrap">' +
      '<div class="page-head">' +
        '<span class="eyebrow"><i class="dot"></i>Works &amp; Writing</span>' +
        '<h1>作品与文章</h1>' +
        '<p>共 ' + posts.length + ' 篇 · 这里是我做过的东西：建模、影像、前端，以及它们背后的过程和踩过的坑。</p>' +
      '</div>' +
      '<div class="filter-bar" id="postFilter">' +
        cats.map(function (c, i) {
          return '<button class="f-chip' + (i === 0 ? ' on' : '') + '" data-cat="' + esc(c) + '">' + esc(c) + '</button>';
        }).join('') +
        '<label class="search-inline"><svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="6.4"/><path d="M16 16l4.5 4.5"/></svg>' +
        '<input id="postSearch" placeholder="在文章里搜索…" /></label>' +
      '</div>' +
      '<div class="post-grid two" id="postGrid">' + posts.map(postCard).join('') + '</div>' +
    '</div></section>';
  }

  function bindPosts() {
    const wrap = $('#postFilter');
    if (!wrap) return;
    const grid = $('#postGrid');
    const input = $('#postSearch');
    let cat = '全部';
    function apply() {
      const q = (input.value || '').trim().toLowerCase();
      const list = Store.posts().filter(function (p) {
        const okCat = cat === '全部' || p.category === cat;
        const okQ = !q || (p.title + p.excerpt + (p.tags || []).join('') + p.category).toLowerCase().indexOf(q) >= 0;
        return okCat && okQ;
      }).sort(function (a, b) { return a.date < b.date ? 1 : -1; });
      grid.innerHTML = list.length
        ? list.map(postCard).join('')
        : '<div class="adm-empty" style="grid-column:1/-1">没有找到相关文章，换个关键词试试</div>';
      $$('.f-chip', wrap).forEach(function (b) { b.classList.toggle('on', b.dataset.cat === cat); });
    }
    wrap.addEventListener('click', function (e) {
      const b = e.target.closest('.f-chip');
      if (!b) return;
      cat = b.dataset.cat;
      apply();
    });
    input.addEventListener('input', apply);
  }

  /* ---------------- 文章详情 ---------------- */
  function viewPost(slug) {
    const p = Store.post(slug);
    if (!p) {
      return '<section class="view"><div class="wrap"><div class="glass" style="padding:60px;text-align:center">' +
        '<h2>这篇文字走丢了</h2><p style="color:var(--ink-3)">它可能被删掉，或者链接写错了。</p>' +
        '<a class="btn btn-primary" href="#/" data-link>回到首页</a></div></div></section>';
    }
    const md = Store.content(slug);
    const posts = Store.posts().slice().sort(function (a, b) { return a.date < b.date ? 1 : -1; });
    const idx = posts.findIndex(function (x) { return x.slug === slug; });
    const prev = posts[idx - 1], next = posts[idx + 1];
    const html = MD.render(md);
    const comments = Store.comments(slug);
    const cCount = comments.reduce(function (n, c) { return n + 1 + (c.children ? c.children.length : 0); }, 0);

    return '<section class="view"><div class="wrap">' +
      '<a class="back-link" href="#/" data-link data-scroll="works">' + I.back + ' 返回作品集</a>' +
      '<div class="article-layout">' +
        '<div>' +
          '<article class="article glass">' +
            '<header class="article-head">' +
              '<div class="meta-row">' +
                '<span>' + fmtDate(p.date) + '</span><i class="sep"></i>' +
                '<span>' + esc(p.category) + '</span><i class="sep"></i>' +
                '<span>' + readTime(md) + ' 分钟阅读</span><i class="sep"></i>' +
                '<span>' + fmtNum(p.views || 0) + ' 次浏览</span>' +
              '</div>' +
              '<h1>' + esc(p.title) + '</h1>' +
              '<p class="lede">' + esc(p.excerpt) + '</p>' +
              (p.image ? '<figure class="article-cover" data-lb data-group="post-' + esc(slug) + '" data-cap="' + esc(p.title) + '" style="cursor:zoom-in"><img src="' + esc(p.image) + '" alt="' + esc(p.title) + '" /><figcaption>' + esc(p.category) + ' · ' + esc((p.tags || [])[0] || '作品记录') + '</figcaption></figure>' : '') +
              '<div class="author-row">' +
                '<div class="av"><img src="' + esc(SITE.avatar) + '" alt="" /></div>' +
                '<div><b>' + esc(Store.settings().author) + '</b><span>' + esc(SITE.tagline) + ' · 写于 ' + esc(p.date) + '</span></div>' +
              '</div>' +
            '</header>' +
            '<div class="prose" id="prose">' + html + '</div>' +
            '<div class="post-tags">' + (p.tags || []).map(function (t) {
              return '<span class="chip">' + I.tag + esc(t) + '</span>';
            }).join('') + '</div>' +
            '<p class="post-end">· 完 ·</p>' +
          '</article>' +
          '<nav class="post-nav">' +
            (prev ? '<a href="#/post/' + esc(prev.slug) + '" data-link><small>← 上一篇</small><b>' + esc(prev.title) + '</b></a>' : '<span></span>') +
            (next ? '<a class="next" href="#/post/' + esc(next.slug) + '" data-link><small>下一篇 →</small><b>' + esc(next.title) + '</b></a>' : '<span></span>') +
          '</nav>' +
          '<section class="comments glass" id="comments" data-slug="' + esc(slug) + '">' +
            '<h3>评论 <span class="cnt" id="cCount">' + cCount + '</span></h3>' +
            '<p class="c-tip">友善交流，说点具体的。数据保存在本地浏览器里。</p>' +
            '<div id="cFormHost">' + commentForm() + '</div>' +
            '<div class="c-list" id="cList">' + comments.map(commentItem).join('') +
              (comments.length ? '' : '<div class="c-empty">还没有评论，来说第一句吧。</div>') +
            '</div>' +
          '</section>' +
        '</div>' +
        '<aside class="toc glass" id="toc"><h4>目录</h4><ul id="tocList"></ul>' +
          '<div class="toc-actions"><button id="toTop">回到顶部</button><button id="copyLink">复制链接</button></div>' +
        '</aside>' +
      '</div>' +
    '</div></section>';
  }

  function commentForm(replyTo) {
    return '<form class="c-form" id="cForm">' +
      '<input name="name" placeholder="你的名字" maxlength="24" required />' +
      '<input name="mail" type="email" placeholder="邮箱（不会公开）" />' +
      '<textarea name="text" placeholder="' + (replyTo ? '回复 @' + esc(replyTo) : '写点什么…') + '" maxlength="500" required></textarea>' +
      '<div class="c-actions"><small>支持 Markdown 风格的 **加粗**，请保持礼貌</small>' +
      '<button class="btn btn-primary btn-sm" type="submit">发表评论</button></div>' +
    '</form>';
  }

  function commentItem(c) {
    const kids = c.children || [];
    return '<div class="c-item" data-cid="' + esc(c.id) + '">' +
      '<div class="c-avatar" style="background:' + avatarGrad(c.name) + '">' + esc(c.name.slice(0, 1)) + '</div>' +
      '<div class="c-main"><div class="c-top"><b>' + esc(c.name) + '</b>' +
        (c.author ? '<span class="badge">博主</span>' : '') +
        '<time>' + esc(timeAgo(c.date)) + '</time></div>' +
        '<p class="c-text">' + MD.inline(c.text) + '</p>' +
        '<div class="c-tools"><button data-reply="' + esc(c.id) + '" data-name="' + esc(c.name) + '">回复</button>' +
        '<button data-clike="' + esc(c.id) + '" class="' + (Store.liked('c-' + c.id) ? 'on' : '') + '">' + I.heart + ' ' + ((c.likes || 0) + (Store.liked('c-' + c.id) ? 1 : 0)) + '</button></div>' +
        (kids.length ? '<div class="c-children">' + kids.map(commentItem).join('') + '</div>' : '') +
      '</div></div>';
  }

  function bindPost(slug) {
    const back = $('.back-link[data-scroll]');
    if (back) back.addEventListener('click', function (e) {
      e.preventDefault();
      if (KR.goSection) KR.goSection(back.dataset.scroll);
    });
    const prose = $('#prose');
    if (!prose) return;

    /* 标题锚点 + 目录 */
    const heads = $$('h2,h3', prose);
    const tocList = $('#tocList');
    heads.forEach(function (h, i) {
      h.id = 'sec-' + i;
      const li = document.createElement('li');
      li.innerHTML = '<a class="' + (h.tagName === 'H3' ? 'lv3' : 'lv2') + '" data-toc="sec-' + i + '">' + h.textContent + '</a>';
      tocList.appendChild(li);
    });
    if (!heads.length) {
      const toc = $('#toc');
      if (toc) toc.style.display = 'none';
    }
    tocList.addEventListener('click', function (e) {
      const a = e.target.closest('[data-toc]');
      if (!a) return;
      e.preventDefault();
      const t = document.getElementById(a.dataset.toc);
      if (t) window.scrollTo({ top: t.getBoundingClientRect().top + window.scrollY - 100, behavior: 'smooth' });
    });

    /* 滚动高亮 */
    if (heads.length && 'IntersectionObserver' in window) {
      const map = {};
      $$('[data-toc]', tocList).forEach(function (a) { map[a.dataset.toc] = a; });
      const io = new IntersectionObserver(function (entries) {
        entries.forEach(function (en) {
          if (en.isIntersecting) {
            $$('[data-toc]', tocList).forEach(function (a) { a.classList.remove('active'); });
            const link = map[en.target.id];
            if (link) { link.classList.add('active'); }
          }
        });
      }, { rootMargin: '-110px 0px -65% 0px', threshold: 0 });
      heads.forEach(function (h) { io.observe(h); });
    }

    /* 代码复制 */
    $$('.copy-code', prose).forEach(function (btn) {
      btn.addEventListener('click', function () {
        const code = btn.parentElement.querySelector('code');
        const text = code ? code.innerText : '';
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(text).then(function () {
            btn.textContent = '已复制';
            setTimeout(function () { btn.textContent = '复制'; }, 1600);
          }, function () { KR.toast('复制失败，请手动选中复制'); });
        } else {
          KR.toast('复制失败，请手动选中复制');
        }
      });
    });

    /* 图片点击放大 */
    $$('img', prose).forEach(function (img) {
      img.style.cursor = 'zoom-in';
      img.addEventListener('click', function () {
        KR.openLightbox([{ src: img.src, cap: img.alt || '' }], 0);
      });
    });

    /* 目录操作 */
    const top = $('#toTop');
    if (top) top.addEventListener('click', function () { window.scrollTo({ top: 0, behavior: 'smooth' }); });
    const cl = $('#copyLink');
    if (cl) cl.addEventListener('click', function () {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(location.href).then(function () { KR.toast('链接已复制'); }, function () { KR.toast('复制失败，请手动复制地址栏链接'); });
      } else {
        KR.toast('复制失败，请手动复制地址栏链接');
      }
    });

    /* 评论 */
    bindComments(slug);
  }

  function bindComments(slug) {
    const host = $('#cFormHost');
    const list = $('#cList');
    if (!host || !list) return;
    let replyTo = null;

    function refresh() {
      const cs = Store.comments(slug);
      const count = cs.reduce(function (n, c) { return n + 1 + (c.children || []).length; }, 0);
      $('#cCount').textContent = count;
      list.innerHTML = cs.length ? cs.map(commentItem).join('') : '<div class="c-empty">还没有评论，来说第一句吧。</div>';
      host.innerHTML = commentForm(replyTo);
      bindForm();
    }

    function bindForm() {
      const form = $('#cForm');
      form.addEventListener('submit', function (e) {
        e.preventDefault();
        const name = form.name.value.trim() || '匿名';
        const text = form.text.value.trim();
        if (!text) return;
        const cs = Store.comments(slug);
        const item = {
          id: 'c' + Date.now(),
          name: name,
          text: text,
          date: new Date().toISOString().slice(0, 16).replace('T', ' '),
          likes: 0,
          children: []
        };
        if (replyTo) {
          const parent = cs.filter(function (c) { return c.id === replyTo.id; })[0];
          if (parent) {
            parent.children = parent.children || [];
            parent.children.push(item);
          } else cs.push(item);
        } else cs.push(item);
        Store.saveComments(slug, cs);
        replyTo = null;
        refresh();
        KR.toast('评论已发布，谢谢你');
      });
    }
    bindForm();

    list.addEventListener('click', function (e) {
      const r = e.target.closest('[data-reply]');
      if (r) {
        replyTo = { id: r.dataset.reply, name: r.dataset.name };
        host.innerHTML = commentForm(replyTo.name) +
          '<div class="c-reply-hint" style="margin:-14px 0 14px">正在回复 @' + esc(replyTo.name) +
          '<button type="button" id="cancelReply">取消</button></div>';
        bindForm();
        $('#cancelReply').addEventListener('click', function () { replyTo = null; refresh(); });
        $('#cForm').scrollIntoView({ behavior: 'smooth', block: 'center' });
        return;
      }
      const lk = e.target.closest('[data-clike]');
      if (lk) {
        const on = Store.toggleLike('c-' + lk.dataset.clike);
        lk.classList.toggle('on', on);
        const cs = Store.comments(slug);
        let num = 0;
        (function walk(arr) {
          arr.forEach(function (c) {
            if (c.id === lk.dataset.clike) num = (c.likes || 0) + (on ? 1 : 0);
            if (c.children) walk(c.children);
          });
        })(cs);
        lk.innerHTML = I.heart + ' ' + num;
      }
    });
  }

  /* ---------------- 说说 ---------------- */
  function viewMoments() {
    const list = Store.moments();
    return '<section class="view"><div class="wrap">' +
      '<div class="page-head">' +
        '<span class="eyebrow"><i class="dot"></i>Moments</span>' +
        '<h1>说说</h1>' +
        '<p>碎片化的记录，像便利贴在墙上慢慢变多。共 ' + list.length + ' 条。</p>' +
      '</div>' +
      '<div class="m-composer glass">' +
        '<div class="m-av" style="width:38px;height:38px;border-radius:12px"><img src="' + esc(SITE.avatar) + '" alt="" /></div>' +
        '<textarea id="momentInput" placeholder="此刻在想什么？"></textarea>' +
        '<button class="btn btn-primary btn-sm send" id="momentSend">发布</button>' +
      '</div>' +
      '<div class="moment-wall" id="momentWall">' + list.map(momentCard).join('') + '</div>' +
    '</div></section>';
  }

  function bindMoments() {
    const wall = $('#momentWall');
    if (!wall) return;
    const input = $('#momentInput');
    const send = $('#momentSend');
    if (send) {
      send.addEventListener('click', function () {
        const text = input.value.trim();
        if (!text) { KR.toast('写点什么再发布吧'); input.focus(); return; }
        Store.addMoment(text);
        KR.toast('已发布到说说');
        KR.render();
      });
    }
    wall.addEventListener('click', function (e) {
      // 点赞
      const lb = e.target.closest('[data-like]');
      if (lb) {
        const id = lb.dataset.like;
        const on = Store.toggleLike(id);
        lb.classList.toggle('on', on);
        const span = lb.querySelector('span');
        const base = (Store.moments().filter(function (m) { return m.id === id; })[0] || {}).likes || 0;
        span.textContent = base + (on ? 1 : 0);
        if (on) lb.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.3)' }, { transform: 'scale(1)' }], { duration: 420, easing: 'ease-out' });
        return;
      }
      // 收藏
      const fb = e.target.closest('[data-fav]');
      if (fb) {
        const id = fb.dataset.fav;
        const on = Store.toggleFav(id);
        fb.classList.toggle('on', on);
        KR.toast(on ? '已收藏这条说说' : '已取消收藏');
        if (on) fb.animate([{ transform: 'scale(1) rotate(0)' }, { transform: 'scale(1.3) rotate(-12deg)' }, { transform: 'scale(1) rotate(0)' }], { duration: 460, easing: 'ease-out' });
        return;
      }
      // 展开/收起回复
      const rb = e.target.closest('[data-replytoggle]');
      if (rb) {
        const id = rb.dataset.replytoggle;
        const zone = wall.querySelector('[data-replyzone="' + id + '"]');
        if (zone) {
          const open = zone.classList.toggle('open');
          if (open) { const inp = zone.querySelector('input'); if (inp) setTimeout(function () { inp.focus(); }, 220); }
        }
      }
    });
    // 回复提交（事件委托，覆盖所有便利贴）
    wall.addEventListener('submit', function (e) {
      const form = e.target.closest('[data-replyform]');
      if (!form) return;
      e.preventDefault();
      const id = form.dataset.replyform;
      const inp = form.querySelector('input[name="text"]');
      const text = (inp.value || '').trim();
      if (!text) return;
      Store.addReply(id, text);
      KR.toast('回复已发送');
      KR.render();
    });
  }

  function animateMoments() {
    const cards = $$('.sticky');
    cards.forEach(function (c, i) {
      c.style.animationDelay = (i * 60) + 'ms';
      /* 入场动画结束后移除 .in：forwards 的 transform 会压住 :hover，
         移除后回到基础 rotate(var(--rot))，hover 放大才能生效。
         双重保险：animationend + 定时器兜底（避免某些情况下事件不触发） */
      var clearIn = function () { c.classList.remove('in'); };
      c.addEventListener('animationend', clearIn, { once: true });
      setTimeout(clearIn, 900 + i * 60);
      c.classList.add('in');
    });
  }

  /* ---------------- 照片墙 ---------------- */
  function albumCard(a) {
    const n = Math.min(a.photos.length, 5);
    const mid = (n - 1) / 2;
    const fan = a.photos.slice(0, n).map(function (p, i) {
      const off = i - mid;
      const style = '--r0:' + (off * 4) + 'deg;--x0:0px;--y0:' + (Math.abs(off) * 5) + 'px;' +
        '--r1:' + (off * 13) + 'deg;--x1:' + (off * 34) + 'px;--y1:' + (Math.abs(off) * 9) + 'px;z-index:' + i;
      return '<div class="fan-item" style="' + style + '"><span class="fan-blank"></span></div>';
    }).join('');
    return '<article class="album-card card" data-album="' + esc(a.id) + '">' +
      '<div class="tagline" style="position:absolute;left:26px;top:24px;z-index:6"><span class="chip accent">' + a.photos.length + ' 张</span></div>' +
      '<div class="album-stage"><div class="fan">' + fan + '</div></div>' +
      '<div class="album-info"><div><h3>' + esc(a.name) + '</h3><p>' + esc(a.desc) + '</p></div>' +
      '<span class="n">' + a.photos.length + '</span></div>' +
    '</article>';
  }

  function viewPhotowall() {
    return '<section class="view"><div class="wrap">' +
      '<div class="page-head">' +
        '<span class="eyebrow"><i class="dot"></i>Photowall</span>' +
        '<h1>照片墙</h1>' +
        '<p>把看到的光留下来。悬停相册可以展开扇面，点进去看全部。</p>' +
      '</div>' +
      '<div class="album-tabs" id="albumTabs"><button class="f-chip on" data-album-tab="all">全部相册</button>' +
        ALBUMS.map(function (a) { return '<button class="f-chip" data-album-tab="' + esc(a.id) + '">' + esc(a.name) + '</button>'; }).join('') +
      '</div>' +
      '<div class="album-grid" id="albumGrid">' + ALBUMS.map(albumCard).join('') + '</div>' +
    '</div></section>';
  }

  function bindPhotowall() {
    const tabs = $('#albumTabs');
    if (!tabs) return;
    const grid = $('#albumGrid');
    tabs.addEventListener('click', function (e) {
      const b = e.target.closest('[data-album-tab]');
      if (!b) return;
      $$('.f-chip', tabs).forEach(function (x) { x.classList.toggle('on', x === b); });
      const id = b.dataset.albumTab;
      const list = id === 'all' ? ALBUMS : ALBUMS.filter(function (a) { return a.id === id; });
      grid.innerHTML = list.map(albumCard).join('');
    });
    grid.addEventListener('click', function (e) {
      const card = e.target.closest('[data-album]');
      if (card) location.hash = '#/album/' + card.dataset.album;
    });
  }

  function viewAlbum(id) {
    const a = Store.album(id);
    if (!a) return '<section class="view"><div class="wrap"><div class="glass" style="padding:50px;text-align:center">相册不存在</div></div></section>';
    return '<section class="view"><div class="wrap">' +
      '<a class="back-link" href="#/" data-link>' + I.back + ' 返回首页</a>' +
      '<div class="page-head"><span class="eyebrow"><i class="dot"></i>' + a.photos.length + ' Photos</span>' +
        '<h1>' + esc(a.name) + '</h1><p>' + esc(a.desc) + '</p></div>' +
      '<div class="photo-grid" id="photoGrid">' +
        a.photos.map(function (p, i) {
          const ang = (polaroidAngle(p.seed + a.id) * 0.3).toFixed(2);
          const tape = polaroidTape(p.seed + a.id);
          /* 照片还没上传：先留空白相纸位（约 1000×600，居中），等图片就位再换 <img> */
          return '<div class="pg-item pg-blank-card polaroid" style="--ang:' + ang + 'deg;--d:' + (i % 6 * 60) + 'ms">' +
            '<span class="tape ' + tape + '"></span>' +
            '<div class="polaroid-photo pg-blank"><span class="pg-blank-tip">照片待上传</span></div>' +
            '<div class="pg-cap polaroid-cap">' + esc(p.cap) + '</div></div>';
        }).join('') +
      '</div></div></section>';
  }

  /* ---------------- 时光河流 ---------------- */
  function smoothPath(pts) {
    if (!pts.length) return '';
    if (pts.length === 1) return 'M ' + pts[0].x + ' ' + pts[0].y;
    let d = 'M ' + pts[0].x + ' ' + pts[0].y;
    for (let i = 0; i < pts.length - 1; i++) {
      const p0 = pts[i - 1] || pts[i];
      const p1 = pts[i];
      const p2 = pts[i + 1];
      const p3 = pts[i + 2] || pts[i + 1];
      const t = 0.2;
      d += ' C ' + (p1.x + (p2.x - p0.x) * t) + ' ' + (p1.y + (p2.y - p0.y) * t) + ', ' +
        (p2.x - (p3.x - p1.x) * t) + ' ' + (p2.y - (p3.y - p1.y) * t) + ', ' + p2.x + ' ' + p2.y;
    }
    return d;
  }

  function viewTimeline() {
    const posts = Store.posts().slice().sort(function (a, b) { return a.date < b.date ? -1 : 1; });
    const step = 290;
    const H = 360;
    const trackW = 150 + posts.length * step;
    const pts = posts.map(function (p, i) {
      return { x: 150 + i * step, y: 148 + Math.sin(i * 1.32) * 44 };
    });
    const d = smoothPath(pts);
    const years = {};
    return '<section class="view"><div class="wrap">' +
      '<div class="page-head">' +
        '<span class="eyebrow"><i class="dot"></i>Timeline</span>' +
        '<h1>时光河流</h1>' +
        '<p>所有文章按时间沉在河床上。左右拖动，看看某个月份我在想什么。</p>' +
      '</div>' +
      '<div class="river-hint">' + I.drag + ' 按住拖动浏览 · 共 ' + posts.length + ' 篇</div>' +
      '<div class="river-wrap glass">' +
        '<div class="river-viewport" id="riverViewport">' +
          '<div class="river-track" id="riverTrack" style="width:' + trackW + 'px;height:' + H + 'px">' +
            '<svg class="river-svg" viewBox="0 0 ' + trackW + ' ' + H + '" preserveAspectRatio="none">' +
              '<defs><linearGradient id="riverGrad" x1="0" y1="0" x2="1" y2="0">' +
                '<stop offset="0" stop-color="#f49ad4"/><stop offset=".5" stop-color="#7b6cf6"/>' +
                '<stop offset="1" stop-color="#4ec5f1"/></linearGradient></defs>' +
              '<path class="base" d="' + d + '"></path>' +
              '<path class="flow" d="' + d + '"></path>' +
            '</svg>' +
            posts.map(function (p, i) {
              return '<div class="river-item" style="position:absolute;left:' + (pts[i].x - 120) + 'px;top:' + (pts[i].y - 7) + 'px;width:240px;margin:0">' +
                '<div class="river-node" style="margin-left:113px"></div>' +
                '<a class="river-card" href="#/post/' + esc(p.slug) + '" data-link>' +
                  '<time>' + esc(p.date.slice(0, 7).replace('-', ' / ')) + '</time>' +
                  '<h4>' + esc(p.title) + '</h4>' +
                  '<p><span>' + esc(p.category) + '</span><span>' + readTime(Store.content(p.slug)) + ' 分钟</span></p>' +
                '</a></div>';
            }).join('') +
          '</div>' +
        '</div>' +
      '</div>' +
    '</div></section>';
  }

  function bindTimeline() {
    const vp = $('#riverViewport');
    const track = $('#riverTrack');
    if (!vp || !track) return;
    let x = 0, startX = 0, baseX = 0, dragging = false, lastX = 0, v = 0, raf = null;

    function clamp(val) {
      const min = Math.min(0, vp.clientWidth - track.scrollWidth - 20);
      return Math.max(min, Math.min(0, val));
    }
    function apply() { track.style.transform = 'translate3d(' + x + 'px,0,0)'; }

    function momentum() {
      v *= 0.94;
      x = clamp(x + v);
      apply();
      if (Math.abs(v) > 0.4) raf = requestAnimationFrame(momentum);
    }

    vp.addEventListener('pointerdown', function (e) {
      dragging = true;
      vp.classList.add('dragging');
      startX = e.clientX;
      baseX = x;
      lastX = e.clientX;
      v = 0;
      if (raf) cancelAnimationFrame(raf);
      vp.setPointerCapture(e.pointerId);
    });
    vp.addEventListener('pointermove', function (e) {
      if (!dragging) return;
      x = clamp(baseX + (e.clientX - startX));
      v = e.clientX - lastX;
      lastX = e.clientX;
      apply();
    });
    function end() {
      if (!dragging) return;
      dragging = false;
      vp.classList.remove('dragging');
      momentum();
    }
    vp.addEventListener('pointerup', end);
    vp.addEventListener('pointercancel', end);
    vp.addEventListener('pointerleave', end);

    vp.addEventListener('click', function (e) {
      if (Math.abs(v) > 3) e.preventDefault();
    }, true);

    apply();
  }

  /* ---------------- 音乐 ---------------- */
  function viewMusic() {
    return '<section class="view"><div class="wrap">' +
      '<div class="page-head">' +
        '<span class="eyebrow"><i class="dot"></i>Music</span>' +
        '<h1>背景音乐</h1>' +
        '<p>写代码时循环的那些旋律。曲库来自网易云音乐，点一下播放才会开始；播放后底部会出现播放条，可暂停、切歌、调音量。</p>' +
      '</div>' +
      '<div class="music-layout">' +
        '<div class="now-card glass">' +
          '<div class="disc-wrap"><div class="disc" id="nowDisc"><div class="label" id="nowCover"><img src="' + qqCover(TRACKS[0]) + '" alt="" referrerpolicy="no-referrer" /></div></div></div>' +
          '<h3 id="nowTitle">' + esc(TRACKS[0].title) + '</h3>' +
          '<p class="artist" id="nowArtist"><span class="qq-badge">网易云音乐</span> ' + esc(TRACKS[0].artist) + '</p>' +
          '<div class="now-progress" id="nowProgress"><i id="nowFill"></i></div>' +
          '<div class="now-time"><span id="nowCur">0:00</span><span id="nowDur">' + fmtDur(TRACKS[0].dur) + '</span></div>' +
          '<div class="now-controls">' +
            '<button id="nowPrev" aria-label="上一首"><svg viewBox="0 0 24 24"><path d="M6 5v14M20 5l-11 7 11 7z"/></svg></button>' +
            '<button class="main" id="nowPlay" aria-label="播放"><svg viewBox="0 0 24 24"><path d="M7.5 4.8l12 7.2-12 7.2z"/></svg></button>' +
            '<button id="nowNext" aria-label="下一首"><svg viewBox="0 0 24 24"><path d="M18 5v14M4 5l11 7-11 7z"/></svg></button>' +
          '</div>' +
          '<p class="music-source-note">♪ 网易云音乐 · 点一下播放 · 后台可管理歌单</p>' +
        '</div>' +
        '<div class="playlist glass">' +
          '<div class="playlist-head"><h3>播放列表</h3><span>' + TRACKS.length + ' 首 · 网易云音乐</span></div>' +
          TRACKS.map(function (t, i) {
            return '<div class="track" data-track="' + i + '">' +
              '<span class="no">' + pad(i + 1) + '</span>' +
              '<div class="t-cover"><img src="' + qqCover(t) + '" alt="" loading="lazy" referrerpolicy="no-referrer" /></div>' +
              '<div class="t-meta"><b>' + esc(t.title) + '</b><span>' + esc(t.artist) + '</span></div>' +
              '<a class="t-qq" href="' + esc(t.view || 'https://music.163.com/') + '" target="_blank" rel="noopener" title="在网易云音乐中打开">↗</a>' +
              '<span class="t-dur">' + fmtDur(t.dur) + '</span></div>';
          }).join('') +
        '</div>' +
      '</div>' +
    '</div></section>';
  }

  function fmtDur(s) {
    s = Math.max(0, Math.round(s));
    return Math.floor(s / 60) + ':' + pad(s % 60);
  }

  function bindMusic() {
    $$('#app .track').forEach(function (row) {
      row.addEventListener('click', function () {
        const i = +row.dataset.track;
        KR.Player.playIndex(i);
      });
    });
    const p = KR.Player;
    const map = {
      nowPlay: function () { p.toggle(); },
      nowPrev: function () { p.prev(); },
      nowNext: function () { p.next(); }
    };
    Object.keys(map).forEach(function (id) {
      const el = document.getElementById(id);
      if (el) el.addEventListener('click', map[id]);
    });
    const bar = $('#nowProgress');
    if (bar) bar.addEventListener('click', function (e) {
      const r = bar.getBoundingClientRect();
      p.seek((e.clientX - r.left) / r.width);
    });
    p.syncUI();
  }

  /* ---------------- 关于 ---------------- */
  function viewAbout() {
    const skills = [
      { name: 'CSS / 设计系统', v: 93 },
      { name: 'TypeScript / React', v: 86 },
      { name: 'Python / FastAPI', v: 88 },
      { name: 'PostgreSQL', v: 78 },
      { name: '摄影 / 后期', v: 72 }
    ];
    return '<section class="view"><div class="wrap">' +
      '<div class="about-hero glass">' +
        '<div class="about-av"><img src="' + esc(SITE.avatar) + '" alt="' + esc(SITE.author) + '" /></div>' +
        '<div>' +
          '<h1>' + esc(SITE.author) + '</h1>' +
          '<div class="role">前端 / 全栈 · ' + esc(SITE.location) + '</div>' +
          '<p>' + esc(SITE.bio) + '<br />现在在做一套自己的博客系统，前端 Next.js，后端 FastAPI，管理后台用 Vue。' +
          '喜欢毛玻璃、慢跑、以及所有需要耐心的东西。</p>' +
          '<div class="hero-cta" style="margin-top:22px">' +
            '<a class="btn btn-primary" href="mailto:' + esc(SITE.email) + '">写封邮件</a>' +
            '<a class="btn btn-ghost" href="mailto:2794183391@qq.com">' + I.mail + ' 联系我</a>' +
          '</div>' +
        '</div>' +
      '</div>' +
      '<div class="about-cols">' +
        '<div class="about-block glass">' +
          '<h3>' + I.spark + '技能与偏爱</h3>' +
          skills.map(function (s) {
            return '<div class="skill-row"><div class="sl"><span>' + esc(s.name) + '</span><b>' + s.v + '%</b></div>' +
              '<div class="skill-bar"><i data-w="' + s.v + '"></i></div></div>';
          }).join('') +
        '</div>' +
        '<div class="about-block glass">' +
          '<h3>' + I.clock + '这些年</h3>' +
          '<ul class="timeline-mini">' +
            '<li><b>现在 · 山东女子学院</b><span>本科在读</span><p>专升本来到这里，继续把前端和界面打磨得更扎实。</p></li>' +
            '<li><b>2023 · 济宁学院</b><span>专科入学</span><p>从这一步开始，正式走进计算机的世界。</p></li>' +
            '<li><b>后来 · 专升本</b><span>新的起点</span><p>一路走到山东女子学院，带着之前积攒的所有热情。</p></li>' +
            '<li><b>此刻 · Wenliang\'s Atelier</b><span>自己的博客</span><p>把喜欢的玻璃质感、音乐和记录，都放进这一个站点里。</p></li>' +
          '</ul>' +
        '</div>' +
      '</div>' +
      '<div class="about-block glass" style="margin-top:22px">' +
        '<h3>' + I.chat + '这个站点</h3>' +
        '<div class="prose" style="font-size:14.5px">' +
          '<p>前台用 <strong>Next.js 16 + React 19</strong> 写，后端是 <strong>FastAPI + PostgreSQL</strong>，' +
          '管理面板基于 <strong>Vue 3 + Element Plus</strong>。毛玻璃、暗色模式、说说、照片墙、时光河流、音乐播放器，全部自己实现。</p>' +
          '<p>你现在看到的这一版是纯 HTML / CSS / JavaScript 的复刻演示，没有构建步骤，数据存在浏览器本地。' +
          '所有交互——评论、点赞、发布说说、后台增删文章——都是真的能用的。</p>' +
        '</div>' +
      '</div>' +
    '</div></section>';
  }

  function bindAbout() {
    requestAnimationFrame(function () {
      $$('.skill-bar i').forEach(function (el, i) {
        setTimeout(function () { el.style.width = el.dataset.w + '%'; }, 80 * i);
      });
    });
  }

  /* ---------------- 留言板 ---------------- */
  function gbItem(m) {
    const liked = Store.liked('g-' + m.id);
    return '<article class="gb-card glass" data-gid="' + esc(m.id) + '">' +
      '<div class="gb-av" style="background:' + avatarGrad(m.name) + '">' + esc(m.name.slice(0, 1)) + '</div>' +
      '<div class="gb-body">' +
        '<div class="gb-top"><b>' + esc(m.name) + '</b>' +
          (m.author ? '<span class="badge">博主</span>' : '') +
          '<time>' + esc(timeAgo(m.date)) + '</time></div>' +
        '<p class="gb-text">' + MD.inline(m.text) + '</p>' +
        '<div class="gb-tools"><button class="gb-like ' + (liked ? 'on' : '') + '" data-glike="' + esc(m.id) + '">' +
          I.heart + ' <span>' + ((m.likes || 0) + (liked ? 1 : 0)) + '</span></button></div>' +
      '</div>' +
    '</article>';
  }

  function viewGuestbook() {
    const list = Store.messages().slice().reverse();
    return '<section class="view"><div class="wrap">' +
      '<div class="page-head">' +
        '<span class="eyebrow"><i class="dot"></i>Guestbook</span>' +
        '<h1>留言板</h1>' +
        '<p>路过的朋友留句话吧，不管闲聊、吐槽还是打招呼，我都会看。</p>' +
      '</div>' +
      '<div class="gb-layout">' +
        '<form class="gb-form glass" id="gbForm">' +
          '<h3>' + I.chat + '写下你的留言</h3>' +
          '<div class="gb-fields">' +
            '<input name="name" placeholder="你的名字 *" maxlength="24" required />' +
            '<input name="mail" type="email" placeholder="邮箱（选填，不会公开）" />' +
          '</div>' +
          '<textarea name="text" placeholder="想说点什么… *" maxlength="500" rows="4" required></textarea>' +
          '<div class="gb-form-foot"><small id="gbCount">0 / 500</small>' +
            '<button class="btn btn-primary btn-sm" type="submit">贴上留言 ' + I.arrow + '</button></div>' +
        '</form>' +
        '<div class="gb-stats glass">' +
          '<div><b>' + Store.messages().length + '</b><span>条留言</span></div>' +
          '<p>这里没有审核，也没有门槛。<br />说点什么，让这块地方热闹一点。</p>' +
        '</div>' +
      '</div>' +
      '<div class="gb-list" id="gbList">' +
        (list.length ? list.map(gbItem).join('') : '<div class="gb-empty glass">还没有留言，来当第一个吧。</div>') +
      '</div>' +
    '</div></section>';
  }

  function bindGuestbook() {
    const form = $('#gbForm');
    const listHost = $('#gbList');
    const ta = form && form.querySelector('textarea');
    const counter = $('#gbCount');
    if (ta && counter) {
      const upd = function () { counter.textContent = ta.value.length + ' / 500'; };
      ta.addEventListener('input', upd); upd();
    }
    if (form) form.addEventListener('submit', function (e) {
      e.preventDefault();
      const fd = new FormData(form);
      const name = (fd.get('name') || '').toString().trim();
      const text = (fd.get('text') || '').toString().trim();
      if (!name || !text) { KR.toast('名字和内容都要填哦'); return; }
      const list = Store.messages();
      const stamp = new Date();
      const pad2 = function (n) { return n < 10 ? '0' + n : '' + n; };
      const date = stamp.getFullYear() + '-' + pad2(stamp.getMonth() + 1) + '-' + pad2(stamp.getDate()) +
        ' ' + pad2(stamp.getHours()) + ':' + pad2(stamp.getMinutes());
      list.push({ id: 'g' + Date.now(), name: name, mail: (fd.get('mail') || '').toString().trim(), text: text, date: date, likes: 0 });
      Store.saveMessages(list);
      form.reset(); if (counter) counter.textContent = '0 / 500';
      KR.toast('留言已贴上，谢谢！');
      render();
    });
    if (listHost) listHost.addEventListener('click', function (e) {
      const likeBtn = e.target.closest('[data-glike]');
      if (likeBtn) {
        const id = likeBtn.dataset.glike;
        Store.toggleLike('g-' + id);
        render();
      }
    });
  }

  /* ---------------- 默认评论 ---------------- */
  const DEFAULT_COMMENTS = {
    'glassmorphism-in-production': [
      {
        id: 'c1', name: '林深', text: '双背景做渐变描边这招第一次见，之前一直用 border-image，兼容性很差。学到了。',
        date: '2026-11-11 09:20', likes: 18, children: [
          { id: 'c1-1', name: '王文亮', text: 'border-image 在圆角上会失效，双背景是目前最稳的写法。', date: '2026-11-11 10:02', likes: 6, author: true, children: [] }
        ]
      },
      {
        id: 'c2', name: 'Aki', text: '请问暗色模式下的 blur 值有推荐范围吗？我的卡片在深色背景上总是发灰。',
        date: '2026-11-12 21:44', likes: 7, children: [
          { id: 'c2-1', name: '王文亮', text: '30px 以上，同时把 saturate 压到 120% 左右，玻璃的不透明度提到 0.55。发灰通常是因为背景太亮。', date: '2026-11-12 22:10', likes: 9, author: true, children: [] }
        ]
      },
      {
        id: 'c3', name: '一只产品经理', text: '看完立刻去把项目的卡片改了，设计师说「终于不像 PPT 了」。',
        date: '2026-11-13 15:02', likes: 12, children: []
      }
    ],
    'nextjs-fastapi-fullstack': [
      {
        id: 'c4', name: 'Kevin', text: 'SSR 里读 localStorage 报错那段太真实了，我上周刚踩。',
        date: '2026-10-29 11:20', likes: 5, children: []
      }
    ]
  };

  /* ---------------- 路由 ---------------- */
  const app = document.getElementById('app');
  /* 首页 HTML 直接写在 index.html 的 <main id="app"> 里（静态语义标签），
     进入其他页面后返回首页时恢复这份原始结构 */
  const HOME_HTML = app.innerHTML;
  let cleanup = [];

  function currentSeg() {
    const raw = (location.hash || '#/').replace(/^#/, '');
    return raw.split('?')[0].split('/').filter(Boolean);
  }

  function navKey(seg) {
    const k = seg[0] || 'home';
    if (k === 'post') return 'works';
    if (k === 'music') return 'music';
    if (k === 'admin') return 'admin';
    return 'home';
  }

  /* 后台保存的站点设置写到 localStorage，每次渲染（含刷新）同步到前台 */
  function applySiteSettings() {
    const s = Store.settings();
    const map = { siteName: s.siteName, author: s.author, bio: s.bio };
    $$('[data-set]').forEach(function (el) {
      const v = map[el.dataset.set];
      if (v) el.textContent = v;
    });
    document.title = s.siteName + ' · 王文亮的个人博客';
  }

  function view404() {
    return '<section class="view"><div class="wrap"><div class="glass" style="padding:72px 28px;text-align:center">' +
      '<div class="eyebrow"><i class="dot"></i>404 · Not Found</div>' +
      '<h1 style="font-size:clamp(48px,8vw,88px);line-height:1.1;margin:16px 0 10px">404</h1>' +
      '<p style="color:var(--ink-3);margin:0 0 28px">这条路径没有对应的页面，它可能已经下线或地址有误。</p>' +
      '<a class="btn btn-primary" href="#/" data-link>回到首页</a></div></div></section>';
  }

  function render() {
    cleanup.forEach(function (fn) { try { fn(); } catch (e) {} });
    cleanup = [];
    const seg = currentSeg();
    const key = seg[0] || 'home';
    let html = '';
    let after = null;
    let is404 = false;

    switch (key) {
      case 'home': html = HOME_HTML; after = bindHomeStatic; break;
      case 'post': html = viewPost(seg[1]); after = function () { bindPost(seg[1]); }; break;
      case 'music': html = viewMusic(); after = bindMusic; break;
      case 'admin':
        html = window.renderAdmin ? window.renderAdmin() : '<div class="wrap"><div class="glass" style="padding:40px">管理后台加载中…</div></div>';
        after = window.bindAdmin || null;
        break;
      case '404':
      default:
        html = view404();
        is404 = true;
    }

    /* 离开后台即自动锁定：返回前台后再次进入需要重新登录 */
    if (key !== 'admin') { try { sessionStorage.removeItem('kr_admin_authed'); } catch (e) {} }

    app.innerHTML = html;
    applySiteSettings();
    if (is404) document.title = '404 · ' + document.title;
    app.classList.remove('view');
    void app.offsetWidth;
    document.body.dataset.view = is404 ? '404' : key;
    window.scrollTo(0, 0);

    /* 导航高亮 */
    const nk = navKey(seg);
    $$('.nav-links > a').forEach(function (a) {
      a.classList.toggle('active', a.dataset.nav === nk);
    });
    if (KR.syncNav) KR.syncNav();

    animateMoments();
    if (after) after();
    if (KR.updateProgress) KR.updateProgress();
    if (KR.reveal) KR.reveal();
    if (KR.onRendered) KR.onRendered(key);
  }

  window.KR = {
    Store: Store,
    SITE: SITE,
    fmtNum: fmtNum,
    timeAgo: timeAgo,
    fmtDur: fmtDur,
    art: art,
    coverStyle: coverStyle,
    photo: photo,
    photoFallback: photoFallback,
    avatarGrad: avatarGrad,
    postCard: postCard,
    render: render,
    start: function () {
      window.addEventListener('hashchange', render);
      render();
    }
  };
})();
