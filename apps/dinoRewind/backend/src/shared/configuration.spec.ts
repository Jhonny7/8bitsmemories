import { corsOrigins } from "./configuration";

describe("CORS allowlist", () => {
  it("closes cross-origin access when no origins are configured", () => {
    expect(corsOrigins(undefined)).toBe(false);
    expect(corsOrigins("   ")).toBe(false);
  });

  it("accepts explicit web and native application origins", () => {
    expect(corsOrigins("http://localhost:5173, capacitor://localhost")).toEqual([
      "http://localhost:5173",
      "capacitor://localhost",
    ]);
  });

  it("refuses wildcard origins", () => {
    expect(() => corsOrigins("*")).toThrow("CORS_EXPLICIT_ORIGINS_REQUIRED");
  });
});
