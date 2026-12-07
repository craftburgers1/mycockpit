'use strict';
/* MyCockpit v1 — single-file vanilla app. Data model: see ai-agent.txt */
const VERSION = '1.2.0', KEY = 'mycockpit.v1';
const TYPES = ['ring', 'gauge', 'sparkline', 'countdown', 'streak', 'list', 'stat'];
const SIZES = ['small', 'medium', 'large'];
const LANGS = ['ko', 'en', 'ja'], LOC = { ko: 'ko-KR', en: 'en-US', ja: 'ja-JP' };
const THEMES = ['auto', 'light', 'dark'];
const ACCENTS = { blue: '#0a84ff', green: '#30d158', indigo: '#5e5ce6', orange: '#ff9f0a', pink: '#ff375f', purple: '#bf5af2', red: '#ff453a', teal: '#40c8e0', yellow: '#ffcc00', mint: '#00c7be' };
const EMOJI = ['💰', '🏪', '📈', '📅', '🔥', '💪', '📚', '☕', '🏃', '💧', '🧾', '⭐'];
const REPO = 'https://github.com/craftburgers1/mycockpit';
const QKEY = 'mycockpit.quotes', GKEY = 'mycockpit.guide';
const AGENT_ST = ['checking', 'waiting', 'done', 'alert', 'paused'];
const MUSINSA_URL = 'https://www.musinsa.com/search/goods?keyword=%EB%8B%88%ED%8A%B8'; // live search page (a single product id would go stale)
const QUOTES_URL = 'https://raw.githubusercontent.com/craftburgers1/mycockpit/quotes/quotes.json';
const FX_URL = 'https://api.frankfurter.dev/v1/';
const FXRE = /^([A-Z]{3})([A-Z]{3})=X$/;
const CATALOG = '^KS11, ^KQ11, 005930.KS, 000660.KS, 005380.KS, 035420.KS, 035720.KS, AAPL, TSLA, NVDA, BTC-USD';

