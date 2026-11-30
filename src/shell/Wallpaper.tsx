import React from 'react';
import type {WallpaperChoice} from '../core/contracts';

// Original abstract artwork inspired by Ubuntu aubergine and warm coral.
// Not the official Ubuntu wallpaper. No marks, text, grid, or external assets.
export function Wallpaper({choice}:{choice:WallpaperChoice}){return <div className="wallpaper" data-wallpaper={choice} aria-hidden="true">
  {choice==='resolute'&&<svg viewBox="0 0 1600 1000" preserveAspectRatio="xMidYMid slice" focusable="false">
    <defs>
      <linearGradient id="wall-sky" x1="0%" y1="0%" x2="100%" y2="100%"><stop stopColor="#2C001E"/><stop offset=".54" stopColor="#5E2750"/><stop offset="1" stopColor="#AD403B"/></linearGradient>
      <linearGradient id="wall-coral" x1="0%" y1="0%" x2="88%" y2="85%"><stop stopColor="#F4AB82"/><stop offset=".47" stopColor="#E95420"/><stop offset="1" stopColor="#C7472C"/></linearGradient>
      <linearGradient id="wall-fold" x1="5%" y1="95%" x2="95%" y2="0%"><stop stopColor="#2C001E"/><stop offset=".62" stopColor="#5E2750"/><stop offset="1" stopColor="#A84E5E"/></linearGradient>
      <linearGradient id="wall-front" x1="0%" y1="0%" x2="100%" y2="100%"><stop stopColor="#8C3658"/><stop offset="1" stopColor="#3D1235"/></linearGradient>
    </defs>
    <rect width="1600" height="1000" fill="url(#wall-sky)"/>
    <path d="M620 0H1600V1000H1420C1420 720 1205 556 1034 390C900 260 795 114 620 0Z" fill="url(#wall-coral)"/>
    <path d="M0 333C245 118 502 107 761 304C1010 493 1048 825 1600 806V1000H0Z" fill="url(#wall-fold)"/>
    <path d="M0 646C258 429 509 506 738 681C920 820 1104 948 1600 850V1000H0Z" fill="url(#wall-front)"/>
    <path d="M1088 0H1600V505C1416 423 1240 252 1088 0Z" fill="#F7B99B" opacity=".12"/>
  </svg>}
</div>}
