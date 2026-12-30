import { AppError } from '@albaraka/shared';
import { toast } from '@albaraka/ui';
import { MutationCache, QueryClient } from '@tanstack/react-query';

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 30_000,
      refetchOnWindowFocus: false,
      retry: (count, error) => !(error instanceof AppError && ['42501', 'PGRST116'].includes(error.code ?? '')) && count < 1,
    },
  },
  mutationCache: new MutationCache({
    onSuccess: () => {
      // أي تعديل يحدّث القوائم والتفاصيل المفتوحة
      void queryClient.invalidateQueries();
    },
    onError: (error) => {
      toast.error(error instanceof Error ? error.message : 'حدث خطأ غير متوقع');
    },
  }),
});

export function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : 'حدث خطأ غير متوقع';
}
