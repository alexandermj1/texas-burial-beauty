// Small output-safety helpers for text that came from the public.

/** HTML-escape text before placing it in an email body. */
export const escHtml = (v: unknown): string =>
  String(v ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;");

/**
 * Stop a spreadsheet from running a cell as a formula: text starting with = or @
 * (or +/- followed by anything but a plain number or phone number) gets a leading
 * apostrophe. Ordinary values, numbers and phone numbers are left untouched.
 */
export const neutralizeFormula = (s: string): string =>
  /^[=@\t\r]/.test(s) || (/^[+-]/.test(s) && !/^[+-][\d\s().,-]*$/.test(s)) ? `'${s}` : s;

/** Never store an upload under a type a browser would run as a page or script. */
export const safeUploadType = (type: string | null | undefined, fallback = "application/octet-stream"): string => {
  const t = String(type ?? "").trim().toLowerCase();
  if (!t) return fallback;
  return /html|svg|xml|javascript|ecmascript|x-msdownload|x-sh/.test(t) ? "application/octet-stream" : t;
};

/**
 * An address typed into a public form, made safe to place inside a database
 * filter string. Anything that is not an ordinary email address becomes "",
 * so the caller simply leaves the address out of the search.
 */
export const filterEmail = (v: unknown): string => {
  const e = String(v ?? "").trim().toLowerCase();
  return /^[a-z0-9._+-]+@[a-z0-9.-]+\.[a-z]{2,}$/.test(e) ? e : "";
};

/** The ",from_email…,to_email…" part of an email_messages filter; "" when the address is not safe to search by. */
export const emailMatchClause = (v: unknown): string => {
  const e = filterEmail(v);
  return e ? `,from_email.ilike.%${e}%,to_email.ilike.%${e}%` : "";
};

/** Largest file the server will copy from a public upload into permanent storage. */
export const MAX_UPLOAD_BYTES = 50 * 1024 * 1024;
