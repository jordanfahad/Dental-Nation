import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { NextResponse } from 'next/server';
import { resolveShareToken } from '@/lib/board/shareLinks';
import { plate } from '@/config/investor-evidence';

export const dynamic = 'force-dynamic';

/**
 * Serves the gated plates — the frames that show real spend and lead figures.
 *
 * Why this route exists at all. Anything under public/ is served by the CDN
 * before any application code runs, and public/board-assets is additionally
 * excluded from the auth middleware (without that exclusion a board member
 * downloading the deck receives the login page delivered as a .pptx). So a
 * screenshot of the dashboard parked in public/ is readable by anyone who can
 * guess a filename. Renaming it with a random suffix is obscurity, not access
 * control — it survives exactly as long as nobody shares the URL.
 *
 * These files therefore live OUTSIDE public/, in private/investor-plates/, and
 * reach a browser only through this handler, which validates the same token
 * that gates the page they appear on. Revoke the link and the images die with
 * it.
 *
 * The website plates are not routed through here: they are photographs of pages
 * anyone can already visit, and paying a serverless invocation to protect a
 * public marketing page would be theatre.
 */
export async function GET(
  _req: Request,
  { params }: { params: Promise<{ token: string; id: string }> },
) {
  const { token, id } = await params;

  const link = await resolveShareToken(token, 'funnel');
  if (!link) return new NextResponse(null, { status: 404 });

  let file: string;
  let access: string;
  try {
    const p = plate(id);
    file = p.file;
    access = p.access;
  } catch {
    return new NextResponse(null, { status: 404 });
  }

  // Only gated plates are served from disk here. A public plate requested
  // through this route is a mistake in the caller, not something to satisfy.
  if (access !== 'gated') return new NextResponse(null, { status: 404 });

  // `file` comes from the registry, never from the URL, so the id cannot be
  // walked into a path. Belt and braces: reject anything with a separator.
  if (file.includes('/') || file.includes('\\') || file.includes('..')) {
    return new NextResponse(null, { status: 400 });
  }

  try {
    const bytes = await readFile(join(process.cwd(), 'private', 'investor-plates', file));
    return new NextResponse(new Uint8Array(bytes), {
      headers: {
        'Content-Type': 'image/jpeg',
        // Private: a shared cache must never hold a frame that was released to
        // one revocable link.
        'Cache-Control': 'private, max-age=300, must-revalidate',
        'X-Content-Type-Options': 'nosniff',
      },
    });
  } catch {
    return new NextResponse(null, { status: 404 });
  }
}
