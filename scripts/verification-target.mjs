// The production target is fixed; a candidate is never production evidence.
export const productionRoot='https://zhangjszs.github.io/kerwin-lab-os/';
export const candidateRoot='http://127.0.0.1:4175/kerwin-lab-os/';
export function verificationTarget(args){
 if(args.length===0)return {root:productionRoot,label:'production'};
 if(args.length===1&&args[0]==='--candidate')return {root:candidateRoot,label:'local candidate preview'};
 throw Error('Expected no arguments (production) or --candidate (fixed loopback preview)');
}
