import { Ic } from './icons';
import { CaptureSheet } from './Capture';
import React, { useState } from 'react';
import type { Lang } from './i18n';
import { api } from './api';

const L = (lang: Lang, ar: string, en: string) => (lang === 'ar' ? ar : en);
const Lock = () => <span className="mg-lock" aria-hidden><svg viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" strokeWidth="1.8"><rect x="4.6" y="10.2" width="14.8" height="9.6" rx="2.6" /><path d="M8.2 10.2V7.6a3.8 3.8 0 017.6 0v2.6" /></svg></span>;

/* ===== profile ===== */
export function ProfileScreen({ lang, hidePhone, setHidePhone, onClose, myStatus, me, onSaved }: { lang: Lang; hidePhone: boolean; setHidePhone: (b: boolean) => void; onClose: () => void; myStatus: string; me?: any; onSaved?: (u: any) => void }) {
    const [shown, setShown] = useState<string>((me && me.display_name) || '');
    const [note, setNote] = useState('');
    const saveName = async () => {
        const v = shown.trim();
        if (!v || (me && v === me.display_name)) return;
        try { const r = await api('/api/me', { method: 'PATCH', body: { display_name: v } }); if (onSaved) onSaved(r.user); setNote(L(lang, 'اتحفظ', 'Saved')); }
        catch { setNote(L(lang, 'مقدرناش نحفظ، جرب تاني', 'Could not save, try again')); }
    };
    const [photo2, setPhoto2] = useState(false);
    const [cv, setCv] = useState(false);
    const [saved, setSaved] = useState(false);
    const lockedRow = (k: string, a: string, e: string, v: string) => <div key={k} className="mg-locked"><div><span>{L(lang, a, e)}</span><b dir={/^[@A-Z0-9]/.test(v) ? 'ltr' : undefined} style={/^[@A-Z0-9]/.test(v) ? { display: 'block', textAlign: 'start' } : undefined}>{v}</b></div><Lock /></div>;
    return <div className="mg-screen mg-prof">
        <button type="button" className="mg-auth-back" onClick={onClose}>{L(lang, '→ رجوع', '← Back')}</button>
        <div className="mg-fl"><span>{L(lang, 'الاسم اللي يظهر للناس', 'The name people see')}</span>
            <input className="mg-input" value={shown} placeholder={L(lang, 'الاسم', 'Name')} onChange={(e) => setShown(e.target.value)} onBlur={saveName} onKeyDown={(e) => { if (e.key === 'Enter') saveName(); }} />
            {note ? <em className="mg-ph-note">{note}</em> : null}
        </div>
        <div className="mg-pubcard">
            <div className="mg-vphoto"><span className="pv-av">{((me && (me.display_name || me.name)) || 'غ').trim()[0]}</span><i><Ic k="dot" /></i></div>
            <div><div className="mg-hello">{me ? (me.display_name || me.name) : ''}</div><div className="mg-sub">{[me && me.uni, me && me.college].filter(Boolean).join(' · ')}</div>
                <span className="mg-vbadge">{L(lang, 'موثّق رسميًا', 'Officially verified')}</span>
                <span className="mg-mystatus sm"><Ic k="dot" /> {L(lang, 'حالتك', 'Status')}: <b>{myStatus}</b></span></div>
        </div>
        <div className="mg-ph-note">{L(lang, 'ده اللي بيشوفه أي حد يفتح بروفايلك: الصورة الموثقة والكلية.', 'This is what anyone opening your profile sees: the verified photo and college.')}</div>

        <div className="mg-sec">{L(lang, 'بيانات موثقة (مقفولة)', 'Verified data (locked)')}</div>
        <div className="mg-locknote">{L(lang, 'متخزنة على سيرفراتنا للتحقق ومش ممكن تتغير.', 'Stored on our server for verification and cannot be changed.')}</div>
        <div className="mg-locked"><div><span>{L(lang, 'الصورة الأساسية (خلفية بيضا)', 'Main photo (white background)')}</span><b>{L(lang, 'موثّقة، مش بتتغير', 'Verified, cannot change')}</b></div><Lock /></div>
        {lockedRow('n', 'الاسم (ثنائي)', 'Full name (two-part)', me && me.name ? me.name : L(lang, 'لسه مش متسجل', 'Not set yet'))}
        {lockedRow('u', 'اسم المستخدم', 'Username', me && me.email ? '@' + String(me.email).split('@')[0] : L(lang, 'لسه مش متسجل', 'Not set yet'))}
        {lockedRow('i', 'الرقم القومي', 'National ID', L(lang, 'لسه مش متسجل', 'Not set yet'))}
        {lockedRow('c', 'الكلية', 'College', me && (me.college || me.uni) ? [me.uni, me.college].filter(Boolean).join(' · ') : L(lang, 'لسه مش متسجل', 'Not set yet'))}
        {lockedRow('s', 'كود الطالب', 'Student code', L(lang, 'لسه مش متسجل', 'Not set yet'))}

        <div className="mg-sec">{L(lang, 'بياناتك العامة (تقدر تعدلها)', 'Your public info (editable)')}</div>
        <button type="button" className={'mg-up' + (photo2 ? ' ok' : '')} onClick={() => setPhoto2(true)}><span>{photo2 ? '' : '↑'}</span>{L(lang, 'صورة بروفايل تانية (عادية)', 'Second profile photo (casual)')}{photo2 && <i>{L(lang, 'تم', 'Done')}</i>}</button>
        <label className="mg-fl"><span>{L(lang, 'نبذة عنك', 'Bio')}</span><textarea className="mg-input" rows={2} defaultValue={L(lang, 'طالب هندسة، بحب الكورة والتصوير.', 'Engineering student. Football and photography.')} /></label>
        <label className="mg-fl"><span>Instagram</span><input className="mg-input" defaultValue="instagram.com/mostafa" dir="ltr" /></label>
        <label className="mg-fl"><span>Facebook</span><input className="mg-input" defaultValue="facebook.com/mostafa" dir="ltr" /></label>
        <button type="button" className={'mg-up' + (cv ? ' ok' : '')} onClick={() => setCv(true)}><span>{cv ? '' : '↑'}</span>{L(lang, 'السيرة الذاتية (CV)', 'CV / resume')}{cv && <i>CV.pdf</i>}</button>
        <button type="button" className="mg-btn solid wide" onClick={() => setSaved(true)}>{saved ? L(lang, ' اتحفظ', ' Saved') : L(lang, 'حفظ', 'Save')}</button>

        <div className="mg-sec">{L(lang, 'خصوصية رقم التليفون', 'Phone privacy')}</div>
        <div className="mg-toggle">
            <div><b>{L(lang, 'إخفاء رقمي عن الطلبة', 'Hide my phone from students')}</b><span>{hidePhone ? L(lang, 'مخفي عن باقي الطلبة', 'Hidden from other students') : L(lang, 'ظاهر للأصدقاء', 'Visible to friends')}</span></div>
            <button type="button" role="switch" aria-checked={hidePhone} className={'mg-sw' + (hidePhone ? ' on' : '')} onClick={() => setHidePhone(!hidePhone)}><i /></button>
        </div>
        <div className="mg-locknote">{L(lang, 'رقمك دايمًا ظاهر لجروب كليتك وللمنصة، حتى لو أخفيته.', 'Your phone always stays visible to your college group and to the platform, even if hidden.')}</div>
        <div className="mg-special">{L(lang, 'مسار توثيق خاص متاح للمنتقبات.', 'A special verification path is available for niqab-wearing students.')}</div>
    </div>;
}

