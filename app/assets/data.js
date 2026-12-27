/* ============================================================
   JihaMatch 프로토타입 — 데이터 계층
   ------------------------------------------------------------
   주의: 이 파일의 모든 수치·공급 일정·매물은 **프로토타입 예시 데이터**다.
   실제 서비스에서는 Collector가 공식 API에서 수집해 Rule Store로 검증한다.
   ============================================================ */
(function (global) {
  'use strict';

  /* 데모 시계: 2026-12-07(월) 오전 8시 — 다이제스트 발송 시점으로 고정 */
  var PROTO_NOW = new Date('2026-12-07T08:00:00+09:00');
  var TODAY = '2026-12-07';

  /* ------------------------------------------------------------
     지역 — 통근(서울 기준)과 예산 친화도
     ------------------------------------------------------------ */
  var REGIONS = {
    '분당':   { id:'bundang',  commute:35, grp:'수도권', line:'분당·수원 축' },
    '수지구': { id:'suji',     commute:40, grp:'수도권', line:'분당·수원 축' },
    '용인':   { id:'yongin',   commute:55, grp:'수도권', line:'분당·수원 축' },
    '용산':   { id:'yongsan',  commute:15, grp:'수도권', line:'서울 도심' },
    '노량진': { id:'noryangjin', commute:25, grp:'수도권', line:'서울 도심' },
    '안산':   { id:'ansan',    commute:50, grp:'수도권', line:'서부 권역' },
    '인천':   { id:'incheon',  commute:45, grp:'수도권', line:'서부 권역' },
    '경기':   { id:'gyeonggi', commute:45, grp:'수도권', line:'수도권 외곽' },
    '강남':   { id:'gangnam', commute:20, grp:'수도권', line:'서울 도심' },
    '잠실':   { id:'jamsil',  commute:22, grp:'수도권', line:'서울 도심' },
    '마곡':   { id:'magok',   commute:28, grp:'수도권', line:'서울 도심' },
    '판교':   { id:'pangyo',  commute:30, grp:'수도권', line:'서부 권역' },
    '고양':   { id:'goyang',  commute:35, grp:'수도권', line:'서부 권역' },
    '성남':   { id:'seongnam',commute:30, grp:'수도권', line:'분당·수원 축' },
    '양산':   { id:'yangsan', commute:45, grp:'수도권', line:'서부 권역' },
    '김포':   { id:'gimpo',   commute:40, grp:'수도권', line:'서부 권역' },
    '남양주': { id:'namyangju',commute:55,grp:'수도권', line:'수도권 외곽' },
    '의정부': { id:'ujeongbu',commute:50, grp:'수도권', line:'수도권 외곽' }
  };

  /* ------------------------------------------------------------
     후보 — 공급·매물 신호 (예시)
     verdictHint: 판정 결과를 유도하는 신호(예: 경쟁자 수)
     ------------------------------------------------------------ */
  var CANDIDATES = [
    {
      id: 'C-01',
      name: '용인 주공 84㎡',
      region: '용인',
      kind: '매매',
      supplyTypes: ['매매'],
      price: 34000,
      unit: 84.12,
      households: 120,
      competition: 2,
      applicants: 2,
      applyStart: null, applyEnd: null,
      moveIn: '직주거 가능',
      nextAnnounce: null,
      loanLimit: null,
      lastTradeDate: '2026-11-20', trades3m: 4, lastTradePrice: 33900, askPrice: 34000,
      note: '실거래가 최근 3개월 4건. 호가와 실거래가 차이가 0.3%입니다.',
      segments: ['S1', 'S2']
    },
    {
      id: 'C-02',
      name: '분당 신축 84㎡',
      region: '분당',
      kind: '분양',
      supplyTypes: ['일반공급'],
      price: 61000,
      unit: 84.03,
      households: 9840,
      competition: 43,
      applicants: 43,
      applyStart: '2026-12-03', applyEnd: '2026-12-04',
      moveIn: '2027-06',
      nextAnnounce: '2027-06-01',
      loanLimit: 60000,
      lastTradeDate: '2026-11-28', trades3m: 6, lastTradePrice: 59800, askPrice: 61000,
      note: '수도권 일반공급 전용 84㎡만 공급됩니다.',
      segments: ['S1']
    },
    {
      id: 'C-03',
      name: '수지구 신축 84㎡',
      region: '수지구',
      kind: '분양',
      supplyTypes: ['일반공급'],
      price: 54500,
      unit: 84.80,
      households: 1200,
      competition: 58,
      applicants: 58,
      applyStart: '2026-12-06', applyEnd: '2026-12-07T11:00',
      moveIn: '2027-09',
      nextAnnounce: '2027-03-02',
      loanLimit: 55000,
      lastTradeDate: '2026-12-02', trades3m: 2, lastTradePrice: 54200, askPrice: 54500,
      note: '오늘 11시까지 접수합니다. 접수한 분들 중에서 경쟁을 붙입니다.',
      segments: ['S1']
    },
    {
      id: 'C-04',
      name: '용산 재개발 84㎡',
      region: '용산',
      kind: '분양',
      supplyTypes: ['일반공급'],
      price: 98000,
      unit: 84.50,
      households: 9840,
      competition: 61,
      applicants: 61,
      applyStart: '2026-12-03', applyEnd: '2026-12-04',
      moveIn: '2028-06',
      nextAnnounce: '2027-06-01',
      loanLimit: 90000,
      lastTradeDate: '2026-10-28', trades3m: 3, lastTradePrice: 96800, askPrice: 98000,
      note: '이번 12월 공고는 마감됐습니다. 다음 일반공급은 2027년 6월 예정입니다.',
      segments: ['S1', 'S2']
    },
    {
      id: 'C-05',
      name: '노량진 재개발 84㎡',
      region: '노량진',
      kind: '분양',
      supplyTypes: ['일반공급'],
      price: 48000,
      unit: 84.12,
      households: 2,
      competition: 43,
      applicants: 43,
      applyStart: '2026-12-07', applyEnd: '2026-12-08',
      moveIn: '2027-11',
      nextAnnounce: null,
      loanLimit: 46000,
      lastTradeDate: '2026-11-18', trades3m: 2, lastTradePrice: 47500, askPrice: 48000,
      note: '아직 안 팔린 집이 2채뿐입니다. 43명이 지원합니다.',
      segments: ['S1']
    },
    {
      id: 'C-09',
      name: '인처동 주공 84㎡',
      region: '인천',
      kind: '매매',
      supplyTypes: ['매매'],
      price: 39000,
      unit: 84.45,
      households: 320,
      competition: null,
      applicants: null,
      applyStart: null, applyEnd: null,
      moveIn: '직주거 가능',
      nextAnnounce: null,
      loanLimit: null,
      lastTradeDate: '2026-11-12', trades3m: 5, lastTradePrice: 38800, askPrice: 39000,
      note: '역세권 도보권입니다. 최근 3개월 5건 거래가 났어요.',
      segments: ['S1', 'S2']
    },
    {
      id: 'C-10',
      name: '수색 주공 84㎡',
      region: '인천',
      kind: '매매',
      supplyTypes: ['매매'],
      price: 27000,
      unit: 84.09,
      households: 180,
      competition: null,
      applicants: null,
      applyStart: null, applyEnd: null,
      moveIn: '직주거 가능',
      nextAnnounce: null,
      loanLimit: null,
      lastTradeDate: '2026-11-25', trades3m: 3, lastTradePrice: 26900, askPrice: 27000,
      note: '분당역까지 걸어서 15분이에요. 최근 3개월 3건 거래.',
      segments: ['S1']
    },
    {
      id: 'C-11',
      name: '오리역 주공 59㎡',
      region: '인천',
      kind: '분양',
      supplyTypes: ['일반공급'],
      price: 41000,
      unit: 59.12,
      households: 3,
      competition: 96,
      applicants: 96,
      applyStart: '2026-12-11', applyEnd: '2026-12-12',
      moveIn: '2027-06',
      nextAnnounce: '2027-06-01',
      loanLimit: 41000,
      lastTradeDate: '2026-11-22', trades3m: 2, lastTradePrice: 40500, askPrice: 41000,
      note: '전용 59㎡만 공급합니다. 아직 안 팔린 집이 3채인데 96명이 지원합니다.',
      segments: ['S1']
    },
    {
      id: 'C-06',
      name: '분당 재개발 매물 84㎡',
      region: '분당',
      kind: '매매',
      supplyTypes: ['매매'],
      price: 44000,
      unit: 84.33,
      households: 1,
      competition: null,
      applicants: null,
      applyStart: null, applyEnd: null,
      moveIn: '직주거 가능',
      nextAnnounce: null,
      loanLimit: null,
      lastTradeDate: '2025-10-09', trades3m: 0, lastTradePrice: 41200, askPrice: 44000,
      note: '최근 14개월 동안 거래가 없습니다. 호가는 실거래가보다 6.8% 높습니다.',
      segments: ['S1', 'S2']
    },
    {
      id: 'C-07',
      name: '경기 신혼주택 84㎡',
      region: '경기',
      kind: '분양',
      supplyTypes: ['신혼부부특별공급'],
      price: 41000,
      unit: 84.05,
      households: 1800,
      competition: 55,
      applicants: 55,
      applyStart: '2026-12-10', applyEnd: '2026-12-11',
      moveIn: '2027-09',
      nextAnnounce: '2027-03-02',
      loanLimit: 40000,
      lastTradeDate: '2026-11-05', trades3m: 3, lastTradePrice: 40500, askPrice: 41000,
      note: '신혼부부 특별공급입니다. 혼인 예고서를 예고 공고일에 내야 합니다.',
      segments: ['S1']
    },
    {
      id: 'C-08',
      name: '새 에듀타워 신축 84㎡',
      region: '용인',
      kind: '분양',
      supplyTypes: ['다자녀특별공급'],
      price: 52000,
      unit: 84.90,
      households: 640,
      competition: 12,
      applicants: 12,
      applyStart: '2026-12-15', applyEnd: '2026-12-16',
      moveIn: '2027-09',
      nextAnnounce: '2027-03-02',
      loanLimit: 52000,
      lastTradeDate: '2026-11-30', trades3m: 1, lastTradePrice: 51800, askPrice: 52000,
      note: '다자녀 특별공급입니다. 자녀가 3명이어야 지원할 수 있습니다.',
      segments: ['S1']
    }
  ];

  /* ------------------------------------------------------------
     룰 스토어 — 청약자격 판정 (예시 룰 세트)
     on_unknown: manual_review — 판정 불가를 '불가능'로 처리하지 않는다
     ------------------------------------------------------------ */
  var RULESETS = {
    '일반공급': {
      id: 'chat_apt_general',
      label: '일반공급',
      region_scope: '수도권',
      housing_type: 'APT',
      effective_from: '2024-03-05',
      effective_to: null,
      legal_basis: ['주택공급에 관한 규칙 제9조', '주택공급에 관한 규칙 제10조'],
      checks: [
        { key:'homeowner', label:'집을 더 소유하지 않아야 해요', type:'bool', expect:false, required:true,
          explain:'내 이름으로 집이 하나라도 있으면 이 공급 유형에는 지원할 수 없어요.' },
        { key:'subscription_period', label:'청약통장 가입기간', type:'months', required:true, min:24, unit:'개월',
          explain:'수도권 일반공급은 전용 통장을 24개월 이상 모아야 신청할 수 있어요.' },
        { key:'exclusive_area', label:'공급 평형', type:'area', required:true,
          explain:'이 단지는 전용 84㎡ 이하만 공급합니다. 더 넓은 평형은 나오지 않아요.' }
      ],
      effect: { eligible_when_all:['homeowner','subscription_period'], on_unknown:'manual_review' }
    },
    '신혼부부특별공급': {
      id: 'chat_apt_newlywed',
      label: '신혼부부 특별공급',
      region_scope: '수도권',
      housing_type: 'APT',
      effective_from: '2024-03-05',
      effective_to: null,
      legal_basis: ['주택공급에 관한 규칙 제14조'],
      checks: [
        { key:'newlywed', label:'혼인 예고서가 있어야 해요', type:'newlywed', required:true,
          explain:'혼인신고·예고서를 공고일 이전에 내야 해요.' },
        { key:'homeowner', label:'집을 더 소유하지 않아야 해요', type:'bool', expect:false, required:true },
        { key:'subscription_period', label:'청약통장 가입기간', type:'months', required:true, min:24, unit:'개월' },
        { key:'income', label:'배우자 합산 소득 기준', type:'income', threshold:{1:8000,2:12000,3:14000,4:16000}, unit:'만원/년' },
        { key:'net_assets', label:'순자산 기준', type:'netassets', threshold:{1:36000,2:48000,3:52000,4:55000}, unit:'만원' }
      ],
      effect: { eligible_when_all:['newlywed','homeowner','subscription_period','income','net_assets'], on_unknown:'manual_review' }
    },
    '다자녀특별공급': {
      id: 'chat_apt_multichild',
      label: '다자녀 특별공급',
      region_scope: '수도권',
      housing_type: 'APT',
      effective_from: '2024-12-01',
      effective_to: null,
      legal_basis: ['주택공급에 관한 규칙 제15조'],
      checks: [
        { key:'children', label:'자녀 수', type:'count', min:3, unit:'명',
          explain:'만 6세 미만이 세 명 이상이면 지원할 수 있어요.' },
        { key:'no_own_home', label:'부모 집을 소유하지 않아야 해요', type:'bool', expect:false, required:true },
        { key:'subscription_period', label:'청약통장 가입기간', type:'months', required:true, min:24, unit:'개월' },
        { key:'income', label:'소득 기준', type:'income', threshold:{1:8000,2:12000,3:14000,4:16000}, unit:'만원/년' },
        { key:'net_assets', label:'순자산 기준', type:'netassets', threshold:{1:36000,2:48000,3:52000,4:55000}, unit:'만원' }
      ],
      effect: { eligible_when_all:['children','no_own_home','subscription_period','income','net_assets'], on_unknown:'manual_review' }
    }
  };

  /* ------------------------------------------------------------
     비용 계산 상수 (예시)
     ------------------------------------------------------------ */
  var TAX = {
    acquisition: [
      { upto: 60000, rate: 0.030 },
      { upto: 90000, rate: 0.033 },
      { upto:120000, rate: 0.035 },
      { upto:150000, rate: 0.038 },
      { upto: Infinity, rate: 0.040 }
    ],
    agentFeeRate: 0.004,
    agentFeeCap: 500,
    registrationExempt: 160,
    repairPerPyeong: 35,
    movingBase: 60,
    movingPerFloor: 8,
    fixtures: 200,
    loanRate: 3.9,
    loanTermYears: 30,
    dsrLimit: 40,
    stressPts: [1, 2],
    homePurchaseSlip: 60000
  };

  /* ------------------------------------------------------------
     생활어 번역층 (F6)
     ------------------------------------------------------------ */
  var PLAIN = {
    '잔여 세대':'아직 안 팔린 집',
    'DSR':'월 상환액이 월 수입의 몇 %인지',
    '스트레스 DSR':'금리가 2%p 올랐을 때도 버틸 수 있는지',
    'LTV':'집값 대비 대출 비율',
    'DTI':'내 소득으로 감당할 수 있는 채무 한도',
    '전용면적':'집 넓이',
    '무상위주택요건':'집을 더 소유하지 않아야 한다는 조건',
    '청약통장':'공급을 받기 위해 미리 만들어 두는 전용 통장',
    '분양':'새 집을 정식으로 파는 것',
    '경쟁률':'몇 명이 같이 신청하는지',
    '가점제':'점수로 순위를 정하는 방식',
    '예정자':'분양 전에 먼저 당첨 순번을 뽑는 방식',
    '감면':'세금을 덜 내는 것',
    '중과':'2년 넘게 들고 팔 때 붙는 추가 세금'
  };

  /* ------------------------------------------------------------
     예시 프로필 — 60초 입력의 추정 결과
     ------------------------------------------------------------ */

  /* ------------------------------------------------------------
     상황 6가지 — 진입 화면의 카드 (직방의 대분류 선택 모델)
     ------------------------------------------------------------ */
  var PUZZLES = [
    { id:'S1', icon:'home', title:'첫 집 사기', sub:'처음이라 어디서부터 해야 할지 모르겠어요',
      profile:{ intent:'매매', homeowner:false },
      match:{ kinds:['매매','분양'], supply:['일반공급','매매'] },
      note:'공급(청약)이랑 직접 사는 집 둘 다 볼게요.' },
    { id:'S2', icon:'swap', title:'갈아타기', sub:'지금 집을 팔고 다른 집으로 옮길까 해요',
      profile:{ intent:'매매', homeowner:true },
      match:{ kinds:['매매'] },
      note:'내 집을 팔 때 붙는 비용이 먼저예요.' },
    { id:'SAFE', icon:'shield', title:'사기 피하기', sub:'요즘 housing 사기 소식이 걱정돼요',
      profile:{ intent:'매매', homeowner:false },
      match:{ kinds:['매매'] },
      focus:'trust',
      note:'실거래로 확인된 집만 먼저 보여드려요.' }
  ];

  /* ------------------------------------------------------------
     조건 프리셋 — 3가지만 알면 판정할 수 있어요
     '잘 모르겠어요'는 추정이 아니라 UNKNOWN으로 남깁니다
     ------------------------------------------------------------ */
  var COND_PRESETS = {
    budget: {
      key:'budget', label:'내 예산', q:'얼마짜리 집을 생각하고 계세요?',
      hint:'보증금까지 포함한 금액으로 대충 적어주세요. 정확히 몰라도 괜찮아요.',
      options:[
        { v:'30000', label:'3억 이하' },
        { v:'50000', label:'5억 이하' },
        { v:'70000', label:'7억 이하' },
        { v:'100000', label:'10억 이하' },
        { v:null, label:'잘 모르겠어요' }
      ]
    },
    sub: {
      key:'subscriptionMonths', label:'청약통장', q:'청약통장은 얼마나 모았어요?',
      hint:'공급 받으려고 따로 만든 통장이요. 없으면 "없음"을 고르면 돼요.',
      options:[
        { v:'0', label:'없음' },
        { v:'6', label:'6개월' },
        { v:'12', label:'1년' },
        { v:'18', label:'1년 6개월' },
        { v:'24', label:'2년 이상' },
        { v:null, label:'잘 모르겠어요' }
      ]
    },
    family: {
      key:'household', label:'가족 수', q:'같이 사는 가족은 몇 명이에요?',
      hint:'말하는 사람이 포함돼요. 자녀 수에 따라 지원 가능한 공급이 달라져요.',
      options:[
        { v:'1', label:'1인' },
        { v:'2', label:'2인' },
        { v:'3', label:'3인' },
        { v:'4', label:'4인 이상' },
        { v:null, label:'잘 모르겠어요' }
      ]
    }
  };

  var DEFAULT_PROFILE = {
    goal: '지금 집을 사야 하는데 어디서 시작해야 할지 모르겠어요',
    intent: '매매',
    from: '안산',
    to: '서울',
    commute: 40,
    budget: null,
    household: null,
    children: 0,
    months: 6,
    homeowner: false,
    monthlyIncome: null,
    annualIncome: null,
    netAssets: null,
    subscriptionMonths: null,
    newlywed: false,
    maritalStatus: '미혼',
    marriageYears: 0,
    holdingYears: null,
    no_own_home: false,
    requestArea: 84,
    employment: '근로',
    confirmed: {}
  };

  /* ------------------------------------------------------------
     용어 설명 — 인터뷰용 툴팁 (F6 확장)
     ------------------------------------------------------------ */
  var TERMS = {
    '전용면적': '집 안쪽 벽을 기준으로 넓이를 재는 기준이에요. 84㎡는 25평 조금 넘는 크기예요.',
    '평형': '평은 전용면적 기준 1평이 3.3㎡라는 뜻이에요. 84㎡는 25평이에요.',
    '청약통장': '공급을 받으려면 해당 사업자(시·군·구청, LH 등) 전용 통장을 미리 만들어야 해요. 얼마나 오래 모았는지가 자격이 됩니다.',
    '잔여 세대': '아직 안 팔린 집의 수예요. 경쟁자 수보다 이 숫자가 작으면 떨어지기 어렵습니다.',
    '실거래가': '실제로 거래가 성립된 금액이에요. 집을 내놓는 가격(호가)과 다를 수 있어요.',
    '호가': '집을 내놓는 가격이요. 실제 거래 가격과는 다를 수 있어요.',
    '낙찰': '경쟁에서 떨어지지 않고 집을 사게 되는 것.',
    '무주택': '본인 이름으로 집을 소유하고 있지 않은 상태. 청약의 기본 자격이에요.',
    '무상위주택요건': '부모님 집까지 포함해 가족 전체가 집을 소유하지 않아야 한다는 조건이에요.',
    'DSR': '매달 갚는 돈이 월 수입의 몇 퍼센트인지 나타내는 비율이에요. 기준은 40%입니다.',
    'LTV': '집값 대비 대출 금액의 비율이에요.',
    '취득세': '집을 살 때 내는 세금이에요. 집값이 높을수록 올라갑니다.',
    '중개보수': '중개사를 통해 살 때 내는 수수료예요.',
    '통장 기간': '청약통장을 만든 지 몇 개월 지났는지예요.',
    '특별공급': '신혼부부·다자녀처럼 조건에 맞는 사람에게 먼저 기회를 주는 방식이에요.',
    '일반공급': '특별공급 대상이 아니면 모두가 신청하는 방식이에요.',
    '세대구성원': '같이 사는 가족 인원수예요. 소득·순자산 기준에 반영됩니다.',
    '전세보증금': '집을 빌릴 때 전으로 먼저 내는 돈이에요.'
  };

  var EXAMPLES = [
    '안산에서 서울로 옮기고 싶어요. 통근 40분, 예산 5억.',
    '강남에서 살고 싶은데 지금 사도 될까요? 혼자 살아요.',
    '전세 2억인데 월세로 바꾸면 이득인가요?',
    '결혼한 지 1년 됐는데 신혼부부 전용 공급 있는지 궁금해요.',
    '아이 셋이랑 살 집이 필요해요. 연봉 4천500이에요.',
    '용인에서 살고 싶은데 통근 40분 안에 집이 있을까요?'
  ];

  global.JM = global.JM || {};
  global.JM.data = {
    PROTO_NOW: PROTO_NOW,
    TODAY: TODAY,
    REGIONS: REGIONS,
    CANDIDATES: CANDIDATES,
    RULESETS: RULESETS,
    TAX: TAX,
    PLAIN: PLAIN,
    TERMS: TERMS,
    PUZZLES: PUZZLES,
    COND_PRESETS: COND_PRESETS,
    DEFAULT_PROFILE: DEFAULT_PROFILE,
    EXAMPLES: EXAMPLES
  };
})(window);
