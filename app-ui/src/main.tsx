import React from 'react';
import { createRoot } from 'react-dom/client';
import { FileRouter } from '@instinct/files';
import { App } from './App';
import { ControlApp } from './control';
import { ThemeSwitch, useTheme } from './theme';
import './style.css';

function Shell() {
    const [theme, setTheme] = useTheme();
    return <>
        <div className="file-theme"><ThemeSwitch theme={theme} setTheme={setTheme} cls="th-lang" label="Theme" /></div>
        <App />
    </>;
}

const control = typeof location !== 'undefined' && location.hash.indexOf('control') >= 0;
const root = createRoot(document.getElementById('root')!);
root.render(control ? <ControlApp /> : <FileRouter><Shell /></FileRouter>);
