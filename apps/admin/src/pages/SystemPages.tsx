import { buttonVariants, Button, EmptyState } from '@albaraka/ui';
import { Compass, Lock, ShieldOff } from 'lucide-react';
import type { ReactNode } from 'react';
import { Link } from 'react-router';
import { useAuth } from '@/auth/AuthContext';
import { env } from '@/env';
import type { AppModule } from '@albaraka/shared';

export function Splash() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-4 bg-sand-50">
      <img src={`${env.base}brand/logo-mark.png`} alt="" className="h-20 animate-pulse" />
      <p className="text-sm text-stone-500">جاري التحميل...</p>
    </div>
  );
}

export function NoAccessPage() {
  const { signOut, access } = useAuth();
  return (
    <div className="flex min-h-screen items-center justify-center bg-sand-50 px-4">
      <EmptyState
        icon={<ShieldOff className="size-7" />}
        title={access?.profile && !access.profile.is_active ? 'هذا الحساب موقوف' : 'حسابك لا يملك صلاحيات بعد'}
        description="تواصل مع مدير النظام ليمنحك الدور المناسب، ثم سجّل الدخول من جديد."
        action={
          <Button variant="outline" onClick={() => void signOut()}>
            تسجيل الخروج
          </Button>
        }
      />
    </div>
  );
}

export function NotFoundPage() {
  return (
    <EmptyState
      icon={<Compass className="size-7" />}
      title="الصفحة غير موجودة"
      description="ربما تغيّر الرابط أو كُتب بشكل غير صحيح."
      action={
        <Link to="/" className={buttonVariants({ variant: 'secondary', size: 'sm' })}>
          العودة للوحة المؤشرات
        </Link>
      }
    />
  );
}

/** يمنع فتح صفحة وحدة لا يملك المستخدم صلاحية قراءتها (والحماية الفعلية في قاعدة البيانات) */
export function Guard({ module, staff, children }: { module: AppModule; staff?: boolean; children: ReactNode }) {
  const { can } = useAuth();
  if (staff || can(module, 'read')) return <>{children}</>;
  return (
    <EmptyState
      icon={<Lock className="size-7" />}
      title="لا تملك صلاحية هذه الصفحة"
      description="إذا كنت تحتاجها في عملك، اطلب من مدير النظام إضافة الصلاحية لدورك."
      action={
        <Link to="/" className={buttonVariants({ variant: 'secondary', size: 'sm' })}>
          العودة
        </Link>
      }
    />
  );
}
