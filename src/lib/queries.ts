import "server-only";
import { createClient } from "@/lib/supabase/server";
import type { Difficulty, RecipeDetail, RecipeListItem, Tag } from "@/lib/recipe";

const LIST_SELECT =
  "id, title, servings, cook_minutes, difficulty, favorite_count, created_at, author:profiles!recipes_author_id_fkey(nickname), recipe_images(storage_path, position)";

type ListRow = {
  id: string;
  title: string;
  servings: number;
  cook_minutes: number | null;
  difficulty: Difficulty;
  favorite_count: number;
  created_at: string;
  author: { nickname: string } | null;
  recipe_images: { storage_path: string; position: number }[] | null;
};

function toListItem(row: ListRow): RecipeListItem {
  const cover = [...(row.recipe_images ?? [])].sort((a, b) => a.position - b.position)[0];
  return {
    id: row.id,
    title: row.title,
    servings: row.servings,
    cookMinutes: row.cook_minutes,
    difficulty: row.difficulty,
    favoriteCount: row.favorite_count,
    createdAt: row.created_at,
    authorNickname: row.author?.nickname ?? "알 수 없음",
    coverPath: cover?.storage_path ?? null,
  };
}

/** ilike 패턴에서 와일드카드로 해석되는 문자를 이스케이프한다. */
function escapeLike(s: string) {
  return s.replace(/[\\%_]/g, (c) => `\\${c}`);
}

export async function listTags(): Promise<Tag[]> {
  const supabase = await createClient();
  const { data, error } = await supabase.from("tags").select("id, name").order("sort_order");
  if (error) throw error;
  return data as Tag[];
}

export async function listRecipes(opts: {
  q?: string;
  tagId?: number;
  sort: "new" | "popular";
  limit?: number;
}): Promise<RecipeListItem[]> {
  const supabase = await createClient();
  const select = opts.tagId ? `${LIST_SELECT}, recipe_tags!inner(tag_id)` : LIST_SELECT;
  let query = supabase.from("recipes").select(select);

  if (opts.tagId) query = query.eq("recipe_tags.tag_id", opts.tagId);
  const q = opts.q?.trim().toLowerCase();
  if (q) query = query.ilike("search_text", `%${escapeLike(q)}%`);

  query =
    opts.sort === "popular"
      ? query.order("favorite_count", { ascending: false }).order("created_at", { ascending: false })
      : query.order("created_at", { ascending: false });

  const { data, error } = await query.limit(opts.limit ?? 50);
  if (error) throw error;
  return (data as unknown as ListRow[]).map(toListItem);
}

export async function listRecipesByAuthor(authorId: string): Promise<RecipeListItem[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("recipes")
    .select(LIST_SELECT)
    .eq("author_id", authorId)
    .order("created_at", { ascending: false });
  if (error) throw error;
  return (data as unknown as ListRow[]).map(toListItem);
}

export async function listSavedRecipes(userId: string): Promise<RecipeListItem[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("favorites")
    .select(`created_at, recipe:recipes(${LIST_SELECT})`)
    .eq("user_id", userId)
    .order("created_at", { ascending: false });
  if (error) throw error;
  return (data as unknown as { recipe: ListRow | null }[])
    .map((r) => r.recipe)
    .filter((r): r is ListRow => r !== null)
    .map(toListItem);
}

export async function getRecipe(id: string): Promise<RecipeDetail | null> {
  if (!/^[0-9a-f-]{36}$/i.test(id)) return null;
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("recipes")
    .select(
      `${LIST_SELECT}, author_id, description, ingredients, steps, video_url, recipe_tags(tag:tags(id, name, sort_order))`,
    )
    .eq("id", id)
    .maybeSingle();
  if (error) throw error;
  if (!data) return null;

  const row = data as unknown as ListRow & {
    author_id: string;
    description: string | null;
    ingredients: string[];
    steps: string[];
    video_url: string | null;
    recipe_tags: { tag: (Tag & { sort_order: number }) | null }[];
  };

  return {
    ...toListItem(row),
    authorId: row.author_id,
    description: row.description,
    ingredients: row.ingredients,
    steps: row.steps,
    videoUrl: row.video_url,
    imagePaths: [...(row.recipe_images ?? [])].sort((a, b) => a.position - b.position).map((i) => i.storage_path),
    tags: row.recipe_tags
      .map((t) => t.tag)
      .filter((t): t is Tag & { sort_order: number } => t !== null)
      .sort((a, b) => a.sort_order - b.sort_order)
      .map(({ id, name }) => ({ id, name })),
  };
}

export async function isSaved(userId: string, recipeId: string): Promise<boolean> {
  const supabase = await createClient();
  const { data } = await supabase
    .from("favorites")
    .select("recipe_id")
    .eq("user_id", userId)
    .eq("recipe_id", recipeId)
    .maybeSingle();
  return Boolean(data);
}
