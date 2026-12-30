const url = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;
const requested = (import.meta.env.VITE_DATA_MODE as string | undefined) ?? 'supabase';

/** إذا لم تُضبط مفاتيح Supabase يعمل الموقع تلقائيًا ببيانات العرض التجريبي */
export const env = {
  mode: requested === 'demo' || !url || !anonKey ? ('demo' as const) : ('supabase' as const),
  supabaseUrl: url ?? '',
  supabaseAnonKey: anonKey ?? '',
  siteUrl: ((import.meta.env.VITE_SITE_URL as string | undefined) ?? '').replace(/\/+$/, ''),
  router: (import.meta.env.VITE_ROUTER as string | undefined) === 'hash' ? ('hash' as const) : ('browser' as const),
  base: import.meta.env.BASE_URL,
};
