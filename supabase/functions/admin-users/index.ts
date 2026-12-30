/**
 * إدارة حسابات فريق الجمعية (تتطلب مفتاح الخدمة، لذا تعمل على الخادم فقط).
 *
 * الإجراءات (POST بجسم JSON):
 *  - list:        قائمة المستخدمين مع آخر دخول وحالة الدعوة
 *  - invite:      دعوة مستخدم جديد بالبريد مع أدواره (email, full_name, phone?, job_title?, roles[], redirect_to?)
 *  - set_roles:   استبدال أدوار مستخدم (user_id, roles[])
 *  - set_active:  إيقاف/تفعيل حساب (user_id, active) — الإيقاف يمنع الدخول أيضًا
 *  - resend_invite: إعادة إرسال الدعوة لمن لم يفعّل حسابه (user_id, redirect_to?)
 *
 * الأمان:
 *  - هوية المنفّذ تُستخرج من رمز الدخول، وكل تعديل على البيانات يتم بصلاحياته هو (RLS وحمايات قاعدة البيانات)،
 *    ومفتاح الخدمة يُستخدم فقط لعمليات نظام الدخول (الدعوة والحظر وقراءة آخر دخول).
 *  - منح دور مدير النظام أو إزالته وإيقاف حساب مدير نظام: لمدير النظام فقط.
 */
import { createClient, type SupabaseClient, type User } from 'npm:@supabase/supabase-js@2';
import { json, preflight } from '../_shared/cors.ts';

const ROLES = ['admin', 'manager', 'finance', 'operations', 'volunteers', 'media', 'governance', 'viewer'] as const;
type Role = (typeof ROLES)[number];
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

class HttpError extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message);
  }
}

function parseRoles(value: unknown): Role[] {
  if (!Array.isArray(value)) throw new HttpError(400, 'قائمة الأدوار غير صحيحة');
  const roles = [...new Set(value.map(String))];
  for (const role of roles) {
    if (!(ROLES as readonly string[]).includes(role)) throw new HttpError(400, `دور غير معروف: ${role}`);
  }
  return roles as Role[];
}

function parseUserId(value: unknown): string {
  const id = String(value ?? '');
  if (!UUID.test(id)) throw new HttpError(400, 'معرّف المستخدم غير صحيح');
  return id;
}

function safeRedirect(value: unknown): string | undefined {
  if (typeof value !== 'string' || !value) return undefined;
  try {
    const url = new URL(value);
    const allowed = (Deno.env.get('ALLOWED_ORIGINS') ?? '').split(',').map((o) => o.trim()).filter(Boolean);
    if (allowed.length && !allowed.includes(url.origin)) return undefined;
    return url.protocol === 'https:' || url.hostname === 'localhost' ? url.toString() : undefined;
  } catch {
    return undefined;
  }
}

async function permission(client: SupabaseClient, action: 'read' | 'update' | 'create'): Promise<boolean> {
  const { data, error } = await client.rpc('has_permission', { p_module: 'users', p_action: action });
  if (error) throw new HttpError(500, 'تعذّر التحقق من الصلاحيات');
  return data === true;
}

async function isAdmin(client: SupabaseClient): Promise<boolean> {
  const { data } = await client.rpc('has_role', { p_role: 'admin' });
  return data === true;
}

function dbError(error: { message: string; code?: string } | null): never | void {
  if (!error) return;
  const status = error.code === '42501' ? 403 : 400;
  throw new HttpError(status, error.message);
}

