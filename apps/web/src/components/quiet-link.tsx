"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import type { ComponentProps } from "react";

/**
 * A link that loads its page ahead only when the visitor reaches for it (pointer, touch, focus), not as soon
 * as it is on screen. The header's links are always on screen: prefetched, they pulled the map's code and
 * the Photos collage (1 MB) into every page of the site.
 */
export default function QuietLink({ href, ...rest }: Omit<ComponentProps<typeof Link>, "href" | "prefetch"> & { href: string }) {
  const router = useRouter();
  const warm = () => router.prefetch(href);
  return <Link href={href} prefetch={false} onPointerEnter={warm} onTouchStart={warm} onFocus={warm} {...rest} />;
}
