// Preserve only structured failure classification, never upstream response bodies or headers.
export async function githubHttpError(response){
 const status=response.status;
 let rateLimited=status===429;
 if(status===403){
  rateLimited=response.headers.get('x-ratelimit-remaining')?.trim()==='0';
  if(!rateLimited){
   try{
    const body=await response.text();
    let message=body;
    try{
     const parsed=JSON.parse(body);
     message=[parsed?.message,...(Array.isArray(parsed?.errors)?parsed.errors.map(e=>typeof e==='string'?e:e?.message):[])].filter(s=>typeof s==='string').join(' ');
    }catch{}
    rateLimited=/\brate[\s-]+limit(?:s|ed|ing)?\b/i.test(message);
   }catch{} // An unreadable 403 remains a denial unless the header established throttling.
  }
 }
 return Object.assign(new Error('GitHub HTTP '+status+(rateLimited?' (rate limited)':'')),{status,rateLimited});
}
export function isAccessDenied(error){
 // Accept legacy status-only errors conservatively; only structured throttling evidence exempts a 403.
 const status=typeof error?.status==='number'?error.status:Number(String(error?.message??error).match(/\bHTTP (401|403|404|451)\b/)?.[1]);
 return [401,403,404,451].includes(status)&&!(status===403&&error?.rateLimited===true);
}
