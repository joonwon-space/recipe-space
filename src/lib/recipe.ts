// 레시피 도메인 타입, 상수, 검증, 표시용 포맷. 클라이언트와 서버가 함께 쓴다.

export type Difficulty = "easy" | "normal" | "hard";

export const DIFFICULTY_LABEL: Record<Difficulty, string> = {
  easy: "쉬움",
  normal: "보통",
  hard: "어려움",
};

export const DIFFICULTIES: Difficulty[] = ["easy", "normal", "hard"];

export const LIMITS = {
  titleMax: 60,
  descriptionMax: 500,
  servingsMin: 1,
  servingsMax: 20,
  cookMinutesMax: 1440,
  ingredientsMax: 50,
  stepsMax: 30,
  imagesMax: 10,
  imageBytesMax: 5 * 1024 * 1024,
} as const;

export const IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp"] as const;

export const NICKNAME_PATTERN = /^[가-힣A-Za-z0-9]{2,12}$/;

export type Tag = { id: number; name: string };

export type RecipeListItem = {
  id: string;
  title: string;
  servings: number;
  cookMinutes: number | null;
  difficulty: Difficulty;
  favoriteCount: number;
  createdAt: string;
  authorNickname: string;
  coverPath: string | null;
};

export type RecipeDetail = RecipeListItem & {
  authorId: string;
  description: string | null;
  ingredients: string[];
  steps: string[];
  videoUrl: string | null;
  imagePaths: string[];
  tags: Tag[];
};

export type RecipeInput = {
  title: string;
  description: string;
  servings: number;
  cookMinutes: number | null;
  difficulty: Difficulty;
  tagIds: number[];
  ingredients: string[];
  steps: string[];
  videoUrl: string;
};

/** 빈 줄을 걸러낸 입력을 돌려주거나, 첫 번째 오류 메시지를 돌려준다. */
export function validateRecipe(
  input: RecipeInput,
): { ok: true; value: RecipeInput } | { ok: false; error: string } {
  const title = input.title.trim();
  const description = input.description.trim();
  const ingredients = input.ingredients.map((s) => s.trim()).filter(Boolean);
  const steps = input.steps.map((s) => s.trim()).filter(Boolean);
  const videoUrl = input.videoUrl.trim();

  if (!title) return { ok: false, error: "제목을 입력해 주세요" };
  if (title.length > LIMITS.titleMax) return { ok: false, error: `제목은 ${LIMITS.titleMax}자까지 쓸 수 있어요` };
  if (description.length > LIMITS.descriptionMax)
    return { ok: false, error: `소개는 ${LIMITS.descriptionMax}자까지 쓸 수 있어요` };
  if (!Number.isInteger(input.servings) || input.servings < LIMITS.servingsMin || input.servings > LIMITS.servingsMax)
    return { ok: false, error: `인분은 ${LIMITS.servingsMin}~${LIMITS.servingsMax} 사이로 정해 주세요` };
  if (
    input.cookMinutes !== null &&
    (!Number.isInteger(input.cookMinutes) || input.cookMinutes < 1 || input.cookMinutes > LIMITS.cookMinutesMax)
  )
    return { ok: false, error: "조리시간은 1~1440분 사이로 입력해 주세요" };
  if (!DIFFICULTIES.includes(input.difficulty)) return { ok: false, error: "난이도를 골라 주세요" };
  if (ingredients.length === 0) return { ok: false, error: "재료를 하나 이상 입력해 주세요" };
  if (ingredients.length > LIMITS.ingredientsMax)
    return { ok: false, error: `재료는 ${LIMITS.ingredientsMax}개까지 넣을 수 있어요` };
  if (steps.length === 0) return { ok: false, error: "조리 순서를 하나 이상 입력해 주세요" };
  if (steps.length > LIMITS.stepsMax) return { ok: false, error: `조리 순서는 ${LIMITS.stepsMax}단계까지 넣을 수 있어요` };
  if (videoUrl && !youtubeId(videoUrl)) return { ok: false, error: "youtube.com, youtu.be 주소만 넣을 수 있어요" };

  return {
    ok: true,
    value: { ...input, title, description, ingredients, steps, videoUrl, tagIds: [...new Set(input.tagIds)] },
  };
}

/** 유튜브 주소에서 영상 ID를 꺼낸다. 지원하지 않는 주소면 null. DB의 video_url 체크와 같은 범위만 허용한다. */
export function youtubeId(url: string): string | null {
  let u: URL;
  try {
    u = new URL(url);
  } catch {
    return null;
  }
  if (u.protocol !== "https:") return null;
  const id11 = /^[A-Za-z0-9_-]{11}$/;
  const host = u.hostname;
  let id: string | null = null;
  if (host === "youtu.be") id = u.pathname.slice(1, 12);
  else if (["youtube.com", "www.youtube.com", "m.youtube.com"].includes(host)) {
    if (u.pathname === "/watch") id = u.searchParams.get("v");
    else if (u.pathname.startsWith("/shorts/")) id = u.pathname.slice(8, 19);
  }
  return id && id11.test(id) ? id : null;
}

export function formatMinutes(min: number | null): string | null {
  if (!min) return null;
  const h = Math.floor(min / 60);
  const m = min % 60;
  if (h && m) return `${h}시간 ${m}분`;
  return h ? `${h}시간` : `${m}분`;
}

export function formatDate(iso: string, withYear = false): string {
  return new Intl.DateTimeFormat("ko-KR", {
    timeZone: "Asia/Seoul",
    year: withYear ? "numeric" : undefined,
    month: "long",
    day: "numeric",
  }).format(new Date(iso));
}

export function imageUrl(path: string): string {
  return `${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/recipe-images/${path}`;
}

export const IMAGE_BUCKET = "recipe-images";
