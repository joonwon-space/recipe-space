import Image from "next/image";
import { imageUrl } from "@/lib/recipe";

/** 레시피 사진. 사진이 없으면 같은 크기의 빈 자리를 보여준다. */
export function RecipeCover({
  path,
  alt,
  sizes,
  className = "",
  priority,
}: {
  path: string | null;
  alt: string;
  sizes: string;
  className?: string;
  priority?: boolean;
}) {
  return (
    <div className={`relative overflow-hidden bg-surface ${className}`}>
      {path ? (
        <Image src={imageUrl(path)} alt={alt} fill sizes={sizes} className="object-cover" priority={priority} />
      ) : (
        <span className="absolute inset-0 flex items-center justify-center text-xs text-muted">사진 없음</span>
      )}
    </div>
  );
}
