/* Current VI display helpers shared by formulas, selection and analytic view. */
function dbLevelRule(i,unusedLocale,lv=4){
 const l=OGMultiverseSelection.empty();l[i]=lv;
 const x=OGMultiverseSelection.effects(l),f=n=>Number(n).toFixed(2),pct=n=>Math.round(n*100)+'%';
 return t('DB_LEVEL_RULE_'+i,{VALUE:[pct(x.priceGrowthMultiplier-1),f(x.energyExponent),f(x.timeMultiplier),f(x.initialMassLogMultiplier),f(x.massEffectExponent),x.powerReduction,f(x.massGrowthMultiplier),pct(x.genesisRequirementMultiplier-1)][i]});
}
const dbPairMembers=[[0,2],[2,6],[6,7],[7,0],[3,5],[1,5],[4,1],[3,4]];
const dbPairExtra=[.02,1.10,.02,.97,.97,1.10,.97,1];
const dbConstant=(prefix,i,resonance=true,law=false)=>[0,1,2].map(j=>prefix==="DB_CONSTANT"&&j===2?t(prefix+"_"+i+"_"+j,{NUMBER_1:"0.98",NUMBER_2:OGUniverseConstants.format(OGUniverseConstants.effect(i,resonance,law).main)}):t(prefix+"_"+i+"_"+j));
// Color samples from the eight in-game distortion identity dots.
const dbColors=['#eca842','#c9a2e6','#e4d56d','#c8d5e3','#9edfb1','#78a3e9','#9ddfe2','#ec84d5'];
const dbPairColors=dbPairMembers.map(([a,b])=>'color-mix(in srgb,'+dbColors[a]+' 50%,'+dbColors[b]+')');
const dbGlyphs=['◉','◈','◷','✧','⬡','☾','❄','◎'];
function dbBadge(i,level){const c=dbColors[i];return `<span class="db-badge" style="--db-accent:${c}"><span class="db-glyph">${dbGlyphs[i]}</span><span class="db-badge-name">${debuffName(i)}${level===undefined?'':` <small>Lv${level}</small>`}</span></span>`}
