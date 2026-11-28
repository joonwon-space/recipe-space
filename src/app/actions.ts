"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { IMAGE_BUCKET, LIMITS, NICKNAME_PATTERN, validateRecipe, type RecipeInput } from "@/lib/recipe";

type Result<T = object> = ({ ok: true } & T) | { ok: false; error: string };

async function currentUserId() {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  return { supabase, userId: (data?.claims?.sub as string | undefined) ?? null };
}

const LOGIN_REQUIRED = { ok: false, error: "로그인이 필요해요" } as const;

// ---------------------------------------------------------------------------
// 닉네임
// ---------------------------------------------------------------------------

export async function saveNickname(nickname: string): Promise<Result> {
  const value = nickname.trim();
  if (!NICKNAME_PATTERN.test(value)) return { ok: false, error: "2~12자, 한글·영문·숫자만 쓸 수 있어요" };

  const { supabase, userId } = await currentUserId();
  if (!userId) return LOGIN_REQUIRED;

  const { error } = await supabase
    .from("profiles")
    .upsert({ id: userId, nickname: value }, { onConflict: "id" });
  if (error) {
    if (error.code === "23505") return { ok: false, error: "이미 사용 중인 닉네임이에요" };
    return { ok: false, error: "닉네임을 저장하지 못했어요. 다시 시도해 주세요" };
  }
  // 닉네임은 모든 레시피 목록·상세에 표시된다
  revalidatePath("/", "layout");
  return { ok: true };
}

export async function signOut() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  revalidatePath("/", "layout");
  redirect("/");
}

// ---------------------------------------------------------------------------
// 레시피 작성·수정
// ---------------------------------------------------------------------------

/** 레시피 본문과 태그를 저장한다. 사진은 클라이언트가 업로드한 뒤 setRecipeImages로 연결한다. */
export async function saveRecipe(input: RecipeInput, recipeId?: string): Promise<Result<{ id: string }>> {
  const checked = validateRecipe(input);
  if (!checked.ok) return checked;
  const v = checked.value;

  const { supabase, userId } = await currentUserId();
  if (!userId) return LOGIN_REQUIRED;

  const fields = {
    title: v.title,
    description: v.description || null,
    servings: v.servings,
    cook_minutes: v.cookMinutes,
    difficulty: v.difficulty,
    ingredients: v.ingredients,
    steps: v.steps,
    video_url: v.videoUrl || null,
  };

  let id = recipeId;
  if (id) {
    const { data, error } = await supabase.from("recipes").update(fields).eq("id", id).select("id");
    if (error) return { ok: false, error: "레시피를 저장하지 못했어요. 다시 시도해 주세요" };
    // RLS에 막히면 에러 없이 0행이 갱신된다
    if (!data?.length) return { ok: false, error: "이 레시피를 수정할 권한이 없어요" };
  } else {
    const { data, error } = await supabase
      .from("recipes")
      .insert({ ...fields, author_id: userId })
      .select("id")
      .single();
    if (error || !data) return { ok: false, error: "레시피를 저장하지 못했어요. 다시 시도해 주세요" };
    id = data.id as string;
  }

  const { error: delErr } = await supabase.from("recipe_tags").delete().eq("recipe_id", id);
  if (!delErr && v.tagIds.length) {
    await supabase.from("recipe_tags").insert(v.tagIds.map((tag_id) => ({ recipe_id: id, tag_id })));
  }

  revalidatePath("/");
  revalidatePath(`/recipes/${id}`);
  revalidatePath("/me");
  return { ok: true, id: id! };
}

/**
 * 레시피 사진 목록을 paths 순서대로 맞춘다 (첫 장이 대표).
 * 목록에서 빠진 사진은 Storage에서도 지운다.
 */
