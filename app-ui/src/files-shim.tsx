import React from 'react';

export function FileCard({ children, dir }: { children: React.ReactNode; dir?: string; lang?: string }) {
    return <div className="fl-wrap" dir={dir}>{children}</div>;
}
export function Header({ title, fact, intro }: { title: string; fact?: string; intro?: string }) {
    return <header className="fl-head">
        <h1 className="fl-title">{title}</h1>
        {fact && <div className="fl-fact">{fact}</div>}
        {intro && <p className="fl-intro">{intro}</p>}
    </header>;
}
export function Group({ label, heading, children }: { label: string; heading?: boolean; children: React.ReactNode }) {
    return <section className="fl-group">
        {heading ? <h2 className="fl-h2">{label}</h2> : <div className="fl-label">{label}</div>}
        {children}
    </section>;
}
export function Facts({ items }: { items: { label: string; value: string }[] }) {
    return <dl className="fl-facts">
        {items.map(i => <div key={i.label} className="fl-fact-row"><dt>{i.label}</dt><dd>{i.value}</dd></div>)}
    </dl>;
}
export function Closing({ children }: { children: React.ReactNode }) {
    return <p className="fl-closing">{children}</p>;
}

export function FileRouter({ children }: { children: React.ReactNode; [k: string]: any }) {
    return <>{children}</>;
}
