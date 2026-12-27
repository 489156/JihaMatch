/* ============================================================
   JihaMatch — 화면
   공고서 조판: 헤어라인 · 라벨 캡션 · 표형 근거 · 판정 도장
   ============================================================ */
(function (global) {
  'use strict';

  var D = global.JM.data;
  var E = global.JM.engine;
  var COST = global.JM.cost;

  var VERDICT = {
    POSSIBLE:    { label: '지금 가능',        tone: 'good' },
    CONDITIONAL: { label: '조건 맞추면 가능', tone: 'warn' },
    NOT_NOW:     { label: '지금 불가',        tone: 'bad'  },
    UNKNOWN:     { label: '확인 필요',        tone: 'unk'  }
  };
  var STAMP = {
    POSSIBLE: '지금 가능', CONDITIONAL: '조건부', NOT_NOW: '아직 불가', UNKNOWN: '확인 필요'
  };

  var PICON = {
    home: '<svg viewBox="0 0 24 24" width="20" height="20"><path d="M3.6 10.8 12 4l8.4 6.8V19a1 1 0 0 1-1 1h-4.5v-5.3H9.1V20H4.6a1 1 0 0 1-1-1z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/></svg>',
    swap: '<svg viewBox="0 0 24 24" width="20" height="20"><path d="M4 8.5h13m0 0-3.6-3.6M17 8.5l-3.6 3.6M20 15.5H7m0 0 3.6-3.6M7 15.5l3.6 3.6" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    shield: '<svg viewBox="0 0 24 24" width="20" height="20"><path d="M12 3.2 19 6v6c0 4.3-2.9 7.6-7 8.8-4.1-1.2-7-4.5-7-8.8V6z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/><path d="m9 12 2.2 2.2L15.4 10" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>'
  };

  function esc(s) { return E.esc(s); }
  function money(man) { return E.fmtMoney(man); }

  function groupDigits(n) {
    var s = String(n), out = '', c = 0;
    for (var i = s.length - 1; i >= 0; i--) {
      out = s.charAt(i) + out;
      c++;
      if (c % 3 === 0 && i > 0) out = ',' + out;
    }
    return out;
  }

  function stampHtml(v, big) {
    return '<span class="stamp' + (big ? ' stamp-lg' : '') + '" data-v="' + v + '">' + esc(STAMP[v] || v) + '</span>';
  }

  function puzzleById(id) {
    var list = D.PUZZLES || [];
    for (var i = 0; i < list.length; i++) if (list[i].id === id) return list[i];
    return null;
  }
  function puzzleTitle(p) {
    if (!p || !p.puzzle) return '첫 집 사기';
    var pz = puzzleById(p.puzzle);
    return pz ? pz.title : '첫 집 사기';
  }

  /* ---------- 진입 ---------- */
  function home(puzzleId) {
    var h = [];
    h.push('<section class="hero"><div class="hero-in">');
    h.push('<p class="hero-eyebrow">개인 맞춤 거주지 이전 계획</p>');
    h.push('<h1 class="hero-title">지금 집을 <span class="mark">사도 될까요?</span></h1>');
    h.push('<p class="hero-lead">매물을 찾아주는 게 아니라, <b>지금 사도 되는지부터</b> 알려주는 곳입니다.<br>조건 세 개만 알려주시면 지금 가능한 것과 아직 안 되는 것을 나눠드려요.</p>');
    h.push('<div class="steps">');
    h.push('<div class="step"><div class="step-n">STEP 01</div><div class="step-t">조건 확인</div><div class="step-d">예산 · 통장 · 가족수</div></div>');
    h.push('<div class="step"><div class="step-n">STEP 02</div><div class="step-t">판정</div><div class="step-d">규칙에 걸리는 이유까지</div></div>');
    h.push('<div class="step"><div class="step-n">STEP 03</div><div class="step-t">첫 걸음</div><div class="step-d">무엇부터 하면 돼요</div></div>');
    h.push('</div></div></section>');

    h.push('<div class="wrap below"><section class="sec">');
    h.push('<div class="sec-head"><h2 class="sec-title">지금은 어떤 상황이에요?</h2></div>');
    h.push('<p class="puzzle-lead">집을 사야 하는지, 갈아타는지가 먼저예요. 나중에 바꿀 수 있어요.</p>');
    h.push('<div class="puzzle-grid">');
    (D.PUZZLES || []).forEach(function (p) {
      var on = (puzzleId === p.id);
      h.push('<button type="button" class="puzzle' + (on ? ' on' : '') + '" data-puzzle="' + p.id + '" aria-pressed="' + (on ? 'true' : 'false') + '">');
      h.push('<span class="puzzle-mark" aria-hidden="true">' + (PICON[p.icon] || PICON.home) + '</span>');
      h.push('<div class="puzzle-t">' + esc(p.title) + '</div>');
      h.push('<div class="puzzle-s">' + esc(p.sub) + '</div>');
      h.push('<div class="puzzle-n">' + esc(p.note || '') + '</div>');
      h.push('</button>');
    });
    h.push('</div>');
    if (puzzleId) {
      var pz = puzzleById(puzzleId);
      h.push('<div class="note mt-16"><div class="note-t">' + esc(pz ? pz.title : '') + '으로 이어볼게요</div>');
      h.push('<div class="note-b">' + esc(pz ? (pz.note || '') : '') + '</div>');
      h.push('<div class="mt-12"><a class="btn btn-primary" href="#/conditions">내 조건 세 개 정하기 →</a></div>');
      h.push('</div>');
    } else {
      h.push('<div class="note note-quiet mt-16"><div class="note-t">이건 매물 검색 사이트가 아닙니다</div>');
      h.push('<div class="note-b">지금 사도 되는지, 안 된다면 무엇을 모아야 하는지부터 알려드리는 곳이에요. 아무것도 몰라도 괜찮아요 — 확인이 필요한 부분만 표시해드릴게요.</div></div>');
    }
    h.push('</section></div>');
    return h.join('');
  }

  /* ---------- 조건 ---------- */
  function sameVal(a, b) {
    if (a === null || a === undefined) return false;
    return String(a) === String(b);
  }

  function condBlock(key, idx, p) {
    var pr = D.COND_PRESETS[key];
    if (!pr) return '';
    var cur = p[pr.key];
    var h = [];
    h.push('<div class="cond" data-cond-block="' + key + '">');
    h.push('<div class="cond-h"><span class="cond-idx num">' + ('0' + (idx + 1)).slice(-2) + '</span><span class="cond-label">' + esc(pr.label) + '</span></div>');
    h.push('<p class="cond-q">' + esc(pr.q) + '</p>');
    h.push('<p class="cond-hint">' + esc(pr.hint) + '</p>');
    h.push('<div class="opts" role="group" aria-label="' + esc(pr.label) + '">');
    pr.options.forEach(function (o) {
      var on = sameVal(cur, o.v);
      var cls = 'opt' + (o.v === null ? ' opt-unknown' : '') + (on ? ' on' : '');
      h.push('<button type="button" class="' + cls + '" data-cond="' + key + '" data-val="' + (o.v === null ? '' : esc(o.v)) + '" aria-pressed="' + (on ? 'true' : 'false') + '">' + esc(o.label) + '</button>');
    });
    h.push('</div></div>');
    return h.join('');
  }

  function miniBtn(attr, val, label, on) {
    return '<button type="button" class="mini' + (on ? ' on' : '') + '" data-' + attr + '="' + esc(val) + '" aria-pressed="' + (on ? 'true' : 'false') + '">' + esc(label) + '</button>';
  }

  function advBlock(p) {
    var h = [];
    h.push('<div class="acc" id="accAdv">');
    h.push('<button type="button" class="acc-h" data-acc="adv" aria-expanded="false">세부 조건 더 입력 <span class="caret">▼</span></button>');
    h.push('<div class="acc-b">');
    h.push('<div class="frow"><div class="frow-l">자녀 수<small>다자녀 특별공급 자격에 필요해요</small></div><div class="frow-c">');
    ['0', '1', '2', '3'].forEach(function (v) {
      h.push(miniBtn('adv', v, v === '3' ? '3명 이상' : v + '명', String(p.children) === v));
    });
    h.push('</div></div>');
    h.push('<div class="frow"><div class="frow-l">혼인 상태<small>신혼부부 특별공급에 필요해요</small></div><div class="frow-c">');
    ['미혼', '예비', '기혼'].forEach(function (v) {
      h.push(miniBtn('adv', v, v, (p.maritalStatus || '미혼') === v));
    });
    h.push('</div></div>');
    h.push('<div class="frow"><div class="frow-l">지금 집을 갖고 있나요<small>갖고 있으면 일반공급에는 지원할 수 없어요</small></div><div class="frow-c">');
    h.push(miniBtn('advhome', 'false', '없음', !p.homeowner));
    h.push(miniBtn('advhome', 'true', '있음', !!p.homeowner));
    h.push('</div></div>');
    h.push('<div class="frow"><div class="frow-l">월 수입<small>대출을 같이 받을 때 판단에 쓰여요</small></div><div class="frow-c">');
    h.push('<input class="inp" id="advIncome" type="number" min="0" step="10" inputmode="numeric" placeholder="450" value="' + (p.monthlyIncome === null || p.monthlyIncome === undefined ? '' : p.monthlyIncome) + '">');
    h.push('<span class="muted" style="font-size:12px;align-self:center">만원 / 월</span>');
    h.push('</div></div>');
    h.push('</div></div>');
    return h.join('');
  }

  function conditions(p) {
    var sel = p || D.DEFAULT_PROFILE;
    var h = [];
    h.push('<div class="wrap"><section class="sec" style="padding-top:18px">');
    h.push('<p class="kicker-navy">STEP 01 · 조건 확인</p>');
    h.push('<h1 class="cond-q" style="font-size:25px;margin-top:8px">조건 세 개만 알려주세요</h1>');
    h.push('<p class="muted" style="margin-top:8px;font-size:13.5px;line-height:1.7">모르는 건 <b>잘 모르겠어요</b>로 골라주세요. 대신 지어내지 않고, 확인이 필요한 부분으로 남겨드릴게요.</p>');
    h.push('<div class="sumbar-in mt-16">');
    h.push('<span class="sumchip">상황 <b>' + esc(puzzleTitle(sel)) + '</b></span>');
    h.push('<span class="sumchip">' + (sel.homeowner ? '집 있음' : '무주택') + '</span>');
    h.push('</div>');
    h.push('</section>');

    h.push('<section class="sec" style="padding-top:8px">');
    var keys = ['budget', 'sub', 'family'];
    for (var i = 0; i < keys.length; i++) h.push(condBlock(keys[i], i, sel));
    h.push('</section>');

    h.push('<section class="sec" style="padding-top:4px">');
    h.push(advBlock(sel));
    h.push('</section>');
    h.push('<p class="foot-note">입력한 값은 이 브라우저에만 저장돼요. 서버로 보내지 않습니다.</p>');
    h.push('</div>');
    var budgetOk = (sel.budget !== null && sel.budget !== undefined) || !!sel.budgetUnknown;
    h.push('<div class="dock">');
    if (!budgetOk) h.push('<div class="dock-hint">예산을 먼저 골라주세요. 모르면 \'잘 모르겠어요\'를 누르면 돼요</div>');
    h.push('<button type="button" class="btn btn-primary btn-block" id="btnJudge"' + (budgetOk ? '' : ' disabled') + '>이 조건으로 판정하기 →</button></div>');
    h.push('<div class="dock-pad"></div>');
    return h.join('');
  }

  /* ---------- 결과 ---------- */
  function bucketOf(d) {
    if (d.verdict === 'POSSIBLE') return 1;
    if (d.verdict === 'CONDITIONAL') return 2;
    return 3;
  }
  function byUrgency(a, b) {
    var ea = a.candidate.applyEnd || '9999';
    var eb = b.candidate.applyEnd || '9999';
    if (ea === eb) return 0;
    return ea < eb ? -1 : 1;
  }

  function sumChipHtml(p) {
    var h = [];
    function chip(label, val, known) {
      if (!known) return '<span class="sumchip sumchip-unknown">' + esc(label) + ' <b>확인 필요</b></span>';
      return '<span class="sumchip">' + esc(label) + ' <b>' + esc(val) + '</b></span>';
    }
    h.push(chip('예산', p.budget !== null && p.budget !== undefined ? money(p.budget) : null, p.budget !== null && p.budget !== undefined));
    h.push(chip('통장', p.subscriptionMonths !== null && p.subscriptionMonths !== undefined ? (p.subscriptionMonths + '개월') : null, p.subscriptionMonths !== null && p.subscriptionMonths !== undefined));
    h.push(chip('가족', p.household !== null && p.household !== undefined ? (p.household + '인') : null, p.household !== null && p.household !== undefined));
    return h.join('');
  }

  function cardHtml(d) {
    var c = d.candidate;
    var h = [];
    h.push('<a class="card" href="#/item/' + c.id + '">');
    h.push('<div class="card-top"><div><div class="card-name">' + esc(c.name) + '</div>');
    h.push('<div class="card-meta">' + esc(c.region) + ' · 전용 ' + c.unit + '㎡ · ' + esc(c.kind) + '</div></div>');
    h.push(stampHtml(d.verdict));
    h.push('</div>');
    h.push('<div class="card-price">' + money(c.price) + '<small>원</small></div>');
    if (d.firstStep) {
      h.push('<div class="card-step"><div class="k">' + (d.firstStep.kind === 'urgent' ? '오늘 안에' : '첫 걸음') + '</div>');
      h.push('<div class="t">' + esc(d.firstStep.text) + '</div>');
      h.push('<div class="s">' + esc(d.firstStep.sub) + '</div></div>');
    }
    h.push('<div class="card-foot">');
    if (c.lastTradeDate) h.push('<span>최근 3개월 거래 <b>' + c.trades3m + '건</b></span>');
    if (c.competition) h.push('<span>경쟁 <b>' + c.competition + '명</b></span>');
    if (c.applyEnd) h.push('<span>접수 마감 <b>' + esc(E.fmtDateShort(c.applyEnd)) + '</b></span>');
    h.push('</div>');
    h.push('</a>');
    return h.join('');
  }

  function colHtml(label, note, list) {
    var h = [];
    h.push('<div class="col"><div class="col-head">');
    h.push('<div class="col-label">' + esc(label) + ' <span class="col-n num">' + list.length + '</span></div>');
    h.push('<div class="col-note">' + esc(note) + '</div></div>');
    h.push('<div class="col-body">');
    if (!list.length) h.push('<div class="col-empty">여기 들어갈 항목이 없어요.</div>');
    else list.forEach(function (d) { h.push(cardHtml(d)); });
    h.push('</div></div>');
    return h.join('');
  }

  function results(p, decisions) {
    var poss = [], cond = [], other = [];
    decisions.forEach(function (d) {
      var b = bucketOf(d);
      if (b === 1) poss.push(d); else if (b === 2) cond.push(d); else other.push(d);
    });
    poss.sort(byUrgency); cond.sort(byUrgency);
    other.sort(function (a, b) {
      var ua = a.verdict === 'UNKNOWN' ? 0 : 1;
      var ub = b.verdict === 'UNKNOWN' ? 0 : 1;
      if (ua !== ub) return ua - ub;
      return byUrgency(a, b);
    });

    var h = [];
    h.push('<div class="wrap"><section class="sec" style="padding-top:18px">');
    h.push('<p class="kicker-navy">STEP 02 · 판정</p>');
    var head = poss.length ? ('지금 가능한 집은 ' + poss.length + '곳이에요') : '아직 지금 가능한 집은 없어요';
    h.push('<h1 class="cond-q" style="font-size:25px;margin-top:8px">' + esc(head) + '</h1>');
    h.push('<div class="sumbar-in mt-12">' + sumChipHtml(p) + '</div>');
    h.push('</section>');

    h.push('<section class="sec" style="padding-top:4px">');
    h.push('<div class="verdict-line">');
    h.push('<span class="vl-item"><span class="vl-n num">' + poss.length + '</span><span class="vl-t">지금 가능</span></span>');
    h.push('<span class="vl-item"><span class="vl-n num">' + cond.length + '</span><span class="vl-t">조건 맞추면 가능</span></span>');
    h.push('<span class="vl-item"><span class="vl-n num">' + other.length + '</span><span class="vl-t">지금은 아닌 것</span></span>');
    h.push('</div>');
    h.push('<div class="cols">');
    h.push(colHtml('지금 가능한 것', '지금 바로 신청할 수 있어요', poss));
    h.push(colHtml('조건 맞추면 가능한 것', '몇 개월만 더 준비하면 돼요', cond));
    h.push(colHtml('지금은 아닌 것', '확인이 남은 것과 기다려야 할 것', other));
    h.push('</div>');
    h.push('<div class="note note-quiet mt-16"><div class="note-t">판정을 어떻게 냈나요</div>');
    h.push('<div class="note-b">각 집을 누르면 <b>내 숫자 → 적용 규칙 → 결과</b> 세 줄로 이유가 나옵니다. 규칙이 안 맞으면 그 조항도 같이 보여드려요.</div></div>');
    h.push('</section></div>');
    return h.join('');
  }

  /* ---------- 상세 ---------- */
  function verdictSentence(d) {
    if (d.verdict === 'POSSIBLE') return '지금 신청할 수 있어요. 자격 조건에서 막히는 건 없습니다.';
    if (d.verdict === 'CONDITIONAL') return '조건을 몇 개만 맞추면 지원할 수 있어요. 몇 개월 필요한지 아래에 나와요.';
    if (d.verdict === 'NOT_NOW') return '지금 신청하기보다 조건을 맞추거나 기다리는 게 나아요.';
    return '값이 하나 빠져서 아직 판단을 못 했어요. 확인이 필요한 항목을 채우면 바로 판정돼요.';
  }

  function whyHtml(d) {
    var h = [];
    (d.checks || []).forEach(function (st) {
      var rs = st.ruleSet ? D.RULESETS[st.ruleSet] : null;
      var cite = rs && rs.legal_basis ? rs.legal_basis.join(' · ') : '';
      var head = rs ? (rs.label + (st.effective ? ' · ' + st.effective + ' 시행' : '')) : '';
      h.push('<div class="why">');
      h.push('<div class="why-head"><span class="t">' + esc(st.label) + '</span><span class="s">' + esc(head) + '</span></div>');
      h.push('<div class="why-row"><div class="why-k">내 조건</div><div class="why-v">' + esc(st.mine || '-') + '</div></div>');
      h.push('<div class="why-row"><div class="why-k">적용 규칙</div><div class="why-v">' + esc(st.rule || '-') + (cite ? '<span class="cite">' + esc(cite) + '</span>' : '') + '</div></div>');
      h.push('<div class="why-row"><div class="why-k">결과</div><div class="why-v why-v-res" data-s="' + st.status + '">' + esc(st.out || '-') + '</div></div>');
      h.push('</div>');
    });
    return h.join('');
  }

  function costHtml(d) {
    var b = d.cost;
    if (!b) return '';
    var h = [];
    h.push('<div class="tbl-wrap"><table class="tbl"><tbody>');
    (b.items || []).forEach(function (i) {
      h.push('<tr><td>' + esc(i.label) + (i.note ? '<div class="tbl-note' + (i.conf === 'low' ? ' tbl-est' : '') + '">' + esc(i.note) + '</div>' : '') + '</td>');
      h.push('<td class="n">' + money(i.amount) + '원</td></tr>');
    });
    h.push('<tr><td><b>총 비용</b><div class="tbl-note">대출 이자 포함 · 30년 기준</div></td><td class="n"><b>' + money(b.total) + '원</b></td></tr>');
    h.push('<tr><td><b>지금 필요한 돈</b><div class="tbl-note">대출 이자를 제외한 금액</div></td><td class="n"><b>' + money(b.upfront) + '원</b></td></tr>');
    if (b.monthly) h.push('<tr><td><b>매달 갚는 금액</b><div class="tbl-note">원리금 균등 · 연 ' + b.rate + '%</div></td><td class="n"><b>' + money(b.monthly) + '원</b></td></tr>');
    h.push('</tbody></table></div>');
    h.push('<p class="tbl-note mt-8">취득세·중개보수는 기준이 명확한 항목이고, 잔수리비·이사비는 추정치라 실제 금액과 차이가 날 수 있어요.</p>');
    return h.join('');
  }

  function planHtml(d) {
    var h = [];
    (d.plan || []).forEach(function (s) {
      var cls = 'plan-item';
      if (s.kind === '주의') cls += ' plan-risk';
      if (s.urgent) cls += ' plan-urgent';
      h.push('<div class="' + cls + '"><div class="plan-k">' + esc(s.kind) + '</div><div>');
      h.push('<div class="plan-t">' + esc(s.title) + '</div>');
      h.push('<div class="plan-b">' + esc(s.text) + '</div>');
      if (s.body) h.push('<div class="plan-d">' + esc(s.body) + '</div>');
      h.push('</div></div>');
    });
    return h.join('');
  }

  function trustHtml(d) {
    if (!d.trust) return '';
    var t = d.trust;
    var h = [];
    h.push('<div class="note' + (t.level === 'BAD' ? '' : ' note-quiet') + '"><div class="note-t">' + esc(t.label) + '</div>');
    h.push('<div class="note-b">' + esc(t.desc) + '</div></div>');
    return h.join('');
  }

  function item(id, d, p) {
    var c = d.candidate;
    var h = [];
    h.push('<div class="wrap"><section class="sec" style="padding-top:16px">');
    h.push('<a class="kicker-navy" href="#/results">← 판정 목록으로</a>');
    h.push('<div class="card-top mt-12">');
    h.push('<div><h1 class="card-name" style="font-size:22px">' + esc(c.name) + '</h1>');
    h.push('<div class="card-meta">' + esc(c.region) + ' · 전용 ' + c.unit + '㎡ · ' + esc(c.kind) + '</div></div>');
    h.push(stampHtml(d.verdict, true));
    h.push('</div>');
    h.push('<div class="card-price" style="font-size:28px;margin-top:14px">' + money(c.price) + '<small>원</small></div>');
    h.push('<p style="margin-top:6px;font-size:14px;line-height:1.7;color:var(--ink-2)">' + esc(verdictSentence(d)) + '</p>');
    h.push('</section>');

    h.push('<section class="sec" style="padding-top:4px">');
    if (d.firstStep) {
      h.push('<div class="first' + (d.firstStep.kind === 'urgent' ? ' first-urgent' : '') + '">');
      h.push('<div class="k">' + (d.firstStep.kind === 'urgent' ? '오늘 안에' : '첫 걸음') + '</div>');
      h.push('<div class="t">' + esc(d.firstStep.text) + '</div>');
      h.push('<div class="s">' + esc(d.firstStep.sub) + '</div></div>');
    }
    h.push('</section>');

    h.push('<section class="sec">');
    h.push('<div class="sec-head"><h2 class="sec-title"><span class="n">01</span>왜 이렇게 나왔어요</h2><span class="sec-note">내 조건 → 적용 규칙 → 결과</span></div>');
    h.push(whyHtml(d));
    if ((d.unknowns || []).length) {
      h.push('<div class="note note-quiet mt-16"><div class="note-t">확인이 필요한 것</div><div class="note-b">');
      h.push((d.unknowns || []).map(function (u) { return '<div>· <b>' + esc(u.key) + '</b> — ' + esc(u.why) + ' (' + esc(u.action) + ')</div>'; }).join(''));
      h.push('</div></div>');
    }
    h.push('</section>');

    h.push('<section class="sec">');
    h.push('<div class="sec-head"><h2 class="sec-title"><span class="n">02</span>집값 말고, 실제로 나가는 돈</h2></div>');
    h.push(costHtml(d));
    h.push('</section>');

    h.push('<section class="sec">');
    h.push('<div class="sec-head"><h2 class="sec-title"><span class="n">03</span>여기서부터 하면 돼요</h2></div>');
    h.push('<div class="list">' + planHtml(d) + '</div>');
    h.push('</section>');

    h.push('<section class="sec">');
    h.push('<div class="sec-head"><h2 class="sec-title"><span class="n">04</span>이 가격을 믿어도 되나요</h2></div>');
    h.push(trustHtml(d));
    h.push('</section>');

    h.push('<p class="foot-note">예시 데이터 기반 프로토타입입니다. 실제 공고와 다를 수 있어요.</p>');
    h.push('</div>');
    return h.join('');
  }

  /* ---------- 실행 계획 ---------- */
  function plan(decisions, checked) {
    var act = decisions.filter(function (d) { return d.firstStep && d.firstStep.kind !== 'wait'; });
    act.sort(function (a, b) {
      var oa = a.firstStep.kind === 'urgent' ? 0 : 1;
      var ob = b.firstStep.kind === 'urgent' ? 0 : 1;
      if (oa !== ob) return oa - ob;
      return byUrgency(a, b);
    });
    var done = act.filter(function (d) { return checked[d.candidate.id]; }).length;
    var pct = act.length ? Math.round(done / act.length * 100) : 0;
    var h = [];
    h.push('<div class="wrap"><section class="sec" style="padding-top:18px">');
    h.push('<p class="kicker-navy">STEP 03 · 첫 걸음</p>');
    h.push('<h1 class="cond-q" style="font-size:25px;margin-top:8px">' + (act.length ? (act.length + '가지 첫 걸음이 있어요') : '지금은 할 첫 걸음이 없어요') + '</h1>');
    h.push('<p class="muted" style="margin-top:8px;font-size:13.5px">' + done + '개 / ' + act.length + '개 완료</p>');
    h.push('<div class="pbar"><i style="width:' + pct + '%"></i></div>');
    h.push('</section>');
    h.push('<section class="sec" style="padding-top:8px">');
    h.push('<div class="list">');
    act.forEach(function (d) {
      var on = !!checked[d.candidate.id];
      h.push('<div class="list-row"><button type="button" class="plan-cb' + (on ? ' on' : '') + '" data-check="' + d.candidate.id + '" aria-pressed="' + (on ? 'true' : 'false') + '" aria-label="' + esc(d.firstStep.text) + ' 완료로 표시">✓</button>');
      h.push('<div><div class="list-t">' + esc(d.firstStep.text) + '</div>');
      h.push('<div class="list-b">' + esc(d.candidate.name) + ' · ' + esc(d.firstStep.sub) + '</div>');
      h.push('<div class="mt-8"><a class="kicker-navy" href="#/item/' + d.candidate.id + '">자세히 보기 →</a></div>');
      h.push('</div></div>');
    });
    h.push('</div>');
    h.push('<p class="foot-note">체크는 이 브라우저에만 저장돼요.</p>');
    h.push('</section></div>');
    return h.join('');
  }

  /* ---------- 알림 ---------- */
  function alerts(decisions, state) {
    var items = decisions.filter(function (d) { return d.candidate.applyEnd || d.candidate.nextAnnounce; });
    items.sort(function (a, b) { return byUrgency(a, b); });
    var h = [];
    h.push('<div class="wrap"><section class="sec" style="padding-top:18px">');
    h.push('<p class="kicker-navy">알림</p>');
    h.push('<h1 class="cond-q" style="font-size:25px;margin-top:8px">' + (items.length ? ('놓치면 아쉬운 것 ' + items.length + '건') : '지금은 놓칠 게 없어요') + '</h1>');
    h.push('<p class="muted" style="margin-top:8px;font-size:13.5px">접수 마감과 다음 공고 시점만 모아뒀어요.</p>');
    h.push('</section>');
    h.push('<section class="sec" style="padding-top:8px">');
    if (!items.length) {
      h.push('<div class="empty"><div class="empty-t">알림할 일이 없어요</div><div class="empty-b">접수 기한이 잡힌 집이 생기면 여기에 모아드릴게요.</div></div>');
    } else {
      h.push('<div class="list">');
      items.forEach(function (d) {
        var c = d.candidate;
        var h2 = E.hoursLeft(c.applyEnd, D.PROTO_NOW);
        var urgent = c.applyEnd && h2 > 0 && h2 <= 24;
        h.push('<div class="list-row">');
        h.push('<div class="list-k"' + (urgent ? ' style="color:var(--red)"' : '') + '>' + (c.applyEnd ? '마감' : '다음') + '</div>');
        h.push('<div style="flex:1;min-width:0"><div class="list-t">' + esc(c.name) + '</div>');
        if (c.applyEnd) {
          h.push('<div class="list-b">접수 ' + esc(E.fmtDateShort(c.applyStart)) + ' ~ ' + esc(E.fmtDateShort(c.applyEnd)) + (urgent ? (' · ' + Math.round(h2) + '시간 남음') : '') + '</div>');
        } else {
          h.push('<div class="list-b">다음 공고는 ' + esc(E.fmtDate(c.nextAnnounce)) + ' 예정</div>');
        }
        h.push('<div class="mt-8"><a class="kicker-navy" href="#/item/' + c.id + '">' + esc(c.region) + ' · ' + money(c.price) + '원 →</a></div>');
        h.push('</div></div>');
      });
      h.push('</div>');
    }
    h.push('</section></div>');
    return h.join('');
  }

  /* ---------- 기록 ---------- */
  function history(state) {
    var h = [];
    h.push('<div class="wrap"><section class="sec" style="padding-top:18px">');
    h.push('<p class="kicker-navy">기록</p>');
    h.push('<h1 class="cond-q" style="font-size:25px;margin-top:8px">' + ((state.history || []).length ? '조건 바꾼 history' : '아직 바뀐 조건이 없어요') + '</h1>');
    h.push('<p class="muted" style="margin-top:8px;font-size:13.5px">조건에 바꾸면 판정이 어떻게 달라졌는지 남겨둬요.</p>');
    h.push('</section>');
    h.push('<section class="sec" style="padding-top:8px">');
    if (!(state.history || []).length) {
      h.push('<div class="empty"><div class="empty-t">조건에 한 번 바꿔보세요</div><div class="empty-b">예산을 바꾸거나 통장 기간을 늘리면 판정이 바로 달라져요.</div><a class="btn btn-outline btn-sm" href="#/conditions">조건 고치러 가기</a></div>');
    } else {
      h.push('<div class="list">');
      (state.history || []).forEach(function (it) {
        h.push('<div class="list-row"><div class="list-k num">' + esc(it.time || '') + '</div><div><div class="list-t">' + esc(it.label || '') + '</div><div class="list-b">' + esc(it.from || '') + ' → <b>' + esc(it.to || '') + '</b></div></div></div>');
      });
      h.push('</div>');
    }
    h.push('</section></div>');
    return h.join('');
  }

  /* ---------- 감사 로그 ---------- */
  function audit(log) {
    var h = [];
    h.push('<div class="wrap"><section class="sec" style="padding-top:18px">');
    h.push('<p class="kicker-navy">개발자용</p>');
    h.push('<h1 class="cond-q" style="font-size:25px;margin-top:8px">판정 감사 로그</h1>');
    h.push('<p class="muted" style="margin-top:8px;font-size:13.5px">사람이 보는 화면이 아니라, 판정을 만든 기록이에요. 입력값 → 규칙 → 결과를 그대로 남깁니다.</p>');
    h.push('</section>');
    h.push('<section class="sec" style="padding-top:8px">');
    if (!(log || []).length) {
      h.push('<div class="empty"><div class="empty-t">기록이 없어요</div><div class="empty-b">판정을 한 번 돌리면 여기에 쌓여요.</div></div>');
    } else {
      h.push('<div class="tbl-wrap"><table class="tbl"><thead><tr><th>시각</th><th>판정 ID</th><th>종류</th><th>내용</th></tr></thead><tbody>');
      (log || []).slice().reverse().forEach(function (e) {
        var t = e.ts ? e.ts.replace('T', ' ').slice(0, 16) : '';
        h.push('<tr><td class="n num">' + esc(t) + '</td><td class="num">' + esc(e.decision_id || '') + '</td><td>' + esc(e.kind || '') + '</td><td><div class="tbl-note">' + esc(JSON.stringify(e.payload).slice(0, 220)) + '</div></td></tr>');
      });
      h.push('</tbody></table></div>');
    }
    h.push('</section></div>');
    return h.join('');
  }

  global.JM.views = {
    home: home,
    conditions: conditions,
    results: results,
    item: item,
    plan: plan,
    alerts: alerts,
    history: history,
    audit: audit,
    verdictSentence: verdictSentence,
    bucketOf: bucketOf,
    VERDICT: VERDICT,
    esc: esc,
    money: money,
    stamp: stampHtml,
    puzzleById: puzzleById,
    sumChipHtml: sumChipHtml,
    groupDigits: groupDigits
  };
})(window);