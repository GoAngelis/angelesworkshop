import "server-only";
import { sanity } from "@/sanity/lib/client";
import { sized } from "@/sanity/lib/image";
import { indexDoc, search, type IndexedDoc } from "./search-core";

// Όλα τα ερωτήματα προϊόντων για τις σελίδες. Οι τιμές επιστρέφονται ΜΟΝΟ όταν
// ο επισκέπτης είναι εγκεκριμένος πελάτης (withPrices = true).

export interface CardProduct {
  _id: string;
  title: string;
  slug: string;
  shortDesc: string | null;
  imageUrl: string | null;
  priceMin: number | null;
  priceMax: number | null;
  theme: string | null;
}

export interface Variant {
  key: string;
  title: string;
  sku: string | null;
  price: number | null;
  weight: number | null;
  dimensions: string | null;
  imageUrl: string | null;
}

export interface FullProduct extends CardProduct {
  sku: string | null;
  category: string | null;
  categorySlug: string | null;
  longDesc: unknown[] | null;
  weight: number | null;
  dimensions: string | null;
  gallery: string[];
  price: number | null;
  variants: Variant[];
}

// Τίτλοι και περιγραφές στη γλώσσα του επισκέπτη, με τα ελληνικά ως εφεδρικά
const L = {
  title: `"title": select($locale == "en" && defined(nameEn) => nameEn, name)`,
  short: `"shortDesc": select($locale == "en" && defined(shortDescriptionEn) => shortDescriptionEn, shortDescription)`,
};

const CARD = `
  _id, ${L.title}, "slug": slug.current, ${L.short},
  "imageUrl": coalesce(mainImage.asset->url, gallery[0].asset->url), theme,
  "prices": [price, ...variants[].variantPrice]
`;

type RawCard = Omit<CardProduct, "priceMin" | "priceMax" | "theme"> & {
  prices?: (number | null)[] | null;
  theme?: string | null;
};

function toCard(p: RawCard, withPrices: boolean): CardProduct {
  const valid = (p.prices ?? []).filter((x): x is number => typeof x === "number" && x > 0);
  return {
    _id: p._id,
    title: p.title,
    slug: p.slug,
    shortDesc: p.shortDesc ?? null,
    imageUrl: sized(p.imageUrl, 600),
    priceMin: withPrices && valid.length ? Math.min(...valid) : null,
    priceMax: withPrices && valid.length ? Math.max(...valid) : null,
    theme: p.theme ?? null,
  };
}

const VISIBLE = `_type == "product" && defined(slug.current)`;

export async function productsByCategory(slug: string, locale: string, withPrices: boolean) {
  const cat = await sanity.fetch<{ _id: string; title: string } | null>(
    `*[_type == "category" && slug.current == $slug][0]{
      _id, "title": select($locale == "en" && defined(titleEn) => titleEn, title)
    }`,
    { slug, locale },
  );
  if (!cat) return null;
  // Η κατηγορία και όλες οι υποκατηγορίες της (έως 3 επίπεδα)
  const ids = await sanity.fetch<string[]>(
    `*[_type == "category" && (_id == $id || parent._ref == $id || parent->parent._ref == $id || parent->parent->parent._ref == $id)]._id`,
    { id: cat._id },
  );
  const products = await sanity.fetch<RawCard[]>(
    `*[${VISIBLE} && count((categories[]._ref)[@ in $ids]) > 0] | order(name asc) { ${CARD} }`,
    { ids, locale },
  );
  return { title: cat.title, products: products.map((p) => toCard(p, withPrices)) };
}

export async function productsByTheme(theme: string, locale: string, withPrices: boolean) {
  const list = await sanity.fetch<RawCard[]>(
    `*[${VISIBLE} && theme == $theme] | order(name asc) { ${CARD} }`,
    { theme, locale },
  );
  return list.map((p) => toCard(p, withPrices));
}

export async function featuredProducts(locale: string, withPrices: boolean, count = 6) {
  // Τυχαία επιλογή από όσα έχουν φωτογραφία
  // Αν το Sanity δεν απαντήσει, η αρχική εμφανίζεται κανονικά χωρίς «Προτεινόμενα»
  const list = await sanity
    .fetch<RawCard[]>(`*[${VISIBLE} && defined(mainImage)] { ${CARD} }`, { locale })
    .catch((err) => {
      console.error("Featured products error:", err);
      return [] as RawCard[];
    });
  const shuffled = [...list].sort(() => Math.random() - 0.5).slice(0, count);
  return shuffled.map((p) => toCard(p, withPrices));
}

// ---------- Αναζήτηση ----------
// Ο κατάλογος (λίγες εκατοντάδες προϊόντα) κρατιέται στη μνήμη για 1 λεπτό και η
// αναζήτηση γίνεται εδώ, με «φωνητική» σύγκριση (βλ. search-core.ts).
type SearchRaw = RawCard & {
  name: string;
  nameEn?: string | null;
  shortDescription?: string | null;
  shortDescriptionEn?: string | null;
  searchKeywords?: string | null;
  slugText?: string | null;
  categoryTitles?: (string | null)[] | null;
  categoryTitlesEn?: (string | null)[] | null;
  skus?: (string | null)[] | null;
};

