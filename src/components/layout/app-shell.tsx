'use client';

import * as React from 'react';
import { useTranslations, useLocale } from 'next-intl';
import {
  Bell,
  Compass,
  FileCheck2,
  FileText,
  Kanban,
  LayoutDashboard,
  LogOut,
  Mail,
  Menu,
  MessageSquare,
  SearchCheck,
  Settings,
  Sparkles,
  Target,
  X
} from 'lucide-react';
import { toast } from 'sonner';
import { Link, usePathname, useRouter } from '@/lib/i18n/routing';
import { createSupabaseBrowserClient } from '@/lib/supabase/client';
import { cn } from '@/lib/utils';
import type { NotificationRow } from '@/types/database';
import { Button } from '@/components/ui/button';
import { ErrorAlert } from '@/components/shared/primitives';

interface AppShellProps {
  children: React.ReactNode;
  userName: string;
  userRole: string;
  userEmail: string;
  supabaseReady: boolean;
  geminiReady: boolean;
  demoPreview?: boolean;
  initialNotifications: NotificationRow[];
}

export function AppShell({
  children,
  userName,
  userRole,
  userEmail,
  supabaseReady,
  geminiReady,
  demoPreview = false,
  initialNotifications
}: AppShellProps) {
  const tNav = useTranslations('nav');
  const tBrand = useTranslations('brand');
  const tCommon = useTranslations('common');
  const locale = useLocale() as 'en' | 'id';
  const pathname = usePathname();
  const router = useRouter();

  const [mobileOpen, setMobileOpen] = React.useState(false);
  const [notifOpen, setNotifOpen] = React.useState(false);
  const [notifications, setNotifications] = React.useState<NotificationRow[]>(initialNotifications);

  const unreadCount = notifications.filter((n) => !n.is_read).length;

  const navGroups = [
    {
      label: tNav('groups.overview'),
      items: [{ href: '/dashboard', label: tNav('dashboard'), icon: LayoutDashboard }]
    },
    {
      label: tNav('groups.resume'),
      items: [
        { href: '/resumes', label: tNav('resumes'), icon: FileText },
        { href: '/analyzer', label: tNav('analyzer'), icon: SearchCheck },
        { href: '/matcher', label: tNav('matcher'), icon: Target },
        { href: '/optimizer', label: tNav('optimizer'), icon: Sparkles }
      ]
    },
    {
      label: tNav('groups.prep'),
      items: [
        { href: '/cover-letters', label: tNav('coverLetters'), icon: Mail },
        { href: '/interview', label: tNav('interview'), icon: MessageSquare }
      ]
    },
    {
      label: tNav('groups.track'),
      items: [
        { href: '/applications', label: tNav('applications'), icon: Kanban },
        { href: '/career', label: tNav('career'), icon: Compass }
      ]
    }
  ];

  const allItems = [
    ...navGroups.flatMap((g) => g.items),
    { href: '/settings', label: tNav('settings'), icon: Settings }
  ];
  const currentTitle =
    allItems.find((item) => pathname === item.href || pathname.startsWith(`${item.href}/`))
      ?.label ?? tNav('dashboard');

  const initials = (userName || userEmail || 'AM')
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() ?? '')
    .join('');

  async function handleSignOut() {
    if (!supabaseReady) {
      router.push('/login');
      return;
    }
    const supabase = createSupabaseBrowserClient();
    await supabase.auth.signOut();
    toast.success('Signed out');
    router.push('/login');
    router.refresh();
  }

  async function markAllRead() {
    if (!supabaseReady || unreadCount === 0) return;
    setNotifications((prev) => prev.map((n) => ({ ...n, is_read: true })));
    await fetch('/api/notifications', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ markAllRead: true })
    });
  }

  function switchLanguage() {
    const nextLocale = locale === 'en' ? 'id' : 'en';
    router.replace(pathname, { locale: nextLocale });
  }

  const sidebarBody = (
    <div className="flex h-full flex-col bg-white">
      <div className="flex h-14 shrink-0 items-center justify-between border-b border-[#E2E8F0] px-4">
        <Link href="/dashboard" className="flex items-center gap-2.5">
          <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#2563EB] text-white">
            <FileCheck2 className="h-4 w-4" />
          </div>
          <div>
            <div className="text-sm font-semibold leading-none tracking-tight text-[#0F172A]">
              {tBrand('name')}
            </div>
            <div className="mt-0.5 text-[11px] text-[#64748B]">{tBrand('workspace')}</div>
          </div>
        </Link>
        <button
          type="button"
          onClick={() => setMobileOpen(false)}
          className="rounded-md p-1 text-[#64748B] hover:bg-[#F1F5F9] lg:hidden"
          aria-label="Close navigation"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      <nav className="flex-1 space-y-5 overflow-y-auto px-3 py-4" aria-label="Main navigation">
        {navGroups.map((group) => (
          <div key={group.label}>
            <div className="mb-1.5 px-2.5 text-[11px] font-medium uppercase tracking-wider text-[#64748B]">
              {group.label}
            </div>
            <div className="space-y-0.5">
              {group.items.map((item) => {
                const Icon = item.icon;
                const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setMobileOpen(false)}
                    className={cn(
                      'flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-[13px] transition-colors',
                      active
                        ? 'bg-[#EFF6FF] font-semibold text-[#2563EB]'
                        : 'font-medium text-[#475569] hover:bg-[#F1F5F9] hover:text-[#0F172A]'
                    )}
                  >
                    <Icon
                      className={cn(
                        'h-4 w-4 shrink-0',
                        active ? 'text-[#2563EB]' : 'text-[#64748B]'
                      )}
                    />
                    <span className="truncate">{item.label}</span>
                  </Link>
                );
              })}
            </div>
          </div>
        ))}
      </nav>

      <div className="shrink-0 space-y-2 border-t border-[#E2E8F0] p-3">
        <Link
          href="/settings"
          onClick={() => setMobileOpen(false)}
          className={cn(
            'flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-[13px] transition-colors',
            pathname === '/settings'
              ? 'bg-[#EFF6FF] font-semibold text-[#2563EB]'
              : 'font-medium text-[#475569] hover:bg-[#F1F5F9] hover:text-[#0F172A]'
          )}
        >
          <Settings className="h-4 w-4 shrink-0" />
          <span>{tNav('settings')}</span>
        </Link>

        <div className="flex items-center justify-between gap-2 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-2.5 py-2">
          <div className="flex min-w-0 items-center gap-2">
            <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#2563EB] text-xs font-semibold text-white">
              {initials}
            </div>
            <div className="min-w-0">
              <div className="truncate text-xs font-semibold text-[#0F172A]">
                {userName || 'ApplyMate User'}
              </div>
              <div className="truncate text-[11px] text-[#64748B]">
                {userRole || userEmail || 'Workspace'}
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={handleSignOut}
            className="rounded-md p-1.5 text-[#64748B] hover:bg-[#E2E8F0]/60 hover:text-[#0F172A]"
            title={tCommon('signOut')}
            aria-label={tCommon('signOut')}
          >
            <LogOut className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-[#F8FAFC]">
      {/* Desktop Sidebar */}
      <aside className="sticky top-0 hidden h-screen w-[240px] shrink-0 border-r border-[#E2E8F0] lg:block">
        {sidebarBody}
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen ? (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <aside className="h-full w-[264px] border-r border-[#E2E8F0] shadow-xl">
            {sidebarBody}
          </aside>
          <button
            type="button"
            className="flex-1 bg-[#0F172A]/35"
            aria-label="Close overlay"
            onClick={() => setMobileOpen(false)}
          />
        </div>
      ) : null}

      {/* Main Column */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-14 shrink-0 items-center justify-between gap-3 border-b border-[#E2E8F0] bg-white px-4 sm:px-6">
          <div className="flex min-w-0 items-center gap-2.5">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="rounded-lg border border-[#E2E8F0] p-1.5 text-[#475569] hover:bg-[#F1F5F9] lg:hidden"
              aria-label="Open menu"
            >
              <Menu className="h-4 w-4" />
            </button>
            <h1 className="truncate text-[15px] font-semibold text-[#0F172A]">{currentTitle}</h1>
            {demoPreview ? (
              <span className="hidden items-center gap-1.5 rounded-full border border-[#FDE68A] bg-[#FFFBEB] px-2.5 py-0.5 text-[11px] font-medium text-[#B45309] sm:inline-flex">
                <span className="h-1.5 w-1.5 rounded-full bg-[#D97706]" />
                {tCommon('demoBadge')}
              </span>
            ) : null}
          </div>

          <div className="flex items-center gap-2">
            <Button variant="secondary" size="sm" onClick={switchLanguage} className="h-8 px-2.5">
              {locale.toUpperCase()}
            </Button>

            <div className="relative">
              <button
                type="button"
                onClick={() => setNotifOpen((o) => !o)}
                className="relative flex h-8 w-8 items-center justify-center rounded-lg border border-[#E2E8F0] bg-white text-[#475569] hover:bg-[#F1F5F9]"
                aria-label="Notifications"
              >
                <Bell className="h-4 w-4" />
                {unreadCount > 0 ? (
                  <span className="absolute right-1.5 top-1.5 h-2 w-2 rounded-full bg-[#2563EB]" />
                ) : null}
              </button>

              {notifOpen ? (
                <div className="absolute right-0 mt-2 w-80 rounded-xl border border-[#E2E8F0] bg-white p-3 shadow-lg">
                  <div className="flex items-center justify-between border-b border-[#F1F5F9] pb-2">
                    <span className="text-xs font-semibold text-[#0F172A]">Notifications</span>
                    {unreadCount > 0 ? (
                      <button
                        type="button"
                        onClick={markAllRead}
                        className="text-[11px] font-medium text-[#2563EB] hover:underline"
                      >
                        Mark all read
                      </button>
                    ) : null}
                  </div>
                  <div className="mt-2 max-h-64 space-y-1.5 overflow-y-auto">
                    {notifications.length === 0 ? (
                      <p className="py-4 text-center text-xs text-[#64748B]">{tCommon('noData')}</p>
                    ) : (
                      notifications.slice(0, 8).map((n) => (
                        <div
                          key={n.id}
                          className={cn(
                            'rounded-lg border p-2.5 text-xs',
                            n.is_read
                              ? 'border-[#F1F5F9] bg-white text-[#64748B]'
                              : 'border-[#BFDBFE] bg-[#EFF6FF]/60 text-[#0F172A]'
                          )}
                        >
                          <div className="font-semibold">{n.title}</div>
                          <div className="mt-0.5 text-[11px] opacity-90">{n.body}</div>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              ) : null}
            </div>
          </div>
        </header>

        <main className="flex-1 p-4 pb-20 sm:p-6 lg:pb-8">
          <div className="mx-auto max-w-[1280px] space-y-5">
            {!demoPreview && (!supabaseReady || !geminiReady) ? (
              <ErrorAlert
                title={tCommon('setupRequired')}
                message={tCommon('setupRequiredDesc')}
              />
            ) : null}
            {children}
          </div>
        </main>

        {/* Mobile Bottom Nav (4 items max) */}
        <nav
          aria-label="Mobile quick navigation"
          className="fixed bottom-0 left-0 right-0 z-30 grid grid-cols-4 border-t border-[#E2E8F0] bg-white py-1.5 lg:hidden"
        >
          {[
            { href: '/dashboard', label: tNav('dashboard'), icon: LayoutDashboard },
            { href: '/resumes', label: tNav('resumes'), icon: FileText },
            { href: '/applications', label: tNav('applications'), icon: Kanban },
            { href: '/interview', label: tNav('interview'), icon: MessageSquare }
          ].map((item) => {
            const Icon = item.icon;
            const active = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  'flex flex-col items-center justify-center gap-0.5 py-1 text-[11px]',
                  active ? 'font-semibold text-[#2563EB]' : 'text-[#64748B]'
                )}
              >
                <Icon className="h-4 w-4" />
                <span className="truncate">{item.label}</span>
              </Link>
            );
          })}
        </nav>
      </div>
    </div>
  );
}
