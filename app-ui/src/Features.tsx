import { useEffect, useState } from 'react';
import type { Lang } from './i18n';
import { blip } from './sound';
import { Ic } from './icons';

const L = (lang: Lang, a: string, e: string) => (lang === 'ar' ? a : e);

/* ============ 3) trust score ============ */
export const TRUST = { me: 92, youssef: 96, mariam: 88, omar: 74, dr: 99, owner: 91, cook: 83, client: 79 };

export function TrustBadge({ score, lang, big }: { score: number; lang: Lang; big?: boolean }) {
    const tone = score >= 85 ? 'hi' : score >= 70 ? 'mid' : 'low';
    return <span className={'mg-trust ' + tone + (big ? ' big' : '')} title={L(lang, 'درجة الثقة', 'Trust score')}>
        <svg width="11" height="11" viewBox="0 0 24 24" fill="none"><path d="M12 2l8 3v6c0 5-3.5 9.3-8 11-4.5-1.7-8-6-8-11V5l8-3z" fill="currentColor" /><path d="M8.5 12l2.5 2.5 4.5-5" stroke="#0C1A12" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" /></svg>
        {score}
    </span>;
}

/* ============ 1) SOS ============ */
export function SOSSheet({ lang, onClose }: { lang: Lang; onClose: () => void }) {
    const [phase, setPhase] = useState<'idle' | 'counting' | 'sent'>('idle');
    const [n, setN] = useState(5);
    useEffect(() => {
        if (phase !== 'counting') return;
        if (n <= 0) { setPhase('sent'); return; }
        const t = setTimeout(() => setN(n - 1), 1000);
        return () => clearTimeout(t);
    }, [phase, n]);
    const start = () => { setN(5); setPhase('counting'); };
    return <div className="mg-sheet-bg mg-sos-bg" onClick={onClose}><div className="mg-sheet mg-sos" onClick={e => e.stopPropagation()}>
        <div className="mg-sheet-grab" />
        <div className="mg-sos-head">
            <b>{L(lang, 'زر الطوارئ', 'Emergency SOS')}</b>
            <button type="button" className="mg-sheet-x" onClick={onClose}><Ic k="close" /></button>
        </div>
        {phase === 'idle' && <>
            <p className="mg-sos-note">{L(lang, 'دوسة واحدة تبعت موقعك المباشر لولي أمرك، وأقرب ٣ أصحاب موثّقين، وفريق أمان اغتراب.', 'One tap sends your live location to your guardian, your 3 nearest verified friends, and the Eghterab safety team.')}</p>
            <button type="button" className="mg-sos-btn" onClick={start}>
                <span className="mg-sos-ic"><Ic k="alert" /></span>
                <span>{L(lang, 'اضغط للطوارئ', 'Tap for SOS')}</span>
            </button>
            <div className="mg-sos-small">{L(lang, 'هيبعت بعد ٥ ثواني، وتقدر تلغي', 'Sends after 5 seconds, you can cancel')}</div>
        </>}
        {phase === 'counting' && <>
            <div className="mg-sos-count">{n}</div>
            <div className="mg-sos-note center">{L(lang, 'بيتبعت لولي أمرك وفريق الأمان...', 'Sending to your guardian and the safety team...')}</div>
            <button type="button" className="mg-btn ghost wide" onClick={() => setPhase('idle')}>{L(lang, 'إلغاء', 'Cancel')}</button>
        </>}
        {phase === 'sent' && <>
            <div className="mg-sos-ok"><Ic k="dot" /> {L(lang, 'تم إرسال نداء الطوارئ', 'SOS sent')}</div>
            <div className="mg-sos-loc"><Ic k="pin" /> {L(lang, 'شارع الجامعة، الجيزة · دقة ٨ متر', 'University St, Giza · accurate to 8 m')}</div>
            <div className="mg-sos-list">
                <div><span className="mg-sos-av"><Ic k="user" />‍<Ic k="user" />‍<Ic k="dot" /></span><div><b>{L(lang, 'ولي الأمر', 'Guardian')}</b><i>{L(lang, 'تم الإرسال · الرقم مخفي زي ما الوثيقة بتقول', 'Sent · number stays hidden as the doc says')}</i></div><em><Ic k="dot" /></em></div>
                <div><span className="mg-sos-av"><Ic k="user" /></span><div><b>{L(lang, 'يوسف · ٣٠٠ متر', 'Youssef · 300 m')}</b><i>{L(lang, 'جاهز يتحرك', 'On the way')}</i></div><em><Ic k="dot" /></em></div>
                <div><span className="mg-sos-av"><Ic k="user" /></span><div><b>{L(lang, 'مريم · ٥٥٠ متر', 'Mariam · 550 m')}</b><i>{L(lang, 'شافت الإشعار', 'Saw the alert')}</i></div><em><Ic k="dot" /></em></div>
                <div><span className="mg-sos-av"><Ic k="user" /></span><div><b>{L(lang, 'عمر · ٩٠٠ متر', 'Omar · 900 m')}</b><i>{L(lang, 'في الطريق', 'On the way')}</i></div><em><Ic k="dot" /></em></div>
                <div><span className="mg-sos-av"><Ic k="shield" /></span><div><b>{L(lang, 'فريق أمان اغتراب', 'Eghterab safety team')}</b><i>{L(lang, 'اتصلوا بيك خلال ٣٠ ثانية', 'Calling you within 30 s')}</i></div><em><Ic k="dot" /></em></div>
            </div>
            <button type="button" className="mg-btn ghost wide" onClick={onClose}>{L(lang, 'تمام، أنا بخير', "I'm fine now")}</button>
        </>}
    </div></div>;
}

