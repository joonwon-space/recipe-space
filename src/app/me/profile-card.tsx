"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { NicknameForm } from "@/components/nickname-form";

export function ProfileCard({ nickname }: { nickname: string }) {
  const [editing, setEditing] = useState(false);
  const router = useRouter();

  return (
    <section className="mx-5 mt-2 flex flex-col gap-4 rounded-2xl bg-surface p-5">
      <div className="flex items-center gap-3.5">
        <div
          aria-hidden
          className="flex size-14 shrink-0 items-center justify-center rounded-full bg-accent text-[22px] font-bold text-white"
        >
          {nickname.slice(0, 1)}
        </div>
        <div className="flex flex-1 flex-col gap-0.5">
          <span className="text-lg font-bold">{nickname}</span>
          <span className="text-[13px] text-muted">Google 계정으로 로그인 중</span>
        </div>
        {!editing && (
          <button
            type="button"
            onClick={() => setEditing(true)}
            className="h-9 rounded-lg border border-[#D6D3CC] bg-background px-3 text-[13px]"
          >
            닉네임 변경
          </button>
        )}
      </div>
      {editing && (
        <NicknameForm
          current={nickname}
          submitLabel="저장"
          onCancel={() => setEditing(false)}
          onDone={() => {
            setEditing(false);
            router.refresh();
          }}
        />
      )}
    </section>
  );
}
