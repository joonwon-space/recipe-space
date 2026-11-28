"use client";

import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { setSaved } from "@/app/actions";
import { StarIcon } from "@/components/icons";

/** 저장한 레시피 목록에서 바로 저장을 취소한다 */
export function UnsaveButton({ recipeId, title }: { recipeId: string; title: string }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  return (
    <button
      type="button"
      disabled={pending}
      aria-label={`${title} 저장 취소`}
      onClick={() =>
        startTransition(async () => {
          const res = await setSaved(recipeId, false);
          if (res.ok) router.refresh();
        })
      }
      className="absolute right-1.5 top-1.5 z-10 flex size-9 items-center justify-center rounded-full bg-background text-accent disabled:opacity-50"
    >
      <StarIcon filled size={18} />
    </button>
  );
}