/* ============ 2) رفيق الغربة ============ */
type Msg = { me: boolean; t: string; cards?: [string, string, string][] };

export function RafeeqScreen({ lang, onBack }: { lang: Lang; onBack: () => void }) {
    const [msgs, setMsgs] = useState<Msg[]>([{ me: false, t: L(lang, 'أهلاً يا مصطفى  أنا رفيق الغربة. أول أسبوع في مدينة جديدة أصعب حاجة، فخليني أساعدك: سكن قريب من جامعتك، مواصلات، أكل رخيص، وطلاب من نفس بلدك.', "Welcome Mostafa  I'm Rafeeq El-Ghorba. The first week in a new city is the hard part. Let me help: housing near your college, transport, cheap food, and students from your hometown.") }]);
    const [draft, setDraft] = useState('');
    const CHIPS: [string, string, string, [string, string, string][]][] = [
        ['سكن قريب من الجامعة', 'Housing near my college', 'أقرب ٣ سكنات موثّقة لجامعة القاهرة:', [
            ['سكن الطلبة · الدقي', '2.1 كم · 1800 ج', 'سكن الطلبة · الدقي'],
            ['شقة مشتركة · المهندسين', '3.4 كم · 1500 ج', 'شقة مشتركة · المهندسين'],
            ['غرفة عند أسرة · فيصل', '4 كم · 1200 ج', 'غرفة عند أسرة · فيصل']]],
        ['مواصلات رخيصة', 'Cheap transport', 'المترو أرخص وأسرع: محطة الجامعة على الخط التاني. وفيه مشروع مشترك مع ٣ طلاب من نفس منطقتك بـ ٦٠ ج في اليوم.', [
            ['مترو الخط التاني', '٥ ج · ٢٠ دقيقة', 'مترو الخط التاني'],
            ['مشروع مشترك مع ٣ طلاب', '٦٠ ج اليوم', 'مشروع مشترك'],
            ['أتوبيس الجامعة', 'مجاني بالكارت', 'أتوبيس الجامعة']]],
        ['أكل رخيص', 'Cheap food', 'أرخص ٣ حاجات قريبة منك، كلها موثّقة:', [
            ['مطعم الطلبة · الجيزة', 'وجبة ٤٥ ج', 'مطعم الطلبة'],
            ['أكل بيتي · أم خالد', 'وجبة ٣٥ ج', 'أكل بيتي'],
            ['كشري الجامعة', '٣٠ ج', 'كشري الجامعة']]],
        ['طلاب من بلدي', 'Students from my town', 'لقيت ٦ طلاب من المنصورة في جامعتك، ٣ منهم في نفس الكلية:', [
            ['أحمد · المنصورة', 'هندسة · سنة ٢', 'أحمد'],
            ['سارة · المنصورة', 'تجارة · سنة ١', 'سارة'],
            ['محمود · المنصورة', 'هندسة · سنة ٣', 'محمود']]],
    ];
    const send = (i: number) => {
        const c = CHIPS[i];
        setMsgs(m => [...m, { me: true, t: L(lang, c[0], c[1]) }, { me: false, t: L(lang, c[2], c[2]), cards: c[3] }]);
    };
    const sendFree = () => {
        const s = draft.trim(); if (!s) return;
        setMsgs(m => [...m, { me: true, t: s }, { me: false, t: L(lang, 'تمام، سجلت ده. جرّب الأزرار تحت وأنا أوريك أقرب حاجة ليك على الخريطة.', 'Got it. Try the buttons below and I will show what is nearest to you.') }]);
        setDraft('');
    };
    return <div className="mg-screen mg-chat">
        <div className="mg-chat-head">
            <button type="button" className="mg-auth-back" onClick={onBack}>→</button>
            <div className="mg-chat-av ai"><Ic k="compass" /></div>
            <div><div className="mg-chat-name">{L(lang, 'رفيق الغربة', 'Rafeeq El-Ghorba')}</div><div className="mg-chat-sub">{L(lang, 'دليل الطالب الجديد', 'New-student guide')}</div></div>
        </div>
        <div className="mg-chat-body">
            {msgs.map((m, i) => <div key={i} className={'mg-msg ' + (m.me ? 'me' : 'them')}>{!m.me && <span className="mg-msg-av ai"><Ic k="compass" /></span>}<div className="mg-bubble">{m.t}
                {m.cards && <div className="mg-raf-cards">{m.cards.map((c, j) => <div key={j} className="mg-raf-card"><b>{c[0]}</b><i>{c[1]}</i></div>)}</div>}
            </div></div>)}
            <div className="mg-chipwrap">{CHIPS.map((c, i) => <button key={i} type="button" className="mg-chip sm" onClick={() => send(i)}>{L(lang, c[0], c[1])}</button>)}</div>
        </div>
        <div className="mg-chat-input">
            <input value={draft} onChange={e => setDraft(e.target.value)} onKeyDown={e => { if (e.key === 'Enter') sendFree(); }} placeholder={L(lang, 'اسألني أي حاجة', 'Ask me anything')} />
            <button type="button" className="mg-send" onClick={sendFree}><svg width="16" height="16" viewBox="0 0 20 20"><path d="M2 10l16-7-5 7 5 7z" fill="#fff" /></svg></button>
        </div>
    </div>;
}

