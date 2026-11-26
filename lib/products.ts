import { unstable_cache } from "next/cache";
import { createClient } from "@/lib/supabase/server";

export const PRODUCTS_CACHE_TAG = "products";

export interface CatalogProduct {
  id: string;
  name: string;
  description: string;
  price: number;
  imageUrl: string | null;
  category: string | null;
  ingredients: string[];
  isAvailable: boolean;
  discountType: "PERCENT" | "FIXED" | null;
  discountValue: number | null;
}

interface ProductRow {
  id: string;
  name: string;
  slug: string;
  description: string;
  price: number;
  image_url: string | null;
  category: string | null;
  ingredients: string | null;
  is_available: boolean;
  discount_type: "PERCENT" | "FIXED" | null;
  discount_value: number | null;
}

function parseIngredients(ingredients: string | null): string[] {
  if (!ingredients) {
    return [];
  }

  return ingredients
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);
}

async function fetchCatalogProducts(): Promise<CatalogProduct[]> {
  // Same service-role client used elsewhere on public pages (see
  // lib/supabase/server.ts's layering notes) - it bypasses RLS, so
  // is_available filtering happens here, not in a policy.
  const supabase = createClient();
  const { data, error } = await supabase
    .from("products")
    .select(
      "id,name,slug,description,price,image_url,category,ingredients,is_available,discount_type,discount_value,created_at"
    )
    .eq("is_available", true)
    .order("created_at", { ascending: false });

  if (error) {
    // Full detail stays server-side; app/error.tsx only ever shows the
    // customer a generic message plus the digest, never this text.
    console.error("Failed to load products", error);
    throw new Error("Failed to load products.");
  }

  const products = (data ?? []) as ProductRow[];

  return products.map((product) => ({
    id: product.id,
    name: product.name,
    description: product.description,
    price: product.price,
    imageUrl: product.image_url,
    category: product.category,
    ingredients: parseIngredients(product.ingredients),
    isAvailable: product.is_available,
    discountType: product.discount_type,
    discountValue: product.discount_value,
  }));
}

/**
 * The one product read shared by the storefront layout (cart shell:
 * bubble/drawer/toast) and every page under app/(storefront) - a single
 * cached call serves all of them instead of each page re-querying
 * Supabase.
 *
 * Freshness comes from the admin: every product mutation calls
 * revalidateTag(PRODUCTS_CACHE_TAG) (app/actions/admin.ts), which
 * refreshes every storefront page at once. The 1-day timer is only a
 * backstop for edits made directly in Supabase. It was 60s, but in Next 14
 * a timed unstable_cache window also becomes the timer for every page
 * that reads it (this layout read covers /story, /contact and /cart too).
 * That re-rendered 7 pages about once a minute and cost Netlify function
 * credits for unchanged content. Keep the pages' `export const revalidate`
 * (and lib/banners.ts / lib/faq.ts) at the same value.
 */
export const getCatalogProducts = unstable_cache(fetchCatalogProducts, ["catalog-products"], {
  revalidate: 86400,
  tags: [PRODUCTS_CACHE_TAG],
});
