# Recipe Space

레시피를 기록하고, 다른 사람의 레시피를 둘러보고 저장하는 모바일 웹 앱.

- 스택: Next.js 16 (App Router), TypeScript, Tailwind CSS 4, Supabase (Auth · Postgres · Storage)
- 정책: [docs/policy.md](docs/policy.md)
- DB 스키마: [supabase/migrations](supabase/migrations)

## 시작하기

1. Supabase 프로젝트를 만든다.
2. `supabase/migrations/` 의 SQL을 순서대로 실행한다 (SQL Editor 또는 `supabase db push`).
3. Authentication > Providers 에서 Google 을 켜고, Redirect URL 에 `http://localhost:3000/auth/callback` 을 추가한다.
4. 환경 변수를 넣는다.

   ```bash
   cp .env.example .env.local
   ```

5. 개발 서버를 띄운다.

   ```bash
   npm install
   npm run dev
   ```

## 구조

```
src/
  app/
    auth/callback/route.ts  Google 로그인 콜백 (닉네임 없으면 /onboarding 으로)
    layout.tsx, globals.css 글꼴과 디자인 토큰
  lib/supabase/             브라우저·서버·proxy 용 Supabase 클라이언트
  proxy.ts                  요청마다 세션 쿠키 갱신
supabase/migrations/        테이블, RLS, 트리거, Storage 정책
docs/policy.md              제품 정책
```
