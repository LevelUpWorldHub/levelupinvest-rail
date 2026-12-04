import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

// Regression for 96f06da (fix(ci): restore compatible Vitest version):
// vitest 4.1.11 was locked against vite 5.4.21, which vitest 4 does not
// support, and CI broke. Guard: the locked vitest's vite peer is supported.
const MIN_VITE_FOR_VITEST: Record<number, number> = { 1: 5, 2: 5, 3: 5, 4: 6, 5: 6 };

function lockedVitest(lock: string): { vitest: string; vite: string } | null {
  const m = lock.match(/\n {6}vitest:\n {8}specifier: [^\n]+\n {8}version: ([0-9.]+)[^\n]*?\(vite@([0-9.]+)/);
  return m && m[1] && m[2] ? { vitest: m[1], vite: m[2] } : null;
}

function compatible(vitest: string, vite: string): boolean {
  const need = MIN_VITE_FOR_VITEST[Number(vitest.split(".")[0])];
  return need !== undefined && Number(vite.split(".")[0]) >= need;
}

describe("toolchain compatibility (covers 96f06da)", () => {
  it("locked vitest runs on the locked vite", () => {
    const got = lockedVitest(readFileSync("pnpm-lock.yaml", "utf8"));
    expect(got).not.toBeNull();
    expect(compatible(got!.vitest, got!.vite)).toBe(true);
  });

  it("rejects the pre-fix pairing and accepts supported ones", () => {
    expect(compatible("4.1.11", "5.4.21")).toBe(false);
    expect(compatible("2.1.9", "5.4.21")).toBe(true);
    expect(compatible("4.1.12", "6.4.6")).toBe(true);
    for (let major = 6; major < 12; major++) expect(compatible("4.0.0", `${major}.0.0`)).toBe(true);
    expect(compatible("99.0.0", "99.0.0")).toBe(false);
  });
});
