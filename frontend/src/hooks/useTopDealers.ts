import { useQuery } from "@tanstack/react-query";
import { apiFetch, ENDPOINTS } from "@/lib/api";

export interface TopDealer {
  dealerName: string;
  totalCalls: number;
  incomingCalls: number;
  outgoingCalls: number;
  missedCalls: number;
  activeCalls: number;
  performanceRating: string;
  lastActivity: number[] | null;
}

export interface TodaySummary {
  totalCalls: number;
  incomingCalls: number;
  outgoingCalls: number;
  missedCalls: number;
  activeConversations: number;
}

export interface DashboardSummary {
  todaySummary: TodaySummary;
  topDealers: TopDealer[];
  activeCalls: number;
  totalCallsToday: number;
  timestamp: number[] | null;
}

export const useDashboardSummary = () => {
  return useQuery<DashboardSummary>({
    queryKey: ["dashboardSummary"],
    queryFn: () => apiFetch<DashboardSummary>(ENDPOINTS.TOP_DEALERS),
    refetchInterval: 10000, // Poll every 10 seconds
  });
};

// Keep backward compatibility
export const useTopDealers = () => {
  const query = useDashboardSummary();
  return {
    ...query,
    data: query.data?.topDealers || [],
  };
};
