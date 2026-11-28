# Recipe Space

레시피를 기록하고, 다른 사람의 레시피를 둘러보고 저장하는 모바일 웹 앱.

- 서비스: https://recipe-space-eight.vercel.app
- 스택: Next.js 16 (App Router), TypeScript, Tailwind CSS 4, Supabase (Auth · Postgres · Storage)
- 정책: [docs/policy.md](docs/policy.md)
- DB 스키마: [supabase/migrations](supabase/migrations)

## 운영 환경

| 구분 | 서비스 | 비고 |
|---|---|---|
| 프론트엔드 | Vercel (Hobby) · 프로젝트 `recipe-space` | `main` 에 push 하면 자동 배포 |
| 백엔드 | Supabase (Free) · 프로젝트 `recipe-space-seoul` | 리전 ap-northeast-2 (서울) |
| 로그인 | Google OAuth · Google Cloud 프로젝트 `recipe-space` | 게시 상태 "테스트": 등록한 테스트 사용자만 로그인 가능 |

### 주소 설정

- Supabase > Authentication > URL Configuration
  - Site URL: `https://recipe-space-eight.vercel.app`
  - Redirect URLs: `http://localhost:3000/auth/callback`, `https://recipe-space-eight.vercel.app/auth/callback`
- Google Cloud > OAuth 클라이언트 > 승인된 리디렉션 URI: `https://<supabase-project-ref>.supabase.co/auth/v1/callback`
- Vercel > Settings > Environment Variables: `.env.example` 의 두 값 (Production, Preview)

도메인을 바꾸면 Supabase 의 Site URL 과 Redirect URLs 를 함께 바꿔야 로그인이 된다.

## 로컬 개발

1. 환경 변수를 넣는다. 값은 Supabase > Project Settings > API (또는 상단 Connect) 에 있다.

   ```bash
   cp .env.example .env.local
   ```

2. 개발 서버를 띄운다.

   ```bash
   npm install
   npm run dev
   ```

3. http://localhost:3000 에서 Google 로 로그인한다. 처음 로그인하면 닉네임 설정 화면으로 간다.

## 새 Supabase 프로젝트를 만들 때

1. Supabase 프로젝트를 만든다.
2. `supabase/migrations/` 의 SQL 을 파일 이름 순서대로 SQL Editor 에서 실행한다.
3. Authentication > URL Configuration 에 위 Site URL 과 Redirect URLs 를 넣는다.
4. Google Cloud OAuth 클라이언트의 승인된 리디렉션 URI 에 새 프로젝트의 `/auth/v1/callback` 주소를 추가한다.
5. Authentication > Sign In / Providers > Google 을 켜고 Client ID 와 Client Secret 을 넣는다.
6. `.env.local` 과 Vercel 환경 변수를 새 프로젝트 값으로 바꾸고 다시 배포한다.

## 구조

```
src/
  app/
    page.tsx                  홈: 검색, 태그 필터, 최신순·인기순
    recipes/[id]/             레시피 상세, edit/ 수정
    recipes/new/              레시피 작성
    saved/                    저장한 레시피
    me/                       내 정보 (닉네임 변경, 내 레시피, 로그아웃)
    onboarding/               첫 로그인 닉네임 설정
    login/                    로그인
    auth/callback/route.ts    Google 로그인 콜백 (닉네임 없으면 /onboarding 으로)
    actions.ts                서버 액션: 레시피 저장·삭제, 사진 연결, 저장(즐겨찾기), 닉네임
  components/                 화면 공통 컴포넌트 (작성 폼, 하단 메뉴, 로그인 시트 등)
  lib/
    recipe.ts                 레시피 타입, 검증, 표시 형식
    queries.ts                서버 조회 함수
    viewer.ts                 현재 로그인 사용자와 프로필
    supabase/                 브라우저·서버·proxy 용 Supabase 클라이언트
  proxy.ts                    요청마다 세션 쿠키 갱신
supabase/migrations/          테이블, RLS, 트리거, Storage 정책
docs/policy.md                제품 정책
```
