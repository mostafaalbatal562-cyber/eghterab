import React, { useState } from 'react';
import type { Lang } from './i18n';
import { blip } from './sound';
import { IcCheck , Ic } from './icons';

const L = (lang: Lang, ar: string, en: string) => (lang === 'ar' ? ar : en);

/* ===== the hierarchy: university > faculty > department > year > section ===== */
export const SECTION = {
    uni: ['جامعة القاهرة', 'Cairo University'],
    fac: ['كلية طب الأسنان', 'Faculty of Dentistry'],
    dept: ['قسم بيولوجيا الفم', 'Oral Biology'],
    year: ['الفرقة الأولى', 'First year'],
    sec: ['سكشن ٣', 'Section 3'],
    members: 38,
    doctors: ['د. هالة منصور', 'Dr. Hala Mansour'],
};

export type CampusEvent = {
    id: number;
    ar: string;
    en: string;
    kind: 'lecture' | 'section' | 'lab';
    day: number;
    from: string;
    to: string;
    hallAr: string;
    hallEn: string;
    docAr: string;
    docEn: string;
    secAr?: string;
    secEn?: string;
};

/* the timetable that builds itself from what the section group posts */
export const MY_SECTION_EVENTS: CampusEvent[] = [
    { id: 101, ar: 'محاضرة تشريح الأسنان', en: 'Dental anatomy lecture', kind: 'lecture', day: 0, from: '٨:٣٠ ص', to: '١٠:٠٠ ص', hallAr: 'مدرج ٢', hallEn: 'Hall 2', docAr: 'د. هالة منصور', docEn: 'Dr. Hala Mansour' },
    { id: 102, ar: 'سكشن بيولوجيا الفم', en: 'Oral biology section', kind: 'section', day: 0, from: '١٠:٣٠ ص', to: '١٢:٠٠ م', hallAr: 'معمل ٢', hallEn: 'Lab 2', docAr: 'د. أحمد سمير', docEn: 'Dr. Ahmed Samir' },
    { id: 103, ar: 'محاضرة المواد الحيوية', en: 'Dental materials lecture', kind: 'lecture', day: 1, from: '٩:٠٠ ص', to: '١٠:٣٠ ص', hallAr: 'مدرج ١', hallEn: 'Hall 1', docAr: 'د. منى فتحي', docEn: 'Dr. Mona Fathy' },
    { id: 104, ar: 'سكشن تشريح الأسنان', en: 'Dental anatomy section', kind: 'section', day: 2, from: '١١:٠٠ ص', to: '١٢:٣٠ م', hallAr: 'معمل ٤', hallEn: 'Lab 4', docAr: 'د. هالة منصور', docEn: 'Dr. Hala Mansour' },
    { id: 105, ar: 'محاضرة الفسيولوجيا', en: 'Physiology lecture', kind: 'lecture', day: 3, from: '٨:٣٠ ص', to: '١٠:٠٠ ص', hallAr: 'مدرج ٣', hallEn: 'Hall 3', docAr: 'د. طارق عبد الله', docEn: 'Dr. Tarek Abdallah' },
    { id: 106, ar: 'سكشن المواد الحيوية', en: 'Dental materials section', kind: 'section', day: 4, from: '١٠:٠٠ ص', to: '١١:٣٠ ص', hallAr: 'معمل ١', hallEn: 'Lab 1', docAr: 'د. منى فتحي', docEn: 'Dr. Mona Fathy' },
    { id: 107, ar: 'محاضرة الطب الوقائي', en: 'Preventive dentistry lecture', kind: 'lecture', day: 5, from: '٩:٠٠ ص', to: '١٠:٣٠ ص', hallAr: 'مدرج ٢', hallEn: 'Hall 2', docAr: 'د. سلمى رشدي', docEn: 'Dr. Salma Roshdy' },
];

