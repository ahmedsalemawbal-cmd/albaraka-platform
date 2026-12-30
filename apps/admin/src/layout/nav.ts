import type { AppModule } from '@albaraka/shared';
import {
  Archive,
  BarChart3,
  BookOpen,
  CalendarClock,
  ClipboardList,
  Clock,
  FileSignature,
  FileText,
  FolderOpen,
  Gavel,
  Handshake,
  HeartHandshake,
  History,
  Images,
  Inbox,
  KeyRound,
  Landmark,
  LayoutDashboard,
  ListChecks,
  Mail,
  MessageSquare,
  Newspaper,
  PackageCheck,
  PiggyBank,
  ScrollText,
  Settings,
  ShieldCheck,
  Sprout,
  Store,
  Tags,
  TrendingDown,
  TrendingUp,
  Truck,
  UserCog,
  Users,
  type LucideIcon,
} from 'lucide-react';

export type InboxKey = 'volunteer_applications' | 'partnership_requests' | 'contact_messages';

export interface NavItem {
  label: string;
  to: string;
  icon: LucideIcon;
  module?: AppModule;
  /** يظهر لكل الفريق */
  staff?: boolean;
  /** صلاحية مدير النظام فقط */
  adminOnly?: boolean;
  badge?: InboxKey;
}

export interface NavGroup {
  label: string;
  items: NavItem[];
}

export const NAV: NavGroup[] = [
  {
    label: 'الرئيسية',
    items: [
      { label: 'لوحة المؤشرات', to: '/', icon: LayoutDashboard, module: 'dashboard' },
      { label: 'المهام والمتابعات', to: '/tasks', icon: ClipboardList, staff: true },
      { label: 'التقارير', to: '/reports', icon: BarChart3, module: 'reports' },
    ],
  },
  {
    label: 'العمليات',
    items: [
      { label: 'المبادرات', to: '/initiatives', icon: Sprout, module: 'initiatives' },
      { label: 'عمليات الاستلام', to: '/food-receipts', icon: PackageCheck, module: 'food' },
      { label: 'عمليات التوزيع', to: '/food-distributions', icon: Truck, module: 'food' },
      { label: 'مصادر الفائض', to: '/food-sources', icon: Store, module: 'food' },
    ],
  },
  {
    label: 'المستفيدون والمتطوعون',
    items: [
      { label: 'المستفيدون', to: '/beneficiaries', icon: HeartHandshake, module: 'beneficiaries' },
      { label: 'سجل الاستفادة', to: '/benefit-records', icon: ListChecks, module: 'beneficiaries' },
      { label: 'المتطوعون', to: '/volunteers', icon: Users, module: 'volunteers', badge: 'volunteer_applications' },
      { label: 'ساعات التطوع', to: '/volunteer-hours', icon: Clock, module: 'volunteers' },
    ],
  },
  {
    label: 'الشراكات',
    items: [
      { label: 'الشركاء', to: '/partners', icon: Handshake, module: 'partners' },
      { label: 'الاتفاقيات', to: '/agreements', icon: FileSignature, module: 'partners' },
      { label: 'المراسلات', to: '/correspondence', icon: Mail, module: 'partners' },
      { label: 'طلبات الشراكة', to: '/partnership-requests', icon: Inbox, module: 'partners', badge: 'partnership_requests' },
    ],
  },
  {
    label: 'المالية',
    items: [
      { label: 'الإيرادات', to: '/revenues', icon: TrendingUp, module: 'finance' },
      { label: 'المصروفات', to: '/expenses', icon: TrendingDown, module: 'finance' },
      { label: 'الميزانيات', to: '/budgets', icon: PiggyBank, module: 'finance' },
      { label: 'التصنيفات المالية', to: '/finance-categories', icon: Tags, module: 'finance' },
    ],
  },
  {
    label: 'الحوكمة والامتثال',
    items: [
      { label: 'الاجتماعات والمحاضر', to: '/meetings', icon: Landmark, module: 'governance' },
      { label: 'متابعة القرارات', to: '/decisions', icon: Gavel, module: 'governance' },
      { label: 'السياسات واللوائح', to: '/policies', icon: ScrollText, module: 'governance' },
      { label: 'مؤشرات الحوكمة', to: '/indicators', icon: ShieldCheck, module: 'governance' },
      { label: 'المواعيد النظامية', to: '/deadlines', icon: CalendarClock, module: 'governance' },
    ],
  },
  {
    label: 'الشؤون الإدارية',
    items: [
      { label: 'الخطابات', to: '/letters', icon: Mail, module: 'admin_affairs' },
      { label: 'الأرشيف الإلكتروني', to: '/archive', icon: Archive, module: 'admin_affairs' },
      { label: 'رسائل التواصل', to: '/messages', icon: MessageSquare, module: 'admin_affairs', badge: 'contact_messages' },
    ],
  },
  {
    label: 'الموقع والإعلام',
    items: [
      { label: 'الأخبار والتوعية', to: '/news', icon: Newspaper, module: 'content' },
      { label: 'صفحات الموقع', to: '/pages', icon: BookOpen, module: 'content' },
      { label: 'التقارير والإصدارات', to: '/publications', icon: FileText, module: 'content' },
      { label: 'معرض الوسائط', to: '/gallery', icon: Images, module: 'media' },
      { label: 'الألبومات', to: '/albums', icon: FolderOpen, module: 'media' },
    ],
  },
  {
    label: 'الإدارة',
    items: [
      { label: 'المستخدمون', to: '/users', icon: UserCog, module: 'users' },
      { label: 'مصفوفة الصلاحيات', to: '/permissions', icon: KeyRound, module: 'users' },
      { label: 'الإعدادات', to: '/settings', icon: Settings, module: 'settings' },
      { label: 'سجل العمليات', to: '/audit', icon: History, module: 'audit' },
    ],
  },
];
