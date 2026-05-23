import { type NextRequest, NextResponse } from 'next/server';
import { createServerClient } from '@supabase/ssr';

export async function GET(request: NextRequest) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get('code');
  const next = searchParams.get('next') ?? '/app';

  if (!code) {
    return NextResponse.redirect(`${origin}/auth/sign-in?error=missing_code`);
  }

  // Build the redirect response first so we can set cookies on it directly.
  // This is the correct pattern for @supabase/ssr in a Next.js Route Handler:
  // cookies set via NextResponse.cookies are included in the redirect response.
  const redirectTo = new URL('/onboarding', origin);
  const redirectResponse = NextResponse.redirect(redirectTo);

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll: () => request.cookies.getAll(),
        setAll: (toSet) => {
          toSet.forEach(({ name, value, options }) =>
            redirectResponse.cookies.set(name, value, options),
          );
        },
      },
    },
  );

  const { error } = await supabase.auth.exchangeCodeForSession(code);

  if (error) {
    return NextResponse.redirect(new URL(`/auth/sign-in?error=${encodeURIComponent(error.message)}`, origin));
  }

  // Check whether the user has a household already
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) {
    return NextResponse.redirect(new URL('/auth/sign-in?error=no_user', origin));
  }

  const { data: memberships } = await supabase
    .from('household_members')
    .select('household_id')
    .limit(1);

  const destination = memberships && memberships.length > 0 ? next : '/onboarding';
  redirectResponse.headers.set('Location', new URL(destination, origin).toString());

  return redirectResponse;
}
