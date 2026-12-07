import React, { useEffect, useState } from 'react';
import { api, rel, setTok, tok } from './api';

import { FileCard, Header, Group, Facts, Closing } from './files-shim';
import { Ic } from './icons';
import { dict, dirFor, fmtNum, type Lang, type Dict } from './i18n';
import { hd, type H } from './h';
import { CollegeFlow } from './College';
import { SectionGroup } from './Campus';
import { blip, soundEnabled, setSoundEnabled } from './sound';
import { AdsSection, ReelsScreen, FoodScreen, BookingsScreen, MoreSheet, GOVS, type Gov } from './Extras';
import { AuthFlow } from './Auth';
import { ProfileScreen, InboxScreen } from './Social';
import { FreelanceScreen } from './Freelance';
import { RentScreen, UniVerify, initialHState, type HState } from './Housing';
import { useStore } from './store';
import { FeedScreen, CalendarScreen, AIChatScreen, LectureScreen, NotificationsSheet, NotifBanner, SEED_NOTIFS, SEED_EVENTS, type CalEvent, type Notif } from './Feed';
import { SOSSheet, RafeeqScreen, LiveMapScreen, StudyScreen, BudgetScreen, InvestorScreen, ZoneBar } from './Features';

type Tab = 'feed' | 'home' | 'map' | 'rent' | 'yalla' | 'chat' | 'reels' | 'book' | 'food' | 'cal' | 'lecture' | 'rafeeq' | 'livemap' | 'study' | 'budget' | 'investor' | 'section' | 'college';

function StatusBar() {
    return <div className="mg-status"><span className="mg-clock">9:41</span><span className="mg-status-icons">
        <svg width="15" height="10" viewBox="0 0 15 10"><rect x="0" y="6" width="2.5" height="4" rx="0.5" fill="#C7CBC8"/><rect x="4" y="4" width="2.5" height="6" rx="0.5" fill="#C7CBC8"/><rect x="8" y="2" width="2.5" height="8" rx="0.5" fill="#C7CBC8"/><rect x="12" y="0" width="2.5" height="10" rx="0.5" fill="#C7CBC8"/></svg>
        <svg width="15" height="10" viewBox="0 0 16 11" fill="none"><path d="M1.5 4.5a10 10 0 0113 0" stroke="#C7CBC8" strokeWidth="1.6" strokeLinecap="round"/><path d="M4 7a6.5 6.5 0 018 0" stroke="#C7CBC8" strokeWidth="1.6" strokeLinecap="round"/><circle cx="8" cy="9.4" r="1.3" fill="#C7CBC8"/></svg>
        <svg width="22" height="11" viewBox="0 0 24 12"><rect x="0.8" y="0.8" width="20" height="10.4" rx="3" fill="none" stroke="#C7CBC8" strokeWidth="1.4"/><rect x="2.8" y="2.8" width="13" height="6.4" rx="1.6" fill="#7FC8A0"/><rect x="22" y="3.8" width="2" height="4.4" rx="1" fill="#C7CBC8"/></svg>
    </span></div>;
}

function HouseMark({ size = 15 }: { size?: number }) {
    return <svg width={size} height={size} viewBox="0 0 24 24" fill="none"><path d="M4 11l8-7 8 7" stroke="#0C1A12" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round"/><path d="M6.5 10v8h11v-8" stroke="#0C1A12" strokeWidth="2.4" strokeLinejoin="round"/></svg>;
}

function CapMark({ size = 18 }: { size?: number }) {
    return <svg width={size} height={size} viewBox="0 0 24 24" fill="none"><path d="M12 4L2 9l10 5 8-4v5" stroke="#fff" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round"/><path d="M6 12v4c0 1.5 2.7 3 6 3s6-1.5 6-3v-4" stroke="#fff" strokeWidth="2" strokeLinejoin="round"/><path d="M22 9v5" stroke="#fff" strokeWidth="2" strokeLinecap="round"/></svg>;
}

function UserMark({ size = 44 }: { size?: number }) {
    return <svg width={size} height={size} viewBox="0 0 24 24" fill="none"><circle cx="12" cy="8.5" r="4" stroke="#B7D8C4" strokeWidth="2"/><path d="M4.5 20c1.5-3.5 4.3-5 7.5-5s6 1.5 7.5 5" stroke="#B7D8C4" strokeWidth="2" strokeLinecap="round"/></svg>;
}

function ShieldMark({ size = 14 }: { size?: number }) {
    return <svg width={size} height={size} viewBox="0 0 24 24" fill="none"><path d="M12 2l8 3v6c0 5-3.5 9.3-8 11-4.5-1.7-8-6-8-11V5l8-3z" fill="#7FC8A0" /><path d="M8.5 12l2.5 2.5 4.5-5" stroke="#0C1A12" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg>;
}

