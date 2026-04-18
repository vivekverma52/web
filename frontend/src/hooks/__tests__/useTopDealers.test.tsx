import { describe, it, expect, vi } from "vitest";
import { renderHook, waitFor } from "@testing-library/react";
import { useDashboardSummary, useTopDealers } from "../useTopDealers";
import { createQueryWrapper } from "@/test/test-utils";

vi.mock("@/lib/api", () => ({
  apiFetch: vi.fn(),
  ENDPOINTS: {
    TOP_DEALERS: "/dashboard/summary",
  },
}));

import { apiFetch } from "@/lib/api";

const mockSummary = {
  todaySummary: {
    totalCalls: 100,
    incomingCalls: 60,
    outgoingCalls: 30,
    missedCalls: 10,
    activeConversations: 5,
  },
  topDealers: [
    {
      dealerName: "Dealer A",
      totalCalls: 50,
      incomingCalls: 30,
      outgoingCalls: 20,
      missedCalls: 5,
      activeCalls: 2,
      performanceRating: "A",
      lastActivity: [2024, 1, 15, 10, 30, 0],
    },
  ],
  activeCalls: 5,
  totalCallsToday: 100,
  timestamp: [2024, 1, 15, 10, 30, 0],
};

describe("useDashboardSummary", () => {
  it("fetches dashboard summary", async () => {
    vi.mocked(apiFetch).mockResolvedValueOnce(mockSummary);

    const { result } = renderHook(() => useDashboardSummary(), {
      wrapper: createQueryWrapper(),
    });

    await waitFor(() => {
      expect(result.current.isSuccess).toBe(true);
    });

    expect(result.current.data).toEqual(mockSummary);
    expect(result.current.data!.todaySummary.totalCalls).toBe(100);
  });
});

describe("useTopDealers", () => {
  it("returns top dealers from dashboard summary", async () => {
    vi.mocked(apiFetch).mockResolvedValueOnce(mockSummary);

    const { result } = renderHook(() => useTopDealers(), {
      wrapper: createQueryWrapper(),
    });

    await waitFor(() => {
      expect(result.current.isSuccess).toBe(true);
    });

    expect(result.current.data).toHaveLength(1);
    expect(result.current.data![0].dealerName).toBe("Dealer A");
  });

  it("returns empty array when no data", async () => {
    vi.mocked(apiFetch).mockResolvedValueOnce({
      todaySummary: { totalCalls: 0, incomingCalls: 0, outgoingCalls: 0, missedCalls: 0, activeConversations: 0 },
      topDealers: [],
      activeCalls: 0,
      totalCallsToday: 0,
      timestamp: null,
    });

    const { result } = renderHook(() => useTopDealers(), {
      wrapper: createQueryWrapper(),
    });

    await waitFor(() => {
      expect(result.current.isSuccess).toBe(true);
    });

    expect(result.current.data).toEqual([]);
  });
});
