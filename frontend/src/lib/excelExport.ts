/**
 * Export utilities for downloading data as CSV/Excel
 */

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type ExportableData = Record<string, any>;

export interface ExportColumn<T> {
  header: string;
  accessor: keyof T | ((row: T) => string | number | null | undefined);
}

/**
 * Convert data array to CSV string
 */
export function toCSV<T extends ExportableData>(
  data: T[],
  columns: ExportColumn<T>[]
): string {
  // Header row
  const headers = columns.map((col) => `"${col.header}"`).join(",");

  // Data rows
  const rows = data.map((row) => {
    return columns
      .map((col) => {
        let value: unknown;
        if (typeof col.accessor === "function") {
          value = col.accessor(row);
        } else {
          value = row[col.accessor];
        }

        // Handle null/undefined
        if (value === null || value === undefined) {
          return '""';
        }

        // Convert to string and escape quotes
        const stringValue = String(value).replace(/"/g, '""');
        return `"${stringValue}"`;
      })
      .join(",");
  });

  return [headers, ...rows].join("\n");
}

/**
 * Download data as CSV file
 */
export function downloadCSV<T extends ExportableData>(
  data: T[],
  columns: ExportColumn<T>[],
  filename: string
): void {
  const csv = toCSV(data, columns);
  const blob = new Blob(["\ufeff" + csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);

  const link = document.createElement("a");
  link.href = url;
  link.download = `${filename}_${formatDateForFilename(new Date())}.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

/**
 * Format date for filename (YYYY-MM-DD_HH-mm)
 */
function formatDateForFilename(date: Date): string {
  const pad = (n: number) => n.toString().padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}_${pad(date.getHours())}-${pad(date.getMinutes())}`;
}

/**
 * Format date value for CSV export
 */
export function formatDateForExport(dateString: string | null | undefined): string {
  if (!dateString) return "";
  try {
    const date = new Date(dateString);
    return date.toLocaleString();
  } catch {
    return dateString;
  }
}

/**
 * Format array-based date (e.g., [2024, 1, 15, 10, 30, 0]) for export
 */
export function formatArrayDateForExport(timeArray: number[] | null | undefined): string {
  if (!timeArray || timeArray.length < 6) return "";
  const [year, month, day, hour, minute, second] = timeArray;
  const date = new Date(year, month - 1, day, hour, minute, second);
  return date.toLocaleString();
}

/**
 * Generic function to format data for export (auto-formats date fields)
 */
export function formatDataForExport<T extends ExportableData>(
  data: T[],
  dateFields: string[] = []
): T[] {
  return data.map((row) => {
    const formatted = { ...row };
    dateFields.forEach((field) => {
      if (formatted[field]) {
        formatted[field] = formatDateForExport(String(formatted[field]));
      }
    });
    return formatted;
  });
}

/**
 * Export data to Excel-compatible CSV
 */
export function exportToExcel<T extends ExportableData>(
  data: T[],
  filename: string,
  _sheetName?: string
): void {
  if (data.length === 0) return;

  // Get all keys from first row as columns
  const keys = Object.keys(data[0]) as (keyof T)[];
  const columns: ExportColumn<T>[] = keys.map((key) => ({
    header: String(key)
      .replace(/([A-Z])/g, " $1")
      .replace(/^./, (str) => str.toUpperCase())
      .trim(),
    accessor: key,
  }));

  downloadCSV(data, columns, filename);
}
