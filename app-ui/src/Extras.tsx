import { Ic } from './icons';
import { useStore } from './store';
import React, { useState, useRef } from 'react';
import type { Lang } from './i18n';
import { ZoneBar } from './Features';

export type Gov = 'cairo' | 'giza' | 'alex' | 'bsuef';
const L = (lang: Lang, ar: string, en: string) => (lang === 'ar' ? ar : en);

/* Each governorate has its own look (accent color) and its own ads. */
export const GOVS: Record<Gov, { ar: string; en: string; accent: string; ads: { ar: [string, string]; en: [string, string]; tag: string }[] }> = {
    cairo: { ar: 'القاهرة', en: 'Cairo', accent: '#9BD4B0', ads: [
        { ar: ['خصم ٢٠٪ على الكوفي', 'كافيه قريب من جامعة القاهرة، بكارنيه الجامعة'], en: ['20% off at the café', 'Near Cairo University, with your student card'], tag: '' },
        { ar: ['سكن طلبة المعادي', 'غرف مفروشة من ١٨٠٠ جنيه، معتمد'], en: ['Maadi student housing', 'Furnished rooms from 1,800 EGP, verified'], tag: '' } ] },
    giza: { ar: 'الجيزة', en: 'Giza', accent: '#E3C57B', ads: [
        { ar: ['مطبعة وكتب الجيزة', 'كتب ومذكرات بسعر الطلبة'], en: ['Giza books and print', 'Books and notes at student prices'], tag: '' },
        { ar: ['اشتراك جيم للطلبة', 'شهر بـ ٢٥٠ جنيه في الدقي'], en: ['Student gym pass', 'One month for 250 EGP in Dokki'], tag: '' } ] },
    alex: { ar: 'الإسكندرية', en: 'Alexandria', accent: '#7FC8A0', ads: [
        { ar: ['رحلة كورنيش الجمعة', 'خروجة جماعية للطلبة بـ ٦٠ جنيه'], en: ['Friday Corniche trip', 'Student group outing for 60 EGP'], tag: '' },
        { ar: ['مكتبة سيدي جابر', 'مساحة مذاكرة هادية بالساعة'], en: ['Sidi Gaber study space', 'Quiet study space by the hour'], tag: '' } ] },
    bsuef: { ar: 'بني سويف', en: 'Beni Suef', accent: '#C6BFAE', ads: [
        { ar: ['مواصلات الجامعة', 'اشتراك شهري للطلبة'], en: ['University transport', 'Monthly student pass'], tag: '' },
        { ar: ['وجبات الطلبة', 'غدا كامل بـ ٤٥ جنيه'], en: ['Student meals', 'Full lunch for 45 EGP'], tag: '' } ] },
};

export function AdsSection({ lang, gov, setGov, compact }: { lang: Lang; gov: Gov; setGov?: (g: Gov) => void; compact?: boolean }) {
    const g = GOVS[gov];
    const ads = compact ? g.ads.slice(0, 1) : g.ads;
    return <div className="mg-ads" style={{ ['--gov' as string]: g.accent }}>
        <div className="mg-ads-head"><b>{L(lang, 'إعلانات للطلاب', 'Student ads')}</b><span>{L(lang, 'إعلانات ' + g.ar, g.en + ' ads')}</span></div>
        {setGov && <div className="mg-chips">{(Object.keys(GOVS) as Gov[]).map(k =>
            <button key={k} type="button" className={'mg-chip' + (k === gov ? ' on' : '')} style={k === gov ? { background: GOVS[k].accent, borderColor: GOVS[k].accent, color: '#0C1A12' } : undefined} onClick={() => setGov(k)}>{L(lang, GOVS[k].ar, GOVS[k].en)}</button>)}</div>}
        {ads.map((a, i) => <div key={gov + i} className="mg-ad">
            <div className="mg-ad-ic">{L(lang, a.ar[0], a.en[0]).trim()[0]}</div>
            <div className="mg-ad-tx"><div className="mg-ad-t">{L(lang, a.ar[0], a.en[0])}</div><div className="mg-ad-s">{L(lang, a.ar[1], a.en[1])}</div></div>
            <span className="mg-ad-badge">{L(lang, 'إعلان', 'Ad')}</span>
        </div>)}
        {!compact && <div className="mg-ads-note">{L(lang, 'كل محافظة ومنطقة ليها شكل وإعلانات خاصة بيها.', 'Each governorate and district gets its own look and ads.')}</div>}
    </div>;
}

