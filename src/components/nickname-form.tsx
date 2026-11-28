"use client";

import { useEffect, useState, useTransition } from "react";
import { saveNickname } from "@/app/actions";
import { NICKNAME_PATTERN } from "@/lib/recipe";
import { createClient } from "@/lib/supabase/client";

type Check = "idle" | "invalid" | "checking" | "available" | "taken";

/** 닉네임 입력 + 형식·중복 실시간 확인. 최종 판단은 DB unique 제약이 한다. */
export function NicknameForm({
  current,
  submitLabel,
  onDone,
  onCancel,
}: {
  current?: string;
  submitLabel: string;
  onDone: () => void;
  onCancel?: () => void;
}) {
  const [value, setValue] = useState(current ?? "");
  // 서버에서 확인한 결과. 어떤 값에 대한 결과인지 함께 저장해 입력이 바뀌면 자동으로 무효가 된다.
  const [lookup, setLookup] = useState<{ value: string; taken: boolean } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const trimmed = value.trim();
  const unchanged = current !== undefined && trimmed.toLowerCase() === current.toLowerCase();
  const valid = NICKNAME_PATTERN.test(trimmed);

  let check: Check;
  if (!trimmed || unchanged) check = "idle";
  else if (!valid) check = "invalid";
  else if (lookup?.value === trimmed) check = lookup.taken ? "taken" : "available";
  else check = "checking";

  useEffect(() => {
    if (!trimmed || unchanged || !valid) return;
    let cancelled = false;
    const t = setTimeout(async () => {
      const supabase = createClient();
      // nickname 은 citext 라 eq 가 대소문자를 구분하지 않는다
      const { data } = await supabase.from("profiles").select("id").eq("nickname", trimmed).maybeSingle();
      if (!cancelled) setLookup({ value: trimmed, taken: Boolean(data) });
    }, 350);
    return () => {
      cancelled = true;
      clearTimeout(t);
    };
  }, [trimmed, unchanged, valid]);

  const message =
    error ??
    {
      idle: "2~12자, 한글·영문·숫자만 쓸 수 있어요",
      invalid: "2~12자, 한글·영문·숫자만 쓸 수 있어요",
      checking: "확인하는 중…",
      available: "사용할 수 있는 닉네임이에요",
      taken: "이미 사용 중인 닉네임이에요",
    }[check];
  const tone = error || check === "taken" || check === "invalid" ? "danger" : check === "available" ? "success" : "muted";
  const canSubmit = check === "available" && !pending;

  function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!canSubmit) return;
    startTransition(async () => {
      const res = await saveNickname(trimmed);
      if (res.ok) onDone();
      else {
        setError(res.error);
        if (res.error.includes("사용 중")) setLookup({ value: trimmed, taken: true });
      }
    });
  }

  return (
    <form onSubmit={submit} className="flex flex-col gap-2">
      <label htmlFor="nickname" className="text-sm font-semibold">
        닉네임
      </label>
      <div
        className={`flex h-[52px] items-center gap-2 rounded-xl border-[1.5px] bg-background px-3.5 ${
          tone === "danger" ? "border-danger" : tone === "success" ? "border-success" : "border-[#D6D3CC]"
        }`}
      >
        <input
          id="nickname"
          value={value}
          onChange={(e) => {
            setValue(e.target.value);
            setError(null);
          }}
          maxLength={12}
          autoComplete="nickname"
          aria-describedby="nickname-msg"
          aria-invalid={tone === "danger"}
          placeholder="2~12자"
          className="min-w-0 flex-1 bg-transparent text-base outline-none placeholder:text-[#8A857C]"
        />
        <span className="text-[13px] text-muted">{trimmed.length}/12</span>
      </div>
      <p
        id="nickname-msg"
        aria-live="polite"
        className={`text-[13px] ${tone === "danger" ? "text-danger" : tone === "success" ? "text-success" : "text-muted"}`}
      >
        {message}
      </p>
      <div className="mt-4 flex gap-2">
        {onCancel && (
          <button
            type="button"
            onClick={onCancel}
            className="h-12 flex-1 rounded-xl border border-[#D6D3CC] bg-background text-[15px]"
          >
            취소
          </button>
        )}
        <button
          type="submit"
          disabled={!canSubmit}
          className="h-12 flex-1 rounded-xl bg-accent text-base font-semibold text-white disabled:bg-line disabled:text-muted"
        >
          {pending ? "저장하는 중…" : submitLabel}
        </button>
      </div>
    </form>
  );
}
