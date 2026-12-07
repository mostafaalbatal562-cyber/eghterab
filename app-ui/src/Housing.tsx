import { Ic } from './icons';
import React, { useEffect, useState } from 'react';
import { api, rel } from './api';
import { fmtNum, dirFor, type Lang } from './i18n';
import type { H } from './h';
import { TrustBadge, ZoneBar } from './Features';

export type HState = { unlocked: string[]; agree: Record<string, number>; mine: { id: string; title: string; area: string; price: number }[]; uniDone: boolean; joined: boolean; friends: string[]; profile: { name: string; home: string; expat: string; uni: string } };
export const initialHState: HState = { unlocked: [], agree: {}, mine: [], uniDone: false, joined: false, friends: [], profile: { name: '', home: '', expat: '', uni: '' } };

function Shield({ size = 14, gold = false }: { size?: number; gold?: boolean }) {
    const c = gold ? '#E3C57B' : '#7FC8A0';
    return <svg width={size} height={size} viewBox="0 0 24 24" fill="none"><path d="M12 2l8 3v6c0 5-3.5 9.3-8 11-4.5-1.7-8-6-8-11V5l8-3z" fill={c} /><path d="M8.5 12l2.5 2.5 4.5-5" stroke={gold ? '#0C1A12' : '#0C1A12'} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg>;
}

const scenes = [
    { wall: '#2b3a5c', floor: '#1b2540', accent: '#C6BFAE', sky: '#9BD4B0' },
    { wall: '#4a2f4f', floor: '#1C2220', accent: '#f472b6', sky: '#E3C57B' },
    { wall: '#1f4a49', floor: '#122b2e', accent: '#7FC8A0', sky: '#a5b4fc' },
    { wall: '#4a3a1f', floor: '#2b2312', accent: '#E3C57B', sky: '#B7D8C4' },
];

export function AptPhoto({ v }: { v: number }) {
    const s = scenes[v % scenes.length];
    return <svg viewBox="0 0 200 110" width="100%" height="100%" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
        <rect width="200" height="110" fill={s.wall} />
        <rect y="78" width="200" height="32" fill={s.floor} />
        <rect x="124" y="14" width="56" height="44" rx="3" fill={s.sky} opacity="0.85" />
        <path d="M152 14v44M124 36h56" stroke={s.wall} strokeWidth="3" />
        <rect x="20" y="52" width="82" height="30" rx="6" fill={s.accent} />
        <rect x="20" y="44" width="30" height="14" rx="5" fill="#ffffffcc" />
        <rect x="16" y="78" width="6" height="8" fill="#0006" /><rect x="98" y="78" width="6" height="8" fill="#0006" />
        <circle cx="112" cy="70" r="8" fill="#ffe1a8" opacity="0.9" /><rect x="110" y="76" width="4" height="10" fill="#ffe1a8" opacity="0.7" />
        <rect x="30" y="16" width="40" height="22" rx="2" fill="#ffffff22" /><rect x="34" y="20" width="32" height="14" rx="1" fill={s.accent} opacity="0.5" />
    </svg>;
}

type Post = { id: string; owner: string; title: string; area: string; price: number; beds: number; desc: string; address: string; posted: string; photo: number; mine?: boolean };

function Pay({ h, amount, purpose, onPaid, onBack, lang }: { h: H; amount: number; purpose: string; onPaid: () => void; onBack: () => void; lang: Lang }) {
    const [busy, setBusy] = useState(false);
    const amt = `${fmtNum(amount, lang)} ${h.currency}`;
    return <div className="mg-screen">
        <div className="mg-vhead">
            <button type="button" className="mg-back" onClick={onBack}>{lang === 'ar' ? '→' : '←'}</button>
            <div className="mg-vtitle">{h.pay.title}</div>
        </div>
        <div className="mg-demo-pill">{h.pay.demo}</div>
        <div className="mg-pay-sum"><span>{purpose}</span><b>{amt}</b></div>
        <div className="mg-card-mock">
            <div className="mg-card-chip" />
            <div className="mg-card-no" dir="ltr">{h.pay.cardNoVal}</div>
            <div className="mg-card-row"><span>{h.pay.cardNameVal}</span><span dir="ltr">{h.pay.expVal}</span></div>
        </div>
        <div className="mg-lock-note"><Shield size={11} /> {h.pay.toCompany}</div>
        <button type="button" className={'mg-btn solid wide mg-vnext' + (busy ? ' off' : '')} onClick={() => { if (busy) return; setBusy(true); setTimeout(onPaid, 1200); }}>{busy ? h.pay.paying : h.pay.pay(amt)}</button>
    </div>;
}

