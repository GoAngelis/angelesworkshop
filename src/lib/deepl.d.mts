export function hasGreek(text: unknown): boolean;
export function glossaryEntries(pairs: { el?: string; en?: string }[] | null | undefined): [string, string][];
export function translateTexts(
  texts: string[],
  opts: { apiKey: string; glossary?: { el: string; en: string }[]; base?: string },
): Promise<string[]>;
export function planTranslation(
  doc: Record<string, unknown>,
  opts?: { onlyMissing?: boolean },
): { texts: string[]; toPatch(translated: string[]): Record<string, unknown> };
