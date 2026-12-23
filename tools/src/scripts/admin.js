/* =========================================================
   Kirameku — 管理后台（Vue-Pure-Admin 风格）
   登录 / 看板 / 文章 / 说说 / 相册 / 站点设置
   ========================================================= */
(function () {
  'use strict';

  const $ = function (s, r) { return (r || document).querySelector(s); };
  const $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  const esc = MD.esc;
  const AUTH = 'kr_admin_authed';

  let activeTab = 'dash';

  function authed() { return sessionStorage.getItem(AUTH) === '1'; }

  function readJSON(k, d) { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch (e) { return d; } }
  function writeJSON(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch (e) { return false; } }

  /* ---------------- 登录 ---------------- */
  /* 登录页两侧角色：直接使用官方立绘（圆形裁切），不再手绘 SVG */
  function peekerSVG(tone) {
    var src = tone === 'mei' ? './images/sheep_mei.webp' : './images/sheep_xi.webp';
    return '<img class="peeker-img" src="' + src + '" alt="" draggable="false" />';
  }

  function loginView() {
    return '<section class="view"><div class="wrap">' +
      '<div class="admin-login-wrap">' +
        '<div class="admin-login glass">' +
          '<div class="brand-mark admin-avatar"><img src="./images/avatar.webp" alt="王文亮" /></div>' +
          '<h2>登录管理后台</h2>' +
          '<p>Wenliang\'s Atelier · 管理后台</p>' +
          '<form id="loginForm">' +
            '<div class="field"><label>账号</label><input name="user" placeholder="请输入账号" autocomplete="username" /></div>' +
            '<div class="field field-pass"><label>密码</label>' +
              '<div class="pass-wrap" id="passWrap">' +
                '<span class="peeker peeker-l" aria-hidden="true">' + peekerSVG('xi') + '</span>' +
                '<input name="pass" type="password" autocomplete="current-password" />' +
                '<span class="peeker peeker-r" aria-hidden="true">' + peekerSVG('mei') + '</span>' +
                '<span class="pk-bubble">嘘——喜羊羊和美羊羊在偷看哦</span>' +
              '</div>' +
            '</div>' +
            '<button class="btn btn-primary" type="submit" style="width:100%;margin-top:8px">进入后台</button>' +
            '<p class="login-hint">演示账号 <code>qaz123</code> · 密码 <code>123456</code></p>' +
            '<p class="login-err" id="loginErr" role="alert"></p>' +
          '</form>' +
        '</div>' +
      '</div>' +
    '</div></section>';
  }

  /* ---------------- 图表 ---------------- */
  function lineChart(views, visitors) {
    const W = 620, H = 180, P = 10;
    const max = Math.max.apply(null, views) * 1.12;
    const stepX = (W - P * 2) / (views.length - 1);
    function pt(v, i) { return [P + i * stepX, H - P - (v / max) * (H - P * 2)]; }
    function path(arr) {
      return arr.map(function (v, i) {
        const p = pt(v, i);
        return (i ? 'L' : 'M') + p[0].toFixed(1) + ' ' + p[1].toFixed(1);
      }).join(' ');
    }
    const d1 = path(views), d2 = path(visitors);
    const area = d1 + ' L ' + (W - P) + ' ' + (H - P) + ' L ' + P + ' ' + (H - P) + ' Z';
    const last = pt(views[views.length - 1], views.length - 1);
    const grid = [0.15, 0.4, 0.65, 0.9].map(function (r) {
      const y = H - P - r * (H - P * 2);
      return '<line x1="' + P + '" y1="' + y + '" x2="' + (W - P) + '" y2="' + y + '" stroke="currentColor" stroke-opacity=".07" stroke-dasharray="3 5"/>';
    }).join('');
    return '<svg viewBox="0 0 ' + W + ' ' + H + '" preserveAspectRatio="none">' +
      '<defs>' +
        '<linearGradient id="areaGrad" x1="0" y1="0" x2="0" y2="1">' +
          '<stop offset="0" stop-color="#7b6cf6" stop-opacity=".34"/>' +
          '<stop offset="1" stop-color="#7b6cf6" stop-opacity="0"/>' +
        '</linearGradient>' +
      '</defs>' + grid +
      '<path d="' + area + '" fill="url(#areaGrad)"/>' +
      '<path d="' + d2 + '" fill="none" stroke="#4ec5f1" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" stroke-dasharray="5 4" opacity=".85"/>' +
      '<path d="' + d1 + '" fill="none" stroke="#7b6cf6" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>' +
      '<circle cx="' + last[0] + '" cy="' + last[1] + '" r="4.5" fill="#fff" stroke="#7b6cf6" stroke-width="2.5"/>' +
    '</svg>';
  }

  function stateCard(icon, label, value, delta, down) {
    return '<div class="stat-card glass">' +
      (delta ? '<span class="delta' + (down ? ' down' : '') + '">' + delta + '</span>' : '') +
      '<div class="si">' + icon + '</div><b>' + value + '</b><span>' + label + '</span></div>';
  }

  const ICO = {
    dash: '<svg viewBox="0 0 24 24"><rect x="3" y="3" width="7.5" height="7.5" rx="2"/><rect x="13.5" y="3" width="7.5" height="7.5" rx="2"/><rect x="3" y="13.5" width="7.5" height="7.5" rx="2"/><rect x="13.5" y="13.5" width="7.5" height="7.5" rx="2"/></svg>',
    post: '<svg viewBox="0 0 24 24"><path d="M5 4.5h14v15H5z"/><path d="M8.5 9h7M8.5 12.5h7M8.5 16h4"/></svg>',
    moment: '<svg viewBox="0 0 24 24"><path d="M20 12.5a7 7 0 01-7 7H8l-4 3v-4.2A7 7 0 0111 4.5h2a7 7 0 017 7z"/></svg>',
    album: '<svg viewBox="0 0 24 24"><rect x="3" y="5" width="18" height="14" rx="3"/><circle cx="8.5" cy="10" r="1.4"/><path d="M4 17l5-5 4 4 3-2.5 4 3.5"/></svg>',
    set: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="3.2"/><path d="M12 3v2.4M12 18.6V21M3 12h2.4M18.6 12H21M5.6 5.6l1.7 1.7M16.7 16.7l1.7 1.7M18.4 5.6l-1.7 1.7M7.3 16.7l-1.7 1.7"/></svg>',
    eye: '<svg viewBox="0 0 24 24"><path d="M2.5 12S6 5.8 12 5.8 21.5 12 21.5 12 18 18.2 12 18.2 2.5 12 2.5 12z"/><circle cx="12" cy="12" r="2.8"/></svg>',
    edit: '<svg viewBox="0 0 24 24"><path d="M15.5 4.5l4 4L8 20H4v-4z"/></svg>',
    trash: '<svg viewBox="0 0 24 24"><path d="M4.5 6.5h15M9.5 6.5V4h5v2.5M6.5 6.5l.8 13h9.4l.8-13"/></svg>',
    plus: '<svg viewBox="0 0 24 24"><path d="M12 5v14M5 12h14"/></svg>',
    logout: '<svg viewBox="0 0 24 24"><path d="M14 5H6v14h8M17 8.5l3.5 3.5-3.5 3.5M10.5 12h10"/></svg>',
    ext: '<svg viewBox="0 0 24 24"><path d="M14 4h6v6M20 4l-8 8M18 14v5a1 1 0 01-1 1H5a1 1 0 01-1-1V7a1 1 0 011-1h5"/></svg>',
    music: '<svg viewBox="0 0 24 24"><path d="M9 18V6l10-2v12"/><circle cx="6.5" cy="18" r="2.6"/><circle cx="16.5" cy="16" r="2.6"/></svg>',
    up: '<svg viewBox="0 0 24 24"><path d="M12 19V5M6 11l6-6 6 6"/></svg>',
    down: '<svg viewBox="0 0 24 24"><path d="M12 5v14M6 13l6 6 6-6"/></svg>'
  };

  /* ---------------- 后台框架 ---------------- */
  function shell(tab) {
    const posts = KR.Store.posts();
    const moments = KR.Store.moments();
    const titles = {
      dash: ['概览', '今天也有人在读你写的东西'],
      posts: ['文章管理', '共 ' + posts.length + ' 篇文章'],
      music: ['背景音乐管理', '共 ' + TRACKS.length + ' 首 · 可增删、上下移动'],
      settings: ['站点设置', '改完记得保存']
    };
    const t = titles[tab] || titles.dash;

    const nav = [
      ['dash', ICO.dash, '数据概览'],
      ['posts', ICO.post, '文章管理'],
      ['music', ICO.music, '背景音乐'],
      ['settings', ICO.set, '站点设置']
    ].map(function (n) {
      return '<a href="#/admin/' + n[0] + '" class="' + (tab === n[0] ? 'on' : '') + '">' + n[1] + n[2] + '</a>';
    }).join('');

    return '<section class="view"><div class="wrap">' +
      '<div class="admin-shell">' +
        '<aside class="admin-side glass">' +
          '<div class="admin-user"><div class="av"><img src="./images/avatar.webp" alt="" /></div><div><b>王文亮</b><span>超级管理员</span></div></div>' +
          '<nav class="admin-nav">' + nav +
            '<a href="#/" class="logout">' + ICO.ext + '查看前台</a>' +
            '<a href="#/" id="logoutBtn" class="logout">' + ICO.logout + '退出登录</a>' +
          '</nav>' +
        '</aside>' +
        '<div class="admin-main">' +
          '<div class="admin-top">' +
            '<div><h1>' + t[0] + '</h1><p>' + t[1] + '</p></div>' +
            (tab === 'posts' ? '<button class="btn btn-primary btn-sm" id="newPost">' + ICO.plus + '写文章</button>' : '') +
          '</div>' +
          '<div id="adminBody">' + tabBody(tab) + '</div>' +
        '</div>' +
      '</div>' +
    '</div></section>';
  }

  function tabBody(tab) {
    if (tab === 'posts') return postsTable();
    if (tab === 'music') return musicPanel();
    if (tab === 'settings') return settingsPanel();
    return dashboard();
  }

  /* ---------------- 背景音乐管理（增删 / 上下移动） ---------------- */
  function musicPanel() {
    const rows = TRACKS.map(function (t, i) {
      return '<tr>' +
        '<td>' + (i + 1) + '</td>' +
        '<td class="t-title">' + esc(t.title) + '</td>' +
        '<td>' + esc(t.artist) + '</td>' +
        '<td style="white-space:nowrap">' + esc(t.id || '—') + '</td>' +
        '<td><div class="row-actions" style="justify-content:flex-end">' +
          '<button data-track-up="' + i + '" title="上移"' + (i === 0 ? ' disabled' : '') + '>' + ICO.up + '</button>' +
          '<button data-track-down="' + i + '" title="下移"' + (i === TRACKS.length - 1 ? ' disabled' : '') + '>' + ICO.down + '</button>' +
          '<button class="del" data-track-del="' + i + '" title="删除">' + ICO.trash + '</button>' +
        '</div></td></tr>';
    }).join('');
    return '<div class="table-card glass">' +
      '<div class="table-head"><h3>背景音乐列表</h3><span style="font-size:11.5px;color:var(--ink-4)">前台首页与「背景音乐」页同步生效</span></div>' +
      '<div style="overflow-x:auto"><table class="adm"><thead><tr><th>#</th><th>歌曲</th><th>歌手</th><th>网易云 ID</th><th style="text-align:right">操作</th></tr></thead><tbody>' +
        rows + '</tbody></table></div>' +
    '</div>' +
    '<div class="chart-card glass" style="margin-top:18px">' +
      '<h3>添加歌曲</h3><p class="cs">填写网易云音乐里的歌曲 ID（例如 287398），自动生成播放地址与封面</p>' +
      '<form id="trackForm" style="margin-top:14px">' +
        '<div class="form-grid">' +
          '<div class="form-row"><label>歌曲名称</label><input name="title" placeholder="如：我不难过" required /></div>' +
          '<div class="form-row"><label>歌手</label><input name="artist" placeholder="如：孙燕姿" /></div>' +
        '</div>' +
        '<div class="form-row"><label>网易云歌曲 ID</label><input name="nid" placeholder="如：287398" required /></div>' +
        '<div class="form-actions" style="border:0;padding-top:6px"><button class="btn btn-primary btn-sm" type="submit">添加到歌单</button></div>' +
      '</form>' +
    '</div>';
  }

  function saveTracks() {
    writeJSON('kr_tracks_v2', TRACKS);
    if (KR.refreshTracks) KR.refreshTracks();
  }

  function dashboard() {
    const posts = KR.Store.posts();
    const moments = KR.Store.moments();
    let comments = 0;
    posts.forEach(function (p) {
      const cs = KR.Store.comments(p.slug);
      comments += cs.reduce(function (n, c) { return n + 1 + (c.children || []).length; }, 0);
    });
    const views = ANALYTICS.views.reduce(function (a, b) { return a + b; }, 0);
    const todayViews = ANALYTICS.views[ANALYTICS.views.length - 1];
    const maxCat = Math.max.apply(null, ANALYTICS.categories.map(function (c) { return c.value; }));

    const recent = posts.slice().sort(function (a, b) { return a.date < b.date ? 1 : -1; }).slice(0, 4);
    return '' +
      '<div class="stat-grid">' +
        stateCard(ICO.post, '文章总数', posts.length, '+2') +
        stateCard(ICO.moment, '说说总数', moments.length, '+5') +
        stateCard(ICO.eye, '累计浏览', KR.fmtNum(views), '+12%') +
        stateCard(ICO.moment, '评论总数', comments, '+8') +
      '</div>' +
      '<div class="chart-row">' +
        '<div class="chart-card glass">' +
          '<h3>最近 30 天访问</h3><p class="cs">今日浏览 ' + todayViews + ' · 独立访客 ' + ANALYTICS.visitors[ANALYTICS.visitors.length - 1] + '</p>' +
          lineChart(ANALYTICS.views, ANALYTICS.visitors) +
          '<div class="chart-legend"><span><i style="background:#7b6cf6"></i>浏览量</span><span><i style="background:#4ec5f1"></i>访客数</span></div>' +
        '</div>' +
        '<div class="chart-card glass">' +
          '<h3>内容分类</h3><p class="cs">按文章数量占比</p>' +
          '<div class="cat-list">' +
            ANALYTICS.categories.map(function (c) {
              return '<div class="cat-row"><span>' + esc(c.name) + '</span>' +
                '<div class="cat-bar"><i style="width:' + (c.value / maxCat * 100) + '%"></i></div>' +
                '<b>' + c.value + '%</b></div>';
            }).join('') +
          '</div>' +
        '</div>' +
      '</div>' +
      '<div class="table-card glass">' +
        '<div class="table-head"><h3>最近发布</h3><a class="btn btn-ghost btn-sm" href="#/admin/posts">全部文章</a></div>' +
        '<div style="overflow-x:auto"><table class="adm"><thead><tr><th>标题</th><th>分类</th><th>日期</th><th>浏览</th><th></th></tr></thead><tbody>' +
          recent.map(function (p) {
            return '<tr><td class="t-title">' + esc(p.title) + '</td><td><span class="pill b">' + esc(p.category) + '</span></td>' +
              '<td>' + esc(p.date) + '</td><td>' + KR.fmtNum(p.views || 0) + '</td>' +
              '<td><div class="row-actions"><a href="#/post/' + esc(p.slug) + '"><button title="查看">' + ICO.eye + '</button></a></div></td></tr>';
          }).join('') +
        '</tbody></table></div>' +
      '</div>';
  }

  function postsTable() {
    const posts = KR.Store.posts().slice().sort(function (a, b) { return a.date < b.date ? 1 : -1; });
    return '<div class="table-card glass">' +
      '<div class="table-head"><h3>全部文章</h3><span style="font-size:11.5px;color:var(--ink-4)">修改后立即同步到前台</span></div>' +
      '<div style="overflow-x:auto"><table class="adm"><thead><tr><th>标题</th><th>分类</th><th>发布日期</th><th>状态</th><th style="text-align:right">操作</th></tr></thead><tbody>' +
        posts.map(function (p) {
          return '<tr><td class="t-title">' + esc(p.title) + '</td>' +
            '<td><span class="pill b">' + esc(p.category) + '</span></td>' +
            '<td>' + esc(p.date) + '</td>' +
            '<td><span class="pill g">已发布</span></td>' +
            '<td><div class="row-actions">' +
              '<button data-edit-post="' + esc(p.slug) + '" title="编辑">' + ICO.edit + '</button>' +
              '<button class="del" data-del-post="' + esc(p.slug) + '" title="删除">' + ICO.trash + '</button>' +
            '</div></td></tr>';
        }).join('') +
      '</tbody></table></div></div>';
  }

  function momentsTable() {
    const moments = KR.Store.moments();
    return '<div class="table-card glass">' +
      '<div class="table-head"><h3>全部说说</h3><span style="font-size:11.5px;color:var(--ink-4)">' + moments.length + ' 条</span></div>' +
      '<div style="overflow-x:auto"><table class="adm"><thead><tr><th>内容</th><th>时间</th><th>点赞</th><th style="text-align:right">操作</th></tr></thead><tbody>' +
        moments.map(function (m) {
          return '<tr><td class="moment-admin-text">' + esc(m.text.replace(/\n/g, ' ')) + '</td>' +
            '<td style="white-space:nowrap">' + esc(m.date) + '</td>' +
            '<td>' + (m.likes || 0) + '</td>' +
            '<td><div class="row-actions"><button class="del" data-del-moment="' + esc(m.id) + '" title="删除">' + ICO.trash + '</button></div></td></tr>';
        }).join('') +
      '</tbody></table></div></div>';
  }

  function albumsPanel() {
    return '<div class="album-grid" style="grid-template-columns:repeat(3,1fr)">' +
      ALBUMS.map(function (a) {
        return '<div class="card" style="cursor:default">' +
          '<div class="album-stage" style="height:150px;background:' + KR.coverStyle(a.cover, a.id, 500, 300) + ';background-size:cover;border-radius:16px 16px 0 0">' +
            '<div class="album-stage" style="height:150px;display:grid;place-items:center;color:#fff;font-size:34px;font-weight:900;opacity:.9">' + a.photos.length + '</div>' +
          '</div>' +
          '<div class="album-info"><div><h3>' + esc(a.name) + '</h3><p>' + esc(a.desc) + '</p></div>' +
          '<a class="chip accent" href="#/album/' + esc(a.id) + '">查看</a></div>' +
        '</div>';
      }).join('') +
    '</div>' +
    '<p style="font-size:12px;color:var(--ink-4);margin-top:16px">相册为演示数据，图片来自 picsum.photos；真实项目里通过 OSS 直传管理。</p>';
  }

  function settingsPanel() {
    const s = KR.Store.settings();
    return '<div class="set-grid">' +
      '<div class="chart-card glass">' +
        '<h3>基本信息</h3><p class="cs">会同步到首页与关于页</p>' +
        '<div class="form-row"><label>站点名称</label><input id="setName" value="' + esc(s.siteName) + '" /></div>' +
        '<div class="form-row"><label>博主昵称</label><input id="setAuthor" value="' + esc(s.author) + '" /></div>' +
        '<div class="form-row"><label>个人简介</label><textarea id="setBio" style="min-height:96px;font-family:inherit;font-size:13px;line-height:1.7">' + esc(s.bio) + '</textarea></div>' +
        '<div class="form-actions" style="border:0;padding-top:6px"><button class="btn btn-primary btn-sm" id="saveSettings">保存设置</button></div>' +
      '</div>' +
      '<div class="chart-card glass">' +
        '<h3>背景音乐</h3><p class="cs">网易云音乐外链音源 · 点一下才播放</p>' +
        '<div style="display:flex;flex-direction:column;gap:11px;margin-top:16px">' +
          '<div style="display:flex;justify-content:space-between;font-size:12.5px;color:var(--ink-2)"><span>音源</span><b>网易云音乐</b></div>' +
          '<div style="display:flex;justify-content:space-between;font-size:12.5px;color:var(--ink-2)"><span>播放方式</span><b style="color:#31c27c">点击播放 · 底部播放条</b></div>' +
          '<div style="display:flex;justify-content:space-between;font-size:12.5px;color:var(--ink-2)"><span>曲库</span><b>' + TRACKS.length + ' 首</b></div>' +
        '</div>' +
        '<p class="cs" style="margin-top:14px;line-height:1.65">在「背景音乐」里可以增删歌曲、上下移动顺序；播放走公开解析接口跳转网易云外链音源，若某首歌失效请换一个版本或 ID。</p>' +
      '</div>' +
      '<div class="chart-card glass set-full">' +
        '<h3>数据与存储</h3><p class="cs">当前版本无后端，数据保存在浏览器 localStorage</p>' +
        '<div style="display:flex;flex-direction:column;gap:10px;margin-top:14px">' +
          '<div style="display:flex;justify-content:space-between;font-size:12.5px;color:var(--ink-2)"><span>文章覆盖数据</span><b>' + (localStorage.getItem('kr_posts') ? '已修改' : '默认') + '</b></div>' +
          '<div style="display:flex;justify-content:space-between;font-size:12.5px;color:var(--ink-2)"><span>说说覆盖数据</span><b>' + (localStorage.getItem('kr_moments') ? '已修改' : '默认') + '</b></div>' +
          '<div style="display:flex;justify-content:space-between;font-size:12.5px;color:var(--ink-2)"><span>评论</span><b>' + (localStorage.getItem('kr_comments') ? '本地保存' : '默认示例') + '</b></div>' +
        '</div>' +
        '<div class="form-actions" style="border:0;padding-top:18px"><button class="btn btn-ghost btn-sm" id="resetAll">重置全部数据</button></div>' +
        '<p style="font-size:11.5px;color:var(--ink-4);margin:10px 0 0;line-height:1.7">重置会清空本地修改，恢复到初始内容。</p>' +
      '</div>' +
    '</div>';
  }

  /* ---------------- 抽屉表单 ---------------- */
  function ensureSheet() {
    let el = $('#krSheet');
    if (el) return el;
    el = document.createElement('div');
    el.id = 'krSheet';
    el.className = 'sheet';
    el.innerHTML = '<div class="mask" data-sheet-close></div><div class="panel" id="sheetPanel"></div>';
    document.body.appendChild(el);
    el.addEventListener('click', function (e) {
      if (e.target.closest('[data-sheet-close]')) closeSheet();
    });
    return el;
  }
  function openSheet(html) {
    const el = ensureSheet();
    $('#sheetPanel').innerHTML = html;
    el.classList.add('open');
  }
  function closeSheet() {
    const el = $('#krSheet');
    if (el) el.classList.remove('open');
  }

  function openPostEditor(slug) {
    const posts = KR.Store.posts();
    const p = slug ? posts.filter(function (x) { return x.slug === slug; })[0] : null;
    const isNew = !p;
    const data = p || {
      title: '', category: '前端', tags: [], excerpt: '', date: new Date().toISOString().slice(0, 10),
      cover: 'violet', seed: String(Date.now()).slice(-4), views: 0, likes: 0, content: ''
    };
    const content = p ? KR.Store.content(p.slug) : '';
    openSheet(
      '<h3>' + (isNew ? '写一篇新文章' : '编辑文章') + '</h3>' +
      '<form id="postForm">' +
        '<div class="form-row"><label>标题</label><input name="title" value="' + esc(data.title) + '" required /></div>' +
        '<div class="form-grid">' +
          '<div class="form-row"><label>分类</label><input name="category" value="' + esc(data.category) + '" /></div>' +
          '<div class="form-row"><label>日期</label><input name="date" value="' + esc(data.date) + '" /></div>' +
        '</div>' +
        '<div class="form-row"><label>标签（逗号分隔）</label><input name="tags" value="' + esc((data.tags || []).join(',')) + '" /></div>' +
        '<div class="form-row"><label>摘要</label><textarea name="excerpt" style="min-height:64px;font-family:inherit;font-size:13px" required>' + esc(data.excerpt) + '</textarea></div>' +
        '<div class="form-row"><label>正文（Markdown）</label><textarea name="content" style="min-height:300px">' + esc(content) + '</textarea></div>' +
        '<div class="form-actions"><button type="button" class="btn btn-ghost btn-sm" data-sheet-close>取消</button>' +
        '<button class="btn btn-primary btn-sm" type="submit">保存</button></div>' +
      '</form>'
    );
    $('#postForm').addEventListener('submit', function (e) {
      e.preventDefault();
      const f = e.target;
      const title = f.title.value.trim();
      if (!title) return;
      const list = KR.Store.posts().slice();
      const body = f.content.value;
      if (isNew) {
        const s = 'p-' + Date.now().toString(36);
        list.unshift({
          slug: s, title: title, category: f.category.value.trim() || '随笔',
          tags: f.tags.value.split(/[,，]/).map(function (x) { return x.trim(); }).filter(Boolean),
          excerpt: f.excerpt.value.trim(), date: f.date.value || new Date().toISOString().slice(0, 10),
          views: 0, likes: 0, cover: ['violet', 'sky', 'mint', 'rose', 'sunset', 'night'][Math.floor(Math.random() * 6)],
          seed: String(Date.now()).slice(-5), featured: false, content: body
        });
      } else {
        const idx = list.findIndex(function (x) { return x.slug === slug; });
        if (idx >= 0) {
          list[idx] = Object.assign({}, list[idx], {
            title: title, category: f.category.value.trim() || list[idx].category,
            tags: f.tags.value.split(/[,，]/).map(function (x) { return x.trim(); }).filter(Boolean),
            excerpt: f.excerpt.value.trim(), date: f.date.value || list[idx].date, content: body
          });
        }
      }
      writeJSON('kr_posts', list);
      try { localStorage.setItem('kr_posts_ver', POSTS_VER); } catch (e) {}
      closeSheet();
      KR.toast(isNew ? '文章已发布' : '文章已更新');
      KR.render();
    });
  }

  function openMomentEditor() {
    openSheet(
      '<h3>发一条说说</h3>' +
      '<form id="momentForm">' +
        '<div class="form-row"><label>内容</label><textarea name="text" style="min-height:160px;font-family:inherit;font-size:14px;line-height:1.8" placeholder="此刻在想什么？" required></textarea></div>' +
        '<div class="form-actions"><button type="button" class="btn btn-ghost btn-sm" data-sheet-close>取消</button>' +
        '<button class="btn btn-primary btn-sm" type="submit">发布</button></div>' +
      '</form>'
    );
    $('#momentForm').addEventListener('submit', function (e) {
      e.preventDefault();
      const text = e.target.text.value.trim();
      if (!text) return;
      const list = KR.Store.moments().slice();
      const now = new Date();
      const stamp = now.getFullYear() + '-' + String(now.getMonth() + 1).padStart(2, '0') + '-' +
        String(now.getDate()).padStart(2, '0') + ' ' + String(now.getHours()).padStart(2, '0') + ':' + String(now.getMinutes()).padStart(2, '0');
      list.unshift({ id: 'm' + Date.now(), date: stamp, text: text, images: [], likes: 0, location: '' });
      writeJSON('kr_moments', list);
      closeSheet();
      KR.toast('说说已发布');
      KR.render();
    });
  }

  /* ---------------- 绑定 ---------------- */
  function bindAdmin() {
    activeTab = (location.hash.split('/')[2]) || 'dash';

    const logout = $('#logoutBtn');
    if (logout) logout.addEventListener('click', function (e) {
      e.preventDefault();
      sessionStorage.removeItem(AUTH);
      location.hash = '#/';
      KR.render();
      KR.toast('已退出登录');
    });

    const login = $('#loginForm');
    if (login) {
      /* 输入密码时，两侧小人探头偷看；失焦后缩回 */
      const pass = login.pass;
      const passWrap = $('#passWrap');
      function peek(on) { if (passWrap) passWrap.classList.toggle('peeking', !!on); }
      pass.addEventListener('focus', function () { peek(true); });
      pass.addEventListener('input', function () {
        peek(true);
        if (passWrap) {
          passWrap.classList.remove('react'); void passWrap.offsetWidth; passWrap.classList.add('react');
        }
      });
      pass.addEventListener('blur', function () { setTimeout(function () { peek(false); }, 700); });
      /* 进入登录页 1.1s 后自动探头一次，确保一定看得到 */
      setTimeout(function () { if (document.getElementById('loginForm')) { peek(true); setTimeout(function () { peek(false); }, 3200); } }, 1100);

      login.addEventListener('submit', function (e) {
        e.preventDefault();
        const u = login.user.value.trim();
        const p = login.pass.value.trim();
        const errEl = $('#loginErr');
        const btn = login.querySelector('button[type="submit"]');
        if (u === 'qaz123' && p === '123456') {
          try { sessionStorage.setItem(AUTH, '1'); }
          catch (err) { if (errEl) errEl.textContent = '浏览器禁用了本地存储，无法登录后台'; return; }
          if (errEl) errEl.textContent = '';
          if (btn) { btn.disabled = true; btn.textContent = '正在进入后台…'; }
          KR.toast('欢迎回来，王文亮');
          KR.render();
        } else {
          const msg = '账号或密码不对，演示账号 qaz123 / 密码 123456';
          if (errEl) errEl.textContent = msg;
          KR.toast(msg);
          login.classList.remove('shake');
          void login.offsetWidth;
          login.classList.add('shake');
        }
      });
    }

    $$('.admin-nav a').forEach(function (a) {
      if (a.id === 'logoutBtn') return;
      a.addEventListener('click', function () { closeSheet(); });
    });

    const newPost = $('#newPost');
    if (newPost) newPost.addEventListener('click', function () { openPostEditor(null); });
    const newMoment = $('#newMoment');
    if (newMoment) newMoment.addEventListener('click', openMomentEditor);

    $$('[data-edit-post]').forEach(function (b) {
      b.addEventListener('click', function () { openPostEditor(b.dataset.editPost); });
    });
    $$('[data-del-post]').forEach(function (b) {
      b.addEventListener('click', function () {
        const slug = b.dataset.delPost;
        if (!confirm('确定删除这篇文章吗？删除后前台也会消失。')) return;
        const list = KR.Store.posts().filter(function (p) { return p.slug !== slug; });
        writeJSON('kr_posts', list);
        try { localStorage.setItem('kr_posts_ver', POSTS_VER); } catch (e) {}
        KR.toast('文章已删除');
        KR.render();
      });
    });
    $$('[data-del-moment]').forEach(function (b) {
      b.addEventListener('click', function () {
        if (!confirm('删除这条说说？')) return;
        const list = KR.Store.moments().filter(function (m) { return m.id !== b.dataset.delMoment; });
        writeJSON('kr_moments', list);
        KR.toast('说说已删除');
        KR.render();
      });
    });

    const save = $('#saveSettings');
    if (save) save.addEventListener('click', function () {
      const s = KR.Store.settings();
      s.siteName = $('#setName').value.trim() || s.siteName;
      s.author = $('#setAuthor').value.trim() || s.author;
      s.bio = $('#setBio').value.trim() || s.bio;
      writeJSON('kr_settings', s);
      KR.toast('设置已保存');
      KR.render();
    });

    const reset = $('#resetAll');
    if (reset) reset.addEventListener('click', function () {
      if (!confirm('会清除文章、说说、评论与设置的所有本地修改，确定吗？')) return;
      ['kr_posts', 'kr_moments', 'kr_comments', 'kr_settings', 'kr_likes', 'kr_posts_ver', 'kr_tracks_v2'].forEach(function (k) { localStorage.removeItem(k); });
      KR.toast('已恢复初始数据');
      KR.render();
    });

    /* 背景音乐管理：增删、上下移动（只在后台操作） */
    const trackForm = $('#trackForm');
    if (trackForm) trackForm.addEventListener('submit', function (e) {
      e.preventDefault();
      const nid = String(trackForm.nid.value || '').replace(/\D/g, '');
      const title = trackForm.title.value.trim();
      if (!nid || !title) { alert('请填写歌曲名称和网易云歌曲 ID'); return; }
      TRACKS.push({
        id: nid, title: title, artist: trackForm.artist.value.trim() || '未知歌手', dur: 240,
        preview: QQ_MUSIC.streamApi + nid,
        art: QQ_MUSIC.picApi + nid,
        view: QQ_MUSIC.songPage + nid
      });
      saveTracks();
      KR.toast('已添加到歌单');
      KR.render();
    });
    $$('[data-track-up]').forEach(function (b) {
      b.addEventListener('click', function () {
        const i = +b.dataset.trackUp;
        if (i <= 0) return;
        const tmp = TRACKS[i - 1]; TRACKS[i - 1] = TRACKS[i]; TRACKS[i] = tmp;
        saveTracks(); KR.render();
      });
    });
    $$('[data-track-down]').forEach(function (b) {
      b.addEventListener('click', function () {
        const i = +b.dataset.trackDown;
        if (i >= TRACKS.length - 1) return;
        const tmp = TRACKS[i + 1]; TRACKS[i + 1] = TRACKS[i]; TRACKS[i] = tmp;
        saveTracks(); KR.render();
      });
    });
    $$('[data-track-del]').forEach(function (b) {
      b.addEventListener('click', function () {
        const i = +b.dataset.trackDel;
        if (TRACKS.length <= 1) { alert('至少保留一首歌曲'); return; }
        if (!confirm('确定从歌单中删除《' + TRACKS[i].title + '》吗？')) return;
        TRACKS.splice(i, 1);
        saveTracks();
        KR.toast('已删除歌曲');
        KR.render();
      });
    });

    // ESC 关闭抽屉
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') closeSheet();
    });
  }

  window.renderAdmin = function () {
    if (!authed()) return loginView();
    const tab = (location.hash.split('/')[2]) || 'dash';
    activeTab = tab;
    return shell(tab);
  };
  window.bindAdmin = bindAdmin;
})();
