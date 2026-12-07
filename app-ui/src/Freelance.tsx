import { Ic } from './icons';
import { getStore, num } from './store';
const subV = () => getStore().prices.find((p) => p.id === 'p2')?.v ?? 30;
import React, { useEffect, useState } from 'react';
import type { Lang } from './i18n';

const L = (lang: Lang, ar: string, en: string) => (lang === 'ar' ? ar : en);

type Cat = 'prog' | 'design' | 'write' | 'shop';
type Task = { k: string; ic: string; ar: string; en: string; cAr: string; cEn: string; cat: Cat; locAr: string; locEn: string; fixed?: string; hour?: string; day?: string; dAr: string; dEn: string; mine?: boolean; limit: number; apps: number; mode: 'remote' | 'onsite'; tt: [string, string] };
const TASKS: Task[] = [
    { k: 't1', ic: '', ar: 'صفحة لاندنج لمشروع صغير', en: 'Landing page for a small business', cAr: 'النيل للبرمجيات', cEn: 'Nile Software', cat: 'prog', locAr: 'الدقي · ٢ كم', locEn: 'Dokki · 2 km', fixed: '٥٠٠ ج.م', hour: '٦٠ ج.م/ساعة', day: '٣٠٠ ج.م/يوم', dAr: 'صفحة واحدة، فورم تواصل، متوافقة مع الموبايل. مدة أسبوع.', dEn: 'One page, contact form, mobile friendly. One week.', limit: 3, apps: 2, mode: 'onsite', tt: ['بارت تايم · ٣ ساعات/يوم', 'Part-time · 3 hrs/day'] },
    { k: 't2', ic: '', ar: '١٠ بوسترات لمحل ملابس', en: '10 posters for a clothing shop', cAr: 'محل الأناقة', cEn: 'Al-Anaka Store', cat: 'design', locAr: 'المهندسين · ٣ كم', locEn: 'Mohandessin · 3 km', fixed: '٢٥٠ ج.م', hour: '٤٠ ج.م/ساعة', dAr: 'بوسترات سوشيال ميديا بمقاس مربع، تسليم خلال ٥ أيام.', dEn: 'Square social posters, delivered in 5 days.', limit: 2, apps: 2, mode: 'remote', tt: ['٢ أيام · مرن', '2 days · flexible'] },
    { k: 't3', ic: '', ar: 'كتابة ٣٠٠ صفحة مذكرات', en: 'Write 300 pages of study notes', cAr: 'مكتبة الأمل', cEn: 'Al-Amal Bookshop', cat: 'write', locAr: 'من البيت', locEn: 'From home', fixed: '٣٠٠ ج.م', day: '١٢٠ ج.م/يوم', dAr: 'تفريغ وكتابة مذكرات من محاضرات مسجلة. الشغل أونلاين.', dEn: 'Type up notes from recorded lectures. Remote work.', limit: 3, apps: 0, mode: 'remote', tt: ['٢٤ ساعة', '24 hours'] },
    { k: 't4', ic: '', ar: 'شغل يوم في كافيه', en: 'One day at a café', cAr: 'كافيه القاهرة', cEn: 'Cairo Café', cat: 'shop', locAr: 'الجيزة · ١ كم', locEn: 'Giza · 1 km', day: '١٥٠ ج.م/يوم', dAr: 'وردية ٦ ساعات، يوم الجمعة، بحاجة لطالب منظم.', dEn: 'Six-hour shift on Friday, looking for an organised student.', limit: 4, apps: 1, mode: 'onsite', tt: ['وردية ٦ ساعات', '6-hour shift'] },
    { k: 't5', ic: '', ar: 'صيانة أجهزة في مركز كمبيوتر', en: 'Fix computers at a repair shop', cAr: 'مركز المدينة', cEn: 'Madina Center', cat: 'shop', locAr: 'وسط البلد · ٦ كم', locEn: 'Downtown · 6 km', hour: '٥٠ ج.م/ساعة', day: '٢٠٠ ج.م/يوم', dAr: 'تركيب ويندوز وتنظيف أجهزة. خبرة بسيطة كافية.', dEn: 'Windows installs and cleaning. Basic experience is enough.', limit: 3, apps: 1, mode: 'onsite', tt: ['بارت تايم · ٤ ساعات/يوم', 'Part-time · 4 hrs/day'] },
    { k: 't6', ic: '', ar: 'مونتاج ريل واحد', en: 'Edit one reel', cAr: 'براند ستايل', cEn: 'Style Brand', cat: 'design', locAr: 'من البيت', locEn: 'From home', fixed: '٣٠ ج.م', hour: '٣٥ ج.م/ساعة', dAr: 'ريل ٣٠ ثانية، مونتاج بسيط وموسيقى.', dEn: '30-second reel, simple edit with music.', limit: 5, apps: 0, mode: 'remote', tt: ['ساعتين', '2 hours'] },
];
const CATS: [string, string, string][] = [['all', 'الكل', 'All'], ['prog', 'برمجة', 'Code'], ['design', 'تصميم', 'Design'], ['write', 'كتابة', 'Writing'], ['shop', 'شغل محل', 'Shop work'], ['hour', 'بالساعة', 'Hourly'], ['day', 'باليوم', 'Daily']];
const APPS = [{ n: 'مصطفى البتال', ne: 'Mostafa Albatal', f: 'هندسة · تطابق ٩٢٪', fe: 'Engineering · 92% match', ic: '' }, { n: 'كريم فؤاد', ne: 'Karim Fouad', f: 'حاسبات · تطابق ٨٤٪', fe: 'Computers · 84% match', ic: '‍' }];

