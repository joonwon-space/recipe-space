import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { LoginPage } from "@/components/login";
import { getViewer, safeNext } from "@/lib/viewer";

export const metadata: Metadata = { title: "로그인 · Recipe Space" };

export default async function Login({ searchParams }: PageProps<"/login">) {
  const next = safeNext((await searchParams).next);
  const viewer = await getViewer();
  if (viewer.userId) redirect(viewer.profile ? next : `/onboarding?next=${encodeURIComponent(next)}`);
  return <LoginPage next={next} />;
}
