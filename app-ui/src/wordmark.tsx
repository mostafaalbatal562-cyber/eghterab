import React from 'react';

/* English wordmark: custom-spaced lettering with a mauve to blue vertical gradient.
   Each letter is its own span so the reveal can stagger. */
export function Wordmark({ size = 20, animate = false, cls = '' }: { size?: number; animate?: boolean; cls?: string }) {
    const word = 'Eghterab';
    return <span className={'wm' + (animate ? ' wm-in' : '') + (cls ? ' ' + cls : '')} style={{ fontSize: size }} aria-label="Eghterab" role="img">
        {word.split('').map((ch, i) => <i key={i} style={animate ? { animationDelay: (i * 55) + 'ms' } : undefined}>{ch}</i>)}
    </span>;
}
