# zoolog

공개 개발 공부 기록 블로그 + 소유자 메일 비서(알림·아침 기사). 1인 개발, AWS Lightsail 서버 1대에서 상시 운영(비상업). 노트북은 개발 전용.
글쓰기는 소유자만, 방문자는 읽기만 가능. 공부 알림·아침 기사는 소유자 메일로만.

## 기능 범위

1차
1. 첫 진입 프리로더: 화면 가운데 `Zoolog`의 Z가 진한 러스트로 차오른 뒤 머리글 로고 자리로 이동, 격자선이 제자리에 그어지고 화면이 걷힘 (원래 "쇼릴"로 적었던 항목, 2026-10-12 프리로더로 결정)
2. 로그인: Google 로그인(OIDC), 소유자 1명만 작성 권한
3. 공부 글: 마크다운 원문 저장 + 사진, 주제(category) 3단계 분류 (예: Cloud Engineer > AWS-SAA > 컴퓨팅)
4. 방문자 조회: 주제별 목록, 글 상세
5. Streak (2026-10-13 소유자 결정으로 반복 일정 등록을 대체): 큰 주제마다 한 달 달력이 저절로 생기고, 글을 쓴 날이 하위 주제 색으로 칠해짐
6. (삭제) 일정 완료 체크·일정 보드 화면, 일정 백엔드(2026-10-14 삭제, V5). 알림은 7번 메일로

2차
7. Gmail 알림 (2026-10-13 일부 완료): 화면 없이 소유자 메일로만. 매일 07:00 `AWS-SAA 공부 시간입니다`, 11:30 `영어 공부 시간입니다`(설정 파일 고정 목록, 2026-12-29 소유자 요청으로 18:00에서 변경). 06:00 아침 기사 메일(아래 운영 절 참고, 2026-10-13)
8. 산업 뉴스 스크랩 (2026-10-14 구현): 06:00 아침 기사 메일의 기사마다 `코멘트 쓰기` 링크(질문 `Q.`는 2026-10-15 소유자 결정으로 메일·화면 모두 뺌) → 소유자 전용 `/clips/new`에서 일반 글처럼 마크다운 본문(처음 계획은 1~2문장 코멘트, 2026-10-15 길이 제한 없음·편집기와 같은 구성) → Tech Clipping(2026-11-10 소유자 결정으로 News Clipping에서 변경, 기술 블로그 글도 스크랩해서, V10) > 달(`2026.10`) > 주(`2026.10 Week 3`, 2026-10-14 소유자 결정으로 "3주" 대신 Week, 월요일 시작, 1일이 든 주가 Week 1, 주제 이름이 전체에서 겹치면 안 되어 연월 포함) 아래 글, 제목 `10.14 기사 제목`. 기존 계획 문구: 공개 글에는 제목 + 원문 링크 + 본인 코멘트만 (기사 본문 복제 금지, 저작권). 후보는 네이버 뉴스 검색 API(구현), 선정은 `NewsRanker` 규칙, 글쓰기는 `/clips/new`. 못 보낸 기사 메일은 그날 안에 재발송, 같은 기사(주소)는 한 번만 스크랩(2026-10-14 소유자 결정, 아래 운영·API 절)

## 스택 (확인된 버전)

- 백엔드: Spring Boot 4.1.1 (Spring Framework 7.0.9, Hibernate 7.4.5, Tomcat 11), Java 25, Gradle 9.7.1 (Groovy DSL)
- DB: PostgreSQL 18.6, Flyway 마이그레이션
- 파일 저장소: SeaweedFS 4.45 (`weed mini`, S3 API 포트 8333, 버킷 `zoolog`). MinIO는 저장소 아카이브로 제외
- S3 클라이언트: AWS SDK for Java v2 (BOM 2.55.14, 2026-10-12 결정). `StorageConfig`가 endpoint `http://storage:8333`(path-style), 환경 변수 접근 키 사용. 버킷이 없으면 서버 시작 시 생성
- 프론트: React 19.3.0 (package-lock 기준), TypeScript ~6.0.2, Vite 8.3.4, ESLint 10, Node 24
- 라우팅: React Router 8.4.0 Framework 모드 + SPA 모드(`ssr: false`). v8부터 `react-router-dom` 없음, `react-router` 하나로 import
- 마크다운: react-markdown 10.1.0 + remark-gfm 4.0.1 (표, 취소선, 체크리스트, 자동 링크)
- 코드 문법 강조: lowlight 3.3.0 + highlight.js 11.12.0 문법 15개만 등록(`utils/highlightCode.ts` rehype 플러그인, 2026-11-23 소유자 결정 "rehype-highlight" 방식, rehype-highlight 자체는 기본 37개 문법을 항상 번들에 넣어(+68 kB gzip) 같은 엔진을 직접 호출해 +24 kB). 언어를 적은 블록만, 자동 추측 없음. 색은 `styles/base.css` `--code-*` 토큰(차콜 바탕 대비 4.5:1 이상). 엔진은 코드 블록이 있는 글에서만 내려받음(`hooks/useHighlighter`, 2026-12-29)
- 글꼴: Pretendard 1.3.9 (npm, 가변 + 동적 서브셋)

## 개발 환경

