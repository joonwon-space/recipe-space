import "server-only";
import { cache } from "react";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export type Viewer = {
  userId: string | null;
  profile: { id: string; nickname: string } | null;
};

/** 현재 요청의 로그인 사용자와 프로필. 한 요청 안에서는 한 번만 조회한다. */
export const getViewer = cache(async (): Promise<Viewer> => {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  const userId = (data?.claims?.sub as string | undefined) ?? null;
  if (!userId) return { userId: null, profile: null };

  const { data: profile } = await supabase
    .from("profiles")
    .select("id, nickname")
    .eq("id", userId)
    .maybeSingle();

  return { userId, profile: profile ?? null };
});

/** 로그인과 닉네임이 모두 필요한 화면에서 부른다. 없으면 로그인 또는 온보딩으로 보낸다. */
export async function requireProfile(next: string) {
  const viewer = await getViewer();
  if (!viewer.userId) redirect(`/login?next=${encodeURIComponent(next)}`);
  if (!viewer.profile) redirect(`/onboarding?next=${encodeURIComponent(next)}`);
  return { userId: viewer.userId, profile: viewer.profile };
}

/** 같은 사이트 경로만 허용한다 (open redirect 방지). */
export function safeNext(next: string | string[] | undefined, fallback = "/"): string {
  const value = Array.isArray(next) ? next[0] : next;
  return value && value.startsWith("/") && !value.startsWith("//") ? value : fallback;
}