async function listAuthUsers(admin: SupabaseClient): Promise<Map<string, User>> {
  const map = new Map<string, User>();
  for (let page = 1; page <= 20; page++) {
    const { data, error } = await admin.auth.admin.listUsers({ page, perPage: 200 });
    if (error) throw new HttpError(500, 'تعذّر قراءة حسابات الدخول');
    for (const u of data.users) map.set(u.id, u);
    if (data.users.length < 200) break;
  }
  return map;
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return preflight(req);
  try {
    if (req.method !== 'POST') throw new HttpError(405, 'الطريقة غير مدعومة');

    const url = Deno.env.get('SUPABASE_URL');
    const anonKey = Deno.env.get('SUPABASE_ANON_KEY');
    const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
    if (!url || !anonKey || !serviceKey) throw new HttpError(500, 'إعدادات الدالة غير مكتملة');

    const authHeader = req.headers.get('Authorization') ?? '';
    const token = authHeader.replace(/^Bearer\s+/i, '');
    if (!token) throw new HttpError(401, 'يلزم تسجيل الدخول');

    const options = { auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false } };
    const asUser = createClient(url, anonKey, { ...options, global: { headers: { Authorization: `Bearer ${token}` } } });
    const admin = createClient(url, serviceKey, options);

    const { data: auth, error: authError } = await asUser.auth.getUser(token);
    if (authError || !auth.user) throw new HttpError(401, 'انتهت الجلسة، سجّل الدخول من جديد');
    const caller = auth.user;

    const body = (await req.json().catch(() => ({}))) as Record<string, unknown>;
    const action = String(body.action ?? '');

    switch (action) {
      case 'list': {
        if (!(await permission(asUser, 'read'))) throw new HttpError(403, 'لا تملك صلاحية عرض المستخدمين');
        const { data: rows, error } = await asUser.from('v_users').select('*').order('full_name');
        dbError(error);
        const authUsers = await listAuthUsers(admin);
        const now = Date.now();
        const users = (rows ?? []).map((row: Record<string, unknown>) => {
          const a = authUsers.get(String(row.id));
          return {
            ...row,
            last_sign_in_at: a?.last_sign_in_at ?? null,
            invited_pending: Boolean(a && !a.email_confirmed_at && !a.last_sign_in_at),
            banned: Boolean(a?.banned_until && new Date(a.banned_until).getTime() > now),
          };
        });
        return json(req, { users });
      }

      case 'invite': {
        if (!(await permission(asUser, 'update'))) throw new HttpError(403, 'لا تملك صلاحية إضافة المستخدمين');
        const email = String(body.email ?? '').trim().toLowerCase();
        const fullName = String(body.full_name ?? '').trim();
        if (!EMAIL.test(email)) throw new HttpError(400, 'البريد الإلكتروني غير صحيح');
        if (fullName.length < 3) throw new HttpError(400, 'اكتب الاسم الكامل للمستخدم');
        const roles = parseRoles(body.roles ?? ['viewer']);
        if (roles.length === 0) throw new HttpError(400, 'اختر دورًا واحدًا على الأقل');
        if (roles.includes('admin') && !(await isAdmin(asUser))) throw new HttpError(403, 'منح دور مدير النظام متاح لمدير النظام فقط');

        const { data: invited, error } = await admin.auth.admin.inviteUserByEmail(email, {
          data: { full_name: fullName },
          redirectTo: safeRedirect(body.redirect_to),
        });
        if (error) {
          const exists = /already|registered|exists/i.test(error.message);
          throw new HttpError(exists ? 409 : 400, exists ? 'هذا البريد مسجل مسبقًا في النظام' : 'تعذّر إرسال الدعوة، تحقق من البريد وإعدادات الإرسال');
        }
        const userId = invited.user.id;

        // الملف الشخصي يُنشأ تلقائيًا بمشغّل قاعدة البيانات؛ نكمل بياناته وأدواره بصلاحيات المنفّذ
        const phone = String(body.phone ?? '').trim();
        const jobTitle = String(body.job_title ?? '').trim();
        if (phone || jobTitle) {
          const { error: pError } = await asUser
            .from('profiles')
            .update({ ...(phone ? { phone } : {}), ...(jobTitle ? { job_title: jobTitle } : {}) })
            .eq('id', userId);
          dbError(pError);
        }
        const { error: rError } = await asUser.rpc('set_user_roles', { p_user_id: userId, p_roles: roles });
        if (rError) {
          // لا نترك حسابًا بلا أدوار صالحة إذا رفضت قاعدة البيانات العملية
          await admin.auth.admin.deleteUser(userId);
          dbError(rError);
        }
        return json(req, { ok: true, user_id: userId });
      }

      case 'set_roles': {
        if (!(await permission(asUser, 'update'))) throw new HttpError(403, 'لا تملك صلاحية تعديل الأدوار');
        const userId = parseUserId(body.user_id);
        const roles = parseRoles(body.roles);
        const { error } = await asUser.rpc('set_user_roles', { p_user_id: userId, p_roles: roles });
        dbError(error);
        return json(req, { ok: true });
      }

      case 'set_active': {
        if (!(await permission(asUser, 'update'))) throw new HttpError(403, 'لا تملك صلاحية إيقاف الحسابات');
        const userId = parseUserId(body.user_id);
        const active = body.active === true;
        if (userId === caller.id && !active) throw new HttpError(400, 'لا يمكنك إيقاف حسابك');
        // التعديل بصلاحيات المنفّذ أولًا: قاعدة البيانات ترفض إيقاف آخر مدير نظام أو مدير نظام من غير مدير نظام
        const { error } = await asUser.from('profiles').update({ is_active: active }).eq('id', userId);
        dbError(error);
        const { error: banError } = await admin.auth.admin.updateUserById(userId, { ban_duration: active ? 'none' : '876000h' });
        if (banError) throw new HttpError(500, 'حُدّثت حالة الحساب لكن تعذّر تحديث منع الدخول، أعد المحاولة');
        return json(req, { ok: true });
      }

      case 'resend_invite': {
        if (!(await permission(asUser, 'update'))) throw new HttpError(403, 'لا تملك صلاحية إدارة المستخدمين');
        const userId = parseUserId(body.user_id);
        const { data: target, error } = await admin.auth.admin.getUserById(userId);
        if (error || !target.user?.email) throw new HttpError(404, 'المستخدم غير موجود');
        if (target.user.last_sign_in_at) throw new HttpError(400, 'فعّل هذا المستخدم حسابه مسبقًا');
        const { error: inviteError } = await admin.auth.admin.inviteUserByEmail(target.user.email, { redirectTo: safeRedirect(body.redirect_to) });
        if (inviteError) throw new HttpError(400, 'تعذّر إعادة إرسال الدعوة');
        return json(req, { ok: true });
      }

      default:
        throw new HttpError(400, 'إجراء غير معروف');
    }
  } catch (error) {
    const status = error instanceof HttpError ? error.status : 500;
    const message = error instanceof HttpError ? error.message : 'حدث خطأ غير متوقع';
    if (status >= 500) console.error(error);
    return json(req, { error: message }, status);
  }
});
