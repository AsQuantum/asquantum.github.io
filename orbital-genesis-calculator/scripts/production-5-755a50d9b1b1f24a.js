/* I–II equations and reference IDs, independent of DOM and simulation. */
(function(){
'use strict';
const data=OG_ORBITAL_DATA;
const frac=(a,b)=>'\\frac{'+a+'}{'+b+'}';
const gameMinutesTex=()=>(t("OR_GAME_TIME_MIN")||'Game time (min)');
 const ft=k=>'\\text{'+t(k)+'}',sf=i=>'\\text{'+starName(i)+'}',ef=s=>ft('ELEMENT_'+s.toUpperCase()+'_NAME'),lev=s=>'\\text{'+t('ELEMENT_'+s.toUpperCase()+'_NAME')+t('SN_LEVEL_2')+'}',af=i=>ft('SN_A'+i),flag=i=>'['+af(i)+']',activeFlag=i=>'['+ft('OR_ACTIVE_CHALLENGE')+'='+af(i)+']';
 const anomalyOrbit=()=>ft('OR_ANOMALY_ORBIT_BOOST'),challengePower=()=>ft('OR_CHALLENGE_POWER'),heatPower=()=>ft('OR_HEAT_POWER'),costPower=()=>ft('OR_COST_POWER');
 const sparkFactorTex=()=>'(f_0\\cdot(B_0\\cdot M_{\\mathrm{all}}\\cdot M_E\\cdot '+anomalyOrbit()+')^{'+heatPower()+'})^{'+challengePower()+'}';
 const sparkRateTex=()=>'R_0=N_0\\cdot'+sparkFactorTex();
 const orbitRateTex=()=> 'R_i=\\frac{N_i}{P_i}\\cdot(B_i\\cdot G\\cdot K_i\\cdot M_{\\mathrm{all}}\\cdot '+anomalyOrbit()+')^{'+challengePower()+'}';

// Named benefit parameters represent their active values. The activation indicator is separate.
const upgradeParam=i=>'U_{'+i+'}',starParam=i=>'I_{'+i+'}',active=(condition='')=>'[ '+(condition?condition+'\\land ':'')+ft('OR_UPGRADE_ACTIVE')+' ]';
const mulFactor=(symbol,condition='')=>'{'+symbol+'}^{'+active(condition)+'}',addFactor=(symbol,condition='')=>symbol+'\\cdot'+active(condition);
const val=(symbol,value)=>symbol+'='+value;
const benefit=(target,symbol,value,op='\\times',condition='')=>[target+op+' '+(symbol),val(symbol,value),...(condition?[condition]:[])];
const touchParam=s=>'{'+s+'}_{'+ft('LATE_RELIC_EFFECT_click')+'}';
const anomalyParam=(i,key)=>af(i)+'_{'+ft(key)+'}',rewardParam=i=>anomalyParam(i,'SN_ANOMALY_REWARD'),ruleParam=i=>anomalyParam(i,'SN_CHALLENGE_PARAMETER'),doneFlag=i=>'['+ft('SN_CHALLENGE_DONE')+']';
const rewardMul=i=>'{'+rewardParam(i)+'}^{'+doneFlag(i)+'}',rewardAdd=i=>rewardParam(i)+'\\cdot'+doneFlag(i),ruleMul=i=>'{'+ruleParam(i)+'}^{'+activeFlag(i)+'}';

const upgradeFormula=i=>[
 ()=>benefit('M_E',upgradeParam(0),'2'),
 ()=>benefit('M_E',upgradeParam(1),'1+0.02\\cdot\\sum n_i'),
 ()=>benefit('G',upgradeParam(2),'1.2'),
 ()=>[...benefit(ft('LATE_RELIC_EFFECT_click'),touchParam(upgradeParam(3)),'3'),ft('OR_FORMULA_OVERDRIVE')+'_{\\max}+0.1'],
 ()=>benefit('B_{\\mathrm{base}}',upgradeParam(4),'0.1','+'),
 ()=>benefit('T_{\\mathrm{charge}}',upgradeParam(5),'0.75'),
 ()=>benefit('K_i',upgradeParam(6),'1.5','\\times','i\\ge5'),
 ()=>benefit(ft('SN_GRAVITY_WELL_SPEED_PER_LEVEL'),upgradeParam(7),'0.01','+'),
 ()=>benefit('M_E',upgradeParam(8),'1+\\log_{10}(\\max(E,1))'),
 ()=>benefit('D',upgradeParam(9),'2')
][i]?.()||[];
const nodeFormula=i=>[
 ()=>[...benefit('M_{\\mathrm{all}}',starParam(0),'1.5'),'i_{\\max}\\ge7'],
 ()=>benefit('M_{\\mathrm{conj}}',starParam(1),'2','+'),
 ()=>benefit('T_{\\mathrm{charge}}',starParam(2),'0.8'),
 ()=>[...benefit(ft('LATE_RELIC_EFFECT_click'),touchParam(starParam(3)),'10'),ft('OR_FORMULA_OVERDRIVE')+'_{'+ft('OR_EFFECT_CHARGE')+'}\\times2'],
 ()=>benefit('T_{\\mathrm{active}}',starParam(4),'4','+'),
 ()=>benefit('M_{\\mathrm{conj,speed}}',starParam(5),'0.25','+'),
 ()=>benefit('M_{\\mathrm{conj}}',starParam(6),'2'),
 ()=>[ft('OR_FORMULA_OVERDRIVE')+'_{\\max}+0.1',ft('OR_EFFECT_DECAY')+'\\times0.5'],
 null,null,null,null,
 ()=>['n_i=N_i=10\\quad(1\\le i\\le4)'],
 ()=>['U_{\\mathrm{initial}}=U_{\\mathrm{previous}}'],
 ()=>['\\Delta E=0'],
 ()=>benefit('M_E',starParam(15),'5'),
 ()=>[...benefit('M_E',starParam(16),'\\min(10,1+\\frac{t}{60c})'),'c='+sf(28)],
 ()=>['i_{\\max}=8'],
 ()=>benefit('B_{\\mathrm{base}}',starParam(18),'0.1','+'),
 ()=>benefit('M_E',starParam(19),'(1+\\log_{10}(1+S_{\\mathrm{cycle}}))^2'),
 ()=>benefit(ft('SN_STARDUST_EXPONENT'),starParam(20),'0.1','+'),
 ()=>benefit('M_{\\mathrm{all}}',starParam(21),'1+\\frac{N_{\\mathrm{stars}}}{25}'),
 ()=>benefit('G',starParam(22),'1.25'),
 ()=>benefit(ft('SN_GRAVITY_WELL_SPEED_PER_LEVEL'),starParam(23),'0.02','+'),
 ()=>benefit('K_i',starParam(24),'2','\\times','i\\ge7'),
 ()=>benefit('M_E',starParam(25),'1+\\frac{L}{10}'),
 ()=>benefit(ft('SN_GRAVITY_WELL_SPEED_PER_LEVEL'),starParam(26),'0.03','+'),
 ()=>effectLines(starEffects(27)),
 ()=>benefit('\\tau',starParam(28),'1.25'),
 ()=>benefit('M_{\\mathrm{dust}}',starParam(29),'2'),
 ()=>benefit('M_{\\mathrm{dust}}',starParam(30),'\\min(5,1+\\frac{r}{10})'),
 ()=>['E_0=10^3'],
 ()=>benefit('M_{\\mathrm{dust}}',starParam(32),'3'),
 ()=>['E_0=10^6'],
 ()=>['E_0=10^9'],
 ()=>benefit(ft('SN_TERM_MULT'),starParam(35),'2'),
 ()=>benefit('M_{\\mathrm{dust}}',starParam(36),'\\max(1,'+ft('SN_RECORD')+'-39)')
][i]?.()||[];

// I is a static mathematical reference. A named factor represents the effect itself,
// not a boolean, owned-upgrade flag, or a value taken from a replay snapshot.
const u=i=>upgradeParam(i),star=i=>starParam(i),c=(name,effect)=>ft(({Lyra:'STAR_LYRA',Pyxis:'STAR_PYXIS',Fornax:'STAR_FORNAX',Clock:'STAR_CLOCK',Phoenix:'STAR_PHOENIX'})[name])+'_{'+ft(effect||({Fornax:'OF_ALL_OUTPUT',Clock:'OF_REVOLUTION',Pyxis:'OF_PASSIVE_DUST',Phoenix:'OF_COLLAPSE_DUST',Lyra:'OR_FORMULA_TERMS_6'})[name])+'}',an=(i,kind='SN_ANOMALY_REWARD')=>anomalyParam(i,kind);
const product=(...x)=>x.join('\\times '),sum=(...x)=>x.join('+');
const T=ft,term=i=>T('OR_FORMULA_TERMS_'+i),L=lev;
const scoped=(name,key)=>name+'_{'+T(key)+'}';
const EFF={
 energy:'OF_EFFECT_ENERGY',output:'OF_ALL_OUTPUT',speed:'OF_REVOLUTION',tier:'OR_FORMULA_TERMS_8',well:'SN_GRAVITY_WELL_SPEED_PER_LEVEL',
 charge:'OR_FORMULA_TERMS_6',duration:'OR_FORMULA_TERMS_7',conjEnergy:'OF_CONJ_ENERGY',conjSpeed:'OR_FORMULA_TERMS_5',touch:'LATE_RELIC_EFFECT_click',
 cap:'OF_OVERDRIVE_CAP',overCharge:'OF_TOUCH_CHARGE',decay:'OR_EFFECT_DECAY',dust:'OF_COLLAPSE_DUST',dustExp:'SN_STARDUST_EXPONENT',
 time:'SN_TIME_FLOW',cores:'OF_NOVA_CORES',price:'OR_COST_POWER',wellPrice:'OR_FORMULA_TERMS_12',autoTouch:'OF_AUTO_TOUCH_RATE'
};
const U=(i,k)=>scoped('\\text{'+upgradeName(i)+'}',EFF[k]),I=(i,k)=>scoped(sf(i),EFF[k]),El=(symbol,k)=>scoped(ef(symbol),EFF[k]);
const effect=(symbol,value,target,op='\\times',condition='')=>({symbol,value,target,op,condition});
const upEffects=i=>[
 [effect(U(0,'energy'),'2',T('OR_TOTAL_MULTIPLIER'))],
 [effect(U(1,'energy'),'1+0.02\\times\\sum n_i',T('OR_TOTAL_MULTIPLIER'))],
 [effect(U(2,'speed'),'1.2','G')],
 [effect(U(3,'touch'),'3',T('LATE_RELIC_EFFECT_click')),effect(U(3,'cap'),'0.1',T('OF_OVERDRIVE_CAP'),'+')],
 [effect(U(4,'tier'),'0.1','B_{\\mathrm{base}}','+')],
 [effect(U(5,'charge'),'0.75','T_{\\mathrm{charge}}')],
 [effect(U(6,'speed'),'1.5','K_i','\\times','i\\ge5')],
 [effect(U(7,'well'),'0.01',T('SN_GRAVITY_WELL_SPEED_PER_LEVEL'),'+')],
 [effect(U(8,'energy'),'1+\\log_{10}(\\max(E,1))',T('OR_TOTAL_MULTIPLIER'))],
 [effect(U(9,'dust'),'2','M_{\\mathrm{dust}}')]
][i]||[];
const starEffects=i=>({
 0:[effect(I(0,'output'),'1.5','M_{\\mathrm{all}}')],
 1:[effect(I(1,'conjEnergy'),'2','M_{\\mathrm{conj}}','+')],
 2:[effect(I(2,'charge'),'0.8','T_{\\mathrm{charge}}')],
 3:[effect(I(3,'touch'),'10',T('LATE_RELIC_EFFECT_click')),effect(I(3,'overCharge'),'2',T('OF_TOUCH_CHARGE'))],
 4:[effect(I(4,'duration'),'4','T_{\\mathrm{active}}','+')],
 5:[effect(I(5,'conjSpeed'),'0.25','M_{\\mathrm{conj,speed}}','+')],
 6:[effect(I(6,'conjEnergy'),'2','M_{\\mathrm{conj}}')],
 7:[effect(I(7,'cap'),'0.1',T('OF_OVERDRIVE_CAP'),'+'),effect(I(7,'decay'),'0.5',T('OR_EFFECT_DECAY'))],
 15:[effect(I(15,'energy'),'5',T('OR_TOTAL_MULTIPLIER'))],
 16:[effect(scoped(sf(16),'MAIN_ENERGY_OUTPUT'),'\\min(10,1+\\frac{'+scoped(T('OR_FORMULA_TERMS_23'),'MAIN_MAJOR_RESET')+'}{60})',T('OR_TOTAL_MULTIPLIER'))],
 18:[effect(I(18,'tier'),'0.1','B_{\\mathrm{base}}','+')],
 19:[effect(I(19,'energy'),'(1+\\log_{10}(1+S_{\\mathrm{cycle}}))^2',T('OR_TOTAL_MULTIPLIER'))],
 20:[effect(I(20,'dustExp'),'0.1',T('SN_STARDUST_EXPONENT'),'+')],
 21:[effect(I(21,'output'),'1+\\frac{N_{\\mathrm{stars}}}{25}','M_{\\mathrm{all}}')],
 22:[effect(I(22,'speed'),'1.25','G')],
 23:[effect(I(23,'well'),'0.02',T('SN_GRAVITY_WELL_SPEED_PER_LEVEL'),'+')],
 24:[effect(I(24,'speed'),'2','K_i','\\times','i\\ge7')],
 25:[effect(I(25,'energy'),'1+\\frac{L}{10}',T('OR_TOTAL_MULTIPLIER'))],
 26:[effect(I(26,'well'),'0.03',T('SN_GRAVITY_WELL_SPEED_PER_LEVEL'),'+')],
 27:[effect(I(27,'wellPrice'),'0.7','b_{\\mathrm{well}}')],
 28:[effect(I(28,'time'),'1.25',T('SN_TIME_FLOW'))],
 29:[effect(I(29,'dust'),'2','M_{\\mathrm{dust}}')],
 30:[effect(I(30,'dust'),'\\min(5,1+\\frac{r}{10})','M_{\\mathrm{dust}}')],
 32:[effect(I(32,'dust'),'3','M_{\\mathrm{dust}}')],
 35:[effect(I(35,'cores'),'2',T('SN_TERM_MULT'))],
 36:[effect(I(36,'dust'),'\\max(1,'+T('MAIN_NOVA_RECORD_EXP')+'-39)','M_{\\mathrm{dust}}')]
})[i]||[];
const elementEffects=s=>({
 H:[effect(El('H','energy'),'2^{'+L('H')+'}',T('OR_TOTAL_MULTIPLIER'))],
 He:[effect(El('He','conjEnergy'),'1+0.5'+L('He'),'M_{\\mathrm{conj}}')],
 Li:[effect(El('Li','cap'),'0.04'+L('Li'),T('OF_OVERDRIVE_CAP'),'+'),effect(El('Li','decay'),'0.85^{'+L('Li')+'}',T('OR_EFFECT_DECAY'))],
 C:[effect(El('C','dust'),'2^{'+L('C')+'}','M_{\\mathrm{dust}}')],
 N:[effect(El('N','well'),'0.01'+L('N'),T('SN_GRAVITY_WELL_SPEED_PER_LEVEL'),'+')],
 O:[effect(El('O','speed'),'1+0.1'+L('O'),'G')],
 Ne:[effect(El('Ne','energy'),'(1+0.02'+L('Ne')+')^{'+T('SN_TERM_ACH')+'}',T('OR_TOTAL_MULTIPLIER'))],
 Na:[effect(El('Na','tier'),'0.02'+L('Na'),'B_{\\mathrm{base}}','+')],
 Mg:[effect(El('Mg','duration'),'2'+L('Mg'),'T_{\\mathrm{active}}','+')],
 S:[effect(El('S','charge'),'1-0.08'+L('S'),'T_{\\mathrm{charge}}')],
 Ar:[effect(El('Ar','time'),'1+0.05'+L('Ar'),T('SN_TIME_FLOW'))],
 Al:[effect(El('Al','price'),'1-0.01'+L('Al'),costPower())],
 K:[effect(El('K','cap'),'0.04'+L('K'),T('OF_OVERDRIVE_CAP'),'+')],
 Ca:[effect(El('Ca','dustExp'),'0.02'+L('Ca'),T('SN_STARDUST_EXPONENT'),'+')],
 Ni:[effect(El('Ni','energy'),'\\max(1,'+T('SN_RECORD')+'-39)^{0.5'+L('Ni')+'}',T('OR_TOTAL_MULTIPLIER'))],
 Cl:[effect(El('Cl','energy'),'(1+'+L('Cl')+')^2',T('OR_TOTAL_MULTIPLIER'),'\\times',T('OF_ANOMALY_CONTEXT'))],
 Cu:[effect(El('Cu','autoTouch'),'\\min(5,'+L('Cu')+')',T('OF_AUTO_TOUCH_RATE'),'=')],
 Ag:[effect(El('Ag','energy'),'(1+'+T('MAIN_CORES')+')^{0.1\\times '+L('Ag')+'}',T('MAIN_ENERGY_OUTPUT'))]
})[s]||[];
function effectLines(items){return items.flatMap(e=>[e.symbol+'='+e.value,e.target+e.op+e.symbol+(e.condition?'\\quad('+e.condition+')':'')])}
const baseValue=(key,value)=>[T(key)+'='+value];
// Use the game effect names directly. The category labels in Energy Sources
// are not independent mathematical quantities.
const flowResearch=()=>scoped(T('BH_R1_3'),'SN_TIME_FLOW');
const flowBlackhole=()=>scoped(T('BH_F_POWER'),'SN_TIME_FLOW');
const flowTrial=()=>scoped(T('BH_TRIAL_0'),'SN_CHALLENGE_PARAMETER');
const timeFlowLines=()=>[
 T('SN_TIME_FLOW')+'='+product(I(28,'time'),El('Ar','time'),an(5),flowResearch(),flowBlackhole(),flowTrial()),
 T('OF_SIM_FLOW')+'='+product(T('SN_TIME_FLOW'),term(26))
];
const constellationKeys=['STAR_LYRA','STAR_PYXIS','STAR_FORNAX','STAR_CLOCK','STAR_PHOENIX'];
function constellation(key){
 const i=constellationKeys.indexOf(key),rows=[
  [c('Lyra')+'=0.7',c('Lyra','OF_CONJ_ENERGY')+'=1.5','T_{\\mathrm{charge}}\\times '+c('Lyra'),'M_{\\mathrm{conj}}\\times '+c('Lyra','OF_CONJ_ENERGY')],
  [c('Pyxis')+'=0.01',ft('OR_DUST_S')+'=D\\times '+c('Pyxis')],
  [c('Fornax')+'=1.5','M_{\\mathrm{all}}\\times '+c('Fornax')],
  [c('Clock')+'=1.5','G\\times '+c('Clock')],
  [c('Phoenix')+'=2',c('Phoenix','OF_NOVA_CORES')+'=2','D\\times '+c('Phoenix'),ft('SN_TERM_REWARD')+'\\times '+c('Phoenix','OF_NOVA_CORES')]
 ][i];
 return {title:t(key),description:t('CONSTELLATION_EFFECT_'+i),lines:rows||[],related:related(constellationRefs[i]||[]),named:false};
}
// The public reference uses the game's single Energy/s readout.
// Keep internal settlement rates in the numerical engine only.
const baseOrbitFrequency=i=>frac(i===0?'G':'G\\times K_i',i===0?'P_0':'P_i');
// Official Energy Sources buckets (screenshot order). Only the bucket
// equations contain individual effects, so each effect has a single reference.
const energyGroup=k=>scoped(T('ES_'+k),'OR_TOTAL_MULTIPLIER');
const researchEnergy=(i,j)=>scoped(T('BH_R'+i+'_'+j),'OF_EFFECT_ENERGY');
const stageEnergy=i=>scoped(T('ES_STAGE_'+i),'OF_EFFECT_ENERGY');
const trialEnergy=i=>scoped(T('BH_TRIAL_'+i),'SN_ANOMALY_REWARD');
const challengeGate=(x,i)=>'1+('+x+'-1)\\times '+an(i,'SN_CHALLENGE_PARAMETER');
const totalMultiplierTex=()=> '('+product(T('ES_TIER'),...['STAR','CONSTELLATION','ACHIEVEMENT','ORIGIN','UPGRADE','ELEMENT','ANOMALY','RESEARCH','ACCRETION','TRIAL','DUST'].map(energyGroup),T('SN_CORE_BOOST'),energyGroup('MASS'),'M_{\\mathrm{conj}}')+')^{'+product(an(4),scoped(T('BH_TRIAL_3'),'SN_CHALLENGE_PARAMETER'))+'}';
const energyGroupRows=()=>[
 ['energy-stars',energyGroup('STAR')+'='+challengeGate(product(I(0,'output'),I(21,'output'),I(15,'energy'),I(16,'energy'),I(19,'energy'),I(25,'energy')),7)],
 ['energy-constellations',energyGroup('CONSTELLATION')+'='+challengeGate(c('Fornax'),7)],
 ['energy-upgrades',energyGroup('UPGRADE')+'='+product(U(0,'energy'),U(1,'energy'),U(8,'energy'))],
 ['energy-elements',energyGroup('ELEMENT')+'='+product(...['H','Ni','Ne','Cl','Ag'].map(x=>El(x,'energy')))],
 ['energy-anomalies',energyGroup('ANOMALY')+'='+product(an(1),an(7))],
 ['energy-research',energyGroup('RESEARCH')+'=('+product(researchEnergy(1,0),researchEnergy(2,2),researchEnergy(2,5),researchEnergy(2,8),researchEnergy(2,10))+')^{'+scoped(T('BH_TRIAL_2'),'SN_CHALLENGE_PARAMETER')+'}'],
 ['energy-accretion',energyGroup('ACCRETION')+'='+product(stageEnergy(30),stageEnergy(65))],
 ['energy-trials',energyGroup('TRIAL')+'='+product(trialEnergy(0),trialEnergy(2))],
 ['energy-dust',energyGroup('DUST')+'=(1+S)^{'+T('SN_STARDUST_EXPONENT')+'}'],
 ['dust-energy-exponent',T('SN_STARDUST_EXPONENT')+'='+sum('0.5',I(20,'dustExp'),El('Ca','dustExp'))],
 ['nova-core-boost',T('SN_CORE_BOOST')+'=(1+'+T('SN_TERM_CORES')+')^{0.3}'],
 ['energy-mass',energyGroup('MASS')+'='+T('BH_F_MEF')]
];
const sourceLines=()=>[
 T('OR_ENERGY_S')+'='+product(T('OR_SOURCE_SPARK_COUNT'),T('OR_TOTAL_MULTIPLIER'),T('OR_SOURCE_DISPLAY_FREQUENCY'))+'+'+T('OR_CORE_PULSE_AUTO_CLICK'),
 T('OR_TOTAL_MULTIPLIER')+'='+totalMultiplierTex()
];

const numberTex=n=>n>=1000&&Number.isInteger(Math.log10(n))?'10^{'+Math.log10(n)+'}':n.toString();
function costTex(i){return 'C_i='+numberTex(data.base[i])+'\\times'+data.growth[i]+'^{n_i\\times '+costPower()+'}'}
const genericRate=()=> 'R_i='+frac('N_i','P_i')+'\\times('+product('B_i','G','K_i','M_{\\mathrm{all}}',an(1))+')^{'+an(4,'SN_CHALLENGE_PARAMETER')+'}\\times '+T('SN_TIME_FLOW');
const wellPriceRows=()=>[
 ['well-cost','C_{\\mathrm{well}}=1000\\times b_{\\mathrm{well}}^L'],
 ['well-ratio','b_{\\mathrm{well}}=10\\times '+I(27,'wellPrice')]
];
const orbitPriceRows=i=>[
 ['orbit-cost',costTex(i)],
 ['cost-power',costPower()+'='+product(El('Al','price'),an(2,'SN_CHALLENGE_PARAMETER'),an(2))]
];
const refs=()=>{
 const make=(id,title,rows,note)=>({id,title:t(title),lines:rows.map(x=>x[1]),refs:rows.map(x=>x[0]),named:false,note:Array.isArray(note)?note.map(k=>t(k)).join(' '):note?t(note):''});
 return [
 make('orbEnergyFormula','FORMULA_ENERGY',[
 ...sourceLines().map((x,i)=>[['total-rate','source-total'][i],x]),
 ...energyGroupRows()
 ],'OF_ENERGY_NOTE'),
 make('orbCommonFormula','OF_ORBIT',[
 ['orbit-rate',genericRate()+'\\quad(2\\le i\\le i_{\\max})'],
 ['orbit-per-turn',T('OF_PER_TURN')+'=\\begin{cases}'+product('N_0',T('OR_TOTAL_MULTIPLIER'))+',&i=1\\\\'+frac('R_i',T('OR_SOURCE_DISPLAY_FREQUENCY'))+',&2\\le i\\le8\\end{cases}'],
 ['orbit-frequency',T('OR_SOURCE_DISPLAY_FREQUENCY')+'='+product(baseOrbitFrequency(1),T('SN_TIME_FLOW'))],
 ['orbit-speed','G='+product('G_{\\mathrm{well}}',U(2,'speed'),I(22,'speed'),c('Clock'),'M_{\\mathrm{conj,speed}}','M_{\\mathrm{overdrive}}',El('O','speed'),scoped(T('BH_R1_4'),'BH_F_ORBIT_SPEED'))],
 ['well-factor','G_{\\mathrm{well}}=1+'+product(T('SN_GRAVITY_WELL_SPEED_PER_LEVEL'),'L',an(0,'SN_CHALLENGE_PARAMETER'))],
 ['well-level-speed',T('SN_GRAVITY_WELL_SPEED_PER_LEVEL')+'='+sum('0.06',U(7,'well'),I(23,'well'),I(26,'well'),El('N','well'),an(0))],
 ['outer-orbit-speed','K_i=\\begin{cases}1,&1\\le i\\le4\\\\'+U(6,'speed')+',&5\\le i\\le6\\\\'+product(U(6,'speed'),I(24,'speed'))+',&7\\le i\\le8\\end{cases}'],
 ['all-output','M_{\\mathrm{all}}='+product(I(0,'output'),I(21,'output'),c('Fornax'))],
 ['tier-boost',T('ES_TIER')+'=B_{\\mathrm{base}}^{'+T('OF_TIER_LEVEL')+'}'],
 ['tier-base','B_{\\mathrm{base}}=1+('+sum('1',U(4,'tier'),I(18,'tier'),El('Na','tier'),an(6))+')\\times '+an(6,'SN_CHALLENGE_PARAMETER')],
 ['orbit-limit','i_{\\max}=\\min('+an(1,'SN_CHALLENGE_PARAMETER')+',\\max(6,6+['+sf(0)+'],6+2\\times ['+sf(17)+']))'],
 ['tier-level',T('OF_TIER_LEVEL')+'=\\lfloor '+frac('n_i','10')+'\\rfloor']
 ],['OF_ORBIT_NOTE','OF_GRAVITY_NOTE']),
 make('orbConjunctionFormula','OR_SYZYGY',[
 ['conj-charge','T_{\\mathrm{charge}}='+product('45',I(2,'charge'),c('Lyra'),U(5,'charge'),El('S','charge'))],
 ['conj-duration','T_{\\mathrm{active}}='+sum('8',I(4,'duration'),El('Mg','duration'))],
  ['conj-energy','M_{\\mathrm{conj}}='+product('('+'3'+'+'+I(1,'conjEnergy')+')',I(6,'conjEnergy'),c('Lyra','OF_CONJ_ENERGY'),El('He','conjEnergy'),an(3))],
  ['conj-speed','M_{\\mathrm{conj,speed}}='+sum('1.25',I(5,'conjSpeed'))]
 ],'OF_CONJ_NOTE'),
 make('orbTouchFormula','OF_TOUCH',[
 ['core-pulse',T('OR_CORE_PULSE_AUTO_CLICK')+'=('+'1'+'+'+product(T('LATE_RELIC_EFFECT_autoClick'),T('OR_TOUCH_ENERGY'),T('LATE_RELIC_EFFECT_click'))+')\\times '+T('SN_TIME_FLOW')],
 ['touch-energy',T('OR_TOUCH_ENERGY')+'='+product('\\max('+'1'+','+product('0.005',T('OR_SOURCE_SPARK_COUNT'),T('OR_TOTAL_MULTIPLIER'),baseOrbitFrequency(0))+')')],
 ['overdrive-factor','M_{\\mathrm{overdrive}}=1+\\min('+T('OF_OVERDRIVE_CHARGE')+','+T('OF_OVERDRIVE_CAP')+')\\times '+an(3,'SN_CHALLENGE_PARAMETER')],
 ['overdrive-limit',T('OF_OVERDRIVE_CAP')+'='+sum('0.1',U(3,'cap'),I(7,'cap'),El('Li','cap'),El('K','cap'))],
 ['overdrive-charge',T('OF_TOUCH_CHARGE')+'='+product('0.02',I(3,'overCharge'),an(3,'SN_CHALLENGE_PARAMETER'))],
 ['overdrive-decay',T('OR_EFFECT_DECAY')+'='+product('0.05',I(7,'decay'),El('Li','decay'))],
 ['overdrive-auto-charge',T('OF_OVERDRIVE_CHARGE')+'_{\\text{'+t('SN_RECORD_NEW')+'}}=\\min('+T('OF_OVERDRIVE_CAP')+',\\max(0,'+T('OF_OVERDRIVE_CHARGE')+'_{\\text{'+t('SN_RECORD_OLD')+'}}-'+product(T('OR_EFFECT_DECAY'),T('OF_SIM_STEP'))+')+'+product(T('OF_TOUCH_EVENT_COUNT'),T('OF_TOUCH_CHARGE'))+')']
 ],'OF_TOUCH_NOTE'),
 make('orbTimeFormula','SN_TIME_FLOW',[
 ...timeFlowLines().map((x,i)=>[['time-flow','simulation-flow'][i],x]),
 ['simulation-step',T('OF_SIM_STEP')+'='+OGProgression.TICK_SECONDS+'\\text{ s}']
 ],'OF_TIME_NOTE'),
 make('orbRewardFormula','FORMULA_REWARD',[
 ['reward',OGFormulaNotation.ceilingRewardLine({lhs:OGFormulaNotation.resourceAmount('dust','OR_COLLAPSE_ACTION'),h:OGFormulaNotation.effectiveRewardEnergy(),coefficient:'\\frac{1}{6}',cap:T('MAIN_CAP_VALUE'),multiplier:'M_{\\mathrm{dust}}',exponent:'0.12',threshold:12})],
 ['dust-boost','M_{\\mathrm{dust}}='+product(T('OR_UPGRADE_REWARD_BOOST'),T('OR_STAR_REWARD_BOOST'),El('C','dust'))],
 ['reward-upgrades',T('OR_UPGRADE_REWARD_BOOST')+'='+U(9,'dust')],
 ['reward-stars',T('OR_STAR_REWARD_BOOST')+'='+product(I(29,'dust'),I(32,'dust'),I(30,'dust'),c('Phoenix'),I(36,'dust'))],
 ['passive-dust','\\frac{dS}{dt}=D\\times '+T('OR_PASSIVE_DUST_FRACTION')],
 ['passive-fraction',T('OR_PASSIVE_DUST_FRACTION')+'='+sum(c('Pyxis'),T('OF_E110_DUST'),T('OF_E206_DUST'))]
 ],'OF_REWARD_NOTE')
 ];
};
// Constants intrinsic to a mechanic live in its selected detail, not in the global reference.
const mechanicConstants={




 collapse:()=>[...baseValue('OF_COLLAPSE_THRESHOLD','10^{12}'),...baseValue('OF_COLLAPSE_EXP','0.12'),T('OF_RECOMMEND_DUST')+'=\\max(1,\\lceil0.5S_{\\mathrm{cycle}}\\rceil)',T('OF_RECOMMEND_TIME')+'=300\\text{ s}']
};
function selectedStar(i){
 const items=starEffects(i);
 if(!items.length)return nodeFormula(i);
 const lines=effectLines(items);
 if(i===0)lines.push('i_{\\max}\\ge7');
 if(i===16)return lines.slice(0,1);
 return lines;
}
function references(){return refs()}
// Stable reference IDs shared by item indexes and Current details.
const relationKeys={
 'total-rate':'OR_ENERGY_S','source-total':'OR_TOTAL_MULTIPLIER','energy-stars':'ES_STAR','energy-constellations':'ES_CONSTELLATION','energy-upgrades':'ES_UPGRADE','energy-elements':'ES_ELEMENT','energy-anomalies':'ES_ANOMALY','energy-research':'ES_RESEARCH','energy-accretion':'ES_ACCRETION','energy-trials':'ES_TRIAL','energy-mass':'BH_UI_MASS_ENERGY_MULTIPLIER',
 'orbit-limit':'OR_FORMULA_TERMS_13','orbit-rate':'OR_FORMULA_TERMS_30','orbit-per-turn':'OF_PER_TURN','orbit-frequency':'OR_SOURCE_DISPLAY_FREQUENCY','orbit-speed':'OR_FORMULA_TERMS_2','outer-orbit-speed':'OR_FORMULA_TERMS_36','all-output':'OR_FORMULA_TERMS_0','tier-boost':'ES_TIER','tier-base':'OR_FORMULA_TERMS_8','tier-level':'OF_TIER_LEVEL',
 'well-factor':'MAIN_WELL_REVOLUTION','well-level-speed':'SN_GRAVITY_WELL_SPEED_PER_LEVEL','well-cost':'OR_FORMULA_TERMS_11','well-ratio':'OR_FORMULA_TERMS_12','orbit-cost':'OR_FORMULA_TERMS_31','cost-power':'OR_COST_POWER',
 'conj-charge':'OR_FORMULA_TERMS_6','conj-duration':'OR_FORMULA_TERMS_7','conj-energy':'OR_FORMULA_TERMS_4','conj-speed':'OR_FORMULA_TERMS_5',
 'core-pulse':'OR_CORE_PULSE_AUTO_CLICK','touch-energy':'OR_TOUCH_ENERGY','click-gain':'LATE_RELIC_EFFECT_click','overdrive-factor':'OR_FORMULA_OVERDRIVE','overdrive-limit':'OF_OVERDRIVE_CAP','overdrive-charge':'OF_TOUCH_CHARGE','overdrive-auto-charge':'OF_OVERDRIVE_CHARGE','overdrive-decay':'OR_EFFECT_DECAY','time-flow':'SN_TIME_FLOW','simulation-flow':'OF_SIM_FLOW',
 'reward':'OR_FORMULA_TERMS_20','dust-boost':'OR_FORMULA_TERMS_10','reward-upgrades':'OR_UPGRADE_REWARD_BOOST','reward-stars':'OR_STAR_REWARD_BOOST','passive-dust':'OR_DUST_S','passive-fraction':'OR_PASSIVE_DUST_FRACTION','dust-energy-exponent':'SN_STARDUST_EXPONENT',
 'nova-core-boost':'SN_CORE_BOOST','nova-reward':'SN_TERM_REWARD','nova-reward-factor':'SN_TERM_MULT','nova-record':'SN_RECORD','nova-cap-growth':'SN_CAP_EXPONENT_GROWTH_MIN','nova-cap':'SN_TERM_CAP','nova-reserve':'SN_RESERVE_TERM',
 'bh-power':'BH_F_POWER','bh-phase-flow':'BH_F_ACTIVE_FLOW','bh-active':'BH_F_ACTIVE','bh-sleep':'BH_F_SLEEP','bh-mass-growth':'BH_F_MBONUS','bh-mass-effect':'BH_F_MEF','bh-horizon':'BH_F_HORIZON_CAP','bh-dm-gain':'BH_F_DMGAIN','bh-origin-gain':'BH_F_ORIGIN','bh-spin-speed':'BH_F_SB','bh-spin':'BH_F_SPIN','bh-spin-power':'BH_F_SPINPOWER','bh-swallowed':'BH_F_TOTAL','bh-extension':'BH_F_EXTENSION','bh-radiation':'BH_F_RAD','bh-radiation-gain':'BH_F_RADGAIN','bh-half-life':'BH_F_HALF'
};
const related=(...ids)=>[...new Set(ids.flat(Infinity))].filter(id=>relationKeys[id]).map(ref=>({ref,label:t(relationKeys[ref])}));
const upgradeRefs=[['energy-upgrades'],['energy-upgrades'],['orbit-speed'],['click-gain','overdrive-limit'],['tier-base'],['conj-charge'],['outer-orbit-speed'],['well-level-speed'],['energy-upgrades'],['reward-upgrades']];
const starRefs=[
 ['all-output','energy-stars','orbit-limit'],['conj-energy'],['conj-charge'],['click-gain','overdrive-charge','overdrive-auto-charge'],['conj-duration'],['conj-speed'],['conj-energy'],['overdrive-limit','overdrive-decay'],
 ['orbit-cost'],['orbit-cost'],['well-cost'],['reward'],['tier-level','reward'],['reward'],['well-cost','well-ratio'],['energy-stars'],['energy-stars','time-flow'],['orbit-limit','orbit-rate'],['tier-base'],['energy-stars'],['dust-energy-exponent'],['all-output','energy-stars'],['orbit-speed'],['well-level-speed'],['outer-orbit-speed'],['energy-stars','well-factor'],['well-level-speed'],['well-ratio'],['time-flow','nova-cap-growth'],['reward-stars'],['reward-stars'],['reward'],['reward-stars'],['reward'],['reward'],['nova-reward-factor'],['reward-stars','nova-record']
];
const elementRefs={H:['energy-elements'],He:['conj-energy'],Li:['overdrive-limit','overdrive-decay','overdrive-auto-charge'],C:['dust-boost'],N:['well-level-speed'],O:['orbit-speed'],Ne:['energy-elements'],Na:['tier-base'],Mg:['conj-duration'],Al:['cost-power'],Si:['nova-reward'],S:['conj-charge'],Cl:['energy-elements'],Ar:['time-flow','nova-cap-growth'],K:['overdrive-limit'],Ca:['dust-energy-exponent'],Fe:['nova-reward-factor'],Ni:['energy-elements','nova-record'],Cu:['core-pulse','overdrive-auto-charge'],Ag:['energy-elements','nova-core-boost'],Au:['bh-dm-gain'],U:['bh-mass-growth']};
const anomalyRefs=[['well-factor','well-level-speed'],['orbit-limit','orbit-rate','energy-anomalies'],['cost-power'],['conj-energy','conj-speed','overdrive-factor','overdrive-charge'],['source-total','orbit-rate'],['time-flow','nova-cap-growth'],['tier-base'],['energy-stars','energy-constellations','energy-anomalies','time-flow']];
const constellationRefs=[['conj-charge','conj-energy'],['passive-fraction'],['all-output','energy-constellations'],['orbit-speed'],['reward-stars','nova-reward-factor']];
function current(selection){
 const b=refs(),pick=id=>b.find(x=>x.id===id);
 if(selection.kind==='mechanic'){
  const id={sources:'orbEnergyFormula',gravity:'orbCommonFormula',conjunction:'orbConjunctionFormula',collapse:'orbRewardFormula',overdrive:'orbTouchFormula'}[selection.index];
  if(id){const x=pick(id),prices=selection.index==='gravity'?wellPriceRows():[],constants=mechanicConstants[selection.index]?.()||[];
   return {title:t({sources:'OR_ENERGY_SOURCES',gravity:'OR_GRAVITY',conjunction:'OR_SYZYGY',collapse:'OR_COLLAPSE_ACTION',overdrive:'OR_OVERDRIVE'}[selection.index]),lines:[...constants,...prices.map(r=>r[1])],refs:[...constants.map(()=>null),...prices.map(r=>r[0])],related:related(selection.index==='gravity'?['well-factor','well-level-speed']:x.refs),note:selection.index==='gravity'?t('OF_GRAVITY_NOTE'):x.note,named:false};
  }
 }
 if(selection.kind==='orbit'){
  const i=selection.index;
  const rows=[
   ['orbit-period','P_i='+data.period[i]+'\\text{ s}'],
   ...orbitPriceRows(i)
  ];
  const related=[
   [i===0?'total-rate':'orbit-rate',i===0?t('OR_ENERGY_S'):orbitName(i-1)+' / '+t('OR_S')],
   ['orbit-per-turn',t('OF_PER_TURN')],
   ['orbit-frequency',t('OR_SOURCE_DISPLAY_FREQUENCY')],
   ['all-output',t('OR_FORMULA_TERMS_0')],
   ['tier-boost',t('ES_TIER')],
   ['tier-level',t('OF_TIER_LEVEL')]
  ].map(([ref,label])=>({ref,label}));
  if(i>=4)related.push({ref:'outer-orbit-speed',label:t('OR_FORMULA_TERMS_36')});
  return {title:orbitName(i),description:'',orbit:i,named:false,lines:rows.map(r=>r[1]),refs:rows.map(r=>r[0]),production:{from:orbitName(i),to:i===0?t('OR_FORMULA_TERMS_18'):orbitName(i-1),index:i-1},related};
 }
 if(selection.kind==='upgrade'){
  const i=selection.index,lines=[...effectLines(upEffects(i)),T('OF_UPGRADE_COST')+'='+numberTex(data.upgradeCosts[i])];
  return {title:upgradeName(i),lines,related:related(upgradeRefs[i]),named:false};
 }
 return pick('orbEnergyFormula');
}
globalThis.OGOrbitalFormulas=Object.freeze({gameMinutesTex,timeFlowLines,flowResearch,flowBlackhole,flowTrial,sourceLines,energyGroup,researchEnergy,stageEnergy,trialEnergy,ft,sf,ef,lev,af,flag,activeFlag,anomalyOrbit,challengePower,heatPower,costPower,sparkRateTex,orbitRateTex,upgradeParam,starParam,active,mulFactor,addFactor,val,benefit,touchParam,anomalyParam,rewardParam,ruleParam,doneFlag,rewardMul,rewardAdd,ruleMul,upgradeFormula,nodeFormula,costTex,references,current,constellation,constellationKeys,constellationFactor:c,related,elementRefs,anomalyRefs,effectLines,elementEffects,upgradeEffects:upEffects,starEffects,star:i=>i===16?{title:starName(i),lines:selectedStar(i),named:true,related:related(starRefs[i]||[])}:({title:starName(i),description:t('STAR_EFFECT_'+i),note:[31,33,34].includes(i)?t('FORMULA_RESET_OVERRIDE'):i===16?t('FORMULA_WINDBOX_NOTE'):[3,7].includes(i)?t('FORMULA_OVERDRIVE_NOTE'):'',lines:selectedStar(i),related:related(starRefs[i]||[]),named:false})});
})();

