import React from 'react';
import {createRoot} from 'react-dom/client';
import {Desktop} from './shell/Desktop';
import './design-system/style.css';
createRoot(document.getElementById('root')!).render(<Desktop/>);
