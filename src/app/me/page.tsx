import type { Metadata } from "next";
import Link from "next/link";
import { signOut } from "@/app/actions";
import { TabScreen } from "@/components/bottom-nav";
import { ChevronRightIcon } from "@/components/icons";
import { RecipeCover } from "@/components/recipe-cover";
import { listRecipesByAuthor } from "@/lib/queries";
import { formatDate } from "@/lib/recipe";
import { requireProfile } from "@/lib/viewer";
import { ProfileCard } from "./profile-card";

export const metadata: Metadata = { title: "내 정보 · Recipe Space" };

export default async function MePage() {
  const { userId, profile } = await requireProfile("/me");
  const mine = await listRecipesByAuthor(userId);

  return (
    <TabScreen>
      <header className="px-5 pb-2 pt-5">
        <h1 className="text-[22px] font-bold">내 정보</h1>
      </header>

      <ProfileCard nickname={profile.nickname} />

      <section className="px-5 pt-6">
        <div className="mb-1 flex items-baseline justify-between">
          <h2 className="text-[17px] font-bold">
            내 레시피 <span className="font-medium text-muted">{mine.length}</span>
          </h2>
          <Link href="/recipes/new" className="py-2.5 text-sm font-semibold text-accent">
            + 새 레시피
          </Link>
        </div>
        {mine.length === 0 ? (
          <p className="py-8 text-center text-sm text-muted">아직 올린 레시피가 없어요</p>
        ) : (
          <ul>
            {mine.map((r) => (
              <li key={r.id} className="border-b border-line-soft">
                <Link href={`/recipes/${r.id}`} className="flex items-center gap-3 py-3">
                  <RecipeCover path={r.coverPath} alt="" sizes="56px" className="size-14 shrink-0 rounded-[10px]" />
                  <span className="flex flex-1 flex-col gap-0.5">
                    <span className="text-[15px] font-semibold">{r.title}</span>
                    <span className="text-xs text-muted">
                      {formatDate(r.createdAt)} · 저장 {r.favoriteCount}
                    </span>
                  </span>
                  <ChevronRightIcon size={18} className="text-[#8A857C]" />
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>

      <form action={signOut} className="px-5 pt-5">
        <button type="submit" className="h-11 text-sm text-muted underline">
          로그아웃
        </button>
      </form>
    </TabScreen>
  );
}
