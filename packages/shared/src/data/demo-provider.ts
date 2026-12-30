/**
 * وضع العرض التجريبي: يعمل بالكامل داخل المتصفح بدون خادم.
 * البيانات مُصدَّرة من قاعدة بيانات حقيقية بعد تطبيق الترحيلات و seed.sql (scripts/dev/export-demo.ts)،
 * والتعديلات تُحفظ في الذاكرة فقط وتختفي عند تحديث الصفحة.
 */
import type { RelationName, TableName } from '../database.types';
import { AppError } from './types';
import type { AuthApi, Bucket, DataProvider, Filter, ListParams, ListResult, Session, StorageApi, Values } from './types';

export interface DemoUserData {
  key: string;
  my_access: unknown;
  dashboard_summary: unknown;
  dashboard_series: unknown;
  report_period: { month: unknown; quarter: unknown; year: unknown } | null;
}

export interface DemoDataset {
  generatedAt: string;
  tables: Record<string, Values[]>;
  users: Record<string, DemoUserData>;
  /** أرقام الأثر العامة (نفس public_stats) لصفحة الدخول */
  publicStats?: Record<string, number>;
}

export interface DemoOptions {
  /** مسار ملفات الصور التجريبية، مثل /demo/ */
  assetsBase: string;
  storageKey?: string;
}

/** تطبيع النص العربي للبحث: إزالة التشكيل وتوحيد الألف والتاء المربوطة والياء */
export function normalizeArabic(text: string): string {
  return text
    .toLowerCase()
    .replace(/[\u064B-\u065F\u0670\u0640]/g, '')
    .replace(/[أإآٱ]/g, 'ا')
    .replace(/ة/g, 'ه')
    .replace(/ى/g, 'ي')
    .replace(/[٠-٩]/g, (c) => String(c.charCodeAt(0) - 0x0660));
}

/** حقول العرض المحسوبة من الجداول المرتبطة (تحاكي الـ Views) */
const JOINS: Record<string, { fk: string; table: string; field: string; as: string }[]> = {
  initiatives: [{ fk: 'manager_id', table: 'profiles', field: 'full_name', as: 'manager_name' }],
  news: [{ fk: 'initiative_id', table: 'initiatives', field: 'title', as: 'initiative_title' }],
  media_albums: [
    { fk: 'category_id', table: 'media_categories', field: 'name', as: 'category_name' },
    { fk: 'initiative_id', table: 'initiatives', field: 'title', as: 'initiative_title' },
  ],
  media_items: [
    { fk: 'album_id', table: 'media_albums', field: 'title', as: 'album_title' },
    { fk: 'category_id', table: 'media_categories', field: 'name', as: 'category_name' },
  ],
  partner_agreements: [{ fk: 'partner_id', table: 'partners', field: 'name', as: 'partner_name' }],
  partner_correspondence: [{ fk: 'partner_id', table: 'partners', field: 'name', as: 'partner_name' }],
  partnership_requests: [{ fk: 'partner_id', table: 'partners', field: 'name', as: 'partner_name' }],
  volunteer_participations: [
    { fk: 'volunteer_id', table: 'volunteers', field: 'full_name', as: 'volunteer_name' },
    { fk: 'volunteer_id', table: 'volunteers', field: 'file_no', as: 'volunteer_file_no' },
    { fk: 'initiative_id', table: 'initiatives', field: 'title', as: 'initiative_title' },
  ],
  food_sources: [{ fk: 'partner_id', table: 'partners', field: 'name', as: 'partner_name' }],
  food_receipts: [
    { fk: 'source_id', table: 'food_sources', field: 'name', as: 'source_display' },
    { fk: 'initiative_id', table: 'initiatives', field: 'title', as: 'initiative_title' },
  ],
  food_distributions: [
    { fk: 'receipt_id', table: 'food_receipts', field: 'receipt_no', as: 'receipt_no' },
    { fk: 'initiative_id', table: 'initiatives', field: 'title', as: 'initiative_title' },
  ],
  benefit_records: [
    { fk: 'beneficiary_id', table: 'beneficiaries', field: 'full_name', as: 'beneficiary_name' },
    { fk: 'beneficiary_id', table: 'beneficiaries', field: 'file_no', as: 'beneficiary_file_no' },
    { fk: 'initiative_id', table: 'initiatives', field: 'title', as: 'initiative_title' },
    { fk: 'distribution_id', table: 'food_distributions', field: 'distribution_no', as: 'distribution_no' },
  ],
  tasks: [
    { fk: 'assignee_id', table: 'profiles', field: 'full_name', as: 'assignee_name' },
    { fk: 'created_by', table: 'profiles', field: 'full_name', as: 'creator_name' },
  ],
  letters: [
    { fk: 'partner_id', table: 'partners', field: 'name', as: 'partner_name' },
    { fk: 'assigned_to', table: 'profiles', field: 'full_name', as: 'assigned_name' },
  ],
  finance_categories: [{ fk: 'parent_id', table: 'finance_categories', field: 'name', as: 'parent_name' }],
  revenues: [
    { fk: 'category_id', table: 'finance_categories', field: 'name', as: 'category_name' },
    { fk: 'initiative_id', table: 'initiatives', field: 'title', as: 'initiative_title' },
    { fk: 'budget_id', table: 'budgets', field: 'name', as: 'budget_name' },
  ],
  expenses: [
    { fk: 'category_id', table: 'finance_categories', field: 'name', as: 'category_name' },
    { fk: 'initiative_id', table: 'initiatives', field: 'title', as: 'initiative_title' },
    { fk: 'budget_id', table: 'budgets', field: 'name', as: 'budget_name' },
    { fk: 'approved_by', table: 'profiles', field: 'full_name', as: 'approver_name' },
  ],
  budget_lines: [
    { fk: 'category_id', table: 'finance_categories', field: 'name', as: 'category_name' },
    { fk: 'category_id', table: 'finance_categories', field: 'kind', as: 'category_kind' },
  ],
  meeting_decisions: [
    { fk: 'meeting_id', table: 'meetings', field: 'title', as: 'meeting_title' },
    { fk: 'meeting_id', table: 'meetings', field: 'meeting_date', as: 'meeting_date' },
  ],
  policies: [{ fk: 'approved_meeting_id', table: 'meetings', field: 'title', as: 'approved_meeting_title' }],
  governance_indicators: [{ fk: 'owner_id', table: 'profiles', field: 'full_name', as: 'owner_name' }],
  compliance_deadlines: [{ fk: 'responsible_id', table: 'profiles', field: 'full_name', as: 'responsible_name' }],
  contact_messages: [{ fk: 'handled_by', table: 'profiles', field: 'full_name', as: 'handled_by_name' }],
};

