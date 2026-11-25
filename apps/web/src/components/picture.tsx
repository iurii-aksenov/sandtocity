import type { ComponentProps } from "react";
import { preload } from "react-dom";

/**
 * An <img> whose AVIF copies come first; browsers without AVIF take the WebP of `srcSet`. The <picture> has no
 * box of its own. React does not preload an <img> inside a <picture>, so a high-priority one is preloaded here.
 */
export default function Picture({ avif, alt, ...props }: ComponentProps<"img"> & { avif?: string; alt: string }) {
  // eslint-disable-next-line @next/next/no-img-element
  const img = <img alt={alt} {...props} />;
  if (!avif) return img;
  if (props.fetchPriority === "high") {
    preload(avif.split(" ")[0], { as: "image", type: "image/avif", imageSrcSet: avif, imageSizes: props.sizes, fetchPriority: "high" });
  }
  return (
    <picture className="contents">
      <source type="image/avif" srcSet={avif} sizes={props.sizes} />
      {img}
    </picture>
  );
}
