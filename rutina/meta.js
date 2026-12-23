/* Meta de calorías de hoy con las mismas cuentas que Plato: node meta.js plato.html data.json. Lo usa la tarea programada «Menú»; los datos los lee ella, aquí no hay ninguno */
const fs=require('fs'),vm=require('vm'),L=fs.readFileSync(process.argv[2],'utf8').split('\n');
const D=JSON.parse(fs.readFileSync(process.argv[3],'utf8'));
const pick=s=>{const i=L.findIndex(l=>l.startsWith(s));if(i<0)throw Error('no encuentro '+s);return i};
const one=s=>L[pick(s)],blk=(s,e)=>{const i=pick(s);let j=i;while(!L[j].trimEnd().endsWith(e))j++;return L.slice(i,j+1).join('\n')};
const code=['var AUTO=null,MSI=null,state=__D,sample=false;const S=()=>state;',blk('const TRK=[','];'),one('const tv='),one('const gcnt='),one('const DEF={'),one('const key='),one('const fromKey='),one('const addDays='),one('const num='),"let today=key(new Date()),cur=today;",one('const dayItems='),one('function curW('),one('const totals='),one('const NA_DEF='),one('const dmOf='),one('function targets('),'const MSC=new Map();',blk('function msRaw(','return o}'),one('function measuredTdee('),
'const T=targets();JSON.stringify({hoy:today,meta:T.k,gasto:T.tdee,medido:!!T.ms,deficit:T.dfc,prot:Math.round(T.P)})'].join('\n');
console.log(vm.runInNewContext(code,{__D:D,Date,Math,Map,Number,isFinite,JSON}));