/* ===== inbox, stories ===== */
type Friend = { k: string; tone: number; ar: string; en: string; story?: { tone: number; ar: string; en: string }; phone: string | null; last: [string, string]; time: string; unread?: boolean; group?: boolean; st?: [string, string]; sc?: string; days?: number; pts?: number };
const FR: Friend[] = [
    { st: ['أونلاين', 'Online'], sc: '#7FC8A0', days: 104, pts: 1240, k: 'yousef', tone: 1, ar: 'يوسف سامي', en: 'Youssef Sami', story: { tone: 1, ar: 'أول يوم في الكلية', en: 'First day on campus' }, phone: '010 1234 5601', last: ['نخرج النهاردة كورنيش؟', 'Corniche tonight?'], time: '2m', unread: true },
    { st: ['في السكشن', 'In a lecture'], sc: '#C6BFAE', days: 12, pts: 210, k: 'mariam', tone: 2, ar: 'مريم خالد', en: 'Mariam Khaled', story: { tone: 2, ar: 'غروب المعادي', en: 'Maadi sunset' }, phone: '011 5550 7722', last: ['تمام هبعتلك المذكرة', 'Sure, I will send the notes'], time: '1h' },
    { st: ['شغال دلوقتي', 'Working now'], sc: '#E3C57B', days: 0, pts: 0, k: 'omar', tone: 3, ar: 'عمر طارق', en: 'Omar Tarek', story: { tone: 3, ar: 'مذاكرة للامتحان', en: 'Studying for the exam' }, phone: null, last: ['شكرا ', 'Thanks '], time: '3h' },
    { st: ['٤٨ عضو', '48 members'], sc: '#9BD4B0', k: 'college', tone: 4, ar: 'جروب الكلية', en: 'College group', phone: null, last: ['مين رايح المحاضرة بكرة؟', 'Who is going to tomorrow\'s lecture?'], time: '5h', unread: true, group: true },
    { k: 'doc', tone: 1, ar: 'د. أحمد سمير', en: 'Dr. Ahmed Samir', phone: null, last: ['السكشن اتأجل للخميس', 'The section moved to Thursday'], time: '1d' },
    { k: 'guard', tone: 3, ar: 'ولي الأمر', en: 'Guardian', phone: null, last: ['وصلت بالسلامة؟', 'Did you arrive safely?'], time: '1d' },
];

