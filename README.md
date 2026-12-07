# 마이콕핏 · MyCockpit

AI가 대신 일하는 시대에, 내 AI가 무슨 일을 하는지와 내가 쓰는 앱·구독·자산이 어떻게 돌아가는지를 한 화면에 모으는 나만의 도화지입니다.
자산·매출·시세·구독·루틴·AI 작업 현황을 위젯(콕핏)으로 꽂아 쓰는 모듈형 대시보드 PWA입니다.
빌드 단계가 없는 정적 사이트이며 데이터는 브라우저 localStorage에만 저장됩니다.

- 앱: https://craftburgers1.github.io/mycockpit/
- AI 에이전트 규격: [`ai-agent.txt`](ai-agent.txt)

## 구조

| 파일 | 역할 |
| --- | --- |
| `index.html` | 앱 셸 (헤더, 뷰, 탭바, 시트) |
| `styles.css` | iOS 감성 글래스 디자인, 라이트/다크, 반응형 그리드 |
| `app.js` | 상태·검증(`sanitize`)·위젯 렌더러 7종·갤러리·AI 연결·설정·다국어(ko/en/ja)·드래그 정렬 |
| `sw.js` | 서비스 워커 (오프라인 캐시, stale-while-revalidate) |
| `manifest.webmanifest`, `icons/` | PWA 매니페스트와 아이콘 (192/512/apple-touch) |
| `ai-agent.txt` | 어떤 AI든 읽고 위젯 JSON을 만들 수 있는 공용 규격 |
| `symbols.json` | 시세 스냅샷 카탈로그 (심볼을 추가하면 지원 종목이 늘어남) |
| `scripts/fetch-quotes.mjs`, `.github/workflows/quotes.yml` | 15분마다 시세를 받아 `quotes` 브랜치의 `quotes.json`으로 게시 |
| `tests/smoke.js`, `tests/v11.js`, `tests/v12.js`, `tests/mock.js` | Playwright 테스트 (기본 기능, v1.1 시세·상세·바로가기, v1.2 안내·AI 작업 현황, 네트워크 모의) |

위젯 데이터 모델: `{version, id, type, size, title, icon, accent, metrics[], goal, unit, updatedAt}` + v1.1 선택 필드 `url, urlLabel, links[], refresh` 와 지표의 `symbol, shares, avgPrice`, v1.2 선택 필드 `agent {status, intervalSec, checkCount, lastCheckAt, nextCheckAt, subtitle, history[]}` 와 지표의 `note`.
타입은 `ring · gauge · sparkline · countdown · streak · list · stat`, 크기는 `small(1×1) · medium(2×1) · large(2×2)`.
저장 계층은 `load()`/`save()` 두 함수뿐이라 나중에 Firebase 같은 클라우드 동기화로 바꾸기 쉽습니다.

## 로컬 실행·테스트

```bash
python3 -m http.server 8080          # http://localhost:8080
node tests/smoke.js && node tests/v11.js && node tests/v12.js   # Playwright 필요, 서버가 켜진 상태에서 실행
```

## 배포

GitHub Pages가 `main` 브랜치 루트를 그대로 서비스합니다 (Settings → Pages → Deploy from a branch → `main` / root).
`main`에 푸시하면 배포됩니다. 파일을 바꿔 배포할 때는 `sw.js`의 `CACHE` 버전과 `app.js`의 `VERSION`을 함께 올리세요.

## 첫 화면 안내와 AI 작업 현황 (v1.2)

- 처음 방문하면 안내 시트가 한 번 뜹니다(`localStorage`의 `mycockpit.guide`). 헤더의 `?`와 설정의 "사용법 다시 보기"로 다시 열 수 있습니다.
- `agent` 필드가 있는 위젯은 "6시간마다 체크 중 · 14회차 · 변동 없음"처럼 살아 있는 현황을 보여 줍니다. 앱에 서버가 없으므로 에이전트가 확인할 때마다 같은 id의 `?cockpit=` 링크를 주고 사용자가 눌러야 갱신됩니다.
- 갤러리의 "무신사 가격 추적 (AI 에이전트 예시)"는 샘플이며, 열 때마다 시각이 현재 기준으로 다시 맞춰집니다.

## 자동 시세 (v1.1)

- 환율: 브라우저가 [Frankfurter](https://frankfurter.dev)(ECB 일별 고시)를 직접 호출합니다. `USDKRW=X` 같은 `통화+통화=X` 심볼은 교차환율로 계산합니다.
- 주식·지수·코인: Yahoo는 브라우저 CORS를 허용하지 않으므로 GitHub Actions(`quotes.yml`)가 서버에서 받아 `quotes` 브랜치의 `quotes.json`으로 게시하고, 앱은 `raw.githubusercontent.com`에서 읽습니다. GitHub 러너에서는 Yahoo가 대부분 429를 주므로 국내 종목·지수와 미국 주식은 Naver, 코인은 Coinbase, 환율은 Frankfurter로 대체하고, 그래도 실패한 심볼은 직전 값을 `stale`로 유지합니다. 각 시세의 `source` 필드에 실제 출처가 남습니다.
- 워크플로는 `main`에 커밋하지 않으므로 Pages를 다시 빌드하지 않습니다. `quotes` 브랜치는 매번 커밋 하나로 덮어씁니다.
- 제약: GitHub의 cron은 몇 분에서 수십 분 늦을 수 있고, 저장소에 60일간 활동이 없으면 예약 실행이 꺼집니다(Actions 탭에서 다시 켜거나 아무 커밋이나 푸시하면 됩니다). raw 파일은 CDN에 약 5분 캐시됩니다. 시세는 실시간이 아닙니다.
- 종목 추가: `symbols.json`에 `{ "symbol": "...", "name": "..." }`를 넣고 `main`에 푸시합니다.

자산·매장 매출 등 시세가 아닌 샘플 숫자는 예시입니다.
