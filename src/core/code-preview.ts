export const languageModes=['Plain text','JavaScript / TypeScript','Python','C++','JSON'] as const;
export type CodeMode=typeof languageModes[number];
export type CodeTokenKind='comment'|'string'|'number'|'keyword';

// Bound both the scan and the number of preview elements. The editor still accepts 200k characters.
const MAX_HIGHLIGHT_LENGTH=12000,MAX_TOKENS=1500;
const tokenPatterns:Record<Exclude<CodeMode,'Plain text'>,RegExp>={
 'JavaScript / TypeScript':/(?<comment>\/\/[^\r\n]*|\/\*[\s\S]*?(?:\*\/|$))|(?<string>"(?:\\.|[^"\\\r\n])*"|'(?:\\.|[^'\\\r\n])*'|\x60(?:\\[\s\S]|[^\x60\\])*\x60)|(?<number>\b(?:0[xX][\da-fA-F]+|\d+(?:\.\d+)?(?:[eE][+-]?\d+)?)\b)|(?<keyword>(?<![#\w$])(?:const|let|var|function|return|class|if|else|for|while|import|from|async|await|true|false|null|undefined|export|new|throw|try|catch|interface|type|extends|implements|public|private)(?![\w$]))/g,
 Python:/(?<comment>#[^\r\n]*)|(?<string>"""[\s\S]*?"""|'''[\s\S]*?'''|"(?:\\.|[^"\\\r\n])*"|'(?:\\.|[^'\\\r\n])*')|(?<number>\b(?:0[xX][\da-fA-F]+|\d+(?:\.\d+)?(?:[eE][+-]?\d+)?)\b)|(?<keyword>\b(?:def|return|class|if|elif|else|for|while|import|from|async|await|None|True|False|with|try|except|raise|pass|in|is|not|and|or)\b)/g,
 'C++':/(?<comment>\/\/[^\r\n]*|\/\*[\s\S]*?(?:\*\/|$))|(?<string>"(?:\\.|[^"\\\r\n])*"|'(?:\\.|[^'\\\r\n])*')|(?<number>\b(?:0[xX][\da-fA-F]+|\d+(?:\.\d+)?(?:[eE][+-]?\d+)?)\b)|(?<keyword>(?<![#\w])(?:const|return|class|if|else|for|while|true|false|nullptr|int|double|float|void|auto|struct|namespace|public|private|protected|new|delete|throw|try|catch|template|using|constexpr)(?!\w))/g,
 JSON:/(?<string>"(?:\\(?:["\\/bfnrt]|u[\da-fA-F]{4})|[^"\\\u0000-\u001f])*")|(?<number>(?<![\w.])-?(?:0|[1-9]\d*)(?:\.\d+)?(?:[eE][+-]?\d+)?(?![\w.]))|(?<keyword>\b(?:true|false|null)\b)/g,
};

export function tokenizeCode(text:string,mode:CodeMode):{offset:number;value:string;kind:CodeTokenKind}[]{
 if(mode==='Plain text'||text.length>MAX_HIGHLIGHT_LENGTH)return [];
 const tokens:{offset:number;value:string;kind:CodeTokenKind}[]=[];
 for(const match of text.matchAll(tokenPatterns[mode])){
  if(tokens.length===MAX_TOKENS)return [];
  const groups=match.groups!;
  const kind=groups.comment!==undefined?'comment':groups.string!==undefined?'string':groups.number!==undefined?'number':'keyword';
  tokens.push({offset:match.index!,value:match[0],kind});
 }
 return tokens;
}
