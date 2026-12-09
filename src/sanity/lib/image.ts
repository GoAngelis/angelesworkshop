import { createImageUrlBuilder, type SanityImageSource } from "@sanity/image-url";
import { dataset, projectId } from "../env";

const builder = createImageUrlBuilder({ projectId, dataset });

export const urlFor = (source: SanityImageSource) => builder.image(source);

// Προσθέτει πλάτος και αυτόματο format (webp/avif) σε ένα URL εικόνας του Sanity,
// ώστε να μην κατεβαίνουν οι εικόνες στο πλήρες μέγεθος.
export function sized(url: string | null | undefined, width: number): string | null {
  if (!url) return null;
  if (!url.includes("cdn.sanity.io")) return url;
  const sep = url.includes("?") ? "&" : "?";
  return `${url}${sep}w=${width}&fit=max&auto=format`;
}