export function InboxScreen({ lang, hidePhone, myStory, setMyStory, initial, onClose, myStatus, desktop }: { lang: Lang; hidePhone: boolean; myStory: string | null; setMyStory: (s: string | null) => void; initial: string | null; onClose: () => void; myStatus: string; desktop?: boolean }) {
    const [cur, setCur] = useState<string | null>(initial ?? (desktop ? 'yousef' : null));
    const [view, setView] = useState<string | null>(null);
    const [compose, setCompose] = useState(false);
    const [draft, setDraft] = useState('');
    const [stk, setStk] = useState<Record<string, [number, number]>>({});
    const [snapFor, setSnapFor] = useState<string | null>(null);
    const [txt, setTxt] = useState('');
    const [extra, setExtra] = useState<Record<string, string[]>>({});
    const fr = FR.map(x => ({ ...x, days: stk[x.k]?.[0] ?? x.days, pts: stk[x.k]?.[1] ?? x.pts }));
    const f = fr.find(x => x.k === cur);
    const vf = fr.find(x => x.k === view);

    if (view) {
        const tone = view === 'me' ? 4 : vf!.story!.tone;
        const text = view === 'me' ? (myStory || '') : L(lang, vf!.story!.ar, vf!.story!.en);
        const phone = view === 'me' ? (hidePhone ? null : '010 ••• 0417') : vf!.phone;
        const who = view === 'me' ? L(lang, 'قصتك', 'Your story') : L(lang, vf!.ar, vf!.en);
        return <div className="sc-story" data-tone={tone}>
            <div className="sc-story-top"><span className="sc-av sm" data-tone={tone}>{who.trim()[0]}</span><b>{who}</b><button type="button" onClick={() => setView(null)} aria-label="close"><Ic k="close" /></button></div>
            <div className="sc-story-bar"><i /></div>
            <div className="sc-story-body"><p>{text}</p></div>
            <div className="sc-story-foot">
                <div className="sc-note">{L(lang, 'القصة دي للأصدقاء بس (اللي ضافوك)', 'Friends only (people who added you)')}</div>
                <div className="sc-note">{phone ? (view === 'me' ? L(lang, 'رقمك ظاهر لأصدقائك: ', 'Your phone shows to friends: ') : L(lang, 'رقمه: ', 'Phone: ')) + phone : L(lang, 'الرقم مخفي حسب إعدادات الخصوصية', 'Phone hidden by privacy setting')}</div>
                {view !== 'me' && <button type="button" className="sc-cta" onClick={() => { setView(null); setCur(view); }}>{L(lang, 'افتح الشات', 'Open chat')}</button>}
            </div>
        </div>;
    }

    const renderThread = (f: (typeof fr)[number]) => {
        const msgs = [L(lang, 'ينفع نتقابل قبل المحاضرة بنص ساعة؟', 'Can we meet half an hour before the lecture?'), L(lang, f.last[0], f.last[1]), ...(extra[f.k] || [])];
        const send = () => { if (!txt.trim()) return; setExtra({ ...extra, [f.k]: [...(extra[f.k] || []), txt] }); setTxt(''); };
        return <div className="sc-conv">
            <div className="sc-conv-top">
                <button type="button" className="sc-back" onClick={() => setCur(null)}>{L(lang, '→', '←')}</button>
                <span className="sc-av sm" data-tone={f.tone}>{L(lang, f.ar, f.en).trim()[0]}</span>
                <div className="sc-conv-name"><b>{L(lang, f.ar, f.en)}</b><i>{f.st ? L(lang, f.st[0], f.st[1]) : L(lang, 'آخر ظهور', 'Last seen')}</i></div>
                {!!f.days && <span className={'sc-streak' + (f.days >= 100 ? ' gold' : '')}><Ic k="flame" /> {f.days}</span>}
            </div>
            <div className="sc-streakbar">
                <span>{f.days ? f.days + ' ' + L(lang, 'يوم متواصل · ', 'day streak · ') + f.pts + ' ' + L(lang, 'نقطة', 'pts') : L(lang, 'مفيش سلسلة لسه', 'No streak yet')}</span>
                <button type="button" className="sc-mini" onClick={() => { setStk({ ...stk, [f.k]: [(f.days || 0) + 1, (f.pts || 0) + 10] }); setSnapFor(f.k); }}>{f.days ? L(lang, 'ابعت سناب', 'Send snap') : L(lang, 'ابدأ سلسلة', 'Start streak')}</button>
            </div>
            <div className="sc-msgs">
                <div className="sc-day">{L(lang, 'النهاردة', 'Today')}</div>
                {msgs.map((m, i) => <div key={i} className={'sc-bub' + (i >= 2 ? ' me' : '')}>{m}</div>)}
                <div className="sc-sys">{L(lang, 'الشات محفوظ، والأرقام مخفية عن غير أصدقائك', 'Chat is saved. Numbers stay hidden from non-friends')}</div>
            </div>
            <div className="sc-input">
                <button type="button" className="sc-cam" aria-label={L(lang, 'كاميرا', 'Camera')} onClick={() => setSnapFor(f.k)}><Ic k="camera" size={14} /></button>
                <input value={txt} onChange={e => setTxt(e.target.value)} placeholder={L(lang, 'ابعت رسالة', 'Chat here')} onKeyDown={e => e.key === 'Enter' && send()} />
                <button type="button" className="sc-send" onClick={send} aria-label="send">
                    <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round"><path d="M21.5 3.2L2.8 10.4l6.6 2.6 2.6 6.6z" /><path d="M9.4 13l5.4-5.4" /></svg>
                </button>
            </div>
            {snapFor && <CaptureSheet lang={lang} who={L(lang, (fr.find(x => x.k === snapFor) || fr[0]).ar, (fr.find(x => x.k === snapFor) || fr[0]).en)}
                onClose={() => setSnapFor(null)}
                onSent={() => { setStk({ ...stk, [snapFor]: [(stk[snapFor] ? stk[snapFor][0] : (fr.find(x => x.k === snapFor) || fr[0]).days || 0) + 1, (stk[snapFor] ? stk[snapFor][1] : (fr.find(x => x.k === snapFor) || fr[0]).pts || 0) + 10] }); setSnapFor(null); }} />}
        </div>;
    };

    if (f && !desktop) return renderThread(f);

    return <div className={'sc' + (desktop ? ' sc-split' : '')}>
        <div className="sc-list-pane">
        <div className="sc-top">
            <button type="button" className="sc-back" onClick={onClose}>{L(lang, '→', '←')}</button>
            <b>{L(lang, 'الدردشة', 'Chat')}</b>
            <span className="sc-mystatus"><i />{myStatus}</span>
        </div>
        <div className="sc-stories">
            <button type="button" className="sc-st" onClick={() => (myStory ? setView('me') : setCompose(true))}>
                <span className={'sc-ring' + (myStory ? ' on' : '')}><span className="sc-av" data-tone="4">{myStory ? 'م' : '＋'}</span></span>
                <i>{L(lang, 'قصتك', 'Your story')}</i>
            </button>
            {fr.filter(x => x.story).map(x => <button key={x.k} type="button" className="sc-st" onClick={() => setView(x.k)}>
                <span className="sc-ring on"><span className="sc-av" data-tone={x.tone}>{L(lang, x.ar, x.en).trim()[0]}</span></span>
                <i>{L(lang, x.ar.split(' ')[0], x.en.split(' ')[0])}</i>
                {!!x.days && <em className={'sc-flame' + (x.days >= 100 ? ' gold' : '')}><Ic k="flame" />{x.days}</em>}
            </button>)}
        </div>
        <div className="sc-friends">
            {fr.map(x => <button key={x.k} type="button" className="sc-row" onClick={() => setCur(x.k)}>
                <span className="sc-av" data-tone={x.tone}>{L(lang, x.ar, x.en).trim()[0]}<i className="sc-dot" style={{ background: x.sc }} /></span>
                <div className="sc-row-tx">
                    <b>{L(lang, x.ar, x.en)}
                        {x.days ? <span className={'sc-flame inline' + (x.days >= 100 ? ' gold' : '')}><Ic k="flame" />{x.days}<em>{x.pts}</em></span> : null}
                    </b>
                    <i>{L(lang, x.last[0], x.last[1])} · {x.time}</i>
                </div>
                {x.unread ? <span className="sc-unread" /> : <span className="sc-cam-ic" aria-hidden><Ic k="camera" size={14} /></span>}
            </button>)}
        </div>
        <div className="sc-fnote">{L(lang, 'القصص بتظهر للأصدقاء بس · الأرقام مخفية عن غير أصدقائك', 'Stories are friends only · numbers hidden from non-friends')}</div>
        </div>
        {desktop ? <div className="sc-thread-pane">{f ? renderThread(f) : <div className="sc-empty">{L(lang, 'اختار محادثة من القائمة', 'Pick a conversation')}</div>}</div> : null}
        {compose && <div className="mg-sheet-bg" onClick={() => setCompose(false)}><div className="mg-sheet" onClick={e => e.stopPropagation()}>
            <div className="mg-sheet-t">{L(lang, 'انشر قصة', 'Post a story')}</div>
            <div className="mg-rec-row"><button type="button" className="mg-rec-btn alt">{L(lang, 'صورة', 'Photo')}</button><button type="button" className="mg-rec-btn alt">{L(lang, 'نص', 'Text')}</button></div>
            <input className="mg-input" value={draft} onChange={e => setDraft(e.target.value)} placeholder={L(lang, 'اكتب حاجة للأصدقاء', 'Write something for friends')} />
            <div className="sc-note">{L(lang, 'هتظهر لأصدقائك بس', 'Visible to your friends only')}</div>
            <button type="button" className="mg-btn solid wide" onClick={() => { setMyStory(draft || L(lang, 'صباح الخير يا شلة', 'Good morning crew')); setCompose(false); setDraft(''); }}>{L(lang, 'نشر', 'Post')}</button>
        </div></div>}
    </div>;
}
