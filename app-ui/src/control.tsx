import React, { useEffect, useState } from 'react';
import type { Lang } from './i18n';
import { Ic } from './icons';
import { AdminScreen } from './Admin';

export function ControlApp() {
    const [lang, setLang] = useState<Lang>('ar');
    const [theme, setTheme] = useState<'dark' | 'light'>('dark');
    useEffect(() => {
        document.documentElement.dataset.theme = theme;
        document.documentElement.lang = lang;
        document.title = lang === 'ar' ? 'اغتراب · لوحة التحكم' : 'Eghterab Control';
    }, [theme, lang]);
    return <div className="dt-app ctrl-root" dir={lang === 'ar' ? 'rtl' : 'ltr'}>
        <div className="ctrl-bar">
            <span className="ctrl-brand"><span className="ctrl-logo"><Ic k="shield" size={15} /></span>
                <span className="ctrl-name">Eghterab Control<i>{lang === 'ar' ? 'لوحة تحكم اغتراب' : 'Control panel'}</i></span></span>
            <div className="ctrl-tools">
                <button type="button" className="ctrl-btn" onClick={() => setLang(lang === 'ar' ? 'en' : 'ar')}>{lang === 'ar' ? 'EN' : 'عربي'}</button>
                <button type="button" className="ctrl-btn" onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')} aria-label="theme"><Ic k={theme === 'dark' ? 'star' : 'bolt'} size={13} /></button>
            </div>
        </div>
        <div className="ctrl-body"><AdminScreen lang={lang} onBack={() => { /* standalone */ }} onAnnounce={() => { /* store handles it */ }} /></div>
    </div>;
}