;
/* Sorted sampled timeline operations, used by the single live simulation and route replay. */
(function(root){
'use strict';
function upperBound(points,time){let lo=0,hi=points.length;while(lo<hi){const mid=(lo+hi)>>1;if(points[mid].time<=time)lo=mid+1;else hi=mid}return lo}
function prefixEnd(points,time){let lo=0,hi=points.length;while(lo<hi){const mid=(lo+hi)>>1;if(points[mid].time<time-1e-9)lo=mid+1;else hi=mid}return lo}
function indexAt(points,time){return Math.max(0,upperBound(points,time)-1)}
function sample(points,time){return points[indexAt(points,time)]}
function replaceLiveSegment(result,segment,at){
 const end=at+segment.elapsed,points=result.points,begin=prefixEnd(points,at+1e-8),cut=prefixEnd(points,end+1e-8);
 const actual=segment.points.slice(1).map(f=>({...f,time:at+f.time}));
 if(cut-begin===actual.length){for(let i=0;i<actual.length;i++)points[begin+i]=actual[i]}
 else points.splice(begin,cut-begin,...actual);
 const eb=prefixEnd(result.events,at+1e-8),ee=prefixEnd(result.events,end+1e-8);
 result.events.splice(eb,ee-eb,...segment.events.filter(e=>e.time>1e-8).map(e=>({...e,time:at+e.time})));
 return {end,frame:actual.at(-1)};
}
function appendForecast(result,segment,at,cursor){
 if(!result||(at>cursor+1e-8&&result.elapsed!==at)||at+segment.elapsed<=cursor+1e-8)return false;
 if(segment.limit){result.limit=true;result.halt=segment.halt}
 if(segment.elapsed<=0)return false;
 for(const f of segment.points.slice(1))if(at+f.time>cursor+1e-8)result.points.push({...f,time:at+f.time});
 for(const e of segment.events)if(at+e.time>cursor+1e-8)result.events.push({...e,time:at+e.time});
 result.elapsed=at+segment.elapsed;return true
}
// Keep the last hour plus a one-minute anchor buffer for rolling forecasts.
function trimHistory(result,cursor){
 if(!result?.points.length||cursor-result.points[0].time<=3600)return false;
 const n=Math.min(result.points.length-1,prefixEnd(result.points,cursor-3540));
 if(!n)return false;
 result.points=result.points.slice(n);
 result.events=result.events.filter(e=>e.time>=result.points[0].time);
 return true;
}
root.OGTimeline=Object.freeze({upperBound,prefixEnd,indexAt,sample,replaceLiveSegment,appendForecast,trimHistory});
})(globalThis);

;
/* Active simulation session gateway. Engines own their clocks; views never integrate independently. */
(function(){
'use strict';
const engines=new Map();let mode='sim';
 const UI_REFRESH_MS=250;
const active=()=>engines.get(mode);
function register(name,adapter){
 if(!adapter||['getState','getFrame','play','pause','reset','seek'].some(k=>typeof adapter[k]!=='function'))throw Error('Invalid simulation adapter: '+name);
 engines.set(name,Object.freeze(adapter));
}
function publish(){document.dispatchEvent(new Event('og:simulation-frame'))}
function select(name){if(!engines.has(name))throw Error('Unknown simulation adapter: '+name);mode=name;publish()}
globalThis.OGSimulationSession=Object.freeze({
 UI_REFRESH_MS,register,select,publish,mode:()=>mode,
 state:()=>active()?.getState()||{},
 frame:()=>active()?.getFrame()||null,
 play:()=>active()?.play(),
 pause:()=>active()?.pause(),
 reset:()=>active()?.reset(),
 seek:(time)=>active()?.seek(time),
 // navigation remains in the workspace controller
 openSettings:()=>globalThis.OGSimulationNavigation?.settings(),
 openAutomation:category=>globalThis.OGSimulationNavigation?.automation(category)
});
})();

;
/* Official sample fit; not source-code verified. */
(function(){
'use strict';
const multiplier=n=>1+2/(1+(50/n)**3);
const display=n=>Math.round(multiplier(n)*100);
function infer(raw){
 const v=typeof raw==='string'&&raw.trim()===''?NaN:Number(raw),target=Math.round(v*100);
 if(!Number.isFinite(v)||v<1||v>3||Math.abs(v*100-target)>1e-8)return {valid:false,count:null,flow:1};
 let lo=0,hi=1;while(display(hi)<target)hi*=2;
 while(lo<hi){const mid=Math.floor((lo+hi)/2);if(display(mid)<target)lo=mid+1;else hi=mid}
 if(display(lo)!==target)return {valid:false,count:null,flow:1};
 return {valid:true,count:lo,flow:multiplier(lo)};
}
const api=Object.freeze({multiplier,infer});
globalThis.OGPrimordialVeteran=api;if(typeof module!=='undefined')module.exports=api;
})();

;
/* Read initial configuration from the UI once per simulation request. */
(function(){
'use strict';
const $=id=>document.getElementById(id);
const number=(id,min,max,def)=>{const v=Number($(id)?.value);return Number.isFinite(v)?Math.max(min,Math.min(max,v)):def};
const pressed=id=>$(id).getAttribute('aria-pressed')==='true';
function veteran(){return OGPrimordialVeteran.infer(safeStorage.getItem('og-veteran-display')??'2.53')}
// The achievements page can replace this provider with a fixed snapshot
// without changing any model, worker, or calculator entry point.
let achievementProvider=()=>OGAchievementEffects.snapshot;
function setAchievementProvider(provider){
 if(provider!==null&&typeof provider!=='function')throw new TypeError('Achievement provider must be a function');
 achievementProvider=provider;
}
function achievement(){
 return OGOrbitProduction.normalizeAchievement(achievementProvider?achievementProvider():OGAchievementEffects.snapshot);
}
// Catalogue configuration is global; applied effects belong to the selected universe.
// Both early simulation presets and the historical route are isolated from V+.
function forPreset(preset){
 const early=SupernovaModel.isEarlyUniverse({startPreset:preset}),a=early?OGOrbitProduction.normalizeAchievement():achievement();
 return {timeFlow:early?veteran().flow:1,achievementEffects:a,achievements:a.count,achievementMultiplier:a.multiplier};
}
function caseReplay(){return {...forPreset('primordial'),fromStart:true,startPreset:'primordial',universeMode:'primordial'}}
function common(){return globalThis.ogSimulationMode==='case'?caseReplay():forPreset($('simStartPreset').value)}
function earlyUniverse(){return globalThis.ogSimulationMode==='case'||SupernovaModel.isEarlyUniverse({startPreset:$('simStartPreset').value})}
function researchChoices(){try{const a=JSON.parse(safeStorage.getItem('og-bh-research-choices')||'{}');return OGBlackHole.normalizeResearchChoices(a)}catch{return {}}}
 let cachedProfile=null;
 function nova(){const preset=$('simStartPreset').value,late=['normal-full','normal-inherited','normal-nature'].includes(preset);if(late&&!cachedProfile)cachedProfile=OGGenesisRuntime.profile();return {lateProfile:late?cachedProfile:null,nextDistortions:OGDistortionDraft.snapshot().levels,...globalThis.ogLowerAutomation?.(),fromStart:$('simStartPreset').value!=='full-map',universeMode:SupernovaModel.isEarlyUniverse({startPreset:preset})?'primordial':'normal',startPreset:$('simStartPreset').value,...forPreset(preset),capStart:50,growth:1.02,policy:pressed('snAuto')?'cap':'none',gameNova:$('snGameNova').checked,autoElements:$('snHydrogen').checked,factoryElements:pressed('snFactoryElements'),autoChallenges:pressed('snChallenges'),researchChoices:researchChoices()}}
globalThis.OGSimulationSettings=Object.freeze({number,achievement,setAchievementProvider,common,caseReplay,earlyUniverse,nova,veteran,windowSeconds:()=>number('snMinutes',.1,60,3)*60});
})();

;
/* Shared initial / in-game automation preferences. No DOM or simulator clock. */
(function(){
'use strict';
const ivDefaults=()=>({singularity:true,upgrades:true,research:true,feed:true,burst:true,trials:true});
function load(storage){
 const get=k=>storage.getItem(k)!=='false',game={orbits:Array(8).fill(true),groups:[true,true],well:true,upgrade:true,conjunction:true,collapse:true,stars:true};
 try{const a=JSON.parse(storage.getItem('og-game-auto')||'null');if(a&&a.orbits?.length===8&&a.groups?.length===2)Object.assign(game,a)}catch{}
 game.stars=game.stars??true;
 game.genesis=Object.fromEntries(['genesis','repeat','freeze'].map(k=>[k,typeof game.genesis?.[k]==='boolean'?game.genesis[k]:true]));
 const legacyFastBurst=game.blackhole?.fastBurst!==false;
 game.blackhole=Object.fromEntries(Object.entries(ivDefaults()).map(([k,v])=>[k,typeof game.blackhole?.[k]==='boolean'?game.blackhole[k]:v]));
 const buy=get('og-factory-buy'),initial={buy,groups:[buy,buy],orbits:Array(8).fill(true),well:buy,upgrade:buy,conjunction:get('og-factory-conjunction'),collapse:get('og-auto-collapse'),stars:get('og-factory-stars'),singularity:true,blackholeBuy:true,fastBurst:legacyFastBurst};
 try{const a=JSON.parse(storage.getItem('og-initial-automation')||'null');if(a&&a.groups?.length===2&&a.orbits?.length===8)Object.assign(initial,a)}catch{}
 function setInitialBuy(v){initial.buy=!!v;initial.groups=[!!v,!!v];initial.orbits=Array(8).fill(true);initial.well=initial.upgrade=!!v}
 initial.fastBurst=typeof initial.fastBurst==='boolean'?initial.fastBurst:legacyFastBurst;
 setInitialBuy(initial.buy);
 const replay={blackhole:Object.fromEntries(Object.keys(ivDefaults()).map(k=>[k,false])),linked:true,initialFallback:true,groups:[true,true],orbits:Array(8).fill(true),well:true,upgrade:true,conjunction:true,collapse:false,stars:false,initial:{buy:true,conjunction:true,collapse:false,stars:false,singularity:false,blackholeBuy:false,fastBurst:false}};
 function save(){storage.setItem('og-game-auto',JSON.stringify(game));storage.setItem('og-initial-automation',JSON.stringify(initial));storage.setItem('og-auto-collapse',initial.collapse);storage.setItem('og-factory-buy',initial.buy);storage.setItem('og-factory-conjunction',initial.conjunction);storage.setItem('og-factory-stars',initial.stars)}
 function snapshot(){return {automation:{...game,blackhole:{...game.blackhole},genesis:{...game.genesis},groups:game.groups.slice(),orbits:game.orbits.slice(),initial:{...initial,groups:initial.groups.slice(),orbits:initial.orbits.slice()},factoryBuy:initial.buy,factoryConjunction:initial.conjunction,initialFallback:true,linked:true},autoStars:initial.stars,autoCollapse:initial.collapse}}
 return {game,initial,replay,save,snapshot,setInitialBuy};
}
globalThis.OGAutomationPreferences=Object.freeze({load});
})();

;
/* Render and bind the same automation panel wherever the workspace hosts it. */
(function(){
'use strict';
globalThis.createOGAutomationPanel=function({prefs,getFrame,onChange,planetColors}){
 const $=id=>document.getElementById(id),model=OrbitalModel,gameAuto=prefs.game,initialAuto=prefs.initial,caseAutomation=prefs.replay,setInitialBuy=prefs.setInitialBuy,words=()=>localeList('OR_AUTOMATION_LABELS',18);
 const el=(tag,cls,str,parent)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(str!==undefined)e.textContent=str;if(parent)parent.append(e);return e};
function paintAutoControl(){
 $('orbFactoryStars').setAttribute('aria-pressed',String(initialAuto.stars));$('orbFactoryStarsLabel').textContent=t("OR_INITIAL_AUTO_BUY_STARS");
 const b=$('orbAutoCollapse');b.disabled=false;b.setAttribute('aria-pressed',String(initialAuto.collapse));
 b.querySelector('[data-i]').textContent=words()[9];$('orbAutoCollapseHint').textContent=words()[10];
 $('orbFactoryBuy').setAttribute('aria-pressed',String(initialAuto.buy));$('orbFactoryBuyLabel').textContent=words()[8];$('orbFactoryConjunction').setAttribute('aria-pressed',String(initialAuto.conjunction));$('orbFactoryConjunctionLabel').textContent=t("OR_INITIAL_AUTO_SYZYGY")||'Initial auto-syzygy';
}
function paintGameAutomation(){const frame=getFrame();
 const root=$('orbGameAuto'),m=frame?.nodes||[],record=frame?.milestoneRecord??0,w=words(),unlocked=(kind,i)=>model.automationUnlocked(kind,record,m,i);
 const read=id=>$(id).type==='checkbox'?$(id).checked:$(id).getAttribute('aria-pressed')==='true';
 const write=(id,value)=>{const e=$(id);if(e.type==='checkbox')e.checked=value;else e.setAttribute('aria-pressed',String(value));safeStorage.setItem('og-'+id,String(value))};
 const inCase=globalThis.ogSimulationMode==='case';
 const bh=frame?.blackhole,singularityUnlocked=globalThis.OGBlackHole.singularityAutoUnlocked(bh),novaBlocked=frame?.challenge!=null||bh?.trial>=0,peakMass=bh?Math.max(bh.mass??0,bh.peak??0):0,initialNovaAvailable=!!frame&&!novaBlocked&&OGWide.cmp(frame.novaReward??0,0)>0;
 const key=JSON.stringify([lang,inCase,frame?.autoNovaHoldCode,!!bh?.born,!!frame?.waitingSingularity,!!frame?.waitingFirstSingularity,!!frame?.waitingHorizon,novaBlocked,initialNovaAvailable,!!frame?.initialSingularityAvailable,!!frame?.firstAutoNovaPending,!!frame?.climbingGenesis,!!frame?.genesis,!!bh?.originAutoSingularity,(bh?.singularities??0)>0,peakMass>=1,peakMass>=2,peakMass>=3,!!bh?.recommended,m,record>=40,record>=45,record>=78,!!frame?.waiting,gameAuto,initialAuto,...['snGameNova','snHydrogen','snAuto','snFactoryElements','snChallenges'].map(read)]);
 if(root.dataset.key===key)return;root.dataset.key=key;

 const refresh=()=>{prefs.save();paintAutoControl();onChange()};
 for(const initial of [false,true]){
  const prefs=inCase?(initial?caseAutomation.initial:caseAutomation):(initial?initialAuto:gameAuto),panel=$(initial?'simInitialAutoGrid':'orbGameAutoGrid');panel.replaceChildren();
  const box=(kind,title,on,cb,{gate=null,index=0,orbits=null}={})=>{
   const row=el('div','og-auto-box',undefined,panel),head=el('div','og-auto-head',undefined,row);el('strong','',title,head);
   const takeover=initial?(kind==='buy'?[unlocked('orbit',0),unlocked('orbit',4),unlocked('well'),unlocked('upgrade')]:kind==='blackholeBuy'?[OGBlackHole.voidAutomationUnlocked(bh,1),OGBlackHole.voidAutomationUnlocked(bh,2)]:null):null,partial=!!takeover&&takeover.some(Boolean)&&!takeover.every(Boolean);
   const controls=el('div','og-auto-control',undefined,head),available=kind==='blackholeBuy'?OGBlackHole.voidAutomationUnlocked(bh,2):kind==='fastBurst'?!!bh?.earlyRadiationAutomation&&OGBlackHole.radiationAutoUnlocked(bh):kind==='singularity'?singularityUnlocked:kind==='buy'?(unlocked('orbit',0)&&unlocked('orbit',4)&&unlocked('well')&&unlocked('upgrade')):kind==='challenge'||unlocked(kind,index),locked=!initial&&!available||initial&&((kind==='nova'&&!available&&!initialNovaAvailable)||((kind==='fastBurst'||kind==='blackholeBuy')&&!bh?.born)||(kind==='singularity'&&!available&&!frame?.initialSingularityAvailable)),taken=initial&&available&&kind!=='challenge'&&!(kind==='singularity'&&frame?.firstAutoNovaPending),initialLocked=initial&&!taken&&(!on||locked),waiting=(kind==='singularity'&&initial&&!!frame?.firstAutoNovaPending||kind==='collapse'&&!!frame?.waiting||kind==='nova'&&!!frame?.autoNovaHoldCode)&&on&&!locked&&!taken;
   el('span','og-auto-status '+(locked||taken||initialLocked?'is-locked':waiting?'is-waiting':on?'is-running':'is-stopped'),taken?t('SIM_INITIAL_TAKEN_OVER'):partial?t('SIM_INITIAL_PARTIAL_TAKEOVER'):initialLocked?t('SIM_INITIAL_LOCKED'):locked?w[14]:waiting?(kind==='nova'?t('SN_HOLD_'+frame.autoNovaHoldCode):w[17]):t(initial?'SIM_INITIAL_UNLOCKED':on?'OR_RUNNING':'OR_STOPPED'),controls);
   if(partial){const labels=kind==='buy'?[w[2],w[3],w[4],w[5]]:[t('SIM_AUTO_BH_UPGRADES'),t('SIM_AUTO_BH_RESEARCH')];controls.title=labels.map((label,i)=>label+'：'+t(takeover[i]?'SIM_INITIAL_TAKEN_OVER':'SIM_INITIAL_UNLOCKED')).join('\n');}
   const toggle=el('button','og-auto-switch',undefined,controls);toggle.type='button';toggle.setAttribute('aria-label',title);toggle.setAttribute('aria-pressed',String(on));toggle.dataset[initial?'initialAutoKey':'gameAutoKey']=kind==='orbit'?'group-'+(index<4?0:1):kind;toggle.dataset.gameUnlocked=String(available);el('span','og-switch-indicator',undefined,toggle);
   toggle.disabled=inCase;toggle.onclick=()=>{if(inCase)return;cb(!on);refresh()};
   if(orbits){const options=el('div','og-auto-options',undefined,row);for(const i of orbits){const b=el('button','og-auto-toggle og-auto-orbit',orbitName(i),options);b.type='button';b.setAttribute('aria-pressed',String(prefs.orbits[i]));b.setAttribute('aria-label',orbitName(i));b.dataset[initial?'initialAutoKey':'gameAutoKey']='orbit-'+i;b.dataset.groupEnabled=String(on);b.dataset.gameUnlocked=String(available);b.style.setProperty('--auto-color',planetColors[i].split(',')[0]);b.disabled=inCase;b.onclick=()=>{if(inCase)return;prefs.orbits[i]=!prefs.orbits[i];refresh()}}}
   if(locked&&gate!==null){const milestone=gate>=40,link=el('button','og-auto-gate-link og-auto-lock',milestone?'e'+gate:starName(gate),row);link.type='button';if(milestone)link.onclick=()=>{document.querySelector('[data-view-target=supernova]')?.click();const target=document.querySelector('.sn-milestone[data-exp="'+gate+'"]');if(target)globalThis.ogFlashFormulaTarget?.(target)};else{link.dataset.unlockNode=gate;link.onclick=()=>globalThis.ogInspectOrbital('star',gate)}}
  };
  if(initial)box('buy',t('SIM_INITIAL_BUY'),prefs.buy,setInitialBuy);
  else for(let g=0;g<2;g++)box('orbit',w[2+g],prefs.groups[g],v=>prefs.groups[g]=v,{gate:8+g,index:g*4,orbits:Array.from({length:4},(_,i)=>i+g*4)});
  for(const [k,gate,i] of [['well',10,4],['upgrade',11,5],['conjunction',2,6],['collapse',11,7]])if(!initial||!['well','upgrade'].includes(k))box(k,k==='collapse'?t(initial?'SIM_INITIAL_AUTO_COLLAPSE':'SIM_OPTIMAL_AUTO_COLLAPSE'):w[i],prefs[k],v=>prefs[k]=v,{gate});
  box('stars',t('OR_AUTOMATIC_STAR_PURCHASE'),prefs.stars,v=>prefs.stars=v,{gate:45});
  const nova=initial?'snAuto':'snGameNova',elements=initial?'snFactoryElements':'snHydrogen';
  box('nova',t(initial?'SIM_INITIAL_AUTO_NOVA':'SIM_OPTIMAL_AUTO_NOVA'),!inCase&&read(nova),v=>write(nova,v),{gate:initial?40:45});
  box('elements',t('SN_AUTO_H'),!inCase&&read(elements),v=>write(elements,v),{gate:78});
  if(initial)box('challenge',t('SN_AUTO_CHALLENGES'),!inCase&&read('snChallenges'),v=>write('snChallenges',v));
   if(initial){box('singularity',t('SIM_FIRST_AUTO_SINGULARITY'),!inCase&&!!prefs.singularity,v=>prefs.singularity=v);box('blackholeBuy',t('SIM_INITIAL_BH_BUY'),!inCase&&!!prefs.blackholeBuy,v=>prefs.blackholeBuy=v);box('fastBurst',t('SIM_AUTO_BH_FAST_BURST'),!inCase&&!!prefs.fastBurst,v=>prefs.fastBurst=v);}
 }
 // IV uses the same preference store and session frame; never creates a separate clock.
 const iv=inCase?caseAutomation.blackhole:gameAuto.blackhole;
 for(const [id,items] of [['orbGameAutoGrid',[['singularity','SIM_AUTO_BH_SINGULARITY',0]]],['simVoidAutoGrid',[['upgrades','SIM_AUTO_BH_UPGRADES',1],['research','SIM_AUTO_BH_RESEARCH',2],['burst','SIM_AUTO_BH_BURST',bh?.earlyRadiationAutomation?0:3],['feed','SIM_AUTO_BH_FEED',1],['trials','SIM_AUTO_BH_TRIALS',0]]]]){
  const panel=$(id);if(id!=='orbGameAutoGrid')panel.replaceChildren();
  for(const [kind,label,gate] of items){
   const row=el('div','og-auto-box',undefined,panel),head=el('div','og-auto-head',undefined,row),title=t(label);el('strong','',title,head);
   const controls=el('div','og-auto-control',undefined,head),available=kind==='singularity'?singularityUnlocked:kind==='burst'?OGBlackHole.radiationAutoUnlocked(bh):OGBlackHole.voidAutomationUnlocked(bh,gate),on=!!iv[kind];
   el('span','og-auto-status '+(!available?'is-locked':on?'is-running':'is-stopped'),!available?w[14]:t(on?'OR_RUNNING':'OR_STOPPED'),controls);
   const toggle=el('button','og-auto-switch',undefined,controls);toggle.type='button';toggle.dataset.ivAutoKey=kind;toggle.dataset.gameUnlocked=String(available);toggle.setAttribute('aria-label',title);toggle.setAttribute('aria-pressed',String(on));toggle.disabled=inCase;el('span','og-switch-indicator',undefined,toggle);
   toggle.onclick=()=>{if(inCase)return;iv[kind]=!on;refresh()};
   if(!available){const link=el('button','og-auto-gate-link og-auto-lock',kind==='singularity'?t('BH_AUTO_SINGULARITY_UNLOCK'):gate?'e'+gate:t('BH_UI_SINGULARITY'),row);link.type='button';link.onclick=()=>{document.querySelector('[data-view-target=blackhole]')?.click();const target=document.querySelector(gate?'.bh-stage[data-bh-formula-key="stage:'+(gate-1)+'"]':'[data-bh-formula-key="singularity"]');if(target)globalThis.ogFlashFormulaTarget?.(target)}}
  }
 }

 // V/VII automation is available only for the full-unlock runtime.
 const late=$('simGenesisAutoGrid');late.replaceChildren();
 for(const [kind,label] of [['genesis','SIM_IMMEDIATE_AUTO_GENESIS'],['repeat','CF_AUTO_REPEAT'],['freeze','LATE_AUTO_FREEZE']]){
  const row=el('div','og-auto-box',undefined,late),head=el('div','og-auto-head',undefined,row),title=t(label);
  el('strong','',title,head);const controls=el('div','og-auto-control',undefined,head);
  el('span','og-auto-status'+(frame?.genesis?'':' is-locked'),t(frame?.genesis?(gameAuto.genesis[kind]?'OR_RUNNING':'OR_STOPPED'):'CF_AUTO_NOT_MODELED'),controls);
  const toggle=el('button','og-auto-switch',undefined,controls);toggle.type='button';toggle.dataset.genesisAutoKey=kind;
  toggle.setAttribute('aria-label',title);toggle.setAttribute('aria-pressed',String(!!gameAuto.genesis[kind]));toggle.disabled=inCase;
  el('span','og-switch-indicator',undefined,toggle);
  toggle.onclick=()=>{if(inCase)return;gameAuto.genesis[kind]=!gameAuto.genesis[kind];refresh();paintGameAutomation();document.dispatchEvent(new Event('og:genesis-auto'))};
 }

}

 return {paintAutoControl,paintGameAutomation};
};
})();