type Reel = { by: string; cap: string; likes: number; cmts: number; shares: number; tone: number; dur: string; sound: string };
const RSCENE = (tone: number) => {
    const k = 'rs' + tone;
    return <svg className="tt-scene" viewBox="0 0 320 560" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
        <defs><linearGradient id={k} x1="0" y1="0" x2="0.4" y2="1">
            <stop offset="0" stopColor={tone === 1 ? '#566C63' : tone === 2 ? '#5E5243' : tone === 3 ? '#38483F' : '#4B4250'} />
            <stop offset="1" stopColor={tone === 1 ? '#16211C' : tone === 2 ? '#1F1813' : tone === 3 ? '#151E1A' : '#1B1521'} />
        </linearGradient></defs>
        <rect width="320" height="560" fill={`url(#${k})`} />
        {tone === 1 && <>
            <circle cx="244" cy="120" r="34" fill="#EFEADA" opacity="0.35" />
            <path d="M0 380h320v180H0z" fill="#1A231F" />
            <path d="M22 380V250h74v130zM116 380V300h56v80zM196 380V262h70v118z" fill="#26302A" />
            <g fill="#9BB4A4" opacity="0.45"><rect x="36" y="268" width="10" height="14" /><rect x="56" y="268" width="10" height="14" /><rect x="36" y="296" width="10" height="14" /><rect x="56" y="296" width="10" height="14" /><rect x="210" y="280" width="10" height="14" /><rect x="230" y="280" width="10" height="14" /></g>
            <g fill="#EFDFB4" opacity="0.5"><rect x="36" y="292" width="9" height="12" /><rect x="54" y="292" width="9" height="12" /><rect x="36" y="320" width="9" height="12" /><rect x="210" y="304" width="9" height="12" /><rect x="230" y="304" width="9" height="12" /><rect x="210" y="330" width="9" height="12" /></g><path d="M0 384h320" stroke="#0D1310" strokeWidth="3" />
        </>}
        {tone === 2 && <>
            <rect x="0" y="0" width="320" height="560" fill="#221C16" />
            <rect x="26" y="70" width="180" height="140" rx="8" fill="#3A4A44" /><path d="M26 140h180M116 70v140" stroke="#221C16" strokeWidth="7" />
            <rect x="196" y="300" width="110" height="170" rx="10" fill="#2E2720" /><circle cx="252" cy="352" r="24" fill="#3D342A" />
            <rect x="0" y="450" width="320" height="110" fill="#2A231C" /><rect x="30" y="470" width="120" height="12" rx="6" fill="#3A322A" />
        </>}
        {tone === 3 && <>
            <rect width="320" height="560" fill="#131C18" />
            <rect x="16" y="120" width="288" height="330" rx="10" fill="#1B2823" />
            <g stroke="#63816F" strokeWidth="2.4" fill="none" opacity="0.7"><rect x="36" y="150" width="248" height="270" /><path d="M36 285h248" /><circle cx="160" cy="285" r="36" /></g>
            <rect x="0" y="0" width="320" height="90" fill="#0E1512" /><rect x="0" y="450" width="320" height="110" fill="#0E1512" />
        </>}
        {tone === 4 && <>
            <rect width="320" height="560" fill="#2A2430" />
            <circle cx="160" cy="240" r="96" fill="#4A3F52" opacity="0.8" />
            <circle cx="160" cy="240" r="58" fill="#6B5C74" opacity="0.6" />
            <rect x="0" y="420" width="320" height="140" fill="#191420" />
            <g fill="#C9BFD0" opacity="0.35"><rect x="40" y="440" width="16" height="60" /><rect x="76" y="456" width="16" height="44" /><rect x="228" y="448" width="16" height="52" /></g>
        </>}
    </svg>;
};

