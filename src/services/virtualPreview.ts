import {notes} from '../registry/notes';
import {isLanguage} from '../core/i18n';
// Only registered, explicitly bundled local note modules. No path-to-network or arbitrary file reads.
const sources=import.meta.glob<string>('../content/*.mdx',{query:'?raw',import:'default'});
export async function readBundledNote(id:string,language:string):Promise<string>{
 if(!notes.some(note=>note.id===id)||!isLanguage(language))throw Error('Unknown bundled note');
 const path='../content/'+id+(language==='en'?'':'.'+language)+'.mdx',loader=sources[path];
 if(!loader)throw Error('Bundled note unavailable');
 return loader();
}
