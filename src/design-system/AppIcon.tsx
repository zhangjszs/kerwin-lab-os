import React from 'react';
import type {IconName} from '../core/contracts';

// Original Suru-inspired artwork; shared 64px canvas and identical squircle silhouette.
// No downloaded SVGs, external requests, icon fonts or asset paths.
const silhouette='M19 3H45C56 3 61 8 61 19V45C61 56 56 61 45 61H19C8 61 3 56 3 45V19C3 8 8 3 19 3Z';
type Artwork={top:string;bottom:string;glyph:React.ReactNode};
const artwork:Partial<Record<IconName,Artwork>>={
  grid:{top:'#82476C',bottom:'#4B163B',glyph:<>
    <path d="M12 30 32 13 52 30" stroke="#3F1534" strokeWidth="4" strokeLinejoin="round" fill="none" transform="translate(0 1.5)"/>
    <path d="M12 29 32 12 52 29 48 34 32 20 16 34Z" fill="#FFF7F0"/>
    <path d="M19 30 32 20 45 30V49H19Z" fill="#F4E6EF"/>
    <path d="M28 35H36V49H28Z" fill="#68324F"/>
    <path d="M39 15H45V23L39 18Z" fill="#FFF7F0"/>
    <path d="M17 49H47" stroke="#36122D" strokeOpacity=".35" strokeWidth="2"/>
  </>},
  folder:{top:'#FAE2C8',bottom:'#CB9A79',glyph:<>
    <path d="M9 19Q9 16 12 16H25L30 21H51Q54 21 54 24V47Q54 50 51 50H12Q9 50 9 47Z" fill="#A93817"/>
    <path d="M10 20Q10 17 13 17H25L30 22H51Q53 22 53 24V45H10Z" fill="#E95420"/>
    <path d="M13 25H51V34H13Z" fill="#FFE8CF"/>
    <path d="M9 29Q9 26 12 26H52Q56 26 55 30L52 48Q51 51 48 51H13Q10 51 9 48Z" fill="#C74720"/>
    <path d="M10 29Q10 27 13 27H52Q54 27 54 29L51 46Q51 48 48 48H13Q11 48 11 46Z" fill="#E95420"/>
    <path d="M13 28H51" stroke="#FFB18B" strokeWidth="1.5" strokeLinecap="round"/>
  </>},
  flask:{top:'#71639E',bottom:'#352B65',glyph:<>
    <path d="M12 15H52V49H12Z" fill="#272449" opacity=".8"/>
    <path d="M18 20V43H48" fill="none" stroke="#BEB4E4" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"/>
    <path d="M19 35C24 35 24 23 30 23S36 39 42 39 47 28 51 28" fill="none" stroke="#FFF2E5" strokeWidth="3" strokeLinecap="round"/>
    <circle cx="30" cy="23" r="2.4" fill="#FFAC81"/>
    <circle cx="42" cy="39" r="2.4" fill="#FFAC81"/>
  </>},
  note:{top:'#DAD5CE',bottom:'#A29C94',glyph:<>
    <path d="M16 11H39L49 21V52H16Q12 52 12 48V15Q12 11 16 11Z" fill="#6E6963" opacity=".42" transform="translate(0 1)"/>
    <path d="M16 10H39L49 20V50H16Q13 50 13 47V13Q13 10 16 10Z" fill="#FFFDF7"/>
    <path d="M39 10V20H49Z" fill="#D3CEC6"/>
    <path d="M20 25H41M20 31H41M20 37H34M20 43H30" stroke="#827B74" strokeWidth="2" strokeLinecap="round"/>
    <path d="M35 10H43V28L39 25 35 28Z" fill="#E95420"/>
  </>},
  terminal:{top:'#575354',bottom:'#2D272B',glyph:<>
    <rect x="10" y="13" width="44" height="39" rx="5" fill="#1E1B1D"/>
    <path d="M10 18Q10 13 15 13H49Q54 13 54 18V22H10Z" fill="#6F676B"/>
    <circle cx="16" cy="17.5" r="1.4" fill="#F1DCD6"/>
    <path d="M19 29 26 35 19 41M33 41H45" stroke="#F6F5F4" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" fill="none"/>
  </>},
  settings:{top:'#D4D0CA',bottom:'#8C8883',glyph:<>
    <path d="M27 12H37L38.5 19 43 21.5 50 19 55 28 50 33 50 37 55 42 50 50 43 47.5 38.5 50 37 56H27L25.5 50 21 47.5 14 50 9 42 14 37V33L9 28 14 19 21 21.5 25.5 19Z" fill="#6D6862" transform="translate(0 -1)"/>
    <path d="M27 10H37L38.5 17 43 19.5 50 17 55 26 50 31 50 35 55 40 50 48 43 45.5 38.5 48 37 54H27L25.5 48 21 45.5 14 48 9 40 14 35V31L9 26 14 17 21 19.5 25.5 17Z" fill="#F3F0E9" stroke="#827D76" strokeWidth="1"/>
    <circle cx="32" cy="32" r="11" fill="#77716D"/>
    <circle cx="32" cy="32" r="7.5" fill="#ABA6A0"/>
  </>},
  globe:{top:'#6796AA',bottom:'#31576F',glyph:<>
    <circle cx="32" cy="33" r="21" fill="#28485D"/>
    <circle cx="32" cy="31" r="20" fill="#E9F2F4"/>
    <path d="M12 31H52M16 21H48M16 41H48M32 11V51M32 11C18 20 18 42 32 51M32 11C46 20 46 42 32 51" stroke="#5D8CA1" strokeWidth="1.6" fill="none"/>
    <path d="M38 23 27 28 21 42 36 35 42 21Z" fill="#E95420" stroke="#A33A18" strokeWidth="1" strokeLinejoin="round"/>
    <path d="M27 28 36 35 21 42Z" fill="#9E391C"/>
    <circle cx="32" cy="32" r="2.4" fill="#FFF8EE"/>
  </>}
};

export function AppIcon({name}:{name:IconName}){
  const id='app-'+React.useId().replace(/[^a-zA-Z0-9_-]/g,'');
  const art=artwork[name]??artwork.grid!;
  return <svg className="app-icon" data-app-icon={name} viewBox="0 0 64 64" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" focusable="false">
    <defs><linearGradient id={id} x1="0" y1="0" x2="0" y2="1"><stop stopColor={art.top}/><stop offset="1" stopColor={art.bottom}/></linearGradient></defs>
    <path d={silhouette} fill={art.bottom} transform="translate(0 1.5)"/>
    <path d={silhouette} fill={'url(#'+id+')'}/>
    <path d={silhouette} fill="none" stroke="#000" strokeOpacity=".16" strokeWidth="1"/>
    <path d="M7 19C7 9 12 6 20 6H44C52 6 57 9 57 19" fill="none" stroke="#FFF" strokeOpacity=".19" strokeWidth="1.25" strokeLinecap="round"/>
    {art.glyph}
  </svg>;
}