;
/* Orbital workbench: interactive formula inspector and sampled simulation replay. */
(function(){
'use strict';
const W=OGWide,data=OG_STAR_DATA,model=OrbitalModel,all=data.cost.map((_,i)=>i),adj=all.map(i=>data.edges.filter(e=>e.includes(i)).map(e=>e[0]===i?e[1]:e[0])),cost=s=>[...s].reduce((v,i)=>v+data.cost[i],0),groupIds=OG_STAR_GROUPS;
const {gameMinutesTex,ft,sf,ef,lev,af,flag,activeFlag,anomalyOrbit,challengePower,heatPower,costPower,sparkRateTex,orbitRateTex,upgradeParam,starParam,active,mulFactor,addFactor,val,benefit,touchParam,anomalyParam,rewardParam,ruleParam,doneFlag,rewardMul,rewardAdd,ruleMul,upgradeFormula,nodeFormula,costTex}=OGOrbitalFormulas;
const svgNS='http://www.w3.org/2000/svg',svg=(tag,a,p)=>{const e=document.createElementNS(svgNS,tag);for(const [k,v] of Object.entries(a))e.setAttribute(k,v);if(p)p.append(e);return e},el=(tag,cls,text,p)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(text!==undefined)e.textContent=text;if(p)p.append(e);return e};
const automationPrefs=OGAutomationPreferences.load(safeStorage),gameAuto=automationPrefs.game,initialAuto=automationPrefs.initial,caseAutomation=automationPrefs.replay,setInitialBuy=automationPrefs.setInitialBuy;
 let started=false;
const words=()=>(localeList("OR_AUTOMATION_LABELS",18)||[]);
let selected=new Set(),previous=new Set(),focused=null,orbitId=null,upgradeId=0,lastUpgradeId=0,mechanic=null,mode='custom',frames=[],frame=null,duration=0,index=0,cursor=0,playing=false,lastTick=0,raf=0,lastPaint=0,graphCursor=null,mapKey='',routeStarts=[],routeStepEnds=[];
const chartSeries=[['energy','#7ce4e9','STAR_ENERGY'],['gameRate','#ad9cff','OR_GAME_RATE'],['dust','#efc477','STAR_DUST']],visibleSeries=new Set(chartSeries.map(x=>x[0]));
const planetColors=['#7ee9ef,#359dac','#e1eaff,#859cbe','#7be7cb,#37a88c','#f6d36c,#c3923e','#ffb87f,#bc7046','#f5a1c9,#a65e91','#c2aaff,#725bb9','#a8d5ff,#4c75ac'],upgradeIcons=['✦','≈','↻','♨','⊕','◷','Ⅲ','⌁','≋','◈'];
const fmt=n=>W.formatSimulationValue(n,lang);
const timeText=s=>{s=Math.max(0,Number(s)||0);const ms=Math.round(s*1000);return String(Math.floor(ms/60000)).padStart(2,'0')+':'+String(Math.floor(ms/1000)%60).padStart(2,'0')+'.'+String(ms%1000).padStart(3,'0')};
const nodesFromMask=m=>all.filter(i=>Math.floor(m/2**i)%2===1);


let formulaSelection={kind:'upgrade',index:0},lastFormulaStar=0,lastFormulaGroup=null;
try{const v=JSON.parse(safeStorage.getItem('og-orbit-formula-selection')||'null');if(v&&((v.kind==='orbit'&&Number.isInteger(v.index)&&v.index>=0&&v.index<8)||(v.kind==='upgrade'&&Number.isInteger(v.index)&&v.index>=0&&v.index<10)||(v.kind==='mechanic'&&['gravity','conjunction','collapse','sources','overdrive'].includes(v.index))))formulaSelection=v;const j=Number(safeStorage.getItem('og-star-formula-selection'));if(Number.isInteger(j)&&j>=0&&j<37)lastFormulaStar=j;const g=safeStorage.getItem('og-star-formula-group');if(groupIds.some(([k])=>k===g))lastFormulaGroup=g}catch{}
function rememberFormula(){safeStorage.setItem('og-orbit-formula-selection',JSON.stringify(formulaSelection));safeStorage.setItem('og-star-formula-selection',String(lastFormulaStar));safeStorage.setItem('og-star-formula-group',lastFormulaGroup||'')}

globalThis.ogCurrentOrbitalFormula=()=>OGOrbitalFormulas.current(formulaSelection);
globalThis.ogCurrentOrbitalFormulaId=()=>formulaSelection.kind==='mechanic'&&formulaSelection.index==='collapse'?'combined|collapse-mechanism':formulaSelection.kind==='mechanic'&&formulaSelection.index==='sources'?'combined|term:total':'I|'+formulaSelection.kind+':'+formulaSelection.index;
globalThis.ogCurrentStarFormulaId=()=>lastFormulaGroup?'II|group:'+lastFormulaGroup:'II|star'+lastFormulaStar;
globalThis.ogCurrentStarFormula=()=>lastFormulaGroup?OGOrbitalFormulas.constellation(lastFormulaGroup):OGOrbitalFormulas.star(lastFormulaStar);
function selectPanel(kind,i,reveal=false){formulaSelection={kind,index:i};rememberFormula();const v=kind==='orbit'?orbitId:kind==='upgrade'?upgradeId:mechanic;orbitId=upgradeId=mechanic=null;focused=null;if(reveal||v!==i){if(kind==='orbit')orbitId=i;else if(kind==='upgrade')upgradeId=i;else mechanic=i}paintPanels();renderMap();globalThis.OGFormulaPrefab?.selectCurrent('I')}
function orbitGlyph(i,host){const [hi,lo]=planetColors[i].split(','),g=svg('svg',{viewBox:'-6 -6 56 56','aria-hidden':'true'},host),circle=(cx,cy,r,fill,opacity=1)=>svg('circle',{cx,cy,r,fill,opacity},g),path=(d,stroke,sw=1.7)=>svg('path',{d,stroke,'stroke-width':sw,fill:'none','stroke-linecap':'round'},g);
 if(i===0){svg('path',{d:'M22 2 L26 17 L42 22 L26 27 L22 42 L17 27 L2 22 L17 17Z',fill:hi},g);circle(22,22,5,'#fff')}
 else if(i===1){circle(21,22,13,lo);circle(16,16,10,hi);circle(25,14,10,'#18263a');circle(35,32,2,hi)}
 else if(i===2){circle(22,22,12,lo);circle(18,16,8,hi,.6);svg('ellipse',{cx:22,cy:22,rx:20,ry:7,stroke:hi,'stroke-width':1.5,fill:'none',transform:'rotate(-25 22 22)'},g)}
 else if(i===3){circle(22,22,17,lo,.22);circle(22,22,12,lo);circle(22,22,8,hi);for(let k=0;k<8;k++){const a=k*Math.PI/4;svg('line',{x1:22+Math.cos(a)*15,y1:22+Math.sin(a)*15,x2:22+Math.cos(a)*20,y2:22+Math.sin(a)*20,stroke:hi,'stroke-width':1.4},g)}}
 else if(i===4){svg('ellipse',{cx:22,cy:22,rx:20,ry:11,stroke:hi,fill:'none','stroke-width':1,transform:'rotate(-25 22 22)'},g);circle(14,25,9,lo);circle(29,17,9,hi);circle(12,22,3,hi,.9)}
 else if(i===5){for(const [x,y,r] of [[22,21,6],[12,14,4],[30,12,4],[31,30,5],[13,32,3],[8,24,2],[27,22,2]]){circle(x,y,r,lo,.8);circle(x,y,r*.55,hi)}}
 else if(i===6){for(const [x,y,r] of [[16,20,11],[26,17,10],[25,28,12],[13,29,7]])circle(x,y,r,lo,.44);path('M6 26 Q15 7 34 14 Q44 27 21 37',hi,2);circle(22,22,3,hi)}
 else{svg('ellipse',{cx:22,cy:22,rx:19,ry:11,fill:lo,opacity:.35,transform:'rotate(-30 22 22)'},g);path('M5 27 C8 5 40 4 38 24 C36 40 9 40 10 23 C12 12 32 11 31 24 C29 31 18 32 17 22',hi,2.2);circle(22,22,4,'#fff')}
 // The outer orbital path is a separate visual layer, driven by sampled game time.
 svg('circle',{cx:22,cy:22,r:24,fill:'none',stroke:hi,'stroke-width':'.8',opacity:'.45',class:'og-orbit-track'},g);
 const turn=svg('g',{class:'og-orbit-turn',transform:'rotate(0 22 22)'},g);
 svg('circle',{cx:22,cy:-2,r:2.4,fill:'#f6ffff',class:'og-orbit-marker'},turn);
}
function renderCards(){
 const orbit=$('orbOrbitCards');orbit.replaceChildren();
 for(let i=0;i<8;i++){
  const row=el('div','og-orbit-row',undefined,orbit);row.dataset.orbit=i;
  const b=el('button','og-orbit-card',undefined,row);b.type='button';b.dataset.orbit=i;
  const name=el('span','og-orbit-identity',undefined,b),c=el('span','og-planet',undefined,name);
  const [hi,lo]=planetColors[i].split(',');c.style.setProperty('--planet-hi',hi);c.style.setProperty('--planet',lo);orbitGlyph(i,c);
  const copy=el('span','og-orbit-copy',undefined,name);el('strong','',orbitName(i),copy);el('b','og-orbit-amount','0',copy);el('small','og-orbit-rate','0 / s',copy);el('small','og-unlock-hint','',copy);
  const tier=el('span','og-orbit-tier-cell',undefined,b);const tierHeader=el('span','og-tier-heading',undefined,tier);el('small','og-orbit-buy','',tierHeader);el('b','og-tier-label','T0',tierHeader);
  const dots=el('span','og-tier-dots',undefined,tier);for(let k=0;k<10;k++)el('i','',undefined,dots);el('small','og-tier-extra','',tier);
  const next=el('button','og-next-buy',undefined,row);next.type='button';el('strong','og-next-label',t('OR_BUY_ONE'),next);el('span','og-orbit-cost','—',next);el('small','og-next-state','',next);next.title=t('OR_NEXT_INSPECT');next.addEventListener('click',()=>{if(!manual('orbit',i))selectPanel('orbit',i)});b.addEventListener('click',()=>selectPanel('orbit',i));
  row.style.setProperty('--orbit-color',hi);row.style.setProperty('--output-color',i===0?'#79f2e5':planetColors[i-1].split(',')[0]);

 }
 const up=$('orbUpgradeCards');up.replaceChildren();
 for(let i=0;i<10;i++){const b=el('button','og-upgrade-card',undefined,up);b.type='button';b.dataset.upgrade=i;el('span','og-upgrade-icon',upgradeIcons[i],b);const copy=el('span','og-upgrade-copy',undefined,b);el('strong','',upgradeName(i),copy);el('small','og-upgrade-price',fmt(model.upgradeCosts[i]),copy);el('span','og-upgrade-state','◇',b);b.addEventListener('click',()=>selectPanel('upgrade',i));b.addEventListener('dblclick',()=>manual('upgrade',i))}
}
const outputUnit=i=>i===0?t('OR_ENERGY_PER_S'):t('OR_OUTPUT_PER_S',{NAME:orbitName(i-1)});
const orbitUnlocked=(f,i)=>i<f.maxorb&&(W.cmp(f.peak,model.base[i])>=0||W.cmp(f.orbits[i],0)>0);
const orbitUnlockHint=(f,i)=>i>=f.maxorb?t('OR_NODE_UNLOCK',{NODE:starName(i===6?0:17)}):t('OR_ENERGY_UNLOCK',{ENERGY:fmt(model.base[i])});
function paintOrbitMotion(){
 if(!frame)return;const next=globalThis.ogSimulationOwner==="supernova"?null:frames[index+1],mix=next&&next.rounds===frame.rounds&&next.time>frame.time?Math.max(0,Math.min(1,(cursor-frame.time)/(next.time-frame.time))):0;
 for(const row of $('orbOrbitCards').children){const i=+row.dataset.orbit,mark=row.querySelector('.og-orbit-turn');if(!mark)continue;
 const a=frame.orbitTurns?.[i]||0,b=next?.orbitTurns?.[i]??a;
 mark.setAttribute('transform','rotate('+(((a+(b-a)*mix)%1)*360)+' 22 22)');
 }
}
let lastSourcePaint=-Infinity,lastSourceLanguage=null,lastSourceFrame=null;
function paintEnergySources(f,source){
 const now=performance.now(),running=playing||globalThis.ogNovaControls?.getState()?.playing;
 if(lastSourceLanguage===lang&&now-lastSourcePaint<1000&&(running||f===lastSourceFrame))return;
 lastSourcePaint=now;lastSourceLanguage=lang;lastSourceFrame=f;
 const revUnit=t('OR_REV_S'),revolution=source.speed,multiplier=source.multiplier;
 $('orbSourceEquationLabel').textContent=t('OR_ENERGY_S')+' =';
 $('orbSourceSpark').textContent=t('OR_SOURCE_SPARK',{VALUE:fmt(f.sourceSpark)})+t('OR_');
 $('orbSourceBoost').textContent=t('OR_SOURCE_BOOST',{VALUE:fmt(multiplier)});
 $('orbSourceOrbitSpeed').textContent=t('OR_ORBIT')+' '+fmt(revolution)+' '+revUnit;
 $('orbSourceBase').textContent=t('OR_CORE_PULSE_AUTO_CLICK')+' +'+fmt(source.core)+' / '+t('OR_S');
 const hidePulse=W.cmp(source.core,0)===0;$('orbSourceBase').hidden=hidePulse;$('orbSourceBase').previousElementSibling.hidden=hidePulse;
 $('orbSourceTotal').textContent='+'+fmt(source.total)+' / '+t('OR_S');
 const label=k=>t('OR_PRODUCTION_FACTOR_LABELS_'+k);
 const parts=items=>{
  const merged=new Map();
  for(const [k,v] of items)if(W.cmp(v,1)!==0)merged.set(k,merged.has(k)?W.mul(merged.get(k),v):v);
  return [...merged].filter(([,v])=>W.cmp(v,1)!==0).map(([k,v])=>label(k)+' ×'+fmt(v)).join(' × ')||'1';
 };
 const factors=source.sourceFactors,power=factors.find(([k])=>k==='challengePower')?.[1]??1,heat=factors.find(([k])=>k==='heat')?.[1]??1;
 const orbitPower=factors.find(([k])=>k==='orbitPower')?.[1]??1;
 let expr=parts(factors.filter(([k])=>!['heat','challengePower','orbitPower'].includes(k)));
 if(orbitPower!==1)expr='('+expr+') ^'+fmt(orbitPower);
 if(heat!==1)expr='('+expr+') ^'+fmt(heat);
 if(power!==1)expr='('+expr+') ^'+fmt(power);
 if(source.postSparkSpeed!==1)expr+=' × '+label('sparkSpeed')+' ×'+fmt(source.postSparkSpeed);
 $('orbSourceMultiplierDetail').textContent=t('OR_TOTAL_MULTIPLIER')+' = '+(W.cmp(multiplier,0)===0?'0':expr)+' = ×'+fmt(multiplier);
 $('orbSourceSpeed').textContent=t('OR_REVOLUTION')+' = '+t('OR_BASE')+' 1 '+revUnit+
 (source.speedFactors.some(([,v])=>W.cmp(v,1)!==0)?' × '+parts(source.speedFactors):'')+
 (source.timeFactors.some(([,v])=>W.cmp(v,1)!==0)?' × ['+t('OR_SOURCE_TIME_FACTORS')+'] '+parts(source.timeFactors):'')+' = '+fmt(revolution)+' '+revUnit;
 const chain=$('orbSourceChain');chain.replaceChildren();
 const chainColor=i=>i===0?'#7ee9ef':planetColors[i].split(',')[0];
 for(const i of Array.from({length:8},(_,i)=>7-i).filter(i=>(started||globalThis.ogSimulationOwner==='supernova')&&orbitUnlocked(f,i))){
  const name=el('span','og-source-colored',orbitName(i),chain);name.style.color=chainColor(i);
  el('span','og-source-arrow',' −(',chain);
  const amount=el('span','og-source-colored','+'+fmt(source.rates[i]||0)+' / '+t('OR_S'),chain);amount.style.color=chainColor(i);
  el('span','og-source-arrow',') → ',chain);
 }
 if(chain.childElementCount){const end=el('span','og-source-colored',t('STAR_ENERGY'),chain);end.style.color=chainColor(0)}
 chain.hidden=!chain.childElementCount;
}
function paintPanels(){if(!frame)return;if(upgradeId!==null)lastUpgradeId=upgradeId;paintAutoControl();paintGameAutomation();const f=frame,readOnly=globalThis.ogSimulationMode==='case'||!globalThis.ogNovaControls?.getState()?.started,m=new Set(f.nodes),u=f.upgrades,p=f.purchases,tier=model.rules.tierBase({upgrade:u[4],star:m.has(18),bonus:.02*(f.levels?.Na||0),anomaly:f.completedChallenges?.includes(6),challenge:f.challenge===6}),A=f.active>1e-9;
 const source=model.productionDisplay(f);paintEnergySources(f,source);const compact=fmt;$('orbEnergy').textContent=compact(f.energy);$('orbEnergy').title=fmt(f.energy);$('orbWalletTitle').textContent=t("OR_RESOURCES");$('orbWalletDust').textContent=compact(f.dust||0);$('orbWalletCores').textContent=compact(f.cores||0);$('orbWalletDarkLabel').textContent=t("OR_DARK_MATTER");$('orbWalletOriginLabel').textContent=t("OR_ORIGIN");const dm=f.darkMatter??f.blackhole?.dm,dark=dm==null?null:typeof dm==='string'&&Number.isFinite(Number(dm))&&Number(dm)<1e300?Number(dm):dm;$('orbWalletDark').textContent=dark==null?'—':compact(dark);const origin=f.genesis?.origin??f.origin;$('orbWalletOrigin').textContent=origin==null?'—':compact(origin);$('orbOverdriveValue').textContent='×'+Number(f.overdrive??1).toFixed(2);const odPct=100*Math.max(0,Math.min(1,((f.overdrive??1)-1)/Math.max(.001,(f.overdriveMax??1.1)-1)));$('orbOverdriveBar').style.width=odPct+'%';$('orbCoreTouch').style.setProperty('--core-progress',odPct+'%');syncCoreTouch();$('orbCoreTouch').title=t("OR_TOUCH_CORE_MAX_10_PER_GAME_SECOND");$('orbCoreTouch').setAttribute('aria-label',$('orbCoreTouch').title);$('orbCoreFlow').textContent=t('OR_TIME_2')+' ×'+(typeof source.clock==='number'?source.clock.toFixed(2):fmt(source.clock));$('orbTouchReadout').textContent='+'+fmt(f.autoTouchEnergy||0)+' / '+t("OR_TOUCH");$('orbRate').textContent='+'+fmt(source.total)+' / '+t("OR_S");$('orbDust').textContent=fmt(f.dust);$('orbReward').textContent=fmt(f.totalEarnedDust??f.earned);$('orbReward').previousElementSibling.textContent=t('OR_CUM_DUST');$('orbRound').textContent=fmt(f.totalCollapses??f.rounds);$('orbTime').textContent=timeText(globalThis.ogSimulationOwner==='supernova'?f.time:cursor);$('starLiveTime').textContent=$('orbTime').textContent;$('starLiveDust').textContent=fmt(f.dust);$('starLiveDustRate').textContent='+'+fmt(W.mul(f.passiveDustRate||0,source.clock))+' / '+(t("OR_S"));$('starLiveCount').textContent=displaySets()[0].size+' / 37';
 const chargePercent=A?100:Math.max(0,Math.min(100,100*(1-f.charge/Math.max(.01,f.chargeTotal))));
 $('orbSyzygyStatus').textContent=t(A?'OR_ACTIVE':'OR_CHARGING',{SECONDS:fmt(A?f.active:f.charge)});
 $('orbSyzygyPercent').textContent=A?t('OR_CONJ_ACTIVE_BADGE'):Math.floor(chargePercent)+'%';
 $('orbSyzygyFactor').textContent='×'+fmt(f.conjunctionEnergy);$('orbSyzygySpeed').textContent='×'+fmt(f.conjunctionSpeed);
 const chargeProgress=A?100*f.active/f.duration:chargePercent;$('orbChargeBar').style.width=chargeProgress+'%';$('orbChargeRing').setAttribute('stroke-dasharray',chargeProgress+' 100');
 $('orbSyzygyAction').textContent=A?t('OR_CONJ_ACTIVE_BADGE'):f.charge<=1e-9?t("OR_READY_TO_ACTIVATE"):t('OR_SYZYGY');
 $('orbGravityLevel').textContent='Lv '+fmt(f.gravity);const wellBuy=model.affordableWell(f);$('orbGravityPrice').textContent=fmt(wellBuy.cost);$('orbGravityAction').textContent=t('OR_WELL_BUY',{NUMBER_1:fmt(wellBuy.count||1)});$('orbGravityGain').textContent=t('OR_WELL_GAIN',{PERCENT:fmt(100*(.06+.01*u[7]+.02*m.has(23)+.03*m.has(26)+.01*(f.levels?.N||0)+(f.completedChallenges?.includes(0)?.03:0)))});
 $('orbGravityAction').disabled=readOnly;$('orbSyzygyAction').disabled=readOnly;$('orbGravityFactor').textContent='×'+fmt(f.gravityFactor);$('orbGravityAction').classList.toggle('og-action-ready',W.cmp(f.energy,f.gravityPrice)>=0);$('orbSyzygyAction').classList.toggle('og-action-ready',!A&&f.charge<=1e-9);
 const challengeBlocked=f.challenge!=null,canCollapse=!challengeBlocked&&W.cmp(f.reward,0)>0,recommended=canCollapse&&f.recommended;$('orbCollapseBlocked').hidden=!challengeBlocked;$('starCollapseBlocked').hidden=!challengeBlocked;$('orbCollapseCaption').textContent=canCollapse?'COLLAPSE READY':'LAYER 1 · COLLAPSE';$('orbUniverseCaption').textContent=(t("OR_STATUS"));
 $('orbCollapsePending').hidden=canCollapse;$('orbCollapse').hidden=!canCollapse;$('orbCollapse').disabled=readOnly||challengeBlocked;$('orbCollapse').classList.toggle('og-collapse-ready',canCollapse);$('orbCollapseCard').classList.toggle('og-picked',mechanic==='collapse');
 const sourceCard=document.querySelector('.og-energy-sources');sourceCard.classList.toggle('og-picked',mechanic==='sources');sourceCard.setAttribute('aria-pressed',String(mechanic==='sources'));
 $('orbCollapse').setAttribute('aria-pressed',String(mechanic==='collapse'));$('orbCollapse').title=t('OR_COLLAPSE_INSPECT');
 const collapsePercent=100*Math.max(0,Math.min(1,W.log(W.max(1,f.peak))/12));$('orbCollapseState').textContent=canCollapse?t(recommended?'OR_RECOMMENDED_EST':'OR_COLLAPSE_READY'):collapsePercent.toFixed(1)+'%';$('orbCollapseState').classList.toggle('og-recommended',recommended);
 OGResetTimers.paint('orbCollapse',f.roundGameTime??0,f.bestCollapseGameTime);OGResetTimers.paint('starCollapse',f.roundGameTime??0,f.bestCollapseGameTime);
 $('orbCollapseReward').textContent='+'+fmt(f.reward);$('orbCollapseRecommended').hidden=!recommended;$('starCollapseRecommended').hidden=!recommended;
 $('orbCollapseProgress').style.width=collapsePercent+'%';$('starCollapseProgress').style.width=collapsePercent+'%';$('starCollapseCaption').textContent=canCollapse?'COLLAPSE READY':'NEXT COLLAPSE';$('starCollapsePending').hidden=canCollapse;$('starCollapseAction').hidden=!canCollapse;$('starCollapseAction').disabled=readOnly||challengeBlocked;$('starCollapseGain').textContent='+'+fmt(f.reward);$('starCollapsePercent').textContent=canCollapse?t(recommended?'OR_RECOMMENDED_EST':'OR_COLLAPSE_READY'):collapsePercent.toFixed(1)+'%';$('starCollapsePercent').classList.toggle('og-recommended',recommended);$('starCollapseInfo').textContent=canCollapse?t('OR_COLLAPSE_GAIN',{DUST:fmt(f.reward)}):t('OR_COLLAPSE_THRESHOLD',{ENERGY:fmt(f.peak)});
 $('orbCollapseThreshold').textContent=t('OR_COLLAPSE_ENERGY',{ENERGY:fmt(f.energy)});$('orbCollapseThreshold').title=t('OR_COLLAPSE_THRESHOLD',{ENERGY:fmt(f.peak)});$('orbCollapseStats').textContent=t('OR_COLLAPSE_STATS',{DUST:fmt(f.dust),COUNT:fmt(f.totalCollapses??f.rounds)});const dustExponent=.5+.1*m.has(20)+.02*(f.levels?.Ca||0);$('orbCollapseDustBoost').textContent=t('OR_COLLAPSE_DUST_BOOST',{BOOST:fmt(W.pow(W.add(1,f.dust),dustExponent)),EXP:Number(dustExponent.toFixed(2)).toString()});
 $('orbCoreMechanic').classList.toggle('og-picked',mechanic==='overdrive');$('orbCoreMechanic').setAttribute('aria-pressed',String(mechanic==='overdrive'));$('orbSyzygy').classList.toggle('og-picked',mechanic==='conjunction');$('orbSyzygy').classList.toggle('og-sim-active',A);$('orbGravity').classList.toggle('og-picked',mechanic==='gravity');$('orbGravity').classList.toggle('og-sim-active',f.gravity>0);
 $('orbBuyAll').disabled=readOnly||(!f.prices.some((v,i)=>i<f.maxorb&&W.cmp(v,f.energy)<=0)&&!wellBuy.count);$('orbBuyAll').textContent=t("OR_BUY_ALL");
 $('orbCount').textContent=model.base.filter((_,i)=>orbitUnlocked(f,i)).length+' / 8';$('orbUpgradeCount').textContent=t('OR_UPGRADE_COUNT',{COUNT:u.reduce((a,b)=>a+b,0)});
 for(const row of $('orbOrbitCards').children){const i=+row.dataset.orbit,locked=!orbitUnlocked(f,i),b=row.querySelector('.og-orbit-card'),next=row.querySelector('.og-next-buy'),owned=W.cmp(f.orbits[i],0)>0,buy=model.affordableOrbit(f,i),affordable=!locked&&buy.count>0,n=p[i],T=model.rules.tierCount(n);
 row.hidden=false;row.classList.toggle('og-locked',locked);row.classList.toggle('og-producing',!locked&&owned);row.classList.toggle('og-sim-active',!locked&&owned);row.classList.toggle('og-picked',i===orbitId);b.setAttribute('aria-pressed',String(i===orbitId));b.classList.toggle('og-picked',i===orbitId);
 b.querySelector('.og-orbit-amount').textContent=locked?'':fmt(f.orbits[i]);b.querySelector('.og-orbit-buy').textContent=t('OR_PURCHASED',{COUNT:fmt(n)});b.querySelector('.og-orbit-tier-cell').title=t('OR_PURCHASED',{COUNT:fmt(n)});
 b.querySelector('.og-tier-label').textContent='T'+fmt(T);b.querySelector('.og-tier-extra').textContent='×'+fmt(model.rules.tierMultiplier(tier,n));
 [...b.querySelectorAll('.og-tier-dots i')].forEach((dot,k)=>dot.classList.toggle('on',k<(typeof n==='string'?(/^\d+$/.test(n)?Number(BigInt(n)%10n):0):n%10)));
 b.querySelector('.og-orbit-rate').textContent=locked?orbitUnlockHint(f,i):'+'+fmt(source.rates[i]||0)+' '+outputUnit(i);
 b.querySelector('.og-unlock-hint').textContent='';
 next.querySelector('.og-orbit-cost').textContent=locked?'':fmt(buy.cost);
 next.disabled=!affordable||readOnly;next.classList.toggle('og-affordable',affordable);next.querySelector('.og-next-label').textContent=locked?t("OR_LOCKED"):(t("OR_BUY"))+' ×'+(buy.count?fmt(buy.count):1);next.querySelector('.og-next-state').textContent='';next.setAttribute('aria-label',locked?t('OR_ORBIT_LOCKED'):next.querySelector('.og-next-label').textContent+uiSeparator()+fmt(buy.cost));next.title=locked?t('OR_ORBIT_LOCKED'):affordable?t('OR_READY_TO_BUY'):t('OR_WAIT_ENERGY');

 }
 for(const b of $('orbUpgradeCards').children){const i=+b.dataset.upgrade;b.classList.toggle('og-acquired',!!u[i]);b.classList.toggle('og-affordable',!u[i]&&W.cmp(f.energy,model.upgradeCosts[i])>=0);b.classList.toggle('og-picked',i===upgradeId);b.setAttribute('aria-pressed',String(i===upgradeId));b.querySelector('.og-upgrade-price').textContent=u[i]?t('OR_UPGRADE_ACTIVE'):fmt(model.upgradeCosts[i]);b.querySelector('.og-upgrade-state').textContent=u[i]?'✓':W.cmp(f.energy,model.upgradeCosts[i])>=0?'＋':'◇'}
 $('orbUpgradeInspect').hidden=false;$('orbUpgradeInspect').classList.remove('og-inspect-empty');$('orbUpgradePurchase').style.visibility='';const inspected=lastUpgradeId;$('orbUpgradeInspectName').textContent=upgradeName(inspected);$('orbUpgradeInspectEffect').textContent=t("UPGRADE_EFFECT_"+(inspected));const inspectBuy=$('orbUpgradePurchase');inspectBuy.textContent=u[inspected]?t('OR_UPGRADE_ACTIVE'):words()[13]+uiSeparator()+fmt(model.upgradeCosts[inspected]);inspectBuy.disabled=readOnly||!!u[inspected]||W.cmp(f.energy,model.upgradeCosts[inspected])<0;
 paintOrbitMotion();
}
function displaySets(){return frame?[new Set(frame.nodes),new Set(frame.previous)]:[selected,previous]}
function nodeGroup(i){return groupIds.find(x=>i>=x[1]&&i<=x[2])}
function renderConstellations(m){const root=$('starConstellations');root.replaceChildren();const pole=el('div','og-constellation og-polaris',undefined,root);pole.dataset.constellation='polaris';pole.tabIndex=0;pole.setAttribute('role','button');pole.style.setProperty('--constellation',data.colors[0]);const ph=el('div','og-constellation-head',undefined,pole);el('span','og-constellation-symbol','●',ph);const pn=el('strong','',starName(0),ph);el('span','og-constellation-latin','POLARIS',pn);el('small','',m.has(0)?'1/1':'0/1',ph);for(let k=0;k<groupIds.length;k++){const [key,a,b]=groupIds[k],count=all.filter(i=>i>=a&&i<=b&&m.has(i)).length,total=b-a+1,complete=count===total,row=el('div','og-constellation'+(complete?' og-complete':''),undefined,root);row.dataset.constellation=key;row.tabIndex=0;row.setAttribute('role','button');row.classList.toggle('og-constellation-picked',lastFormulaGroup===key);row.setAttribute('aria-pressed',String(lastFormulaGroup===key));row.style.setProperty('--constellation',data.colors[a]);const head=el('div','og-constellation-head',undefined,row);el('span','og-constellation-symbol','●',head);const cn=el('strong','',t(key),head);el('span','og-constellation-latin',['LYRA','PYXIS','FORNAX','HOROLOGIUM','PHOENIX'][k],cn);el('small','',count+'/'+total,head);el('p','',((complete?t("OR_COMPLETE"):t("OR_INCOMPLETE")))+t("CONSTELLATION_EFFECT_"+(k)),row)}}

function renderNode(){const [m,p]=displaySets(),i=focused;renderConstellations(m);$('starSelectedDetail').hidden=i===null;$('starDetailDock').hidden=i===null;$('starLegend').hidden=i!==null;
 $('starSelection').textContent=t('STAR_SUMMARY',{COUNT:m.size,COST:cost(m),TOTAL:cost(new Set(all)),PREVIOUS:p.size});

 if(i===null){$('starFocusLabel').textContent=t('OR_SELECT_NODE');$('starToggleNode').disabled=true;return}
 const g=nodeGroup(i);$('starNodeIcon').style.setProperty('--star',data.colors[i]);$('starDetailDock').style.setProperty('--star',data.colors[i]);$('starNodeGroup').textContent=(g?t(g[0]):t('OR_NODE_ROOT'));$('starNodeName').textContent=starName(i);$('starFocusLabel').textContent='';$('starNodeCost').textContent=t('OR_COST_LABEL',{COST:fmt(data.cost[i])});$('starNodeDetail').textContent=t("STAR_EFFECT_"+(i));
 const designation=data.designations[i];$('starNodeDesignation').textContent=designation||(t("OR_DESIGNATION_UNVERIFIED"));$('starNodeStatus').textContent=m.has(i)?(t("OR_OWNED_2")||'Owned'):words()[i===0||adj[i].some(j=>m.has(j))?13:14];
 const b=$('starToggleNode'),canBuy=starPurchaseActive();b.textContent=words()[m.has(i)?12:13];b.disabled=!canBuy||m.has(i)||W.cmp(frame?.dust??0,data.cost[i])<0||(i!==0&&!adj[i].some(j=>m.has(j)));
}
let mapLang='';let novaProjection=null;
function focusNode(i){if(i!==null){lastFormulaStar=i;lastFormulaGroup=null;rememberFormula()}focused=i;orbitId=upgradeId=mechanic=null;$('starMessage').textContent='';paintPanels();renderMap();if(i!==null)globalThis.OGFormulaPrefab?.selectCurrent('II')}
function renderMap(force=false){const [m,p]=displaySets(),simulated=started||globalThis.ogSimulationOwner==='supernova'&&!!globalThis.ogNovaControls?.getState()?.started,key=lang+':'+simulated+':'+starPurchaseActive()+':'+[...m].join(',')+':'+[...p].join(',')+':'+focused+':'+lastFormulaGroup+':'+all.filter(i=>(frame?.dust??0)>=data.cost[i]).join(',');
 if(!force&&key===mapKey)return;mapKey=key;const root=$('starMap');
 if(force||mapLang!==lang||!root.querySelector('svg')){mapLang=lang;root.replaceChildren();const canvas=svg('svg',{viewBox:'60 72 850 575',role:'group','aria-label':t('STAR_MAP')},root);
 for(let i=0;i<95;i++){const x=65+((i*109.17+30)%838),y=78+((i*71.51+15)%560);svg('circle',{cx:x,cy:y,r:i%9===0?1.1:.45,fill:'#b9d9f5',opacity:i%9===0?.45:.16},canvas)}
 const [cx,cy]=data.positions[0];for(const r of [64,128,192,256,320,384,448])svg('circle',{cx,cy,r,class:'og-map-guide',fill:'none'},canvas);for(let a=0;a<360;a+=30){const rad=a*Math.PI/180;svg('line',{x1:cx,y1:cy,x2:cx+550*Math.cos(rad),y2:cy+550*Math.sin(rad),class:'og-map-radial'},canvas)}
 for(const [a,b] of data.edges){const x=data.positions[a],y=data.positions[b];svg('line',{x1:x[0],y1:x[1],x2:y[0],y2:y[1],class:'og-star-edge','data-a':a,'data-b':b,style:'--edge-star:'+data.colors[b]},canvas)}
 for(const [x,y,key,n,latin] of [[235,345,'STAR_LYRA',1,'LYRA'],[760,340,'STAR_PYXIS',8,'PYXIS'],[174,590,'STAR_FORNAX',15,'FORNAX'],[735,477,'STAR_CLOCK',22,'HOROLOGIUM'],[620,574,'STAR_PHOENIX',29,'PHOENIX']]){const label=svg('text',{x,y,class:'og-star-label','text-anchor':'middle',style:'--group-color:'+data.colors[n]},canvas);svg('tspan',{x,dy:0},label).textContent=t(key);svg('tspan',{x,dy:15,class:'og-map-latin'},label).textContent=latin;}
 for(const i of all){const [x,y]=data.positions[i],name=starName(i),g=svg('g',{class:'og-star-node','data-node':i,transform:'translate('+x+' '+y+')',role:'button',tabindex:0,'aria-label':name+uiSeparator()+data.cost[i],'aria-pressed':'false',style:'--star:'+data.colors[i]},canvas);
 svg('title',{},g).textContent=name+uiSeparator()+data.cost[i]+uiSeparator()+t("STAR_EFFECT_"+(i));svg('circle',{r:i===0?17:12,class:'og-star-ring'},g);svg('circle',{r:3,class:'og-star-unowned-dot'},g);svg('path',{d:'M0 -6 L2 -2 L6 0 L2 2 L0 6 L-2 2 L-6 0 L-2 -2Z',class:'og-star-core'},g);svg('circle',{r:i===0?22:16,class:'og-star-focus'},g);svg('text',{y:i===0?27:20,...([11,23,24].includes(i)?{x:-19,y:3,'text-anchor':'end'}:{})},g).textContent=data.cost[i];svg('circle',{r:15,fill:'transparent'},g);
 g.addEventListener('click',e=>{e.stopPropagation();focusNode(i)});g.addEventListener('dblclick',e=>{e.stopPropagation();e.preventDefault();focusNode(i);manual('star',i)});g.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();focusNode(i)}})}
 }
 for(const line of root.querySelectorAll('.og-star-edge'))line.classList.toggle('og-on',m.has(+line.dataset.a)&&m.has(+line.dataset.b));
 for(const g of root.querySelectorAll('.og-star-node')){const i=+g.dataset.node,own=m.has(i);g.classList.toggle('og-owned',own);const reachable=!own&&(i===0||adj[i].some(j=>m.has(j)));g.classList.toggle('og-reachable',reachable);g.classList.toggle('og-available',simulated&&reachable&&W.cmp(frame?.dust??0,data.cost[i])>=0);g.classList.toggle('og-snapshot',p.has(i));g.classList.toggle('og-focused',i===focused);g.setAttribute('aria-pressed',String(i===focused))}
 renderNode();
}
function starPurchaseActive(){return globalThis.ogSimulationMode!=='case'&&!!globalThis.ogNovaControls?.getState()?.started}
function toggleNode(){if(focused!==null&&starPurchaseActive())manual('star',focused)}
function eventLabel(f){if(f.event==='collapseBuy')return t('OR_EVENT_COLLAPSE_BUY',{ROUND:f.collapseRound,DUST:fmt(f.gain),COUNT:f.purchased.length});if(f.event==='collapse')return t('OR_EVENT_COLLAPSE',{DUST:fmt(f.gain)});if(f.event==='buy')return t('OR_EVENT_BUY',{NODE:starName(f.bought)});if(f.event==='manual')return words()[11]+uiSeparator()+f.manualKind;if(f.event==='complete')return t('OR_EVENT_COMPLETE');return t('OR_EVENT_ROUND',{ROUND:f.rounds+1})}
function buildRoute(){
 const automation=caseAutomation;
 const config=OGSimulationSettings.caseReplay();
 const result=SupernovaModel.simulate({fromStart:true,...config,seconds:3600*2.53/config.timeFlow,routeSampleSeconds:.5/config.timeFlow,route:OG_BEST_ROUTE.rounds,automation,policy:'off',gameNova:false,autoElements:false,autoChallenges:false,autoStars:false,autoCollapse:false});
 const stages=result.events.filter(e=>e.kind==='collapseBuy');routeStepEnds=stages.map(e=>e.time);routeStarts=stages.map((_,i)=>i?routeStepEnds[i-1]:0);
 $('orbRouteTime').textContent=timeText(result.elapsed)+(result.halt==='complete'?'':' · '+t('SOURCE_ROUTE_INCOMPLETE'));
 const timeline=result.points;if(result.halt==='complete')timeline.push({...timeline.at(-1),event:'complete'});
 return timeline;
}
function setFrames(f,position=0,light=false){pause(true);frames=f;duration=f[f.length-1]?.time||0;cursor=Math.min(duration,Math.max(0,position));$('orbTimeline').min=Math.round((frames[0]?.time||0)*1000);$('orbTimeline').max=Math.round(duration*1000);if(!light){mapKey='';drawChart()}seek(cursor)}
const {paintAutoControl,paintGameAutomation}=createOGAutomationPanel({prefs:automationPrefs,getFrame:()=>frame,onChange:()=>changeAutomation(),planetColors});
 globalThis.ogRefreshAutomationPanel=()=>{paintAutoControl();paintGameAutomation()};
