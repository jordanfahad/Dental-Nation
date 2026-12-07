'use client';

import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { resetRecipients, saveRecipients } from './recipientActions';

export interface RecipientRow {
  kind: string;
  label: string;
  when: string;
  to: string[];
  cc: string[];
  edited: string | null;
  defaults: { to: string[]; cc: string[] };
}

interface Props { rows: RecipientRow[]; people: { key: string; name: string }[] }

type Slot = '' | 'to' | 'cc';
interface Draft { kind: string; slots: Record<string, Slot>; otherTo: string; otherCc: string }

const split = (s: string) => s.split(/[,;\s]+/).map((x) => x.trim()).filter(Boolean);

export function RecipientsClient({ rows, people }: Props) {
  const router = useRouter();
  const [draft, setDraft] = useState<Draft | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const known = new Set(people.map((p) => p.key));
  const nameOf = (r: string) => people.find((p) => p.key === r)?.name ?? r;
  const names = (l: string[]) => (l.length ? l.map(nameOf).join(', ') : 'nobody');

  const open = (r: RecipientRow) => {
    setError(null);
    const slots: Record<string, Slot> = {};
    for (const p of people) slots[p.key] = r.to.includes(p.key) ? 'to' : r.cc.includes(p.key) ? 'cc' : '';
    setDraft({
      kind: r.kind,
      slots,
      otherTo: r.to.filter((x) => !known.has(x)).join(', '),
      otherCc: r.cc.filter((x) => !known.has(x)).join(', '),
    });
  };

  const run = (fn: () => Promise<{ ok: boolean; error?: string }>) =>
    startTransition(async () => {
      const res = await fn();
      if (res.ok) { setDraft(null); setError(null); router.refresh(); }
      else setError(res.error ?? 'Could not save.');
    });

  const save = () => {
    if (!draft) return;
    const pick = (s: Slot) => people.filter((p) => draft.slots[p.key] === s).map((p) => p.key);
    run(() => saveRecipients(draft.kind, [...pick('to'), ...split(draft.otherTo)], [...pick('cc'), ...split(draft.otherCc)]));
  };

  const field = 'w-full rounded-md border border-line bg-card px-2.5 py-1.5 text-[13px] text-ink';

  return (
    <div className="mt-4 flex flex-col gap-3">
      {rows.map((r) => (
        <div key={r.kind} className="rounded-card border border-line p-4">
          <div className="flex flex-wrap items-start gap-3">
            <div className="min-w-0 flex-1">
              <p className="text-[13px] font-semibold text-ink">{r.label}</p>
              <p className="text-[11px] text-ink-faint">{r.when}{r.edited ? ` · ${r.edited}` : ''}</p>
              <p className="mt-2 text-[12.5px] text-ink-soft"><span className="font-medium text-ink">To:</span> {names(r.to)}</p>
              <p className="text-[12.5px] text-ink-soft"><span className="font-medium text-ink">Cc:</span> {names(r.cc)}</p>
            </div>
            {draft?.kind !== r.kind ? (
              <button onClick={() => open(r)} className="rounded-md border border-line px-3 py-1.5 text-[12.5px] text-ink-soft transition hover:text-ink">
                Edit
              </button>
            ) : null}
          </div>

          {draft?.kind === r.kind ? (
            <div className="mt-4 rounded-card border border-line bg-panel/30 p-4">
              <div className="grid gap-x-4 gap-y-2 sm:grid-cols-2">
                {people.map((p) => (
                  <label key={p.key} className="flex items-center justify-between gap-3 text-[12.5px] text-ink-soft">
                    {p.name}
                    <select
                      value={draft.slots[p.key]}
                      onChange={(e) => setDraft({ ...draft, slots: { ...draft.slots, [p.key]: e.target.value as Slot } })}
                      className="w-[130px] rounded-md border border-line bg-card px-2 py-1 text-[12.5px] text-ink"
                    >
                      <option value="">Not included</option>
                      <option value="to">To</option>
                      <option value="cc">Cc</option>
                    </select>
                  </label>
                ))}
              </div>
              <div className="mt-4 grid gap-3 sm:grid-cols-2">
                <label className="block">
                  <span className="mb-1 block text-[11px] font-medium uppercase tracking-wide text-ink-faint">Other people in To</span>
                  <input value={draft.otherTo} onChange={(e) => setDraft({ ...draft, otherTo: e.target.value })} className={field} placeholder="name@dentalnation.com, separate with commas" />
                </label>
                <label className="block">
                  <span className="mb-1 block text-[11px] font-medium uppercase tracking-wide text-ink-faint">Other people in Cc</span>
                  <input value={draft.otherCc} onChange={(e) => setDraft({ ...draft, otherCc: e.target.value })} className={field} placeholder="name@dentalnation.com, separate with commas" />
                </label>
              </div>
              <div className="mt-4 flex flex-wrap items-center gap-2">
                {r.edited ? (
                  <button
                    onClick={() => { if (confirm(`Go back to the original list for ${r.label}? To: ${names(r.defaults.to)}. Cc: ${names(r.defaults.cc)}.`)) run(() => resetRecipients(r.kind)); }}
                    disabled={pending}
                    className="rounded-md border border-line px-3 py-1.5 text-[12.5px] text-ink-soft transition hover:text-ink disabled:opacity-60"
                  >
                    Reset to original
                  </button>
                ) : null}
                <div className="ml-auto flex items-center gap-2">
                  <button onClick={() => { setDraft(null); setError(null); }} className="rounded-md border border-line px-3 py-1.5 text-[12.5px] text-ink-soft transition hover:text-ink">
                    Cancel
                  </button>
                  <button onClick={save} disabled={pending} className="rounded-md bg-accent px-4 py-1.5 text-[12.5px] font-medium text-white transition hover:bg-accent-600 disabled:opacity-60">
                    {pending ? 'Saving…' : 'Save'}
                  </button>
                </div>
              </div>
              {error ? <p className="mt-2 text-[12px] text-stop">{error}</p> : null}
            </div>
          ) : null}
        </div>
      ))}
    </div>
  );
}
