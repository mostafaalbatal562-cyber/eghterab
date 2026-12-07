import React, { useEffect, useState } from 'react';
import type { Lang } from './i18n';
import { blip } from './sound';
import { Ic } from './icons';
import { KEY, useStore, getStore, setStore, clone, DEFAULTS, num, kfmt, KINDS, FLAGS, ROLE, type Store, type Item, type U, type Rep, type Sys, type Tax, type Tab } from './store';

const L = (lang: Lang, ar: string, en: string) => (lang === 'ar' ? ar : en);
const series = (n: number, base: number, seed: number) => Array.from({ length: n }, (_, i) => Math.max(1, Math.round(base * (0.55 + 0.45 * Math.sin(i * 1.6 + seed)) + (i % 4) * base * 0.07)));

export function AdminScreen({ lang, onAnnounce, onBack }: { lang: Lang; onAnnounce: (ar: string, en: string) => void; onBack: () => void }) {
    const st = useStore();
    const [tab, setTab] = useState<Tab>('overview');
    const [collapsed, setCollapsed] = useState(false);
    const [loading, setLoading] = useState(true);
    const [q, setQ] = useState('');
    const [roleF, setRoleF] = useState<'all' | U['role']>('all');
    const [statF, setStatF] = useState<'all' | U['status']>('all');
    const [openU, setOpenU] = useState<string | null>(null);
    const [modal, setModal] = useState<{ title: string; text: string; yes: string; go: () => void } | null>(null);
    const [bell, setBell] = useState(false);
    const [me, setMe] = useState(false);
    const [range, setRange] = useState<'24h' | '7d' | '30d'>('7d');
    const [edit, setEdit] = useState<Item | null>(null);
    const [nw, setNw] = useState({ kind: 'announcement', title: '', body: '' });
    const [au, setAu] = useState({ uni: 'القاهرة', fac: 'طب الأسنان', dept: 'قسم جراحة الفم', year: 'الفرقة الأولى', sec: 'سكشن ١' });
    const [taxIn, setTaxIn] = useState<Record<string, string>>({});
    const [posted, setPosted] = useState<string | null>(null);
    const [saved, setSaved] = useState(false);
    const [flash, setFlash] = useState<string | null>(null);

    useEffect(() => { const t = setTimeout(() => setLoading(false), 620); return () => clearTimeout(t); }, []);
    useEffect(() => { if (!flash) return; const t = setTimeout(() => setFlash(null), 2200); return () => clearTimeout(t); }, [flash]);

    const up = (p: Partial<Store>) => setStore({ ...getStore(), ...p });
    const log = (what: string, target: string) => setStore({ ...getStore(), logs: [{ id: 'g' + Date.now() + Math.random(), who: 'مصطفى (أدمن)', what, target, when: 'الآن' }, ...getStore().logs] });
    const setUser = (id: string, p: Partial<U>) => up({ users: st.users.map((u) => (u.id === id ? { ...u, ...p } : u)) });
    const setSys = (p: Partial<Sys>) => up({ sys: { ...st.sys, ...p } });
    const setPrice = (id: string, v: number) => { up({ prices: st.prices.map((x) => (x.id === id ? { ...x, v } : x)) }); setSaved(false); };

    const decideVer = (id: string, ok: boolean) => {
        blip('toggle');
        const v = st.vers.find((x) => x.id === id);
        up({
            vers: st.vers.filter((x) => x.id !== id),
            users: v ? st.users.map((u) => (u.name === v.name ? { ...u, ver: ok ? 'verified' : 'none', score: ok ? Math.min(100, u.score + 9) : u.score } : u)) : st.users,
        });
        log(ok ? 'وافق على توثيق' : 'رفض توثيق', v ? v.name : id);
        setFlash(ok ? L(lang, 'اتوثّق ✓', 'Approved ✓') : L(lang, 'اترفض', 'Rejected'));
    };
    const decideList = (id: string, ok: boolean) => {
        blip('toggle');
        const l = st.lists.find((x) => x.id === id);
        up({
            lists: st.lists.filter((x) => x.id !== id),
            items: ok && l ? [{ id: 'ap' + Date.now(), kind: 'listing', title: l.title, body: l.area + ' · ' + l.price, meta: L(lang, 'اتوافق عليه من الأدمن', 'approved by admin'), aud: l.area }, ...st.items] : st.items,
        });
        log(ok ? 'وافق على إعلان سكن' : 'رفض إعلان سكن', l ? l.title : id);
    };
    const toggleOwner = (id: string) => { blip('toggle'); up({ lists: st.lists.map((l) => (l.id === id ? { ...l, ownerOk: !l.ownerOk } : l)) }); };
    const moderate = (id: string, state: Rep['state']) => {
        blip('toggle');
        const r = st.reps.find((x) => x.id === id);
        up({ reps: st.reps.map((x) => (x.id === id ? { ...x, state } : x)) });
        const label = state === 'removed' ? 'شال محتوى' : state === 'approved' ? 'ساب محتوى' : state === 'blurred' ? 'حط تعتيم' : 'صعّد بلاغ';
        log(label, r ? r.who + ' · ' + r.reason : id);
    };
    const doneSos = (id: string) => { blip('toggle'); up({ sos: st.sos.map((s) => (s.id === id ? { ...s, done: true } : s)) }); log('قفل حالة SOS', id); };
    const addTax = (k: keyof Tax) => {
        const v = (taxIn[k] || '').trim();
        if (!v) return;
        up({ tax: { ...st.tax, [k]: [...st.tax[k], v] } });
        setTaxIn({ ...taxIn, [k]: '' });
        log('أضاف عنصر', v);
        blip('toggle');
    };
    const delTax = (k: keyof Tax, v: string) => { up({ tax: { ...st.tax, [k]: st.tax[k].filter((x) => x !== v) } }); log('شال عنصر', v); blip('toggle'); };
    const addItem = () => {
        if (!nw.title.trim()) return;
        const it: Item = {
            id: 'i' + Date.now(), kind: nw.kind, title: nw.title.trim(), body: nw.body.trim(),
            meta: L(lang, 'لسه مضاف', 'just added'),
            aud: nw.kind === 'section' ? [au.uni, au.fac, au.dept, au.year, au.sec].join(' · ') : '', by: 'مصطفى (أدمن)',
        };
        up({ items: [it, ...st.items] });
        if (nw.kind === 'section') { onAnnounce(it.title, it.title); setPosted(it.aud); }
        log('أضاف محتوى', it.title);
        blip('sent');
        setNw({ kind: nw.kind, title: '', body: '' });
    };
    const saveEdit = () => { if (!edit) return; up({ items: st.items.map((i) => (i.id === edit.id ? edit : i)) }); log('عدّل محتوى', edit.title); setEdit(null); blip('toggle'); };
    const delItem = (id: string) => { const i = st.items.find((x) => x.id === id); up({ items: st.items.filter((x) => x.id !== id) }); log('حذف محتوى', i ? i.title : id); blip('toggle'); };
    const resetAll = () => { try { localStorage.removeItem(KEY); } catch (e) { /* ignore */ } setStore(clone(DEFAULTS)); setModal(null); blip('toggle'); setFlash(L(lang, 'رجع الافتراضي', 'Reset done')); };

    const openReps = st.reps.filter((r) => r.state === 'open').length;
    const openSos = st.sos.filter((s) => !s.done).length;
    const activeUsers = st.users.filter((u) => u.status === 'active').length;
    const kpis: [string, string, string, Tab][] = [
        [kfmt(activeUsers + 1240, lang), L(lang, 'إجمالي المستخدمين', 'Total users'), 'users', 'users'],
        [kfmt(312, lang), L(lang, 'نشط النهاردة (DAU)', 'Daily active (DAU)'), 'stats', 'star'],
        [kfmt(46, lang), L(lang, 'تسجيل جديد', 'New signups'), 'stats', 'plus'],
        [num(openReps, lang), L(lang, 'بلاغات مفتوحة', 'Reported queue'), 'mod', 'ban'],
        [num(st.sys.health, lang) + '%', L(lang, 'صحة السيرفر', 'API health'), 'system', 'tools'],
    ];

    const NAV: [Tab, string, string, string][] = [
        ['overview', 'نظرة عامة', 'Overview', 'target'],
        ['users', 'المستخدمين', 'Users', 'users'],
        ['mod', 'المراجعة', 'Moderation', 'ban'],
        ['verify', 'التوثيق', 'Verify', 'shield'],
        ['listings', 'السكن', 'Listings', 'home'],
        ['content', 'المحتوى', 'Content', 'note'],
        ['prices', 'الأسعار', 'Pricing', 'cash'],
        ['sections', 'الكليات', 'Faculties', 'school'],
        ['system', 'النظام', 'System', 'tools'],
        ['audit', 'السجل والأمان', 'Audit & security', 'lock'],
        ['stats', 'التحليلات', 'Analytics', 'star'],
    ];
    const badge = (k: Tab) => (k === 'mod' && openReps ? openReps : k === 'verify' && st.vers.length ? st.vers.length : k === 'listings' && st.lists.length ? st.lists.length : 0);

    const kindLabel = (k: string) => { const f = KINDS.find((x) => x[0] === k); return f ? L(lang, f[1], f[2]) : k; };
    const verLabel = (v: U['ver']) => (v === 'verified' ? L(lang, 'موثّق', 'Verified') : v === 'pending' ? L(lang, 'قيد التوثيق', 'Pending') : L(lang, 'غير موثّق', 'Unverified'));
    const statLabel = (s: U['status']) => (s === 'active' ? L(lang, 'نشط', 'Active') : s === 'suspended' ? L(lang, 'موقوف', 'Suspended') : s === 'blocked' ? L(lang, 'محجوب', 'Blocked') : L(lang, 'محظور', 'Banned'));
    const sevLabel = (s: string) => (s === 'high' ? L(lang, 'خطير', 'High') : s === 'med' ? L(lang, 'متوسط', 'Medium') : L(lang, 'بسيط', 'Low'));

    const shownUsers = st.users.filter((u) => {
        const okQ = q ? u.name.includes(q) || u.act.join(' ').includes(q) || L(lang, ROLE[u.role][0], ROLE[u.role][1]).includes(q) : true;
        return okQ && (roleF === 'all' || u.role === roleF) && (statF === 'all' || u.status === statF);
    });

    const Skel = () => <div className="ad-sk-wrap">
        {[0, 1, 2].map((i) => <div key={i} className="ad-sk" />)}
    </div>;

    return <div className={'ad-wrap' + (collapsed ? ' col' : '')} dir={lang === 'ar' ? 'rtl' : 'ltr'}>
        <aside className="ad-side">
            <div className="ad-brand">
                <span className="ad-logo"><Ic k="shield" size={16} /></span>
                {!collapsed && <b>{L(lang, 'اغتراب · أدمن', 'Eghterab admin')}</b>}
                <button type="button" className="ad-collapse" onClick={() => setCollapsed(!collapsed)} aria-label="collapse"><Ic k="chevdown" size={12} /></button>
            </div>
            <nav className="ad-nav">
                {NAV.map(([k, ar, en, ic]) => <button key={k} type="button" className={'ad-navb' + (tab === k ? ' on' : '')} onClick={() => { setTab(k); blip('toggle'); }}>
                    <Ic k={ic} size={15} /><span>{L(lang, ar, en)}</span>{badge(k) ? <em>{num(badge(k), lang)}</em> : null}
                </button>)}
            </nav>
            <button type="button" className="ad-exit" onClick={onBack}><Ic k="chevup" size={14} /><span>{L(lang, 'رجوع للتطبيق', 'Back to app')}</span></button>
        </aside>

        <div className="ad-main">
            <header className="ad-top">
                <div className="ad-gsearch"><Ic k="target" size={14} />
                    <input value={q} onChange={(e) => { setQ(e.target.value); setTab('users'); }} placeholder={L(lang, 'دوّر على مستخدم…', 'Search users…')} />
                </div>
                <button type="button" className="ad-ic" onClick={() => setBell(!bell)} aria-label="alerts"><Ic k="alert" size={16} />{(openReps + openSos) > 0 && <i />}</button>
                <button type="button" className="ad-me" onClick={() => setMe(!me)}><span className="ad-av">م</span><span className="ad-men">{L(lang, 'مصطفى · أدمن', 'Mostafa · Admin')}</span></button>
                {bell && <div className="ad-pop">
                    <div className="ad-pop-h">{L(lang, 'التنبيهات', 'Notifications')}</div>
                    <div className="ad-pop-r" onClick={() => { setTab('mod'); setBell(false); }}><Ic k="ban" size={13} /><span>{L(lang, 'بلاغات مفتوحة', 'Open reports')}</span><b>{num(openReps, lang)}</b></div>
                    <div className="ad-pop-r" onClick={() => { setTab('verify'); setBell(false); }}><Ic k="shield" size={13} /><span>{L(lang, 'طلبات توثيق', 'Verification requests')}</span><b>{num(st.vers.length, lang)}</b></div>
                    <div className="ad-pop-r" onClick={() => { setTab('mod'); setBell(false); }}><Ic k="alert" size={13} /><span>{L(lang, 'حالات SOS', 'SOS cases')}</span><b>{num(openSos, lang)}</b></div>
                </div>}
                {me && <div className="ad-pop">
                    <div className="ad-pop-h">{L(lang, 'حساب الأدمن', 'Admin account')}</div>
                    <div className="ad-pop-r"><Ic k="user" size={13} /><span>{L(lang, 'الدور: أدمن كامل', 'Role: full admin')}</span></div>
                    <div className="ad-pop-r" onClick={() => { setTab('audit'); setMe(false); }}><Ic k="lock" size={13} /><span>{L(lang, 'سجل عملياتي', 'My audit log')}</span></div>
                    <div className="ad-pop-r" onClick={() => { setModal({ title: L(lang, 'استرجاع كل البيانات؟', 'Reset all data?'), text: L(lang, 'كل تعديلاتك هتتمسح وترجع البيانات التجريبية الأصلية.', 'Your edits are wiped and the original mock data returns.'), yes: L(lang, 'استرجاع', 'Reset'), go: resetAll }); setMe(false); }}>
                        <Ic k="tools" size={13} /><span>{L(lang, 'استرجاع الافتراضي', 'Reset to defaults')}</span></div>
                </div>}
            </header>

            <div className="ad-body">
                <div className="ad-kpis">
                    {kpis.map(([v, label, k, ic]) => <button key={label} type="button" className={'ad-kpi' + (tab === k ? ' on' : '')} onClick={() => setTab(k)}>
                        <span className="ad-kpi-ic"><Ic k={ic} size={13} /></span>
                        <b>{v}</b><span>{label}</span>
                    </button>)}
                </div>
                {loading ? <Skel /> : <>
                    {tab === 'overview' && <div className="ad-grid">
                        <section className="ad-card">
                            <div className="ad-card-h"><Ic k="bolt" size={15} />{L(lang, 'إجراءات سريعة', 'Quick actions')}</div>
                            <div className="ad-qa">
                                <button type="button" onClick={() => setTab('verify')}><Ic k="shield" size={14} />{L(lang, 'طابور التوثيق', 'Verification queue')}</button>
                                <button type="button" onClick={() => setTab('mod')}><Ic k="ban" size={14} />{L(lang, 'بلاغات المحتوى', 'Content reports')}</button>
                                <button type="button" onClick={() => setTab('prices')}><Ic k="cash" size={14} />{L(lang, 'عدّل الأسعار', 'Edit pricing')}</button>
                                <button type="button" onClick={() => setTab('system')}><Ic k="tools" size={14} />{L(lang, 'مفاتيح النظام', 'System switches')}</button>
                            </div>
                        </section>
                        <section className="ad-card">
                            <div className="ad-card-h"><Ic k="shield" size={15} />{L(lang, 'أول ٣ في الطابور', 'Next in the queue')}</div>
                            {st.vers.slice(0, 3).map((v) => <div key={v.id} className="ad-row"><span className="ad-av">{v.name.trim()[0]}</span>
                                <div className="ad-row-tx"><b>{v.name}</b><span>{v.doc}</span></div>
                                <span className="ad-score">+{num(v.score, lang)}</span></div>)}
                            {st.vers.length === 0 && <div className="ad-empty">{L(lang, 'الطابور فاضي', 'Queue is clear')}</div>}
                            <button type="button" className="ad-more" onClick={() => setTab('verify')}>{L(lang, 'افتح الطابور', 'Open queue')}</button>
                        </section>
                        <section className="ad-card">
                            <div className="ad-card-h"><Ic k="home" size={15} />{L(lang, 'سكن مستني موافقة', 'Listings waiting')}</div>
                            {st.lists.slice(0, 2).map((l) => <div key={l.id} className="ad-row"><span className="ad-av">{l.owner.trim()[0]}</span>
                                <div className="ad-row-tx"><b>{l.title}</b><span>{l.area} · {l.price}</span></div>
                                <span className={'ad-pill' + (l.ownerOk ? ' ok' : '')}>{l.ownerOk ? L(lang, 'موثّق', 'Verified') : L(lang, 'غير موثّق', 'Unverified')}</span></div>)}
                            {st.lists.length === 0 && <div className="ad-empty">{L(lang, 'مفيش إعلانات معلّقة', 'No pending listings')}</div>}
                            <button type="button" className="ad-more" onClick={() => setTab('listings')}>{L(lang, 'افتح القائمة', 'Open list')}</button>
                        </section>
                        <section className="ad-card">
                            <div className="ad-card-h"><Ic k="lock" size={15} />{L(lang, 'الخصوصية', 'Privacy')}</div>
                            <div className="ad-effect">{L(lang, 'مفيش أي شاشة تقرا أو تفك تشفير رسائل خاصة أو ستوريز. اللي بيظهر هنا أرقام ونشاط بس، من غير محتوى.', 'No screen reads or decrypts private messages or stories. Only counts and activity status appear here, never content.')}</div>
                            <div className="ad-meta"><span>{L(lang, 'رسائل النهاردة: ١٬٢٠٤ (عدد بس)', 'Messages today: 1,204 (count only)')}</span></div>
                            <div className="ad-meta"><span>{L(lang, 'ستوريز: ٨٦ (عدد بس)', 'Stories: 86 (count only)')}</span></div>
                        </section>
                    </div>}

                    {tab === 'users' && <div className="ad-list">
                        <div className="ad-filters">
                            <div className="ad-search"><Ic k="user" size={15} />
                                <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={L(lang, 'دوّر بالاسم أو الدور', 'Search name or role')} /></div>
                            <select className="ad-sel" value={roleF} onChange={(e) => setRoleF(e.target.value as 'all' | U['role'])}>
                                <option value="all">{L(lang, 'كل الأدوار', 'All roles')}</option>
                                {(Object.keys(ROLE) as U['role'][]).map((r) => <option key={r} value={r}>{L(lang, ROLE[r][0], ROLE[r][1])}</option>)}
                            </select>
                            <select className="ad-sel" value={statF} onChange={(e) => setStatF(e.target.value as 'all' | U['status'])}>
                                <option value="all">{L(lang, 'كل الحالات', 'All statuses')}</option>
                                <option value="active">{L(lang, 'نشط', 'Active')}</option>
                                <option value="suspended">{L(lang, 'موقوف', 'Suspended')}</option>
                                <option value="blocked">{L(lang, 'محجوب', 'Blocked')}</option>
                                <option value="banned">{L(lang, 'محظور', 'Banned')}</option>
                            </select>
                        </div>
                        <button type="button" className="ad-more" onClick={() => { up({ users: [{ id: 'u' + Date.now(), name: 'مستخدم جديد', role: 'student', ver: 'pending', score: 50, status: 'active', joined: 'النهاردة', seen: 'الآن', act: ['حساب جديد'] }, ...st.users] }); log('أضاف مستخدم', 'جديد'); blip('sent'); }}>+ {L(lang, 'أضف مستخدم', 'Add user')}</button>
                        {shownUsers.map((u) => <div key={u.id} className="ad-user-wrap">
                            <button type="button" className="ad-user" onClick={() => setOpenU(openU === u.id ? null : u.id)}>
                                <span className="ad-av">{u.name.trim()[0]}</span>
                                <div className="ad-row-tx"><b>{u.name}</b><span>{L(lang, ROLE[u.role][0], ROLE[u.role][1])} · {u.seen}</span></div>
                                <span className={'ad-badge ' + u.status}>{statLabel(u.status)}</span>
                                <span className={'ad-badge ' + (u.ver === 'verified' ? 'ok' : 'warn')}>{verLabel(u.ver)}</span>
                                <span className="ad-score">{num(u.score, lang)}</span>
                            </button>
                            {openU === u.id && <div className="ad-card">
                                <div className="ad-meta"><span>{L(lang, 'انضم: ', 'Joined: ')}{u.joined}</span><span>{L(lang, 'آخر ظهور: ', 'Last seen: ')}{u.seen}</span></div>
                                <div className="ad-meta"><span>{L(lang, 'النشاط: ', 'Activity: ')}{u.act.join(' · ')}</span></div>
                                <label className="ad-field">{L(lang, 'حالة التوثيق', 'Verification')}
                                    <select value={u.ver} onChange={(e) => { setUser(u.id, { ver: e.target.value as U['ver'] }); log('غيّر توثيق', u.name); }}>
                                        <option value="verified">{L(lang, 'موثّق', 'Verified')}</option>
                                        <option value="pending">{L(lang, 'قيد التوثيق', 'Pending')}</option>
                                        <option value="none">{L(lang, 'غير موثّق', 'Unverified')}</option>
                                    </select></label>
                                <label className="ad-field">{L(lang, 'درجة الثقة', 'Trust score')}
                                    <input className="ad-num" type="number" value={u.score} onChange={(e) => setUser(u.id, { score: Number(e.target.value) })} /></label>
                                <div className="ad-tools">
                                    <button type="button" className="ad-no" onClick={() => { setUser(u.id, { status: u.status === 'active' ? 'suspended' : 'active' }); log(u.status === 'active' ? 'وقف حساب' : 'رجّع حساب', u.name); blip('toggle'); }}>
                                        {u.status === 'active' ? L(lang, 'إيقاف', 'Suspend') : L(lang, 'تفعيل', 'Reactivate')}</button>
                                    <button type="button" className="ad-no" onClick={() => setModal({ title: L(lang, 'حظر ', 'Ban ') + u.name + '?', text: L(lang, 'الحساب هيتمنع من الدخول، وتقدر ترجّعه بعدين.', 'The account loses access; you can restore it later.'), yes: L(lang, 'احظر', 'Ban'), go: () => { setUser(u.id, { status: 'banned' }); log('حظر حساب', u.name); setModal(null); blip('toggle'); } })}>{L(lang, 'حظر', 'Ban')}</button>
                                    <button type="button" className="ad-no" onClick={() => { setUser(u.id, { status: 'blocked' }); log('حجب حساب', u.name); blip('toggle'); setFlash(L(lang, 'اتحجب', 'Blocked')); }}>{L(lang, 'حجب', 'Block')}</button>
                                    <button type="button" className="ad-no" onClick={() => { setUser(u.id, { score: Math.min(100, u.score + 5) }); log('أنذر المستخدم', u.name); blip('toggle'); setFlash(L(lang, 'اتنذر +٥ ثقة', 'Warned +5')); }}>{L(lang, 'إنذار', 'Warn')}</button>
                                    <button type="button" className="ad-no" onClick={() => { setUser(u.id, { ver: 'none', score: 0 }); log('صفّر صلاحيات', u.name); blip('toggle'); }}>{L(lang, 'صفّر الصلاحيات', 'Reset permissions')}</button>
                                    <button type="button" className="ad-no" onClick={() => setModal({ title: L(lang, 'حذف ', 'Delete ') + u.name + '?', text: L(lang, 'الحساب وبوستاته وإعلاناته هيتمسحوا من التطبيق.', 'The account, its posts and listings are removed from the app.'), yes: L(lang, 'احذف', 'Delete'), go: () => { up({ users: st.users.filter((x) => x.id !== u.id), items: st.items.filter((x) => x.by !== u.name), lists: st.lists.filter((x) => x.owner !== u.name) }); log('حذف حساب وكل محتواه', u.name); setModal(null); blip('toggle'); setFlash(L(lang, 'اتحذف مع محتواه', 'Deleted with their content')); } })}>{L(lang, 'حذف الحساب ومحتواه', 'Delete account + content')}</button>
                                </div>
                            </div>}
                        </div>)}
                        {shownUsers.length === 0 && <div className="ad-empty">{L(lang, 'مفيش نتايج', 'No matches')}</div>}
                    </div>}

                    {tab === 'mod' && <div className="ad-list">
                        <section className="ad-card sos">
                            <div className="ad-card-h"><Ic k="alert" size={15} />{L(lang, 'سجل SOS', 'SOS log')}<span className="ad-kind">{num(openSos, lang)}</span></div>
                            {st.sos.map((s) => <div key={s.id} className="ad-sos">
                                <div className="ad-row"><span className="ad-av sos"><Ic k="alert" size={13} /></span>
                                    <div className="ad-row-tx"><b>{s.who} · {s.when}</b><span>{s.where}</span></div>
                                    <span className={'ad-badge ' + (s.done ? 'ok' : 'high')}>{s.done ? L(lang, 'اتصرف', 'Handled') : L(lang, 'مفتوح', 'Open')}</span></div>
                                <div className="ad-notified">{L(lang, 'اتنبّه: ', 'Notified: ')}{s.notified.join(' · ')}</div>
                                <div className="ad-tools">
                                    {!s.done && <button type="button" className="ad-more" onClick={() => doneSos(s.id)}>{L(lang, 'علّم كمتصرَّف', 'Mark handled')}</button>}
                                    <button type="button" className="ad-more" onClick={() => { up({ sos: st.sos.filter((x) => x.id !== s.id) }); log('حذف حالة SOS', s.who); }}>{L(lang, 'حذف', 'Delete')}</button>
                                </div>
                            </div>)}
                        </section>
                        <section className="ad-card">
                            <div className="ad-card-h"><Ic k="ban" size={15} />{L(lang, 'بلاغات المحتوى', 'Content reports')}<span className="ad-kind">{num(openReps, lang)}</span></div>
                            {st.reps.map((r) => <div key={r.id} className="ad-sos">
                                <div className="ad-row">
                                    <span className={'ad-sev ' + r.sev}>{sevLabel(r.sev)}</span>
                                    <div className="ad-row-tx"><b>{r.reason}</b><span>{r.who} · {r.target} · {r.when}</span></div>
                                </div>
                                {r.kind === 'chat'
                                    ? <div className="ad-doc"><Ic k="lock" size={14} /><span>{L(lang, 'درشة خاصة — المحتوى مش معروض (سياسة الخصوصية)', 'Private chat — content not shown (privacy rule)')}</span></div>
                                    : <div className="ad-prev"><span className={'ad-prev-art ' + r.kind} />
                                        <div className="ad-prev-tx"><b>{r.text}</b><span>{L(lang, 'معاينة', 'Preview')}</span></div></div>}
                                <div className="ad-tools">
                                    <button type="button" className="ad-mini ok" onClick={() => moderate(r.id, 'approved')}>{L(lang, 'سيب', 'Approve')}</button>
                                    <button type="button" className="ad-mini no" onClick={() => moderate(r.id, 'removed')}>{L(lang, 'شيل', 'Remove')}</button>
                                    <button type="button" className="ad-mini" onClick={() => moderate(r.id, 'blurred')}>{L(lang, 'تعتيم', 'Blur')}</button>
                                    <button type="button" className="ad-mini" onClick={() => moderate(r.id, 'escalated')}>{L(lang, 'صعّد', 'Escalate')}</button>
                                    <button type="button" className="ad-mini" onClick={() => { up({ reps: st.reps.filter((x) => x.id !== r.id) }); log('حذف بلاغ', r.who); }}>×</button>
                                </div>
                            </div>)}
                            {st.reps.length === 0 && <div className="ad-empty">{L(lang, 'مفيش بلاغات', 'No reports')}</div>}
                            <button type="button" className="ad-more" onClick={() => { up({ reps: [{ id: 'r' + Date.now(), kind: 'post', who: 'مستخدم جديد', reason: 'بلاغ تجريبي', sev: 'low', text: 'بلاغ اتضاف من لوحة الأدمن', target: 'الفيد', when: 'الآن', state: 'open' }, ...st.reps] }); log('أضاف بلاغ', 'تجريبي'); blip('sent'); }}>+ {L(lang, 'أضف بلاغ تجريبي', 'Add sample report')}</button>
                        </section>
                    </div>}

                    {tab === 'verify' && <div className="ad-list">
                        {st.vers.map((v) => <section key={v.id} className="ad-card">
                            <div className="ad-card-h"><span className="ad-av">{v.name.trim()[0]}</span>{v.name}
                                <span className="ad-kind">{v.kind === 'student' ? L(lang, 'طالب', 'Student') : v.kind === 'doctor' ? L(lang, 'دكتور', 'Doctor') : L(lang, 'عميل', 'Client')}</span></div>
                            <div className="ad-meta"><span>{v.uni}</span><span>{v.note}</span></div>
                            <div className="ad-doc"><Ic k="doc" size={15} /><span>{v.doc}</span><em>{L(lang, 'افتح المستند', 'Open document')}</em></div>
                            <div className="ad-effect">{L(lang, 'لو قبلت: الثقة توصل ', 'If approved: trust goes to ')}{num(Math.min(100, v.score + 9), lang)}{L(lang, ' · يظهر "موثّق" في البروفايل', ' · profile shows "Verified"')}</div>
                            <div className="ad-actions">
                                <button type="button" className="ad-ok" onClick={() => decideVer(v.id, true)}><Ic k="check" size={14} />{L(lang, 'قبول', 'Approve')}</button>
                                <button type="button" className="ad-no" onClick={() => decideVer(v.id, false)}>{L(lang, 'رفض', 'Reject')}</button>
                                <button type="button" className="ad-no" onClick={() => { up({ vers: st.vers.filter((x) => x.id !== v.id) }); log('حذف طلب توثيق', v.name); }}>{L(lang, 'حذف', 'Delete')}</button>
                            </div>
                        </section>)}
                        {st.vers.length === 0 && <div className="ad-empty">{L(lang, 'مفيش طلبات معلّقة', 'No pending requests')}</div>}
                        <button type="button" className="ad-more" onClick={() => { up({ vers: [{ id: 'v' + Date.now(), name: 'مستخدم جديد', kind: 'student', doc: 'كارنيه ٢٠٢٦.pdf', uni: 'القاهرة · تجارة', score: 55, note: 'طلب تجريبي' }, ...st.vers] }); log('أضاف طلب توثيق', 'تجريبي'); blip('sent'); }}>+ {L(lang, 'أضف طلب توثيق', 'Add verification request')}</button>
                    </div>}

                    {tab === 'listings' && <div className="ad-list">
                        {st.lists.map((l) => <section key={l.id} className="ad-card">
                            <div className="ad-card-h"><Ic k="home" size={15} />{l.title}<span className="ad-kind">{l.price}</span></div>
                            <div className="ad-meta"><span>{l.area}</span><span>{L(lang, 'المالك: ', 'Owner: ')}{l.owner}</span></div>
                            <button type="button" className={'ad-verify' + (l.ownerOk ? ' ok' : '')} onClick={() => toggleOwner(l.id)}>
                                <Ic k={l.ownerOk ? 'check' : 'alert'} size={13} />{l.ownerOk ? L(lang, 'المالك موثّق بهويته', 'Owner identity verified') : L(lang, 'المالك لسه مش موثّق · دوس للتوثيق', 'Owner not verified · tap to verify')}</button>
                            <div className="ad-actions">
                                <button type="button" className="ad-ok" onClick={() => decideList(l.id, true)}><Ic k="check" size={14} />{L(lang, 'موافقة على الإعلان', 'Approve listing')}</button>
                                <button type="button" className="ad-no" onClick={() => decideList(l.id, false)}>{L(lang, 'رفض', 'Reject')}</button>
                            </div>
                        </section>)}
                        {st.lists.length === 0 && <div className="ad-empty">{L(lang, 'مفيش إعلانات معلّقة', 'No pending listings')}</div>}
                        <button type="button" className="ad-more" onClick={() => { up({ lists: [{ id: 'l' + Date.now(), title: 'إعلان جديد', area: 'الجيزة · الدقي', price: '٣٬٠٠٠ ج.م', owner: 'مالك جديد', ownerOk: false }, ...st.lists] }); log('أضاف إعلان سكن', 'تجريبي'); blip('sent'); }}>+ {L(lang, 'أضف إعلان سكن', 'Add housing listing')}</button>
                    </div>}

                    {tab === 'content' && <div className="ad-list">
                        <section className="ad-card">
                            <div className="ad-card-h"><Ic k="plus" size={15} />{L(lang, 'إضافة محتوى', 'Add content')}</div>
                            <label className="ad-field">{L(lang, 'النوع', 'Type')}
                                <select value={nw.kind} onChange={(e) => setNw({ ...nw, kind: e.target.value })}>
                                    {KINDS.map(([k, ar, en]) => <option key={k} value={k}>{L(lang, ar, en)}</option>)}
                                </select></label>
                            <label className="ad-field">{L(lang, 'العنوان', 'Title')}
                                <input value={nw.title} onChange={(e) => setNw({ ...nw, title: e.target.value })} placeholder={L(lang, 'مثال: مراجعة قبل المحاضرة', 'e.g. Review before lecture')} /></label>
                            <label className="ad-field">{L(lang, 'النص', 'Body')}
                                <textarea value={nw.body} onChange={(e) => setNw({ ...nw, body: e.target.value })} /></label>
                            {nw.kind === 'section' && <div className="ad-picks">
                                <label className="ad-pick">{L(lang, 'الجامعة', 'University')}
                                    <select value={au.uni} onChange={(e) => setAu({ ...au, uni: e.target.value })}>{st.tax.unis.map((x) => <option key={x} value={x}>{x}</option>)}</select></label>
                                <label className="ad-pick">{L(lang, 'الكلية', 'Faculty')}
                                    <select value={au.fac} onChange={(e) => setAu({ ...au, fac: e.target.value })}>{st.tax.facs.map((x) => <option key={x} value={x}>{x}</option>)}</select></label>
                                <label className="ad-pick">{L(lang, 'القسم', 'Department')}
                                    <select value={au.dept} onChange={(e) => setAu({ ...au, dept: e.target.value })}>{st.tax.depts.map((x) => <option key={x} value={x}>{x}</option>)}</select></label>
                                <label className="ad-pick">{L(lang, 'السنة', 'Year')}
                                    <select value={au.year} onChange={(e) => setAu({ ...au, year: e.target.value })}>{st.tax.years.map((x) => <option key={x} value={x}>{x}</option>)}</select></label>
                                <label className="ad-pick">{L(lang, 'السكشن', 'Section')}
                                    <select value={au.sec} onChange={(e) => setAu({ ...au, sec: e.target.value })}>{st.tax.secs.map((x) => <option key={x} value={x}>{x}</option>)}</select></label>
                            </div>}
                            <div className="ad-tools"><button type="button" className="ad-ok2" onClick={addItem}>{nw.kind === 'section' ? L(lang, 'انشر في السكشن', 'Publish to section') : L(lang, 'أضف', 'Add')}</button></div>
                            {posted && <div className="ad-done"><Ic k="check" size={13} />{L(lang, 'نزل في كالندر السكشن: ', 'Landed in the section calendar: ')}{posted}</div>}
                        </section>
                        {edit && <section className="ad-card">
                            <div className="ad-card-h"><Ic k="note" size={15} />{L(lang, 'تعديل', 'Edit')}</div>
                            <label className="ad-field">{L(lang, 'العنوان', 'Title')}<input value={edit.title} onChange={(e) => setEdit({ ...edit, title: e.target.value })} /></label>
                            <label className="ad-field">{L(lang, 'النص', 'Body')}<textarea value={edit.body} onChange={(e) => setEdit({ ...edit, body: e.target.value })} /></label>
                            <label className="ad-field">{L(lang, 'المكان/السعر', 'Place/price')}<input value={edit.aud} onChange={(e) => setEdit({ ...edit, aud: e.target.value })} /></label>
                            <div className="ad-tools">
                                <button type="button" className="ad-ok2" onClick={saveEdit}>{L(lang, 'حفظ التعديل', 'Save')}</button>
                                <button type="button" className="ad-no" onClick={() => setEdit(null)}>{L(lang, 'إلغاء', 'Cancel')}</button>
                            </div>
                        </section>}
                        <section className="ad-card">
                            <div className="ad-card-h"><Ic k="note" size={15} />{L(lang, 'المحتوى الحالي', 'Current content')}<span className="ad-kind">{num(st.items.length, lang)}</span></div>
                            {st.items.map((i) => <div key={i.id} className="ad-item">
                                <div className="ad-row"><span className="ad-pill">{kindLabel(i.kind)}</span>
                                    <div className="ad-row-tx"><b>{i.title}</b><span>{i.body || '—'}</span></div></div>
                                {i.aud && <div className="ad-meta"><span>{i.aud}</span><span>{i.meta}</span></div>}
                                <div className="ad-tools">
                                    <button type="button" className="ad-more" onClick={() => setEdit(i)}>{L(lang, 'تعديل', 'Edit')}</button>
                                    <button type="button" className="ad-more" onClick={() => delItem(i.id)}>{L(lang, 'حذف', 'Delete')}</button>
                                </div>
                            </div>)}
                            {st.items.length === 0 && <div className="ad-empty">{L(lang, 'مفيش محتوى', 'No content')}</div>}
                        </section>
                    </div>}

                    {tab === 'prices' && <div className="ad-list">
                        <section className="ad-card">
                            <div className="ad-card-h"><Ic k="cash" size={15} />{L(lang, 'الأسعار والعمولات', 'Prices & fees')}
                                <span className="ad-kind">{saved ? L(lang, 'اتحفظ ✓', 'Saved ✓') : L(lang, 'بيتحفظ فورًا', 'Auto-saved')}</span></div>
                            {st.prices.map((p) => <div key={p.id} className="ad-prow">
                                <input className="ad-lbl" value={L(lang, p.ar, p.en)} onChange={(e) => up({ prices: st.prices.map((x) => (x.id === p.id ? { ...x, ar: e.target.value, en: e.target.value } : x)) })} />
                                <input className="ad-num" type="number" inputMode="numeric" value={p.v} onChange={(e) => setPrice(p.id, Number(e.target.value))} />
                                <em className="ad-u">{p.unit}</em>
                                <button type="button" className="ad-x" onClick={() => { up({ prices: st.prices.filter((x) => x.id !== p.id) }); log('حذف بند سعر', p.ar); }}>×</button>
                            </div>)}
                            <div className="ad-tools">
                                <button type="button" className="ad-ok2" onClick={() => { setSaved(true); blip('sent'); }}>{L(lang, 'حفظ', 'Save')}</button>
                                <button type="button" className="ad-no" onClick={() => { up({ prices: clone(DEFAULTS.prices) }); log('استرجع الأسعار', 'كل البنود'); blip('toggle'); }}>{L(lang, 'استرجاع الأسعار', 'Reset prices')}</button>
                                <button type="button" className="ad-no" onClick={() => { up({ prices: [...st.prices, { id: 'p' + Date.now(), ar: 'بند جديد', en: 'New fee', v: 0, unit: 'ج.م' }] }); log('أضاف بند سعر', 'جديد'); blip('sent'); }}>+ {L(lang, 'بند جديد', 'New fee')}</button>
                            </div>
                            <div className="ad-effect">{L(lang, 'الأرقام دي بتغذي شاشات الاشتراك ورسوم السكن، وبتتحفظ على الجهاز فورًا.', 'These numbers drive the subscription and housing fee screens and save on this device immediately.')}</div>
                        </section>
                    </div>}

                    {tab === 'sections' && <div className="ad-list">
                        {([['facs', 'الكليات', 'Faculties'], ['depts', 'الأقسام', 'Departments'], ['years', 'السنين', 'Years'], ['secs', 'السكاشن', 'Sections'], ['unis', 'الجامعات', 'Universities']] as [keyof Tax, string, string][]).map(([k, ar, en]) => <section key={k} className="ad-card">
                            <div className="ad-card-h"><Ic k="school" size={15} />{L(lang, ar, en)}<span className="ad-kind">{num(st.tax[k].length, lang)}</span></div>
                            <div className="ad-chips">
                                {st.tax[k].map((v) => <span key={v} className="ad-chipx">{v}<b onClick={() => delTax(k, v)}>×</b></span>)}
                                {st.tax[k].length === 0 && <span className="ad-empty">{L(lang, 'فاضي', 'Empty')}</span>}
                            </div>
                            <div className="ad-tools">
                                <input className="ad-in" value={taxIn[k] || ''} onChange={(e) => setTaxIn({ ...taxIn, [k]: e.target.value })} placeholder={L(lang, 'اسم جديد', 'New name')} />
                                <button type="button" className="ad-ok2" onClick={() => addTax(k)}>{L(lang, 'إضافة', 'Add')}</button>
                            </div>
                        </section>)}
                    </div>}

                    {tab === 'system' && <div className="ad-list">
                        <section className="ad-card">
                            <div className="ad-card-h"><Ic k="tools" size={15} />{L(lang, 'مفاتيح الوحدات', 'Feature flags')}</div>
                            {FLAGS.map(([k, ar, en]) => <div key={k} className="ad-sw">
                                <span>{L(lang, ar, en)}</span>
                                <button type="button" className={st.flags[k] ? 'on' : ''} onClick={() => { up({ flags: { ...st.flags, [k]: !st.flags[k] } }); log(st.flags[k] ? 'قفل وحدة' : 'فتح وحدة', L(lang, ar, en)); blip('toggle'); }}><i /></button>
                            </div>)}
                        </section>
                        <section className="ad-card">
                            <div className="ad-card-h"><Ic k="scale" size={15} />{L(lang, 'حدود الاستخدام', 'Rate limits')}</div>
                            <div className="ad-prow"><span>{L(lang, 'طلبات API / دقيقة', 'API requests / min')}</span>
                                <input className="ad-num" type="number" value={st.sys.api} onChange={(e) => setSys({ api: Number(e.target.value) })} /></div>
                            <div className="ad-prow"><span>{L(lang, 'محاولات دخول / دقيقة', 'Login attempts / min')}</span>
                                <input className="ad-num" type="number" value={st.sys.login} onChange={(e) => setSys({ login: Number(e.target.value) })} /></div>
                            <div className="ad-prow"><span>{L(lang, 'بوستات / ساعة', 'Posts / hour')}</span>
                                <input className="ad-num" type="number" value={st.sys.post} onChange={(e) => setSys({ post: Number(e.target.value) })} /></div>
                        </section>
                        <section className="ad-card">
                            <div className="ad-card-h"><Ic k="user" size={15} />{L(lang, 'التسجيل والدعوات', 'Registration & invites')}</div>
                            <label className="ad-field">{L(lang, 'طريقة التسجيل', 'Signup mode')}
                                <select value={st.sys.reg} onChange={(e) => { setSys({ reg: e.target.value as Sys['reg'] }); log('غيّر طريقة التسجيل', e.target.value); }}>
                                    <option value="open">{L(lang, 'مفتوح للكل', 'Open to all')}</option>
                                    <option value="invite">{L(lang, 'بدعوة بس', 'Invite only')}</option>
                                    <option value="closed">{L(lang, 'مقفول مؤقتًا', 'Closed')}</option>
                                </select></label>
                            <div className="ad-sw"><span>{L(lang, 'كود دعوة إجباري', 'Require invite code')}</span>
                                <button type="button" className={st.sys.invite ? 'on' : ''} onClick={() => { setSys({ invite: !st.sys.invite }); blip('toggle'); }}><i /></button></div>
                            <div className="ad-sw"><span>{L(lang, 'وضع الصيانة', 'Maintenance mode')}</span>
                                <button type="button" className={st.sys.maint ? 'on' : ''} onClick={() => setModal({ title: L(lang, 'تشغيل وضع الصيانة؟', 'Enable maintenance mode?'), text: L(lang, 'التطبيق هيقفل للمستخدمين لحد ما تقفله تاني.', 'The app closes for users until you switch it back.'), yes: L(lang, 'شغّل', 'Enable'), go: () => { setSys({ maint: true }); log('شغّل وضع الصيانة', 'التطبيق'); setModal(null); blip('toggle'); } })}><i /></button></div>
                        </section>
                        <section className="ad-card">
                            <div className="ad-card-h"><Ic k="bot" size={15} />{L(lang, 'مراجعة المحتوى الآلية', 'AI moderation')}</div>
                            <div className="ad-prow"><span>{L(lang, 'حد الحساسية', 'Sensitivity threshold')}</span>
                                <input className="ad-num" type="number" value={st.sys.ai} onChange={(e) => setSys({ ai: Number(e.target.value) })} />
                                <em className="ad-u">%</em></div>
                            <div className="ad-effect">{L(lang, 'كل ما الرقم يزيد، الفلترة تبقى أشد. الفحص التجريبي مش بيبعت محتوى لأي خدمة خارجية.', 'Higher means stricter filtering. This demo does not send content to any external service.')}</div>
                            <div className="ad-prow"><span>{L(lang, 'صحة الـ API (تجريبي)', 'API health (mock)')}</span><b className="ad-score">{num(st.sys.health, lang)}%</b></div>
                        </section>
                    </div>}

                    {tab === 'audit' && <div className="ad-list">
                        <section className="ad-card">
                            <div className="ad-card-h"><Ic k="lock" size={15} />{L(lang, 'سجل عمليات الأدمن', 'Admin action log')}<span className="ad-kind">{num(st.logs.length, lang)}</span></div>
                            {st.logs.slice(0, 20).map((g) => <div key={g.id} className="ad-row">
                                <span className="ad-av"><Ic k="lock" size={12} /></span>
                                <div className="ad-row-tx"><b>{g.what} · {g.target}</b><span>{g.who} · {g.when}</span></div>
                            </div>)}
                            <button type="button" className="ad-more" onClick={() => setModal({ title: L(lang, 'تفضي السجل؟', 'Clear the log?'), text: L(lang, 'السجل هيتمسح من الجهاز.', 'The log is wiped on this device.'), yes: L(lang, 'امسح', 'Clear'), go: () => { up({ logs: [] }); setModal(null); } })}>{L(lang, 'فضّي السجل', 'Clear log')}</button>
                        </section>
                        <section className="ad-card">
                            <div className="ad-card-h"><Ic k="alert" size={15} />{L(lang, 'أحداث أمنية', 'Security events')}</div>
                            {st.secs.map((s) => <div key={s.id} className="ad-row">
                                <span className={'ad-sev ' + s.sev}>{sevLabel(s.sev)}</span>
                                <div className="ad-row-tx"><b>{s.kind === 'login-fail' ? L(lang, 'محاولات دخول فاشلة', 'Failed logins') : s.kind === 'ip-block' ? L(lang, 'حجب IP', 'IP block') : L(lang, 'تغيير صلاحيات', 'Role change')}</b><span>{s.detail} · {s.when}</span></div>
                            </div>)}
                        </section>
                    </div>}

                    {tab === 'stats' && <div className="ad-list">
                        <div className="ad-range">
                            {(['24h', '7d', '30d'] as const).map((r) => <button key={r} type="button" className={range === r ? 'on' : ''} onClick={() => setRange(r)}>{r === '24h' ? L(lang, '٢٤ ساعة', '24h') : r === '7d' ? L(lang, '٧ أيام', '7d') : L(lang, '٣٠ يوم', '30d')}</button>)}
                        </div>
                        {(() => {
                            const n = range === '24h' ? 24 : range === '7d' ? 7 : 30;
                            const sg = series(n, 46, 1.2);
                            const en = series(n, 340, 2.4);
                            const md = series(n, 9, 0.7);
                            const tot = (a: number[]) => a.reduce((x, y) => x + y, 0);
                            const bars = (data: number[], cls: string) => {
                                const mx = Math.max(...data);
                                return <div className="ad-chart">{data.map((v, i) => <span key={i} className={'ad-bar ' + cls} style={{ height: Math.max(8, Math.round((v / mx) * 100)) + '%' }} />)}</div>;
                            };
                            return <>
                                <section className="ad-card">
                                    <div className="ad-card-h"><Ic k="plus" size={15} />{L(lang, 'تسجيلات جديدة', 'New signups')}<span className="ad-kind">{num(tot(sg), lang)}</span></div>
                                    {bars(sg, 'blue')}
                                </section>
                                <section className="ad-card">
                                    <div className="ad-card-h"><Ic k="bolt" size={15} />{L(lang, 'تفاعل (بوستات + شات)', 'Engagement (posts + chat)')}<span className="ad-kind">{kfmt(tot(en), lang)}</span></div>
                                    {bars(en, 'mauve')}
                                </section>
                                <section className="ad-card">
                                    <div className="ad-card-h"><Ic k="ban" size={15} />{L(lang, 'حجم البلاغات', 'Moderation volume')}<span className="ad-kind">{num(tot(md), lang)}</span></div>
                                    {bars(md, 'orange')}
                                </section>
                            </>;
                        })()}
                    </div>}
                </>}
            </div>
        </div>

        {modal && <div className="ad-modal" onClick={() => setModal(null)}>
            <div className="ad-modal-c" onClick={(e) => e.stopPropagation()}>
                <div className="ad-modal-h">{modal.title}</div>
                <div className="ad-modal-t">{modal.text}</div>
                <div className="ad-tools">
                    <button type="button" className="ad-danger" onClick={modal.go}>{modal.yes}</button>
                    <button type="button" className="ad-no" onClick={() => setModal(null)}>{L(lang, 'إلغاء', 'Cancel')}</button>
                </div>
            </div>
        </div>}
        {flash && <div className="ad-flash">{flash}</div>}
    </div>;
}
