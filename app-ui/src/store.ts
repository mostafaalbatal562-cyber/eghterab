import { useEffect, useState } from 'react';

export const KEY = 'eg-admin-v3';
const ARD = '٠١٢٣٤٥٦٧٨٩';
export const num = (n: number, lang: string) => (lang === 'ar' ? String(n).replace(/[0-9]/g, (d) => ARD[+d]) : String(n));
export const kfmt = (n: number, lang: string) => (n >= 1000 ? num(Math.round(n / 100) / 10, lang) + (lang === 'ar' ? ' ألف' : 'k') : num(n, lang));

export type Price = { id: string; ar: string; en: string; v: number; unit: string };
export type Item = { id: string; kind: string; title: string; body: string; meta: string; aud: string; by?: string };
export type U = { id: string; name: string; role: 'student' | 'doctor' | 'client' | 'owner'; ver: 'verified' | 'pending' | 'none'; score: number; status: 'active' | 'suspended' | 'blocked' | 'banned'; joined: string; seen: string; act: string[] };
export type Ver = { id: string; name: string; kind: 'student' | 'doctor' | 'client'; doc: string; uni: string; score: number; note: string };
export type Lst = { id: string; title: string; area: string; price: string; owner: string; ownerOk: boolean };
export type Rep = { id: string; kind: 'post' | 'comment' | 'media' | 'chat'; who: string; reason: string; sev: 'low' | 'med' | 'high'; text: string; target: string; when: string; state: 'open' | 'removed' | 'approved' | 'blurred' | 'escalated' };
export type Sos = { id: string; who: string; where: string; when: string; notified: string[]; done: boolean };
export type Log = { id: string; who: string; what: string; target: string; when: string };
export type Sec = { id: string; kind: string; detail: string; when: string; sev: 'low' | 'med' | 'high' };
export type Tax = { unis: string[]; facs: string[]; depts: string[]; years: string[]; secs: string[] };
export type Sys = { api: number; login: number; post: number; reg: 'open' | 'invite' | 'closed'; invite: boolean; maint: boolean; ai: number; health: number };
export type Store = { prices: Price[]; items: Item[]; users: U[]; vers: Ver[]; lists: Lst[]; reps: Rep[]; sos: Sos[]; logs: Log[]; secs: Sec[]; tax: Tax; flags: Record<string, boolean>; sys: Sys };

export type Tab = 'overview' | 'users' | 'mod' | 'verify' | 'listings' | 'content' | 'prices' | 'sections' | 'system' | 'audit' | 'stats';

export const KINDS: [string, string, string][] = [
    ['post', 'بوست في الفيد', 'Feed post'],
    ['announcement', 'إعلان عام', 'Announcement'],
    ['section', 'بوست سكشن', 'Section post'],
    ['restaurant', 'مطعم', 'Restaurant'],
    ['listing', 'إعلان سكن', 'Housing listing'],
    ['activity', 'نشاط', 'Activity'],
    ['reel', 'ريل', 'Reel'],
];

export const FLAGS: [string, string, string][] = [
    ['housing', 'سوق السكن', 'Housing market'],
    ['market', 'ماركت المستلزمات', 'Supplies market'],
    ['food', 'الأكل البيتي', 'Home food'],
    ['reels', 'الريلز', 'Reels'],
    ['rafeeq', 'رفيق (المرشد)', 'Rafeeq guide'],
    ['sos', 'زرار SOS', 'SOS button'],
    ['streaks', 'الستريك', 'Streaks'],
    ['budget', 'ميزانية الطالب', 'Student budget'],
];

export const ROLE: Record<U['role'], [string, string]> = {
    student: ['طالب', 'Student'],
    doctor: ['دكتور', 'Doctor'],
    client: ['عميل', 'Client'],
    owner: ['مالك سكن', 'Owner'],
};

