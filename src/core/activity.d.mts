export type ActivityKind='creation'|'commit'|'release'|'ci'|'deployment';
export type ActivityEvent=
 | {kind:'creation';id:string;date:string;url:string}
 | {kind:'commit';id:string;date:string;url:string;sha:string;label:string}
 | {kind:'release';id:string;date:string;url:string;label:string;prerelease:boolean}
 | {kind:'ci';id:string;date:string;url:string;sha:string;label:string;state:string;conclusion:string|null}
 | {kind:'deployment';id:string;date:string;url:string;sha:string;state:string};
export type ActivityFeed={status:'ok'|'stale';fetchedAt:string;events:ActivityEvent[];partial?:true}|{status:'unavailable';events:ActivityEvent[]};
export type Activity=Record<ActivityKind,ActivityFeed>;
export const activityKinds:readonly ActivityKind[];
export function utcTimestamp(value:unknown):string|null;
export function isReleaseTag(value:unknown):value is string;
export function sanitizeEvent(repo:string,kind:ActivityKind,row:unknown):ActivityEvent|null;
export function unavailableFeed():ActivityFeed;
export function sanitizeFeed(repo:string,kind:ActivityKind,value:unknown):ActivityFeed;
export function sanitizeActivity(repo:string,activity:unknown,forceStale?:boolean):Activity;
export function observationIsStale(fetchedAt:string|undefined,now?:number):boolean;
export function effectiveFeed(feed:ActivityFeed|undefined,now?:number):ActivityFeed;