const saveLinkedAuto=automationPrefs.save;
globalThis.ogGameStarState=()=>gameAuto.stars;
globalThis.ogGenesisAutoState=kind=>!!gameAuto.genesis[kind];
globalThis.ogSetGenesisAuto=(kind,v)=>{if(!(kind in gameAuto.genesis)||globalThis.ogSimulationMode==='case')return;gameAuto.genesis[kind]=!!v;saveLinkedAuto();changeAutomation();document.dispatchEvent(new Event('og:genesis-auto'))};
globalThis.ogSetGameStars=(v,recompute=true)=>{gameAuto.stars=!!v;saveLinkedAuto();paintAutoControl();paintGameAutomation();if(recompute)changeAutomation()};
globalThis.ogFactoryStarState=()=>initialAuto.stars;
globalThis.ogSetFactoryStars=(v,recompute=true)=>{initialAuto.stars=!!v;saveLinkedAuto();paintAutoControl();if(recompute)changeAutomation()};
globalThis.ogLowerAutomation=automationPrefs.snapshot;
function changeAutomation(){paintGameAutomation();if(globalThis.ogSimulationMode!=='case')globalThis.ogNovaControls?.refreshAutomation()}
function canCoreTouch(){return globalThis.ogSimulationMode!=='case'&&!!globalThis.ogNovaControls?.getState()?.playing}
function syncCoreTouch(){$('orbCoreTouch').disabled=!canCoreTouch()}
globalThis.ogSyncCoreTouch=syncCoreTouch;
function floatCoreGain(gain){
 const core=$('orbCoreTouch'),host=core.closest('.og-energy');if(!host)return;
 const a=core.getBoundingClientRect(),b=host.getBoundingClientRect(),n=document.createElement('span');
 n.className='og-core-gain';n.setAttribute('aria-hidden','true');n.textContent='+'+fmt(gain);
 n.style.setProperty('--gain-x',(a.left-b.left+a.width/2)+'px');
 n.style.setProperty('--gain-y',(a.top-b.top+a.height/2)+'px');
 n.style.setProperty('--gain-drift',((host.childElementCount%3)-1)*9+'px');
 host.append(n);n.addEventListener('animationend',()=>n.remove(),{once:true});setTimeout(()=>n.remove(),850);
 const active=host.querySelectorAll('.og-core-gain');if(active.length>12)active[0].remove();
}
$('orbCoreTouch').addEventListener('click',()=>{if(!canCoreTouch())return;const gain=globalThis.ogNovaControls?.coreTouch();if(gain!=null&&W.cmp(gain,0)>0)floatCoreGain(gain)});
function manual(kind,i){
 if(globalThis.ogSimulationMode==='case'||!globalThis.ogNovaControls?.getState()?.started)return false;
 globalThis.ogNovaControls.branch({kind:'lower',action:kind,index:i});return true;
}
function renderRouteSteps(){const root=$('orbRouteSteps');root.replaceChildren();OG_BEST_ROUTE.rounds.slice(0,routeStepEnds.length).forEach((r,i)=>{const b=el('button','',undefined,root);b.type='button';el('strong','',t('OR_ROUTE_STEP',{ROUND:i+1}),b);el('small','',t('OR_ROUTE_STEP_DESC',{TIME:timeText((routeStepEnds[i]??(r.time))-(routeStarts[i]??0)),DUST:fmt(frames.find(f=>f.time===routeStepEnds[i]&&f.event==='collapseBuy')?.gain??r.dust),COUNT:r.bought.length}),b);b.addEventListener('click',()=>{pause();seek(routeStarts[i])})})}
function loadCase(){pause(true);started=false;mode='route';$('orbRouteControls').hidden=false;setFrames(buildRoute());renderRouteSteps();renderNode()}
function renderOutputs(){if(!frame)return;const f=frame,root=$('starResults');const values=[['STAR_ENERGY',f.energy],['OR_PEAK_ENERGY',f.totalPeak??f.peak],['OR_GAME_RATE',f.gameRate],['OR_TOTAL_FLOW',f.flow],['STAR_DUST',f.dust],['STAR_EARNED',f.totalEarnedDust??f.earned],['STAR_REWARD',f.reward],['OR_ROUND',f.totalCollapses??f.rounds]];
 for(const [i,[k,v]] of values.entries()){let item=root.children[i];if(!item){item=el('div','',undefined,root);el('span','',t(k),item);el('b','',undefined,item)}item.dataset.metric=k;item.firstElementChild.textContent=t(k);item.lastElementChild.textContent=fmt(v);item.hidden=v==null||v===0||v==="0"||W.cmp(v,0)===0}
}
function seek(t0){
 if(!frames.length)return;cursor=Math.min(duration,Math.max(frames[0].time,t0));if(cursor>0)started=true;
 let lo=0,hi=frames.length;while(lo+1<hi){const mid=(lo+hi)>>1;if(frames[mid].time<=cursor+1e-9)lo=mid;else hi=mid}
 index=lo;frame=started?frames[lo]:{...frames[0],energy:0,peak:0,totalPeak:0,flow:0,rate:0,gameRate:0,reward:0,recommended:false,gravity:0,active:0,orbits:Array(8).fill(0),purchases:Array(8).fill(0),orbitRates:Array(8).fill(0),orbitTurns:Array(8).fill(0),orbitPhase:Array(8).fill(0),nodes:[],previous:[],sourceSpark:0};
 $('orbTimeline').value=Math.round(cursor*1000);$('orbTimeline').style.setProperty('--timeline-progress',(duration>0?100*cursor/duration:0)+'%');$('orbTimelineLabel').textContent=timeText(cursor)+' / '+timeText(duration);$('orbTimelineEvent').textContent=eventLabel(frame);
 if(!$('view-orbital').hidden){paintPanels();renderMap()}else paintGameAutomation();renderOutputs();globalThis.ogNovaControls?.previewCase(frame);timelineChart.update(cursor,0,duration,frames);
 const selectedRound=routeStarts.reduce((n,start,i)=>cursor+1e-9>=start?i:n,-1);for(let i=0;i<$('orbRouteSteps').children.length;i++){const b=$('orbRouteSteps').children[i],active=i===selectedRound;b.classList.toggle('og-picked',active);b.setAttribute('aria-pressed',String(active))}
 globalThis.OGSimulationSession?.publish();
}
function casePlaybackLabel(on){const label=t(on?'OR_PAUSE':'OR_PLAY');for(const id of ['orbPlay','snPlay'])$(id).textContent=label}
function pause(internal=false){playing=false;globalThis.ogOrbitalPlaying=false;cancelAnimationFrame(raf);casePlaybackLabel(false);globalThis.ogUpdateSimulationLocks?.();if(!internal&&frames.length&&started)seek(cursor)}
function play(){if(globalThis.ogSimulationMode!=='case'){globalThis.ogNovaControls?.play();return}if(!frames.length)return;if(playing){pause();return}if(cursor>=duration)seek(0);started=true;playing=true;globalThis.ogOrbitalPlaying=true;seek(cursor);lastTick=performance.now();lastPaint=0;casePlaybackLabel(true);raf=requestAnimationFrame(tick)}
function tick(now){if(!playing)return;if(document.hidden){lastTick=now;raf=requestAnimationFrame(tick);return}const delta=Math.max(0,(now-lastTick)/1000);lastTick=now;cursor=Math.min(duration,cursor+delta*Number($('orbSpeed').value));if(globalThis.ogSimulationPanelVisible?.())timelineChart.moveCursor(cursor);if(!lastPaint||now-lastPaint>=OGSimulationSession.UI_REFRESH_MS){seek(cursor);lastPaint=lastPaint?now-(now-lastPaint)%OGSimulationSession.UI_REFRESH_MS:now}else if(!$('view-orbital').hidden)paintOrbitMotion();if(cursor>=duration){seek(duration);pause(true);return}raf=requestAnimationFrame(tick)}
const timelineChart=OGTimelineChart($('starCurve'),$('orbChartLegend'),chartSeries);
function userOrbSeek(pos){pause(true);seek(pos)}
function drawChart(){if(frames.length&&globalThis.ogSimulationPanelVisible?.()&&globalThis.ogSimulationMode==='case')timelineChart.draw(frames,duration,cursor,userOrbSeek)}
$('orbUpgradePurchase').addEventListener('click',()=>{manual('upgrade',lastUpgradeId)});
$('orbBuyAll').addEventListener('click',()=>manual('allOrbits'));
function inspectCore(){selectPanel('mechanic','overdrive',true)}
 $('orbCoreMechanic').addEventListener('click',inspectCore);
 $('orbCoreMechanic').addEventListener('keydown',e=>{if(['Enter',' '].includes(e.key)){e.preventDefault();inspectCore()}});
 const sourcesPanel=document.querySelector('.og-energy-sources');
function inspectSources(){selectPanel('mechanic','sources',true)}
sourcesPanel.addEventListener('click',inspectSources);sourcesPanel.addEventListener('keydown',e=>{if(['Enter',' '].includes(e.key)){e.preventDefault();inspectSources()}});

function inspectConstellation(e){const row=e.target.closest('[data-constellation]');if(!row)return;const k=row.dataset.constellation;if(k==='polaris'){focusNode(0);return}focused=orbitId=upgradeId=mechanic=null;lastFormulaGroup=k;rememberFormula();paintPanels();renderMap();globalThis.OGFormulaPrefab?.selectCurrent('II')}
$('starConstellations').addEventListener('click',inspectConstellation);
$('starConstellations').addEventListener('keydown',e=>{if(['Enter',' '].includes(e.key)&&e.target.closest('[data-constellation]')){e.preventDefault();inspectConstellation(e)}});
$('starCollapseAction').addEventListener('click',()=>manual('collapse'));$('starMap').addEventListener('click',e=>{if(!e.target.closest('.og-star-node'))focusNode(null)});$('orbCollapseCard').addEventListener('click',e=>{if(e.target.closest('#orbCollapse')&&manual('collapse'))return;selectPanel('mechanic','collapse')});$('orbCollapseCard').addEventListener('keydown',e=>{if(e.target===$('orbCollapseCard')&&['Enter',' '].includes(e.key)){e.preventDefault();selectPanel('mechanic','collapse')}});$('orbSyzygy').addEventListener('click',e=>{if(!e.target.closest('#orbSyzygyAction')||!manual('conjunction'))selectPanel('mechanic','conjunction')});$('orbGravity').addEventListener('click',e=>{if(!e.target.closest('#orbGravityAction')||!manual('wellMax'))selectPanel('mechanic','gravity')});
document.addEventListener('click',e=>{if(!e.target.closest('#view-orbital')||e.target.closest('.og-orbit-card,.og-next-buy,.og-upgrade-card,.og-upgrade-inspect,.og-mechanic,.og-overdrive-readout,.og-collapse-card,.og-energy-sources,.og-constellation,.og-star-node,.og-select-wrap,#ogFormulaPopup,.og-formula-trigger,.og-formula-link,.og-formula-dock,.og-named-equation,#orbGameAuto'))return;if(focused===null&&orbitId===null&&upgradeId===null&&mechanic===null)return;focused=orbitId=upgradeId=mechanic=null;paintPanels();renderMap()});
$('starToggleNode').addEventListener('click',toggleNode);
$('orbAutoCollapse').addEventListener('click',()=>{initialAuto.collapse=!initialAuto.collapse;saveLinkedAuto();paintAutoControl();changeAutomation()});

$('orbFactoryStars').addEventListener('click',()=>globalThis.ogSetFactoryStars(!initialAuto.stars));
$('orbFactoryConjunction').addEventListener('click',()=>{initialAuto.conjunction=!initialAuto.conjunction;saveLinkedAuto();paintAutoControl();changeAutomation()});
$('orbFactoryBuy').addEventListener('click',()=>{setInitialBuy(!initialAuto.buy);saveLinkedAuto();paintAutoControl();changeAutomation()});
// Workspace owns simulation/case switching.
$('orbPlay').addEventListener('click',play);
$('orbRestart').addEventListener('click',()=>{pause(true);started=false;seek(0)});
$('orbTimeline').addEventListener('input',()=>userOrbSeek(Number($('orbTimeline').value)/1000));
const orbSpeedSelect=$('orbSpeed'),orbSavedSpeed=safeStorage.getItem('og-orbSpeed');
if([...orbSpeedSelect.options].some(o=>o.value===orbSavedSpeed))orbSpeedSelect.value=orbSavedSpeed;
globalThis.syncStyledSelect?.(orbSpeedSelect);
orbSpeedSelect.addEventListener('change',()=>safeStorage.setItem('og-orbSpeed',orbSpeedSelect.value));

document.addEventListener('og:language',()=>{lastSourcePaint=-Infinity;renderCards();paintAutoControl();if(mode==='route'){renderRouteSteps();drawChart();if(frame)seek(cursor)}else if(novaProjection)globalThis.ogProjectNova(novaProjection,novaProjection.time);else renderMap(true);$('orbPlay').textContent=t(playing?'OR_PAUSE':'OR_PLAY')});
function flashFormulaTarget(target){if(!target)return;target.scrollIntoView({behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth',block:'center'});target.classList.remove('og-formula-flash');void target.offsetWidth;target.classList.add('og-formula-flash');clearTimeout(target._ogFlashTimer);target._ogFlashTimer=setTimeout(()=>target.classList.remove('og-formula-flash'),1800)}
globalThis.ogFlashFormulaTarget=flashFormulaTarget;
 globalThis.ogInspectOrbital=function(kind,id){
 if(kind==='ref'&&globalThis.OGFormulaPrefab?.showReference(id))return;
  if(kind==='ref'){const target=document.querySelector('[data-formula-ref="'+id+'"]');if(target){const view=target.closest('[id^="view-"]');if(view?.hidden)document.querySelector('[data-view-target="'+view.id.slice(5)+'"]')?.click();if(view?.id==='view-orbital'){const nav=document.querySelector('[data-orbital-section="orbit"]');if(nav&&!nav.classList.contains('active'))nav.click()}const panel=target.closest('details');if(panel)panel.open=true;requestAnimationFrame(()=>flashFormulaTarget(target))}return}
  if(kind==='card'){const target=$(id),view=target?.closest('[id^="view-"]');if(view?.hidden)document.querySelector('[data-view-target="'+view.id.slice(5)+'"]')?.click();if(view?.id==='view-orbital'){const nav=document.querySelector('[data-orbital-section="orbit"]');if(nav&&!nav.classList.contains('active'))nav.click()}requestAnimationFrame(()=>flashFormulaTarget(target?.hasAttribute('data-formula-anchor')?target:target?.closest('.og-mechanic,.og-core-readout,.og-wallet,.og-energy-sources,.og-collapse-card,.sn-split,.sn-core')||target));return}
  if($('view-orbital').hidden)document.querySelector('[data-view-target="orbital"]')?.click();
  const section=kind==='star'||kind==='group'?'map':'orbit';
 const nav=document.querySelector('[data-orbital-section="'+section+'"]');if(nav&&!nav.classList.contains('active'))nav.click();
 focused=orbitId=upgradeId=mechanic=null;
 if(kind==='star'){focused=id;lastFormulaStar=id;lastFormulaGroup=null}else if(kind==='group'){lastFormulaGroup=id}else if(kind==='orbit'){orbitId=id;formulaSelection={kind,index:id}}else if(kind==='upgrade'){upgradeId=id;formulaSelection={kind,index:id}}else if(kind==='mechanic'){mechanic=id;formulaSelection={kind,index:id}}
 rememberFormula();paintPanels();renderMap();if(['star','group','orbit','upgrade','mechanic'].includes(kind))globalThis.OGFormulaPrefab?.selectCurrent(['star','group'].includes(kind)?'II':'I','current');requestAnimationFrame(()=>{
  const target=kind==='star'?$('starDetailDock'):kind==='group'?document.querySelector('[data-constellation="'+id+'"]'):kind==='orbit'?document.querySelector('.og-orbit-row[data-orbit="'+id+'"]'):kind==='upgrade'?document.querySelector('.og-upgrade-card[data-upgrade="'+id+'"]'):$(id==='gravity'?'orbGravity':id==='conjunction'?'orbSyzygy':id==='overdrive'?'orbCoreMechanic':($('orbCollapse').hidden?'orbCollapsePending':'orbCollapse'));
  flashFormulaTarget(target);
 });
};
globalThis.ogSyncLowerPlayback=on=>{if(globalThis.ogSimulationOwner==='supernova')for(const id of ['orbPlay'])$(id).textContent=t(on?'OR_PAUSE':'OR_PLAY')};
globalThis.ogResetLower=()=>{started=false;cursor=0;};
 globalThis.ogOrbitalCaseControls={enter(){pause(true);globalThis.ogSimulationOwner='orbital';globalThis.ogOrbitalSession=true;loadCase();},leave(){pause(true);started=false;globalThis.ogOrbitalSession=false;mode='custom';frames=[];},play,pause:()=>pause(),seek:userOrbSeek,getFrame:()=>frame,refresh(){if(mode==='route'&&frames.length){seek(cursor);if(globalThis.ogSimulationPanelVisible?.())drawChart()}},reset(){pause(true);started=false;seek(0)},rebuild:()=>loadCase(),getState:()=>({cursor,duration,playing,started,frame,...OGSimulationSettings.caseReplay()})};
 globalThis.ogProjectNova=(f,at)=>{novaProjection={...f,time:at};frame=novaProjection;if(!$('orbOrbitCards').children.length)renderCards();paintAutoControl();paintGameAutomation();if($('view-orbital').hidden)return;paintPanels();paintOrbitMotion();renderMap();renderOutputs();globalThis.ogUpdateSimulationLocks?.()};
 document.addEventListener('visibilitychange',()=>{lastTick=performance.now();lastPaint=0});
document.addEventListener('og:view',e=>{if(e.detail==='orbital'){lastSourcePaint=-Infinity;if(globalThis.ogSimulationOwner==='supernova'&&novaProjection){globalThis.ogProjectNova(novaProjection,novaProjection.time);return}if(globalThis.ogSimulationOwner==='supernova')return;if(mode==='route'&&frames.length)seek(cursor)}});
})();

;
/* III element prices, effects, anomaly equations and research formulas. */
(function(){
'use strict';
const els=OG_NOVA_ELEMENTS,name=e=>t(e.nameKey),tx=k=>'\\text{'+t(k)+'}',nf=(e,tail='')=>tail?'{\\text{'+name(e)+'}_{\\text{'+tail.trim()+'}}}':'\\text{'+name(e)+'}',levelTail=()=>t('SN_LEVEL_2');
const scoped=(symbol,key)=>nf(els.find(e=>e.symbol===symbol),t(key));
const rewardEffect=()=>scoped('Fe','SN_TERM_MULT');
function unlockCondition(e){
 const {anomalies,prerequisite,known}=OGSupernovaProgression.elementRequirements(e.symbol);
 if(!known)return null;
 const parts=[];
 if(anomalies)parts.push(tx('SN_COMPLETED_ANOMALY_COUNT')+'\\ge '+anomalies);
 if(prerequisite){const parent=els.find(x=>x.symbol===prerequisite);parts.push('\\text{'+name(parent)+' ('+prerequisite+') Lv}\\ge 1');}
 return tx('SN_ELEMENT_UNLOCK_CONDITION')+'='+ (parts.length?parts.join('\\;\\land\\;'):tx('SN_NO_EXTRA_UNLOCK_CONDITION'));
}
function element(e){
  if(!e.formula)return [];
  const expr=(e.symbol==='Ni'?'\\max(1,R-39)^{0.5L}':e.symbol==='Si'?'\\begin{cases}10^{2L},&L>0\\\\0,&L=0\\end{cases}':e.formula).replace(/L/g,nf(e,levelTail())).replace(/Q/g,tx('SN_TERM_CORES')).replace(/A/g,tx('SN_TERM_ACH')).replace(/R/g,tx('SN_RECORD'));
  const effects=OGOrbitalFormulas.elementEffects(e.symbol),lines=effects.length?OGOrbitalFormulas.effectLines(effects):e.symbol==='Au'?[scoped('Au','BH_F_DMGAIN')+'='+expr,tx('BH_F_DMGAIN')+'\\times '+scoped('Au','BH_F_DMGAIN')]:e.symbol==='U'?[scoped('U','BH_F_MBONUS')+'='+expr,tx('BH_F_MBONUS')+'\\times '+scoped('U','BH_F_MBONUS')]:e.symbol==='Si'?[tx('SN_SILICON_START_DUST')+'='+expr]:e.symbol==='Fe'?[rewardEffect()+'='+expr,tx('SN_TERM_MULT')+'\\times '+rewardEffect()]:[expr];if(e.cost){const level=nf(e,levelTail()),price={He:'\\lfloor2\\times2.5^{'+level+'}\\rfloor',H:'5^{'+level+'}',C:'3\\times5^{'+level+'}',O:'\\lfloor10\\times2.5^{'+level+'}\\rfloor',K:'3\\times10^{22}\\times3^{'+level+'}',Ni:'10^{29}\\times4^{'+level+'}',Ar:'250\\times4^{'+level+'}',Li:'5\\times3^{'+level+'}',N:'8\\times3^{'+level+'}',Ne:'25\\times3^{'+level+'}',Na:'30\\times3^{'+level+'}',Mg:'40\\times3^{'+level+'}',Si:'80\\times4^{'+level+'}',S:'120\\times3^{'+level+'}',Cl:'4\\times10^{16}\\times3^{'+level+'}',Al:'5\\times10^8\\times4^{'+level+'}',Ca:'8\\times10^{34}\\times4^{'+level+'}',Fe:'20\\times8^{'+level+'}',Cu:'3\\times10^{38}\\times5^{'+level+'}',Ag:'10^4\\times5^{'+level+'}',Au:'10^5\\times6^{'+level+'}',U:'10^6\\times5^{'+level+'}'}[e.cost];if(price)lines.push(tx('SN_TERM_COST')+'='+price)}
 const {elementTex,elementLevel}=OGFormulaNotation,symbol=e.symbol;
 const unlock=unlockCondition(e);if(unlock)lines.push(unlock);
 if(symbol==='Au'||symbol==='Al'){
  const gold=symbol==='Au',key=gold?'MAIN_DARK_MULT':'SN_ORBIT_COST_GROWTH';
  return [tx(e.nameKey)+'_{'+tx(key)+'}='+(gold?'1+':'1-0.01\\times ')+elementLevel(symbol),...lines.filter(l=>l.startsWith(tx('SN_TERM_COST')+'=')||l.startsWith(tx('SN_ELEMENT_UNLOCK_CONDITION')+'=')).map(l=>elementTex(symbol,l))];
 }
 return lines.map(l=>elementTex(symbol,(symbol==='Cu'?l.replace(/\\min\(5,([^)]*)\)/g,'$1'):l).replaceAll(tx('SN_RECORD'),tx('MAIN_NOVA_RECORD_EXP'))));
}
// Model and display use the same relief constants. The elapsed challenge
// clock already contains the primordial time-flow multiplier.
function challengeGoalLine(initial=tx('MAIN_CHALLENGE_INITIAL_EXP'),age=tx('MAIN_CHALLENGE_MINUTES')+'_{'+tx('MAIN_CHALLENGE_SCOPE')+'}'){
 const m=SupernovaModel;
 return tx('SN_CHALLENGE_TARGET_ENERGY')+'='+initial+'\\times10^{-\\min('+m.challengeReliefMax+',\\max(0,'+age+'-'+(m.challengeReliefStart/60)+')'+(m.challengeReliefPerMinute===1?'':'\\times'+m.challengeReliefPerMinute)+')}';
}
function anomaly(i){
 const title=tx('SN_A'+i),rule=title+'_{'+tx('SN_CHALLENGE_PARAMETER')+'}',reward=title+'_{'+tx('SN_ANOMALY_REWARD')+'}';
 const well=tx('SN_GRAVITY_WELL_SPEED_PER_LEVEL'),prod=tx('SN_ORBIT_PRODUCTION_MULTIPLIER'),cost=tx('SN_ORBIT_COST_GROWTH'),conj=tx('SN_SYZYGY_MULTIPLIER'),energy=tx('SN_ENERGY_PRODUCTION_MULTIPLIER'),flow=tx('SN_TIME_FLOW'),tier=tx('SN_TIER_BONUS_MULTIPLIER'),stars=tx('SN_OWNED_STARS');
 const rules=[
 [rule+'=0'],
 [rule+'=4'],
 [cost+'^{'+rule+'}',rule+'=2'],
 [rule+'=0'],
 [prod+'^{'+rule+'}',rule+'=0.75'],
 ['E\\cdot(1-'+rule+')^{\\Delta t}',rule+'=0.1'],
 ['1+(B_{\\mathrm{base}}-1)\\cdot'+rule,rule+'=0.5'],
 [rule+'=0']
 ];
 const rewards=[
 [well+'+'+reward,reward+'=0.03'],
 [prod+'\\cdot'+reward+'\\quad(1\\le i\\le4)',reward+'=2'],
 [cost+'^{'+reward+'}',reward+'=0.95'],
 [conj+'\\cdot'+reward,reward+'=2'],
 [energy+'^{'+reward+'}',reward+'=1.05'],
 [flow+'\\cdot'+reward,reward+'=1.2'],
 [tier+'+'+reward,reward+'=0.1'],
 [energy+'\\cdot'+reward,reward+'=1.2^{'+stars+'}']
 ];


 // The neutral state is part of the rule provider; item presentation
 // explicitly selects the active and reward equations.
 const normal=['1','\\infty','1','1','1','0','1','1'][i];
 return [...rules[i],rule+'='+normal+'\\quad('+tx('OF_OUTSIDE_CHALLENGE')+')',...rewards[i],tx('MAIN_CHALLENGE_INITIAL_EXP')+'=10^{'+SupernovaModel.goals[i]+'}'];
}
// A single III reference group, with only III-owned equations. Cross-era
// quantities (including time flow) are references to their canonical definitions.
function milestoneReferences(){
 const old=tx('SN_MILESTONE_PRE_RECORD'),now=tx('SN_MILESTONE_POST_RECORD');
 const m=e=>'\\text{'+t('SN_MILESTONE_PREFIX')+e+'}';
 const rows=[
  ['milestone-40',m(40)+'=['+now+'\\ge40]\\quad '+tx('SN_MILESTONE_BASIC_AUTO')+'='+m(40)+'\\quad '+tx('SN_MILESTONE_RETAIN_STARS')+'=['+old+'\\ge40]'],
  ['milestone-45',m(45)+'=['+now+'\\ge45]\\quad '+tx('SN_MILESTONE_NOVA_AUTO')+'='+m(45)],
  ['milestone-58',m(58)+'=['+now+'\\ge58]\\quad '+tx('SN_MILESTONE_KEEP_UPGRADES')+'='+m(58)],
  ['milestone-78',m(78)+'=['+now+'\\ge78]\\quad '+tx('SN_MILESTONE_ELEMENT_AUTO')+'='+m(78)],
  ['milestone-110',m(110)+'=['+now+'\\ge110]\\quad '+tx('OF_E110_DUST')+'=0.01'+m(110)],
  ['milestone-174',m(174)+'=['+now+'\\ge174]\\quad 2^{'+m(174)+'}'],
  ['milestone-206',m(206)+'=['+now+'\\ge206]\\quad '+tx('OF_E206_DUST')+'=0.1'+m(206)],
  ['milestone-270',m(270)+'=['+now+'\\ge270]\\quad 3^{'+m(270)+'}'],
  ['milestone-290',m(290)+'=['+now+'\\ge290]\\quad 2^{'+m(290)+'}']
 ];
 return {id:'snMilestoneFormula',title:t('SN_MILESTONES'),lines:rows.map(r=>r[1]),refs:rows.map(r=>r[0]),named:true,note:t('SN_MILESTONE_ORDER_NOTE')};
}
function references(){
 const exp=tx('SN_TERM_CAP'),reward=tx('SN_TERM_REWARD'),factor=tx('SN_TERM_MULT'),record=tx('SN_RECORD');
 const flame=OGOrbitalFormulas.starEffects(35)[0].symbol;
 const phoenix=OGOrbitalFormulas.constellationFactor('Phoenix','OF_NOVA_CORES');
 const rows=[
  ['nova-reward',OGFormulaNotation.ceilingRewardLine({lhs:OGFormulaNotation.resourceAmount('cores','SN_MANUAL_NOVA'),h:OGFormulaNotation.effectiveRewardEnergy(),coefficient:'\\frac{1}{10}',cap:exp,multiplier:factor,exponent:'0.15',threshold:40})],
  ['nova-reward-factor',factor+'='+rewardEffect()+'\\times '+flame+'\\times '+phoenix+'\\times 2^{\\text{'+t('SN_MILESTONE_PREFIX')+'174}}\\times3^{\\text{'+t('SN_MILESTONE_PREFIX')+'270}}\\times2^{\\text{'+t('SN_MILESTONE_PREFIX')+'290}}\\times '+tx('BH_R1_2')+'_{'+tx('BH_F_NOVAGAIN')+'}'],
  ['nova-record',record+'_{\\text{'+t('SN_RECORD_NEW')+'}}=\\max('+record+'_{\\text{'+t('SN_RECORD_OLD')+'}},\\min(\\log_{10}'+tx('OR_FORMULA_TERMS_18')+'_{'+tx('SN_MANUAL_NOVA')+'}'+','+exp+'))'],
  ['nova-start-dust',tx('SN_RESET_DUST_AFTER')+'=\\max\\left(0.01\\times '+tx('SN_RESET_DUST_BEFORE')+','+tx('LATE_RELIC_EFFECT_initialDust')+' ,\\begin{cases}0,&'+nf(els.find(e=>e.symbol==='Si'),levelTail())+'=0\\\\10^{2'+nf(els.find(e=>e.symbol==='Si'),levelTail())+'},&'+nf(els.find(e=>e.symbol==='Si'),levelTail())+'>0\\end{cases}\\right)'],
  ['nova-cap-growth',tx('SN_CAP_EXPONENT_GROWTH_MIN')+'=1.02\\times'+tx('OF_SIM_FLOW')],
  ['nova-cap',exp+'=\\max(50,\\min('+tx('SOURCE_GATE')+'_{'+tx('SOURCE_NEXT')+'},'+tx('SN_RAW_CAP_TERM')+'))'],
  ['nova-reserve',tx('SN_RESERVE_TERM')+'=\\min(16,\\max(0,'+tx('SN_RAW_CAP_TERM')+'-'+exp+'))']
 ];
 const rewardIds=new Set(['nova-reward','nova-reward-factor']),coreRows=rows.filter(r=>rewardIds.has(r[0])),progressRows=rows.filter(r=>!rewardIds.has(r[0]));
 return [{id:'snCoreFormula',title:t('SN_CORE_NOVA_FORMULAS'),lines:coreRows.map(r=>r[1]),refs:coreRows.map(r=>r[0]),named:false,note:t('SN_REWARD_MODEL_NOTE')},
 {id:'snRecordFormula',title:t('SN_NOVA_PROGRESS_FORMULAS'),lines:progressRows.map(r=>r[1]),refs:progressRows.map(r=>r[0]),named:false,note:t('SN_CAP_MODEL_NOTE')+' '+t('SN_RESET_DUST_NOTE')+' '+t('SN_NOVA_REFERENCE_NOTE')}];
}
function heavyDetail(symbol){
 const e=els.find(e=>e.symbol===symbol),title=name(e),n=tx(e.nameKey);
 const scoped=key=>n+'_{'+tx(key)+'}';
 const heat=()=>scoped('LATE_HEAT')+'=1.1';
 const lines={
  Nh:[heat(),tx('MAIN_AUTO_BURST')+':\\quad '+tx('BH_UI_RADIATION')+'\\ge1'],
  Fl:[scoped('LATE_ORIGIN')+'=2'],
  Mc:[heat()],
  Lv:[scoped('CF_RELIC_MAX_LEVEL')+'=+1',scoped('CF_RELIC_DISCOVERY_CAP')+'=12'],
  Ts:[heat(),scoped('MAIN_HEAVY_REROLL_COST')+'=50\\, '+tx('LATE_HEAT')],
  Og:[]
 }[symbol]||[];
 return {title,description:t('LATE_ELEMENT_'+symbol),lines,named:true,refs:lines.map((_,i)=>i===0?'viii-heavy-'+symbol:null)};
}
function detail(kind,id){
 if(kind==='element'&&els.some(e=>e.symbol===id&&e.category==='late'))return heavyDetail(id);
 if(kind==='anomaly'){
  const i=id;
  return {title:t('SN_A'+i),description:t('SN_ANOMALY_RULE')+' · '+t('SN_A'+i+'_RULE')+' / '+t('SN_ANOMALY_REWARD')+' · '+t('SN_A'+i+'_REWARD'),note:(i===7?t('OF_STARLESS_NEUTRAL_NOTE')+' ':'')+t('SN_CHALLENGE_CLOCK_NOTE'),lines:anomaly(i),related:OGOrbitalFormulas.related(OGOrbitalFormulas.anomalyRefs[i]||[]),named:false};
 }
 const e=els.find(e=>e.symbol===id);
 if(!e)return {title:t('FORMULA_CURRENT'),lines:[],named:false};
 const lines=element(e);
 return {title:name(e),description:e.effectKey?t(e.effectKey,e.effectParams):t('SN_PENDING_FORMULAS'),lines,related:OGOrbitalFormulas.related(OGOrbitalFormulas.elementRefs[e.symbol]||[]),named:['Au','Al'].includes(e.symbol)};
}

globalThis.OGNovaFormulas=Object.freeze({element,heavyDetail,anomaly,challengeGoalLine,references,detail,milestoneReferences});
})();

