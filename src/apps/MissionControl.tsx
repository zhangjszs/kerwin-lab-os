import React from 'react';
import type {AppContext} from '../core/contracts';
import {EngineeringActivity} from '../components/EngineeringActivity';
export default function MissionControl(props:AppContext){return <EngineeringActivity context={props} view="mission"/>}
