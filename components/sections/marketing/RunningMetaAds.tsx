import { Card, SectionHeader } from '@/components/ui/Card';
import { DataGapInline } from '@/components/ui/DataGap';
import { ownerFor } from '@/config/data-gap-owners';
import { isLiveCampaign } from '@/lib/marketing/recency';
import type { MetaAdReport } from '@/lib/meta/ad-report';
import type { MetaAdSummary } from '@/lib/meta/ad-insights';

const aed = (n: number | null) => n == null ? '—' : `AED ${n.toLocaleString('en-US', { maximumFractionDigits: 2 })}`;

export function RunningMetaAds({ report, range, campaign }: { report: MetaAdReport; range: { from: string; to: string }; campaign?: string }) {
  const groups = new Map<string, { name: string; ads: MetaAdSummary[] }>();
  for (const ad of report.ads) {
    const group = groups.get(ad.campaignKey) ?? { name: ad.campaign, ads: [] };
    group.ads.push(ad);
    groups.set(ad.campaignKey, group);
  }
  return (
    <Card>
      <SectionHeader tag="M2" eyebrow="Meta · synced daily insights" title="Running ads" />
      <div className="space-y-4 px-5 pb-5 pt-4">
        <p className="text-[11.5px] leading-snug text-ink-soft">
          {range.from} → {range.to}{campaign ? ` · ${campaign}` : ''}. Spend and Meta-reported leads per ad in this window.
          {' '}LIVE means insight rows in its final 7 days; it does not describe the ad&apos;s current on/off setting.
          {' '}First and last seen are within this window. Leads include messaging starts and remain separate from CRM bookings.
        </p>
        {!report.available ? <DataGapInline detail={report.note ?? 'ad-level data unavailable'} owner={ownerFor('spend')} /> : (
          [...groups.entries()].map(([key, group]) => (
            <div key={key} className="overflow-x-auto rounded-xl border border-line">
              <table className="w-full min-w-[740px] text-left text-[11px]">
                <caption className="bg-surface px-3 py-2 text-left text-[12px] font-semibold text-ink">{group.name}</caption>
                <thead className="text-[10px] uppercase text-ink-faint">
                  <tr>{['Ad / ad set', 'Recency', 'First seen', 'Last seen', 'Spend', 'Leads', 'Cost / lead'].map((title, i) => (
                    <th key={title} scope="col" className={`px-3 py-2 ${i >= 4 ? 'text-right' : ''}`}>{title}</th>
                  ))}</tr>
                </thead>
                <tbody>
                  {group.ads.map((ad) => (
                    <tr key={ad.key} className="border-t border-line align-top">
                      <th scope="row" className="max-w-[320px] break-words px-3 py-2 font-medium text-ink">
                        {ad.ad}<span className="mt-0.5 block text-[10px] font-normal text-ink-faint">{ad.adSet}</span>
                      </th>
                      <td className="px-3 py-2">
                        {isLiveCampaign(ad, range.to) ? (
                          <span className="rounded-full px-2 py-0.5 text-[9.5px] font-bold uppercase tracking-wide" style={{ backgroundColor: '#e7efe6', color: '#2C5E3F' }}>LIVE</span>
                        ) : <span className="text-ink-faint">Earlier in range</span>}
                      </td>
                      <td className="whitespace-nowrap px-3 py-2 tabular-nums">{ad.firstDate}</td>
                      <td className="whitespace-nowrap px-3 py-2 tabular-nums">{ad.lastDate}</td>
                      <td className="whitespace-nowrap px-3 py-2 text-right tabular-nums">{aed(ad.spend)}</td>
                      <td className="px-3 py-2 text-right tabular-nums">{ad.leads == null ? '—' : ad.leads.toLocaleString('en-US')}</td>
                      <td className="whitespace-nowrap px-3 py-2 text-right tabular-nums">{aed(ad.costPerLead)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ))
        )}
      </div>
    </Card>
  );
}