export async function setRecipeImages(recipeId: string, paths: string[]): Promise<Result> {
  const { supabase, userId } = await currentUserId();
  if (!userId) return LOGIN_REQUIRED;

  if (paths.length > LIMITS.imagesMax) return { ok: false, error: `사진은 ${LIMITS.imagesMax}장까지 올릴 수 있어요` };
  if (paths.some((p) => !p.startsWith(`${recipeId}/`) || p.includes("..")))
    return { ok: false, error: "잘못된 사진 경로예요" };

  const { data: recipe } = await supabase
    .from("recipes")
    .select("author_id")
    .eq("id", recipeId)
    .maybeSingle();
  if (!recipe || recipe.author_id !== userId) return { ok: false, error: "이 레시피를 수정할 권한이 없어요" };

  const { data: current } = await supabase
    .from("recipe_images")
    .select("storage_path")
    .eq("recipe_id", recipeId);
  const removed = (current ?? []).map((r) => r.storage_path as string).filter((p) => !paths.includes(p));

  const { error: delErr } = await supabase.from("recipe_images").delete().eq("recipe_id", recipeId);
  if (delErr) return { ok: false, error: "사진을 저장하지 못했어요. 다시 시도해 주세요" };
  if (paths.length) {
    const { error } = await supabase
      .from("recipe_images")
      .insert(paths.map((storage_path, position) => ({ recipe_id: recipeId, storage_path, position })));
    if (error) return { ok: false, error: "사진을 저장하지 못했어요. 다시 시도해 주세요" };
  }
  if (removed.length) await supabase.storage.from(IMAGE_BUCKET).remove(removed);

  revalidatePath("/");
  revalidatePath(`/recipes/${recipeId}`);
  revalidatePath("/me");
  revalidatePath("/saved");
  return { ok: true };
}

// ---------------------------------------------------------------------------
// 삭제: 확인 후 영구 삭제. Storage 폴더를 먼저 비우고 행을 지운다 (나머지는 cascade).
// ---------------------------------------------------------------------------

export async function deleteRecipe(recipeId: string): Promise<Result> {
  const { supabase, userId } = await currentUserId();
  if (!userId) return LOGIN_REQUIRED;

  const { data: recipe } = await supabase
    .from("recipes")
    .select("author_id")
    .eq("id", recipeId)
    .maybeSingle();
  if (!recipe) return { ok: false, error: "이미 삭제된 레시피예요" };
  if (recipe.author_id !== userId) return { ok: false, error: "이 레시피를 삭제할 권한이 없어요" };

  // DB에 연결된 사진 + 폴더에 남아 있는 파일(업로드 후 연결 전에 끊긴 것)을 모두 지운다
  const [{ data: rows }, { data: listed }] = await Promise.all([
    supabase.from("recipe_images").select("storage_path").eq("recipe_id", recipeId),
    supabase.storage.from(IMAGE_BUCKET).list(recipeId, { limit: 1000 }),
  ]);
  const paths = [
    ...new Set([
      ...(rows ?? []).map((r) => r.storage_path as string),
      ...(listed ?? []).map((f) => `${recipeId}/${f.name}`),
    ]),
  ];
  if (paths.length) {
    const { data: removed, error } = await supabase.storage.from(IMAGE_BUCKET).remove(paths);
    // 권한 문제면 에러 없이 0개가 지워지므로 개수도 확인한다
    if (error || (removed?.length ?? 0) < (rows?.length ?? 0))
      return { ok: false, error: "사진을 지우지 못했어요. 다시 시도해 주세요" };
  }

  const { error } = await supabase.from("recipes").delete().eq("id", recipeId);
  if (error) return { ok: false, error: "레시피를 삭제하지 못했어요. 다시 시도해 주세요" };

  revalidatePath("/", "layout");
  redirect("/me");
}

// ---------------------------------------------------------------------------
// 저장(즐겨찾기)
// ---------------------------------------------------------------------------

export async function setSaved(recipeId: string, saved: boolean): Promise<Result> {
  const { supabase, userId } = await currentUserId();
  if (!userId) return LOGIN_REQUIRED;

  if (saved) {
    const { error } = await supabase.from("favorites").insert({ user_id: userId, recipe_id: recipeId });
    // 이미 저장돼 있으면(23505) 원하는 상태이므로 성공으로 본다
    if (error && error.code !== "23505") return { ok: false, error: "저장하지 못했어요. 다시 시도해 주세요" };
  } else {
    const { error } = await supabase
      .from("favorites")
      .delete()
      .eq("user_id", userId)
      .eq("recipe_id", recipeId);
    if (error) return { ok: false, error: "저장을 취소하지 못했어요. 다시 시도해 주세요" };
  }

  revalidatePath(`/recipes/${recipeId}`);
  revalidatePath("/saved");
  revalidatePath("/");
  return { ok: true };
}
