import Link from "next/link";

export default function NotFound() {
  return (
    <main className="mx-auto flex w-full max-w-md flex-1 flex-col items-center justify-center gap-3 px-10 text-center">
      <h1 className="text-xl font-bold">페이지를 찾을 수 없어요</h1>
      <p className="text-sm leading-normal text-muted">삭제된 레시피이거나 주소가 잘못됐을 수 있어요.</p>
      <Link href="/" className="mt-2 flex h-11 items-center rounded-[10px] bg-ink px-5 text-sm font-semibold text-white">
        홈으로 가기
      </Link>
    </main>
  );
}