/* the faculty's own official timetable, first year, all sections */
export const FACULTY_TIMETABLE: CampusEvent[] = [
    { id: 201, ar: 'تشريح الأسنان', en: 'Dental anatomy', kind: 'lecture', day: 0, from: '٨:٣٠ ص', to: '١٠:٠٠ ص', hallAr: 'مدرج ٢', hallEn: 'Hall 2', docAr: 'د. هالة منصور', docEn: 'Dr. Hala Mansour', secAr: 'كل السكاشن', secEn: 'All sections' },
    { id: 202, ar: 'بيولوجيا الفم', en: 'Oral biology', kind: 'section', day: 0, from: '١٠:٣٠ ص', to: '١٢:٠٠ م', hallAr: 'معمل ٢', hallEn: 'Lab 2', docAr: 'د. أحمد سمير', docEn: 'Dr. Ahmed Samir', secAr: 'سكشن ٣', secEn: 'Section 3' },
    { id: 203, ar: 'بيولوجيا الفم', en: 'Oral biology', kind: 'section', day: 0, from: '١٠:٣٠ ص', to: '١٢:٠٠ م', hallAr: 'معمل ١', hallEn: 'Lab 1', docAr: 'د. نهى كمال', docEn: 'Dr. Noha Kamal', secAr: 'سكشن ١ و٢', secEn: 'Sections 1 & 2' },
    { id: 204, ar: 'المواد الحيوية', en: 'Dental materials', kind: 'lecture', day: 1, from: '٩:٠٠ ص', to: '١٠:٣٠ ص', hallAr: 'مدرج ١', hallEn: 'Hall 1', docAr: 'د. منى فتحي', docEn: 'Dr. Mona Fathy', secAr: 'كل السكاشن', secEn: 'All sections' },
    { id: 205, ar: 'تشريح الأسنان', en: 'Dental anatomy', kind: 'section', day: 2, from: '١١:٠٠ ص', to: '١٢:٣٠ م', hallAr: 'معمل ٤', hallEn: 'Lab 4', docAr: 'د. هالة منصور', docEn: 'Dr. Hala Mansour', secAr: 'سكشن ٣', secEn: 'Section 3' },
    { id: 206, ar: 'الفسيولوجيا', en: 'Physiology', kind: 'lecture', day: 3, from: '٨:٣٠ ص', to: '١٠:٠٠ ص', hallAr: 'مدرج ٣', hallEn: 'Hall 3', docAr: 'د. طارق عبد الله', docEn: 'Dr. Tarek Abdallah', secAr: 'كل السكاشن', secEn: 'All sections' },
    { id: 207, ar: 'المواد الحيوية', en: 'Dental materials', kind: 'section', day: 4, from: '١٠:٠٠ ص', to: '١١:٣٠ ص', hallAr: 'معمل ١', hallEn: 'Lab 1', docAr: 'د. منى فتحي', docEn: 'Dr. Mona Fathy', secAr: 'سكشن ٣', secEn: 'Section 3' },
    { id: 208, ar: 'الطب الوقائي', en: 'Preventive dentistry', kind: 'lecture', day: 5, from: '٩:٠٠ ص', to: '١٠:٣٠ ص', hallAr: 'مدرج ٢', hallEn: 'Hall 2', docAr: 'د. سلمى رشدي', docEn: 'Dr. Salma Roshdy', secAr: 'كل السكاشن', secEn: 'All sections' },
];

export type SecPost = {
    id: number;
    whoAr: string; whoEn: string;
    roleAr: string; roleEn: string;
    role: 'doctor' | 'admin' | 'rep';
    timeAr: string; timeEn: string;
    textAr: string; textEn: string;
    file?: { name: string; size: string; type: 'pdf' | 'doc' | 'img' };
    pinned?: boolean;
    addedAr?: string; addedEn?: string;
};

export const POSTS: SecPost[] = [
    {
        id: 1, whoAr: 'د. هالة منصور', whoEn: 'Dr. Hala Mansour', roleAr: 'منسّقة المادة · قسم بيولوجيا الفم', roleEn: 'Course coordinator · Oral Biology', role: 'doctor',
        timeAr: 'النهاردة ٨:١٢ ص', timeEn: 'Today 8:12 AM', pinned: true,
        textAr: 'صباح الخير. رفعت محاضرة ٤ (تشريح الأسنان – الجزء التاني) وملف السكشن. راجعوا قبل سكشن السبت، وفيه سكشن إضافي الأحد ١٢ الظهر.',
        textEn: 'Good morning. Lecture 4 (dental anatomy, part two) and the section sheet are uploaded. Review before Saturday, and there is an extra section on Sunday at 12.',
        file: { name: 'محاضرة-٤-تشريح-الأسنان.pdf', size: '٢٫٤ ميجا', type: 'pdf' },
        addedAr: 'اتضاف لجدولك: سكشن إضافي · الأحد ١٢:٠٠ م · معمل ٤',
        addedEn: 'Added to your timetable: extra section · Sunday 12:00 PM · Lab 4',
    },
    {
        id: 2, whoAr: 'إدارة الكلية', whoEn: 'Faculty administration', roleAr: 'شؤون التعليم · كلية طب الأسنان', roleEn: 'Education affairs · Faculty of Dentistry', role: 'admin',
        timeAr: 'أمس ٢:٤٠ م', timeEn: 'Yesterday 2:40 PM',
        textAr: 'جدول الأسبوع الرابع نزل. فيه تغيير في مواعيد سكشن ٣، راجعوا الجدول الرسمي من الكالندر.',
        textEn: 'Week four timetable is published. Section 3 times changed; check the official timetable in the calendar.',
        file: { name: 'جدول-الأسبوع-الرابع.pdf', size: '٤٨٠ كيلو', type: 'pdf' },
        addedAr: 'اتحدّث في جدولك: ٧ مواعيد الأسبوع ده',
        addedEn: 'Your timetable updated: 7 slots this week',
    },
    {
        id: 3, whoAr: 'د. أحمد سمير', whoEn: 'Dr. Ahmed Samir', roleAr: 'مدرّس مساعد · بيولوجيا الفم', roleEn: 'Assistant lecturer · Oral Biology', role: 'doctor',
        timeAr: 'أمس ١١:٠٥ ص', timeEn: 'Yesterday 11:05 AM',
        textAr: 'سكشن ٣ النهاردة في معمل ٢ بدل معمل ٤، عشان الصيانة. نفس الميعاد.',
        textEn: 'Section 3 today is in Lab 2 instead of Lab 4 because of maintenance. Same time.',
        addedAr: 'اتحدّث في جدولك: مكان السكشن بقى معمل ٢',
        addedEn: 'Your timetable updated: section moved to Lab 2',
    },
    {
        id: 4, whoAr: 'مريم خالد', whoEn: 'Mariam Khaled', roleAr: 'مندوبة سكشن ٣', roleEn: 'Section 3 rep', role: 'rep',
        timeAr: 'أمس ٩:٣٠ م', timeEn: 'Yesterday 9:30 PM',
        textAr: 'ملخص سكشن السبت اللي فات + أسئلة الدكتور اللي قال إنها بتيجي في الامتحان.',
        textEn: 'Summary of last Saturday\u2019s section plus the questions the doctor said would come in the exam.',
        file: { name: 'ملخص-سكشن-٣.docx', size: '٣٢٠ كيلو', type: 'doc' },
    },
];

