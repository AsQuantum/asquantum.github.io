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
const touchParam=s=>'{'+s+'}_{'+ft('OR_TOUCH_ENERGY')+'}';
const anomalyParam=(i,key)=>af(i)+'_{'+ft(key)+'}',rewardParam=i=>anomalyParam(i,'SN_ANOMALY_REWARD'),ruleParam=i=>anomalyParam(i,'SN_CHALLENGE_PARAMETER'),doneFlag=i=>'['+ft('SN_CHALLENGE_DONE')+']';
const rewardMul=i=>'{'+rewardParam(i)+'}^{'+doneFlag(i)+'}',rewardAdd=i=>rewardParam(i)+'\\cdot'+doneFlag(i),ruleMul=i=>'{'+ruleParam(i)+'}^{'+activeFlag(i)+'}';

const upgradeFormula=i=>[
 ()=>benefit('M_E',upgradeParam(0),'2'),
 ()=>benefit('M_E',upgradeParam(1),'1+0.02\\cdot\\sum n_i'),
 ()=>benefit('G',upgradeParam(2),'1.2'),
 ()=>[...benefit(ft('OR_TOUCH_ENERGY'),touchParam(upgradeParam(3)),'3'),ft('OR_FORMULA_OVERDRIVE')+'_{\\max}+0.1'],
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
 ()=>[...benefit(ft('OR_TOUCH_ENERGY'),touchParam(starParam(3)),'10'),ft('OR_FORMULA_OVERDRIVE')+'_{'+ft('OR_EFFECT_CHARGE')+'}\\times2'],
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
 charge:'OR_FORMULA_TERMS_6',duration:'OR_FORMULA_TERMS_7',conjEnergy:'OF_CONJ_ENERGY',conjSpeed:'OR_FORMULA_TERMS_5',touch:'OR_TOUCH_ENERGY',
 cap:'OF_OVERDRIVE_CAP',overCharge:'OF_TOUCH_CHARGE',decay:'OR_EFFECT_DECAY',dust:'OF_COLLAPSE_DUST',dustExp:'SN_STARDUST_EXPONENT',
 time:'SN_TIME_FLOW',cores:'OF_NOVA_CORES',price:'OR_COST_POWER',wellPrice:'OR_FORMULA_TERMS_12',autoTouch:'OF_AUTO_TOUCH_RATE'
};
const U=(i,k)=>scoped('\\text{'+upgradeName(i)+'}',EFF[k]),I=(i,k)=>scoped(sf(i),EFF[k]),El=(symbol,k)=>scoped(ef(symbol),EFF[k]);
const effect=(symbol,value,target,op='\\times',condition='')=>({symbol,value,target,op,condition});
const upEffects=i=>[
 [effect(U(0,'energy'),'2',T('OR_TOTAL_MULTIPLIER'))],
 [effect(U(1,'energy'),'1+0.02\\times\\sum n_i',T('OR_TOTAL_MULTIPLIER'))],
 [effect(U(2,'speed'),'1.2','G')],
 [effect(U(3,'touch'),'3',T('OR_TOUCH_ENERGY')),effect(U(3,'cap'),'0.1',T('OF_OVERDRIVE_CAP'),'+')],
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
 3:[effect(I(3,'touch'),'10',T('OR_TOUCH_ENERGY')),effect(I(3,'overCharge'),'2',T('OF_TOUCH_CHARGE'))],
 4:[effect(I(4,'duration'),'4','T_{\\mathrm{active}}','+')],
 5:[effect(I(5,'conjSpeed'),'0.25','M_{\\mathrm{conj,speed}}','+')],
 6:[effect(I(6,'conjEnergy'),'2','M_{\\mathrm{conj}}')],
 7:[effect(I(7,'cap'),'0.1',T('OF_OVERDRIVE_CAP'),'+'),effect(I(7,'decay'),'0.5',T('OR_EFFECT_DECAY'))],
 15:[effect(I(15,'energy'),'5',T('OR_TOTAL_MULTIPLIER'))],
 16:[effect(scoped(sf(16),'MAIN_ENERGY_OUTPUT'),'\\min(10,1+'+T('MAIN_WIND_MINUTES')+')',T('OR_TOTAL_MULTIPLIER'))],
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
 Ag:[effect(El('Ag','energy'),'(1+'+T('SN_TERM_CORES')+')^{0.1'+L('Ag')+'}',T('OR_TOTAL_MULTIPLIER'))]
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
const conjActive=()=> '['+T('OR_CONJ_ACTIVE_BADGE')+']';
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
const collapseRewardTex='D=\\begin{cases}0,&H<10^{12}\\\\\\lfloor(\\frac{H}{10^{12}})^{0.12}\\times M_{\\mathrm{dust}}\\rfloor,&H\\ge10^{12}\\end{cases}';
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
 ['conj-energy','M_{\\mathrm{conj}}=1+('+product('('+'3'+'+'+I(1,'conjEnergy')+')',I(6,'conjEnergy'),c('Lyra','OF_CONJ_ENERGY'),El('He','conjEnergy'),an(3))+'-1)\\times '+an(3,'SN_CHALLENGE_PARAMETER')+'\\times '+conjActive()],
 ['conj-speed','M_{\\mathrm{conj,speed}}=1+('+sum('0.25',I(5,'conjSpeed'))+')\\times '+an(3,'SN_CHALLENGE_PARAMETER')+'\\times '+conjActive()]
 ],'OF_CONJ_NOTE'),
 make('orbTouchFormula','OF_TOUCH',[
 ['core-pulse',T('OR_CORE_PULSE_AUTO_CLICK')+'=('+'1'+'+'+product(El('Cu','autoTouch'),T('OR_TOUCH_ENERGY'))+')\\times '+T('SN_TIME_FLOW')],
 ['touch-energy',T('OR_TOUCH_ENERGY')+'='+product('\\max('+'1'+','+product('0.005',T('OR_SOURCE_SPARK_COUNT'),T('OR_TOTAL_MULTIPLIER'),baseOrbitFrequency(0))+')',U(3,'touch'),I(3,'touch'))],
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
 ['reward','D=\\begin{cases}0,&H<'+T('OF_COLLAPSE_THRESHOLD')+'\\\\\\lfloor(\\frac{H}{'+T('OF_COLLAPSE_THRESHOLD')+'})^{'+T('OF_COLLAPSE_EXP')+'}\\times M_{\\mathrm{dust}}\\rfloor,&H\\ge'+T('OF_COLLAPSE_THRESHOLD')+'\\end{cases}'],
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
 'well-factor':'OR_FORMULA_TERMS_3','well-level-speed':'SN_GRAVITY_WELL_SPEED_PER_LEVEL','well-cost':'OR_FORMULA_TERMS_11','well-ratio':'OR_FORMULA_TERMS_12','orbit-cost':'OR_FORMULA_TERMS_31','cost-power':'OR_COST_POWER',
 'conj-charge':'OR_FORMULA_TERMS_6','conj-duration':'OR_FORMULA_TERMS_7','conj-energy':'OR_FORMULA_TERMS_4','conj-speed':'OR_FORMULA_TERMS_5',
 'core-pulse':'OR_CORE_PULSE_AUTO_CLICK','touch-energy':'OR_TOUCH_ENERGY','overdrive-factor':'OR_FORMULA_OVERDRIVE','overdrive-limit':'OF_OVERDRIVE_CAP','overdrive-charge':'OF_TOUCH_CHARGE','overdrive-auto-charge':'OF_OVERDRIVE_CHARGE','overdrive-decay':'OR_EFFECT_DECAY','time-flow':'SN_TIME_FLOW','simulation-flow':'OF_SIM_FLOW',
 'reward':'OR_FORMULA_TERMS_20','dust-boost':'OR_FORMULA_TERMS_10','reward-upgrades':'OR_UPGRADE_REWARD_BOOST','reward-stars':'OR_STAR_REWARD_BOOST','passive-dust':'OR_DUST_S','passive-fraction':'OR_PASSIVE_DUST_FRACTION','dust-energy-exponent':'SN_STARDUST_EXPONENT',
 'nova-core-boost':'SN_CORE_BOOST','nova-reward':'SN_TERM_REWARD','nova-reward-factor':'SN_TERM_MULT','nova-record':'SN_RECORD','nova-cap-growth':'SN_CAP_EXPONENT_GROWTH_MIN','nova-cap':'SN_TERM_CAP','nova-reserve':'SN_RESERVE_TERM',
 'bh-power':'BH_F_POWER','bh-phase-flow':'BH_F_ACTIVE_FLOW','bh-active':'BH_F_ACTIVE','bh-sleep':'BH_F_SLEEP','bh-mass-growth':'BH_F_MBONUS','bh-mass-effect':'BH_F_MEF','bh-horizon':'BH_F_HORIZON_CAP','bh-dm-gain':'BH_F_DMGAIN','bh-origin-gain':'BH_F_ORIGIN','bh-spin-speed':'BH_F_SB','bh-spin':'BH_F_SPIN','bh-spin-power':'BH_F_SPINPOWER','bh-swallowed':'BH_F_TOTAL','bh-extension':'BH_F_EXTENSION','bh-radiation':'BH_F_RAD','bh-radiation-gain':'BH_F_RADGAIN','bh-half-life':'BH_F_HALF'
};
const related=(...ids)=>[...new Set(ids.flat(Infinity))].filter(id=>relationKeys[id]).map(ref=>({ref,label:t(relationKeys[ref])}));
const upgradeRefs=[['energy-upgrades'],['energy-upgrades'],['orbit-speed'],['touch-energy','overdrive-limit'],['tier-base'],['conj-charge'],['outer-orbit-speed'],['well-level-speed'],['energy-upgrades'],['reward-upgrades']];
const starRefs=[
 ['all-output','energy-stars','orbit-limit'],['conj-energy'],['conj-charge'],['touch-energy','overdrive-charge','overdrive-auto-charge'],['conj-duration'],['conj-speed'],['conj-energy'],['overdrive-limit','overdrive-decay'],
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
globalThis.OGOrbitalFormulas=Object.freeze({gameMinutesTex,timeFlowLines,flowResearch,flowBlackhole,flowTrial,sourceLines,energyGroup,researchEnergy,stageEnergy,trialEnergy,ft,sf,ef,lev,af,flag,activeFlag,anomalyOrbit,challengePower,heatPower,costPower,sparkRateTex,orbitRateTex,upgradeParam,starParam,active,mulFactor,addFactor,val,benefit,touchParam,anomalyParam,rewardParam,ruleParam,doneFlag,rewardMul,rewardAdd,ruleMul,upgradeFormula,nodeFormula,collapseRewardTex,costTex,references,current,constellation,constellationKeys,constellationFactor:c,related,elementRefs,anomalyRefs,effectLines,elementEffects,upgradeEffects:upEffects,starEffects,star:i=>i===16?{title:starName(i),lines:selectedStar(i),named:true,related:related(starRefs[i]||[])}:({title:starName(i),description:t('STAR_EFFECT_'+i),note:[31,33,34].includes(i)?t('FORMULA_RESET_OVERRIDE'):i===16?t('FORMULA_WINDBOX_NOTE'):[3,7].includes(i)?t('FORMULA_OVERDRIVE_NOTE'):'',lines:selectedStar(i),related:related(starRefs[i]||[]),named:false})});
})();
