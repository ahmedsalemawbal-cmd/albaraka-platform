import { useQuery } from '@tanstack/react-query';
import { api } from './api';

const long = { staleTime: 5 * 60_000 } as const;

export const useSite = () => useQuery({ queryKey: ['site'], queryFn: () => api().site(), staleTime: 30 * 60_000 });
export const useHome = () => useQuery({ queryKey: ['home'], queryFn: () => api().home(), ...long });
export const useStats = () => useQuery({ queryKey: ['stats'], queryFn: () => api().stats(), ...long });
export const useInitiatives = () => useQuery({ queryKey: ['initiatives'], queryFn: () => api().initiatives(), ...long });
export const useInitiative = (slug: string) =>
  useQuery({ queryKey: ['initiative', slug], queryFn: () => api().initiative(slug), ...long });
export const useNewsList = (category: string | undefined, page: number, pageSize = 9) =>
  useQuery({
    queryKey: ['news', category ?? 'all', page, pageSize],
    queryFn: () => api().newsList({ category, page, pageSize }),
    placeholderData: (previous) => previous,
    ...long,
  });
export const useNewsItem = (slug: string) => useQuery({ queryKey: ['news-item', slug], queryFn: () => api().newsItem(slug), ...long });
export const usePage = (slug: string) => useQuery({ queryKey: ['page', slug], queryFn: () => api().page(slug), ...long });
export const usePublications = () => useQuery({ queryKey: ['publications'], queryFn: () => api().publications(), ...long });
export const usePartners = () => useQuery({ queryKey: ['partners'], queryFn: () => api().partners(), ...long });
export const useAlbums = () => useQuery({ queryKey: ['albums'], queryFn: () => api().albums(), ...long });
export const useAlbum = (slug: string) => useQuery({ queryKey: ['album', slug], queryFn: () => api().album(slug), ...long });
