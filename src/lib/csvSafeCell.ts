/**
 * Prepare one value for a quoted CSV cell in a staff export.
 * Text typed by the public (names, email senders) must never run as a
 * spreadsheet formula: values starting with = or @ (or +/- followed by anything
 * other than a plain number or phone number) get a leading apostrophe.
 */
export const csvSafeCell = (value: unknown): string => {
  const s = String(value ?? "");
  const risky = /^[=@\t\r]/.test(s) || (/^[+-]/.test(s) && !/^[+-][\d\s().,-]*$/.test(s));
  return (risky ? `'${s}` : s).replace(/"/g, '""');
};
