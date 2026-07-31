import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { defaultBotName } from "../defaultBotName";

describe("defaultBotName", () => {
  beforeEach(() => {
    delete process.env.NEXT_PUBLIC_DEFAULT_BOT_NAME;
    delete process.env.NEXT_PUBLIC_ALLOY_BRANDING;
  });

  afterEach(() => {
    delete process.env.NEXT_PUBLIC_DEFAULT_BOT_NAME;
    delete process.env.NEXT_PUBLIC_ALLOY_BRANDING;
  });

  it('returns "Vexa" when env is unset', () => {
    expect(defaultBotName()).toBe("Vexa");
  });

  it('returns "Alloy.Meeting" only for exact branded mode', () => {
    process.env.NEXT_PUBLIC_ALLOY_BRANDING = "1";
    expect(defaultBotName()).toBe("Alloy.Meeting");

    for (const raw of ["0", "true", "yes", "2"]) {
      process.env.NEXT_PUBLIC_ALLOY_BRANDING = raw;
      expect(defaultBotName()).toBe("Vexa");
    }
  });

  it("reads explicit override at call time in either brand mode", () => {
    expect(defaultBotName()).toBe("Vexa");
    process.env.NEXT_PUBLIC_ALLOY_BRANDING = "1";
    expect(defaultBotName()).toBe("Alloy.Meeting");
    process.env.NEXT_PUBLIC_DEFAULT_BOT_NAME = "MyBot";
    expect(defaultBotName()).toBe("MyBot");
    delete process.env.NEXT_PUBLIC_DEFAULT_BOT_NAME;
    expect(defaultBotName()).toBe("Alloy.Meeting");
  });

  it("trims explicit override whitespace", () => {
    process.env.NEXT_PUBLIC_DEFAULT_BOT_NAME = "  Assistant  ";
    expect(defaultBotName()).toBe("Assistant");
  });
});
