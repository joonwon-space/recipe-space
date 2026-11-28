import type { Metadata } from "next";
import { RecipeForm } from "@/components/recipe-form";
import { listTags } from "@/lib/queries";
import { requireProfile } from "@/lib/viewer";

export const metadata: Metadata = { title: "레시피 작성 · Recipe Space" };

export default async function NewRecipePage() {
  await requireProfile("/recipes/new");
  const tags = await listTags();
  return <RecipeForm tags={tags} />;
}
