import React, { useEffect, useState } from 'react';
import type { Lang } from './i18n';
import { blip } from './sound';

const L = (lang: Lang, ar: string, en: string) => (lang === 'ar' ? ar : en);

/* Snapchat-style capture: red shutter for photo, blue for video, preview, then a mock snap */
export function CaptureSheet({ lang, who, onClose, onSent }: { lang: Lang; who: string; onClose: () => void; onSent: () => void }) {
    const [mode, setMode] = useState<'photo' | 'video'>('photo');
    const [shot, setShot] = useState<null | 'photo' | 'video'>(null);
    const [rec, setRec] = useState(0);

    useEffect(() => {
        if (shot || mode !== 'video') return;
        const t = setInterval(() => setRec(r => (r >= 100 ? 0 : r + 4)), 60);
        return () => clearInterval(t);
    }, [mode, shot]);

    const shutter = () => {
        blip('toggle');
        setShot(mode);
        if (mode === 'video') setRec(0);
    };

    return <div className="mg-sheet-bg cap-bg" onClick={onClose}>
        <div className="cap-sheet" onClick={e => e.stopPropagation()}>
            <div className="cap-top">
                <button type="button" className="cap-x" onClick={onClose} aria-label={L(lang, 'إغلاق', 'Close')}>
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round"><path d="M6 6l12 12M18 6L6 18" /></svg>
                </button>
                <div className="cap-to">{L(lang, 'سناب لـ ', 'Snap to ')}<b>{who}</b></div>
            </div>

            <div className={'cap-frame' + (shot ? ' shot' : '') + (mode === 'video' ? ' video' : '')}>
                <div className="cap-scene" />
                {shot && <div className="cap-preview">
                    <span className="cap-tag">{shot === 'video' ? L(lang, 'فيديو · ٠:٠٣', 'Video · 0:03') : L(lang, 'صورة', 'Photo')}</span>
                    <span className="cap-cap">{L(lang, 'جاهز للإرسال', 'Ready to send')}</span>
                </div>}
                {!shot && mode === 'video' && <div className="cap-rec"><i style={{ width: rec + '%' }} /></div>}
            </div>

            {!shot && <div className="cap-modes" role="group" aria-label={L(lang, 'نوع اللقطة', 'Capture type')}>
                <button type="button" className={mode === 'photo' ? 'on photo' : ''} aria-pressed={mode === 'photo'} onClick={() => setMode('photo')}>
                    <i className="cap-dot photo" />{L(lang, 'صورة', 'Photo')}
                </button>
                <button type="button" className={mode === 'video' ? 'on video' : ''} aria-pressed={mode === 'video'} onClick={() => setMode('video')}>
                    <i className="cap-dot video" />{L(lang, 'فيديو', 'Video')}
                </button>
            </div>}

            <div className="cap-controls">
                {!shot && <button type="button" className={'cap-shutter ' + mode} onClick={shutter} aria-label={L(lang, 'التقط', 'Capture')}><span /></button>}
                {shot && <>
                    <button type="button" className="cap-retake" onClick={() => setShot(null)}>{L(lang, 'تاني', 'Retake')}</button>
                    <button type="button" className="cap-send" onClick={() => { blip('sent'); onSent(); }}>{L(lang, 'ابعت السناب', 'Send snap')}</button>
                </>}
            </div>
            <div className="cap-hint">{shot ? L(lang, 'هيتحسب في السلسلة', 'Counts toward the streak') : L(lang, 'كاميرا تجريبية · مش بترفع صورة حقيقية', 'Mock camera · nothing is uploaded')}</div>
        </div>
    </div>;
}
