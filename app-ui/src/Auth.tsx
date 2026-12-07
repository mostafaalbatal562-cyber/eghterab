import { Ic } from './icons';
import React, { useState } from 'react';
import type { Lang } from './i18n';
import { api, setTok } from './api';

const L = (lang: Lang, ar: string, en: string) => (lang === 'ar' ? ar : en);
type Kind = 'student' | 'doctor' | 'client';
type Step = 'login' | 'type' | 'form' | 'pending' | 'email' | 'pw';

export function AppLogo({ size = 64 }: { size?: number }) {
    return <div className="mg-logo" style={{ width: size, height: size, fontSize: size * 0.5 }}>غ</div>;
}
function Partner({ ar, en }: { ar: string; en: string }) {
    return <div className="mg-partner"><b>{ar}</b><span>{en}</span></div>;
}

export function AuthFlow({ lang, onDone }: { lang: Lang; onDone: () => void }) {
    const [step, setStep] = useState<Step>('login');
    const [kind, setKind] = useState<Kind>('student');
    const [done, setDone] = useState<Record<string, boolean>>({});
    const [newPw, setNewPw] = useState('');
    const [id, setId] = useState('');
    const [pw, setPw] = useState('');
    const [busy, setBusy] = useState(false);
    const [err, setErr] = useState('');
    const [f, setF] = useState<Record<string, string>>({});
    const msg = (code: string) => {
        const M: Record<string, [string, string]> = {
            bad_credentials: ['الرقم أو كلمة السر غلط', 'Wrong number or password'],
            account_banned: ['الحساب موقوف', 'This account is banned'],
            account_suspended: ['الحساب موقوف مؤقتًا', 'This account is suspended'],
            instance_full: ['النسخة كاملة، مفيش أماكن جديدة', 'This instance is full'],
            phone_taken: ['الرقم مسجل قبل كده', 'That number is already registered'],
            email_taken: ['الإيميل مسجل قبل كده', 'That email is already registered'],
            identity_taken: ['في حساب بنفس الاسم والكلية', 'An account already has that name and college'],
            invalid_phone: ['رقم التليفون مش مظبوط', 'That phone number is not valid'],
            invalid_email: ['الإيميل مش مظبوط', 'That email is not valid'],
            invalid_name: ['اكتب الاسم بالكامل', 'Enter the full name'],
            weak_password: ['كلمة السر ٨ حروف على الأقل', 'Password needs at least 8 characters'],
        };
        const v = M[code] || ['حصلت مشكلة، جرب تاني', 'Something went wrong, try again'];
        return L(lang, v[0], v[1]);
    };
    const signIn = async () => {
        setBusy(true); setErr('');
        try {
            const r = await api('/api/auth/login', { method: 'POST', body: { identifier: id.trim(), password: pw } });
            if (r.verify_required) { setErr(L(lang, 'لازم تأكد الإيميل الأول.', 'Confirm your email first.')); return; }
            setTok(r.token); onDone();
        } catch (e: any) { setErr(msg(e.code || '')); } finally { setBusy(false); }
    };
    const register = async () => {
        setBusy(true); setErr('');
        try {
            const r = await api('/api/auth/register', { method: 'POST', body: {
                name: (f.n || '').trim(), phone: (f.p || '').trim(), email: (f.em || '').trim(), password: f.pw || '',
                uni: (f.c || '').trim(), college: (f.c || '').trim(), year: (f.sc || '').trim(),
            } });
            if (r.token) { setTok(r.token); onDone(); }
            else setErr(L(lang, 'اتعمل الحساب، بس محتاج تأكيد الإيميل.', 'Account created, but it needs email confirmation.'));
        } catch (e: any) { setErr(msg(e.code || '')); } finally { setBusy(false); }
    };
    const back = (s: Step) => <button type="button" className="mg-auth-back" onClick={() => setStep(s)}>{L(lang, '→ رجوع', '← Back')}</button>;

    if (step === 'login') return <div className="mg-screen pr">
        <div className="pr-line" aria-hidden />
        <div className="pr-top">
            <span className="pr-year">{L(lang, '٢٠٢٦', '2026')}</span>
            <span className="pr-city">{L(lang, 'القاهرة', 'CAIRO')}</span>
        </div>
        <div className="pr-hero">
            <h1 className="pr-word">{L(lang, 'اغتراب', 'Eghterab')}</h1>
            <p className="pr-lead">{L(lang, 'كل حاجة محتاجها في غربتك، موثّقة وقريبة منك.', 'Everything you need away from home. Verified, and close to you.')}</p>
        </div>
        <div className="pr-form">
            <label className="pr-field"><span>{L(lang, 'رقم الدخول', 'Login ID')}</span><input inputMode="tel" autoComplete="username" value={id} onChange={e => setId(e.target.value)} /></label>
            <label className="pr-field"><span>{L(lang, 'كلمة السر', 'Password')}</span><input type="password" autoComplete="current-password" value={pw} onChange={e => setPw(e.target.value)} onKeyDown={e => { if (e.key === 'Enter') signIn(); }} /></label>
            <button type="button" className="pr-cta" disabled={busy} onClick={signIn}>{L(lang, 'دخول', 'Sign in')}<em>→</em></button>
            {err && <div className="pr-err">{err}</div>}
            <button type="button" className="pr-alt" onClick={() => setStep('type')}>{L(lang, 'حساب جديد', 'Create account')}</button>
        </div>
        <div className="pr-foot">{L(lang, 'نسخة التشغيل · حسابك الحقيقي', 'Live instance · your real account')}</div>
    </div>;

    if (step === 'type') {
        const types: [Kind, string, string, string, string][] = [
            ['student', L(lang, 'ط', 'S'), L(lang, 'طالب', 'Student'), L(lang, 'بطاقة جامعة وصورة وفيديو تحقق', 'College card, photo and verification video'), ''],
            ['doctor', L(lang, 'د', 'D'), L(lang, 'دكتور / أستاذ', 'Doctor / Professor'), L(lang, 'هيئة التدريس، بكود الكلية', 'Faculty, with a college code'), ''],
            ['client', L(lang, 'ع', 'C'), L(lang, 'عميل / مقدّم خدمة', 'Client / service provider'), L(lang, 'سكن، أكل، أي خدمة للطلبة', 'Housing, food, any student service'), ''],
        ];
        return <div className="mg-screen mg-auth">
            {back('login')}
            <div className="mg-hello">{L(lang, 'اختار نوع حسابك', 'Choose your account type')}</div>
            <div className="mg-sub pad">{L(lang, 'التسجيل صارم وكل حساب بيتراجع من الفريق', 'Sign-up is strict and every account is reviewed by our team')}</div>
            {types.map(([k, ic, n, s]) => <button key={k} type="button" className="mg-type" onClick={() => { setKind(k); setDone({}); setStep('form'); }}>
                <div className="mg-ad-ic">{ic}</div><div className="mg-ad-tx"><div className="mg-ad-t">{n}</div><div className="mg-ad-s">{s}</div></div></button>)}
        </div>;
    }

    if (step === 'form') {
        const T = (k: string, a: string, e: string, v = '') => <label key={k} className="mg-fl"><span>{L(lang, a, e)}</span><input className="mg-input" value={f[k] ?? v} onChange={ev => setF({ ...f, [k]: ev.target.value })} /></label>;
        const U = (k: string, a: string, e: string, ic = '') => <button key={k} type="button" className={'mg-up' + (done[k] ? ' ok' : '')} onClick={() => setDone({ ...done, [k]: true })}>
            <span>{done[k] ? '' : ic}</span>{L(lang, a, e)}{done[k] && <i>{L(lang, 'تم الرفع', 'Uploaded')}</i>}</button>;
        let fields: React.ReactNode[] = []; let ups: [string, string, string, string?][] = [];
        if (kind === 'student') {
            fields = [T('n', 'الاسم بالكامل', 'Full name', L(lang, 'مصطفى البتال', 'Mostafa Albatal')), T('c', 'اسم الكلية', 'College', L(lang, 'جامعة القاهرة، هندسة', 'Cairo University, Engineering')), T('sc', 'كود / رقم الطالب', 'College / student code', 'CU-2026-0417'), T('p', 'رقم تليفونك', 'Your phone', '01x xxxx xxxx'), T('g', 'رقم ولي الأمر', 'Guardian phone', '01x xxxx xxxx'), T('em', 'الإيميل', 'Email', ''), T('pw', 'كلمة السر (٨ حروف على الأقل)', 'Password (8+ characters)', '')];
            ups = [['cid', 'صورة كارنيه الكلية', 'College ID card photo'], ['ph', 'صورتك الشخصية (إجباري)', 'Personal photo (required)', ''], ['id', 'صورة البطاقة', 'National ID photo'], ['vid', 'فيديو لنفسك من كل الزوايا (إجباري)', 'Video of yourself from all angles (required)', '']];
        } else if (kind === 'doctor') {
            fields = [T('n', 'الاسم بالكامل', 'Full name', L(lang, 'د. أحمد سمير', 'Dr. Ahmed Samir')), T('c', 'الكلية اللي بتشتغل فيها', 'College you work at', L(lang, 'جامعة القاهرة، هندسة', 'Cairo University, Engineering')), T('sc', 'الكود الخاص بهيئة التدريس', 'Faculty code', 'FAC-8841'), T('p', 'رقم تليفونك', 'Your phone', '01x xxxx xxxx'), T('em', 'الإيميل', 'Email', ''), T('pw', 'كلمة السر (٨ حروف على الأقل)', 'Password (8+ characters)', '')];
            ups = [['ph', 'صورتك الشخصية', 'Personal photo', ''], ['id', 'صورة البطاقة', 'National ID photo'], ['cid', 'كارنيه هيئة التدريس', 'Faculty ID card']];
        } else {
            fields = [T('n', 'الاسم بالكامل', 'Full name', L(lang, 'محمود علي', 'Mahmoud Ali')), T('b', 'اسم النشاط', 'Business name', L(lang, 'سكن الأمل للطلبة', 'Al Amal Student Housing')), T('p', 'رقم تليفونك', 'Your phone', '01x xxxx xxxx'), T('a', 'العنوان', 'Address', L(lang, 'المعادي، القاهرة', 'Maadi, Cairo')), T('em', 'الإيميل', 'Email', ''), T('pw', 'كلمة السر (٨ حروف على الأقل)', 'Password (8+ characters)', '')];
            ups = [['id', 'صورة البطاقة', 'National ID photo'], ['ph', 'صورتك الشخصية', 'Personal photo', '']];
        }
        const kinds = [['housing', 'سكن', 'Housing'], ['food', 'أكل', 'Food'], ['other', 'أي خدمة', 'Anything else']];
        const ok = ups.every(u => done[u[0]]);
        return <div className="mg-screen mg-auth">
            {back('type')}
            <div className="mg-hello">{kind === 'student' ? L(lang, 'تسجيل طالب', 'Student sign-up') : kind === 'doctor' ? L(lang, 'تسجيل دكتور', 'Doctor sign-up') : L(lang, 'تسجيل عميل', 'Client sign-up')}</div>
            <div className="mg-sub pad">{L(lang, 'بيانات تجريبية جاهزة، ارفع المستندات المطلوبة', 'Demo data is prefilled, upload the required documents')}</div>
            {fields}
            {kind === 'client' && <div className="mg-fl"><span>{L(lang, 'نوع العميل', 'Client type')}</span><div className="mg-chips">{kinds.map(([k, a, e]) => <button key={k} type="button" className={'mg-chip' + (done['k_' + k] ? ' on' : '')} onClick={() => setDone({ ...done, ['k_' + k]: !done['k_' + k] })}>{L(lang, a, e)}</button>)}</div></div>}
            {ups.map(u => U(u[0], u[1], u[2], u[3]))}
            <button type="button" className="mg-btn solid wide" disabled={!ok || busy} style={!ok ? { opacity: .45 } : undefined} onClick={register}>{L(lang, 'إنشاء الحساب', 'Create account')}</button>
            {err && <div className="pr-err">{err}</div>}
            {!ok && <div className="mg-ph-note">{L(lang, 'لازم ترفع كل المستندات', 'All documents are required')}</div>}
        </div>;
    }

    if (step === 'pending') return <div className="mg-screen mg-auth mg-center">
        <div className="mg-spin" />
        <div className="mg-hello">{L(lang, 'طلبك قيد المراجعة', 'Your request is under review')}</div>
        <div className="mg-sub pad">{L(lang, 'فريقنا بيراجع مستنداتك. هيوصلك إيميل لما يتم القبول.', 'Our team is reviewing your documents. You will get an email when approved.')}</div>
        <button type="button" className="mg-btn wide" onClick={() => setStep('email')}>{L(lang, 'تجربة: الفريق وافق', 'Demo: team approves')}</button>
    </div>;

    if (step === 'email') return <div className="mg-screen mg-auth">
        <div className="mg-mail">
            <div className="mg-mail-h"><AppLogo size={30} /><div><b>{L(lang, 'اغتراب', 'Eghterab')}</b><span>noreply@eghterab.app</span></div></div>
            <div className="mg-mail-s">{L(lang, 'تم قبول حسابك ', 'Your account is accepted ')}</div>
            <p>{L(lang, 'أهلاً بيك. فريقنا راجع بياناتك ووافق على حسابك. دي بيانات الدخول:', 'Welcome. Our team reviewed your data and approved your account. Your login details:')}</p>
            <div className="mg-cred"><span>ID</span><b>EG-2026-04417</b></div>
            <div className="mg-cred"><span>{L(lang, 'كلمة السر', 'Password')}</span><b>Xk7-2m9Q</b></div>
            <p className="mg-ph-note">{L(lang, 'تقدر تغير كلمة السر بعد أول دخول.', 'You can change the password after your first login.')}</p>
        </div>
        <button type="button" className="mg-btn solid wide" onClick={() => setStep('pw')}>{L(lang, 'سجّل دخول', 'Log in')}</button>
    </div>;

    return <div className="mg-screen mg-auth">
        <div className="mg-hello">{L(lang, 'غيّر كلمة السر', 'Change your password')}</div>
        <div className="mg-sub pad">{L(lang, 'اختار كلمة سر جديدة بدل المؤقتة', 'Pick a new password instead of the temporary one')}</div>
        <input className="mg-input" type="password" value={newPw} onChange={e => setNewPw(e.target.value)} placeholder={L(lang, 'كلمة السر الجديدة', 'New password')} />
        <button type="button" className="mg-btn solid wide" onClick={onDone}>{newPw ? L(lang, 'حفظ وادخل', 'Save and enter') : L(lang, 'تخطي دلوقتي', 'Skip for now')}</button>
    </div>;
}

