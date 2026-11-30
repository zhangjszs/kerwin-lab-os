import {projects} from './apps';
import {notes} from './notes';
import {profile} from './profile';
import {buildLabRegistry} from '../core/lab';
export const labRegistry=buildLabRegistry(projects,notes,profile.interests,profile.about,'https://github.com/zhangjszs/kerwin-lab-os/blob/main/src/content/');
export const labById=(id:string)=>labRegistry.nodes.find(node=>node.id===id);
