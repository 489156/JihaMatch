/* ============================================================
   JihaMatch 프로토타입 — 비용 계산기
   ------------------------------------------------------------
   · 취득세는 누진세율로 계산
   · 모든 금액에 '근거'와 '정확도(confidence)'를 붙인다
   · 추정치는 반드시 추정이라고 표시한다
   ============================================================ */
(function (global) {
  'use strict';

  var D = global.JM.data;
  var TAX = D.TAX;

  /* 누진세율 */
  function acquisitionTax(priceMan, ruralExtra) {
    var bands = TAX.acquisition, prev = 0, tax = 0;
    for (var i = 0; i < bands.length; i++) {
      var b = bands[i];
      var top = Math.min(priceMan, b.upto);
      if (top > prev) { tax += (top - prev) * b.rate; prev = top; }
      if (priceMan <= b.upto) break;
    }
    if (ruralExtra) tax += priceMan * 0.015;
    return Math.round(tax);
  }

  function agentFee(priceMan) {
    var raw = Math.round(priceMan * TAX.agentFeeRate);
    var cap = null;
    if (priceMan <= 60000) cap = 500;
    else if (priceMan <= 90000) cap = 600;
    else if (priceMan <= 120000) cap = 700;
    else if (priceMan <= 150000) cap = 800;
    else cap = 900;
    return { amount: Math.min(raw, cap), raw: raw, cap: cap };
  }

  /* 원리금균등 월 상환액 */
  function monthlyPayment(principalMan, ratePct, years) {
    var n = years * 12;
    var r = ratePct / 100 / 12;
    if (r === 0) return principalMan / n;
    return principalMan * r / (1 - Math.pow(1 + r, -n));
  }

  function buildBreakdown(candidate, profile, opt) {
    opt = opt || {};
    var price = candidate.price;
    var isTrade = candidate.kind === '매매';
    var items = [];

    items.push({ label: '집값', amount: price, note: candidate.name + ' · ' + candidate.unit + '㎡', conf: 'high',
      source: '공급가 / 매매 호가' });

    var at = acquisitionTax(price, opt.rural);
    items.push({ label: '취득세', amount: at, note: '세율 ' + (opt.rural ? '3.0%+1.5%p' : '3.0~4.0%') + ' 누진세율', conf: 'high',
      source: '지방세법 시행령' });

    if (isTrade) {
      var af = agentFee(price);
      items.push({ label: '중개보수', amount: af.amount, note: '0.4% (상한 ' + af.cap + '만)', conf: 'high',
        source: '부동산중개업법' });
    }

    if (isTrade) {
      var pyeong = candidate.unit / 3.3058;
      var repair = Math.round(pyeong * TAX.repairPerPyeong);
      items.push({ label: '잔수리비', amount: repair, note: '평당 ' + TAX.repairPerPyeong + '만 × ' + pyeong.toFixed(1) + '평 추정',
        conf: 'low', source: '실거래 미확보 — 추정치' });
      var moving = TAX.movingBase + TAX.movingPerFloor * 10;
      items.push({ label: '이사비', amount: moving, note: '기본 ' + TAX.movingBase + '만 + 층수 기준 ' + TAX.movingPerFloor * 10 + '만', conf: 'mid',
        source: '경험치 — 추정치' });
      items.push({ label: '비품', amount: TAX.fixtures, note: '가전·가구 기본 구성', conf: 'mid', source: '경험치 — 추정치' });
    }

    var loanAmount = 0;
    var cap = candidate.loanLimit;
    var ltvCap = Math.round(price * 0.6);
    if (isTrade) loanAmount = Math.min(ltvCap, cap || ltvCap);
    else if (cap) loanAmount = Math.min(ltvCap, cap);

    var interestTotal = 0;
    if (loanAmount > 0) {
      var rate = opt.rate || TAX.loanRate;
      var mp = monthlyPayment(loanAmount, rate, TAX.loanTermYears);
      interestTotal = Math.round(mp * TAX.loanTermYears * 12);
      items.push({ label: '대출 이자', amount: interestTotal,
        note: fmt(loanAmount) + ' · ' + TAX.loanTermYears + '년 · 연 ' + rate + '% (전체 기간)',
        conf: 'high', source: 'ECOS 기준금리(예시)' });
    }

    var total = 0;
    var upfront = 0;
    items.forEach(function (i){ total += i.amount; if (i.label !== '대출 이자') upfront += i.amount; });

    return {
      items: items,
      total: total,
      upfront: upfront,
      interest: interestTotal,
      loanAmount: loanAmount,
      rate: opt.rate || TAX.loanRate,
      monthly: loanAmount > 0 ? Math.round(monthlyPayment(loanAmount, opt.rate || TAX.loanRate, TAX.loanTermYears)) : 0,
      isTrade: isTrade
    };
  }

  function scenarios(loanAmount, monthlyIncome, baseRate) {
    var out = [];
    if (!loanAmount) return out;
    var base = Math.round(monthlyPayment(loanAmount, baseRate, TAX.loanTermYears));
    var list = [{ label: '현재 금리', pt: 0 }].concat(TAX.stressPts.map(function (p){ return { label: '금리 +' + p + '%p', pt: p }; }));
    list.forEach(function (s) {
      var mp = Math.round(monthlyPayment(loanAmount, baseRate + s.pt, TAX.loanTermYears));
      var dsr = monthlyIncome ? Math.round(mp / monthlyIncome * 1000) / 10 : null;
      out.push({
        label: s.label, pt: s.pt, monthly: mp,
        dsr: dsr,
        pass: dsr === null ? null : dsr <= TAX.dsrLimit,
        over: dsr === null ? null : Math.round((dsr - TAX.dsrLimit) * 10) / 10
      });
    });
    return out;
  }

  function fmt(man) {
    if (man >= 10000) {
      var eok = Math.floor(man / 10000), rest = man - eok * 10000;
      if (rest === 0) return eok.toLocaleString('ko-KR') + '억';
      return eok.toLocaleString('ko-KR') + '억 ' + rest.toLocaleString('ko-KR') + '만';
    }
    return man.toLocaleString('ko-KR') + '만';
  }

  global.JM.cost = {
    buildBreakdown: buildBreakdown,
    scenarios: scenarios,
    acquisitionTax: acquisitionTax,
    agentFee: agentFee,
    monthlyPayment: monthlyPayment,
    fmt: fmt
  };
})(window);