;
/* III workbench, playback and research inspector. */
(function(){
'use strict';
const W=OGWide,$n=id=>document.getElementById(id),model=SupernovaModel,els=OG_NOVA_ELEMENTS,colors={non:'#6be7d9',noble:'#c5adf7',alkali:'#f1a594',earth:'#efd080',transition:'#e4d08e',post:'#9ad5c8',semi:'#99b5ed',halogen:'#9bd3eb',actinide:'#f28bb3',late:'#c4a8e8'};
let started=false,result=null,frame=null,cursor=0,playing=false,raf=0,last=0,lastPaint=0,speed=5,picked=null,pickedAnomaly=null,lastFormula={kind:'element',id:'H'},chart=null,horizon=0;
try{const v=JSON.parse(safeStorage.getItem('og-nova-formula-selection')||'null');if(v?.kind==='element'&&els.some(e=>e.symbol===v.id)){lastFormula=v}else if(v?.kind==='anomaly'&&Number.isInteger(v.id)&&v.id>=0&&v.id<8){lastFormula=v}}catch{}
function rememberFormula(){safeStorage.setItem('og-nova-formula-selection',JSON.stringify(lastFormula))}
const name=e=>t(e.nameKey),fmt=n=>OGWide.formatSimulationValue(n,lang);
// All anomaly energy labels read the same thresholds used by the model.
const anomalyUnlock=i=>t('SN_ANOMALY_UNLOCK',{ENERGY:'e'+model.unlocks[i]});
const anomalyExponent=i=>frame?.challenge===i?(frame.challengeGoalExponent??model.goals[i]):model.goals[i];
const anomalyGoal=i=>{const exp=anomalyExponent(i);return t('SN_ANOMALY_GOAL',{ENERGY:exp===null?'—':Math.pow(10,exp).toExponential(2).replace('e+','e')})};
const anomalyRelief=i=>{if(frame?.challenge!==i)return '';const age=frame.challengeGameAge??0,remaining=model.challengeReliefStart-age;return remaining>0?t('SN_CHALLENGE_RELIEF_COUNTDOWN',{SECONDS:Math.ceil(remaining)}):t(model.goals[i]-anomalyExponent(i)>=model.challengeReliefMax?'SN_CHALLENGE_RELIEF_MAX':'SN_CHALLENGE_RELIEF_REDUCED',{ORDERS:(model.goals[i]-anomalyExponent(i)).toFixed(1),RATE:model.challengeReliefPerMinute})};
const stamp=sec=>{const ms=Math.max(0,Math.round(sec*1000));return String(Math.floor(ms/60000)).padStart(2,'0')+':'+String(Math.floor(ms/1000)%60).padStart(2,'0')+'.'+String(ms%1000).padStart(3,'0')};
const text=(id,v)=>{$n(id).textContent=v},el=(tag,cls,str,root)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(str!==null&&str!==undefined)e.textContent=str;if(root)root.append(e);return e};
function paintUnusedCore(){text('snBoost',t('SN_UNUSED_CORE_PANEL',{BOOST:fmt(W.pow(W.add(1,frame?.cores??0),.3))}));}
const tx=k=>'\\text{'+t(k)+'}',nf=(e,tail='')=>tail?'{\\text{'+name(e)+'}_{\\text{'+tail.trim()+'}}}':'\\text{'+name(e)+'}',levelTail=()=>t("SN_LEVEL_2");
globalThis.ogExtraFormulaLinks=()=>Object.fromEntries(els.flatMap(e=>[[name(e),['element',e.symbol]],[name(e)+levelTail(),['element',e.symbol]]]));
globalThis.ogInspectElement=symbol=>{if(!els.some(e=>e.symbol===symbol))return;document.querySelector('[data-view-target="supernova"]').click();select(symbol);globalThis.OGFormulaPrefab?.selectCurrent('III','current');requestAnimationFrame(()=>globalThis.ogFlashFormulaTarget?.($n('snDetail')))};
globalThis.ogInspectAnomaly=i=>{if(!Number.isInteger(i)||i<0||i>7)return;document.querySelector('[data-view-target="supernova"]').click();picked=null;pickedAnomaly=i;lastFormula={kind:'anomaly',id:i};rememberFormula();paintElements();paintAnomalySelection();detail();globalThis.OGFormulaPrefab?.selectCurrent('III','current');requestAnimationFrame(()=>globalThis.ogFlashFormulaTarget?.($n('snAnomalies').children[i]))};
 function select(symbol){picked=symbol;if(symbol){lastFormula={kind:'element',id:symbol};rememberFormula()}pickedAnomaly=null;paintElements();paintAnomalySelection();detail();if(symbol)globalThis.OGFormulaPrefab?.selectCurrent('III')}
function milestones(){
 const root=$n('snMilestones');root.replaceChildren();
 model.milestones.forEach((exp,i)=>{const d=el('div','sn-milestone',null,root);d.dataset.exp=exp;el('i','',null,d);const b=el('div','',null,d);const label=el('b','','e'+exp,b);label.title=t('SN_MILESTONE_PREFIX')+exp;el('span','',t('SN_M'+i),b);d.tabIndex=0;d.setAttribute('role','button');const inspect=()=>globalThis.OGFormulaPrefab?.showReference('milestone-'+exp);d.addEventListener('click',inspect);d.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();inspect()}})});
}
function drawPeriodic(){
 const root=$n('snPeriodic');root.replaceChildren();
 const occupied=new Set(els.map(e=>e.row+':'+e.col));
 for(let row=1;row<=7;row++)for(let col=1;col<=18;col++){
  if((row===1&&col!==1&&col!==18)||(row<=3&&row>1&&col>2&&col<13)||occupied.has(row+':'+col))continue;
  const b=el('div','sn-empty-element',null,root);b.style.setProperty('--col',col);b.style.setProperty('--row',row);b.setAttribute('aria-hidden','true');
 }
 for(const e of els){
  const b=el('button','sn-element'+(!e.effectKey&&e.category!=='late'?' unknown':''),null,root);b.type='button';b.dataset.symbol=e.symbol;b.style.setProperty('--col',e.col);b.style.setProperty('--row',e.row);b.style.setProperty('--element',colors[e.category]);b.setAttribute('aria-label',name(e)+' ('+e.symbol+')');el('small','',e.z,b);el('strong','',e.symbol,b);el('span','sn-level','',b);b.addEventListener('click',()=>select(e.symbol));
 }
 const lg=$n('snLegend');lg.replaceChildren();for(const [key,color] of Object.entries(colors)){const b=el('span','',null,lg);el('i','',null,b).style.background=color;el('span','',t('SN_CAT_'+key.toUpperCase()),b)}
 const ar=$n('snAnomalies');ar.replaceChildren();for(let i=0;i<8;i++){
  const card=el('article','sn-anomaly',null,ar),h=el('button','sn-anomaly-select',null,card);h.type='button';h.dataset.anomaly=i;
  const heading=el('div','sn-anomaly-heading',null,h),title=el('div','sn-anomaly-title',null,heading);
  el('strong','',t('SN_A'+i),title);if(lang!=='en')el('small','sn-anomaly-alias',tIn('en','SN_A'+i).toUpperCase(),title);
  const statusGroup=el('div','sn-anomaly-state',null,heading);el('span','sn-anomaly-status',t('SN_ANOMALY_UNOBSERVED'),statusGroup);
  el('small','sn-anomaly-rule',t('SN_ANOMALY_RULE')+'  '+t('SN_A'+i+'_RULE'),h);el('small','sn-anomaly-reward',t('SN_ANOMALY_REWARD')+'  '+t('SN_A'+i+'_REWARD'),h);
  const relief=el('small','sn-anomaly-relief',anomalyRelief(i),statusGroup);relief.hidden=frame?.challenge!==i;relief.title=relief.textContent;
  const footer=el('div','sn-anomaly-values',null,h);el('span','sn-anomaly-unlock',anomalyUnlock(i),footer);el('span','sn-anomaly-goal',anomalyGoal(i),footer);
  h.addEventListener('click',()=>{picked=null;pickedAnomaly=i;lastFormula={kind:'anomaly',id:i};rememberFormula();paintElements();paintAnomalySelection();detail();globalThis.OGFormulaPrefab?.selectCurrent('III')});
  const action=el('button','sn-challenge-action',t('SN_CHALLENGE_ENTER'),card);action.type='button';action.dataset.challenge=i;action.hidden=true;
  const recommended=el('small','og-reset-recommendation sn-anomaly-recommendation',t('RESET_RECOMMENDED'),statusGroup);recommended.hidden=true;
  const hint=el('small','sn-anomaly-gate-hint',t('SN_ANOMALY_GATE_RECOMMEND',{EXP:model.gates[i]}),statusGroup);hint.hidden=true;
  const progress=el('div','sn-challenge-progress',null,card);progress.setAttribute('role','progressbar');progress.setAttribute('aria-valuemin','0');progress.setAttribute('aria-valuemax','100');el('i','',null,progress);action.addEventListener('click',()=>branch({kind:frame?.challenge===i?'exit':'challenge',index:i}));
 }
 paintAnomalySelection();
}
$n('snPeriodic').addEventListener('click',e=>{if(!e.target.closest('.sn-element'))select(null)});
$n('snDetail').addEventListener('click',e=>{if(picked&&!e.target.closest('button,a,input,select,textarea,summary,[role=button],[data-formula-key],[data-formula-ref]'))select(null)});
function lockLabel(lock){
 if(!lock)return '';
 const words=localeList("SN_UNLOCK_LABELS",4);
 if(lock.kind==='unknown')return words[2];
 if(lock.kind==='challenge'&&lock.remaining!=null)return t("SN_UNLOCK_AFTER_P0_MORE_ANOMALIES",{P0:lock.remaining})+(lock.certain?'':words[3]);
 if(lock.kind==='element')return t('SN_ELEMENT_PREREQUISITE',{NAME:name(els.find(e=>e.symbol===lock.symbol)),SYMBOL:lock.symbol})+(lock.certain?'':words[3]);
 const req=t('SN_A'+lock.index);
 return words[1]+req+(lock.certain?'':words[3]);
}
const heavyElementsCompleted=()=>globalThis.ogSimulationMode!=='case'&&!model.isEarlyUniverse({startPreset:$n('simStartPreset').value});
function paintElements(){
 let count=0;for(const b of $n('snPeriodic').querySelectorAll('.sn-element')){
  const e=els.find(e=>e.symbol===b.dataset.symbol),l=frame?.levels[e.symbol]||0,c=model.costs[e.cost]?.(l),max=e.max!==null&&l>=e.max,locked=started?model.elementLock(e.symbol,frame?.levels||{},frame?.completedChallenges||[]):null,ready=started&&!!frame&&!locked&&!max&&c!=null&&W.cmp(frame.cores,c)>=0;
  if(e.category==='late'){
   const completed=heavyElementsCompleted();if(completed)count++;
   for(const cls of ['owned','maxed','sn-superheavy-complete'])b.classList.toggle(cls,completed);
   b.classList.toggle('locked',!completed);b.classList.remove('unknown','challenge-locked','affordable','unaffordable');b.classList.toggle('picked',pickedAnomaly===null&&e.symbol===picked);b.setAttribute('aria-pressed',String(pickedAnomaly===null&&e.symbol===picked));b.querySelector('.sn-level').textContent=completed?'\u2713':'';b.title=name(e)+uiSeparator()+t(completed?'MAIN_HEAVY_COMPLETED':'OR_LOCKED_CONTROL');continue;
  }
  if(l>0)count++;b.classList.toggle('locked',!!locked);b.classList.toggle('challenge-locked',locked?.kind==='challenge');b.classList.toggle('owned',l>0);b.classList.toggle('affordable',ready);b.classList.toggle('unaffordable',started&&!ready&&!locked);b.classList.toggle('maxed',max);b.classList.toggle('picked',pickedAnomaly===null&&e.symbol===picked);b.setAttribute('aria-pressed',String(pickedAnomaly===null&&e.symbol===picked));b.querySelector('.sn-level').textContent=l?'Lv'+l:'';
  b.title=name(e)+uiSeparator()+(locked?lockLabel(locked):max?t('SN_MAX_LEVEL'):c!=null?t('SN_TERM_COST')+': '+fmt(c):t('SN_PRICE_PENDING'));
 }
 text('snElementCount',count+' / '+els.length)
}
function paintAnomalySelection(){
 for(const b of $n('snAnomalies').querySelectorAll('.sn-anomaly-select')){const on=Number(b.dataset.anomaly)===pickedAnomaly;b.setAttribute('aria-pressed',String(on));b.closest('.sn-anomaly').classList.toggle('picked',on)}
}
function elementValue(symbol,l){
 const c=frame?.cores||0,r=frame?.record||40,a=OGSimulationSettings.common().achievementEffects.count;
 const m={H:()=>W.pow(2,l),He:()=>1+.5*l,C:()=>W.pow(2,l),O:()=>1+.1*l,Ne:()=>(1+.02*l)**a,Al:()=>1-.01*l,Si:()=>l?10**(2*l):0,S:()=>1-.08*l,Cl:()=>(1+l)**2,Ar:()=>1+.05*l,Fe:()=>W.pow(1.5,l),Ni:()=>Math.max(1,r-39)**(.5*l),Ag:()=>W.pow(W.add(1,c),.1*l),U:()=>1+.1*l,Au:()=>1+l,Cu:()=>l,Na:()=>.02*l,Mg:()=>2*l,N:()=>l,Ca:()=>.02*l,K:()=>4*l,Li:()=>.85**l};
 if(!m[symbol])return null;
 const unit=['Cu','Mg','N','Ca','Na','K','Si'].includes(symbol)?'':'×';
 return (symbol==='Si'?t('STAR_DUST')+' ':unit)+fmt(m[symbol]());
}
globalThis.ogCurrentNovaFormula=()=>OGNovaFormulas.detail(lastFormula.kind,lastFormula.id);
globalThis.ogCurrentNovaFormulaId=()=> 'III|'+lastFormula.kind+':'+lastFormula.id;
function detail(){
 const e=els.find(e=>e.symbol===picked);$n('snDetailContent').hidden=!e;$n('snNoSelection').hidden=!!e;text('snNoSelectionTitle',t('SN_SELECT_AN_ELEMENT_TO_INSPECT_EFFECTS_AND_COST'));text('snNoSelectionHint',t('SN_NO_SELECTION_HINT'));text('snCategoryCaption',t('SN_CATEGORIES'));if(!e)return;const l=frame?.levels[picked]||0;const tile=$n('snTile');text('snAtomicNumber',e.z);text('snAtomicSymbol',e.symbol);text('snAtomicName',name(e));tile.style.setProperty('--element',colors[e.category]);$n('snDetailContent').style.setProperty('--element',colors[e.category]);text('snCategoryCaption',(t("SN_CATEGORIES")));$n('snEvidence').hidden=!!e.effectKey;text('snElementName',t('SN_CAT_'+e.category.toUpperCase()));text('snElementLevel','Lv '+l+' / '+(e.max===Infinity?'∞':e.max??'—'));text('snEvidence',t(e.effectKey?'SN_EFFECT_KNOWN':'SN_PENDING'));text('snEffect',e.effectKey?t(e.effectKey,e.effectParams):t('SN_PENDING_FORMULAS'));const v=elementValue(e.symbol,l),next=elementValue(e.symbol,l+1);text('snEffectValues',v===null?'':(l>0?(t("SN_CURRENT"))+v:'')+(l<model.maxLevel(e.symbol)?' → '+(t("SN_NEXT"))+next:''));
 if(e.category==='late'){
  const status=t(heavyElementsCompleted()?'MAIN_HEAVY_COMPLETED':'OR_LOCKED_CONTROL');$n('snEvidence').hidden=true;text('snElementLevel',status);text('snEffect',t('LATE_ELEMENT_'+e.symbol));text('snEffectValues','');text('snElementCost',status);$n('snSynthesize').hidden=true;$n('snSynthesize').disabled=true;return;
 }
 const locked=started?model.elementLock(e.symbol,frame?.levels||{},frame?.completedChallenges||[]):null;let c=locked?lockLabel(locked):e.max!==null&&l>=e.max?t('SN_MAX_LEVEL'):e.cost?t('SN_TERM_COST')+': '+fmt(model.costs[e.cost](l))+' '+t('SN_CORES'):t('SN_PRICE_PENDING');
 text('snElementCost',c);const btn=$n('snSynthesize');btn.textContent=t('SN_SYNTHESIZE')+uiSeparator()+name(e);btn.hidden=!!locked||!e.cost||l>=model.maxLevel(e.symbol);btn.disabled=!started||!frame||!!locked||!e.cost||l>=model.maxLevel(e.symbol)||W.cmp(frame.cores,model.costs[e.cost](l))<0;
}

const novaChart=OGTimelineChart($n('snChart'),$n('snChartLegend'),[['energy','#7ce4e9','STAR_ENERGY'],['gameRate','#ad9cff','OR_GAME_RATE'],['dust','#efc477','STAR_DUST'],['cores','#ffad86','SN_CORES'],['darkMatter','#c8a5fa','OR_DARK_MATTER'],['genesis.origin','#f1f1ef','LATE_ORIGIN']]);
let lastChartDraw=0,novaPlotTimer=0,novaLive=null,novaDebt=0;const workspaceVisible=()=>!!globalThis.ogSimulationPanelVisible?.()&&globalThis.ogSimulationMode!=='case';function plot(){if(!result||!workspaceVisible())return;if(performance.now()-lastChartDraw<250&&result.points.length>1){novaChart.update(cursor,result.points[0].time,novaEnd(),result.points);return}lastChartDraw=performance.now();novaChart.draw(result.points,novaEnd(),cursor,pos=>userNovaSeek(pos));}
const capPosition=x=>Math.max(0,Math.min(100,(x-40)/266*100));
function paintCap(){
 // A replay owns its frame; it does not require a live forecast result.
 const capFlow=globalThis.ogSimulationMode==='case'||started?frame.flow:result.points[0].flow;
 text('snBarRecord',frame.record?'e'+frame.record.toFixed(2):'—');$n('snReadyBar').style.width=capPosition(frame.cap)+'%';
 const root=$n('snCapMarkers');if(!root.children.length){
  for(const [i,x] of model.gates.entries()){const d=el('i','sn-gate-marker',null,root);d.dataset.gate=i;d.style.left=capPosition(x)+'%';d.title=t('SN_MILESTONE_PREFIX')+x}
  for(const x of model.milestones){const d=el('i','sn-milestone-marker',null,root);d.dataset.milestone=x;d.style.left=capPosition(x)+'%';d.title=t('SN_MILESTONE_PREFIX')+x}
  const record=el('i','sn-record-marker',null,root);record.id='snRecordMarker';
 }
 for(const d of root.querySelectorAll('[data-gate]')){const i=Number(d.dataset.gate);d.classList.toggle('done',frame.completedChallenges.includes(i));d.classList.toggle('next',frame.nextGate===model.gates[i])}
 for(const d of root.querySelectorAll('[data-milestone]'))d.classList.toggle('done',frame.milestoneRecord>=Number(d.dataset.milestone));
 $n('snRecordMarker').style.left=capPosition(frame.cap)+'%';
 const i=model.gates.indexOf(frame.nextGate),blocked=frame.cap>=frame.nextGate-1e-8&&i>=0;$n('snRecordMarker').style.display=blocked?'block':'';
 text('snGateInfo',i<0?t('SN_ALL_GATES_OPEN'):(blocked?'🔒 ':'')+t(blocked?'SN_GATE_BLOCKED':'SN_GATE_NEXT',{EXP:frame.nextGate})+uiSeparator()+t('SN_A'+i));
 $n('snGateInfo').classList.toggle('blocked',blocked);$n('snCapGrowth').title=(t("SN_PER_REAL_MINUTE_INCLUDING_EXTRA_TIME_FLOW"))+(blocked||frame.cap>=306?0:read('snGrowth',0,10,1.02)*capFlow).toFixed(3);$n('snCapGrowth').hidden=frame.cap>=306||blocked;text('snCapGrowth',t('SN_CAP_PER_MIN',{VALUE:(frame.cap>=306?0:read('snGrowth',0,10,1.02)*capFlow/OGSimulationSettings.common().timeFlow).toFixed(1)}));
 $n('snNovaBlocked').hidden=frame.challenge==null;$n('snManualNova').hidden=!started||globalThis.ogSimulationOwner!=='supernova'||!!globalThis.ogOrbitalSession||W.cmp(frame.novaReward,0)<=0||frame.challenge!==null;$n('snManualNova').disabled=$n('snManualNova').hidden;const pending=$n('snManualNova').hidden,pct=started&&!globalThis.ogOrbitalSession?Math.max(0,Math.min(100,W.log(W.max(1,frame.energy))/40*100)):0;$n('snNovaPending').hidden=!pending;$n('snCurrentStatus').hidden=pending;text('snNovaPendingLabel',t("SN_NEXT_SUPERNOVA"));text('snNovaPercent',pct.toFixed(1)+'%');text('snNovaEnergy',t('STAR_ENERGY')+' '+fmt(frame.energy)+' / 1.00e40');$n('snNovaProgress').style.width=pct+'%';$n('snManualNova').dataset.ready=String(!!frame.novaRecommended);$n('snNovaRecommended').hidden=pending||!frame.novaRecommended;
}
 function paintAutomation(){if(!frame)return;
$n('snFactoryStars').setAttribute('aria-pressed',String(globalThis.ogFactoryStarState?.()??true));$n('snGameStars').checked=globalThis.ogGameStarState?.()??true;
 for(const [id,gate] of [['snGameStars',45],['snGameNova',45],['snHydrogen',78]]){const input=$n(id),head=input.closest('.og-auto-head'),locked=frame.milestoneRecord<gate,status=head.querySelector('.og-auto-status');status.hidden=false;const wait=!locked&&input.checked&&id==='snGameNova'&&!!frame.autoNovaHoldCode;status.textContent=locked?t('OR_LOCKED_CONTROL'):wait?t('SN_HOLD_'+frame.autoNovaHoldCode):(input.checked?t("OR_RUNNING"):t("OR_STOPPED"));status.classList.toggle('is-waiting',!!wait);status.classList.toggle('is-running',!locked&&input.checked&&!wait);status.classList.toggle('is-stopped',!locked&&!input.checked);status.classList.toggle('is-locked',locked);input.disabled=false;input.dataset.gameUnlocked=String(!locked);$n(id).closest('label').hidden=false;$n(id).closest('.og-auto-box').querySelector('[data-milestone-target="'+gate+'"]').hidden=frame.milestoneRecord>=gate;$n(id).setAttribute('aria-label',t(id==='snGameStars'?'SN_GAME_STARS':id==='snGameNova'?'SN_GAME_NOVA':'SN_AUTO_H'));$n(id).closest('label').classList.toggle('sn-locked',frame.milestoneRecord<gate)}


 }
 function paintOutputs(){if(!frame)return;const outputs=$n('snOutputs'),values=[['STAR_ENERGY',frame.energy],['OR_PEAK_ENERGY',frame.totalPeak??frame.peak],['OR_GAME_RATE',frame.gameRate],['OR_TOTAL_FLOW',frame.flow],['STAR_DUST',frame.dust],['OR_CUM_DUST',frame.totalEarnedDust??frame.earned],['STAR_REWARD',frame.reward],['OR_ROUND',frame.totalCollapses??frame.rounds],['SN_CORES',frame.cores],['SN_EARNED_CORES',frame.earnedCores??0],['SN_CURRENT_REWARD',frame.novaReward],['SN_NOVA_COUNT_LABEL',frame.novaCount],['OR_DARK_MATTER',frame.blackhole?frame.blackhole.dm:0],['BH_TOTAL_DARK',frame.blackhole?frame.blackhole.earned:0],['BH_UI_MASS',frame.blackhole?.born?W.fromLogValue(frame.blackhole.mass):0],['BH_TOTAL_SINGULARITIES',frame.totalSingularities??frame.blackhole?.singularities??0]];
 if(frame.genesis)values.push(['LATE_ORIGIN',frame.genesis.origin,'origin'],['LATE_TOTAL_ORIGIN',frame.genesis.totalOrigin,'origin'],['LATE_GENESIS_COUNT',frame.genesis.totalGenesis,'origin-count'],['LATE_RUNG',frame.genesis.rung]);
 for(const [i,[k,v,resource]] of values.entries()){let d=outputs.children[i];if(!d){d=el('div','',null,outputs);el('span','',null,d);el('b','',null,d)}d.dataset.metric=k;d.firstElementChild.textContent=t(k);d.lastElementChild.textContent=fmt(v);d.lastElementChild.classList.toggle('og-resource-value',!!resource);if(resource)d.lastElementChild.dataset.resource=resource;else delete d.lastElementChild.dataset.resource;d.hidden=v==null||v===0||v==="0"||W.cmp(v,0)===0}
 for(let i=values.length;i<outputs.children.length;i++)outputs.children[i].hidden=true;
 }
