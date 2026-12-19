import { BadRequestException } from "@nestjs/common";
import { CampaignProgress, mergeProgress, MissionProgress, validateProgress } from "./progress";

function result(overrides: Partial<MissionProgress> = {}): MissionProgress {
  return { stars: 1, bestRemainingMs: 1000, fossils: ["f1"], core: false, ...overrides };
}

describe("campaign progress", () => {
  it("keeps all 100 missions and three difficulties independent", () => {
    const campaign: CampaignProgress = {};
    for (let id = 1; id <= 100; id += 1) {
      campaign[id] = {
        adventure: result(),
        classic: result({ stars: 2 }),
        expert: result({ stars: 3 }),
      };
    }
    expect(validateProgress(campaign)).toEqual(campaign);
  });

  it.each([
    null,
    [],
    { "0": {} },
    { "01": {} },
    { "101": {} },
    { "1": { impossible: result() } },
    { "1": { classic: result({ stars: -1 }) } },
    { "1": { classic: result({ stars: 4 }) } },
    { "1": { classic: result({ stars: 1.5 }) } },
    { "1": { classic: result({ bestRemainingMs: Number.NaN }) } },
    { "1": { classic: result({ bestRemainingMs: -1 }) } },
    { "1": { classic: result({ bestRemainingMs: 3_600_001 }) } },
    { "1": { classic: result({ fossils: ["f4"] }) } },
    { "1": { classic: result({ fossils: ["f1", "f2", "f3", "f1"] }) } },
    { "1": { classic: { ...result(), injected: true } } },
    { "1": { classic: { ...result(), core: "false" } } },
    JSON.parse('{"__proto__":{"classic":{}}}'),
    JSON.parse('{"1":{"__proto__":{}}}'),
  ])("rejects malformed or out-of-campaign input %#", (input: unknown) => {
    expect(() => validateProgress(input)).toThrow(BadRequestException);
  });

  it("canonicalizes duplicate fossil IDs", () => {
    expect(validateProgress({ "1": { classic: result({ fossils: ["f2", "f1", "f1"] }) } }))
      .toEqual({ "1": { classic: result({ fossils: ["f1", "f2"] }) } });
  });

  it("merges improvements without regressing achievements or mutating either input", () => {
    const original = { "1": { classic: result({ stars: 3, core: true }) } };
    const incoming = {
      "1": { classic: result({ stars: 1, bestRemainingMs: 2000, fossils: ["f2", "f3"] }) },
      "100": { expert: result() },
    };
    const snapshot = structuredClone(original);
    const merged = mergeProgress(original, incoming);
    expect(merged["1"].classic).toEqual(result({
      stars: 3,
      bestRemainingMs: 2000,
      fossils: ["f1", "f2", "f3"],
      core: true,
    }));
    expect(merged["100"].expert).toEqual(result());
    expect(original).toEqual(snapshot);
    expect(incoming["1"].classic.fossils).toEqual(["f2", "f3"]);
  });

  it("is idempotent, commutative, and associative for offline retries in any order", () => {
    const a = { "1": { adventure: result() } };
    const b = { "1": { adventure: result({ stars: 2, fossils: ["f2"] }) } };
    const c = { "1": { adventure: result({ bestRemainingMs: 2000, fossils: ["f3"], core: true }) } };
    expect(mergeProgress(a, a)).toEqual(a);
    expect(mergeProgress(a, b)).toEqual(mergeProgress(b, a));
    expect(mergeProgress(mergeProgress(a, b), c)).toEqual(mergeProgress(a, mergeProgress(b, c)));
  });
});
