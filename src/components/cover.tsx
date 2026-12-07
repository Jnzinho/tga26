import Image from "next/image";
import type { Nominee } from "@/lib/types";

function initials(title: string) {
  return title
    .split(/\s+/)
    .filter((word) => /^[\p{L}\p{N}]/u.test(word))
    .slice(0, 2)
    .map((word) => word[0].toUpperCase())
    .join("");
}

export function Cover({ nominee, className = "" }: { nominee: Nominee; className?: string }) {
  if (nominee.image) {
    return (
      <Image
        src={nominee.image}
        alt=""
        width={300}
        height={450}
        unoptimized
        className={`pixelated h-full w-full object-cover ${className}`}
      />
    );
  }
  return (
    <div className={`grid h-full w-full place-items-center bg-raised font-mono text-5xl text-ink-3 ${className}`}>
      {initials(nominee.title)}
    </div>
  );
}