/* ============ 4) live map ============ */
export function LiveMapScreen({ lang }: { lang: Lang }) {
    const [ready, setReady] = useState(true);
    const people: [string, string, string, string, string][] = [
        ['', 'يوسف', 'Youssef', '٣٠٠ م', '300 m'],
        ['', 'مريم', 'Mariam', '٥٥٠ م', '550 m'],
        ['', 'عمر', 'Omar', '٩٠٠ م', '900 m'],
        ['', 'د. أحمد', 'Dr. Ahmed', '١.٢ كم', '1.2 km'],
    ];
    return <div className="mg-screen">
        <div className="mg-hello">{L(lang, 'الخريطة الحية', 'Live map')}</div>
        <div className="mg-sub pad">{L(lang, 'الطلاب القريبين منك دلوقتي، والأخضر معناه جاهز يخرج أو يذاكر', 'Students near you right now. Green means ready to go out or study')}</div>
        <div className="mg-live-map">
            <div className="mg-live-grid" />
            <span className="mg-me"><Ic k="pin" /></span>
            <span className="mg-dot d1"><Ic k="user" /></span>
            <span className="mg-dot d2"><Ic k="user" /></span>
            <span className="mg-dot d3"><Ic k="user" /></span>
            <span className="mg-dot d4"><Ic k="user" />‍<Ic k="school" /></span>
            <span className="mg-dot d5"><Ic k="target" /></span>
            <div className="mg-live-legend">{L(lang, ' جاهز ·  مشغول', ' ready ·  busy')}</div>
        </div>
        <button type="button" className={'mg-ready' + (ready ? ' on' : '')} onClick={() => setReady(!ready)}>
            <span className="mg-ready-dot" />
            <b>{ready ? L(lang, 'جاهز أخرج / أذاكر', 'Ready to go out / study') : L(lang, 'مش جاهز دلوقتي', 'Not available now')}</b>
            <i>{ready ? L(lang, 'الطلاب شايفينك أخضر', 'Others see you green') : L(lang, 'دوس عشان تظهر أخضر', 'Tap to show green')}</i>
        </button>
        <div className="mg-live-list">
            {people.map((p, i) => <div key={i} className="mg-live-row">
                <span className="mg-live-av">{p[0]}</span>
                <div><b>{L(lang, p[1], p[2])} <TrustBadge score={i === 0 ? 96 : i === 1 ? 88 : i === 2 ? 74 : 99} lang={lang} /></b><i>{L(lang, 'جاهز للخروج', 'Ready to go out')}</i></div>
                <em>{L(lang, p[3], p[4])}</em>
            </div>)}
        </div>
    </div>;
}

