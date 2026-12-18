import { describe, expect, it } from "vitest";
import { emailMatchClause, filterEmail } from "../../supabase/functions/_shared/safeOutput";

describe("addresses typed into public forms never change a database search", () => {
  it("keeps an ordinary address", () => {
    expect(filterEmail(" Jane.Doe+plots@Example.com ")).toBe("jane.doe+plots@example.com");
    expect(emailMatchClause("jane@example.com")).toBe(",from_email.ilike.%jane@example.com%,to_email.ilike.%jane@example.com%");
  });
  it("drops an address carrying search syntax", () => {
    for (const bad of ["a@b.com,from_email.ilike.%", "x%,deleted_at.is.null,to_email.ilike.%@gmail.com", "a@b.com)", 'a"@b.com', "", null]) {
      expect(filterEmail(bad)).toBe("");
      expect(emailMatchClause(bad)).toBe("");
    }
  });
});
