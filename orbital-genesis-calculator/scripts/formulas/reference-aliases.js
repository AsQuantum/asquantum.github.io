/* Retired reference IDs: navigation only; no formula expression duplication. */
(function(){
'use strict';
const R=OGFormulaModules;
const refs={
 'total-rate':'energy','source-total':'term:total','orbit-speed':'term:revolution',
 'well-factor':'term:well','well-level-speed':'well:per-level','well-cost':'term:well','well-ratio':'well-price-growth',
 'touch-energy':'term:touch','click-gain':'term:click','overdrive-factor':'term:overdrive','overdrive-limit':'term:overdriveLimit',
 'overdrive-decay':'term:overdriveDecay','overdrive-charge':'overdrive:charge-per-touch','overdrive-auto-charge':'term:overdrive',
 'core-pulse':'term:pulse','all-output':'term:all','outer-orbit-speed':'term:specificSpeed',
 'tier-base':'tier:base','tier-boost':'term:tier','tier-level':'tier:level','orbit-limit':'orbit:limit','orbit-rate':'orbit:rates','orbit-frequency':'term:frequency',
 'energy-upgrades':'term:production','energy-stars':'term:production','energy-constellations':'term:all',
 'energy-elements':'term:production','energy-anomalies':'term:production','energy-research':'term:production',
 'energy-accretion':'term:production','energy-trials':'term:production',
 'energy-dust':'term:dust','dust-energy-exponent':'dust:exponent','energy-mass':'term:mass',
 'reward':'dust:gain','reward-upgrades':'dust:multiplier','reward-stars':'dust:multiplier','dust-boost':'dust:multiplier',
 'passive-dust':'dust','passive-fraction':'dust:passive','nova-core-boost':'term:core',
 'conj-speed':'term:conjSpeed','conj-energy':'term:conjEnergy','conj-charge':'term:conjCharge','conj-duration':'term:conjDuration',
 'time-flow':'clock:flow','simulation-flow':'clock','bh-power':'term:power','bh-mass-growth':'mass','bh-mass-effect':'term:mass',
 'nova-reward':'cores','nova-reward-factor':'cores:multiplier','nova-record':'nova-record','nova-cap':'cap:value','nova-progress-flow':'cap:flow','nova-cap-growth':'cap:rate','nova-reserve':'cap:reserve',
 'bh-dm-gain':'dark','bh-origin-gain':'origin','bh-phase-flow':'phase:flow','bh-extension':'radiation:extension',
 'bh-radiation':'mechanism:radiation','bh-horizon':'horizon','bh-spin':'spin','bh-swallowed':'spin',
 'bh-spin-speed':'spin:speed','bh-half-life':'radiation:half-life','bh-radiation-gain':'radiation:gain',
 'bh-active':'phase:active','bh-sleep':'phase:dormant','relic-general':'relic-mechanism'
};
for(const [key,group] of Object.entries(refs))R.registerAlias({key,target:'combined|'+group});
for(const [key,target] of [
 ['genesis-bonus','V|genesis:bonus'],['origin-tree-explore-5','V|origin-tree:EXPLORE:5'],
 ['simulation-step','game-step'],['orbit-cost','orbit-price'],['cost-power','orbit-growth'],
 ['orbit-period','orbit-periods'],['V|relic:general#relic-general','combined|relic-mechanism']
])R.registerAlias({key,target});
const oldGroups={
 orbEnergyFormula:['energy-upgrades','energy-stars','energy-constellations','energy-elements','energy-anomalies','energy-research','energy-mass','energy-accretion','energy-trials','dust-energy-exponent'],
 orbCommonFormula:['outer-orbit-speed','well-level-speed','all-output','orbit-limit','tier-level','orbit-rate'],
 orbRewardFormula:['reward-upgrades','reward','reward-stars','passive-fraction','dust-boost','passive-dust'],
 orbTouchFormula:['overdrive-limit','overdrive-charge','overdrive-auto-charge','overdrive-decay','core-pulse']
};
for(const [group,ids] of Object.entries(oldGroups))for(const ref of ids)R.registerAlias({key:'I|'+group+'#'+ref,target:'combined|'+refs[ref]});
})();
