import Link from "next/link";
import { ClockIcon, StarIcon } from "@/components/icons";
import { RecipeCover } from "@/components/recipe-cover";
import { DIFFICULTY_LABEL, formatDate, formatMinutes, type RecipeListItem } from "@/lib/recipe";

export function RecipeRow({ recipe }: { recipe: RecipeListItem }) {
  const time = formatMinutes(recipe.cookMinutes);
  return (
    <li className="border-b border-line-soft">
      <Link href={`/recipes/${recipe.id}`} className="flex gap-3.5 py-3.5">
        <RecipeCover path={recipe.coverPath} alt="" sizes="96px" className="size-24 shrink-0 rounded-xl" />
        <div className="flex min-w-0 flex-1 flex-col gap-1.5 pt-0.5">
          <div className="flex items-start justify-between gap-2">
            <span className="line-clamp-2 text-base font-semibold leading-snug">{recipe.title}</span>
            <span className="flex shrink-0 items-center gap-0.5 text-[13px] text-muted">
              <StarIcon filled size={15} className="text-accent" />
              <span className="sr-only">저장</span>
              {recipe.favoriteCount}
            </span>
          </div>
          <span className="text-[13px] text-muted">
            {recipe.authorNickname} · {formatDate(recipe.createdAt)}
          </span>
          <div className="mt-auto flex gap-2.5 text-[13px] text-ink-2">
            {time && (
              <span className="flex items-center gap-1">
                <ClockIcon size={14} />
                {time}
              </span>
            )}
            <span>{recipe.servings}인분</span>
            <span>{DIFFICULTY_LABEL[recipe.difficulty]}</span>
          </div>
        </div>
      </Link>
    </li>
  );
}