function PaySheet({ lang, amount, title, onDone, onClose }: { lang: Lang; amount: string; title: string; onDone: () => void; onClose: () => void }) {
    const [paid, setPaid] = useState(false);
    return <div className="mg-sheet-bg" onClick={onClose}><div className="mg-sheet" onClick={e => e.stopPropagation()}>
        <div className="mg-sheet-t">{title}</div>
        <div className="mg-pay">
            <div className="mg-pay-row"><span>{L(lang, 'المبلغ', 'Amount')}</span><b>{amount}</b></div>
            <div className="mg-pay-row"><span>{L(lang, 'طريقة الدفع', 'Payment')}</span><b>{L(lang, 'فودافون كاش / كارت', 'Vodafone Cash / card')}</b></div>
            <div className="mg-pay-row"><span>{L(lang, 'الرقم', 'Number')}</span><b dir="ltr">010 ••• 0417</b></div>
        </div>
        <div className="mg-locknote">{L(lang, 'شاشة دفع تجريبية للعرض بس، مفيش فلوس بتتحرك.', 'Mock payment screen for the demo. No money moves.')}</div>
        <button type="button" className="mg-btn solid wide" onClick={() => { setPaid(true); setTimeout(onDone, 600); }}>{paid ? L(lang, ' تم الدفع', ' Paid') : L(lang, 'ادفع ', 'Pay ') + amount}</button>
    </div></div>;
}

function OfferCard({ lang, t, onAccept, onExpire }: { lang: Lang; t: Task; onAccept: () => void; onExpire: () => void }) {
    const [left, setLeft] = useState(45);
    useEffect(() => { if (left <= 0) { onExpire(); return; } const id = setTimeout(() => setLeft(left - 1), 1000); return () => clearTimeout(id); }, [left]);
    const mm = Math.floor(left / 60), ss = left % 60;
    return <div className="mg-offer">
        <div className="mg-offer-top"><b><Ic k="bolt" /> {L(lang, 'عرض من العميل', 'Offer from the client')}</b><span className={'mg-timer' + (left < 15 ? ' hot' : '')} dir="ltr">{mm}:{String(ss).padStart(2, '0')}</span></div>
        <div className="mg-ad-t">{L(lang, t.ar, t.en)}</div>
        <div className="mg-ad-s">{L(lang, 'رد بسرعة، لو مردتش العرض بيرجع تلقائيًا.', 'Answer fast. No answer and the offer is released automatically.')}</div>
        <div className="mg-task-btns"><button type="button" className="mg-mini ghost" onClick={onExpire}>{L(lang, 'ارفض', 'Decline')}</button><button type="button" className="mg-mini" onClick={onAccept}>{L(lang, 'اقبل وابدأ', 'Accept and start')}</button></div>
    </div>;
}