/* ============ 5) study rooms ============ */
export function StudyScreen({ lang }: { lang: Lang }) {
    const [joined, setJoined] = useState<number | null>(null);
    const [secs, setSecs] = useState(25 * 60);
    useEffect(() => {
        if (joined === null) return;
        const t = setInterval(() => setSecs(s => (s > 0 ? s - 1 : 0)), 1000);
        return () => clearInterval(t);
    }, [joined]);
    const rooms: [string, string, string, string, number][] = [
        ['فيزياء ٢ · مراجعة', 'Physics 2 · revision', '٤/٦', '4/6', 25],
        ['رياضة ١ · مسائل', 'Maths 1 · problems', '٣/٨', '3/8', 50],
        ['كيميا · حفظ', 'Chemistry · memorising', '٢/٥', '2/5', 15],
    ];
    const mm = String(Math.floor(secs / 60)).padStart(2, '0'), ss = String(secs % 60).padStart(2, '0');
    return <div className="mg-screen">
        <div className="mg-hello">{L(lang, 'ذاكر معايا', 'Study with me')}</div>
        <div className="mg-sub pad">{L(lang, 'أوضة فيها طلبة بيذاكروا مع بعض، مؤقت مشترك، ونقط على قد ما تخلص', 'Rooms where students study together: shared timer and points for finishing')}</div>
        {joined !== null ? <div className="mg-study-now">
            <div className="mg-study-room">{L(lang, rooms[joined][0], rooms[joined][1])}</div>
            <div className="mg-study-timer">{mm}:{ss}</div>
            <div className="mg-study-meta">{L(lang, 'معاك ٤ طلبة · الكاميرا شغالة · المايك مقفول', 'With 4 students · camera on · mic off')}</div>
            <div className="mg-study-actions">
                <button type="button" className="mg-btn ghost" onClick={() => { setJoined(null); setSecs(25 * 60); }}>{L(lang, 'اخرج', 'Leave')}</button>
                <button type="button" className="mg-btn solid" onClick={() => setSecs(25 * 60)}>{L(lang, 'ابدأ جلسة ٢٥ دقيقة', 'Start 25 min')}</button>
            </div>
            <div className="mg-study-score">+{Math.max(0, Math.round((25 * 60 - secs) / 60))} {L(lang, 'نقطة النهاردة · الترتيب ٤ من ٤٨', 'points today · rank 4 of 48')}</div>
        </div> : <>
            <div className="mg-study-stats">
                <div><b>١٢٤</b><span>{L(lang, 'ساعة مذاكرة', 'study hours')}</span></div>
                <div><b>٧ أيام</b><span>{L(lang, 'ستريك', 'streak')}</span></div>
                <div><b>٤ من ٤٨</b><span>{L(lang, 'ترتيبك', 'your rank')}</span></div>
            </div>
            {rooms.map((r, i) => <button key={i} type="button" className="mg-study-row" onClick={() => { setJoined(i); setSecs(25 * 60); }}>
                <span className="mg-study-ic"><Ic k="book" /></span>
                <div><b>{L(lang, r[0], r[1])}</b><i>{L(lang, r[2], r[3])} {L(lang, 'طلبة · مؤقت ٢٥ دقيقة', 'students · 25 min timer')}</i></div>
                <em>{L(lang, 'انضم', 'Join')}</em>
            </button>)}
        </>}
    </div>;
}

