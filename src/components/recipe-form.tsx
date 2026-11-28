"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, useTransition } from "react";
import { saveRecipe, setRecipeImages } from "@/app/actions";
import { CloseIcon, ImageIcon } from "@/components/icons";
import {
  DIFFICULTIES,
  DIFFICULTY_LABEL,
  IMAGE_BUCKET,
  IMAGE_TYPES,
  LIMITS,
  imageUrl,
  validateRecipe,
  type Difficulty,
  type RecipeDetail,
  type Tag,
} from "@/lib/recipe";
import { createClient } from "@/lib/supabase/client";

type Photo = { key: string; path: string } | { key: string; file: File; preview: string };

const field = "rounded-[10px] border border-[#D6D3CC] bg-background px-3.5 text-[15px] placeholder:text-[#8A857C]";
const addButton = "h-11 rounded-[10px] border border-dashed border-[#C9C5BD] text-sm text-ink-2";

function extOf(file: File) {
  return file.type === "image/png" ? "png" : file.type === "image/webp" ? "webp" : "jpg";
}

export function RecipeForm({ tags, recipe }: { tags: Tag[]; recipe?: RecipeDetail }) {
  const router = useRouter();
  const [recipeId, setRecipeId] = useState(recipe?.id);
  const [title, setTitle] = useState(recipe?.title ?? "");
  const [description, setDescription] = useState(recipe?.description ?? "");
  const [servings, setServings] = useState(recipe?.servings ?? 2);
  const [cookMinutes, setCookMinutes] = useState(recipe?.cookMinutes ? String(recipe.cookMinutes) : "");
  const [difficulty, setDifficulty] = useState<Difficulty>(recipe?.difficulty ?? "easy");
  const [tagIds, setTagIds] = useState<number[]>(recipe?.tags.map((t) => t.id) ?? []);
  const [ingredients, setIngredients] = useState<string[]>(recipe?.ingredients ?? [""]);
  const [steps, setSteps] = useState<string[]>(recipe?.steps ?? [""]);
  const [videoUrl, setVideoUrl] = useState(recipe?.videoUrl ?? "");
  const [photos, setPhotos] = useState<Photo[]>(
    recipe?.imagePaths.map((path) => ({ key: path, path })) ?? [],
  );
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const fileInput = useRef<HTMLInputElement>(null);

  // 미리보기용 object URL 정리
  const photosRef = useRef(photos);
  useEffect(() => {
    photosRef.current = photos;
  }, [photos]);
  useEffect(
    () => () => photosRef.current.forEach((p) => "preview" in p && URL.revokeObjectURL(p.preview)),
    [],
  );

  function addFiles(list: FileList | null) {
    if (!list) return;
    const room = LIMITS.imagesMax - photos.length;
    const accepted: Photo[] = [];
    for (const file of Array.from(list)) {
      if (!(IMAGE_TYPES as readonly string[]).includes(file.type)) {
        setError("JPG, PNG, WebP 사진만 올릴 수 있어요");
        continue;
      }
      if (file.size > LIMITS.imageBytesMax) {
        setError("사진은 한 장에 5MB까지 올릴 수 있어요");
        continue;
      }
      if (accepted.length >= room) {
        setError(`사진은 ${LIMITS.imagesMax}장까지 올릴 수 있어요`);
        break;
      }
      accepted.push({ key: crypto.randomUUID(), file, preview: URL.createObjectURL(file) });
    }
    setPhotos((prev) => [...prev, ...accepted]);
  }

  function removePhoto(key: string) {
    setPhotos((prev) => {
      const target = prev.find((p) => p.key === key);
      if (target && "preview" in target) URL.revokeObjectURL(target.preview);
      return prev.filter((p) => p.key !== key);
    });
  }

  function makeCover(key: string) {
    setPhotos((prev) => [...prev.filter((p) => p.key === key), ...prev.filter((p) => p.key !== key)]);
  }

  const updateAt = (list: string[], set: (v: string[]) => void, i: number, v: string) =>
    set(list.map((x, j) => (j === i ? v : x)));
  const removeAt = (list: string[], set: (v: string[]) => void, i: number) =>
    set(list.length > 1 ? list.filter((_, j) => j !== i) : [""]);

  function submit(e: React.FormEvent) {
    e.preventDefault();
    const input = {
      title,
      description,
      servings,
      cookMinutes: cookMinutes ? Number(cookMinutes) : null,
      difficulty,
      tagIds,
      ingredients,
      steps,
      videoUrl,
    };
    const checked = validateRecipe(input);
    if (!checked.ok) {
      setError(checked.error);
      return;
    }
    setError(null);

    startTransition(async () => {
      const saved = await saveRecipe(input, recipeId);
      if (!saved.ok) {
        setError(saved.error);
        return;
      }
      // 사진 업로드 중 실패해도 다시 누르면 같은 레시피를 수정하도록 id를 기억한다
      setRecipeId(saved.id);

      const supabase = createClient();
      const paths: string[] = [];
      const uploaded: Photo[] = [];
      for (const p of photos) {
        if ("path" in p) {
          paths.push(p.path);
          uploaded.push(p);
          continue;
        }
        const path = `${saved.id}/${crypto.randomUUID()}.${extOf(p.file)}`;
        const { error: upErr } = await supabase.storage
          .from(IMAGE_BUCKET)
          .upload(path, p.file, { contentType: p.file.type, upsert: false });
        if (upErr) {
          setError("사진을 올리지 못했어요. 다시 시도해 주세요");
          return;
        }
        paths.push(path);
        uploaded.push({ key: p.key, path });
      }
      setPhotos(uploaded);

      const imgs = await setRecipeImages(saved.id, paths);
      if (!imgs.ok) {
        setError(imgs.error);
        return;
      }
      router.push(`/recipes/${saved.id}`);
      router.refresh();
    });
  }

  const isEdit = Boolean(recipe);

  return (
    <form onSubmit={submit} noValidate className="mx-auto flex w-full max-w-md flex-1 flex-col">
      <header className="sticky top-0 z-10 flex h-14 items-center justify-between border-b border-line-soft bg-background px-2">
        <Link
          href={recipe ? `/recipes/${recipe.id}` : "/"}
          aria-label="닫기"
          className="flex size-11 items-center justify-center"
        >
          <CloseIcon size={22} />
        </Link>
        <h1 className="text-[17px] font-semibold">{isEdit ? "레시피 수정" : "레시피 작성"}</h1>
        <span className="w-11" />
      </header>

      <div className="flex flex-col gap-6 px-5 pb-32 pt-5">
        <div className="flex flex-col gap-2">
          <span className="text-sm font-semibold">
            사진 <span className="font-normal text-muted">· 최대 {LIMITS.imagesMax}장, 첫 장이 대표 사진</span>
          </span>
          <div className="flex gap-2 overflow-x-auto pb-1">
            <button
              type="button"
              onClick={() => fileInput.current?.click()}
              disabled={photos.length >= LIMITS.imagesMax}
              className="flex size-20 shrink-0 flex-col items-center justify-center gap-0.5 rounded-[10px] border-[1.5px] border-dashed border-[#C9C5BD] bg-[#FAFAF8] text-xs text-muted disabled:opacity-50"
            >
              <ImageIcon size={22} />
              {photos.length}/{LIMITS.imagesMax}
              <span className="sr-only">사진 추가</span>
            </button>
            <input
              ref={fileInput}
              type="file"
              accept={IMAGE_TYPES.join(",")}
              multiple
              hidden
              onChange={(e) => {
                addFiles(e.target.files);
                e.target.value = "";
              }}
            />
            {photos.map((p, i) => (
              <div key={p.key} className="relative size-20 shrink-0 overflow-hidden rounded-[10px] bg-surface">
                {/* 업로드 전 미리보기(blob:)도 보여야 해서 next/image 대신 img 를 쓴다 */}
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={"path" in p ? imageUrl(p.path) : p.preview}
                  alt={`사진 ${i + 1}`}
                  className="size-full object-cover"
                />
                <button
                  type="button"
                  onClick={() => removePhoto(p.key)}
                  aria-label={`사진 ${i + 1} 빼기`}
                  className="absolute right-0.5 top-0.5 flex size-7 items-center justify-center rounded-full bg-ink/70 text-white"
                >
                  <CloseIcon size={14} />
                </button>
                {i === 0 ? (
                  <span className="absolute inset-x-0 bottom-0 bg-ink/70 py-0.5 text-center text-[11px] text-white">대표</span>
                ) : (
                  <button
                    type="button"
                    onClick={() => makeCover(p.key)}
                    className="absolute inset-x-0 bottom-0 bg-ink/50 py-0.5 text-center text-[11px] text-white"
                  >
                    대표로
                  </button>
                )}
              </div>
            ))}
          </div>
        </div>

        <div className="flex flex-col gap-2">
          <label htmlFor="title" className="text-sm font-semibold">
            제목 <span className="text-accent">*</span>
          </label>
          <input
            id="title"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            maxLength={LIMITS.titleMax}
            required
            className={`${field} h-12`}
          />
        </div>

        <div className="flex flex-col gap-2">
          <label htmlFor="description" className="text-sm font-semibold">
            소개
          </label>
          <textarea
            id="description"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            rows={3}
            maxLength={LIMITS.descriptionMax}
            placeholder="어떤 요리인지 짧게 소개해 주세요"
            className={`${field} resize-none py-3 leading-normal`}
          />
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div className="flex flex-col gap-2">
            <span id="servings-label" className="text-sm font-semibold">
              인분
            </span>
            <div
              role="group"
              aria-labelledby="servings-label"
              className="flex h-12 items-center justify-between rounded-[10px] border border-[#D6D3CC] px-1"
            >
              <button
                type="button"
                onClick={() => setServings(Math.max(LIMITS.servingsMin, servings - 1))}
                aria-label="인분 줄이기"
                className="size-10 text-xl"
              >
                −
              </button>
              <b className="text-[15px] font-semibold" aria-live="polite">
                {servings}인분
              </b>
              <button
                type="button"
                onClick={() => setServings(Math.min(LIMITS.servingsMax, servings + 1))}
                aria-label="인분 늘리기"
                className="size-10 text-xl"
              >
                +
              </button>
            </div>
          </div>
          <div className="flex flex-col gap-2">
            <label htmlFor="cook-minutes" className="text-sm font-semibold">
              조리시간
            </label>
            <div className="flex h-12 items-center gap-1.5 rounded-[10px] border border-[#D6D3CC] px-3.5">
              <input
                id="cook-minutes"
                type="number"
                inputMode="numeric"
                min={1}
                max={LIMITS.cookMinutesMax}
                value={cookMinutes}
                onChange={(e) => setCookMinutes(e.target.value)}
                className="w-full min-w-0 text-[15px] outline-none"
              />
              <span className="text-sm text-muted">분</span>
            </div>
          </div>
        </div>

        <fieldset className="flex flex-col gap-2">
          <legend className="mb-2 text-sm font-semibold">난이도</legend>
          <div className="grid grid-cols-3 rounded-[10px] bg-surface p-1">
            {DIFFICULTIES.map((d) => (
              <label
                key={d}
                className={`flex h-10 cursor-pointer items-center justify-center rounded-lg text-sm has-focus-visible:outline-2 ${
                  difficulty === d ? "bg-background font-semibold text-ink shadow-sm" : "text-muted"
                }`}
              >
                <input
                  type="radio"
                  name="difficulty"
                  value={d}
                  checked={difficulty === d}
                  onChange={() => setDifficulty(d)}
                  className="sr-only"
                />
                {DIFFICULTY_LABEL[d]}
              </label>
            ))}
          </div>
        </fieldset>

        <fieldset className="flex flex-col gap-2">
          <legend className="mb-2 text-sm font-semibold">
            태그 <span className="font-normal text-muted">· 여러 개 고를 수 있어요</span>
          </legend>
          <div className="flex flex-wrap gap-2">
            {tags.map((t) => {
              const on = tagIds.includes(t.id);
              return (
                <label
                  key={t.id}
                  className={`flex h-9 cursor-pointer items-center rounded-full border px-3.5 text-sm has-focus-visible:outline-2 ${
                    on ? "border-accent bg-accent-soft font-semibold text-accent-ink" : "border-[#D6D3CC] bg-background"
                  }`}
                >
                  <input
                    type="checkbox"
                    checked={on}
                    onChange={() => setTagIds(on ? tagIds.filter((x) => x !== t.id) : [...tagIds, t.id])}
                    className="sr-only"
                  />
                  {t.name}
                </label>
              );
            })}
          </div>
        </fieldset>

        <fieldset className="flex flex-col gap-2">
          <legend className="mb-2 text-sm font-semibold">
            재료 <span className="text-accent">*</span>
          </legend>
          {ingredients.map((v, i) => (
            <div key={i} className="flex items-center gap-2">
              <input
                value={v}
                onChange={(e) => updateAt(ingredients, setIngredients, i, e.target.value)}
                aria-label={`재료 ${i + 1}`}
                enterKeyHint="next"
                onKeyDown={(e) => {
                  // Enter 로 다음 재료 칸으로 넘어간다 (마지막 칸이면 새 칸 추가). 한글 조합 중에는 무시한다.
                  if (e.key !== "Enter" || e.nativeEvent.isComposing) return;
                  e.preventDefault();
                  const form = e.currentTarget.form;
                  if (i === ingredients.length - 1) {
                    if (!v.trim() || ingredients.length >= LIMITS.ingredientsMax) return;
                    setIngredients([...ingredients, ""]);
                  }
                  requestAnimationFrame(() =>
                    form?.querySelector<HTMLInputElement>(`input[aria-label="재료 ${i + 2}"]`)?.focus(),
                  );
                }}
                placeholder="예) 돼지 앞다리살 200g"
                className={`${field} h-[46px] min-w-0 flex-1`}
              />
              <button
                type="button"
                onClick={() => removeAt(ingredients, setIngredients, i)}
                aria-label={`재료 ${i + 1} 지우기`}
                className="flex size-11 items-center justify-center text-muted"
              >
                <CloseIcon size={18} />
              </button>
            </div>
          ))}
          {ingredients.length < LIMITS.ingredientsMax && (
            <button type="button" onClick={() => setIngredients([...ingredients, ""])} className={addButton}>
              + 재료 추가
            </button>
          )}
        </fieldset>

        <fieldset className="flex flex-col gap-2">
          <legend className="mb-2 text-sm font-semibold">
            조리 순서 <span className="text-accent">*</span>
          </legend>
          {steps.map((v, i) => (
            <div key={i} className="flex gap-2.5">
              <span className="mt-2.5 flex size-7 shrink-0 items-center justify-center rounded-full bg-ink text-[13px] font-semibold text-white">
                {i + 1}
              </span>
              <textarea
                value={v}
                onChange={(e) => updateAt(steps, setSteps, i, e.target.value)}
                aria-label={`조리 순서 ${i + 1}`}
                rows={2}
                className={`${field} min-w-0 flex-1 resize-none py-3 leading-normal`}
              />
              <button
                type="button"
                onClick={() => removeAt(steps, setSteps, i)}
                aria-label={`조리 순서 ${i + 1} 지우기`}
                className="flex size-11 items-center justify-center self-center text-muted"
              >
                <CloseIcon size={18} />
              </button>
            </div>
          ))}
          {steps.length < LIMITS.stepsMax && (
            <button type="button" onClick={() => setSteps([...steps, ""])} className={addButton}>
              + 순서 추가
            </button>
          )}
        </fieldset>

        <div className="flex flex-col gap-2">
          <label htmlFor="video" className="text-sm font-semibold">
            유튜브 링크
          </label>
          <input
            id="video"
            type="url"
            inputMode="url"
            value={videoUrl}
            onChange={(e) => setVideoUrl(e.target.value)}
            placeholder="https://youtu.be/..."
            aria-describedby="video-help"
            className={`${field} h-12`}
          />
          <span id="video-help" className="text-xs text-muted">
            youtube.com, youtu.be 주소만 넣을 수 있어요
          </span>
        </div>
      </div>

      <div className="fixed inset-x-0 bottom-0 z-10 border-t border-line-soft bg-background px-5 pb-[calc(24px+env(safe-area-inset-bottom))] pt-3">
        <div className="mx-auto flex max-w-md flex-col gap-2">
          {error && (
            <p role="alert" className="text-[13px] text-danger">
              {error}
            </p>
          )}
          <button
            type="submit"
            disabled={pending}
            className="h-[52px] rounded-xl bg-accent text-base font-semibold text-white disabled:opacity-60"
          >
            {pending ? "저장하는 중…" : isEdit ? "수정 완료" : "레시피 올리기"}
          </button>
        </div>
      </div>
    </form>
  );
}