/** ترقيم المستندات (يحاكي private.assign_doc_no) */
const DOC_NUMBERS: Record<string, { column: string; prefix: string; yearly: boolean }> = {
  volunteers: { column: 'file_no', prefix: 'VOL', yearly: false },
  beneficiaries: { column: 'file_no', prefix: 'BEN', yearly: false },
  food_receipts: { column: 'receipt_no', prefix: 'REC', yearly: true },
  food_distributions: { column: 'distribution_no', prefix: 'DST', yearly: true },
  revenues: { column: 'voucher_no', prefix: 'REV', yearly: true },
  expenses: { column: 'voucher_no', prefix: 'EXP', yearly: true },
  letters: { column: 'letter_no', prefix: 'LTR', yearly: true },
};

const SEARCH_TABLES: { table: string; type: string; title: string; subtitle?: string; fields: string[] }[] = [
  { table: 'initiatives', type: 'initiatives', title: 'title', subtitle: 'status', fields: ['title'] },
  { table: 'volunteers', type: 'volunteers', title: 'full_name', subtitle: 'file_no', fields: ['full_name', 'phone', 'file_no'] },
  { table: 'beneficiaries', type: 'beneficiaries', title: 'full_name', subtitle: 'file_no', fields: ['full_name', 'file_no', 'phone'] },
  { table: 'partners', type: 'partners', title: 'name', subtitle: 'partner_type', fields: ['name', 'contact_name'] },
  { table: 'food_receipts', type: 'food_receipts', title: 'receipt_no', subtitle: 'source_display', fields: ['receipt_no', 'source_display'] },
  { table: 'revenues', type: 'revenues', title: 'voucher_no', subtitle: 'donor_name', fields: ['voucher_no', 'donor_name'] },
  { table: 'expenses', type: 'expenses', title: 'voucher_no', subtitle: 'payee', fields: ['voucher_no', 'payee'] },
  { table: 'letters', type: 'letters', title: 'subject', subtitle: 'letter_no', fields: ['subject', 'letter_no'] },
  { table: 'archive_documents', type: 'archive_documents', title: 'title', subtitle: 'category', fields: ['title'] },
  { table: 'meetings', type: 'meetings', title: 'title', fields: ['title'] },
  { table: 'policies', type: 'policies', title: 'title', subtitle: 'version', fields: ['title'] },
  { table: 'news', type: 'news', title: 'title', subtitle: 'status', fields: ['title'] },
  { table: 'tasks', type: 'tasks', title: 'title', subtitle: 'status', fields: ['title'] },
];

