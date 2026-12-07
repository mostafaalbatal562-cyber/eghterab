import React, { useEffect, useState } from 'react';
import { api, rel } from './api';
import type { Lang } from './i18n';
import { ZoneBar } from './Features';
import { blip } from './sound';
import { IcFlame, IcPlay, IcLecture, IcSection, IcBall, IcNote, IcBell , Ic } from './icons';

const L = (lang: Lang, ar: string, en: string) => (lang === 'ar' ? ar : en);

/* ===== notifications ===== */
export type Notif = { dist?: number; id: number; ic: string; ar: string; en: string; bodyAr: string; bodyEn: string; time: string; kind?: 'reminder' };

export const SEED_NOTIFS: Notif[] = [
    { id: 1, ic: '', ar: 'صباح الخير يا مصطفى', bodyAr: 'يومك فيه محاضرة فيزياء ٢ الساعة ١٠. متأخرش.', bodyEn: 'Physics 2 lecture today at 10. Do not be late.', time: '٨:٠٠ ص' },
    { id: 2, ic: '', ar: 'جمعة مباركة', bodyAr: 'يوم جميل، خد بريك من المذاكرة واطلع شوف صحابك.', bodyEn: 'A good day. Take a break and see your friends.', time: '٩:١٥ ص' },
    { id: 3, ic: '', ar: 'آية النهاردة', bodyAr: '﴿وَأَن لَّيْسَ لِلْإِنسَانِ إِلَّا مَا سَعَى﴾', bodyEn: '“And that there is nothing for man except what he strives for.”', time: '٩:٣٠ ص' },
    { id: 4, ic: '', ar: 'صلّ على النبي ﷺ', bodyAr: 'اللهم صلّ وسلّم على سيدنا محمد.', bodyEn: 'Peace and blessings upon the Prophet Muhammad.', time: '١٢:٠٠ م' },
    { id: 5, ic: '', ar: 'تذكير: محاضرة فيزياء ٢', bodyAr: 'باقي ٣٠ دقيقة على المحاضرة، القاعة ٧.', bodyEn: '30 minutes to the lecture, hall 7.', time: '٩:٣٠ ص', kind: 'reminder' },
    { id: 7, ic: '', ar: 'كورة في المنطقة ب · محتاج ٣ لاعبين', bodyAr: 'حجز الساعة ٩ بالليل، ٩٠٠ متر منك. اضغط عشان تنضم.', bodyEn: 'Pitch booked at 9 PM, 900 m from you. Tap to join.', time: 'الآن', dist: 0.9 },
    { id: 8, ic: '', ar: 'خروجة يلا بينا في المنطقة أ', bodyAr: 'برّه نطاقك، فمش بنبعتلك زيها.', bodyEn: 'Outside your zone, so you do not get these.', time: 'أمس', dist: 13 },
    { id: 9, ic: '', ar: 'د. هالة منصور نزّلت محاضرة ٤', en: 'Dr. Hala Mansour posted lecture 4', bodyAr: 'الملف في جروب سكشن ٣، والسكشن الإضافي اتضاف في جدولك الأحد ١٢ الظهر.', bodyEn: 'The file is in section 3, and the extra section is now in your timetable Sunday at 12.', time: '٨:١٢ ص' },
    { id: 10, ic: '', ar: 'جدول الكلية اتحدّث', en: 'Faculty timetable updated', bodyAr: 'الأسبوع الرابع نزل من إدارة الكلية، وفيه تغيير في مواعيد سكشن ٣.', bodyEn: 'Week four is published by the faculty, with a change to section 3 times.', time: 'أمس' },
    { id: 6, ic: '', ar: 'تذكير: حجز الكورة', bodyAr: 'الملعب محجوز ٩ بالليل، التذكير قبلها بنص ساعة.', bodyEn: 'Pitch booked at 9 PM, reminder 30 minutes before.', time: '٨:٣٠ م', kind: 'reminder' },
];

export function NotificationsSheet({ lang, items, onClose, zone = 10 }: { lang: Lang; items: Notif[]; onClose: () => void; zone?: number }) {
    const shown = items.filter(n => (n.dist ?? 0.5) <= zone);
    const hidden = items.length - shown.length;
    return <div className="mg-sheet-bg" onClick={onClose}><div className="mg-sheet" onClick={e => e.stopPropagation()}>
        <div className="mg-sheet-t">{L(lang, 'الإشعارات', 'Notifications')}</div>
        <div className="mg-notif-list">
            {shown.map(n => <div key={n.id} className={'mg-notif' + (n.kind === 'reminder' ? ' rem' : '')}>
                <span className="mg-notif-ic"><IcBell size={15} /></span>
                <div><b>{L(lang, n.ar, n.en)}</b><p>{L(lang, n.bodyAr, n.bodyEn)}</p><i>{n.time}</i></div>
            </div>)}
        </div>
        {hidden > 0 && <div className="mg-notif-hidden"><Ic k="pin" /> {L(lang, 'مش بنبعتلك ' + hidden + ' إشعار برّه نطاقك', hidden + ' notification(s) outside your zone are hidden')}</div>}
        <div className="mg-locknote">{L(lang, 'إشعار واحد في اليوم للذكر، وتذكيرات المواعيد، وأي حاجة قريبة منك في نطاقك.', 'One daily reminder, event reminders, and anything nearby inside your zone.')}</div>
    </div></div>;
}

export function NotifBanner({ lang, n, onClose }: { lang: Lang; n: Notif; onClose: () => void }) {
    return <div className="mg-banner" role="status">
        <span className="mg-banner-app">{L(lang, 'اغتراب', 'Eghterab')}</span>
        <div className="mg-banner-row">
            <span className="mg-banner-ic">{n.ic}</span>
            <div><b>{L(lang, n.ar, n.en)}</b><p>{L(lang, n.bodyAr, n.bodyEn)}</p></div>
        </div>
        <button type="button" className="mg-banner-x" onClick={onClose} aria-label="close"><Ic k="close" /></button>
    </div>;
}

/* ===== feed ===== */
type Post = {
    id: number; tone: number; by: [string, string]; uni: [string, string]; time: [string, string]; text: [string, string];
    media?: { kind: 'photo' | 'video'; tone: number; cap: [string, string]; dur?: string };
    likes: number; comments: number; shares: number; trust?: number; dist?: number; zone?: [string, string];
};

