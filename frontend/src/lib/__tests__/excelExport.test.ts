import { describe, it, expect } from "vitest";
import {
  toCSV,
  formatDateForExport,
  formatArrayDateForExport,
  formatDataForExport,
  type ExportColumn,
} from "../excelExport";

describe("excelExport module", () => {
  describe("toCSV", () => {
    it("generates CSV with headers and rows", () => {
      const data = [
        { name: "Alice", age: 30 },
        { name: "Bob", age: 25 },
      ];
      const columns: ExportColumn<typeof data[0]>[] = [
        { header: "Name", accessor: "name" },
        { header: "Age", accessor: "age" },
      ];

      const csv = toCSV(data, columns);
      const lines = csv.split("\n");

      expect(lines[0]).toBe('"Name","Age"');
      expect(lines[1]).toBe('"Alice","30"');
      expect(lines[2]).toBe('"Bob","25"');
    });

    it("handles null and undefined values", () => {
      const data = [{ name: null, value: undefined }];
      const columns: ExportColumn<typeof data[0]>[] = [
        { header: "Name", accessor: "name" },
        { header: "Value", accessor: "value" },
      ];

      const csv = toCSV(data, columns);
      expect(csv).toContain('""');
    });

    it("escapes double quotes in values", () => {
      const data = [{ name: 'She said "hello"' }];
      const columns: ExportColumn<typeof data[0]>[] = [
        { header: "Name", accessor: "name" },
      ];

      const csv = toCSV(data, columns);
      expect(csv).toContain('""hello""');
    });

    it("supports function accessors", () => {
      const data = [{ first: "John", last: "Doe" }];
      const columns: ExportColumn<typeof data[0]>[] = [
        { header: "Full Name", accessor: (row) => `${row.first} ${row.last}` },
      ];

      const csv = toCSV(data, columns);
      expect(csv).toContain('"John Doe"');
    });

    it("handles empty data array", () => {
      const columns: ExportColumn<{ name: string }>[] = [
        { header: "Name", accessor: "name" },
      ];

      const csv = toCSV([], columns);
      expect(csv).toBe('"Name"');
    });
  });

  describe("formatDateForExport", () => {
    it("formats a valid date string", () => {
      const result = formatDateForExport("2024-01-15T10:30:00Z");
      expect(result).toBeTruthy();
      expect(typeof result).toBe("string");
    });

    it("returns empty string for null", () => {
      expect(formatDateForExport(null)).toBe("");
    });

    it("returns empty string for undefined", () => {
      expect(formatDateForExport(undefined)).toBe("");
    });

    it("returns original string for invalid date", () => {
      const result = formatDateForExport("not-a-date");
      expect(typeof result).toBe("string");
    });
  });

  describe("formatArrayDateForExport", () => {
    it("formats a valid date array", () => {
      const result = formatArrayDateForExport([2024, 1, 15, 10, 30, 0]);
      expect(result).toBeTruthy();
      expect(typeof result).toBe("string");
    });

    it("returns empty string for null", () => {
      expect(formatArrayDateForExport(null)).toBe("");
    });

    it("returns empty string for undefined", () => {
      expect(formatArrayDateForExport(undefined)).toBe("");
    });

    it("returns empty string for short array", () => {
      expect(formatArrayDateForExport([2024, 1])).toBe("");
    });
  });

  describe("formatDataForExport", () => {
    it("formats date fields in data", () => {
      const data = [
        { name: "Test", createdOn: "2024-01-15T10:30:00Z", other: "value" },
      ];

      const result = formatDataForExport(data, ["createdOn"]);

      expect(result[0].name).toBe("Test");
      expect(result[0].other).toBe("value");
      expect(result[0].createdOn).not.toBe("2024-01-15T10:30:00Z"); // Should be formatted
    });

    it("leaves non-date fields unchanged", () => {
      const data = [{ name: "Test", count: 5 }];
      const result = formatDataForExport(data);

      expect(result[0]).toEqual(data[0]);
    });

    it("handles empty data", () => {
      const result = formatDataForExport([]);
      expect(result).toEqual([]);
    });

    it("handles data with no date fields specified", () => {
      const data = [{ name: "Test" }];
      const result = formatDataForExport(data);
      expect(result[0].name).toBe("Test");
    });
  });
});
