/** 화면 전환 중에 보이는 뼈대 */
export default function Loading() {
  return (
    <main aria-busy="true" className="mx-auto flex w-full max-w-md flex-1 flex-col gap-4 px-5 pt-6">
      <span className="sr-only">불러오는 중</span>
      <div className="h-7 w-36 animate-pulse rounded-md bg-surface" />
      <div className="h-12 animate-pulse rounded-xl bg-surface" />
      {[0, 1, 2, 3].map((i) => (
        <div key={i} className="flex gap-3.5">
          <div className="size-24 shrink-0 animate-pulse rounded-xl bg-surface" />
          <div className="flex flex-1 flex-col gap-2 pt-1">
            <div className="h-5 w-3/4 animate-pulse rounded bg-surface" />
            <div className="h-4 w-1/2 animate-pulse rounded bg-surface" />
            <div className="mt-auto h-4 w-2/3 animate-pulse rounded bg-surface" />
          </div>
        </div>
      ))}
    </main>
  );
}
