import type { Metadata } from "next";
import Link from "next/link";
import { TabScreen } from "@/components/bottom-nav";
import { StarIcon } from "@/components/icons";
import { RecipeCover } from "@/components/recipe-cover";
import { UnsaveButton } from "@/components/unsave-button";
import { listSavedRecipes } from "@/lib/queries";
import { formatMinutes } from "@/lib/recipe";
import { requireProfile } from "@/lib/viewer";

export const metadata: Metadata = { title: "저장한 레시피 · Recipe Space" };

export default async function SavedPage() {
  const { userId } = await requireProfile("/saved");
  const recipes = await listSavedRecipes(userId);

  return (
    <TabScreen>
      <header className="flex flex-col gap-1 px-5 pb-1 pt-5">
        <h1 className="text-[22px] font-bold">저장한 레시피</h1>
        <span className="text-sm text-muted">{recipes.length}개 · 최근 저장한 순</span>
      </header>

      {recipes.length === 0 ? (
        <div className="flex flex-1 flex-col items-center justify-center gap-3 px-10 py-20 text-center">
          <StarIcon size={40} strokeWidth={1.5} className="text-[#8A857C]" />
          <p className="text-base font-semibold">아직 저장한 레시피가 없어요</p>
          <p className="text-sm leading-normal text-muted">마음에 드는 레시피에서 별을 눌러 보세요</p>
          <Link href="/" className="mt-2 flex h-11 items-center rounded-[10px] bg-ink px-5 text-sm font-semibold text-white">
            레시피 둘러보기
          </Link>
        </div>
      ) : (
        <ul className="grid grid-cols-2 content-start gap-x-3 gap-y-5 px-5 pt-4">
          {recipes.map((r) => (
            <li key={r.id} className="relative">
              <UnsaveButton recipeId={r.id} title={r.title} />
              <Link href={`/recipes/${r.id}`} className="flex flex-col gap-2">
                <RecipeCover path={r.coverPath} alt="" sizes="(max-width: 448px) 50vw, 210px" className="aspect-square rounded-xl" />
                <span className="flex flex-col gap-0.5">
                  <span className="line-clamp-2 text-[15px] font-semibold leading-snug">{r.title}</span>
                  <span className="text-xs text-muted">
                    {r.authorNickname}
                    {r.cookMinutes ? ` · ${formatMinutes(r.cookMinutes)}` : ""}
                  </span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </TabScreen>
  );
}