- 맥북(Apple Silicon, arm64) + Docker Desktop + VS Code Dev Containers (2026-12-01 Windows 11 + WSL2 노트북에서 이전). 컨테이너 안 `uname -m`은 `aarch64`, 커널은 Docker Desktop VM(linuxkit). 이미지는 arm64로 실행되고 운영 배포 이미지(linux/amd64)는 GitHub Actions에서 빌드하므로 영향 없음
- `.devcontainer/compose.yaml` 서비스: `app`(작업 컨테이너), `db`(postgres:18), `storage`(seaweedfs)
- 컨테이너 안 저장소 경로 `/workspaces/zoolog`, DB 주소 `db:5432`
- Claude Code 로그인·설정 유지: named volume `claude-config` → `/home/vscode/.claude`, `CLAUDE_CONFIG_DIR`로 `.claude.json`도 그 안에 저장. 볼륨 소유자는 `postCreateCommand`의 `chown`으로 맞춤. 볼륨 삭제 시 재로그인 필요. Claude Code 자동 업데이트(2026-10-14): devcontainer 기능이 root로 설치해 `Auto-update failed: no write permission to npm prefix`가 떠서, `postCreateCommand`가 설치 폴더(`$(npm root -g)/@anthropic-ai`) 주인을 vscode로 바꾸고 npm 설치 후 스크립트를 이 패키지만 허용(`allow-scripts`)
- `db`, `storage`는 `ports:` 없음(외부 비공개). `forwardPorts`는 5173(Vite)만
- 비밀값은 `.devcontainer/.env` (gitignore 대상): `POSTGRES_DB`, `POSTGRES_USER`, `POSTGRES_PASSWORD`, `AWS_ACCESS_KEY_ID`, `AWS_SECRET_ACCESS_KEY`, `S3_BUCKET`, `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `OWNER_EMAIL`, `MAIL_USERNAME`, `MAIL_PASSWORD`, `NAVER_CLIENT_ID`, `NAVER_CLIENT_SECRET`, `ANTHROPIC_API_KEY`(메일·기사는 개발에서 발송하지 않아 비워도 됨). 키 목록은 `.env.example`에 커밋. `.env` 변경은 컨테이너를 다시 만들어야(Rebuild) 반영
- 테스트는 `build.gradle`의 `test` 작업이 Google 관련 환경 변수를 가짜 값으로 채움 (Google과 통신 안 함)
- `.env` 내용, 비밀번호, Google 클라이언트 시크릿은 출력·커밋·공유 금지
- 맥 터미널에서 SQL 직접 실행: `docker exec zoolog_devcontainer-db-1 psql -U zoolog -d zoolog -c "..."` (컨테이너 이름은 compose 기본 규칙, 다르면 `docker ps`로 확인). 개발 컨테이너 안에는 docker 명령이 없음
- 컨테이너 안 DB 직접 접속: psql 클라이언트가 기본 이미지에 없을 수 있음. 필요 시 `sudo apt-get install -y postgresql-client` 후 `PGPASSWORD="$POSTGRES_PASSWORD" psql -h db -U "$POSTGRES_USER" -d "$POSTGRES_DB"`. 환경 변수는 compose의 `env_file`로 app 컨테이너에 주입됨, 값 출력 금지. apt 설치분은 컨테이너 재빌드 시 사라짐
- 노트북은 개발 전용 (운영은 Lightsail). 이전 시 Git에 없는 파일(`.devcontainer/.env`, `*.local.md`, `dev-data.sql`, `.reference/`, Claude 메모리)은 tar로 옮김, 메모리는 `~/.claude/projects/-workspaces-zoolog/memory`로 복사
- 개발 DB 이미지 `postgres:18`은 태그가 떠다녀 2026-12-01 맥 재생성 시 18.7 (운영과 부 버전이 다를 수 있음)
- 서버 접속: Tailscale SSH. 맥 터미널에서 `ssh ubuntu@<서버 Tailscale 이름>`(이름은 `NOTES.local.md`)을 Tailscale이 가로채 Tailscale 계정으로 인증하므로 SSH 키 파일이 없음. 새 기기는 같은 Tailscale 계정에 로그인하면 접속 가능

## 운영 (배포·호스팅, 2026-10-12 결정)

노트북 + Tailscale Funnel 셀프 호스팅에서 AWS Lightsail로 변경 (노트북이 꺼지면 사이트·06:00 메일이 멈추는 문제 해결)

- 서버: Lightsail 서울 리전(ap-northeast-2) Linux $24 플랜(4GB 메모리, 2 vCPU, SSD 80GB) 1대 + 고정 IP. 2026-11-03 $12(2GB)에서 이전(메모리 부족·스왑 장애, 결정 #24): 인스턴스 이름 `zoolog-4gb`, 호스트명은 바뀌었지만 k3s는 `/etc/rancher/k3s/config.yaml`의 `node-name: ip-172-26-13-151`로 옛 노드 이름 유지(local-path PVC가 이 이름에 묶여 있어 지우면 DB·저장소가 안 붙음), 절차 `deploy/README.md`. 옛 2GB 인스턴스는 2026-11-03 삭제(수동 스냅샷 `zoolog-before-4gb`는 되돌리기용으로 보관), 새 인스턴스 Lightsail 자동 스냅샷 매일 10:00(스냅샷으로 만든 인스턴스는 자동 스냅샷 설정이 따라오지 않아 다시 켬)
- 주소: `zoolog.site`(가비아, 네임서버 가비아 기본값, A 레코드 `@`만. `www`는 Caddyfile에 없어 넣지 않음) → 고정 IP. HTTPS 인증서는 Caddy가 Let's Encrypt로 자동 발급·갱신
- 서버 정보(IP, Tailscale 이름 등)와 진행 기록은 `NOTES.local.md`(Git 제외)
- Argo CD core 설치에는 `argocd-server`가 없어 `default` AppProject를 직접 만들어야 함 (`deploy/README.md`, 없으면 앱이 `InvalidSpecError`로 Unknown)
- 구성: k3s(1대) + Argo CD core로 GitOps 배포 (2026-10-12 소유자 결정, 처음 정한 운영용 Docker Compose 대체). 기본 Traefik은 끄고(`--disable traefik`) Caddy가 HTTPS·화면 제공. 외부 공개는 Caddy의 80/443(LoadBalancer, k3s ServiceLB)만, PostgreSQL·SeaweedFS는 ClusterIP(클러스터 안에서만)
- 흐름: `main` push → GitHub Actions(`.github/workflows/deploy.yml`: `changes` 작업이 지금 배포된 이미지 태그(= 그 이미지를 만든 커밋)와 비교해 `backend/`·`frontend/`(또는 워크플로 파일) 중 바뀐 쪽만 고름 → 바뀐 쪽만 백엔드 테스트(서비스 컨테이너로 PostgreSQL·SeaweedFS)·프론트 lint·typecheck → 바뀐 이미지만 linux/amd64 빌드·GHCR 업로드(태그 = 커밋 SHA) → `deploy/k8s/kustomization.yaml`에서 바뀐 이미지 태그만 yq로 바꿔 커밋 `chore: 이미지 태그 <sha> 배포 (화면|백엔드)`) → Argo CD Application(`deploy/argocd/zoolog.yaml`, 자동 sync·prune·selfHeal)이 서버에 반영. 화면만 바꾸면 백엔드 태그가 그대로라 백엔드 재시작(API 중단·재로그인) 없음(2026-10-20, 이전에는 매번 둘 다 교체, 측정값 `docs/portfolio/troubleshooting.md`). push 전후가 아니라 배포된 태그와 비교해 앞선 실행이 취소돼도(concurrency) 변경이 빠지지 않음, 수동 실행·태그 커밋을 못 찾으면 둘 다 빌드. 되돌리기는 태그 커밋 `git revert`
- 설정 위치: `deploy/k8s/`(kustomize: postgres·seaweedfs StatefulSet + PVC, backend·web Deployment, 백업 CronJob), `backend/Dockerfile`(jar는 CI에서 빌드, temurin 25 JRE), `frontend/Dockerfile`(node 24 빌드 → caddy 2.11), `frontend/Caddyfile`, 서버 준비 절차 `deploy/README.md`
- 화면 캐시(2026-12-29): `/assets/*`는 있는 파일만 1년 immutable, 없으면 404(예전에는 index.html이 1년 캐시됨). HTML은 `no-cache`(ETag 확인). `Caddyfile`은 이미지 빌드에서 `caddy validate`로 검사
- 비밀값: k8s Secret `zoolog-env`(키 목록 `deploy/zoolog-env.example`, 개발 키 + `DOMAIN`, `ACME_EMAIL`), 이미지는 공개라 내려받기 Secret 없음(`imagePullSecrets`도 없음. 없는 Secret을 참조하면 kubelet이 `FailedToRetrieveImagePullSecret` 경고를 계속 남겨 제거, 2026-10-13). Git 커밋 금지, 서버에서 한 번 직접 만듦
- 메모리(2GB): 각 컨테이너 limit(backend 640Mi, postgres·seaweedfs 256Mi, web 128Mi), 서버 스왑 2GB. web(Caddy)은 무중단 `RollingUpdate`(maxSurge 1, maxUnavailable 0, readiness tcp 443, preStop sleep 5, Caddy `grace_period 10s`, 2026-10-13). backend는 `Recreate`(옛 파드를 먼저 내림, 배포 중 API 중단: 2026-10-13 약 30초, 2026-10-20 · 27일 측정 46 ~ 77초, 2026-12-07 약 33초, `docs/portfolio/decisions.md` · `troubleshooting.md`): 메모리를 관찰한 뒤 무중단 여부 결정(2026-10-13 소유자 결정, 필요 시 Actuator readiness·preStop 추가, 세션은 파드 메모리라 교체 시 소유자 재로그인, 옛·새 버전 동시 실행 대비 마이그레이션 하위 호환). 부족하면 $24(4GB) 플랜 검토. 2026-10-30 장애(메모리 부족·스왑으로 서버가 몇 초씩 멈춰 CoreDNS 재시작·백엔드 명단 제외, `docs/portfolio/troubleshooting.md`): 1차로 백엔드·DB 준비 확인 응답 대기 5초·6번 실패, web 3초, JVM 힙 50%, 서버에서 CoreDNS 확인 대기 5초 `kubectl patch`(k3s 재시작 시 원래대로). 다시 나면 4GB 플랜(소유자 결정 2026-10-31). 점검: `kubectl -n kube-system get pods`(CoreDNS RESTARTS), `cat /proc/pressure/memory`
- 백엔드 운영 프로필 `prod`(`application-prod.yaml`): `forward-headers-strategy: native`(Caddy의 X-Forwarded-Proto로 https 인식, 없으면 Google 콜백이 http), 세션 쿠키 secure, graceful shutdown. DB 주소 `DB_HOST`(개발 기본 `db`), 저장소 `S3_ENDPOINT`
- 검증(이 개발 컨테이너에는 Docker·kubectl 없음): scratchpad에 내려받은 `actionlint`, `kustomize build` + `kubeconform -strict`, `caddy validate`로 형식 검사
- SSH: Tailscale SSH로만 접속(키 파일 없음), 공개 SSH 포트(22)는 Lightsail 방화벽에서 닫음
- 빌드는 서버 밖(노트북 또는 GitHub Actions)에서, 서버는 실행만 (Lightsail은 버스트형 CPU라 빌드로 CPU 크레딧을 쓰지 않도록)
- 백업: Lightsail 자동 스냅샷 + `pg_dump` CronJob(매일 03:00 Asia/Seoul, 서버 `/var/backups/zoolog`, 14일 보관)
- 메일 발송: Gmail SMTP 587(STARTTLS), `spring-boot-starter-mail`. 계정 `MAIL_USERNAME`(Gmail 주소) + `MAIL_PASSWORD`(Google 계정 앱 비밀번호, 2단계 인증 필요), 받는 사람 `OWNER_EMAIL`. Lightsail은 25번 포트가 기본 차단
- 알림 메일(2026-10-13): `application.yaml` `zoolog.reminders.items`(cron + 제목, Asia/Seoul)를 `ReminderScheduler`(SchedulingConfigurer)가 cron 작업으로 등록, `OwnerMailer`가 `[Zoolog] 제목` + 본문 한 줄 발송, 실패는 로그만. `enabled`는 기본 false, `application-prod.yaml`에서만 true(개발 bootRun과 중복 발송 방지). 알림 추가·변경은 목록 수정 후 배포
- 아침 기사 메일(2026-10-13 소유자 결정, `com.zoolog.news`): 매일 06:00 핫이슈 1개 + Cloud·SW 엔지니어 취준생용 IT 대기업·취업 기사 2개, 각 제목·한 줄 소개·원문 링크. 후보: 핫이슈는 Google 뉴스 한국 주요 기사 RSS 15개(Google 중요도 순, 키 불필요, XXE 차단), IT는 네이버 뉴스 검색 API(네이버 클라우드 NAVER API HUB, `naverapihub.apigw.ntruss.com/search/v1/news`, 헤더 `X-NCP-APIGW-API-KEY-ID`·`X-NCP-APIGW-API-KEY`, 개발자센터 검색 API는 이관되어 신규 키는 openapi.naver.com에서 401, 한시적 무료, 2027-01-25 16:00부터 하루 5,000건·초당 20건·display 최대 20·start 최대 181·`sort=date` 미제공) 관련도순(`sort=sim`)을 20개씩 최대 5쪽 받아 코드에서 최신순 정렬(`zoolog.news.queries` 검색어마다 10개, 24시간 안, 제목 중복 제거, 최대 40개, 네이버는 인기순 정렬이 없음). 선정·소개: `NewsCurator`가 Claude API(`anthropic-java` 2.34.0, `claude-opus-5-5`, 구조화된 출력 `NewsPicks`로 후보 번호 + 소개만 받아 링크는 원래 후보에서 꺼냄, `fallbacks: "default"`). 현재는 Claude API 키 없이 운영(2026-10-13 소유자 결정: 구독과 별도 결제라 무료 규칙 사용): 핫이슈는 주요 기사 1위, IT는 `NewsRanker`(제목의 주가·광고성 단어 제외, 채용 단어 제목 3점·주제 단어 2점·요약 1점·IT 대기업 이름 1점, 같으면 최신, 같은 소식은 하나만: 제목 낱말 50% 이상 또는 제목·기사 앞부분에서 흔한 말을 뺀 낱말 30% 이상 겹치면 같은 소식, 2026-12-29 소유자 요청. 남는 후보가 없으면 겹치는 기사로 채우지 않고 1개만), 소개는 네이버 기사 앞부분 문장. `ANTHROPIC_API_KEY`를 넣으면 Claude 선정으로 바뀜. NAVER API HUB는 JSON을 `Content-Type: text/plain`으로 보내 본문을 `String`으로 받아 `JsonMapper`로 읽음(2026-10-14 운영 오류). 네이버 검색은 검색어마다 따로 처리해 일부가 실패해도 나머지로 계속(모두 실패하면 IT 기사 생략, 그래도 메일은 발송). 핫이슈는 Google 뉴스 링크가 휴대폰에서 Google 뉴스 앱으로 열리며 "콘텐츠를 찾을 수 없음"이 떠서(2026-10-14 소유자 제보), 제목으로 네이버 관련도순 검색 → 제목이 비슷한 첫 기사의 원문 주소·언론사·요약으로 바꿈(`NaverNewsClient.findSameStory`, 못 찾으면 Google 링크 그대로). `zoolog.news.enabled`는 prod에서만 true. 재발송(2026-10-14 소유자 결정, 기사 메일만): `NewsDigestScheduler`가 cron `0 0 6-23 * * *`(매시 정각)과 서버 시작(`ApplicationReadyEvent`)에 확인해, 그날 첫 실행 시각(06:00)이 지났고 `news_digest_log`에 오늘 기록이 없으면 보내고 성공 시 기록(`OwnerMailer.send`가 성공 여부 반환). 지난 날짜는 보내지 않음. 알림 메일은 재발송 없음

## 명령

```bash
# 백엔드 (bootRun은 코드 변경 자동 반영 없음, 변경 후 재시작)
cd /workspaces/zoolog/backend
./gradlew bootRun
./gradlew bootRun --args='--logging.level.org.hibernate.SQL=debug'   # SQL 로그 확인용
./gradlew test
./gradlew test --tests com.zoolog.post.PostRepositoryTest

# 프론트 (브라우저: http://localhost:5173)
cd /workspaces/zoolog/frontend
npm run dev
npm run lint
npm run typecheck   # 라우트 타입 생성(typegen) + tsc
npm run build       # 결과물 build/client (SPA, 모든 경로를 index.html로 응답하도록 서버 설정 필요)
```

## 백엔드 규칙

- 패키지: 기능별 `com.zoolog.<기능>` (`category`, `post`, `member`, `auth`, `image`, `clip`, `news`, `notification`), 공통은 `com.zoolog.global` (`config`, `entity`)
- 계층: Controller → Service → Repository. 생성자 주입. DTO는 `record` + `static from(Entity)`
- 서비스: 클래스에 `@Transactional(readOnly = true)`, 쓰기 메서드만 `@Transactional`
- 엔티티: `BaseTimeEntity` 상속(JPA Auditing으로 `createdAt`, `updatedAt` 자동, `Instant`), `@GeneratedValue(strategy = GenerationType.IDENTITY)`, `protected` 기본 생성자, setter 없음
- 연관관계: `@ManyToOne(fetch = FetchType.LAZY, optional = false)` 기본
- N+1 방지: 연관 객체가 필요한 조회는 JPQL `join fetch` 사용 (`PostRepository` 참고). DTO 변환은 트랜잭션 안(서비스)에서 완료 (`open-in-view: false`)
- 스키마는 Flyway가 소유: `src/main/resources/db/migration/V<번호>__<이름>.sql`. 적용된 마이그레이션 수정 금지, 변경은 새 버전 파일로. `ddl-auto: validate`
- 컬럼 규칙: 시각 `TIMESTAMPTZ NOT NULL`(예외: 의미상 비어 있을 수 있는 `post.published_at`, `post_image.unused_since`), PK `BIGINT GENERATED ALWAYS AS IDENTITY`, FK마다 인덱스, 값 범위는 CHECK 제약
- V1에 이미 있는 테이블: `member`, `category`, `post`, `post_image`, `schedule`, `schedule_record`. V2: `member`를 Google 로그인용(`google_sub` UNIQUE, `email`)으로 변경. V3: `category.parent_id`(NULL이면 큰 주제). V4: `post_image.post_id` NULL 허용(작성 중 업로드), `content_type` 추가. V5: `schedule`, `schedule_record` 삭제(2026-10-14, 일정 기능 삭제). V6: 글-이미지 연결 `post_image_link`(한 이미지를 여러 글이 함께 사용, `post_image.post_id` 삭제, `unused_since` 추가, 기존 본문에서 연결 복구). V7: `news_digest_log`(기사 메일 보낸 날). V8: `news_clip`(스크랩한 기사 주소 UNIQUE, 글 삭제 시 ON DELETE CASCADE, 기존 스크랩 글에서 주소 복구). V10: 스크랩 큰 주제 이름·slug `News Clipping`·`news-clipping` → `Tech Clipping`·`tech-clipping`(`ClipService.TOP_NAME`과 같아야 함, 다르면 큰 주제가 새로 생김). V9: `post.published_at`(실제로 쓴 시각, 2026-10-16 소유자 요청: 목차용 `작성 예정` 글은 NULL이고 처음 내용을 채워 저장한 순간 정해짐(`Post.publishIfWritten`, 한 번 정해지면 그대로), Streak·글 날짜·최신순(`coalesce(published_at, created_at)`) 기준. 2026-10-12 AWS-SAA 목차 글 중 이미 채운 글은 마지막 수정 시각으로 보정(IAM 16일)). 깊이 제한은 `CategoryService.MAX_DEPTH = 3`(2026-10-12 2단계 → 3단계, V3 파일 주석의 "2단계"는 적용된 마이그레이션이라 수정하지 않음). 엔티티: `Category`, `Post`, `Member`, `PostImage`(글과 `@ManyToMany`), `NewsDigestLog`, `NewsClip`
- 오류 응답: `spring.mvc.problemdetails.enabled: true`로 RFC 9457 ProblemDetail JSON (`status`, `title`, `detail`, `instance`). `ResponseStatusException(상태, "이유")`의 이유가 `detail`로 전달되어 화면에 그대로 표시. 입력값 검증 실패 문구는 `messages.properties`(`입력값을 확인해 주세요`)
- 글은 하위 주제(2단계 이상)에만 쓸 수 있음 (2026-10-13 소유자 결정, `PostService.getCategory`가 큰 주제면 400 "하위 주제를 골라 주세요"). 편집기 주제 선택도 SUB 줄을 반드시 고름(`선택 안 함`은 SECTION 줄만)
- 상태 코드: 없는 리소스 404, 요청 본문의 잘못된 참조(없는 주제 id) 400, 중복 409
- 테스트: `@SpringBootTest` + `@Transactional`(개발 DB 사용, 끝나면 롤백. 예외: 순수 단위 테스트(`news/*`), 실제 롤백을 보려는 `ImageUploadRollbackTest`), 큰 주제+하위 주제 준비는 `support/TestCategories.subCategory`, 소유자 쓰기 요청은 `support/TestApi.owner()`(로그인 + CSRF), 요청 본문은 `TestApi.json(요청 record)`, 시간대는 `TestApi.SEOUL`, `@DisplayName`은 한국어 문장, 저장 검증은 `flush()` → `clear()` → 재조회. 롤백으로 생기는 id 빈 번호는 정상

## 보안 (현재 상태)

- `SecurityConfig` 규칙 순서: ERROR 디스패치 `permitAll` → GET `/api/categories`, `/api/categories/**`, `/api/posts`, `/api/posts/**`, `/api/auth/me`, `/api/images/**` `permitAll` → `anyRequest().authenticated()`
- ERROR 디스패치 허용은 필수: 없으면 404 같은 오류 응답이 `/error` 단계에서 막혀 403으로 바뀜
- 로그인: Spring Security `oauth2Login` + Google OIDC, 서버 세션(JSESSIONID 쿠키) 방식 (2026-10-12 결정, JWT 아님). scope `openid, email`. 세션·쿠키 1일(`server.servlet.session.timeout`·`cookie.max-age: 1d`, 2026-10-16 소유자 요청, 기본 30분이라 글 쓰는 도중 풀림). 백엔드 배포(Recreate)로 파드가 바뀌면 세션은 사라짐(세션 DB 보관은 보류 목록)
- 흐름: `/oauth2/authorization/google` → Google 동의 화면 → `/login/oauth2/code/google` 콜백 → 성공 `/`, 실패 `/login?error`
- 소유자 판별: `OwnerOidcUserService`가 `email_verified` true + `OWNER_EMAIL` 일치(대소문자 무시)일 때만 로그인 허용, 아니면 로그인 자체 거절. 통과 시 `member`에 `google_sub` 기준 저장·이메일 갱신
- Google Cloud 콘솔 승인된 리디렉션 URI: 개발 `http://localhost:5173/login/oauth2/code/google`. 운영 `https://zoolog.site/login/oauth2/code/google`
- CSRF: `csrf.spa()`. `XSRF-TOKEN` 쿠키(JS 읽기 가능) 값을 쓰기 요청의 `X-XSRF-TOKEN` 헤더로 전송 (`src/api/http.ts`의 `csrfHeaders()`)
- `/api/**` 비로그인 거절은 로그인 페이지 리다이렉트 대신 401. `NullRequestCache`로 거절된 요청을 세션에 저장하지 않음(방문자에게 JSESSIONID 발급 안 함)
- 로그아웃: `POST /api/auth/logout` (CSRF 헤더 필수), 204
- 작성·관리 화면(글 작성·수정·삭제, 주제 추가, 이미지 업로드, 뉴스 스크랩 글쓰기)은 소유자 전용, 방문자에게 절대 보이면 안 됨 (2026-10-13 소유자 강조). 두 겹으로 지킴: 화면은 `me`(로그인 확인)·`requireOwner()` 뒤에서만 그림, 서버는 비로그인 쓰기 요청 401. 새 소유자 화면을 만들면 방문자 상태로 렌더링해 버튼·입력 칸이 0개인지 확인
- SeaweedFS(S3)는 절대 외부(인터넷) 공개 금지. 운영에서도 Caddy 80/443만 공개. 이미지는 백엔드를 거쳐 업로드
- 이미지 제공: SeaweedFS는 외부 비공개라 presigned URL은 브라우저에서 접근 불가. 프론트에 주는 이미지 URL은 백엔드(또는 같은 도메인 프록시) 경로로 설계

## 현재 API

- `GET /api/categories`: 주제 목록(평평한 배열, `parentId` 포함), 만든 순서(id 오름차순, 2026-10-12 소유자 결정: 공부 목차 순서대로 만들면 메뉴·그래프·주제 선택에 그 순서가 반영. 이전의 이름순은 폐기). 단계별 트리 묶음은 프론트 `buildCategoryTree`(재귀, `categoryPath`·`descendantIds` 보조)
- `GET /api/posts?category={slug}`: 글 목록(상위 주제 slug면 아래 모든 단계 주제 글 포함), 최신순(실제로 쓴 시각 `coalesce(publishedAt, createdAt) desc, id desc`, 응답에 `publishedAt` 포함, `작성 예정` 글은 null), 본문 제외. `category` 생략 시 전체, 없는 slug는 `[]`
- `GET /api/posts/{id}`: 글 상세(본문 마크다운, `categoryId` 포함), 없으면 404
- 소유자 전용(로그인 + CSRF 헤더): `POST /api/posts` 201 + Location, `PUT /api/posts/{id}` 200, `DELETE /api/posts/{id}` 204 (완전 삭제, 2026-10-12 결정). 요청 본문 `{ categoryId, title(200자 이하), content }`
- `POST /api/categories` `{ name(50자 이하), parentId? }` 201. 3단계 주제 아래 추가는 400(3단계 제한). slug(주소용 이름)는 이름에서 자동 생성(소문자, 글자·숫자 외 문자 묶음은 하이픈, 한글 유지. 예: `AWS SAA` → `aws-saa`). 이름·slug 중복 409 (Ghost 방식 참고, 2026-10-12 결정)
- 이미지 (2026-10-12): `POST /api/images`(소유자, multipart `file`, 10MB, JPEG·PNG·GIF·WebP를 파일 서명으로 판별, 아니면 415, 초과 413) → `{ url: "/api/images/{uuid}.{ext}" }`. `GET /api/images/{uuid}.{ext}`(공개, 백엔드가 저장소에서 읽어 전달, `Cache-Control: max-age=31536000, public, immutable`). 원본 그대로 저장(가공 없음). 글 저장 시 본문에 쓰인 이미지 주소를 찾아 그 글과 연결(`post_image_link`, 한 이미지를 여러 글이 함께 쓸 수 있음, 2026-10-14 소유자 결정), 본문에서 빠지면 그 글과의 연결만 해제, 글 삭제 전 연결 해제(FK). 연결된 글이 하나도 없게 된 시각이 `unused_since`, 그로부터 1일(`ImageService.UNUSED_GRACE`, 소유자 결정)이 지난 이미지는 `ImageCleanupScheduler`가 매일 04:00(Asia/Seoul) 저장소 파일 → 기록 순으로 삭제 (2026-10-13)
- 시각 기준: `zoolog.zone: Asia/Seoul`의 `Clock` 빈(`ClockConfig`, 테스트는 `@MockitoBean Clock` 또는 `Clock.fixed`로 고정). 이미지 정리 기준 시각, 기사 메일 날짜·24시간 범위·재발송 판단, 글을 쓴 시각(`published_at`)에 사용
- `GET /api/clips?url=`(소유자): 이미 스크랩한 기사면 200 `{ postId }`, 아니면 204. `POST /api/clips`(소유자, 2026-10-14, 같은 주소를 이미 스크랩했으면 409 `이미 스크랩한 기사예요`) `{ title(300자), url(http·https만, 아니면 400), source?, comment(본문 마크다운, 길이 제한 없음, 2026-10-15 이전 500자) }` 201 + Location: 날짜(제목·달·주)는 게시한 날(`Clock`, 2026-10-27 소유자 결정: 이전에는 메일 링크의 `date`라 다음 날 쓰면 전날 주제·제목으로 들어갔음, 예전 화면이 보내는 `date`는 무시). `ClipService`가 Tech Clipping·달·주 주제를 slug로 찾고 없으면 만들어(같은 slug가 다른 자리에 있으면 409) `PostService.create`로 글 저장. 본문은 `[기사 제목](<주소>) · 언론사` + 빈 줄 + 코멘트(기사 본문 복제 금지)
- `GET /api/auth/me`: 로그인 상태면 200 `{ email }`, 비로그인이면 204 (방문자 화면 콘솔 오류 방지로 401 대신)
- 시각 필드는 ISO-8601 UTC 문자열 (예: `2026-10-12T04:05:29.717131Z`)

## 프론트 규칙

- `vite.config.ts`의 `server.host: '127.0.0.1'` 삭제 금지: VS Code 포트 포워딩이 IPv6를 지원하지 않아, 없으면 브라우저가 무한 로딩 (Vite Troubleshooting 문서)
- 개발 중 API는 Vite 프록시(`/api` → `http://localhost:8080`)로 호출, CORS 설정 불필요
- `/oauth2`, `/login/oauth2` 프록시는 `changeOrigin: false` 필수: 문자열 단축형은 Host를 8080으로 바꿔 Google 콜백 주소가 `localhost:8080`으로 만들어짐
- 로그인 화면 `/login` (메뉴에 링크 없음, 2026-10-12 소유자 결정). 숨은 진입점(`AuthShortcut`, 화면에서 영문 연속 입력, 입력 칸·한글 조합 중·Ctrl/Alt/Cmd 조합 제외): `login` → 비로그인은 Google 로그인으로 바로 이동, 로그인 상태는 `/login`. `logout` → 로그인 상태면 바로 로그아웃. `/login` 화면은 실패 안내·로그아웃용. 모바일은 주소 직접 입력.
- `PointerFocusReset`: 마우스로 링크를 눌러 이동하면 포커스 해제 (남은 포커스에 키 입력 시 포커스 테두리가 보이던 문제). 키보드 이동은 포커스 유지 Google 로그인 버튼은 라우터 `Link`가 아닌 `<a href>` 전체 페이지 이동
- API 함수는 `src/api/*.ts`, 타입은 백엔드 DTO와 같은 모양, `response.ok` 검사 후 오류 throw
- 라우트 등록은 `src/routes.ts`, 라우트 모듈은 `src/routes/*.tsx`, 문서 뼈대(`<html>`)는 `src/root.tsx`의 `Layout` (`index.html`, `main.tsx` 없음). `appDirectory: 'src'`
- 라우트 타입은 `import type { Route } from './+types/<파일명>'`. 생성 위치 `.react-router/`(gitignore), `npm run dev`/`typecheck`가 생성
- 데이터 조회는 라우트 모듈의 `clientLoader`, `request.signal`을 API 함수에 전달(다른 화면으로 이동하면 요청 취소). SPA 모드라 서버 `loader`는 사용 안 함. TanStack Query는 화면이 늘어나면 도입 검토
- 없는 리소스: `clientLoader`에서 `throw data('메시지', { status: 404 })` → 라우트 `ErrorBoundary`에서 `RouteError`로 표시. 오류 화면도 레이아웃(머리글, 주제 메뉴) 안에 표시하려면 라우트마다 `ErrorBoundary` export
- 링크 경로는 `href('/posts/:postId', { postId })`로 생성 (경로·파라미터 타입 검사)
- 공통 훅: `hooks/useMediaQuery`(바뀌는 순간 콜백), `hooks/scrollEdges`(가로로 미는 줄의 가려진 쪽 `can-scroll-left/right`, 머리글 메뉴 줄·도구 막대 공용, CSS 흐림 규칙도 한 묶음)
- API 공통 함수 `src/api/http.ts` (2026-10-14 정리): 조회 `getJson`(실패 시 `문구 (HTTP 상태)`), 쓰기 `sendJson`·`send`(`csrfHeaders()` 포함, 실패 시 `toApiError`가 ProblemDetail `detail`을 메시지로 사용). 204·404를 null로 받는 조회는 `getJsonOrNull`(`fetchMe`·`fetchPost`·`findClippedPostId`, 2026-12-07), multipart `uploadImage`만 직접 `fetch`
- 소유자 판별: `blog-layout` `clientLoader`가 주제 목록과 `fetchMe`를 함께 조회, 하위 라우트는 `useBlogLayoutData()`로 재사용. 소유자 전용 화면 `clientLoader`는 `requireOwner()` (비로그인 → `/login`)
- 뉴스 스크랩 `/clips/new?title&url&source` (2026-10-14, 소유자 전용, 옛 메일 링크의 `q`·`date`는 무시, 머리 칸 날짜는 오늘): 메일 링크가 기사 정보를 주소에 담음(메일 링크 주소는 `zoolog.site-url`, 운영 `https://${DOMAIN}`). 글 편집기와 같은 구성(2026-10-15 소유자 요청, 테두리 상자 코멘트 칸 대체): 머리 칸(경로 라벨, 날짜 + 기사 제목을 편집기 제목 크기 글자로, 언론사·원문 보기) → 원문 | 미리보기(`editor-panes`, 테두리 없는 `editor-content`에 일반 글처럼 본문을 마크다운으로(placeholder `마크다운으로 작성`, 길이 제한 없음), 미리보기는 실제 게시될 본문 `utils/clip.ts` `clipMarkdown`, 질문 라벨은 2026-10-15 삭제) → 하단 고정 바(나가기, 좁은 화면 미리보기, 게시). 좁은 화면 미리보기 팁은 글 편집기와 같은 `hooks/usePreviewTip`. 기사 정보가 없거나 주소가 http·https가 아니면 404 화면에 안내. 이미 스크랩한 기사면 코멘트 칸·게시 버튼 대신 `이미 스크랩한 기사예요. 스크랩한 글 보기` 링크. 비로그인이면 `requireOwner(signal, returnTo)`가 주소를 sessionStorage(`utils/loginReturn.ts`, 10분)에 기억하고 `/login`으로, Google 로그인 후 `/`에 오면 `blog-layout` clientLoader가 그 주소로 이어서 이동(휴대폰에서 메일 링크를 열 때)
- 글 작성 `/posts/new`, 수정 `/posts/:postId/edit`: `PostEditor` (velog 구성 참고, 2026-10-12 결정). 테두리 없는 큰 제목 → 주제 칩(`CategoryPicker`, 라디오) → 원문 textarea | 미리보기 나란히 → 하단 고정 바(나가기, 게시/저장). 라벨 대신 placeholder + `aria-label`. 저장은 라우트 `clientAction` → 성공 시 `redirect`, 실패 시 `{ error }` 반환(입력 유지). 삭제는 글 상세 `clientAction` + `window.confirm`
- 편집기 서식 도구 막대(`MarkdownToolbar`, 2026-10-16 소유자 요청, 네이버 블로그 참고): 머리 칸과 본문 칸 사이 한 줄(좁은 화면은 가로로 밀어서, 가려진 쪽 끝 흐림), 큰 제목 H1(2026-10-17 소유자 요청으로 추가, 글 제목과 같은 단계라 보통은 H2부터)·소제목 H2·H3 · 굵게·기울임·취소선·인라인 코드 · 인용·목록·번호 목록·체크리스트 · 코드 블록·링크(주소 자리 선택)·표·구분선 · 사진·사진 정렬(왼쪽·가운데·오른쪽). 저장 형식은 그대로 마크다운, 버튼은 커서 자리에 문법을 넣고 같은 표시가 있으면 벗김(`utils/markdownEdit` 순수 함수, 버튼 목록 `utils/markdownTools`). 반영은 `execCommand('insertText')`로 해 Ctrl+Z 되돌리기 유지. 단축키 Ctrl/Cmd + B·I·K(키 위치 `event.code`로 판단, 한글 조합 중 무시). 본문 칸 키(`handleEditorKeyDown`, 2026-10-17 소유자 요청: 노션처럼): Tab·Shift+Tab은 목록 줄 들여쓰기·내어쓰기(폭은 위 같은 단계 항목의 표시 폭, `-` 아래 2칸·`1.` 아래 3칸, 위에 같은 단계 항목이 없으면 들여쓰지 않음, 번호 목록은 새 단계에 맞게 번호를 다시 매김), 코드 블록 안은 공백 2칸, 일반 문단은 아무 일 없음(공백 4칸이 코드 블록이 되므로). Enter는 목록 이어 쓰기(같은 표시, 번호 +1, 체크리스트는 빈 칸), 빈 항목에서 Enter는 들여쓴 항목은 내어쓰기·맨 바깥은 목록 끝. Shift+Enter는 목록 항목의 글자 칸(표시 다음 칸)에서 줄바꿈(항목 아래 문단·코드 블록용), 코드 블록 안·울타리 줄의 Enter는 지금 줄 들여쓰기 유지, 들여쓴 울타리(목록 안 ```)도 코드 블록으로 인식, 도구 막대 코드 블록은 지금 줄 들여쓰기에서 시작(2026-11-23 소유자 요청: 목록 안 코드를 줄마다 공백으로 맞추던 불편). Esc 다음 Tab은 보통 Tab(키보드로 본문 칸 빠져나가기). 한글 조합 중에는 모두 무시. 키보드는 도구 막대가 Tab 한 번(←→·Home·End로 버튼 이동, WAI-ARIA 도구 막대 방식). 기울임은 붙은 별 개수가 홀수일 때만 기울임 표시로 봐서 `**굵게**` 안에서 누르면 `***굵게***`, 체크리스트는 `- [x]`도 붙은 것으로, 여러 줄 목록은 빈 줄을 건너뜀. 사진 정렬은 주소 끝 표시 `![설명](주소#center)`(마크다운에 정렬 문법이 없어서, `MarkdownContent`가 `readImageAlign`으로 읽어 `img-align-*` 클래스, 표시 없는 기존 사진은 그대로). 아이콘은 선 그림 SVG(라이브러리 없음). 뉴스 스크랩 화면도 같은 막대(사진 버튼 없음)
- 임시 저장(2026-10-16 소유자 요청: 로그인이 풀려 글을 다시 쓴 일): `hooks/useDraftAutosave`가 1분마다·탭을 숨기거나 닫을 때·게시 직전에 브라우저 localStorage(`zoolog:draft:post:new`, `:post:<id>`, `:clip:<기사 주소>`)에 저장, 화면을 열 때 연 값과 다른 저장본이 있으면 맨 위 `DraftNotice`(불러오기·지우기, 안내 줄이 떠 있어도 새로 쓰는 글은 계속 저장하고 지우기는 예전 저장본일 때만 지움, 깨진 저장본은 모양 검사로 무시). 글 수정 화면은 글 id, 스크랩 화면은 기사 주소로 `key`를 줘 다른 글로 옮겨도 상태가 섞이지 않음, 하단 바에 `자동 저장 10월 17일 07:22`(휴대폰은 숨김). 게시·저장 성공 시 라우트 clientAction이 `clearDraft`. 서버에 보내지 않아 그 브라우저에서만 보임
- 편집기 이미지: 본문 칸에 끌어놓기·붙여넣기, 도구 막대 `사진` 버튼(파일 선택, 여러 장, 2026-10-16 하단 바 `이미지` 버튼을 옮김). 커서 자리(줄 중간이면 그 줄 다음)에 `![업로드 중: …]()` 표시 → 올라가면 `![이미지 설명](주소)`로 교체하고, 한 장이며 그동안 본문을 고치지 않았으면 `이미지 설명`을 선택해 바로 타이핑으로 대체 텍스트(alt) 입력(2026-10-13, 제목 칸 등 다른 입력 칸 사용 중이면 포커스 유지). 바꾸지 않은 `이미지 설명`은 화면에서 빈 alt(`utils/imageAlt.ts`), 실패 시 표시 제거 + 하단 바 오류. 올리는 중에는 게시 비활성. 본문 이미지는 `loading="lazy"`, 폭 맞춤
- 편집기 좁은 화면(60rem 미만, 창을 반으로 나눈 경우·휴대폰, 2026-10-15 소유자 요청, `hooks/usePreviewTip`이 미리보기·버튼에 펼칠 props를 돌려줌, 뉴스 스크랩 화면도 같이 씀): 나란히 보기 대신 미리보기를 팁으로. 하단 바 `미리보기` 버튼(좁은 화면만, `aria-pressed`)으로만 열고 닫음(마우스를 올리면 뜨던 방식은 2026-10-16 소유자 결정으로 제외), Esc·팁 누름(본문 칸으로 포커스)으로도 닫힘. 팁은 열 때 보이는 화면 안(하단 고정 바 위)에 위치·높이를 맞추고 본문 칸 스크롤 비율로 같은 위치를 보여 줌. 항상 그려 두고 `data-open`만 바꿔 `--dur-ui` 전환, 닫힌 동안 `inert`. 휴대폰(30rem 이하)은 하단 바 버튼 간격·여백을 줄여 4개가 한 줄
- 주제 선택(`CategoryPicker`): 고른 경로를 따라 줄이 열림 `CATEGORY`(큰 주제 칩 + `[+]`) → `↳ SUB`(`선택 안 함` + 하위 칩 + `[+]`) → `↳ SECTION`(3단계). 줄 위치로 무엇을 만드는지 구분 (2026-10-12 소유자 결정, 별도 `주제 만들기` 칸은 써 보고 제외). `[+]`는 점선 칩, 누르면 칩이 옆으로 펼쳐지며 입력 칸 등장·`+`가 `×`로 회전(Enter 또는 `↵` 만들기, Esc 또는 `×` 닫기, 소유자 만족). 제출은 숨은 `categoryId` 하나(가장 깊이 고른 주제). 글은 하위 주제(2단계 이상)에만
- 주제 화면 `/categories/:slug` (2026-10-13 소유자 결정, 글 목록을 한 번에 보여 주지 않음): 단계가 깊어질수록 바둑판이 잘게 나뉨. 큰 주제 화면은 하위 주제 칸 한 줄 2칸(`CategoryTiles` columns 2) → 하위 주제 화면은 그 아래 주제 칸 한 줄 4칸(columns 4, 좁은 화면 2칸) → 세부 주제(하위 주제 없는 주제)는 글 카드 한 줄 4칸(`PostCards`, 좁은 화면 2칸, 24개씩 더 보기, 처음 8칸은 글자 자리가 약 110px이라 기사 제목이 10줄 넘게 쪼개져 2026-12-29 변경). 아직 쓰지 않은 글(`publishedAt` null)은 제목 아래 `작성 예정`. 모든 판은 러스트 · 진한 러스트 바둑판(CSS nth-child, 칸 수가 바뀌어도 무늬 유지), 칸 사이·바깥은 `--board-gap` 4px로 세이지 배경이 선처럼 보임, 빈자리는 색만 칠한 빈 칸으로 마지막 줄을 채움(글이 없으면 빈 줄 하나), 칸 안 글은 가로세로 가운데. 러스트 위 글자는 흰색 `--color-on-accent`(4.57:1, 2026-12-29 이전 차콜 3.19:1), 칸 이름·글 수·글 제목은 굵게 20px 이상, 글 카드 날짜는 뺌. 전환: 누른 칸 이름 → 다음 화면 제목(주제 id별 이름 `cat-<id>` + class `category-title`, `utils/viewTransition.ts`, 뒤로 가기도 되돌아감), 판 전체는 `category-board` 하나로 서서히 흐려지며 다음 판으로, 새 칸·새 이름은 제목 이동이 60% 지난 뒤 떠오름(`:root:active-view-transition`, `:only-child`). 글 카드를 누르면 주제 칸과 같은 방식: 카드 제목이 글 화면 제목 자리로 이어서 이동(`post-title`), 판은 서서히 흐려지고, 글 화면의 정보 줄·띠·본문은 제목 이동이 60% 지난 뒤 떠오름(그래프·Streak에서 들어올 때도 같음, 2026-10-13)
- Category `/posts` (2026-10-13 소유자 결정, 이전 이름 `전체` 글 목록): 홈 그래프에서 확대하지 않고 `Card`를 누르면 오는 화면. 제목 `Category`, 큰 주제 바둑판 한 줄 2칸. 그래프 → Category 전환(`ConstellationMap` `gatherThenOpenCards`): 하위 주제·글 별이 각자의 큰 주제 별로 모여들고(CSS `translate`로 지도 단위 이동, 선·범례는 흐려짐) 큰 주제 별이 그 자리에서 칸 색 별(HTML 표지, 그래프와 같은 ✦ 모양, `--gather-size` 4rem)로 커짐(사각형 표지는 소유자가 어색하다고 해 별 모양으로) → `--dur-travel`의 80% 시점에 화면 전환, 별 표지(`tile-<id>`, class `gather-tile`)는 더 커지지 않고 그 크기 그대로 Category 칸 가운데로 날아가며 칸이 그 주위로 펼쳐짐(2026-10-13 소유자 결정: 합쳐질 때 커지면 번지고 과함. `::view-transition-old(*.gather-tile)`을 `--gather-size` 고정 크기로 `inset: 0; margin: auto` 가운데 배치), 동시에 Card 글자(`view-title`)가 Category 제목 자리로 이동하며 글자가 바뀜(뒤로 가기는 Category → Card). 움직임 줄이기·새 탭은 바로 이동. `PostList`·`PagedPostList`(옛 목록)는 삭제
- 홈 그래프가 떠 있을 때 머리글 주제 메뉴를 누르면 그래프가 받아 처리(`registerHomeCategoryHandler`, 2026-10-13): Card와 같은 순서로 그 주제의 글·세부 주제 별이 각자의 하위 주제 별(◎)로 모여들고 나머지 별·선·큰 주제 별은 흐려지며, ◎ 자리에 칸 색 ◎ 표지가 `--gather-size`까지 커진 뒤(초점) 화면 전환에서 그 크기 그대로 각자의 칸 가운데로 날아가고 칸이 그 주위로 펼쳐짐(✦와 같은 규칙). 다른 화면에서는 아래 방식
- 홈이 아닌 화면에서 머리글 주제 메뉴를 누르면 메뉴 글자만 제목 자리로 이동하고 칸은 그 뒤 떠오름. 별·◎ 전환은 화면에 별이 실제로 있을 때(홈 그래프)만 (2026-10-13 소유자 결정: 별이 없는 화면에서 ◎를 새로 띄우는 방식은 써 보고 제외)
- 큰 주제는 하위 주제가 없어도 기본 화면이 한 줄 2칸 빈 바둑판 (큰 주제에는 글을 쓰지 않으므로, 2026-10-13). 하위 주제 아래 단계에서 하위 주제가 없으면 글 카드 판
- 머리글 메뉴(큰 주제, Streak)를 누르면 메뉴 글자가 다음 화면 제목 자리로 이어서 이동 (2026-10-13, 주제는 `cat-<id>`, Streak은 `streak-title`). 머리글은 화면이 바뀌어도 남는 요소라 클릭 순간에만 이름을 붙이고(`nameForTransition`, 같은 이름이 이미 있으면 그쪽에 양보: Category 화면의 같은 주제 칸) 새 화면이 그려지는 순간 지움(`blog-layout`의 `useLayoutEffect` → `clearPendingNames`, 새 화면 캡처 전이라 제목과 이름이 겹치지 않음)
- 화면 전환 원칙 (2026-10-13 전체 진입 지점 점검): 모든 이동은 `viewTransition`(Link·NavLink·Form·navigate). 같은 대상이 두 화면에 있으면 공유 요소로 이어서 이동(주제 이름 `cat-<id>`, 글 제목 `post-title`, Card↔Category `view-title`, 칸 `tile-<id>`), 없으면 화면이 흐려지며 떠오름. 별 전환은 화면에 별이 있을 때만. 글 화면 CATEGORY 링크도 메뉴처럼 주제 제목으로, 글 수정 들어가기·나가기·저장은 글 제목 ↔ 편집기 제목 칸(편집기 제목 칸도 `post-title`), 글 화면에서 돌아올 때(뒤로 가기, 주제 링크, Card) 그 글의 카드가 제목을 이어받음(`PostCards`가 새 화면을 그리는 순간 문서에 남아 있는 `h1.post-title[data-post-id]`로 판단, React Router의 `useViewTransitionState`는 뒤로 가기 출발지에서 false). 짝 없는 화면 제목(h1)은 기다리지 않고 바로 떠오름(class `page-heading`). 전환으로 들어온 요소의 등장 효과는 들어온 순간 한 번만 정함(`useEnteredInTransition` → `is-vt`·`is-vt-enter` 클래스). `:root:active-view-transition`으로 효과를 끄거나 늦추면 전환이 끝나는 순간 효과가 다시 재생돼 카드가 두 번 뜨는 것처럼 보임(2026-10-13 소유자 지적)
- 점검 방법: scratchpad Playwright 스크립트로 33개 경로(머리글·로고·Graph/Card·칸·카드·뒤로 가기·글 화면 링크·Streak 팁·편집기·404)를 데스크톱·휴대폰 폭에서 눌러 `document.startViewTransition` 호출 수와 콘솔 경고(전환 이름 중복 등)를 세고 중간 장면 캡처. 전환 없는 곳은 그래프 안 확대(지도 자체 움직임)와 주소 직접 입력뿐
- 머리글은 화면 전환 때 제자리(`view-transition-name: site-header`): 새 화면이 떠오를 때 머리글까지 움직여 겹쳐 보이던 문제
- 주제 메뉴: 머리글에는 큰 주제만, 펼침 메뉴 없음 (2026-10-12 소유자 결정, 펼침은 써 보고 제외). 메뉴를 가리키면(마우스·키보드 포커스) 홈 별자리 지도에서 그 주제 별자리에 불이 들어옴 (`hooks/mapHighlight.ts` Context, `blog-layout`이 제공, `ConstellationMap`이 읽음, 지도 위를 직접 가리킬 때가 우선). 아래 단계 주제 화면이면 큰 주제 메뉴도 활성(`is-active`). 하위 주제로는 주제 화면의 하위 주제 칸(바둑판)과 지도 별로 이동. 주제 화면 라벨 자리는 상위 경로(`Cloud Engineer / AWS-SAA`)
- 로고 옆 칸(`site-brand-link`): `Streak`(모두), `글쓰기`(소유자 로그인 시만). 주제 메뉴와 섞지 않음
- 글 본문 폭: 칸 폭을 다 씀(2026-10-16 소유자 요청, 이전 `--content-width` 45rem 제한으로 넓은 화면 오른쪽이 비었음). 한 줄이 너무 길어(약 68자) 2026-12-29 오른쪽에 목차(`PostToc`, 64rem 이상, 제목 h1~h3이 3개 이상인 글)를 두어 본문 한 줄을 약 50자로. 좁은 화면은 본문 위에 접은 `<details>`. 제목 id와 사진 원본 링크는 `utils/postStructure.ts`(rehype), 목차는 그려진 본문에서 제목을 읽음(`utils/toc.ts`)
- 글 본문의 블로그 안 링크(`https://zoolog.site/posts/…`)는 `MarkdownContent`가 라우터 `Link`로 바꿔 전체 새로고침 없이 이동. 사진은 누르면 원본(새 탭), 글 맨 위 사진만 `loading="eager"`
- 그래프에서 이름을 숨길 때는 `animation: none`도 함께: 등장 효과(`label-in … both`)가 끝난 뒤에도 투명도 1을 붙잡아 `opacity: 0`만으로는 숨겨지지 않음 (2026-12-29, 휴대폰에서 이름이 겹치던 원인)
- 머리글 배치(2026-10-15 소유자 요청, 반으로 나눈 창에서 메뉴가 줄을 넘기며 왼쪽이 비고 격자선이 어긋나던 문제): `hooks/useHeaderLayout`이 한 줄 배치로 놓아 보고 메뉴가 다음 줄로 넘어가면 `.site-header.is-stacked`(로고 줄 + 메뉴 줄 두 줄, 메뉴 칸이 줄을 나눠 채움). 화면 폭 고정값 대신 실제로 넘치는지를 재서 주제 수·로그인 여부가 바뀌어도 맞음(resize·글꼴 로드 때 다시 잼). 메뉴 줄에도 안 들어가면(휴대폰) 줄을 넘기지 않고 가로로 밀어서 봄(스크롤 막대 숨김, 가려진 쪽 끝 흐림 `can-scroll-left/right`), 지금 주제 칸이 보이도록 메뉴만 가로 이동
- Streak `/streak` (2026-10-13 소유자 결정, 일정 보드 대체, 예전 `/schedules`는 `/streak`로 이동): 머리 칸 `Streak` + 오른쪽 달 이동 `← 2026.10 →`(가장 오래된 글의 달 ~ 이번 달, 모든 달력에 함께 적용) → 큰 주제마다 카드(`StreakCard`, 주제를 만들면 저절로 생김): 주제 이름 + 한 달 달력(월요일 시작 7열, 한국 날짜 기준 `utils/streak.ts`) + 색 범례(하위 주제만). 글 쓴 날만 색 칸, 나머지 날은 숫자만(칸·음영 없음, 오늘은 굵게, 앞날은 옅게). 색은 그날 쓴 하위 주제(2단계) 수만큼 항상 N등분 세로 줄무늬, 3단계 주제 글은 위 하위 주제 색, 하위 주제가 있는 큰 주제에 바로 쓴 글은 차콜(범례에 큰 주제 이름을 다시 쓰지 않음, 소유자 결정). 색 `styles/base.css` `--streak-1~5`(진한 러스트 · 청록 · 남색 · 올리브 · 자주, 세이지 대비 4.2:1 이상, `utils/streak.ts`가 `var()`로 씀). 연속 일수·이번 달 글 수는 써 보고 제외. 칠한 칸을 가리키면(마우스·키보드 포커스·탭) 그날 글 팁(2026-10-13 소유자 피드백으로 여러 번 조정): 칸 **위**에 뜨고 아래 화살표가 칸을 가리킴(아래에 뜨면 다음 줄 날짜를 가림), 열림·닫힘 모두 서서히(투명도 + 화살표 쪽에서 커짐 + 살짝 떠오름, 항상 그려 두고 `data-open`만 바꿈, 첫 등장은 `@starting-style`), 다른 칸으로 옮기면 같은 팁이 미끄러져 이동, 글은 모두 보여 줌(펼치기 버튼 없음), 아주 많을 때만 안에서 스크롤하되 기본 스크롤 막대는 숨기고 위아래 끝을 흐리게(mask), 팁으로 마우스를 옮길 수 있게 0.2초 늦게 닫힘, 바깥 누름·Esc로 닫힘. 써 보고 제외: 칸 아래 팝오버 + `+N` 펼치기, 달력 아래 고정 목록(Apple 캘린더 월 보기 방식, 소유자: 팁 방식이 좋음). 제목을 누르면 글 목록·그래프와 같은 `post-title` 공유 요소 전환으로 글 화면 제목 자리로 이동. 방문자도 봄(글이 공개라서), 소유자 전용 요소 없음. 써 보고 제외: 반복 일정 등록·완료 체크·습관 카드·달성 링·날짜 머리 칸·주간 줄(2026-10-13 삭제), 가리키면 뜨던 세로로 긴 스크롤 팁
- CSS: `src/index.css`는 `styles/*.css`(구역별: base 토큰·기본, common, preloader, layout, page-header, post, markdown, post-actions, editor, constellation, view-transitions, category, view-switch, streak)를 순서대로 `@import`만 함 (2026-12-07 2,650줄 한 파일에서 분리, 빌드 결과 CSS 동일). 순서가 우선순위라 바꾸지 않음, 라우트별 지연 로딩 금지(프리로더가 첫 화면 테두리를 잼)
- 페이지 제목은 React 19 `<title>` 요소를 라우트 컴포넌트에 직접 렌더링 (`meta` export 대신, React Router 문서 권장)
- 글 본문은 마크다운 원문 저장, 화면에서는 `MarkdownContent`(react-markdown)로 렌더링. 원문 HTML은 글자로 이스케이프되는 기본값 유지, HTML 허용(`rehype-raw`)이 필요하면 `rehype-sanitize` 함께 적용
- 화면 확인은 사용자가 맥 브라우저(http://localhost:5173)에서 진행. UI 변경 후에는 확인할 항목을 정리해 요청
- Claude 자체 화면 확인: scratchpad에 Playwright 설치 후 headless Chromium 실행. arm64(맥)는 재정의 없이 `npx playwright install chromium`으로 arm64 바이너리를 받고, 시스템 라이브러리는 `sudo env PATH="$PATH" npx playwright install-deps chromium`(apt, 2026-12-01 확인). x64 시절의 `PLAYWRIGHT_HOST_PLATFORM_OVERRIDE=ubuntu24.04-x64`는 불필요, 소유자 화면은 `/api/auth/me`를 route로 가짜 응답. 컨테이너 재빌드 시 사라짐
- 리팩토링 검증: `tools/visual-check`(2026-12-07, 빌드 결과물 + 가짜 API로 화면 46장·흐름 8개를 기준과 픽셀 비교, `bash run.sh base` → 수정 → `bash run.sh <이름>`). 화면·동작을 바꾸지 않는 변경은 이 비교가 IDENTICAL이어야 커밋. 화면을 바꾸는 변경은 `look.mjs`(운영과 비슷한 붐비는 데이터, 움직임 켬, 1440·820·390px, 속도 측정)로 전후를 나란히 봄: main이 아닌 브랜치에 push하면 GitHub Actions `visual-check`가 main과 브랜치를 함께 찍어 아티팩트로 남김(배포하지 않음)
- 프리로더(`components/Preloader.tsx`): 홈 화면(`/` 그래프, `/posts` Category 칸)을 불러올 때마다 재생 (2026-10-12 소유자 결정). `root.tsx` `<head>`의 인라인 스크립트(`INTRO_SCRIPT`)가 `<html data-intro="play|skip">`을 정함. 다른 주소로 바로 들어오거나 움직임 줄이기 설정이면 skip
- `RollText`는 `overflow: hidden`이라 글자 칸에 위아래 여유(`padding-block: 0.2em` + 같은 만큼 음수 margin)를 둠: 줄 높이 1인 큰 제목에서 g·y 아래 획이 잘리던 문제
- 프리로더 단계: wait(차콜 로고, 화면 데이터·글꼴 준비 대기, JS 전에는 `HydrateFallback`의 `PreloaderStage`) → fill(Z 채움 1.3초) → move(로고 이동 FLIP + 선 그리기) → fade. 채움은 준비가 끝난 뒤 시작해야 느린 환경에서도 보임
- 프리로더 격자선은 좌표를 적지 않고 `.site-shell` 안 요소의 테두리(2px 이하)를 재서 그림 (`utils/gridLines.ts`). 레이아웃을 바꿔도 프리로더 수정 불필요
- `:root { scrollbar-gutter: stable }`: 프리로더가 스크롤을 잠갔다 풀 때 화면이 옆으로 밀리지 않도록 유지

## 디자인

색상 토큰 (`src/styles/base.css`의 `:root`, 역할 이름 유지)

| 변수 | 값 | 용도 | 대비 |
|---|---|---|---|
| `--color-bg` | #becbb3 세이지 | 배경 | 기준 |
| `--color-text` | #252a27 차콜 | 본문, 포커스 테두리 | 세이지 대비 8.60:1 |
| `--color-accent` | #bd573d 러스트 | 장식(막대, 망점) | 흰 글자 4.57:1, 세이지 대비 2.70:1 |
| `--color-accent-strong` | #853d2b 진한 러스트 | 격자선, 링크 밑줄, 로고 `Z`, 활성 메뉴 칸·보기 전환 선택 칸(세이지 글자) | 세이지 대비 4.59:1 |
| `--color-on-accent` | #ffffff | 러스트 위 글자 | 4.57:1 |
| `--color-surface` | #b2bea8 (세이지 + 차콜 8%) | 코드 배경 | 차콜 글자 7.52:1, 진한 러스트 글자 4.01:1이라 사용 금지 |
| `--color-line` | #889382 (세이지 + 차콜 35%) | 구분선, 표 테두리 (장식 전용) | 세이지 대비 1.89:1 |
| `--color-text-muted` | #4b524a (세이지 + 차콜 75%) | 선택되지 않은 항목 글자 (보기 전환 등) | 세이지 대비 4.75:1 (4.5:1을 넘는 가장 옅은 값) |

- 러스트(#bd573d)는 세이지 위 글자나 유일한 상태 표시(링크 밑줄, 선택 메뉴)에 사용 금지 (WCAG 1.4.3, 1.4.11)
- 큰 글자(24px 이상, 굵게 18.66px 이상)만 러스트 비주얼 위에 겹치기 허용 (차콜/러스트 3.19:1). 칸·카드처럼 읽는 글자는 흰색(4.57:1)
- 글꼴: Pretendard 한 가족. 제목 900, 본문 400. `word-break: keep-all`, `overflow-wrap: break-word`
- 레퍼런스 느낌: 포스터형. 화면을 채우는 아주 굵은 차콜 제목(글자 자체가 그래픽), 러스트 단색(듀오톤, 망점 질감) 비주얼, 얇은 러스트 막대, 그림자·그라데이션 없는 평면 색면, 넓은 세이지 여백, 제목이 이미지 위에 겹침
- 강한 표현은 프리로더와 큰 제목에 집중, 글 목록·본문은 차분하고 읽기 우선
- 레퍼런스 포스터 이미지와 구성은 복제 금지, 비주얼은 직접 제작
- 움직임 시간 토큰 (2026-10-13 통일, `styles/base.css` `:root`): `--dur-quick` 0.2초(가리킴 반응: 색·밑줄·살짝 커짐), `--dur-fade` 0.3초(투명도만), `--dur-ui` 0.45초 + `--ease-out-soft`(작은 요소 등장·펼침·팝오버·글자 올림), `--dur-travel` 0.8초 + `--ease-travel`(다른 자리로 이동: 프리로더 로고, 제목 공유 요소 전환), `--dur-move` 1초 + `--ease-in-out-soft`(크기·위치가 크게 바뀜: 그래프 확대, 막대 폭). 새 움직임은 이 다섯 가지 중에서 고름, 숫자를 직접 쓰지 않음. JS 상수(`ZOOM_MS`, 프리로더 `MOVE_MS`·`FADE_MS`)도 토큰 값과 같게. 예외는 첫 등장 연출(프리로더 Z 채움 1.3초·선 0.6초, 그래프 별·선 순차 등장)
- 움직임: 작은 등장·펼침은 `--ease-out-soft`(iOS 시트 계열 `cubic-bezier(0.32, 0.72, 0, 1)`) 0.4~0.5초, 크기·위치가 크게 바뀌는 움직임(그래프 확대, 막대 폭)은 `--ease-in-out-soft`(`cubic-bezier(0.65, 0, 0.25, 1)`, 프리로더 계열) `--dur-move` 1초 — 빠르게 튀어나가는 ease-out은 "뚝딱" 느낌이라 소유자가 거절(2026-10-12), 처음 나타나는 요소는 `@starting-style`, 접힘까지 부드럽게 하려면 `display ... allow-discrete`. 모두 `prefers-reduced-motion`이면 전환 없음
- 접근성: `:focus-visible` 차콜 2px 테두리 유지 (예외: 편집기의 테두리 없는 입력 칸은 외곽선 없음, 소유자 결정 2026-10-12), 프리로더와 글자 올림 효과는 `prefers-reduced-motion`이면 생략
- 화면 문구: 소개 문장, 태그라인 같은 꾸밈 문구는 임의로 넣지 않음. 문구는 소유자가 결정
- 레이아웃 참고: https://mijobello.com (격자선, 칸 구성, 작은 대문자 라벨). 화면 가운데 기둥(`site-shell`)을 진한 러스트 1px 격자선으로 나눔: 머리글(로고 칸 | 메뉴 칸), 페이지 머리 칸, 주제 칸·글 카드 바둑판, 글 정보 칸
- 글자는 모두 차콜 (로고, 제목, 라벨 포함). 진한 러스트 글자는 써 보고 제외 (2026-10-12 소유자 결정)
- 페이지 제목은 메뉴 이름 그대로
- 글 제목에 순서 번호(`01` 등)를 넣지 않음 (2026-10-12 소유자 결정). 그래프로 돌아가는 길: 글 상세 제목 위(러스트 막대 위) 보기 전환 `Graph | Card`(글 화면은 어느 쪽도 선택되지 않음), 목록 화면(`/posts`, 주제 화면) 머리 오른쪽 보기 전환 `Graph | Card` → `/?focus=slug`. 보기 전환은 선택된 쪽 진한 러스트 칸 + 세이지 글자, 나머지 `--color-text-muted`
- AWS-SAA 목차 글 27개는 본문 `작성 예정` 상태로 세부 주제별 생성됨 (내용 작성은 소유자)
- 홈(`/`): 머리글 아래 화면 전체가 별자리 지도 (2026-10-12 소유자 결정, 머리글에 `전체` 메뉴 없음). 글은 보기 전환의 `Card`로: 전체는 `/posts`(큰 주제 칸), 주제는 주제 화면
- 그래프(홈 별자리 지도, 보기 전환 문구는 `Graph | Card`(2026-10-13), 화면 용어는 "그래프" — Obsidian 그래프 뷰에서 가져온 일반적인 이름, 2026-10-12. 코드 이름은 `ConstellationMap`, 배치 `utils/constellation.ts`, Obsidian 그래프 뷰에서 착안): 모든 단계가 같은 규칙(재귀). 자기 글은 둘레에 황금각 나선(phyllotaxis, 수백 개도 겹치지 않음)으로 흩어지되 나선 시작을 바깥으로 옮겨 가운데를 비움(부모 별에 붙어 뭉쳐 보이지 않도록). 부모에서 들어오는 선 방향 좌우 약 25°(`PARENT_LINE_GAP` 50°)는 비우고 나머지 호에 나선을 균등하게 다시 펼쳐 별이 선 위에 얹히지 않게 함(소유자 요청 2026-10-12). 직선으로 뻗는 가지 배치는 써 보고 제외(소유자: "주위로 생기는 게 더 좋음", 2026-10-12). 하위 주제는 바깥 고리(큰 주제는 둘레 전체, 그 아래는 부모 쪽 약 70°를 비운 호)이고, 고리 반지름은 이웃의 옆 폭(halfWidth) 기준(글만 있는 주제는 반지름의 70% `LEAF_WIDTH`: 고리를 줄여 부모 별과 글을 잇는 선이 상대적으로 길어 보이게, 소유자 요청 2026-10-12). 지도는 화면에 맞춰 축소되므로 선 길이는 절대값(`POST_SPACING`)이 아니라 고리 대비 비율로 조정. 주제 id로 고정된 작은 흔들림(각도 ±8%, 거리 +25%). 그 배치를 출발점으로 별자리마다 힘 기반 정리(`relax`, Obsidian과 같은 force-directed: 선은 스프링, 같은 별자리 별끼리 밀어냄, 큰 주제 별 쪽으로 약한 끌림, 320회 식힘). 축소 비율을 재서 이름표 자리만큼 한 번 더 배치(두 번 계산), 범위는 이름표 끝까지, 겹치는 작은 주제 이름은 숨기고 가리키면 표시. 좁은 화면(640px 미만, CSS도 `39.99rem`으로 그래프 배치 기준과 맞춤)은 아래 6.25rem을 범례(버튼 위, 좁으면 두 줄)·보기 전환 자리로 비움(svg는 `height: calc(100% - 6.25rem)`: 이전에는 `height: 100%` 때문에 `bottom` 여백이 무시돼 별이 범례·버튼 밑에 깔렸음, 2026-10-16 발견). 그리는 순서는 글 별 먼저·주제 별(이름표) 나중이라 주제 이름이 점·선 위에 옴. 주제 이름 아래 자리가 이미 놓인 이름과 겹치면 별 위쪽에(`labelAboveY`), 그래도 겹치면 작은 주제는 숨김. 글 제목 이름표는 네 자리 모두 겹치면 붙이지 않음(2026-10-16 소유자 지적: 휴대폰에서 글자 겹침). 선은 각 글을 먼저 놓인 가장 가까운 별과 이어 가지 모양. 단계마다 모양이 다름(2026-10-12 소유자 결정, 성도의 등급 기호 방식): 큰 주제 ✦ 4갈래 별, 하위 주제 ◎ 고리 두른 별, 세부 주제 ◆ 마름모, 글 • 점. 왼쪽 아래 범례(`Category · Sub · Section · Post`). 별색은 러스트(#bd573d) 하나. 지도 svg는 무대 칸에 `position: absolute`로 고정(자기 비율로 높이를 키워 화면보다 길어지던 문제). 가리키면 그 묶음(위·아래 단계)만 밝아짐. 좁은 화면(<640px)은 세로 배치, 많이 축소되면 작은 주제 이름은 가리킬 때만. 별·글자는 화면 px 고정(ResizeObserver로 배율 측정). 주제 별을 누르면 목록 화면으로 이동하지 않고 지도 안에서 그 별자리로 확대(2026-10-12 소유자 결정): 보이는 범위(viewBox)를 rAF로 1초(`--dur-move`, `ZOOM_MS`) ease-in-out 보간(`useAnimatedBox`, 프리로더와 같은 속도감)해 별·글자 크기는 유지, 확대 대상 밖은 흐리게(`is-faint`). 상태는 주소 `/?focus=slug`(뒤로 가기로 한 단계씩 축소, 공유 가능, `shouldRevalidate`+`utils/focusParam.ts`로 이때 데이터 재요청 없음). 왼쪽 위 막대 `[esc] | 경로(누르면 그 단계로)`(`전체`는 소유자 결정으로 뺌, 전체로는 Esc 반복·빈 곳 클릭·로고)(키 모양 버튼이 한 단계 위로, 터치 기기는 ←): 항상 렌더링하고 `is-visible`로 나타남·사라짐 전환, 폭은 내용 폭을 재서 CSS 전환(갑자기 생기던 문제). Esc·빈 곳 클릭도 한 단계 축소. 다른 화면에서 `?focus=`로 들어오면 전체 지도에서 시작해 확대되며 들어옴. 깊은 단계 최소 확대 범위는 지도 단위 300×220 고정. 오른쪽 위 보기 전환 `Graph | Card`(`ViewSwitch`): 확대한 주제가 있으면 그 주제 목록, 없으면 `/posts`. 큰 주제 별자리 자리(2026-10-19 소유자 결정, 하나의 행성계처럼): 2×2 사분면, 주제 id 순으로 왼쪽 위 Cloud Engineer · 오른쪽 위 SW Engineer · 왼쪽 아래 OPIc · 오른쪽 아래 Tech Clipping (`gridPositions`, 열 폭·행 높이는 가장 큰 별자리 기준, 홀수 개면 마지막은 두 열 가운데, 지도 폭 480px 미만(휴대폰)만 1열: 노트북 반 창도 2×2). 힘 기반 정리(`relax`)는 별자리마다 따로 해 별자리끼리 밀어내지 않음(이전: 서로 밀어내 자리가 정해져 위치를 읽기 어렵고 좁은 화면에서 겹침). 써 보고 제외: 왼쪽 위 큰 주제 탭 2×2(머리글 메뉴와 같은 목록을 두 번 보여 줌, 소유자 판단). 지도 크기는 무대가 아니라 svg를 잼(좁은 화면은 svg가 범례 자리만큼 짧아 무대를 재면 배율이 어긋났음). 가장 깊은 단계(또는 하위 주제 없는 주제)까지 확대하면 글 별 옆에 제목(`utils/labelPlacement.ts`: 오른쪽·왼쪽·위·아래 중 겹치지 않는 첫 자리, 부모 별에서 먼 쪽 우선, 캔버스로 글자 폭 측정, 주제 이름표 자리도 피함), 그 위 단계는 가리킬 때 큰 제목. Ctrl/Cmd 클릭은 주제 목록 화면 새 탭. 키보드는 주제 별만 Tab 이동(Enter 확대), 글은 주제 화면 목록으로 접근 글 별에 마우스를 올리면 별이 커지고 주제 + 큰 제목(`.hover-title`, 이전의 작은 카드 대체)이 별 쪽 끝을 기준으로 작게 시작해 커지며 나타남(방향은 작은 제목이 있던 쪽, 없으면 오른쪽이고 실제 제목 폭이 화면을 넘을 때만 왼쪽), 클릭하면 대기 없이 View Transition 공유 요소 전환으로 그 큰 제목이 글 화면 제목(h1) 자리로 이동(클릭 후 잠깐 확대됐다 이동하던 방식은 소유자 판단으로 제외)(같은 `view-transition-name: post-title`, 프리로더 로고 이동과 같은 0.8초 `cubic-bezier(0.7, 0, 0.2, 1)`, 2026-10-12 소유자 요청). Ctrl/Cmd 클릭은 새 탭, 움직임 줄이기는 즉시 이동. 주제 별(✦ ◎ ◆)도 마우스를 올리거나 키보드 포커스하면 같은 20px 큰 이름이 작은 이름 자리(별 아래)에서 커지며 나타나고 위에 상위 주제 이름(큰 주제는 없음), 누르면 그대로 지도 안 확대라 공유 요소 전환 이름 없음(`.hover-title.is-topic`, 2026-10-13 소유자 요청)
- 많을 때 대비 (2026-10-12): 세부 주제의 글 카드는 24개씩 `더 보기`(`PostCards`, 클라이언트 분할. 글이 수천 개가 되면 백엔드 페이지네이션 검토)
- 써 보고 제외 (홈): 잡지형 커버(최신 글 대형 제목 + 그림), Bauhaus 기하 도형 생성 그림, 망점 책 그림, 글 상세 망점 띠(`Halftone`), `Archive` 섹션, 지도 아래 주제 섹션·칸
- 파비콘 `public/favicon.svg`: 세이지 바탕에 `Zoo`(Z 진한 러스트, oo 차콜, 2026-10-14 소유자 결정)
- 로고는 `Zoolog` (첫 글자 `Z`만 진한 러스트로 현재 메뉴 칸과 같은 색, 링크에 `aria-label="Zoolog"`로 한 단어로 읽힘)
- 러스트 사용처: 짧은 막대(글 제목 위, 본문 소제목 앞, 인용, 코드 블록 왼쪽), 글 상세 정보 칸 아래 단색 막대(`post-band`, 0.5rem), 별자리 지도의 별·선
- 활성 메뉴는 진한 러스트 칸 + 세이지 글자 (4.59:1). 버튼은 얇은 진한 러스트 테두리, 마우스를 올리면 채움
- 글 목록에서 제목을 누르면 그 제목이 글 화면 제목 자리로 이어서 이동 (지금은 글 카드 `PostCards`의 `CardLink`: `useViewTransitionState`로 목적지 링크에만 `view-transition-name: post-title`, 그래프 글 별과 같은 공유 요소 전환, 2026-10-12)
- 목록 제목, 주제 메뉴에 마우스를 올리면 글자가 위로 빠지고 아래에서 같은 글자가 올라옴 (`RollText`, 감싸는 요소에 `roll-trigger` 클래스, `--dur-ui` + `--ease-in-out-soft`). 메뉴는 동시에 진한 러스트 칸 + 세이지 글자로 바뀜. 움직임 줄이기 설정이면 글자 올림 없이 목록은 밑줄
- 써 보고 제외한 것 (소유자 판단): 망점 글자를 겹친 포스터형 페이지 머리, 로고 옆 러스트 커서 막대, 바닥글(러스트 면, mijobello식 포함)

## 포트폴리오 기록 (2026-10-13 소유자 요청)

- 소유자는 SW Engineer · Cloud Engineer 취업 준비 중. 이 프로젝트를 GitHub 프로필 · 포트폴리오 블로그(kimzoo5676-del.github.io) · 자소서에 쓸 예정
- 기능 조각이 끝날 때마다 함께 갱신: `docs/portfolio/decisions.md`(상황 → 선택지 → 결정과 이유 → 결과), `docs/portfolio/troubleshooting.md`(증상 → 원인 → 해결 → 배운 점), 필요하면 `docs/portfolio/resume-notes.md`, `README.md`
- 수치는 측정한 것만 측정 방법과 함께. 저장소가 공개라 비밀값 · 서버 IP · 개인 정보 금지
- 서버 관리 명령 정리: `docs/kubectl-cheatsheet.md`
- README 구조 그림은 Mermaid(`flowchart`, `sequenceDiagram`, `erDiagram`)로 (2026-10-14 소유자 요청, ASCII 그림 대체). 라벨에 `https://` 주소를 넣으면 링크로 해석돼 깨지고, `stateDiagram` 라벨의 `:`는 구분자라 쓰면 안 됨. 새 그림은 scratchpad Playwright + mermaid 11로 렌더링해 오류 확인
- 학습 노트 `docs/learn/` (2026-10-14 소유자 요청): 소유자가 실제로 한 질문 하나당 글 하나. 순서는 질문 인용 → 답부터 → 그림·표로 이유 → 이 저장소에서 직접 확인하는 명령 → 출처(공식 문서) → 관련 글. 문체는 설명형 합니다체(명사형 종결 규칙의 예외, 소유자가 고른 예시 형식). 확인 명령·인용·수치는 실제로 돌려 보거나 원문에서 확인한 것만

## Git

- Conventional Commits, 한국어 메시지: `feat`, `fix`, `chore`, `test`, `docs`, `refactor`
- `style`은 코드 서식 정리 전용 (CSS 디자인 변경은 `feat`)
- 이유가 필요한 변경은 본문에 기록: `git commit -m "제목" -m "이유"`
- 기능 조각 하나가 테스트·lint 통과 후 커밋. `package-lock.json`, `devcontainer-lock.json` 커밋 대상. push는 요청 시에만

## 다음 작업 (순서)

1. (완료) 프론트: React Router로 주제별 글 목록, 글 상세 화면 + 마크다운 렌더링
2. (완료) Google 로그인, 글 작성·수정·삭제(소유자 전용), 편집기에서 주제 추가
3. (완료) 이미지 업로드 (SeaweedFS S3, `post_image.object_key`). 연결 없는 이미지 정리, 대체 텍스트(alt) 입력 안내 완료(2026-10-13)
4. (완료) Streak 화면 (2026-10-13, 일정 보드 대체). 일정 백엔드는 2026-10-14 삭제
5. (완료) 첫 진입 프리로더
6. 2차 기능: 알림 메일 07:00·18:00 완료(2026-10-13, 운영 반영 2026-10-14, 영어는 2026-12-29 11:30으로 변경). 06:00 아침 기사 메일 완료(2026-10-13, 운영 반영 2026-10-14, `ANTHROPIC_API_KEY` 없이 규칙 선정). 뉴스 스크랩(메일 링크 → 코멘트 → 글) 완료(2026-10-14).
7. (완료) 배포 (2026-10-13): https://zoolog.site 운영 중. Lightsail + k3s + Argo CD + Caddy ("운영" 절). React 빌드는 Caddy가 제공하고 `/api`·`/oauth2`·`/login/oauth2`만 Spring으로. 저장소 https://github.com/kimzoo5676-del/Zoolog (공개), 이미지 `ghcr.io/kimzoo5676-del/*` (공개)

## 보류 · 나중에 할 일 (2026-10-14 정리)

- 백엔드 무중단 배포: 보류(소유자 결정). 이유와 판단 기준 `docs/learn/01-zero-downtime.md`
- 백엔드를 2개 이상으로 늘리기 전 필수 순서: 세션을 DB로(Spring Session JDBC) → 예약 작업 분산 잠금(ShedLock) → CPU requests. `docs/learn/05-scale-out-prerequisites.md`
- 백업을 서버 밖 유료 저장소로 복사: 하지 않음(2026-10-14 소유자 결정, 비용). 서버 손실 시 최대 하루치 손실을 감수, 무료 대안은 노트북으로 `scp`. 자동 스냅샷은 인스턴스 삭제 시 함께 삭제되므로 서버를 지우거나 다시 만들기 전 수동 스냅샷 먼저. `docs/learn/06-backup-where.md`
- 소유자 몫: AWS-SAA `작성 예정` 글 27개 본문, 404 화면 문구("글 목록으로 돌아가기"가 그래프 홈으로 감)
- GitHub 프로필(kimzoo5676-del/kimzoo5676-del)에 Zoolog 카드 반영(2026-10-14, 모디 다음 자리). 문구는 `docs/portfolio/resume-notes.md`와 같게 유지

## 열린 이슈

- 없음 (2026-10-14 배경 흰색 건은 소유자 결정으로 목록에서 삭제)