function HomeScreen({ t, h, lang, onVerify, verified, onTab, onUni, onCollege, gov, setGov, onFree }: { gov: Gov; setGov: (g: Gov) => void; t: Dict; h: H; lang: Lang; onVerify: () => void; verified: boolean; onTab: (t: Tab) => void; onUni: () => void; onCollege: () => void; onFree: () => void }) {
    return <div className="mg-screen">
        <div className="mg-home-head">
            <div>
                <div className="mg-hello">{t.home.hello}</div>
                <div className="mg-sub">{t.home.sub}</div>
            </div>
            <div className="mg-avatar">{t.home.avatar}</div>
        </div>

        <button type="button" className={'mg-verify-card' + (verified ? ' is-done' : '')} onClick={onVerify}>
            <div className="mg-verify-top">
                <ShieldMark size={18} />
                <span className="mg-verify-title">{verified ? t.home.verifyDone : t.home.verifyOpen}</span>
                <span className="mg-verify-pct">{verified ? `${fmtNum(4, lang)}/${fmtNum(4, lang)}` : `${fmtNum(1, lang)}/${fmtNum(4, lang)}`}</span>
            </div>
            <div className="mg-verify-bar"><i style={{ width: verified ? '100%' : '25%' }} /></div>
            <div className="mg-verify-note">{verified ? t.home.noteDone : t.home.noteOpen}</div>
        </button>

        <div className="mg-stats">
            <button type="button" className="mg-stat" onClick={() => onTab('map')}><b>{fmtNum(t.home.stats[0].value, lang)}</b><span>{t.home.stats[0].label}</span></button>
            <button type="button" className="mg-stat" onClick={() => onTab('yalla')}><b>{fmtNum(t.home.stats[1].value, lang)}</b><span>{t.home.stats[1].label}</span></button>
            <button type="button" className="mg-stat" onClick={() => onTab('chat')}><b>{fmtNum(t.home.stats[2].value, lang)}</b><span>{t.home.stats[2].label}</span></button>
        </div>

        <div className="mg-guard-card">
            <div className="mg-guard-row">
                <span className="mg-guard-ic"><svg width="24" height="24" viewBox="0 0 24 24" fill="none"><circle cx="9" cy="8" r="3.2" fill="#B7D8C4"/><path d="M3.5 19c0-3 2.5-5 5.5-5s5.5 2 5.5 5" stroke="#B7D8C4" strokeWidth="2" strokeLinecap="round"/><circle cx="17" cy="9" r="2.4" fill="#7FC8A0"/><path d="M15.5 14.5c2.8.4 5 2.3 5 4.5" stroke="#7FC8A0" strokeWidth="2" strokeLinecap="round"/></svg></span>
                <div>
                    <div className="mg-guard-title">{t.home.guardTitle}</div>
                    <div className="mg-guard-sub">{t.home.guardSub}</div>
                </div>
            </div>
            <div className="mg-guard-feed">
                <div className="mg-feed-item"><i />{t.home.feed[0]}</div>
                <div className="mg-feed-item"><i />{t.home.feed[1]}</div>
            </div>
        </div>

        <button type="button" className="mg-freecard" onClick={onFree}>
            <span className="mg-free-ic2">FL</span>
            <span><b>{lang === 'ar' ? 'العمل الحر' : 'Freelance'}</b><i>{lang === 'ar' ? 'مهام من شركات موثقة قريبة منك · من ٣٠ ج.م' : 'Tasks from verified businesses near you · from 30 EGP'}</i></span>
            <em>{lang === 'ar' ? 'ادخل' : 'Open'}</em>
        </button>

        <div className="mg-sec">{t.home.sec}</div>
        <div className="mg-uni-card">
            <div className="mg-uni-badge">{t.home.uniBadge}</div>
            <div>
                <div className="mg-uni-name">{t.home.uniName}</div>
                <div className="mg-gold-badge"><ShieldMark size={11} /> {h.uni.homeBadge}</div>
                <div className="mg-uni-sub">{t.home.uniSub}</div>
            </div>
        </div>
        <button type="button" className="mg-btn solid wide mg-college-btn" onClick={onCollege}>{lang === 'ar' ? 'ادخل جروب الكلية' : 'Enter the college group'}</button>
        <button type="button" className="mg-uni-link" onClick={onUni}>{h.uni.link}</button>
        <AdsSection lang={lang} gov={gov} setGov={setGov} />
    </div>;
}

