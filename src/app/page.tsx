import Link from "next/link";
import { TabScreen } from "@/components/bottom-nav";
import { SearchIcon, UserIcon } from "@/components/icons";
import { RecipeRow } from "@/components/recipe-row";
import { listRecipes, listTags } from "@/lib/queries";
import { getViewer } from "@/lib/viewer";

const PAGE_SIZE = 20;

function first(v: string | string[] | undefined) {
  return Array.isArray(v) ? v[0] : v;
}

export default async function Home({ searchParams }: PageProps<"/">) {
  const sp = await searchParams;
  const q = first(sp.q)?.slice(0, 50) ?? "";
  const sort = first(sp.sort) === "popular" ? "popular" : "new";
  const tagParam = Number(first(sp.tag));
  const [tags, viewer] = await Promise.all([listTags(), getViewer()]);
  const tag = tags.find((t) => t.id === tagParam);
  const shown = Math.min(Math.max(Number(first(sp.n)) || PAGE_SIZE, PAGE_SIZE), 200);
  // 한 개 더 가져와서 다음 묶음이 있는지 확인한다
  const fetched = await listRecipes({ q, tagId: tag?.id, sort, limit: shown + 1 });
  const hasMore = fetched.length > shown;
  const recipes = fetched.slice(0, shown);

  // 현재 조건을 유지한 채 하나만 바꾼 주소
  const href = (patch: Record<string, string | undefined>) => {
    const p = new URLSearchParams();
    const merged = { q: q || undefined, tag: tag ? String(tag.id) : undefined, sort: sort === "popular" ? "popular" : undefined, ...patch };
    for (const [k, v] of Object.entries(merged)) if (v) p.set(k, v);
    const s = p.toString();
    return s ? `/?${s}` : "/";
  };

  const chip = (on: boolean) =>
    `flex h-9 shrink-0 items-center rounded-full px-3.5 text-sm whitespace-nowrap ${
      on ? "bg-ink font-semibold text-white" : "bg-surface text-ink"
    }`;
  const seg = (on: boolean) =>
    `flex h-[30px] items-center rounded-lg px-3 text-[13px] ${
      on ? "bg-background font-semibold text-ink shadow-sm" : "text-muted"
    }`;

  return (
    <TabScreen>
      <header className="flex items-center justify-between px-5 pb-2 pt-4">
        <h1 className="text-xl font-bold tracking-tight">
          Recipe<span className="text-accent"> Space</span>
        </h1>
        <Link
          href="/me"
          aria-label="내 정보"
          className={`flex size-11 items-center justify-center rounded-full ${
            viewer.profile ? "bg-accent text-base font-bold text-white" : "bg-surface"
          }`}
        >
          {viewer.profile ? viewer.profile.nickname.slice(0, 1) : <UserIcon size={22} />}
        </Link>
      </header>

      <form role="search" action="/" className="px-5 pt-2">
        {tag && <input type="hidden" name="tag" value={tag.id} />}
        {sort === "popular" && <input type="hidden" name="sort" value="popular" />}
        <label className="flex h-12 items-center gap-2.5 rounded-xl bg-surface px-4 text-muted">
          <SearchIcon size={20} />
          <span className="sr-only">레시피 검색</span>
          <input
            type="search"
            name="q"
            defaultValue={q}
            maxLength={50}
            placeholder="제목이나 재료로 검색해 보세요"
            className="min-w-0 flex-1 bg-transparent text-[15px] text-ink outline-none placeholder:text-[#8A857C]"
          />
        </label>
      </form>

      <nav aria-label="태그" className="flex gap-2 overflow-x-auto px-5 pb-1 pt-3.5 [scrollbar-width:none]">
        <Link href={href({ tag: undefined })} className={chip(!tag)} aria-current={!tag ? "true" : undefined}>
          전체
        </Link>
        {tags.map((t) => (
          <Link
            key={t.id}
            href={href({ tag: String(t.id) })}
            className={chip(tag?.id === t.id)}
            aria-current={tag?.id === t.id ? "true" : undefined}
          >
            {t.name}
          </Link>
        ))}
      </nav>

      <div className="flex items-center justify-between px-5 pb-1 pt-3">
        <span className="text-sm text-muted">
          레시피 <b className="font-semibold text-ink">{recipes.length}</b>개{hasMore ? " 이상" : ""}
        </span>
        <nav aria-label="정렬" className="flex rounded-[10px] bg-surface p-[3px]">
          <Link href={href({ sort: undefined })} className={seg(sort === "new")} aria-current={sort === "new" ? "true" : undefined}>
            최신순
          </Link>
          <Link href={href({ sort: "popular" })} className={seg(sort === "popular")} aria-current={sort === "popular" ? "true" : undefined}>
            인기순
          </Link>
        </nav>
      </div>

      {recipes.length ? (
        <>
          <ul className="px-5 pt-1">
            {recipes.map((r) => (
              <RecipeRow key={r.id} recipe={r} />
            ))}
          </ul>
          {hasMore && (
            <div className="px-5 pt-4">
              <Link
                href={href({ n: String(shown + PAGE_SIZE) })}
                scroll={false}
                className="flex h-12 items-center justify-center rounded-xl border border-line text-sm font-semibold"
              >
                더 보기
              </Link>
            </div>
          )}
        </>
      ) : (
        <div className="flex flex-1 flex-col items-center justify-center gap-2 px-10 py-20 text-center">
          <p className="text-base font-semibold">{q || tag ? "찾는 레시피가 없어요" : "아직 올라온 레시피가 없어요"}</p>
          <p className="text-sm text-muted">
            {q || tag ? "다른 검색어나 태그로 찾아보세요" : "첫 레시피를 올려 보세요"}
          </p>
          {q || tag ? (
            <Link href="/" className="mt-2 flex h-11 items-center rounded-[10px] border border-line px-5 text-sm font-semibold">
              전체 보기
            </Link>
          ) : (
            <Link href="/recipes/new" className="mt-2 flex h-11 items-center rounded-[10px] bg-accent px-5 text-sm font-semibold text-white">
              레시피 올리기
            </Link>
          )}
        </div>
      )}
    </TabScreen>
  );
}