export function ReelsScreen({ lang, gov, desktop }: { lang: Lang; gov: Gov; desktop?: boolean }) {
    const feedRef = useRef<HTMLDivElement>(null);
    const jump = (dir: number) => { const el = feedRef.current; if (!el) return; el.scrollBy({ top: dir * el.clientHeight * 0.92, behavior: 'smooth' }); };
    const base: Reel[] = [
        { by: '@youssef.sami', cap: L(lang, 'أول يوم في الكلية. مين معايا؟', 'First day on campus. Who is with me?'), likes: 1240, cmts: 86, shares: 24, tone: 1, dur: '0:18', sound: L(lang, 'صوت أصلي', 'Original sound') },
        { by: '@mariam.k', cap: L(lang, 'خروجة كورنيش مع شلة الكلية', 'Corniche with the college crew'), likes: 860, cmts: 41, shares: 12, tone: 2, dur: '0:24', sound: L(lang, 'صوت أصلي', 'Original sound') },
        { by: '@omar.t', cap: L(lang, 'أحسن مكان مذاكرة جنب السكن', 'Best study spot near my housing'), likes: 532, cmts: 22, shares: 9, tone: 3, dur: '0:31', sound: L(lang, 'صوت أصلي', 'Original sound') },
        { by: '@nour.h', cap: L(lang, 'طبخ في السكن بـ ٣٠ جنيه', 'Cooking in the dorm for 30 EGP'), likes: 2210, cmts: 148, shares: 61, tone: 4, dur: '0:15', sound: L(lang, 'صوت أصلي', 'Original sound') },
    ];
    const [mine, setMine] = useState<Reel[]>([]);
    const [liked, setLiked] = useState<Record<string, boolean>>({});
    const [rec, setRec] = useState<'off' | 'cap' | 'done'>('off');
    const [cap, setCap] = useState('');
    const reels = [...mine, ...base];
    const post = () => {
        setMine([{ by: L(lang, '@انت', '@you'), cap: cap || L(lang, 'فيديو جديد من مصطفى', 'New video from Mostafa'), likes: 0, cmts: 0, shares: 0, tone: 4, dur: '0:12', sound: L(lang, 'صوت أصلي', 'Original sound') }, ...mine]);
        setRec('done'); setCap('');
    };
    const nf = (n: number) => (n >= 1000 ? (n / 1000).toFixed(1).replace('.0', '') + 'k' : String(n));
    return <div className="tt">
        <div className="tt-top">
            <button type="button" className="tt-tab on">{L(lang, 'ليك', 'For you')}</button>
            <button type="button" className="tt-tab">{L(lang, 'الكلية', 'College')}</button>
            <button type="button" className="tt-tab">{L(lang, 'قريب', 'Nearby')}</button>
            <button type="button" className="tt-cam" aria-label={L(lang, 'سجّل فيديو', 'Record a video')} onClick={() => setRec('cap')}>＋</button>
        </div>
        <div className="tt-feed" ref={feedRef}>
            {reels.map((r, i) => {
                const key = r.by + i;
                const on = liked[key];
                return <section key={key} className="tt-reel">
                    {RSCENE(r.tone)}
                    <div className="tt-vig" aria-hidden />
                    <div className="tt-rail">
                        <span className="tt-av">{r.by.replace('@', '').trim()[0].toUpperCase()}</span>
                        <button type="button" className="tt-follow" aria-label="follow">+</button>
                        <button type="button" className={'tt-btn' + (on ? ' on' : '')} onClick={() => setLiked({ ...liked, [key]: !on })} aria-label="like">
                            <svg viewBox="0 0 24 24" width="26" height="26" fill={on ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round"><path d="M12 20.5S4.5 16 4.5 10.6A4.1 4.1 0 0 1 12 8a4.1 4.1 0 0 1 7.5 2.6C19.5 16 12 20.5 12 20.5z" /></svg>
                            <b>{nf(r.likes + (on ? 1 : 0))}</b>
                        </button>
                        <button type="button" className="tt-btn" aria-label="comment">
                            <svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round"><path d="M20.5 11.5a8 8 0 1 1-3.6-6.6" /><path d="M3.6 18.6l1.4-3.4" /></svg>
                            <b>{nf(r.cmts)}</b>
                        </button>
                        <button type="button" className="tt-btn" aria-label="share">
                            <svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round"><path d="M21.5 3.2L2.8 10.4l6.6 2.6 2.6 6.6z" /><path d="M9.4 13l5.4-5.4" /></svg>
                            <b>{nf(r.shares)}</b>
                        </button>
                        <span className="tt-disc" aria-hidden><i /></span>
                    </div>
                    <div className="tt-meta">
                        <b>{r.by}</b>
                        <p>{r.cap}</p>
                        <span className="tt-sound">{r.sound} · {r.dur}</span>
                    </div>
                    {i === 1 && <div className="tt-ad" style={{ borderColor: GOVS[gov].accent }}>{L(lang, 'إعلان · ', 'Ad · ')}{L(lang, GOVS[gov].ads[0].ar[0], GOVS[gov].ads[0].en[0])}</div>}
                    <div className="tt-prog" aria-hidden><i /></div>
                </section>;
            })}
        </div>
        {desktop && <div className="tt-nav">
            <button type="button" onClick={() => jump(-1)} aria-label={L(lang, 'السابق', 'Previous')}><Ic k="dot" /></button>
            <button type="button" onClick={() => jump(1)} aria-label={L(lang, 'التالي', 'Next')}><Ic k="dot" /></button>
        </div>}
        {rec !== 'off' && <div className="mg-sheet-bg" onClick={() => setRec('off')}><div className="mg-sheet" onClick={e => e.stopPropagation()}>
            {rec === 'cap' ? <>
                <div className="mg-sheet-t">{L(lang, 'انشر فيديو', 'Post a video')}</div>
                <div className="mg-rec-row"><button type="button" className="mg-rec-btn"><span className="dot" />{L(lang, 'سجّل', 'Record')}</button><button type="button" className="mg-rec-btn alt">↑ {L(lang, 'ارفع من المعرض', 'Upload')}</button></div>
                <input className="mg-input" value={cap} onChange={e => setCap(e.target.value)} placeholder={L(lang, 'اكتب وصف للفيديو', 'Write a caption')} />
                <button type="button" className="mg-btn solid wide" onClick={post}>{L(lang, 'نشر', 'Post')}</button>
            </> : <>
                <div className="mg-sheet-t"><Ic k="dot" /> {L(lang, 'اتنشر الفيديو بتاعك', 'Your video is posted')}</div>
                <button type="button" className="mg-btn solid wide" onClick={() => setRec('off')}>{L(lang, 'شوفه في الريلز', 'See it in Reels')}</button>
            </>}
        </div></div>}
    </div>;
}

type Seller = { ar: string; en: string; d: number; km: string; r: string; ic: string; home?: boolean; byAr?: string; byEn?: string; areaAr?: string; areaEn?: string; phone?: string; items?: [string, string, string][] };
const FOOD: Seller[] = [
    { ar: 'كشري التحرير للطلبة', en: 'Tahrir Koshary (students)', d: 15, km: '0.4', r: '4.7', ic: '', areaAr: 'التحرير · ٠.٤ كم', areaEn: 'Tahrir · 0.4 km', phone: '010 2345 8890', items: [['طبق كشري وسط', 'Medium koshary', '٢٥ ج.م'], ['طبق كشري كبير', 'Large koshary', '٣٥ ج.م'], ['مكرونة بالبشاميل', 'Bechamel pasta', '٤٥ ج.م'], ['رز بلبن', 'Rice pudding', '١٥ ج.م']] },
    { ar: 'مشويات الجامعة', en: 'University Grill', d: 20, km: '0.9', r: '4.5', ic: '', areaAr: 'الجيزة · ٠.٩ كم', areaEn: 'Giza · 0.9 km', phone: '011 7788 2210', items: [['ربع فراخ مشوية', 'Quarter grilled chicken', '٧٠ ج.م'], ['كباب وكفتة', 'Kebab and kofta', '١٢٠ ج.م'], ['ساندوتش شاورما', 'Shawarma sandwich', '٤٥ ج.م'], ['بطاطس', 'Fries', '٢٠ ج.م']] },
    { ar: 'أكل بيتي · أم سمية', en: 'Home kitchen · Umm Somaya', d: 10, km: '1.1', r: '4.9', ic: '', home: true, byAr: 'سمية محمد', byEn: 'Somaya Mohamed', areaAr: 'المهندسين · ١.١ كم', areaEn: 'Mohandessin · 1.1 km', phone: '012 3344 9087', items: [['ملوخية بالفراخ', 'Molokhia with chicken', '٦٠ ج.م'], ['محشي ورق عنب', 'Stuffed vine leaves', '٥٥ ج.م'], ['كفتة بالطحينة', 'Kofta in tahini', '٦٥ ج.م'], ['أم علي', 'Om Ali', '٢٥ ج.م']] },
    { ar: 'كافيه المذاكرة', en: 'Study Café', d: 10, km: '1.2', r: '4.8', ic: '', areaAr: 'الدقي · ١.٢ كم', areaEn: 'Dokki · 1.2 km' },
    { ar: 'بيتزا الشلة', en: 'Crew Pizza', d: 25, km: '1.8', r: '4.4', ic: '', areaAr: 'المهندسين · ١.٨ كم', areaEn: 'Mohandessin · 1.8 km' },
];
function HomeCookSheet({ lang, onClose }: { lang: Lang; onClose: () => void }) {
    const [step, setStep] = useState(0);
    const [ok, setOk] = useState(false);
    const [name, setName] = useState('');
    const [signed, setSigned] = useState('');
    return <div className="mg-sheet-bg" onClick={onClose}><div className="mg-sheet" onClick={e => e.stopPropagation()}>
        {step === 0 && <>
            <div className="mg-sheet-t">{L(lang, 'تسجيل مطبخ من البيت', 'Register a home kitchen')}</div>
            <div className="mg-locknote"><Ic k="scale" />️ {L(lang, 'الشروط دي مكتوبة مع محامين الشركة، وبتوقعي عليها قبل ما تبيعي.', 'These terms are written with the company lawyers, and you sign them before you sell.')}</div>
            <div className="mg-terms">
                <div>• {L(lang, 'انت المسؤولة عن الأكل اللي بيتعمل في مطبخك.', 'You are responsible for the food made in your kitchen.')}</div>
                <div>• {L(lang, 'أي شكوى (مثلًا حد تعب من الأكل) بتتحقق بالأدلة، ولو ثبتت بتتحملي المسؤولية.', 'Any complaint (for example someone got sick) is checked with evidence, and if proven you carry the responsibility.')}</div>
                <div>• {L(lang, 'نظافة المطبخ وتاريخ الصلاحية مطلوبين دايمًا.', 'Kitchen hygiene and expiry dates are always required.')}</div>
                <div>• {L(lang, 'البيع الكتير عليه رسوم شهرية للمنصة (مبدئي ١٠٠ ج.م).', 'Heavy selling carries a monthly platform fee (placeholder 100 EGP).')}</div>
            </div>
            <button type="button" className={'mg-check' + (ok ? ' on' : '')} onClick={() => setOk(!ok)}>{ok ? '' : ''} {L(lang, 'قريت الشروط وموافقة عليها', 'I read the terms and accept them')}</button>
            <button type="button" className="mg-btn solid wide" disabled={!ok} onClick={() => setStep(1)}>{L(lang, 'كمّلي للتوقيع', 'Continue to sign')}</button>
        </>}
        {step === 1 && <>
            <div className="mg-sheet-t">{L(lang, 'التوقيع', 'Signature')}</div>
            <label className="mg-fl"><span>{L(lang, 'الاسم بالكامل', 'Full name')}</span><input className="mg-input" value={name} onChange={e => setName(e.target.value)} placeholder={L(lang, 'اسمك زي البطاقة', 'Your name as on the ID')} /></label>
            <div className="mg-signpad">{signed ? <span className="mg-sign">{signed}</span> : <em>{L(lang, 'توقيعك يظهر هنا', 'Your signature appears here')}</em>}</div>
            <button type="button" className="mg-mini" onClick={() => setSigned(name || L(lang, 'سمية محمد', 'Somaya Mohamed'))}>{L(lang, 'وقّعي إلكترونيًا', 'Sign electronically')}</button>
            <div className="mg-locknote">{L(lang, 'أو: الفريق يزورك وتوقعي على ورق.', 'Or: the team visits you and you sign on paper.')}</div>
            <button type="button" className="mg-btn ghost wide" onClick={() => setStep(2)}>{L(lang, 'اطلب زيارة الفريق للتوقيع على ورق', 'Request a team visit to sign on paper')}</button>
            <button type="button" className="mg-btn solid wide" disabled={!signed} onClick={() => setStep(2)}>{L(lang, 'خلاص، تم', 'Done')}</button>
        </>}
        {step === 2 && <>
            <div className="mg-sheet-t"><Ic k="dot" /> {L(lang, 'تم', 'Done')}</div>
            <div className="mg-okbox">{L(lang, 'الشروط اتوقعت، ومطبخك هيظهر للطلبة بعلامة "من البيت · الشروط موقّعة".', 'Terms signed. Your kitchen shows to students marked "Home cook · terms signed".')}</div>
            <button type="button" className="mg-btn solid wide" onClick={onClose}>{L(lang, 'تمام', 'OK')}</button>
        </>}
    </div></div>;
}

function MenuSheet({ lang, seller, booked, onOrder, onClose }: { lang: Lang; seller: Seller; booked: boolean; onOrder: () => void; onClose: () => void }) {
    const [cart, setCart] = useState<number[]>([]);
    const items = seller.items || [];
    return <div className="mg-sheet-bg" onClick={onClose}><div className="mg-sheet" onClick={e => e.stopPropagation()}>
        <div className="mg-sheet-t">{seller.ic} {L(lang, seller.ar, seller.en)}</div>
        <div className="mg-ad-s" style={{ textAlign: 'start' }}>{seller.home ? ' ' + L(lang, 'من البيت · الشروط موقّعة', 'Home cook · terms signed') : ' ' + L(lang, 'مطعم موثق', 'Verified restaurant')} · <Ic k="dot" /> {seller.r} · {L(lang, seller.areaAr!, seller.areaEn!)}</div>
        <div className="mg-menu-map">
            <span className="mg-menu-pin"><Ic k="pin" /></span>
            <span className="mg-menu-map-t">{L(lang, 'الموقع على الخريطة', 'Location on the map')} · {L(lang, seller.areaAr!, seller.areaEn!)}</span>
        </div>
        <div className="mg-sec">{L(lang, 'المنيو بالأسعار', 'Menu and prices')}</div>
        {items.map((it, i) => <div key={i} className={'mg-menu-it' + (cart.includes(i) ? ' on' : '')}>
            <div><b>{L(lang, it[0], it[1])}</b><i>{it[2]}</i></div>
            <button type="button" className="mg-mini" onClick={() => setCart(cart.includes(i) ? cart.filter(x => x !== i) : [...cart, i])}>{cart.includes(i) ? '' : '＋'}</button>
        </div>)}
        <div className="mg-menu-del">
            <div><b><Ic k="scooter" /> {L(lang, 'توصيل متاح', 'Delivery available')}</b><i dir="ltr">{seller.phone}</i></div>
            <span className="mg-mini ghost">{L(lang, 'اتصل', 'Call')}</span>
        </div>
        <div className="mg-locknote">{L(lang, 'كل مطعم بينشر منيوه وأسعاره، ولو فيه توصيل بيحط رقمه وموقعه.', 'Every seller publishes a menu with prices, and adds a phone and location if they deliver.')}</div>
        <button type="button" className="mg-btn solid wide" onClick={() => { onOrder(); onClose(); }}>{booked ? L(lang, ' تم الطلب', ' Ordered') : L(lang, 'اطلب ', 'Order ') + (cart.length ? '(' + cart.length + ')' : '')}</button>
    </div></div>;
}

export function FoodScreen({ lang, gov, booked, onBook, zone = 3, setZone = () => {} }: { lang: Lang; gov: Gov; booked: string[]; onBook: (n: string) => void; zone?: number; setZone?: (n: number) => void }) {
    const [cook, setCook] = useState(false);
    const [menu, setMenu] = useState<Seller | null>(null);
    return <div className="mg-screen">
        <div className="mg-hello">{L(lang, 'مطاعم وأكل بيتي قريب منك', 'Restaurants and home food near you')}</div>
        <div className="mg-sub pad">{L(lang, 'نوعين بائعين: مطعم موثق، وطباخة من البيت موقّعة الشروط', 'Two seller types: verified restaurants, and home cooks who signed the terms')}</div>
        <button type="button" className="mg-cookbtn" onClick={() => setCook(true)}><Ic k="home" /> {L(lang, 'عندك مطبخ؟ سجّليه وبيعي للطلبة', 'Have a kitchen? Register it and sell to students')}</button>
        <ZoneBar zone={zone} setZone={setZone} lang={lang} found={FOOD.filter(f => parseFloat(f.km) <= zone).length} />
        {FOOD.filter(f => parseFloat(f.km) <= zone).map(f => { const n = L(lang, f.ar, f.en); const b = booked.includes(n);
            return <div key={f.en} className={'mg-food' + (f.home ? ' home' : '')}>
                <div className="mg-ad-ic">{f.ic || n.trim()[0]}</div>
                <div className="mg-ad-tx"><div className="mg-ad-t">{n}</div>
                    <div className="mg-ad-s">{f.home ? ' ' + L(lang, 'من البيت · الشروط موقّعة', 'Home cook · terms signed') + ' · ' : ' ' + L(lang, 'مطعم موثق', 'Verified restaurant') + ' · '}<Ic k="star" size={12} /> {f.r} · {L(lang, f.areaAr!, f.areaEn!)} · {L(lang, 'خصم ', '')}{f.d}%</div></div>
                <button type="button" className={'mg-mini' + (b ? ' done' : '')} onClick={() => setMenu(f)}>{b ? L(lang, ' تم الحجز', ' Booked') : L(lang, 'المنيو', 'Menu')}</button>
            </div>; })}
        <AdsSection lang={lang} gov={gov} compact />
        {cook && <HomeCookSheet lang={lang} onClose={() => setCook(false)} />}
        {menu && <MenuSheet lang={lang} seller={menu} booked={booked.includes(L(lang, menu.ar, menu.en))} onOrder={() => onBook(L(lang, menu.ar, menu.en))} onClose={() => setMenu(null)} />}
    </div>;
}

export function BookingsScreen({ lang, booked }: { lang: Lang; booked: string[] }) {
    const items = [
        { ic: '', t: L(lang, 'معاينة غرفة المعادي', 'Maadi room viewing'), s: L(lang, 'بكرة ٤ م · مؤكد', 'Tomorrow 4 PM · confirmed') },
        { ic: '', t: L(lang, 'يلا بينا: كورنيش النيل', 'Yalla Bina: Nile Corniche'), s: L(lang, 'الجمعة ٦ م · ٥ طلبة', 'Fri 6 PM · 5 students') },
        ...booked.map(n => ({ ic: '', t: L(lang, 'طاولة في ', 'Table at ') + n, s: L(lang, 'الليلة ٨ م · مؤكد', 'Tonight 8 PM · confirmed') })),
    ];
    return <div className="mg-screen">
        <div className="mg-hello">{L(lang, 'حجوزاتي', 'My bookings')}</div>
        <div className="mg-sub pad">{L(lang, 'سكن وخروجات ومطاعم في مكان واحد', 'Housing, outings and restaurants in one place')}</div>
        {items.map((b, i) => <div key={i} className="mg-food"><div className="mg-ad-ic">{b.ic}</div><div className="mg-ad-tx"><div className="mg-ad-t">{b.t}</div><div className="mg-ad-s">{b.s}</div></div></div>)}
    </div>;
}

export function MoreSheet({ lang, onPick, onClose, onFree, sound = true, onSound }: { lang: Lang; sound?: boolean; onSound?: (v: boolean) => void; onPick: (t: 'home' | 'yalla' | 'book' | 'food' | 'cal' | 'lecture' | 'map' | 'rafeeq' | 'livemap' | 'study' | 'budget' | 'investor' | 'section' | 'college') => void; onClose: () => void; onFree: () => void }) {
    const flags = useStore().flags;
    const FLAGMAP: Record<string, string> = { food: 'food', rafeeq: 'rafeeq', budget: 'budget', yalla: 'market', study: 'rafeeq' };
    const it: ['home' | 'yalla' | 'book' | 'food' | 'cal' | 'lecture' | 'map' | 'rafeeq' | 'livemap' | 'study' | 'budget' | 'investor' | 'section' | 'college', string, string, string, string][] = [
        ['section', L(lang, 'جروب السكشن', 'Section group'), 'SECTION', L(lang, 'طب الأسنان · سكشن ٣', 'Dentistry · Section 3'), 'Dentistry · Section 3'],
        ['college', L(lang, 'جدول الكلية', 'Faculty timetable'), 'TIMETABLE', L(lang, 'الفرقة الأولى · جوه الكالندر', 'First year · inside the calendar'), 'First year · inside the calendar'],
        ['cal', L(lang, 'الكالندر', 'Calendar'), 'CALENDAR', L(lang, 'محاضرتك ١٠:٠٠', 'Lecture at 10:00'), 'Lecture at 10:00'],
        ['lecture', L(lang, 'محاضرات أونلاين', 'Lectures'), 'LECTURES', L(lang, '٤ مسجّلة', '4 recorded'), '4 recorded'],
        ['book', L(lang, 'الحجوزات', 'Bookings'), 'BOOKINGS', L(lang, 'حجزين', '2 booked'), '2 booked'],
        ['food', L(lang, 'المطاعم والأكل', 'Food'), 'FOOD', L(lang, '٩ قريبين', '9 nearby'), '9 nearby'],
        ['yalla', L(lang, 'يلا بينا', 'Meetups'), 'MEETUPS', L(lang, '٣ تجمعات', '3 meetups'), '3 meetups'],
        ['map', L(lang, 'الخريطة', 'Map'), 'MAP', L(lang, '٧ طلبة حوليك', '7 students near'), '7 students near'],
        ['rafeeq', L(lang, 'رفيق الغربة', 'Rafeeq'), 'GUIDE', L(lang, 'دليل المدينة', 'City guide'), 'City guide'],
        ['livemap', L(lang, 'الخريطة الحية', 'Live map'), 'LIVE', L(lang, 'مباشر', 'Live'), 'Live'],
        ['study', L(lang, 'ذاكر معايا', 'Study room'), 'STUDY', L(lang, '٢ في الغرفة', '2 in the room'), '2 in the room'],
        ['budget', L(lang, 'مصروفاتك', 'Budget'), 'BUDGET', L(lang, '١٢٤٠ ج.م متبقي', '1,240 EGP left'), '1,240 EGP left'],
        ['investor', L(lang, 'لوحة المستثمر', 'Investor view'), 'NUMBERS', L(lang, 'أرقام النموذج', 'Model numbers'), 'Model numbers'],
        ['home', L(lang, 'صفحة الأدوات', 'Tools home'), 'TOOLS', L(lang, 'كل حاجة', 'Everything'), 'Everything'],
    ];
    return <div className="mg-sheet-bg" onClick={onClose}><div className="mz" onClick={e => e.stopPropagation()}>
        <div className="mz-grab" />
        <div className="mz-top">
            <span className="mz-kicker">{L(lang, 'أدوات اغتراب', 'EGHTERAB TOOLS')}</span>
            {onSound && <button type="button" className={'mz-sound' + (sound ? ' on' : '')} onClick={() => onSound(!sound)} aria-pressed={sound}>
                <span className="mz-dot" />{sound ? L(lang, 'الصوت شغال', 'Sound on') : L(lang, 'الصوت مقفول', 'Sound off')}
            </button>}
        </div>
        <div className="mz-in">
            <button type="button" className="mz-feat" onClick={onFree}>
                <b>{L(lang, 'العمل الحر', 'Freelance')}</b>
                <i>{L(lang, '٦ مهام قريبة منك · من ٣٠ ج.م', '6 tasks near you · from 30 EGP')}</i>
            </button>
            {it.filter(([k]) => { const f = FLAGMAP[k]; return !f || flags[f]; }).map(([k, n, en, meta, metaEn], i) => <button key={k} type="button" className={'mz-row' + (i % 3 === 0 ? ' lg' : '')} onClick={() => onPick(k)}>
                <b>{n}</b>
                <i>{L(lang, meta, metaEn)}</i>
            </button>)}
        </div>
    </div></div>;
}