function MapScreen({ t }: { t: Dict }) {
    const [selected, setSelected] = useState<Dict['map']['people'][number] | null>(null);
    const [filter, setFilter] = useState('all');
    return <div className="mg-screen mg-map-wrap">
        <div className="mg-chips">
            {t.map.chips.map((c) => <button key={c.key} type="button" className={'mg-chip' + (filter === c.key ? ' on' : '')} onClick={() => setFilter(c.key)}>{c.label}</button>)}
        </div>
        <div className="mg-map">
            <svg viewBox="0 0 100 100" className="mg-map-svg" preserveAspectRatio="none">
                <path d="M18 0 C 24 25, 10 45, 20 70 C 26 85, 22 95, 24 100" stroke="#262A2E" strokeWidth="7" fill="none" opacity="0.9" />
                <g stroke="#262A2E" strokeWidth="0.7">
                    <path d="M0 20 H100 M0 42 H100 M0 60 H100 M0 80 H100 M35 0 V100 M58 0 V100 M80 0 V100" />
                    <path d="M0 8 C 40 12, 60 4, 100 14 M10 100 C 30 82, 70 92, 100 70" strokeWidth="0.5" />
                </g>
                <circle cx="52" cy="46" r="1.6" fill="#9BD4B0" />
            </svg>
            <div className="mg-me" style={{ insetInlineStart: '52%', top: '46%' }}><i className="mg-me-dot" /><span className="mg-me-ring" /></div>
            {t.map.people.filter((s) => filter === 'all' || (filter === 'housing' ? s.kind === 'housing' : filter === 'friends' ? s.kind === 'student' : false)).map((s) => (
                <button key={s.id} type="button" aria-label={s.name} className={'mg-pin' + (s.kind === 'housing' ? ' house' : '') + (selected?.id === s.id ? ' sel' : '')}
                    style={{ insetInlineStart: s.x + '%', top: s.y + '%' }} onClick={() => setSelected(s)}>
                    <i className="mg-pin-pulse" /><span className="mg-pin-dot">{s.kind === 'housing' ? <HouseMark /> : s.name[0]}</span>
                </button>
            ))}
            <div className="mg-uni-pin" style={{ insetInlineStart: '20%', top: '18%' }}><CapMark size={20} /><span>{t.map.uniPin}</span></div>
            {selected && <div className="mg-sheet">
                <div className="mg-sheet-grab" />
                <div className="mg-sheet-row">
                    <div className={'mg-sheet-av' + (selected.kind === 'housing' ? ' house' : '')}>{selected.kind === 'housing' ? <HouseMark size={19} /> : selected.name[0]}</div>
                    <div className="mg-sheet-info">
                        <div className="mg-sheet-name">{selected.name} <ShieldMark /></div>
                        <div className="mg-sheet-sub">{selected.uni} · {selected.dist}</div>
                    </div>
                    <button type="button" className="mg-sheet-x" onClick={() => setSelected(null)}><Ic k="close" /></button>
                </div>
                <div className="mg-sheet-actions">
                    <button type="button" className="mg-btn ghost">{t.map.startChat}</button>
                    <button type="button" className="mg-btn solid">{t.map.yalla}</button>
                </div>
            </div>}
        </div>
        <div className="mg-map-hint">{t.map.hint}</div>
    </div>;
}

function YallaScreen({ t, lang, zone, setZone }: { t: Dict; lang: Lang; zone: number; setZone: (n: number) => void }) {
    const [joined, setJoined] = useState<string[]>([]);
    const [toast, setToast] = useState<string | null>(null);
    const join = (id: string, title: string) => {
        if (joined.includes(id)) return;
        setJoined([...joined, id]);
        setToast(title);
        setTimeout(() => setToast(null), 2600);
    };
    return <div className="mg-screen">
        <div className="mg-sec big">{t.yalla.title}</div>
        <div className="mg-sub pad">{t.yalla.sub}</div>
        <ZoneBar zone={zone} setZone={setZone} lang={lang} />
        {t.yalla.items.filter((a, i) => ([0.7, 2.2, 4.1, 8.5][i] ?? 2) <= zone).map((a) => {
            const isIn = joined.includes(a.id);
            return <div key={a.id} className={'mg-act' + (isIn ? ' joined' : '')}>
                <div className="mg-act-main">
                    <span className="mg-act-tag">{a.tag}</span>
                    <div className="mg-act-title">{a.title}</div>
                    <div className="mg-act-meta">{a.place} · {a.time}</div>
                    <div className="mg-act-going"><span className="mg-dots"><i /><i /><i /></span>{t.yalla.going(a.going + (isIn ? 1 : 0))}</div>
                </div>
                <button type="button" className={'mg-btn ' + (isIn ? 'done' : 'solid')} onClick={() => join(a.id, a.title)}>{isIn ? t.yalla.joined : t.yalla.join}</button>
            </div>;
        })}
        {toast && <div className="mg-toast"><ShieldMark size={13} /> {t.yalla.toast(toast)}</div>}
    </div>;
}

