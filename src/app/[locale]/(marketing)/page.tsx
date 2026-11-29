import { getTranslations, setRequestLocale } from 'next-intl/server';
import {
  ArrowRight,
  Check,
  FileCheck2,
  FileText,
  Kanban,
  MessageSquare,
  Shield,
  Target
} from 'lucide-react';
import { Link } from '@/lib/i18n/routing';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { ScoreRing } from '@/components/shared/primitives';

export default async function LandingPage({
  params
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations('landing');
  const tBrand = await getTranslations('brand');
  const otherLocale = locale === 'en' ? 'id' : 'en';

  const steps = [
    { icon: FileText, title: t('steps.s1Title'), desc: t('steps.s1Desc') },
    { icon: Target, title: t('steps.s2Title'), desc: t('steps.s2Desc') },
    { icon: MessageSquare, title: t('steps.s3Title'), desc: t('steps.s3Desc') },
    { icon: Kanban, title: t('steps.s4Title'), desc: t('steps.s4Desc') }
  ];

  return (
    <div className="min-h-screen bg-white">
      <header className="sticky top-0 z-30 border-b border-[#E2E8F0] bg-white/95 backdrop-blur-xs">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
          <Link href="/" className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#2563EB] text-white">
              <FileCheck2 className="h-4 w-4" />
            </div>
            <span className="text-base font-bold tracking-tight text-[#0F172A]">
              {tBrand('name')}
            </span>
          </Link>

          <div className="flex items-center gap-2">
            <Button variant="secondary" size="sm" asChild>
              <Link href="/" locale={otherLocale}>
                {locale === 'en' ? 'ID' : 'EN'}
              </Link>
            </Button>
            <Button variant="ghost" size="sm" asChild className="hidden sm:inline-flex">
              <Link href="/login">{t('ctaSecondary')}</Link>
            </Button>
            <Button size="sm" asChild>
              <Link href="/register">{t('ctaPrimary')}</Link>
            </Button>
          </div>
        </div>
      </header>

      <main>
        <section className="mx-auto grid max-w-6xl grid-cols-1 items-center gap-10 px-4 py-14 sm:px-6 lg:grid-cols-12 lg:py-20">
          <div className="space-y-5 lg:col-span-6">
            <Badge variant="default" className="rounded-full px-3 py-1">
              <Shield className="h-3.5 w-3.5" />
              {t('badge')}
            </Badge>
            <h1 className="text-3xl font-bold leading-[1.12] tracking-tight text-[#0F172A] sm:text-4xl lg:text-[42px]">
              {t('heroTitle')}
            </h1>
            <p className="text-[15px] leading-relaxed text-[#475569]">{t('heroSubtitle')}</p>
            <div className="flex flex-wrap items-center gap-3 pt-1">
              <Button size="lg" asChild>
                <Link href="/register">
                  {t('ctaPrimary')}
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </Button>
              <Button variant="secondary" size="lg" asChild>
                <Link href="/dashboard">{t('ctaDashboard')}</Link>
              </Button>
            </div>
            <div className="flex flex-wrap items-center gap-5 pt-2 text-xs text-[#64748B]">
              <span className="inline-flex items-center gap-1.5">
                <Check className="h-3.5 w-3.5 text-[#059669]" />
                {t('trustPdf')}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Check className="h-3.5 w-3.5 text-[#059669]" />
                {t('trustPrivacy')}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Check className="h-3.5 w-3.5 text-[#059669]" />
                {t('trustNoTrain')}
              </span>
            </div>
          </div>

          <div className="lg:col-span-6">
            <div className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-3 shadow-sm">
              <div className="flex items-center justify-between px-2 pb-2.5 text-xs text-[#64748B]">
                <div className="flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-full bg-[#CBD5E1]" />
                  <span className="h-2.5 w-2.5 rounded-full bg-[#CBD5E1]" />
                  <span className="h-2.5 w-2.5 rounded-full bg-[#CBD5E1]" />
                </div>
                <span className="font-mono text-[11px]">applymate / matcher</span>
                <Badge variant="success">Deterministic Score</Badge>
              </div>
              <Card className="space-y-4 p-4">
                <div className="flex items-center justify-between gap-4">
                  <div>
                    <div className="text-xs text-[#64748B]">Sample Preview · Product Engineering</div>
                    <div className="text-sm font-semibold text-[#0F172A]">
                      Senior Frontend Engineer (Web)
                    </div>
                  </div>
                  <ScoreRing score={82} size={68} stroke={6} />
                </div>
                <div className="grid grid-cols-2 gap-2.5 text-xs">
                  <div className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-2.5">
                    <div className="text-[#64748B]">Technical Skills (40%)</div>
                    <div className="mt-0.5 font-mono font-semibold tabular-nums text-[#0F172A]">
                      88% · 7/8 matched
                    </div>
                  </div>
                  <div className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-2.5">
                    <div className="text-[#64748B]">Experience (25%)</div>
                    <div className="mt-0.5 font-mono font-semibold tabular-nums text-[#0F172A]">
                      80% · 4 yrs aligned
                    </div>
                  </div>
                </div>
                <div className="space-y-1.5">
                  <div className="text-[11px] font-medium uppercase tracking-wider text-[#64748B]">
                    Extracted Skill Evidence
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    <Badge variant="success">TypeScript</Badge>
                    <Badge variant="success">Next.js</Badge>
                    <Badge variant="success">PostgreSQL</Badge>
                    <Badge variant="warning">GraphQL (Partial)</Badge>
                    <Badge variant="danger">OpenTelemetry (Missing)</Badge>
                  </div>
                </div>
              </Card>
            </div>
          </div>
        </section>

        <section className="border-t border-[#E2E8F0] bg-[#F8FAFC] py-14">
          <div className="mx-auto max-w-6xl px-4 sm:px-6">
            <div className="text-xs font-semibold uppercase tracking-wider text-[#2563EB]">
              {t('workflowEyebrow')}
            </div>
            <h2 className="mt-1 text-2xl font-bold tracking-tight text-[#0F172A]">
              {t('workflowTitle')}
            </h2>
            <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {steps.map((step) => {
                const Icon = step.icon;
                return (
                  <Card key={step.title} className="space-y-2.5 p-5">
                    <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#EFF6FF] text-[#2563EB]">
                      <Icon className="h-4 w-4" />
                    </div>
                    <h3 className="text-sm font-semibold text-[#0F172A]">{step.title}</h3>
                    <p className="text-xs leading-relaxed text-[#475569]">{step.desc}</p>
                  </Card>
                );
              })}
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}
