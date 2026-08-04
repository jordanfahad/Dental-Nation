import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { bumpShareView, resolveShareToken } from '@/lib/board/shareLinks';
import { getLiveFacts } from '@/lib/investor/live';
import { LuxViewer } from '@/components/investor/lux/LuxViewer';

export const dynamic = 'force-dynamic';
export const maxDuration = 60;

export const metadata: Metadata = {
  title: 'Dental Nation — How the growth machine works',
  robots: { index: false, follow: false, nocache: true, noarchive: true },
};

/**
 * The investor viewer.
 *
 * The token is the credential — there is no password behind it — so it is
 * validated server-side on every request and scoped to `funnel`. A growth or
 * handover token pasted into this URL is a 404, and so is a revoked or expired
 * one. A visitor can never tell which it was.
 *
 * This validation deliberately sits ABOVE the data fetch. An earlier version of
 * this file treated the token as "a label, not a credential" while it rendered
 * sample data, which was fine then and became a hole the moment real figures
 * arrived. Ordering it this way means the hole cannot reopen by someone simply
 * binding a new query below.
 *
 * 🔒 PII: every figure on this page comes from lib/investor/live.ts, which reads
 * only the `inv` schema — aggregate-only views that suppress small cohorts in
 * SQL (migration 0023). No patient name, phone number or medical record number
 * exists in the data surface this route can reach. The gated screenshots are
 * served by ./plate/[id]/route.ts, which re-validates the same token before it
 * returns a single byte.
 */
export default async function InvestorViewerPage({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const { token } = await params;

  const link = await resolveShareToken(token, 'funnel');
  if (!link) notFound();

  await bumpShareView(token);

  const live = await getLiveFacts();

  return <LuxViewer recipientLabel={link.label || 'the board'} token={token} live={live} />;
}
