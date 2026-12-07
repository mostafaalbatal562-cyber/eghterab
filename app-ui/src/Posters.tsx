import React from 'react';

/* Drawn post scenes, one per tone. Bold shapes so they read at phone size. */
export function PostScene({ tone }: { tone: number }) {
    const t = ((tone - 1) % 3 + 3) % 3;
    if (t === 0) return <Lecture />;
    if (t === 1) return <Street />;
    return <Desk />;
}

const Lecture = () => <svg className="ig-scene" viewBox="0 0 320 400" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
    <defs>
        <linearGradient id="lecWall" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#22303F" /><stop offset="1" stopColor="#0E1319" /></linearGradient>
        <linearGradient id="lecScreen" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#E8DCC2" /><stop offset="1" stopColor="#C9B79A" /></linearGradient>
        <radialGradient id="lecGlow" cx="0.5" cy="0.34" r="0.6"><stop offset="0" stopColor="#F3E4C6" stopOpacity="0.55" /><stop offset="1" stopColor="#F3E4C6" stopOpacity="0" /></radialGradient>
    </defs>
    <rect width="320" height="400" fill="url(#lecWall)" />
    <rect width="320" height="400" fill="url(#lecGlow)" />
    <rect x="52" y="52" width="216" height="122" rx="6" fill="url(#lecScreen)" opacity="0.95" />
    <g fill="#5C6A72" opacity="0.85">
        <rect x="66" y="72" width="86" height="7" rx="3.5" /><rect x="66" y="88" width="140" height="7" rx="3.5" />
        <rect x="66" y="104" width="112" height="7" rx="3.5" /><rect x="66" y="120" width="64" height="7" rx="3.5" />
        <rect x="66" y="142" width="150" height="5" rx="2.5" />
    </g>
    <g fill="#0B0F14">
        <path d="M0 400V286h320v114z" />
        {[0, 1, 2].map(r => [0, 1, 2, 3, 4].map(c => <rect key={`${r}${c}`} x={12 + c * 62} y={250 + r * 52} width="46" height="34" rx="6" fill="#161C24" />))}
    </g>
    <g fill="#C1702C" opacity="0.9"><circle cx="35" cy="267" r="4" /><circle cx="221" cy="319" r="4" /><circle cx="97" cy="371" r="4" /></g>
    <rect x="0" y="0" width="320" height="400" fill="#0B0F14" opacity="0.06" />
</svg>;

const Street = () => <svg className="ig-scene" viewBox="0 0 320 400" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
    <defs>
        <linearGradient id="stSky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#3A2E44" /><stop offset="0.55" stopColor="#6E4A38" /><stop offset="1" stopColor="#1A1319" /></linearGradient>
        <radialGradient id="stSun" cx="0.5" cy="0.5" r="0.5"><stop offset="0" stopColor="#E9A45C" /><stop offset="1" stopColor="#E9A45C" stopOpacity="0" /></radialGradient>
    </defs>
    <rect width="320" height="400" fill="url(#stSky)" />
    <circle cx="214" cy="196" r="96" fill="url(#stSun)" opacity="0.7" />
    <circle cx="214" cy="196" r="26" fill="#F0C083" />
    <g fill="#161018">
        <rect x="0" y="150" width="52" height="250" /><rect x="60" y="196" width="44" height="204" />
        <rect x="232" y="168" width="40" height="232" /><rect x="280" y="132" width="40" height="268" />
        <path d="M0 400V330h320v70z" />
    </g>
    <g fill="#F3E4C6" opacity="0.55">
        <rect x="12" y="182" width="12" height="16" rx="2" /><rect x="30" y="182" width="12" height="16" rx="2" />
        <rect x="248" y="200" width="12" height="16" rx="2" /><rect x="292" y="164" width="12" height="16" rx="2" />
    </g>
    <g stroke="#0E0B11" strokeWidth="3" strokeLinecap="round">
        <path d="M118 400V296" /><path d="M150 400V282" /><path d="M182 400V306" />
    </g>
    <g fill="#0E0B11"><circle cx="118" cy="288" r="7" /><circle cx="150" cy="274" r="7" /><circle cx="182" cy="298" r="7" /></g>
    <rect x="0" y="330" width="320" height="70" fill="#0B080D" opacity="0.75" />
    <path d="M0 352h320" stroke="#C1702C" strokeWidth="2" opacity="0.35" strokeDasharray="14 18" />
</svg>;

const Desk = () => <svg className="ig-scene" viewBox="0 0 320 400" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
    <defs>
        <linearGradient id="dkRoom" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#1B2230" /><stop offset="1" stopColor="#0B0E13" /></linearGradient>
        <linearGradient id="dkLamp" x1="0" y1="0" x2="0.4" y2="1"><stop offset="0" stopColor="#F6E7C4" stopOpacity="0.9" /><stop offset="1" stopColor="#F6E7C4" stopOpacity="0" /></linearGradient>
    </defs>
    <rect width="320" height="400" fill="url(#dkRoom)" />
    <path d="M196 40l84 210-170 60z" fill="url(#dkLamp)" opacity="0.55" />
    <g fill="#0A0D12"><path d="M0 400V268h320v132z" /></g>
    <g>
        <rect x="36" y="286" width="96" height="14" rx="3" fill="#C9B79A" opacity="0.9" />
        <rect x="44" y="270" width="86" height="14" rx="3" fill="#7A6488" />
        <rect x="52" y="254" width="72" height="14" rx="3" fill="#3E5F84" />
    </g>
    <g>
        <rect x="150" y="300" width="120" height="72" rx="6" fill="#1D2733" stroke="#2E3A4C" strokeWidth="2" />
        <rect x="162" y="312" width="96" height="48" rx="3" fill="#2B3A4C" />
        <g fill="#C1702C" opacity="0.75"><rect x="170" y="322" width="34" height="4" rx="2" /><rect x="170" y="332" width="52" height="4" rx="2" /><rect x="170" y="342" width="26" height="4" rx="2" /></g>
    </g>
    <g><path d="M252 268l18-58" stroke="#2E3A4C" strokeWidth="6" strokeLinecap="round" /><path d="M232 208h44l-10 34h-24z" fill="#F3E4C6" opacity="0.92" /><rect x="240" y="268" width="30" height="8" rx="4" fill="#2E3A4C" /></g>
    <circle cx="282" cy="286" r="14" fill="#C1702C" opacity="0.9" />
    <path d="M296 274c10 0 10 24 0 24" stroke="#C1702C" strokeWidth="4" fill="none" opacity="0.9" />
</svg>;