function paint(){
 if(!frame)return;
   paintAutomation();text('snEnergy',fmt(frame.energy));text('snCumulativeLabel',t("SN_TOTAL_NOVA_CORES"));text('snEarned',fmt(frame.earnedCores??0));text('snCores',fmt(frame.cores));text('snRecord',fmt(frame.novaCount??0));text('snTime',stamp(globalThis.ogSimulationMode==='case'?frame.time:cursor));
 text('snReward','+'+fmt(frame.novaReward));text('snCurrentStatus',t('SN_CURRENT_REWARD')+' +'+fmt(frame.novaReward)+uiSeparator()+t(frame.challenge!=null||frame.blackhole?.trial>=0?'SN_WAIT_CHALLENGE':frame.manualNovaHoldCode===4?(W.cmp(frame.blackhole?.reward??0,0)>0?'SN_MANUAL_NOVA_SINGULARITY_READY':'SN_MANUAL_NOVA_NEAR'):frame.manualNovaHoldCode===8?'SN_MANUAL_NOVA_CLIMB':frame.atCap?'SN_AT_CAP':'SN_BELOW_CAP'));text('snNovaCount',String(frame.novaCount||0));OGResetTimers.paint('snNova',frame.novaGameAge??0,frame.bestNovaGameTime);text('snCapReward','+'+fmt(frame.capReward));text('snCap','e'+(Math.floor(frame.cap*10+1e-9)/10).toFixed(1));paintUnusedCore();text('snCoreBalance',fmt(frame.cores));text('snMilestoneCount',(frame.milestoneRecord??0).toFixed(1)+uiSeparator()+model.milestones.filter(x=>frame.milestoneRecord>=x).length+' / 9');paintCap();
 $n('snMilestones').querySelectorAll('.sn-milestone').forEach(m=>m.classList.toggle('on',frame.milestoneRecord>=+m.dataset.exp));
 text('snAnomalyCount',(frame.completedChallenges?.length||0)+' / 8');paintElements();detail();
 [...$n('snAnomalies').children].forEach((d,i)=>{
  const active=frame.challenge===i,done=frame.completedChallenges?.includes(i),observed=frame.cap>=model.unlocks[i]||done||active;
  d.classList.toggle('completed',!!done);d.classList.toggle('active',active);d.classList.toggle('locked',!observed);
  d.querySelector('.sn-anomaly-goal').textContent=anomalyGoal(i);
  const relief=d.querySelector('.sn-anomaly-relief');relief.hidden=!active;relief.textContent=anomalyRelief(i);relief.title=relief.textContent;
  const progress=d.querySelector('.sn-challenge-progress'),pct=active?Math.max(0,Math.min(100,100*W.log(W.max(1,frame.energy))/Math.max(1e-9,anomalyExponent(i)||1))):0;
  progress.style.setProperty('--challenge-progress',pct+'%');progress.setAttribute('aria-valuenow',pct.toFixed(1));progress.title=pct.toFixed(1)+'%';
  const status=d.querySelector('.sn-anomaly-status');status.textContent=active?t('SN_ANOMALY_ACTIVE',{PERCENT:Math.floor(pct)}):done?t('SN_CHALLENGE_DONE'):observed?t('SN_ANOMALY_UNCHALLENGED'):t('SN_ANOMALY_UNOBSERVED');
  const b=d.querySelector('.sn-challenge-action');b.textContent=active?t('SN_CHALLENGE_EXIT'):done?t('SN_RETRY'):t('SN_CHALLENGE_ENTER');
  b.hidden=!observed||(!active&&frame.challenge!==null)||model.goals[i]===null;b.disabled=globalThis.ogSimulationMode==='case'||(!active&&(!started||!!globalThis.ogOrbitalSession||b.hidden));
  const recommend=started&&!b.hidden&&!b.disabled&&model.challengeRecommended(i,frame.cap,frame.completedChallenges??[],frame.challenge);d.querySelector('.sn-anomaly-recommendation').hidden=!recommend;d.classList.toggle('recommended',recommend);d.querySelector('.sn-anomaly-gate-hint').hidden=!observed||done||active||recommend;
   d.classList.toggle('available',!b.disabled&&!b.hidden);d.classList.toggle('has-action',!b.hidden);
 });
   paintOutputs();
 // The case controls own replay time; only the live simulator paints this timeline.
 if(globalThis.ogSimulationMode==='case')return;
 text('snTimelineLabel',stamp(cursor)+' / '+stamp(novaEnd()));$n('snTimeline').value=Math.round(cursor*1000);$n('snTimeline').style.setProperty('--timeline-progress',((cursor-result.points[0].time)/Math.max(.001,novaEnd()-result.points[0].time)*100)+'%');
}
function seek(t0){if(!result)return;cursor=Math.max(result.points[0].time,Math.min(t0,result.elapsed));if(cursor>0)started=true;if(OGTimeline.trimHistory(result,cursor))$n('snTimeline').min=Math.round(result.points[0].time*1000);const p=result.points,lo=OGTimeline.indexAt(p,cursor+1e-9);frame=started?p[lo]:{...p[0],energy:0,peak:0,totalPeak:0,totalEarnedDust:0,flow:0,rate:0,gameRate:0,novaReward:0,capReward:0,novaCount:0,totalCollapses:0,totalSingularities:0,novaAge:0,bestNovaTime:null,novaGameAge:0,bestNovaGameTime:null,roundGameTime:0,bestCollapseGameTime:null,atCap:false,novaRecommended:false,challenge:null,waiting:false};if(!$n('view-supernova').hidden)paint();if(workspaceVisible()){paintAutomation();paintOutputs();text('snTimelineLabel',stamp(cursor)+' / '+stamp(novaEnd()));$n('snTimeline').value=Math.round(cursor*1000);$n('snTimeline').style.setProperty('--timeline-progress',(100*(cursor-result.points[0].time)/Math.max(.001,novaEnd()-result.points[0].time))+'%');plot()}if(globalThis.ogSimulationOwner==='supernova')globalThis.ogProjectNova?.(frame,cursor);globalThis.OGSimulationSession?.publish()}
globalThis.ogUpdateSimulationLocks=()=>{globalThis.ogSyncCoreTouch?.();const sn=!!globalThis.ogNovaPlaying,orb=!!globalThis.ogOrbitalSession;if(orb){$n('snManualNova').hidden=true;$n('snManualNova').disabled=true;$n('snCurrentStatus').hidden=true;$n('snNovaPending').hidden=false;}for(const [ids,lock] of [[['snPlay','snReset','snTimeline','snManualNova','snSynthesize','snAuto','snFactoryElements','snChallenges','snFactoryStars','snStartCap','snGrowth','snMinutes','snFromStart'],orb]])for(const id of ids){const e=$n(id);if(e){e.inert=lock;e.classList.toggle('og-simulation-locked',lock);if(id==='snFromStart'){e.disabled=lock;const label=e.closest('label');if(label){label.inert=lock;label.classList.toggle('og-simulation-locked',lock)}}}}};
function pause(internal=false){playing=false;globalThis.ogNovaPlaying=false;globalThis.ogUpdateSimulationLocks?.();cancelAnimationFrame(raf);const want=!!novaPending?.want;text('snPlay',t(want?'OR_PAUSE':'OR_PLAY'));globalThis.ogSyncLowerPlayback?.(want);if(!internal&&!novaPending&&result&&started)seek(cursor)}
function tick(now){if(!playing)return;if(document.hidden){last=now;raf=requestAnimationFrame(tick);return}if(!last)last=now;const delta=Math.max(0,(now-last)/1000);last=now;novaDebt+=delta*speed;
 const deadline=performance.now()+Math.min(10,Math.max(4,delta*1000*.65));
 const configuration=opts(),baseStep=OrbitalModel.dt/Math.max(.01,configuration.timeFlow);
 while(novaLive&&performance.now()<deadline){
  if(result.limit&&cursor>=result.elapsed-1e-8){if(result.halt==='primordialGenesis')primordialEnd=result.elapsed;seek(cursor);pause();return}
  // Replay authoritative settled frames at every stage, without recalculation.
  if(!scheduledRequests.length&&result.elapsed>cursor+baseStep-1e-8){
   const target=Math.min(result.elapsed,cursor+novaDebt),next=OGTimeline.sample(result.points,target+1e-9);
   if(next.time>cursor+1e-9){novaDebt=Math.max(0,novaDebt-(next.time-cursor));cursor=next.time;novaLive=next}
   if(result.limit&&cursor>=result.elapsed-1e-8){if(result.halt==='primordialGenesis')primordialEnd=result.elapsed;seek(cursor);pause();return}
   if(!novaExtending&&result.elapsed-cursor<=windowSeconds()*.2)extend();
   break;
  }
  const step=baseStep,count=Math.floor((novaDebt+1e-9)/step);if(count<1)break;
  const at=cursor,requests=scheduledRequests.slice(),seconds=(requests.length?1:Math.min(count,Math.max(1,Math.floor(.25/step))))*step,r=model.simulate({...configuration,resume:novaLive,seconds,manualPurchases:requests.filter(isPurchase),manualResets:requests.filter(OGProgression.isManualReset)});
   if(r.elapsed>0&&requests.length){
    scheduledRequests.splice(0,requests.length);
    // Cancel forecast only when an actual scheduled command mutated the state.
    if(r.events.some(e=>e.requestId!=null)){
     cancelNovaExtension();novaForecast.cancel();
     result.points.length=novaPrefixEnd(result.points,at+1e-8);result.events.length=novaPrefixEnd(result.events,at+1e-8);result.elapsed=at;result.limit=false;result.halt=null;
     novaTarget=at+windowSeconds();novaWindowEnd=novaTarget;novaChart.invalidate(at);lastChartDraw=0;
     for(const e of r.events)if(e.kind==='bhResearch'&&e.tier===2&&e.index>=4&&e.index<=7&&e.requestId!=null){
      const choices=OGSimulationSettings.nova().researchChoices;choices[e.index<6?0:1]=e.index;safeStorage.setItem('og-bh-research-choices',JSON.stringify(choices));
     }
    }
   }
  if(r.elapsed<=0)break;
   if(requests.length&&!r.events.some(e=>e.requestId!=null)&&result.elapsed>=at+r.elapsed-1e-8){
    const cached=OGTimeline.sample(result.points,at+r.elapsed+1e-9);
    if(cached.time>at+1e-9){cursor=cached.time;novaLive=cached;novaDebt=Math.max(0,novaDebt-(cursor-at));continue;}
   }
   const segment=OGTimeline.replaceLiveSegment(result,r,at);novaLive=segment.frame;cursor=segment.end;novaDebt=Math.max(0,novaDebt-r.elapsed);
  if(r.halt==='primordialGenesis'){
    // Terminal Genesis is now a settled manual command, not a UI branch.
    primordialEnd=cursor;cancelNovaExtension();novaForecast.cancel();novaPending=null;pause(true);
    result.points.length=novaPrefixEnd(result.points,cursor);result.points.push({...novaLive,time:cursor});
    result.events=result.events.filter(e=>e.time<=cursor+1e-9);
    result.elapsed=cursor;result.limit=true;result.halt='primordialGenesis';novaWindowEnd=cursor;lastChartDraw=0;
    novaChart.invalidate(cursor);sync();novaRange();return;
   }
   if(cursor>=result.elapsed-1e-8){result.elapsed=cursor;result.limit=false;novaRange()}
  if(r.limit){result.limit=true;seek(cursor);pause();return}
 }
 if(!novaExtending&&(novaTarget!==null||novaEnd()-cursor<=windowSeconds()*.2))extend();if(workspaceVisible())novaChart.moveCursor(cursor);if(!lastPaint||now-lastPaint>=OGSimulationSession.UI_REFRESH_MS){seek(cursor);lastPaint=lastPaint?now-(now-lastPaint)%OGSimulationSession.UI_REFRESH_MS:now}raf=requestAnimationFrame(tick)
}
function play(){if(primordialEnd!==null)return;if(globalThis.ogSimulationMode==='case'){globalThis.ogOrbitalCaseControls?.play();return}if(globalThis.ogOrbitalSession)return;if(novaPending){novaPending.want=!novaPending.want;text('snPlay',t(novaPending.want?'OR_PAUSE':'OR_PLAY'));globalThis.ogSyncLowerPlayback?.(novaPending.want);globalThis.ogSyncCoreTouch?.();return}if(!result||novaAutomationDirty)run();if(playing)return pause();if(!result)return;if(cursor>=result.elapsed&&!extend())return;globalThis.ogSimulationOwner='supernova';globalThis.ogNovaPlaying=true;started=true;seek(cursor);novaLive=frame;cursor=novaLive.time;novaDebt=0;playing=true;globalThis.ogUpdateSimulationLocks?.();last=0;lastPaint=0;text('snPlay',t('OR_PAUSE'));globalThis.ogSyncLowerPlayback?.(true);raf=requestAnimationFrame(tick)}
const read=OGSimulationSettings.number,windowSeconds=OGSimulationSettings.windowSeconds,opts=OGSimulationSettings.nova;
function events(){}
function sync(){ $n('snTimeline').min=Math.round((result.points[0]?.time||0)*1000);$n('snTimeline').max=Math.round(result.elapsed*1000);events();seek(Math.min(cursor,result.elapsed))}
let novaAutomationDirty=false,primordialEnd=null,lastCoreTick=-Infinity;
 const scheduledRequests=[];let purchaseSequence=0;
function run(keep=false){if(!keep)scheduledRequests.length=0;lastCoreTick=-Infinity;primordialEnd=null;if(!globalThis.ogOrbitalSession)novaAutomationDirty=false;if(globalThis.ogOrbitalSession){if(result&&!started&&result.elapsed>0){seek(0);extend();return}cancelNovaExtension();novaForecast.cancel();novaPending=null;started=false;result=model.simulate({...opts(),seconds:0});cursor=0;lastChartDraw=0;sync();extend();return}if(keep&&started&&frame){branch();return}cancelNovaExtension();novaForecast.cancel();novaPending=null;started=false;pause();result=model.simulate({...opts(),seconds:0});cursor=0;sync();extend()}
function append(res,at,prefix,oldEvents){result={...res,points:[...prefix,...res.points.map(f=>({...f,time:at+f.time}))],events:[...oldEvents,...res.events.map(e=>({...e,time:at+e.time}))],elapsed:at+res.elapsed};sync()}
function appendFuture(r,at){
 if(!OGTimeline.appendForecast(result,r,at,cursor))return false;
 novaRange();if(!playing&&workspaceVisible()){requestAnimationFrame(()=>plot());clearTimeout(novaPlotTimer);novaPlotTimer=setTimeout(()=>{lastChartDraw=0;plot()},300)}return true
}
// Seeking is read-only: keep authoritative history and forecast on the same
// branch. Only an actual command or configuration mutation invalidates it.
function userNovaSeek(pos,source){
 if(globalThis.ogOrbitalSession||!result||!Number.isFinite(pos))return;
 scheduledRequests.length=0;lastCoreTick=-Infinity;
 if(novaAutomationDirty){run();source=null;}
 if(novaPending)novaPending.want=false;pause(true);
 // Explicit integration fixtures may extend the current prefix, but an old
 // snapshot cannot replace any already committed frame on the active branch.
 if(pos>result.elapsed&&source&&source.length>result.points.length&&
    result.points.every((f,i)=>source[i]===f)&&source.at(-1)?.time>=pos&&!result.limit){
  cancelNovaExtension();result.points=source.slice();result.elapsed=result.points.at(-1).time;
 }
 const state=OGTimeline.sample(result.points,Math.max(result.points[0].time,Math.min(pos,result.elapsed))+1e-9);
 primordialEnd=result.halt==='primordialGenesis'&&state.time>=result.elapsed-1e-9?result.elapsed:null;
 if(state.time>0)globalThis.ogSimulationOwner='supernova';
 novaLive=state;novaDebt=0;seek(state.time);extend();
}
function novaEnd(){return Math.max(result?.elapsed||0,novaWindowEnd??0)}
function novaRange(){const e=$n('snTimeline');e.max=Math.round(novaEnd()*1000);e.dataset.computedEnd=Math.round(result.elapsed*1000);e.value=Math.round(cursor*1000);e.style.setProperty('--timeline-progress',(100*(cursor-result.points[0].time)/Math.max(.001,novaEnd()-result.points[0].time))+'%');text('snTimelineLabel',stamp(cursor)+' / '+stamp(novaEnd()));novaChart.update(cursor,result.points[0].time,novaEnd(),result.points)}
function continueForecastRange(){novaRange();lastChartDraw=0;plot()}
function extend(force=false){if(!result||primordialEnd!==null)return false;if(novaExtending)return true;const window=windowSeconds();if(result.limit)return false;if(novaTarget===null){
  if(!force&&novaEnd()-cursor>window*.2)return false;
  novaTarget=Math.max(result.elapsed,cursor+window);novaWindowEnd=novaTarget;continueForecastRange();
 }const at=result.elapsed,state=result.points.at(-1),seconds=Math.min(novaTarget-at,state.blackhole?.born?Math.max(2,Math.min(6,speed*.1)):Math.max(8,Math.min(30,speed*.5)));if(seconds<OrbitalModel.dt/Math.max(.01,opts().timeFlow)-1e-8){novaTarget=null;novaRange();return false;}horizon=at+seconds;const options={...opts(),resume:state,seconds};const generation=++novaGeneration;const finish=r=>{if(generation!==novaGeneration)return false;novaExtending=false;const ok=appendFuture(r,at);if((ok||cursor>=at+r.elapsed-1e-8&&r.elapsed>0)&&!result.limit&&result.elapsed<novaTarget-1e-8)setTimeout(()=>{if(generation===novaGeneration)extend()},0);else {novaTarget=null;if(result.limit)novaWindowEnd=result.elapsed;novaRange();}return ok};const localSlice=()=>{const began=performance.now(),slice=Math.min(seconds,novaForecastSlice),r=model.simulate({...options,seconds:slice});novaForecastSlice=Math.max(.1,Math.min(12,slice*2/Math.max(.25,performance.now()-began)));finish(r)};novaExtending=true;if(globalThis.ogOrbitalSession&&at===0){setTimeout(()=>{if(generation===novaGeneration&&novaExtending&&result)localSlice()},0);return true}if(novaExtension.submit(options,finish,()=>{if(generation===novaGeneration){setTimeout(()=>{if(generation===novaGeneration)localSlice()},0)}}))return true;setTimeout(()=>{if(generation===novaGeneration&&novaExtending&&result)localSlice()},0);return true}
const novaForecast=OGForecastRunner('nova');let novaPending=null;const novaExtension=OGForecastRunner('nova');let novaExtending=false,novaGeneration=0,novaForecastSlice=2,novaTarget=null,novaWindowEnd=null;function cancelNovaExtension(){novaTarget=null;novaWindowEnd=null;novaGeneration++;novaExtension.cancel();novaExtending=false}
const novaPrefixEnd=OGTimeline.prefixEnd;
// A touch is a mutation of the current settled simulation tick, not a playback
// command. Preserve simulation debt and let playback fill a missing IV buffer.
function coreTouch(){
 if(!playing||!novaLive||!result||globalThis.ogOrbitalSession||primordialEnd!==null)return null;
 const config=opts(),tick=Math.round(cursor*Math.max(.01,config.timeFlow)/OrbitalModel.dt);
 if(tick-lastCoreTick<2)return null;
 const at=cursor,snap=model.simulate({...config,resume:novaLive,manual:{kind:'lower',action:'touch'},seconds:0});
 const event=snap.events.find(e=>e.kind==='lower'&&e.action==='touch');
 if(!event)return null;
 lastCoreTick=tick;
 const next=snap.points.at(-1);
 // At an energy cap or below wide-number precision a touch can be a no-op.
 // An overdrive-only change still affects future production.
 const energyChanged=W.cmp(next.energy,novaLive.energy)!==0;
 const chargeChanged=(next.overdriveCharge??0)!==(novaLive.overdriveCharge??0);
 const peakChanged=W.cmp(next.peak,novaLive.peak)!==0||W.cmp(next.totalPeak??0,novaLive.totalPeak??0)!==0;
 if(!energyChanged&&!chargeChanged&&!peakChanged&&snap.events.length===1)return null;
 const gain=W.cmp(next.energy,novaLive.energy)>0?W.sub(next.energy,novaLive.energy):0;
 cancelNovaExtension();novaForecast.cancel();
 result.points.length=novaPrefixEnd(result.points,at);
 result.points.push({...next,time:at});
 result.events=result.events.filter(e=>e.time<=at);
 for(const e of snap.events)result.events.push({...e,time:at+e.time});
 result.elapsed=at;result.limit=false;result.halt=null;novaLive=result.points.at(-1);
 novaTarget=at+windowSeconds();novaWindowEnd=novaTarget;novaAutomationDirty=false;
 novaChart.invalidate(at);lastChartDraw=0;lastPaint=0;
 // Do not synchronously redraw the chart or restart RAF for every click.
 return gain;
}
function isPurchase(q){return !!q&&(['element','bhUpgrade','bhResearch','originRepeat'].includes(q.kind)||q.kind==='lower'&&['orbit','allOrbits','upgrade','well','wellMax','star'].includes(q.action))}
function scheduleCommand(q){
 const key=OGProgression.commandKey(q);
 if(!scheduledRequests.some(r=>r.purchaseKey===key))scheduledRequests.push({...q,purchaseKey:key,requestId:++purchaseSequence});
 return true;
}
function branch(manual=null){if(globalThis.ogSimulationMode==='case'||globalThis.ogOrbitalSession||!frame||!result||manual&&!started)return;
 if(primordialEnd!==null)return;
 if(isPurchase(manual)||OGProgression.isManualReset(manual))return scheduleCommand(manual);
 if(started||manual)globalThis.ogSimulationOwner='supernova';
 const input=playing&&novaLive?novaLive:OGTimeline.sample(result.points,cursor+1e-9),at=input.time;
 const snap=model.simulate({...opts(),resume:input,manual,seconds:0});
 // A rejected immediate action has no future effect. Configuration changes
 // (manual=null) always invalidate the forecast, even without a game event.
 if(manual&&!snap.events.length)return false;
 cancelNovaExtension();novaForecast.cancel();novaPending=null;if(manual)started=true;cursor=at;
 // Store only successful explicit path purchases or redefinition, never speculative replay.
 if(manual?.kind==='bhRedefine'&&snap.events.some(e=>e.kind==='bhRedefine'))safeStorage.removeItem('og-bh-research-choices');
 else if(manual?.kind==='bhResearch'&&manual.tier===2&&manual.index>=4&&manual.index<=7&&snap.events.some(e=>e.kind==='bhResearch')){
  const choices=OGSimulationSettings.nova().researchChoices;choices[manual.index<6?0:1]=manual.index;
  safeStorage.setItem('og-bh-research-choices',JSON.stringify(choices));
 }

 result.points.length=novaPrefixEnd(result.points,at);result.points.push({...snap.points.at(-1),time:at});result.events=result.events.filter(e=>e.time<=at+1e-9);for(const e of snap.events)result.events.push({...e,time:at+e.time});result.elapsed=at;result.limit=false;result.halt=null;novaLive=result.points.at(-1);novaDebt=0;lastChartDraw=0;novaAutomationDirty=false;
 // Establish the replacement forecast before rendering. extend() with
 // an explicit target does not truncate again or synchronously rebuild
 // the chart; even a slow or failing paint cannot prevent submission.
 novaTarget=at+windowSeconds();novaWindowEnd=novaTarget;
 extend();
 novaChart.invalidate(at);sync();novaRange();

}
// Persist III configuration independently of I/II. Never persist replay cursor/state.
const snNumberIds=['snMinutes'];
for(const id of snNumberIds){
 const e=$n(id),key='og-'+id,v=safeStorage.getItem(key);if(!e)continue;
 const normalize=x=>{if(x===null||String(x).trim()===''||!Number.isFinite(Number(x)))return null;let n=Math.max(e.min===''?-Infinity:Number(e.min),Math.min(e.max===''?Infinity:Number(e.max),Number(x)));return n};
 const saved=normalize(v);if(saved!==null)e.value=String(saved);
 const persist=commit=>{const n=normalize(e.value);if(n!==null){if(commit)e.value=String(n);safeStorage.setItem(key,n)}else if(commit){e.value=String(normalize(safeStorage.getItem(key))??Number(e.defaultValue));safeStorage.setItem(key,e.value)}};
 e.addEventListener('input',()=>{persist(false)});e.addEventListener('change',()=>persist(true));
}
for(const id of ['snGameNova','snHydrogen']){const e=$n(id),k='og-'+id,v=safeStorage.getItem(k);if(v==='true'||v==='false')e.checked=v==='true';e.addEventListener('change',()=>safeStorage.setItem(k,e.checked))}
for(const id of ['snAuto','snFactoryElements','snChallenges']){const e=$n(id),k='og-'+id,v=safeStorage.getItem(k);if(v==='true'||v==='false')e.setAttribute('aria-pressed',v)}
const speedSelect=$n('snSpeeds'),savedSpeed=safeStorage.getItem('og-snSpeeds');
if([...speedSelect.options].some(o=>o.value===savedSpeed))speedSelect.value=savedSpeed;
speed=Number(speedSelect.value);globalThis.syncStyledSelect?.(speedSelect);
speedSelect.addEventListener('change',()=>safeStorage.setItem('og-snSpeeds',speedSelect.value));
globalThis.ogNovaControls={play,pause:()=>{if(novaPending)novaPending.want=false;pause()},seek:userNovaSeek,branch:manual=>branch(manual),coreTouch,refreshAutomation:refreshNovaAutomation,invalidateAutomation:()=>{if(primordialEnd===null)novaAutomationDirty=true;},reset:()=>{globalThis.ogOrbitalSession=false;globalThis.ogSimulationOwner='supernova';globalThis.ogResetLower?.();run();globalThis.ogUpdateSimulationLocks?.()},suspend:()=>{scheduledRequests.length=0;cancelNovaExtension();novaForecast.cancel();novaPending=null;pause(true)},ensure:()=>{if(!result)run();else{seek(cursor);if(!playing)extend()}},refreshView:()=>{lastChartDraw=0;if(result)seek(cursor)},previewCase:f=>{if(globalThis.ogSimulationMode!=='case'||!f||$n('view-supernova').hidden)return;started=false;frame=f;if(!$n('view-supernova').hidden)paint()},speed:v=>{speed=Number(v);$n('snSpeeds').value=String(v);globalThis.syncStyledSelect?.($n('snSpeeds'));safeStorage.setItem('og-snSpeeds',v)},window:v=>{$n('snMinutes').value=String(v);safeStorage.setItem('og-snMinutes',v);if(result){cancelNovaExtension();extend(true)}},getFrame:()=>frame,getFrames:()=>result?.points||[],getState:()=>({pendingPurchases:scheduledRequests.filter(isPurchase).length,pendingResets:scheduledRequests.filter(OGProgression.isManualReset).length,primordialCompleted:primordialEnd!==null,pending:!!novaPending?.want,cursor,duration:novaEnd(),computedEnd:result?.elapsed||0,speed,flow:OGSimulationSettings.common().timeFlow,minutes:$n('snMinutes').value,playing:novaPending?.want??playing,started})};


function refreshNovaAutomation(){if(primordialEnd!==null)return;if(globalThis.ogOrbitalSession){novaAutomationDirty=true;if(frame&&!$n('view-supernova').hidden)paint();return}novaAutomationDirty=false;if(cursor>0||started)branch();else run()}
$n('snGameStars').addEventListener('change',()=>{globalThis.ogSetGameStars?.($n('snGameStars').checked,false);refreshNovaAutomation()});
$n('snFactoryStars').addEventListener('click',()=>{globalThis.ogSetFactoryStars?.(!globalThis.ogFactoryStarState?.(),false);refreshNovaAutomation()});
for(const id of ['snGameNova','snHydrogen'])$n(id).addEventListener('change',refreshNovaAutomation);
$n('snFromStart').addEventListener('change',()=>{if(!started)run()});
$n('snMinutes').addEventListener('change',()=>{if(cursor===0)run();else if(result){cancelNovaExtension();extend(true)}});
$n('snPlay').addEventListener('click',play);$n('snReset').addEventListener('click',()=>globalThis.ogSimulationOwner==='supernova'?globalThis.ogNovaControls.reset():run());$n('snTimeline').addEventListener('change',()=>{if(result&&cursor>=result.elapsed-.01)extend()});let novaDrag=null;$n('snTimeline').addEventListener('pointerdown',()=>{const e=$n('snTimeline');novaDrag={min:Number(e.min),max:Number(e.max)}});for(const event of ['pointerup','pointercancel','lostpointercapture'])$n('snTimeline').addEventListener(event,()=>{novaDrag=null});$n('snTimeline').addEventListener('input',e=>{const v=Number(e.target.value),target=(novaDrag?novaDrag.min+(v-Number(e.target.min))/Math.max(1,Number(e.target.max)-Number(e.target.min))*(novaDrag.max-novaDrag.min):v)/1000;userNovaSeek(target)});$n('snSpeeds').addEventListener('change',()=>{speed=Number($n('snSpeeds').value)});for(const id of ['snAuto','snFactoryElements','snChallenges'])$n(id).addEventListener('click',()=>{const b=$n(id);b.setAttribute('aria-pressed',String(b.getAttribute('aria-pressed')!=='true'));safeStorage.setItem('og-'+id,b.getAttribute('aria-pressed'));if(cursor>0)branch();else run()});
$n('snManualNova').addEventListener('click',()=>branch({kind:'supernova'}));$n('snSynthesize').addEventListener('click',()=>{if(picked)branch({kind:'element',symbol:picked})});
for(const link of document.querySelectorAll('.sn-milestone-link'))link.addEventListener('click',()=>{const target=document.querySelector('.sn-milestone[data-exp="'+link.dataset.milestoneTarget+'"]');if(target){target.scrollIntoView({behavior:'smooth',block:'center'});target.classList.add('sn-milestone-focus');setTimeout(()=>target.classList.remove('sn-milestone-focus'),1400)}});


const factoryLabel=()=>text('snFactoryElementsLabel',t("SN_INITIAL_AUTO_SYNTHESIS"));
factoryLabel();paintUnusedCore();
document.addEventListener('og:language',()=>{paintUnusedCore();factoryLabel();milestones();drawPeriodic();if(result&&globalThis.ogSimulationMode!=='case'){events();if(!$n('view-supernova').hidden)paint();else if(workspaceVisible()&&frame){paintAutomation();paintOutputs()}plot()}else{detail();plot()}text('snPlay',t(playing?'OR_PAUSE':'OR_PLAY'))});
document.addEventListener('visibilitychange',()=>{last=performance.now();lastPaint=0});
document.addEventListener('og:view',e=>{if(e.detail==='supernova'){if(globalThis.ogSimulationMode==='case'){globalThis.ogOrbitalCaseControls?.refresh();return}if(!result||(!globalThis.ogOrbitalSession&&novaAutomationDirty)||(globalThis.ogOrbitalSession&&(started||result.elapsed===0)))run();else{paint();plot();if(!playing)extend()}}});
new ResizeObserver(()=>{if(result&&workspaceVisible())plot()}).observe($n('snChart'));
})();

;
/* Single I–III simulation workspace; cases are read-only route replays. */
(function(){
 'use strict';
 const $=id=>document.getElementById(id);
 const simulator=document.querySelector('.og-unified-simulator');
 globalThis.ogSimulationPanelVisible=()=>!!simulator.getClientRects().length;
 globalThis.ogSimulationMode='sim';
 globalThis.ogSimulationOwner='supernova';
 globalThis.ogOrbitalSession=false;
 const preset=$('simStartPreset'),saved=safeStorage.getItem('og-sim-start-preset');
 preset.value=[...preset.options].some(o=>o.value===saved)?saved:'primordial';
 if(saved!==preset.value)safeStorage.setItem('og-sim-start-preset',preset.value);
 globalThis.syncStyledSelect?.(preset);
 function automationTab(initial){
  $('simGameAutoPanel').hidden=initial;$('simInitialAutoPanel').hidden=!initial;
  safeStorage.setItem('og-control-auto-tab',initial?'initial':'game');$('simAutoGameTab').setAttribute('aria-selected',String(!initial));$('simAutoInitialTab').setAttribute('aria-selected',String(initial));OGPageRoute.changed('simulation');
 }
 const gameCategories=[['basic','simAutoBasicTab','simAutoBasicPanel'],['void','simAutoVoidTab','simAutoVoidPanel'],['genesis','simAutoGenesisTab','simAutoGenesisPanel']];
 function gameAutomationTab(category){
  if(!gameCategories.some(([k])=>k===category))category='basic';
  for(const [k,tab,panel] of gameCategories){const selected=k===category;$(tab).setAttribute('aria-selected',String(selected));$(tab).tabIndex=selected?0:-1;$(panel).hidden=!selected}
  safeStorage.setItem('og-control-game-auto-tab',category);OGPageRoute.changed('simulation');
 }
 for(const [i,[k,tab]] of gameCategories.entries()){
  $(tab).onclick=()=>gameAutomationTab(k);
  $(tab).addEventListener('keydown',e=>{const n=gameCategories.length,j=e.key==='Home'?0:e.key==='End'?n-1:e.key==='ArrowLeft'?(i+n-1)%n:e.key==='ArrowRight'?(i+1)%n:-1;if(j>=0){e.preventDefault();gameAutomationTab(gameCategories[j][0]);$(gameCategories[j][1]).focus()}});
 }
 gameAutomationTab(safeStorage.getItem('og-control-game-auto-tab'));
 $('simAutoGameTab').onclick=()=>automationTab(false);$('simAutoInitialTab').onclick=()=>automationTab(true);automationTab(safeStorage.getItem('og-control-auto-tab')==='initial');
 function mode(next){
  const isCase=next==='case';safeStorage.setItem('og-control-sim-mode',next);if(globalThis.ogSimulationMode===next){if(isCase)globalThis.ogOrbitalCaseControls.refresh();else globalThis.ogNovaControls.ensure();return}
  globalThis.ogSimulationMode=next;globalThis.OGSimulationSession.select(next);document.querySelector('.og-unified-automation').classList.toggle('og-case-automation',isCase);
  $('simModePanel').hidden=isCase;$('simCasePanel').hidden=!isCase;
  $('orbModeCustom').setAttribute('aria-selected',String(!isCase));$('orbModeRoute').setAttribute('aria-selected',String(isCase));
  if(isCase){globalThis.ogNovaControls.suspend();globalThis.ogOrbitalCaseControls.enter();globalThis.ogOrbitalCaseControls.refresh()}
  else{globalThis.ogOrbitalCaseControls.leave();globalThis.ogNovaControls.reset()}
  globalThis.ogUpdateSimulationLocks?.();OGPageRoute.changed('simulation');
 }
 $('orbModeCustom').onclick=()=>mode('sim');$('orbModeRoute').onclick=()=>mode('case');
 preset.addEventListener('change',()=>{safeStorage.setItem('og-sim-start-preset',preset.value);globalThis.ogNovaControls.reset()});
 document.addEventListener('og:veteran-change',()=>{if(globalThis.ogSimulationMode==='case'){globalThis.ogOrbitalCaseControls.rebuild();return}if(SupernovaModel.isEarlyUniverse({startPreset:preset.value}))globalThis.ogNovaControls.reset()});
 const session=globalThis.OGSimulationSession,nova=globalThis.ogNovaControls,route=globalThis.ogOrbitalCaseControls;
 session.register('sim',{getState:nova.getState,getFrame:nova.getFrame,play:nova.play,pause:nova.pause,reset:nova.reset,seek:nova.seek});
 session.register('case',{getState:route.getState,getFrame:route.getFrame,play:route.play,pause:route.pause,reset:route.reset,seek:route.seek});
 globalThis.OGSimulationNavigation=Object.freeze({
  settings(){globalThis.OGFormulaPrefab?.openSection('simulation')},
  automation(category){globalThis.OGFormulaPrefab?.openSection('automation');automationTab(false);if(category)gameAutomationTab(category)}
 });
 globalThis.ogOpenAutomation=()=>{document.querySelector('[data-view-target="simulation"]').click();document.querySelector('#ogFullControlTabs [data-full-section=automation]')?.click();mode('sim');automationTab(false);requestAnimationFrame(()=>document.querySelector('.og-unified-automation').scrollIntoView({block:'start',behavior:'smooth'}))};
 document.addEventListener('og:view',e=>{if(!['orbital','supernova','simulation','blackhole'].includes(e.detail))return;if(globalThis.ogSimulationMode==='case')globalThis.ogOrbitalCaseControls.refresh();else globalThis.ogNovaControls.ensure()});
 // A restored pocket may be the first consumer on a late-era page.
 document.addEventListener('og:control-mode',e=>{
  if(e.detail!=='automation'&&e.detail!=='simulation')return;
  if(globalThis.ogSimulationMode==='case')globalThis.ogOrbitalCaseControls?.refresh();
  else if(!OGSimulationSession.frame())globalThis.ogNovaControls?.ensure();
  if(e.detail==='automation')globalThis.ogRefreshAutomationPanel?.();
 });
 document.addEventListener('DOMContentLoaded',()=>{if(safeStorage.getItem('og-control-sim-mode')==='case')mode('case')});
 document.addEventListener('og:language',()=>{globalThis.syncStyledSelect?.(preset);globalThis.syncStyledSelect?.($('simCaseSelect'))});
})();

;
/* One section navigation, mounted in the desktop dropdown or the mobile navigation page. */
(function(){
'use strict';
const $=id=>document.getElementById(id),menu=$('ogNavMenu'),nav=menu.querySelector('nav'),host=$('ogMobileNavHost');
const mobile=matchMedia('(max-width:750px)');
const bottom=document.createElement('nav');bottom.className='og-mobile-nav';document.body.append(bottom);
const buttons=[...nav.querySelectorAll('[data-view-target]')];
let last=null,currentTab='home',view='orbital';
const active=()=>buttons.find(b=>b.classList.contains('active'));
function paint(){for(const b of bottom.children){const on=b.dataset.mobileTab===currentTab;b.classList.toggle('active',on);b.setAttribute('aria-current',on?'page':'false')}}
const sync=()=>{const b=active();if(b){$('ogNavLabel').textContent=b.textContent;if(b.dataset.viewTarget!=='simulation')last=b}menu.open=false;paint()};
function home(){globalThis.OGFormulaPrefab.close();(last||buttons.find(b=>b.dataset.viewTarget==='orbital')).click()}
function section(kind){if(view==='navigation')home();globalThis.OGFormulaPrefab.openSection(kind)}
function mobileButtons(){bottom.replaceChildren();bottom.setAttribute('aria-label',t('CONTROL_NAV'));for(const [id,key,action] of [
 ['home','CONTROL_HOME',home],
 ['automation','CONTROL_AUTO',()=>section('automation')],
 ['simulation','CONTROL_SIM',()=>{if(view==='navigation')home();globalThis.OGFormulaPrefab.close();globalThis.OGSimulationSession.openSettings()}],
 ['formula','CONTROL_FORMULAS',()=>{if(view==='navigation')home();globalThis.OGFormulaPrefab.open()}],
 ['navigation','CONTROL_NAV',()=>{globalThis.OGFormulaPrefab.close();setView('navigation');window.scrollTo(0,0)}]
 ]){const b=document.createElement('button');b.type='button';b.dataset.mobileTab=id;b.textContent=t(key);b.onclick=()=>{action();currentTab=id;paint()};bottom.append(b)}paint()}
function mount(){if(mobile.matches){host.append(nav);menu.open=false}else{menu.append(nav);if(view==='navigation')home()}sync()}
document.addEventListener('og:view',e=>{view=e.detail;if(mobile.matches&&view!=='navigation')globalThis.OGFormulaPrefab?.close();currentTab=view==='navigation'?'navigation':view==='simulation'?(safeStorage.getItem('og-full-control-section')||'simulation'):'home';sync()});
document.addEventListener('og:control-mode',e=>{if(mobile.matches){currentTab=e.detail|| (view==='navigation'?'navigation':view==='simulation'?'simulation':'home');paint()}});
document.addEventListener('og:language',()=>{sync();mobileButtons()});
document.addEventListener('DOMContentLoaded',()=>{mount();mobileButtons()});
mobile.addEventListener('change',mount);
document.addEventListener('pointerdown',e=>{if(menu.open&&!menu.contains(e.target)&&!bottom.contains(e.target))menu.open=false});
})();

;
/* IV pure reference catalog: canonical mechanisms and item-specific effects.
   No simulation frames, current balances, ownership or calibrated inputs. */
