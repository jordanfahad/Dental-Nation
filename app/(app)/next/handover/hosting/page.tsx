import type { Metadata } from 'next';
import { PreviewShell } from '@/components/next/PreviewShell';
import { HandoverTabs } from '@/components/next/handover/HandoverTabs';
import { HostingView } from '@/components/next/handover/HostingView';

/** Code and hosting handover (/next/handover/hosting): moving the dashboard to Azure. */
export const metadata: Metadata = {
  title: 'Code and hosting',
  robots: { index: false, follow: false, nocache: true, noarchive: true },
};

export default function HostingPage() {
  return (
    <PreviewShell active="Projects">
      <main className="mx-auto max-w-[1100px] px-4 pb-6 pt-6 sm:px-8 sm:pt-7">
        <HandoverTabs active="hosting" />
        <HostingView />
      </main>
    </PreviewShell>
  );
}
