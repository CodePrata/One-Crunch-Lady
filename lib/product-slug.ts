import { randomBytes } from "node:crypto";

const MAX_BASE_LENGTH = 60;
const FALLBACK_BASE = "product";

/**
 * The `products.slug` value for a new product. It must be unique (the
 * column has a UNIQUE constraint), but nothing reads it in a URL, so
 * uniqueness is guaranteed with a random suffix instead of relying on
 * the name. A slug is set once and never follows a rename, so a
 * name-only slug used to clash with an older product's leftover slug
 * (e.g. "Test" vs a product first created as "test" and renamed).
 *
 * Duplicate *visible* names are blocked separately, in the admin
 * actions.
 */
export function createProductSlug(name: string, suffix: string = randomBytes(4).toString("hex")) {
  return `${slugBase(name)}-${suffix}`;
}

function slugBase(name: string): string {
  const base = name
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .slice(0, MAX_BASE_LENGTH)
    .replace(/^-+|-+$/g, "");
  return base || FALLBACK_BASE;
}

/** How two product names are compared for the duplicate-name check. */
export function normalizeProductName(name: string): string {
  return name.trim().replace(/\s+/g, " ").toLowerCase();
}
