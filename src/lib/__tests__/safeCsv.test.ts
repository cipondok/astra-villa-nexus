import { describe, expect, it } from "vitest";
import { csvCell, csvRow } from "../safeCsv";

describe("safe spreadsheet exports", () => {
  for (const value of ['=HYPERLINK("https://example.test")', '+SUM(1,2)', '-2+3', '@SUM(1,2)', '  =1+1', '\t=1+1', '\r=1+1', '\n=1+1']) {
    it(`neutralizes formula input ${JSON.stringify(value)}`, () => {
      expect(csvCell(value).startsWith('"\'')).toBe(true);
    });
  }
  it("escapes quotes, commas and line breaks as a single cell", () => {
    expect(csvCell('Villa, "Ocean"\nBali')).toBe('"Villa, ""Ocean""\nBali"');
  });
  it("preserves numeric amounts and handles missing data", () => {
    expect(csvRow([125000000, -3, null, "Bali"])).toBe('"125000000","-3","","Bali"');
  });
});