/* ============ 6) budget ============ */
export function BudgetScreen({ lang }: { lang: Lang }) {
    const [spent, setSpent] = useState(1850);
    const cats: [string, string, number, string][] = [
        ['سكن', 'Housing', 1200, ''], ['أكل', 'Food', 380, ''], ['مواصلات', 'Transport', 150, ''], ['كتب', 'Books', 120, ''],
    ];
    const offers: [string, string, string][] = [
        ['مطعم الطلبة · خصم ٢٠٪', 'Student restaurant · 20% off', '٤٥ ج'],
        ['كشري الجامعة · وجبة ٣٠ ج', 'University koshary · 30 EGP meal', '٣٠ ج'],
        ['مكتبة الجامعة · كتب مستعملة', 'Campus bookshop · used books', '٦٠ ج'],
    ];
    const pct = Math.min(100, Math.round((spent / 3000) * 100));
    return <div className="mg-screen">
        <div className="mg-hello">{L(lang, 'مصروفاتك', 'Your budget')}</div>
        <div className="mg-sub pad">{L(lang, 'ميزانية الشهر ٣٠٠٠ ج · الباقي بيتحسب لوحده', 'Monthly budget 3,000 EGP · the rest updates by itself')}</div>
        <div className="mg-budget-card">
            <div className="mg-budget-top"><b>{spent} {L(lang, 'ج', 'EGP')}</b><span>{L(lang, 'من ٣٠٠٠', 'of 3,000')}</span></div>
            <div className="mg-budget-bar"><i style={{ width: pct + '%' }} /></div>
            <div className="mg-budget-left">{L(lang, 'باقي', 'Left')} <b>{3000 - spent} {L(lang, 'ج', 'EGP')}</b> · {pct}%</div>
            <button type="button" className="mg-btn solid" onClick={() => setSpent(s => Math.min(3000, s + 45))}>{L(lang, 'سجّل مصروف ٤٥ ج', 'Add a 45 EGP expense')}</button>
        </div>
        <div className="mg-budget-cats">
            {cats.map((c, i) => <div key={i} className="mg-budget-cat"><span>{c[3]}</span><div><b>{L(lang, c[0], c[1])}</b><i>{c[2]} {L(lang, 'ج', 'EGP')}</i></div><em>{Math.round((c[2] / 3000) * 100)}%</em></div>)}
        </div>
        <div className="mg-sec-title">{L(lang, 'عروض طلبة قريبة منك', 'Student offers near you')}</div>
        {offers.map((o, i) => <div key={i} className="mg-offer"><b>{L(lang, o[0], o[1])}</b><em>{o[2]}</em></div>)}
    </div>;
}

