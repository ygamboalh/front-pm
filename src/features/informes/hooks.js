import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { queryKeys } from '@/shared/api/queryKeys';
import {
  closeMonthlyReport,
  fetchMonthlyReportPreview,
  fetchMonthlyReports,
  fetchReportData,
  saveMonthlyGoal,
} from './api';

function useInvalidateMonthlyReports() {
  const queryClient = useQueryClient();

  return () => {
    queryClient.invalidateQueries({ queryKey: queryKeys.reports.monthly });
    queryClient.invalidateQueries({
      queryKey: queryKeys.reports.monthlyPreviewRoot,
    });
    queryClient.invalidateQueries({ queryKey: queryKeys.dashboard.overview });
  };
}

export function useReports() {
  return useQuery({
    queryKey: queryKeys.reports.all,
    queryFn: fetchReportData,
  });
}

export function useMonthlyReports() {
  return useQuery({
    queryKey: queryKeys.reports.monthly,
    queryFn: fetchMonthlyReports,
    staleTime: 30 * 1000,
  });
}

export function useMonthlyReportPreview(year, month) {
  return useQuery({
    queryKey: queryKeys.reports.monthlyPreview(year, month),
    queryFn: () => fetchMonthlyReportPreview({ year, month }),
    enabled: Boolean(year && month),
    staleTime: 0,
  });
}

export function useSaveMonthlyGoal() {
  const invalidate = useInvalidateMonthlyReports();

  return useMutation({
    mutationFn: saveMonthlyGoal,
    onSuccess: invalidate,
  });
}

export function useCloseMonthlyReport() {
  const invalidate = useInvalidateMonthlyReports();

  return useMutation({
    mutationFn: closeMonthlyReport,
    onSuccess: invalidate,
  });
}
