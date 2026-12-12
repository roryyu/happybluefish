/* GB 3102.11-1993 数学符号 · 公式编辑器
 * 依赖：vendor/katex、vendor/marked、vendor/turndown、js/gb3102-data.js
 */
(function () {
  'use strict';

  var DATA = window.GB3102_DATA || { sections: [] };
  var $ = function (s, el) { return (el || document).querySelector(s); };
  var $$ = function (s, el) {
    return Array.prototype.slice.call((el || document).querySelectorAll(s));
  };
  var LS_KEY = 'gb3102-formula-editor-v1';

  /* ───────────────────────── 基础工具 ───────────────────────── */
  var ESC_MAP = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return ESC_MAP[c]; });
  }
  function escAttr(s) { return esc(s).replace(/\n/g, '&#10;'); }
  function plain(s) {
    try { return String(s == null ? '' : s).normalize('NFKC'); } catch (e) { return String(s || ''); }
  }
  function norm(s) { return plain(s).toLowerCase(); }
  function toEntities(s) {
    return String(s).replace(/[^\x00-\x7F]/g, function (ch) {
      return '&#x' + ch.codePointAt(0).toString(16).toUpperCase() + ';';
    });
  }

  var toastTimer = null;
  function toast(msg) {
    var t = $('#toast');
    t.textContent = msg;
    t.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { t.hidden = true; }, 1700);
  }

  /* ───────────────────────── KaTeX ───────────────────────── */
  function katexHTML(tex, display) {
    if (!tex) return '';
    try {
      return window.katex.renderToString(tex, {
        displayMode: !!display, throwOnError: true, strict: false, output: 'htmlAndMathml'
      });
    } catch (e) {
      return '<span class="math-error" title="' + escAttr(e.message) + '">' + esc(tex) + '</span>';
    }
  }
  function mathML(tex, display) {
    try {
      var h = window.katex.renderToString(tex, {
        displayMode: !!display, throwOnError: true, strict: false, output: 'mathml'
      });
      var m = h.match(/<math[\s\S]*<\/math>/);
      return m ? m[0] : h;
    } catch (e) { return ''; }
  }
  /** 带 data-tex 的公式节点（HTML 编辑器 / 预览通用，可回转 LaTeX） */
  function mathNodeHTML(tex, display) {
    return '<span class="math' + (display ? ' math-display' : '') + '" data-tex="' + escAttr(tex) +
      '" data-display="' + (display ? 1 : 0) + '" contenteditable="false" title="点击编辑公式">' +
      katexHTML(tex, display) + '</span>';
  }

  /* ───────────────────────── Markdown + LaTeX 渲染 ───────────────────────── */
  var CODE_SPLIT = /(```[\s\S]*?```|~~~[\s\S]*?~~~|`[^`\n]+`)/g;

  function protectMath(src) {
    var store = [];
    function put(tex, display) {
      store.push({ tex: tex, display: display });
      return '@@MATH' + (store.length - 1) + '@@';
    }
    var parts = String(src).split(CODE_SPLIT);
    for (var i = 0; i < parts.length; i++) {
      if (i % 2 === 1) continue;               // 代码块 / 行内代码原样保留
      var s = parts[i];
      s = s.replace(/\$\$([\s\S]+?)\$\$/g, function (m, t) { return put(t, true); });
      s = s.replace(/\\\[([\s\S]+?)\\\]/g, function (m, t) { return put(t, true); });
      s = s.replace(/\\begin\{([a-zA-Z*]+)\}([\s\S]+?)\\end\{\1\}/g, function (m) { return put(m, true); });
      s = s.replace(/\\\(([\s\S]+?)\\\)/g, function (m, t) { return put(t, false); });
      s = s.replace(/(^|[^\\$\w])\$([^\n$]+?)\$(?![\d$])/g, function (m, pre, t) { return pre + put(t, false); });
      parts[i] = s;
    }
    return { text: parts.join(''), store: store };
  }

  function renderMarkdown(src) {
    var p = protectMath(src);
    var html = window.marked.parse(p.text, { gfm: true, breaks: false });
    return html.replace(/@@MATH(\d+)@@/g, function (m, i) {
      var it = p.store[+i];
      return it ? mathNodeHTML(it.tex, it.display) : m;
    });
  }

  /* ───────────────────────── HTML → Markdown ───────────────────────── */
  function htmlToMarkdown(html) {
    var td = new window.TurndownService({
      headingStyle: 'atx', codeBlockStyle: 'fenced', bulletListMarker: '-', emDelimiter: '*'
    });
    if (window.turndownPluginGfm) td.use(window.turndownPluginGfm.gfm);
    td.addRule('gbMath', {
      filter: function (node) {
        return node.nodeType === 1 && node.classList && node.classList.contains('math') &&
          !!node.getAttribute('data-tex');
      },
      replacement: function (content, node) {
        var tex = node.getAttribute('data-tex');
        return node.getAttribute('data-display') === '1' ? '\n$$' + tex + '$$\n' : '$' + tex + '$';
      }
    });
    return td.turndown(html);
  }

  /* ───────────────────────── 示例内容 / 模板 ───────────────────────── */
  var SAMPLE_MD = String.raw`# GB 3102.11-1993 公式编辑示例

行内公式：圆周率 $\pi$，属于关系 $x \in A$，梯度 $\nabla\varphi$，克罗内克符号 $\delta_{ik}$。

块级公式（11-6.24 定积分）：

$$
\int_{a}^{b} f(x)\,\mathrm{d}x = F(b) - F(a)
$$

矩阵（11-10.1）：

$$
\boldsymbol{A}=\begin{pmatrix} A_{11} & \cdots & A_{1n} \\ \vdots & \ddots & \vdots \\ A_{m1} & \cdots & A_{mn} \end{pmatrix}
$$

| 项号 | 符号 | 意义或读法 |
| --- | --- | --- |
| 11-2.1 | $\in$ | 属于 |
| 11-4.14 | $\infty$ | 无穷大 |
| 11-12.12 | $\nabla^{2}$ | 拉普拉斯算子 |

