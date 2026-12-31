'use strict';
const assert=require('node:assert/strict');
const M=require('../scripts/source-model/orbit-segment.js'),Z=M.ZERO;
const close=(a,b)=>assert(Math.abs(a-b)<1e-12, a+' != '+b);
assert.equal(M.logAdd(Z,Z),Z);assert.equal(M.logAdd(Z,5),5);assert.equal(M.logAdd(100,70),100);
close(M.logAdd(0,0),Math.log10(2));assert.equal(M.logSub(2,2),Z);close(M.logSub(2,1),Math.log10(90));
const state={amount:[0,Math.log10(2),...Array(6).fill(Z)],progress:[0,0,...Array(6).fill(0)],energy:0,lifeEnergy:Z,lifeRevolutions:0};
const cfg={corePulse:1,rps:[1,1,...Array(6).fill(0)],rpsLog:[0,0,...Array(6).fill(Z)],multLog:Array(8).fill(0)};
const t=M.orbitSegment(state,cfg,1);
// Inner orbit produces from its pre-segment amount; outer deposit arrives afterward.
close(t.state.energy,Math.log10(3));close(t.state.amount[0],Math.log10(3));assert.equal(t.state.lifeRevolutions,2);assert.equal(state.amount[0],0);
const frac=M.orbitSegment(state,cfg,.5);close(frac.state.progress[0],.5);close(frac.state.energy,Math.log10(1.5));
const fast=M.orbitSegment({...state,progress:[.9,...Array(7).fill(0)]},{...cfg,rps:[1e16,...Array(7).fill(0)],rpsLog:[16,...Array(7).fill(Z)]},1);
close(fast.state.progress[0],.037);assert.equal(fast.revolutions[0],1e16);
console.log('PASS source double-log math, ascending orbit loop, core pulse, fractional revolutions and huge-rate phase rule');