const THEME_WORDS: Record<string, string> = {
  christos: "Χριστός Christ Jesus",
  panagia: "Παναγία Θεοτόκος Virgin Mary Theotokos",
  agioi: "Άγιοι Άγιος Αγία Saints Saint",
  parastaseis: "Παραστάσεις Feasts",
};

let searchCache: { at: number; docs: SearchRaw[]; index: IndexedDoc[] } | null = null;

async function searchIndex() {
  if (searchCache && Date.now() - searchCache.at < 60_000) return searchCache;
  const docs = await sanity.fetch<SearchRaw[]>(
    `*[${VISIBLE}]{
      _id, name, nameEn, "slug": slug.current, shortDescription, shortDescriptionEn, searchKeywords, theme,
      "imageUrl": coalesce(mainImage.asset->url, gallery[0].asset->url),
      "prices": [price, ...variants[].variantPrice],
      "categoryTitles": categories[]->title,
      "categoryTitlesEn": categories[]->titleEn,
      "skus": [sku, ...variants[].variantSku]
    }`,
  );
  const index = docs.map((d) =>
    indexDoc({
      id: d._id,
      name: [d.name, d.nameEn].filter(Boolean).join(" "),
      other: [
        d.shortDescription,
        d.shortDescriptionEn,
        d.searchKeywords,
        d.slug?.replace(/-/g, " "),
        ...(d.categoryTitles ?? []),
        ...(d.categoryTitlesEn ?? []),
        d.theme ? THEME_WORDS[d.theme] : null,
      ]
        .filter(Boolean)
        .join(" "),
      skus: (d.skus ?? []).filter((x): x is string => !!x),
    }),
  );
  searchCache = { at: Date.now(), docs, index };
  return searchCache;
}

export async function searchProducts(term: string, locale: string, withPrices: boolean, limit = 60) {
  const { docs, index } = await searchIndex();
  const byId = new Map(docs.map((d) => [d._id, d]));
  const en = locale === "en";
  return search(index, term, limit).map((id) => {
    const d = byId.get(id)!;
    return toCard(
      { ...d, title: (en && d.nameEn) || d.name, shortDesc: (en && d.shortDescriptionEn) || d.shortDescription || null },
      withPrices,
    );
  });
}

export async function productBySlug(slug: string, locale: string, withPrices: boolean): Promise<FullProduct | null> {
  const p = await sanity.fetch<
    | (RawCard & {
        sku: string | null;
        category: string | null;
        categorySlug: string | null;
        longDesc: unknown[] | null;
        weight: number | null;
        dimensions: string | null;
        gallery: (string | null)[] | null;
        price: number | null;
        variants: (Omit<Variant, "price"> & { price: number | null })[] | null;
      })
    | null
  >(
    `*[${VISIBLE} && slug.current == $slug][0]{
      ${CARD}, sku, weight, dimensions, price,
      "category": select($locale == "en" && defined(categories[0]->titleEn) => categories[0]->titleEn, categories[0]->title),
      "categorySlug": categories[0]->slug.current,
      "longDesc": select($locale == "en" && count(longDescriptionEn) > 0 => longDescriptionEn, longDescription),
      "gallery": gallery[].asset->url,
      "variants": variants[]{
        "key": _key,
        "title": select($locale == "en" && defined(variantTitleEn) => variantTitleEn, variantTitle),
        "sku": variantSku, "price": variantPrice, "weight": variantWeight,
        "dimensions": variantDimensions, "imageUrl": variantImage.asset->url
      }
    }`,
    { slug, locale },
  );
  if (!p) return null;
  const card = toCard(p, withPrices);
  const imageUrl = sized(p.imageUrl, 1000);
  const gallery = [imageUrl, ...(p.gallery ?? []).map((u) => sized(u, 1000))].filter(
    (u, i, arr): u is string => !!u && arr.indexOf(u) === i,
  );
  return {
    ...card,
    imageUrl,
    sku: p.sku,
    category: p.category,
    categorySlug: p.categorySlug,
    longDesc: p.longDesc,
    weight: p.weight,
    dimensions: p.dimensions,
    gallery,
    price: withPrices ? p.price : null,
    variants: (p.variants ?? []).map((v) => ({
      ...v,
      price: withPrices ? v.price : null,
      imageUrl: sized(v.imageUrl, 1000),
    })),
  };
}

export interface MenuCategory {
  _id: string;
  title: string;
  slug: string;
  subcategories?: MenuCategory[];
}

export async function menuCategories(locale: string): Promise<MenuCategory[]> {
  const T = `"title": select($locale == "en" && defined(titleEn) => titleEn, title), "slug": slug.current`;
  return sanity
    .fetch<MenuCategory[]>(
      `*[_type == "category" && !defined(parent) && defined(slug.current)] | order(order asc) {
        _id, ${T},
        "subcategories": *[_type == "category" && parent._ref == ^._id && defined(slug.current)] | order(order asc) {
          _id, ${T},
          "subcategories": *[_type == "category" && parent._ref == ^._id && defined(slug.current)] | order(order asc) { _id, ${T} }
        }
      }`,
      { locale },
    )
    .catch((err) => {
      console.error("Menu categories error:", err);
      return [];
    });
}
