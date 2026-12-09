/* 承星 HRM 原型壳层：侧栏/顶栏注入 + 交互助手 */
(function () {
  const ICONS = {
    work: '<svg viewBox="0 0 24 24" fill="none" stroke="#5A6B7C" stroke-width="2"><path d="M3 10h18M5 6h14a1 1 0 0 1 1 1v12a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1z"/></svg>',
    job: '<svg viewBox="0 0 24 24" fill="none" stroke="#5A6B7C" stroke-width="2"><rect x="3" y="7" width="18" height="13" rx="2"/><path d="M8 7V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>',
    cand: '<svg viewBox="0 0 24 24" fill="none" stroke="#5A6B7C" stroke-width="2"><circle cx="12" cy="8" r="4"/><path d="M4 21c0-4 3.6-6 8-6s8 2 8 6"/></svg>',
    art: '<svg viewBox="0 0 24 24" fill="none" stroke="#5A6B7C" stroke-width="2"><path d="M4 19V5a2 2 0 0 1 2-2h9l5 5v11a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2z"/><path d="M14 3v6h6M8 13h8M8 17h5"/></svg>',
    rev: '<svg viewBox="0 0 24 24" fill="none" stroke="#5A6B7C" stroke-width="2"><circle cx="9" cy="8" r="3.4"/><path d="M3 20c0-3.4 2.7-5 6-5s6 1.6 6 5"/><path d="M17 8h5M17 12h5M17 16h3"/></svg>',
    data: '<svg viewBox="0 0 24 24" fill="none" stroke="#5A6B7C" stroke-width="2"><path d="M4 20V10M10 20V4M16 20v-8M21 20H3"/></svg>',
    search: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" width="15" height="15"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>',
  };
  // ===== 身份系统 =====
  const ROLES = { hr:{t:'HR 招聘负责人',who:'郑女生 · HR 负责人'}, hrbp:{t:'HRBP',who:'沈亦白 · HRBP'}, biz:{t:'业务经理',who:'张一鸣 · 业务经理'}, interviewer:{t:'面试官',who:'陈建宏 · 资深设计专家'} };
  let role = localStorage.getItem('cx-role') || 'hr';
  if (!ROLES[role]) role = 'hr';
  const isGuest = () => localStorage.getItem('cx-guest') === '1';   /* 游客一键体验标记（login.html 写入） */
  // ===== 六大模块导航（二级树按"内容不同才设子项"，按身份过滤） =====
  const NAV = [
    { t:'工作台', href:'workbench.html', ic:'work', keys:['workbench','report','notices'], roles:'all', kids:[] },
    { t:'岗位需求', href:'demand.html', ic:'job', keys:['demand','jobs','jobdetail','standard'], roles:['hr','hrbp','biz'], kids:[] },
    { t:'候选人与作品', href:'outcomes.html', ic:'cand', keys:['candidates','canddetail','outcomes','aireport','evidence'], roles:'all', kids:[
      { t:'作品档案', href:'outcomes.html', keys:['outcomes','canddetail','aireport','evidence'], roles:'all' },
      { t:'人员档案', href:'candidates.html', keys:['candidates'], roles:'all' },
    ]},
    { t:'评审台', href:'review.html', ic:'rev', keys:['review','decision'], roles:'all', kids:[] },
    { t:'智聘中心', href:'ai.html', ic:'art', keys:['ai'], roles:['hr','hrbp'], kids:[] },
    { t:'人才库', href:'analytics.html', ic:'data', keys:['analytics'], roles:['hr','hrbp','biz'], kids:[] },
  ];
  const PAGES = {
    workbench: ['工作台', '工作台', 'workbench.html'],
    report: ['工作台', '工作报告', 'workbench.html'],
    notices: ['工作台', '通知公告与使用说明', 'workbench.html'],
    demand: ['岗位需求', '岗位列表', 'demand.html'],
    jobs: ['岗位需求', '岗位列表', 'demand.html'],
    jobdetail: ['岗位需求', '岗位详情', 'demand.html'],
    standard: ['岗位需求', '能力标准共创', 'demand.html'],
    ai: ['智聘中心', '招聘执行', 'ai.html'],
    candidates: ['候选人与作品', '候选人列表', 'outcomes.html'],
    canddetail: ['候选人与作品', '候选人详情', 'outcomes.html'],
    outcomes: ['候选人与作品', '作品档案', 'outcomes.html'],
    aireport: ['候选人与作品', 'AI 成果解析报告', 'outcomes.html'],
    evidence: ['候选人与作品', '项目详情', 'outcomes.html'],
    try: ['候选人与作品', '成果评估试用', 'outcomes.html'],
    review: ['评审台', '评审管线', 'review.html'],
    decision: ['评审台', '招聘决策汇总', 'review.html'],
    analytics: ['人才库', '人才画像', 'analytics.html'],
    settings: ['个人设置', '账号与设置', 'settings.html'],
  };
  const active = document.body.dataset.page || 'workbench';
  const crumb = PAGES[active] || ['', ''];

  const side = document.createElement('aside');
  side.className = 'side';
  side.innerHTML = `
    <a href="index.html" class="logo" title="返回产品介绍页"><div class="logo-mark"></div><div><b>承星 HRM</b><span>CHENGXING · RESULT-FIRST HIRING</span></div></a>
    <nav class="nav">${NAV.filter(m => m.roles === 'all' || m.roles.includes(role)).map(m => {
      const kids = m.kids.filter(k => k.roles === 'all' || k.roles.includes(role));
      const curHash = location.hash.slice(1);
      const kidOn = k => k.keys.includes(active) && ((k.href.split('#')[1] || '') === curHash);
      return `<div class="navgrp">
        <a class="nparent${m.keys.includes(active) ? ' on' : ''}" href="${m.href}">${ICONS[m.ic]}<span>${m.t}</span>${kids.length ? '<i class="caret">›</i>' : ''}</a>
        ${kids.length ? `<div class="nkids">${kids.map(k => `<a class="nsub${kidOn(k) ? ' on' : ''}" href="${k.href}">${k.t}</a>`).join('')}</div>` : ''}
      </div>`;
    }).join('')}</nav>
    <div class="foot">承星系统设计 · v2.0</div>`;

  // ===== 视角系统（社招/校招全局切换） =====
  const VIEWS = { all:'全部', social:'社招', campus:'校招' };
  let view = localStorage.getItem('cx-view') || 'all';
  if (!VIEWS[view]) view = 'all';

  // ===== 组织信息（可在设置中修改，全站生效）=====
  const _now = new Date();
  const _realToday = _now.getFullYear() + '年' + (_now.getMonth() + 1) + '月' + _now.getDate() + '日';
  let ORG = { company: '承星科技有限公司', today: _realToday, me: '' };   /* 默认=打开系统当天 */
  try {
    const fs = JSON.parse(localStorage.getItem('cx-flow') || '{}');
    if (fs.org) {
      const _t = fs.org.today;
      ORG = Object.assign(ORG, fs.org);
      /* 日期只在用户显式改过时才允许覆盖；否则永远跟随打开系统当天，
         避免陈旧的存储值把顶栏日期钉在过去、与日历描边不一致 */
      if (!fs.org.todayExplicit) ORG.today = _realToday;
    }
  } catch (e) { }
  const top = document.createElement('header');
  top.className = 'top';
  top.innerHTML = `
    <div class="co">${ORG.company}<small>${ORG.today}</small></div>
    <div class="search">${ICONS.search}<input id="cxSearch" placeholder="搜索候选人 / 岗位 / 项目 / 任务" autocomplete="off" style="border:0;outline:0;background:transparent;font:inherit;color:var(--deep);width:100%"></div>
    <div class="seg" id="cxViewSeg" title="全局视角：切换后岗位需求、候选人、评审管线、智聘数据均按此过滤">
      ${Object.entries(VIEWS).map(([k, v]) => `<span class="segb${k === view ? ' on' : ''}" data-v="${k}">${v}</span>`).join('')}
    </div>
    <a class="ticon" href="try.html" title="成果试用"><span class="ti">✦</span></a>
    <span class="ticon" id="cxOpLogBtn" title="操作记录（全系统）" onclick="topOpLog()"><span class="ti">🕘</span></span>
    <span class="btn btn-ghost btn-sm" id="cxRoleChip" style="cursor:pointer;height:36px;padding:0 14px;font-size:14px">⇄ 切换身份</span>
    <div class="avatar" id="cxAvatar" style="cursor:pointer">${(ORG.me || ROLES[role].who).charAt(0)}</div>
    <div style="font-size:14px;color:var(--gray);cursor:pointer" id="cxWho">${ORG.me ? ORG.me + ' · ' + ROLES[role].t : ROLES[role].who}</div>`;
  const app = document.querySelector('.app');
  if (app) { app.prepend(side); const main = document.querySelector('.main'); main.prepend(top); }

  // 视角切换：写入本地并广播（页面监听 cx-view 事件过滤数据）
  const applyView = () => {
    document.querySelectorAll('[data-recruit]').forEach(r => {
      r.style.display = (view === 'all' || r.dataset.recruit === view) ? '' : 'none';
    });
  };
  document.querySelectorAll('#cxViewSeg .segb').forEach(b => b.onclick = () => {
    view = b.dataset.v; localStorage.setItem('cx-view', view);
    document.querySelectorAll('#cxViewSeg .segb').forEach(x => x.classList.toggle('on', x === b));
    CX.toast('已切换「' + VIEWS[view] + '」视角：岗位需求、候选人、评审与智聘数据随之过滤');
    applyView();
    window.dispatchEvent(new CustomEvent('cxview', { detail: view }));
  });
  // 加载期应用：刷新后视角依然生效（DOM 就绪后再跑一次，覆盖页面动态渲染的行）
  if (view !== 'all') { applyView(); setTimeout(applyView, 60); setTimeout(applyView, 300); }

  // ===== 真实搜索 =====
  const SEARCH = [
    {t:'张一可', d:'候选人 · 高级视觉设计师 · 业务评审中', k:'候选人', h:'canddetail.html'},
    {t:'王雨桐', d:'候选人 · 高级视觉设计师 · 待初筛', k:'候选人', h:'candidates.html'},
    {t:'陈思远', d:'候选人 · 高级视觉设计师 · 待初筛', k:'候选人', h:'candidates.html'},
    {t:'刘可欣', d:'候选人 · 高级视觉设计师 · 专业面试', k:'候选人', h:'candidates.html'},
    {t:'赵一凡', d:'候选人 · 高级视觉设计师 · 待初筛', k:'候选人', h:'candidates.html'},
    {t:'李承宇', d:'候选人 · 高级视觉设计师 · 待初筛', k:'候选人', h:'candidates.html'},
    {t:'高级视觉设计师', d:'岗位 · 品牌设计中心 · 招聘中 · 12 名候选人', k:'岗位', h:'demand.html'},
    {t:'产品经理', d:'岗位 · 产品部 · 招聘中 · 18 名候选人', k:'岗位', h:'demand.html'},
    {t:'内容运营', d:'岗位 · 市场部 · 招聘中 · 25 名候选人', k:'岗位', h:'demand.html'},
    {t:'前端工程师', d:'岗位 · 技术部 · 招聘中 · 20 名候选人', k:'岗位', h:'demand.html'},
    {t:'某品牌视觉升级', d:'项目 · 张一可 · 企业工作 · 已落地有成效', k:'项目', h:'evidence.html'},
    {t:'文创周边视觉延展', d:'项目 · 张一可 · 个人商业实践', k:'项目', h:'outcomes.html'},
    {t:'城市形象海报系列', d:'项目 · 陈思远 · 竞赛获奖', k:'项目', h:'outcomes.html'},
    {t:'待完成评审 · 张一可', d:'任务 · 业务评审 · 截止今日 18:00', k:'任务', h:'review.html'},
    {t:'待补充材料', d:'任务 · 刘可欣 · 落地证明', k:'任务', h:'outcomes.html'},
    {t:'AI 成果解析报告', d:'页面 · 作品与成果评估', k:'页面', h:'aireport.html'},
    {t:'岗位能力标准共创', d:'页面 · 岗位需求', k:'页面', h:'standard.html'},
    {t:'智聘中心 · 招聘执行与工作报告', d:'页面 · 智聘中心', k:'页面', h:'ai.html'},
    {t:'上传体验 · 分析我的成果', d:'页面 · 成果评估试用', k:'页面', h:'try.html'},
  ];
  const sc = document.getElementById('cxSearch');
  if (sc) {
    let panel;
    const close = () => { if (panel) { panel.remove(); panel = null; } };
    const doSearch = () => {
      const q = sc.value.trim(); close(); if (!q) return;
      const hits = SEARCH.filter(x => x.t.includes(q) || x.d.includes(q)).slice(0, 8);
      panel = document.createElement('div'); panel.className = 'sres show';
      panel.innerHTML = hits.length
        ? hits.map(x => `<div class="it"><div><b>${x.t}</b><span style="display:block">${x.d}</span></div><span class="k">${x.k}</span></div>`).join('')
        : '<div class="none">未找到与「' + q + '」相关的结果，试试：张一可 / 视觉 / 评审 / 项目名</div>';
      document.body.appendChild(panel);
      panel.querySelectorAll('.it').forEach((el, i) => el.onclick = () => { location.href = hits[i].h; });
    };
    sc.addEventListener('input', doSearch);
    sc.addEventListener('keydown', e => { if (e.key === 'Enter') { const q = sc.value.trim(); const hit = SEARCH.find(x => x.t.includes(q) || x.d.includes(q)); if (hit) location.href = hit.h; else CX.toast('未找到「' + q + '」'); } if (e.key === 'Escape') close(); });
    document.addEventListener('click', e => { if (panel && !panel.contains(e.target) && e.target !== sc) close(); });
  }

  // ===== 身份 chip：只切身份；头像/姓名：账号菜单 =====
  const av = document.getElementById('cxAvatar'), who = document.getElementById('cxWho'), chip = document.getElementById('cxRoleChip');
  const popMenu = (anchor, html) => {
    const m = document.createElement('div'); m.className = 'menu show';
    const r = anchor.getBoundingClientRect();
    m.style.top = (r.bottom + 8) + 'px'; m.style.right = '24px';
    m.innerHTML = html;
    document.body.appendChild(m);
    setTimeout(() => document.addEventListener('click', function h(e) { if (!m.contains(e.target)) { m.remove(); document.removeEventListener('click', h); } }), 0);
    return m;
  };
  if (chip) chip.onclick = () => {
    popMenu(chip, `<div style="display:flex;align-items:center;gap:8px;font-size:12.5px;color:var(--gray-l);padding:4px 12px 8px">切换身份（影响导航与权限）${isGuest() ? '<span class="tag tag-amber" style="font-size:11.5px;padding:1px 9px">体验模式</span>' : ''}</div>
      ${Object.entries(ROLES).map(([k, v]) => `<a data-role="${k}">${k === role ? '✓ ' : '&nbsp;&nbsp;'}${v.t}<span style="margin-left:auto;font-size:12px;color:var(--gray-l)">${v.who}</span></a>`).join('')}`)
      .querySelectorAll('a[data-role]').forEach(a => a.onclick = () => {
        role = a.dataset.role; localStorage.setItem('cx-role', role); localStorage.removeItem('cx-guest');
        CX.toast('已切换为「' + ROLES[role].t + ' · ' + ROLES[role].who + '」，导航与权限已更新');
        setTimeout(() => location.reload(), 600);
      });
  };
  if (av) {
    const acct = () => {
      const wrap = document.createElement('div');
      const m = popMenu(av, `<div class="who"><b>${ROLES[role].who}</b><span>当前身份：${ROLES[role].t}${isGuest() ? ' · <span style="color:var(--amber-deep);font-weight:600">体验模式</span>' : ''} · 用「⇄ 切换身份」更换</span></div><hr>
        <a onclick="location.href='settings.html'">👤 账号与设置</a>
        <a onclick="CX.toast('概念原型：所有交互均为模拟数据，真实系统由后端实现')">❔ 帮助</a><hr>
        <a href="index.html" style="color:var(--red)">↪ 退出登录</a>`);
      // 菜单宽度对齐头像+姓名块
      const ar = av.getBoundingClientRect(), wr = document.getElementById('cxWho').getBoundingClientRect();
      m.style.width = Math.max(200, (wr.right - ar.left) + 24) + 'px';
    };
    av.onclick = acct; if (who) who.onclick = acct;
  }

  // ===== 主题背景（localStorage 持久化） =====
  const bg = document.createElement('div'); bg.id = 'cxThemeBg'; document.body.prepend(bg);
  const saved = localStorage.getItem('cx-bg');
  if (saved) { bg.style.backgroundImage = `url(${saved})`; bg.style.opacity = localStorage.getItem('cx-bg-o') || '0.08'; }

  // 面包屑注入（模块可点返回 + 显式返回按钮）
  document.querySelectorAll('[data-crumb]').forEach(el => {
    const cpath = crumb[0] === crumb[1] ? `<b>${crumb[1]}</b>` : `${crumb[0]}<i>›</i><b>${crumb[1]}</b>`;   /* 同名只显示一级 */
    el.innerHTML = `<a href="${crumb[2]}" class="cbk" title="返回上一页">‹ 返回</a>${cpath}`;
  });

  // ===== 交互助手 =====
  window.topOpLog = function () {
    if (window.FLOW && FLOW.logDrawer) { FLOW.logDrawer({ system: true }); return; }
    if (window.CX && CX.toast) CX.toast('操作记录引擎加载中…');
  };
  window.CX = {
    toast(msg) {
      let t = document.querySelector('.toast');
      if (!t) { t = document.createElement('div'); t.className = 'toast'; document.body.appendChild(t); }
      t.textContent = msg; t.classList.add('show');
      clearTimeout(this._tt); this._tt = setTimeout(() => t.classList.remove('show'), 2200);
    },
    openDrawer(id) { document.getElementById(id)?.classList.add('show'); this.mask(true); },
    closeDrawer(id) { document.getElementById(id)?.classList.remove('show'); this.mask(false); },
    openModal(id) { document.getElementById(id)?.classList.add('show'); this.mask(true); },
    closeModal(id) { document.getElementById(id)?.classList.remove('show'); this.mask(false); },
    mask(on) { let m = document.querySelector('.mask'); if (!m) { m = document.createElement('div'); m.className = 'mask'; m.onclick = () => CX.closeAll(); document.body.appendChild(m); } m.classList.toggle('show', on); },
    closeAll() { document.querySelectorAll('.drawer.show,.modal.show').forEach(e => e.classList.remove('show')); this.mask(false); },
    chips(el) {
      const group = el.closest('[data-chipgroup]');
      group.querySelectorAll('.chip').forEach(c => c.classList.remove('on'));
      el.classList.add('on');
      const f = group.dataset.filter;
      if (f) document.querySelectorAll(`[data-row-src]`).forEach(r => {
        r.style.display = (el.dataset.val === 'all' || r.dataset.rowSrc === el.dataset.val) ? '' : 'none';
      });
      this.toast(`筛选：${el.textContent.trim()}`);
    },
    pick(el) { // radio-card 选择
      const group = el.closest('[data-radiogroup]');
      group.querySelectorAll('.radio-card').forEach(c => c.classList.remove('on'));
      el.classList.add('on');
      const dyn = document.getElementById(group.dataset.dynamic);
      if (dyn) { dyn.querySelectorAll('.dyn').forEach(p => p.style.display = 'none'); const t = document.getElementById('dyn-' + el.dataset.val); if (t) t.style.display = ''; }
    },
    hl(pg) { // 证据定位高亮 + 琥珀脉冲
      document.querySelectorAll('.pdf .pg').forEach(p => p.classList.remove('hl'));
      const el = document.getElementById('pg' + pg);
      if (el) {
        el.classList.add('hl'); el.scrollIntoView({ behavior: 'smooth', block: 'center' });
        el.classList.remove('pulse'); void el.offsetWidth; el.classList.add('pulse');
        this.toast(`已定位到作品集第 ${pg} 页证据`);
      }
    },
    tab(el, name) {
      el.closest('.tabs').querySelectorAll('.tab-btn').forEach(b => b.classList.remove('on'));
      el.classList.add('on');
      document.querySelectorAll('[data-tabpane]').forEach(p => p.style.display = p.dataset.tabpane === name ? '' : 'none');
    },
    rate(el, dim) {
      el.closest('.rate-g').querySelectorAll('.rbtn').forEach(b => b.classList.remove('on'));
      el.classList.add('on');
      this.toast(`${dim}：已选择「${el.textContent}」`);
    },
    cite(el, label) {
      const box = el.closest('.cap-card').querySelector('.cites');
      const s = document.createElement('span'); s.className = 'tag tag-amber'; s.textContent = label; box.appendChild(s);
      this.toast('已引用证据：' + label);
    },
    addQ(el, q) {
      const list = document.getElementById('outline');
      const li = document.createElement('li'); li.textContent = q; list.appendChild(li);
      el.textContent = '已加入'; el.disabled = true; el.style.opacity = .5;
      this.toast('已加入面试提纲');
    },
  };
  document.addEventListener('keydown', e => { if (e.key === 'Escape') CX.closeAll(); });

  // ===== 页面淡入（JS 驱动，setTimeout 在虚拟时间下可靠完成；柔和 0.45s 位移+淡入） =====
  const wrapEl = document.querySelector('.wrap');
  if (wrapEl) {
    wrapEl.style.opacity = '0'; wrapEl.style.transform = 'translateY(14px)';
    wrapEl.style.transition = 'opacity .45s cubic-bezier(.22,.61,.36,1), transform .45s cubic-bezier(.22,.61,.36,1)';
    setTimeout(() => { wrapEl.style.opacity = '1'; wrapEl.style.transform = 'none'; }, 30);
  }

  // ===== 二级导航：点父项=立即跳转（展开态写 sessionStorage，新页加载即恢复，无卡顿）；点箭头=动画展开/收起 =====
  const openGrp = sessionStorage.getItem('cx-open') || '';
  document.querySelectorAll('.navgrp').forEach(g => {
    const sp = g.querySelector('.nparent span');
    if (sp && sp.textContent === openGrp) g.classList.add('open');
  });
  document.querySelectorAll('.nparent').forEach(p => {
    p.addEventListener('click', e => {
      const grp = p.parentElement;
      const name = p.querySelector('span') ? p.querySelector('span').textContent : '';
      if (e.target.closest('.caret')) {
        e.preventDefault();
        grp.classList.toggle('open');
        sessionStorage.setItem('cx-open', grp.classList.contains('open') ? name : '');
      } else if (grp.querySelector('.nkids')) {
        sessionStorage.setItem('cx-open', name); // 跳转不等待，新页加载即展开
      }
    });
  });

  // ===== 全站轻动效（克制版）=====
  // 1) 页面转场进度条
  const prog = document.createElement('div'); prog.id = 'cxProg'; document.body.appendChild(prog);
  document.addEventListener('click', e => {
    const a = e.target.closest('a[href$=".html"]');
    if (a) prog.classList.add('go');
  });
  // 2) 数字 count-up（setTimeout 驱动：真实浏览器动画，无头虚拟时间下必然跑完，截图为终值）
  document.querySelectorAll('[data-count]').forEach(el => {
    const target = parseFloat(el.dataset.count); if (isNaN(target)) return;
    const t0 = performance.now(), dur = 700;
    const step = () => {
      const k = Math.min(1, (performance.now() - t0) / dur);
      el.textContent = Math.round(target * (1 - Math.pow(1 - k, 3))).toLocaleString();
      if (k < 1) setTimeout(step, 16); else el.textContent = target.toLocaleString();
    };
    el.textContent = '0'; step();
  });
  // 3) 滚动入场（仅介绍页使用 .reveal；兜底：1.2s 后强制显示）
  const io = new IntersectionObserver(es => es.forEach(x => { if (x.isIntersecting) { x.target.classList.add('in'); io.unobserve(x.target); } }), { threshold: .12 });
  document.querySelectorAll('.reveal').forEach(el => io.observe(el));
  setTimeout(() => document.querySelectorAll('.reveal:not(.in)').forEach(el => el.classList.add('in')), 1200);
})();
