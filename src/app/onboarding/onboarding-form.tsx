"use client";

import { useRouter } from "next/navigation";
import { NicknameForm } from "@/components/nickname-form";

export function OnboardingForm({ next }: { next: string }) {
  const router = useRouter();
  return (
    <NicknameForm
      submitLabel="시작하기"
      onDone={() => {
        router.replace(next);
        router.refresh();
      }}
    />
  );
}
