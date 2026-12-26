// Bounded arithmetic parser; no evaluation of executable code or arbitrary identifiers.
export function calculate(expression:string):number{
 if(expression.length>256)throw Error('Expression too long');
 const input=expression;let pos=0;
 function skip(){while(pos<input.length&&/\s/.test(input[pos]))pos++}
 function checked(value:number){if(!Number.isFinite(value))throw Error('Non-finite result');return value}
 function atom():number{
  skip();const ch=input[pos];
  if(ch==='+'||ch==='-'){pos++;const value=atom();return ch==='-'?-value:value}
  if(ch==='('){pos++;const value=sum();skip();if(input[pos++]!==')')throw Error('Missing closing parenthesis');skip();return value}
  const match=input.slice(pos).match(/^(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?/);
  if(!match)throw Error('Expected number');pos+=match[0].length;skip();return checked(Number(match[0]));
 }
 function product():number{let value=atom();while(input[pos]==='*'||input[pos]==='/'){const op=input[pos++],right=atom();value=checked(op==='*'?value*right:value/right)}return value}
 function sum():number{let value=product();while(input[pos]==='+'||input[pos]==='-'){const op=input[pos++],right=product();value=checked(op==='+'?value+right:value-right)}return value}
 const result=sum();skip();if(pos!==input.length)throw Error('Unexpected input');return checked(result);
}

// Use the same presentation precision in both calculators without changing arithmetic.
export function formatCalculatorResult(result:number):string{
 // Rounding to twelve significant digits can change an exactly representable integer.
 if(Number.isSafeInteger(result))return result.toString();
 const rounded=Number(result.toPrecision(12));
 return Number.isFinite(rounded)?rounded.toString():result.toString();
}