function RentChat({ h, lang, owner, onBack, onAgree }: { h: H; lang: Lang; owner: string; onBack: () => void; onAgree: () => void }) {
    const [msgs, setMsgs] = useState([{ id: 1, mine: false, text: h.chat.seed[0] }, { id: 2, mine: true, text: h.chat.seed[1] }]);
    const [draft, setDraft] = useState('');
    const send = () => { const x = draft.trim(); if (!x) return; setMsgs([...msgs, { id: msgs.length + 1, mine: true, text: x }]); setDraft(''); };
    return <div className="mg-screen mg-chat">
        <div className="mg-chat-head">
            <button type="button" className="mg-back" onClick={onBack}>{lang === 'ar' ? '→' : '←'}</button>
            <div>
                <div className="mg-chat-name">{owner} <Shield size={12} gold /></div>
                <div className="mg-chat-sub">{h.verifiedOwner}</div>
            </div>
            <button type="button" className="mg-mini" onClick={onAgree}>{h.detail.agree}</button>
        </div>
        <div className="mg-chat-body">
            {msgs.map((m) => <div key={m.id} className={'mg-msg ' + (m.mine ? 'me' : 'them')}>{!m.mine && <span className="mg-msg-av">{owner.replace(/^[^ ]+ /, '')[0]}</span>}<div className="mg-bubble">{m.text}<span className="mg-time">{h.chat.time}{m.mine ? ' ' : ''}</span></div></div>)}
            <div className="mg-sys-pill"><Shield size={12} /> {h.chat.sys}</div>
        </div>
        <div className="mg-chat-input">
            <input value={draft} style={{ direction: dirFor(lang) }} onChange={(e) => setDraft(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') send(); }} placeholder={h.chat.placeholder} />
            <button type="button" className="mg-send" onClick={send}><svg width="16" height="16" viewBox="0 0 20 20"><path d="M2 10l16-7-5 7 5 7z" fill="#fff" /></svg></button>
        </div>
    </div>;
}

function Agree({ h, lang, id, level, setLevel, onBack }: { h: H; lang: Lang; id: string; level: number; setLevel: (n: number) => void; onBack: () => void }) {
    const ref = 'MG-' + fmtNum(2026, lang) + '-' + fmtNum(1000 + (id.charCodeAt(id.length - 1) % 9) * 37 + 412, lang);
    if (level >= 3) return <div className="mg-screen mg-success">
        <div className="mg-success-badge"><Shield size={46} /></div>
        <div className="mg-success-title">{h.agree.doneTitle}</div>
        <div className="mg-success-sub">{h.agree.doneSub}</div>
        <div className="mg-success-card">
            <div className="mg-sc-row"><span>{h.agree.ref}</span><b dir="ltr">{ref}</b></div>
            <div className="mg-sc-row"><span>{h.agree.keptTitle}</span><b>{h.agree.kept.join(' · ')}</b></div>
        </div>
        <button type="button" className="mg-btn solid wide" onClick={onBack}>{h.agree.back}</button>
    </div>;
    const sDone = level >= 1; const lDone = level >= 2;
    return <div className="mg-screen">
        <div className="mg-vhead">
            <button type="button" className="mg-back" onClick={onBack}>{lang === 'ar' ? '→' : '←'}</button>
            <div className="mg-vtitle">{h.agree.title}</div>
        </div>
        <div className="mg-vhint">{h.agree.intro}</div>
        <div className="mg-party"><span className="mg-party-ic">{h.agree.student[0]}</span><div><b>{h.agree.student}</b><i>{sDone ? h.agree.confirmed : h.agree.waiting}</i></div>{sDone && <Shield size={18} />}</div>
        <div className="mg-party"><span className="mg-party-ic gold">{h.agree.landlord[0]}</span><div><b>{h.agree.landlord}</b><i>{lDone ? h.agree.confirmed : h.agree.waiting}</i></div>{lDone && <Shield size={18} />}</div>
        {!sDone && <button type="button" className="mg-btn solid wide mg-vnext" onClick={() => setLevel(1)}>{h.agree.confirmBtn}</button>}
        {sDone && !lDone && <button type="button" className="mg-btn ghost wide mg-vnext" onClick={() => { setLevel(2); setTimeout(() => setLevel(3), 700); }}>{h.agree.demoLandlord}</button>}
    </div>;
}

function Timeline({ items, stage }: { items: string[]; stage: number }) {
    return <div className="mg-tl">{items.map((x, i) => <div key={x} className={'mg-tl-row' + (i < stage ? ' done' : i === stage ? ' now' : '')}><i>{i < stage ? '' : ''}</i><span>{x}</span></div>)}</div>;
}

function Landlord({ h, lang, onClose, onListed }: { h: H; lang: Lang; onClose: () => void; onListed: (p: { title: string; area: string; price: number }) => void }) {
    const L = h.landlord;
    const [step, setStep] = useState(0);
    const [title, setTitle] = useState(L.fTitleVal);
    const [price, setPrice] = useState(L.fPriceVal);
    const [area, setArea] = useState(L.fAreaVal);
    const [photo, setPhoto] = useState(false);
    const [video, setVideo] = useState(false);
    const [pin, setPin] = useState<{ x: number; y: number } | null>(null);
    const [idOk, setIdOk] = useState(false);
    const [verified, setVerified] = useState(false);
    const [paying, setPaying] = useState(false);
    const [done, setDone] = useState(false);

    if (paying) return <Pay h={h} lang={lang} amount={h.fees.landlord} purpose={h.pay.landlordFor} onBack={() => setPaying(false)} onPaid={() => { onListed({ title, area, price: Number(price) || 0 }); setPaying(false); setDone(true); }} />;
    if (done) return <div className="mg-screen mg-success">
        <div className="mg-success-badge"><Shield size={46} gold /></div>
        <div className="mg-success-title">{L.doneTitle}</div>
        <div className="mg-success-sub">{L.doneSub}</div>
        <button type="button" className="mg-btn solid wide" onClick={onClose}>{L.see}</button>
    </div>;

    const canNext = step === 0 ? title.trim().length > 0 && Number(price) > 0 : step === 1 ? photo && video : step === 2 ? !!pin : idOk;
    return <div className="mg-screen">
        <div className="mg-vhead">
            <button type="button" className="mg-back" onClick={step === 0 || step === 4 ? onClose : () => setStep(step - 1)}>{lang === 'ar' ? '→' : '←'}</button>
            <div className="mg-vtitle">{L.title}</div>
            <span className="mg-vstep">{fmtNum(step + 1, lang)} / {fmtNum(5, lang)}</span>
        </div>
        <div className="mg-vsteps">{L.steps.map((s, i) => <div key={s} className={'mg-vseg' + (i < step ? ' past' : i === step ? ' now' : '')}><i /><span>{s}</span></div>)}</div>

        {step === 0 && <div className="mg-vbody">
            <div className="mg-vq">{L.q0}</div>
            <div className="mg-vhint">{L.h0}</div>
            <label className="mg-flabel">{L.fTitle}</label>
            <input className="mg-search" value={title} onChange={(e) => setTitle(e.target.value)} />
            <label className="mg-flabel">{L.fPrice}</label>
            <input className="mg-search" dir="ltr" inputMode="numeric" value={price} onChange={(e) => setPrice(e.target.value.replace(/[^0-9]/g, '').slice(0, 6))} />
            <label className="mg-flabel">{L.fArea}</label>
            <input className="mg-search" value={area} onChange={(e) => setArea(e.target.value)} />
        </div>}
        {step === 1 && <div className="mg-vbody">
            <div className="mg-vq">{L.q1}</div>
            <div className="mg-vhint">{L.h1}</div>
            <button type="button" className={'mg-tile' + (photo ? ' done' : '')} onClick={() => setPhoto(true)}>{photo ? <span className="mg-tile-ok">{L.photoOk}</span> : <><span className="mg-tile-ic"><Ic k="camera" /></span>{L.photoTap}</>}</button>
            <button type="button" className={'mg-tile' + (video ? ' done' : '')} onClick={() => setVideo(true)}>{video ? <span className="mg-tile-ok">{L.videoOk}</span> : <><span className="mg-tile-ic"><Ic k="video" /></span>{L.videoTap}</>}</button>
        </div>}
        {step === 2 && <div className="mg-vbody">
            <div className="mg-vq">{L.q2}</div>
            <div className="mg-vhint">{L.h2}</div>
            <div className="mg-minimap" onClick={(e) => { const r = e.currentTarget.getBoundingClientRect(); setPin({ x: ((e.clientX - r.left) / r.width) * 100, y: ((e.clientY - r.top) / r.height) * 100 }); }}>
                <svg viewBox="0 0 100 60" preserveAspectRatio="none" width="100%" height="100%"><g stroke="#1f3355" strokeWidth="0.6"><path d="M0 15H100M0 30H100M0 45H100M25 0V60M50 0V60M75 0V60" /></g><path d="M0 52C30 40 60 55 100 38" stroke="#262A2E" strokeWidth="5" fill="none" /></svg>
                {pin && <span className="mg-dropped" style={{ left: pin.x + '%', top: pin.y + '%' }}><Ic k="pin" /></span>}
                {!pin && <span className="mg-minimap-hint">{L.pinTap}</span>}
            </div>
            {pin && <div className="mg-tile-ok" style={{ marginTop: 10, textAlign: 'center' }}>{L.pinOk}</div>}
        </div>}
        {step === 3 && <div className="mg-vbody">
            <div className="mg-vq">{L.q3}</div>
            <div className="mg-vhint">{L.h3}</div>
            <button type="button" className={'mg-idcard' + (idOk ? ' done' : '')} onClick={() => setIdOk(true)}>
                <div className="mg-id-row"><span className="mg-id-photo" /><div className="mg-id-lines"><i /><i /><i /></div></div>
                {idOk ? <span className="mg-id-ok">{L.idOk}</span> : <span className="mg-id-tap">{L.idTap}</span>}
            </button>
        </div>}
        {step === 4 && <div className="mg-vbody">
            <div className="mg-vq">{L.review}</div>
            <Timeline items={L.timeline} stage={verified ? 3 : 1} />
            {!verified && <div className="mg-vhint">{L.inReview}</div>}
            {verified && <div className="mg-ok-box"><Shield size={16} gold /> <div><b>{L.verified}</b><span>{L.verifiedSub}</span></div></div>}
            {!verified && <button type="button" className="mg-btn ghost wide mg-vnext" onClick={() => setVerified(true)}>{L.demoApprove}</button>}
            {verified && <button type="button" className="mg-btn solid wide mg-vnext" onClick={() => setPaying(true)}>{L.payBtn(`${fmtNum(h.fees.landlord, lang)} ${h.currency}`)}</button>}
        </div>}

        {step < 4 && <button type="button" className={'mg-btn solid wide mg-vnext' + (canNext ? '' : ' off')} onClick={() => { if (canNext) setStep(step + 1); }}>{step === 3 ? L.submit : L.next}</button>}
    </div>;
}

export function RentScreen({ h, lang, hs, setHs, zone = 3, setZone = () => {} }: { h: H; lang: Lang; hs: HState; setHs: (s: HState) => void; zone?: number; setZone?: (n: number) => void }) {
    const [view, setView] = useState<'feed' | 'detail' | 'pay' | 'chat' | 'agree' | 'landlord'>('feed');
    const [sel, setSel] = useState<Post | null>(null);

    const mine: Post[] = hs.mine.map((m) => ({ id: m.id, owner: h.me, title: m.title, area: m.area, price: m.price, beds: 1, desc: h.myDesc, address: m.area, posted: h.justNow, photo: 3, mine: true }));
    const [live, setLive] = useState<Post[]>([]);
    useEffect(() => {
        api('/api/housing').then((r) => setLive((r.listings || []).map((l: any) => ({
            id: String(l.id), owner: l.owner_name || '', title: l.title || '', area: l.area || '',
            price: Number(l.price) || 0, beds: Number(l.beds) || 1, desc: l.notes || '',
            address: l.address || '', posted: rel(l.created_at, 'ar'), photo: Number(l.id) % 4, mine: !!l.mine,
        })))).catch(() => setLive([]));
    }, []);
    const posts: Post[] = [...mine, ...live];
    const open = (p: Post) => { setSel(p); setView(hs.unlocked.includes(p.id) ? 'detail' : 'pay'); };
    const fee = `${fmtNum(h.fees.student, lang)} ${h.currency}`;

    if (view === 'landlord') return <Landlord h={h} lang={lang} onClose={() => setView('feed')} onListed={(p) => setHs({ ...hs, mine: [{ id: 'm' + (hs.mine.length + 1), ...p }, ...hs.mine] })} />;
    if (view === 'pay' && sel) return <Pay h={h} lang={lang} amount={h.fees.student} purpose={h.pay.studentFor} onBack={() => setView('feed')} onPaid={() => { setHs({ ...hs, unlocked: [...hs.unlocked, sel.id] }); setView('detail'); }} />;
    if (view === 'chat' && sel) return <RentChat h={h} lang={lang} owner={sel.owner} onBack={() => setView('detail')} onAgree={() => setView('agree')} />;
    if (view === 'agree' && sel) return <Agree h={h} lang={lang} id={sel.id} level={hs.agree[sel.id] || 0} setLevel={(n) => setHs({ ...hs, agree: { ...hs.agree, [sel.id]: n } })} onBack={() => setView(hs.agree[sel.id] >= 3 ? 'feed' : 'detail')} />;
    if (view === 'detail' && sel) return <div className="mg-screen">
        <div className="mg-vhead">
            <button type="button" className="mg-back" onClick={() => setView('feed')}>{lang === 'ar' ? '→' : '←'}</button>
            <div className="mg-vtitle">{h.detail.title}</div>
        </div>
        <div className="mg-detail-photo"><AptPhoto v={sel.photo} /></div>
        <div className="mg-post-title">{sel.title}</div>
        <div className="mg-post-meta">{sel.area} · {h.perMonth(`${fmtNum(sel.price, lang)} ${h.currency}`)}</div>
        <div className="mg-drows">
            <div><span>{h.detail.rows.address}</span><b>{sel.address}</b></div>
            <div><span>{h.detail.rows.contact}</span><b dir="ltr">{h.detail.contactVal}</b></div>
            <div><span>{h.detail.rows.id}</span><b>{h.detail.idVal}</b></div>
            <div><span>{h.detail.rows.video}</span><b><Ic k="dot" /> {h.detail.videoVal}</b></div>
        </div>
        <div className="mg-sheet-actions">
            <button type="button" className="mg-btn ghost" onClick={() => setView('chat')}>{h.detail.chat}</button>
            <button type="button" className="mg-btn solid" onClick={() => setView('agree')}>{h.detail.agree}</button>
        </div>
        <div className="mg-lock-note"><Shield size={11} /> {h.detail.note}</div>
    </div>;

    return <div className="mg-screen">
        <div className="mg-sec big">{h.title}</div>
        <div className="mg-sub pad">{h.sub}</div>
        <button type="button" className="mg-owner-cta" onClick={() => setView('landlord')}><span>＋</span>{h.addBtn}</button>
        <ZoneBar zone={zone} setZone={setZone} lang={lang} />
        {posts.length === 0 && <div className="mg-sub pad">{lang === 'ar' ? 'مفيش شقق معروضة لسه. أول إعلان يظهر هنا.' : 'No listings yet. The first one shows up here.'}</div>}
        {posts.map((p) => {
            const isOpen = hs.unlocked.includes(p.id);
            return <div key={p.id} className="mg-post">
                <div className="mg-post-head">
                    <span className="mg-post-av">{p.owner.replace(/^[^ ]+ /, '')[0]}</span>
                    <div><div className="mg-post-owner">{p.owner} <Shield size={12} gold /> <TrustBadge score={91} lang={lang} /></div><div className="mg-post-time">{h.verifiedOwner} · {p.posted}</div></div>
                </div>
                <div className="mg-post-photo"><AptPhoto v={p.photo} /></div>
                <div className="mg-post-body">
                    <div className="mg-post-title">{p.title}</div>
                    <div className="mg-post-meta">{p.area}</div>
                    <div className="mg-post-desc">{p.desc}</div>
                    <div className="mg-post-price">{h.perMonth(`${fmtNum(p.price, lang)} ${h.currency}`)} <span className="mg-act-tag">{h.beds(fmtNum(p.beds, lang))}</span></div>
                </div>
                <div className="mg-post-actions">
                    <button type="button" className="mg-btn ghost" onClick={() => { setSel(p); setView('chat'); }}>{h.chatBtn}</button>
                    <button type="button" className={'mg-btn ' + (isOpen ? 'done' : 'solid')} onClick={() => open(p)}>{isOpen ? h.unlocked : h.unlock(fee)}</button>
                </div>
            </div>;
        })}
        <div className="mg-map-hint" style={{ background: 'none' }}>{h.feedHint}</div>
    </div>;
}

export function UniVerify({ h, lang, onClose, onDone }: { h: H; lang: Lang; onClose: () => void; onDone: () => void }) {
    const U = h.uni;
    const [step, setStep] = useState(0);
    const [name, setName] = useState(U.nameVal);
    const [docs, setDocs] = useState<string[]>([]);
    const [ok, setOk] = useState(false);
    const canNext = step === 0 ? name.trim().length > 0 : docs.length === U.docs.length;
    if (ok) return <div className="mg-screen mg-success">
        <div className="mg-success-badge gold"><Shield size={50} gold /></div>
        <div className="mg-success-title">{U.doneTitle}</div>
        <div className="mg-gold-badge big"><Shield size={14} gold /> {name}</div>
        <div className="mg-success-sub">{U.doneSub}</div>
        <button type="button" className="mg-btn solid wide" onClick={onDone}>{U.back}</button>
    </div>;
    return <div className="mg-screen">
        <div className="mg-vhead">
            <button type="button" className="mg-back" onClick={step === 0 ? onClose : () => setStep(step - 1)}>{lang === 'ar' ? '→' : '←'}</button>
            <div className="mg-vtitle">{U.title}</div>
            <span className="mg-vstep">{fmtNum(step + 1, lang)} / {fmtNum(3, lang)}</span>
        </div>
        <div className="mg-vsteps">{U.steps.map((s, i) => <div key={s} className={'mg-vseg' + (i < step ? ' past' : i === step ? ' now' : '')}><i /><span>{s}</span></div>)}</div>
        <div className="mg-rule-box"><Shield size={13} gold /> {U.rule}</div>
        {step === 0 && <div className="mg-vbody">
            <div className="mg-vq">{U.q0}</div>
            <input className="mg-search" value={name} onChange={(e) => setName(e.target.value)} />
        </div>}
        {step === 1 && <div className="mg-vbody">
            <div className="mg-vq">{U.docsTitle}</div>
            {U.docs.map((d) => { const up = docs.includes(d.k); return <div key={d.k} className={'mg-doc' + (up ? ' done' : '')}><span>{d.label}</span><button type="button" onClick={() => !up && setDocs([...docs, d.k])}>{up ? U.uploaded : U.upload}</button></div>; })}
        </div>}
        {step === 2 && <div className="mg-vbody">
            <div className="mg-vq">{U.status}</div>
            <Timeline items={U.timeline} stage={1} />
            <div className="mg-vhint">{U.inReview}</div>
            <button type="button" className="mg-btn ghost wide mg-vnext" onClick={() => setOk(true)}>{U.demoApprove}</button>
        </div>}
        {step < 2 && <button type="button" className={'mg-btn solid wide mg-vnext' + (canNext ? '' : ' off')} onClick={() => { if (canNext) setStep(step + 1); }}>{step === 1 ? U.submit : h.common.next}</button>}
    </div>;
}
