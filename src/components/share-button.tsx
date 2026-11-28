"use client";

import { useState } from "react";

/** 레시피 링크 공유. 공유 시트가 없으면 주소를 복사한다. */
export function ShareButton({ title }: { title: string }) {
  const [copied, setCopied] = useState(false);

  async function share() {
    const url = window.location.href;
    try {
      if (navigator.share) {
        await navigator.share({ title, url });
        return;
      }
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // 사용자가 공유를 취소한 경우 등은 조용히 넘어간다
    }
  }

  return (
    <>
      <button
        type="button"
        onClick={share}
        aria-label="공유"
        className="flex size-11 items-center justify-center rounded-full bg-background text-ink"
      >
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
          <path d="M12 15V4M8 8l4-4 4 4M5 12v7a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-7" />
        </svg>
      </button>
      <span
        role="status"
        className={`pointer-events-none absolute right-3 top-16 rounded-lg bg-ink px-3 py-1.5 text-xs text-white transition-opacity ${
          copied ? "opacity-100" : "opacity-0"
        }`}
      >
        {copied ? "링크를 복사했어요" : ""}
      </span>
    </>
  );
}
