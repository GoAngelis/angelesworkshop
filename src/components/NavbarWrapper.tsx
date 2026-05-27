// src/components/NavbarWrapper.tsx
import { client } from '@/sanity/lib/client';
import ClientSideLayout from './ClientSideLayout';

interface Category {
  _id: string;
  title: string;
  slug: { current: string };
  subcategories?: Category[];
}

async function getCategories(): Promise<Category[]> {
  const query = `*[_type == "category" && !defined(parent)] | order(order asc) {
    _id,
    title,
    slug,
    "subcategories": *[_type == "category" && references(^._id)] | order(order asc) {
      _id,
      title,
      slug,
      "subcategories": *[_type == "category" && references(^._id)] | order(order asc) { 
        _id, 
        title, 
        slug 
      }
    }
  }`;

  try {
    return await client.fetch(query, {}, { next: { tags: ['categories'] } });
  } catch (err) {
    console.warn("Το Sanity δεν έχει ακόμα δεδομένα ή δομή κατηγοριών:", err);
    return [];
  }
}

export default async function NavbarWrapper({ children }: { children: React.ReactNode }) {
  const categories = await getCategories();

  return (
    // Περνάμε τις κατηγορίες σαν prop στο Client Component σου
    <ClientSideLayout initialCategories={categories}>
      {children}
    </ClientSideLayout>
  );
}