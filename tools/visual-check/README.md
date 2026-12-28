# visual-check

리팩토링 전후로 화면·동작이 같은지 픽셀 단위로 비교하는 스크립트 (2026-12-07, `docs/portfolio/decisions.md` #26)

- 실제 배포와 같은 빌드 결과물(`frontend/build/client`)을 작은 정적 서버로 띄워 캡처 (개발 서버는 동시 요청에서 모듈 로드가 실패해 제외)
- API는 Playwright가 가짜 응답으로 대신함: 백엔드·DB 없이, 늘 같은 데이터로 비교
- 시각은 2026-12-07 고정, 움직임 줄이기 켬(움직임 확인 흐름만 끔)

## 무엇을 보나

- 화면 15개 × 폭 3가지(1280 · 820 · 390px): 홈 그래프, 확대, Category, 주제 3단계, 글, Streak, 404, 로그인, 글쓰기·수정(소유자), 스크랩(쓰기·이미 스크랩함·잘못된 주소)
- 좁은 화면 미리보기 팁
- 흐름: 새 글 게시 → 글 화면, 스크랩 게시, 저장 실패 문구, `logout` 입력, 그래프 → Card 전환, 주제 메뉴 전환, 그래프 확대 · Esc 축소 (이동한 주소, 보낸 요청, `startViewTransition` 호출 수를 글자로 비교)
- `motion-*-mid.png`(움직이는 중간 장면)는 캡처 순간에 따라 몇 픽셀 달라질 수 있어 참고용

## 사용

```bash
cd tools/visual-check
npm install
npx playwright install chromium
sudo env PATH="$PATH" npx playwright install-deps chromium   # 처음 한 번 (arm64 시스템 라이브러리)

bash run.sh base     # 리팩토링 전: 기준 캡처
# ... 코드 수정 ...
bash run.sh a        # 수정 후: 캡처하고 기준과 비교 → IDENTICAL 또는 DIFF 목록
```

다른 픽셀은 `out/<이름>/_diff/`에 빨간 점으로 표시. 결과물(`out/`)은 Git에 넣지 않음

## 화면을 바꿀 때: look.mjs (2026-12-29)

`check.mjs`는 "그대로인지"를, `look.mjs`는 "읽기 편한지"를 봄

- 데이터: 운영과 비슷하게 붐빔 (`fixtures.mjs`, 주제 33개 · 글 97편 · 긴 기사 제목 · 표 · 코드 · 사진 · 작성 예정 글)
- 움직임을 켠 채 1440 · 820 · 390px로 화면 14개. 가로 넘침, 콘솔 오류, 그래프에서 겹친 이름 수를 `report-shots.txt`에 기록
- 속도: 390px, CPU 4배 느리게, 1.6Mbps로 3번씩 재서 가운데 값 (`report-perf.txt`)

main이 아닌 브랜치에 push하면 GitHub Actions `visual-check`가 main과 브랜치를 운영과 같은 Caddyfile로 띄워 함께 찍음 (배포하지 않음). 결과는 실행 화면의 Artifacts

```bash
BASE=http://localhost:4173 node look.mjs out/new shots   # 직접 돌릴 때 (perf: 속도만)
```
