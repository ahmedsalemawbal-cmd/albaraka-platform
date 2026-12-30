import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import type { Database } from '../database.types';
import { translateError } from './errors';
import type { AuthApi, Bucket, DataProvider, Filter, ListParams, ListResult, Session, StorageApi, Values } from './types';

export interface SupabaseConfig {
  url: string;
  anonKey: string;
}

// العمليات هنا عامة على أي جدول، والأنواع الدقيقة تأتي من Row<T> في طبقة الشاشات
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type AnyClient = SupabaseClient<any, 'public', any>;
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type AnyQuery = any;

function quoteValue(value: string): string {
  return `"${value.replace(/\\/g, '\\\\').replace(/"/g, '\\"')}"`;
}

function applyFilter(query: AnyQuery, f: Filter): AnyQuery {
  switch (f.op) {
    case 'eq':
      return query.eq(f.column, f.value);
    case 'neq':
      return query.neq(f.column, f.value);
    case 'gt':
      return query.gt(f.column, f.value);
    case 'gte':
      return query.gte(f.column, f.value);
    case 'lt':
      return query.lt(f.column, f.value);
    case 'lte':
      return query.lte(f.column, f.value);
    case 'in':
      return query.in(f.column, f.value as unknown[]);
    case 'ilike':
      return query.ilike(f.column, `%${String(f.value)}%`);
    case 'is':
      return query.is(f.column, f.value as null | boolean);
    case 'contains':
      return query.contains(f.column, f.value as unknown[]);
    case 'overlaps':
      return query.overlaps(f.column, f.value as unknown[]);
    default:
      return query;
  }
}

function toSession(raw: { user: { id: string; email?: string | null } } | null): Session | null {
  return raw ? { userId: raw.user.id, email: raw.user.email ?? null } : null;
}

const REMEMBER_KEY = 'albaraka.auth.remember';

function safeStore(kind: 'local' | 'session'): Storage | null {
  try {
    return typeof window === 'undefined' ? null : kind === 'local' ? window.localStorage : window.sessionStorage;
  } catch {
    return null;
  }
}

/**
 * تخزين جلسة الدخول حسب خيار «تذكرني»: الافتراضي localStorage (تبقى الجلسة على الجهاز)،
 * وعند إلغائه تُحفظ في sessionStorage فتنتهي بإغلاق المتصفح.
 */
const authStorage = {
  getItem(key: string): string | null {
    return safeStore('local')?.getItem(key) ?? safeStore('session')?.getItem(key) ?? null;
  },
  setItem(key: string, value: string): void {
    const remember = safeStore('local')?.getItem(REMEMBER_KEY) !== '0';
    const [keep, drop] = remember ? [safeStore('local'), safeStore('session')] : [safeStore('session'), safeStore('local')];
    try {
      keep?.setItem(key, value);
      drop?.removeItem(key);
    } catch {
      /* التخزين ممتلئ أو محظور: تبقى الجلسة في الذاكرة فقط */
    }
  },
  removeItem(key: string): void {
    try {
      safeStore('local')?.removeItem(key);
      safeStore('session')?.removeItem(key);
    } catch {
      /* لا شيء */
    }
  },
};

