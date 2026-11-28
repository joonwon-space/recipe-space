"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { GoogleIcon, StarIcon } from "@/components/icons";
import { createClient } from "@/lib/supabase/client";

export function GoogleLoginButton({ next }: { next: string }) {
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function login() {
    setPending(true);
    setError(null);
    const supabase = createClient();
    const { error } = await supabase.auth.signInWithOAuth({
      provider: "google",
      options: { redirectTo: `${window.location.origin}/auth/callback?next=${encodeURIComponent(next)}` },
    });
    if (error) {
      setPending(false);
      setError("로그인을 시작하지 못했어요. 다시 시도해 주세요");
    }
  }

  return (
    <div className="flex w-full flex-col items-center gap-2">
      <button
        type="button"
        onClick={login}
        disabled={pending}
        className="flex h-[54px] w-full items-center justify-center gap-2.5 rounded-xl border border-[#D6D3CC] bg-background text-base font-semibold disabled:opacity-60"
      >
        <GoogleIcon />
        {pending ? "Google로 이동하는 중…" : "Google로 계속하기"}
      </button>
      {error && (
        <p role="alert" className="text-[13px] text-danger">
          {error}
        </p>
      )}
    </div>
  );
}

function LoginPromptBody({ next, titleId }: { next: string; titleId: string }) {
  return (
    <>
      <div className="flex size-14 items-center justify-center rounded-full bg-accent-soft text-accent">
        <StarIcon size={28} />
      </div>
      <h2 id={titleId} className="mt-4 text-center text-xl font-bold">
        로그인하고 레시피를 저장해요
      </h2>
      <p className="mt-2 text-center text-sm leading-relaxed text-muted">
        레시피 보기는 로그인 없이 할 수 있어요.
        <br />
        저장하거나 직접 올리려면 로그인이 필요해요.
      </p>
      <div className="mt-6 w-full">
        <GoogleLoginButton next={next} />
      </div>
    </>
  );
}

/** /login 화면용: 시트와 같은 내용을 한 화면으로 */
export function LoginPage({ next }: { next: string }) {
  return (
    <main className="mx-auto flex w-full max-w-md flex-1 flex-col items-center justify-center px-6 py-10">
      <LoginPromptBody next={next} titleId="login-title" />
      <Link href="/" className="mt-2 flex h-11 items-center px-4 text-sm text-muted">
        다음에 할게요
      </Link>
    </main>
  );
}

/** 로그인이 필요한 행동을 눌렀을 때 아래에서 올라오는 시트 */
export function LoginSheet({ open, onClose, next }: { open: boolean; onClose: () => void; next: string }) {
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) d.showModal();
    if (!open && d.open) d.close();
  }, [open]);

  return (
    <dialog
      ref={ref}
      aria-labelledby="login-sheet-title"
      onClose={onClose}
      onClick={(e) => e.target === e.currentTarget && onClose()}
      className="mx-auto mb-0 mt-auto w-full max-w-md rounded-t-[20px] bg-background p-0 text-ink backdrop:bg-black/50"
    >
      <div className="flex flex-col items-center px-6 pb-8 pt-3">
        <div aria-hidden className="h-1 w-10 rounded-full bg-[#D6D3CC]" />
        <div className="mt-6 flex w-full flex-col items-center">
          <LoginPromptBody next={next} titleId="login-sheet-title" />
        </div>
        <button type="button" onClick={onClose} className="mt-2 h-11 px-4 text-sm text-muted">
          다음에 할게요
        </button>
      </div>
    </dialog>
  );
}
