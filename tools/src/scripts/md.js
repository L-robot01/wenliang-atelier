/* =========================================================
   Kirameku — 轻量 Markdown 渲染器
   支持：标题 / 代码块高亮 / 表格 / 引用 / 列表 / 图片 / 行内样式
   ========================================================= */
const MD = (function () {
  'use strict';

  const KEYWORDS = [
    'const', 'let', 'var', 'function', 'return', 'if', 'else', 'for', 'while', 'await', 'async',
    'import', 'from', 'export', 'default', 'class', 'new', 'try', 'catch', 'throw', 'extends',
    'def', 'self', 'None', 'True', 'False', 'lambda', 'with', 'as', 'in', 'not', 'and', 'or',
    'elif', 'pass', 'raise', 'yield', 'global', 'assert', 'del', 'is',
    'SELECT', 'FROM', 'WHERE', 'CREATE', 'INDEX', 'ON', 'ORDER', 'BY', 'LIMIT', 'DESC', 'ASC',
    'USING', 'PRIMARY', 'KEY', 'NULL', 'INSERT', 'INTO', 'VALUES', 'UPDATE', 'SET', 'DELETE',
    'EXPLAIN', 'ANALYZE', 'TABLE', 'EXTENSION', 'GROUP', 'HAVING', 'JOIN', 'LEFT', 'INNER'
  ];
  const KW_RE = new RegExp('\\b(' + KEYWORDS.join('|') + ')\\b', 'g');

  function esc(str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;');
  }

  function commentRe(lang) {
    if (['python', 'py', 'bash', 'sh', 'shell', 'yaml', 'yml', 'nginx'].includes(lang)) return '#[^\\n]*';
    if (['sql'].includes(lang)) return '--[^\\n]*';
    if (['css', 'scss', 'less'].includes(lang)) return '\\/\\*[\\s\\S]*?\\*\\/';
    return '\\/\\*[\\s\\S]*?\\*\\/|\\/\\/[^\\n]*';
  }

  function highlight(code, lang) {
    const l = (lang || '').toLowerCase();
    let src = esc(code);
    if (!l) return src;

    const parts = [
      '(' + commentRe(l) + ')',
      '("(?:[^"\\\\\\n]|\\\\.)*"|\'(?:[^\'\\\\\\n]|\\\\.)*\'|`(?:[^`\\\\]|\\\\.)*`)',
      '\\b(\\d+(?:\\.\\d+)?)\\b',
      KW_RE.source,
      '\\b([A-Za-z_$][\\w$]*)(?=\\()'
    ];
    const re = new RegExp(parts.join('|'), 'g');

    return src.replace(re, function (m, com, str, num, kw, fn) {
      if (com !== undefined) return '<span class="tok-com">' + m + '</span>';
      if (str !== undefined) return '<span class="tok-str">' + m + '</span>';
      if (num !== undefined) return '<span class="tok-num">' + m + '</span>';
      if (kw !== undefined) return '<span class="tok-key">' + m + '</span>';
      if (fn !== undefined) return '<span class="tok-fn">' + m + '</span>';
      return m;
    });
  }

  /* ---------- 行内 ---------- */
  function inline(text) {
    let s = esc(text);
    const holds = [];

    // 行内代码先抠出来，避免被后续规则破坏
    s = s.replace(/`([^`\n]+)`/g, function (_, code) {
      holds.push('<code>' + code + '</code>');
      return '\u0001' + (holds.length - 1) + '\u0001';
    });

    // 图片 ![alt](src)
    s = s.replace(/!\[([^\]]*)\]\(([^)\s]+)(?:\s+"([^"]*)")?\)/g,
      '<img src="$2" alt="$1" title="$3" loading="lazy" />');

    // 链接 [text](url)
    s = s.replace(/\[([^\]]+)\]\(([^)\s]+)(?:\s+"([^"]*)")?\)/g,
      '<a href="$2" target="_blank" rel="noopener" title="$3">$1</a>');

    s = s.replace(/\*\*([^*\n]+)\*\*/g, '<strong>$1</strong>');
    s = s.replace(/__([^_\n]+)__/g, '<strong>$1</strong>');
    s = s.replace(/(^|[\s(])\*([^*\n]+)\*(?=[\s).,!?]|$)/g, '$1<em>$2</em>');
    s = s.replace(/~~([^~\n]+)~~/g, '<del>$1</del>');

    s = s.replace(/\u0001(\d+)\u0001/g, function (_, i) { return holds[+i]; });
    return s;
  }

  /* ---------- 列表 ---------- */
  function buildList(items, ordered) {
    const tag = ordered ? 'ol' : 'ul';
    return '<' + tag + '>' + items.map(function (it) {
      const sub = it.sub.length
        ? buildList(it.sub.map(function (x) { return { content: x, sub: [] }; }), false)
        : '';
      return '<li>' + inline(it.content) + sub + '</li>';
    }).join('') + '</' + tag + '>';
  }

  /* ---------- 主渲染 ---------- */
  function render(source) {
    const lines = String(source || '').replace(/\r\n/g, '\n').split('\n');
    const out = [];
    let i = 0;
    let para = [];

    function flush() {
      if (para.length) {
        out.push('<p>' + inline(para.join(' ')) + '</p>');
        para = [];
      }
    }

    const isBlockStart = function (line) {
      return /^\s*(```|~~~)/.test(line) ||
        /^#{1,6}\s/.test(line) ||
        /^\s*>/.test(line) ||
        /^\s*([-*+]|\d+\.)\s+/.test(line) ||
        /^\s*(---|\*\*\*|___)\s*$/.test(line) ||
        /^\s*\|/.test(line);
    };

    while (i < lines.length) {
      const line = lines[i];

      // 代码块
      const fence = line.match(/^\s*(```|~~~)\s*([\w+-]*)\s*$/);
      if (fence) {
        flush();
        const lang = fence[2] || '';
        const buf = [];
        i++;
        while (i < lines.length && !/^\s*(```|~~~)\s*$/.test(lines[i])) {
          buf.push(lines[i]); i++;
        }
        i++;
        out.push(
          '<pre data-lang="' + esc(lang) + '"><button class="copy-code" type="button">复制</button>' +
          '<code class="lang-' + esc(lang) + '">' + highlight(buf.join('\n'), lang) + '</code></pre>'
        );
        continue;
      }

      // 空行
      if (/^\s*$/.test(line)) { flush(); i++; continue; }

      // 标题
      const h = line.match(/^(#{1,6})\s+(.*)$/);
      if (h) {
        flush();
        const lv = Math.min(h[1].length, 4);
        const txt = h[2].trim();
        out.push('<h' + lv + '>' + inline(txt) + '</h' + lv + '>');
        i++; continue;
      }

      // 分隔线
      if (/^\s*(---|\*\*\*|___)\s*$/.test(line)) { flush(); out.push('<hr />'); i++; continue; }

      // 引用
      if (/^\s*>/.test(line)) {
        flush();
        const buf = [];
        while (i < lines.length && /^\s*>/.test(lines[i])) {
          buf.push(lines[i].replace(/^\s*>\s?/, ''));
          i++;
        }
        // 结构化提示：> [!TIP] / > [!WARN]
        let kind = '';
        if (/^\[!(TIP|NOTE|WARN|IMPORTANT)\]/i.test(buf[0] || '')) {
          kind = 'callout';
          buf.shift();
        }
        const inner = buf.map(function (l) { return inline(l); }).join('<br />');
        if (kind) {
          out.push('<div class="callout"><span class="ci">💡</span><div>' + inner + '</div></div>');
        } else {
          out.push('<blockquote><p>' + inner + '</p></blockquote>');
        }
        continue;
      }

      // 表格
      if (/^\s*\|/.test(line) && /^\s*\|?[\s:|-]+\|?\s*$/.test(lines[i + 1] || '')) {
        flush();
        const parseRow = function (l) {
          return l.trim().replace(/^\|/, '').replace(/\|$/, '').split('|').map(function (c) { return c.trim(); });
        };
        const head = parseRow(line);
        i += 2;
        const rows = [];
        while (i < lines.length && /^\s*\|/.test(lines[i])) {
          rows.push(parseRow(lines[i])); i++;
        }
        out.push(
          '<table><thead><tr>' + head.map(function (c) { return '<th>' + inline(c) + '</th>'; }).join('') + '</tr></thead><tbody>' +
          rows.map(function (r) {
            return '<tr>' + r.map(function (c) { return '<td>' + inline(c) + '</td>'; }).join('') + '</tr>';
          }).join('') +
          '</tbody></table>'
        );
        continue;
      }

      // 列表
      if (/^\s*([-*+]|\d+\.)\s+/.test(line)) {
        flush();
        const ordered = /^\s*\d+\./.test(line);
        const items = [];
        while (i < lines.length && /^\s*([-*+]|\d+\.)\s+/.test(lines[i])) {
          const raw = lines[i];
          const indent = (raw.match(/^\s*/) || [''])[0].length;
          const content = raw.replace(/^\s*([-*+]|\d+\.)\s+/, '');
          if (indent >= 2 && items.length) items[items.length - 1].sub.push(content);
          else items.push({ content: content, sub: [] });
          i++;
        }
        out.push(buildList(items, ordered));
        continue;
      }

      // 段落
      if (!isBlockStart(line)) {
        para.push(line.trim());
        i++;
        continue;
      }

      // 兜底
      para.push(line.trim());
      i++;
    }
    flush();
    return out.join('\n');
  }

  return { render: render, inline: inline, esc: esc, highlight: highlight };
})();
