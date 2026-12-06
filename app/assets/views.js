/* ============================================================
   JihaMatch 프로토타입 — 화면
   ------------------------------------------------------------
   렌더링은 순수 함수. 상태는 JM.state 에서 읽고, 이벤트는 app.js 가 연결.
   ============================================================ */
(function (global) {
  'use strict';

  var D = global.JM.data;
  var E = global.JM.engine;
  var COST = global.JM.cost;

  var VERDICT = {
    POSSIBLE:    { label: '지금 가능',         short: '가능',     tone: 'good' },
    CONDITIONAL: { label: '조건 맞추면 가능',  short: '조건부',   tone: 'warn' },
    NOT_NOW:     { label: '지금 불가',         short: '불가',     tone: 'bad'  },
    UNKNOWN:     { label: '확인 필요',         short: '확인필요', tone: 'unk'  }
  };

  function esc(s){ return E.esc(s); }
  function money(man){ return E.fmtMoney(man); }

  function stamp(v){
    return '<span class="stamp" data-v="' + v + '">' + esc(VERDICT[v].label) + '</span>';
  }

  function plainTag(t){
    return '<span class="stamp-plain ' + (t.tone || '') + '">' + esc(t.text) + '</span>';
  }

  /* ============================================================
     진입 화면
     ============================================================ */
  function home() {
    var h = [];
    h.push('<section class="hero">');
    h.push('<h1>지금 가능한 것과<br>그 첫 걸음</h1>');
    h.push('<p class="lead">부동산을 모르는 사람에게, 지금 당장 할 수 있는 것부터 알려드려요.</p>');
    h.push('<div class="hero-box">');
    h.push('<div class="q">지금 무엇을 준비하고 계세요?</div>');
    h.push('<div class="qhint">한 문장만 적어 주세요. 나머지는 저희가 맞춰 봅니다.</div>');
    h.push('<textarea class="goal" id="goalInput" placeholder="예) 전세 2억인데 월세로 바꾸면 이득인가요?"></textarea>');
    h.push('<div class="hero-actions">');
    h.push('<button class="btn btn-lg" id="btnGoal" type="button">이 조건으로 판정해 볼게요</button>');
    h.push('<button class="btn btn-quiet btn-sm" id="btnExampleHome" type="button">예시로 시작하기</button>');
    h.push('</div>');
    h.push('<div class="examples">');
    h.push('<div class="ex-label">이런 문장으로도 시작할 수 있어요</div>');
    h.push('<div class="ex-list">');
    D.EXAMPLES.forEach(function (ex) {
      h.push('<button class="ex-btn" type="button" data-example="' + esc(ex) + '">' + esc(ex) + '</button>');
    });
    h.push('</div></div>');
    h.push('</div>');
    h.push('</section>');

    h.push('<section class="termgrid">');
    [['전용면적', '집 안쪽 벽을 기준으로 넓이를 재는 기준. 84㎡는 25평 조금 넘어요'],
     ['청약통장', '공급을 받으려고 미리 만들어 두는 전용 통장. 얼마나 오래 모았는지가 자격이에요'],
     ['잔여 세대', '아직 안 팔린 집의 수'],
     ['실거래가', '실제로 거래가 성립된 금액. 내놓는 가격(호가)과 다를 수 있어요']
    ].forEach(function (t) {
      h.push('<div class="termcard"><div class="tk">' + esc(t[0]) + '</div><div class="tv">' + esc(t[1]) + '</div></div>');
    });
    h.push('</section>');

    h.push('<section class="helpbox">');
    h.push('<div class="hi" aria-hidden="true">?</div>');
    h.push('<div><h3>1분짜리 도움말</h3>');
    h.push('<p>부동산 용어를 몰라도 괜찮아요. 전용면적이 뭔지, 청약통장이 뭔지, 잔여 세대가 뭔지는 이 서비스가 설명해 드립니다. 지금 가능한지부터 판정하고, 그다음에 할 일을 한 개씩 알려드려요.</p></div>');
    h.push('</section>');
    return h.join('');
  }

  /* ============================================================
     확인 카드 — 추정 조건
     ============================================================ */
  var COND_FIELDS = [
    { key:'region',      mark:'◎', label:'갈 곳' },
    { key:'money',       mark:'₩', label:'돈' },
    { key:'household',   mark:'⌂', label:'가족' },
    { key:'timing',      mark:'◷', label:'언제' },
    { key:'eligibility', mark:'✓', label:'자격' }
  ];

  function condValues(p) {
    return {
      region: (p.to ? p.to : '서울') + ' 쪽으로 옮기고 싶어요' +
              (p.commute ? '<small>직장까지 ' + p.commute + '분 안 · ' + esc(p.from || '현재 위치') + ' 출발</small>' : ''),
      money: '예산 ' + money(p.budget) + ' (' + esc(p.intent) + ')' +
             '<small>대출 ' + money(Math.round(p.budget * 0.6)) + '까지 포함</small>',
      household: p.household + '인 가구' + (p.children ? ' · 자녀 ' + p.children + '명' : '') +
                 '<small>' + esc(p.maritalStatus) + ' · ' + esc(p.employment) + '</small>',
      timing: p.months + '개월 이내' +
              '<small>' + (p.newlywed ? '신혼부부 특별공급 가능' : '일반 공급 위주') + '</small>',
      eligibility: (p.homeowner ? '집을 소유 중' : '무주택') + ' · 청약통장 ' + p.subscriptionMonths + '개월' +
                   '<small>월 소득 ' + money(p.monthlyIncome) + ' · 순자산 ' + money(p.netAssets) + '</small>'
    };
  }

  function confirm(p, guessed, need) {
    var vals = condValues(p);
    var h = [];
    h.push('<div class="confirm-wrap">');
    h.push('<div class="confirm-head"><h1>이렇게 이해했는데, 맞나요?</h1>');
    h.push('<p>틀린 부분은 고쳐주세요. 고친 만큼 판정이 정확해집니다.</p></div>');
    h.push('<div class="card card-p">');
    h.push('<div class="cond-list">');
    COND_FIELDS.forEach(function (f) {
      var isGuess = guessed[f.key] || (f.key === 'eligibility' && (guessed.subscriptionMonths || guessed.monthlyIncome || guessed.netAssets));
      h.push('<div class="cond-row">');
      h.push('<div class="cond-key"><span aria-hidden="true">' + f.mark + '</span>' + esc(f.label) + '</div>');
      h.push('<div class="cond-val">' + vals[f.key] + (isGuess ? ' <span class="stamp-plain">추정</span>' : '') + '</div>');
      h.push('<button class="cond-edit" type="button" data-edit="' + f.key + '">바꾸기</button>');
      h.push('</div>');
    });
    h.push('</div>');
    h.push('</div>');

    if (need) {
      h.push('<div class="guess-note">');
      h.push('<b>추측한 부분 1개</b> — ' + esc(need.label) + '을 아직 모릅니다.<br>');
      h.push(esc(need.why) + '. 이 값이 "지금 신청할 수 있는지"를 가장 많이 바꿔요.');
      h.push('<div><button class="btn btn-sm" type="button" id="btnNeed">' + esc(need.label) + ' 입력하기</button></div>');
      h.push('</div>');
    } else {
      h.push('<div class="notice info" style="margin-top:18px;"><span class="ni" aria-hidden="true">✓</span>');
      h.push('<div>필요한 조건이 모두 입력되었어요. 판정 결과와 근거를 바로 보여드릴게요.</div></div>');
    }

    h.push('<p style="text-align:center;font-size:13px;color:var(--ink-3);margin-top:14px;">조건을 바꾸면 판정이 바로 다시 계산돼요.</p>');
    h.push('<div class="hero-actions" style="margin-top:20px;justify-content:center;">');
    h.push('<button class="btn btn-lg" id="btnToDash" type="button">판정 결과 보기</button>');
    h.push('<button class="btn btn-quiet" type="button" id="btnBackHome">문장 다시 쓰기</button>');
    h.push('</div>');
    h.push('</div>');
    return h.join('');
  }

  /* ============================================================
     3칸 대시보드
     ============================================================ */
  function bucketOf(c, d) {
    if (d.verdict === 'NOT_NOW' || d.verdict === 'UNKNOWN') return 'no';
    if (c.applyEnd) {
      var days = (new Date(c.applyEnd) - D.PROTO_NOW) / 86400000;
      if (days >= -30 && days <= 30) return 'soon';
    }
    return 'ok';
  }

  function itemCard(c, d) {
    var h = [];
    var line = '';
    if (c.kind === '분양') {
      line = '공급 ' + c.households.toLocaleString('ko-KR') + '채 · 지원자 ' + c.competition + '명' +
              (c.applyEnd ? ' · 접수 ' + E.fmtDateShort(c.applyStart) + '~' + E.fmtDateShort(c.applyEnd) : '');
    } else {
      line = '실거래 ' + c.trades3m + '건 · 마지막 ' + E.fmtDateShort(c.lastTradeDate);
    }
    h.push('<button class="item" type="button" data-item="' + esc(c.id) + '">');
    h.push('<div class="item-top"><span class="item-name">' + esc(c.name) + '</span>' + stamp(d.verdict) + '</div>');
    h.push('<div class="item-price num">' + money(c.price) + ' <small>' + esc(c.region) + ' · ' + c.unit + '㎡</small></div>');
    h.push('<div class="item-line"><span class="dot" aria-hidden="true">·</span><span>' + esc(line) + '</span></div>');
    var edge = d.verdict === 'POSSIBLE' ? 'var(--brand)' : (d.verdict === 'CONDITIONAL' ? 'var(--amber)' : 'var(--red)');
    h.push('<div class="item-step" style="border-left-color:' + edge + ';"><b>첫 걸음</b> — ' + esc(d.firstStep.text) + '<br><span style="color:var(--ink-3)">' + esc(d.firstStep.sub) + '</span></div>');
    h.push('</button>');
    return h.join('');
  }

  function dashboard(p, decisions) {
    var h = [];
    var counts = { POSSIBLE:0, CONDITIONAL:0, NOT_NOW:0, UNKNOWN:0 };
    decisions.forEach(function (d){ counts[d.verdict] = (counts[d.verdict] || 0) + 1; });

    h.push('<div class="page-head">');
    h.push('<h1>지금 어떻게 해야 해요</h1>');
    h.push('<div class="sub">2026년 12월 7일 월요일 · 조건: ' + esc(p.to || '서울') + ' · 예산 ' + money(p.budget) +
           ' · 통장 ' + p.subscriptionMonths + '개월</div>');
    h.push('</div>');

    h.push('<div class="verdictbar">');
    ['POSSIBLE','CONDITIONAL','NOT_NOW','UNKNOWN'].forEach(function (v) {
      h.push('<button class="vb-cell" type="button" data-v="' + v + '" data-filter="' + v + '">');
      h.push('<div class="vb-n num">' + counts[v] + '</div>');
      h.push('<div class="vb-l">' + esc(VERDICT[v].label) + '</div>');
      h.push('</button>');
    });
    h.push('</div>');

    var bOk = decisions.filter(function (d) { return bucketOf(d.candidate, d) === 'ok'; }).length;
    var bSoon = decisions.filter(function (d) { return bucketOf(d.candidate, d) === 'soon'; }).length;
    var bNo = decisions.filter(function (d) { return bucketOf(d.candidate, d) === 'no'; }).length;
    h.push('<div class="summarybar"><b>' + bOk + '곳</b>은 지금 살 수 있어요. <b>' + bSoon + '곳</b>은 이번 달 안에 마감나고, <b>' + bNo + '곳</b>은 지금 신청하면 안 돼요.</div>');

    var buckets = [
      { k:'ok',   h:'지금 가능한 것',        s:'요건을 맞추면서 지금 시작할 수 있어요' },
      { k:'soon', h:'놓치면 아쉬운 것',      s:'기한이 30일 안에 지나가요' },
      { k:'no',   h:'지금 하면 안 되는 것',  s:'조건을 맞추거나 기다려야 해요' }
    ];

    h.push('<div class="buckets">');
    buckets.forEach(function (b) {
      var items = decisions.filter(function (d){ return bucketOf(d.candidate, d) === b.k; });
      h.push('<section class="bucket" data-b="' + b.k + '">');
      h.push('<header class="bucket-head"><h3>' + esc(b.h) + '</h3><div class="sub">' + esc(b.s) + ' · ' + items.length + '건</div></header>');
      h.push('<div class="bucket-list">');
      if (!items.length) {
        h.push('<div class="bucket-empty">해당하는 항목이 없어요.</div>');
      }
      items.forEach(function (d){ h.push(itemCard(d.candidate, d)); });
      h.push('</div></section>');
    });
    h.push('</div>');

    var unk = decisions.filter(function (d){ return d.verdict === 'UNKNOWN'; });
    if (unk.length) {
      h.push('<section class="section">');
      h.push('<div class="notice unknown"><span class="ni" aria-hidden="true">?</span><div><b>판정할 수 없는 항목이 ' + unk.length + '건 있어요.</b><br>');
      h.push('잘못된 판정 대신 "확인 필요"로 남겼어요. 원인을 알면 바로 판정할 수 있습니다.</div></div>');
      h.push('</section>');
    }
    return h.join('');
  }

  /* ============================================================
     상세 — 판정 근거 · 비용 · 실행 계획
     ============================================================ */
  function item(id, d, p) {
    var c = d.candidate;
    var bd = COST.buildBreakdown(c, p, {});
    var sc = COST.scenarios(bd.loanAmount, p.monthlyIncome, bd.rate);
    var h = [];

    h.push('<a class="back" href="#/">← 대시보드로</a>');
    h.push('<div class="detail-head">');
    h.push('<h1>' + esc(c.name) + '</h1>');
    h.push('<div class="meta">' + stamp(d.verdict));
    h.push(plainTag({ tone:'', text: c.kind + ' · ' + c.region + ' · ' + c.unit + '㎡' }));
    if (c.kind === '분양') h.push(plainTag({ tone:'', text: d.supplyType }));
    if (c.unit <= 90) h.push(plainTag({ tone:'good', text: '집 넓이 ' + Math.round(c.unit / 3.3058) + '평' }));
    h.push('</div>');
    h.push('</div>');

    h.push('<div class="detail-grid">');

    /* ---- 왼쪽 ---- */
    h.push('<div>');

    /* 판정 요약 */
    h.push('<div class="bigverdict" data-v="' + d.verdict + '">');
    h.push('<div class="t">' + esc(VERDICT[d.verdict].label) + '</div>');
    h.push('<div class="d">' + esc(verdictSentence(d)) + '</div>');
    h.push('</div>');

    /* 이유 */
    if (d.reasons.length) {
      h.push('<div class="panel" style="margin-top:16px;">');
      h.push('<header class="panel-head"><h2>왜 이런 판정이 나왔어요</h2><div class="sub">판정 규칙이 자동으로 붙인 설명이에요</div></header>');
      h.push('<div class="panel-body">');
      d.reasons.forEach(function (r) {
        var tone = r.kind === 'bad' ? 'bad' : (r.kind === 'cond' ? 'warn' : 'info');
        h.push('<div class="notice ' + tone + '"><span class="ni" aria-hidden="true">' + (r.kind === 'bad' ? '×' : (r.kind === 'cond' ? '!' : '·')) + '</span>');
        h.push('<div><b>' + esc(r.text) + '</b>' + (r.detail ? '<br><span style="opacity:.8">' + esc(r.detail) + '</span>' : '') + '</div></div>');
      });
      h.push('</div></div>');
    }

    /* 확인 필요 */
    if (d.unknowns.length) {
      h.push('<div class="panel" style="margin-top:16px;">');
      h.push('<header class="panel-head"><h2>확인이 필요한 것</h2><div class="sub">판정 불가를 불가능으로 바꾸지 않았어요</div></header>');
      h.push('<div class="panel-body">');
      d.unknowns.forEach(function (u) {
        h.push('<div class="notice unknown"><span class="ni" aria-hidden="true">?</span><div><b>' + esc(u.key) + '</b><br>' + esc(u.why) + '<br><span style="opacity:.75">→ ' + esc(u.action) + '</span></div></div>');
      });
      h.push('</div></div>');
    }

    /* 비용 */
    h.push('<div class="panel" style="margin-top:16px;">');
    h.push('<header class="panel-head"><h2>총부담액</h2><div class="sub">집값만 보면 모자랍니다 · 단위: 만원</div></header>');
    h.push('<div class="panel-body">');
    h.push('<table class="costtable"><thead><tr><th>항목</th><th>금액</th></tr></thead><tbody>');
    bd.items.forEach(function (i) {
      h.push('<tr' + (i.conf === 'low' ? ' data-est="1"' : '') + '>');
      h.push('<td>' + esc(i.label) + (i.note ? '<span class="sub">' + esc(i.note) + '</span>' : '') + '</td>');
      h.push('<td class="num">' + money(i.amount) + '</td>');
      h.push('</tr>');
    });
    h.push('<tr><td>초기 비용 합계<span class="sub">이자 제외</span></td><td class="num">' + money(bd.upfront) + '</td></tr>');
    h.push('</tbody>');
    h.push('<tfoot><tr><td>총부담액<span class="sub">30년 만까지 이자 포함</span></td><td class="num">' + money(bd.total) + '</td></tr></tfoot>');
    h.push('</table>');

    if (p.budget && bd.upfront > p.budget) {
      h.push('<div class="notice bad" style="margin-top:14px;"><span class="ni" aria-hidden="true">×</span><div>초기 비용이 예산 <b>' + money(p.budget) + '</b>을 <b>' + money(bd.upfront - p.budget) + '</b> 넘습니다. 지금 사면 예산이 모자라요.</div></div>');
    }

    if (sc.length) {
      h.push('<h3 style="margin-top:20px;font-size:14px;">금리가 오르면 어떻게 달라지나요</h3>');
      h.push('<table class="costtable"><thead><tr><th>상황</th><th>월 상환액</th><th>월 수입 대비</th></tr></thead><tbody>');
      sc.forEach(function (s) {
        h.push('<tr' + (s.pass === false ? ' data-hi="1"' : '') + '>');
        h.push('<td>' + esc(s.label) + '</td>');
        h.push('<td class="num">' + money(s.monthly) + '</td>');
        h.push('<td class="num">' + (s.dsr === null ? '확인 필요' : s.dsr + '%') + (s.pass === false ? '<span class="sub">기준 ' + D.TAX.dsrLimit + '% 초과</span>' : '') + '</td>');
        h.push('</tr>');
      });
      h.push('</tbody></table>');
      h.push('<p style="font-size:12.5px;color:var(--ink-3);margin-top:8px;">기준은 월 상환액이 월 수입의 ' + D.TAX.dsrLimit + '%를 넘지 않는다는 것입니다. 금리 2%p 상승에도 기준을 넘으면 대출 조정을 먼저 검토하세요.</p>');
    }
    h.push('</div></div>');

    /* 근거 */
    h.push('<div class="panel" style="margin-top:16px;">');
    h.push('<header class="panel-head"><h2>근거</h2><div class="sub">출처 · 산식 · 기준일</div></header>');
    h.push('<div class="panel-body">');
    h.push('<dl class="kv">');
    h.push('<dt>판정 시점</dt><dd>2026-12-07 08:00 (KST)</dd>');
    h.push('<dt>데이터 기준일</dt><dd>2026-12-07</dd>');
    if (d.ruleSet) {
      h.push('<dt>룰 세트</dt><dd class="mono">' + esc(d.ruleSet.id) + ' v' + esc(d.ruleSet.effective_from) + '</dd>');
      h.push('<dt>시행일</dt><dd>' + esc(d.ruleSet.effective_from) + ' ~ 현재</dd>');
      h.push('<dt>근거 조문</dt><dd>' + esc(d.ruleSet.legal_basis.join(' · ')) + '</dd>');
      h.push('<dt>판정 불가 처리</dt><dd class="mono">on_unknown: ' + esc(d.ruleSet.effect.on_unknown) + '</dd>');
    }
    h.push('<dt>신뢰 게이트</dt><dd>' + esc(d.trust.label) + ' (최근 거래 ' + d.trust.monthsAgo + '개월 전)</dd>');
    h.push('</dl>');
    if (d.checks.length) {
      h.push('<details class="evi" style="margin-top:12px;"><summary>자격 항목별 판정 내역 보기</summary><div class="evi-body">');
      d.checks.forEach(function (st) {
        var tone = st.status === 'PASS' ? 'good' : (st.status === 'FAIL' ? 'bad' : (st.status === 'COND' ? 'warn' : ''));
        var map = { PASS:'충족', COND:'조건부', FAIL:'미충족', UNKNOWN:'확인 필요' };
        h.push('<div class="ev-row"><div class="ev-k">' + esc(st.label) + '</div><div class="ev-v">');
        h.push('<span class="stamp-plain ' + tone + '">' + map[st.status] + '</span> ' + esc(st.detail));
        if (st.explain) h.push('<span class="sub" style="display:block;color:var(--ink-4);font-size:12px;margin-top:3px;">' + esc(st.explain) + '</span>');
        h.push('</div></div>');
      });
      h.push('</div></details>');
    }
    h.push('<details class="evi"><summary>판정 입력·출력 전체 기록 (감사 로그)</summary><div class="evi-body"><pre class="logbox" style="max-height:260px;">' + esc(JSON.stringify({
      decision_id: 'dec_' + c.id + '_20261207',
      ts: '2026-12-07T08:00:00+09:00',
      rule_set_id: d.ruleSet ? d.ruleSet.id : null,
      rule_set_version: d.ruleSet ? d.ruleSet.effective_from : null,
      input: { 목표: p.goal, 예산: p.budget, 통근: p.commute, 통장개월: p.subscriptionMonths, 월소득: p.monthlyIncome, 순자산: p.netAssets, 세대구성원: p.household, 자녀: p.children, 무주택: p.homeowner },
      result: { verdict: d.verdict, reasons: d.reasons.map(function (x) { return x.text; }), unknowns: d.unknowns.map(function (x) { return x.key; }) },
      legal_basis_links: d.ruleSet ? d.ruleSet.legal_basis : [],
      disclaimer: '프로토타입 예시 데이터'
    }, null, 2)) + '</pre></div></details>');
    h.push('</div></div>');

    h.push('</div>');

    /* ---- 오른쪽 ---- */
    h.push('<div>');

    /* 첫 걸음 */
    h.push('<div class="panel">');
    h.push('<header class="panel-head"><h2>첫 걸음</h2><div class="sub">30초 안에 끝나는 행동 하나로 시작해요</div></header>');
    h.push('<div class="panel-body">');
    h.push('<div class="notice ' + (d.firstStep.kind === 'urgent' ? 'bad' : (d.firstStep.kind === 'wait' ? 'warn' : 'info')) + '">');
    h.push('<span class="ni" aria-hidden="true">→</span><div><b>' + esc(d.firstStep.text) + '</b><br>' + esc(d.firstStep.sub) + '</div></div>');
    h.push('</div></div>');

    /* 실행 계획 */
    h.push('<div class="panel" style="margin-top:16px;">');
    h.push('<header class="panel-head"><h2>실행 계획</h2><div class="sub">' + d.plan.length + '단계</div></header>');
    h.push('<div class="panel-body" style="padding-top:6px;padding-bottom:10px;">');
    d.plan.forEach(function (st, i) {
      h.push('<div class="step" data-k="' + esc(st.kind) + '">');
      h.push('<div class="step-n">' + (i + 1) + '</div>');
      h.push('<div><div class="step-k">' + esc(st.kind) + '</div>');
      h.push('<div class="step-t">' + esc(st.text) + '</div>');
      h.push('<div class="step-d">' + esc(st.body) + '</div>');
      if (st.date) {
        var urgent = st.urgent;
        h.push('<span class="step-date' + (urgent ? ' urgent' : '') + '">기한 ' + E.fmtDateShort(st.date) + '</span>');
      }
      h.push('</div></div>');
    });
    h.push('</div></div>');

    /* 신뢰 게이트 */
    h.push('<div class="panel" style="margin-top:16px;">');
    h.push('<header class="panel-head"><h2>신뢰 게이트</h2><div class="sub">이 매물이 지금도 거래 가능한지</div></header>');
    h.push('<div class="panel-body">');
    h.push('<div class="trust" data-t="' + d.trust.level + '">');
    h.push('<span class="ti" aria-hidden="true">' + (d.trust.level === 'GOOD' ? '✓' : (d.trust.level === 'STALE' ? '!' : '×')) + '</span>');
    h.push('<div><div class="tt">' + esc(d.trust.label) + '</div><div class="td">' + esc(d.trust.desc) + '</div></div>');
    h.push('</div>');
    h.push('<p style="font-size:12.5px;color:var(--ink-3);margin-top:10px;">서울 상위 10대단지의 전세 매물 중 실제 거래된 것은 3.6%뿐입니다. 매물 수를 그대로 믿으면 존재하지 않는 재고를 보게 돼요.</p>');
    h.push('</div></div>');

    /* 딥링크 위임 */
    h.push('<div class="panel" style="margin-top:16px;">');
    h.push('<header class="panel-head"><h2>직접 신청하러 가기</h2><div class="sub">JihaMatch는 신청하지 않습니다</div></header>');
    h.push('<div class="panel-body">');
    h.push('<div class="delegate"><div><div class="dl">' + (c.kind === '분양' ? '공고 전문 보기' : '중개사에게 연락하기') + '</div>');
    h.push('<div class="ds">' + (c.kind === '분양' ? '공급처(시·군·구청) 공고 페이지로 이동합니다' : '직접 중개사에게 연락합니다') + '</div></div>');
    h.push('<button class="btn btn-sm" type="button" data-delegate="' + esc(c.id) + '">열기 ↗</button></div>');
    h.push('<p style="font-size:12px;color:var(--ink-3);margin-top:10px;">수수료를 받는 대가 중개하거나 순서를 바꾸지 않습니다. 추천 순위 자체를 파는 서비스도 아니에요.</p>');
    h.push('</div></div>');

    h.push('</div>');
    h.push('</div>');
    return h.join('');
  }

  function verdictSentence(d) {
    var c = d.candidate;
    if (d.verdict === 'POSSIBLE') {
      return c.kind === '분양'
        ? '지금 신청할 수 있어요. 총비용 ' + money(COST.buildBreakdown(c, global.JM.state.profile, {}).upfront) + '을 확인한 뒤 움직이세요.'
        : '지금 계약할 수 있어요. 비용과 조건을 확인한 뒤 중개사에게 연락하세요.';
    }
    if (d.verdict === 'CONDITIONAL') {
      var r = d.reasons.filter(function (x){ return x.kind === 'cond'; })[0];
      return (r ? r.text + '. ' : '') + '첫 걸음부터 시작하면 지금 준비할 수 있어요.';
    }
    if (d.verdict === 'NOT_NOW') {
      var b = d.reasons.filter(function (x){ return x.kind === 'bad'; })[0];
      return (b ? b.text + ' ' : '') + (c.nextAnnounce ? '다음 공고는 ' + E.fmtDate(c.nextAnnounce) + ' 예정이에요.' : '지금은 동작하지 않는 편이 나아요.');
    }
    return '지금 판단하기 어렵습니다. 모르는 값을 "안 된다"고 하지 않고 확인 필요로 남겼어요.';
  }

  /* ============================================================
     실행 계획 — 전체 첫 걸음 + 체크리스트
     ============================================================ */
  function plan(decisions, checked) {
    var h = [];
    var actionable = decisions.filter(function (d){ return d.firstStep && d.firstStep.kind !== 'wait'; });
    var done = actionable.filter(function (d){ return checked[d.candidate.id]; }).length;
    var pct = actionable.length ? Math.round(done / actionable.length * 100) : 0;

    h.push('<div class="page-head"><h1>실행 계획</h1>');
    h.push('<div class="sub">할 일을 크게부터가 아니라, 지금 가능한 것부터 나눴어요</div></div>');

    h.push('<div class="panel">');
    h.push('<div class="progress">');
    h.push('<div class="ring"><svg width="52" height="52" viewBox="0 0 52 52">');
    h.push('<circle cx="26" cy="26" r="22" fill="none" stroke="#E6E2DA" stroke-width="6"/>');
    h.push('<circle cx="26" cy="26" r="22" fill="none" stroke="#0B6E5F" stroke-width="6" stroke-linecap="round" stroke-dasharray="' + (138 * pct / 100).toFixed(1) + ' 138"/>');
    h.push('</svg><div class="rc num">' + pct + '%</div></div>');
    h.push('<div><div class="pt">' + done + '개 / ' + actionable.length + '개 완료</div>');
    h.push('<div class="pd">' + (pct === 100 ? '첫 걸음을 모두 마쳤어요. 다음 공고 알림을 켜두세요.' : '체크하면 다음 걸음이 바로 나옵니다.') + '</div></div>');
    h.push('</div>');

    h.push('<div class="panel-body" style="padding-top:6px;">');
    actionable.forEach(function (d) {
      var c = d.candidate;
      var on = !!checked[c.id];
      h.push('<label class="check' + (on ? ' on' : '') + '" data-check="' + esc(c.id) + '">');
      h.push('<input type="checkbox"' + (on ? ' checked' : '') + '>');
      h.push('<span class="box" aria-hidden="true">✓</span>');
      h.push('<span><span class="ct">' + esc(d.firstStep.text) + '</span>');
      h.push('<span class="cd">' + esc(c.name) + ' · ' + esc(d.firstStep.sub) + '</span>');
      h.push('</span></label>');
    });
    h.push('</div></div>');

    h.push('<div class="panel" style="margin-top:16px;">');
    h.push('<header class="panel-head"><h2>지금 하지 않아도 되는 것</h2><div class="sub">기다리는 게 정답인 경우</div></header>');
    h.push('<div class="panel-body">');
    var waits = decisions.filter(function (d){ return d.firstStep.kind === 'wait'; });
    if (!waits.length) h.push('<div class="bucket-empty">지금은 기다릴 항목이 없어요.</div>');
    waits.forEach(function (d) {
      h.push('<div class="notice warn"><span class="ni" aria-hidden="true">◷</span><div><b>' + esc(d.candidate.name) + '</b><br>' + esc(d.firstStep.sub) + '</div></div>');
    });
    h.push('</div></div>');
    return h.join('');
  }

  /* ============================================================
     알림 — 행동을 부르는 것만
     ============================================================ */
  function alerts(decisions, state) {
    var h = [];
    var list = [];

    decisions.forEach(function (d) {
      var c = d.candidate;
      if (c.applyEnd) {
        var hLeft = E.hoursLeft(c.applyEnd, D.PROTO_NOW);
        if (hLeft > 0 && hLeft <= 24) {
          list.push({ pri:1, icon:'⏰', t:'오늘 마감이 ' + Math.round(hLeft) + '시간 남았어요',
            d:c.name + ' · ' + c.kind + ' (' + d.supplyType + ')',
            a:d.verdict === 'POSSIBLE' ? '지금 신청하면 됩니다 (자격 충족)' : '지금 신청할 조건은 ' + (d.verdict === 'CONDITIONAL' ? '조금 더 준비해야 해요' : '충족되지 않아요'),
            item:c.id });
        } else if (hLeft > 24 && hLeft <= 24 * 30) {
          list.push({ pri:2, icon:'📋', t:'접수까지 ' + Math.round(hLeft / 24) + '일 남았어요',
            d:c.name + ' · ' + c.kind, a:'첫 걸음을 시작해 두세요', item:c.id });
        }
      }
      if (d.firstStep && d.firstStep.kind === 'prepare' && d.verdict === 'CONDITIONAL') {
        list.push({ pri:2, icon:'📋', t:'첫 걸음이 1개 생겼어요', d:c.name, a:d.firstStep.text, item:c.id });
      }
    });

    list.sort(function (a, b){ return a.pri - b.pri; });

    h.push('<div class="page-head"><h1>알림</h1>');
    h.push('<div class="sub">"새 매물"은 알리지 않습니다. 행동이 있을 때만 보내요</div></div>');

    h.push('<div class="notice info"><span class="ni" aria-hidden="true">◷</span><div><b>월요일 오전 8시에 주 1회 요약을 보냅니다.</b><br>');
    h.push('긴급한 마감만 즉시 보내고, 주말에는 발송하지 않습니다. 2주 동안 응답이 없으면 "조건이 바뀌셨나요?" 한 번만 물어요.</div></div>');

    h.push('<div class="panel" style="margin-top:16px;">');
    if (!list.length) {
      h.push('<div class="empty-state"><div class="ei" aria-hidden="true">◔</div><p>지금은 보낼 알림이 없어요.</p></div>');
    }
    list.forEach(function (a) {
      h.push('<div class="alert-row' + (a.pri === 1 ? ' urgent' : '') + '">');
      h.push('<div class="alert-ic" aria-hidden="true">' + a.icon + '</div>');
      h.push('<div><div class="alert-t">' + esc(a.t) + '</div>');
      h.push('<div class="alert-d">' + esc(a.d) + '<br>' + esc(a.a) + '</div>');
      h.push('<div class="alert-acts"><a class="btn btn-sm" href="#/item/' + esc(a.item) + '">자세히 보기</a>');
      h.push('<button class="btn btn-ghost btn-sm" type="button" data-dismiss="' + esc(a.item) + '">이번엔 넘기기</button></div>');
      h.push('</div></div>');
    });
    h.push('</div>');
    return h.join('');
  }

  /* ============================================================
     기록 — 조건 변경 이력 · 실행 기록
     ============================================================ */
  function history(state) {
    var h = [];
    h.push('<div class="page-head"><h1>기록</h1>');
    h.push('<div class="sub">조건을 바꾼 시점과 낸 첫 걸음을 남겨요</div></div>');

    h.push('<div class="panel">');
    h.push('<header class="panel-head"><h2>실행 기록</h2><div class="sub">' + Object.keys(state.checked).filter(function (k){ return state.checked[k]; }).length + '건 완료</div></header>');
    h.push('<div class="panel-body" style="padding-top:6px;">');
    var doneKeys = Object.keys(state.checked).filter(function (k){ return state.checked[k]; });
    if (!doneKeys.length) h.push('<div class="bucket-empty">아직 완료한 첫 걸음이 없어요.</div>');
    doneKeys.forEach(function (k) {
      var d = state.decisions.filter(function (x){ return x.candidate.id === k; })[0];
      if (!d) return;
      h.push('<div class="hist-row"><div class="hist-t">' + esc(E.fmtDateShort(D.PROTO_NOW)) + '</div>');
      h.push('<div class="hist-v"><b>' + esc(d.candidate.name) + '</b><br>' + esc(d.firstStep.text) + '</div>');
      h.push('<div><span class="stamp-plain good">완료</span></div></div>');
    });
    h.push('</div></div>');

    h.push('<div class="panel" style="margin-top:16px;">');
    h.push('<header class="panel-head"><h2>조건 변경 이력</h2><div class="sub">' + state.history.length + '건</div></header>');
    h.push('<div class="panel-body" style="padding-top:6px;">');
    if (!state.history.length) h.push('<div class="bucket-empty">아직 바꾼 조건이 없어요.</div>');
    state.history.forEach(function (row) {
      h.push('<div class="hist-row"><div class="hist-t">' + esc(row.time) + '</div>');
      h.push('<div class="hist-v">' + esc(row.label) + '</div>');
      h.push('<div><span class="stamp-plain">' + esc(row.from) + ' → ' + esc(row.to) + '</span></div></div>');
    });
    h.push('</div></div>');
    return h.join('');
  }

  /* ============================================================
     감사 로그
     ============================================================ */
  function audit(log) {
    var h = [];
    h.push('<div class="page-head"><h1>판정 감사 로그</h1>');
    h.push('<div class="sub">모든 판정 입력과 출력이 그대로 남습니다 · 같은 입력 → 같은 출력</div></div>');
    h.push('<div class="notice info"><span class="ni" aria-hidden="true">i</span><div>판정 결과가 나중에 법이 바뀌어도, 왜 그때 그렇게 나왔는지 재현돼야 합니다. 이 로그가 그 근거예요.</div></div>');
    h.push('<div class="panel" style="margin-top:16px;">');
    h.push('<div class="panel-body" style="padding-top:6px;">');
    if (!log.length) {
      h.push('<div class="bucket-empty">아직 판정 기록이 없어요. 대시보드를 한 번 열어보세요.</div>');
    }
    log.slice().reverse().forEach(function (e) {
      h.push('<div class="hist-row"><div class="hist-t mono">' + esc(e.ts.slice(0, 19).replace('T', ' ')) + '</div>');
      h.push('<div class="hist-v"><b>' + esc(e.kind) + '</b><br><span class="mono" style="font-size:12px;color:var(--ink-3)">' + esc(e.payload && e.payload.candidate ? e.payload.candidate : '') + '</span></div>');
      h.push('<div><span class="stamp-plain ' + (e.payload && e.payload.verdict ? (e.payload.verdict === 'POSSIBLE' ? 'good' : (e.payload.verdict === 'UNKNOWN' ? '' : 'bad')) : '') + '">' + esc(e.payload && e.payload.verdict ? e.payload.verdict : e.decision_id) + '</span></div></div>');
    });
    h.push('</div></div>');
    h.push('<div class="panel" style="margin-top:16px;"><header class="panel-head"><h2>원본 JSON</h2></header><div class="panel-body"><pre class="logbox">' + esc(JSON.stringify(log.slice(-3), null, 2)) + '</pre></div></div>');
    return h.join('');
  }

  /* ============================================================
     내 조건 시트
     ============================================================ */
  function profileSheet(p, need) {
    var h = [];
    h.push('<div class="field"><label>목표 문장</label><input type="text" id="pfGoal" value="' + esc(p.goal) + '"></div>');
    h.push('<div class="field"><label>어디로 옮기고 싶으세요</label><input type="text" id="pfTo" value="' + esc(p.to || '') + '"><div class="fh">시·군·구 이름</div></div>');
    h.push('<div class="field"><label>직장까지 통근 시간</label><input type="number" id="pfCommute" value="' + (p.commute || 40) + '"><div class="fh">분</div></div>');
    h.push('<div class="field"><label>예산</label><input type="number" id="pfBudgetEok" value="' + (p.budget / 10000) + '" step="0.1"><div class="fh">억 단위 · 예: 7</div></div>');
    h.push('<div class="field"><label>무엇을 하시려고 하세요</label><div class="seg" id="pfIntent">');
    ['매매','전세','월세'].forEach(function (v) {
      h.push('<button type="button" data-v="' + v + '" class="' + (p.intent === v ? 'on' : '') + '">' + v + '</button>');
    });
    h.push('</div></div>');
    h.push('<div class="field"><label>세대구성원</label><input type="number" id="pfHousehold" value="' + (p.household || 1) + '" min="1"><div class="fh">성인 포함 인원</div></div>');
    h.push('<div class="field"><label>자녀</label><input type="number" id="pfChildren" value="' + (p.children || 0) + '" min="0"><div class="fh">만 6세 미만 기준</div></div>');
    h.push('<div class="field"><label>청약통장 가입기간</label><input type="number" id="pfSubMonths" value="' + (p.subscriptionMonths || 0) + '" min="0"><div class="fh">개월 · 전용 통장 기준</div></div>');
    h.push('<div class="field"><label>월 소득</label><input type="number" id="pfIncome" value="' + (p.monthlyIncome || 0) + '" step="10"><div class="fh">만원 · 세대구성원 합산 기준이면 그렇게 적어주세요</div></div>');
    h.push('<div class="field"><label>순자산</label><input type="number" id="pfNetAssets" value="' + (p.netAssets || 0) + '" step="100"><div class="fh">만원 · 부동산·차 빼고 통장·예적금 합계</div></div>');
    h.push('<div class="field"><label>혼인 상태</label><div class="seg" id="pfMarital">');
    ['미혼','예비','기혼'].forEach(function (v) {
      h.push('<button type="button" data-v="' + v + '" class="' + (p.maritalStatus === v ? 'on' : '') + '">' + v + '</button>');
    });
    h.push('</div></div>');
    h.push('<div class="field"><label>집 소유 여부</label><div class="seg" id="pfHomeowner">');
    h.push('<button type="button" data-v="false" class="' + (!p.homeowner ? 'on' : '') + '">무주택</button>');
    h.push('<button type="button" data-v="true" class="' + (p.homeowner ? 'on' : '') + '">보유 중</button>');
    h.push('</div></div>');
    h.push('<div class="field"><label>거주 시작 시점</label><input type="number" id="pfMonths" value="' + (p.months || 6) + '" min="1"><div class="fh">개월 이내 입주 희망</div></div>');
    h.push('<div class="notice warn"><span class="ni" aria-hidden="true">!</span><div>입력한 재무 정보는 이 브라우저 안에서만 계산에 쓰이고, 밖으로 나가지 않습니다. 실제 서비스에서도 외부 LLM으로 재무 정보를 전송하지 않습니다.</div></div>');
    return h.join('');
  }


  global.JM.views = {
    home: home,
    confirm: confirm,
    dashboard: dashboard,
    item: item,
    plan: plan,
    alerts: alerts,
    history: history,
    audit: audit,
    profileSheet: profileSheet,
    verdictSentence: verdictSentence,
    bucketOf: bucketOf,
    itemCard: itemCard,
    VERDICT: VERDICT,
    esc: esc,
    money: money,
    stamp: stamp
  };
})(window);
