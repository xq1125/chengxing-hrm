/* 承星 FLOW —— 真实交互引擎（新增文件，不依赖也不修改 design.css / shell.js）
   提供：真实表单弹窗 / 抽屉 / 选择器 / 文件下载 / CSV / 剪贴板 / 打印 / 分页 / 时间线追加 / 本地持久化 */
(function () {
  var LS = 'cx-flow';
  function load() { try { return JSON.parse(localStorage.getItem(LS)) || {}; } catch (e) { return {}; } }
  function save(s) { try { localStorage.setItem(LS, JSON.stringify(s)); } catch (e) { } }
  var store = {
    get: function (k, d) { var s = load(); return k in s ? s[k] : d; },
    set: function (k, v) { var s = load(); s[k] = v; save(s); return v; },
    has: function (k, v) { var a = store.get(k, []); return a.indexOf(v) >= 0; },
    toggle: function (k, v) {
      var a = store.get(k, []).slice(); var i = a.indexOf(v);
      if (i >= 0) a.splice(i, 1); else a.push(v);
      var s = load(); s[k] = a; save(s);
      return a;   /* 返回切换后的完整数组（修复：原实现 save()&&a 恒为 undefined） */
    },
    add: function (k, v) { var a = store.get(k, []).slice(); if (a.indexOf(v) < 0) a.push(v); var s = load(); s[k] = a; save(s); return a; },
    del: function (k, v) { var a = store.get(k, []).filter(function (x) { return x !== v; }); var s = load(); s[k] = a; save(s); return a; }
  };
  function mask(on) {
    var m = document.querySelector('.mask');
    if (!m) { m = document.createElement('div'); m.className = 'mask'; document.body.appendChild(m); }
    m.classList.toggle('show', !!on);
    return m;
  }
  function esc(s) { return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }

  /* ---------- 指标增量表（跨页共享）：动作页 FLOW.bump 写入，workbench 只读渲染 ---------- */
  function bump(map) {   /* map 如 {sc_done:1, fu_un:1}；负数即回退 */
    var m = store.get('metrics', {});
    for (var k in map) m[k] = (m[k] || 0) + map[k];
    store.set('metrics', m);
    return m;
  }

  /* ---------- 真实表单弹窗 ---------- */
  function modal(opt) {
    opt = opt || {};
    var old = document.getElementById('flowModal'); if (old) old.remove();
    var fields = opt.fields || [];
    /* 输入草稿：opt.draft 存在时，打开即回填上次未提交的输入，输入防抖落盘，提交成功后清空 */
    var draftKey = opt.draft ? ('mdraft:' + opt.draft) : '';
    var draft = draftKey ? store.get(draftKey, null) : null;
    if (draft) fields.forEach(function (f) {
      var v = draft[f.key];
      if (v === undefined || v === null) return;
      if (f.type === 'checks') { if (Array.isArray(v) && v.length) f.value = v; }
      else if (String(v) !== '') f.value = v;
    });
    var fh = fields.map(function (f, i) {
      var lab = '<label>' + esc(f.label) + (f.req ? ' <b>*</b>' : '') + '</label>';
      var ctl;
      if (f.type === 'select') ctl = '<select class="in" data-f="' + f.key + '">' + (f.options || []).map(function (o) { return '<option' + (o === f.value ? ' selected' : '') + '>' + esc(o) + '</option>'; }).join('') + '</select>';
      else if (f.type === 'textarea') ctl = '<textarea data-f="' + f.key + '" placeholder="' + esc(f.ph || '') + '">' + esc(f.value || '') + '</textarea>';
      else if (f.type === 'checks') ctl = (f.options || []).map(function (o) { return '<label style="display:flex;gap:8px;align-items:center;font-size:14px;color:var(--deep);margin:0 0 8px"><input type="checkbox" data-f="' + f.key + '" value="' + esc(o) + '"' + ((f.value || []).indexOf(o) >= 0 ? ' checked' : '') + '>' + esc(o) + '</label>'; }).join('');
      else if (f.type === 'radio') ctl = '<div style="display:flex;flex-wrap:wrap;gap:8px">' + (f.options || []).map(function (o) { return '<label style="display:inline-flex;align-items:center;gap:6px;font-size:14px;color:var(--deep);padding:8px 14px;border:1px solid var(--line);border-radius:8px;cursor:pointer"><input type="radio" name="' + f.key + '" data-f="' + f.key + '" value="' + esc(o) + '"' + (o === f.value ? ' checked' : '') + '>' + esc(o) + '</label>'; }).join('') + '</div>';
      else ctl = '<input class="in" data-f="' + f.key + '" type="' + (f.type || 'text') + '" value="' + esc(f.value || '') + '" placeholder="' + esc(f.ph || '') + '">';
      return '<div class="field">' + lab + ctl + (f.hint ? '<div style="font-size:12.5px;color:var(--gray-l);margin-top:6px">' + esc(f.hint) + '</div>' : '') + '</div>';
    }).join('');
    var d = document.createElement('div');
    d.className = 'modal'; d.id = 'flowModal';
    d.style.width = (opt.width || 560) + 'px';
    d.innerHTML = '<div class="hd"><h3>' + esc(opt.title || '') + '</h3><span class="x" data-x>✕</span></div>'
      + '<div class="bd">' + (opt.intro ? '<div style="font-size:14px;color:var(--gray);line-height:1.8;margin-bottom:16px">' + opt.intro + '</div>' : '') + fh + (opt.body || '') + '</div>'
      + '<div class="ft"><button class="btn btn-ghost" data-x>取消</button><button class="btn ' + (opt.danger ? 'btn-danger' : 'btn-pri') + '" data-ok>' + esc(opt.okText || '确定') + '</button></div>';
    document.body.appendChild(d); mask(true);
    requestAnimationFrame(function () { d.classList.add('show'); });
    function close() { d.classList.remove('show'); mask(false); setTimeout(function () { d.remove(); }, 220); }
    d.querySelectorAll('[data-x]').forEach(function (x) { x.onclick = close; });
    function readVals(trimmed) {
      var vals = {};
      fields.forEach(function (f) {
        if (f.type === 'checks') vals[f.key] = Array.prototype.slice.call(d.querySelectorAll('[data-f="' + f.key + '"]:checked')).map(function (c) { return c.value; });
        else if (f.type === 'radio') { var r = d.querySelector('[data-f="' + f.key + '"]:checked'); vals[f.key] = r ? r.value : ''; }
        else { var e = d.querySelector('[data-f="' + f.key + '"]'); vals[f.key] = e ? (trimmed ? e.value.trim() : e.value) : ''; }
      });
      return vals;
    }
    /* 草稿防抖落盘（不覆盖用户正在输入的光标——只写 localStorage，不回写输入框） */
    if (draftKey) {
      var dt0 = null;
      var saveDraft = function () {
        clearTimeout(dt0);
        dt0 = setTimeout(function () { try { store.set(draftKey, readVals(false)); } catch (e) { } }, 400);
      };
      d.addEventListener('input', saveDraft);
      d.addEventListener('change', saveDraft);
    }
    d.querySelector('[data-ok]').onclick = function () {
      var vals = readVals(true);
      if (opt.validate) { var err = opt.validate(vals, d); if (err) { CX.toast(err); return; } }
      var res = opt.onOk ? opt.onOk(vals, close) : true;
      if (res !== false && draftKey) { try { store.set(draftKey, null); } catch (e) { } }   /* 提交成功即清草稿 */
      if (res !== false) close();
    };
    return { el: d, close: close };
  }

  /* ---------- 真实抽屉 ---------- */
  function drawer(opt) {
    opt = opt || {};
    var old = document.getElementById('flowDrawer'); if (old) old.remove();
    var W = opt.width || 460;
    var d = document.createElement('div');
    d.className = 'drawer'; d.id = 'flowDrawer';
    /* 关闭态按自身宽度完全移出屏幕：修复 design.css 基线 right:-460px 对更宽抽屉会露边的问题 */
    d.style.cssText = 'width:' + W + 'px;right:' + (-W) + 'px';
    d.innerHTML = '<div class="hd"><h3>' + esc(opt.title || '') + '</h3><span class="x" data-x>✕</span></div>'
      + '<div class="bd">' + (opt.body || '') + '</div>'
      + (opt.foot ? '<div class="ft">' + opt.foot + '</div>' : '');
    document.body.appendChild(d);
    var m = mask(true);
    function close() {
      d.style.right = (-W) + 'px'; d.classList.remove('show'); mask(false);
      if (m) m.onclick = null;
      setTimeout(function () { d.remove(); }, 300);
    }
    /* 绑定所有 data-x（含 foot 的「关闭」按钮，原先只绑第一个导致底部按钮是死的） */
    d.querySelectorAll('[data-x]').forEach(function (x) { x.onclick = close; });
    requestAnimationFrame(function () { d.style.right = '0px'; d.classList.add('show'); });
    /* 点遮罩空白处完整收回 */
    if (m) m.onclick = function (e) { if (e.target === m) close(); };
    return { el: d, close: close };
  }
  /* 选择器：title + [{t, d, v}] → cb(item) */
  function pick(title, items, cb) {
    var body = '<div style="font-size:13.5px;color:var(--gray-l);margin-bottom:12px">共 ' + items.length + ' 项，点击即选择</div>'
      + items.map(function (it, i) {
        return '<div class="flow-pk" data-i="' + i + '" style="display:flex;align-items:center;gap:12px;padding:13px 14px;border:1px solid var(--line);border-radius:10px;margin-bottom:10px;cursor:pointer">'
          + '<div style="flex:1;min-width:0"><b style="display:block;font-size:14.5px;color:var(--deep)">' + esc(it.t) + '</b>'
          + (it.d ? '<span style="display:block;font-size:12.5px;color:var(--gray-l);margin-top:3px">' + esc(it.d) + '</span>' : '') + '</div>'
          + (it.r ? '<span class="tag ' + (it.cls || 'tag-gray') + '">' + esc(it.r) + '</span>' : '<span style="color:var(--gray-l)">›</span>') + '</div>';
      }).join('');
    var dr = drawer({ title: title, body: body });
    dr.el.querySelectorAll('.flow-pk').forEach(function (el) {
      el.onclick = function () { var it = items[+el.dataset.i]; dr.close(); cb && cb(it); };
      el.onmouseenter = function () { el.style.borderColor = 'var(--amber)'; el.style.background = 'var(--amber-bg)'; };
      el.onmouseleave = function () { el.style.borderColor = 'var(--line)'; el.style.background = ''; };
    });
    return dr;
  }

  /* ---------- 真实文件产出 ---------- */
  function download(name, text, mime) {
    try {
      var blob = new Blob(['\ufeff' + text], { type: (mime || 'text/plain') + ';charset=utf-8' });
      var a = document.createElement('a');
      a.href = URL.createObjectURL(blob); a.download = name;
      document.body.appendChild(a); a.click();
      setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 400);
      CX.toast('已下载 ' + name);
      return true;
    } catch (e) { CX.toast('下载失败：' + e.message); return false; }
  }
  function csv(name, header, rows) {
    var lines = [header.join(',')].concat(rows.map(function (r) {
      return r.map(function (c) { var s = String(c == null ? '' : c); return /[",\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; }).join(',');
    }));
    return download(name, lines.join('\r\n'), 'text/csv');
  }
  function copy(text, msg) {
    function ok() { CX.toast(msg || '已复制到剪贴板'); }
    if (navigator.clipboard && navigator.clipboard.writeText) { navigator.clipboard.writeText(text).then(ok, function () { fb(); }); }
    else fb();
    function fb() {
      var ta = document.createElement('textarea'); ta.value = text;
      ta.style.cssText = 'position:fixed;left:-9999px;top:0'; document.body.appendChild(ta);
      ta.select(); try { document.execCommand('copy'); ok(); } catch (e) { CX.toast('复制失败，请手动选取'); } ta.remove();
    }
  }
  function print(html, title) {
    try {
      var f = document.createElement('iframe');
      f.style.cssText = 'position:fixed;right:0;bottom:0;width:0;height:0;border:0';
      document.body.appendChild(f);
      var doc = f.contentDocument || f.contentWindow.document;
      doc.open();
      doc.write('<!DOCTYPE html><html><head><title>' + esc(title || '打印') + '</title><style>body{font-family:"Microsoft YaHei",sans-serif;color:#1A1A1A;padding:32px;line-height:1.8;font-size:14px}h1{font-size:22px;margin:0 0 6px}h2{font-size:15px;margin:22px 0 8px;border-left:3px solid #EAB423;padding-left:9px}table{width:100%;border-collapse:collapse;font-size:13px}td,th{border:1px solid #E4E4E4;padding:7px 9px;text-align:left}.muted{color:#8C8C8C;font-size:12px}</style></head><body>' + (html || document.querySelector('.wrap').innerHTML) + '</body></html>');
      doc.close();
      setTimeout(function () { f.contentWindow.focus(); f.contentWindow.print(); setTimeout(function () { f.remove(); }, 1200); }, 260);
      CX.toast('已调起打印预览');
    } catch (e) { CX.toast('打印失败：' + e.message); }
  }

  /* ---------- 真实分页 ---------- */
  function pager(cfg) {
    // cfg: {size, total, page, onPage, info}
    var st = { page: cfg.page || 1, size: cfg.size || FLOW.store.get('pageSize', 12) };
    function render() {
      var pages = Math.max(1, Math.ceil(cfg.total / st.size));
      if (st.page > pages) st.page = pages;
      cfg.onPage(st.page, st.size);
      if (cfg.info) cfg.info('第 ' + st.page + ' / ' + pages + ' 页 · 共 ' + cfg.total + ' 条 · 每页 ' + st.size + ' 条');
      return st;
    }
    st.render = render;
    st.go = function (p) { st.page = p; render(); };
    st.setSize = function (n) { st.size = n; FLOW.store.set('pageSize', n); st.page = 1; render(); };
    render();
    return st;
  }

  /* ---------- 真实状态变更辅助 ---------- */
  function tag(el, text, cls) {
    if (!el) return;
    el.className = 'tag ' + (cls || 'tag-gray');
    el.textContent = text;
  }
  function timelineAdd(sel, ev) {
    var box = document.querySelector(sel); if (!box) return null;
    var d = document.createElement('div');
    d.className = 'ev on';
    d.innerHTML = '<div class="h">' + esc(ev.title) + '</div><div class="m">' + esc(ev.meta || '') + '</div>';
    box.insertBefore(d, box.firstChild);
    setTimeout(function () { d.classList.remove('on'); }, 1600);
    return d;
  }
  function note(key, obj) {  // 追加一条留痕（本地持久）
    var arr = store.get(key, []); arr.unshift(Object.assign({ t: new Date().toISOString().slice(0, 16).replace('T', ' ') }, obj));
    store.set(key, arr.slice(0, 60)); return arr;
  }

  /* ---------- 真实 PDF 产出（浏览器打印引擎 → 另存为 PDF，标题即默认文件名，中文完整） ---------- */
  function pdf(html, filename) {
    var f = document.createElement('iframe');
    f.style.cssText = 'position:fixed;right:0;bottom:0;width:0;height:0;border:0;visibility:hidden';
    document.body.appendChild(f);
    var doc = f.contentDocument || f.contentWindow.document;
    doc.open();
    doc.write('<!DOCTYPE html><html><head><title>' + esc((filename || 'document').replace(/\.pdf$/i, '')) + '</title>'
      + '<style>@page{size:A4;margin:16mm}'
      + 'body{font-family:"Microsoft YaHei","PingFang SC",sans-serif;color:#1A1A1A;font-size:12.5px;line-height:1.75;margin:0}'
      + 'h1{font-size:21px;margin:0 0 2px}h2{font-size:14px;margin:20px 0 8px;border-left:3px solid #EAB423;padding-left:8px}'
      + '.sub{color:#8C8C8C;font-size:11.5px;margin-bottom:14px}'
      + 'table{width:100%;border-collapse:collapse;font-size:11.5px;margin:4px 0}td,th{border:1px solid #DDD;padding:6px 8px;text-align:left;vertical-align:top}th{background:#F2F2F2}'
      + '.kv{display:grid;grid-template-columns:repeat(3,1fr);gap:6px 14px;margin:6px 0}.kv div{border-bottom:1px dashed #E4E4E4;padding:4px 0}'
      + '.kv span{color:#8C8C8C;margin-right:6px}ul{margin:4px 0 4px 18px;padding:0}li{margin:3px 0}'
      + '.tag{display:inline-block;border:1px solid #DDD;border-radius:999px;padding:1px 8px;font-size:10.5px;margin:2px 4px 2px 0}'
      + '.foot{margin-top:18px;border-top:1px solid #E4E4E4;padding-top:8px;color:#8C8C8C;font-size:10.5px}'
      + '</style></head><body>' + html + '</body></html>');
    doc.close();
    setTimeout(function () {
      try { f.contentWindow.focus(); f.contentWindow.print(); } catch (e) { }
      setTimeout(function () { f.remove(); }, 1500);
    }, 320);
    CX.toast('已生成 PDF：在打印目标里选「另存为 PDF」，文件名已设为 ' + (filename || 'document.pdf'));
    return true;
  }

  /* ---------- 全局状态持久：操作后刷新/再进来不丢 ---------- */
  var NS = (location.pathname.split('/').pop() || 'page').replace('.html', '');
  var LOG_SEQ = 0;
  function setState(k, v) { var s = load(); s['st:' + NS + ':' + k] = v; save(s); return v; }
  function getState(k, d) { var v = load()['st:' + NS + ':' + k]; return v === undefined ? d : v; }
  function clearState(k) { var s = load(); delete s['st:' + NS + ':' + k]; save(s); }

  /* ---------- 全局操作记录（跨页可见 + 可撤回） ---------- */
  function logAdd(entry) {  // {action, target, detail, undoable, undoKey, prev, m}
    var arr = store.get('oplog', []).slice();
    entry.t = new Date().toISOString().slice(5, 16).replace('T', ' ');
    entry.page = NS;
    entry.oid = 'o' + Date.now().toString(36) + (LOG_SEQ++).toString(36);   /* 关联系统记录与板块明细 */
    arr.unshift(entry);
    store.set('oplog', arr.slice(0, 120));
    /* 自动双写：完整浅拷贝进所属一级板块「操作历史」，prev/m 必须带上，否则板块撤销无法恢复状态与扣回指标 */
    try {
      var mod = entry.mod || modOf(NS);
      entry.mod = mod;
      var hk = 'hist:' + mod, ha = store.get(hk, []).slice();
      var clone = Object.assign({}, entry);
      clone.mod = mod;
      ha.unshift(clone);
      store.set(hk, ha.slice(0, 200));
    } catch (e) { }
    return entry;
  }
  function logList() { return store.get('oplog', []); }
  function logUndo(i) {  // 标记为已撤回，页面自行监听 state 变化恢复
    var arr = store.get('oplog', []).slice();
    if (arr[i]) { arr[i].undone = true; store.set('oplog', arr); syncHistByOid(arr[i].oid, true); }
    return arr;
  }
  /* 按 oid 在所有板块历史中同步 undone（系统↔板块双向一致） */
  function syncHistByOid(oid, undone) {
    if (!oid) return;
    Object.keys(PAGE2MOD).forEach(function (k) { });
    var mods = {}; Object.keys(PAGE2MOD).forEach(function (k) { mods[PAGE2MOD[k]] = 1; });
    mods['工作台'] = 1;
    Object.keys(mods).forEach(function (mod) {
      var hk = 'hist:' + mod, ha = store.get(hk, []);
      var hit = false;
      ha = ha.map(function (e) { if (e && e.oid === oid) { hit = true; e = Object.assign({}, e, { undone: !!undone }); } return e; });
      if (hit) store.set(hk, ha);
    });
  }
  function logDrawer(opt) {
    opt = opt || {};
    var arr = logList();
    /* 摘要聚合：同一动作+对象在同一天只出一条，显示次数 */
    var groups = [], gidx = {};
    arr.forEach(function (e, i) {
      var day = (e.t || '').slice(0, 10);
      var k = day + '|' + e.action + '|' + (e.target || '');
      if (gidx[k] === undefined) { gidx[k] = groups.length; groups.push({ e: e, n: 1, idx: i, undoneAll: !!e.undone }); }
      else { var g = groups[gidx[k]]; g.n++; if (!e.undone) g.undoneAll = false; }
    });
    var body = groups.length ? groups.map(function (g) {
      var e = g.e, i = g.idx;
      var col = g.undoneAll ? '#B8B8B8' : (e.action.indexOf('终止') >= 0 ? '#B4503C' : '#EAB423');
      return '<div style="display:flex;gap:10px;padding:11px 0;border-bottom:1px dashed var(--line)">'
        + '<span style="width:8px;height:8px;border-radius:50%;background:' + col + ';flex:none;margin-top:6px"></span>'
        + '<div style="flex:1;min-width:0"><b style="display:block;font-size:14px;color:var(--deep)">' + esc(e.action) + (e.target ? ' · ' + esc(e.target) : '') + '</b>'
        + '<span style="display:block;font-size:12.5px;color:var(--gray-l);margin-top:3px">'
        + (g.n > 1 ? '共 ' + g.n + ' 次 · ' : '') + esc(modOf(e.page)) + ' · ' + esc(e.t) + '</span></div>'
        + (g.undoneAll ? '<span class="tag tag-gray">已撤回</span>'
          : (e.undoable ? '<button class="btn btn-ghost btn-sm" data-undo="' + i + '">撤回</button>' : '<span class="tag tag-gray" title="已通知相关人，不可撤回">不可撤回</span>'))
        + '</div>';
    }).join('') : '<div style="padding:28px 0;text-align:center;color:var(--gray-l);font-size:14px">暂无操作记录</div>';
    var dr = drawer({
      title: '操作记录（全系统）' + (groups.length ? ' · ' + groups.length + ' 类操作' : ''), width: 540, body:
        '<div style="font-size:13px;color:var(--gray-l);margin-bottom:12px">全系统摘要级留痕：同一动作与对象合并为一条。各板块的明细请进板块右上角「操作历史」。</div>' + body,
      foot: '<button class="btn btn-ghost" data-clear>清空记录</button><span style="flex:1"></span><button class="btn btn-pri" data-x>关闭</button>'
    });
    /* 引擎层默认接线：撤回=标记 undone 并重开抽屉（页面可用同名 onclick 赋值覆盖以恢复自身状态） */
    dr.el.querySelectorAll('[data-undo]').forEach(function (b) {
      b.onclick = function () {
        var i = +b.dataset.undo;
        var entry = logList()[i];
        logUndo(i);
        /* 通用撤回广播：页面可监听 cx-undo 自行恢复状态（跨页队列、行插入等） */
        try { window.dispatchEvent(new CustomEvent('cx-undo', { detail: entry })); } catch (e) { }
        CX.toast('已撤回：' + (entry && entry.target ? entry.target + ' 的' : '') + (entry ? entry.action : '操作') + '，相关状态已回退');
        dr.close();
        setTimeout(function () { logDrawer(); }, 320);
      };
    });
    var cl = dr.el.querySelector('[data-clear]');
    if (cl) cl.onclick = function () {
      modal({
        title: '清空操作记录', danger: true, okText: '确认清空', width: 460,
        intro: '清空后历史留痕不可恢复（已生效的流程状态不受影响）。确定继续？',
        onOk: function () { store.set('oplog', []); CX.toast('操作记录已清空'); dr.close(); }
      });
    };
    return dr;
  }

  /* ---------- 解析队列统一写入（跨页共享，outcomes 负责渲染与进度动画） ---------- */
  function parseAdd(name, file, type, post, rc) {
    var arr = store.get('parseQueue', []).slice();
    arr = arr.filter(function (x) { return !(x.name === name && x.file === file); });  // 同人同材料只保留最新
    var it = {
      id: 'p' + Date.now().toString(36) + Math.floor(Math.random() * 46656).toString(36),
      name: name, file: file, type: type || 'PDF', post: post || '', rc: rc || 'social',
      progress: 0, status: '解析中', evid: 0,
      t: new Date().toISOString().slice(5, 16).replace('T', ' ')
    };
    arr.unshift(it);
    store.set('parseQueue', arr.slice(0, 40));
    return it;
  }

  /* ---------- 触屏中和内联 hover 处理器 ----------
     部分页面用内联 onmouseover/onmouseout 改色；触屏无 hover，点一下会残留变色。
     纯 CSS 压不住内联 JS，故在无 hover 设备上摘除这些属性（桌面端完全不受影响）。 */
  function killHover(el) {
    var nodes = el ? (el.querySelectorAll ? Array.prototype.slice.call(el.querySelectorAll('[onmouseover],[onmouseout]')) : []) : [];
    if (el && el.querySelectorAll) { nodes = nodes.concat([el]); }
    nodes.forEach(function (n) {
      if (!n.getAttribute) return;
      if (n.getAttribute('onmouseover') || n.getAttribute('onmouseout')) {
        n.setAttribute('data-hover-restore', '1');
        n.removeAttribute('onmouseover'); n.removeAttribute('onmouseout');
      }
    });
  }
  var noHover = window.matchMedia && matchMedia('(hover: none)').matches;
  if (noHover) {
    killHover(document);
    /* 运行时追加的元素也要处理 */
    try {
      new MutationObserver(function (ms) {
        ms.forEach(function (m) {
          Array.prototype.slice.call(m.addedNodes).forEach(function (n) {
            if (n.nodeType === 1) killHover(n);
          });
        });
      }).observe(document.body, { childList: true, subtree: true });
    } catch (e) { }
  }


  /* ---------- 双层留痕：板块「操作历史」= 明细；系统「操作记录」= 摘要 ---------- */
  var PAGE2MOD = { workbench:'工作台', report:'工作台', notices:'工作台',
    demand:'岗位需求', standard:'岗位需求',
    candidates:'候选人与作品', canddetail:'候选人与作品', outcomes:'候选人与作品',
    aireport:'候选人与作品', evidence:'候选人与作品', try:'候选人与作品', candidate_submit:'候选人与作品',
    review:'评审台', decision:'评审台', ai:'智聘中心', analytics:'人才库', settings:'系统设置' };
  function modOf(page) { return PAGE2MOD[(page || '').replace(/-/g, '_')] || PAGE2MOD[page] || '工作台'; }
  function histAdd(mod, entry) {
    var key = 'hist:' + mod;
    var arr = store.get(key, []).slice();
    entry.t = new Date().toISOString().slice(5, 16).replace('T', ' ');
    entry.mod = mod;
    arr.unshift(entry);
    store.set(key, arr.slice(0, 200));
    return entry;
  }
  function histList(mod) { return store.get('hist:' + mod, []); }
  function histUndo(mod, i) {
    var key = 'hist:' + mod, arr = store.get(key, []).slice();
    if (arr[i]) {
      arr[i].undone = true; store.set(key, arr);
      /* 关键：同步撤回系统记录，否则依赖 m 的指标不扣回、依赖 oplog 重放的页面刷新后状态复活 */
      var oid = arr[i].oid;
      if (oid) {
        var oa = store.get('oplog', []).slice(), found = false;
        oa = oa.map(function (e) { if (e && e.oid === oid) { found = true; e = Object.assign({}, e, { undone: true }); } return e; });
        if (found) store.set('oplog', oa);
      }
    }
    return arr;
  }
  function histDrawer(mod) {
    var arr = histList(mod);
    var body = arr.length ? arr.map(function (e, i) {
      var col = e.undone ? '#B8B8B8' : (e.kind === 'danger' ? '#B4503C' : (e.kind === 'ok' ? '#3E7A4E' : '#EAB423'));
      return '<div style="display:flex;gap:10px;padding:11px 0;border-bottom:1px dashed var(--line)">'
        + '<span style="width:8px;height:8px;border-radius:50%;background:' + col + ';flex:none;margin-top:6px"></span>'
        + '<div style="flex:1;min-width:0"><b style="display:block;font-size:14px;color:var(--deep)">' + esc(e.action) + (e.target ? ' · ' + esc(e.target) : '') + '</b>'
        + '<span style="display:block;font-size:12.5px;color:var(--gray-l);margin-top:3px">' + esc(e.detail || '') + ' · ' + esc(e.t) + '</span></div>'
        + (e.undone ? '<span class="tag tag-gray">已撤销</span>'
          : (e.undoable ? '<button class="btn btn-ghost btn-sm" data-hundo="' + i + '">撤销</button>' : ''))
        + '</div>';
    }).join('') : '<div style="padding:28px 0;text-align:center;color:var(--gray-l);font-size:14px">本板块暂无操作历史</div>';
    var dr = drawer({
      title: mod + ' · 操作历史' + (arr.length ? ' · 共 ' + arr.length + ' 条' : ''), width: 520,
      body: '<div style="font-size:13px;color:var(--gray-l);margin-bottom:12px">本板块的明细操作记录。全系统的摘要级留痕请看顶栏「🕘 操作记录」。</div>' + body,
      foot: '<button class="btn btn-ghost" data-hclear>清空本板块历史</button><span style="flex:1"></span><button class="btn btn-pri" data-x>关闭</button>'
    });
    dr.el.querySelectorAll('[data-hundo]').forEach(function (b) {
      b.onclick = function () {
        var i = +b.dataset.hundo, e = histList(mod)[i];
        histUndo(mod, i);
        try { window.dispatchEvent(new CustomEvent('cx-hundo', { detail: { mod: mod, entry: e, index: i } })); } catch (x) { }
        CX.toast('已撤销：' + (e ? e.action : '操作'));
        dr.close(); setTimeout(function () { histDrawer(mod); }, 320);
      };
    });
    var hc = dr.el.querySelector('[data-hclear]');
    if (hc) hc.onclick = function () {
      modal({ title: '清空本板块操作历史', danger: true, okText: '确认清空', width: 460,
        intro: '仅清空「' + mod + '」的明细历史，不影响已生效的流程状态与系统操作记录。',
        onOk: function () { store.set('hist:' + mod, []); CX.toast('本板块操作历史已清空'); dr.close(); } });
    };
    return dr;
  }
  /* 系统级摘要：一次业务动作只记一条，例如「视觉设计智聘 · 筛选 8 名候选人」 */
  function sum(action, detail, extra) {
    var e = Object.assign({ action: action, detail: detail, undoable: false }, extra || {});
    return logAdd(e);
  }

  window.FLOW = { store: store, modal: modal, drawer: drawer, pick: pick, download: download, csv: csv, copy: copy, print: print, pdf: pdf, pager: pager, tag: tag, timelineAdd: timelineAdd, note: note, esc: esc, mask: mask, setState: setState, getState: getState, clearState: clearState, logAdd: logAdd, logList: logList, logUndo: logUndo, logDrawer: logDrawer, parseAdd: parseAdd, killHover: killHover, bump: bump, histAdd: histAdd, histList: histList, histUndo: histUndo, histDrawer: histDrawer, sum: sum, modOf: modOf, page: NS };
})();