const POSTS: Post[] = [
    {
        id: 1, tone: 1, by: ['يوسف سامي', 'Youssef Sami'], uni: ['جامعة القاهرة، هندسة', 'Cairo University, Engineering'], time: ['قبل ١٢ دقيقة', '12m'],
        text: ['أول يوم محاضرات فعلي. القاعة ٧ الساعة ١٠. مين زميلي في السكشن؟', 'First real lecture day. Hall 7 at 10. Anyone in my section?'],
        media: { kind: 'photo', tone: 4, cap: ['مبنى الهندسة، الصبح', 'Engineering building, morning'] },
        likes: 124, comments: 18, shares: 3, trust: 96,
    },
    {
        id: 2, tone: 2, by: ['مريم خالد', 'Mariam Khaled'], uni: ['جامعة القاهرة، تجارة', 'Cairo University, Commerce'], time: ['قبل ٤٠ دقيقة', '40m'],
        text: ['لقيت سكن في المعادي بـ ١٨٠٠ جنيه، والمالك اتوثّق بالبطاقة والموقع.', 'Found a Maadi room for 1,800 EGP. The owner is ID-verified.'],
        media: { kind: 'video', tone: 2, cap: ['جولة في الشقة', 'Room tour'], dur: '0:45' },
        likes: 312, comments: 44, shares: 21, trust: 88,
    },
    {
        id: 3, tone: 3, by: ['أحمد شعبان', 'Ahmed Shaaban'], uni: ['جامعة القاهرة، هندسة', 'Cairo University, Engineering'], time: ['قبل ٥ دقايق', '5m'],
        text: ['حجزت ملعب في المنطقة ب الساعة ٩ بالليل. محتاج ٣ لاعبين من نفس المنطقة.', 'Booked a pitch in Zone B for 9 PM. Need 3 players from the same zone.'],
        media: { kind: 'photo', tone: 3, cap: ['ملعب الحي', 'Neighbourhood pitch'] },
        likes: 18, comments: 7, shares: 2, trust: 94, dist: 0.9, zone: ['المنطقة ب · ٩٠٠ متر منك', 'Zone B · 900 m from you'],
    },
    {
        id: 4, tone: 4, by: ['جروب كلية الهندسة', 'Engineering college group'], uni: ['٤٨ عضو · جامعة القاهرة', '48 members · Cairo University'], time: ['قبل ساعة', '1h'],
        text: ['المحاضرة بكرة أونلاين على التطبيق، والملفات اترفعت في جروب الكلية.', 'Tomorrow is online in the app, and the PDFs are up in the college group.'],
        likes: 96, comments: 12, shares: 8,
    },
    {
        id: 5, tone: 2, by: ['سارة منصور', 'Sara Mansour'], uni: ['جامعة عين شمس، تجارة', 'Ain Shams University, Commerce'], time: ['قبل ساعتين', '2h'],
        text: ['خروجة يلا بينا في المنطقة أ يوم الخميس، في حد من هناك؟', 'Yalla Bina outing in Zone A on Thursday. Anyone over there?'],
        likes: 9, comments: 3, shares: 1, trust: 71, dist: 13, zone: ['المنطقة أ · ١٣ كم', 'Zone A · 13 km'],
    },
    {
        id: 6, tone: 1, by: ['عمر طارق', 'Omar Tarek'], uni: ['جامعة عين شمس، حاسبات', 'Ain Shams University, CS'], time: ['قبل ٣ ساعات', '3h'],
        text: ['ذاكرت ٤ ساعات في غرفة المذاكرة مع ٢ من الشلة. التجربة مختلفة لما حد معاك.', 'Four hours in the study room with two friends. Very different from studying alone.'],
        likes: 87, comments: 26, shares: 5, trust: 79,
    },
];

const STORY_FRIENDS: { tone: number; ar: string; en: string; days: number }[] = [
    { tone: 1, ar: 'يوسف', en: 'Youssef', days: 104 },
    { tone: 2, ar: 'مريم', en: 'Mariam', days: 12 },
    { tone: 3, ar: 'عمر', en: 'Omar', days: 0 },
    { tone: 4, ar: 'د. أحمد', en: 'Dr. Ahmed', days: 0 },
];

