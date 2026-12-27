/* ============================================================
   JihaMatch — 앱 (상태 · 라우팅 · 이벤트)
   ============================================================ */
(function (global) {
  'use strict';

  var D = global.JM.data;
  var E = global.JM.engine;
  var V = global.JM.views;

  var KEY = 'jm_proto_v2';
  var view = document.getElementById('view');
  var state = {
    puzzle: null,
    profile: null,
    decisions: [],
    checked: {},
    history: [],
    dismissed: {},
    started: false,
    dirty: true
  };
  global.JM.state = state;

  function clone(o) { return JSON.parse(JSON.stringify(o)); }

  /* ---------------- 저장 / 복원 ---------------- */
  function save() {
    try {
      localStorage.setItem(KEY, JSON.stringify({
        puzzle: state.puzzle, profile: state.profile, checked: state.checked,
        history: state.history, dismissed: state.dismissed, started: state.started
      }));
    } catch (e) { /* 프로토타입: 저장 실패는 무시 */ }
  }
  function restore() {
    try {
      var raw = localStorage.getItem(KEY);
      if (!raw) return false;
      var o = JSON.parse(raw);
      state.puzzle = o.puzzle || null;
      state.profile = o.profile || null;
      state.checked = o.checked || {};
      state.history = o.history || [];
      state.dismissed = o.dismissed || {};
      state.started = !!o.started && !!state.profile;
      state.dirty = true;
      return !!state.profile;
    } catch (e) { return false; }
  }

  /* ---------------- 판정 ---------------- */
  function computeDecisions(force) {
    if (!state.profile) { state.decisions = []; return; }
    if (!state.dirty && !force) return;
    var pz = V.puzzleById(state.puzzle);
    state.decisions = D.CANDIDATES.filter(function (c) { return E.matchesPuzzle(c, pz); })
      .map(function (c) { return E.judge(c, state.profile); });
    state.decisions.forEach(function (d) {
      E.audit('dec_' + d.candidate.id + '_' + D.TODAY, 'JUDGE', {
        candidate: d.candidate.name,
        verdict: d.verdict,
        firstStep: d.firstStep ? d.firstStep.text : ''
      });
    });
    state.dirty = false;
  }

  /* ---------------- 라우팅 ---------------- */
  function currentTab() {
    var h = location.hash || '#/';
    if (h.indexOf('#/item') === 0) return 'results';
    if (h.indexOf('#/conditions') === 0) return 'conditions';
    if (h.indexOf('#/plan') === 0) return 'plan';
    if (h.indexOf('#/alerts') === 0) return 'alerts';
    if (h.indexOf('#/history') === 0) return 'history';
    if (h.indexOf('#/audit') === 0) return 'audit';
    if (h.indexOf('#/results') === 0) return 'results';
    return 'home';
  }

  function setActiveTab() {
    var t = currentTab();
    var links = document.querySelectorAll('[data-tab]');
    for (var i = 0; i < links.length; i++) {
      if (links[i].getAttribute('data-tab') === t) links[i].classList.add('on');
      else links[i].classList.remove('on');
    }
    var condBtn = document.querySelector('.topbar-actions [data-tab="conditions"]');
    if (condBtn) condBtn.setAttribute('href', state.started ? '#/conditions' : '#/');
  }

  function render(keepScroll) {
    var h = location.hash || '#/';
    if (!state.started && h !== '#/') { location.hash = '#/'; return; }
    var y = window.scrollY;
    var html = '';

    if (h.indexOf('#/item/') === 0) {
      var id = decodeURIComponent(h.slice('#/item/'.length));
      computeDecisions();
      var d = state.decisions.filter(function (x) { return x.candidate.id === id; })[0];
      html = d ? V.item(id, d, state.profile) : notFound();
    } else if (h === '#/conditions') {
      html = V.conditions(state.profile);
    } else if (h === '#/results') {
      computeDecisions();
      html = V.results(state.profile, state.decisions);
    } else if (h === '#/plan') {
      computeDecisions();
      html = V.plan(state.decisions, state.checked);
    } else if (h === '#/alerts') {
      computeDecisions();
      html = V.alerts(state.decisions, state);
    } else if (h === '#/history') {
      html = V.history(state);
    } else if (h === '#/audit') {
      html = V.audit(E.auditLog());
    } else {
      html = V.home(state.puzzle);
    }

    view.innerHTML = html;
    linkifyTerms(view);
    setActiveTab();
    if (keepScroll) window.scrollTo(0, y);
    else window.scrollTo(0, 0);
  }

  function notFound() {
    return '<div class="empty"><div class="empty-t">항목을 찾을 수 없어요</div><div class="empty-b">목록으로 돌아가서 다시 골라주세요.</div><a class="btn btn-outline btn-sm" href="#/results">판정 목록으로</a></div>';
  }

  /* ---------------- 조건 편집 ---------------- */
  function ensureProfile() {
    if (!state.profile) state.profile = clone(D.DEFAULT_PROFILE);
    return state.profile;
  }

  function setCond(key, raw) {
    var pr = D.COND_PRESETS[key];
    if (!pr) return;
    var p = clone(ensureProfile());
    if (raw === '') {
      p[pr.key] = null;
      p[pr.key + 'Unknown'] = true;
    } else {
      p[pr.key] = parseInt(raw, 10);
      p[pr.key + 'Unknown'] = false;
    }
    state.profile = p;
    state.dirty = true;
    save();
  }

  function condLabel(key) {
    var pr = D.COND_PRESETS[key];
    if (!pr) return '';
    var p = state.profile || {};
    var v = p[pr.key];
    if (v === null || v === undefined) return '확인 필요';
    if (pr.key === 'budget') return V.money(v);
    if (pr.key === 'subscriptionMonths') return v + '개월';
    return v + '인';
  }

  function pushHistory(label, from, to) {
    state.history.unshift({ time: '12/07 ' + new Date().toTimeString().slice(0, 5), label: label, from: from, to: to });
    if (state.history.length > 40) state.history.length = 40;
  }

  /* ---------------- 용어 툴팁 ---------------- */
  var TERM_KEYS = null;
  function termKeys() {
    if (!TERM_KEYS) {
      TERM_KEYS = Object.keys(D.TERMS || {}).sort(function (a, b) { return b.length - a.length; });
    }
    return TERM_KEYS;
  }
  function escapeRe(s) {
    var out = '';
    var specials = '^$.*+?()[]{}|';
    for (var i = 0; i < s.length; i++) {
      var c = s.charAt(i);
      if (specials.indexOf(c) >= 0 || c === String.fromCharCode(92)) out += String.fromCharCode(92);
      out += c;
    }
    return out;
  }

  function linkifyTerms(root) {
    if (!root || !D.TERMS) return;
    var keys = termKeys();
    if (!keys.length) return;
    var re = new RegExp('(' + keys.map(escapeRe).join('|') + ')', 'g');
    var walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
      acceptNode: function (node) {
        if (!node.nodeValue || !node.nodeValue.trim()) return NodeFilter.FILTER_REJECT;
        var p = node.parentNode;
        while (p && p !== root) {
          if (!p.nodeName) break;
          if (p.nodeName === 'PRE' || p.nodeName === 'SCRIPT' || p.nodeName === 'STYLE' || p.nodeName === 'TEXTAREA' || p.nodeName === 'BUTTON' || p.nodeName === 'A') return NodeFilter.FILTER_REJECT;
          if (p.className && (p.className.indexOf('term') >= 0 || p.className.indexOf('tbl-note') >= 0)) return NodeFilter.FILTER_REJECT;
          p = p.parentNode;
        }
        return NodeFilter.FILTER_ACCEPT;
      }
    });
    var list = [], n;
    while ((n = walker.nextNode())) list.push(n);
    list.forEach(function (node) {
      var txt = node.nodeValue;
      re.lastIndex = 0;
      if (!re.test(txt)) return;
      re.lastIndex = 0;
      var frag = document.createDocumentFragment();
      var last = 0, m;
      while ((m = re.exec(txt))) {
        if (m.index > last) frag.appendChild(document.createTextNode(txt.slice(last, m.index)));
        var span = document.createElement('span');
        span.className = 'term';
        span.setAttribute('data-term', m[0]);
        span.setAttribute('tabindex', '0');
        span.setAttribute('role', 'button');
        span.textContent = m[0];
        frag.appendChild(span);
        last = m.index + m[0].length;
      }
      if (last < txt.length) frag.appendChild(document.createTextNode(txt.slice(last)));
      if (node.parentNode) node.parentNode.replaceChild(frag, node);
    });
  }

  function showTerm(el) {
    var key = el.getAttribute('data-term');
    var def = (D.TERMS && D.TERMS[key]) || '설명을 준비하고 있어요.';
    var pop = document.getElementById('termPop');
    if (!pop) return;
    pop.innerHTML = '<div class="tt">' + E.esc(key) + '</div><div class="tx">' + E.esc(def) + '</div>';
    pop.style.display = 'block';
    var r = el.getBoundingClientRect();
    var w = pop.offsetWidth, hh = pop.offsetHeight;
    var left = r.left + r.width / 2 - w / 2;
    if (left < 12) left = 12;
    if (left + w > window.innerWidth - 12) left = window.innerWidth - w - 12;
    var top = r.top - hh - 10;
    if (top < 12) top = r.bottom + 10;
    pop.style.left = left + 'px';
    pop.style.top = top + 'px';
  }
  function hideTerm() {
    var pop = document.getElementById('termPop');
    if (pop) pop.style.display = 'none';
  }

  function resetAll() {
    try { localStorage.removeItem(KEY); } catch (e) {}
    state.puzzle = null;
    state.profile = null;
    state.decisions = [];
    state.checked = {};
    state.history = [];
    state.dismissed = {};
    state.started = false;
    state.dirty = true;
    E.auditClear();
    hideTerm();
    location.hash = '#/';
    render();
    toast('처음부터 다시 시작합니다');
  }

  /* ---------------- 토스트 ---------------- */
  var toastTimer = null;
  function toast(msg) {
    var el = document.getElementById('toast');
    if (!el) return;
    el.textContent = msg;
    el.classList.add('on');
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { el.classList.remove('on'); }, 2400);
  }

  /* ---------------- 클릭 ---------------- */
  document.addEventListener('click', function (ev) {
    var t = ev.target;
    if (!t || !t.closest) return;

    var pzBtn = t.closest('[data-puzzle]');
    if (pzBtn) {
      var pz = V.puzzleById(pzBtn.getAttribute('data-puzzle'));
      if (pz) {
        var p = state.profile ? clone(state.profile) : clone(D.DEFAULT_PROFILE);
        p.puzzle = pz.id;
        if (pz.profile) {
          for (var k in pz.profile) {
            if (Object.prototype.hasOwnProperty.call(pz.profile, k)) p[k] = pz.profile[k];
          }
        }
        state.profile = p;
        state.puzzle = pz.id;
        state.started = true;
        state.dirty = true;
        save();
        location.hash = '#/conditions';
      }
      return;
    }

    var condBtn = t.closest('[data-cond]');
    if (condBtn) {
      setCond(condBtn.getAttribute('data-cond'), condBtn.getAttribute('data-val'));
      render(true);
      return;
    }

    var advBtn = t.closest('[data-adv]');
    if (advBtn) {
      var val = advBtn.getAttribute('data-adv');
      var p2 = clone(ensureProfile());
      if (val === '미혼' || val === '예비' || val === '기혼') {
        p2.maritalStatus = val;
        p2.newlywed = (val === '예비');
        p2.marriageYears = val === '기혼' ? 3 : 0;
      } else {
        p2.children = parseInt(val, 10);
      }
      state.profile = p2;
      state.dirty = true;
      save();
      render(true);
      return;
    }

    var ownBtn = t.closest('[data-advhome]');
    if (ownBtn) {
      var p3 = clone(ensureProfile());
      p3.homeowner = (ownBtn.getAttribute('data-advhome') === 'true');
      state.profile = p3;
      state.dirty = true;
      save();
      render(true);
      return;
    }

    var accBtn = t.closest('[data-acc]');
    if (accBtn) {
      var box = accBtn.parentNode;
      var open = box.classList.toggle('open');
      accBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
      return;
    }

    if (t.id === 'btnJudge') {
      if (!budgetAnswered()) {
        toast('예산을 먼저 골라주세요. 모르면 "잘 모르겠어요"를 눌러주세요');
        return;
      }
      state.started = true;
      state.dirty = true;
      save();
      location.hash = '#/results';
      return;
    }

    var chkBtn = t.closest('[data-check]');
    if (chkBtn) {
      var cid = chkBtn.getAttribute('data-check');
      state.checked[cid] = !state.checked[cid];
      save();
      render(true);
      return;
    }

    if (t.id === 'btnResetTop') { resetAll(); return; }

    var termEl = t.closest('.term');
    if (termEl) { showTerm(termEl); return; }
    hideTerm();
  });

  function budgetAnswered() {
    var p = state.profile;
    if (!p) return false;
    if (p.budget !== null && p.budget !== undefined) return true;
    return !!p.budgetUnknown;
  }

  /* ---------------- 입력 ---------------- */
  document.addEventListener('change', function (ev) {
    var el = ev.target;
    if (el && el.id === 'advIncome') {
      var v = parseInt(el.value, 10);
      var p = clone(ensureProfile());
      p.monthlyIncome = isNaN(v) ? null : v;
      p.annualIncome = isNaN(v) ? null : v * 12;
      state.profile = p;
      state.dirty = true;
      save();
      toast('저장했어요. 판정에 반영됩니다');
      return;
    }
  });

  document.addEventListener('keydown', function (ev) {
    if (ev.key === 'Escape') hideTerm();
  });

  window.addEventListener('hashchange', function () { render(false); });

  /* ---------------- 시작 ---------------- */
  restore();
  if (state.started) {
    state.started = true;
    state.dirty = true;
  }
  render(false);
})(window);