const I18N = {
  ko: {
    asof: s => `${s} 기준`, q_fail: s => `시세 갱신 실패 · ${s} 값`, q_sample: '샘플 값', q_fail_s: '시세 갱신 실패 · 샘플 값', q_refresh: '지금 시세 새로고침', q_ok: '시세를 갱신했어요', q_failed: '시세를 갱신하지 못했어요. 직전 값을 유지합니다',
    q_soon: '지원 예정', q_stale: '지연', pf_value: '평가금액', pf_pl: '평가손익', pf_ret: '수익률', pf_shares: n => `${n}주`, pf_avg: '평단', close: '닫기', go_link: '바로가기', links: '바로가기',
    e_url: '연결 URL', e_urllabel: '버튼 이름', e_links: '추가 링크 (최대 4개)', e_addl: '+ 링크 추가', e_dell: '링크 삭제', e_symbol: '종목 심볼', e_shares: '수량', e_avg: '평단가',
    e_symhint: '심볼 예: 005930.KS, AAPL, USDKRW=X. 심볼을 넣으면 시세가 자동 갱신됩니다.', e_url_bad: 'http/https 주소만 연결할 수 있어 나머지는 저장하지 않았어요',
    ai_quote: '자동 시세', ai_quote_d: `지표에 symbol을 넣고 위젯에 refresh {mode:"quote"}를 두면 값·등락률·추세선이 자동으로 채워집니다. 환율은 USDKRW=X처럼 통화 두 개 + "=X" 규칙이면 모두 됩니다(JPY 기준은 100엔 환산). 주식·지수·코인은 카탈로그 심볼만 됩니다: ${CATALOG}. 그 밖의 심볼은 "지원 예정"으로 표시됩니다. shares·avgPrice를 넣으면 평가금액·평가손익·수익률을 계산합니다.`,
    ai_links: 'url·urlLabel·links[{label,url}]로 상세 화면에 바로가기 버튼을 답니다. http/https 주소만 됩니다.',
    help: '사용법', ob_eyebrow: '마이콕핏이 처음이신가요?', ob_h: 'AI가 대신 일하는 시대,<br>한 화면에 모으는 <em>나만의 도화지</em>',
    ob_lead: '내 AI가 지금 무슨 일을 하는지, 내가 쓰는 앱·구독·자산이 어떻게 돌아가는지 한 화면에서 봅니다.',
    ob_why_t: '왜 필요한가요', ob_why: ['앞으로 일은 AI 에이전트가 합니다. 나는 콕핏에서 "지금 뭐가 돌아가고 있나"만 보면 됩니다.', '여기저기 흩어져 있던 앱·구독·매출·자산이 한 판에 모입니다.', '사람마다 시키는 일이 다르니까, 무엇이든 꽂을 수 있는 도화지로 만들었습니다.'],
    ob_ex_t: '이렇게 보입니다', ob_ex1: '쇼핑 가격 추적', ob_ex1_d: 'AI에게 시켜 둔 일이 살아 있는 현황으로 뜹니다. 누르면 상세가 열리고 상품 페이지로 갑니다.',
    ob_ex2: '내 구독·앱 한눈에', ob_ex2_d: '결제일이 가까운 순서로 보입니다. 누르면 해지·관리 페이지로 바로 갑니다.', ob_ex2_w: '내 구독', ob_ex2_l: '구독 관리 열기',
    ob_ex3: '주식·환율·매출 워치', ob_ex3_d: '시세가 알아서 갱신됩니다. 누르면 증권사·대시보드로 바로 갑니다.',
    ob_how_t: '쓰는 법은 3단계', ob_s1: '내 AI 연결 주소를 복사해서 내 AI(클로드·챗GPT·피클)에게 붙여넣기', ob_s1_b: '내 AI 연결 주소 복사',
    ob_s2: '원하는 일을 말로 시키기', ob_s2_e: ['무신사 이 옷 가격을 6시간마다 확인해서 마이콕핏에 올려줘', '내 구독 정리해서 콕핏 만들어줘'],
    ob_s3: 'AI가 만들어 준 링크를 누르면 내 도화지에 바로 꽂힙니다', ob_s3_n: 'AI가 새로 확인할 때마다 링크를 다시 주면, 누를 때 현황이 갱신됩니다.',
    ob_say: '내 AI에게 시킬 말 한 번에 복사', ob_try: '예시 콕핏 체험해 보기', ob_close: '둘러보기', ob_tried: '예시 콕핏을 추가했어요. 눌러 보세요', s_help: '사용법 다시 보기', s_help_btn: '열기',
    say: (s, a) => `너는 지금부터 내 마이콕핏(MyCockpit) 담당이야.\n1) 먼저 이 규격 문서를 읽어: ${s}\n2) 내가 시키는 일을 규격에 맞는 콕핏으로 만들고, 누르면 바로 추가되는 링크(${a}?cockpit=...)로 줘.\n3) 주기적으로 확인하는 일이면 확인할 때마다 같은 id로 새 링크를 줘. 몇 번째 확인인지, 달라진 점, 다음 확인 시각이 보이게.\n4) 모르는 숫자는 지어내지 말고, 내 개인정보는 넣지 마.\n\n첫 번째로 시킬 일: [여기에 적기. 예: 무신사 이 옷 가격을 6시간마다 확인해서 마이콕핏에 올려줘]`,
    ag_checking: '체크 중', ag_waiting: '대기 중', ag_done: '완료', ag_alert: '알림', ag_paused: '일시정지', ag_count: n => `${n}회차`, ag_next: x => `다음 확인 ${x}`, ag_last: x => `마지막 확인 ${x}`,
    ag_hist: '최근 확인 이력', ag_every: (n, u) => `${n}${{ m: '분', h: '시간', d: '일' }[u]}마다 `, sample_note: '예시 데이터입니다. 실제 가격이 아니에요.',
    ai_easy_t: '내 AI에게 일 시키기', ai_easy_d: '어려운 설정 없이, 복사해서 붙여넣고 말로 시키면 됩니다.', ai_dev: '개발자용 자세히 보기',
    ai_agent: 'AI 작업 현황 (v1.2)', ai_agent_d: 'agent {status, intervalSec, checkCount, lastCheckAt, nextCheckAt, subtitle, history[{at, note}]}와 지표의 note로 "6시간마다 체크 중 · 14회차 · 변동 없음" 같은 살아 있는 현황을 표시합니다. status는 checking, waiting, done, alert, paused 중 하나입니다.',
    tab_cockpit: '콕핏', tab_ai: 'AI 연결', tab_gallery: '갤러리', tab_settings: '설정',
    add: '+ 콕핏 추가', edit: '편집', done: '완료', count: n => `콕핏 ${n}개`,
    goal: '목표', reached: '목표 달성', total: '합계', days: '일', streak_days: '일 연속', items: n => `${n}개`,
    empty: '아직 콕핏이 없어요', empty_go: '갤러리에서 추가',
    move_up: '앞으로 이동', move_down: '뒤로 이동', remove: '삭제', check_today: '오늘 완료 체크',
    del_q: '이 콕핏을 삭제할까요?', cancel: '취소', save: '저장', ok: '확인',
    g_presets: '프리셋', g_custom: '커스텀 콕핏', g_custom_d: '이름·아이콘·지표·목표·단위·색을 직접 정해 나만의 콕핏을 만듭니다.', g_make: '만들기',
    g_add: '추가', g_remove: '제거', added: '추가했어요', removed: '제거했어요',
    e_new: '새 콕핏', e_edit: '콕핏 편집', e_title: '이름', e_icon: '아이콘', e_type: '타입', e_size: '크기', e_color: '색',
    e_goal: '목표', e_unit: '단위', e_metrics: '지표', e_label: '항목 이름', e_value: '값', e_date: '날짜', e_addm: '+ 지표 추가', e_delm: '지표 삭제',
    small: '소 1×1', medium: '중 2×1', large: '대 2×2',
    ty_ring: '링', ty_gauge: '게이지', ty_sparkline: '스파크라인', ty_countdown: 'D-day', ty_streak: '스트릭', ty_list: '리스트', ty_stat: '숫자',
    td_ring: '첫 지표 ÷ 목표를 링으로', td_gauge: '첫 지표 ÷ 목표를 반원 게이지로', td_sparkline: '지표별 값·등락률·추세선(series)', td_countdown: '지표별 날짜(date) 또는 매월 일(day)까지 D-day',
    td_streak: '지표별 연속 일수와 최근 7일(done)', td_list: '항목·값 목록', td_stat: '큰 숫자 하나와 등락률',
    ai_title: 'AI 에이전트 연결', ai_desc: '피클·클로드·챗GPT 등 어떤 AI든 아래 규격 문서(ai-agent.txt)를 읽으면 콕핏 위젯 JSON을 만들거나 갱신할 수 있습니다.',
    ai_spec: '규격 요약', ai_spec_d: '위젯 하나는 {version, id, type, size, title, icon, accent, metrics[], goal, unit, updatedAt} 형태의 JSON이고, v1.1부터 url, urlLabel, links[], refresh와 지표의 symbol, shares, avgPrice를 선택으로 쓸 수 있습니다. 같은 id를 가져오면 기존 위젯이 갱신됩니다.',
    ai_sizes: '크기: small(1×1) · medium(2×1) · large(2×2) / 색: blue, green, indigo, orange, pink, purple, red, teal, yellow, mint 또는 #RRGGBB / 아이콘: 이모지 1개',
    ai_url: '연결 URL', ai_copy_spec: '규격 URL 복사', ai_copy_app: '앱 URL 복사', ai_open_spec: '규격 문서 열기',
    ai_prompts: '복사용 프롬프트', copy: '복사', copied: '복사했어요', copy_fail: '복사하지 못했어요',
    p1_t: '새 콕핏 만들기', p2_t: '기존 데이터 갱신', p3_t: 'URL 링크로 받기',
    p1: (s, a) => `아래 규격 문서를 읽고 마이콕핏(MyCockpit) 위젯 JSON을 만들어 줘.\n규격: ${s}\n만들 위젯: [예: 이번 달 식비 예산 60만원 중 현재 38만원 사용, 링 게이지, 중간 크기 / 또는: 삼성전자 30주 평단 72,000원 자동 시세 포트폴리오, 네이버 금융 바로가기 포함]\n규칙: 규격의 스키마 필드만 사용하고, JSON만 코드블록 하나로 출력하고, 개인정보는 넣지 마.`,
    p2: (s, a) => `아래는 내 마이콕핏 내보내기 JSON이야. 규격(${s})을 지키면서 id는 그대로 두고 다음 변경만 반영해서 전체 JSON을 다시 줘. updatedAt은 지금 시각으로 바꾸고, symbol이 있는 지표의 value는 앱이 자동으로 채우니 건드리지 마.\n변경: [예: 오늘 매출을 2,130,000으로, 주문 수를 161로]\n현재 JSON: [여기에 붙여넣기]`,
    p3: (s, a) => `규격(${s})에 따라 [원하는 위젯 설명] 위젯 JSON을 만들고, 그 JSON을 UTF-8 base64로 인코딩해서 ${a}?cockpit=<base64> 형태의 링크도 같이 줘.`,
    ai_import: 'JSON 가져오기', ai_import_d: '위젯 하나, 배열, 또는 내보내기 파일 전체를 붙여넣거나 파일로 선택하세요.', ai_paste: '여기에 JSON 붙여넣기', import_btn: '가져오기', file_btn: '파일 선택',
    ai_export: 'JSON 내보내기', ai_export_d: '현재 콕핏 전체를 JSON으로 복사·저장하거나, 링크 하나로 공유합니다.', exp_copy: 'JSON 복사', exp_file: '파일로 저장', exp_url: '공유 URL 복사',
    imp_ok: (a, u) => `가져오기 완료: 추가 ${a}개, 갱신 ${u}개`, imp_bad: '올바른 콕핏 JSON이 아니에요', imp_skip: n => ` (건너뜀 ${n}개)`,
    url_q: n => `링크에 담긴 콕핏 ${n}개를 추가할까요?\n신뢰할 수 있는 링크일 때만 추가하세요.`,
    s_theme: '테마', s_auto: '자동', s_light: '라이트', s_dark: '다크', s_lang: '언어', s_reset: '데이터 초기화', s_reset_d: '모든 콕핏을 지우고 처음 상태로 되돌립니다.',
    s_reset_q: '모든 콕핏과 설정을 초기화할까요? 되돌릴 수 없어요.', s_reset_btn: '초기화', s_reset_done: '초기화했어요', s_version: '버전', s_data: '데이터는 이 기기의 브라우저(localStorage)에만 저장됩니다.', s_source: '소스 코드',
  },
  en: {
    asof: s => `as of ${s}`, q_fail: s => `Quote update failed · ${s} values`, q_sample: 'sample', q_fail_s: 'Quote update failed · sample values', q_refresh: 'Refresh quotes now', q_ok: 'Quotes updated', q_failed: 'Could not update quotes. Keeping the last values',
    q_soon: 'Coming soon', q_stale: 'delayed', pf_value: 'Value', pf_pl: 'P/L', pf_ret: 'Return', pf_shares: n => `${n} sh`, pf_avg: 'avg', close: 'Close', go_link: 'Open link', links: 'Links',
    e_url: 'Link URL', e_urllabel: 'Button label', e_links: 'More links (up to 4)', e_addl: '+ Add link', e_dell: 'Remove link', e_symbol: 'Symbol', e_shares: 'Shares', e_avg: 'Avg. price',
    e_symhint: 'Symbols like 005930.KS, AAPL, USDKRW=X. Adding a symbol turns on automatic quotes.', e_url_bad: 'Only http/https links can be saved; the rest was dropped',
    ai_quote: 'Automatic quotes', ai_quote_d: `Put a symbol on a metric and refresh {mode:"quote"} on the widget, and value, change % and trend line fill in automatically. Any FX pair works with the two-currency + "=X" rule, e.g. USDKRW=X (JPY base is shown per 100 yen). Stocks, indices and crypto work for catalog symbols only: ${CATALOG}. Other symbols show "Coming soon". With shares and avgPrice the app computes value, P/L and return.`,
    ai_links: 'url, urlLabel and links[{label,url}] add shortcut buttons on the detail screen. http/https only.',
    help: 'How to use', ob_eyebrow: 'New to MyCockpit?', ob_h: 'AI does the work now.<br>See it all on <em>your own canvas</em>',
    ob_lead: 'One screen for what your AI is doing right now, and how your apps, subscriptions and money are running.',
    ob_why_t: 'Why it exists', ob_why: ['From now on AI agents do the work. You only need to see "what is running right now" in your cockpit.', 'Apps, subscriptions, sales and assets that were scattered everywhere come together on one board.', 'Everyone asks their AI for different things, so this is a canvas you can pin anything onto.'],
    ob_ex_t: 'What it looks like', ob_ex1: 'Shopping price tracker', ob_ex1_d: 'A job you gave your AI shows up as a live status. Tap for details and the product page.',
    ob_ex2: 'Subscriptions and apps at a glance', ob_ex2_d: 'Sorted by the next payment date. Tap to go straight to the manage or cancel page.', ob_ex2_w: 'My subscriptions', ob_ex2_l: 'Manage subscription',
    ob_ex3: 'Stocks, FX and sales watch', ob_ex3_d: 'Quotes refresh on their own. Tap to jump to your broker or dashboard.',
    ob_how_t: 'Three steps to use it', ob_s1: 'Copy your AI link and paste it to your AI (Claude, ChatGPT, Pickle)', ob_s1_b: 'Copy my AI link',
    ob_s2: 'Tell it what you want in plain words', ob_s2_e: ['Check this Musinsa item price every 6 hours and put it on MyCockpit', 'Organize my subscriptions into a cockpit'],
    ob_s3: 'Tap the link your AI gives you and it lands on your canvas', ob_s3_n: 'Each time your AI checks again it gives a new link; tapping it updates the status.',
    ob_say: 'Copy what to tell my AI', ob_try: 'Try an example cockpit', ob_close: 'Look around', ob_tried: 'Example cockpit added. Tap it', s_help: 'Show the guide again', s_help_btn: 'Open',
    say: (s, a) => `From now on you look after my MyCockpit.\n1) First read this spec: ${s}\n2) Turn what I ask into a cockpit that follows the spec, and give it to me as a tap-to-add link (${a}?cockpit=...).\n3) If it is a recurring check, give me a new link with the same id every time you check, showing the check count, what changed and the next check time.\n4) Never invent numbers you do not know, and leave out my personal data.\n\nFirst job: [write here. e.g. Check this Musinsa item price every 6 hours and put it on MyCockpit]`,
    ag_checking: 'checking', ag_waiting: 'Waiting', ag_done: 'Done', ag_alert: 'Alert', ag_paused: 'Paused', ag_count: n => `check #${n}`, ag_next: x => `next check ${x}`, ag_last: x => `last check ${x}`,
    ag_hist: 'Recent checks', ag_every: (n, u) => `Every ${n}${{ m: ' min', h: 'h', d: 'd' }[u]}, `, sample_note: 'Example data, not real prices.',
    ai_easy_t: 'Put your AI to work', ai_easy_d: 'No setup. Copy, paste, and ask in plain words.', ai_dev: 'Details for developers',
    ai_agent: 'AI job status (v1.2)', ai_agent_d: 'agent {status, intervalSec, checkCount, lastCheckAt, nextCheckAt, subtitle, history[{at, note}]} and a per-metric note show a live status such as "Every 6h, checking · check #14 · no change". status is one of checking, waiting, done, alert, paused.',
    tab_cockpit: 'Cockpit', tab_ai: 'AI Link', tab_gallery: 'Gallery', tab_settings: 'Settings',
    add: '+ Add', edit: 'Edit', done: 'Done', count: n => `${n} cockpit${n === 1 ? '' : 's'}`,
    goal: 'Goal', reached: 'Goal reached', total: 'Total', days: 'd', streak_days: '-day streak', items: n => `${n} items`,
    empty: 'No cockpits yet', empty_go: 'Add from Gallery',
    move_up: 'Move earlier', move_down: 'Move later', remove: 'Delete', check_today: 'Mark today done',
    del_q: 'Delete this cockpit?', cancel: 'Cancel', save: 'Save', ok: 'OK',
    g_presets: 'Presets', g_custom: 'Custom cockpit', g_custom_d: 'Build your own with a name, icon, metrics, goal, unit and color.', g_make: 'Create',
    g_add: 'Add', g_remove: 'Remove', added: 'Added', removed: 'Removed',
    e_new: 'New cockpit', e_edit: 'Edit cockpit', e_title: 'Name', e_icon: 'Icon', e_type: 'Type', e_size: 'Size', e_color: 'Color',
    e_goal: 'Goal', e_unit: 'Unit', e_metrics: 'Metrics', e_label: 'Label', e_value: 'Value', e_date: 'Date', e_addm: '+ Add metric', e_delm: 'Remove metric',
    small: 'S 1×1', medium: 'M 2×1', large: 'L 2×2',
    ty_ring: 'Ring', ty_gauge: 'Gauge', ty_sparkline: 'Sparkline', ty_countdown: 'Countdown', ty_streak: 'Streak', ty_list: 'List', ty_stat: 'Stat',
    td_ring: 'First metric ÷ goal as a ring', td_gauge: 'First metric ÷ goal as a half gauge', td_sparkline: 'Value, change % and trend line (series) per metric', td_countdown: 'Days until each date, or monthly day',
    td_streak: 'Streak days and last 7 days (done) per metric', td_list: 'Label and value rows', td_stat: 'One big number with change %',
    ai_title: 'Connect an AI agent', ai_desc: 'Any AI (Pickle, Claude, ChatGPT…) can read the spec below (ai-agent.txt) and create or update cockpit widget JSON.',
    ai_spec: 'Spec summary', ai_spec_d: 'A widget is JSON shaped {version, id, type, size, title, icon, accent, metrics[], goal, unit, updatedAt}; since v1.1 it may also carry url, urlLabel, links[], refresh, and per-metric symbol, shares, avgPrice. Importing the same id updates the existing widget.',
    ai_sizes: 'Sizes: small (1×1) · medium (2×1) · large (2×2) / Colors: blue, green, indigo, orange, pink, purple, red, teal, yellow, mint or #RRGGBB / Icon: one emoji',
    ai_url: 'Connection URL', ai_copy_spec: 'Copy spec URL', ai_copy_app: 'Copy app URL', ai_open_spec: 'Open spec',
    ai_prompts: 'Ready-to-copy prompts', copy: 'Copy', copied: 'Copied', copy_fail: 'Could not copy',
    p1_t: 'Create a cockpit', p2_t: 'Update existing data', p3_t: 'Get it as a link',
    p1: (s, a) => `Read the spec below and create a MyCockpit widget JSON.\nSpec: ${s}\nWidget: [e.g. monthly food budget 600,000 KRW, 380,000 spent so far, ring, medium / or: auto-quote portfolio with 30 shares of 005930.KS at avg 72,000 and a shortcut link]\nRules: use only schema fields from the spec, output JSON only in a single code block, include no personal data.`,
    p2: (s, a) => `Here is my MyCockpit export JSON. Following the spec (${s}), keep every id and apply only this change, then return the full JSON. Set updatedAt to now, and leave value alone on metrics that have a symbol (the app fills it).\nChange: [e.g. today's sales to 2,130,000 and orders to 161]\nCurrent JSON: [paste here]`,
    p3: (s, a) => `Following the spec (${s}), create a widget JSON for [describe widget], then also encode it as UTF-8 base64 and give me a link shaped ${a}?cockpit=<base64>.`,
    ai_import: 'Import JSON', ai_import_d: 'Paste or pick a file: one widget, an array, or a full export.', ai_paste: 'Paste JSON here', import_btn: 'Import', file_btn: 'Choose file',
    ai_export: 'Export JSON', ai_export_d: 'Copy or save all cockpits as JSON, or share them as one link.', exp_copy: 'Copy JSON', exp_file: 'Save file', exp_url: 'Copy share URL',
    imp_ok: (a, u) => `Imported: ${a} added, ${u} updated`, imp_bad: 'Not a valid cockpit JSON', imp_skip: n => ` (${n} skipped)`,
    url_q: n => `Add ${n} cockpit(s) from this link?\nOnly add from links you trust.`,
    s_theme: 'Theme', s_auto: 'Auto', s_light: 'Light', s_dark: 'Dark', s_lang: 'Language', s_reset: 'Reset data', s_reset_d: 'Remove all cockpits and return to the initial state.',
    s_reset_q: 'Reset all cockpits and settings? This cannot be undone.', s_reset_btn: 'Reset', s_reset_done: 'Reset complete', s_version: 'Version', s_data: 'Data is stored only in this browser (localStorage).', s_source: 'Source code',
  },
  ja: {
    asof: s => `${s} 時点`, q_fail: s => `相場の更新に失敗 · ${s} の値`, q_sample: 'サンプル値', q_fail_s: '相場の更新に失敗 · サンプル値', q_refresh: '今すぐ相場を更新', q_ok: '相場を更新しました', q_failed: '相場を更新できませんでした。直前の値を保持します',
    q_soon: '対応予定', q_stale: '遅延', pf_value: '評価額', pf_pl: '評価損益', pf_ret: '収益率', pf_shares: n => `${n}株`, pf_avg: '平均', close: '閉じる', go_link: '開く', links: 'ショートカット',
    e_url: 'リンクURL', e_urllabel: 'ボタン名', e_links: '追加リンク (最大4つ)', e_addl: '+ リンクを追加', e_dell: 'リンクを削除', e_symbol: '銘柄シンボル', e_shares: '数量', e_avg: '平均取得単価',
    e_symhint: 'シンボル例: 005930.KS, AAPL, USDKRW=X。シンボルを入れると相場が自動更新されます。', e_url_bad: 'http/https のURLだけ保存できます。それ以外は保存しませんでした',
    ai_quote: '自動相場', ai_quote_d: `指標に symbol、ウィジェットに refresh {mode:"quote"} を置くと、値・騰落率・推移が自動で入ります。為替は USDKRW=X のように通貨2つ + "=X" の規則ならすべて対応します(JPY基準は100円換算)。株・指数・暗号資産はカタログのシンボルのみ対応: ${CATALOG}。それ以外は「対応予定」と表示されます。shares・avgPrice を入れると評価額・評価損益・収益率を計算します。`,
    ai_links: 'url・urlLabel・links[{label,url}] で詳細画面にショートカットボタンを付けます。http/https のみ。',
    help: '使い方', ob_eyebrow: 'MyCockpitは初めてですか？', ob_h: 'AIが代わりに働く時代、<br>ひとつの画面に集める<em>自分だけのキャンバス</em>',
    ob_lead: '自分のAIがいま何をしているか、使っているアプリ・サブスク・資産がどう動いているかを一画面で見られます。',
    ob_why_t: 'なぜ必要？', ob_why: ['これからは仕事をAIエージェントがします。自分はコックピットで「いま何が動いているか」だけ見れば十分です。', 'あちこちに散らばっていたアプリ・サブスク・売上・資産がひとつの盤面に集まります。', '人によって頼む仕事は違うので、何でも挿せるキャンバスにしました。'],
    ob_ex_t: 'こう見えます', ob_ex1: '買い物の価格追跡', ob_ex1_d: 'AIに頼んだ仕事が生きた状況として表示されます。押すと詳細が開き、商品ページへ行けます。',
    ob_ex2: 'サブスク・アプリを一目で', ob_ex2_d: '支払日が近い順に並びます。押すと解約・管理ページへ直接行けます。', ob_ex2_w: 'マイサブスク', ob_ex2_l: 'サブスク管理を開く',
    ob_ex3: '株・為替・売上ウォッチ', ob_ex3_d: '相場は自動で更新されます。押すと証券会社やダッシュボードへ。',
    ob_how_t: '使い方は3ステップ', ob_s1: 'AI連携アドレスをコピーして自分のAI(Claude・ChatGPT・Pickle)に貼り付ける', ob_s1_b: 'AI連携アドレスをコピー',
    ob_s2: 'やってほしいことを言葉で頼む', ob_s2_e: ['MUSINSAのこの服の価格を6時間ごとに確認してMyCockpitに載せて', 'サブスクを整理してコックピットを作って'],
    ob_s3: 'AIが作ったリンクを押すと自分のキャンバスにすぐ挿さります', ob_s3_n: 'AIが確認するたびに新しいリンクをもらい、押すと状況が更新されます。',
    ob_say: 'AIに伝える文をまとめてコピー', ob_try: 'サンプルのコックピットを試す', ob_close: '見て回る', ob_tried: 'サンプルを追加しました。押してみてください', s_help: '使い方をもう一度見る', s_help_btn: '開く',
    say: (s, a) => `これからあなたは私のMyCockpit担当です。\n1) まずこの仕様書を読んでください: ${s}\n2) 私が頼むことを仕様どおりのコックピットにして、押すとすぐ追加できるリンク(${a}?cockpit=...)でください。\n3) 定期的に確認する仕事なら、確認のたびに同じidで新しいリンクをください。何回目の確認か、変わった点、次の確認時刻が分かるように。\n4) 分からない数値は作らず、私の個人情報は入れないでください。\n\n最初に頼むこと: [ここに書く。例: MUSINSAのこの服の価格を6時間ごとに確認してMyCockpitに載せて]`,
    ag_checking: 'チェック中', ag_waiting: '待機中', ag_done: '完了', ag_alert: '通知', ag_paused: '一時停止', ag_count: n => `${n}回目`, ag_next: x => `次の確認 ${x}`, ag_last: x => `最後の確認 ${x}`,
    ag_hist: '最近の確認履歴', ag_every: (n, u) => `${n}${{ m: '分', h: '時間', d: '日' }[u]}ごとに`, sample_note: 'サンプルデータです。実際の価格ではありません。',
    ai_easy_t: '自分のAIに仕事を頼む', ai_easy_d: '難しい設定なし。コピーして貼り付け、言葉で頼むだけです。', ai_dev: '開発者向けの詳細',
    ai_agent: 'AI作業の状況 (v1.2)', ai_agent_d: 'agent {status, intervalSec, checkCount, lastCheckAt, nextCheckAt, subtitle, history[{at, note}]} と指標の note で「6時間ごとにチェック中 · 14回目 · 変動なし」のような生きた状況を表示します。status は checking, waiting, done, alert, paused のいずれかです。',
    tab_cockpit: 'コックピット', tab_ai: 'AI連携', tab_gallery: 'ギャラリー', tab_settings: '設定',
    add: '+ 追加', edit: '編集', done: '完了', count: n => `コックピット ${n}個`,
    goal: '目標', reached: '目標達成', total: '合計', days: '日', streak_days: '日連続', items: n => `${n}件`,
    empty: 'コックピットがまだありません', empty_go: 'ギャラリーから追加',
    move_up: '前へ移動', move_down: '後ろへ移動', remove: '削除', check_today: '今日を完了にする',
    del_q: 'このコックピットを削除しますか？', cancel: 'キャンセル', save: '保存', ok: 'OK',
    g_presets: 'プリセット', g_custom: 'カスタムコックピット', g_custom_d: '名前・アイコン・指標・目標・単位・色を決めて自分だけのコックピットを作ります。', g_make: '作成',
    g_add: '追加', g_remove: '削除', added: '追加しました', removed: '削除しました',
    e_new: '新しいコックピット', e_edit: 'コックピットを編集', e_title: '名前', e_icon: 'アイコン', e_type: 'タイプ', e_size: 'サイズ', e_color: '色',
    e_goal: '目標', e_unit: '単位', e_metrics: '指標', e_label: '項目名', e_value: '値', e_date: '日付', e_addm: '+ 指標を追加', e_delm: '指標を削除',
    small: '小 1×1', medium: '中 2×1', large: '大 2×2',
    ty_ring: 'リング', ty_gauge: 'ゲージ', ty_sparkline: 'スパークライン', ty_countdown: 'D-day', ty_streak: 'ストリーク', ty_list: 'リスト', ty_stat: '数値',
    td_ring: '最初の指標 ÷ 目標をリングで', td_gauge: '最初の指標 ÷ 目標を半円ゲージで', td_sparkline: '指標ごとの値・騰落率・推移(series)', td_countdown: '指標ごとの日付(date)または毎月の日(day)までの日数',
    td_streak: '指標ごとの連続日数と直近7日(done)', td_list: '項目と値のリスト', td_stat: '大きな数値ひとつと騰落率',
    ai_title: 'AIエージェント連携', ai_desc: 'Pickle・Claude・ChatGPTなど、どのAIでも下の仕様書(ai-agent.txt)を読めばウィジェットJSONを作成・更新できます。',
    ai_spec: '仕様の要約', ai_spec_d: 'ウィジェットは {version, id, type, size, title, icon, accent, metrics[], goal, unit, updatedAt} 形式のJSONで、v1.1からは url, urlLabel, links[], refresh と指標の symbol, shares, avgPrice も任意で使えます。同じidを取り込むと既存のウィジェットが更新されます。',
    ai_sizes: 'サイズ: small(1×1) · medium(2×1) · large(2×2) / 色: blue, green, indigo, orange, pink, purple, red, teal, yellow, mint または #RRGGBB / アイコン: 絵文字1つ',
    ai_url: '連携URL', ai_copy_spec: '仕様URLをコピー', ai_copy_app: 'アプリURLをコピー', ai_open_spec: '仕様書を開く',
    ai_prompts: 'コピー用プロンプト', copy: 'コピー', copied: 'コピーしました', copy_fail: 'コピーできませんでした',
    p1_t: '新しいコックピットを作る', p2_t: '既存データを更新', p3_t: 'URLリンクで受け取る',
    p1: (s, a) => `下の仕様書を読んで、MyCockpitのウィジェットJSONを作ってください。\n仕様: ${s}\n作るウィジェット: [例: 今月の食費予算6万円のうち3.8万円使用、リング、中サイズ / または: 005930.KS 30株・平均72,000の自動相場ポートフォリオ、ショートカット付き]\nルール: 仕様のスキーマ項目だけを使い、JSONのみをコードブロック1つで出力し、個人情報は入れないでください。`,
    p2: (s, a) => `これは私のMyCockpitのエクスポートJSONです。仕様(${s})を守り、idはそのままで次の変更だけを反映した全体のJSONを返してください。updatedAtは現在時刻にし、symbolのある指標のvalueは(アプリが自動で入れるので)変更しないでください。\n変更: [例: 本日の売上を2,130,000に、注文数を161に]\n現在のJSON: [ここに貼り付け]`,
    p3: (s, a) => `仕様(${s})に従って[ウィジェットの説明]のJSONを作り、UTF-8のbase64にエンコードして ${a}?cockpit=<base64> 形式のリンクもください。`,
    ai_import: 'JSONを取り込む', ai_import_d: 'ウィジェット1つ、配列、またはエクスポート全体を貼り付けるかファイルで選択します。', ai_paste: 'ここにJSONを貼り付け', import_btn: '取り込む', file_btn: 'ファイルを選択',
    ai_export: 'JSONを書き出す', ai_export_d: 'すべてのコックピットをJSONでコピー・保存、またはリンク1つで共有します。', exp_copy: 'JSONをコピー', exp_file: 'ファイルに保存', exp_url: '共有URLをコピー',
    imp_ok: (a, u) => `取り込み完了: 追加 ${a}件、更新 ${u}件`, imp_bad: '正しいコックピットJSONではありません', imp_skip: n => ` (スキップ ${n}件)`,
    url_q: n => `リンクのコックピット${n}個を追加しますか？\n信頼できるリンクの場合だけ追加してください。`,
    s_theme: 'テーマ', s_auto: '自動', s_light: 'ライト', s_dark: 'ダーク', s_lang: '言語', s_reset: 'データを初期化', s_reset_d: 'すべてのコックピットを消して初期状態に戻します。',
    s_reset_q: 'すべてのコックピットと設定を初期化しますか？元に戻せません。', s_reset_btn: '初期化', s_reset_done: '初期化しました', s_version: 'バージョン', s_data: 'データはこの端末のブラウザ(localStorage)にのみ保存されます。', s_source: 'ソースコード',
  },
};
const t = (k, ...a) => { const v = I18N[S.lang][k] ?? I18N.ko[k] ?? k; return typeof v === 'function' ? v(...a) : v; };

