/* =========================================================
   小亮 — 桌面宠物智能体（蔡徐坤形象 · 真实照片）
   交互：单击 = 跳「篮球舞」 / 双击 = 打开对话 / 拖拽换位置
   对话：带上下文记忆的本地引擎（可挂真实大模型接口）
   心情：跟随电脑温度自动切换
   ========================================================= */
(function () {
  'use strict';

  var KEY = 'kr_pet';
  var saved = read();
  if (saved.name === '灵宝' || saved.name === '小亮' || !saved.name) saved.name = '坤坤';
  var state = Object.assign({ name: '坤坤', mood: 'happy', x: null, y: null }, saved);

  /* 对话上下文：这是「不前言不搭后语」的关键 */
  var ctx = {
    history: [],        // [{role:'user'|'pet', text}]
    lastIntent: null,
    lastTopic: null,
    lastReply: '',
    jokeIdx: -1,
    songIdx: 0,
    userName: null,
    turns: 0,
    askedAboutTemp: false
  };

  function read() {
    try { return JSON.parse(localStorage.getItem(KEY) || '{}'); } catch (e) { return {}; }
  }
  function save() {
    try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) {}
  }
  function $(s, r) { return (r || document).querySelector(s); }
  function esc(s) {
    return String(s).replace(/[&<>"]/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c];
    });
  }
  function pick(arr) { return arr[Math.floor(Math.random() * arr.length)]; }
  function pickNot(arr, last) {
    if (arr.length === 1) return arr[0];
    var v = pick(arr), guard = 0;
    while (v === last && guard++ < 12) v = pick(arr);
    return v;
  }

  /* ---------------- 语料 ---------------- */
  var GREET = [
    '我在这儿。想聊两句，还是看我跳一段？',
    '刚练完一段，正好休息。你来得巧。',
    '点我一下我跳舞，双击我咱们聊天。',
    '今天想听歌、看作品，还是随便聊聊？'
  ];
  var IDLE = [
    '站久了，活动一下脚踝。',
    '你翻文章的样子，比我想象中认真。',
    '这个背景视频是我挑的，还不错吧。',
    '眼睛离屏幕远一点，真的。',
    '要不要我跳一段篮球舞给你解闷？',
    '写代码写累了就来敲我一下。'
  ];
  var DANCE_LINES = [
    '唱、跳、rap、篮球——看好了。',
    '这段动作我练了很久，别眨眼。',
    '球给我，走一个。',
    '节奏起了，跟上。'
  ];
  var JOKES = [
    '有个人去面试，面试官问他有什么特长。他说：我特别能坚持。面试官说：证明一下。他说：我坚持不回答这个问题。',
    '我朋友说他能把任何话题聊死。我不信。他说：那咱聊聊你吧。',
    '程序员最怕的两件事：一是需求变，二是需求不变但没人说为什么。',
    '问：为什么代码在凌晨两点最容易跑通？答：因为那个点没人提新需求。',
    '我昨天想早睡的，结果被一个 CSS 居中问题拦到了十二点半。'
  ];
  var MOODS = {
    happy: { face: '◕‿◕', color: '#7b6cf6' },
    shy:   { face: '>﹏<', color: '#f0819f' },
    cool:  { face: 'ಠ‿ಠ', color: '#4ec5f1' },
    sleepy:{ face: '－﹏－', color: '#a78bfa' }
  };

  /* ---------------- 构建 DOM ---------------- */
  function build() {
    if ($('#lingbao')) return;
    var el = document.createElement('div');
    el.id = 'lingbao';
    el.className = 'lb';
    el.innerHTML =
      '<div class="lb-bubble" id="lbBubble"><span class="lb-bubble-text"></span><span class="lb-bubble-tail"></span></div>' +
      '<div class="lb-chat" id="lbChat">' +
        '<div class="lb-chat-head"><b>和坤坤聊天</b><button id="lbChatClose" aria-label="关闭">×</button></div>' +
        '<div class="lb-chat-log" id="lbChatLog"></div>' +
        '<div class="lb-chat-qk" id="lbQk">' +
          '<button data-q="讲个笑话">讲个笑话</button>' +
          '<button data-q="推荐一首歌">推荐一首歌</button>' +
          '<button data-q="跳段篮球舞">跳段篮球舞</button>' +
          '<button data-q="挥挥手">挥挥手</button>' +
          '<button data-q="看看作品">看看作品</button>' +
        '</div>' +
        '<div class="lb-chat-input"><input id="lbInput" placeholder="跟我说点什么…" maxlength="120" /><button id="lbSend">发送</button></div>' +
      '</div>' +
      '<div class="lb-pet" id="lbPet">' +
        '<div class="lb-shadow"></div>' +
        '<div class="lb-glow"></div>' +
        /* 照片皮肤 + 分块遮罩骨架（pet-rig.js 驱动） */
        '<div class="lb-rig" id="lbRig">' +
          '<div class="rig-part rig-body"><img src="./images/kun.png" alt="" draggable="false" /></div>' +
          '<div class="rig-part rig-head"><img src="./images/kun.png" alt="" draggable="false" /></div>' +
          '<div class="rig-part rig-armL"><img src="./images/kun.png" alt="" draggable="false" /></div>' +
          '<div class="rig-part rig-armR"><img src="./images/kun.png" alt="" draggable="false" /></div>' +
          '<div class="rig-part rig-legL"><img src="./images/kun.png" alt="" draggable="false" /></div>' +
          '<div class="rig-part rig-legR"><img src="./images/kun.png" alt="" draggable="false" /></div>' +
          '<div class="rig-ball">🏀</div>' +
        '</div>' +
        '<div class="lb-dance-ball">🏀</div>' +
        '<div class="lb-note n1">♪</div><div class="lb-note n2">♫</div>' +
        '<div class="lb-spark s1">✦</div><div class="lb-spark s2">🏀</div>' +
      '</div>' +
      '<div class="lb-name">' + esc(state.name) + '</div>';
    document.body.appendChild(el);

    if (state.x !== null && state.y !== null) {
      el.style.left = state.x + 'px';
      el.style.top = state.y + 'px';
      el.style.right = 'auto';
      el.style.bottom = 'auto';
    }
    applyMood(state.mood);
  }

  /* ---------------- 气泡 ---------------- */
  var bubbleTimer = null;
  function say(text, ms) {
    var b = $('#lbBubble');
    if (!b) return;
    b.querySelector('.lb-bubble-text').textContent = text;
    b.classList.add('show');
    clearTimeout(bubbleTimer);
    bubbleTimer = setTimeout(function () { b.classList.remove('show'); }, ms || 4200);
  }

  /* ---------------- 心情：跟随电脑温度 ---------------- */
  function applyMood(m) {
    if (!MOODS[m]) m = 'happy';
    state.mood = m;
    var pet = $('#lbPet');
    if (pet) pet.setAttribute('data-mood', m);
    save();
  }
  function moodFromTemp(c) {
    if (window.KR && KR.tempMood) return KR.tempMood(c).mood;
    if (c == null) return 'happy';
    if (c < 30) return 'cool';
    if (c < 56) return 'happy';
    if (c < 68) return 'shy';
    return 'sleepy';
  }
  function bindTemp() {
    document.addEventListener('kr:temp', function (e) {
      var c = e.detail && e.detail.c;
      var m = moodFromTemp(c);
      if (m !== state.mood) applyMood(m);
      var nameEl = $('.lb-name');
      if (nameEl) nameEl.removeAttribute('title');
    });
    if (window.KR && KR.Temp && KR.Temp.value != null) applyMood(moodFromTemp(KR.Temp.value));
  }

  /* ---------------- 篮球舞 ---------------- */
  var danceTimer = null, dancingCount = 0;
  function dance(silent) {
    var root = $('#lingbao');
    var pet = $('#lbPet');
    if (!root || !pet) return;
    /* 只有用户点坤坤（silent=false）才播放「哎哟你干嘛」 */
    if (window.KR && KR.petRig) KR.petRig.play('dance', { voice: !silent });
    root.classList.remove('dancing');
    void root.offsetWidth;
    root.classList.add('dancing');
    dancingCount++;
    if (!silent) say(pick(DANCE_LINES), 3600);
    clearTimeout(danceTimer);
    danceTimer = setTimeout(function () { root.classList.remove('dancing'); }, 4250);
  }

  /* ---------------- 主题：固定明亮 ---------------- */
  function themeAnswer() {
    return '现在固定是明亮配色了，不会跟着时间变黑，晚上看也清爽。';
  }

  /* ---------------- 意图执行（可被「再来一个」复用） ---------------- */
  function runIntent(intent, follow) {
    if (!follow) {
      ctx.lastIntent = intent;
      ctx.lastTopic = { joke: '讲笑话', music: '推荐歌', dance: '篮球舞', temp: '电脑温度', works: '作品集', theme: '主题' }[intent] || ctx.lastTopic;
    }
    switch (intent) {
      case 'joke': {
        var i = ctx.jokeIdx;
        var guard = 0;
        while (i === ctx.jokeIdx && guard++ < 12) i = Math.floor(Math.random() * JOKES.length);
        ctx.jokeIdx = i;
        return (follow ? '这个也不错——' : '') + JOKES[i];
      }
      case 'music': {
        var p = window.KR && KR.Player;
        var list = window.TRACKS || [];
        if (p && !p.playing) { try { p.toggle(); } catch (e) {} }
        var t = list[ctx.songIdx % Math.max(1, list.length)];
        ctx.songIdx++;
        return (follow ? '给你换一首：' : '顺手点开播放器了，正在放《') + (t ? t.title : '网易云好歌') + (follow ? '》' : '》～');
      }
      case 'dance':
        dance(true);
        return '那我就来一段——看好了。';
      case 'temp': {
        var c = window.KR && KR.Temp ? KR.Temp.value : null;
        var src = window.KR && KR.Temp ? KR.Temp.source : '';
        if (c == null) return '温度还在检测中，等一下再看。';
        var label = window.KR && KR.tempMood ? KR.tempMood(c).label : '';
        return '现在 CPU ' + c.toFixed(1) + '°C（' + (src === 'estimate' ? '估算' : '实测') + '），' + (label || '还好') + '。';
      }
      case 'works':
        return '文章区现在是作品集：3ds Max 小提琴、宿舍短片、女院官网大作业、声音小侦探、双翼飞机、还有这个博客本身。想看哪一篇？点顶部「文章」就行。';
      case 'theme':
        return themeAnswer();
      default:
        return '';
    }
  }

  /* ---------------- 上下文对话引擎 ---------------- */
  function remember(q, a, intent, topic) {
    ctx.turns++;
    ctx.lastReply = a;
    if (intent) ctx.lastIntent = intent;
    if (topic) ctx.lastTopic = topic;
    ctx.history.push({ role: 'user', text: q }, { role: 'pet', text: a });
    if (ctx.history.length > 24) ctx.history.splice(0, ctx.history.length - 24);
  }

  function localReply(raw) {
    var q = String(raw || '').trim();
    if (!q) return '你还没说话呢。';
    var lower = q.toLowerCase();

    /* 1. 记住名字 */
    var nm = q.match(/我(?:叫|是)\s*([\u4e00-\u9fa5A-Za-z0-9_]{2,10})/);
    if (nm) {
      ctx.userName = nm[1];
      return '记住了，' + nm[1] + '。以后我就这么叫你。';
    }

    /* 2. 追问「你还记得吗」——用上下文回答，而不是重新猜 */
    if (/记得|刚才|上次|之前说|我说过/.test(q)) {
      if (ctx.lastTopic && ctx.lastReply) {
        return '你刚说的是「' + ctx.lastTopic + '」。我回的是：' + ctx.lastReply.slice(0, 44) + '。要接着聊这个吗？';
      }
      return '咱们才聊了几句，还没什么可回忆的。你先问我点具体的？';
    }

    /* 3. 续接上一条：再来一个 / 继续 / 换一个 */
    if (/^(再来|继续|还有|然后呢|换一个|下一个|再说一个|嗯嗯|好的)/.test(q) && ctx.lastIntent) {
      var again = runIntent(ctx.lastIntent, true);
      if (again) return again;
    }

    /* 4. 代词回指：这个 / 它 / 那个 */
    if (/^(这个|它|那个|这事儿)/.test(q) && ctx.lastTopic) {
      if (/有意思|好玩/.test(q)) return '是挺有意思的。' + (ctx.lastReply ? '刚才说到「' + ctx.lastTopic + '」，我还想补充一点：' + ctx.lastReply.slice(0, 40) + '。' : '');
      return '你是在说「' + ctx.lastTopic + '」吧？想了解哪一部分，我展开讲。';
    }

    /* 4.5 动作指令：骨架动画 */
    var rig = window.KR && KR.petRig;
    if (rig) {
      var act = null;
      if (/躺下|躺会儿|休息一下|累了躺|趴下|趴着|趴会儿/.test(q)) act = 'wave';
      else if (/跳一下|跳跃|蹦一下/.test(q)) act = 'jump';
      else if (/走两步|走走|走动|走路/.test(q)) act = 'walk';
      else if (/挥手|打招呼|招手|你好呀/.test(q)) act = 'wave';
      if (act) {
        rig.play(act);
        ctx.lastTopic = act;
        return { lie: '好，我躺会儿……别踢我。', prone: '趴下歇一会儿，你忙你的。', jump: '看我跳！', walk: '溜达溜达。', wave: '嗨！你好呀～' }[act];
      }
    }

    /* 5. 明确意图 */
    if (/笑话|搞笑|逗我|幽默/.test(q)) return runIntent('joke', false);
    if (/篮球|打球|唱跳|rap|鸡|坤|偶像|蔡徐坤|舞/.test(q)) return runIntent('dance', false) + ' 我这个人，篮球是主业，跳舞是副业。';
    if (/歌|音乐|听点什么|放首/.test(q)) return runIntent('music', false);
    if (/温度|多热|烫|散热|风扇/.test(q)) { ctx.lastTopic = '电脑温度'; return runIntent('temp', false); }
    if (/作品|项目|你做过|你的站|文章/.test(q)) { ctx.lastTopic = '作品集'; return runIntent('works', false); }
    if (/主题|配色|暗色|亮色|夜间模式/.test(q)) { ctx.lastTopic = '主题'; return runIntent('theme', false); }
    if (/留言/.test(q)) { location.hash = '#/404'; ctx.lastTopic = '404'; return '留言板已下线，给你切到 404 页了。'; }
    if (/照片|相册|图片/.test(q)) { location.hash = '#/404'; ctx.lastTopic = '404'; return '照片墙已下线，给你切到 404 页了。'; }
    if (/音乐页|播放器/.test(q)) { location.hash = '#/music'; ctx.lastTopic = '音乐'; return '音乐页在这儿，点唱片就能听。'; }
    if (/首页|回.?(家|首页)/.test(q)) { location.hash = '#/'; return '回首页了。'; }
    if (/时间|几点|日期/.test(q)) {
      var d = new Date();
      return '现在 ' + d.getHours() + ':' + String(d.getMinutes()).padStart(2, '0') + '，' + (d.getHours() < 6 ? '该睡了。' : d.getHours() < 12 ? '上午好。' : d.getHours() < 18 ? '下午了，喝点水。' : '晚上了，别熬太狠。');
    }
    if (/你好|嗨|hi|hello|在吗|在不在/.test(lower)) return pickNot(['在。你说。', '在的，正好闲着。', '嗯，我听着呢。'], ctx.lastReply);
    if (/名字|叫你什么|你是谁/.test(q)) return '我叫' + state.name + '，住在这个站点右下角。点我跳舞，双击聊天。';
    if (/谢谢|多谢|感谢/.test(q)) return '客气。还有别的想问的吗？';
    if (/再见|拜拜|走了|晚安/.test(q)) return '行，去忙吧。有事再点我。';
    if (/累|困|烦|难过|不开心|焦虑/.test(q)) return '先离开屏幕五分钟，喝口水。回来我陪你继续。';
    if (/饿|吃/.test(q)) return '我吃不了，但我可以陪你去找点吃的。';
    if (/好看|帅|厉害|棒|喜欢/.test(q)) return ctx.userName ? '谢谢' + ctx.userName + '。' : '这话我爱听。';
    if (/天气/.test(q)) return '我读不到天气数据，不过窗外的光能告诉你一点。';
    if (/帮助|会什么|能做什么|功能/.test(q)) return '我能：讲笑话、推荐歌、跳篮球舞、报电脑温度、带你逛页面。也可以随便聊。';

    /* 6. 兜底：不装懂，明确说没接住，并给下一步 */
    return pickNot([
      '这句我没完全接住。你是想听点轻松的，还是想让我带你去某个页面？',
      '我可能理解偏了。换个说法，或者试试「讲个笑话」「推荐一首歌」。',
      '没太懂你的意思，但我在认真听。想聊作品还是想放松一下？'
    ], ctx.lastReply);
  }

  /* ---------------- 大模型智能体 ----------------
     默认接 Pollinations 免密钥 OpenAI 兼容接口，浏览器可直连。
     如需换自己的接口，控制台执行：
     localStorage.setItem('kr_chat_api', 'https://你的接口/v1/chat/completions')
     若在线接口不可用，自动回退到本地上下文引擎。 */
  var DEFAULT_API = 'https://text.pollinations.ai/openai/v1/chat/completions';
  var DEFAULT_MODEL = 'openai';
  function getApi() {
    try { return localStorage.getItem('kr_chat_api') || DEFAULT_API; } catch (e) { return DEFAULT_API; }
  }
  function getModel() {
    try { return localStorage.getItem('kr_chat_model') || DEFAULT_MODEL; } catch (e) { return DEFAULT_MODEL; }
  }
  function callApi(text) {
    var api = getApi();
    var sys = '你是个人博客右下角的桌面宠物「坤坤」，形象是蔡徐坤风格的唱跳爱豆。' +
      '说话自然、简短、有梗、有上下文意识，记得用户前面说过的话，像朋友一样聊天，回答不超过 60 字，用中文。' +
      '你熟悉这个博客（文章是用户做过的作品、有说说/照片墙/音乐/留言板），被问到就自然地介绍。';
    var msgs = [{ role: 'system', content: sys }].concat(
      ctx.history.slice(-12).map(function (h) { return { role: h.role === 'pet' ? 'assistant' : 'user', content: h.text }; })
    ).concat([{ role: 'user', content: text }]);
    return fetch(api, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ model: getModel(), messages: msgs, temperature: 0.8, max_tokens: 160 })
    }).then(function (r) {
      if (!r.ok) throw new Error('bad status');
      return r.json();
    }).then(function (j) {
      var c = j && j.choices && j.choices[0] && j.choices[0].message && j.choices[0].message.content;
      if (!c) throw new Error('empty');
      return String(c).trim();
    });
  }

  function pushLog(text, mine) {
    var log = $('#lbChatLog');
    if (!log) return;
    var row = document.createElement('div');
    row.className = 'lb-msg ' + (mine ? 'mine' : 'pet');
    row.textContent = text;
    log.appendChild(row);
    log.scrollTop = log.scrollHeight;
  }
  function pushTyping() {
    var log = $('#lbChatLog');
    if (!log) return null;
    var row = document.createElement('div');
    row.className = 'lb-msg pet typing';
    row.innerHTML = '<i></i><i></i><i></i>';
    log.appendChild(row);
    log.scrollTop = log.scrollHeight;
    return row;
  }

  function respond(a, q) {
    pushLog(a, false);
    say(a, 3400);
    remember(q || '', a, null, null);
  }

  function send(text) {
    text = (text || '').trim();
    if (!text) return;
    pushLog(text, true);
    var row = pushTyping();
    /* 在线大模型优先，带超时；失败或未配置回退本地上下文引擎 */
    withTimeout(callApi(text), 6000).then(function (a) {
      if (row) row.remove();
      respond(a || localReply(text), text);
    }).catch(function () {
      if (row) row.remove();
      setTimeout(function () { respond(localReply(text), text); }, 260);
    });
  }
  function withTimeout(promise, ms) {
    return new Promise(function (resolve, reject) {
      var done = false;
      var timer = setTimeout(function () { if (!done) { done = true; reject(new Error('timeout')); } }, ms);
      promise.then(function (v) { if (!done) { done = true; clearTimeout(timer); resolve(v); } },
                   function (e) { if (!done) { done = true; clearTimeout(timer); reject(e); } });
    });
  }

  /* 聊天框跟着坤坤走：贴在他身边展开，屏幕边放不下就自动换边/换上下 */
  function positionChat() {
    var root = $('#lingbao');
    var chat = $('#lbChat');
    if (!root || !chat) return;
    var vw = window.innerWidth, vh = window.innerHeight;
    var pad = 10, gap = 10;
    var navEl = document.querySelector('.nav');
    var minTop = (navEl ? navEl.offsetHeight : 62) + 8;
    var r = root.getBoundingClientRect();
    var W = Math.min(300, vw - 40);
    var H = vw <= 720 ? 260 : 300;

    /* 水平：优先站左边；左边放不下换右边；两边都放不下就改上下摆 */
    var leftSpace = r.left - pad;
    var rightSpace = vw - pad - (r.left + r.width);
    var x, side = null, below = false, above = false;

    if (leftSpace >= W + gap) {
      x = r.left - gap - W; side = 'left';
    } else if (rightSpace >= W + gap) {
      x = r.left + r.width + gap; side = 'right';
    } else {
      x = Math.max(pad, Math.min(r.left + r.width / 2 - W / 2, vw - pad - W));
    }

    var y;
    if (side) {
      /* 左右摆：与宠物脚底齐平 */
      y = r.bottom - 22 - H;
      if (y < minTop) { y = Math.min(vh - H - 12, r.bottom + gap); below = true; }
    } else if (r.top - gap - H >= minTop) {
      /* 窄屏：放头顶 */
      y = r.top - gap - H; above = true;
    } else {
      y = Math.min(vh - H - 12, r.bottom + gap); below = true;
    }
    if (y + H > vh - 8) y = Math.max(minTop, vh - H - 8);
    if (y < minTop) y = minTop;

    chat.style.width = W + 'px';
    chat.style.left = Math.round(x - r.left) + 'px';
    chat.style.top = Math.round(y - r.top) + 'px';
    chat.style.right = 'auto';
    chat.style.bottom = 'auto';
    chat.style.transformOrigin =
      (side === 'right' ? 'left ' : 'right ') + (above ? 'bottom' : below ? 'top' : 'bottom');

    root.classList.toggle('bubble-right', side === 'right');
    root.classList.toggle('chat-below', below);
  }

  function toggleChat(force) {
    var chat = $('#lbChat');
    if (!chat) return;
    var show = typeof force === 'boolean' ? force : !chat.classList.contains('show');
    if (show) positionChat();
    chat.classList.toggle('show', show);
    if (show) {
      var log = $('#lbChatLog');
      if (log && !log.children.length) {
        pushLog('我是坤坤。单点我跳篮球舞，双击我就能聊。想聊什么？', false);
      }
      var inp = $('#lbInput');
      if (inp) setTimeout(function () { inp.focus(); }, 250);
    }
  }

  /* ---------------- 拖拽 + 点击 ---------------- */
  function initDrag() {
    var root = $('#lingbao');
    var pet = $('#lbPet');
    if (!root || !pet) return;
    var dragging = false, moved = false, sx = 0, sy = 0, ox = 0, oy = 0;

    function start(e) {
      dragging = true; moved = false;
      root.style.transition = 'none';
      var p = e.touches ? e.touches[0] : e;
      sx = p.clientX; sy = p.clientY;
      var r = root.getBoundingClientRect();
      ox = r.left; oy = r.top;
      root.style.right = 'auto'; root.style.bottom = 'auto';
      root.style.left = ox + 'px'; root.style.top = oy + 'px';
      root.classList.add('dragging');
    }
    function move(e) {
      if (!dragging) return;
      var p = e.touches ? e.touches[0] : e;
      var dx = p.clientX - sx, dy = p.clientY - sy;
      if (Math.abs(dx) + Math.abs(dy) > 5) moved = true;
      var nx = Math.max(4, Math.min(window.innerWidth - 90, ox + dx));
      var ny = Math.max(4, Math.min(window.innerHeight - 120, oy + dy));
      root.style.left = nx + 'px'; root.style.top = ny + 'px';
      state.x = Math.round(nx); state.y = Math.round(ny);
      e.preventDefault();
    }
    function end() {
      if (!dragging) return;
      dragging = false;
      root.classList.remove('dragging');
      if (moved) { save(); ctx.lastTopic = '把我挪了个位置'; positionChat(); }
    }
    pet.addEventListener('mousedown', start);
    window.addEventListener('mousemove', move);
    window.addEventListener('mouseup', end);
    pet.addEventListener('touchstart', start, { passive: true });
    window.addEventListener('touchmove', move, { passive: false });
    window.addEventListener('touchend', end);

    /* 单击 = 篮球舞；双击 = 聊天（用计时器区分，避免双触发） */
    var clickTimer = null;
    pet.addEventListener('click', function () {
      if (moved) { moved = false; return; }
      if (clickTimer) {
        clearTimeout(clickTimer); clickTimer = null;
        toggleChat(true);
        return;
      }
      clickTimer = setTimeout(function () {
        clickTimer = null;
        dance(false);
      }, 240);
    });
    pet.addEventListener('dblclick', function () {
      if (clickTimer) { clearTimeout(clickTimer); clickTimer = null; }
      toggleChat(true);
    });
  }

  /* ---------------- 绑定 ---------------- */
  function bind() {
    /* 聊天框点击隔离：框内交互不冒泡到 document，避免被全局 click 逻辑干扰而误关闭 */
    var chatBox = $('#lbChat');
    if (chatBox) {
      ['click', 'mousedown', 'touchstart'].forEach(function (ev) {
        chatBox.addEventListener(ev, function (e) { e.stopPropagation(); }, false);
      });
    }
    /* 点击聊天框以外区域：自动关闭对话框（点框内/点宠物本身不关） */
    document.addEventListener('click', function (e) {
      var chat = $('#lbChat');
      var pet = $('#lbPet');
      if (!chat || !chat.classList.contains('show')) return;
      if (chat.contains(e.target)) return;      /* 框内 */
      if (pet && pet.contains(e.target)) return; /* 宠物本体 */
      toggleChat(false);
    }, false);
    $('#lbChatClose').addEventListener('click', function () { toggleChat(false); });
    $('#lbSend').addEventListener('click', function () {
      var inp = $('#lbInput');
      send(inp.value); inp.value = '';
    });
    $('#lbInput').addEventListener('keydown', function (e) {
      if (e.key === 'Enter') { send(this.value); this.value = ''; }
    });
    $('#lbQk').addEventListener('click', function (e) {
      var b = e.target.closest('[data-q]');
      if (!b) return;
      if (b.dataset.q === '跳段篮球舞') { dance(false); return; }
      if (b.dataset.q === '挥挥手' && window.KR && KR.petRig) {
        KR.petRig.play('wave'); say('嗨～', 1800); return;
      }
      send(b.dataset.q);
    });
    initDrag();
    bindTemp();
  }

  function idleLoop() {
    setInterval(function () {
      if (document.hidden) return;
      var chatOpen = $('#lbChat') && $('#lbChat').classList.contains('show');
      if (!chatOpen && Math.random() < 0.24) {
        say(pickNot(IDLE, ctx.lastReply), 6000);
      }
      /* 不再自动跳舞/自动叫 */
    }, 16000);
  }

  function init() {
    build();
    bind();
    idleLoop();
    /* 走动后同步位置，并把气泡自动换到不挡屏的一侧 */
    document.addEventListener('pet:move', function (e) {
      var d = e.detail || {};
      if (typeof d.x === 'number' && typeof d.y === 'number') {
        state.x = d.x; state.y = d.y;
        save();
        positionChat();
      }
    });
    setTimeout(function () { say('我是坤坤。单点我跳一段篮球舞，双击我陪你聊天。', 5600); }, 1600);
    window.addEventListener('resize', function () { positionChat(); });
    window.KR = window.KR || {};
    window.KR.pet = { say: say, dance: dance, send: send, mood: applyMood, ctx: ctx };
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
