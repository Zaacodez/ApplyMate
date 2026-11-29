'use client';

import * as React from 'react';
import { useTranslations, useLocale } from 'next-intl';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { FileCheck2, Globe, Lock, Shield } from 'lucide-react';
import { toast } from 'sonner';
import { Link, useRouter } from '@/lib/i18n/routing';
import { createSupabaseBrowserClient } from '@/lib/supabase/client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { ErrorAlert } from '@/components/shared/primitives';

type AuthMode = 'login' | 'register' | 'forgot';

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(8)
});

const registerSchema = z.object({
  fullName: z.string().min(2).max(120),
  email: z.string().email(),
  password: z.string().min(8),
  language: z.enum(['en', 'id'])
});

const forgotSchema = z.object({
  email: z.string().email()
});

export function AuthPanel({
  initialMode,
  supabaseReady
}: {
  initialMode: AuthMode;
  supabaseReady: boolean;
}) {
  const t = useTranslations('auth');
  const tCommon = useTranslations('common');
  const tVal = useTranslations('validation');
  const locale = useLocale() as 'en' | 'id';
  const router = useRouter();

  const [mode, setMode] = React.useState<AuthMode>(initialMode);
  const [serverError, setServerError] = React.useState<string | null>(null);
  const [infoMessage, setInfoMessage] = React.useState<string | null>(null);
  const [submitting, setSubmitting] = React.useState(false);

  const schema = mode === 'login' ? loginSchema : mode === 'register' ? registerSchema : forgotSchema;

  const form = useForm<{
    fullName?: string;
    email: string;
    password?: string;
    language?: 'en' | 'id';
  }>({
    resolver: zodResolver(schema),
    defaultValues: {
      fullName: '',
      email: '',
      password: '',
      language: locale
    }
  });

  async function onSubmit(values: {
    fullName?: string;
    email: string;
    password?: string;
    language?: 'en' | 'id';
  }) {
    setServerError(null);
    setInfoMessage(null);

    if (!supabaseReady) {
      setServerError(tCommon('setupRequiredDesc'));
      return;
    }

    setSubmitting(true);
    try {
      const supabase = createSupabaseBrowserClient();

      if (mode === 'login') {
        const { error } = await supabase.auth.signInWithPassword({
          email: values.email,
          password: values.password ?? ''
        });
        if (error) {
          setServerError(error.message);
          return;
        }
        toast.success('Signed in');
        router.push('/dashboard');
        router.refresh();
      } else if (mode === 'register') {
        const { error } = await supabase.auth.signUp({
          email: values.email,
          password: values.password ?? '',
          options: {
            data: {
              full_name: values.fullName?.trim() ?? '',
              language: values.language ?? locale
            },
            emailRedirectTo: `${window.location.origin}/api/auth/callback?locale=${values.language ?? locale}`
          }
        });
        if (error) {
          setServerError(error.message);
          return;
        }
        setInfoMessage(t('registerSuccess'));
        toast.success(t('registerSuccess'));
      } else {
        const { error } = await supabase.auth.resetPasswordForEmail(values.email, {
          redirectTo: `${window.location.origin}/api/auth/callback?locale=${locale}&next=/${locale}/settings`
        });
        if (error) {
          setServerError(error.message);
          return;
        }
        setInfoMessage(t('recoverySent'));
      }
    } catch {
      setServerError(tCommon('errorGeneric'));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="grid min-h-screen grid-cols-1 bg-white lg:grid-cols-12">
      <div className="hidden flex-col justify-between border-r border-[#E2E8F0] bg-[#F8FAFC] p-10 lg:col-span-5 lg:flex">
        <Link href="/" className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#2563EB] text-white">
            <FileCheck2 className="h-4 w-4" />
          </div>
          <span className="text-base font-bold text-[#0F172A]">ApplyMate</span>
        </Link>

        <div className="space-y-6">
          <div>
            <h2 className="text-2xl font-bold leading-snug tracking-tight text-[#0F172A]">
              {t('leftHeadline')}
            </h2>
            <p className="mt-2 text-sm text-[#475569]">{t('leftSub')}</p>
          </div>
          <div className="space-y-3">
            {[
              { icon: Lock, title: t('trust1Title'), desc: t('trust1Desc') },
              { icon: Shield, title: t('trust2Title'), desc: t('trust2Desc') },
              { icon: Globe, title: t('trust3Title'), desc: t('trust3Desc') }
            ].map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.title}
                  className="flex gap-3 rounded-xl border border-[#E2E8F0] bg-white p-3.5"
                >
                  <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#EFF6FF] text-[#2563EB]">
                    <Icon className="h-4 w-4" />
                  </div>
                  <div>
                    <div className="text-xs font-semibold text-[#0F172A]">{item.title}</div>
                    <div className="mt-0.5 text-xs text-[#64748B]">{item.desc}</div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <p className="text-xs text-[#64748B]">{t('privacyNote')}</p>
      </div>

      <div className="flex items-center justify-center p-6 sm:p-10 lg:col-span-7">
        <div className="w-full max-w-[400px] space-y-6">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-[#0F172A]">
              {mode === 'login'
                ? t('signInTitle')
                : mode === 'register'
                  ? t('registerTitle')
                  : t('forgotTitle')}
            </h1>
            <p className="mt-1 text-sm text-[#64748B]">
              {mode === 'login'
                ? t('signInSubtitle')
                : mode === 'register'
                  ? t('registerSubtitle')
                  : t('forgotSubtitle')}
            </p>
          </div>

          <div className="grid grid-cols-3 rounded-lg border border-[#E2E8F0] bg-[#F1F5F9] p-1 text-xs font-medium">
            {(
              [
                ['login', t('tabs.signIn')],
                ['register', t('tabs.register')],
                ['forgot', t('tabs.recovery')]
              ] as const
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => {
                  setMode(key);
                  setServerError(null);
                  setInfoMessage(null);
                  form.clearErrors();
                }}
                className={`rounded-md py-1.5 transition-colors ${
                  mode === key
                    ? 'bg-white font-semibold text-[#0F172A] shadow-2xs'
                    : 'text-[#64748B] hover:text-[#0F172A]'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          {!supabaseReady ? (
            <ErrorAlert title={tCommon('setupRequired')} message={tCommon('setupRequiredDesc')} />
          ) : null}

          {serverError ? <ErrorAlert message={serverError} /> : null}
          {infoMessage ? (
            <div className="rounded-lg border border-[#A7F3D0] bg-[#ECFDF5] px-3.5 py-3 text-xs text-[#065F46]">
              {infoMessage}
            </div>
          ) : null}

          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4" noValidate>
            {mode === 'register' ? (
              <div className="space-y-1.5">
                <Label htmlFor="fullName">{t('fullName')}</Label>
                <Input
                  id="fullName"
                  autoComplete="name"
                  aria-describedby={form.formState.errors.fullName ? 'fullName-error' : undefined}
                  {...form.register('fullName')}
                />
                {form.formState.errors.fullName ? (
                  <p id="fullName-error" className="text-xs text-[#DC2626]">
                    {tVal('required')}
                  </p>
                ) : null}
              </div>
            ) : null}

            <div className="space-y-1.5">
              <Label htmlFor="email">{t('email')}</Label>
              <Input
                id="email"
                type="email"
                autoComplete="email"
                aria-describedby={form.formState.errors.email ? 'email-error' : undefined}
                {...form.register('email')}
              />
              {form.formState.errors.email ? (
                <p id="email-error" className="text-xs text-[#DC2626]">
                  {tVal('invalidEmail')}
                </p>
              ) : null}
            </div>

            {mode !== 'forgot' ? (
              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <Label htmlFor="password">{t('password')}</Label>
                  {mode === 'login' ? (
                    <button
                      type="button"
                      onClick={() => setMode('forgot')}
                      className="text-xs text-[#2563EB] hover:underline"
                    >
                      {t('forgotLink')}
                    </button>
                  ) : null}
                </div>
                <Input
                  id="password"
                  type="password"
                  autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                  aria-describedby={form.formState.errors.password ? 'password-error' : undefined}
                  {...form.register('password')}
                />
                {form.formState.errors.password ? (
                  <p id="password-error" className="text-xs text-[#DC2626]">
                    {tVal('passwordMin')}
                  </p>
                ) : null}
              </div>
            ) : null}

            {mode === 'register' ? (
              <div className="space-y-1.5">
                <Label htmlFor="language">{t('preferredLanguage')}</Label>
                <select
                  id="language"
                  className="flex h-9 w-full rounded-lg border border-[#E2E8F0] bg-white px-3 text-sm text-[#0F172A]"
                  {...form.register('language')}
                >
                  <option value="en">English (EN)</option>
                  <option value="id">Bahasa Indonesia (ID)</option>
                </select>
              </div>
            ) : null}

            <Button type="submit" className="w-full" disabled={submitting}>
              {submitting
                ? tCommon('loading')
                : mode === 'login'
                  ? t('submitSignIn')
                  : mode === 'register'
                    ? t('submitRegister')
                    : t('submitRecovery')}
            </Button>
          </form>

          <p className="text-center text-xs text-[#64748B]">{t('privacyNote')}</p>
        </div>
      </div>
    </div>
  );
}
