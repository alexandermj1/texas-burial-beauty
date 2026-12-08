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
