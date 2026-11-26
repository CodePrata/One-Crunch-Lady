import { expect, test } from "@playwright/test";
import { createProductSlug, normalizeProductName } from "./product-slug";

test.describe("createProductSlug", () => {
  test("slugifies the name and appends the suffix", () => {
    expect(createProductSlug("Classic Crunch (200g)", "3f9a1c2e")).toBe(
      "classic-crunch-200g-3f9a1c2e"
    );
  });

  test("never collides with a bare name-only slug like 'test'", () => {
    const slug = createProductSlug("Test");
    expect(slug).toMatch(/^test-[0-9a-f]{8}$/);
    expect(slug).not.toBe("test");
  });

  test("generates a different suffix on each call", () => {
    const slugs = new Set(Array.from({ length: 50 }, () => createProductSlug("Test")));
    expect(slugs.size).toBe(50);
  });

  test("falls back to 'product' when nothing slug-safe is left", () => {
    expect(createProductSlug("🍪🍪", "abcd1234")).toBe("product-abcd1234");
    expect(createProductSlug("  ---  ", "abcd1234")).toBe("product-abcd1234");
  });

  test("caps the base at 60 characters with no trailing dash", () => {
    const slug = createProductSlug(`${"a".repeat(59)} bbbbbb`, "abcd1234");
    const base = slug.slice(0, -"-abcd1234".length);
    expect(base.length).toBeLessThanOrEqual(60);
    expect(base.endsWith("-")).toBe(false);
  });
});

test.describe("normalizeProductName", () => {
  test("ignores case, outer spaces and repeated inner spaces", () => {
    expect(normalizeProductName("  Nutty Crunch Protein Bar  (5 pcs) ")).toBe(
      normalizeProductName("nutty crunch protein bar (5 PCS)")
    );
  });
});
