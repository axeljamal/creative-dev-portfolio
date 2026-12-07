import { describe, expect, it } from "vitest";
import { crc32, zip } from "./zip";

// the smoke section "icm" also reads a real download back with unzip
describe("zip", () => {
  it("computes CRC-32 as zip expects", () => {
    expect(crc32(new TextEncoder().encode("hello"))).toBe(0x3610a686);
  });

  it("writes a local header per file, a central directory, and an end record that finds it", () => {
    const files = [
      { path: "ws/CLAUDE.md", content: "# Where am I?\n" },
      { path: "ws/stages/01-empathise/CONTEXT.md", content: "café ✓\n" },
    ];
    const bytes = zip(files);
    const v = new DataView(bytes.buffer);
    expect(v.getUint32(0, true)).toBe(0x04034b50);
    const end = bytes.length - 22;
    expect(v.getUint32(end, true)).toBe(0x06054b50);
    expect(v.getUint16(end + 10, true)).toBe(2);
    const cd = v.getUint32(end + 16, true);
    expect(v.getUint32(cd, true)).toBe(0x02014b50);
    // the second file's name and content come back as written, UTF-8 included
    const second = v.getUint32(cd + 46 + new TextEncoder().encode(files[0].path).length + 42, true);
    const nameLen = v.getUint16(second + 26, true), size = v.getUint32(second + 18, true);
    const dec = new TextDecoder();
    expect(dec.decode(bytes.slice(second + 30, second + 30 + nameLen))).toBe(files[1].path);
    expect(dec.decode(bytes.slice(second + 30 + nameLen, second + 30 + nameLen + size))).toBe("café ✓\n");
    expect(v.getUint16(second + 6, true) & 0x0800).toBe(0x0800);
  });
});