(function(){
'use strict';
const T=k=>'\\text{'+t('BH_F_'+k)+'}',tx=k=>'\\text{'+t(k)+'}',P=(...v)=>v.join('\\times '),A=(...v)=>v.join('+'),frac=(a,b)=>'\\frac{'+a+'}{'+b+'}',pow=(a,b)=>a+'^{'+b+'}';
const O=()=>OGOrbitalFormulas,scope=(name,tail)=>name+'_{'+tail+'}',R=(i,j,k)=>scope(tx('BH_R'+i+'_'+j),T(k)),rule=(i,k)=>scope(tx('BH_TRIAL_'+i),k?T(k):tx('SN_CHALLENGE_PARAMETER')),reward=i=>scope(tx('BH_TRIAL_'+i),tx('SN_ANOMALY_REWARD'));
const stage=(i,k)=>scope('\\text{'+t('BH_STAGE_NAME')+' e'+OGBlackHole.milestones[i]+'}',T(k));
const effect=(symbol,v,target,op='\\times')=>[symbol+'='+v,target+op+symbol];
const related=(...ids)=>O().related(...ids);
const m=()=>T('M'),mass=()=>T('MASS'),power=()=>T('POWER'),spin=()=>T('SPIN'),total=()=>T('TOTAL'),sb=()=>T('SB'),rad=()=>T('RAD');
const up=(i,k)=>scope(tx(['BH_UI_ACCRETION_DISK','BH_UI_PHOTON_SPHERE','BH_UI_TIDAL_DISRUPTION'][i]),T(k));
const gold=()=>scope(tx('ELEMENT_AU_NAME'),T('DMGAIN')),uranium=()=>scope(tx('ELEMENT_U_NAME'),T('MBONUS'));
const item=(title,lines=[],refs=[],description='',note='')=>({title,description,note,lines,named:true,related:related(refs)});
const block=(title,rows,note='')=>({title,description:'',note,lines:rows.map(r=>r[1]),refs:rows.map(r=>r[0]),named:true});
function references(i){
 const p=power(),q=spin(),n=total(),r=rad(),M=mass();
 const groups=[
 [block(t('BH_F_G1'),[
  ['bh-power',p+'=\\max(1,3+'+A(up(0,'POWER'),T('SPINPOWER'),R(1,7,'POWER'),reward(3),tx('MAIN_BH_OTHER_POWER'))+')'],
  ['bh-active',T('ACTIVE')+'=10+'+A(up(1,'ACTIVE'),R(1,9,'ACTIVE'),tx('LATE_RELIC_32'),tx('LATE_OBJECT_3_4'))],
  ['bh-sleep',T('SLEEP')+'=90\\times '+up(2,'SLEEP')],
  ['bh-mass-growth',frac('d\\log_{10}('+M+')','d'+T('GAME'))+'\\approx '+P(frac('0.00021','\\ln 10'),p,uranium(),R(2,4,'MBONUS'),rule(1,'MBONUS'))],
  ['bh-mass-effect',T('MEF')+'='+pow('('+P(M,O().researchEnergy(1,10))+')',rule(1,'MEF'))]
 ],[t('BH_F_D1'),t('BH_F_D3'),t('BH_F_D13'),t('BH_F_KNOWN_COMPONENTS')].join(' '))],
 [block(t('BH_F_G2'),[
  ['bh-swallowed',n+'=\\sum \\log_{10}('+T('CORES')+')'],
  ['bh-spin-speed',sb()+'='+P(R(2,0,'SB'),stage(5,'SB'),R(2,9,'SB'))],
  ['bh-spin',q+'='+frac(P(sb(),n),'300+'+P(sb(),n))],
  ['bh-spin-power',T('SPINPOWER')+'=4\\times '+q],
  ['bh-extension',T('EXTENSION')+'='+frac(r,'4')],
  ['bh-radiation-gain',T('RADGAIN')+'='+R(2,5,'RADGAIN')],
  ['bh-half-life',T('HALF')+'=120\\times '+R(2,1,'HALF')],
  ['bh-radiation',frac('d'+r,'d'+T('GAME'))+'\\approx '+scope(T('RADGAIN'),tx('BH_UI_DORMANT'))+'-'+frac('\\ln 2',T('HALF'))+'\\times '+r]
 ],[t('BH_F_D5'),t('BH_F_D6'),t('BH_F_D7')].join(' '))],
 [block(t('BH_F_CURRENCIES'),[
  ['bh-horizon',T('HORIZON_CAP')+'=\\begin{cases}1.80\\times10^{308},&'+T('HORIZON_LOCKED')+'\\\\\\infty,&'+T('HORIZON_UNLOCKED')+'\\end{cases}'],
  ['bh-dm-gain',T('DMGAIN')+'='+('\\lfloor '+P('3',pow('('+frac('\\log_{10}E_{max}','\\log_{10}D_{max}')+')','3'),gold(),stage(3,'DMGAIN'),reward(1),R(2,3,'DMGAIN'),R(2,6,'DMGAIN'),R(1,6,'DMGAIN'))+'\\rfloor')],

 ],t('BH_F_D15')),block(t('BH_F_ORIGIN'),[
  ['bh-origin-gain',T('ORIGIN')+'='+P(T('ORIGIN_BASE'),stage(7,'ORIGIN'),reward(4),R(1,11,'ORIGIN'),R(2,7,'ORIGIN'),R(2,11,'ORIGIN'))]
 ],t('BH_F_D4'))]
 ];
 return groups[({1:0,2:1,3:2})[i]??0];
}
const researchRefs=[
 [['energy-research'],['nova-reward','bh-dm-gain'],['nova-reward-factor'],['time-flow'],['orbit-speed'],['bh-dm-gain'],['bh-dm-gain'],['bh-power'],['bh-horizon'],['bh-active'],['energy-mass','bh-mass-effect'],['bh-origin-gain']],
 [['bh-spin-speed','bh-spin'],['bh-half-life','bh-radiation'],['energy-research'],['bh-dm-gain'],['bh-mass-growth'],['energy-research','bh-radiation-gain','bh-radiation'],['bh-dm-gain'],['bh-origin-gain'],['energy-research'],['bh-spin-speed','bh-spin'],['energy-research'],['bh-origin-gain']]
];
function researchBlock(i,j){
 const M=mass(),E=O().energyGroup('RESEARCH'),e=O().researchEnergy(i,j),a=T('SINGULARITY_COUNT'),en=x=>effect(e,x,E);
 const r1=[en(pow('(1+'+T('EARNED')+')','1.5')),[],effect(R(1,2,'NOVAGAIN'),'5',tx('SN_TERM_MULT')),effect(O().flowResearch(),'1.5',tx('SN_TIME_FLOW')),effect(R(1,4,'ORBIT_SPEED'),'1+\\log_{10}(1+'+a+')',tx('OR_FORMULA_TERMS_2')),[],effect(R(1,6,'DMGAIN'),'\\min(3,1+'+frac(a,'10')+')',T('DMGAIN')),effect(R(1,7,'POWER'),'2',power(),'+'),[],effect(R(1,9,'ACTIVE'),'20',T('ACTIVE'),'+'),[R(1,10,'MEF')+'=1.25',T('MEF')+'^{'+R(1,10,'MEF')+'}',tx('MAIN_ENERGY_OUTPUT')+'\\times '+pow(M,'0.25')],effect(R(1,11,'ORIGIN'),'2',T('ORIGIN'))];
 const r2=[effect(R(2,0,'SB'),'2',sb()),effect(R(2,1,'HALF'),'2',T('HALF')),en('10^8'),effect(R(2,3,'DMGAIN'),'2',T('DMGAIN')),effect(R(2,4,'MBONUS'),'1.25',T('MBONUS')),[...en('10^{12}'),...effect(R(2,5,'RADGAIN'),'3',T('RADGAIN'))],effect(R(2,6,'DMGAIN'),'4',T('DMGAIN')),effect(R(2,7,'ORIGIN'),'1.5',T('ORIGIN')),en('10^{20}'),effect(R(2,9,'SB'),'2',sb()),en(pow(M,'0.05')),effect(R(2,11,'ORIGIN'),'2',T('ORIGIN'))];
 const lines=[...(i===1?r1:r2)[j]],cost=OGBlackHoleData.costs[i-1][j],gate=OGBlackHoleData.gates[i-1][j];
 if(cost!=null)lines.push(tx('SN_TERM_COST')+'='+cost+'\\;'+T('DM'));
 if(gate!=null&&gate>0)lines.push(M+'\\ge10^{'+gate+'}');
 return item(t('BH_R'+i+'_'+j),lines,researchRefs[i-1][j],hasTranslation('BH_R'+i+'_E'+j)?t('BH_R'+i+'_E'+j):'',!hasTranslation('BH_R'+i+'_E'+j)?t('BH_UI_UNVERIFIED_EFFECT_NOT_APPLIED_TO_CALCULATIONS'):i===1&&[4,6].includes(j)?t('BH_F_COUNT_SCOPE_NOTE'):i===1&&j===10?t('BH_F_MASS_EXP_NOTE'):'');
}

const stageKeys=['BH_UI_UPGRADE_MILESTONE','BH_UI_RESEARCH_MILESTONE','BH_UI_RADIATION_MILESTONE','BH_UI_DARK_MATTER_2','BH_UI_ENERGY_1E10','BH_UI_SPIN_SPEED_2','BH_UI_ENERGY_1E15','BH_UI_ORIGIN_1_5'];
const stageTitle=i=>t('BH_STAGE_NAME')+' e'+OGBlackHole.milestones[i];
function stageBlock(i){
 const effects=[[],[],[],effect(stage(3,'DMGAIN'),'2',T('DMGAIN')),effect(O().stageEnergy(30),'10^{10}',O().energyGroup('ACCRETION')),effect(stage(5,'SB'),'2',sb()),effect(O().stageEnergy(65),'10^{15}',O().energyGroup('ACCRETION')),effect(stage(7,'ORIGIN'),'1.5',T('ORIGIN'))];
 const refs=[['bh-power','bh-swallowed'],['bh-dm-gain'],['bh-extension'],['bh-dm-gain'],['energy-accretion'],['bh-spin-speed'],['energy-accretion'],['bh-origin-gain']];
 return item(stageTitle(i),effects[i],refs[i],t(stageKeys[i])+' · '+t('BH_STAGE_UNLOCK_NOTE',{VALUE:'e'+OGBlackHole.milestones[i]}));
}
function trialRecommendation(i){
  const trial=OGBlackHoleData.trials[i],target=tx('BH_UI_ENERGY_TARGET'),recommended=tx('BH_TRIAL_RECOMMENDED_ENERGY'),peak=scope(tx('MAIN_MAX_ENERGY'),tx('MAIN_BEFORE_RESET'));
  const conditions=[tx('BH_TRIAL_AVAILABLE_CONDITION'),peak+'\\ge '+recommended];
  if(trial.recommendationMass!=null)conditions.push(tx('BH_UI_PEAK_MASS')+'\\ge10^{'+trial.recommendationMass+'}');
  return {title:t('RESET_RECOMMENDED'),mainSectionLabel:t('RESET_RECOMMENDED'),named:true,mainStrict:true,mainAllLines:true,showDescription:false,
   lines:[recommended+'=10^{\\left\\lceil1.15\\times\\log_{10}('+target+')\\right\\rceil}=10^{'+trial.recommendationEnergy+'}',tx('RESET_RECOMMENDED')+':\\quad '+conditions.join('\\quad\\land\\quad ')]};
 }
 function trialEquations(i){
 const trial=OGBlackHoleData.trials[i],challenge=rule(i),bonus=reward(i);
 const attr=(link,label,key)=>link(tx(label),'combined|'+key),constant=value=>()=>value;
 const energy=link=>attr(link,'MAIN_ENERGY_OUTPUT','term:production'),p=link=>attr(link,'BH_F_POWER','term:power');
 const outside='\\quad('+tx('OF_OUTSIDE_CHALLENGE')+')';
 const rules=[
  [constant(challenge+'=0.1'),link=>attr(link,'SN_TIME_FLOW','clock:flow')+'\\times '+challenge,constant(challenge+'=1'+outside)],
  [constant(rule(1,'MBONUS')+'=0'),link=>attr(link,'BH_F_MBONUS','mass:growth-factor')+'\\times '+rule(1,'MBONUS'),constant(rule(1,'MEF')+'=0.5'),link=>attr(link,'BH_F_MEF','term:mass')+'^{'+rule(1,'MEF')+'}',constant(rule(1,'MBONUS')+'=1'+outside),constant(rule(1,'MEF')+'=1'+outside)],
  [constant(challenge+'=0'),link=>link(tx('ES_RESEARCH')+'_{'+tx('MAIN_ENERGY_OUTPUT')+'}','combined|term:research-energy')+'^{'+challenge+'}',constant(challenge+'=1'+outside)],
  [constant(challenge+'=0.9'),link=>scope(attr(link,'OR_TOTAL_MULTIPLIER','term:total'),'\\text{'+orbitName(0)+'}')+'^{'+challenge+'}',constant(challenge+'=1'+outside)],
  [constant(challenge+'=1'),link=>p(link)+'='+challenge+'\\quad('+tx('GAME_ACTIVE')+')']
 ];
 const rewards=[
  [constant(bonus+'=10^{10}'),link=>energy(link)+'\\times '+bonus],
  [constant(bonus+'=2'),link=>attr(link,'BH_F_DMGAIN','dark:multiplier')+'\\times '+bonus],
  [constant(bonus+'=10^{15}'),link=>energy(link)+'\\times '+bonus],
  [constant(bonus+'=1'),link=>p(link)+'+'+bonus],
  [constant(bonus+'=1.5'),link=>attr(link,'BH_F_ORIGIN','origin:multiplier')+'\\times '+bonus]
 ];
 return [constant(tx('BH_UI_ENERGY_TARGET')+'=10^{'+trial.goal+'}'),...rules[i],...rewards[i]];
}
function trialBlock(i){
 const trial=OGBlackHoleData.trials[i];
 return item(t(trial.name),trialEquations(i).map(build=>build(value=>value)),[],undefined);
}

const itemTitles={phase:'BH_F_G1','phase-flow':'BH_F_ACTIVE_FLOW',power:'BH_F_POWER',mass:'BH_UI_MASS','mass-effect':'BH_UI_MASS_ENERGY_MULTIPLIER',disk:'BH_UI_ACCRETION_DISK',photon:'BH_UI_PHOTON_SPHERE',tidal:'BH_UI_TIDAL_DISRUPTION',singularity:'BH_UI_SINGULARITY',horizon:'BH_UI_EVENT_HORIZON',spin:'BH_F_SPIN',extension:'BH_F_EXTENSION',radiation:'BH_UI_RADIATION',redefine:'BH_UI_REDEFINE'};
function itemBlocks(key){
 if(key.startsWith('stage:'))return [stageBlock(Number(key.split(':')[1]))];
 if(key.startsWith('trial:'))return [trialBlock(Number(key.split(':')[1])),trialRecommendation(Number(key.split(':')[1]))];
 const title=t(itemTitles[key]||'BH_F_G1'),p=power();
 const info={
  phase:[[],['bh-active','bh-sleep','bh-power'],t('BH_F_D1')],
  'phase-flow':[[],['bh-phase-flow','time-flow','bh-power'],t('BH_F_D1')],
  power:[[],['bh-power','time-flow'],t('BH_F_D1')],
  mass:[[],['bh-mass-growth','bh-mass-effect','bh-power'],t('BH_F_D3')],
  'mass-effect':[[],['bh-mass-effect','energy-mass'],t('BH_F_D13')],
  singularity:[[],['bh-dm-gain','bh-horizon'],t('BH_F_D12')],
  horizon:[[],['bh-horizon'],t('BH_F_D14')],
  spin:[[],['bh-swallowed','bh-spin-speed','bh-spin','bh-spin-power','bh-power'],t('BH_F_D5')],
  extension:[[T('RADAFTER')+'=0'],['bh-extension','bh-active'],t('BH_F_D6')],
  radiation:[[],['bh-radiation','bh-radiation-gain','bh-half-life','bh-extension'],t('BH_F_D7')],
  redefine:[[T('REDEFINE')+'=10^3\\;'+T('DM')],[],t('BH_F_D8')]
 };
 const i=['disk','photon','tidal'].indexOf(key);
 if(i>=0){
  const lv=T(['DISK','PHOTON','TIDAL'][i]),symbol=up(i,['POWER','ACTIVE','SLEEP'][i]),v=[lv,'3\\times '+lv,pow('0.85',lv)][i],target=[p,T('ACTIVE'),T('SLEEP')][i];
  if(i===0)return [item(title,[tx('BH_UI_ACCRETION_DISK')+'_{'+tx('BH_F_POWER')+'}='+lv,tx('SN_TERM_COST')+'=2\\times '+pow('4',lv)+'\\;'+T('DM')],[],'',t('BH_F_D2'))];
  return [item(title,[...effect(symbol,v,target,i===2?'\\times':'+'),tx('SN_TERM_COST')+'='+['2','2','3'][i]+'\\times '+pow(i===0?'4':'3',lv)+'\\;'+T('DM')],[[ 'bh-power'],['bh-active','bh-extension'],['bh-sleep']][i],'',t('BH_F_D2'))];
 }
 const x=info[key];return x?[item(title,x[0],x[1],'',x[2])]:references(1);
}
let selected=null,selectedGroup=1,selectedItem=safeStorage.getItem('og-bh-formula-item')||null;
try{const g=Number(safeStorage.getItem('og-bh-formula-group'));if(Number.isInteger(g)&&g>=0&&g<5)selectedGroup=g;const v=JSON.parse(safeStorage.getItem('og-bh-formula-selection')||'null');if(Array.isArray(v)&&[1,2].includes(v[0])&&Number.isInteger(v[1])&&v[1]>=0&&v[1]<12)selected=v}catch{}
globalThis.ogSelectBlackholeFormula=(i,j)=>{selected=[i,j];selectedItem=null;safeStorage.setItem('og-bh-formula-item','');safeStorage.setItem('og-bh-formula-selection',JSON.stringify(selected))};
globalThis.ogSelectBlackholeItem=key=>{selected=null;selectedItem=key;safeStorage.setItem('og-bh-formula-selection','null');safeStorage.setItem('og-bh-formula-item',key)};
globalThis.ogSelectBlackholeGroup=i=>{
 selectedGroup=i;safeStorage.setItem('og-bh-formula-group',String(i));
 if(i===3){globalThis.ogSelectBlackholeFormula(2,0);return}
 if(i===4){globalThis.ogSelectBlackholeItem('trial:0');return}
 selected=null;selectedItem=null;safeStorage.setItem('og-bh-formula-item','');safeStorage.setItem('og-bh-formula-selection','null');
};
globalThis.ogBlackholeSelectedItem=()=>selectedItem;
globalThis.ogCurrentBlackholeFormulaId=()=>selected?'IV|research:'+selected.join(':'):selectedItem?'IV|item:'+selectedItem:selectedGroup===0?null:selectedGroup===2?'combined|void-mechanism':'combined|mass';
const indexItem=(key,category,title)=>({id:'item:'+key,title,category,locate:['bh','item:'+key],get:()=>itemBlocks(key)});
globalThis.ogBlackholeFormulaGroups=()=>[
 {id:'current',title:t('FORMULA_CURRENT'),get:()=>selected?[researchBlock(...selected)]:selectedItem?itemBlocks(selectedItem):selectedGroup===0?[item(t('BH_F_G0'),[],[],t('BH_F_D0'))]:selectedGroup===3?[researchBlock(2,0)]:selectedGroup===4?[trialBlock(0),trialRecommendation(0)]:itemBlocks(selectedGroup===2?'spin':'mass')},
 ...['1','2','currency'].map((id,i)=>({id,title:t(i===2?'BH_F_CURRENCIES':'BH_F_G'+(i+1)),get:()=>references(i+1)})),
 ...['disk','photon','tidal'].map(k=>indexItem(k,'OF_INDEX_BH_UPGRADES',t(itemTitles[k]))),
 ...[1,2].flatMap(i=>Array.from({length:12},(_,j)=>({id:'research:'+i+':'+j,title:t('BH_R'+i+'_'+j),category:i===1?'OF_INDEX_BH_RESEARCH1':'OF_INDEX_BH_RESEARCH2',locate:['bh','node:'+i+':'+j],get:()=>[researchBlock(i,j)]}))),
 ...Array.from({length:8},(_,i)=>indexItem('stage:'+i,'OF_INDEX_BH_STAGES',stageTitle(i))),
 ...OGBlackHoleData.trials.map((trial,i)=>indexItem('trial:'+i,'OF_INDEX_BH_TRIALS',t(trial.name))),
 indexItem('redefine','OF_INDEX_BH_RESEARCH2',t('BH_UI_REDEFINE'))
];
const targets={POWER:'bh-power',ACTIVE:'bh-active',SLEEP:'bh-sleep',MEF:'bh-mass-effect',DMGAIN:'bh-dm-gain',ORIGIN:'bh-origin-gain',TOTAL:'bh-swallowed',SPIN:'bh-spin',SPINPOWER:'bh-spin-power',SB:'bh-spin-speed',RAD:'bh-radiation',EXTENSION:'bh-extension',RADGAIN:'bh-radiation-gain',HALF:'bh-half-life',HORIZON_CAP:'bh-horizon'};
const cardTargets={DISK:'item:disk',PHOTON:'item:photon',TIDAL:'item:tidal',MASS:'item:mass',DM:'item:singularity',CORES:'bhFeedCores',REDEFINE:'item:redefine'};
globalThis.ogBlackholeFormulaLinks=()=>Object.fromEntries([
 ...Object.entries(targets).map(([k,id])=>[t('BH_F_'+k),['ref',id]]),
 ...Object.entries(cardTargets).map(([k,v])=>[t('BH_F_'+k),['bh',v]]),
 ...['disk','photon','tidal'].map(k=>[t(itemTitles[k]),['bh','item:'+k]]),
 ...[1,2].flatMap(i=>Array.from({length:12},(_,j)=>[t('BH_R'+i+'_'+j),['bh','node:'+i+':'+j]])),
 ...OGBlackHoleData.trials.map((trial,i)=>[t(trial.name),['bh','item:trial:'+i]]),
 ...Array.from({length:8},(_,i)=>[stageTitle(i),['bh','item:stage:'+i]])
]);
globalThis.OGBlackholeFormulas=Object.freeze({references,researchBlock,itemBlocks,stageBlock,trialBlock,trialEquations,trialRecommendation});
})();

;
(function(){
globalThis.ogInspectBlackhole=id=>{
 document.querySelector('[data-view-target="blackhole"]')?.click();
 let x;if(id.startsWith('node:')){x=document.querySelector('[data-bh-node="'+id.slice(5)+'"]');if(x){const [i,j]=id.slice(5).split(':').map(Number);globalThis.ogInspectBlackholeResearch?.(i,j,false)}x=document.querySelector('[data-bh-node="'+id.slice(5)+'"]')}else if(id.startsWith('item:')){globalThis.ogInspectBlackholeItem?.(id.slice(5),false);x=document.querySelector('[data-bh-formula-key="'+id.slice(5)+'"]')}else x=document.getElementById(id);
 if(x){if(globalThis.ogFlashFormulaTarget)globalThis.ogFlashFormulaTarget(x);else{x.scrollIntoView({block:'center',behavior:'smooth'});x.animate([{outline:'3px solid #ad8aff'},{outline:'3px solid transparent'}],{duration:1300})}}
};
})();

;
/* IV panel templates; numeric state is supplied by the shared simulation. */
(function(){
'use strict';
const M=OGBlackHole,{names,costs,gates,trials}=OGBlackHoleData;
const effects=(i,j)=>{const key='BH_R'+i+'_E'+j;return hasTranslation(key)?t(key):null};
const esc=v=>String(v).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const n=(x,k=2)=>Number(x).toFixed(k), mass=x=>'e'+n(x), sci=x=>x===-Infinity?'0':x>=4||x<=-3?OGWide.formatLog(x):OGWide.formatSimulationValue(10**x,lang), resource=x=>sci(M.log(x)), cap=M.HORIZON_LOG;
const titles=()=>[t('BH_UI_ACCRETION_MILESTONES'),t('BH_UI_SINGULARITY_BLACK_HOLE'),t('BH_UI_FEEDING_RADIATION'),t('BH_UI_DARK_RESEARCH_II'),t('BH_UI_HORIZON_TRIALS')];
const stages=()=>[t('BH_UI_UPGRADE_MILESTONE'),t('BH_UI_RESEARCH_MILESTONE'),t('BH_UI_RADIATION_MILESTONE'),t('BH_UI_DARK_MATTER_2'),t('BH_UI_ENERGY_1E10'),t('BH_UI_SPIN_SPEED_2'),t('BH_UI_ENERGY_1E15'),t('BH_UI_ORIGIN_1_5')];
function render(s,sel){
function btn(a,label,disabled=false,cls='bh-action'){return '<button type="button" class="'+cls+'" data-bh-action="'+a+'"'+(disabled||!s.canInteract?' disabled':'')+'>'+label+'</button>'}
function head(i,extra=''){return '<div class="bh-heading" data-bh-inspect="'+i+'" role="button" tabindex="0"><div><small>'+String(i+1).padStart(2,'0')+' / IV</small><h2>'+titles()[i]+'</h2></div><div class="bh-inline">'+extra+'</div></div>'}
function bar(v){let x=Math.min(100,Math.max(0,v));return '<div class="bh-progress" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="'+n(x,1)+'"><i style="width:'+x+'%"></i></div>'}
// Each milestone occupies one equal-width card. Account for the grid gaps so
// every integer segment ends at its card's actual right edge.
function accretionBar(units,count,cls){
 const x=Math.max(0,Math.min(count,units)),pct=100*x/count,gap=4*(Math.max(0,x-1)-x*(count-1)/count);
 return '<div class="bh-progress bh-accretion-progress '+cls+'" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="'+n(pct,1)+'"><i style="width:calc('+pct+'% '+(gap<0?'-':'+')+' '+Math.abs(gap)+'px)"></i></div>'
}
function inspect(key){return ' data-bh-formula-key="'+key+'" role="button" tabindex="0"'}
function stats(items){return '<div class="bh-stats">'+items.map(([k,v,key])=>'<div'+(key?inspect(key):'')+'><span class="bh-muted">'+k+'</span><b>'+v+'</b></div>').join('')+'</div>'}
function dial(v,value,label,color='var(--bh)',key='phase'){return '<div class="bh-dial"'+inspect(key)+' style="--progress:'+Math.min(100,Math.max(0,v))+';--bh-dial-color:'+color+'"><div class="bh-dial-center"><strong>'+value+'</strong><span class="bh-muted">'+label+'</span></div></div>'}
function owned(i,j){return (i===1?s.research1:s.research2).includes(j)}
function conflict(j){return j>=4&&j<=7&&owned(2,j%2===0?j+1:j-1)}
function missingPrerequisite(i,j){const p=M.researchPrerequisite(i,j);return p!==null&&!owned(i,p)?p:null}
function status(i,j,d){if(owned(i,j))return t('BH_UI_OWNED');if(missingPrerequisite(i,j)!==null)return '🔒 '+t('BH_UI_REQUIRES_RESEARCH_SHORT');if(i===2&&conflict(j))return t('BH_UI_EXCLUSIVE');let g=gates[i-1][j];if(g!==null&&d.highest<g)return '🔒 e'+g;let c=costs[i-1][j];return c===null?'—':resource(c)}
function node(i,j,d){let st=status(i,j,d);return '<button type="button" data-bh-node="'+i+':'+j+'" class="bh-node '+(owned(i,j)?'owned ':'')+(sel[i-1]===j?'selected ':'')+(st.startsWith('🔒')||i===2&&conflict(j)?'locked ':'')+(M.researchPrerequisite(i,j)!==null?'bh-linked '+(missingPrerequisite(i,j)===null?'bh-link-ready':''):'')+'"><b>'+t(names[i-1][j])+'</b><small>'+st+'</small></button>'}
function detail(i,d){let j=sel[i-1],c=costs[i-1][j],g=gates[i-1][j],o=owned(i,j),prior=M.researchPrerequisite(i,j),missing=missingPrerequisite(i,j);
return '<div class="bh-details"><h4>'+t(names[i-1][j])+'</h4>'+(effects(i,j)?'<p>'+esc(effects(i,j))+'</p>':'')+'<p class="bh-muted">'+t('BH_UI_MASS_GATE')+uiSeparator()+(g===null?'—':'e'+g)+'　'+t('BH_UI_COST')+uiSeparator()+(c===null?'—':resource(c))+'</p>'+(prior!==null?'<p class="bh-muted bh-prerequisite">'+esc(t('BH_UI_REQUIRES_RESEARCH',{NAME:t(names[i-1][prior])}))+(missing===null?' ✓':'')+'</p>':'')+btn('buy:'+i+':'+j,o?t('BH_UI_OWNED'):t('BH_UI_PURCHASE'),!s.born||!M.canResearch(s,i,j))+'</div>'}

const d=M.derive(s),next=M.milestones[d.stage],last=d.stage?M.milestones[d.stage-1]:0,progress=next?100*(d.highest-last)/(next-last):100,spin=100*d.spin,spinNext=M.spinStages[d.spinStage];
const upgrades=[t('BH_UI_ACCRETION_DISK'),t('BH_UI_PHOTON_SPHERE'),t('BH_UI_TIDAL_DISRUPTION')],upgradeEffects=[t('BH_UI_UPGRADE_POWER',{VALUE:n(d.p)}),t('BH_UI_UPGRADE_ACTIVE',{VALUE:n(d.active,1)}),t('BH_UI_UPGRADE_DORMANT',{VALUE:n(d.dormant,1)})];
function progressPanel(){return '<section class="bh-panel" id="bhProgressPanel">'+head(0,'<span class="bh-muted">'+d.stage+' / 8</span>')+
'<div class="bh-inline"><div><span class="bh-muted">'+t('BH_UI_PEAK_MASS')+'</span><div class="bh-value">'+mass(d.highest)+'</div></div><div><span class="bh-muted">'+t('BH_UI_NEXT_MILESTONE')+'</span><div class="bh-value">'+(next?'e'+next:t('BH_UI_ALL_UNLOCKED'))+'</div></div></div>'+
'<div class="bh-track">'+M.milestones.map((m,i)=>'<div'+inspect('stage:'+i)+' class="bh-stage '+(i<d.stage?'done':i===d.stage?'next':'')+'"><strong>e'+m+'</strong>'+stages()[i]+'</div>'+ (i===3?accretionBar(d.stage+(next?progress/100:0),4,'bh-accretion-mobile'):i===7?accretionBar(d.stage+(next?progress/100:0)-4,4,'bh-accretion-mobile'):'')).join('')+'</div>'+accretionBar(d.stage+(next?progress/100:0),8,'bh-accretion-desktop')+'<p class="bh-note">'+t('BH_UI_OVERALL_MASS_PROGRESS_E0_E90_NEXT_SEGMENT')+' '+n(progress,1)+'%'+'</p>'+
'</section>';}
function mainPanel(){return '<section class="bh-panel" id="bhMainPanel">'+head(1)+'<div class="bh-main"><div class="bh-stack"><div class="bh-cell"'+inspect('singularity')+'><h3>'+t('BH_UI_SINGULARITY')+'</h3><span class="bh-muted">'+t('BH_UI_DARK_MATTER')+'</span><div class="bh-value">'+resource(s.dm)+'</div>'+'<div class="bh-singularity-slot">'+(M.log(s.reward)>-Infinity?OGPrestigeAction.markup({classes:'bh-singularity-action',title:'BH_UI_SINGULARITY',resource:'dark',reward:'+'+resource(s.reward),action:'singularity',disabled:!s.canInteract,hasRecommendation:true,recommended:s.recommended,translate:t}):bar(s.energy/cap*100)+'<div class="bh-singularity-pending"><span>'+t('BH_UI_SINGULARITY_PROGRESS')+'</span><strong>'+n(Math.max(0,Math.min(100,s.energy/cap*100)),1)+'%</strong></div>')+'</div><p class="bh-note">'+t('BH_UI_SINGULARITY_FLAVOR')+'</p>'+OGResetTimers.markup(s.singularityGameAge,s.bestSingularityGameTime)+'</div>'+
'<div class="bh-cell"'+inspect('horizon')+'><h3>'+t('BH_UI_EVENT_HORIZON')+'</h3><div class="bh-value">1.80e308</div>'+bar(d.horizon?100:s.energy/cap*100)+'<p class="bh-note">'+(d.horizon?t('BH_UI_HORIZON_BREACHED_NO_ENERGY_CAP'):t('BH_UI_ENERGY_CAP_REMAINS_UNTIL_HORIZON_BREACH'))+'</p></div></div>'+
'<div class="bh-cell"><h3>'+t('BH_UI_BLACK_HOLE')+'</h3>'+dial(M.phaseProgress(s,d),n(s.remaining,1)+'s',s.active?t('BH_UI_ACTIVE'):t('BH_UI_DORMANT'),s.active?'var(--accent)':'var(--gold)')+
'<div class="bh-inline"><div'+inspect('mass')+'><span class="bh-muted">'+t('BH_UI_MASS')+'</span><div class="bh-value">'+mass(s.mass)+'</div></div><div'+inspect('power')+'><span class="bh-muted">'+t('BH_UI_POWER')+'</span><div class="bh-value">×'+n(d.p)+'</div></div></div>'+
stats([[t('BH_UI_MASS_ENERGY_MULTIPLIER'),'×'+sci(d.massEffect),'mass-effect'],[t('BH_UI_ACTIVE_TIME_FLOW'),'×'+n(d.p),'phase-flow']])+
'<div class="bh-upgrades">'+upgrades.map((name,i)=>'<div class="bh-upgrade"><div'+inspect(['disk','photon','tidal'][i])+'><b>'+name+uiSeparator()+'Lv '+s.levels[i]+'</b><span class="bh-muted">'+upgradeEffects[i]+'</span></div>'+btn('upgrade:'+i,i>0&&s.levels[i]>=10?t('BH_UI_MAX'):t('BH_UI_UPGRADE')+' '+sci(d.costs[i]),!s.born||i>0&&s.levels[i]>=10||M.log(s.dm)<d.costs[i]-1e-12,'')+'</div>').join('')+'</div></div>'+
'<div class="bh-cell"><h3>'+t('BH_UI_DARK_RESEARCH_I')+uiSeparator()+s.research1.length+'/12</h3><div class="bh-research-grid bh-research-chain">'+names[0].map((_,j)=>node(1,j,d)).join('')+'</div>'+detail(1,d)+'</div></div></section>';}
function feedingPanel(){return '<section class="bh-panel" id="bhFeedingPanel">'+head(2)+'<div class="bh-feeding"><div class="bh-cell"><h3>'+t('BH_UI_BLACK_HOLE_FEEDING')+'</h3><div class="bh-feed-inner"><div>'+dial(spin,n(spin,1)+'%',t('BH_UI_SPIN'),'var(--bh)','spin')+'<div class="bh-dots">'+M.spinStages.map((_,i)=>'<i class="'+(i<d.spinStage?'done':'')+'"></i>').join('')+'</div><div class="bh-muted" style="text-align:center">'+d.spinStage+'/5'+uiSeparator()+(spinNext?t('BH_UI_NEXT')+' '+spinNext+'%':t('BH_UI_MAXIMUM'))+'</div></div><div>'+stats([[t('BH_UI_POWER_BONUS'),'+'+n(4*d.spin),'spin'],[t('BH_UI_TOTAL_ORDERS'),n(s.swallowed,2),'spin'],[t('BH_UI_FEEDS'),s.feeds,'spin']])+'<span id="bhFeedCores"'+inspect('spin')+'>'+resource(s.cores)+'</span>'+btn('feed',t('BH_UI_FEED'),!s.born||M.log(s.cores)<0)+'<p class="bh-note">'+t('BH_UI_FEED_GAME_TEXT')+'</p></div></div></div>'+
'<div class="bh-cell"><h3>'+t('BH_UI_RADIATION_BURST')+'</h3><div class="bh-inline"><div'+inspect('radiation')+'><span class="bh-muted">'+t('BH_UI_RADIATION')+'</span><div class="bh-value">'+n(s.radiation,1)+'</div></div><div class="bh-muted">'+(s.active?t('BH_UI_ACTIVE'):t('BH_UI_DORMANT'))+uiSeparator()+n(s.remaining,1)+' s</div></div>'+bar(s.radiation/(d.halfLife/Math.LN2)*100)+stats([[t('BH_UI_ACTIVE_EXTENSION'),'+'+n(s.radiation/4,1)+' s','extension'],[t('BH_UI_HALF_LIFE'),n(d.halfLife,0)+' s','radiation']])+btn('burst',t('BH_UI_TRIGGER_BURST'),!s.born||s.radiation<1)+'<p class="bh-note">'+t('BH_UI_RADIATION_GAME_TEXT')+'</p></div></div></section>';}
function researchPanel(){return '<section class="bh-panel" id="bhResearch2Panel">'+head(3,'<span class="bh-muted">'+s.research2.length+'/12</span>')+'<div class="bh-r2"><div><div class="bh-tier">'+t('BH_UI_TIER_3')+'</div><div class="bh-research-grid">'+[0,1,2,3].map(j=>node(2,j,d)).join('')+'</div><div class="bh-tier">'+t('BH_UI_TIER_4_TWO_EXCLUSIVE_PAIRS')+'</div><div class="bh-pairs"><div class="bh-pair">'+[4,5].map(j=>node(2,j,d)).join('')+'</div><div class="bh-pair">'+[6,7].map(j=>node(2,j,d)).join('')+'</div></div><div class="bh-tier">'+t('BH_UI_TIER_5')+'</div><div class="bh-research-grid">'+[8,9,10,11].map(j=>node(2,j,d)).join('')+'</div></div><div>'+detail(2,d)+'<div class="bh-details"'+inspect('redefine')+'><h4>'+t('BH_UI_REDEFINE')+'</h4><p class="bh-muted">'+t('BH_UI_REDEFINE_GAME_TEXT')+'</p>'+btn('redefine',t('BH_UI_REDEFINE'),d.stage<2||M.log(s.dm)<3||!s.research2.some(j=>j>=4&&j<=7))+'</div></div></div></section>';}
function trialsPanel(){return '<section class="bh-panel" id="bhTrialsPanel">'+head(4,'<span class="bh-muted">'+s.trials.length+'/5</span>')+'<p class="bh-note">'+t('BH_UI_TRIAL_GAME_TEXT')+'</p><div class="bh-trials">'+trials.map((trial,i)=>{
let done=s.trials.includes(i),current=s.trial===i,locked=!s.born||i>=2&&!d.horizon||i===2&&!s.trials.includes(0)||i===3&&!s.trials.includes(1)||i===4&&!(s.trials.includes(2)&&s.trials.includes(3));
const recommended=s.canInteract&&M.trialRecommended(s,i,s.challenge??null,s.energyPeak??s.energy);
 return '<article'+inspect('trial:'+i)+' class="bh-trial '+(done?'done':current?'current':'')+'"><h3>'+t(trial.name)+'</h3><span class="bh-muted">'+(done?'✓ '+t('BH_UI_COMPLETED'):current?t('BH_UI_IN_PROGRESS'):locked?t('BH_UI_REQUIRES_HORIZON_BREACH'):t('BH_UI_AVAILABLE'))+'</span><span class="bh-trial-recommendation"'+(recommended?'':' hidden')+'>'+t('RESET_RECOMMENDED')+'</span><dl><dt>'+t('BH_UI_RULE')+'</dt><dd>'+t(trial.rule)+'</dd><dt>'+t('BH_UI_REWARD')+'</dt><dd class="reward">'+t(trial.reward)+'</dd><dt>'+t('BH_UI_ENERGY_TARGET')+'</dt><dd>1e'+trial.goal+'</dd><dt>'+t('RESET_RECOMMENDED')+'</dt><dd class="bh-trial-threshold"'+(recommended?' data-ready="true"':'')+'><span>'+t('BH_TRIAL_RECOMMENDED_ENERGY')+' 1e'+trial.recommendationEnergy+'</span>'+(trial.recommendationMass==null?'':'<span>'+t('BH_UI_PEAK_MASS')+' e'+trial.recommendationMass+'</span>')+'</dd></dl>'+(current?bar(s.energy/trial.goal*100)+btn('finish:'+i,t('BH_UI_COMPLETE'),(s.trialPeak??s.energy)<trial.goal)+btn('exit',t('BH_UI_EXIT'),false,''):done?'':btn('trial:'+i,t('BH_UI_START_TRIAL'),!M.trialAvailable(s,i,s.challenge??null)))+'</article>'}).join('')+'</div></section>';}
return [progressPanel(),mainPanel(),feedingPanel(),researchPanel(),trialsPanel()].join('');
}
globalThis.OGBlackholePanels=Object.freeze({render});
})();

