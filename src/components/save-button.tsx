"use client";

import { useRouter } from "next/navigation";
import { useOptimistic, useState, useTransition } from "react";
import { setSaved } from "@/app/actions";
import { StarIcon } from "@/components/icons";
import { LoginSheet } from "@/components/login";

/** 상세 화면의 저장(즐겨찾기) 토글. 로그인 전이면 로그인 시트를 띄운다. */
export function SaveButton({
  recipeId,
  initialSaved,
  initialCount,
  loggedIn,
  needsNickname = false,
}: {
  recipeId: string;
  initialSaved: boolean;
  initialCount: number;
  loggedIn: boolean;
  /** 로그인은 했지만 닉네임을 아직 정하지 않은 경우 */
  needsNickname?: boolean;
}) {
  const router = useRouter();
  const [state, setOptimistic] = useOptimistic(
    { saved: initialSaved, count: initialCount },
    (_prev, next: { saved: boolean; count: number }) => next,
  );
  const [, startTransition] = useTransition();
  const [sheetOpen, setSheetOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function toggle() {
    if (!loggedIn) {
      setSheetOpen(true);
      return;
    }
    if (needsNickname) {
      router.push(`/onboarding?next=${encodeURIComponent(`/recipes/${recipeId}`)}`);
      return;
    }
    const next = !state.saved;
    setError(null);
    startTransition(async () => {
      setOptimistic({ saved: next, count: Math.max(0, state.count + (next ? 1 : -1)) });
      const res = await setSaved(recipeId, next);
      if (!res.ok) setError(res.error);
    });
  }

  return (
    <div className="flex shrink-0 flex-col items-center">
      <button
        type="button"
        onClick={toggle}
        aria-pressed={state.saved}
        aria-label={state.saved ? "저장 취소" : "저장"}
        className="flex min-h-12 min-w-12 flex-col items-center text-xs text-muted"
      >
        <StarIcon size={26} filled={state.saved} className="text-accent" />
        {state.count}
      </button>
      {error && (
        <p role="alert" className="text-xs text-danger">
          {error}
        </p>
      )}
      <LoginSheet open={sheetOpen} onClose={() => setSheetOpen(false)} next={`/recipes/${recipeId}`} />
    </div>
  );
}
