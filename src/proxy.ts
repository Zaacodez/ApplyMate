import { NextResponse, type NextRequest } from 'next/server';
import createIntlMiddleware from 'next-intl/middleware';
import { createServerClient } from '@supabase/ssr';
import { routing } from './lib/i18n/routing';
import { isSupabaseConfigured } from './lib/supabase/env';

const handleI18nRouting = createIntlMiddleware(routing);

const PROTECTED_SEGMENTS = [
  '/dashboard',
  '/resumes',
  '/analyzer',
  '/matcher',
  '/optimizer',
  '/cover-letters',
  '/interview',
  '/applications',
  '/career',
  '/settings'
];

const AUTH_SEGMENTS = ['/login', '/register', '/forgot-password'];

function stripLocalePrefix(pathname: string): { locale: string; rest: string } {
  const match = pathname.match(/^\/(en|id)(\/.*|$)/);
  if (match) {
    return { locale: match[1] ?? 'en', rest: match[2] || '/' };
  }
  return { locale: 'en', rest: pathname };
}

export async function proxy(request: NextRequest) {
  const response = handleI18nRouting(request);
  const { pathname } = request.nextUrl;

  if (pathname.startsWith('/api') || pathname.startsWith('/_next')) {
    return response;
  }

  if (!isSupabaseConfigured()) {
    return response;
  }

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value, options }) => {
            request.cookies.set(name, value);
            response.cookies.set(name, value, options);
          });
        }
      }
    }
  );

  const {
    data: { user }
  } = await supabase.auth.getUser();

  const { locale, rest } = stripLocalePrefix(pathname);
  const isProtected = PROTECTED_SEGMENTS.some((seg) => rest === seg || rest.startsWith(`${seg}/`));
  const isAuthPage = AUTH_SEGMENTS.some((seg) => rest === seg || rest.startsWith(`${seg}/`));

  if (isProtected && !user) {
    const loginUrl = new URL(`/${locale}/login`, request.url);
    loginUrl.searchParams.set('next', pathname);
    return NextResponse.redirect(loginUrl);
  }

  if (isAuthPage && user) {
    return NextResponse.redirect(new URL(`/${locale}/dashboard`, request.url));
  }

  return response;
}

export const config = {
  matcher: ['/((?!api|_next|_vercel|.*\\..*).*)']
};