;
(function(){
'use strict';
const M=globalThis.OGBlackHole,root=document.getElementById('bhRoot');
document.getElementById('bhAutomationOpen')?.addEventListener('click',()=>globalThis.OGSimulationSession?.openAutomation('void'));
const sci=x=>x===-Infinity?'0':x>=4||x<=-3?OGWide.formatLog(x):OGWide.formatSimulationValue(10**x,lang),resource=x=>sci(M.log(x));
let s=M.defaults(),sel=[0,0],selectedElement=null;
function setText(id,v){const e=document.getElementById(id);if(e&&e.textContent!==v)e.textContent=v}
function syncState(){const frame=globalThis.OGSimulationSession?.frame();const state=globalThis.OGSimulationSession?.state()||{};s={...M.defaults(),...(frame?.blackhole||{})};s.challenge=frame?.challenge??null;s.trialPeak=frame?.peak==null?s.energy:OGWide.log(OGWide.max(1,frame.peak));s.canInteract=!!state.started&&globalThis.ogSimulationMode!=='case';if(frame?.energy!=null)s.energy=OGWide.log(OGWide.max(1,frame.energy));if(frame?.cores!=null&&!frame.blackhole)s.cores=M.storeLog(OGWide.log(frame.cores));const time=Math.max(0,Math.round((state.cursor||0)*1000));setText('bhEnergy',frame?.energy==null?'—':OGWide.cmp(frame.energy,0)===0?'0':sci(s.energy));setText('bhDark',resource(s.dm));setText('bhDarkTotal',resource(s.earned));setText('bhSingularities',Number(frame?.totalSingularities??s.singularities??0).toLocaleString(lang));setText('bhTime',String(Math.floor(time/60000)).padStart(2,'0')+':'+String(Math.floor(time/1000)%60).padStart(2,'0')+'.'+String(time%1000).padStart(3,'0'));}
function markSelection(){const key=globalThis.ogBlackholeSelectedItem?.();for(const e of root.querySelectorAll('[data-bh-formula-key]')){const on=e.dataset.bhFormulaKey===key&&(selectedElement?.isConnected&&selectedElement.dataset.bhFormulaKey===key?e===selectedElement:e===root.querySelector('[data-bh-formula-key="'+key+'"]'));e.classList.toggle('bh-inspected',on);if(e.getAttribute('aria-pressed')!==String(on))e.setAttribute('aria-pressed',String(on))}}
function key(e){if(e.nodeType!==1)return '';return e.id||e.dataset.bhNode&&'node:'+e.dataset.bhNode||e.dataset.bhAction&&'action:'+e.dataset.bhAction||e.dataset.bhFormulaKey&&'item:'+e.dataset.bhFormulaKey||''}
function compatible(a,b){return a.nodeType===b.nodeType&&(a.nodeType!==1||(a.tagName===b.tagName&&key(a)===key(b)))}
function patch(a,b){
 if(a.nodeType===3||a.nodeType===8){if(a.data!==b.data)a.data=b.data;return}
 if(a.nodeType!==1)return;
 // Selection/focus decoration is controller-owned.
 for(const attr of [...a.attributes])if(!b.hasAttribute(attr.name)&&!['aria-pressed'].includes(attr.name))a.removeAttribute(attr.name);
 for(const attr of b.attributes){let v=attr.value;if(attr.name==='class')for(const cls of ['bh-inspected','og-formula-flash'])if(a.classList.contains(cls))v+=' '+cls;if(a.getAttribute(attr.name)!==v)a.setAttribute(attr.name,v)}
 patchChildren(a,b);
}
function patchChildren(parent,desired){
 let cur=parent.firstChild;
 for(const target of [...desired.childNodes]){
  if(cur&&compatible(cur,target)){patch(cur,target);cur=cur.nextSibling;continue}
  // Reuse keyed nodes if a conditional control was inserted or removed.
  const k=key(target);let match=k?[...parent.childNodes].find(e=>e!==cur&&compatible(e,target)):null;
  if(match){parent.insertBefore(match,cur);patch(match,target);cur=match.nextSibling}
  else if(cur&&!key(cur)&&!k&&cur.nodeType===target.nodeType){const next=cur.nextSibling;parent.replaceChild(target.cloneNode(true),cur);cur=next}
  else parent.insertBefore(target.cloneNode(true),cur);
 }
 while(cur){const next=cur.nextSibling;cur.remove();cur=next}
}
let lastMarkup='';
function render(){syncState();const markup=OGBlackholePanels.render(s,sel);if(markup===lastMarkup){markSelection();return}lastMarkup=markup;const template=document.createElement('template');template.innerHTML=markup;patchChildren(root,template.content);markSelection()}

function inspect(key,open=false,element=null){selectedElement=element;globalThis.ogSelectBlackholeItem?.(key);markSelection();globalThis.OGFormulaPrefab?.selectCurrent('IV')}
globalThis.ogInspectBlackholeItem=inspect;
globalThis.ogInspectBlackholeResearch=(i,j,open=false)=>{sel[i-1]=j;globalThis.ogSelectBlackholeFormula?.(i,j);render();globalThis.OGFormulaPrefab?.selectCurrent('IV')};
root.addEventListener('click',e=>{
 const r=e.target.closest('[data-bh-node]');if(r){const [i,j]=r.dataset.bhNode.split(':').map(Number);globalThis.ogInspectBlackholeResearch(i,j);return}
 const action=e.target.closest('[data-bh-action]');if(action){if(action.disabled)return;const [kind,a,b]=action.dataset.bhAction.split(':');const commands={singularity:{kind:'singularity'},upgrade:{kind:'bhUpgrade',index:+a},buy:{kind:'bhResearch',tier:+a,index:+b},feed:{kind:'bhFeed'},burst:{kind:'bhBurst'},trial:{kind:'bhTrial',index:+a},finish:{kind:'bhTrialFinish'},exit:{kind:'bhTrialExit'},redefine:{kind:'bhRedefine'}};if(commands[kind]){globalThis.ogNovaControls?.branch(commands[kind]);render()}return}
 if(e.target.closest('button'))return;
 const item=e.target.closest('[data-bh-formula-key]');if(item){inspect(item.dataset.bhFormulaKey,false,item);return}
 const group=e.target.closest('[data-bh-inspect]')||e.target.closest('.bh-panel');if(group){const i=group.dataset.bhInspect==null?['bhProgressPanel','bhMainPanel','bhFeedingPanel','bhResearch2Panel','bhTrialsPanel'].indexOf(group.id):Number(group.dataset.bhInspect);if(i>=0){globalThis.ogSelectBlackholeGroup?.(i);markSelection();globalThis.OGFormulaPrefab?.selectCurrent('IV')}}
});
// Double-click a research node to purchase, using the same validated command
// as its detail button. A single click remains inspection-only.
root.addEventListener('dblclick',e=>{
 const r=e.target.closest('[data-bh-node]');if(!r)return;
 const [tier,index]=r.dataset.bhNode.split(':').map(Number);syncState();
 if(s.canInteract&&s.born&&M.canResearch(s,tier,index)){globalThis.ogNovaControls?.branch({kind:'bhResearch',tier,index});render()}
});
root.addEventListener('keydown',e=>{if(e.target.matches('[data-bh-inspect],[data-bh-formula-key]')&&['Enter',' '].includes(e.key)){e.preventDefault();e.target.click()}});
document.addEventListener('og:view',e=>{if(e.detail==='blackhole')render()});
let previousFrame=null;document.addEventListener('og:simulation-frame',()=>{if(!document.getElementById('view-blackhole').hidden){const next=globalThis.OGSimulationSession?.frame();if(next!==previousFrame){previousFrame=next;render()}else syncState()}});
document.addEventListener('og:language',()=>{render()});
globalThis.ogBlackHoleState=()=>{syncState();return JSON.parse(JSON.stringify(s))};
render();
})();

;
/* Source: 16-02-04.mp4 0–50s; rarity = displayed dot color, not probability. */
globalThis.OGLateEraData=Object.freeze({"heavyDepths":{"Nh":8,"Fl":11,"Mc":14,"Lv":17,"Ts":20,"Og":24},"catalogActiveSeconds":3,"catalogRarity":[[0,0,1,2,3,2,1,1],[0,0,2,0,0,1,2,1],[2,2,0,0,2,1,1,2],[2,1,2,2,2,0,1,3],[2,3,0,3,3,2,3,3]],"probeEffects":["orbit","obs","orbit","relic","orbit","nova","dark","orbit","obs","orbit","relic","orbit","dark","orbit","rare","orbit","relic","orbit","obs","orbit"],"comboPairs":[[0,2],[2,6],[6,7],[7,0],[3,5],[1,5],[4,1],[3,4]],"catalogVolumes":5,"catalogColumns":5,"catalogRows":8,"relics":[["energy","pow10",3,"1e36"],["click","pow10",1,"1e12"],["overdrive","addPercent",20,"+240%"],["energy","pow10",8,"1e96"],["autoClick","add",2,"+24"],["allOrbit","pow10",2,"1e24"],["orbitSpeed","pow",1.25,"14.55"],["innerSpeed","pow",1.3,"23.30"],["syzygyCharge","reduction",0.9,"−71.8%"],["outerSpeed","pow",1.5,"129.75"],["syzygyDuration","seconds",5,"+60s"],["orbitSpeed","pow",2,"4.10e3"],["orbit","pow10",2,"1e24"],["syzygy","pow",2,"4.10e3"],["orbit","pow10",1,"1e12"],["orbit","pow10",3,"1e36"],["allOrbit","pow10",1,"1e12"],["allOrbit","pow10",5,"1e60"],["dust","pow10",1,"1e12"],["initialDust","initial10",3,"1e36"],["passiveDust","addPercent",2,"+24%"],["dust","pow10",3,"1e36"],["allOrbit","pow",3,"5.31e5"],["dust","pow10",10,"1e120"],["nova","pow10",1,"1e12"],["nova","pow",3,"5.31e5"],["flow","pow",1.05,"1.80"],["nova","pow10",3,"1e36"],["energy","pow10",15,"1e180"],["nova","pow10",8,"1e96"],["dark","pow",1.3,"23.30"],["power","add",0.3,"+3.6"],["active","seconds",1,"+12s"],["mass","pow",1.1,"3.14"],["dark","pow",2,"4.10e3"],["power","add",1,"+12"],["origin","pow",1.1,"3.14"],["luck","add",0.3,"+3.6"],["initialEnergy","initial10",10,"1e120"],["requirement","pow",0.98,"0.78"],["origin","pow",1.1,"3.14"],["origin","pow",1.2,"8.92"],["observation","pow",1.05,"1.80"],["dust","pow10",2,"1e24"],["rareObservation","pow",1.05,"1.80"],["observation","pow",1.08,"2.52"],["energy","pow10",10,"1e120"],["rareObservation","pow",1.15,"5.35"]],"catalogVolumesRarity":{"0":[[0,0,1,2,3,2,1,1],[0,0,2,0,0,1,2,1],[2,2,0,0,2,1,1,2],[2,1,2,2,2,0,1,3],[2,3,0,3,3,2,3,3]],"1":[[0,0,0,1,1,2,2,3],[0,0,1,1,2,2,2,3],[0,0,1,1,2,2,2,3],[0,0,1,1,1,2,2,3],[0,1,1,2,2,2,2,3]],"2":[[0,0,1,1,2,2,2,3],[0,0,0,1,1,1,2,2],[0,1,1,2,2,2,3,3],[0,1,1,2,2,2,2,3],[0,0,1,1,2,2,2,3]],"3":[[0,0,1,1,2,2,2,3],[0,0,1,1,2,2,2,3],[0,0,1,1,2,2,2,3],[0,0,1,1,2,2,2,3],[0,0,1,1,2,2,2,3]],"4":[[0,0,0,1,2,2,2,3],[0,0,1,1,2,2,2,3],[0,1,1,2,2,2,2,3],[0,1,2,2,2,2,3,3],[2,2,2,2,3,3,3,3]]},"relicRarity":[0,0,0,1,1,3,0,0,0,1,1,3,0,0,0,1,1,3,0,0,0,1,1,3,0,0,0,1,1,3,0,0,0,1,1,3,0,0,0,1,1,3,0,0,0,1,1,3],"relicSetRewards":[[["click","×1.00e3",100],["energy","×1.00e30",1e+20],["overdrive","+300%",null]],[["orbitSpeed","×1.84",1.5],["orbitSpeed","×2.83",2],["allOrbitSpeed","×5.20",3]],[["allOrbit","×3.16e4",1000],["allOrbit","×1.00e9",1000000.0],["allOrbit","×1.00e15",10000000000.0]],[["dust","×3.16e4",1000],["passiveDust","+30%",null],["dust","×1.00e15",10000000000.0]],[["nova","×1.00e3",100],["nova","×1.00e6",10000.0],["nova","×1.00e15",10000000000.0]],[["dark","×2.83",2],["power","+3",null],["dark","×31.62",10]],[["origin","×1.40",1.25],["luck","+1",null],["origin","×2.83",2]],[["observation","×1.31",1.2],["rareObservation","×1.48",1.3],["observation","×1.84",1.5]]],"relicOrbitScopes":{"12":[2],"14":[1,3],"15":[5,6,7]}});

;
(function(){
'use strict';
const data=()=>OGLateEraData.relics;
const level=v=>Math.max(1,Math.min(20,Math.round(Number(v)||1)));
function value(item,l){
 const [,kind,n]=item;const lv=level(l);
 switch(kind){
 case 'pow10':case 'initial10':return {kind,exponent:n*lv};
 case 'pow':return {kind,amount:n**lv};
 case 'reduction':return {kind,amount:100*(1-n**lv)};
 default:return {kind,amount:n*lv};
 }
}
function display(item,l,places=null){const v=value(item,l),x=v.amount;
 const decimal=n=>Number(places===null?n.toPrecision(12):n.toFixed(places)).toString();
 switch(v.kind){
 case 'pow10':return '×1e'+v.exponent;
 case 'initial10':return '1e'+v.exponent;
 case 'pow':return '×'+(x>=1e5?x.toExponential(places===null?8:places).replace(/\.?0+e/,'e').replace('e+','e'):decimal(x));
 case 'reduction':return '−'+decimal(x)+'%';
 case 'addPercent':return '+'+decimal(x)+'%';
 case 'seconds':return '+'+decimal(x)+'s';
 default:return '+'+decimal(x);
 }
}
function formula(item,L='L'){const [,kind,n]=item;const product=L==='L'?n+L:n+'\\times '+L;
 switch(kind){
 case 'pow10':case 'initial10':return '10^{'+product+'}';
 case 'pow':return n+'^{'+L+'}';
 case 'reduction':return '-(1-'+n+'^{'+L+'})\\times100\\%';
 case 'addPercent':return '+'+product+'\\%';
 case 'seconds':return '+'+product+'\\,\\mathrm{s}';
 default:return '+'+product;
 }
}
const sets=()=>OGLateEraData.relicSetRewards;
const setValue=(set,index,resonance=true)=>{const [effect,observed,base]=sets()[set][index];return {effect,observed,base,amount:base==null?null:base**(resonance?1.5:1)}};
// Full-profile helpers are pure. Use the caller's level unchanged: analytical
// experiments may use non-UI levels. Log-domain consumers avoid overflow.
const orbitScope=i=>OGLateEraData.relicOrbitScopes[i]??null;
const orbitLogMultiplier=(i,L)=>Object.entries(OGLateEraData.relicOrbitScopes).reduce((a,[k,ids])=>a+(ids.includes(i)?data()[k][2]*L:0),0);
const multiplierItems=k=>data().filter(x=>x[0]===k);
const multiplier=(k,L)=>multiplierItems(k).reduce((a,[_,kind,n])=>a*(kind==='pow10'?10**(n*L):kind==='pow'?n**L:1),1);
const logMultiplier=(k,L)=>multiplierItems(k).reduce((a,[_,kind,n])=>a+(kind==='pow10'?n*L:kind==='pow'?L*Math.log10(n):0),0);
const setItems=(...ks)=>sets().flat().filter(([k,_,base])=>base&&ks.includes(k));
const setMultiplier=(...ks)=>setItems(...ks).reduce((a,[_,__,base])=>a*base**1.5,1);
const setLogMultiplier=(...ks)=>setItems(...ks).reduce((a,[_,__,base])=>a+1.5*Math.log10(base),0);
globalThis.OGRelicEffects=Object.freeze({data,level,value,display,formula,sets,setValue,orbitScope,orbitLogMultiplier,multiplier,logMultiplier,setMultiplier,setLogMultiplier});
})();

;
/* Next-universe draft selection. Acquisition and active universe state are separate. */
globalThis.OGInstallMultiverseSelection=function(){
'use strict';
if(!globalThis.OGWide&&typeof require==='function')require('./wide.js');
const W=OGWide;
const slots=4,maxLevel=4,constantLevel=3;
const empty=()=>Array(8).fill(0);
function valid(a){return Array.isArray(a)&&a.length===8&&a.every(x=>Number.isInteger(x)&&x>=0&&x<=maxLevel)&&a.filter(x=>x>0).length<=slots}
function normalize(a){return valid(a)?a.slice():empty()}
function used(a){return a.filter(x=>x>0).length}
function canAdjust(a,i,delta){if(!valid(a)||!Number.isInteger(i)||i<0||i>=8||![-1,1].includes(delta))return false;const next=a[i]+delta;return next>=0&&next<=maxLevel&&!(a[i]===0&&delta===1&&used(a)>=slots)}
function adjust(a,i,delta){const b=normalize(a);if(canAdjust(b,i,delta))b[i]+=delta;return b}
function rewards(a,pairs=OGLateEraData.comboPairs){const b=normalize(a);return {constants:b.flatMap((v,i)=>v>=constantLevel?[i]:[]),combinations:pairs.flatMap((p,i)=>p.every(j=>b[j]>=constantLevel)?[i]:[])}}
// Actual gameplay factors, independent of the old estimated elapsed-time model.
const unlockGenesisCount=50;
function effects(a){const l=normalize(a);return {
 priceGrowthMultiplier:1+.05*l[0],energyExponent:.97**l[1],timeMultiplier:.85**l[2],
 initialMassLogMultiplier:1-.05*l[3],massEffectExponent:.95**l[4],
 powerReduction:2*l[5],massGrowthMultiplier:.85**l[6],genesisRequirementMultiplier:1+.05*l[7]
}}
// The main formula tree and independent analytic view share these rule expressions.
function effectTex(i,L){return ['1+0.05\\times '+L,'0.97^{'+L+'}','0.85^{'+L+'}','1-0.05\\times '+L,'0.95^{'+L+'}','-2\\times '+L,'0.85^{'+L+'}','1+0.05\\times '+L][i]}
// Original OGEngine DistLoopMul level table; estimate only, never simulation time.
const loopMul=[[1,1.12,1.18,1.24,1.31],[1,1.09,1.14,1.16,1.22],[1,1.24,1.37,1.56,1.88],[1,1.12,1.31,1.4,1.52],[1,1.05,1.09,1.16,1.18],[1,1.05,1.14,1.16,1.27],[1,1.2,1.37,1.58,1.84],[1,1.09,1.14,1.17,1.19]];
function gameLoopMultiplier(a){return normalize(a).reduce((m,lv,i)=>m*loopMul[i][lv],1)}
function levelSum(a){return normalize(a).reduce((sum,v)=>sum+v,0)}
// Full observed reward configuration: +94.5% Origin, +31.5% shards per level.
// Base shard +10% from in-game instructions; base Origin +30% is a candidate.
const rewardSources=Object.freeze({treeI:1.25,treeII:1.5,probeFive:1.12,law:1.5});
function rewardScale(enabled={}){return Object.entries(rewardSources).reduce((v,[k,m])=>v*(enabled[k]===false?1:m),1)}
const observedRewardScale=rewardScale();
function rewardMultipliers(a,scale=observedRewardScale){const n=levelSum(a);return {levels:n,origin:1+.3*scale*n,shards:1+.1*scale*n}}
function removalPreview(a,i,scale=observedRewardScale){
 const current=normalize(a),removed=current.slice();if(!Number.isInteger(i)||i<0||i>=8||!current[i])return null;
 removed[i]=0;return {levels:removed,before:rewardMultipliers(current,scale),after:rewardMultipliers(removed,scale)};
}
function shardAccrual(eligibleElapsedSeconds){return typeof eligibleElapsedSeconds==='number'?Math.max(0,eligibleElapsedSeconds)*15/3600:W.mul(W.max(0,eligibleElapsedSeconds),15/3600)}
function shardReward(eligibleElapsedSeconds,a,scale=observedRewardScale,rare=false){return W.mul(shardAccrual(eligibleElapsedSeconds),rewardMultipliers(a,scale).shards,rare?1.5:1)}
// Fractions are carried across completed universes; only the integer part
// is credited to the spendable balance. The epsilon handles tick-sum error.
function settleShards(carry,eligibleElapsedSeconds,a,scale=observedRewardScale,rare=false){
 const pending=W.add(W.max(0,carry||0),shardReward(eligibleElapsedSeconds,a,scale,rare));
 const gain=W.floor(W.add(pending,1e-9));
 return {pending,gain,carry:W.max(0,W.sub(pending,gain))};
}
// Candidate B: bank unweighted time and price it using the universe
// completed at settlement. Reset the time bank only on a positive payout.
function settleShardTime(bank,eligibleElapsedSeconds,a,scale=observedRewardScale){
 const pending=W.add(W.max(0,bank||0),W.max(0,eligibleElapsedSeconds));
 const gain=W.floor(W.add(shardReward(pending,a,scale),1e-10));
 return {pending,gain,carry:W.cmp(gain,0)>0?0:pending};
}
function unlocked(genesisCount){return W.cmp(genesisCount,unlockGenesisCount)>=0}
function nextUniverse(a,genesisCount){return unlocked(genesisCount)?normalize(a):empty()}
globalThis.OGMultiverseSelection=Object.freeze({slots,maxLevel,constantLevel,empty,valid,normalize,used,canAdjust,adjust,rewards,effects,effectTex,gameLoopMultiplier,levelSum,rewardSources,rewardScale,observedRewardScale,rewardMultipliers,removalPreview,shardAccrual,shardReward,settleShards,settleShardTime,unlockGenesisCount,unlocked,nextUniverse});
};
globalThis.OGInstallMultiverseSelection();

;
/* Genesis bonuses use cumulative credited Origin, independent of the spendable balance. */
globalThis.OGInstallGenesisBonuses=function(){
'use strict';
if(!globalThis.OGWide&&typeof require==='function')require('./wide.js');
if(!globalThis.OGOrbitProduction&&typeof require==='function')require('./orbit-production.js');
const W=OGWide,OP=OGOrbitProduction;
const timeCapBase=1001;
function production(base){return W.pow(base,2)}
function timeFlow(base){return Math.sqrt(W.cmp(base,timeCapBase)>=0?timeCapBase:Number(base))}
function nextBase(base,reward){return W.add(base,reward)}
function nextProduction(base,reward){return production(nextBase(base,reward))}
// The base API remains available for historical preview callers.
function productionFromOrigin(totalOrigin){return OP.origin(totalOrigin)}
function timeFlowFromOrigin(totalOrigin){return timeFlow(W.add(1,totalOrigin))}
function creditOrigin(totalOrigin,reward){return W.add(totalOrigin,reward)}
function retainOrigin(totalOrigin,firstLaw=false){return firstLaw?W.mul(.1,totalOrigin):0}

// Shared root formula: the permanent sources, cumulative Origin and
// repeatable all-orbit upgrade are independent multiplicative factors.
function allOrbitProduction(permanentLog,totalOrigin,repeatLevel){return OP.late({permanentLog,totalOrigin,repeatLevel})}
function originRepeatProduction(level){return OP.repeat(level)}
function originReward({base,rung,blackHoleMultiplier=1,repeatMultiplier=1,distortionMultiplier=1}){
 const depth=typeof rung==='number'?1+.4*rung:W.add(1,W.mul(.4,rung));
 return W.floor(W.mul(base,depth,blackHoleMultiplier,repeatMultiplier,distortionMultiplier));
}
// Requirement reductions multiply log10(E), not E. The fully enabled preview
// is independent of the not-yet-implemented continuous Genesis state.
const fullRequirement=Object.freeze({constants:8,pairCuts:3,relicLevel:12,polished:16,timeArrow:true,distortionLevel:0,natureMultiplier:1});
function requirementMultiplier({constants=0,pairCuts=0,relicLevel=0,polished=0,timeArrow=false,distortionLevel=0,natureMultiplier=1}={}){return .98**constants*.97**pairCuts*.98**relicLevel*.997**polished*(timeArrow?.8:1)*(1+.05*distortionLevel)*natureMultiplier}
const requirementGrowth=1.11;
const massRetentionSources=Object.freeze([
 Object.freeze({era:'V',group:'origin-tree:INHERIT:3',hundredths:75}),
 Object.freeze({era:'V',group:'origin-tree:ACCEL:7',hundredths:5}),
 Object.freeze({era:'VI',group:'combo:0',hundredths:2}),
 Object.freeze({era:'VI',group:'combo:2',hundredths:2})
]);
function massRetention(){return massRetentionSources.reduce((a,x)=>a+x.hundredths,0)/100}
function requirementLog(rung=0,config={}){return W.mul(1000*requirementMultiplier(config),W.pow(requirementGrowth,W.max(0,W.sub(rung,20))))}
function formatRequirement(exponent){if(!globalThis.OGWide&&typeof require==='function')require('./wide.js');return typeof exponent==='number'?OGWide.formatLog(exponent,2):OGWide.formatSimulationValue(OGWide.fromLogValue(exponent))}
// OGEngine.HeatNeedFn / HeatNeedRungFn, current og_data.json heat defaults.
function freezeNeed({constantLaw=false,heatLaw=false,heatCount=0,baseNeed=60,perHd=0,extraReduction=0,fateNeed=0,primActive=false}={}){
 return Math.max(1,baseNeed+perHd*heatCount-(constantLaw?2:0)-(heatLaw?3:0)-extraReduction-(primActive?0:fateNeed));
}
function freezeRequiredRung(config={}){return Math.ceil(freezeNeed(config)-1e-9)}
// The base reward is one latent heat per eligible rung. Each unlocked effect
// is independent. Later bubble effects are optional inputs, not fixed bonuses.
const fullFreeze=Object.freeze({constantLaw:true,heatLaw:true,originTree:true,zeroLaw:true,Nh:true,Mc:true,Ts:true,bubble:1});
function heatFactors({originTree=false,zeroLaw=false,heatLaw=false,Nh=false,Mc=false,Ts=false,bubble=1,other=1}={}){
 return [['base',1],['originTree',originTree?2:1],['zeroLaw',zeroLaw?2:1],['heatLaw',heatLaw?3:1],['Nh',Nh?1.1:1],['Mc',Mc?1.1:1],['Ts',Ts?1.1:1],['bubble',bubble],['other',other]];
}
function heatMultiplier(config={}){return heatFactors(config).reduce((a,[,v])=>W.mul(a,v),1)}
function freezePreview({rung=0,requirementConfig={},requirementLog:current,freezeConfig={},requiredRung,heatPerRung,resetRequirementLog=1000}={}){
 const need=requiredRung??freezeNeed(freezeConfig),minimum=Math.ceil(need-1e-9),perRung=heatPerRung??heatMultiplier(freezeConfig);
 return {rung,minimum,perRung,reward:freezeReward(rung,need,perRung,freezeConfig),requirementLog:current??requirementLog(rung,requirementConfig),resetRequirementLog};
}
// EntropyAtFn. The full-unlock forecast is post-first-freeze by design;
 // callers may pass real lifetime heatCount=0 for the first-settlement rule.
function freezeReward(rung,minimum,multiplier,{heatCount,firstMode=2,firstFlat=30,firstCap=30,gainPerHd=0}={}){
 if(W.cmp(rung,minimum)<0)return 0;
 let reward=W.floor(W.add(W.mul(W.sub(W.add(rung,1),minimum),multiplier,1+gainPerHd*(heatCount??0)),1e-9));
 if(heatCount===0){
  if(firstMode===2)reward=firstFlat;
  else if(firstMode===1)reward=W.cmp(reward,firstCap)>0?firstCap:reward;
 }
 return W.max(0,reward);
}
globalThis.OGGenesisBonuses=Object.freeze({timeCapBase,production,timeFlow,nextBase,nextProduction,productionFromOrigin,timeFlowFromOrigin,allOrbitProduction,originRepeatProduction,originReward,creditOrigin,retainOrigin,fullRequirement,requirementGrowth,massRetentionSources,massRetention,requirementMultiplier,requirementLog,formatRequirement,freezeNeed,freezeRequiredRung,fullFreeze,heatFactors,heatMultiplier,freezeReward,freezePreview});
if(typeof module!=='undefined')module.exports=OGGenesisBonuses;
};
globalThis.OGInstallGenesisBonuses();
