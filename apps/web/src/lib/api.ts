import { createPublicApi, type PublicApi } from '@albaraka/shared';
import { env } from '@/env';

let instance: PublicApi | null = null;

/** يُستدعى مرة واحدة قبل عرض التطبيق. بيانات العرض التجريبي تُحمّل كحزمة منفصلة عند الحاجة فقط. */
export async function initApi(): Promise<PublicApi> {
  if (instance) return instance;
  if (env.mode === 'supabase') {
    instance = createPublicApi({ url: env.supabaseUrl, anonKey: env.supabaseAnonKey });
  } else {
    const [{ createDemoPublicApi }, data] = await Promise.all([
      import('./demo-api'),
      import('@/demo/demo-data.json').then((m) => m.default),
    ]);
    instance = createDemoPublicApi(data as unknown as import('./demo-api').WebDemoData, env.base);
  }
  return instance;
}

export function api(): PublicApi {
  if (!instance) throw new Error('initApi() لم تُستدعَ بعد');
  return instance;
}

export function mediaUrl(path: string | null | undefined): string | null {
  return api().mediaUrl(path);
}