export const DEFAULTS: Store = {
    prices: [
        { id: 'p1', ar: 'اشتراك الطالب', en: 'Student subscription', v: 50, unit: 'ج.م' },
        { id: 'p2', ar: 'اشتراك الفريلانسر', en: 'Freelancer subscription', v: 120, unit: 'ج.م' },
        { id: 'p3', ar: 'اشتراك العميل', en: 'Client subscription', v: 200, unit: 'ج.م' },
        { id: 'p4', ar: 'عمولة إعلان سكن (مالك)', en: 'Owner listing fee', v: 50, unit: 'ج.م' },
        { id: 'p5', ar: 'فتح تواصل طالب', en: 'Student unlock fee', v: 20, unit: 'ج.م' },
        { id: 'p6', ar: 'رسوم نشر بوست', en: 'Post fee', v: 10, unit: 'ج.م' },
        { id: 'p7', ar: 'تأمين السكن (ديبوزيت)', en: 'Housing deposit', v: 300, unit: 'ج.م' },
        { id: 'p8', ar: 'عمولة الأكل البيتي', en: 'Home-cook fee', v: 15, unit: '%' },
        { id: 'p9', ar: 'عمولة الرحلات', en: 'Ride commission', v: 10, unit: '%' },
    ],
    items: [
        { id: 'c1', kind: 'post', title: 'مذاكرة جماعية قبل الفاينل', body: 'مين يحب نذاكر فيزيا ٢ في المكتبة بكرة؟', meta: 'من ٣ ساعات', aud: '' },
        { id: 'c2', kind: 'announcement', title: 'الجدول الجديد نزل', body: 'راجعوا جدول السكشن قبل يوم الاتنين.', meta: 'من يوم', aud: '' },
        { id: 'c3', kind: 'section', title: 'إعلان سكشن: مراجعة قبل المحاضرة', body: 'مراجعة سريعة قبل محاضرة بكرة في قاعة ٣.', meta: 'من يومين', aud: 'القاهرة · طب الأسنان · قسم جراحة الفم · الفرقة الثانية · سكشن ٢' },
        { id: 'c4', kind: 'restaurant', title: 'كشري التحرير', body: 'أكل بيتي قريب من المدينة الجامعية.', meta: '٤.٦', aud: 'الجيزة · الدقي' },
        { id: 'c5', kind: 'listing', title: 'شقة ٢ غرف · الدقي', body: 'قريبة من المترو، مفروشة.', meta: '٤٬٥٠٠ ج.م', aud: 'الجيزة · الدقي' },
        { id: 'c6', kind: 'activity', title: 'يوم ترفيهي في الأهرامات', body: 'رحلة للطلاب الجدد يوم الجمعة.', meta: 'الجمعة', aud: '' },
        { id: 'c7', kind: 'reel', title: 'جولة في الحرم الجامعي', body: 'دقيقة واحدة تلف بيك الكلية.', meta: '١٢ ألف مشاهدة', aud: '' },
    ],
    users: [
        { id: 'u1', name: 'مريم خالد', role: 'student', ver: 'verified', score: 82, status: 'active', joined: 'سبتمبر ٢٠٢٥', seen: 'من ٤ دقايق', act: ['نشرت بوست', 'حجزت درس', 'بعتت SOS'] },
        { id: 'u2', name: 'يوسف سامي', role: 'student', ver: 'verified', score: 91, status: 'active', joined: 'أكتوبر ٢٠٢٥', seen: 'من نص ساعة', act: ['أضاف سكن', 'شات مع ٣ طلاب'] },
        { id: 'u3', name: 'د. أحمد منصور', role: 'doctor', ver: 'pending', score: 91, status: 'active', joined: 'نوفمبر ٢٠٢٥', seen: 'من ساعتين', act: ['رفع ترخيص', 'نشر إعلان'] },
        { id: 'u4', name: 'سلمى فؤاد', role: 'client', ver: 'pending', score: 64, status: 'active', joined: 'نوفمبر ٢٠٢٥', seen: 'امبارح', act: ['بعتت طلب سكن'] },
        { id: 'u5', name: 'عمر طارق', role: 'student', ver: 'none', score: 41, status: 'suspended', joined: 'أكتوبر ٢٠٢٥', seen: 'من ٣ أيام', act: ['بلاغين عليه'] },
        { id: 'u6', name: 'هالة سمير', role: 'doctor', ver: 'verified', score: 88, status: 'active', joined: 'يوليو ٢٠٢٥', seen: 'من ٥ دقايق', act: ['فتحت عيادة'] },
        { id: 'u7', name: 'كريم فتحي', role: 'owner', ver: 'verified', score: 79, status: 'active', joined: 'أغسطس ٢٠٢٥', seen: 'من يوم', act: ['٣ إعلانات سكن'] },
        { id: 'u8', name: 'أحمد شعبان', role: 'student', ver: 'none', score: 22, status: 'banned', joined: 'سبتمبر ٢٠٢٥', seen: 'من أسبوع', act: ['٤ بلاغات'] },
    ],
    vers: [
        { id: 'v1', name: 'مريم خالد', kind: 'student', doc: 'كارنيه الكلية ٢٠٢٦.pdf', uni: 'القاهرة · طب الأسنان', score: 82, note: 'الاسم مطابق' },
        { id: 'v2', name: 'د. أحمد منصور', kind: 'doctor', doc: 'شهادة التخرج + ترخيص النقابة.pdf', uni: 'القاهرة · باطنة', score: 91, note: 'الترخيص ساري' },
        { id: 'v3', name: 'سلمى فؤاد', kind: 'client', doc: 'بطاقة الرقم القومي.jpg', uni: '—', score: 64, note: 'الصورة واضحة' },
        { id: 'v4', name: 'عمر طارق', kind: 'student', doc: 'إثبات قيد ٢٠٢٦.pdf', uni: 'عين شمس · هندسة', score: 77, note: 'بانتظار مراجعة القيد' },
    ],
    lists: [
        { id: 'l1', title: 'شقة ٢ غرف · الدقي', area: 'الجيزة · الدقي', price: '٤٬٥٠٠ ج.م', owner: 'محمد عبد الله', ownerOk: true },
        { id: 'l2', title: 'سكن طالبات · فيصل', area: 'الجيزة · فيصل', price: '٢٬٨٠٠ ج.م', owner: 'سامية رشاد', ownerOk: false },
        { id: 'l3', title: 'استوديو مفروش · المهندسين', area: 'الجيزة · المهندسين', price: '٦٬٢٠٠ ج.م', owner: 'كريم فتحي', ownerOk: true },
    ],
    reps: [
        { id: 'r1', kind: 'post', who: 'يوسف سامي', reason: 'إعلان مكرر', sev: 'low', text: 'إعلان سكن مكرر ٤ مرات في نفس الجروب', target: 'جروب السكن', when: 'من ٢٢ دقيقة', state: 'open' },
        { id: 'r2', kind: 'chat', who: 'مجهول', reason: 'مضايقة', sev: 'high', text: '', target: 'درشة خاصة', when: 'من ساعة', state: 'open' },
        { id: 'r3', kind: 'media', who: 'سلمى فؤاد', reason: 'صورة مضللة', sev: 'med', text: 'صورة شقة مش بتاعة الإعلان', target: 'سوق السكن', when: 'من ٣ ساعات', state: 'open' },
        { id: 'r4', kind: 'comment', who: 'أحمد شعبان', reason: 'كلام غير لائق', sev: 'high', text: 'تعليق على بوست المذاكرة', target: 'بوست · مريم خالد', when: 'أمس', state: 'open' },
    ],
    sos: [
        { id: 's1', who: 'مريم خالد', where: 'المهندسين · شارع جامعة الدول', when: 'من ١٤ دقيقة', notified: ['الأمن الجامعي', 'أخوها يوسف', 'الأدمن'], done: false },
        { id: 's2', who: 'عمر طارق', where: 'فيصل · محطة المترو', when: 'أمس ١١:٤٠ م', notified: ['الأدمن', 'زميل سكن'], done: false },
    ],
    logs: [
        { id: 'g1', who: 'مصطفى (أدمن)', what: 'وافق على توثيق', target: 'د. هالة سمير', when: 'امبارح ٦:٢٠ م' },
        { id: 'g2', who: 'مصطفى (أدمن)', what: 'عدّل سعر', target: 'اشتراك الطالب', when: 'امبارح ٥:٤٠ م' },
        { id: 'g3', who: 'مصطفى (أدمن)', what: 'وقف حساب', target: 'عمر طارق', when: 'من يومين' },
    ],
    secs: [
        { id: 'e1', kind: 'login-fail', detail: '٥ محاولات دخول فاشلة على حساب أدمن', when: 'من ساعتين', sev: 'high' },
        { id: 'e2', kind: 'ip-block', detail: 'حجب IP بعد ٢٠ محاولة', when: 'امبارح', sev: 'med' },
        { id: 'e3', kind: 'role-change', detail: 'ترقية حساب لمشرف سكشن', when: 'من ٣ أيام', sev: 'low' },
    ],
    tax: {
        unis: ['القاهرة', 'عين شمس', 'الإسكندرية'],
        facs: ['طب الأسنان', 'الهندسة', 'التجارة'],
        depts: ['قسم جراحة الفم', 'قسم التقويم', 'قسم المواد'],
        years: ['الفرقة الأولى', 'الفرقة الثانية', 'الفرقة الثالثة'],
        secs: ['سكشن ١', 'سكشن ٢', 'سكشن ٣'],
    },
    flags: { housing: true, market: true, food: true, reels: true, rafeeq: true, sos: true, streaks: true, budget: true },
    sys: { api: 120, login: 8, post: 30, reg: 'invite', invite: true, maint: false, ai: 65, health: 99 },
};

export const clone = <T,>(v: T): T => JSON.parse(JSON.stringify(v)) as T;

export function load(): Store {
    try {
        const raw = localStorage.getItem(KEY);
        if (!raw) return clone(DEFAULTS);
        const p = JSON.parse(raw) as Partial<Store>;
        return { ...clone(DEFAULTS), ...p, tax: { ...clone(DEFAULTS.tax), ...(p.tax || {}) }, flags: { ...clone(DEFAULTS.flags), ...(p.flags || {}) }, sys: { ...clone(DEFAULTS.sys), ...(p.sys || {}) } };
    } catch (e) {
        return clone(DEFAULTS);
    }
}


let cur: Store | null = null;
const subs = new Set<() => void>();
export function getStore(): Store { if (!cur) cur = load(); return cur; }
export function setStore(next: Store) { cur = next; try { localStorage.setItem(KEY, JSON.stringify(next)); } catch (e) { /* ignore */ } subs.forEach((f) => f()); }
export function useStore(): Store {
    const [, force] = useState(0);
    useEffect(() => { const f = () => force((x) => x + 1); subs.add(f); return () => { subs.delete(f); }; }, []);
    return getStore();
}
