/** Sub-tabs of the exit handover: the handover, Password credentials, Code and hosting. */
export function HandoverTabs({ active }: { active: 'handover' | 'credentials' | 'hosting' }) {
  const tabs = [
    { key: 'handover', label: 'Handover', href: '/next/handover' },
    { key: 'credentials', label: 'Password credentials', href: '/next/handover/credentials' },
    { key: 'hosting', label: 'Code and hosting', href: '/next/handover/hosting' },
  ] as const;
  return (
    <nav className="mb-4 flex flex-wrap gap-2 border-b border-dn-line" aria-label="Handover tabs">
      {tabs.map((t) => (
        <a
          key={t.key}
          href={t.href}
          aria-current={t.key === active ? 'page' : undefined}
          className={`-mb-px border-b-2 px-3 py-2 text-[13px] font-semibold no-underline ${t.key === active ? 'border-dn-navy text-dn-navy' : 'border-transparent text-[#657275] hover:text-dn-navy'}`}
        >
          {t.label}
        </a>
      ))}
    </nav>
  );
}
