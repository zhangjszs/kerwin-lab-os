// Browser-only teaching fixture. No actuator, ROS transport or real publication.
import {checks} from './path-clearance-lesson';
export type Scenario='stable'|'replace'|'revoke';
type Version='V17'|'V18';
type Validation=Readonly<{version:Version;passed:boolean}>;
export const handoffSteps=[0,.25,.5,.75,1] as const;
const threshold=.55;
const pathPasses=(route:number)=>checks[route].every(segment=>segment.distance>=threshold);

export function guardedHandoff(route:Version,proof:Validation|null,eligible:boolean){
 if(!proof)return 'unvalidated';
 if(route!==proof.version)return 'mismatch';
 if(!eligible)return 'revoked';
 return proof.passed?'pass':'failed';
}
export function handoffAt(scenario:Scenario,step:number){
 const route:Version=step>=2&&scenario==='replace'?'V18':'V17';
 const eligible=!(step>=2&&scenario==='revoke');
 const proof:Validation|null=step>=3?{version:'V17',passed:pathPasses(1)}:null;
 return {route,eligible,proof,
  booleanOnly:step<4?'pending':proof?.passed?'pass':'blocked',
  guarded:step<4?'pending':guardedHandoff(route,proof,eligible)} as const;
}