/* ============ 7) investor dashboard ============ */
export function InvestorScreen({ lang }: { lang: Lang }) {
    const kpis: [string, string, string][] = [
        ['٤٨٢٠٠', '48,200', L(lang, 'طالب مسجل', 'students')],
        ['٣١٥٠', '3,150', L(lang, 'سكن موثّق', 'verified homes')],
        ['٤١٢ ألف', '412k', L(lang, 'عمولات الشهر (ج)', 'monthly commission (EGP)')],
        ['+٣٨٪', '+38%', L(lang, 'نمو شهري', 'monthly growth')],
    ];
    const months: [string, number][] = [['يوليو', 22], ['أغسطس', 34], ['سبتمبر', 48], ['أكتوبر', 61], ['نوفمبر', 79], ['ديسمبر', 100]];
    const rev: [string, string, number][] = [
        ['اشتراكات طلبة', 'Student subs', 38], ['اشتراكات سكن', 'Housing subs', 27], ['عمولات عمل', 'Work commissions', 19], ['إعلانات مطاعم', 'Restaurant ads', 16],
    ];
    return <div className="mg-screen">
        <div className="mg-hello">{L(lang, 'لوحة المستثمر', 'Investor dashboard')}</div>
        <div className="mg-sub pad">{L(lang, 'أرقام تجريبية للعرض بس', 'Mock numbers for the demo only')}</div>
        <div className="mg-inv-kpis">{kpis.map((k, i) => <div key={i}><b>{L(lang, k[0], k[1])}</b><span>{k[2]}</span></div>)}</div>
        <div className="mg-sec-title">{L(lang, 'النمو آخر ٦ شهور', 'Growth, last 6 months')}</div>
        <div className="mg-inv-chart">{months.map((m, i) => <div key={i} className="mg-inv-bar"><i style={{ height: m[1] + '%' }} /><span>{m[0]}</span></div>)}</div>
        <div className="mg-sec-title">{L(lang, 'مصادر الدخل', 'Revenue mix')}</div>
        {rev.map((r, i) => <div key={i} className="mg-rev-row"><b>{L(lang, r[0], r[1])}</b><div><i style={{ width: r[2] + '%' }} /></div><em>{r[2]}%</em></div>)}
        <div className="mg-inv-note">{L(lang, 'متوسط تكلفة الطالب ١٢ ج · قيمة الطالب السنوية ٢٤٠ ج · الهوامش ٦٨٪', 'CAC 12 EGP · annual value 240 EGP · margin 68%')}</div>
    </div>;
}

/* ============ zone / radius ============ */
export const ZONES = [1, 3, 5, 10];

export function ZoneBar({ zone, setZone, lang, found }: { zone: number; setZone: (n: number) => void; lang: Lang; found?: number }) {
    return <div className="mg-zone">
        <div className="mg-zone-h"><b><Ic k="pin" /> {L(lang, 'نطاقك', 'Your zone')}</b><span>{L(lang, 'بس الحاجات القريبة منك', 'nearby only')}</span></div>
        <div className="mg-zone-chips">{ZONES.map(z => <button key={z} type="button" className={zone === z ? 'on' : ''} onClick={() => setZone(z)}>{z} {L(lang, 'كم', 'km')}</button>)}</div>
        {found === 0 && <div className="mg-zone-empty">
            {L(lang, 'مفيش حاجة في النطاق ده', 'Nothing in this zone')}
            <button type="button" onClick={() => setZone(ZONES.find(z => z > zone) ?? 10)}>{L(lang, 'وسّع النطاق', 'Widen the zone')}</button>
        </div>}
    </div>;
}