export function FreelanceScreen({ lang, sub, setSub, onClose, onWork }: { lang: Lang; sub: boolean; setSub: (b: boolean) => void; onClose: () => void; onWork: (b: boolean) => void }) {
    const [pay, setPay] = useState<null | 'sub' | 'post'>(null);
    const [tab, setTab] = useState<'browse' | 'mine' | 'work' | 'client'>('browse');
    const [cat, setCat] = useState('all');
    const [open, setOpen] = useState<string | null>(null);
    const [applied, setApplied] = useState<string[]>([]);
    const [counts, setCounts] = useState<Record<string, number>>({});
    const [offers, setOffers] = useState<string[]>([]);
    const [working, setWorking] = useState<string[]>([]);
    const [toast, setToast] = useState('');
    const [note, setNote] = useState('');
    const [posted, setPosted] = useState<Task[]>([]);
    const [sheet, setSheet] = useState<string | null>(null);
    const [chatWith, setChatWith] = useState<string | null>(null);
    const [msg, setMsg] = useState('');
    const [msgs, setMsgs] = useState<Record<string, string[]>>({});
    const [f, setF] = useState({ t: '', d: '', type: 'fixed', amt: '', mode: 'remote', area: '', tt: 'ساعتين', limit: '3' });
    const [chatT, setChatT] = useState<string | null>(null);
    const [cm, setCm] = useState('');
    const [cmsgs, setCmsgs] = useState<Record<string, string[]>>({});

    const cnt = (t: Task) => counts[t.k] ?? t.apps;
    const full = (t: Task) => cnt(t) >= t.limit;
    const all = [...posted, ...TASKS];
    const list = all.filter(t => (cat === 'all' ? true : cat === 'hour' ? !!t.hour : cat === 'day' ? !!t.day : t.cat === cat) && !working.includes(t.k));
    const cur = all.find(t => t.k === open);
    const fee = L(lang, '١٥ ج.م', '15 EGP');
    const say = (s: string) => { setToast(s); setTimeout(() => setToast(''), 3200); };

    const apply = (t: Task) => {
        if (full(t)) { say(L(lang, 'المهمة مقفولة، العدد اكتمل.', 'This task is closed, the limit is full.')); return; }
        setApplied(a => a.includes(t.k) ? a : [...a, t.k]);
        setCounts(c => ({ ...c, [t.k]: cnt(t) + 1 }));
        setOpen(null);
        setChatT(t.k);
        say(L(lang, 'تم التقديم، والشات اتفتح مع العميل.', 'Applied, and the chat with the client is open.'));
        setTimeout(() => setOffers(o => o.includes(t.k) ? o : [...o, t.k]), 5000);
    };

    /* ---- subscription gate ---- */
    if (!sub) return <div className="mg-screen mg-free">
        <button type="button" className="mg-auth-back" onClick={onClose}>{L(lang, '→ رجوع', '← Back')}</button>
        <div className="mg-free-hero">
            <div className="mg-free-ic"><Ic k="briefcase" /></div>
            <div><div className="mg-hello">{L(lang, 'العمل الحر', 'Freelance')}</div>
                <div className="mg-sub">{L(lang, 'شركات ومحلات موثقة قريبة منك بتحتاج شغل، وانت عندك وقت.', 'Verified businesses near you need work done. You have the time.')}</div></div>
        </div>
        <div className="mg-free-perk"><Ic k="check" /> {L(lang, 'مهام بسعر ثابت أو بالساعة أو باليوم', 'Tasks with a fixed price, hourly rate or daily rate')}</div>
        <div className="mg-free-perk"><Ic k="check" /> {L(lang, 'حد أقصى للمتقدمين على كل مهمة، ومفيش انتظار', 'A cap on applicants per task, and no sitting on offers')}</div>
        <div className="mg-free-perk"><Ic k="check" /> {L(lang, 'العميل بيكلمك ويشوف بروفايلك قبل ما يتفق', 'The client messages you and sees your profile before agreeing')}</div>
        <div className="mg-free-perk"><Ic k="check" /> {L(lang, 'كل مهمة مكتوب فيها: ريموت من البيت، ولا في المكان بالتفصيل، ووقتها (ساعتين / ٢٤ ساعة / بارت تايم)', 'Every task says remote or on-site with the exact place, plus its time type (2 hours / 24 hours / part-time)')}</div>
        <div className="mg-subcard">
            <div><b>{L(lang, 'اشتراك شهري', 'Monthly subscription')}</b><span>{L(lang, 'للطلبة · يتجدد شهريًا', 'For students · renews monthly')}</span></div>
            <div className="mg-price">{num(subV(), lang)} <i>{L(lang, 'ج.م/شهر', 'EGP/mo')}</i></div>
        </div>
        <button type="button" className="mg-btn solid wide" onClick={() => setPay('sub')}>{L(lang, 'اشترك وابدأ', 'Subscribe and start')}</button>
        <div className="mg-locknote" style={{ textAlign: 'center' }}>{L(lang, 'السعر مبدئي، هنحدده قبل الإطلاق.', 'Placeholder price, to be set before launch.')}</div>
        {pay === 'sub' && <PaySheet lang={lang} amount={num(subV(), lang) + L(lang, ' ج.م', ' EGP')} title={L(lang, 'اشتراك العمل الحر', 'Freelance subscription')} onClose={() => setPay(null)} onDone={() => { setSub(true); setPay(null); }} />}
    </div>;

    const rateChips = (t: Task) => <div className="mg-rates">{t.fixed && <span><Ic k="cash" /> {L(lang, 'ثابت ', 'Fixed ') + t.fixed}</span>}{t.hour && <span><Ic k="clock" /> {t.hour}</span>}{t.day && <span><Ic k="cal" /> {t.day}</span>}<span>{t.mode === 'remote' ? ' ' + L(lang, 'من البيت', 'Remote') : ' ' + L(lang, 'في المكان', 'On-site')}</span><span><Ic k="clock" /> {L(lang, t.tt[0], t.tt[1])}</span></div>;

    return <div className="mg-screen mg-free">
        <div className="mg-inbox-h"><button type="button" className="mg-auth-back" onClick={onClose}>{L(lang, '→', '←')}</button><b>{L(lang, 'العمل الحر', 'Freelance')}</b><span className="mg-vbadge">{L(lang, 'مشترك ', 'Active ')}</span></div>
        <div className="mg-chips">
            {([['browse', 'تصفح المهام', 'Browse'], ['mine', 'تقديماتي', 'Applied'], ['work', 'شغالين دلوقتي', 'Working now'], ['client', 'للعملاء', 'For clients']] as [typeof tab, string, string][]).map(([k, a, e]) =>
                <button key={k} type="button" className={'mg-chip' + (tab === k ? ' on' : '')} onClick={() => setTab(k)}>{L(lang, a, e)}{k === 'mine' && offers.length ? ' ' : ''}{k === 'work' && working.length ? ' ·' + working.length : ''}</button>)}
        </div>
        {toast && <div className="mg-toast">{toast}</div>}

        {tab === 'browse' && <>
            <div className="mg-chips">{CATS.map(([k, a, e]) => <button key={k} type="button" className={'mg-chip sm' + (cat === k ? ' on' : '')} onClick={() => setCat(k)}>{L(lang, a, e)}</button>)}</div>
            {list.map(t => <div key={t.k} className="mg-task">
                <div className="mg-task-top"><span className="mg-task-ic">{t.ic}</span>
                    <div className="mg-ad-tx"><div className="mg-ad-t">{L(lang, t.ar, t.en)}</div>
                        <div className="mg-ad-s">{L(lang, t.cAr, t.cEn)} <b className="mg-cv"><Ic k="dot" /></b> · {L(lang, t.locAr, t.locEn)}</div></div>
                    {t.mine && <span className="mg-tag">{L(lang, 'مهمتك', 'Yours')}</span>}</div>
                {rateChips(t)}
                <div className="mg-apps-row"><span>{' ' + cnt(t) + '/' + t.limit + ' ' + L(lang, 'متقدمين', 'applicants')}</span>{full(t) && <b className="mg-closed">{L(lang, 'مقفول', 'Closed')}</b>}</div>
                <div className="mg-task-btns"><button type="button" className="mg-mini ghost" onClick={() => setOpen(t.k)}>{L(lang, 'التفاصيل', 'Details')}</button>
                    <button type="button" className="mg-mini" disabled={full(t)} onClick={() => { setOpen(t.k); setNote(''); }}>{full(t) ? L(lang, 'مقفول', 'Closed') : applied.includes(t.k) ? L(lang, ' مقدّم', ' Applied') : L(lang, 'قدّم', 'Apply')}</button></div>
            </div>)}
            {!list.length && <div className="mg-locknote" style={{ textAlign: 'center' }}>{L(lang, 'مفيش مهام بالفلتر ده.', 'No tasks with this filter.')}</div>}
        </>}

        {tab === 'mine' && <>
            {offers.map(k => { const t = all.find(x => x.k === k)!; return <OfferCard key={k} lang={lang} t={t} onAccept={() => { setOffers(o => o.filter(x => x !== k)); setWorking(w => [...w, k]); setTab('work'); onWork(true); say(L(lang, 'اتفقت مع العميل. حالتك بقت "شغال دلوقتي" لأصحابك.', 'Agreed with the client. Your status is now "Working now" for friends.')); }} onExpire={() => { setOffers(o => o.filter(x => x !== k)); setApplied(a => a.filter(x => x !== k)); setCounts(c => ({ ...c, [k]: Math.max(0, (counts[k] ?? t.apps) - 1) })); say(L(lang, 'مردتش في الوقت، العرض اتسحب تلقائيًا.', 'No answer in time, the offer was released.')); }} />; })}
            <div className="mg-sec">{L(lang, 'التقديمات', 'Applications')}</div>
            {!applied.length && <div className="mg-locknote">{L(lang, 'لسه مقدمتش على حاجة. افتح "تصفح المهام" وقدم.', 'No applications yet. Open Browse and apply.')}</div>}
            {applied.map(k => { const t = all.find(x => x.k === k)!; return <div key={k} className="mg-dmrow"><span className="mg-task-ic sm">{t.ic}</span><div className="mg-ad-tx"><div className="mg-ad-t">{L(lang, t.ar, t.en)}</div><div className="mg-ad-s">{L(lang, t.cAr, t.cEn)} · {offers.includes(k) ? L(lang, 'عرض منتظر ردك ', 'Offer waiting on you ') : working.includes(k) ? L(lang, 'شغال عليها', 'Working on it') : L(lang, 'قيد المراجعة (waiting)', 'Waiting')}</div></div></div>; })}
        </>}

        {tab === 'work' && <>
            <div className="mg-sec">{L(lang, 'شغالين دلوقتي', 'Working now')}</div>
            <div className="mg-locknote">{L(lang, 'المهام اللي اتفقت عليها، وأصحابك شايفين حالتك "شغال دلوقتي".', 'Tasks you agreed on. Your friends see "Working now".')}</div>
            {!working.length && <div className="mg-locknote">{L(lang, 'مفيش شغل شغال دلوقتي.', 'Nothing running right now.')}</div>}
            {working.map(k => { const t = all.find(x => x.k === k)!; return <div key={k} className="mg-task">
                <div className="mg-task-top"><span className="mg-task-ic">{t.ic}</span><div className="mg-ad-tx"><div className="mg-ad-t">{L(lang, t.ar, t.en)}</div><div className="mg-ad-s">{L(lang, t.cAr, t.cEn)} · {L(lang, 'بدأت من ١٢ دقيقة', 'Started 12 min ago')}</div></div><span className="mg-tag live">{L(lang, 'جاري', 'Live')}</span></div>
                {rateChips(t)}
                <div className="mg-task-btns"><button type="button" className="mg-mini ghost" onClick={() => say(L(lang, 'الشات مع العميل مفتوح في "الرسائل".', 'The client chat is open in Messages.'))}>{L(lang, 'كلم العميل', 'Message client')}</button>
                    <button type="button" className="mg-mini" onClick={() => { setWorking(w => w.filter(x => x !== k)); onWork(false); say(L(lang, 'خلّصت المهمة، حالتك رجعت أونلاين.', 'Task done. Your status is back to online.')); }}>{L(lang, 'خلصت', 'Finish')}</button></div>
            </div>; })}
        </>}

        {tab === 'client' && <>
            <div className="mg-sec">{L(lang, 'حساب العميل', 'Client account')}</div>
            <div className="mg-locknote"><Ic k="lock" /> {L(lang, 'حساب العميل بيتوثق بنفس قوة باقي الحسابات: سجل تجاري + بطاقة ضريبية + مراجعة يدوية. مفيش عميل غير موثّق بينشر.', 'Client accounts get the same strong verification as other accounts: commercial registry, tax card and a manual review. No unverified client posts.')}</div>
            {posted.length > 0 && <>
                <div className="mg-sec">{L(lang, 'مهامك المنشورة', 'Your posted tasks')}</div>
                {posted.map(t => <div key={t.k} className="mg-task"><div className="mg-task-top"><span className="mg-task-ic">{t.ic}</span><div className="mg-ad-tx"><div className="mg-ad-t">{L(lang, t.ar, t.en)}</div><div className="mg-ad-s">{cnt(t) + '/' + t.limit + ' ' + L(lang, 'متقدمين', 'applicants')}</div></div></div>
                    <div className="mg-task-btns"><button type="button" className="mg-mini" onClick={() => setSheet(t.k)}>{L(lang, 'شوف المتقدمين', 'See applicants')}</button></div></div>)}
            </>}
            <div className="mg-sec">{L(lang, 'انشر مهمة', 'Post a task')}</div>
            <label className="mg-fl"><span>{L(lang, 'عنوان المهمة', 'Task title')}</span><input className="mg-input" value={f.t} onChange={e => setF({ ...f, t: e.target.value })} placeholder={L(lang, 'مثال: تصميم لوجو لمحل', 'e.g. Logo for a shop')} /></label>
            <label className="mg-fl"><span>{L(lang, 'الوصف', 'Description')}</span><textarea className="mg-input" rows={2} value={f.d} onChange={e => setF({ ...f, d: e.target.value })} placeholder={L(lang, 'اكتب المطلوب والمدة', 'What is needed and how long')} /></label>
            <div className="mg-chips">{([['fixed', 'سعر ثابت', 'Fixed'], ['hour', 'بالساعة', 'Hourly'], ['day', 'باليوم', 'Daily']] as [string, string, string][]).map(([k, a, e]) =>
                <button key={k} type="button" className={'mg-chip sm' + (f.type === k ? ' on' : '')} onClick={() => setF({ ...f, type: k })}>{L(lang, a, e)}</button>)}</div>
            <label className="mg-fl"><span>{L(lang, 'المبلغ (ج.م)', 'Amount (EGP)')}</span><input className="mg-input" value={f.amt} onChange={e => setF({ ...f, amt: e.target.value })} placeholder="500" dir="ltr" /></label>
            <div className="mg-sec">{L(lang, 'المهمة فين؟', 'Where is the task?')}</div>
            <div className="mg-chips">{([['remote', 'من البيت (أونلاين)', 'Remote (from home)'], ['onsite', 'في المكان', 'On-site']] as [string, string, string][]).map(([k, a, e]) =>
                <button key={k} type="button" className={'mg-chip sm' + (f.mode === k ? ' on' : '')} onClick={() => setF({ ...f, mode: k })}>{L(lang, a, e)}</button>)}</div>
            {f.mode === 'onsite' && <label className="mg-fl"><span>{L(lang, 'المكان بالتفصيل', 'Exact location')}</span><input className="mg-input" value={f.area} onChange={e => setF({ ...f, area: e.target.value })} placeholder={L(lang, 'مثال: الدقي، شارع التحرير', 'e.g. Dokki, Tahrir St')} /></label>}
            <div className="mg-sec">{L(lang, 'وقت المهمة', 'Task time')}</div>
            <div className="mg-chips">{(['ساعتين', '٤ ساعات', '٢٤ ساعة', 'بارت تايم', 'فول تايم'] as string[]).map(k =>
                <button key={k} type="button" className={'mg-chip sm' + (f.tt === k ? ' on' : '')} onClick={() => setF({ ...f, tt: k })}>{lang === 'ar' ? k : ({ 'ساعتين': '2 hours', '٤ ساعات': '4 hours', '٢٤ ساعة': '24 hours', 'بارت تايم': 'Part-time', 'فول تايم': 'Full-time' } as Record<string, string>)[k]}</button>)}</div>
            {f.mode === 'onsite' && <div className="mg-locknote"><Ic k="lock" /> {L(lang, 'المهام في المكان: العميل بيدفع تأمين (١٠٠ ج.م مبدئي) بيتحجز ويرجع بعد إتمام المهمة، والطرفين موثقين فالحق مضمون.', 'On-site tasks: the client pays a deposit (placeholder 100 EGP) held and returned after completion. Both sides are verified, so both are covered.')}</div>}
            <label className="mg-fl"><span>{L(lang, 'أقصى عدد متقدمين', 'Max applicants')}</span><input className="mg-input" value={f.limit} onChange={e => setF({ ...f, limit: e.target.value })} dir="ltr" /></label>
            <div className="mg-pay-row"><span>{L(lang, 'رسوم نشر المهمة', 'Posting fee')}</span><b>{fee}</b></div>
            <button type="button" className="mg-btn solid wide" onClick={() => setPay('post')}>{L(lang, 'ادفع وانشر المهمة', 'Pay and post the task')}</button>
            <div className="mg-locknote" style={{ textAlign: 'center' }}>{L(lang, 'رسوم النشر مبدئية، هنحددها قبل الإطلاق.', 'Placeholder posting fee, to be set before launch.')}</div>
        </>}

        {cur && <div className="mg-sheet-bg" onClick={() => setOpen(null)}><div className="mg-sheet" onClick={e => e.stopPropagation()}>
            <div className="mg-sheet-t">{L(lang, cur.ar, cur.en)}</div>
            <div className="mg-ad-s">{L(lang, cur.cAr, cur.cEn)} <b className="mg-cv"><Ic k="dot" /></b> {L(lang, 'موثّق', 'verified')} · {L(lang, cur.locAr, cur.locEn)}</div>
            <p className="mg-task-d">{L(lang, cur.dAr, cur.dEn)}</p>
            {rateChips(cur)}
            {cur.mode === 'onsite' && <div className="mg-locknote"><Ic k="lock" /> {L(lang, 'المهمة في المكان: العميل دفع تأمين محجوز مع المنصة (١٠٠ ج.م مبدئي)، والطرفين موثقين، فحقك مضمون لو حصلت مشكلة.', 'On-site task: the client paid a deposit held by the platform (placeholder 100 EGP). Both sides are verified, so you are covered if something goes wrong.')}</div>}
            <div className="mg-apps-row"><span>{' ' + cnt(cur) + '/' + cur.limit + ' ' + L(lang, 'متقدمين', 'applicants')}</span>{full(cur) && <b className="mg-closed">{L(lang, 'مقفول', 'Closed')}</b>}</div>
            {applied.includes(cur.k) ? <div className="mg-okbox"><Ic k="dot" /> {L(lang, 'قدّمت على المهمة دي، والعميل بيراجع.', 'You applied. The client is reviewing.')}</div>
                : full(cur) ? <div className="mg-locknote" style={{ textAlign: 'center' }}>{L(lang, 'المهمة وصلت للحد الأقصى من المتقدمين، مفيش تقديم جديد.', 'This task reached its applicant limit. No new applications.')}</div>
                : <>
                    <label className="mg-fl"><span>{L(lang, 'رسالة للعميل', 'Message to the client')}</span><textarea className="mg-input" rows={2} value={note} onChange={e => setNote(e.target.value)} placeholder={L(lang, 'عرّفه بخبرتك ووقت التسليم', 'Your experience and delivery time')} /></label>
                    <button type="button" className="mg-btn solid wide" onClick={() => apply(cur)}>{L(lang, 'ابعت التقديم', 'Send application')}</button>
                </>}
        </div></div>}

        {chatT && (() => { const t = all.find(x => x.k === chatT)!; return <div className="mg-sheet-bg" onClick={() => setChatT(null)}><div className="mg-sheet" onClick={e => e.stopPropagation()}>
            <div className="mg-sheet-t">{L(lang, 'شات مع العميل', 'Chat with the client')}</div>
            <div className="mg-ad-s">{L(lang, t.cAr, t.cEn)} <b className="mg-cv"><Ic k="dot" /></b> · {L(lang, t.ar, t.en)}</div>
            <div className="mg-clientchat">
                {(cmsgs[t.k] || [L(lang, 'أهلاً! شفت تقديمك، تحب نتفق على التفاصيل؟', 'Hi! I saw your application. Shall we agree the details?')]).map((m, i) => <div key={i} className={'mg-msg' + (i ? ' me' : '')}>{m}</div>)}
                <div className="mg-conv-in"><input className="mg-input" value={cm} onChange={e => setCm(e.target.value)} placeholder={L(lang, 'اكتب رسالة', 'Message')} /><button type="button" className="mg-mini" onClick={() => { if (!cm.trim()) return; setCmsgs({ ...cmsgs, [t.k]: [...(cmsgs[t.k] || []), cm] }); setCm(''); }}>{L(lang, 'ابعت', 'Send')}</button></div>
            </div>
        </div></div>; })()}

        {sheet && (() => { const t = all.find(x => x.k === sheet)!; return <div className="mg-sheet-bg" onClick={() => { setSheet(null); setChatWith(null); }}><div className="mg-sheet" onClick={e => e.stopPropagation()}>
            <div className="mg-sheet-t">{L(lang, 'المتقدمين', 'Applicants')}</div>
            {APPS.map(a => <div key={a.n} className="mg-appl">
                <span className="mg-circle sm" style={{ borderColor: '#9BD4B0' }}>{a.ic}</span>
                <div className="mg-ad-tx"><div className="mg-ad-t">{L(lang, a.n, a.ne)}</div><div className="mg-ad-s">{L(lang, a.f, a.fe)}</div></div>
                <button type="button" className="mg-mini ghost" onClick={() => setChatWith(a.n)}>{L(lang, 'كلمه', 'Message')}</button>
            </div>)}
            {chatWith && <div className="mg-clientchat">
                <div className="mg-ad-s">{L(lang, 'شات مع ', 'Chat with ') + chatWith}</div>
                {(msgs[chatWith] || [L(lang, 'أهلاً، المهمة لسه متاحة؟', 'Hi, is the task still open?')]).map((m, i) => <div key={i} className={'mg-msg' + (i ? ' me' : '')}>{m}</div>)}
                <div className="mg-conv-in"><input className="mg-input" value={msg} onChange={e => setMsg(e.target.value)} placeholder={L(lang, 'اكتب رسالة', 'Message')} /><button type="button" className="mg-mini" onClick={() => { if (!msg.trim()) return; setMsgs({ ...msgs, [chatWith]: [...(msgs[chatWith] || []), msg] }); setMsg(''); }}>{L(lang, 'ابعت', 'Send')}</button></div>
            </div>}
            <div className="mg-task-btns" style={{ marginTop: 8 }}>
                <button type="button" className="mg-mini ghost" onClick={() => { setPosted(p => p.filter(x => x.k !== sheet)); setSheet(null); setChatWith(null); say(L(lang, 'تم رفض المتقدم، الانتظار اتقفل.', 'Applicant rejected, waiting closed.')); }}>{L(lang, 'رفض', 'Reject')}</button>
                <button type="button" className="mg-mini" onClick={() => { setPosted(p => p.filter(x => x.k !== sheet)); setWorking(w => [...w, sheet]); setSheet(null); setChatWith(null); setTab('work'); onWork(true); say(L(lang, 'اتفقتم. المهمة اتشالت من العمل الحر وبقت في "شغالين دلوقتي".', 'Agreed. The task left Freelance and moved to Working now.')); }}>{L(lang, 'اتفقنا', 'Agree')}</button>
            </div>
        </div></div>; })()}

        {pay === 'post' && <PaySheet lang={lang} amount={f.mode === 'onsite' ? L(lang, '١٥ + ١٠٠ تأمين', '15 + 100 deposit') : fee} title={L(lang, 'رسوم نشر مهمة', 'Task posting fee')} onClose={() => setPay(null)} onDone={() => {
            const nt: Task = { k: 'mine' + posted.length, ic: '', ar: f.t || L(lang, 'مهمة جديدة', 'New task'), en: f.t || 'New task', cAr: 'شركتك', cEn: 'Your company', cat: 'prog', locAr: f.mode === 'remote' ? L(lang, 'من البيت', 'From home') : (f.area || L(lang, 'قريب منك', 'Near you')), locEn: f.mode === 'remote' ? 'From home' : (f.area || 'Near you'), dAr: f.d || L(lang, 'مهمة من حسابك.', 'Posted from your account.'), dEn: f.d || 'Posted from your account.', mine: true, limit: Number(f.limit) || 3, apps: 0, mode: f.mode as 'remote' | 'onsite', tt: [f.tt, f.tt] };
            if (f.type === 'fixed') nt.fixed = (f.amt || '500') + L(lang, ' ج.م', ' EGP'); else if (f.type === 'hour') nt.hour = (f.amt || '50') + L(lang, ' ج.م/ساعة', ' EGP/h'); else nt.day = (f.amt || '200') + L(lang, ' ج.م/يوم', ' EGP/day');
            setPosted([nt, ...posted]); setPay(null); setTab('client'); setF({ t: '', d: '', type: 'fixed', amt: '', mode: 'remote', area: '', tt: 'ساعتين', limit: '3' });
            say(L(lang, 'المهمة اتنشرت، وبانت للطلبة.', 'Task posted and visible to students.'));
        }} />}
    </div>;
}