function baseTable(resource: string): string {
  if (resource === 'v_users') return 'profiles';
  return resource.startsWith('v_') ? resource.slice(2) : resource;
}

function compare(a: unknown, b: unknown): number {
  if (a == null && b == null) return 0;
  if (a == null) return 1;
  if (b == null) return -1;
  if (typeof a === 'number' && typeof b === 'number') return a - b;
  if (typeof a === 'boolean' && typeof b === 'boolean') return Number(a) - Number(b);
  return String(a).localeCompare(String(b), 'ar');
}

function matches(row: Values, f: Filter): boolean {
  const v = row[f.column];
  switch (f.op) {
    case 'eq':
      return String(v) === String(f.value);
    case 'neq':
      return String(v) !== String(f.value);
    case 'gt':
      return compare(v, f.value) > 0;
    case 'gte':
      return compare(v, f.value) >= 0;
    case 'lt':
      return v != null && compare(v, f.value) < 0;
    case 'lte':
      return v != null && compare(v, f.value) <= 0;
    case 'in':
      return (f.value as unknown[]).map(String).includes(String(v));
    case 'ilike':
      return normalizeArabic(String(v ?? '')).includes(normalizeArabic(String(f.value)));
    case 'is':
      return f.value === null ? v == null : v === f.value;
    case 'contains':
      return Array.isArray(v) && (f.value as unknown[]).every((x) => v.includes(x));
    case 'overlaps':
      return Array.isArray(v) && (f.value as unknown[]).some((x) => v.includes(x));
    default:
      return true;
  }
}

function demoReadOnly(): never {
  throw new AppError('هذا الإجراء غير متاح في وضع العرض التجريبي');
}