/* ---------- helpers ---------- */
const $ = (s, r = document) => r.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const uid = () => 'c-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const ymd = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const dayDiff = (a, b) => Math.round((new Date(b + 'T00:00') - new Date(a + 'T00:00')) / 864e5);
const color = a => ACCENTS[a] || a;
const fmt = (v, c) => v == null ? '–' : new Intl.NumberFormat(LOC[S.lang], c && Math.abs(v) >= 1e5 ? { notation: 'compact', maximumFractionDigits: 1 } : { maximumFractionDigits: 2 }).format(v);

function presets(lang) {
  const i = LANGS.indexOf(lang), L = (...a) => a[i], won = L('원', 'KRW', 'KRW'), quote = { mode: 'quote', intervalSec: 300 };
  return [
    { preset: 'assets', type: 'ring', size: 'large', title: L('자산·이번 달 예산', 'Assets · Monthly Budget', '資産・今月の予算'), icon: '💰', accent: 'green', goal: 2000000, unit: won, metrics: [
      { label: L('이번 달 지출', 'Spent this month', '今月の支出'), value: 1284000 },
      { label: L('총 자산', 'Total assets', '総資産'), value: 48250000, delta: 2.4 },
      { label: L('남은 예산', 'Budget left', '残りの予算'), value: 716000 },
      { label: L('저축률', 'Savings rate', '貯蓄率'), value: 32, unit: '%' }] },
    { preset: 'store', type: 'gauge', size: 'medium', title: L('매장 오늘 매출', 'Store Sales Today', '店舗 本日の売上'), icon: '🏪', accent: 'orange', goal: 2500000, unit: won, url: 'https://dashboard.tossplace.com/', urlLabel: L('토스플레이스 대시보드 열기', 'Open Toss Place Dashboard', 'トスプレイスのダッシュボードを開く'), metrics: [
      { label: L('오늘 매출', 'Sales today', '本日の売上'), value: 1870000, delta: 8.2, series: [120, 180, 90, 260, 410, 380, 220, 150, 310, 460, 520, 430] },
      { label: L('주문', 'Orders', '注文'), value: 142, unit: L('건', 'orders', '件') },
      { label: L('객단가', 'Avg. ticket', '客単価'), value: 13170 }] },
    { preset: 'subs', type: 'countdown', size: 'medium', title: L('구독·고정비 D-day', 'Subscriptions · Bills', 'サブスク・固定費'), icon: '📅', accent: 'purple', goal: null, unit: won, metrics: [
      { label: L('임대료', 'Rent', '家賃'), value: 1500000, day: 25 },
      { label: 'Netflix', value: 17000, day: 12 },
      { label: L('통신비', 'Mobile plan', '通信費'), value: 65000, day: 18 },
      { label: 'iCloud+', value: 3300, day: 5 },
      { label: L('보험료', 'Insurance', '保険料'), value: 128000, day: 28 }] },
    { preset: 'market', type: 'sparkline', size: 'large', title: L('주식·환율 워치', 'Stocks · FX Watch', '株・為替ウォッチ'), icon: '📈', accent: 'blue', goal: null, unit: '', refresh: quote, url: 'https://finance.naver.com', urlLabel: L('네이버 금융 열기', 'Open Naver Finance', 'NAVER金融を開く'), links: [{ label: 'Yahoo Finance', url: 'https://finance.yahoo.com' }], metrics: [
      { label: 'KOSPI', symbol: '^KS11', value: 2748.6, delta: 0.8, series: [2702, 2711, 2698, 2720, 2735, 2729, 2741, 2738, 2752, 2748.6] },
      { label: 'USD/KRW', symbol: 'USDKRW=X', value: 1372.5, delta: -0.3, series: [1381, 1384, 1379, 1380, 1377, 1378, 1374, 1376, 1373, 1372.5] },
      { label: 'JPY/KRW (100)', symbol: 'JPYKRW=X', value: 912.4, delta: 0.2, series: [906, 908, 905, 909, 911, 910, 913, 911, 912, 912.4] },
      { label: 'AAPL', symbol: 'AAPL', value: 228.4, delta: 1.4, series: [219, 221, 220, 223, 222, 225, 224, 226, 227, 228.4] },
      { label: L('삼성전자', 'Samsung Elec.', 'サムスン電子'), symbol: '005930.KS', value: 78400, delta: -0.6, series: [79800, 79500, 79900, 79200, 79000, 79300, 78800, 78900, 78600, 78400] }] },
    { preset: 'routine', type: 'streak', size: 'medium', title: L('루틴·건강 스트릭', 'Routine · Health Streak', 'ルーティン・健康'), icon: '🔥', accent: 'pink', goal: null, unit: L('일', 'd', '日'), metrics: [
      { label: L('운동 30분', '30-min workout', '運動30分'), value: 12, done: [1, 1, 1, 1, 1, 1, 0] },
      { label: L('물 2L', 'Water 2L', '水2L'), value: 4, done: [1, 1, 0, 1, 1, 1, 1] },
      { label: L('독서 20쪽', 'Read 20 pages', '読書20ページ'), value: 5, done: [0, 1, 1, 1, 1, 1, 0] }] },
    { preset: 'portfolio', type: 'sparkline', size: 'large', title: L('주식 포트폴리오', 'Stock Portfolio', '株式ポートフォリオ'), icon: '💼', accent: 'indigo', goal: null, unit: won, refresh: quote, url: 'https://m.stock.naver.com', urlLabel: L('네이버 증권 열기', 'Open Naver Stock', 'NAVER証券を開く'), metrics: [
      { label: L('삼성전자', 'Samsung Elec.', 'サムスン電子'), symbol: '005930.KS', value: 188350, delta: -1.3, shares: 30, avgPrice: 172000, series: [181000, 183500, 186000, 184500, 187000, 189500, 191000, 190000, 190900, 188350] },
      { label: L('SK하이닉스', 'SK hynix', 'SKハイニックス'), symbol: '000660.KS', value: 1243000, delta: -2.0, shares: 3, avgPrice: 1150000, series: [1180000, 1205000, 1198000, 1220000, 1241000, 1236000, 1259000, 1272000, 1268000, 1243000] },
      { label: 'NAVER', symbol: '035420.KS', value: 162900, delta: 0.2, shares: 8, avgPrice: 171000, series: [166000, 165000, 164500, 163000, 164000, 162000, 161500, 163000, 162600, 162900] }] },
    (() => { // sample of an AI agent's recurring job; times are relative to now so the example always looks alive
      const H = 3600e3, at = h => new Date(Math.floor(Date.now() / 6e4) * 6e4 + h * H).toISOString(), same = L('변동 없음', 'No change', '変動なし');
      return { preset: 'musinsa', type: 'stat', size: 'medium', title: L('무신사 가격 추적 (AI 에이전트 예시)', 'Musinsa price tracker (AI agent example)', 'MUSINSA価格追跡 (AIエージェントの例)'), icon: '🛍️', accent: 'teal', goal: null, unit: won,
        url: MUSINSA_URL, urlLabel: L('상품 페이지 열기', 'Open product page', '商品ページを開く'),
        agent: { status: 'checking', intervalSec: 21600, checkCount: 14, lastCheckAt: at(-2), nextCheckAt: at(4), subtitle: same,
          history: [{ at: at(-20), note: L('▼ 3,000원 내렸어요', '▼ Dropped 3,000', '▼ 3,000ウォン下がりました') }, { at: at(-14), note: same }, { at: at(-8), note: same }, { at: at(-2), note: same }] },
        metrics: [{ label: L('무신사 니트 (예시)', 'Musinsa knit (example)', 'MUSINSAニット (例)'), value: 39900, note: same, series: [42900, 42900, 42900, 42900, 39900, 39900, 39900, 39900] },
          { label: L('처음 가격', 'Starting price', '最初の価格'), value: 42900 }, { label: L('목표 가격', 'Target price', '目標価格'), value: 35000, note: L('이 가격이 되면 알림', 'Alert at this price', 'この価格で通知') }] };
    })(),
  ];
}
const PRESET_KEYS = ['assets', 'store', 'subs', 'market', 'routine', 'portfolio', 'musinsa'], FIRST_RUN = PRESET_KEYS.slice(0, 5);