function ChatScreen({ t, lang }: { t: Dict; lang: Lang }) {
    const [msgs, setMsgs] = useState<Dict['chat']['seed']>(t.chat.seed);
    const [draft, setDraft] = useState('');
    const send = () => {
        const text = draft.trim();
        if (!text) return;
        setMsgs([...msgs, { id: msgs.length + 1, from: t.chat.me, mine: true, kind: 'text', text }]);
        setDraft('');
    };
    return <div className="mg-screen mg-chat">
        <div className="mg-chat-head">
            <div className="mg-chat-av">{t.chat.avatar}</div>
            <div>
                <div className="mg-chat-name">{t.chat.name}</div>
                <div className="mg-chat-sub">{t.chat.sub}</div>
            </div>
            <span className="mg-chat-live"><i />{t.chat.live}</span>
        </div>
        <div className="mg-chat-body">
            <div className="mg-chat-day">{t.chat.day}</div>
            {msgs.map((m) => m.kind === 'voice'
                ? <div key={m.id} className="mg-msg them"><span className="mg-msg-av">{m.from[0]}</span><div className="mg-bubble voice"><span className="mg-play"><svg width="12" height="12" viewBox="0 0 12 12"><path d="M2.5 1.5l8 4.5-8 4.5z" fill="#C6BFAE"/></svg></span><span className="mg-wave">{[8, 14, 10, 18, 12, 20, 9, 15, 7, 13, 17, 9].map((h, i) => <i key={i} style={{ height: h }} />)}</span><span className="mg-time">0:07</span></div></div>
                : <div key={m.id} className={'mg-msg ' + (m.mine ? 'me' : 'them')}>{!m.mine && <span className="mg-msg-av">{m.from[0]}</span>}<div className="mg-bubble">{m.text}<span className="mg-time">{t.chat.time}{m.mine ? ' ✓✓' : ''}</span></div></div>)}
            <div className="mg-sys-pill"><ShieldMark size={12} /> {t.chat.sys}</div>
        </div>
        <div className="mg-chat-input">
            <button type="button" className="mg-plus">＋</button>
            <input value={draft} style={{ direction: dirFor(lang) }} onChange={(e) => setDraft(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') send(); }} placeholder={t.chat.placeholder} />
            <button type="button" className="mg-send" onClick={send}><svg width="16" height="16" viewBox="0 0 20 20"><path d="M2 10l16-7-5 7 5 7z" fill="#fff"/></svg></button>
        </div>
    </div>;
}

function VerifyScreen({ t, lang, onDone, onBack }: { t: Dict; lang: Lang; onDone: () => void; onBack: () => void }) {
    const [step, setStep] = useState(0);
    const [uni, setUni] = useState('');
    const [query, setQuery] = useState('');
    const [scanned, setScanned] = useState(false);
    const [recorded, setRecorded] = useState(false);
    const [guardian, setGuardian] = useState('');
    const [done, setDone] = useState(false);

    const q = query.trim().toLowerCase();
    const list = t.verify.unis.filter((u) => u.toLowerCase().includes(q) || !q);
    const canNext = step === 0 ? !!uni : step === 1 ? scanned : step === 2 ? recorded : guardian.length >= 11;

    if (done) return <div className="mg-screen mg-success">
        <div className="mg-success-badge"><ShieldMark size={46} /></div>
        <div className="mg-success-title">{t.verify.successTitle}</div>
        <div className="mg-success-sub">{t.verify.successSub}</div>
        <div className="mg-success-card">
            {t.verify.successRows.map((r) => <div key={r.k} className="mg-sc-row"><span>{r.k}</span><b>{r.v}</b></div>)}
        </div>
        <button type="button" className="mg-btn solid wide" onClick={onDone}>{t.verify.successBtn}</button>
    </div>;

    return <div className="mg-screen">
        <div className="mg-vhead">
            <button type="button" className="mg-back" onClick={step === 0 ? onBack : () => setStep(step - 1)}>{lang === 'ar' ? '→' : '←'}</button>
            <div className="mg-vtitle">{t.verify.title}</div>
            <span className="mg-vstep">{fmtNum(step + 1, lang)} / {fmtNum(4, lang)}</span>
        </div>
        <div className="mg-vsteps">{t.verify.steps.map((s, i) => <div key={s} className={'mg-vseg' + (i < step ? ' past' : i === step ? ' now' : '')}><i /><span>{s}</span></div>)}</div>

        {step === 0 && <div className="mg-vbody">
            <div className="mg-vq">{t.verify.q0}</div>
            <input className="mg-search" placeholder={t.verify.searchPh} value={query} onChange={(e) => setQuery(e.target.value)} />
            <div className="mg-unilist">
                {list.map((u) => <button key={u} type="button" className={'mg-uniopt' + (uni === u ? ' on' : '')} onClick={() => setUni(u)}><span className="mg-uniopt-ic"><CapMark size={16} /></span>{u}<i className="mg-radio" /></button>)}
            </div>
        </div>}

        {step === 1 && <div className="mg-vbody">
            <div className="mg-vq">{t.verify.q1}</div>
            <div className="mg-vhint">{t.verify.hint1}</div>
            <button type="button" className={'mg-idcard' + (scanned ? ' done' : '')} onClick={() => !scanned && setTimeout(() => setScanned(true), 1400)}>
                <div className="mg-id-row"><span className="mg-id-photo" /><div className="mg-id-lines"><i /><i /><i /></div></div>
                {!scanned && <span className="mg-scanline" />}
                {scanned && <span className="mg-id-ok">{t.verify.scanOk}</span>}
                {!scanned && <span className="mg-id-tap">{t.verify.scanTap}</span>}
            </button>
        </div>}

        {step === 2 && <div className="mg-vbody">
            <div className="mg-vq">{t.verify.q2}</div>
            <div className="mg-vhint">{t.verify.hint2}</div>
            <button type="button" className={'mg-cam' + (recorded ? ' done' : '')} onClick={() => !recorded && setTimeout(() => setRecorded(true), 1800)}>
                <span className="mg-cam-ring" />
                <span className="mg-cam-face"><UserMark /></span>
                <span className="mg-cam-label">{recorded ? t.verify.camOk : t.verify.camTap}</span>
            </button>
        </div>}

        {step === 3 && <div className="mg-vbody">
            <div className="mg-vq">{t.verify.q3}</div>
            <div className="mg-vhint">{t.verify.hint3}</div>
            <input className="mg-phone" dir="ltr" inputMode="tel" placeholder="01xxxxxxxxx" value={guardian} onChange={(e) => setGuardian(e.target.value.replace(/[^0-9]/g, '').slice(0, 11))} />
            <div className="mg-lock-note"><ShieldMark size={11} /> {t.verify.lockNote}</div>
        </div>}

        <button type="button" className={'mg-btn solid wide mg-vnext' + (canNext ? '' : ' off')} onClick={() => { if (!canNext) return; if (step === 3) setDone(true); else setStep(step + 1); }}>
            {step === 3 ? t.verify.finish : t.verify.next}
        </button>
    </div>;
}

export function Phone({ authed, setAuthed, t, lang, tab, setTab, verified, setVerified, hs, setHs, railFooter, topExtra, mobile, me, setMe }: { t: Dict; lang: Lang; tab: Tab; setTab: (t: Tab) => void; verified: boolean; setVerified: (v: boolean) => void; hs: HState; setHs: (s: HState) => void; authed: boolean; setAuthed: (a: boolean) => void; railFooter?: React.ReactNode; topExtra?: React.ReactNode; mobile?: boolean; me?: any; setMe?: (u: any) => void }) {
    const [inboxOpen, setInboxOpen] = useState(false);
    const [inboxConv, setInboxConv] = useState<string | null>(null);
    const [profileOpen, setProfileOpen] = useState(false);
    const [hidePhone, setHidePhone] = useState(false);
    const [myStory, setMyStory] = useState<string | null>(null);
    const [freeOpen, setFreeOpen] = useState(false);
    const [freeSub, setFreeSub] = useState(false);
    const [stOpen, setStOpen] = useState(false);
    const [stIdx, setStIdx] = useState(0);
    const STS: [string, string, string][] = [['أونلاين', 'Online', '#7FC8A0'], ['في الكلية (أوفلاين)', 'In college (offline)', '#9BD4B0'], ['في سكشن / محاضرة', 'In a lecture / section', '#C6BFAE'], ['شغال دلوقتي', 'Working now', '#E3C57B'], ['مشغول / عدم الإزعاج', 'Busy / Do not disturb', '#E0938B']];
    const goTab = (k: Tab) => { setAiOpen(false); setProfileOpen(false); setInboxOpen(false); setFreeOpen(false); setTab(k); };
    const [verifyOpen, setVerifyOpen] = useState(false);
    const [uniOpen, setUniOpen] = useState(false);
    const [collegeOpen, setCollegeOpen] = useState(false);
    const h = hd[lang];
    const [gov, setGov] = useState<Gov>('cairo');
    const [moreOpen, setMoreOpen] = useState(false);
    const [booked, setBooked] = useState<string[]>([]);
    const [notifs, setNotifs] = useState<Notif[]>([]);
    useEffect(() => {
        if (!authed) { setNotifs([]); return; }
        api('/api/me').then((r) => setNotifs((r.notifications || []).map((n: any) => ({
            id: n.id, ic: '', ar: n.title, en: n.title, bodyAr: n.body || '', bodyEn: n.body || '', time: rel(n.created_at, lang),
        })))).catch(() => setNotifs([]));
    }, [authed]);
    const [notifOpen, setNotifOpen] = useState(false);
    const [banner, setBanner] = useState<Notif | null>(null);
    const [events, setEvents] = useState<CalEvent[]>(SEED_EVENTS);
    const store = useStore();
    const secEvents: CalEvent[] = store.items.filter((i) => i.kind === 'section').map((i, k) => ({ id: 9000 + k, ar: i.title, en: i.title, day: 2, time: '١٢:٠٠ م', kind: 'study' }));
    const allEvents: CalEvent[] = [...secEvents, ...events];
    const [notes, setNotes] = useState<string[]>([]);
    const [aiOpen, setAiOpen] = useState(false);
    const [sosOpen, setSosOpen] = useState(false);
    const [zone, setZone] = useState(3);
    const [sound, setSound] = useState<boolean>(soundEnabled());
    const pushNotif = (n: Notif) => { setNotifs(prev => [n, ...prev]); setBanner(n); };
    const L2 = (a: string, e: string) => (lang === 'ar' ? a : e);
    const myStatus = L2(STS[stIdx][0], STS[stIdx][1]);
    const navItems: [Tab, string, string][] = [
        ['feed', L2('الرئيسية', 'Feed'), 'M3.2 10.4L12 3.8l8.8 6.6V20h-6.2v-5.6H9.4V20H3.2z'],
        ['chat', t.nav.chat, 'M4 5.6h16v10.2H9.4L4 19.8z'],
        ['reels', L2('ريلز', 'Reels'), 'M9 7.2l8.2 4.8L9 16.8z'],
        ['rent', h.navLabel, 'M3 19.4v-5.6h18v5.6M3 19.4v1.8M21 19.4v1.8M6 13.8V9.4a2 2 0 012-2h3.4a2 2 0 012 2v4.4'],
    ];
    const moreOn = !['feed', 'chat', 'reels', 'rent'].includes(tab);
    const quickLinks: [Tab, string][] = [
        ['cal', L2('المناسبات', 'Calendar')],
        ['college', L2('جدول الكلية', 'Faculty timetable')],
        ['section', L2('جروب السكشن', 'Section group')],
        ['rafeeq', L2('الرفيق', 'Rafeeq')],
        ['livemap', L2('الخريطة', 'Live map')],
        ['study', L2('المذاكرة', 'Study')],
        ['budget', L2('الميزانية', 'Budget')],
        ['rent', L2('الشقق', 'Housing')],
        ['food', L2('الأكل', 'Food')],
        ['investor', L2('المستثمرين', 'Investors')],
    ];
    const [friends, setFriends] = useState<any[]>([]);
    useEffect(() => {
        if (!authed) { setFriends([]); return; }
        api('/api/chats').then((r) => setFriends(r.chats || [])).catch(() => setFriends([]));
    }, [authed, tab]);
    return <div className="mg-phone" style={{ ['--mg-gov' as string]: GOVS[gov].accent }}>
        <div className="mg-notch" />
        <StatusBar />
        {banner && <NotifBanner lang={lang} n={banner} onClose={() => setBanner(null)} />}
        {authed && !verifyOpen && !uniOpen && !collegeOpen && <div className="ap-top">
            <button type="button" className="ap-me" onClick={() => { setInboxOpen(false); setFreeOpen(false); setProfileOpen(true); }} aria-label={L2('بروفايلك', 'Your profile')}><span className="ap-av">{((me && (me.display_name || me.name)) || 'غ').trim()[0]}</span></button>
            <div className="ap-id">
                <b className="ap-brand eg-wordmark">Eghterab</b>
                <button type="button" className="ap-st ghost" onClick={() => setStOpen(true)}><i style={{ background: STS[stIdx][2] }} />{myStatus}</button>
            </div>
            {topExtra || null}
            <div className="ap-actions">
                <div className="ap-cap">
                    <button type="button" className="ap-ic" aria-label={L2('الإشعارات', 'Notifications')} onClick={() => { setProfileOpen(false); setFreeOpen(false); setNotifOpen(true); }}>
                        <svg width="21" height="21" viewBox="0 0 24 24" fill="none"><path d="M12 3a6 6 0 00-6 6v4l-2 4h16l-2-4V9a6 6 0 00-6-6z" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" /><path d="M10 19a2 2 0 004 0" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" /></svg>
                        <i className="ap-badge">{notifs.length}</i>
                    </button>
                    <button type="button" className="ap-ic" aria-label={L2('الرسائل', 'Messages')} onClick={() => { setProfileOpen(false); setFreeOpen(false); setInboxConv(null); setInboxOpen(true); }}>
                        <svg width="22" height="22" viewBox="0 0 24 24" fill="none"><path d="M21 3L3 10.5l6.5 2.5L12 20z M9.5 13L21 3" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" /></svg>
                        <i className="ap-badge">2</i>
                    </button>
                    <button type="button" className="ap-ic" aria-label={L2('المزيد', 'More')} onClick={() => { setProfileOpen(false); setFreeOpen(false); setMoreOpen(true); }}>
                        <svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"><path d="M4 7h16M4 12h16M4 17h16" /></svg>
                    </button>
                </div>
                <button type="button" className="ap-sos" onClick={() => setSosOpen(true)}><Ic k="shield" size={13} />SOS</button>
            </div>
        </div>}
        {stOpen && <div className="mg-sheet-bg" onClick={() => setStOpen(false)}><div className="mg-sheet" onClick={e => e.stopPropagation()}>
            <div className="mg-sheet-t">{L2('حالتك (بتظهر لأصحابك)', 'Your status (shown to friends)')}</div>
            {STS.map((s, i) => <button key={i} type="button" className={'mg-st-opt' + (i === stIdx ? ' on' : '')} onClick={() => { setStIdx(i); setStOpen(false); }}><i style={{ background: s[2] }} />{L2(s[0], s[1])}</button>)}
        </div></div>}
        <div className="mg-view">
            {!authed ? <AuthFlow lang={lang} onDone={() => setAuthed(true)} /> : verifyOpen
                ? <VerifyScreen t={t} lang={lang} onBack={() => setVerifyOpen(false)} onDone={() => { setVerified(true); setVerifyOpen(false); setTab('home'); }} />
                : freeOpen ? <FreelanceScreen onWork={b => setStIdx(b ? 3 : 0)} lang={lang} sub={freeSub} setSub={setFreeSub} onClose={() => setFreeOpen(false)} />
                : profileOpen ? <ProfileScreen me={me} onSaved={setMe} myStatus={myStatus} lang={lang} hidePhone={hidePhone} setHidePhone={setHidePhone} onClose={() => setProfileOpen(false)} />
                : inboxOpen ? <InboxScreen myStatus={myStatus} lang={lang} hidePhone={hidePhone} myStory={myStory} setMyStory={setMyStory} initial={inboxConv} onClose={() => setInboxOpen(false)} desktop={!mobile} />
                : collegeOpen ? <CollegeFlow lang={lang} hs={hs} setHs={setHs} onClose={() => setCollegeOpen(false)} onGoYalla={() => { setCollegeOpen(false); setTab('yalla'); }} />
                : uniOpen ? <UniVerify h={h} lang={lang} onClose={() => setUniOpen(false)} onDone={() => { setHs({ ...hs, uniDone: true }); setUniOpen(false); }} />
                : aiOpen ? <AIChatScreen lang={lang} onBack={() => setAiOpen(false)} onAdd={e => { setEvents(ev => [...ev, e]); pushNotif({ id: Date.now(), ic: e.kind === 'football' ? '⚽' : e.kind === 'study' ? '📚' : '🎓', ar: 'تذكير: ' + e.ar, en: 'Reminder: ' + e.en, bodyAr: 'حطيت الموعد في الكالندر، وهبعتلك تنبيه قبلها بنص ساعة.', bodyEn: 'Added to your calendar. A notification will come 30 minutes before.', time: L2('الآن', 'now'), kind: 'reminder' }); }} />
                : tab === 'feed' ? (mobile ? <FeedScreen me={me} lang={lang} onReels={() => goTab('reels')} onCal={() => goTab('cal')} onSection={() => goTab('section')} zone={zone} setZone={setZone} /> : <div className="dt-feed">
                    <aside className="dt-col">
                        <div className="dt-card">
                            <div className="dt-card-h">{L2('اختصارات', 'Shortcuts')}</div>
                            {quickLinks.map(([k, label]) => <button key={k} type="button" className="dt-link" onClick={() => goTab(k)}><span className="dt-bullet" />{label}</button>)}
                        </div>
                        <div className="dt-card">
                            <div className="dt-card-h">{L2('حالتك', 'Your status')}</div>
                            <button type="button" className="dt-link" onClick={() => setStOpen(true)}><i className="dt-live" style={{ background: STS[stIdx][2] }} />{myStatus}</button>
                            <button type="button" className="dt-link" onClick={() => setSosOpen(true)}>{L2('طلب مساعدة SOS', 'SOS')}</button>
                        </div>
                    </aside>
                    <div className="dt-feed-main"><FeedScreen me={me} lang={lang} onReels={() => goTab('reels')} onCal={() => goTab('cal')} onSection={() => goTab('section')} zone={zone} setZone={setZone} /></div>
                    <aside className="dt-col">
                        <div className="dt-card">
                            <div className="dt-card-h">{L2('المناسبات القادمة', 'Upcoming')}</div>
                            {allEvents.slice(0, 4).map(e => <div key={e.id} className="dt-ev"><b>{L2(e.ar, e.en)}</b><span>{e.time}</span></div>)}
                            <button type="button" className="dt-link" onClick={() => goTab('cal')}>{L2('افتح المناسبات', 'Open calendar')}</button>
                        </div>
                        <div className="dt-card">
                            <div className="dt-card-h">{L2('أصحابك', 'Your friends')}</div>
                            {friends.map((f) => <button key={f.id} type="button" className="dt-friend" onClick={() => { setInboxConv(null); setInboxOpen(true); }}><span className="dt-av">{(f.name || '?').trim()[0]}</span><b>{f.name}</b></button>)}
                            {friends.length === 0 && <div className="dt-note">{L2('مفيش محادثات لسه. أول شات يفتح لما تبدأ تكلم حد.', 'No chats yet. Your first one starts when you message someone.')}</div>}
                        </div>
                    </aside>
                </div>)
                : tab === 'section' ? <SectionGroup lang={lang} onOpenCalendar={() => goTab('cal')} onOpenFaculty={() => goTab('college')} />
                : tab === 'college' ? <CalendarScreen lang={lang} events={allEvents} onAI={() => setAiOpen(true)} notes={notes} setNotes={setNotes} onAddNote={s => setNotes([...notes, s])} initialView="faculty" onOpenSection={() => goTab('section')} />
                : tab === 'cal' ? <CalendarScreen lang={lang} events={allEvents} onAI={() => setAiOpen(true)} notes={notes} setNotes={setNotes} onAddNote={s => setNotes([...notes, s])} onOpenSection={() => goTab('section')} />
                : tab === 'lecture' ? <LectureScreen lang={lang} onBack={() => goTab('feed')} />
                : tab === 'rafeeq' ? <RafeeqScreen lang={lang} onBack={() => goTab('feed')} />
                : tab === 'livemap' ? <LiveMapScreen lang={lang} />
                : tab === 'study' ? <StudyScreen lang={lang} />
                : tab === 'budget' ? <BudgetScreen lang={lang} />
                : tab === 'investor' ? <InvestorScreen lang={lang} />
                : tab === 'home' ? <HomeScreen t={t} h={h} lang={lang} verified={verified} onVerify={() => setVerifyOpen(true)} onTab={goTab} onFree={() => setFreeOpen(true)} onUni={() => setUniOpen(true)} onCollege={() => setCollegeOpen(true)} gov={gov} setGov={setGov} />
                : tab === 'rent' ? <RentScreen h={h} lang={lang} hs={hs} setHs={setHs} zone={zone} setZone={setZone} />
                : tab === 'reels' ? <ReelsScreen lang={lang} gov={gov} desktop={!mobile} />
                : tab === 'food' ? <FoodScreen lang={lang} gov={gov} booked={booked} zone={zone} setZone={setZone} onBook={n => setBooked(booked.includes(n) ? booked : [...booked, n])} />
                : tab === 'book' ? <BookingsScreen lang={lang} booked={booked} />
                : tab === 'map' ? <MapScreen t={t} />
                : tab === 'yalla' ? <YallaScreen t={t} lang={lang} zone={zone} setZone={setZone} />
                : <ChatScreen t={t} lang={lang} />}
        </div>
        {sosOpen && <SOSSheet lang={lang} onClose={() => setSosOpen(false)} />}
        {notifOpen && <NotificationsSheet lang={lang} items={notifs} onClose={() => setNotifOpen(false)} zone={zone} />}
        {moreOpen && <MoreSheet lang={lang} sound={sound} onSound={v => { setSound(v); setSoundEnabled(v); if (v) setTimeout(() => blip('toggle'), 60); }} onClose={() => setMoreOpen(false)} onFree={() => { setMoreOpen(false); setFreeOpen(true); }} onPick={k => { goTab(k); setMoreOpen(false); }} />}
        {authed && !verifyOpen && !uniOpen && !collegeOpen && <nav className="ap-nav">
            {navItems.map(([key, label, d]) => <button key={key} type="button" className={'ap-nav-i' + (tab === key ? ' on' : '')} onClick={() => { setMoreOpen(false); if (key === 'chat') { setProfileOpen(false); setFreeOpen(false); setInboxOpen(true); } else goTab(key); }}>
                <svg width="24" height="24" viewBox="0 0 24 24"><path d={d} fill={tab === key ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round" /></svg>
                <span>{label}</span>
            </button>)}
            <button type="button" className={'ap-nav-i' + (moreOn ? ' on' : '')} onClick={() => setMoreOpen(!moreOpen)}>
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7"><rect x="3.5" y="3.5" width="7" height="7" rx="1.7" /><rect x="13.5" y="3.5" width="7" height="7" rx="1.7" /><rect x="3.5" y="13.5" width="7" height="7" rx="1.7" /><rect x="13.5" y="13.5" width="7" height="7" rx="1.7" /></svg>
                <span>{L2('المزيد', 'More')}</span>
            </button>
            {railFooter ? <div className="ap-nav-extra">{railFooter}</div> : null}
        </nav>}
    </div>;
}

export function App() {
    const [lang, setLang] = useState<Lang>('ar');
    const [tab, setTab] = useState<Tab>('feed');
    const [verified, setVerified] = useState(false);
    const [authed, setAuthed] = useState(!!tok());
    const [me, setMe] = useState<any>(null);
    const [mobile, setMobile] = useState(typeof window !== 'undefined' ? window.innerWidth < 900 : false);
    useEffect(() => { const f = () => setMobile(window.innerWidth < 900); window.addEventListener('resize', f); return () => window.removeEventListener('resize', f); }, []);
    useEffect(() => {
        if (!tok()) return;
        api('/api/me').then((r) => { setMe(r.user); setAuthed(true); }).catch(() => { setTok(''); setAuthed(false); });
    }, []);
    useEffect(() => {
        if (!authed || me) return;
        api('/api/me').then((r) => setMe(r.user)).catch(() => {});
    }, [authed, me]);
    const [hs, setHs] = useState<HState>(initialHState);
    const t = dict[lang];
    return <FileCard dir={dirFor(lang)} lang={lang}>
        <Header title={t.card.title} fact={t.card.fact} intro={t.card.intro} />
        <div className="mg-stage">
            <div className="mg-langbar">
                <span className="mg-langbar-label">{lang === 'ar' ? 'اللغة' : 'Language'}</span>
                <div className="mg-lang" role="group" aria-label={lang === 'ar' ? 'اختيار اللغة' : 'Choose language'}>
                    <button type="button" className={lang === 'ar' ? 'on' : ''} aria-pressed={lang === 'ar'} onClick={() => setLang('ar')}>عربي</button>
                    <button type="button" className={lang === 'en' ? 'on' : ''} aria-pressed={lang === 'en'} onClick={() => setLang('en')}>English</button>
                </div>
            </div>
            <div className="app-phone">
            {mobile && <div className="mb-strip only-lang"><div className="mb-lang"><button type="button" className={lang === 'ar' ? 'on' : ''} onClick={() => setLang('ar')}>عربي</button><button type="button" className={lang === 'en' ? 'on' : ''} onClick={() => setLang('en')}>EN</button></div></div>}
            <Phone authed={authed} setAuthed={setAuthed} me={me} setMe={setMe} mobile={mobile} key={lang} t={t} lang={lang} tab={tab} setTab={setTab} verified={verified} setVerified={setVerified} hs={hs} setHs={setHs} railFooter={!mobile ? <><div className="dt-lang"><button type="button" className={lang === 'ar' ? 'on' : ''} onClick={() => setLang('ar')}>عربي</button><button type="button" className={lang === 'en' ? 'on' : ''} onClick={() => setLang('en')}>EN</button></div><div className="dt-mock">{lang === 'ar' ? 'نسخة التشغيل · حسابات حقيقية' : 'Live instance · real accounts'}</div></> : null} />
            </div>
            <div className="mg-side">
                <div className="mg-side-title">{t.guide.title}</div>
                <ol className="mg-side-list">
                    {t.guide.steps.map((s, i) => <li key={i}>{s.pre}<b>{s.bold}</b>{s.post}</li>)}
                </ol>
                <div className="mg-side-note">{t.guide.note}</div>
            </div>
        </div>
        <Group label={t.pitch.label} heading>
            <Facts items={t.pitch.items} />
        </Group>
        <Closing>{t.closing}</Closing>
    </FileCard>;
}
