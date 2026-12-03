'use strict';
const safeStorage={getItem(key){try{return window.localStorage.getItem(key)}catch(e){return null}},setItem(key,value){try{window.localStorage.setItem(key,String(value))}catch(e){}},removeItem(key){try{window.localStorage.removeItem(key)}catch(e){}}};

const $=id=>document.getElementById(id), clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
function arithmetic(raw){
 const t=String(raw).replace(/\s+/g,'').replace(/×/g,'*').replace(/÷/g,'/');let i=0;
 function atom(){if(t[i]==='+'){i++;return atom()}if(t[i]==='-'){i++;return -atom()}if(t[i]==='('){i++;const x=sum();if(t[i++]!==')')throw Error('parentheses');return x}const m=t.slice(i).match(/^(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?/);if(!m)throw Error('number');i+=m[0].length;return Number(m[0])}
 function power(){let a=atom();if(t[i]==='^'){i++;a=Math.pow(a,power())}return a}
 function product(){let a=power();while(t[i]==='*'||t[i]==='/'){const op=t[i++],b=power();a=op==='*'?a*b:a/b}return a}
 function sum(){let a=product();while(t[i]==='+'||t[i]==='-'){const op=t[i++],b=product();a=op==='+'?a+b:a-b}return a}
 try{const x=sum();return i===t.length&&Number.isFinite(x)?x:NaN}catch{return NaN}
}
const val=id=>arithmetic($(id).value);
const game=[2.2,1.8,1.9,1.4,1.6,1.6,1.9,1.9,4.2,3.6,3.5,4.1,2.2,2.8,2.7,2.2,14.7,6.1];
