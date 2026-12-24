/**
 * Blur placeholders for the bundled demo product photos in public/demo/
 * (Unsplash originals, converted to WebP ≤1200px — see README "Images").
 * Keyed by imageUrl path so next/image can show a blurred preview while
 * the real image loads. Uploaded images get a plain background instead.
 */
const BLUR: Record<string, string> = {
  "/demo/demo-wireless-headphones.webp":
    "data:image/webp;base64,UklGRnwAAABXRUJQVlA4IHAAAACwAgCdASoQAAsAA4BaJbACdLoAEJGYKrSQshk5iAAA/u3+FXfCjP4psWqgnDCtIPARa7cSQ8zExDpvH89XXA6l9gMgBGAcCqF8unyY+THKCYujmqM5//Ktl+w+3KRfvq/ex81qSf/wYdy9yYqR4AAA",
  "/demo/demo-smart-watch.webp":
    "data:image/webp;base64,UklGRnAAAABXRUJQVlA4IGQAAADQAwCdASoQABQAPu1iqk4ppaQiMAgBMB2JaQAAXJJFg96Q0XfW+QAA/vOBOWrcH7bdqig33wm3oO0LK5WSdIs+qs3VtvPValIoKQI1XcPifhgp1AEwgqXFWLeSXWr9CyC+AAAA",
  "/demo/demo-bluetooth-speaker.webp":
    "data:image/webp;base64,UklGRmgAAABXRUJQVlA4IFwAAAAQAgCdASoQAAsAA4BaJagCdADDfFBjP2LgAP7xANcLhEfcBMlkptVHs1tDNAJ9vTlfpTbgvLMlKcmTljBZMCk3SJMr6qrnSZGsIW3feC1OZ7L9gqZ8FfoSTwAAAA==",
  "/demo/demo-cotton-t-shirt.webp":
    "data:image/webp;base64,UklGRnoAAABXRUJQVlA4IG4AAAAwAgCdASoQABAAA4BaJZwAD5XPu0Wg2BcjwAD+7bL5bXN1rPVEaEy13jJ/YpQgkv9NUQrYyIln/mhEScnUt6C9hqZufx5Sy4+EuT8dWtigYWj03Fga81qcAB59CsXTxoJLm7Fb+1cnqKOoOvWwAA==",
  "/demo/demo-steel-bottle-1l.webp":
    "data:image/webp;base64,UklGRlgAAABXRUJQVlA4IEwAAAAwAgCdASoQAAsAA4BaJZwAAudf/uwDdiYWgAD+9wcXHWjnck5x1keXItD9vs/ZEWfMmis10N3bi/rlZu+QtiDWzVveOIzST2R20AAA",
  "/demo/demo-basmati-rice-5kg.webp":
    "data:image/webp;base64,UklGRj4AAABXRUJQVlA4IDIAAADwAQCdASoQAAsAA4BaJQBOgCHef7ueKAAA/sNhbYcF4IPe6VEd0O683N4OViihpAAAAA==",
};

export function blurDataURL(imageUrl?: string | null): string | undefined {
  return imageUrl ? BLUR[imageUrl] : undefined;
}
