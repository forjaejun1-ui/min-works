# MIN WORKS

현장·공사일보 통합 관리 앱(PWA)입니다. 빌드 도구 없이 HTML·CSS·JS 파일을 GitHub Pages로 그대로 배포합니다.

- 본판: https://forjaejun1-ui.github.io/min-works/
- 플러스(공사일보 열람 앱): https://forjaejun1-ui.github.io/min-works-plus/
  플러스 저장소에는 index.html·manifest·sw.js 3개만 있고, 화면 코드(reader.js 등)는 이 저장소 파일을 함께 씁니다.
- 서버(로그인·회사 자료·사진 저장)는 별도 Cloudflare Worker(`min-works-api`)이며 이 저장소에는 없습니다.

## 주요 파일

| 구분 | 파일 |
|---|---|
| 첫 화면 | `index.html`, `company-start.js`(회사 자료 받은 뒤 아래 스크립트를 순서대로 불러옴) |
| 공통 화면 | `app-latest.js/.css`, `ui-foundation.css`, `ui-modern.css`, `ui-linear.css`, `mobile-update.css` |
| 공통 기준값 | `ui-polish.css`(색·글자 크기 토큰, 포커스, 터치 크기), `fonts.css`(Pretendard·아이콘 글꼴) |
| 공사일보 | `report-update.js/.css`, `report-draft-store.js` |
| 현장서류 | `safety-native.js/.css`, `safety-engine.js`, `document-forms.*`, `risk-tool.html`, `tbm-tool.html`, `photo-ledger-pro-v1.html`, `*-print.html` |
| 공정표·협력업체 | `schedule-*.{js,html}`, `vendor-*.{js,html}` |
| 플러스 화면 | `reader.html/.js/.css`, `plus-auth.*`, `plus-opening.js` |
| 오프라인·알림 | `sw.js`, `push-sw.js`, `push-notifications.*` |

## 파일을 고친 뒤 배포하기 전에

1. 고친 파일을 부르는 곳(`index.html`, `reader.html`, 플러스 `index.html`)의 `?v=` 값을 올립니다.
2. `sw.js`의 같은 파일 `?v=` 값과 `CACHE` 이름을 올립니다. 플러스가 쓰는 파일이면 플러스 `sw.js`도 같이 올립니다.
   서비스워커는 `?v=`가 붙은 파일을 저장본부터 쓰기 때문에, 버전을 안 올리면 사용자에게 옛 화면이 남습니다.
3. 검사를 돌립니다.

```bash
node tools/check-versions.mjs ../min-works-plus   # 본판 + 플러스 버전 검사
for f in *.js; do node --check "$f"; done          # 문법 검사
```

GitHub에 올리면 `.github/workflows/check.yml`이 같은 검사를 자동으로 돌립니다.

## 글꼴

- `assets/fonts/Pretendard-KR-subset.woff2`: Pretendard에서 자주 쓰는 한글 2,350자 + 영문·기호만 남긴 파일(약 500KB). 드문 글자는 기기 글꼴로 대체됩니다.
- `assets/fonts/MaterialSymbolsRounded.woff2`: 메뉴 아이콘 글꼴. 외부 서버 없이도 아이콘이 보이도록 직접 담았습니다.
- 자세한 출처·라이선스는 `assets/fonts/README.txt`.

## 처음 배포할 때 확인할 것

1. Cloudflare 인증 서버 최초 관리자 설정
2. Google OAuth 웹 클라이언트 ID 입력
3. 실제 휴대폰에서 위치·팝업·설치·알림 권한 확인
