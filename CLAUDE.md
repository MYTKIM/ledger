# 우진 통합 장부 (오프라인 웹 앱)

김우진 님의 법인·개인 수입/지출 장부. https://ledger.jisokri.com 으로 게시되는 PWA.

## 게시 (2026-12-14~)
- Cloudflare Pages 프로젝트 `ujin-ledger`가 GitHub `main`을 자동 배포(빌드 없음, 출력 폴더 = 저장소 맨 위). 주소 ledger.jisokri.com(법인 도메인 jisokri.com, Cloudflare DNS) + ujin-ledger.pages.dev.
- 두 주소 모두 Cloudflare Zero Trust Access 앱 'ledger'(정책 'UJ만', 이메일 일회용 코드)로 보호. 구글 크롬 세이프 브라우징 오판 때문에 옮김 — GitHub Pages(mytkim.github.io/ledger)는 꺼 둠, CNAME 파일 만들지 말 것.
- 구글 OAuth 클라이언트(프로젝트 ujin-ledger)의 승인된 원본 https://ledger.jisokri.com, 리디렉션 https://ledger.jisokri.com/ . 주소를 바꾸면 여기도 바꿔야 로그인됨.
- `_headers`: 검색엔진 색인 금지(X-Robots-Tag), Cache-Control: no-cache. sw.js는 같은 주소 요청을 cache:'no-cache'로 받음(브라우저 캐시 때문에 '최신 버전으로 다시 열기'가 안 먹던 문제).

