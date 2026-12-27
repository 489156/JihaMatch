/* ============================================================
   JihaMatch 프로토타입 — 판정 엔진
   ------------------------------------------------------------
   원칙 (04-아키텍처 4절)
   - 같은 입력 → 같은 출력 (결정론)
   - 판정 불가는 '불가능'으로 바꾸지 않는다 (UNKNOWN / manual_review)
   - 모든 판정은 근거(출처·산식·기준일)와 함께 나온다
   ============================================================ */
(function (global) {
  'use strict';

  var D = global.JM.data;
  var MONTH = 30.4375;

  /* ------------------------------------------------------------
     유틸
     ------------------------------------------------------------ */
  function pad(n){ return (n < 10 ? '0' : '') + n; }
  function fmtDate(d){
    if (!d) return '';
    var t = new Date(d);
    if (isNaN(t.getTime())) return String(d);
    return t.getFullYear() + '년 ' + (t.getMonth() + 1) + '월 ' + t.getDate() + '일';
  }
  function fmtDateShort(d){
    var t = new Date(d);
    if (isNaN(t.getTime())) return String(d || '');
    return (t.getMonth() + 1) + '/' + t.getDate();
  }
  function fmtMoney(man){
    if (man >= 10000) {
      var eok = Math.floor(man / 10000), rest = man - eok * 10000;
      if (rest === 0) return eok.toLocaleString('ko-KR') + '억';
      return eok.toLocaleString('ko-KR') + '억 ' + rest.toLocaleString('ko-KR') + '만';
    }
    return man.toLocaleString('ko-KR') + '만';
  }
  function monthsBetween(a, b){
    return Math.round((new Date(b) - new Date(a)) / (MONTH * 24 * 3600 * 1000));
  }
  function hoursLeft(target, now){
    return (new Date(target) - now) / 3600000;
  }
  function esc(s){
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' }[c];
    });
  }

  /* ------------------------------------------------------------
     F1. 조건 자동 구성 — 한 문장에서 4축 추정
     ------------------------------------------------------------ */
  var REGION_KEYS = Object.keys(D.REGIONS);

  function parseGoal(text) {
    var raw = String(text || '');
    var p = {};
    var guessed = {};
    var hit = function (k, v, src){ p[k] = v; if (src) p.confirmed = p.confirmed || {}, p.confirmed[k] = src; };

    /* 의도: 매매 / 전세 / 월세 */
    if (/전세/.test(raw)) hit('intent', '전세');
    else if (/월세/.test(raw)) hit('intent', '월세');
    else hit('intent', '매매');

    /* 지역 — 'A에서 B로 옮기다' > 'X에서 살다' > 단일 언급 순으로 해석 */
    var KEYS = REGION_KEYS.join('|');
    var mMove = raw.match(new RegExp(String.raw`(${KEYS}|서울)\s*(에서|부터)\s*(${KEYS}|서울)`));
    if (mMove) {
      hit('from', mMove[1], true);
      hit('to', mMove[3], true);
    } else {
      var mLive = raw.match(new RegExp(String.raw`(${KEYS}|서울)[\s\S]{0,8}?살`));
      var mFrom = raw.match(new RegExp(String.raw`(${KEYS}|서울)\s*에서`));
      if (mLive) hit('to', mLive[1], true);
      else if (mFrom) hit('from', mFrom[1], true);
      else {
        var found = REGION_KEYS.filter(function (k){ return raw.indexOf(k) >= 0; });
        if (found.length >= 2) { hit('from', found[0], true); hit('to', found[1], true); }
        else if (found.length === 1) { hit('to', found[0], true); }
        else if (/서울/.test(raw)) { hit('to', '서울', true); }
      }
    }

    /* 통근 시간 */
    var cm = raw.match(/(\d{1,3})\s*분/);
    if (cm && /통근|이동|출퇴근|출퇴/.test(raw + ' ')) hit('commute', parseInt(cm[1], 10), true);
    else if (cm) hit('commute', parseInt(cm[1], 10), true);

    /* 예산 */
    var b1 = raw.match(/(\d+(?:\.\d+)?)\s*억/);
    var b2 = raw.match(/(\d{3,})\s*만/);
    if (b1) hit('budget', Math.round(parseFloat(b1[1]) * 10000), true);
    else if (b2) hit('budget', parseInt(b2[1], 10), true);

    /* 입주 희망 시점 */
    var mo = raw.match(/(\d{1,2})\s*개월/);
    if (mo) hit('months', parseInt(mo[1], 10), true);

    /* 세대구성원 */
    var hh = raw.match(/(\d)\s*인\s*(거주|살|살고)/);
    if (hh) hit('household', parseInt(hh[1], 10), true);
    else if (/혼자|1인|홀로/.test(raw)) hit('household', 1, true);
    else if (/우린|둘이|2인/.test(raw)) hit('household', 2, true);

    /* 자녀 — 아라비아 숫자와 한자어 숫자 모두 */
    var KNUM = { '한': 1, '둘': 2, '셋': 3, '넷': 4, '다섯': 5, '두': 2, '세': 3 };
    var ch = raw.match(/아이\s*(\d)/) || raw.match(/자녀\s*(\d)/) || raw.match(/(\d)\s*명\s*(아이|자녀)/);
    if (ch) { hit('children', parseInt(ch[1], 10), true); }
    else {
      var kn = raw.match(/(아이|자녀)\s*(한|둘|셋|넷|다섯|두|세)/);
      if (kn) { hit('children', KNUM[kn[2]], true); }
      else if (/아이|자녀/.test(raw)) { hit('children', 2, true); }
    }

    /* 소득 — 연봉/월급 표기 */
    var y1 = raw.match(/연봉\s*([\d,]+)\s*억/);
    var y2 = raw.match(/연봉\s*([\d,]+)\s*만/);
    var y3 = raw.match(/연봉\s*([\d]+)천(\d*)/);
    var m1 = raw.match(/월급\s*([\d,.]+)\s*만/);
    if (y1) { hit('annualIncome', Math.round(parseFloat(y1[1].replace(/,/g, '')) * 10000), true); }
    else if (y2) { hit('annualIncome', Math.round(parseFloat(y2[1].replace(/,/g, ''))), true); }
    else if (y3) { hit('annualIncome', parseInt(y3[1], 10) * 1000 + (y3[2] ? parseInt(y3[2], 10) : 0), true); }
    else if (m1) { hit('monthlyIncome', Math.round(parseFloat(m1[1].replace(/,/g, ''))), true); }
    /* 혼인 */
    if (/신혼|결혼|예비신혼/.test(raw)) { hit('newlywed', true, true); hit('maritalStatus', '예비', true); }

    /* 첫 집 */
    if (/첫\s*집|처음\s*사|처음\s*집/.test(raw)) hit('homeowner', false, true);

    /* 표준 가정값으로 채우기 — 추정임을 표시 */
    var defaults = {
      intent:'매매', from:'', to:'서울', commute:40, budget:70000, household:1, children:0,
      months:6, homeowner:false, monthlyIncome:550, annualIncome:6600, netAssets:32000,
      subscriptionMonths:11, newlywed:false, maritalStatus:'미혼', employment:'근로',
      no_own_home:false, requestArea:84, marriageYears:0, holdingYears:null
    };
    Object.keys(defaults).forEach(function (k) {
      if (p[k] === undefined) { p[k] = defaults[k]; guessed[k] = true; }
    });
    if (p.confirmed && p.confirmed.annualIncome && !p.confirmed.monthlyIncome) {
      p.monthlyIncome = Math.round(p.annualIncome / 12);
      guessed.monthlyIncome = true;
    }
    p.annualIncome = p.annualIncome || p.monthlyIncome * 12;
    p.confirmed = p.confirmed || {};

    /* 추정이 판정을 바꾸는 항목 중 하나만 물어본다 */
    var need = null;
    if (p.intent !== '월세' && !p.confirmed.subscriptionMonths) {
      need = { key:'subscriptionMonths', label:'청약통장 가입기간',
               why:'몇 개월째 모았는지가 "지금 신청할 수 있는지"를 가릅니다',
               impact:'가장 판정을 많이 바꾸는 항목이라 먼저 여쭤봅니다' };
    } else if (!p.confirmed.monthlyIncome) {
      need = { key:'monthlyIncome', label:'월 소득',
               why:'월 상환액이 월 수입의 몇 %인지 계산하려면 필요해요',
               impact:'대출 한도 판단의 기준이 됩니다' };
    }

    return { profile: p, guessed: guessed, need: need, raw: raw };
  }

  /* ------------------------------------------------------------
     F5. 신뢰 게이트
     ------------------------------------------------------------ */
  function trustGate(c) {
    var last = c.lastTradeDate;
    var mAgo = monthsBetween(last, D.PROTO_NOW);
    var gap = c.askPrice && c.lastTradePrice ? (c.askPrice - c.lastTradePrice) / c.lastTradePrice : 0;
    var level, label, desc;
    if (c.trades3m === 0 && mAgo >= 12) {
      level = 'BAD';
      label = '실거래 확인이 어려워요';
      desc = '최근 ' + mAgo + '개월 동안 거래가 없습니다. 적정가를 확정할 수 없어 "확인 필요"로 남겼어요.';
    } else if (mAgo >= 6) {
      level = 'STALE';
      label = '실거래가 오래됐어요';
      desc = '마지막 거래가 ' + mAgo + '개월 전입니다. 가격 판단은 참고용이에요.';
    } else {
      level = 'GOOD';
      label = '실거래로 확인돼요';
      desc = '최근 3개월 ' + c.trades3m + '건, 마지막 거래 ' + fmtDateShort(last) + '.';
    }
    if (level !== 'BAD' && Math.abs(gap) >= 0.05) {
      desc += ' 호가는 실거래가보다 ' + Math.abs(Math.round(gap * 1000) / 10) + '% ' + (gap > 0 ? '높습니다' : '낮습니다') + '.';
    }
    return { level: level, label: label, desc: desc, monthsAgo: mAgo, gap: gap };
  }

  /* ------------------------------------------------------------
     F2. 판정
     ------------------------------------------------------------ */
  function money2(man){ return fmtMoney(man); }

  function checkStatus(check, profile, ctx) {
    var st = { key: check.key, label: check.label, status: 'PASS', mine: '', rule: '', out: '' };

    if (check.type === 'bool') {
      var v = profile[check.key];
      var expect = check.expect !== undefined ? check.expect : true;
      st.rule = check.explain || (expect === false ? '이 공급 유형은 집을 소유하지 않아야 지원할 수 있어요' : '이 조건을 충족해야 해요');
      if (v === undefined || v === null) {
        st.status = 'UNKNOWN'; st.mine = '확인 필요'; st.out = '값을 알려주시면 바로 판정해요';
      } else {
        st.mine = (expect === false) ? (v ? '집을 소유하고 있어요' : '무주택이에요') : (v ? '충족해요' : '안 돼요');
        if (v === expect) { st.status = 'PASS'; st.out = '조건 충족'; }
        else { st.status = 'FAIL'; st.out = (expect === false) ? '이 공급 유형에는 지원할 수 없어요' : '이 조건을 충족해야 해요'; }
      }
      return st;
    }

    if (check.type === 'newlywed') {
      var ms = profile.maritalStatus;
      st.rule = '결혼한 지 3년 이내면 신혼부부 특별공급에 지원할 수 있어요';
      if (ms === '기혼' && (profile.marriageYears || 0) >= 3) { st.status='FAIL'; st.mine='결혼 3년 경과'; st.out='이 유형에는 지원할 수 없어요'; return st; }
      if (profile.newlywed) { st.status='PASS'; st.mine='혼인 예고서 제출'; st.out='조건 충족'; return st; }
      st.status='COND'; st.gap=1; st.mine='혼인 예정 아님'; st.out='혼인 예고서를 내면 지원 가능';
      return st;
    }

    if (check.type === 'months') {
      var have = profile.subscriptionMonths;
      st.rule = check.explain || ('최소 ' + check.min + '개월이 필요해요');
      if (have === undefined || have === null) { st.status='UNKNOWN'; st.mine='확인 필요'; st.out='값을 알려주시면 바로 판정해요'; return st; }
      st.mine = have + '개월';
      if (have >= check.min) { st.status='PASS'; st.out='조건 충족'; }
      else {
        var gap = check.min - have;
        st.gap = gap;
        st.status = gap <= 24 ? 'COND' : 'FAIL';
        st.out = gap <= 24 ? (gap + '개월 더 모으면 지원 가능') : '통장 기간을 채우기엔 시간이 너무 걸려요';
      }
      return st;
    }

    if (check.type === 'count') {
      var c = profile.children;
      st.rule = check.explain || ('자녀 ' + check.min + '명 이상이어야 해요');
      if (c === undefined || c === null) { st.status='UNKNOWN'; st.mine='확인 필요'; st.out='값을 알려주시면 바로 판정해요'; return st; }
      st.mine = '자녀 ' + c + '명';
      if (c >= check.min) { st.status='PASS'; st.out='조건 충족'; }
      else { st.status='COND'; st.gap = check.min - c; st.out = (check.min - c) + '명 더 있으면 지원 가능'; }
      return st;
    }

    if (check.type === 'income') {
      var inc = profile.annualIncome;
      var hh = Math.max(1, profile.household || 1);
      var thr = check.threshold[hh] || check.threshold[4];
      st.rule = '연 ' + fmtMoney(thr * 10000) + ' 원 이하여야 해요 (' + hh + '인 기준)';
      if (inc === undefined || inc === null) { st.status='UNKNOWN'; st.mine='확인 필요'; st.out='연봉을 알려주시면 바로 판정해요'; return st; }
      st.mine = '연 ' + fmtMoney(inc * 10000) + ' 원';
      if (inc <= thr) { st.status='PASS'; st.out='조건 충족'; }
      else { st.status='FAIL'; st.out='기준을 넘어서 이 유형으로는 지원 어려워요'; }
      st.threshold = thr;
      return st;
    }

    if (check.type === 'netassets') {
      var na = profile.netAssets;
      var hh2 = Math.max(1, profile.household || 1);
      var thr2 = check.threshold[hh2] || check.threshold[4];
      st.rule = '순자산 ' + fmtMoney(thr2 * 10000) + ' 원 이하여야 해요 (' + hh2 + '인 기준)';
      if (na === undefined || na === null) { st.status='UNKNOWN'; st.mine='확인 필요'; st.out='순자산을 알려주시면 바로 판정해요'; return st; }
      st.mine = '순자산 ' + fmtMoney(na * 10000) + ' 원';
      if (na <= thr2) { st.status='PASS'; st.out='조건 충족'; }
      else { st.status='FAIL'; st.out='기준을 넘어서 이 유형으로는 지원 어려워요'; }
      st.threshold = thr2;
      return st;
    }

    if (check.type === 'area') {
      st.rule = '이 단지는 전용 ' + (ctx.maxArea ? ctx.maxArea : '-') + '㎡ 이하만 공급해요';
      if (!ctx.maxArea) { st.status='PASS'; st.mine='-'; st.out='조건 충족'; return st; }
      if (ctx.requestArea && ctx.requestArea <= ctx.maxArea) {
        st.status='PASS'; st.mine='희망 ' + ctx.requestArea + '㎡'; st.out='조건 충족';
      } else {
        st.status='COND'; st.gap=1;
        st.mine = ctx.requestArea ? ('희망 ' + ctx.requestArea + '㎡') : '평형 미정';
        st.out = (ctx.requestArea ? ctx.requestArea + '㎡는 안 나와요. ' : '') + '평형을 ' + ctx.maxArea + '㎡ 이하로 좁히면 돼요';
      }
      return st;
    }

    st.status = 'UNKNOWN';
    st.mine = '확인 필요';
    st.rule = '판정하려면 값이 필요해요';
    st.out = '값을 알려주시면 바로 판정해요';
    return st;
  }

  function dsrCheck(bd, profile) {
    var st = { key:'dsr', label:'대출 부담', status:'PASS', mine:'', rule:'', out:'' };
    st.rule = '매달 갚는 돈이 월 수입의 ' + D.TAX.dsrLimit + '% 이하여야 해요';
    if (!bd.loanAmount) {
      st.status = 'PASS'; st.mine = '대출 없음'; st.out = '조건 충족'; return st;
    }
    if (!profile.monthlyIncome) {
      st.status = 'UNKNOWN'; st.soft = true;
      st.mine = '월 수입 확인 필요';
      st.out = '월 수입을 알면 힘들지 판단할 수 있어요';
      return st;
    }
    var mp = bd.monthly;
    var dsr = Math.round(mp / profile.monthlyIncome * 1000) / 10;
    st.mine = '월 ' + fmtMoney(mp) + ' 원 ÷ 월 ' + fmtMoney(profile.monthlyIncome) + ' 원';
    st.dsr = dsr;
    if (dsr <= D.TAX.dsrLimit) { st.status='PASS'; st.out = dsr + '% — 부담 괜찮아요'; }
    else { st.status='FAIL'; st.out = dsr + '% — 지금 대출 조건으로는 어려워요'; }
    return st;
  }

  function matchesPuzzle(c, puzzle) {
    if (!puzzle || !puzzle.match) return true;
    if (puzzle.match.kinds && puzzle.match.kinds.indexOf(c.kind) < 0) return false;
    if (puzzle.match.supply && c.supplyTypes) {
      var ok = c.supplyTypes.some(function (t){ return puzzle.match.supply.indexOf(t) >= 0; });
      if (!ok) return false;
    }
    return true;
  }

  function judge(candidate, profile) {
    var checks = [];
    var reasons = [];
    var unknowns = [];
    var verdict = 'POSSIBLE';
    var trust = trustGate(candidate);
    var rs = null;
    var supplyType = candidate.supplyTypes[0];
    var COST = global.JM.cost;

    if (candidate.kind === '분양' && D.RULESETS[supplyType]) {
      rs = D.RULESETS[supplyType];
      var ctx = { maxArea: candidate.unit, requestArea: profile.requestArea || null };
      rs.checks.forEach(function (chk) {
        var st = checkStatus(chk, profile, ctx);
        st.ruleSet = rs.id;
        st.effective = rs.effective_from;
        checks.push(st);
      });
    }

    var bd = COST.buildBreakdown(candidate, profile, {});
    var dsr = dsrCheck(bd, profile);
    checks.push(dsr);

    var budgetSt = { key:'budget', label:'내 예산', status:'PASS', mine:'', rule:'집값이 예산 이하여야 해요', out:'' };
    if (profile.budget === undefined || profile.budget === null) {
      budgetSt.status = 'UNKNOWN'; budgetSt.soft = false;
      budgetSt.mine = '확인 필요';
      budgetSt.out = '예산을 알려주시면 바로 판정해요';
      unknowns.push({ key:'내 예산', why:'얼마까지 살 수 있는지 몰라 집값과 비교하지 못했어요', action:'상단에서 예산을 고쳐주세요' });
    } else if (candidate.price > profile.budget) {
      var over = candidate.price - profile.budget;
      var ratio = over / profile.budget;
      budgetSt.status = ratio <= 0.25 ? 'COND' : 'FAIL';
      budgetSt.mine = '예산 ' + fmtMoney(profile.budget);
      budgetSt.out = ratio <= 0.25
        ? ('예산을 ' + fmtMoney(over) + ' 원 더 확보하면 가능해요')
        : ('집값이 예산을 ' + fmtMoney(over) + ' 원 넘어요');
    } else {
      budgetSt.mine = '예산 ' + fmtMoney(profile.budget);
      budgetSt.out = '조건 충족';
    }
    checks.push(budgetSt);

    if (candidate.kind === '매매' && (profile.holdingYears === undefined || profile.holdingYears === null)) {
      unknowns.push({ key:'보유 기간', why:'언제부터 집을 소유하고 계신지 몰라 양도소득세 중과 여부를 계산하지 못했어요', action:'보유 시작 시점을 알려주세요' });
    }

    var competitionFail = false;
    if (candidate.competition && candidate.households && candidate.households <= 5 && candidate.competition >= 20) {
      competitionFail = true;
      reasons.push({ kind:'bad', text:'아직 안 팔린 집이 ' + candidate.households + '채인데 ' + candidate.competition + '명이 지원합니다. 지금 신청하면 떨어질 가능성이 높아요.' });
    }

    var hasUnknown = false, hasFail = false, hasCond = false;
    checks.forEach(function (st) {
      if (st.status === 'UNKNOWN') { if (!st.soft) hasUnknown = true; }
      else if (st.status === 'FAIL') hasFail = true;
      else if (st.status === 'COND') hasCond = true;
    });

    if (trust.level === 'BAD') {
      unknowns.push({ key:'최근 실거래', why: trust.desc, action:'최근 거래가 있는 주변 단지를 대신 보거나, 중개사에게 지금 거래가 있는지 확인' });
    }

    checks.forEach(function (st) {
      if (st.status === 'UNKNOWN' && !st.soft) {
        unknowns.push({ key: st.label, why: st.rule + ' — ' + st.out, action:'값을 입력하면 바로 판정돼요' });
      }
    });

    if (hasUnknown) verdict = 'UNKNOWN';
    else if (hasFail) verdict = 'NOT_NOW';
    else if (hasCond) verdict = 'CONDITIONAL';
    if (competitionFail) verdict = 'NOT_NOW';
    if (trust.level === 'BAD' && candidate.kind === '매매') verdict = 'UNKNOWN';

    var firstStep = buildFirstStep(candidate, profile, checks, verdict, reasons, bd, trust);
    var plan = buildPlan(candidate, profile, checks, verdict, reasons, unknowns, trust, firstStep);

    return {
      candidate: candidate,
      verdict: verdict,
      competitionFail: competitionFail,
      trust: trust,
      checks: checks,
      reasons: reasons,
      unknowns: unknowns,
      firstStep: firstStep,
      plan: plan,
      ruleSet: rs,
      supplyType: supplyType,
      cost: bd
    };
  }

  function buildFirstStep(c, profile, checks, verdict, reasons, bd, trust) {
    var cond = checks.filter(function (s){ return s.status === 'COND'; })[0];
    var bad = (reasons || []).filter(function (r){ return r.kind === 'bad'; })[0];

    if (verdict === 'NOT_NOW') {
      return { text:'지금 신청하지 말고 기다리기',
               sub: bad ? bad.text : (c.nextAnnounce ? '다음 공고는 ' + fmtDate(c.nextAnnounce) + ' 예정이에요' : '조건을 먼저 정리해 보세요'),
               kind:'wait' };
    }
    if (c.kind === '분양' && c.applyEnd) {
      var h = hoursLeft(c.applyEnd, D.PROTO_NOW);
      if (h > 0 && h < 24) {
        return { text:'오늘 ' + fmtDateShort(c.applyEnd) + ' 접수 마감 전까지 신청', sub:'약 ' + Math.round(h) + '시간 남음', kind:'urgent' };
      }
    }
    if (cond && cond.key === 'subscription_period') {
      return { text:'청약통장에 매달 납입하기', sub:'지금 ' + profile.subscriptionMonths + '개월 · ' + cond.gap + '개월 더 모으면 지원 가능', kind:'prepare' };
    }
    if (cond && cond.key === 'newlywed') {
      return { text:'혼인 예고서 발급받기', sub:'관할 주민센터에서 바로 나옵니다', kind:'prepare' };
    }
    if (cond && cond.key === 'children') {
      return { text:'자녀 수에 맞는 공급 유형으로 다시 보기', sub:'자녀 ' + profile.children + '명 기준', kind:'prepare' };
    }
    if (cond && cond.key === 'budget') {
      return { text:'예산을 조금 더 확보하는 방법부터 보기', sub:cond.out, kind:'prepare' };
    }
    if (cond && cond.key === 'exclusive_area') {
      return { text:'평형 ' + c.unit + '㎡ 이하로 좁혀 보기', sub:'이 단지는 전용 ' + c.unit + '㎡까지만 나와요', kind:'prepare' };
    }
    if (c.kind === '매매' && profile.homeowner) {
      return { text:'내 집부터 팔기', sub:'잔돈이 이어져야 옮길 수 있어요', kind:'prepare' };
    }
    if (c.kind === '매매') {
      if (trust && trust.level === 'BAD') {
        return { text:'실거래가 확인된 집으로 다시 보기', sub: trust.desc, kind:'prepare' };
      }
      return { text:'총비용표를 확인한 뒤 중개사에게 연락하기',
               sub:'지금 필요한 돈 ' + fmtMoney(bd.upfront) + '원 · 취득세·보수 포함', kind:'prepare' };
    }
    return { text:'공고 전문의 자격 항목부터 체크하기', sub:'직접 확인할 수 있어요', kind:'prepare' };
  }


  function buildPlan(c, profile, checks, verdict, reasons, unknowns, trust, firstStep) {
    var steps = [];

    steps.push({ k: 'first', kind: '첫 걸음', title: '첫 걸음',
                 text: firstStep ? firstStep.text : '지금 바로 할 수 있는 것',
                 body: firstStep ? firstStep.sub : '30초 안에 끝나게 설계했어요.' });

    var cond = checks.filter(function (s){ return s.status === 'COND'; })[0];
    if (cond && cond.key === 'subscription_period') {
      steps.push({ k: 'next', kind: '그 다음', title: '청약통장 기간 채우기',
        text: '전용 통장에 ' + (cond.gap + profile.subscriptionMonths) + '개월째까지 모으기',
        body: '지금 ' + profile.subscriptionMonths + '개월, ' + cond.gap + '개월 더 모으면 이 단지에 지원할 수 있어요.' });
      steps.push({ k: 'doc', kind: '서류', title: '미리 준비할 서류',
        text: '가족관계증명서 · 주민등록등본 · 소득증명',
        body: '인터넷 주민센터에서 발급받을 수 있어요. 접수일에 몰리지 않게 미리 받아두세요.' });
    } else if (c.kind === '분양') {
      steps.push({ k: 'next', kind: '그 다음', title: '공고 자격 항목 확인',
        text: '무주택 요건 · 통장 기간 · 평형 · 자격 유형',
        body: '공고문에 적힌 자격을 그대로 체크하면 됩니다.' });
      steps.push({ k: 'doc', kind: '서류', title: '미리 준비할 서류',
        text: '가족관계증명서 · 주민등록등본 · 소득증명',
        body: '발급에 1~3일이 걸려요. 접수일 이틀 전까지 받는 게 안전해요.' });
    } else {
      steps.push({ k: 'next', kind: '그 다음', title: '총비용표로 확인',
        text: '취득세·중개보수·잔수리까지 합친 금액 보기',
        body: '공급가만 보고 결정하면 나중에 예산이 모자랍니다.' });
      steps.push({ k: 'doc', kind: '서류', title: '미리 준비할 서류',
        text: '등기부등본 · 주민등록등본 · 대출잔액증명',
        body: '매매 계약 전에 잔액을 확인하면 잔돈 조건을 바로 조율할 수 있어요.' });
    }

    if (c.applyEnd) {
      var h = hoursLeft(c.applyEnd, D.PROTO_NOW);
      var urgent = h > 0 && h < 24;
      steps.push({ k: 'deadline', kind: '기한', title: '기한',
        text: '접수 ' + fmtDateShort(c.applyStart) + ' ~ ' + fmtDateShort(c.applyEnd),
        body: h > 0 ? ('약 ' + Math.round(h) + '시간 남았어요') : '마감되었습니다',
        date: c.applyEnd, urgent: urgent });
    }
    if (c.nextAnnounce) {
      steps.push({ k: 'deadline', kind: '기한', title: '다음 기회',
        text: '다음 공고는 ' + fmtDate(c.nextAnnounce) + ' 예정',
        body: '이번을 놓치면 그때까지 기다려야 해요.', date: c.nextAnnounce });
    }
    if (c.nextAnnounce || c.applyEnd) {
      steps.push({ k: 'miss', kind: '놓치면', title: '놓치면',
        text: '다음 공고까지 ' + Math.max(1, monthsBetween(D.PROTO_NOW, c.nextAnnounce || c.applyEnd)) + '개월을 기다려야 해요',
        body: '공급 일정은 국가가 정하는 거라 저희도 바꿀 수 없습니다.' });
    }
    steps.push({ k: 'risk', kind: '주의', title: '나중에 팔 때',
      text: '2년 넘게 들고 팔면 추가 세금이 붙습니다',
      body: '실거주 2년 경과 세제 요건은 감안해서 매입 시점을 정하세요.' });

    if (trust.level === 'BAD') {
      steps.push({ k: 'risk', kind: '주의', title: '가격 주의',
        text: trust.desc, body: '실거래가 확인되기 전까지는 가격을 믿지 마세요.' });
    }

    return steps;
  }

  /* ------------------------------------------------------------
     감사 로그 — 판정 입력·출력 전체 기록
     ------------------------------------------------------------ */
  var AUDIT = [];
  function audit(decisionId, kind, payload) {
    var entry = {
      decision_id: decisionId,
      ts: new Date(D.PROTO_NOW).toISOString(),
      kind: kind,
      payload: payload
    };
    AUDIT.push(entry);
    return entry;
  }
  function auditLog(){ return AUDIT; }
  function auditClear(){ AUDIT.length = 0; }

  global.JM.engine = {
    parseGoal: parseGoal,
    judge: judge,
    trustGate: trustGate,
    audit: audit,
    auditLog: auditLog,
    auditClear: auditClear,
    fmtMoney: fmtMoney,
    fmtDate: fmtDate,
    fmtDateShort: fmtDateShort,
    esc: esc,
    hoursLeft: hoursLeft,
    monthsBetween: monthsBetween,
    matchesPuzzle: matchesPuzzle
  };
})(window);
