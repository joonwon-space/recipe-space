import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getViewer, safeNext } from "@/lib/viewer";
import { OnboardingForm } from "./onboarding-form";

export const metadata: Metadata = { title: "닉네임 설정 · Recipe Space" };

export default async function OnboardingPage({ searchParams }: PageProps<"/onboarding">) {
  const next = safeNext((await searchParams).next);
  const viewer = await getViewer();
  if (!viewer.userId) redirect(`/login?next=${encodeURIComponent(next)}`);
  if (viewer.profile) redirect(next);

  return (
    <main className="mx-auto flex w-full max-w-md flex-1 flex-col px-6 pb-8 pt-16">
      <span className="text-sm font-semibold text-accent">환영해요!</span>
      <h1 className="mt-2 text-[26px] font-bold leading-snug">
        레시피에 표시될
        <br />
        닉네임을 정해 주세요
      </h1>
      <p className="mt-3 text-[15px] leading-normal text-muted">닉네임은 나중에 내 정보에서 바꿀 수 있어요.</p>
      <div className="mt-10">
        <OnboardingForm next={next} />
      </div>
    </main>
  );
}
