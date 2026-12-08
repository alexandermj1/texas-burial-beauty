import { describe, expect, it } from "vitest";
import { csvSafeCell } from "@/lib/csvSafeCell";
import { escHtml, neutralizeFormula, safeUploadType } from "../../supabase/functions/_shared/safeOutput";

describe("public text cannot run as a spreadsheet formula", () => {
  it("neutralises formula-style names in staff exports", () => {
    expect(csvSafeCell('=HYPERLINK("http://evil","x")')).toBe(`'=HYPERLINK(""http://evil"",""x"")`);
    expect(csvSafeCell("@SUM(A1)")).toBe("'@SUM(A1)");
    expect(neutralizeFormula("+cmd|' /C calc'!A0")).toBe("'+cmd|' /C calc'!A0");
  });
  it("leaves ordinary values, amounts and phone numbers unchanged", () => {
    expect(csvSafeCell("Mary O'Brien")).toBe("Mary O'Brien");
    expect(csvSafeCell(-250)).toBe("-250");
    expect(neutralizeFormula("+1 (214) 230-4740")).toBe("+1 (214) 230-4740");
  });
});

describe("public text cannot inject markup or runnable files", () => {
  it("escapes markup in names placed in team emails", () => {
    expect(escHtml('<img src=x onerror="a()">')).toBe("&lt;img src=x onerror=&quot;a()&quot;&gt;");
  });
  it("stores page or script uploads as plain downloads, keeping documents and photos", () => {
    expect(safeUploadType("text/html")).toBe("application/octet-stream");
    expect(safeUploadType("image/svg+xml")).toBe("application/octet-stream");
    expect(safeUploadType("application/pdf")).toBe("application/pdf");
    expect(safeUploadType("image/heic")).toBe("image/heic");
    expect(safeUploadType("", "application/pdf")).toBe("application/pdf");
  });
});
