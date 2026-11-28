import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

/**
 * 요청마다 Supabase 세션 쿠키를 갱신한다.
 * 열람은 전체 공개이고, 쓰기 권한은 DB RLS가 막는다.
 */
const PROTECTED = /^\/(saved|me|recipes\/new|recipes\/[^/]+\/edit)\/?$/;

export async function updateSession(request: NextRequest) {
  let response = NextResponse.next({ request });

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
          response = NextResponse.next({ request });
          cookiesToSet.forEach(({ name, value, options }) =>
            response.cookies.set(name, value, options),
          );
        },
      },
    },
  );

  // 토큰 갱신을 트리거한다. 이 호출과 응답 반환 사이에 다른 로직을 넣지 않는다.
  const { data } = await supabase.auth.getClaims();

  // 로그인이 필요한 화면은 그리기 전에 바로 로그인으로 보낸다 (로딩 화면이 잠깐 보이는 것 방지).
  // 최종 권한 검사는 각 화면과 DB RLS가 한다.
  const path = request.nextUrl.pathname;
  if (!data?.claims && PROTECTED.test(path)) {
    const url = request.nextUrl.clone();
    url.pathname = "/login";
    url.search = `?next=${encodeURIComponent(path)}`;
    return NextResponse.redirect(url);
  }

  return response;
}
