import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { RecipeForm } from "@/components/recipe-form";
import { getRecipe, listTags } from "@/lib/queries";
import { requireProfile } from "@/lib/viewer";

export const metadata: Metadata = { title: "레시피 수정 · Recipe Space" };

export default async function EditRecipePage({ params }: PageProps<"/recipes/[id]/edit">) {
  const { id } = await params;
  const { userId } = await requireProfile(`/recipes/${id}/edit`);
  const [recipe, tags] = await Promise.all([getRecipe(id), listTags()]);
  if (!recipe) notFound();
  // 작성자가 아니면 상세로 돌려보낸다 (저장은 RLS가 한 번 더 막는다)
  if (recipe.authorId !== userId) redirect(`/recipes/${id}`);
  return <RecipeForm tags={tags} recipe={recipe} />;
}
