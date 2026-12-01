// Only explicitly bundled local note modules. No path-to-network or arbitrary file reads.
const sources=import.meta.glob<string>('../content/*.mdx',{query:'?raw',import:'default'});
export async function readBundledNote(id:string,language:string):Promise<string>{
 if(!['architecture','physics','robotics'].includes(id)||!['en','zh-CN','zh-TW','ja','ko','de','fr','es','ru'].includes(language))throw Error('Unknown bundled note');
 const path='../content/'+id+(language==='en'?'':'.'+language)+'.mdx',loader=sources[path];
 if(!loader)throw Error('Bundled note unavailable');
 return loader();
}
