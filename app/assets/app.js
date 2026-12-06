/* ============================================================
   JihaMatch 프로토타입 — 앱 (상태 · 라우팅 · 이벤트)
   ============================================================ */
(function (global) {
  'use strict';

  var D = global.JM.data;
  var E = global.JM.engine;
  var V = global.JM.views;
  var COST = global.JM.cost;

  var KEY = 'jm_proto_v1';
  var view = document.getElementById('view');
  var state = {
    profile: null,
    parsed: null,
    decisions: [],
    checked: {},
    history: [],
    dismissed: {},
    started: false
  };
  global.JM.state = state;

  /* ---------------- 저장 / 복원 ---------------- */
  function save() {
    try {
      localStorage.setItem(KEY, JSON.stringify({
        profile: state.profile, parsed: state.parsed, checked: state.checked,
        history: state.history, dismissed: state.dismissed, started: state.started
      }));
    } catch (e) { /* 저장 실패는 무시 — 프로토타입 */ }
  }
  function restore() {
    try {
      var raw = localStorage.getItem(KEY);
      if (!raw) return false;
      var o = JSON.parse(raw);
      state.profile = o.profile || null;
      state.parsed = o.parsed || null;
      state.checked = o.checked || {};
      state.history = o.history || [];
      state.dismissed = o.dismissed || {};
      state.started = !!o.started;
      return !!state.profile;
    } catch (e) { return false; }
  }

  /* ---------------- 판정 ---------------- */
  function computeDecisions() {
    if (!state.profile) { state.decisions = []; return; }
    state.decisions = D.CANDIDATES.map(function (c) {
      return E.judge(c, state.profile);
    });
    state.decisions.forEach(function (d) {
      E.audit('dec_' + d.candidate.id + '_' + D.TODAY, 'JUDGE', {
        candidate: d.candidate.name,
        verdict: d.verdict,
        firstStep: d.firstStep.text
      });
    });
  }

  /* ---------------- 라우팅 ---------------- */
  function currentTab() {
    var h = location.hash || '#/';
    if (h.indexOf('#/item') === 0) return 'home';
    if (h.indexOf('#/plan') === 0) return 'plan';
    if (h.indexOf('#/alerts') === 0) return 'alerts';
    if (h.indexOf('#/history') === 0) return 'history';
    if (h.indexOf('#/audit') === 0) return 'audit';
    return 'home';
  }

  function setActiveTab() {
    var t = currentTab();
    var links = document.querySelectorAll('[data-tab]');
    for (var i = 0; i < links.length; i++) {
      if (links[i].getAttribute('data-tab') === t) links[i].classList.add('on');
      else links[i].classList.remove('on');
    }
    var cnt = state.decisions.filter(function (d) {
      return d.candidate.applyEnd && E.hoursLeft(d.candidate.applyEnd, D.PROTO_NOW) > 0 && E.hoursLeft(d.candidate.applyEnd, D.PROTO_NOW) <= 24;
    }).length;
    var badge = document.getElementById('alertCount');
    if (badge) badge.textContent = String(cnt);
  }

  function render() {
    var h = location.hash || '#/';
    if (!state.started && h !== '#/') { location.hash = '#/'; h = '#/'; }
    var html = '';

    if (h.indexOf('#/item/') === 0) {
      var id = decodeURIComponent(h.slice('#/item/'.length));
      var d = state.decisions.filter(function (x){ return x.candidate.id === id; })[0];
      html = d ? V.item(id, d, state.profile) : notFound();
    } else if (h === '#/confirm') {
      html = state.parsed ? V.confirm(state.profile, state.parsed.guessed, state.parsed.need) : V.home();
    } else if (h === '#/dashboard') {
      computeDecisions();
      html = V.dashboard(state.profile, state.decisions);
    } else if (h === '#/plan') {
      computeDecisions();
      html = V.plan(state.decisions, state.checked);
    } else if (h === '#/alerts') {
      computeDecisions();
      html = V.alerts(state.decisions.filter(function (d){ return !state.dismissed[d.candidate.id]; }), state);
    } else if (h === '#/history') {
      computeDecisions();
      html = V.history(state);
    } else if (h === '#/audit') {
      html = V.audit(E.auditLog());
    } else {
      html = V.home();
    }

    view.innerHTML = html;
    setActiveTab();
    window.scrollTo(0, 0);
    if (h === '#/' && !state.started) {
      var ta = document.getElementById('goalInput');
      if (ta) ta.focus();
    }
  }

  function notFound() {
    return '<div class="empty-state"><div class="ei" aria-hidden="true">?</div><p>항목을 찾을 수 없어요.</p><a class="btn btn-sm" href="#/">돌아가기</a></div>';
  }

  /* ---------------- 시트 ---------------- */
  function openSheet() {
    var wrap = document.getElementById('sheetWrap');
    var body = document.getElementById('sheetBody');
    var foot = document.getElementById('sheetFoot');
    body.innerHTML = V.profileSheet(state.profile || D.DEFAULT_PROFILE, state.parsed && state.parsed.need);
    foot.innerHTML = '<button class="btn btn-ghost btn-sm" type="button" data-close-sheet>취소</button>' +
                     '<button class="btn btn-sm" type="button" id="btnSaveProfile">저장하고 다시 판정</button>';
    wrap.hidden = false;
  }
  function closeSheet() {
    document.getElementById('sheetWrap').hidden = true;
  }

  function readSheet() {
    var p = JSON.parse(JSON.stringify(state.profile || D.DEFAULT_PROFILE));
    var g = function (id){ var el = document.getElementById(id); return el ? el.value : null; };
    if (g('pfGoal')) p.goal = g('pfGoal');
    if (g('pfTo')) p.to = g('pfTo');
    if (g('pfCommute')) p.commute = parseInt(g('pfCommute'), 10) || p.commute;
    if (g('pfBudgetEok')) p.budget = Math.round(parseFloat(g('pfBudgetEok')) * 10000);
    if (g('pfHousehold')) p.household = parseInt(g('pfHousehold'), 10) || 1;
    if (g('pfChildren')) p.children = parseInt(g('pfChildren'), 10) || 0;
    if (g('pfSubMonths')) p.subscriptionMonths = parseInt(g('pfSubMonths'), 10) || 0;
    if (g('pfIncome')) { p.monthlyIncome = parseInt(g('pfIncome'), 10) || 0; p.annualIncome = p.monthlyIncome * 12; }
    if (g('pfNetAssets')) p.netAssets = parseInt(g('pfNetAssets'), 10) || 0;
    if (g('pfMonths')) p.months = parseInt(g('pfMonths'), 10) || 6;
    var intent = document.querySelector('#pfIntent button.on');
    if (intent) p.intent = intent.getAttribute('data-v');
    var marital = document.querySelector('#pfMarital button.on');
    if (marital) {
      p.maritalStatus = marital.getAttribute('data-v');
      p.newlywed = (p.maritalStatus === '예비');
    }
    var home = document.querySelector('#pfHomeowner button.on');
    if (home) p.homeowner = home.getAttribute('data-v') === 'true';
    return p;
  }

  function pushHistory(label, from, to) {
    state.history.unshift({ time: '12/07 ' + new Date().toTimeString().slice(0, 5), label: label, from: from, to: to });
    if (state.history.length > 40) state.history.length = 40;
  }

  /* ---------------- 토스트 ---------------- */
  var toastTimer = null;
  function toast(msg) {
    var el = document.getElementById('toast');
    el.textContent = msg;
    el.classList.add('on');
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(function (){ el.classList.remove('on'); }, 2200);
  }

  /* ---------------- 이벤트 ---------------- */
  document.addEventListener('click', function (ev) {
    var t = ev.target;

    var ex = t.closest ? t.closest('[data-example]') : null;
    if (ex) {
      var ta = document.getElementById('goalInput');
      if (ta) { ta.value = ex.getAttribute('data-example'); ta.focus(); }
      return;
    }

    if (t.id === 'btnGoal' || t.id === 'btnExampleHome') {
      var input = document.getElementById('goalInput');
      var text = input ? input.value.trim() : '';
      if (!text && t.id === 'btnExampleHome') {
        text = D.EXAMPLES[0];
        if (input) input.value = text;
      }
      if (!text) { toast('한 문장으로 목표를 적어주세요'); if (input) input.focus(); return; }
      var parsed = E.parseGoal(text);
      state.profile = parsed.profile;
      state.parsed = parsed;
      state.started = true;
      save();
      location.hash = '#/confirm';
      return;
    }

    if (t.id === 'btnToDash') {
      state.started = true;
      save();
      location.hash = '#/dashboard';
      return;
    }

    if (t.id === 'btnBackHome') { location.hash = '#/'; return; }

    if (t.id === 'btnNeed') { openSheet(); return; }

    if (t.id === 'btnProfile') { openSheet(); return; }

    if (t.id === 'btnSaveProfile') {
      var np = readSheet();
      var op = state.profile || {};
      pushHistory('조건 변경', V.money(op.budget || 0) + ' · 통장 ' + (op.subscriptionMonths || 0) + '개월',
                  V.money(np.budget) + ' · 통장 ' + np.subscriptionMonths + '개월');
      state.profile = np;
      state.started = true;
      save();
      closeSheet();
      toast('조건을 반영해서 다시 판정했어요');
      if (location.hash === '#/confirm') {
        state.parsed = E.parseGoal(np.goal);
        render();
      } else if (location.hash !== '#/dashboard') {
        location.hash = '#/dashboard';
      } else {
        render();
      }
      return;
    }

    var segBtn = t.closest ? t.closest('.seg button') : null;
    if (segBtn) {
      var grp = segBtn.parentNode;
      var kids = grp.querySelectorAll('button');
      for (var i = 0; i < kids.length; i++) kids[i].classList.remove('on');
      segBtn.classList.add('on');
      return;
    }

    if (t.closest && t.closest('[data-close-sheet]')) { closeSheet(); return; }

    var editBtn = t.closest ? t.closest('[data-edit]') : null;
    if (editBtn) { openSheet(); return; }

    var itemBtn = t.closest ? t.closest('[data-item]') : null;
    if (itemBtn) { location.hash = '#/item/' + itemBtn.getAttribute('data-item'); return; }

    var vb = t.closest ? t.closest('[data-filter]') : null;
    if (vb) {
      var v = vb.getAttribute('data-filter');
      var target = state.decisions.filter(function (d){ return d.verdict === v; })[0];
      toast(V.VERDICT[v].label + ' 항목 ' + state.decisions.filter(function (d){ return d.verdict === v; }).length + '건');
      return;
    }

    var dis = t.closest ? t.closest('[data-dismiss]') : null;
    if (dis) {
      state.dismissed[dis.getAttribute('data-dismiss')] = true;
      save();
      toast('이번 알림은 넘겼어요. 같은 알림은 다시 보내지 않아요');
      render();
      return;
    }

    var del = t.closest ? t.closest('[data-delegate]') : null;
    if (del) {
      toast('프로토타입에서는 실제 사이트로 이동하지 않습니다');
      return;
    }
  });

  document.addEventListener('change', function (ev) {
    var lab = ev.target && ev.target.closest ? ev.target.closest('[data-check]') : null;
    if (!lab) return;
    var cid = lab.getAttribute('data-check');
    state.checked[cid] = !!ev.target.checked;
    lab.classList.toggle('on', !!state.checked[cid]);
    save();
    toast(state.checked[cid] ? '첫 걸음을 완료했어요' : '다시 미완료로 되돌렸어요');
    refreshProgress();
  });

  function refreshProgress() {
    var p = document.querySelector('.progress');
    if (!p) return;
    var actionable = state.decisions.filter(function (d){ return d.firstStep && d.firstStep.kind !== 'wait'; });
    var done = actionable.filter(function (d){ return state.checked[d.candidate.id]; }).length;
    var pct = actionable.length ? Math.round(done / actionable.length * 100) : 0;
    var ring = p.querySelector('.ring circle:last-child');
    if (ring) ring.setAttribute('stroke-dasharray', (138 * pct / 100).toFixed(1) + ' 138');
    var rc = p.querySelector('.rc');
    if (rc) rc.textContent = pct + '%';
    var pt = p.querySelector('.pt');
    if (pt) pt.textContent = done + '개 / ' + actionable.length + '개 완료';
  }

  document.addEventListener('keydown', function (ev) {
    if (ev.key === 'Escape') closeSheet();
  });

  window.addEventListener('hashchange', render);

  /* ---------------- 시작 ---------------- */
  restore();
  if (state.profile) {
    state.started = true;
    computeDecisions();
  }
  render();
})(window);
