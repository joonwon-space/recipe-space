"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { HomeIcon, PlusSquareIcon, StarIcon, UserIcon } from "@/components/icons";

const ITEMS = [
  { href: "/", label: "홈", Icon: HomeIcon },
  { href: "/recipes/new", label: "작성", Icon: PlusSquareIcon },
  { href: "/saved", label: "저장", Icon: StarIcon },
  { href: "/me", label: "내 정보", Icon: UserIcon },
] as const;

export function BottomNav() {
  const pathname = usePathname();
  return (
    <nav
      aria-label="하단 메뉴"
      className="fixed inset-x-0 bottom-0 z-20 border-t border-line-soft bg-background pb-[env(safe-area-inset-bottom)]"
    >
      <ul className="mx-auto flex h-16 max-w-md items-center justify-around px-3">
        {ITEMS.map(({ href, label, Icon }) => {
          const active = href === "/" ? pathname === "/" : pathname.startsWith(href);
          return (
            <li key={href}>
              <Link
                href={href}
                aria-current={active ? "page" : undefined}
                className={`flex min-w-16 flex-col items-center gap-0.5 py-1 text-[11px] ${
                  active ? "font-semibold text-accent" : "text-muted"
                }`}
              >
                {label === "저장" ? <StarIcon filled={active} /> : <Icon />}
                {label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

/** 하단 메뉴가 있는 화면의 바깥 틀. 메뉴에 가리지 않게 아래 여백을 둔다. */
export function TabScreen({ children }: { children: React.ReactNode }) {
  return (
    <>
      <main className="mx-auto flex w-full max-w-md flex-1 flex-col pb-24">{children}</main>
      <BottomNav />
    </>
  );
}