export function createSupabaseProvider(config: SupabaseConfig): DataProvider & { client: SupabaseClient<Database> } {
  const typed = createClient<Database>(config.url, config.anonKey, {
    auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true, flowType: 'pkce', storage: authStorage },
  });
  const client = typed as unknown as AnyClient;

  const auth: AuthApi = {
    async getSession() {
      const { data, error } = await client.auth.getSession();
      if (error) throw translateError(error);
      return toSession(data.session);
    },
    onChange(callback) {
      const { data } = client.auth.onAuthStateChange((_event, session) => callback(toSession(session)));
      return () => data.subscription.unsubscribe();
    },
    async signIn(email, password, options) {
      try {
        safeStore('local')?.setItem(REMEMBER_KEY, options?.remember === false ? '0' : '1');
      } catch {
        /* لا شيء */
      }
      const { error } = await client.auth.signInWithPassword({ email, password });
      if (error) throw translateError(error);
    },
    async signOut() {
      const { error } = await client.auth.signOut();
      if (error) throw translateError(error);
    },
    async sendPasswordReset(email, redirectTo) {
      const { error } = await client.auth.resetPasswordForEmail(email, { redirectTo });
      if (error) throw translateError(error);
    },
    async updatePassword(password) {
      const { error } = await client.auth.updateUser({ password });
      if (error) throw translateError(error);
    },
    async verifyEmailLink(tokenHash, type) {
      const { error } = await client.auth.verifyOtp({ token_hash: tokenHash, type });
      if (error) throw translateError(error);
    },
  };

  const storage: StorageApi = {
    async upload(bucket: Bucket, path, file, options = {}) {
      const { error } = await client.storage.from(bucket).upload(path, file, {
        contentType: options.contentType ?? (file as File).type,
        upsert: options.upsert ?? false,
        cacheControl: '3600',
      });
      if (error) throw translateError(error);
    },
    async remove(bucket, paths) {
      if (!paths.length) return;
      const { error } = await client.storage.from(bucket).remove(paths);
      if (error) throw translateError(error);
    },
    async signedUrl(bucket, path, expiresInSeconds = 600) {
      const { data, error } = await client.storage.from(bucket).createSignedUrl(path, expiresInSeconds);
      if (error) throw translateError(error);
      return data.signedUrl;
    },
    publicUrl(path) {
      return client.storage.from('public-media').getPublicUrl(path).data.publicUrl;
    },
  };

  return {
    mode: 'supabase',
    client: typed,
    auth,
    storage,

    async list<T>(params: ListParams): Promise<ListResult<T>> {
      const pageSize = params.pageSize ?? 25;
      let query: AnyQuery = client.from(params.resource).select(params.columns ?? '*', { count: 'exact' });
      for (const f of params.filters ?? []) query = applyFilter(query, f);
      const term = params.search?.term.trim();
      if (term && params.search?.columns.length) {
        const pattern = quoteValue(`%${term}%`);
        query = query.or(params.search.columns.map((c) => `${c}.ilike.${pattern}`).join(','));
      }
      for (const s of params.sort ?? []) query = query.order(s.column, { ascending: s.ascending ?? true, nullsFirst: false });
      if (pageSize > 0) {
        const page = Math.max(params.page ?? 1, 1);
        query = query.range((page - 1) * pageSize, page * pageSize - 1);
      } else {
        query = query.range(0, 9999);
      }
      const { data, error, count } = await query;
      if (error) throw translateError(error);
      return { rows: (data ?? []) as T[], total: count ?? data?.length ?? 0 };
    },

    async getOne<T>(resource: string, id: string, column = 'id') {
      const { data, error } = await client.from(resource).select('*').eq(column, id).maybeSingle();
      if (error) throw translateError(error);
      return (data ?? null) as T | null;
    },

    async insert<T>(table: string, values: Values) {
      const { data, error } = await client.from(table).insert(values).select().single();
      if (error) throw translateError(error);
      return data as T;
    },

    async update<T>(table: string, id: string, values: Values, idColumn = 'id') {
      const { data, error } = await client.from(table).update(values).eq(idColumn, id).select().maybeSingle();
      if (error) throw translateError(error);
      if (!data) throw translateError({ code: '42501', message: 'row-level security' });
      return data as T;
    },

    async upsert(table: string, values: Values | Values[], onConflict: string) {
      const { error } = await client.from(table).upsert(values, { onConflict });
      if (error) throw translateError(error);
    },

    async remove(table: string, id: string, idColumn = 'id') {
      const { error, count } = await client.from(table).delete({ count: 'exact' }).eq(idColumn, id);
      if (error) throw translateError(error);
      if (count === 0) throw translateError({ code: '42501', message: 'row-level security' });
    },

    async deleteWhere(table: string, match: Values) {
      const { error } = await client.from(table).delete().match(match);
      if (error) throw translateError(error);
    },

    async rpc<T>(fn: string, args: Values = {}) {
      const { data, error } = await client.rpc(fn, args);
      if (error) throw translateError(error);
      return data as T;
    },

    async invoke<T>(fn: string, body: Values) {
      const { data, error } = await client.functions.invoke(fn, { body });
      if (error) {
        // Edge Function أعادت رسالة خطأ منسقة
        const context = (error as { context?: Response }).context;
        if (context && typeof context.json === 'function') {
          const payload = (await context.json().catch(() => null)) as { error?: string } | null;
          if (payload?.error) throw translateError({ message: payload.error });
        }
        throw translateError(error);
      }
      return data as T;
    },
  };
}