> 提示：点击左侧符号库即可把符号插入到光标处；「插入方式」可切换 LaTeX / Unicode / HTML 实体 / MathML。
`;

  var SAMPLE_TEX = String.raw`\boldsymbol{A}=\begin{pmatrix} A_{11} & \cdots & A_{1n} \\ \vdots & \ddots & \vdots \\ A_{m1} & \cdots & A_{mn} \end{pmatrix}`;

  var SAMPLE_HTML =
    '<h2>HTML 编辑器示例</h2>' +
    '<p>这是一个所见即所得的编辑区，可通过上方<strong>选项</strong>插入 GB 3102.11 符号、公式模板、表格与图片。点击公式可重新编辑。</p>' +
    '<p>标量积：' + mathNodeHTML(String.raw`\boldsymbol{a}\cdot\boldsymbol{b}`, false) +
    '；散度：' + mathNodeHTML(String.raw`\nabla\cdot\boldsymbol{a}`, false) + '</p>' +
    mathNodeHTML(String.raw`\sum_{i=1}^{n} a_i`, true) +
    '<table><thead><tr><th>项号</th><th>符号</th><th>意义</th></tr></thead>' +
    '<tbody><tr><td>11-2.1</td><td>&#8712;</td><td>属于</td></tr>' +
    '<tr><td>11-4.14</td><td>&#8734;</td><td>无穷大</td></tr></tbody></table>';

  var TEMPLATES = [
    { name: '二次方程求根', tex: String.raw`x=\frac{-b\pm\sqrt{b^{2}-4ac}}{2a}` },
    { name: '欧拉公式', tex: String.raw`\mathrm{e}^{\mathrm{i}\pi}+1=0` },
    { name: '高斯积分', tex: String.raw`\int_{-\infty}^{\infty}\mathrm{e}^{-x^{2}}\,\mathrm{d}x=\sqrt{\pi}` },
    { name: '正态分布密度', tex: String.raw`f(x)=\frac{1}{\sigma\sqrt{2\pi}}\exp\!\left(-\frac{(x-\mu)^{2}}{2\sigma^{2}}\right)` },
    { name: '麦克斯韦方程组', tex: String.raw`\nabla\cdot\boldsymbol{E}=\frac{\rho}{\varepsilon_{0}},\quad \nabla\times\boldsymbol{B}=\mu_{0}\boldsymbol{J}+\mu_{0}\varepsilon_{0}\frac{\partial\boldsymbol{E}}{\partial t}` },
    { name: '薛定谔方程', tex: String.raw`\mathrm{i}\hbar\frac{\partial}{\partial t}\Psi(\boldsymbol{r},t)=\hat{H}\Psi(\boldsymbol{r},t)` },
    { name: '傅里叶变换', tex: String.raw`\hat{f}(\xi)=\int_{-\infty}^{\infty}f(x)\,\mathrm{e}^{-2\pi\mathrm{i}x\xi}\,\mathrm{d}x` },
    { name: '矩阵与行列式', tex: String.raw`\boldsymbol{A}=\begin{pmatrix}a&b\\c&d\end{pmatrix},\quad \det\boldsymbol{A}=ad-bc` },
    { name: '单位阶跃函数', tex: String.raw`\varepsilon(x)=\begin{cases}1,&x>0\\0,&x<0\end{cases}` },
    { name: '级数求和', tex: String.raw`\lim_{n\to\infty}\sum_{i=1}^{n}\frac{1}{i^{2}}=\frac{\pi^{2}}{6}` },
    { name: '牛顿-莱布尼茨', tex: String.raw`\int_{a}^{b}f(x)\,\mathrm{d}x=F(b)-F(a)` },
    { name: '泰勒展开', tex: String.raw`f(x)=\sum_{n=0}^{\infty}\frac{f^{(n)}(a)}{n!}(x-a)^{n}` },
    { name: '梯度 / 散度 / 旋度', tex: String.raw`\nabla\varphi,\quad \nabla\cdot\boldsymbol{a},\quad \nabla\times\boldsymbol{a}` },
    { name: '柱贝塞尔函数', tex: String.raw`\mathrm{J}_{l}(x)=\sum_{k=0}^{\infty}\frac{(-1)^{k}}{k!\,\Gamma(l+k+1)}\left(\frac{x}{2}\right)^{l+2k}` },
    { name: '二项式系数', tex: String.raw`\binom{n}{p}=\frac{n!}{p!\,(n-p)!}` },
    { name: '球坐标径矢量', tex: String.raw`\boldsymbol{r}=r\boldsymbol{e}_{r}(\theta,\varphi)` }
  ];

  /* ───────────────────────── 状态 ───────────────────────── */
  var state = {
    mode: 'md',
    fmt: 'katex',
    useApp: false,
    lastEditor: 'md',
    texDisplay: true,
    texOutKind: 'mathml'
  };
  var ITEM = {};   // 项号 → {item, section}

  var els = {};

  function currentTarget() { return state.mode === 'table' ? state.lastEditor : state.mode; }
  var TARGET_LABEL = { md: 'Markdown 编辑器', tex: 'LaTeX 公式', html: 'HTML 编辑器' };

  function save() {
    try {
      localStorage.setItem(LS_KEY, JSON.stringify({
        mode: state.mode, fmt: state.fmt, useApp: state.useApp,
        lastEditor: state.lastEditor, texDisplay: state.texDisplay, texOutKind: state.texOutKind,
        md: els.md.value, tex: els.tex.value, html: els.htmlEditor.innerHTML
      }));
    } catch (e) { /* 隐私模式等场景忽略 */ }
  }
  var saveTimer = null;
  function saveLater() {
    clearTimeout(saveTimer);
    saveTimer = setTimeout(save, 350);
  }
  function restore() {
    var raw = null;
    try { raw = localStorage.getItem(LS_KEY); } catch (e) { raw = null; }
    if (!raw) return null;
    try { return JSON.parse(raw); } catch (e) { return null; }
  }

  /* ───────────────────────── 符号库（左侧） ───────────────────────── */
  function nameHtml(it) {
    var lines = String(it.name || '').split('\n');
    var zh = lines[0] || '';
    var en = lines.slice(1).join(' ').trim();
    return esc(zh) + (en ? ' <i>' + esc(en) + '</i>' : '');
  }

  function renderSymbolList() {
    var q = norm($('#symSearch').value.trim());
    var html = '';
    DATA.sections.forEach(function (sec, idx) {
      var items = sec.items.filter(function (it) { return !q || it.search.indexOf(q) >= 0; });
      if (!items.length) return;
      var open = q || idx < 2 ? ' open' : '';
      html += '<details class="sym-sec"' + open + '><summary>' + esc(sec.title) +
        ' <span class="cnt">(' + items.length + ')</span></summary>';
      if (sec.note) html += '<div class="sec-note">' + esc(sec.note) + '</div>';
      items.forEach(function (it) {
        html += '<div class="sym-item" role="button" tabindex="0" data-no="' + esc(it.no) + '" title="' +
          escAttr((it.remark || it.name || '').replace(/\n/g, ' ')) + '">' +
          '<span class="sym-render">' + katexHTML(it.tex, !!it.disp) + '</span>' +
          '<span class="sym-meta"><span class="sym-no">' + esc(it.no) + '</span>' +
          '<span class="sym-name">' + nameHtml(it) + '</span></span>' +
          '<button type="button" class="sym-info" data-info="' + esc(it.no) + '" title="查看详情">ⓘ</button>' +
          '</div>';
      });
      html += '</details>';
    });
    $('#symList').innerHTML = html || '<div class="sym-empty">没有匹配的符号</div>';
  }

  /* ───────────────────────── 标准速查表 ───────────────────────── */
  function renderStdTable() {
    var q = norm($('#tableSearch').value.trim());
    var secFilter = $('#tableSection').value;
    var rows = '';
    DATA.sections.forEach(function (sec) {
      if (secFilter && sec.id !== secFilter) return;
      var items = sec.items.filter(function (it) { return !q || it.search.indexOf(q) >= 0; });
      if (!items.length) return;
      rows += '<tr class="sec-row"><td colspan="6">' + esc(sec.title) +
        (sec.note ? '<div class="note-line">' + esc(sec.note) + '</div>' : '') + '</td></tr>';
      items.forEach(function (it) {
        rows += '<tr data-no="' + esc(it.no) + '" title="点击插入到 ' + esc(TARGET_LABEL[currentTarget()]) + '">' +
          '<td class="c-no">' + esc(it.no) + '</td>' +
          '<td class="c-sym">' + katexHTML(it.tex, !!it.disp) + '</td>' +
          '<td class="c-app">' + (it.apptex ? katexHTML(it.apptex, false) : esc(it.app)) + '</td>' +
          '<td class="c-name">' + esc(it.name) + '</td>' +
          '<td class="c-remark">' + esc(it.remark) + '</td>' +
          '<td class="c-tex">' + esc(it.tex) +
          (it.note ? '<div class="note-line">' + esc(it.note) + '</div>' : '') + '</td></tr>';
      });
    });
    $('#stdTable tbody').innerHTML = rows ||
      '<tr><td colspan="6" style="text-align:center;color:#6b7280">没有匹配项</td></tr>';
  }

  /* ───────────────────────── 文本框 / 编辑区插入 ───────────────────────── */
  function fireInput(el) { el.dispatchEvent(new Event('input', { bubbles: true })); }

  function insertAtCursor(ta, text) {
    ta.focus();
    ta.setRangeText(text, ta.selectionStart, ta.selectionEnd, 'end');
    fireInput(ta);
  }
  function wrapSelection(ta, before, after, placeholder) {
    ta.focus();
    var s = ta.selectionStart, e = ta.selectionEnd;
    var hadSel = e > s;
    var sel = hadSel ? ta.value.slice(s, e) : (placeholder || '');
    ta.setRangeText(before + sel + after, s, e, 'end');
    if (!hadSel) ta.setSelectionRange(s + before.length, s + before.length + sel.length);
    fireInput(ta);
  }
  function prefixLines(ta, prefix) {
    ta.focus();
    var s = ta.selectionStart, e = ta.selectionEnd;
    var start = ta.value.lastIndexOf('\n', s - 1) + 1;
    var end = ta.value.indexOf('\n', e);
    if (end < 0) end = ta.value.length;
    var block = ta.value.slice(start, end).split('\n').map(function (l) { return prefix + l; }).join('\n');
    ta.setRangeText(block, start, end, 'end');
    fireInput(ta);
  }

  function insertNodeAtCaret(node) {
    var ed = els.htmlEditor;
    ed.focus();
    var sel = window.getSelection();
    var range = null;
    if (sel && sel.rangeCount) {
      var r = sel.getRangeAt(0);
      if (ed.contains(r.commonAncestorContainer)) range = r;
    }
    if (!range) {
      range = document.createRange();
      range.selectNodeContents(ed);
      range.collapse(false);
    }
    range.deleteContents();
    range.insertNode(node);
    range.setStartAfter(node);
    range.collapse(true);
    sel.removeAllRanges();
    sel.addRange(range);
    syncHtmlSource();
    saveLater();
  }

  function makeMathNode(tex, display) {
    var el = document.createElement(display ? 'div' : 'span');
    el.className = 'math' + (display ? ' math-display' : '');
    el.setAttribute('data-tex', tex);
    el.setAttribute('data-display', display ? '1' : '0');
    el.setAttribute('contenteditable', 'false');
    el.setAttribute('title', '点击编辑公式');
    el.innerHTML = katexHTML(tex, display);
    return el;
  }

  function syncHtmlSource() { els.htmlSource.value = els.htmlEditor.innerHTML; }

  /* ───────────────────────── 统一插入入口 ───────────────────────── */
  function insertCustom(it, tex, uni, disp, fmt) {
    var target = currentTarget();
    if (target === 'md') {
      var text;
      if (fmt === 'uni') text = uni;
      else if (fmt === 'entity') text = toEntities(uni);
      else if (fmt === 'mathml') text = '\n' + mathML(tex, disp) + '\n';
      else text = disp ? '\n$$' + tex + '$$\n' : '$' + tex + '$';
      insertAtCursor(els.md, text);
    } else if (target === 'tex') {
      var t2 = fmt === 'uni' ? uni : fmt === 'entity' ? toEntities(uni) :
        fmt === 'mathml' ? mathML(tex, disp) : tex;
      insertAtCursor(els.tex, t2);
    } else {
      insertIntoHtmlEditor(tex, uni, disp, fmt);
    }
    toast('已插入' + (it ? ' ' + it.no : '公式') + ' → ' + TARGET_LABEL[target]);
  }

  function insertIntoHtmlEditor(tex, uni, disp, fmt) {
    if (document.activeElement === els.htmlSource) {   // 正在源码框里编辑
      var text = fmt === 'uni' ? uni : fmt === 'entity' ? toEntities(uni) :
        fmt === 'mathml' ? mathML(tex, disp) : tex;
      insertAtCursor(els.htmlSource, text);
      els.htmlEditor.innerHTML = els.htmlSource.value;
      saveLater();
      return;
    }
    var node;
    if (fmt === 'uni' || fmt === 'entity') {
      node = document.createTextNode(uni);
    } else if (fmt === 'mathml') {
      node = document.createElement('span');
      node.className = 'math';
      node.setAttribute('data-tex', tex);
      node.setAttribute('data-display', disp ? '1' : '0');
      node.setAttribute('contenteditable', 'false');
      node.innerHTML = mathML(tex, disp);
    } else {
      node = makeMathNode(tex, disp);
    }
    insertNodeAtCaret(node);
  }

  function insertItem(it) {
    var useApp = state.useApp && (it.apptex || it.app);
    var tex = useApp && it.apptex ? it.apptex : it.tex;
    var uni = useApp && it.app ? plain(it.app) : it.uni;
    insertCustom(it, tex, uni, useApp ? false : !!it.disp, state.fmt);
  }

  /* ───────────────────────── 对话框 ───────────────────────── */
  var dlgOnOk = null;
  var dlgCtx = {};

  function openDialog(opts) {
    $('#dlgTitle').textContent = opts.title || '';
    $('#dlgBody').innerHTML = opts.html || '';
    $('#dlgOk').textContent = opts.okText || '确定';
    $('#dlgCancel').textContent = opts.cancelText || '取消';
    $('#dlgCancel').hidden = !!opts.hideCancel;
    dlgOnOk = opts.onOk || null;
    dlgCtx = opts.ctx || {};
    var dlg = $('#dlg');
    if (!dlg.open) dlg.showModal();
  }
  function closeDialog() {
    var dlg = $('#dlg');
    if (dlg.open) dlg.close();
  }
  function collectDialogValues() {
    var out = {};
    $$('#dlgBody [data-name]').forEach(function (el) {
      out[el.dataset.name] = el.type === 'checkbox' ? el.checked : el.value;
    });
    return out;
  }

  function openFieldsDialog(title, fields, onOk, okText) {
    var html = fields.map(function (f) {
      if (f.type === 'select') {
        return '<label class="field"><span>' + esc(f.label) + '</span><select data-name="' + esc(f.name) + '">' +
          f.options.map(function (o) {
            return '<option value="' + esc(o.value) + '"' + (o.value === f.value ? ' selected' : '') + '>' +
              esc(o.label) + '</option>';
          }).join('') + '</select></label>';
      }
      if (f.type === 'checkbox') {
        return '<label class="chk"><input type="checkbox" data-name="' + esc(f.name) + '"' +
          (f.value ? ' checked' : '') + '> ' + esc(f.label) + '</label>';
      }
      return '<label class="field"><span>' + esc(f.label) + '</span><input type="' + (f.type || 'text') +
        '" data-name="' + esc(f.name) + '" value="' + escAttr(f.value || '') + '" placeholder="' +
        escAttr(f.placeholder || '') + '"></label>';
    }).join('');
    openDialog({ title: title, html: html, okText: okText, onOk: function () { onOk(collectDialogValues()); } });
  }

  function openFormulaDialog(init, cb) {
    init = init || {};
    var html =
      '<div class="field"><span>LaTeX 源码</span><textarea id="fTex" spellcheck="false" placeholder="\\frac{a}{b}"></textarea></div>' +
      '<label class="chk"><input type="checkbox" id="fDisplay"> 块级公式</label>' +
      '<div class="field" style="margin-top:10px"><span>预览</span><div class="dlg-preview" id="fPrev"></div></div>';
    openDialog({
      title: init.title || '插入公式',
      html: html,
      okText: init.okText || '插入',
      onOk: function () {
        var tex = $('#fTex').value.trim();
        if (!tex) { toast('请输入 LaTeX 源码'); return false; }
        cb({ tex: tex, display: $('#fDisplay').checked });
      }
    });
    var ta = $('#fTex'), prev = $('#fPrev'), cbx = $('#fDisplay');
    ta.value = init.tex || '';
    cbx.checked = !!init.display;
    function upd() {
      var tex = ta.value.trim();
      prev.innerHTML = tex ? katexHTML(tex, cbx.checked)
        : '<span style="color:#9aa1ab">在此输入 LaTeX，例如 \\frac{a}{b}</span>';
    }
    ta.addEventListener('input', upd);
    cbx.addEventListener('change', upd);
    upd();
    ta.focus();
    ta.setSelectionRange(ta.value.length, ta.value.length);
  }

  function openDetail(no) {
    var rec = ITEM[no];
    if (!rec) return;
    var it = rec.item, sec = rec.section;
    var html = '<dl class="detail-grid">' +
      '<dt>项号</dt><dd>' + esc(it.no) + '</dd>' +
      '<dt>符号</dt><dd class="detail-sym">' + katexHTML(it.tex, !!it.disp) + '</dd>' +
      (it.apptex ? '<dt>应用</dt><dd class="detail-sym">' + katexHTML(it.apptex, false) + '</dd>'
        : (it.app ? '<dt>应用</dt><dd>' + esc(it.app) + '</dd>' : '')) +
      '<dt>意义</dt><dd>' + esc(it.name) + '</dd>' +
      (it.remark ? '<dt>备注</dt><dd>' + esc(it.remark) + '</dd>' : '') +
      '<dt>LaTeX</dt><dd><span class="detail-tex">' + esc(it.tex) + '</span></dd>' +
      (it.apptex ? '<dt>应用 LaTeX</dt><dd><span class="detail-tex">' + esc(it.apptex) + '</span></dd>' : '') +
      (it.texalt ? '<dt>通用写法</dt><dd><span class="detail-tex">' + esc(it.texalt) + '</span></dd>' : '') +
      (it.note ? '<dt>说明</dt><dd>' + esc(it.note) + '</dd>' : '') +
      '<dt>章节</dt><dd>' + esc(sec.title) + '</dd></dl>' +
      '<div class="detail-actions">' +
      '<button type="button" data-ins="katex">插入渲染公式</button>' +
      '<button type="button" data-ins="tex">插入 LaTeX</button>' +
      '<button type="button" data-ins="uni">插入 Unicode</button>' +
      '<button type="button" data-ins="entity">插入 HTML 实体</button>' +
      '<button type="button" data-ins="mathml">插入 MathML</button>' +
      (it.apptex ? '<button type="button" data-ins="app">插入应用示例</button>' : '') +
      (it.texalt ? '<button type="button" data-ins="texalt">插入通用 LaTeX</button>' : '') +
      '</div>';
    openDialog({
      title: '符号详情 · ' + it.no, html: html, okText: '关闭', hideCancel: true,
      ctx: { item: it }, onOk: function () { }
    });
  }

  /* ───────────────────────── 模式切换 ───────────────────────── */
  function setMode(m) {
    state.mode = m;
    if (m !== 'table') state.lastEditor = m;
    $$('#modeTabs button').forEach(function (b) { b.classList.toggle('active', b.dataset.mode === m); });
    $$('.mode').forEach(function (el) { el.classList.toggle('active', el.dataset.mode === m); });
    updateHint();
    saveLater();
  }
  function updateHint() {
    $('#insertHint').innerHTML = '插入到：<b>' + esc(TARGET_LABEL[currentTarget()]) + '</b>';
    renderStdTable();
  }

  /* ───────────────────────── 渲染刷新 ───────────────────────── */
  var mdRaf = null;
  function refreshMd() {
    cancelAnimationFrame(mdRaf);
    mdRaf = requestAnimationFrame(function () {
      els.mdPreview.innerHTML = renderMarkdown(els.md.value);
    });
  }

  function refreshTex() {
    var tex = els.tex.value.trim();
    if (!tex) {
      els.texPreview.innerHTML = '<span style="color:#9aa1ab">在左侧输入 LaTeX 公式</span>';
      els.texError.hidden = true;
      els.texOut.textContent = '';
      return;
    }
    try {
      els.texPreview.innerHTML = window.katex.renderToString(tex, {
        displayMode: state.texDisplay, throwOnError: true, strict: false
      });
      els.texError.hidden = true;
    } catch (e) {
      els.texPreview.innerHTML = '';
      els.texError.hidden = false;
      els.texError.textContent = e.message;
    }
    els.texOut.textContent = state.texOutKind === 'mathml'
      ? mathML(tex, state.texDisplay) : katexHTML(tex, state.texDisplay);
  }

  /* ───────────────────────── Markdown 工具栏 ───────────────────────── */
  function mdAction(action) {
    var ta = els.md;
    switch (action) {
      case 'bold': wrapSelection(ta, '**', '**', '加粗文字'); break;
      case 'italic': wrapSelection(ta, '*', '*', '斜体文字'); break;
      case 'code': wrapSelection(ta, '`', '`', '代码'); break;
      case 'ul': prefixLines(ta, '- '); break;
      case 'ol': prefixLines(ta, '1. '); break;
      case 'hr': insertAtCursor(ta, '\n---\n'); break;
      case 'table':
        insertAtCursor(ta, '\n| 列 1 | 列 2 | 列 3 |\n| --- | --- | --- |\n|  |  |  |\n');
        break;
      case 'link':
        openFieldsDialog('插入链接', [
          { name: 'text', label: '链接文字', value: '' },
          { name: 'url', label: '地址', type: 'url', value: 'https://' }
        ], function (v) {
          if (!v.url) return;
          insertAtCursor(ta, '[' + (v.text || v.url) + '](' + v.url + ')');
        });
        break;
      case 'image':
        openFieldsDialog('插入图片', [
          { name: 'url', label: '图片地址', type: 'url', value: '' },
          { name: 'alt', label: '替代文字', value: '' }
        ], function (v) {
          if (!v.url) return;
          insertAtCursor(ta, '![' + (v.alt || '') + '](' + v.url + ')');
        });
        break;
      case 'inline-math': wrapSelection(ta, '$', '$', 'x^{2}'); break;
      case 'block-math': wrapSelection(ta, '\n$$', '$$\n', '\\int_{a}^{b} f(x)\\,\\mathrm{d}x'); break;
      case 'formula':
        openFormulaDialog({}, function (r) {
          insertAtCursor(ta, r.display ? '\n$$' + r.tex + '$$\n' : '$' + r.tex + '$');
        });
        break;
    }
  }

  /* ───────────────────────── HTML 编辑器 ───────────────────────── */
  function exec(cmd, val) {
    els.htmlEditor.focus();
    document.execCommand(cmd, false, val === undefined ? null : val);
    syncHtmlSource();
    saveLater();
  }

  function nodeFromHTML(html) {
    var d = document.createElement('div');
    d.innerHTML = html;
    return d.firstChild;
  }

  function makeTableNode(rows, cols, header) {
    var html = '<table>';
    if (header) {
      html += '<thead><tr>';
      for (var c = 0; c < cols; c++) html += '<th>标题 ' + (c + 1) + '</th>';
      html += '</tr></thead>';
    }
    html += '<tbody>';
    for (var r = 0; r < rows; r++) {
      html += '<tr>';
      for (var c2 = 0; c2 < cols; c2++) html += '<td>&nbsp;</td>';
      html += '</tr>';
    }
    html += '</tbody></table>';
    return nodeFromHTML(html);
  }

  function htmlInsertAction(action) {
    switch (action) {
      case 'hr': insertNodeAtCaret(nodeFromHTML('<hr>')); break;
      case 'br': insertNodeAtCaret(document.createElement('br')); break;
      case 'nbsp': insertNodeAtCaret(document.createTextNode('\u00a0')); break;
      case 'ul': exec('insertUnorderedList'); break;
      case 'ol': exec('insertOrderedList'); break;
      case 'quote': exec('formatBlock', 'BLOCKQUOTE'); break;
      case 'sup': exec('superscript'); break;
      case 'sub': exec('subscript'); break;
      case 'code':
        insertNodeAtCaret(nodeFromHTML('<pre><code>// 代码</code></pre>'));
        break;
      case 'link':
        openFieldsDialog('插入链接', [
          { name: 'text', label: '链接文字', value: '' },
          { name: 'url', label: '地址', type: 'url', value: 'https://' }
        ], function (v) {
          if (!v.url) return;
          var a = document.createElement('a');
          a.href = v.url;
          a.textContent = v.text || v.url;
          insertNodeAtCaret(a);
        });
        break;
      case 'image':
        openFieldsDialog('插入图片', [
          { name: 'url', label: '图片地址', type: 'url', value: '' },
          { name: 'alt', label: '替代文字', value: '' },
          { name: 'width', label: '宽度（px，可空）', type: 'number', value: '' }
        ], function (v) {
          if (!v.url) return;
          var img = document.createElement('img');
          img.src = v.url;
          img.alt = v.alt || '';
          if (v.width) img.width = parseInt(v.width, 10) || 0;
          insertNodeAtCaret(img);
        });
        break;
      case 'table':
        openFieldsDialog('插入表格', [
          { name: 'rows', label: '行数', type: 'number', value: '3' },
          { name: 'cols', label: '列数', type: 'number', value: '3' },
          { name: 'header', label: '包含表头行', type: 'checkbox', value: true }
        ], function (v) {
          var rows = Math.max(1, Math.min(20, parseInt(v.rows, 10) || 3));
          var cols = Math.max(1, Math.min(12, parseInt(v.cols, 10) || 3));
          insertNodeAtCaret(makeTableNode(rows, cols, v.header));
        });
        break;
    }
  }

  /* ───────────────────────── 复制 / 导出 ───────────────────────── */
  function copyText(text, okMsg) {
    function fallback() {
      var ta = document.createElement('textarea');
      ta.value = text;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      try { document.execCommand('copy'); toast(okMsg || '已复制'); }
      catch (e) { toast('复制失败，请手动选择复制'); }
      ta.remove();
    }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(function () { toast(okMsg || '已复制'); }, fallback);
    } else fallback();
  }

  function download(text, name, mime) {
    var blob = new Blob([text], { type: mime });
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.href = url;
    a.download = name;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
    toast('已下载 ' + name);
  }

  function standaloneHtml(body, title) {
    return '<!doctype html>\n<html lang="zh-CN">\n<head>\n<meta charset="utf-8">\n<title>' + esc(title) +
      '</title>\n<link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/katex@0.19.1/dist/katex.min.css">\n' +
      '<style>body{max-width:820px;margin:40px auto;padding:0 20px;font:16px/1.8 -apple-system,"PingFang SC","Microsoft YaHei",sans-serif;color:#1f2328}' +
      'table{border-collapse:collapse}th,td{border:1px solid #ddd;padding:6px 12px}' +
      'pre{background:#0f172a;color:#e2e8f0;padding:12px;border-radius:6px;overflow:auto}' +
      'code{font-family:ui-monospace,Menlo,Consolas,monospace}' +
      '.math-display{display:block;text-align:center;margin:1em 0;overflow-x:auto}</style>\n</head>\n<body>\n' +
      body + '\n</body>\n</html>\n';
  }

  function exportContent(kind) {
    if (kind === 'md') {
      return { text: els.md.value, name: 'gb3102-note.md', mime: 'text/markdown;charset=utf-8' };
    }
    if (kind === 'tex') {
      var body = els.tex.value.trim();
      var doc = '\\documentclass[11pt]{article}\n\\usepackage{amsmath,amssymb,bm}\n\\begin{document}\n' +
        (state.texDisplay ? '\\[\n' + body + '\n\\]\n' : '$' + body + '$') + '\n\\end{document}\n';
      return { text: doc, name: 'gb3102-formula.tex', mime: 'text/x-tex;charset=utf-8' };
    }
    var mode = currentTarget();
    var inner = mode === 'md' ? renderMarkdown(els.md.value)
      : mode === 'html' ? els.htmlEditor.innerHTML.replace(/\scontenteditable="false"/g, '')
        : mathNodeHTML(els.tex.value.trim(), state.texDisplay);
    return {
      text: standaloneHtml(inner, 'GB 3102.11-1993 公式'),
      name: 'gb3102-formula.html',
      mime: 'text/html;charset=utf-8'
    };
  }

  /* ───────────────────────── 初始化 ───────────────────────── */
  function buildStaticUI() {
    DATA.sections.forEach(function (sec) {
      sec.items.forEach(function (it) { ITEM[it.no] = { item: it, section: sec }; });
    });

    // 速查表章节筛选
    $('#tableSection').innerHTML = '<option value="">全部章节</option>' +
      DATA.sections.map(function (s) {
        return '<option value="' + esc(s.id) + '">' + esc(s.title) + '</option>';
      }).join('');

    // HTML 编辑器：GB 符号下拉（按章节分组）
    var html = '<option value="">插入 GB 符号…</option>';
    DATA.sections.forEach(function (sec) {
      html += '<optgroup label="' + esc(sec.title) + '">';
      sec.items.forEach(function (it) {
        var sym = String(it.uni || '').replace(/\s+/g, ' ').slice(0, 12);
        var nm = String(it.name || '').split('\n')[0].slice(0, 20);
        html += '<option value="' + esc(it.no) + '">' + esc(sym + ' · ' + nm) + '</option>';
      });
      html += '</optgroup>';
    });
    $('#htmlSymbol').innerHTML = html;

    // 公式模板
    $('#tplList').innerHTML = TEMPLATES.map(function (t, i) {
      return '<button type="button" class="tpl" data-tpl="' + i + '" title="' + escAttr(t.tex) + '">' +
        '<span class="tpl-name">' + esc(t.name) + '</span>' +
        '<span class="tpl-tex">' + katexHTML(t.tex, false) + '</span></button>';
    }).join('');
    $('#htmlTpl').innerHTML = '<option value="">插入公式模板…</option>' +
      TEMPLATES.map(function (t, i) { return '<option value="' + i + '">' + esc(t.name) + '</option>'; }).join('');
  }

  function bindEvents() {
    // 模式切换
    $('#modeTabs').addEventListener('click', function (e) {
      var b = e.target.closest('button[data-mode]');
      if (b) setMode(b.dataset.mode);
    });

    // 左侧符号库
    $('#symSearch').addEventListener('input', renderSymbolList);
    $('#fmtSel').addEventListener('change', function () { state.fmt = this.value; saveLater(); });
    $('#useApp').addEventListener('change', function () { state.useApp = this.checked; saveLater(); });
    $('#symList').addEventListener('click', function (e) {
      var info = e.target.closest('.sym-info');
      if (info) { openDetail(info.dataset.info); return; }
      var item = e.target.closest('.sym-item');
      if (item && ITEM[item.dataset.no]) insertItem(ITEM[item.dataset.no].item);
    });
    $('#symList').addEventListener('keydown', function (e) {
      if (e.key !== 'Enter' && e.key !== ' ') return;
      var item = e.target.closest('.sym-item');
      if (!item || e.target.closest('.sym-info')) return;
      e.preventDefault();
      if (ITEM[item.dataset.no]) insertItem(ITEM[item.dataset.no].item);
    });

    // Markdown
    els.md.addEventListener('input', function () { refreshMd(); saveLater(); });
    $('#mdToolbar').addEventListener('click', function (e) {
      var b = e.target.closest('button[data-md]');
      if (b) mdAction(b.dataset.md);
    });
    $('#mdBlock').addEventListener('change', function () {
      if (this.value) { prefixLines(els.md, this.value + ' '); this.value = ''; }
    });
    $('#mdCopyHtml').addEventListener('click', function () {
      copyText(renderMarkdown(els.md.value), '已复制渲染后的 HTML');
    });
    $('#mdToHtml').addEventListener('click', function () {
      els.htmlEditor.innerHTML = renderMarkdown(els.md.value);
      syncHtmlSource();
      setMode('html');
      toast('已载入 HTML 编辑器（原内容被替换）');
    });

    // LaTeX 公式
    els.tex.addEventListener('input', function () { refreshTex(); saveLater(); });
    $$('input[name="texDisplay"]').forEach(function (r) {
      r.addEventListener('change', function () {
        if (this.checked) { state.texDisplay = this.value === '1'; refreshTex(); saveLater(); }
      });
    });
    $('#texOutKind').addEventListener('change', function () { state.texOutKind = this.value; refreshTex(); });
    $('#tplList').addEventListener('click', function (e) {
      var b = e.target.closest('.tpl');
      if (!b) return;
      els.tex.value = TEMPLATES[+b.dataset.tpl].tex;
      refreshTex();
      saveLater();
    });
    $('#texCopyTex').addEventListener('click', function () { copyText(els.tex.value, '已复制 LaTeX'); });
    $('#texCopyOut').addEventListener('click', function () { copyText(els.texOut.textContent, '已复制'); });
    $('#texClear').addEventListener('click', function () { els.tex.value = ''; refreshTex(); saveLater(); });
    $('#texToMd').addEventListener('click', function () {
      var tex = els.tex.value.trim();
      if (!tex) { toast('公式为空'); return; }
      els.md.value += (els.md.value && !/\n$/.test(els.md.value) ? '\n' : '') +
        (state.texDisplay ? '\n$$' + tex + '$$\n' : '$' + tex + '$');
      refreshMd();
      setMode('md');
      toast('已插入到 Markdown 末尾');
    });
    $('#texToHtml').addEventListener('click', function () {
      var tex = els.tex.value.trim();
      if (!tex) { toast('公式为空'); return; }
      setMode('html');
      insertNodeAtCaret(makeMathNode(tex, state.texDisplay));
      toast('已插入到 HTML 编辑器');
    });

    // HTML 编辑器
    $('#htmlToolbar').addEventListener('click', function (e) {
      var b = e.target.closest('button[data-cmd]');
      if (b) exec(b.dataset.cmd);
    });
    $('#htmlBlock').addEventListener('change', function () {
      if (this.value) { exec('formatBlock', this.value.toUpperCase()); this.value = ''; }
    });
    $('#htmlInsert').addEventListener('change', function () {
      if (this.value) { htmlInsertAction(this.value); this.value = ''; }
    });
    $('#htmlSymbol').addEventListener('change', function () {
      var no = this.value;
      this.value = '';
      if (no && ITEM[no]) insertItem(ITEM[no].item);
    });
    $('#htmlTpl').addEventListener('change', function () {
      var i = this.value;
      this.value = '';
      if (i === '') return;
      var t = TEMPLATES[+i];
      insertNodeAtCaret(makeMathNode(t.tex, true));
      toast('已插入模板：' + t.name);
    });
    $('#htmlFormula').addEventListener('click', function () {
      openFormulaDialog({}, function (r) { insertNodeAtCaret(makeMathNode(r.tex, r.display)); });
    });
    els.htmlEditor.addEventListener('input', function () { syncHtmlSource(); saveLater(); });
    els.htmlSource.addEventListener('input', function () {
      els.htmlEditor.innerHTML = els.htmlSource.value;
      saveLater();
    });
    els.htmlEditor.addEventListener('click', function (e) {
      var m = e.target.closest && e.target.closest('.math');
      if (!m || !m.getAttribute('data-tex')) return;
      openFormulaDialog({
        title: '编辑公式', okText: '更新',
        tex: m.getAttribute('data-tex'), display: m.getAttribute('data-display') === '1'
      }, function (r) {
        var node = makeMathNode(r.tex, r.display);
        m.parentNode.replaceChild(node, m);
        syncHtmlSource();
        saveLater();
      });
    });
    $('#htmlCopySrc').addEventListener('click', function () { copyText(els.htmlSource.value, '已复制 HTML 源码'); });
    $('#htmlToMd').addEventListener('click', function () {
      var md = htmlToMarkdown(els.htmlEditor.innerHTML);
      openDialog({
        title: 'HTML → Markdown',
        html: '<div class="field"><span>转换结果（可编辑）</span>' +
          '<textarea id="mdConv" style="min-height:220px">' + esc(md) + '</textarea></div>' +
          '<div class="detail-actions"><button type="button" data-dlg-act="copy-md">复制</button></div>',
        okText: '载入 Markdown 工作区',
        onOk: function () {
          els.md.value = $('#mdConv').value;
          refreshMd();
          setMode('md');
          toast('已载入 Markdown 工作区（原内容被替换）');
        }
      });
    });

    // 速查表
    $('#tableSearch').addEventListener('input', renderStdTable);
    $('#tableSection').addEventListener('change', renderStdTable);
    $('#stdTable').addEventListener('click', function (e) {
      var tr = e.target.closest('tr[data-no]');
      if (tr && ITEM[tr.dataset.no]) insertItem(ITEM[tr.dataset.no].item);
    });

    // 顶栏
    $('#btnCopy').addEventListener('click', function () {
      var c = exportContent($('#exportSel').value);
      copyText(c.text, '已复制 ' + c.name);
    });
    $('#btnDownload').addEventListener('click', function () {
      var c = exportContent($('#exportSel').value);
      download(c.text, c.name, c.mime);
    });
    $('#btnReset').addEventListener('click', function () {
      openDialog({
        title: '重置示例',
        html: '<p style="margin:0;color:#6b7280">三个工作区的内容都会被恢复为示例内容，确定继续？</p>',
        okText: '重置',
        onOk: function () {
          els.md.value = SAMPLE_MD;
          els.tex.value = SAMPLE_TEX;
          els.htmlEditor.innerHTML = SAMPLE_HTML;
          syncHtmlSource();
          refreshMd();
          refreshTex();
          save();
          toast('已重置为示例内容');
        }
      });
    });

    // 对话框
    $('#dlgForm').addEventListener('submit', function (e) {
      e.preventDefault();
      var fn = dlgOnOk;
      if (fn && fn() === false) return;
      dlgOnOk = null;
      closeDialog();
    });
    $('#dlgCancel').addEventListener('click', closeDialog);
    $('#dlgBody').addEventListener('click', function (e) {
      var ins = e.target.closest('[data-ins]');
      if (ins && dlgCtx.item) {
        var it = dlgCtx.item, kind = ins.dataset.ins;
        if (kind === 'app') {
          insertCustom(it, it.apptex, plain(it.app), false, state.fmt);
        } else if (kind === 'texalt') {
          insertCustom(it, it.texalt, it.uni, !!it.disp, 'tex');
        } else {
          insertCustom(it, it.tex, it.uni, !!it.disp, kind);
        }
        closeDialog();
        return;
      }
      var act = e.target.closest('[data-dlg-act]');
      if (act && act.dataset.dlgAct === 'copy-md') {
        var ta = $('#mdConv');
        if (ta) copyText(ta.value, '已复制 Markdown');
      }
    });
  }

  function init() {
    els = {
      md: $('#mdInput'), mdPreview: $('#mdPreview'),
      tex: $('#texInput'), texPreview: $('#texPreview'), texError: $('#texError'), texOut: $('#texOut'),
      htmlEditor: $('#htmlEditor'), htmlSource: $('#htmlSource')
    };
    buildStaticUI();

    var saved = restore();
    if (saved) {
      state.mode = saved.mode || state.mode;
      state.fmt = saved.fmt || state.fmt;
      state.useApp = !!saved.useApp;
      state.lastEditor = saved.lastEditor || state.lastEditor;
      state.texDisplay = saved.texDisplay !== false;
      state.texOutKind = saved.texOutKind || state.texOutKind;
      els.md.value = typeof saved.md === 'string' ? saved.md : SAMPLE_MD;
      els.tex.value = typeof saved.tex === 'string' ? saved.tex : SAMPLE_TEX;
      els.htmlEditor.innerHTML = typeof saved.html === 'string' && saved.html ? saved.html : SAMPLE_HTML;
    } else {
      els.md.value = SAMPLE_MD;
      els.tex.value = SAMPLE_TEX;
      els.htmlEditor.innerHTML = SAMPLE_HTML;
    }
    syncHtmlSource();

    $('#fmtSel').value = state.fmt;
    $('#useApp').checked = state.useApp;
    $('#texOutKind').value = state.texOutKind;
    $$('input[name="texDisplay"]').forEach(function (r) {
      r.checked = (r.value === '1') === state.texDisplay;
    });

    bindEvents();
    renderSymbolList();
    renderStdTable();
    refreshMd();
    refreshTex();
    setMode(state.mode);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
