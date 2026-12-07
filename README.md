# 마이콕핏 · MyCockpit

자산·매출·시세·구독·루틴을 위젯(콕핏)으로 한 화면에 모아 보는 모듈형 대시보드 PWA입니다.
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
| `tests/smoke.js` | Playwright 스모크 테스트 |

위젯 데이터 모델: `{version, id, type, size, title, icon, accent, metrics[], goal, unit, updatedAt}`.
타입은 `ring · gauge · sparkline · countdown · streak · list · stat`, 크기는 `small(1×1) · medium(2×1) · large(2×2)`.
저장 계층은 `load()`/`save()` 두 함수뿐이라 나중에 Firebase 같은 클라우드 동기화로 바꾸기 쉽습니다.

## 로컬 실행·테스트

```bash
python3 -m http.server 8080          # http://localhost:8080
node tests/smoke.js                  # Playwright 필요, 서버가 켜진 상태에서 실행
```

## 배포

GitHub Pages가 `main` 브랜치 루트를 그대로 서비스합니다 (Settings → Pages → Deploy from a branch → `main` / root).
`main`에 푸시하면 배포됩니다. 파일을 바꿔 배포할 때는 `sw.js`의 `CACHE` 버전과 `app.js`의 `VERSION`을 함께 올리세요.
샘플 숫자(자산, 시세 등)는 예시이며 실시간 데이터가 아닙니다.
