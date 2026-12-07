import React, { useState } from 'react';
import { blip } from './sound';

export type Theme = 'dark' | 'light';
const KEY = 'eg-theme';

export function getTheme(): Theme {
    try { const v = localStorage.getItem(KEY); return v === 'light' ? 'light' : 'dark'; } catch { return 'dark'; }
}
export function applyTheme(t: Theme) {
    document.documentElement.dataset.theme = t;
    document.documentElement.style.colorScheme = t;
    try { localStorage.setItem(KEY, t); } catch { /* private mode */ }
}
export function useTheme(): [Theme, (t: Theme) => void] {
    const [theme, set] = useState<Theme>(() => { const t = getTheme(); applyTheme(t); return t; });
    const setTheme = (t: Theme) => { applyTheme(t); set(t); };
    return [theme, setTheme];
}

const Sun = () => <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" aria-hidden="true"><circle cx="12" cy="12" r="4.2" /><path d="M12 3v2.2M12 18.8V21M3 12h2.2M18.8 12H21M5.6 5.6l1.6 1.6M16.8 16.8l1.6 1.6M18.4 5.6l-1.6 1.6M7.2 16.8l-1.6 1.6" /></svg>;
const Moon = () => <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" aria-hidden="true"><path d="M20 14.5A8.2 8.2 0 019.5 4 8.5 8.5 0 1020 14.5z" /></svg>;

export function ThemeSwitch({ theme, setTheme, cls, label }: { theme: Theme; setTheme: (t: Theme) => void; cls: string; label: string }) {
    return <div className={cls} role="group" aria-label={label}>
        <button type="button" className={theme === 'light' ? 'on' : ''} aria-pressed={theme === 'light'} aria-label={label} title={label} onClick={() => { blip('toggle'); setTheme('light'); }}><Sun /></button>
        <button type="button" className={theme === 'dark' ? 'on' : ''} aria-pressed={theme === 'dark'} aria-label={label} title={label} onClick={() => { blip('toggle'); setTheme('dark'); }}><Moon /></button>
    </div>;
}
