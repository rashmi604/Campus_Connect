const FORMULA_PREFIX_PATTERN = /^[=+\-@\t\r]/;

export const sanitizeCsvCell = (value) => {
  const stringValue = value === null || value === undefined ? '' : String(value);
  const neutralized = FORMULA_PREFIX_PATTERN.test(stringValue)
    ? `'${stringValue}`
    : stringValue;
  const escaped = neutralized.replace(/"/g, '""');
  return `"${escaped}"`;
};

export const buildCsvDocument = (headers, rows) => {
  const headerLine = headers.map(sanitizeCsvCell).join(',');
  const dataLines = rows.map((row) => row.map(sanitizeCsvCell).join(','));
  return [headerLine, ...dataLines].join('\r\n');
};