/* Trust boundary: everything from storage, paste, file or URL passes through here. */
// http/https only: javascript:, data:, intent:// and app schemes are rejected here and never stored
function safeUrl(v) {
  if (typeof v !== 'string' || v.length > 500) return '';
  try { const u = new URL(v.trim()); return /^https?:$/.test(u.protocol) ? u.href : ''; } catch { return ''; }
}
function sanitize(r) {
  if (!r || typeof r !== 'object' || !TYPES.includes(r.type)) return null;
  const str = (v, n) => (typeof v === 'string' || typeof v === 'number') ? [...String(v)].slice(0, n).join('').trim() : '';
  const num = v => { if (v == null || v === '') return null; const n = Number(v); return Number.isFinite(n) ? n : null; };
  const w = {
    version: 1,
    id: typeof r.id === 'string' && /^[\w-]{1,64}$/.test(r.id) ? r.id : uid(),
    type: r.type,
    size: SIZES.includes(r.size) ? r.size : 'medium',
    title: str(r.title, 60) || r.type,
    icon: str(r.icon, 4) || '📊',
    accent: typeof r.accent === 'string' && (Object.hasOwn(ACCENTS, r.accent) || /^#[0-9a-f]{6}$/i.test(r.accent)) ? r.accent : 'blue',
    metrics: (Array.isArray(r.metrics) ? r.metrics : []).filter(m => m && typeof m === 'object').slice(0, 12).map(m => {
      const o = { label: str(m.label, 40), value: num(m.value) };
      if (str(m.unit, 12)) o.unit = str(m.unit, 12);
      if (num(m.delta) != null) o.delta = num(m.delta);
      if (Array.isArray(m.series)) { const s = m.series.map(num).filter(v => v != null).slice(-60); if (s.length > 1) o.series = s; }
      if (typeof m.date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(m.date) && !isNaN(new Date(m.date + 'T00:00'))) o.date = m.date;
      if (Number.isInteger(m.day) && m.day >= 1 && m.day <= 31) o.day = m.day;
      if (typeof m.symbol === 'string' && /^[A-Za-z0-9^=.\-]{1,20}$/.test(m.symbol)) o.symbol = m.symbol.toUpperCase();
      for (const k of ['shares', 'avgPrice', 'prevClose']) if (num(m[k]) != null && num(m[k]) >= 0) o[k] = num(m[k]);
      if (str(m.note, 60)) o.note = str(m.note, 60);
      if (Array.isArray(m.done)) o.done = Array.from({ length: 7 }, (_, i) => m.done.slice(-7)[i] ? 1 : 0);
      return o;
    }),
    goal: num(r.goal),
    unit: str(r.unit, 12),
    updatedAt: typeof r.updatedAt === 'string' && !isNaN(Date.parse(r.updatedAt)) ? new Date(r.updatedAt).toISOString() : new Date().toISOString(),
  };
  if (safeUrl(r.url)) { w.url = safeUrl(r.url); if (str(r.urlLabel, 30)) w.urlLabel = str(r.urlLabel, 30); }
  const links = (Array.isArray(r.links) ? r.links : []).filter(l => l && typeof l === 'object' && safeUrl(l.url)).slice(0, 4).map(l => ({ label: str(l.label, 30), url: safeUrl(l.url) }));
  if (links.length) w.links = links;
  if (r.refresh && r.refresh.mode === 'quote') { const n = Math.round(num(r.refresh.intervalSec)); w.refresh = { mode: 'quote', intervalSec: n >= 60 && n <= 86400 ? n : 300 }; }
  if (r.agent && typeof r.agent === 'object' && AGENT_ST.includes(r.agent.status)) { // v1.2: an AI agent's recurring job
    const a = r.agent, iso = v => typeof v === 'string' && !isNaN(Date.parse(v)) ? new Date(v).toISOString() : null, o = { status: a.status };
    const int = (v, lo, hi) => { const n = num(v) == null ? NaN : Math.round(num(v)); return n >= lo && n <= hi ? n : null; };
    if (int(a.intervalSec, 60, 31536000) != null) o.intervalSec = int(a.intervalSec, 60, 31536000);
    if (int(a.checkCount, 0, 1e9) != null) o.checkCount = int(a.checkCount, 0, 1e9);
    for (const k of ['lastCheckAt', 'nextCheckAt']) if (iso(a[k])) o[k] = iso(a[k]);
    if (str(a.subtitle, 60)) o.subtitle = str(a.subtitle, 60);
    const hist = (Array.isArray(a.history) ? a.history : []).filter(h => h && typeof h === 'object' && iso(h.at)).slice(-10).map(h => ({ at: iso(h.at), note: str(h.note, 60) }));
    if (hist.length) o.history = hist;
    w.agent = o;
  }
  if (PRESET_KEYS.includes(r.preset)) w.preset = r.preset;
  if (r.edited) w.edited = true;
  return w;
}

/* ---------- state ---------- */
function fresh(lang = 'ko', theme = 'auto') {
  return { version: 1, lang, theme, lastRoll: ymd(), cockpits: presets(lang).filter(p => FIRST_RUN.includes(p.preset)).map(p => sanitize({ ...p, id: 'preset-' + p.preset })) };
}
function load() {
  try {
    const d = JSON.parse(localStorage.getItem(KEY));
    if (d && Array.isArray(d.cockpits)) return {
      version: 1, lang: LANGS.includes(d.lang) ? d.lang : 'ko', theme: THEMES.includes(d.theme) ? d.theme : 'auto',
      lastRoll: /^\d{4}-\d{2}-\d{2}$/.test(d.lastRoll) ? d.lastRoll : ymd(), cockpits: d.cockpits.map(sanitize).filter(Boolean),
    };
  } catch { /* corrupt or unavailable storage: start fresh */ }
  return fresh();
}
let S = load();
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch { toast('⚠️ localStorage'); } };
const find = id => S.cockpits.find(c => c.id === id);

/* streak `done` is "last 7 days ending today": shift it when the calendar day changes */
function rollStreaks() {
  const k = dayDiff(S.lastRoll, ymd());
  if (k <= 0) return false;
  for (const w of S.cockpits) if (w.type === 'streak') for (const m of w.metrics) {
    const d = (m.done || [0, 0, 0, 0, 0, 0, 0]).slice(Math.min(k, 7)); while (d.length < 7) d.push(0);
    m.done = d; if (!d[5]) m.value = 0;
  }
  S.lastRoll = ymd(); save(); return true;
}

/* ---------- quotes: FX from Frankfurter, stocks from the Actions snapshot on the `quotes` branch ---------- */
let Q = { at: null, fail: false, known: false, quotes: {} }, qBusy = false, qTried = 0;
const cleanQuote = q => {
  const n = v => Number.isFinite(v) ? v : null;
  if (!q || !Number.isFinite(q.price)) return null;
  return { price: q.price, prevClose: n(q.prevClose), changePct: n(q.changePct), currency: typeof q.currency === 'string' ? q.currency.slice(0, 5) : null, series: Array.isArray(q.series) ? q.series.filter(Number.isFinite).slice(-30) : [], stale: !!q.stale };
};
try {
  const d = JSON.parse(localStorage.getItem(QKEY));
  if (d && d.quotes && typeof d.quotes === 'object') for (const [k, v] of Object.entries(d.quotes)) { const q = cleanQuote(v); if (q) Q.quotes[k] = q; }
  if (d && !isNaN(Date.parse(d.at))) { Q.at = d.at; Q.known = !!d.known; }
} catch { /* no cached quotes */ }
const getJSON = async url => { const r = await fetch(url, { cache: 'no-store' }); if (!r.ok) throw new Error(r.status); return r.json(); };
const twice = fn => fn().catch(fn); // one retry, then stop
const r4 = v => Math.round(v * 1e4) / 1e4;
async function fetchSnapshot() {
  const j = await getJSON(QUOTES_URL);
  if (!j || !j.quotes || typeof j.quotes !== 'object' || isNaN(Date.parse(j.updatedAt))) throw new Error('shape');
  const quotes = {};
  for (const [k, v] of Object.entries(j.quotes)) {
    const q = cleanQuote(v); if (!q) continue;
    if (FXRE.test(k) && k.startsWith('JPY')) { q.price = r4(q.price * 100); if (q.prevClose != null) q.prevClose = r4(q.prevClose * 100); q.series = q.series.map(x => r4(x * 100)); } // per 100 yen
    quotes[k] = q;
  }
  return { at: new Date(j.updatedAt).toISOString(), quotes };
}
async function fetchFx(pairs) { // any XXXYYY=X pair as a cross rate from USD-based ECB rates
  const cur = [...new Set(pairs.flatMap(p => p.match(FXRE).slice(1, 3)))].filter(c => c !== 'USD');
  if (!cur.length) return {};
  const j = await getJSON(`${FX_URL}${ymd(new Date(Date.now() - 45 * 864e5))}..?base=USD&symbols=${cur.join(',')}`);
  const days = Object.keys(j?.rates || {}).sort(); if (!days.length) throw new Error('shape');
  const rate = (d, c) => c === 'USD' ? 1 : j.rates[d][c], out = {};
  for (const p of pairs) {
    const [, b, q] = p.match(FXRE);
    const s = days.map(d => rate(d, q) / rate(d, b) * (b === 'JPY' ? 100 : 1)).filter(Number.isFinite).slice(-30);
    if (!s.length) continue; // a currency the ECB does not publish stays "unsupported"
    const price = s.at(-1), prev = s.at(-2) ?? null;
    out[p] = { price: r4(price), prevClose: prev == null ? null : r4(prev), changePct: prev ? Math.round((price - prev) / prev * 1e4) / 100 : null, currency: q, series: s.map(r4), stale: false };
  }
  return out;
}
function applyQuotes(ws) {
  for (const w of ws) {
    let hit = false;
    for (const m of w.metrics) {
      const q = m.symbol && Q.quotes[m.symbol]; if (!q) continue;
      hit = true; m.value = q.price;
      if (q.changePct != null) m.delta = q.changePct;
      if (q.prevClose != null) m.prevClose = q.prevClose;
      if (q.series.length > 1) m.series = q.series;
    }
    if (hit && Q.at) w.updatedAt = Q.at;
  }
  save();
}
// Called at start, from the refresh button, and when the app becomes visible after intervalSec. No timers.
async function refreshQuotes(force) {
  const ws = S.cockpits.filter(w => w.refresh), syms = [...new Set(ws.flatMap(w => w.metrics.map(m => m.symbol).filter(Boolean)))];
  if (!syms.length || qBusy) return null;
  if (!force && Date.now() - qTried < Math.min(...ws.map(w => w.refresh.intervalSec)) * 1000) return null;
  qBusy = true; qTried = Date.now();
  const fx = syms.filter(x => FXRE.test(x)), needSnap = fx.length < syms.length;
  const [snap, fxq] = await Promise.allSettled([twice(fetchSnapshot), fx.length ? twice(() => fetchFx(fx)) : {}]);
  const ok = (!needSnap || snap.status === 'fulfilled') && fxq.status === 'fulfilled';
  Q.quotes = { ...Q.quotes, ...snap.value?.quotes, ...fxq.value }; // failures keep the previous values
  if (snap.value) { Q.at = snap.value.at; Q.known = true; }
  else if (ok) { Q.at = new Date().toISOString(); Q.known = true; }
  Q.fail = !ok;
  try { localStorage.setItem(QKEY, JSON.stringify({ at: Q.at, known: Q.known, quotes: Q.quotes })); } catch { /* cache only */ }
  applyQuotes(S.cockpits.filter(w => w.refresh)); qBusy = false;
  if (tab === 'cockpit' && !drag) renderGrid(false);
  if (detailId) renderDetail();
  return ok;
}
const qstate = m => !m.symbol ? '' : Q.quotes[m.symbol] ? (Q.quotes[m.symbol].stale ? 'stale' : 'ok') : Q.known ? 'soon' : '';
const chip = m => { const x = qstate(m); return x === 'soon' ? `<span class="chip">${t('q_soon')}</span>` : x === 'stale' ? `<span class="chip">${t('q_stale')}</span>` : ''; };
const hm = iso => { const d = new Date(iso); return (ymd(d) === ymd() ? '' : `${d.getMonth() + 1}/${d.getDate()} `) + d.toLocaleTimeString(LOC[S.lang], { hour: '2-digit', minute: '2-digit', hour12: false }); };
// holdings: value = price × shares, P/L = (price − avgPrice) × shares
const hold = m => { if (m.shares == null || m.value == null) return null; const o = { value: m.value * m.shares }; if (m.avgPrice > 0) { o.pl = (m.value - m.avgPrice) * m.shares; o.ret = (m.value / m.avgPrice - 1) * 100; } return o; };
function pfTotal(w) {
  const hs = w.metrics.filter(hold); if (!hs.length) return null;
  if (new Set(hs.map(m => Q.quotes[m.symbol]?.currency).filter(Boolean)).size > 1) return null; // mixed currencies: no honest total
  const value = hs.reduce((a, m) => a + hold(m).value, 0), cost = hs.reduce((a, m) => a + (m.avgPrice > 0 ? m.avgPrice * m.shares : NaN), 0);
  return { value, pl: value - cost, ret: (value / cost - 1) * 100 };
}
const plHtml = (pl, ret, w) => Number.isFinite(pl) ? `<span class="delta ${pl >= 0 ? 'up' : 'down'}">${pl >= 0 ? '+' : '−'}${fmt(Math.abs(pl))}${esc(w.unit)} (${pl >= 0 ? '▲' : '▼'} ${Math.abs(ret).toFixed(1)}%)</span>` : '';
const pfHead = w => { const x = pfTotal(w); return x ? `<div class="main"><div class="lbl">${t('pf_value')}</div><div class="big"><span class="num">${fmt(x.value)}</span><span class="u">${esc(w.unit)}</span></div>${plHtml(x.pl, x.ret, w)}</div>` : ''; };
const dq = m => qstate(m) === 'soon' ? chip(m) : delta(m.delta);

