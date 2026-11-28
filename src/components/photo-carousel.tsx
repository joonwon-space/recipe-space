"use client";

import Image from "next/image";
import { useRef, useState } from "react";
import { imageUrl } from "@/lib/recipe";

/** 상세 화면 상단 사진. 옆으로 넘겨 보고, 현재 몇 번째인지 표시한다. */
export function PhotoCarousel({ paths, title }: { paths: string[]; title: string }) {
  const [index, setIndex] = useState(0);
  const ref = useRef<HTMLDivElement>(null);

  if (paths.length === 0) {
    return (
      <div className="flex h-[300px] items-center justify-center bg-surface text-xs text-muted">사진 없음</div>
    );
  }

  return (
    <div className="relative">
      <div
        ref={ref}
        onScroll={() => {
          const el = ref.current;
          if (el) setIndex(Math.round(el.scrollLeft / el.clientWidth));
        }}
        role="group"
        aria-label={`${title} 사진 ${paths.length}장`}
        tabIndex={paths.length > 1 ? 0 : undefined}
        className="flex h-[300px] snap-x snap-mandatory overflow-x-auto [scrollbar-width:none]"
      >
        {paths.map((p, i) => (
          <div key={p} className="relative h-full w-full shrink-0 snap-center bg-surface">
            <Image
              src={imageUrl(p)}
              alt={`${title} 사진 ${i + 1}`}
              fill
              sizes="(max-width: 448px) 100vw, 448px"
              className="object-cover"
              priority={i === 0}
            />
          </div>
        ))}
      </div>
      {paths.length > 1 && (
        <span
          aria-hidden
          className="absolute bottom-4 right-4 rounded-xl bg-ink/70 px-2.5 py-1 text-xs text-white"
        >
          {index + 1} / {paths.length}
        </span>
      )}
    </div>
  );
}
