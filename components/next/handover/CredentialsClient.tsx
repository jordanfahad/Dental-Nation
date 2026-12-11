'use client';

import { useEffect, useState, useTransition } from 'react';
import { requestCode, revealLogin } from '@/app/(app)/next/handover/credentials/actions';

interface Login { username: string; password: string; url: string; notes: string }
type State = { step: 'code'; requestId: string; sentTo: string } | { step: 'shown'; login: Login };

const HIDE_AFTER_S = 60;

function Row({ k, label }: { k: string; label: string }) {
  const [state, setState] = useState<State | null>(null);
  const [code, setCode] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [left, setLeft] = useState(HIDE_AFTER_S);
  const [pending, start] = useTransition();

  // A shown login hides itself after a minute.
  useEffect(() => {
    if (state?.step !== 'shown') return;
    setLeft(HIDE_AFTER_S);
    const t = setInterval(() => setLeft((s) => {
      if (s <= 1) { clearInterval(t); setState(null); return 0; }
      return s - 1;
    }), 1000);
    return () => clearInterval(t);
  }, [state?.step]);

  const view = () => start(async () => {
    setError(null); setCode('');
    const r = await requestCode(k);
    if (r.ok) setState({ step: 'code', requestId: r.requestId, sentTo: r.sentTo });
    else setError(r.error);
  });
  const open = () => state?.step === 'code' && start(async () => {
    setError(null);
    const r = await revealLogin(state.requestId, code);
    if (r.ok) setState({ step: 'shown', login: r.login });
    else setError(r.error);
  });
  const copy = (v: string) => navigator.clipboard?.writeText(v).catch(() => undefined);

  return (
    <li className="rounded-md border border-dn-line bg-white p-3">
      <div className="flex flex-wrap items-center gap-3">
        <p className="m-0 min-w-0 flex-1 text-[13.5px] font-bold text-dn-navy">{label}</p>
        {!state ? (
          <button onClick={view} disabled={pending} className="rounded-md bg-dn-navy px-3 py-1.5 text-[12.5px] font-semibold text-white disabled:opacity-60">
            {pending ? 'Sending code…' : 'View'}
          </button>
        ) : (
          <button onClick={() => { setState(null); setError(null); }} className="rounded-md border border-dn-line px-3 py-1.5 text-[12.5px] font-semibold text-dn-navy">
            {state.step === 'shown' ? `Hide (${left}s)` : 'Cancel'}
          </button>
        )}
      </div>

      {state?.step === 'code' ? (
        <div className="mt-3 rounded-md bg-[#f4f7f5] p-3">
          <p className="m-0 text-[12.5px] text-dn-ink">A 6 digit code was emailed to {state.sentTo}. Enter it here within 10 minutes.</p>
          <div className="mt-2 flex flex-wrap gap-2">
            <input
              value={code}
              onChange={(e) => setCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
              onKeyDown={(e) => { if (e.key === 'Enter') open(); }}
              inputMode="numeric"
              autoComplete="one-time-code"
              placeholder="Code"
              className="w-[130px] rounded-md border border-dn-line bg-white px-2.5 py-1.5 text-[15px] tracking-[3px] text-dn-ink"
            />
            <button onClick={open} disabled={pending || code.length !== 6} className="rounded-md bg-dn-navy px-3 py-1.5 text-[12.5px] font-semibold text-white disabled:opacity-60">
              {pending ? 'Checking…' : 'Open'}
            </button>
          </div>
        </div>
      ) : null}

      {state?.step === 'shown' ? (
        <dl className="m-0 mt-3 grid grid-cols-[110px_1fr] gap-x-3 gap-y-1.5 rounded-md bg-[#f4f7f5] p-3 text-[12.5px] text-dn-ink">
          {([['Username', state.login.username], ['Password', state.login.password], ['Link', state.login.url], ['Notes', state.login.notes]] as const).filter(([, v]) => v).map(([n, v]) => (
            <div key={n} className="contents">
              <dt className="font-semibold text-[#4d5b5f]">{n}</dt>
              <dd className="m-0 flex min-w-0 items-center gap-2">
                <span className="break-all font-mono">{v}</span>
                {n === 'Username' || n === 'Password' ? (
                  <button onClick={() => copy(v)} className="shrink-0 text-[11.5px] font-semibold text-dn-navy underline">Copy</button>
                ) : null}
              </dd>
            </div>
          ))}
        </dl>
      ) : null}

      {error ? <p className="m-0 mt-2 text-[12px] text-[#b42318]">{error}</p> : null}
    </li>
  );
}

export function CredentialsClient({ items }: { items: { key: string; label: string }[] }) {
  return (
    <ul className="m-0 grid list-none gap-3 p-0 md:grid-cols-2">
      {items.map((i) => <Row key={i.key} k={i.key} label={i.label} />)}
    </ul>
  );
}
