# 포트폴리오 프론트엔드

React + TypeScript + Vite. Google Identity Services의 ID 토큰을 Spring Boot 백엔드에 보내고, 백엔드가 발급한 JWT로 API를 인증합니다.

## 로컬 실행

Node.js 22 권장. 백엔드는 Java 21이 필요합니다.

```sh
cp .env.example .env
npm ci
npm run dev
```

`.env`의 `VITE_GOOGLE_CLIENT_ID`를 채우고 백엔드를 `http://localhost:8080`에서 실행하세요. 프론트는 `http://localhost:5173`으로 고정했습니다. 환경변수를 수정하면 개발 서버를 다시 실행합니다.

## Google Console

1. [Google Cloud Console](https://console.cloud.google.com/)에서 프로젝트를 선택합니다.
2. **Google Auth Platform**에서 Branding(앱 이름, 지원 이메일), Audience, Data Access를 설정합니다. 기본 로그인 정보(openid, email, profile)만 사용합니다. 테스트 모드라면 로그인할 계정을 테스트 사용자에 등록합니다.
3. Clients에서 **웹 애플리케이션** 유형의 OAuth 클라이언트를 생성합니다.
4. **승인된 JavaScript 원본**에 `http://localhost:5173`과 배포 원본(예: `https://YOUR_USERNAME.github.io`)을 추가합니다. 원본에는 저장소 경로와 끝의 `/`를 넣지 않습니다. 커스텀 도메인은 해당 HTTPS 원본도 추가합니다.
5. 같은 Client ID를 프론트 `VITE_GOOGLE_CLIENT_ID`와 백엔드 `GOOGLE_CLIENT_ID`에 입력합니다.

공식 Google 버튼의 팝업 콜백을 사용하므로 리디렉션 URI와 **Google Client Secret은 필요하지 않습니다**. Client ID는 공개 설정입니다. `JWT_SECRET` 같은 비밀값은 `VITE_` 변수에 넣지 마세요.

공식 참고: [Google 설정 안내](https://developers.google.com/identity/gsi/web/guides/get-google-api-clientid), [ID 토큰 검증](https://developers.google.com/identity/gsi/web/guides/verify-google-id-token).

## GitHub Pages 배포

GitHub Actions → GitHub Pages로 구성했습니다. 원격 push와 실제 배포는 별도로 진행합니다.

1. 저장소 **Settings → Pages → Source**를 **GitHub Actions**로 선택합니다.
2. **Settings → Secrets and variables → Actions → Variables**에 아래 값을 등록합니다.

| 변수 | 값 |
| --- | --- |
| `VITE_GOOGLE_CLIENT_ID` | Google 웹 클라이언트 ID |
| `VITE_API_BASE_URL` | Railway 공개 HTTPS 주소. 예: `https://your-api.up.railway.app` (`/api` 제외) |
| `VITE_BASE_PATH` | 현재 `sungcheol.com`은 `/`. 생략해도 `/`로 빌드합니다. 커스텀 도메인 없이 GitHub 프로젝트 주소만 사용하면 `/Potpolio-Frontend/`로 변경합니다. |

3. 백엔드 `CORS_ALLOWED_ORIGINS`를 프론트 원본(예: `https://YOUR_USERNAME.github.io`)으로 설정합니다.
4. `main`에 push하면 테스트·빌드 후 배포됩니다. 기본 브랜치가 다르면 `.github/workflows/deploy.yml`의 `main` 조건을 바꾸세요.

Vite 환경변수는 **빌드 시점**에 포함되므로 GitHub에서 값을 수정하면 워크플로를 다시 실행해야 합니다. `.env`는 커밋하지 않습니다.

커스텀 도메인에서 화면 전체가 비고 `/Potpolio-Frontend/assets/...` 요청이 404이면 GitHub **Repository Variables**의 `VITE_BASE_PATH`를 `/`로 설정한 뒤 Actions에서 **Re-run all jobs**를 실행하세요. 로컬 `.env`만 변경하면 GitHub 배포에는 반영되지 않습니다. `sungcheol.com`을 사용하려면 Railway의 `CORS_ALLOWED_ORIGINS`와 Google OAuth의 승인된 JavaScript 원본에도 `https://sungcheol.com`을 등록해야 합니다.

## 인증 동작

- 상단 Google 버튼으로 로그인하면 사용자 이름과 로그아웃 버튼을 표시합니다.
- 자체 JWT는 React 메모리에만 저장합니다. localStorage, sessionStorage, 쿠키, URL에 저장하지 않습니다.
- 기본 15분 만료 또는 **새로고침/탭 종료 후에는 다시 로그인**합니다. 자동 로그인 유지와 refresh token은 현재 포함하지 않습니다.
- 로그아웃은 브라우저 메모리의 JWT를 삭제합니다. 서버 측 개별 토큰 폐기는 없으며 발급된 토큰은 만료까지 유효합니다.
- Google `sub`를 사용자 식별자로 사용하며, 백엔드의 `ADMIN_GOOGLE_SUB`와 일치하는 계정만 관리자 권한을 받습니다.
- 쿠키를 보내지 않으므로 GitHub Pages↔Railway 사이의 서드파티 쿠키 설정에 의존하지 않습니다.

인증이 필요한 React 컴포넌트에서 `useAuth()`의 `request`를 사용합니다. JWT 첨부와 401 시 로그인 상태 초기화를 처리합니다.

```tsx
import { useAuth } from "./auth/AuthContext";
import type { AuthUser } from "./auth/api";

// 컴포넌트 내부에서 사용
const { request } = useAuth();
async function loadProfile() {
  const user = await request<AuthUser>("/api/auth/me");
  return user;
}
```

## 검증

```sh
npm test
npm run build
```

테스트: Google 토큰 교환, 자체 JWT 첨부, 브라우저 저장소 미사용, 만료, 서버 401, 재시도, 로그인 응답 전 로그아웃, 연결 오류. 실제 Google 팝업 로그인은 본인 Client ID와 승인된 원본을 설정한 후 확인하세요.

## 포트폴리오 글 관리

기존 홈/캐러셀과 소개·수상경력·대외활동·리더쉽활동·프로젝트·기타활동·Contact 메뉴를 유지합니다. 콘텐츠는 백엔드 `GET /api/posts`에서 가져옵니다. 백엔드 최초 실행 시 이력서 우선 기준의 39개 글이 Supabase DB에 한 번 등록됩니다.

- 방문객은 로그인 없이 목록과 상세 글을 읽습니다.
- `ADMIN_GOOGLE_SUB`에 지정한 Google 계정으로 로그인하면 글 작성/수정/삭제와 사진 보관함이 표시됩니다. 서버에서도 관리자 권한을 검사합니다.
- 글의 ‘진행중’ 체크는 홈 진행중 목록에 반영됩니다. 최근활동은 소개·Contact를 제외하고 정렬 날짜 내림차순으로 표시합니다.
- 동영상·앨범은 비어 있습니다. 글 작성에서 관련 링크나 사진을 추가하세요. 사진 업로드는 JPEG/PNG/WebP, 5MB 이하이며 글당 최대 20장입니다.
- 저장하면 바로 공개됩니다. 글을 삭제해도 사진은 보관함에 남으며, 사용하지 않는 사진은 보관함에서 삭제할 수 있습니다.
- JWT 만료 시 작성 내용은 편집창에 남고 다시 로그인할 수 있습니다. 탭을 닫기 전에는 저장해야 합니다.
- GitHub Pages에서도 동작하도록 해시 주소(`#projects`, `#post/…`)를 사용합니다.

DB 비밀번호 오류(28P01)가 나면 Supabase Database Settings의 DB 비밀번호를 확인하고 백엔드 `.env`의 `DB_PASSWORD`를 수정하세요. 백엔드 설정을 바꾼 뒤에는 재시작해야 합니다.
