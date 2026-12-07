import { Ic } from './icons';
import React, { useState } from 'react';
import { fmtNum, dirFor, type Lang } from './i18n';
import type { HState } from './Housing';

const ar = {
    title: 'جروب الكلية', backAria: 'رجوع',
    steps: ['بياناتك', 'كود الكلية'],
    q0: 'سجّل بياناتك', h0: 'الاسم ومكان سكنك والكلية. بتساعدنا نوريك الطلبة القريبين منك.',
    fName: 'الاسم بالكامل', fNameVal: 'مصطفى البتال',
    fHome: 'محافظتك ومنطقتك الأصلية', fHomeVal: 'السيدة زينب، القاهرة',
    fExpat: 'المنطقة اللي ساكن فيها دلوقتي (غربة)', fExpatVal: 'المعادي',
    fUni: 'الجامعة / الكلية',
    unis: ['جامعة القاهرة', 'جامعة بني سويف', 'جامعة عين شمس', 'جامعة حلوان', 'جامعة الإسكندرية', 'الجامعة الأمريكية'],
    next: 'التالي',
    q1: 'ادخل كود الكلية', h1: 'الكود بتديهولك الكلية نفسها. من غيره مش هتدخل جروب الكلية.',
    codePh: 'اكتب الكود', demo: 'كود تجريبي للعرض: CU-2026', bad: 'الكود غلط، راجع مع الكلية', join: 'ادخل الجروب',
    code: 'CU-2026',
    members: (n: string) => `${n} عضو موثّق`,
    official: 'موثّقة رسميًا',
    tabs: ['قريبين مني', 'من منطقتي', 'جنب مكان غربتي'],
    sub: ['طلبة حواليك دلوقتي', 'طلبة من منطقتك الأصلية', 'طلبة في مناطق قريبة من مكان غربتك'],
    add: 'ضيف صاحب', sent: ' اتبعت الطلب', friends: (n: string) => `${n} أصحاب`,
    go: 'خططوا لنشاط مع أصحابك في «يلا بينا»', goBtn: 'افتح يلا بينا',
    away: (d: string) => `على بعد ${d}`,
    m: 'متر', km: 'كم',
    near: [['يوسف سامي', 'المعادي'], ['مريم خالد', 'المعادي'], ['عمر طارق', 'دار السلام'], ['نور هاني', 'المعادي'], ['كريم علي', 'زهراء المعادي'], ['سلمى أحمد', 'المعادي'], ['زياد محمود', 'المعادي'], ['هنا ياسر', 'دار السلام'], ['ليلى حسن', 'المعادي'], ['آدم سمير', 'زهراء المعادي']],
    dist: [['آية رضا', 'السيدة زينب'], ['محمد عادل', 'السيدة زينب'], ['رنا فؤاد', 'السيدة زينب'], ['علي مصطفى', 'السيدة زينب'], ['فرح وائل', 'السيدة زينب'], ['حازم خالد', 'السيدة زينب'], ['دعاء سعيد', 'السيدة زينب'], ['تامر نبيل', 'السيدة زينب'], ['جنى عماد', 'السيدة زينب'], ['بلال ماجد', 'السيدة زينب']],
    exp: [['مروان شريف', 'حلوان'], ['ريم أشرف', 'البساتين'], ['إياد جمال', 'المعصرة'], ['ملك ياسين', 'طرة'], ['سيف الدين', 'حلوان'], ['جميلة عمرو', 'البساتين'], ['أنس وليد', 'المعصرة'], ['ياسمين طه', 'طرة'], ['هشام رأفت', 'حلوان'], ['لينا فتحي', 'البساتين']],
};
type D = typeof ar;
const en: D = {
    title: 'College group', backAria: 'Back',
    steps: ['Your details', 'College code'],
    q0: 'Register your details', h0: 'Your name, where you live and your college. It helps us show the students near you.',
    fName: 'Full name', fNameVal: 'Mostafa Albatal',
    fHome: 'Your home governorate and district', fHomeVal: 'Sayeda Zeinab, Cairo',
    fExpat: 'Where you live now (away from home)', fExpatVal: 'Maadi',
    fUni: 'University / college',
    unis: ['Cairo University', 'Beni Suef University', 'Ain Shams University', 'Helwan University', 'Alexandria University', 'The American University in Cairo'],
    next: 'Next',
    q1: 'Enter the college code', h1: 'The college itself gives you the code. Without it you cannot enter the college group.',
    codePh: 'Type the code', demo: 'Demo code for the presentation: CU-2026', bad: 'Wrong code, check with your college', join: 'Enter the group',
    code: 'CU-2026',
    members: (n: string) => `${n} verified members`,
    official: 'Officially verified',
    tabs: ['Near me', 'My district', 'Near my expat area'],
    sub: ['Students around you right now', 'Students from your home district', 'Students in areas close to where you live away from home'],
    add: 'Add friend', sent: ' Request sent', friends: (n: string) => `${n} friends`,
    go: 'Plan an activity with your friends in Yalla Bina', goBtn: 'Open Yalla Bina',
    away: (d: string) => `${d} away`,
    m: 'm', km: 'km',
    near: [['Youssef Sami', 'Maadi'], ['Mariam Khaled', 'Maadi'], ['Omar Tarek', 'Dar El Salam'], ['Nour Hany', 'Maadi'], ['Karim Ali', 'Zahraa El Maadi'], ['Salma Ahmed', 'Maadi'], ['Ziad Mahmoud', 'Maadi'], ['Hana Yasser', 'Dar El Salam'], ['Laila Hassan', 'Maadi'], ['Adam Samir', 'Zahraa El Maadi']],
    dist: [['Aya Reda', 'Sayeda Zeinab'], ['Mohamed Adel', 'Sayeda Zeinab'], ['Rana Fouad', 'Sayeda Zeinab'], ['Ali Mostafa', 'Sayeda Zeinab'], ['Farah Wael', 'Sayeda Zeinab'], ['Hazem Khaled', 'Sayeda Zeinab'], ['Doaa Saeed', 'Sayeda Zeinab'], ['Tamer Nabil', 'Sayeda Zeinab'], ['Jana Emad', 'Sayeda Zeinab'], ['Bilal Maged', 'Sayeda Zeinab']],
    exp: [['Marwan Sherif', 'Helwan'], ['Reem Ashraf', 'Basatin'], ['Eyad Gamal', 'Maasara'], ['Malak Yassin', 'Tora'], ['Seif Eldin', 'Helwan'], ['Gamila Amr', 'Basatin'], ['Anas Walid', 'Maasara'], ['Yasmin Taha', 'Tora'], ['Hesham Raafat', 'Helwan'], ['Lina Fathy', 'Basatin']],
};
const dd: Record<Lang, D> = { ar, en };

