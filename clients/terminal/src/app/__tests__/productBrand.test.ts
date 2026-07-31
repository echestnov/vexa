import { describe, expect, it } from "vitest";
import {
  isAlloyBrandingEnabled,
  productName,
  terminalName,
} from "../productBrand";

describe("ALLOY product branding", () => {
  it.each([undefined, "", "0", "true", "yes", "2"])(
    "keeps Vexa for %s",
    (raw) => {
      expect(isAlloyBrandingEnabled(raw)).toBe(false);
      expect(productName(raw)).toBe("Vexa");
      expect(terminalName(raw)).toBe("Vexa Terminal");
    },
  );

  it("enables Alloy.Meeting only for trimmed exact one", () => {
    expect(isAlloyBrandingEnabled(" 1 ")).toBe(true);
    expect(productName(" 1 ")).toBe("Alloy.Meeting");
    expect(terminalName(" 1 ")).toBe("Alloy.Meeting Terminal");
  });
});
