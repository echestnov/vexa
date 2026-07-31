import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const SRC = join(__dirname, "..", "..");
const SURFACES: Array<{ path: string; forbidden: string[] }> = [
  {
    path: "app/AuthGate.tsx",
    forbidden: ['alt="Vexa"', "Vexa Terminal", "This Vexa instance"],
  },
  {
    path: "app/App.tsx",
    forbidden: ["Continue to Vexa"],
  },
  {
    path: "app/layout.tsx",
    forbidden: ["Vexa Terminal", "Vexa's meeting-bot"],
  },
  {
    path: "workbench/Workbench.tsx",
    forbidden: ['alt="Vexa"', ">Vexa <"],
  },
  {
    path: "surfaces/apiClient.ts",
    forbidden: ["Vexa server"],
  },
  {
    path: "surfaces/meeting.tsx",
    forbidden: ["Vexa bot"],
  },
  {
    path: "surfaces/meetingsOnboarding.tsx",
    forbidden: ["Vexa reads your calendar"],
  },
];

describe("ALLOY product-brand surfaces", () => {
  it.each(SURFACES)(
    "$path resolves product copy through the shared brand owner",
    ({ path, forbidden }) => {
      const source = readFileSync(join(SRC, path), "utf8");
      expect(source).toContain("productBrand");
      for (const literal of forbidden) {
        expect(source).not.toContain(literal);
      }
    },
  );
});
