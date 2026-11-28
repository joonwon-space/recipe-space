"use client";

import { useState } from "react";

/** 재료 목록. 준비한 재료를 눌러서 체크해 둘 수 있다 (이 화면에서만 유지). */
export function IngredientChecklist({ items }: { items: string[] }) {
  const [checked, setChecked] = useState<Set<number>>(new Set());

  function toggle(i: number) {
    setChecked((prev) => {
      const next = new Set(prev);
      if (next.has(i)) next.delete(i);
      else next.add(i);
      return next;
    });
  }

  return (
    <ul>
      {items.map((item, i) => {
        const on = checked.has(i);
        return (
          <li key={i} className="border-b border-line-soft">
            <label className="flex min-h-11 cursor-pointer items-center gap-3 py-2 text-[15px]">
              <input
                type="checkbox"
                checked={on}
                onChange={() => toggle(i)}
                className="size-5 shrink-0 accent-accent"
              />
              <span className={on ? "text-muted line-through" : ""}>{item}</span>
            </label>
          </li>
        );
      })}
    </ul>
  );
}
