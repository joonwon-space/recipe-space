"use client";

import { useId, useState } from "react";
import { ChevronDownIcon, PlayIcon } from "@/components/icons";

/** 펼칠 때만 iframe을 붙여 첫 로딩을 가볍게 한다 */
export function VideoAccordion({ videoId, title }: { videoId: string; title: string }) {
  const [open, setOpen] = useState(false);
  const panelId = useId();
  return (
    <section className="rounded-xl border border-line">
      <button
        type="button"
        onClick={() => setOpen(!open)}
        aria-expanded={open}
        aria-controls={panelId}
        className="flex h-14 w-full items-center justify-between px-4 text-[15px] font-semibold"
      >
        <span className="flex items-center gap-2">
          <PlayIcon size={20} className="text-accent" />
          영상으로 보기
        </span>
        <ChevronDownIcon size={20} className={`transition-transform ${open ? "rotate-180" : ""}`} />
      </button>
      {open && (
        <div id={panelId} className="mx-4 mb-4 aspect-video overflow-hidden rounded-lg bg-ink">
          <iframe
            src={`https://www.youtube-nocookie.com/embed/${videoId}`}
            title={`${title} 영상`}
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
            allowFullScreen
            className="size-full"
          />
        </div>
      )}
    </section>
  );
}