/* ---------- widget rendering ---------- */
const pct = w => { const v = w.metrics[0]?.value; return v != null && w.goal > 0 ? Math.round(v / w.goal * 100) : null; };
const nv = (m, w, c) => !m || m.value == null ? '<span class="num">–</span>' : `<span class="num">${fmt(m.value, c)}</span><span class="u">${esc(m.unit || w.unit)}</span>`;
const delta = d => d == null ? '' : `<span class="delta ${d >= 0 ? 'up' : 'down'}">${d >= 0 ? '▲' : '▼'} ${Math.abs(d).toFixed(1)}%</span>`;
const off = p => 100 - Math.max(0, Math.min(p ?? 0, 100));
const ring = p => `<div class="ringw"><svg viewBox="0 0 100 100" role="img" aria-label="${p ?? 0}%"><circle cx="50" cy="50" r="42"/><circle class="fg" cx="50" cy="50" r="42" pathLength="100" style="stroke-dashoffset:${off(p)}"/></svg><div class="ringc num"><span>${p ?? '–'}<small>%</small></span></div></div>`;
const gauge = p => `<div class="gaugew"><svg viewBox="0 0 112 62" role="img" aria-label="${p ?? 0}%"><path d="M12 56A44 44 0 0 1 100 56"/><path class="fg" d="M12 56A44 44 0 0 1 100 56" pathLength="100" style="stroke-dashoffset:${off(p)}"/></svg><div class="gaugec num">${p ?? '–'}<small>%</small></div></div>`;
function spark(s, cls = '') {
  if (!s || s.length < 2) return '';
  const mn = Math.min(...s), r = (Math.max(...s) - mn) || 1;
  const pts = s.map((v, i) => `${(i / (s.length - 1) * 100).toFixed(1)},${(27 - (v - mn) / r * 24).toFixed(1)}`).join(' ');
  return `<svg class="spark ${cls}" viewBox="0 0 100 30" preserveAspectRatio="none" aria-hidden="true"><polygon points="0,30 ${pts} 100,30"/><polyline points="${pts}"/></svg>`;
}
const trend = m => m.delta == null ? '' : m.delta >= 0 ? 'up' : 'down';
const rows = (w, from, n) => `<div class="rows">${w.metrics.slice(from, from + n).map(m => `<div class="r"><span class="l">${esc(m.label)}</span><span class="v">${nv(m, w)} ${delta(m.delta)}</span></div>`).join('')}</div>`;
const side = w => w.metrics.length > 1 ? `<div class="side">${rows(w, 1, 2)}</div>` : ''; // extra metrics, shown only on wide screens
function daysUntil(m) {
  const now = new Date(), today = ymd(now);
  if (m.date) return dayDiff(today, m.date);
  if (!m.day) return null;
  const at = (y, mo) => ymd(new Date(y, mo, Math.min(m.day, new Date(y, mo + 1, 0).getDate())));
  const d = dayDiff(today, at(now.getFullYear(), now.getMonth()));
  return d >= 0 ? d : dayDiff(today, at(now.getFullYear(), now.getMonth() + 1));
}
const dl = d => d === 0 ? 'D-DAY' : d > 0 ? `D-${d}` : `D+${-d}`;
const dots = m => `<span class="dots" aria-hidden="true">${(m.done || [0, 0, 0, 0, 0, 0, 0]).map((d, i) => `<i class="${d ? 'on' : ''}${i === 6 ? ' today' : ''}"></i>`).join('')}</span>`;

const RENDER = {
  ring(w, z) {
    const p = pct(w), m = w.metrics[0];
    if (z === 'small') return `<div class="col center">${ring(p)}<div class="sub">${nv(m, w, 1)}</div></div>`;
    const main = `<div class="main"><div class="lbl">${esc(m?.label)}</div><div class="big">${nv(m, w)}</div><div class="sub">${t('goal')} <span class="num">${fmt(w.goal)}</span>${esc(w.unit)}</div></div>`;
    return `<div class="row">${ring(p)}${main}${z === 'medium' ? side(w) : ''}</div>${z === 'large' ? rows(w, 1, 3) : ''}`;
  },
  gauge(w, z) {
    const p = pct(w), m = w.metrics[0];
    if (z === 'small') return `<div class="col center">${gauge(p)}<div class="sub">${nv(m, w, 1)}</div></div>`;
    const main = `<div class="main"><div class="lbl">${esc(m?.label)} ${delta(m?.delta)}</div><div class="big">${nv(m, w)}</div><div class="sub">${t('goal')} <span class="num">${fmt(w.goal)}</span>${esc(w.unit)}</div></div>`;
    return `<div class="row">${gauge(p)}${main}${z === 'medium' ? side(w) : ''}</div>${z === 'large' ? `<div class="grow">${spark(m?.series)}</div>${rows(w, 1, 2)}` : ''}`;
  },
  sparkline(w, z) {
    const cell = m => `<div class="col"><div class="lbl">${esc(m.label)}</div><div class="big">${nv(m, w, z === 'small')}</div>${dq(m)}<div class="grow">${spark(m.series, trend(m))}</div></div>`;
    if (w.metrics.some(hold)) { // portfolio: totals on top, holdings below
      const head = pfHead(w), hrow = m => { const h = hold(m); return `<div class="r"><span class="l">${esc(m.label)}</span>${z === 'large' ? spark(m.series, trend(m)) : ''}<span class="v">${h ? `<span class="num">${fmt(h.value, z !== 'large')}</span>` : nv(m, w)}${h?.ret != null ? delta(h.ret) : dq(m)}</span></div>`; };
      if (z === 'small') return head || cell(w.metrics[0]);
      if (z === 'medium') return `<div class="row" style="flex:1">${head}<div class="pside"><div class="rows">${w.metrics.slice(0, 2).map(hrow).join('')}</div></div></div>`;
      return `${head}<div class="rows">${w.metrics.slice(0, 4).map(hrow).join('')}</div>`;
    }
    if (z === 'small') return w.metrics[0] ? cell(w.metrics[0]) : '';
    if (z === 'medium') return `<div class="duo">${w.metrics.slice(0, 2).map(cell).join('')}</div>`;
    return `<div class="rows">${w.metrics.slice(0, 5).map(m => `<div class="r"><span class="l">${esc(m.label)}</span>${spark(m.series, trend(m))}<span class="v">${nv(m, w)}${dq(m)}</span></div>`).join('')}</div>`;
  },
  countdown(w, z) {
    const it = w.metrics.map(m => ({ m, d: daysUntil(m) })).filter(x => x.d != null).sort((a, b) => a.d - b.d);
    if (z === 'small') { const x = it[0]; return x ? `<div class="col"><div class="big num">${dl(x.d)}</div><div class="lbl">${esc(x.m.label)}</div><div class="sub">${nv(x.m, w, 1)}</div></div>` : ''; }
    const list = `<div class="rows">${it.slice(0, z === 'large' ? 6 : 3).map(x => `<div class="r"><span class="d${x.d <= 3 ? ' soon' : ''}">${dl(x.d)}</span><span class="l">${esc(x.m.label)}</span><span class="v">${nv(x.m, w)}</span></div>`).join('')}</div>`;
    return z === 'large' ? `${list}<div class="foot"><span>${t('total')}</span><b class="num">${fmt(it.reduce((s, x) => s + (x.m.value || 0), 0))}${esc(w.unit)}</b></div>` : list;
  },
  streak(w, z) {
    const btn = (m, i, inner) => `<button type="button" class="r" data-act="tick" data-i="${i}" aria-pressed="${!!m.done?.[6]}" aria-label="${esc(m.label)}: ${t('check_today')}">${inner}</button>`;
    if (z === 'small') { const m = w.metrics[0]; return m ? `<div class="col"><div class="big"><span class="num">${fmt(m.value ?? 0)}</span><span class="u">${t('streak_days')}</span></div><div class="lbl">${esc(m.label)}</div></div>${btn(m, 0, dots(m))}` : ''; }
    return `<div class="rows">${w.metrics.slice(0, z === 'large' ? 6 : 3).map((m, i) => btn(m, i, `<span class="l">${esc(m.label)}</span>${dots(m)}<span class="v"><span class="num">${fmt(m.value ?? 0)}</span><span class="u">${esc(w.unit || t('days'))}</span></span>`)).join('')}</div>`;
  },
  list(w, z) { return rows(w, 0, z === 'large' ? 7 : 3); },
  stat(w, z) {
    const m = w.metrics[0], main = `<div class="main"><div class="lbl">${esc(m?.label)}</div><div class="big">${nv(m, w, z === 'small')}</div>${delta(m?.delta)}</div>`;
    if (z === 'small') return main;
    if (z === 'medium') return `<div class="row" style="flex:1">${main}<div class="main">${spark(m?.series, m ? trend(m) : '')}</div></div>`;
    return `${main}<div class="grow">${spark(m?.series, m ? trend(m) : '')}</div>${rows(w, 1, 2)}`;
  },
};
function badge(w) {
  const b = (c, s) => `<span class="badge ${c}">${s}</span>`, m = w.metrics;
  if (w.agent?.status === 'alert') return b('warn', t('ag_alert'));
  if (w.refresh) return Q.fail ? b('warn', Q.at ? t('q_fail', hm(w.updatedAt)) : t('q_fail_s')) : b('', Q.at ? t('asof', hm(w.updatedAt)) : t('q_sample'));
  if (w.type === 'ring' || w.type === 'gauge') { const p = pct(w); return p == null ? '' : p >= 100 ? b('good', t('reached')) : b('', p + '%'); }
  if (w.type === 'countdown') { const d = m.map(daysUntil).filter(x => x != null).sort((a, b) => a - b)[0]; return d == null ? '' : b(d <= 3 ? 'warn' : '', dl(d)); }
  if (w.type === 'streak') return m.length ? b('hot', '🔥 ' + Math.max(...m.map(x => x.value || 0))) : '';
  if (w.type === 'list') return b('', t('items', m.length));
  const d = m[0]?.delta; return d == null ? '' : b(d >= 0 ? 'up' : 'down', `${d >= 0 ? '▲' : '▼'} ${Math.abs(d).toFixed(1)}%`);
}
function agentHead(w, short) {
  const a = w.agent, u = a.intervalSec % 86400 === 0 ? 'd' : a.intervalSec % 3600 === 0 ? 'h' : 'm';
  const every = a.intervalSec && a.status === 'checking' ? t('ag_every', Math.round(a.intervalSec / { d: 86400, h: 3600, m: 60 }[u]), u) : '';
  return `<div class="ag ${a.status}"><i class="dot${a.status === 'checking' || a.status === 'alert' ? ' live' : ''}" aria-hidden="true"></i><span>${short ? '' : every}${t('ag_' + a.status)}${a.checkCount != null ? ` · ${t('ag_count', a.checkCount)}` : ''}</span></div>`;
}
const agentWhen = a => a.nextCheckAt && Date.parse(a.nextCheckAt) > Date.now() ? t('ag_next', hm(a.nextCheckAt)) : a.lastCheckAt ? t('ag_last', hm(a.lastCheckAt)) : '';
const agentSub = w => [esc(w.agent.subtitle || w.metrics[0]?.note), agentWhen(w.agent)].filter(Boolean).join(' · ');
const cardBody = w => (w.agent ? agentHead(w, w.size === 'small') : '') + RENDER[w.type](w, w.size) + (w.agent && agentSub(w) ? `<div class="sub ags">${agentSub(w)}</div>` : '');
function card(w, i) {
  return `<article class="card s-${w.size}" data-id="${esc(w.id)}" style="--accent:${color(w.accent)};--i:${i}" aria-label="${esc(w.title)}" tabindex="0">
<header class="card-h"><span class="ic" aria-hidden="true">${esc(w.icon)}</span><h3>${esc(w.title)}</h3>${badge(w)}</header>
<div class="card-b">${cardBody(w)}</div>
<div class="tools"><button type="button" data-act="up" aria-label="${t('move_up')}" title="${t('move_up')}">↑</button><button type="button" data-act="down" aria-label="${t('move_down')}" title="${t('move_down')}">↓</button><button type="button" data-act="edit" aria-label="${t('edit')}" title="${t('edit')}">✎</button><button type="button" class="del" data-act="del" aria-label="${t('remove')}" title="${t('remove')}">✕</button></div>
</article>`;
}