export function CollegeFlow({ lang, hs, setHs, onClose, onGoYalla }: { lang: Lang; hs: HState; setHs: (s: HState) => void; onClose: () => void; onGoYalla: () => void }) {
    const d = dd[lang];
    const [name, setName] = useState(d.fNameVal);
    const [home, setHome] = useState(d.fHomeVal);
    const [expat, setExpat] = useState(d.fExpatVal);
    const [uniIdx, setUniIdx] = useState(0);
    const [stage, setStage] = useState(0);
    const [code, setCode] = useState('');
    const [bad, setBad] = useState(false);
    const [tab, setTab] = useState(0);
    const back = <button type="button" className="mg-back" onClick={stage === 1 && !hs.joined ? () => setStage(0) : onClose}>{lang === 'ar' ? '→' : '←'}</button>;

    if (!hs.joined) {
        const tryCode = () => {
            if (code.trim().toUpperCase() === ar.code) { setHs({ ...hs, joined: true, profile: { name, home, expat, uni: String(uniIdx) } }); }
            else setBad(true);
        };
        return <div className="mg-screen">
            <div className="mg-vhead">{back}<div className="mg-vtitle">{d.title}</div><span className="mg-vstep">{fmtNum(stage + 1, lang)} / {fmtNum(2, lang)}</span></div>
            <div className="mg-vsteps">{d.steps.map((s, i) => <div key={s} className={'mg-vseg' + (i < stage ? ' past' : i === stage ? ' now' : '')}><i /><span>{s}</span></div>)}</div>
            {stage === 0 && <div className="mg-vbody">
                <div className="mg-vq">{d.q0}</div><div className="mg-vhint">{d.h0}</div>
                <label className="mg-flabel">{d.fName}</label><input className="mg-search" value={name} onChange={(e) => setName(e.target.value)} />
                <label className="mg-flabel">{d.fHome}</label><input className="mg-search" value={home} onChange={(e) => setHome(e.target.value)} />
                <label className="mg-flabel">{d.fExpat}</label><input className="mg-search" value={expat} onChange={(e) => setExpat(e.target.value)} />
                <label className="mg-flabel">{d.fUni}</label>
                <div className="mg-chipwrap">{d.unis.map((u, i) => <button key={u} type="button" className={'mg-chip' + (uniIdx === i ? ' on' : '')} onClick={() => setUniIdx(i)}>{u}</button>)}</div>
                <button type="button" className={'mg-btn solid wide mg-vnext' + (name.trim() && home.trim() && expat.trim() ? '' : ' off')} onClick={() => { if (name.trim() && home.trim() && expat.trim()) setStage(1); }}>{d.next}</button>
            </div>}
            {stage === 1 && <div className="mg-vbody">
                <div className="mg-vq">{d.q1}</div><div className="mg-vhint">{d.h1}</div>
                <div className="mg-demo-pill">{d.demo}</div>
                <input className="mg-search mg-code" dir="ltr" placeholder={d.codePh} value={code} onChange={(e) => { setCode(e.target.value); setBad(false); }} onKeyDown={(e) => { if (e.key === 'Enter') tryCode(); }} />
                {bad && <div className="mg-code-bad">{d.bad}</div>}
                <button type="button" className={'mg-btn solid wide mg-vnext' + (code.trim() ? '' : ' off')} onClick={() => { if (code.trim()) tryCode(); }}>{d.join}</button>
            </div>}
        </div>;
    }

    const lists = [d.near, d.dist, d.exp];
    const base = [[120, 80], [3, 6], [2, 3]]; // near: meters, district: km, expat: km
    const rows = lists[tab].map(([n, a], i) => {
        const id = `${tab}-${i}`;
        const meters = tab === 0 ? base[0][0] + i * 85 : 0;
        const km = tab === 1 ? 4 + (i % 5) + i * 0.7 : 1.5 + i * 0.6;
        const distTxt = tab === 0 ? `${fmtNum(meters, lang)} ${d.m}` : `${fmtNum(Math.round(km * 10) / 10, lang).replace('.', lang === 'ar' ? '٫' : '.')} ${d.km}`;
        return { id, n, a, distTxt };
    });
    const toggle = (id: string) => { if (!hs.friends.includes(id)) setHs({ ...hs, friends: [...hs.friends, id] }); };
    return <div className="mg-screen">
        <div className="mg-vhead">{back}<div className="mg-vtitle">{dd[lang].unis[Number(hs.profile.uni)]}</div></div>
        <div className="mg-uni-card" style={{ marginBottom: 12 }}>
            <div className="mg-uni-badge">{lang === 'ar' ? 'ق' : 'C'}</div>
            <div><div className="mg-uni-name">{d.title}</div><div className="mg-gold-badge">{d.official}</div><div className="mg-uni-sub">{d.members(fmtNum(4820, lang))} · {d.friends(fmtNum(hs.friends.length, lang))}</div></div>
        </div>
        <div className="mg-seg3">{d.tabs.map((x, i) => <button key={x} type="button" className={i === tab ? 'on' : ''} onClick={() => setTab(i)}>{x}</button>)}</div>
        <div className="mg-sub pad">{d.sub[tab]}{tab === 2 ? ` · ${hs.profile.expat}` : tab === 1 ? ` · ${hs.profile.home}` : ''}</div>
        {rows.map((r) => {
            const fr = hs.friends.includes(r.id);
            return <div key={r.id} className="mg-person">
                <span className="mg-person-av">{r.n[0]}</span>
                <div className="mg-person-info"><b>{r.n}</b><i>{r.a} · {d.away(r.distTxt)}</i></div>
                <button type="button" className={'mg-add' + (fr ? ' on' : '')} onClick={() => toggle(r.id)}>{fr ? d.sent : d.add}</button>
            </div>;
        })}
        {hs.friends.length > 0 && <div className="mg-go-card"><span>{d.go}</span><button type="button" className="mg-btn solid" onClick={onGoYalla}>{d.goBtn}</button></div>}
    </div>;
}