const FILE_IC: Record<'pdf' | 'doc' | 'img', string> = { pdf: 'PDF', doc: 'DOC', img: 'IMG' };

export function SectionGroup({ lang, onOpenCalendar, onOpenFaculty }: { lang: Lang; onOpenCalendar: () => void; onOpenFaculty: () => void }) {
    const [got, setGot] = useState<number[]>([]);
    const [toast, setToast] = useState('');
    const download = (p: SecPost) => {
        setGot(g => (g.includes(p.id) ? g : [...g, p.id]));
        setToast(L(lang, 'الملف اتحمّل على جهازك (نسخة تجريبية، الملف وهمي).', 'File saved to your device (demo build, the file is mock).'));
        blip('toggle');
    };
    return <div className="mg-screen cp-screen">
        <div className="cp-head">
            <div className="cp-crumb">
                <span>{L(lang, SECTION.uni[0], SECTION.uni[1])}</span><i>›</i>
                <span>{L(lang, SECTION.fac[0], SECTION.fac[1])}</span><i>›</i>
                <span>{L(lang, SECTION.dept[0], SECTION.dept[1])}</span><i>›</i>
                <span>{L(lang, SECTION.year[0], SECTION.year[1])}</span><i>›</i>
                <b>{L(lang, SECTION.sec[0], SECTION.sec[1])}</b>
            </div>
            <div className="cp-title">{L(lang, 'جروب سكشن ٣', 'Section 3 group')}<span className="cp-ver">{L(lang, 'موثّق', 'Verified')}</span></div>
            <div className="cp-meta">{L(lang, '٣٨ طالب · د. هالة منصور منسّقة المادة · إدارة الكلية', '38 students · Dr. Hala Mansour coordinates · faculty admin')}</div>
            <div className="cp-cta">
                <button type="button" className="cp-btn on" onClick={onOpenCalendar}>{L(lang, 'جدولي', 'My timetable')}</button>
                <button type="button" className="cp-btn" onClick={onOpenFaculty}>{L(lang, 'جدول الكلية', 'Faculty timetable')}</button>
            </div>
        </div>
        <div className="cp-auto">{L(lang, 'أي محاضرة أو سكشن بينزل هنا بيتضاف في الكالندر لوحده، ومش محتاج تعمل حاجة.', 'Any lecture or section posted here lands in your calendar by itself, nothing to do.')}</div>
        {POSTS.map(p => <div key={p.id} className={'cp-post' + (p.pinned ? ' pin' : '')}>
            <div className="cp-post-h">
                <span className={'cp-av ' + p.role}>{L(lang, p.whoAr, p.whoEn).trim()[0]}</span>
                <div>
                    <b>{L(lang, p.whoAr, p.whoEn)}{p.pinned ? <span className="cp-pin">{L(lang, 'مثبّت', 'Pinned')}</span> : null}</b>
                    <i>{L(lang, p.roleAr, p.roleEn)}</i>
                </div>
                <span className="cp-time">{L(lang, p.timeAr, p.timeEn)}</span>
            </div>
            <p className="cp-text">{L(lang, p.textAr, p.textEn)}</p>
            {p.file && <div className="cp-file">
                <span className={'cp-ft ' + p.file.type}>{FILE_IC[p.file.type]}</span>
                <div className="cp-fx"><b>{p.file.name}</b><i>{p.file.size}</i></div>
                <button type="button" className={'cp-dl' + (got.includes(p.id) ? ' done' : '')} onClick={() => download(p)}>
                    {got.includes(p.id) ? L(lang, 'اتحمّل ', 'Saved ') : L(lang, 'تحميل', 'Download')}
                </button>
            </div>}
            {p.addedAr && <div className="cp-added"><span><IcCheck size={12} /></span>{L(lang, p.addedAr!, p.addedEn!)}</div>}
        </div>)}
        {toast && <div className="cp-toast">{toast}</div>}
        <div className="cp-foot">{L(lang, 'الملفات والإشعارات هنا وهمية للعرض، والجدول مبني على نفس البوستات.', 'Files and notifications here are mock for the demo; the timetable is built from the same posts.')}</div>
    </div>;
}
