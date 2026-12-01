import data from './embed-approvals.json';
import type {EmbedApproval} from '../core/embed-policy';
// Static, reviewed configuration only. No runtime/user supplied opt-in or wildcard origins.
export const embedApprovals:readonly EmbedApproval[]=data;
