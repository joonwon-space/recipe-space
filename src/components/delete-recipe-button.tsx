"use client";

import { useRef, useState, useTransition } from "react";
import { deleteRecipe } from "@/app/actions";
import { TrashIcon } from "@/components/icons";

export function DeleteRecipeButton({
  recipeId,
  title,
  imageCount,
}: {
  recipeId: string;
  title: string;
  imageCount: number;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  function confirm() {
    setError(null);
    startTransition(async () => {
      // 성공하면 서버에서 /me 로 이동한다
      const res = await deleteRecipe(recipeId);
      if (res && !res.ok) setError(res.error);
    });
  }

  return (
    <>
      <button
        type="button"
        onClick={() => ref.current?.showModal()}
        className="flex h-9 items-center gap-1 rounded-lg px-2.5 text-[13px] text-danger"
      >
        <TrashIcon size={16} />
        삭제
      </button>
      <dialog
        ref={ref}
        role="alertdialog"
        aria-labelledby="delete-title"
        aria-describedby="delete-desc"
        className="m-auto w-[calc(100%-64px)] max-w-sm rounded-2xl bg-background p-0 text-ink backdrop:bg-black/50"
      >
        <div className="flex flex-col px-5 pb-5 pt-6">
          <h2 id="delete-title" className="text-lg font-bold">
            레시피를 삭제할까요?
          </h2>
          <p id="delete-desc" className="mt-2.5 text-sm leading-relaxed text-ink-2">
            ‘{title}’
            {imageCount > 0 ? `와 사진 ${imageCount}장이` : "이"} 영구 삭제돼요. 다른 사람이 저장한 기록도 함께
            사라지고, 되돌릴 수 없어요.
          </p>
          {error && (
            <p role="alert" className="mt-3 text-[13px] text-danger">
              {error}
            </p>
          )}
          <div className="mt-5 grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => ref.current?.close()}
              disabled={pending}
              className="h-12 rounded-[10px] bg-surface text-[15px] font-semibold"
            >
              취소
            </button>
            <button
              type="button"
              onClick={confirm}
              disabled={pending}
              className="h-12 rounded-[10px] bg-danger text-[15px] font-semibold text-white disabled:opacity-60"
            >
              {pending ? "삭제하는 중…" : "삭제"}
            </button>
          </div>
        </div>
      </dialog>
    </>
  );
}
