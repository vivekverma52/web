import { describe, it, expect } from "vitest";
import { renderHook, act } from "@testing-library/react";
import { usePagination } from "../usePagination";

describe("usePagination", () => {
  const mockData = Array.from({ length: 25 }, (_, i) => ({ id: i + 1, name: `Item ${i + 1}` }));

  it("returns first page of data with default page size", () => {
    const { result } = renderHook(() =>
      usePagination({ data: mockData, initialPageSize: 10 })
    );

    expect(result.current.paginatedData).toHaveLength(10);
    expect(result.current.currentPage).toBe(1);
    expect(result.current.pageSize).toBe(10);
    expect(result.current.totalItems).toBe(25);
    expect(result.current.totalPages).toBe(3);
  });

  it("returns correct data for first page", () => {
    const { result } = renderHook(() =>
      usePagination({ data: mockData, initialPageSize: 10 })
    );

    expect(result.current.paginatedData[0]).toEqual({ id: 1, name: "Item 1" });
    expect(result.current.paginatedData[9]).toEqual({ id: 10, name: "Item 10" });
  });

  it("navigates to next page", () => {
    const { result } = renderHook(() =>
      usePagination({ data: mockData, initialPageSize: 10 })
    );

    act(() => {
      result.current.handlePageChange(2);
    });

    expect(result.current.currentPage).toBe(2);
    expect(result.current.paginatedData[0]).toEqual({ id: 11, name: "Item 11" });
  });

  it("navigates to last page with partial data", () => {
    const { result } = renderHook(() =>
      usePagination({ data: mockData, initialPageSize: 10 })
    );

    act(() => {
      result.current.handlePageChange(3);
    });

    expect(result.current.currentPage).toBe(3);
    expect(result.current.paginatedData).toHaveLength(5);
  });

  it("clamps page number to valid range", () => {
    const { result } = renderHook(() =>
      usePagination({ data: mockData, initialPageSize: 10 })
    );

    act(() => {
      result.current.handlePageChange(100);
    });

    expect(result.current.currentPage).toBe(3); // Max page
  });

  it("clamps page number to minimum 1", () => {
    const { result } = renderHook(() =>
      usePagination({ data: mockData, initialPageSize: 10 })
    );

    act(() => {
      result.current.handlePageChange(0);
    });

    expect(result.current.currentPage).toBe(1);
  });

  it("changes page size and resets to page 1", () => {
    const { result } = renderHook(() =>
      usePagination({ data: mockData, initialPageSize: 10 })
    );

    act(() => {
      result.current.handlePageChange(2);
    });
    expect(result.current.currentPage).toBe(2);

    act(() => {
      result.current.handlePageSizeChange(5);
    });

    expect(result.current.pageSize).toBe(5);
    expect(result.current.currentPage).toBe(1);
    expect(result.current.totalPages).toBe(5);
    expect(result.current.paginatedData).toHaveLength(5);
  });

  it("handles empty data", () => {
    const { result } = renderHook(() =>
      usePagination({ data: [], initialPageSize: 10 })
    );

    expect(result.current.paginatedData).toHaveLength(0);
    expect(result.current.totalItems).toBe(0);
    expect(result.current.totalPages).toBe(0);
  });

  it("handles single item", () => {
    const { result } = renderHook(() =>
      usePagination({ data: [{ id: 1 }], initialPageSize: 10 })
    );

    expect(result.current.paginatedData).toHaveLength(1);
    expect(result.current.totalPages).toBe(1);
  });
});