/* ===== floating chat bubble + circles panel ===== */
type Msg = { me?: boolean; t: string };
const CONVOS = [
    { k: 'college', ic: '', c: '#9BD4B0', ar: 'جروب الكلية', en: 'College group', m: [{ t: 'ولاد مين رايح المحاضرة بكرة؟' }, { me: true, t: 'أنا هروح' }] as Msg[], men: [{ t: 'Who is going to tomorrow\'s lecture?' }, { me: true, t: 'I am going' }] as Msg[] },
    { k: 'friend', ic: '', c: '#7FC8A0', ar: 'يوسف (صديق)', en: 'Youssef (friend)', m: [{ t: 'نخرج النهاردة كورنيش؟' }] as Msg[], men: [{ t: 'Corniche tonight?' }] as Msg[] },
    { k: 'class', ic: '', c: '#E3C57B', ar: 'زملاء الدفعة', en: 'Classmates', m: [{ t: 'مين معاه مذكرة الفيزياء؟' }] as Msg[], men: [{ t: 'Who has the physics notes?' }] as Msg[] },
    { k: 'doc', ic: '', c: '#C6BFAE', ar: 'د. أحمد سمير', en: 'Dr. Ahmed Samir', m: [{ t: 'السكشن اتأجل للخميس' }] as Msg[], men: [{ t: 'The section moved to Thursday' }] as Msg[] },
    { k: 'guard', ic: '', c: '#E0938B', ar: 'ولي الأمر', en: 'Guardian', m: [{ t: 'وصلت بالسلامة؟' }] as Msg[], men: [{ t: 'Did you arrive safely?' }] as Msg[] },
];
export function ChatBubble({ lang, open, setOpen }: { lang: Lang; open: boolean; setOpen: (o: boolean) => void }) {
    const [cur, setCur] = useState<string | null>(null);
    const [extra, setExtra] = useState<Record<string, Msg[]>>({});
    const [txt, setTxt] = useState('');
    const c = CONVOS.find(x => x.k === cur);
    const send = () => { if (!c || !txt.trim()) return; setExtra({ ...extra, [c.k]: [...(extra[c.k] || []), { me: true, t: txt }] }); setTxt(''); };
    return <>
        {!open && <button type="button" className="mg-fab" aria-label={L(lang, 'الشات', 'Chats')} onClick={() => setOpen(true)}><span><Ic k="chat" /></span><i>3</i></button>}
        {open && <div className="mg-sheet-bg mg-chat-bg" onClick={() => { setOpen(false); setCur(null); }}>
            <div className="mg-chatpanel" onClick={e => e.stopPropagation()}>
                {!c ? <>
                    <div className="mg-sheet-t">{L(lang, 'محادثاتك', 'Your chats')}</div>
                    <div className="mg-circles">{CONVOS.map(x => <button key={x.k} type="button" onClick={() => setCur(x.k)}>
                        <span className="mg-circle" style={{ borderColor: x.c, boxShadow: `0 0 14px ${x.c}66` }}>{x.ic}</span><em>{L(lang, x.ar, x.en)}</em></button>)}</div>
                </> : <>
                    <div className="mg-conv-h"><button type="button" onClick={() => setCur(null)}>{L(lang, '→', '←')}</button><span className="mg-circle sm" style={{ borderColor: c.c }}>{c.ic}</span><b>{L(lang, c.ar, c.en)}</b></div>
                    <div className="mg-msgs">{[...(lang === 'ar' ? c.m : c.men), ...(extra[c.k] || [])].map((m, i) => <div key={i} className={'mg-msg' + (m.me ? ' me' : '')}>{m.t}</div>)}</div>
                    <div className="mg-conv-in"><input className="mg-input" value={txt} onChange={e => setTxt(e.target.value)} placeholder={L(lang, 'اكتب رسالة', 'Type a message')} onKeyDown={e => e.key === 'Enter' && send()} /><button type="button" className="mg-mini" onClick={send}>{L(lang, 'ابعت', 'Send')}</button></div>
                </>}
            </div>
        </div>}
    </>;
}