## 구조
- `_src/` 원본. 고칠 때는 여기만 고친다.
  - `ledger.html` 앱 본체(화면·계산). claude.ai 아티팩트 판과 같은 코드이며 저장소 API(`claude.use("db")`)만 씀.
  - `store.js` 기기 내 저장(IndexedDB) + 구글 드라이브 appDataFolder 동기화. `window.claude.use("db")`를 흉내 냄.
    months/* 문서는 거래(id) 단위 병합(u = 수정 시각, del = 삭제 표시), 나머지는 나중 저장 우선.
  - `ui.js` 동기화 표시, 이 기기 메뉴, 비밀번호 잠금, 서비스 워커 등록.
  - `sw.js` 오프라인 캐시. `build.py`가 버전 문자열을 넣는다.
  - `build.py` 원본을 합쳐 저장소 맨 위(index.html, config.js, store.js, ui.js, sw.js, manifest, icons, vendor)에 게시 파일을 만든다.
- 저장소 맨 위 파일은 빌드 결과물. 직접 고치지 말 것.
- `tools/verify_ai_export.py` AI 분석용 내보내기 파일 독립 검산(앱 코드 없이 파일만으로 월 합계·프로젝트 합계·외화 환산 재계산). `tools/AI_EXPORT_CHECK.md` ChatGPT 검증 절차.
- `holidays.json` 공휴일(한국천문연구원 특일 정보). `.github/workflows/holidays.yml`이 매달 `tools/fetch_holidays.py`로 갱신(인증키는 저장소 Secrets `KASI_KEY`). 앱은 이것 + 내장 표(KR_HOL) + 설정의 추가 휴일로 카드 결제일을 다음 영업일로 보정. 자동 작업이 커밋하므로 push 전에 pull.
- `v1/` 메뉴 개편(2026-11-12) 전 화면, `v2/` 내비게이션 개편(2026-11-20) 전 화면을 보관한 정적 사본. 빌드가 건드리지 않음. 되돌릴 때 참고(설정 › 점검·도구에서 열림).

## 화면 규칙 (2026-11-20 개편)
- 탭: 홈(맨 위 '할 일' + 탭 배지) · 거래 · 분석 · 예산([월·연 예산 | 프로젝트·행사]) · 자산(맞추기·정산 / 계좌 / 자동이체 / 예수금) · 설정(장부 구조 / 사람 / 반복·계획 / 데이터 / 점검·도구 / 기기).
- 거래 입력 버튼은 설정 빼고 모든 탭. 달 고르기는 자산·설정에서 숨김.
- 사람 목록은 하나(pplOv): 프로젝트 참가 후보(config/main.pjPeople) + 예수금 대상(config/accounts.people).
- 상품권·포인트(2026-11-22): 계좌 종류 voucher/point = 주머니(잔액 입력 전에도 0원에서 시작하는 가상 잔액 vSnap, 가용 잔액 제외, maturity=유효기간, 14일 전 '할 일'). 계좌 저장 때 같은 이름의 결제수단(kind gift)과 수입 계정 '혜택-상품권·선물 받음/포인트 적립'을 만듦. 상품권 결제의 현금 거스름은 지출 거래의 chg·chgTo(effects에서 주머니 −chg, 받은 곳 +chg). 카드로 상품권 구입은 이체 거래에 cardFrom(=m, 카드 청구에 포함, 결제일에 출금). 결제 나누기(화면: 결제수단 위 '여러 수단으로 나눠 냄' → form.multi, 카드·계좌·현금이 나머지, 상품권·포인트만이면 빈 칸이 나머지, '전부 사용'): 지출 거래의 parts[{m,a}](상품권·포인트·현금·계좌 몫, 나머지 mainAmt는 주 결제수단; 카드 청구엔 mainAmt만). 적립: reb{a,to} + 연결 수입 거래(rebOf, id=거래id-rb, 계정 혜택-포인트 적립)를 저장 때 다시 만들고 지울 때 함께 지움. 지출 합계는 상품 가격, 실질 가격 = amt − reb.a.
- 특별 지출(2026-11-22): 거래 xavg 또는 계정 규칙 config.catNoAvg(하위 포함) → isSpecial. 합계·계정·예산 집행엔 포함, personalStats 평균·예상 지출·순흐름·분석 월평균선에서 제외(계정별 평균·예산 판단·6개월 제안은 거래 xavg만 제외). 프로젝트 규칙(2026-12-07): 프로젝트·행사(ws) 지출은 기본 평균 제외(xavgOf = xavg || pjRuleOn(ws) && !inavg; 프로젝트 w.inAvg=true면 규칙 끔, 관리 창 체크). 거래 입력에서 자동 체크되지만 잠그지 않음 — 끄면 거래에 inavg=true. 계정 규칙(catNoAvg)만 잠김. 규칙 계정의 예산 집행 일정은 여유자금 전망의 '예정 큰 지출'로 날짜대로 뺌.
- 외화: 상품권·현금 결제면 '낸 금액'(fx.paid) − 현금 거스름 = 원화, 실제 적용 환율(rateEff) 표시. 결제수단 fxFee(해외 수수료 %)·fxFeeMin(간편결제: 외화 금액이 넘을 때만, 예 알리페이 3%·200위안)을 연결 카드 것과 더해 수수료 자동 채움.
- 십2조(2026-11-27): 지출 거래 t2=true(거래 입력 체크). 홈 #t2Sec에 이번 달·분기·올해 합계(법인/개인), 누르면 상세(dtKey k:"t2"). AI 내보내기 secondTithe.
- 맡은 돈과 함께 보냄(2026-11-27, 예: 순헌금): 지출 거래 cust{p,a} — amt는 내 몫(계정·예산·십2조), 통장에선 amt+a가 한 번에 나감(effects·cbTx), personLedger에서 그 사람 맡은 돈 −a. 걷을 때는 이체 @사람→내 통장.
- 거래 입력 귀속(2026-12-07): 귀속 줄은 날짜·금액 바로 밑(외화 줄 위). 귀속(또는 결제수단으로 바뀐 귀속)에 따라 지출 계정 시작값 = defCatFor(side): config.defCat{corp,me}(계정과목 화면 ★ 기본), 없으면 법인 MTG·개인 코스트코 등 마트. 계정을 직접 고른 뒤엔 안 바꿈. 이름 바꾸기·합치기 때 defCat도 따라감.
- 금액 칸: 입력 중 쉼표는 fmtLive(el,n)로(커서 유지, 0으로 시작하는 중간 상태 유지), 칸을 벗어나면(focusout, inputmode numeric) 정리.
- 프로젝트 승인예산 배분: pjAlloc(w) = 항목 배정(취소 0·마감은 쓴 만큼·나머지 max(예정,사용)) / 예비비 = 승인예산 − 배정(자동, 저장 안 함) / 항목 없이 쓴 프로젝트 지출은 예비비에서 씀. 예정비용 창 맨 위 배분 막대·승인예산 칸, 항목 입력 중 peLeft.
- 환불(2026-11-30): 원거래(지출)가 연결된 수입(refundOf) = asStat(t)로 원거래의 계정·귀속·프로젝트·예정 항목의 '−금액 지출'. 월·계정·예산·프로젝트·예정 항목·분석·상세 합계와 AI 내보내기(type expense, kind refund, 음수 amount)에 적용. 계좌 잔액(effects)·거래 목록은 실제 입금 그대로.
- 잔액 맞춤(2026-12-09): 늘었을 때 수입 항목 선택지 맨 위 '미확인 수입'(UNK_IN). 법인 계좌(kind corp)이거나 차이 10만 원 이상이면 기본 미확인 수입, 아니면 이자. 맞춤 기록 ent는 계좌가 법인이면 corp. 법인 계좌의 줄었을 때 지출 목록은 법인 계정. 원인은 맞춤 기록 → '원인 거래 기록하기'.
- 예정 항목 완료 판정(autoDone)은 환불 뺀 net이 아니라 낸 금액(paid) 기준 — 환불이 다 낸 항목을 '지난 예정 결제'로 다시 열지 않음. 완료 항목 배정은 쓴 만큼(환불분은 예비비로).
- 부가세(2026-12-11): 수입 거래 vat(부가세) — amt=공급가(매출·합계·십일조 기준), 통장엔 amt+vat(effects). 거래 입력 '부가세 10% 포함'(법인+매출 묶음이면 기본 켬, 금액 칸=입금액, vatAuto=g−round(g/1.1), 직접 고침 가능). vatLedger: 쌓인 vat − 납부(이체 to "@부가세", 계정 '부가세 납부'). 자산 #vatPanel, 법인 계좌 카드에 '부가세 빼고 쓸 수 있는 돈', 기한(1/25·4/25·7/25·10/25) 20일 전 '할 일'.
- 수입 묶음(2026-12-11): INC_GROUPS sales/pay/fin/mh/etc, incGroup(cat) = config.inGroup[cat] 또는 이름 규칙(명화|MH|아내→mh 먼저). 계정과목 수입 줄의 select로 변경. 분석 #igPanel(월12·분기8·반기6·연5 igSeg, 쌓은 막대 + 묶음·계정 표, 분석 탭은 body.wideview로 전체 폭), dtKey 'ig'. 홈 추이 수입 막대는 법인/개인 쌓음(asStat, 환불 제외).
- 지출 묶음(2026-12-11): 분석 #ogPanel — ogScope 전체(법인/개인 쌓기, 표 법인·개인→묶음)·법인·개인(ogKey: 법인 계정은 catSegs[1], 개인은 [0]; 표 묶음→계정), ogSeg 월·분기·반기·연(igBuckets 공유), asStat(환불 차감), dtKey "og"=ent|묶음.
- 십일조·십2조(2026-12-11): netSales(ym)=sales 묶음 수입 공급가. config.dream.start(기본 2026-12)부터: 십일조 = 그 달 순매출 10%, 낼 금액 = 누적(10% − 계정 /십일조/ 지출), '할 일'+'헌금 기록하기'(titheRecord). 십2조 목표 = 같은 10%, 쓴 금액 = t2 지출, 남은 금액은 누적 이월(이번 달·분기·반기·올해 표). 홈 #t2Sec.
- 하이라이트(2026-12-13): 분석 #callouts·자산 #fNotes는 bindCallouts({h,go}) — 누르면 openCmp(비교 창 #cmpOv: 달·계정별 기준/비교/차이 + 큰 거래 목록, 줄 누르면 openDetail). 예산 표 '나갈 예정 n건'은 openPendOcc. 되돌리기 안내줄은 7초. 홈 추이는 달마다 [수입(법인/개인) | 지출(법인/개인)].
- 결제일 잔액(2026-12-14): 잔액 입력 날짜에 그 계좌 카드 출금(effects e.card)이 있으면 '카드대금 X원이 아직 통장에서 빠지지 않았음' 체크(#bCardLater). 차이가 그날 카드대금과 같으면 자동 체크. 저장하면 스냅샷 cardLater=true → afterSnap이 그날 카드 출금을 이 잔액 뒤로 계산.
- 중복 경고(2026-12-14): 거래 저장 전 findDupFor — 같은 종류·계정·결제수단(수입은 계좌, 이체는 보낸>받은)·금액(부가세 포함 금액도)·앞뒤 3일이면 #dupWarn('그 기록 보기'/'그래도 저장' → form.dupOk).
- 이체 계정 시작값(2026-12-14): moveCatAuto — 기본 '계좌 이체', 받는 곳 @부가세→부가세 납부, 사람→맡은 돈, 법인 계좌→법인 아닌 계좌는 법인 정산, 적금으로→가입·납입, 적금에서→만기·해지. 계정을 직접 고르면(catPicked) 안 바꿈.
- 새 기기 첫 동기화(2026-12-14 사고): 내려받기 전엔 카드 결제일이 기본값이라 TBU를 못 찾고 저장마다 새로 만들어 수천 건이 쌓였음. 이제 dataSettled()(LedgerSync 첫 동기화 끝, 동기화 중 아님) 전엔 TBU 생성·잔액 맞춤(reconcileAll)을 미루고, 끝나면 onStatus로 다시 돌림. TBU id는 tbu-카드-청구일(고정), 만들기 전 같은 카드·청구 TBU가 있으면 안 만듦, dedupeTBU가 카드|청구일마다 가장 먼저 만든 것 하나만 남김.
- 새 기기 설정 덮어쓰기 방지(2026-12-14): store.js — 한 번도 드라이브와 맞춘 적 없는(syncedT==null) 설정 문서가 로컬에서 바뀌어 있어도 드라이브 것을 씀. 앱 — maybeRunSchedules도 dataSettled() 뒤에만(ensureCats·syncTBU가 기본값을 저장하지 않게).
- 끊어진 정산 연결(2026-12-14): 점검 ③에 '연결 정리하기'(relinkSettles) — settles·settledBy를 서로 맞추고 없는 거래를 가리키는 표시만 지움(st·settledOn·금액은 그대로). 거래를 열어 저장만 해서는 안 고쳐짐.
- 짝 잃은 잔액 맞춤(2026-12-18): 잔액 기록이 복구·동기화로 사라졌는데 그 맞춤 거래만 남으면 다음 맞춤이 같은 차이를 또 잡아 두 번 빠짐(실제 12/9·12/14 법인통장 831,660 두 건). orphanRecons() = 잔액 기록(snapTs 또는 날짜)이 없거나 첫 잔액이 된 맞춤 → reconcileAll이 lock 아닌 것은 지움, lock은 점검 ④ + 홈 '데이터 점검 필요'. 손으로 × 지우는 delSnap은 원래 맞춤도 함께 지움.
- 원인 못 찾은 차이(2026-12-18): 자산 계좌 카드 '잔액 계산' 안 details.unk — unkRecons(계좌) = 계정이 아직 미확인 지출/수입인 잔액 맞춤, 건수·합계(−지출/+입금), 펼치면 기간(앞 잔액~이 잔액)별 줄, 누르면 그 맞춤 기록(원인 거래 기록하기).
- 백업 가져오기(2026-12-14): 기본 '설정·계좌·잔액·예산만'(months 건너뜀) + '빠진 거래 되살리기'(bkMissing: 백업에만 있는 id의 거래를 u=지금으로 다시 넣음 → 예전 del 표시보다 새로워 병합에서 살아남음). 사고 때 새 기기가 불완전한 달 문서를 저장해 거래가 del 처리된 것을 되살리는 용도.
- 예산 설정에서 새 계정(2026-12-14): 항목 찾기에 쓴 이름의 계정이 없으면(찾은 게 없거나 '-'로 이어 쓴 경우) '＋ 계정 만들고 예산 정하기'(#bNewCat) — config.outCats/inCats에 넣고 저장한 뒤 바로 예산 항목을 엶. '오늘로 끝내기'는 end<=오늘이면 바로 끝난 예산으로 표시. 저장된(bBase 기준) 끝난 예산은 예산 설정 목록에서 기본 숨김, '끝난 예산도 보기 (n개)'(#bEndedTgl)로 보임. 아래 단추: 닫기 / 저장(#saveBudStay, 창 유지) / 저장하고 닫기(#saveBud) — saveBudDo(close). 금액 0인 예산은 저장 때 버려짐. 새 예산 이름 시작값 = 계정 마지막 마디(예: 쿠팡와우). 원장 적요(desc)는 비우면 이름 → 계정 순으로 씀(자동 기록·수동 기록 같음).
- 지방소득세(2026-12-18): 지출 예산 b.ltax(없으면 이름·계정에 소득세/법인세가 있고 '지방소득세'가 아니면 켬, ltaxOn) — 금액 칸은 국세만, bKRW가 ltaxOf(국세 10%, 10원 미만 버림)를 더함 → 예산·집행·알림·자동 기록 모두 합계. 기록 적요에 ltaxDesc '(국세 X + 지방소득세 Y)'. 예산 항목 창 체크 '지방소득세 10% 함께'(data-k ltax).
- 팀 UX 보고서 1번 묶음(2026-12-15, 인계 문서 docs/HANDOFF-2026-12-15.md): 홈 추이 #trend는 그릴 때 viewBox를 실제 폭(clientWidth)으로 다시 잡음(글자 px 고정, resize 때 다시 그림). section h2 = 15px·700·잉크색, 제목 옆 단추는 .sech(제목 밖). 글자 최소 13px(작은 표시만 12px, .badge 예외), 설정 › 기기 '글자 크기'(#fontScale, localStorage ldg_font_scale → html zoom). 수입 색 --in-corp/--in-me(.dot.inc/.dot.inm). 자산·설정에선 달 고르기 display:none. 로그인 전 동기화 점 회색(ui.js signedout dot-plain). 홈 요약 칸 끝 '›'·hover. igBuckets 월 모드는 올해 아닌 달 '’25.12', table.ig 합계 열·tfoot 굵게. .kpis 901~1400px 3칸. 새 기록 날짜가 오늘과 다른 달이면 #iDateNote 안내(dateNote). 결제수단은 종류 안에서 최근 6개월 사용 횟수순(methUse). 월 이동 ‹ ›는 16px SVG. 예전 화면 v1/v2는 점검·도구의 details.arch 안. '이 기기' 숨은 단추(#openDevice)는 ui.js가 body 끝에 hidden으로 둠(설정 data-go가 누름, 지우지 말 것). 분석(wideview)의 일반 표 첫 열 240px.
- 머리(2026-12-15): header.top grid `auto 1fr auto`(max-width 1208px, 분석 탭도 같은 폭) — 왼쪽 .hleft(동기화 .tools 고정 폭 15.5em + 지금 날짜·시각 .clock #nowDate/#nowTime, 어느 탭·상태에서도 자리 고정) · 가운데 .hmid(달 고르기) · 오른쪽 탭(.views, 글자 nowrap). 줄 높이 px 고정, 줄 수는 fitHeader()가 실제 너비로 정함(hdr-2 = 탭 둘째 줄, hdr-3 = 동기화·시각/탭/연·달; 숨은 연·달도 너비에 셈) → 어느 탭·기기·글자 크기에서도 탭마다 같은 모양, 구분선 고정. 탭마다 머리 모양을 다르게 하지 말 것. PC(901px 이상)에선 머리를 sticky로 화면 맨 위에 고정(z-index 25 — 팝업 .overlay 30보다 낮게, 배경은 box-shadow+clip-path로 좌우 확장, padding-top 20px/margin-top −20px로 붙어도 위치 같음). 머리 높이는 --hdrH(hdrH()) → html scroll-padding-top과 바로 가기 이동에 반영. 휴대폰 폭은 고정 안 함(머리가 3줄이라). 제목 .brand는 화면에서 숨김(h1은 화면 낭독기용, 클릭 처리 코드가 찾으므로 지우지 말 것), 부제 없앰. 동기화 표시는 상자 전체 색(ui.js paint → .sync-pill.st-ok/warn/busy/plain, 글자 span.tx는 넘치면 …, title에 전체; CSS는 build.py PWA_HEAD).
- 머리 달 = 거래 목록 달(2026-12-15): 머리에서 달을 바꾸면(shiftMonth·달 고르기) toMonthView()로 '나갈 예정' 보기·분기/올해/전체 기간을 풀고 이 달 보기로. 주차 줄(#wkBar)은 그런 보기일 때 숨기지 않고 '지금 보기 …' + 'N월 거래로 보기'(#wkMonth).
- 팀 UX 보고서 3번 묶음(2026-12-16): ① 거래 입력 '고급 ▸'(#advTgl) — .adv 줄(fxRow·t2Row·spRow·splitBox·wsRow)을 #txForm.advOff로 숨김. fxRow·t2Row·spRow는 결제수단 아래로 옮김. 펼침은 localStorage ldg_adv_open, 값이 있으면(advActive) 자동 펼침, 접어도 단추에 요약(#advOn). openTx 끝에서 advInit(+setTimeout 0). ② 바로 가기(buildJump): 항목 7개 이상이면 묶음 칩(.jg)만 — 분석은 추이/구성/항목·예산/계좌·수단(제목 글자로), 그 밖엔 앞의 h2 묶음. 묶음을 누르면 그 자리로 가고 아래 줄 #jumpSub에 안의 카드 칩(jumpOpen[view]). ③ 법인·개인 보기는 머리 달 고르기 옆 #gEntSeg 하나(gEnt, localStorage ldg_ent, setGEnt) — view.catEnt·view.ent·ogScope·avgEnt·mxEnt를 한꺼번에. 화면별 #catSeg·#ogScope·#avgSeg·#mxSeg는 CSS로 숨김, 거래 #entSeg는 '미정산'만(켜고 끄기, 끄면 gEnt). 자산·설정에선 달 고르기와 함께 숨음(fitHeader가 폭에 셈). ④ 돈 이름은 그대로, 부제(.basis)에 기준 — 기록 기준(홈 수입−지출, 분석 순현금흐름)·예산 기준(예산 N월 더 쓸 수 있는 돈)·통장 기준(자산 가용 잔액, 새 칸 '지금 쓸 수 있는 돈' = 가용 − 카드 결제 예정 + 정산 받을 돈 − 맡아 둔 돈).
- '기록에서 다시 생김'(2026-12-17): ensureCats가 다시 만든 계정은 config.catAuto[type|이름] = '날짜 · 출처(거래/예산/자동이체 이름)'. 계정과목의 태그는 단추(data-act whyauto) — 누르면 catRefs()로 지금 그 이름을 쓰는 거래·예산(끝난 것 포함)·자동이체·사람 묶음을 보여 줌. '이 계정은 맞음 — 표시 지우기'(#catOkAuto)는 catAuto 표시만 지움(나중에 지웠다 다시 생기면 다시 표시).
- 체크카드(2026-12-17): 따로 종류를 만들지 않고 bank 종류를 '계좌이체·체크카드'로 이름만 바꿈(쓰는 날 연결 계좌에서 바로 빠짐 = 계좌이체와 같은 효과). card는 '신용카드'. 계좌 편집 저장 때 새로 만든 입출금·CMA·법인 계좌에 그 계좌를 가리키는 결제수단이 없으면 같은 이름의 bank 결제수단을 만듦(code 겹치면 * 붙임).
- 국민내일배움카드(2026-12-17): 예산 탭 세 번째 보기 '내일배움'(budMode grant, #budGrant, renderGrant). 별도 문서 config/grant {acct(카드 연결 통장), method(체크카드 결제수단), corpAcct, cat(법인 복리후생 계정), pools{base 300만 2026-08-04~2031-08-03, kdt 50만 first+1년, extra 200만 state none/applied/approved — 승인 전엔 한도 0}, courses[{id,name,org,from,to,status,pool,total,grant,memo}]}. 지원금은 거래로 안 남기고 한도 장부에만. 본인부담금 = total−grant: 과목 창(#grOv)에서 ① 이체(move 법인통장→카드 통장, cat 법인 정산, gc) ② 결제(out ent corp, m 체크카드, cat 복리후생, gc) — 서로 settles/settledBy로 짝(어느 쪽을 먼저 해도). 과목↔거래 연결은 거래의 gc만 원본(grTx). 이 기능 전에 따로 기록한 거래는 과목 창의 '이 거래로 연결'(grCand: gc 없는 최근 1년 — 이체는 법인 통장→카드 통장, 결제는 내일배움카드 결제수단; grLink가 gc·짝 연결, 결제는 ent corp·비용 계정으로 바꿈). '할 일': 이체·결제 기록 전, 기본 한도 소진 시 추가 한도 신청, K-디지털 만료 30일 전.
- 거래 탭 정산 대기 줄(2026-12-17): 거래 내역 머리 아래 #pendBar — 홈 '할 일'과 같은 법인 정산 대기(allPending, 전체 기간) 건수·금액 + '정산하기'(#settleBtn) · '정산 대기만 보기/모든 거래 보기'(entSeg 미정산 토글). 없으면 숨김.
- 들썩임 막기(2026-12-17): html{scrollbar-gutter:stable}(페이지 길이에 따라 스크롤바가 생겼다 없어지며 가로로 움직이던 것). 탭 맨 위 줄 규칙: 그 화면 첫 .dash-bar에 보기·기간 고르기(.seg)가 있으면(예산 budMode, 분석 perSeg) 바로 가기(#jumpBar)를 그 줄 오른쪽으로 옮김(buildJump host, .jump.inrow, .dash-bar.jhost — 설명 p는 다음 줄; 펼친 묶음 줄 #jumpSub는 그 줄 바로 밑 오른쪽 .inhost). 그런 줄이 없는 탭(홈·자산·설정)은 머리 아래 따로 한 줄, 칩이 없어도 자리를 남김(.jump.empty). .dash는 grid-template-columns:minmax(0,1fr)(좁은 화면 가로 넘침 방지). 거래 탭의 '예수금(맡은 돈) 제외'는 바로 가기 줄 대신 정산 대기 줄 오른쪽 #custSlot(.txbar). /tmp 시험 segscan: 화면의 .seg 단추를 눌러 그 seg 위치가 그대로인지 확인.
- 팝업: 모든 팝업에 오른쪽 위 ×와 아래 단추줄(.actions). 바깥 누르기는 누르기 시작·끝이 모두 바깥일 때만 닫힘. 고치는 창(GUARD_OV)은 저장 안 한 변경이 있으면 닫기 전에 '저장하고 닫기/저장 안 하고 닫기/계속 고치기'를 묻는다. Esc는 맨 위 창만.
- 설정 화면 단추는 `data-go`로 숨은 원래 단추(#legacyTriggers 등)를 누른다. header.top .tools는 ui.js의 동기화 표시 자리라 지우면 안 됨.

## 고치고 게시하는 법
1. `_src/` 파일 수정
2. `python3 _src/build.py`
3. 커밋 후 `main`에 push → Cloudflare Pages가 1~2분 뒤 반영. 열려 있는 앱은 "새 버전" 알림 후 다시 열기.

## 데이터 원칙
- 장부 데이터는 절대 저장소에 넣지 않는다 (기기 IndexedDB와 사용자 구글 드라이브 앱 전용 폴더에만 있음).
- AI 분석용 내보내기: 사용자가 누를 때만 일반 드라이브 'U JIN Ledger AI' 폴더에 ledger_ai_latest.json·ledger_ai_transactions.csv를 덮어씀(drive.file 권한). 폴더·파일 ID는 config/main의 aiExport에 저장. 원본 동기화(appDataFolder)와 분리.
- 문서 경로: months/YYYY-MM {ym, tx[], del{}}, plans/YYYY-MM {out{}, inc{}}, config/main(결제수단·계정), config/accounts(계좌·잔액), config/budgets(예산·집행일·자동기록), config/pjplans(프로젝트 예정비용 items[]; 거래 연결은 거래의 pe 필드만 원본).
