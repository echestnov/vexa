/** ALLOY: one exact-opt-in owner for user-visible product identity. */
export const UPSTREAM_PRODUCT_NAME = "Vexa" as const;
export const ALLOY_PRODUCT_NAME = "Alloy.Meeting" as const;

export function isAlloyBrandingEnabled(
  raw = process.env.NEXT_PUBLIC_ALLOY_BRANDING,
): boolean {
  return raw?.trim() === "1";
}

export function productName(
  raw = process.env.NEXT_PUBLIC_ALLOY_BRANDING,
): typeof UPSTREAM_PRODUCT_NAME | typeof ALLOY_PRODUCT_NAME {
  return isAlloyBrandingEnabled(raw)
    ? ALLOY_PRODUCT_NAME
    : UPSTREAM_PRODUCT_NAME;
}

export function terminalName(
  raw = process.env.NEXT_PUBLIC_ALLOY_BRANDING,
): string {
  return `${productName(raw)} Terminal`;
}
