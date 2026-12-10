import { describe, expect, it } from "vitest";
import { buildEmployeePdf } from "./pdf";
import { toCsv } from "./csv";
import { hashPassword, verifyPassword } from "./password";

describe("Employee management helpers", () => {
  it("generates a valid PDF header and EOF for employee directory export", () => {
    const pdf = buildEmployeePdf("Employees", "Test export", [
      { code: "E001", name: "Jack Thompson", department: "Fabrication", type: "full time", status: "Active", rate: "$42.50/hr" },
    ]);
    const text = pdf.toString("latin1");
    expect(text.startsWith("%PDF-1.4\n")).toBe(true);
    expect(text.includes("Jack Thompson")).toBe(true);
    expect(text.trimEnd().endsWith("%%EOF")).toBe(true);
  });

  it("escapes CSV fields properly for Excel export", () => {
    const csv = toCsv([
      ["Employee ID", "Full name", "Notes"],
      ["E001", "O'Connor, Liam", 'Said "ready"'],
    ]);
    expect(csv).toContain('"O\'Connor, Liam"');
    expect(csv).toContain('"Said ""ready"""');
  });

  it("hashes and verifies admin passwords securely", () => {
    const hash = hashPassword("Admin123!");
    expect(hash).not.toBe("Admin123!");
    expect(verifyPassword("Admin123!", hash)).toBe(true);
    expect(verifyPassword("WrongPass!", hash)).toBe(false);
  });
});
