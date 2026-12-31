const fs=require('node:fs'),path=require('node:path');
const model=require('../scripts/source-model/false-vacuum-estimate.js');
const result=model.estimate();
const out=path.resolve(__dirname,'../scripts/source-model/false-vacuum-estimate-result.js');
const source='/* Generated from false-vacuum-estimate.js; analytical per-wall expectations, not a guaranteed route. */\\n'.replace('\\n','\n')+'globalThis.OGFalseVacuumEstimateResult=Object.freeze('+JSON.stringify(result,null,2)+');\n';
if(process.argv.includes('--check')){if(fs.readFileSync(out,'utf8')!==source)throw Error('False vacuum estimate is stale');}
else fs.writeFileSync(out,source,'utf8');
console.log(JSON.stringify(result,null,2));
