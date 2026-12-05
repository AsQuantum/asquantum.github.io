/* Static game parameters shared by the formula catalog and numerical engine. */
globalThis.OG_ORBITAL_DATA=Object.freeze({
 base:Object.freeze([10,1e2,1e4,1e6,1e8,1e10,1e13,1e17]),
 growth:Object.freeze([1.5,2.3,3.6,6,9,13,20,30]),
 period:Object.freeze([1,2,3.5,5.5,8,11,15,20]),
 upgradeCosts:Object.freeze([100,3e3,1e5,1e6,1e7,1e8,1e9,1e10,1e11,5e11])
});
