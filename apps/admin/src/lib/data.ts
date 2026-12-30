import { createDemoProvider, createSupabaseProvider, type DataProvider, type DemoDataset } from '@albaraka/shared';
import { env } from '@/env';

let provider: DataProvider | null = null;

/** يهيئ طبقة البيانات مرة واحدة. بيانات العرض تُحمّل عند الحاجة فقط ولا تدخل حزمة الإنتاج. */
export async function initData(): Promise<DataProvider> {
  if (provider) return provider;
  if (env.mode === 'supabase') {
    provider = createSupabaseProvider({ url: env.supabaseUrl, anonKey: env.supabaseAnonKey });
  } else {
    const dataset = (await import('@/demo/demo-data.json')).default as unknown as DemoDataset;
    provider = createDemoProvider(dataset, { assetsBase: `${env.base}demo/` });
  }
  return provider;
}

export function data(): DataProvider {
  if (!provider) throw new Error('طبقة البيانات لم تُهيأ بعد');
  return provider;
}
