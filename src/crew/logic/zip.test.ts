import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { crc32, zip } from "./zip";

describe("zip", () => {
  it("computes CRC-32 as zip expects", () => {
    expect(crc32(new TextEncoder().encode("hello"))).toBe(0x3610a686);
  });

  it("makes an archive that unzip reads back, folders and UTF-8 names included", () => {
    const dir = mkdtempSync(join(tmpdir(), "crew-zip-"));
    const file = join(dir, "w.zip");
    writeFileSync(file, zip([
      { path: "ws/CLAUDE.md", content: "# Where am I?\n" },
      { path: "ws/stages/01-empathise/CONTEXT.md", content: "café ✓\n" },
    ]));
    expect(execFileSync("unzip", ["-t", file]).toString()).toContain("No errors detected");
    execFileSync("unzip", ["-q", file, "-d", dir]);
    expect(readFileSync(join(dir, "ws/stages/01-empathise/CONTEXT.md"), "utf8")).toBe("café ✓\n");
  });
});
