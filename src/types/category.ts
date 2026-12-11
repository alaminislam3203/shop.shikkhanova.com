export interface Category {
  id: number;
  name: string;
  name_en?: string;
  name_bn?: string;
  slug: string;
  /** Backend category image URL (from API `photo` field) */
  photo?: string | null;
  image?: { url: string; alt?: string } | null;
  isActive?: boolean;
  parent?: Category | null;
  children?: Category[] | null;
}