const IcHeart = ({ on }: { on?: boolean }) => <svg viewBox="0 0 24 24" width="23" height="23" fill={on ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round"><path d="M12 20.5S4.5 16 4.5 10.6A4.1 4.1 0 0 1 12 8a4.1 4.1 0 0 1 7.5 2.6C19.5 16 12 20.5 12 20.5z" /></svg>;
const IcChat = () => <svg viewBox="0 0 24 24" width="23" height="23" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round"><path d="M20.5 12a8.5 8.5 0 1 1-4-7.2" /><path d="M3.6 19.2l1.5-3.6" /></svg>;
const IcShare = () => <svg viewBox="0 0 24 24" width="23" height="23" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round"><path d="M21.5 3.2L2.8 10.4l6.6 2.6 2.6 6.6z" /><path d="M9.4 13l5.4-5.4" /></svg>;
const IcSave = () => <svg viewBox="0 0 24 24" width="21" height="21" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round"><path d="M6.5 3.5h11v17l-5.5-4-5.5 4z" /></svg>;
const IcCal2 = () => <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round"><rect x="3.5" y="5.5" width="17" height="15" rx="3" /><path d="M8 3v4M16 3v4M3.5 10.5h17" /></svg>;
const IcPlay2 = () => <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round"><rect x="3.5" y="3.5" width="17" height="17" rx="4.5" /><path d="M10.5 8.8l5 3.2-5 3.2z" fill="currentColor" stroke="none" /></svg>;
const IcGrid2 = () => <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.6"><rect x="3.5" y="3.5" width="7" height="7" rx="1.5" /><rect x="13.5" y="3.5" width="7" height="7" rx="1.5" /><rect x="3.5" y="13.5" width="7" height="7" rx="1.5" /><rect x="13.5" y="13.5" width="7" height="7" rx="1.5" /></svg>;

/* painted "photo" scenes: no stock images, drawn in SVG so the demo has no external assets */
function Scene({ tone }: { tone: number }) {
    const k = 'sc' + tone;
    const grain = `url(#${k}grain)`;
    return <svg className="ig-scene" viewBox="0 0 320 400" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
        <defs>
            <linearGradient id={k + 'sky'} x1="0" y1="0" x2="0.2" y2="1">
                <stop offset="0" stopColor={tone === 4 ? '#8FA3B8' : tone === 2 ? '#4A3B52' : tone === 3 ? '#2A3444' : '#2E3A4C'} />
                <stop offset="0.62" stopColor={tone === 4 ? '#C9B79A' : tone === 2 ? '#7A5E3E' : tone === 3 ? '#1A2130' : '#42536B'} />
                <stop offset="1" stopColor={tone === 2 ? '#20161A' : tone === 4 ? '#1C2430' : '#0E1319'} />
            </linearGradient>
            <radialGradient id={k + 'glow'} cx="0.72" cy="0.28" r="0.55">
                <stop offset="0" stopColor={tone === 3 ? '#D8C7A8' : '#F3E4C6'} stopOpacity={tone === 2 ? '0.18' : '0.55'} />
                <stop offset="1" stopColor="#F3E4C6" stopOpacity="0" />
            </radialGradient>
            <filter id={k + 'grain'}><feTurbulence type="fractalNoise" baseFrequency="0.85" numOctaves="3" /><feColorMatrix type="saturate" values="0" /></filter>
            <filter id={k + 'soft'}><feGaussianBlur stdDeviation="7" /></filter>
            <filter id={k + 'soft2'}><feGaussianBlur stdDeviation="2.4" /></filter>
        </defs>
        <rect width="320" height="400" fill={`url(#${k}sky)`} />
        <rect width="320" height="400" fill={`url(#${k}glow)`} />

        {tone === 1 && <>
            <circle cx="238" cy="104" r="21" fill="#F6EEDC" opacity="0.72" filter={`url(#${k}soft2)`} />
            <rect x="0" y="250" width="320" height="150" fill="#0C1016" opacity="0.9" />
            <g opacity="0.96">
                <path d="M14 250V150h58v100z" fill="#232D28" /><path d="M84 250V186h44v64z" fill="#1D2723" />
                <path d="M140 250V128h52v122z" fill="#26312B" /><path d="M204 250V172h48v78z" fill="#1F2925" /><path d="M264 250V200h44v50z" fill="#232D28" />
            </g>
            <g fill="#EFDFB4" opacity="0.62">
                <rect x="26" y="164" width="7" height="9" /><rect x="41" y="164" width="7" height="9" /><rect x="26" y="184" width="7" height="9" /><rect x="56" y="184" width="7" height="9" />
                <rect x="152" y="146" width="8" height="10" /><rect x="170" y="146" width="8" height="10" /><rect x="152" y="170" width="8" height="10" /><rect x="170" y="170" width="8" height="10" /><rect x="152" y="194" width="8" height="10" />
                <rect x="216" y="188" width="7" height="9" /><rect x="232" y="188" width="7" height="9" /><rect x="216" y="208" width="7" height="9" />
            </g>
            <path d="M0 250h320" stroke="#0C1210" strokeWidth="2.5" />
            <rect x="0" y="330" width="320" height="70" fill="#0E1512" filter={`url(#${k}soft)`} opacity="0.85" />
            <path d="M118 400c6-38 10-58 18-58s12 20 18 58" fill="#0A100E" filter={`url(#${k}soft2)`} />
        </>}

        {tone === 2 && <>
            <rect width="320" height="400" fill="#241D16" />
            <rect x="24" y="52" width="150" height="128" rx="4" fill="#3C4A45" />
            <path d="M99 52v128M24 116h150" stroke="#241D16" strokeWidth="7" />
            <path d="M24 52h150v128H24z" fill="none" stroke="#191410" strokeWidth="3" />
            <rect x="24" y="180" width="150" height="7" fill="#171310" />
            <circle cx="176" cy="96" r="46" fill="#8C7A5A" opacity="0.16" filter={`url(#${k}soft)`} />
            <rect x="196" y="188" width="110" height="150" rx="8" fill="#2C251D" />
            <rect x="196" y="174" width="110" height="20" rx="7" fill="#332B21" />
            <circle cx="250" cy="246" r="25" fill="#3E3428" /><circle cx="250" cy="246" r="25" fill="none" stroke="#4E4234" strokeWidth="2" />
            <rect x="0" y="330" width="320" height="70" fill="#1E1913" />
            <rect x="0" y="330" width="320" height="3" fill="#3A3128" />
            <rect x="28" y="296" width="118" height="34" rx="7" fill="#2A231B" />
            <circle cx="52" cy="238" r="14" fill="#4A3E2C" opacity="0.6" filter={`url(#${k}soft2)`} />
        </>}

        {tone === 3 && <>
            <rect width="320" height="400" fill="#121A16" />
            <rect x="18" y="78" width="284" height="250" rx="8" fill="#1A2620" />
            <g stroke="#6E8F7B" strokeWidth="2.2" fill="none" opacity="0.55"><rect x="38" y="98" width="244" height="210" /><path d="M38 203h244" /><circle cx="160" cy="203" r="31" /></g>
            <circle cx="160" cy="203" r="4" fill="#D8C7A8" />
            <ellipse cx="86" cy="72" rx="34" ry="14" fill="#DDEBDD" opacity="0.22" filter={`url(#${k}soft)`} />
            <ellipse cx="234" cy="72" rx="34" ry="14" fill="#DDEBDD" opacity="0.22" filter={`url(#${k}soft)`} />
            <g fill="#0B110F"><rect x="0" y="328" width="320" height="72" /><rect x="0" y="0" width="320" height="46" /></g>
            <g fill="#E8E3D6" opacity="0.72"><circle cx="148" cy="362" r="6" /><circle cx="196" cy="370" r="5" /><circle cx="112" cy="372" r="4" /><circle cx="238" cy="358" r="5" /></g>
            <rect x="0" y="0" width="320" height="400" fill="#0A100E" opacity="0.18" />
        </>}

        {tone === 4 && <>
            <rect width="320" height="400" fill="#8C9E93" />
            <circle cx="228" cy="92" r="40" fill="#FBF5E4" opacity="0.5" filter={`url(#${k}soft)`} />
            <rect x="0" y="250" width="320" height="150" fill="#2A3530" />
            <g opacity="0.95">
                <path d="M28 250V150h84v100z" fill="#33403A" /><path d="M130 250V196h70v54z" fill="#2E3A34" /><path d="M216 250V170h66v80z" fill="#374540" />
            </g>
            <g fill="#CFDCCE" opacity="0.5">
                <rect x="42" y="164" width="11" height="14" /><rect x="63" y="164" width="11" height="14" /><rect x="84" y="164" width="11" height="14" />
                <rect x="42" y="192" width="11" height="14" /><rect x="63" y="192" width="11" height="14" />
                <rect x="146" y="210" width="12" height="15" /><rect x="168" y="210" width="12" height="15" />
                <rect x="230" y="186" width="10" height="13" /><rect x="248" y="186" width="10" height="13" /><rect x="266" y="186" width="10" height="13" />
            </g>
            <path d="M0 250h320" stroke="#1D2621" strokeWidth="2" />
            <path d="M60 400c-8-44-4-72 12-72s20 28 12 72" fill="#1E2723" opacity="0.9" filter={`url(#${k}soft2)`} />
            <rect x="0" y="330" width="320" height="70" fill="#232C28" opacity="0.9" filter={`url(#${k}soft)`} />
        </>}

        <rect width="320" height="400" filter={grain} opacity="0.09" />
    </svg>;
}

const toPost = (r: any): Post => {
    const where = [r.uni, r.college].filter(Boolean).join(' · ');
    return {
        id: r.id, tone: (Number(r.id) % 4) + 1, by: [r.name || '', r.name || ''], uni: [where, where],
        time: [rel(r.created_at, 'ar'), rel(r.created_at, 'en')], text: [r.body || '', r.body || ''],
        likes: Number(r.likes) || 0, comments: Number(r.replies) || 0, shares: 0,
        trust: r.verified ? 96 : undefined,
    };
};

export function FeedScreen({ lang, onReels, onCal, onSection, zone, setZone, me }: { lang: Lang; onReels: () => void; onCal: () => void; onSection?: () => void; zone: number; setZone: (n: number) => void; me?: any }) {
    const [posts, setPosts] = useState<Post[]>([]);
    const [loaded, setLoaded] = useState(false);
    const [people, setPeople] = useState<any[]>([]);
    const load = () => api('/api/feed').then((r) => {
        const rows: any[] = r.posts || [];
        setPosts(rows.map(toPost));
        const Lk: Record<number, boolean> = {}, Sv: Record<number, boolean> = {};
        rows.forEach((p) => { if (p.liked) Lk[p.id] = true; if (p.saved) Sv[p.id] = true; });
        setLiked(Lk); setSaved(Sv); setLoaded(true);
    }).catch(() => setLoaded(true));
    useEffect(() => { load(); api('/api/chats').then((r) => setPeople(r.chats || [])).catch(() => setPeople([])); }, []);
    const feedPosts: Post[] = posts;
    const [draft, setDraft] = useState('');
    const [liked, setLiked] = useState<Record<number, boolean>>({});
    const [saved, setSaved] = useState<Record<number, boolean>>({});
    const publish = async () => {
        const text = draft.trim();
        if (!text) return;
        setDraft('');
        try { await api('/api/posts', { method: 'POST', body: { body: text } }); blip('done'); load(); }
        catch { setDraft(text); }
    };
    const nm = (p: Post) => L(lang, p.by[0], p.by[1]);
    return <div className="ig">
        <div className="ig-stories">
            <button type="button" className="ig-story mine">
                <span className="ig-ring"><span className="ig-face" data-tone="2">{((me && (me.display_name || me.name)) || 'غ').trim()[0]}</span><i className="ig-plus">+</i></span>
                <b>{L(lang, 'ستوريك', 'Your story')}</b>
            </button>

            {people.map((f) => <button key={f.id} type="button" className="ig-story">
                <span className="ig-ring"><span className="ig-face" data-tone={3}>{(f.name || '?').trim()[0]}</span></span>
                <b>{(f.name || '').trim().split(/\s+/)[0]}</b>
            </button>)}
        </div>

        <div className="ig-compose">
            <span className="ig-face sm" data-tone="2">{((me && (me.display_name || me.name)) || 'غ').trim()[0]}</span>
            <input className="ig-input" value={draft} onChange={e => setDraft(e.target.value)} onKeyDown={e => { if (e.key === 'Enter') publish(); }} placeholder={me && (me.display_name || me.name) ? L(lang, 'إيه اللي في دماغك يا ' + String(me.display_name || me.name).trim().split(/\s+/)[0] + '؟', 'What is on your mind, ' + String(me.display_name || me.name).trim().split(/\s+/)[0] + '?') : L(lang, 'إيه اللي في دماغك؟', 'What is on your mind?')} />
            <button type="button" className="ig-publish" onClick={publish}>{L(lang, 'نشر', 'Post')}</button>
        </div>
        <div className="ig-compose-bar">
            <button type="button"><IcGrid2 />{L(lang, 'صورة', 'Photo')}</button>
            <button type="button"><IcPlay2 />{L(lang, 'فيديو', 'Video')}</button>
            <button type="button"><IcChat />{L(lang, 'حالة', 'Status')}</button>
        </div>

        <ZoneBar zone={zone} setZone={setZone} lang={lang} />

        <button type="button" className="ig-reelrow" onClick={onReels}>
            <span className="ig-reelrow-l">{L(lang, 'ريلز', 'Reels')}</span>
            <span className="ig-reelrow-thumbs">
                {[1, 2, 3].map(i => <span key={i} data-tone={i} className="ig-thumb"><i><IcPlay size={12} /></i></span>)}
            </span>
            <span className="ig-reelrow-r">{L(lang, 'شوف', 'Watch')}</span>
        </button>

        {loaded && feedPosts.length === 0 && <div className="ig-empty">{L(lang, 'مفيش بوستات لسه. أول بوست في النسخة يبقى بتاعك.', 'No posts yet. The first post on this instance can be yours.')}</div>}
        {feedPosts.filter(p => (p.dist ?? 0.5) <= zone).map(p => {
            const isLiked = liked[p.id];
            const name = nm(p);
            return <article key={p.id} className="ig-post">
                <header className="ig-ph">
                    <span className="ig-face sm" data-tone={p.tone}>{name.trim()[0]}</span>
                    <div className="ig-pn">
                        <b>{name}{p.trust ? <span className="ig-verified" aria-label={L(lang, 'موثّق', 'Verified')}><Ic k="dot" /></span> : null}</b>
                        <i>{L(lang, p.uni[0], p.uni[1])} · {L(lang, p.time[0], p.time[1])}</i>
                    </div>
                    <button type="button" className="ig-more" aria-label="more">···</button>
                </header>
                {p.media && <div className="ig-media" data-tone={p.media.tone}>
                    <Scene tone={p.media.tone} />
                    {p.media.kind === 'video' && <span className="ig-dur">{p.media.dur || '0:30'}</span>}
                    <span className="ig-cap-chip">{L(lang, p.media.cap[0], p.media.cap[1])}</span>
                </div>}
                <div className="ig-actions">
                    <button type="button" className={'ig-act' + (isLiked ? ' on' : '')} aria-label="like" onClick={() => { const on = !isLiked; setLiked({ ...liked, [p.id]: on }); blip('saved'); api('/api/posts/' + p.id + '/like', { method: 'POST', body: { on } }).then((r) => setPosts((ps) => ps.map((q) => q.id === p.id ? { ...q, likes: Number(r.likes) } : q))).catch(() => setLiked({ ...liked, [p.id]: isLiked })); }}><IcHeart on={isLiked} /></button>
                    <button type="button" className="ig-act" aria-label="comment"><IcChat /></button>
                    <button type="button" className="ig-act" aria-label="share"><IcShare /></button>
                    <button type="button" className={'ig-act ig-save' + (saved[p.id] ? ' on' : '')} aria-label="save" onClick={() => { const on = !saved[p.id]; setSaved({ ...saved, [p.id]: on }); api('/api/posts/' + p.id + '/save', { method: 'POST', body: { on } }).catch(() => setSaved({ ...saved, [p.id]: !on })); }}><IcSave /></button>
                </div>
                <div className="ig-likes">{fmtNum2(p.likes)} {L(lang, 'إعجاب', 'likes')}</div>
                <p className="ig-cap"><b>{name}</b> {L(lang, p.text[0], p.text[1])}</p>
                <button type="button" className="ig-cmts">{L(lang, 'شوف كل الـ', 'View all ')}{fmtNum2(p.comments)} {L(lang, 'تعليق', 'comments')}</button>
                {p.zone && <div className="ig-zone"><span className="ig-dot" />{L(lang, p.zone[0], p.zone[1])}</div>}
            </article>;
        })}
    </div>;
}

const fmtNum2 = (n: number) => (n >= 1000 ? (n / 1000).toFixed(1).replace('.0', '') + 'k' : String(n));

/* ===== calendar + AI ===== */
export type CalEvent = { id: number; ar: string; en: string; day: number; time: string; kind: 'lecture' | 'football' | 'study'; reminder?: [string, string] };
const DAYS: [string, string][] = [['السبت', 'Sat'], ['الأحد', 'Sun'], ['الاثنين', 'Mon'], ['الثلاثاء', 'Tue'], ['الأربعاء', 'Wed'], ['الخميس', 'Thu'], ['الجمعة', 'Fri']];
const KIND_IC: Record<CalEvent['kind'], string> = { lecture: '', football: '', study: '' };

export const SEED_EVENTS: CalEvent[] = [
    { id: 1, ar: 'محاضرة فيزياء ٢', en: 'Physics 2 lecture', day: 1, time: '١٠:٠٠ ص', kind: 'lecture', reminder: ['تذكير قبلها ٣٠ دقيقة', 'Reminder 30 min before'] },
    { id: 2, ar: 'حجز كورة مع الشلة', en: 'Football with the crew', day: 6, time: '٩:٠٠ م', kind: 'football', reminder: ['تذكير قبلها ٣٠ دقيقة', 'Reminder 30 min before'] },
    { id: 3, ar: 'مراجعة رياضة', en: 'Maths revision', day: 3, time: '٧:٠٠ م', kind: 'study' },
];

function CalendarScreenLegacy({ lang, events, onAI, notes, setNotes, onAddNote }: { lang: Lang; events: CalEvent[]; onAI: () => void; notes: string[]; setNotes: (n: string[]) => void; onAddNote: (s: string) => void }) {
    const [day, setDay] = useState(1);
    const [draft, setDraft] = useState('');
    const dayEvents = events.filter(e => e.day === day);
    return <div className="mg-screen ct-screen">
        <div className="mg-feed-head">
            <div><div className="mg-hello">{L(lang, 'الكالندر', 'Calendar')}</div><div className="mg-sub">{L(lang, 'مواعيدك وملاحظاتك', 'Your events and notes')}</div></div>
            <button type="button" className="mg-feed-cal ai" onClick={onAI}>{L(lang, 'المساعد', 'Assistant')}</button>
        </div>
        <div className="mg-cal-week">
            {DAYS.map((d, i) => <button key={d[1]} type="button" className={'mg-cal-day' + (i === day ? ' on' : '')} onClick={() => setDay(i)}>
                <i>{L(lang, d[0].slice(0, 3), d[1])}</i><b>{i + 1}</b>
                {events.some(e => e.day === i) && <em />}
            </button>)}
        </div>
        <div className="mg-sec">{L(lang, 'مواعيد ', 'Events · ') + L(lang, DAYS[day][0], DAYS[day][1])}</div>
        {dayEvents.length === 0 && <div className="mg-locknote">{L(lang, 'مفيش مواعيد اليوم ده. اكتب للمساعد: «عندي محاضرة الأحد ١٠».', 'Nothing on this day. Tell the assistant: “I have a lecture Sunday at 10”.')}</div>}
        {dayEvents.map(e => <div key={e.id} className="mg-cal-ev">
            <span className="mg-cal-ev-ic">{KIND_IC[e.kind]}</span>
            <div><b>{L(lang, e.ar, e.en)}</b><i>{e.time}</i>
                {e.reminder && <span className="mg-cal-rem"><Ic k="clock" /> {L(lang, e.reminder[0], e.reminder[1])}</span>}</div>
        </div>)}
        <div className="mg-sec">{L(lang, 'ملاحظات', 'Notes')}</div>
        {notes.map((n, i) => <div key={i} className="mg-cal-note"><Ic k="note" /> {n}</div>)}
        <div className="mg-conv-in">
            <input className="mg-input" value={draft} onChange={e => setDraft(e.target.value)} placeholder={L(lang, 'اكتب ملاحظة', 'Write a note')} onKeyDown={e => { if (e.key === 'Enter' && draft.trim()) { onAddNote(draft.trim()); setDraft(''); } }} />
            <button type="button" className="mg-mini" onClick={() => { if (!draft.trim()) return; onAddNote(draft.trim()); setDraft(''); }}>{L(lang, 'ضيف', 'Add')}</button>
        </div>
        <div className="mg-locknote">{L(lang, 'تقدر تضيف مواعيدك بالكلام مع المساعد، وهو بيحطها هنا ويبعتلك تذكير.', 'Add events by talking to the assistant; it puts them here and reminds you.')}</div>
    </div>;
}

type AIMsg = { me: boolean; text: string };

export function AIChatScreen({ lang, onAdd, onBack }: { lang: Lang; onAdd: (e: CalEvent) => void; onBack: () => void }) {
    const [msgs, setMsgs] = useState<AIMsg[]>([{ me: false, text: L(lang, 'أهلاً مصطفى  قولي مواعيدك وأنا أحطها في الكالندر وأفكّرك قبلها. جرّب: «عندي محاضرة الأحد ١٠» أو «حجزت كورة الجمعة ٩ بالليل».', 'Hi Mostafa  Tell me your plans and I will put them in the calendar and remind you. Try: “I have a lecture Sunday at 10” or “I booked football Friday 9 PM”.') }]);
    const [draft, setDraft] = useState('');
    const send = (text: string) => {
        const s = text.trim();
        if (!s) return;
        const next: AIMsg[] = [...msgs, { me: true, text: s }];
        const isLecture = /محاضر|lecture|محاضره/i.test(s);
        const isFootball = /كور|football|ملعب|pitch/i.test(s);
        const isStudy = /مذاكر|مراجع|study|revision/i.test(s);
        if (isLecture || isFootball || isStudy) {
            const kind: CalEvent['kind'] = isFootball ? 'football' : isStudy ? 'study' : 'lecture';
            const day = /الأحد|sunday/i.test(s) ? 1 : /الجمعة|friday/i.test(s) ? 6 : /السبت|saturday/i.test(s) ? 0 : /الاثنين|monday/i.test(s) ? 2 : /الثلاثاء|tuesday/i.test(s) ? 3 : /الأربعاء|wednesday/i.test(s) ? 4 : /الخميس|thursday/i.test(s) ? 5 : 1;
            const time = /٩|9/.test(s) ? L(lang, '٩:٠٠ م', '9:00 PM') : /٧|7/.test(s) ? L(lang, '٧:٠٠ م', '7:00 PM') : L(lang, '١٠:٠٠ ص', '10:00 AM');
            const title = kind === 'football' ? [L(lang, 'حجز كورة', 'Football booking'), 'Football booking'] : kind === 'study' ? [L(lang, 'مراجعة', 'Revision'), 'Revision'] : [L(lang, 'محاضرة', 'Lecture'), 'Lecture'];
            const ev: CalEvent = { id: Date.now(), ar: title[0] + ' · ' + L(lang, DAYS[day][0], DAYS[day][1]), en: title[1] + ' · ' + DAYS[day][1], day, time, kind, reminder: [L(lang, 'تذكير قبلها ٣٠ دقيقة', 'Reminder 30 min before'), 'Reminder 30 min before'] };
            onAdd(ev);
            next.push({ me: false, text: L(lang, `تمام  ضفت «${ev.ar}» ${ev.time} في الكالندر، وهبعتلك إشعار قبلها بنص ساعة.`, `Done  Added “${ev.en}” at ${ev.time} to the calendar, with a notification 30 minutes before.`) });
        } else {
            next.push({ me: false, text: L(lang, 'مش متأكد فهمت. جرّب: «عندي محاضرة الأحد ١٠ الصبح» أو «حجزت كورة الجمعة ٩ بالليل ذكّرني قبلها ٣٠ دقيقة».', 'Not sure I got that. Try: “I have a lecture Sunday at 10” or “I booked football Friday 9 PM, remind me 30 minutes before”.') });
        }
        setMsgs(next);
        setDraft('');
    };
    const CHIPS = [L(lang, 'عندي محاضرة الأحد ١٠ الصبح', 'I have a lecture Sunday at 10'), L(lang, 'حجزت كورة الجمعة ٩ بالليل ذكّرني قبلها ٣٠ دقيقة', 'I booked football Friday 9 PM, remind me 30 min before'), L(lang, 'فاكرني أراجع الرياضة الثلاثاء ٧', 'Remind me to revise maths Tuesday 7')];
    return <div className="mg-screen mg-chat">
        <div className="mg-chat-head">
            <button type="button" className="mg-auth-back" onClick={onBack}>→</button>
            <div className="mg-chat-av ai">AI</div>
            <div><div className="mg-chat-name">{L(lang, 'مساعد اغتراب', 'Eghterab assistant')}</div><div className="mg-chat-sub">{L(lang, 'بيحط مواعيدك ويفكّرك', 'Adds your events and reminds you')}</div></div>
        </div>
        <div className="mg-chat-body">
            <div className="mg-chat-day">{L(lang, 'النهاردة', 'Today')}</div>
            {msgs.map((m, i) => <div key={i} className={'mg-msg ' + (m.me ? 'me' : 'them')}>{!m.me && <span className="mg-msg-av ai"><Ic k="bot" /></span>}<div className="mg-bubble">{m.text}</div></div>)}
            <div className="mg-chipwrap">{CHIPS.map(c => <button key={c} type="button" className="mg-chip sm" onClick={() => send(c)}>{c}</button>)}</div>
        </div>
        <div className="mg-chat-input">
            <input value={draft} onChange={e => setDraft(e.target.value)} onKeyDown={e => { if (e.key === 'Enter') send(draft); }} placeholder={L(lang, 'اكتب موعدك', 'Type your plan')} />
            <button type="button" className="mg-send" onClick={() => send(draft)}><svg width="16" height="16" viewBox="0 0 20 20"><path d="M2 10l16-7-5 7 5 7z" fill="#fff" /></svg></button>
        </div>
    </div>;
}

/* ===== live lecture ===== */
export function LectureScreen({ lang, onBack }: { lang: Lang; onBack: () => void }) {
    const [mic, setMic] = useState(false);
    const [cam, setCam] = useState(true);
    const [hand, setHand] = useState(false);
    const [msgs, setMsgs] = useState<string[]>([L(lang, 'د. أحمد: المحاضرة هتبدأ بعد دقيقة.', 'Dr. Ahmed: we start in a minute.'), L(lang, 'مريم: الصوت واضح ', 'Mariam: audio is clear ')]);
    const [draft, setDraft] = useState('');
    const [files, setFiles] = useState<[string, string][]>([['فيزياء ٢ · محاضرة ٥.pdf', '2.4 MB'], ['سكشن ٣ · مسائل.pdf', '860 KB']]);
    const tiles: [string, string, string][] = [['د. أحمد سمير', 'Dr. Ahmed Samir', '#C6BFAE'], ['مريم', 'Mariam', '#E3C57B'], ['يوسف', 'Youssef', '#7FC8A0'], ['عمر', 'Omar', '#9BD4B0']];
    return <div className="mg-screen mg-lect">
        <div className="mg-lect-top">
            <button type="button" className="mg-auth-back" onClick={onBack}>→</button>
            <div><b>{L(lang, 'فيزياء ٢ · محاضرة أونلاين', 'Physics 2 · online lecture')}</b><i>{L(lang, 'د. أحمد سمير · ٤٨ طالب', 'Dr. Ahmed Samir · 48 students')}</i></div>
            <span className="mg-live"><Ic k="dot" /> {L(lang, 'مباشر', 'LIVE')}</span>
        </div>
        <div className="mg-tiles">
            {tiles.map((t, i) => <div key={t[1]} className={'mg-vtile' + (i === 0 ? ' host' : '')} style={{ ['--c' as string]: t[2] }}>
                <span>{t[0][0]}</span>
                <em>{L(lang, t[0], t[1])}{i === 0 ? ' · ' + L(lang, 'المحاضر', 'host') : ''}</em>
                <i>{i === 0 ? '' : ''}</i>
            </div>)}
        </div>
        <div className="mg-lect-ctl">
            <button type="button" className={mic ? 'on' : ''} onClick={() => setMic(!mic)}>{mic ? '' : ''}<i>{L(lang, 'الصوت', 'Mic')}</i></button>
            <button type="button" className={cam ? 'on' : ''} onClick={() => setCam(!cam)}>{cam ? '' : ''}<i>{L(lang, 'الكاميرا', 'Camera')}</i></button>
            <button type="button" className={hand ? 'on hand' : ''} onClick={() => setHand(!hand)}><Ic k="wave" /><i>{L(lang, 'ارفع إيدك', 'Raise hand')}</i></button>
        </div>
        {hand && <div className="mg-toast"><Ic k="wave" /> {L(lang, 'رفعت إيدك، الدكتور هيسمحلك تتكلم.', 'Hand raised, the doctor will let you speak.')}</div>}
        <div className="mg-lect-chat">
            <div className="mg-sec">{L(lang, 'الشات', 'Chat')}</div>
            {msgs.map((m, i) => <div key={i} className="mg-lect-msg">{m}</div>)}
            <div className="mg-conv-in">
                <input className="mg-input" value={draft} onChange={e => setDraft(e.target.value)} placeholder={L(lang, 'اكتب سؤالك', 'Ask a question')} onKeyDown={e => { if (e.key === 'Enter' && draft.trim()) { setMsgs([...msgs, L(lang, 'انت: ', 'You: ') + draft.trim()]); setDraft(''); } }} />
                <button type="button" className="mg-mini" onClick={() => { if (!draft.trim()) return; setMsgs([...msgs, L(lang, 'انت: ', 'You: ') + draft.trim()]); setDraft(''); }}>{L(lang, 'ابعت', 'Send')}</button>
            </div>
        </div>
        <div className="mg-sec">{L(lang, 'ملفات جروب الكلية', 'College group files')}</div>
        {files.map((f, i) => <div key={i} className="mg-file"><span><Ic k="doc" /></span><div><b>{f[0]}</b><i>{f[1]} · PDF</i></div><button type="button" className="mg-mini">{L(lang, 'افتح', 'Open')}</button></div>)}
        <button type="button" className="mg-up" onClick={() => setFiles([...files, [L(lang, 'ملف جديد.pdf', 'New file.pdf'), '1.1 MB']])}><span><Ic k="up" /></span>{L(lang, 'ارفع PDF أو ملف للجروب', 'Upload a PDF or file to the group')}</button>
    </div>;
}


/* ===== calendar: my timetable + the faculty's official timetable ===== */
import { MY_SECTION_EVENTS, FACULTY_TIMETABLE, SECTION } from './Campus';

const KindIcon = ({ k, size = 13 }: { k: string; size?: number }) =>
    k === 'section' || k === 'lab' ? <IcSection size={size} /> : k === 'football' ? <IcBall size={size} /> : k === 'study' ? <IcNote size={size} /> : <IcLecture size={size} />;
const CIC: Record<string, string> = { lecture: 'lecture', section: 'section', lab: 'lab', football: 'football', study: 'study' };

export function CalendarScreen({ lang, events, onAI, notes, setNotes, onAddNote, initialView = 'mine', onOpenSection }: {
    lang: Lang; events: CalEvent[]; onAI: () => void; notes: string[]; setNotes: (n: string[]) => void; onAddNote: (s: string) => void;
    initialView?: 'mine' | 'faculty'; onOpenSection?: () => void;
}) {
    const [view, setView] = useState<'mine' | 'faculty'>(initialView);
    const [day, setDay] = useState(initialView === 'faculty' ? 0 : 1);
    const [draft, setDraft] = useState('');
    const mineRows = [
        ...events.filter(e => e.day === day).map(e => ({ key: 'p' + e.id, ar: e.ar, en: e.en, time: e.time, ic: CIC[e.kind] || 'PIN', from: false, hall: '', doc: '', rem: e.reminder })),
        ...MY_SECTION_EVENTS.filter(e => e.day === day).map(e => ({ key: 's' + e.id, ar: e.ar, en: e.en, time: e.from + ' – ' + e.to, ic: CIC[e.kind] || 'PIN', from: true, hall: L(lang, e.hallAr, e.hallEn), doc: L(lang, e.docAr, e.docEn), rem: ['تذكير قبلها ٣٠ دقيقة', 'Reminder 30 min before'] as [string, string] })),
    ];
    const facRows = FACULTY_TIMETABLE.filter(e => e.day === day);
    const count = (n: number) => (lang === 'ar' ? String(n).replace(/[0-9]/g, d => '٠١٢٣٤٥٦٧٨٩'[+d]) : String(n));
    return <div className="mg-screen">
        <div className="mg-feed-head">
            <div><div className="mg-hello">{L(lang, 'الكالندر', 'Calendar')}</div><div className="mg-sub">{L(lang, 'جدولك وجدول الكلية في مكان واحد', 'Your timetable and the faculty one')}</div></div>
            <button type="button" className="mg-feed-cal ai" onClick={onAI}>{L(lang, 'المساعد', 'Assistant')}</button>
        </div>
        <div className="ct-switch">
            <button type="button" className={view === 'mine' ? 'on' : ''} onClick={() => { setView('mine'); setDay(1); }}>{L(lang, 'جدولي', 'My timetable')}</button>
            <button type="button" className={view === 'faculty' ? 'on' : ''} onClick={() => { setView('faculty'); setDay(0); }}>{L(lang, 'جدول الكلية', 'Faculty timetable')}</button>
        </div>
        {view === 'faculty' && <div className="ct-fac-bar">
            <div><b>{L(lang, SECTION.fac[0], SECTION.fac[1])}</b><i>{L(lang, SECTION.year[0], SECTION.year[1]) + ' · ' + L(lang, 'الجدول الرسمي', 'Official timetable')}</i></div>
            <span className="ct-src">{L(lang, 'من إدارة الكلية', 'From the faculty')}</span>
        </div>}
        <div className="mg-cal-week">
            {DAYS.map((d, i) => <button key={d[1]} type="button" className={'mg-cal-day' + (i === day ? ' on' : '')} onClick={() => setDay(i)}>
                <i>{L(lang, d[0].slice(0, 3), d[1])}</i><b>{i + 1}</b>
                {(view === 'mine' ? (events.some(e => e.day === i) || MY_SECTION_EVENTS.some(e => e.day === i)) : FACULTY_TIMETABLE.some(e => e.day === i)) && <em />}
            </button>)}
        </div>
        {view === 'mine' ? <>
            <div className="mg-sec">{L(lang, 'مواعيد ' + DAYS[day][0] + ' · ' + count(mineRows.length), 'Events · ' + DAYS[day][1] + ' · ' + mineRows.length)}</div>
            {mineRows.length === 0 && <div className="mg-locknote">{L(lang, 'مفيش مواعيد اليوم ده.', 'Nothing on this day.')}</div>}
            {mineRows.map(r => <div key={r.key} className={'ct-row' + (r.from ? ' from' : '')}>
                <div className="ct-time"><b>{r.time.split(' – ')[0]}</b>{r.time.includes(' – ') && <i>{r.time.split(' – ')[1]}</i>}</div>
                <div className="ct-body">
                    <div className="ct-sub"><span className="ct-ic"><KindIcon k={r.ic} /></span>{L(lang, r.ar, r.en)}</div>
                    {r.from && <div className="ct-meta">{r.hall} · {r.doc}</div>}
                    <div className="ct-tags">
                        {r.from && <span className="ct-tag sec">{L(lang, 'من جروب السكشن', 'From the section group')}</span>}
                        {r.rem && <span className="ct-tag rem"><Ic k="clock" /> {L(lang, r.rem[0], r.rem[1])}</span>}
                    </div>
                </div>
            </div>)}
            <div className="mg-sec">{L(lang, 'ملاحظات', 'Notes')}</div>
            {notes.map((n, i) => <div key={i} className="mg-cal-note"><Ic k="note" /> {n}</div>)}
            <div className="mg-conv-in">
                <input className="mg-input" value={draft} onChange={e => setDraft(e.target.value)} placeholder={L(lang, 'اكتب ملاحظة', 'Write a note')} onKeyDown={e => { if (e.key === 'Enter' && draft.trim()) { onAddNote(draft.trim()); setDraft(''); } }} />
                <button type="button" className="mg-mini" onClick={() => { if (!draft.trim()) return; onAddNote(draft.trim()); setDraft(''); }}>{L(lang, 'ضيف', 'Add')}</button>
            </div>
            <div className="ct-note">{L(lang, 'المحاضرات والسكاشن اللي بتنزل في جروب السكشن بتتضاف هنا لوحدها، وبيجيلك تذكير قبلها.', 'Lectures and sections posted in the section group land here by themselves, with a reminder before each.')}</div>
            {onOpenSection && <button type="button" className="ct-open" onClick={onOpenSection}>{L(lang, 'افتح جروب السكشن', 'Open the section group')}</button>}
        </> : <>
            <div className="mg-sec">{L(lang, 'يوم ' + DAYS[day][0] + ' · ' + count(facRows.length) + ' مواعيد', DAYS[day][1] + ' · ' + facRows.length + ' slots')}</div>
            {facRows.map(e => <div key={e.id} className="ct-row fac">
                <div className="ct-time"><b>{e.from}</b><i>{e.to}</i></div>
                <div className="ct-body">
                    <div className="ct-sub"><span className="ct-ic"><KindIcon k={CIC[e.kind]} /></span>{L(lang, e.ar, e.en)}</div>
                    <div className="ct-meta">{L(lang, e.hallAr, e.hallEn)} · {L(lang, e.docAr, e.docEn)}</div>
                    <div className="ct-tags">
                        <span className="ct-tag">{e.kind === 'lecture' ? L(lang, 'محاضرة', 'Lecture') : L(lang, 'سكشن', 'Section')}</span>
                        {e.secAr && <span className="ct-tag">{L(lang, e.secAr, e.secEn!)}</span>}
                    </div>
                </div>
            </div>)}
            <div className="ct-note">{L(lang, 'ده جدول الكلية نفسه جوه الكالندر، مش ملف بتنزّله. بيتحدّث لوحده لما الإدارة تنزّل جدول جديد.', 'This is the faculty timetable inside the calendar, not a file to download. It updates itself when the faculty publishes a new one.')}</div>
            {onOpenSection && <button type="button" className="ct-open" onClick={onOpenSection}>{L(lang, 'افتح جروب السكشن', 'Open the section group')}</button>}
        </>}
    </div>;
}
