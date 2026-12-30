/**
 * واجهة الوصول للبيانات المشتركة. للنظام تنفيذان:
 *   - SupabaseProvider: الإنتاج (Postgres + RLS + Storage + Auth).
 *   - DemoProvider: وضع العرض التجريبي بدون خادم، من بيانات مُصدَّرة من نفس قاعدة البيانات.
 * الواجهة لا تعرف أي تنفيذ يعمل، فتتصرف الشاشات بنفس الطريقة في الحالتين.
 */
import type { RelationName, TableName } from '../database.types';

export type FilterOp = 'eq' | 'neq' | 'gt' | 'gte' | 'lt' | 'lte' | 'in' | 'ilike' | 'is' | 'contains' | 'overlaps';

export interface Filter {
  column: string;
  op: FilterOp;
  value: unknown;
}

export interface SortSpec {
  column: string;
  ascending?: boolean;
}

export interface ListParams {
  resource: RelationName;
  columns?: string;
  filters?: Filter[];
  search?: { columns: string[]; term: string };
  sort?: SortSpec[];
  /** يبدأ من 1 */
  page?: number;
  /** 0 = كل النتائج (للتصدير) */
  pageSize?: number;
}

export interface ListResult<T> {
  rows: T[];
  total: number;
}

export type Bucket = 'attachments' | 'public-media';

export interface Session {
  userId: string;
  email: string | null;
}

/** أنواع روابط البريد التي تُتحقق برمز token_hash (قوالب البريد في docs/email-templates) */
export type EmailLinkType = 'invite' | 'recovery' | 'magiclink' | 'email' | 'email_change';

export interface AuthApi {
  getSession(): Promise<Session | null>;
  onChange(callback: (session: Session | null) => void): () => void;
  /** remember=false: تُحفظ الجلسة في sessionStorage فتنتهي بإغلاق المتصفح */
  signIn(email: string, password: string, options?: { remember?: boolean }): Promise<void>;
  signOut(): Promise<void>;
  sendPasswordReset(email: string, redirectTo: string): Promise<void>;
  updatePassword(password: string): Promise<void>;
  /** يتحقق من رابط الدعوة أو الاستعادة ويُنشئ الجلسة (يعمل حتى لو فُتح الرابط على جهاز آخر) */
  verifyEmailLink(tokenHash: string, type: EmailLinkType): Promise<void>;
}

export interface StorageApi {
  upload(bucket: Bucket, path: string, file: Blob, options?: { contentType?: string; upsert?: boolean }): Promise<void>;
  remove(bucket: Bucket, paths: string[]): Promise<void>;
  signedUrl(bucket: Bucket, path: string, expiresInSeconds?: number): Promise<string>;
  publicUrl(path: string): string;
}

export type Values = Record<string, unknown>;

export interface DataProvider {
  readonly mode: 'supabase' | 'demo';
  list<T = Values>(params: ListParams): Promise<ListResult<T>>;
  getOne<T = Values>(resource: RelationName, id: string, column?: string): Promise<T | null>;
  insert<T = Values>(table: TableName, values: Values): Promise<T>;
  update<T = Values>(table: TableName, id: string, values: Values, idColumn?: string): Promise<T>;
  upsert(table: TableName, values: Values | Values[], onConflict: string): Promise<void>;
  remove(table: TableName, id: string, idColumn?: string): Promise<void>;
  deleteWhere(table: TableName, match: Values): Promise<void>;
  rpc<T = unknown>(fn: string, args?: Values): Promise<T>;
  /** استدعاء Edge Function */
  invoke<T = unknown>(fn: string, body: Values): Promise<T>;
  auth: AuthApi;
  storage: StorageApi;
}

/** خطأ موحد برسالة عربية جاهزة للعرض */
export class AppError extends Error {
  constructor(
    message: string,
    public readonly code?: string,
    public readonly details?: unknown,
  ) {
    super(message);
    this.name = 'AppError';
  }
}
