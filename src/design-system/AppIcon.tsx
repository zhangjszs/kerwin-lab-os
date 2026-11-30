import React from 'react';
import type {IconName} from '../core/contracts';
import grid from './yaru/grid.png';
import folder from './yaru/folder.png';
import flask from './yaru/flask.png';
import note from './yaru/note.png';
import terminal from './yaru/terminal.png';
import settings from './yaru/settings.png';
import globe from './yaru/globe.png';
const artwork:Partial<Record<IconName,string>>={grid,folder,flask,note,terminal,settings,globe};
export function AppIcon({name}:{name:IconName}){
  return <img className="app-icon" data-app-icon={name} src={artwork[name]??grid} width={96} height={96} alt="" aria-hidden="true" draggable={false}/>;
}
