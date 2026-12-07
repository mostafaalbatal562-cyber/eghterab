/* The one seam between the demo's own screens and the real backend. */
const TK = 'eg-live-token';

export const API = (typeof window !== 'undefined' && (window as any).EGHTERAB_API) || '';

export const tok = (): string => { try { return localStorage.getItem(TK) || ''; } catch { return ''; } };
export const setTok = (t: string): void => { try { if (t) localStorage.setItem(TK, t); else localStorage.removeItem(TK); } catch { /* private mode */ } };

export async function api(path: string, opts: { method?: string; body?: any; token?: string } = {}): Promise<any> {
    const token = opts.token !== undefined ? opts.token : tok();
    const res = await fetch(API + path, {
        method: opts.method || 'GET',
        headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: 'Bearer ' + token } : {}) },
        body: opts.body === undefined ? undefined : JSON.stringify(opts.body),
    });
    const data = await res.json().catch(() => ({} as any));
    if (!res.ok) {
        const e: any = new Error(data.error || 'http_' + res.status);
        e.code = data.error;
        e.status = res.status;
        e.data = data;
        throw e;
    }
    return data;
}

export const rel = (iso: string, lang: string): string => {
    const t = Date.parse(iso);
    if (!Number.isFinite(t)) return '';
    const m = Math.max(0, Math.round((Date.now() - t) / 60000));
    if (m < 1) return lang === 'ar' ? 'دلوقتي' : 'now';
    if (m < 60) return lang === 'ar' ? `${m} دقيقة` : `${m}m`;
    const h = Math.round(m / 60);
    if (h < 24) return lang === 'ar' ? `${h} ساعة` : `${h}h`;
    const d = Math.round(h / 24);
    return lang === 'ar' ? `${d} يوم` : `${d}d`;
};