/* ---------- views ---------- */
const view = $('#view');
let tab = 'cockpit', editing = false;
const TABS = {
  cockpit: '<rect x="4" y="4" width="7" height="7" rx="2"/><rect x="13" y="4" width="7" height="7" rx="2"/><rect x="4" y="13" width="16" height="7" rx="2"/>',
  ai: '<path d="M11 4l1.6 4.4L17 10l-4.4 1.6L11 16l-1.6-4.4L5 10l4.4-1.6z"/><path d="M18 15l.7 1.8 1.8.7-1.8.7L18 20l-.7-1.8-1.8-.7 1.8-.7z"/>',
  gallery: '<rect x="4" y="4" width="16" height="16" rx="4"/><path d="M12 8.5v7M8.5 12h7"/>',
  settings: '<path d="M4 7h9M17 7h3M4 12h3M11 12h9M4 17h11M19 17h1"/><circle cx="15" cy="7" r="2"/><circle cx="9" cy="12" r="2"/><circle cx="17" cy="17" r="2"/>',
};
const specUrl = () => new URL('ai-agent.txt', location.href.split(/[?#]/)[0]).href;
const appUrl = () => location.href.split(/[?#]/)[0];

function renderChrome() {
  document.documentElement.lang = S.lang;
  const date = new Intl.DateTimeFormat(LOC[S.lang], { month: 'long', day: 'numeric', weekday: 'long' }).format(new Date());
  $('#summary').textContent = `${date} · ${t('count', S.cockpits.length)}`;
  $('#btn-add').textContent = t('add'); $('#btn-help').setAttribute('aria-label', t('help')); $('#btn-help').title = t('help');
  const e = $('#btn-edit'); e.textContent = editing ? t('done') : t('edit'); e.setAttribute('aria-pressed', editing); e.hidden = tab !== 'cockpit' || !S.cockpits.length;
  document.body.classList.toggle('editing', editing && tab === 'cockpit');
  $('#tabbar').innerHTML = Object.keys(TABS).map(k => `<button type="button" class="tab" data-tab="${k}" ${k === tab ? 'aria-current="page"' : ''}><svg viewBox="0 0 24 24" aria-hidden="true">${TABS[k]}</svg><span>${t('tab_' + k)}</span></button>`).join('');
  $('#tabbar').setAttribute('aria-label', 'MyCockpit');
}
function renderGrid(animate) {
  view.innerHTML = `<div class="grid${animate ? '' : ' noanim'}" id="grid">${S.cockpits.length ? S.cockpits.map(card).join('') : `<div class="empty"><b>🛩️</b>${t('empty')}<br><button type="button" class="btn primary" data-go="gallery">${t('empty_go')}</button></div>`}</div>`;
}
const VIEWS = {
  cockpit: () => renderGrid(true),
  gallery() {
    const ps = presets(S.lang);
    view.innerHTML = `<h2 class="sec-t">${t('g_presets')}</h2><div class="gal" style="margin-top:10px">${ps.map((p, i) => {
      const has = S.cockpits.some(c => c.preset === p.preset);
      return `<section class="panel" style="--accent:${color(p.accent)};--i:${i}"><div class="gi" aria-hidden="true">${p.icon}</div><h2>${esc(p.title)}</h2><div class="chips"><span class="chip">${t('ty_' + p.type)}</span><span class="chip">${t(p.size)}</span></div><p class="hint">${p.metrics.map(m => esc(m.label)).join(' · ')}</p><button type="button" class="btn ${has ? 'danger' : 'primary'}" data-preset="${p.preset}" aria-pressed="${has}">${has ? t('g_remove') : t('g_add')}</button></section>`;
    }).join('')}<section class="panel" style="--accent:${ACCENTS.indigo};--i:5"><div class="gi" aria-hidden="true">✨</div><h2>${t('g_custom')}</h2><p class="hint">${t('g_custom_d')}</p><button type="button" class="btn primary" data-act="new">${t('g_make')}</button></section></div>`;
  },
  ai() {
    const s = specUrl(), a = appUrl();
    view.innerHTML = `<div class="stack">
<section class="panel easy" style="--i:0"><h2>${t('ai_easy_t')}</h2><p>${t('ai_easy_d')}</p><ol class="steps">
<li><span class="n num">1</span><div><p>${t('ob_s1')}</p><div class="acts"><button type="button" class="btn primary" id="cp-spec" data-copy="${esc(s)}">${t('ob_s1_b')}</button></div></div></li>
<li><span class="n num">2</span><div><p>${t('ob_s2')}</p>${t('ob_s2_e').map(x => `<p class="say">“${x}”</p>`).join('')}<div class="acts"><button type="button" class="btn primary" id="cp-say" data-copy="${esc(sayText())}">${t('ob_say')}</button></div></div></li>
<li><span class="n num">3</span><div><p>${t('ob_s3')}</p><p class="hint">${t('ob_s3_n')}</p></div></li></ol>
<div class="acts"><button type="button" class="btn" data-act="guide">${t('s_help')}</button><button type="button" class="btn" data-act="gtry">${t('ob_try')}</button></div></section>
<details class="dev"><summary class="panel">${t('ai_dev')}</summary><div class="stack wide" style="margin-top:var(--gap)">
<section class="panel full"><h2>${t('ai_title')}</h2><p>${t('ai_desc')}</p><div class="code">${esc(s)}</div><div class="acts"><button type="button" class="btn" data-copy="${esc(a)}">${t('ai_copy_app')}</button><a class="btn" style="display:inline-grid;place-items:center;text-decoration:none" href="ai-agent.txt" target="_blank" rel="noopener">${t('ai_open_spec')}</a></div></section>
<section class="panel"><h2>${t('ai_spec')}</h2><p>${t('ai_spec_d')}</p><table class="spec"><tbody>${TYPES.map(k => `<tr><td>${k}</td><td>${t('td_' + k)}</td></tr>`).join('')}</tbody></table><p class="hint" style="margin-top:10px">${t('ai_sizes')}</p><h2 style="margin-top:16px">${t('ai_quote')}</h2><p>${t('ai_quote_d')}</p><p class="hint" style="margin-top:8px">${t('ai_links')}</p><h2 style="margin-top:16px">${t('ai_agent')}</h2><p>${t('ai_agent_d')}</p></section>
<section class="panel"><h2>${t('ai_prompts')}</h2>${[1, 2, 3].map(n => `<div style="margin-top:12px"><div class="setrow" style="padding:0"><b>${t(`p${n}_t`)}</b><button type="button" class="btn sm primary" data-copy="${esc(t('p' + n, s, a))}">${t('copy')}</button></div><div class="code">${esc(t('p' + n, s, a))}</div></div>`).join('')}</section>
<section class="panel"><h2>${t('ai_import')}</h2><p>${t('ai_import_d')}</p><textarea id="imp" aria-label="${t('ai_paste')}" placeholder='${t('ai_paste')}  {"type":"ring","title":"…"}' spellcheck="false"></textarea><div class="acts"><button type="button" class="btn primary" data-act="import">${t('import_btn')}</button><button type="button" class="btn" data-act="file">${t('file_btn')}</button><input type="file" id="impfile" accept=".json,application/json,text/plain" hidden></div></section>
<section class="panel"><h2>${t('ai_export')}</h2><p>${t('ai_export_d')}</p><div class="acts"><button type="button" class="btn primary" data-act="exp-copy">${t('exp_copy')}</button><button type="button" class="btn" data-act="exp-file">${t('exp_file')}</button><button type="button" class="btn" data-act="exp-url">${t('exp_url')}</button></div></section>
</div></details>
</div>`;
  },
  settings() {
    const seg = (name, opts, cur) => `<div class="seg" role="group" aria-label="${name}">${opts.map(([v, l]) => `<button type="button" data-set="${name}" data-v="${v}" aria-pressed="${v === cur}">${l}</button>`).join('')}</div>`;
    view.innerHTML = `<div class="stack"><section class="panel" style="--i:0">
<div class="setrow"><b>${t('s_theme')}</b>${seg('theme', [['auto', t('s_auto')], ['light', t('s_light')], ['dark', t('s_dark')]], S.theme)}</div>
<div class="setrow"><b>${t('s_lang')}</b>${seg('lang', [['ko', '한국어'], ['en', 'English'], ['ja', '日本語']], S.lang)}</div>
<div class="setrow"><b>${t('s_help')}</b><button type="button" class="btn" data-act="guide">${t('s_help_btn')}</button></div>
</section><section class="panel" style="--i:1">
<div class="setrow"><div><b>${t('s_reset')}</b><p class="hint">${t('s_reset_d')}</p></div><button type="button" class="btn danger" data-act="reset">${t('s_reset_btn')}</button></div>
</section><section class="panel" style="--i:2">
<div class="setrow"><b>${t('s_version')}</b><span class="num">MyCockpit v${VERSION}</span></div>
<div class="setrow"><p class="hint">${t('s_data')}</p><a href="${REPO}" target="_blank" rel="noopener" style="color:var(--tint)">${t('s_source')}</a></div>
</section></div>`;
  },
};
function render() { renderChrome(); VIEWS[tab](); }
function go(k, focus) {
  tab = Object.hasOwn(TABS, k) ? k : 'cockpit';
  if (location.hash.slice(1) !== tab) history.replaceState(null, '', tab === 'cockpit' ? location.pathname + location.search : '#' + tab);
  render(); scrollTo(0, 0); if (focus) view.focus({ preventScroll: true });
}
function applyTheme() {
  const r = document.documentElement;
  S.theme === 'auto' ? r.removeAttribute('data-theme') : r.dataset.theme = S.theme;
  const dark = S.theme === 'dark' || (S.theme === 'auto' && matchMedia('(prefers-color-scheme: dark)').matches);
  $('meta[name=theme-color]').content = dark ? '#000000' : '#f2f2f7';
}
function relabel() { // keep untouched presets in the chosen language
  const ps = presets(S.lang), store = ps.find(x => x.preset === 'store');
  for (const c of S.cockpits) {
    // v1.1.0 shipped a dead Toss Place address: swap exactly that value, leave every other URL alone
    if (c.url === 'https://app.tossplace.com/') { c.url = store.url; if (['토스플레이스 열기', 'Open Toss Place', 'トスプレイスを開く'].includes(c.urlLabel)) c.urlLabel = store.urlLabel; }
    const p = c.preset && !c.edited && ps.find(x => x.preset === c.preset); if (!p) continue;
    c.title = p.title; c.unit = p.unit;
    c.metrics.forEach((m, i) => { const pm = p.metrics[i]; if (pm) { m.label = pm.label; if (pm.unit) m.unit = pm.unit; if (pm.note) m.note = pm.note; } });
    if (p.agent && c.agent) c.agent = sanitize(p).agent;
    // v1.0 presets gain their v1.1 link and quote symbols (only fills what is missing)
    const pu = safeUrl(p.url);
    if (pu && !c.url) c.url = pu;
    if (pu && c.url === pu) c.urlLabel = p.urlLabel;
    if (p.links && !c.links) c.links = p.links.map(l => ({ label: l.label, url: safeUrl(l.url) }));
    if (p.refresh && !c.refresh) { c.refresh = { ...p.refresh }; c.metrics.forEach((m, i) => { if (p.metrics[i]?.symbol && !m.symbol) m.symbol = p.metrics[i].symbol; }); }
  }
}

/* ---------- detail sheet ---------- */
let detailId = null, detailKeepFocus = false;
function renderDetail() {
  const w = find(detailId), d = $('#detail');
  if (!w) { if (d.open) d.close(); return; }
  const m0 = w.metrics[0], viz = w.type === 'ring' ? ring(pct(w)) : w.type === 'gauge' ? gauge(pct(w)) : '';
  const hero = viz ? `<div class="row">${viz}<div class="main"><div class="lbl">${esc(m0?.label)}</div><div class="big">${nv(m0, w)}</div><div class="sub">${t('goal')} <span class="num">${fmt(w.goal)}</span>${esc(w.unit)}</div></div></div>` : pfHead(w);
  let list;
  if (w.type === 'countdown') list = w.metrics.map(m => ({ m, d: daysUntil(m) })).sort((a, b) => (a.d ?? 1e9) - (b.d ?? 1e9)).map(x => `<div class="r">${x.d == null ? '' : `<span class="d${x.d <= 3 ? ' soon' : ''}">${dl(x.d)}</span>`}<span class="l">${esc(x.m.label)}</span><span class="v">${nv(x.m, w)}</span></div>`);
  else if (w.type === 'streak') list = w.metrics.map((m, i) => `<button type="button" class="r" data-act="tick" data-i="${i}" aria-pressed="${!!m.done?.[6]}" aria-label="${esc(m.label)}: ${t('check_today')}"><span class="l">${esc(m.label)}</span>${dots(m)}<span class="v"><span class="num">${fmt(m.value ?? 0)}</span><span class="u">${esc(w.unit || t('days'))}</span></span></button>`);
  else list = w.metrics.map(m => {
    const h = hold(m);
    return `<div class="r"><span class="l">${esc(m.label)}${m.symbol && m.symbol !== m.label ? ` <small>${esc(m.symbol)}</small>` : ''} ${chip(m)}${m.note ? `<small class="note">${esc(m.note)}</small>` : ''}</span>${spark(m.series, trend(m))}<span class="v">${nv(m, w)}${qstate(m) === 'soon' ? '' : delta(m.delta)}</span></div>` +
      (h ? `<div class="hsub">${t('pf_shares', fmt(m.shares))}${m.avgPrice > 0 ? ` · ${t('pf_avg')} <span class="num">${fmt(m.avgPrice)}</span>` : ''} · ${t('pf_value')} <b class="num">${fmt(h.value)}</b>${h.pl != null ? ` · ${t('pf_pl')} ${plHtml(h.pl, h.ret, w)}` : ''}</div>` : '');
  });
  const links = [w.url && { label: w.urlLabel || t('go_link'), url: w.url }, ...(w.links || [])].filter(l => l && safeUrl(l.url));
  d.innerHTML = `<div class="dwrap s-large" data-id="${esc(w.id)}" style="--accent:${color(w.accent)}">
<header class="dh"><span class="ic" aria-hidden="true">${esc(w.icon)}</span><div class="main"><h2 id="dt">${esc(w.title)}</h2><p class="hint" id="dtime">${w.refresh ? badge(w).replace(/<[^>]+>/g, '') : t('asof', hm(w.updatedAt))}</p></div>${w.refresh ? '' : badge(w)}<button type="button" class="x" data-act="dclose" aria-label="${t('close')}">✕</button></header>
<div class="dbody">${w.agent ? `<div class="agbox">${agentHead(w)}${agentSub(w) ? `<p>${agentSub(w)}</p>` : ''}${w.preset === 'musinsa' && !w.edited ? `<p class="hint">${t('sample_note')}</p>` : ''}</div>` : ''}${hero}<div class="dlist">${list.join('')}</div>${w.agent?.history ? `<div><h3 class="dsec">${t('ag_hist')}</h3><div class="dlist hist">${[...w.agent.history].reverse().map(h => `<div class="r"><span class="l num">${hm(h.at)}</span><span class="v">${esc(h.note)}</span></div>`).join('')}</div></div>` : ''}</div>
<div class="acts">${w.refresh ? `<button type="button" class="btn" data-act="qrefresh">↻ ${t('q_refresh')}</button>` : ''}${links.map(l => `<a class="btn primary" href="${esc(safeUrl(l.url))}" target="_blank" rel="noopener noreferrer">${esc(l.label || new URL(l.url).hostname)} ↗</a>`).join('')}<button type="button" class="btn" data-act="dedit">✎ ${t('edit')}</button></div></div>`;
}
function openDetail(id) {
  if (!find(id)) return;
  detailId = id; detailKeepFocus = false; renderDetail();
  const d = $('#detail'); d.showModal(); d.scrollTop = 0; document.documentElement.classList.add('lock');
}
$('#detail').addEventListener('click', e => { if (e.target === e.currentTarget) e.currentTarget.close(); }); // tap outside
$('#detail').addEventListener('close', () => {
  const id = detailId; detailId = null; document.documentElement.classList.remove('lock');
  if (!detailKeepFocus && tab === 'cockpit') grid()?.querySelector(`[data-id="${CSS.escape(id)}"]`)?.focus();
});

/* ---------- first-visit guide ---------- */
function sayText() { return t('say', specUrl(), appUrl()); }
function openGuide() {
  const d = $('#guide'), ps = presets(S.lang), day = n => ymd(new Date(Date.now() + n * 864e5));
  const pv = w => { w = sanitize(w); return `<div class="card pv s-${w.size}" style="--accent:${color(w.accent)}" aria-hidden="true"><header class="card-h"><span class="ic">${esc(w.icon)}</span><h3>${esc(w.title)}</h3>${badge(w)}</header><div class="card-b">${cardBody(w)}</div></div>`; };
  const ex = [
    [t('ob_ex1'), t('ob_ex1_d'), ps.find(p => p.preset === 'musinsa')],
    [t('ob_ex2'), t('ob_ex2_d'), { type: 'countdown', size: 'medium', title: t('ob_ex2_w'), icon: '📅', accent: 'purple', unit: ps[0].unit, metrics: [{ label: 'Netflix', value: 17000, date: day(5) }, { label: 'Claude', value: 29000, date: day(12) }, { label: 'YouTube Premium', value: 14900, date: day(20) }] }],
    [t('ob_ex3'), t('ob_ex3_d'), { ...(S.cockpits.find(c => c.preset === 'market') || ps.find(p => p.preset === 'market')), size: 'medium' }],
  ];
  const exHtml = ([h, p, w]) => `<div class="obex"><b>${h}</b>${pv(w)}<p class="hint">${p}</p></div>`;
  d.innerHTML = `<div class="ob"><button type="button" class="x" data-act="gclose" aria-label="${t('close')}">✕</button>
<p class="eyebrow">${t('ob_eyebrow')}</p><h2 id="obt">${t('ob_h')}</h2><p class="lead">${t('ob_lead')}</p>
${exHtml(ex[0])}
<h3>${t('ob_why_t')}</h3><ul class="why">${t('ob_why').map(x => `<li>${x}</li>`).join('')}</ul>
<h3>${t('ob_ex_t')}</h3>${exHtml(ex[1])}${exHtml(ex[2])}
<h3>${t('ob_how_t')}</h3><ol class="steps">
<li><span class="n num">1</span><div><p>${t('ob_s1')}</p><button type="button" class="btn sm" data-copy="${esc(specUrl())}">${t('ob_s1_b')}</button></div></li>
<li><span class="n num">2</span><div><p>${t('ob_s2')}</p>${t('ob_s2_e').map(x => `<p class="say">“${x}”</p>`).join('')}</div></li>
<li><span class="n num">3</span><div><p>${t('ob_s3')}</p><p class="hint">${t('ob_s3_n')}</p></div></li></ol>
<footer><button type="button" class="btn primary" data-copy="${esc(sayText())}">${t('ob_say')}</button><button type="button" class="btn primary alt" data-act="gtry">${t('ob_try')}</button><button type="button" class="btn" data-act="gclose">${t('ob_close')}</button></footer></div>`;
  if (!d.open) { d.showModal(); document.documentElement.classList.add('lock'); }
  d.scrollTop = 0;
}
$('#guide').addEventListener('close', () => { // closing by any route (button, Esc) counts as seen
  document.documentElement.classList.remove('lock'); try { localStorage.setItem(GKEY, '1'); } catch { /* shows again next time */ }
});

/* ---------- feedback ---------- */
let toastT;
function toast(msg) {
  const el = $('#toast'); el.textContent = msg;
  if (el.showPopover) { try { el.hidePopover(); } catch { /* not shown */ } el.showPopover(); } // re-enter the top layer so it sits above open sheets
  requestAnimationFrame(() => el.classList.add('on'));
  clearTimeout(toastT); toastT = setTimeout(() => el.classList.remove('on'), 2400);
}
async function copy(text) {
  try { await navigator.clipboard.writeText(text); toast(t('copied')); }
  catch {
    const ta = Object.assign(document.createElement('textarea'), { value: text }); document.body.append(ta); ta.select();
    let ok = false; try { ok = document.execCommand('copy'); } catch { /* unsupported */ } ta.remove(); toast(t(ok ? 'copied' : 'copy_fail'));
  }
}
function ask(msg, okLabel, danger) {
  const d = $('#ask');
  d.innerHTML = `<form method="dialog"><p>${esc(msg)}</p><footer><button class="btn" value="no">${t('cancel')}</button><button class="btn ${danger ? 'danger' : 'primary'}" value="yes">${esc(okLabel)}</button></footer></form>`;
  d.returnValue = 'no'; d.showModal();
  return new Promise(res => d.addEventListener('close', () => res(d.returnValue === 'yes'), { once: true }));
}

/* ---------- import / export ---------- */
function parseCockpits(text) {
  const d = JSON.parse(text);
  const list = Array.isArray(d) ? d : Array.isArray(d?.cockpits) ? d.cockpits : [d];
  return list.filter(x => x && typeof x === 'object');
}
function importList(list) {
  let add = 0, upd = 0, skip = 0;
  for (const raw of list) {
    const i = S.cockpits.findIndex(c => c.id === raw.id);
    const w = sanitize(i >= 0 ? { ...S.cockpits[i], updatedAt: null, ...raw } : raw); // partial update when id matches
    if (!w) { skip++; continue; }
    if (i >= 0) { w.edited = true; S.cockpits[i] = w; upd++; } else { S.cockpits.push(w); add++; }
  }
  if (add + upd) { save(); refreshQuotes(true); }
  toast(add + upd ? t('imp_ok', add, upd) + (skip ? t('imp_skip', skip) : '') : t('imp_bad'));
  return add + upd;
}
function importText(text) { try { return importList(parseCockpits(text)); } catch { toast(t('imp_bad')); return 0; } }
const exportJSON = () => JSON.stringify({ app: 'mycockpit', version: 1, exportedAt: new Date().toISOString(), cockpits: S.cockpits }, null, 2);
const b64e = s => btoa(String.fromCharCode(...new TextEncoder().encode(s))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const b64d = s => new TextDecoder().decode(Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/').replace(/\s/g, '+')), c => c.charCodeAt(0)));
async function injectFromUrl() {
  const u = new URL(location.href), p = u.searchParams.get('cockpit');
  if (!p) return;
  u.searchParams.delete('cockpit'); history.replaceState(null, '', u);
  let list; try { list = parseCockpits(b64d(p)).filter(x => sanitize(x) || find(x.id)); } catch { list = []; }
  if (!list.length) return toast(t('imp_bad'));
  if (await ask(t('url_q', list.length), t('g_add')) && importList(list)) go('cockpit');
}

/* ---------- editor sheet ---------- */
function openEditor(w) {
  const d = $('#sheet'), o = w || { type: 'ring', size: 'medium', title: '', icon: '⭐', accent: 'blue', goal: 100, unit: '', metrics: [{ label: '', value: null }] };
  const mrow = (m, i) => `<div class="mrow" data-i="${i}"><input type="text" name="ml" maxlength="40" value="${esc(m.label)}" placeholder="${t('e_label')}" aria-label="${t('e_label')}"><input type="number" name="mv" step="any" inputmode="decimal" value="${m.value ?? ''}" placeholder="${t('e_value')}" aria-label="${t('e_value')}"><input type="date" class="md" name="md" value="${esc(m.date || '')}" aria-label="${t('e_date')}"><button type="button" data-act="delm" aria-label="${t('e_delm')}">✕</button><div class="mx"><input type="text" name="ms" maxlength="20" value="${esc(m.symbol || '')}" placeholder="${t('e_symbol')}" aria-label="${t('e_symbol')}" autocapitalize="characters" autocomplete="off" spellcheck="false"><input type="number" name="mh" step="any" min="0" inputmode="decimal" value="${m.shares ?? ''}" placeholder="${t('e_shares')}" aria-label="${t('e_shares')}"><input type="number" name="ma" step="any" min="0" inputmode="decimal" value="${m.avgPrice ?? ''}" placeholder="${t('e_avg')}" aria-label="${t('e_avg')}"></div></div>`;
  const lrow = l => `<div class="lrow"><input type="text" name="ll" maxlength="30" value="${esc(l.label)}" placeholder="${t('e_urllabel')}" aria-label="${t('e_urllabel')}"><input type="url" name="lu" maxlength="500" inputmode="url" value="${esc(l.url)}" placeholder="https://" aria-label="${t('e_url')}"><button type="button" data-act="dell" aria-label="${t('e_dell')}">✕</button></div>`;
  d.innerHTML = `<form data-type="${o.type}" novalidate>
<h2>${t(w ? 'e_edit' : 'e_new')}</h2>
<label>${t('e_title')}<input type="text" name="title" maxlength="60" required value="${esc(o.title)}"></label>
<fieldset><legend>${t('e_icon')}</legend><div class="picks"><input type="text" name="icon" maxlength="8" value="${esc(o.icon)}" aria-label="${t('e_icon')}" style="position:static;opacity:1;width:64px;height:36px;min-height:36px;text-align:center;padding:0">${EMOJI.map(e => `<button type="button" data-emoji="${e}" aria-label="${e}">${e}</button>`).join('')}</div></fieldset>
<div class="two"><label>${t('e_type')}<select name="type">${TYPES.map(k => `<option value="${k}"${k === o.type ? ' selected' : ''}>${t('ty_' + k)}</option>`).join('')}</select></label>
<fieldset><legend>${t('e_size')}</legend><div class="picks">${SIZES.map(z => `<label class="sz"><input type="radio" name="size" value="${z}"${z === o.size ? ' checked' : ''}>${t(z)}</label>`).join('')}</div></fieldset></div>
<fieldset><legend>${t('e_color')}</legend><div class="picks">${Object.keys(ACCENTS).map(k => `<label class="sw" style="--c:${ACCENTS[k]}"><input type="radio" name="accent" value="${k}" aria-label="${k}"${k === o.accent ? ' checked' : ''}></label>`).join('')}</div></fieldset>
<div class="two"><label>${t('e_goal')}<input type="number" name="goal" step="any" inputmode="decimal" value="${o.goal ?? ''}"></label><label>${t('e_unit')}<input type="text" name="unit" maxlength="12" value="${esc(o.unit)}"></label></div>
<fieldset><legend>${t('e_metrics')}</legend><div id="mrows" style="display:grid;gap:6px">${o.metrics.map(mrow).join('')}</div><button type="button" class="btn sm" data-act="addm" style="justify-self:start">${t('e_addm')}</button><p class="hint mxh">${t('e_symhint')}</p></fieldset>
<div class="two"><label>${t('e_url')}<input type="url" name="url" maxlength="500" inputmode="url" placeholder="https://" value="${esc(o.url || '')}"></label><label>${t('e_urllabel')}<input type="text" name="urlLabel" maxlength="30" placeholder="${t('go_link')}" value="${esc(o.urlLabel || '')}"></label></div>
<fieldset><legend>${t('e_links')}</legend><div id="lrows" style="display:grid;gap:6px">${(o.links || []).map(lrow).join('')}</div><button type="button" class="btn sm" data-act="addl" style="justify-self:start">${t('e_addl')}</button></fieldset>
<footer><button type="button" class="btn" data-act="close">${t('cancel')}</button><button class="btn primary">${t('save')}</button></footer></form>`;
  const f = $('form', d);
  f.type.onchange = () => f.dataset.type = f.type.value;
  f.onclick = e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.emoji) f.icon.value = b.dataset.emoji;
    if (b.dataset.act === 'close') d.close();
    if (b.dataset.act === 'delm') b.closest('.mrow').remove();
    if (b.dataset.act === 'dell') b.closest('.lrow').remove();
    if (b.dataset.act === 'addl' && $('#lrows', f).children.length < 4) { $('#lrows', f).insertAdjacentHTML('beforeend', lrow({ label: '', url: '' })); $('#lrows', f).lastElementChild.querySelector('input').focus(); }
    if (b.dataset.act === 'addm' && $('#mrows', f).children.length < 12) { $('#mrows', f).insertAdjacentHTML('beforeend', mrow({ label: '', value: null }, -1)); $('#mrows', f).lastElementChild.querySelector('input').focus(); }
  };
  f.onsubmit = e => {
    e.preventDefault();
    if (!f.title.value.trim()) return f.title.focus();
    const metrics = [...f.querySelectorAll('.mrow')].map(r => {
      const m = { ...(o.metrics[r.dataset.i] || {}), label: r.querySelector('[name=ml]').value, value: r.querySelector('[name=mv]').value };
      if (f.type.value === 'countdown') { const dt = r.querySelector('[name=md]').value; if (dt) { m.date = dt; delete m.day; } }
      if (f.type.value === 'streak' && !m.done) m.done = [0, 0, 0, 0, 0, 0, 0];
      const sym = r.querySelector('[name=ms]').value.trim();
      if (sym) m.symbol = sym; else delete m.symbol;
      for (const [k, n] of [['shares', 'mh'], ['avgPrice', 'ma']]) { const v = r.querySelector(`[name=${n}]`).value; if (v !== '') m[k] = v; else delete m[k]; }
      if (!m.label.trim() && sym) m.label = sym;
      return m;
    }).filter(m => m.label.trim() || m.value !== '');
    const fix = v => /^[\w-]+(\.[\w-]+)+([/:?#]|$)/.test(v) ? 'https://' + v : v; // "naver.com" → https://naver.com
    const url = fix(f.url.value.trim()), links = [...f.querySelectorAll('.lrow')].map(r => ({ label: r.querySelector('[name=ll]').value, url: fix(r.querySelector('[name=lu]').value.trim()) })).filter(l => l.url);
    const bad = (url && !safeUrl(url)) || links.some(l => !safeUrl(l.url));
    const nw = sanitize({ ...o, id: w?.id, title: f.title.value, icon: f.icon.value, type: f.type.value, size: f.size.value, accent: f.accent.value || o.accent, goal: f.goal.value, unit: f.unit.value, metrics, url, urlLabel: f.urlLabel.value, links,
      refresh: metrics.some(m => m.symbol) ? (o.refresh || { mode: 'quote', intervalSec: 300 }) : null, updatedAt: null, edited: true });
    if (w) S.cockpits[S.cockpits.indexOf(w)] = nw; else S.cockpits.push(nw);
    save(); d.close(); if (!w) { toast(t(bad ? 'e_url_bad' : 'added')); go('cockpit'); } else { render(); if (bad) toast(t('e_url_bad')); }
    if (nw.refresh) refreshQuotes(true);
  };
  d.showModal();
}

/* ---------- reorder: FLIP + pointer drag (mouse: drag, touch: long-press then drag) ---------- */
const grid = () => $('#grid');
function flip(fn, skip) {
  const cs = [...grid().children], a = new Map(cs.map(c => [c, c.getBoundingClientRect()]));
  fn();
  for (const c of cs) {
    if (c === skip) continue;
    const b = c.getBoundingClientRect(), o = a.get(c), dx = o.left - b.left, dy = o.top - b.top;
    if (dx || dy) c.animate([{ transform: `translate(${dx}px,${dy}px)` }, { transform: 'none' }], { duration: 450, easing: 'cubic-bezier(.34,1.56,.64,1)' });
  }
}
function commitOrder() {
  const order = [...grid().children].map(el => el.dataset.id);
  S.cockpits.sort((a, b) => order.indexOf(a.id) - order.indexOf(b.id)); save();
}
function move(id, dir) {
  const el = grid().querySelector(`[data-id="${CSS.escape(id)}"]`), sib = dir < 0 ? el.previousElementSibling : el.nextElementSibling;
  if (!sib) return;
  flip(() => dir < 0 ? sib.before(el) : sib.after(el)); commitOrder();
  el.querySelector(`[data-act=${dir < 0 ? 'up' : 'down'}]`).focus();
}
let pend = null, drag = null, noClick = false;
function dragStart() {
  const { el, x, y } = pend, r = el.getBoundingClientRect();
  drag = { el, ox: x - r.left, oy: y - r.top }; clearTimeout(pend.timer);
  el.classList.add('dragging'); navigator.vibrate?.(12); dragMove(pend.lx, pend.ly);
}
function dragMove(x, y) {
  const { el, ox, oy } = drag;
  el.style.transform = ''; const r = el.getBoundingClientRect();
  el.style.transform = `translate(${x - ox - r.left}px,${y - oy - r.top}px) scale(1.04)`;
  el.style.pointerEvents = 'none';
  const over = document.elementFromPoint(x, y)?.closest('.card'); el.style.pointerEvents = '';
  if (over === drag.last) return; // just swapped with this one: wait until the pointer leaves it (stops ping-pong)
  drag.last = null;
  if (!over || over === el || over.parentNode !== el.parentNode) return;
  const before = el.compareDocumentPosition(over) & Node.DOCUMENT_POSITION_PRECEDING;
  flip(() => before ? over.before(el) : over.after(el), el);
  drag.last = over;
  el.style.transform = ''; const r2 = el.getBoundingClientRect();
  el.style.transform = `translate(${x - ox - r2.left}px,${y - oy - r2.top}px) scale(1.04)`;
}
function dragEnd() {
  clearTimeout(pend?.timer); pend = null;
  if (!drag) return;
  const el = drag.el, from = el.style.transform; drag = null;
  el.style.transform = ''; el.classList.remove('dragging');
  el.animate([{ transform: from }, { transform: 'none' }], { duration: 400, easing: 'cubic-bezier(.34,1.56,.64,1)' });
  commitOrder(); noClick = true; setTimeout(() => noClick = false, 60);
}
view.addEventListener('pointerdown', e => {
  const el = e.target.closest('.card');
  if (!el || e.button > 0 || e.target.closest('.tools') || S.cockpits.length < 2) return;
  pend = { el, x: e.clientX, y: e.clientY, lx: e.clientX, ly: e.clientY, mouse: e.pointerType === 'mouse' };
  if (!pend.mouse) pend.timer = setTimeout(dragStart, 380);
});
addEventListener('pointermove', e => {
  if (drag) return dragMove(e.clientX, e.clientY);
  if (!pend) return;
  pend.lx = e.clientX; pend.ly = e.clientY;
  const far = Math.hypot(e.clientX - pend.x, e.clientY - pend.y);
  if (pend.mouse ? far > 6 : far > 10) pend.mouse ? dragStart() : dragEnd(); // touch moved before long-press = scroll
});
addEventListener('pointerup', dragEnd);
addEventListener('pointercancel', dragEnd);
addEventListener('touchmove', e => { if (drag) e.preventDefault(); }, { passive: false });
view.addEventListener('contextmenu', e => { if (e.target.closest('.card')) e.preventDefault(); });

/* ---------- events ---------- */
document.addEventListener('click', async e => {
  if (noClick) return;
  const b = e.target.closest('button');
  if (!b) { const c = e.target.closest('.card'); if (c && !editing && !e.target.closest('a')) openDetail(c.dataset.id); return; }
  const d = b.dataset, id = b.closest('[data-id]')?.dataset.id, w = id && find(id);
  if (d.tab) return go(d.tab, true);
  if (d.go) return go(d.go, true);
  if (b.id === 'btn-add') return go('gallery', true);
  if (b.id === 'btn-help' || d.act === 'guide') return openGuide();
  if (d.act === 'gclose') return $('#guide').close();
  if (d.act === 'gtry') { // add the sample agent cockpit (once) and show it
    if (!S.cockpits.some(c => c.preset === 'musinsa')) { S.cockpits.push(sanitize(presets(S.lang).find(p => p.preset === 'musinsa'))); save(); }
    if ($('#guide').open) $('#guide').close();
    go('cockpit'); toast(t('ob_tried'));
    return grid().querySelector('.card:last-child')?.scrollIntoView({ block: 'center', behavior: 'smooth' });
  }
  if (b.id === 'btn-edit') { editing = !editing; return renderChrome(); }
  if (d.copy != null) return copy(d.copy);
  if (d.preset) {
    const has = S.cockpits.some(c => c.preset === d.preset);
    if (has) S.cockpits = S.cockpits.filter(c => c.preset !== d.preset);
    else S.cockpits.push(sanitize(presets(S.lang).find(p => p.preset === d.preset)));
    save(); toast(t(has ? 'removed' : 'added')); render(); if (!has) refreshQuotes(true); return view.querySelector(`[data-preset=${d.preset}]`)?.focus();
  }
  if (d.set) {
    S[d.set] = d.v; if (d.set === 'lang') relabel();
    save(); applyTheme(); render(); return view.querySelector(`[data-set=${d.set}][data-v=${d.v}]`)?.focus();
  }
  switch (d.act) {
    case 'up': return move(id, -1);
    case 'down': return move(id, 1);
    case 'edit': return openEditor(w);
    case 'dclose': return $('#detail').close();
    case 'dedit': detailKeepFocus = true; $('#detail').close(); return openEditor(w);
    case 'qrefresh': {
      b.disabled = true; const ok = await refreshQuotes(true);
      if (ok != null) toast(t(ok ? 'q_ok' : 'q_failed'));
      return $('#detail [data-act=qrefresh]')?.focus();
    }
    case 'new': return openEditor(null);
    case 'del':
      if (await ask(`${w.title}\n${t('del_q')}`, t('remove'), true)) { S.cockpits = S.cockpits.filter(c => c !== w); if (!S.cockpits.length) editing = false; save(); renderChrome(); renderGrid(false); }
      return;
    case 'tick': {
      const m = w.metrics[d.i]; m.done = m.done || [0, 0, 0, 0, 0, 0, 0];
      m.done[6] = m.done[6] ? 0 : 1; m.value = Math.max(0, (m.value || 0) + (m.done[6] ? 1 : -1));
      w.updatedAt = new Date().toISOString(); save(); if (tab === 'cockpit') renderGrid(false);
      if (detailId) { renderDetail(); return $(`#detail [data-i="${d.i}"]`)?.focus(); }
      return grid().querySelector(`[data-id="${CSS.escape(id)}"] [data-i="${d.i}"]`)?.focus();
    }
    case 'import': if (importText($('#imp').value)) go('cockpit'); return;
    case 'file': return $('#impfile').click();
    case 'exp-copy': return copy(exportJSON());
    case 'exp-url': return copy(`${appUrl()}?cockpit=${b64e(JSON.stringify(S.cockpits))}`);
    case 'exp-file': {
      const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(new Blob([exportJSON()], { type: 'application/json' })), download: `mycockpit-${ymd()}.json` });
      a.click(); return setTimeout(() => URL.revokeObjectURL(a.href), 1000);
    }
    case 'reset':
      if (await ask(t('s_reset_q'), t('s_reset_btn'), true)) { S = fresh(); editing = false; save(); applyTheme(); toast(t('s_reset_done')); go('cockpit'); refreshQuotes(true); }
      return;
  }
});
document.addEventListener('change', async e => {
  if (e.target.id !== 'impfile' || !e.target.files[0]) return;
  const f = e.target.files[0]; e.target.value = '';
  if (f.size > 1e6) return toast(t('imp_bad'));
  if (importText(await f.text())) go('cockpit');
});
addEventListener('hashchange', () => go(location.hash.slice(1)));
matchMedia('(prefers-color-scheme: dark)').addEventListener('change', applyTheme);
document.addEventListener('visibilitychange', () => { if (document.hidden) return; if (rollStreaks() && tab === 'cockpit') render(); refreshQuotes(false); });
view.addEventListener('keydown', e => { if ((e.key === 'Enter' || e.key === ' ') && e.target.matches('.card') && !editing) { e.preventDefault(); openDetail(e.target.dataset.id); } });

/* ---------- boot ---------- */
rollStreaks(); relabel(); save(); applyTheme(); go(location.hash.slice(1));
let seenGuide = true; try { seenGuide = !!localStorage.getItem(GKEY); } catch { /* storage blocked: do not nag */ }
if (!seenGuide && !new URL(location.href).searchParams.has('cockpit')) openGuide(); // a ?cockpit= link gets its own prompt first
injectFromUrl(); refreshQuotes(true);
if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost')) navigator.serviceWorker.register('sw.js').catch(() => {});