export function createDemoProvider(dataset: DemoDataset, options: DemoOptions): DataProvider {
  const store = new Map<string, Values[]>();
  for (const [name, rows] of Object.entries(dataset.tables)) store.set(name, structuredClone(rows));
  const counters = new Map<string, number>();
  const blobs = new Map<string, string>();
  const listeners = new Set<(s: Session | null) => void>();
  const storageKey = options.storageKey ?? 'albaraka-demo-session';

  let session: Session | null = null;
  try {
    const saved = globalThis.localStorage?.getItem(storageKey);
    if (saved) session = JSON.parse(saved) as Session;
  } catch {
    session = null;
  }

  const rowsOf = (table: string): Values[] => {
    if (!store.has(table)) store.set(table, []);
    return store.get(table)!;
  };

  const findById = (table: string, id: unknown) => rowsOf(table).find((r) => r.id === id);

  const enrich = (table: string, row: Values) => {
    for (const j of JOINS[table] ?? []) {
      if (j.fk in row) {
        const target = row[j.fk] ? findById(j.table, row[j.fk]) : undefined;
        if (target) row[j.as] = target[j.field] ?? null;
        else if (j.as !== 'source_display' && j.as !== 'receipt_no') row[j.as] = null;
      }
    }
    if (table === 'food_receipts' && !row.source_display) row.source_display = row.source_name ?? null;
  };

  const nextDocNo = (table: string): string | null => {
    const spec = DOC_NUMBERS[table];
    if (!spec) return null;
    const year = new Date().getFullYear();
    const scope = spec.yearly ? `${spec.prefix}-${year}` : spec.prefix;
    if (!counters.has(scope)) {
      const max = rowsOf(table)
        .map((r) => String(r[spec.column] ?? ''))
        .filter((v) => v.startsWith(scope))
        .map((v) => Number(v.split('-').pop()))
        .reduce((a, b) => Math.max(a, b), 0);
      counters.set(scope, max);
    }
    const value = (counters.get(scope) ?? 0) + 1;
    counters.set(scope, value);
    return `${scope}-${String(value).padStart(4, '0')}`;
  };

  const currentUser = (): DemoUserData | null => (session ? dataset.users[session.userId] ?? null : null);
  const emit = () => listeners.forEach((l) => l(session));

  const auth: AuthApi = {
    async getSession() {
      return session;
    },
    onChange(callback) {
      listeners.add(callback);
      return () => listeners.delete(callback);
    },
    async signIn(email) {
      const profile = rowsOf('profiles').find((p) => String(p.email).toLowerCase() === email.trim().toLowerCase());
      if (!profile || !dataset.users[String(profile.id)]) {
        throw new AppError('في وضع العرض استخدم أحد الحسابات التجريبية الظاهرة في صفحة الدخول');
      }
      session = { userId: String(profile.id), email: String(profile.email) };
      try {
        globalThis.localStorage?.setItem(storageKey, JSON.stringify(session));
      } catch {
        /* التخزين غير متاح: الجلسة في الذاكرة فقط */
      }
      emit();
    },
    async signOut() {
      session = null;
      try {
        globalThis.localStorage?.removeItem(storageKey);
      } catch {
        /* لا شيء */
      }
      emit();
    },
    async sendPasswordReset() {
      demoReadOnly();
    },
    async updatePassword() {
      demoReadOnly();
    },
    async verifyEmailLink() {
      demoReadOnly();
    },
  };

  const storage: StorageApi = {
    async upload(_bucket: Bucket, path, file) {
      blobs.set(path, URL.createObjectURL(file));
    },
    async remove(_bucket, paths) {
      for (const p of paths) {
        const url = blobs.get(p);
        if (url) URL.revokeObjectURL(url);
        blobs.delete(p);
      }
    },
    async signedUrl(_bucket, path) {
      return blobs.get(path) ?? storage.publicUrl(path);
    },
    publicUrl(path) {
      if (blobs.has(path)) return blobs.get(path)!;
      const name = path.split('/').pop() ?? '';
      return `${options.assetsBase}${path.startsWith('media/demo/') ? name : 'placeholder.svg'}`;
    },
  };

  const provider: DataProvider = {
    mode: 'demo',
    auth,
    storage,

    async list<T>(params: ListParams): Promise<ListResult<T>> {
      const table = baseTable(params.resource);
      let rows = [...rowsOf(table)];
      for (const f of params.filters ?? []) rows = rows.filter((r) => matches(r, f));
      const term = params.search?.term.trim();
      if (term && params.search) {
        const needle = normalizeArabic(term);
        rows = rows.filter((r) => params.search!.columns.some((c) => normalizeArabic(String(r[c] ?? '')).includes(needle)));
      }
      const sorts = params.sort ?? [];
      if (sorts.length) {
        rows.sort((a, b) => {
          for (const s of sorts) {
            const diff = compare(a[s.column], b[s.column]);
            if (diff !== 0) return s.ascending === false ? -diff : diff;
          }
          return 0;
        });
      }
      const total = rows.length;
      const pageSize = params.pageSize ?? 25;
      if (pageSize > 0) {
        const page = Math.max(params.page ?? 1, 1);
        rows = rows.slice((page - 1) * pageSize, page * pageSize);
      }
      return { rows: structuredClone(rows) as T[], total };
    },

    async getOne<T>(resource: RelationName, id: string, column = 'id') {
      const row = rowsOf(baseTable(resource)).find((r) => String(r[column]) === String(id));
      return row ? (structuredClone(row) as T) : null;
    },

    async insert<T>(table: TableName, values: Values) {
      if (!session) throw new AppError('سجّل الدخول أولًا');
      const now = new Date().toISOString();
      const row: Values = {
        id: crypto.randomUUID(),
        created_at: now,
        updated_at: now,
        created_by: session.userId,
        updated_by: session.userId,
        ...values,
      };
      const doc = DOC_NUMBERS[table];
      if (doc && !row[doc.column]) row[doc.column] = nextDocNo(table);
      if (table === 'news' && row.status === 'published' && !row.published_at) row.published_at = now;
      if ('title' in row && !row.slug && ['initiatives', 'news', 'pages', 'media_albums'].includes(table)) {
        row.slug = String(row.title).trim().replace(/\s+/g, '-');
      }
      enrich(table, row);
      rowsOf(table).unshift(row);
      return structuredClone(row) as T;
    },

    async update<T>(table: TableName, id: string, values: Values, idColumn = 'id') {
      const row = rowsOf(table).find((r) => String(r[idColumn]) === String(id));
      if (!row) throw new AppError('السجل غير موجود');
      Object.assign(row, values, { updated_at: new Date().toISOString(), updated_by: session?.userId ?? null });
      if (table === 'expenses' && 'approval_status' in values) {
        row.approved_by = values.approval_status === 'pending' ? null : session?.userId ?? null;
        row.approved_at = values.approval_status === 'pending' ? null : new Date().toISOString();
      }
      enrich(table, row);
      return structuredClone(row) as T;
    },

    async upsert(table: TableName, values: Values | Values[], onConflict: string) {
      const keys = onConflict.split(',').map((k) => k.trim());
      for (const v of Array.isArray(values) ? values : [values]) {
        const existing = rowsOf(table).find((r) => keys.every((k) => String(r[k]) === String(v[k])));
        if (existing) Object.assign(existing, v);
        else rowsOf(table).push({ ...v });
      }
    },

    async remove(table: TableName, id: string, idColumn = 'id') {
      const rows = rowsOf(table);
      const index = rows.findIndex((r) => String(r[idColumn]) === String(id));
      if (index >= 0) rows.splice(index, 1);
    },

    async deleteWhere(table: TableName, match: Values) {
      const rows = rowsOf(table);
      for (let i = rows.length - 1; i >= 0; i -= 1) {
        if (Object.entries(match).every(([k, v]) => String(rows[i]![k]) === String(v))) rows.splice(i, 1);
      }
    },

    async rpc<T>(fn: string, args: Values = {}): Promise<T> {
      const user = currentUser();
      switch (fn) {
        case 'public_stats':
          return (dataset.publicStats ?? null) as T;
        case 'my_access':
          return (user?.my_access ?? null) as T;
        case 'dashboard_summary':
          return (user?.dashboard_summary ?? {}) as T;
        case 'dashboard_series':
          return (user?.dashboard_series ?? []) as T;
        case 'report_period': {
          if (!user?.report_period) throw new AppError('لا تملك صلاحية التقارير');
          const from = String(args.p_from ?? '');
          const to = String(args.p_to ?? '');
          const days = (new Date(to).getTime() - new Date(from).getTime()) / 86_400_000;
          const preset = from.endsWith('-01-01') && days > 95 ? 'year' : days > 40 ? 'quarter' : 'month';
          return { ...(user.report_period[preset] as object), from, to, demo_preset: preset } as T;
        }
        case 'global_search': {
          const needle = normalizeArabic(String(args.p_query ?? '').trim());
          if (needle.length < 2) return [] as T;
          const limit = Number(args.p_limit ?? 5);
          const results: Values[] = [];
          for (const s of SEARCH_TABLES) {
            const hits = rowsOf(s.table)
              .filter((r) => s.fields.some((f) => normalizeArabic(String(r[f] ?? '')).includes(needle)))
              .slice(0, limit)
              .map((r) => ({ type: s.type, id: r.id, title: r[s.title], subtitle: s.subtitle ? r[s.subtitle] : null }));
            results.push(...hits);
          }
          return results as T;
        }
        default:
          throw new AppError(`الدالة ${fn} غير متاحة في وضع العرض`);
      }
    },

    async invoke<T>(fn: string, body: Values): Promise<T> {
      if (fn !== 'admin-users') throw new AppError('غير متاح في وضع العرض');
      const action = String(body.action);
      if (action === 'list') {
        const roles = rowsOf('user_roles');
        return {
          users: rowsOf('profiles').map((p) => ({
            ...p,
            roles: roles.filter((r) => r.user_id === p.id).map((r) => r.role),
            last_sign_in_at: null,
            banned: !p.is_active,
          })),
        } as T;
      }
      if (action === 'set_roles') {
        const userId = String(body.user_id);
        const next = (body.roles as string[]) ?? [];
        await provider.deleteWhere('user_roles', { user_id: userId });
        for (const role of next) rowsOf('user_roles').push({ user_id: userId, role, granted_at: new Date().toISOString() });
        const profile = findById('profiles', userId);
        if (profile) profile.roles = next;
        return { ok: true } as T;
      }
      if (action === 'set_active') {
        const profile = findById('profiles', String(body.user_id));
        if (profile) profile.is_active = Boolean(body.active);
        return { ok: true } as T;
      }
      if (action === 'invite') {
        const id = crypto.randomUUID();
        const roles = (body.roles as string[]) ?? [];
        rowsOf('profiles').push({
          id, email: body.email, full_name: body.full_name, phone: body.phone ?? null, job_title: body.job_title ?? null,
          is_active: true, created_at: new Date().toISOString(), updated_at: new Date().toISOString(), roles,
        });
        for (const role of roles) rowsOf('user_roles').push({ user_id: id, role });
        return { ok: true, user_id: id } as T;
      }
      return demoReadOnly();
    },
  };

  return provider;
}
