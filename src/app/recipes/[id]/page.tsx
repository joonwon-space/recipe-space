import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { DeleteRecipeButton } from "@/components/delete-recipe-button";
import { ChevronLeftIcon, PencilIcon } from "@/components/icons";
import { RecipeCover } from "@/components/recipe-cover";
import { SaveButton } from "@/components/save-button";
import { VideoAccordion } from "@/components/video-accordion";
import { getRecipe, isSaved } from "@/lib/queries";
import { DIFFICULTY_LABEL, formatDate, formatMinutes, youtubeId } from "@/lib/recipe";
import { getViewer } from "@/lib/viewer";

export async function generateMetadata({ params }: PageProps<"/recipes/[id]">): Promise<Metadata> {
  const recipe = await getRecipe((await params).id);
  return { title: recipe ? `${recipe.title} · Recipe Space` : "Recipe Space" };
}

export default async function RecipePage({ params }: PageProps<"/recipes/[id]">) {
  const { id } = await params;
  const [recipe, viewer] = await Promise.all([getRecipe(id), getViewer()]);
  if (!recipe) notFound();

  const saved = viewer.userId ? await isSaved(viewer.userId, recipe.id) : false;
  const isAuthor = viewer.userId === recipe.authorId;
  const videoId = recipe.videoUrl ? youtubeId(recipe.videoUrl) : null;
  const [cover, ...rest] = recipe.imagePaths;

  return (
    <main className="mx-auto w-full max-w-md pb-12">
      <div className="relative">
        <RecipeCover path={cover ?? null} alt={recipe.title} sizes="(max-width: 448px) 100vw, 448px" className="h-[300px]" priority />
        <Link
          href="/"
          aria-label="홈으로"
          className="absolute left-3 top-3 flex size-11 items-center justify-center rounded-full bg-background text-ink"
        >
          <ChevronLeftIcon size={22} />
        </Link>
        {recipe.imagePaths.length > 1 && (
          <span className="absolute bottom-4 right-4 rounded-xl bg-ink/70 px-2.5 py-1 text-xs text-white">
            사진 {recipe.imagePaths.length}장
          </span>
        )}
      </div>

      <div className="flex flex-col gap-3 px-5 pt-5">
        {recipe.tags.length > 0 && (
          <ul className="flex flex-wrap gap-1.5">
            {recipe.tags.map((t) => (
              <li key={t.id}>
                <Link
                  href={`/?tag=${t.id}`}
                  className="block rounded-md bg-accent-soft px-2.5 py-1 text-xs font-semibold text-accent-ink"
                >
                  {t.name}
                </Link>
              </li>
            ))}
          </ul>
        )}
        <div className="flex items-start justify-between gap-3">
          <h1 className="text-2xl font-bold leading-tight">{recipe.title}</h1>
          <SaveButton
            recipeId={recipe.id}
            initialSaved={saved}
            initialCount={recipe.favoriteCount}
            loggedIn={Boolean(viewer.profile)}
          />
        </div>
        <div className="flex items-center justify-between">
          <span className="text-sm text-muted">
            <b className="font-semibold text-ink">{recipe.authorNickname}</b> · {formatDate(recipe.createdAt, true)}
          </span>
          {isAuthor && (
            <div className="flex gap-1">
              <Link
                href={`/recipes/${recipe.id}/edit`}
                className="flex h-9 items-center gap-1 rounded-lg px-2.5 text-[13px] text-ink-2"
              >
                <PencilIcon size={16} />
                수정
              </Link>
              <DeleteRecipeButton recipeId={recipe.id} title={recipe.title} imageCount={recipe.imagePaths.length} />
            </div>
          )}
        </div>
        {recipe.description && (
          <p className="whitespace-pre-line text-[15px] leading-relaxed text-ink-2">{recipe.description}</p>
        )}
      </div>

      <dl className="mx-5 mt-5 grid grid-cols-3 rounded-xl bg-surface py-3.5">
        <div className="flex flex-col items-center gap-1">
          <dt className="text-xs text-muted">인분</dt>
          <dd className="text-[15px] font-semibold">{recipe.servings}인분</dd>
        </div>
        <div className="flex flex-col items-center gap-1 border-x border-line">
          <dt className="text-xs text-muted">조리시간</dt>
          <dd className="text-[15px] font-semibold">{formatMinutes(recipe.cookMinutes) ?? "-"}</dd>
        </div>
        <div className="flex flex-col items-center gap-1">
          <dt className="text-xs text-muted">난이도</dt>
          <dd className="text-[15px] font-semibold">{DIFFICULTY_LABEL[recipe.difficulty]}</dd>
        </div>
      </dl>

      <section className="px-5 pt-7">
        <h2 className="mb-3 text-lg font-bold">재료</h2>
        <ul>
          {recipe.ingredients.map((item, i) => (
            <li key={i} className="border-b border-line-soft py-2.5 text-[15px]">
              {item}
            </li>
          ))}
        </ul>
      </section>

      <section className="px-5 pt-7">
        <h2 className="mb-3 text-lg font-bold">조리 순서</h2>
        <ol className="flex flex-col gap-4">
          {recipe.steps.map((step, i) => (
            <li key={i} className="flex gap-3">
              <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-accent text-sm font-semibold text-white">
                {i + 1}
              </span>
              <span className="whitespace-pre-line pt-0.5 text-[15px] leading-relaxed">{step}</span>
            </li>
          ))}
        </ol>
      </section>

      {videoId && (
        <div className="px-5 pt-7">
          <VideoAccordion videoId={videoId} title={recipe.title} />
        </div>
      )}

      {rest.length > 0 && (
        <section className="px-5 pt-7">
          <h2 className="mb-3 text-lg font-bold">사진</h2>
          <ul className="grid grid-cols-3 gap-2">
            {rest.map((p, i) => (
              <li key={p}>
                <RecipeCover path={p} alt={`${recipe.title} 사진 ${i + 2}`} sizes="150px" className="aspect-square rounded-lg" />
              </li>
            ))}
          </ul>
        </section>
      )}
    </main>
  );
}
