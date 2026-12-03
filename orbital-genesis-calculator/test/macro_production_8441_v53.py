"""Macro production curves: one/two logarithmic Chebyshev functions.
Fit a fixed physical configuration, keep verified residual envelopes on its
entire sampled discrete grid. Prediction across configurations is not certified."""
from run_8441_perf import ROOT
from solve_trace_v8 import trace_segment,DT,base,growth,uc
import graph_search_ranked_v5 as g
from numpy.polynomial.chebyshev import chebfit,chebval
from dataclasses import dataclass
import numpy as np,math,json
@dataclass
class Segment:
    lo:float
    hi:float
    coeff:list
    err_lo:float
    err_hi:float
    def logvalue(self,t):
        z=2*(np.asarray(t)-self.lo)/max(1e-15,self.hi-self.lo)-1
        return chebval(z,self.coeff)
    def evaluate(self,t):
        y=self.logvalue(t)
        return 10.**y,10.**(y+self.err_lo),10.**(y+self.err_hi)
def fit_segment(t,y,degree):
    lo=float(t[0]);hi=float(t[-1])
    z=2*(t-lo)/max(1e-15,hi-lo)-1
    c=chebfit(z,y,min(degree,len(t)-1))
    err=y-chebval(z,c)
    return Segment(lo,hi,c.tolist(),float(np.min(err))-1e-10,float(np.max(err))+1e-10)
def loss(s):return s.err_hi-s.err_lo
def fit_curve(t,values,degree=4,parts=2):
    t=np.asarray(t,dtype=float);y=np.log10(np.maximum(np.asarray(values,dtype=float),1e-300))
    if len(t)<12:return [fit_segment(t,y,degree)]
    one=[fit_segment(t,y,degree)]
    if parts==1:return one
    best=one;score=loss(one[0])
    for frac in np.linspace(.12,.88,13):
        i=int(frac*(len(t)-1))
        pair=[fit_segment(t[:i+1],y[:i+1],degree),fit_segment(t[i:],y[i:],degree)]
        val=max(map(loss,pair))
        if val<score:best=pair;score=val
    return best
def sample(mask,S,earned,rounds,start,u,seconds,challenge=False):
    flow=2.53*(1.25 if mask>>28&1 else 1.)
    nstep=int(seconds*flow/DT+1e-10)
    tr,_=trace_segment(mask,float(S),float(earned),rounds,challenge,nstep,np.empty(0),False,start,u)
    return tr
def rate_from_trace(tr,mask,start,u):
    # Reconstruct generated energy between ticks from wallet change and
    # exact purchases. Rates are per real second, not internal game time.
    if len(tr)<2:return np.empty(0)
    a=tr[:-1];b=tr[1:];sp=np.zeros(len(a))
    for j in range(8):
        dn=b[:,9+j]-a[:,9+j]
        sp+=base[j]*growth[j]**a[:,9+j]*(growth[j]**dn-1)/(growth[j]-1)
    if not mask>>14&1:
        gr=7. if mask>>27&1 else 10.
        sp+=1000.*gr**a[:,8]*(gr**(b[:,8]-a[:,8])-1)/(gr-1)
    ua=a[:,7].astype(np.int64);ub=b[:,7].astype(np.int64)
    for j in range(10):sp+=uc[j]*((ub>>j&1)-(ua>>j&1))
    return (b[:,5]-a[:,5]+sp)/(b[:,0]-a[:,0])
def configure(mask,S,earned,rounds,start,u,seconds,challenge=False):
    tr=sample(mask,S,earned,rounds,start,u,seconds,challenge)
    rate=rate_from_trace(tr,mask,start,u)
    good=np.isfinite(rate)&(rate>0)
    return tr,fit_curve(tr[:,0],tr[:,2]),fit_curve(tr[1:,0][good],rate[good]) if good.sum()>=3 else []
def audit():
    T,hist=json.loads((ROOT/'best-route-8441-v47.json').read_text(encoding='utf8'))['best']
    state=(0,0.,0.,0,0,0)
    cases=[]
    for k,h in enumerate(hist):
        cases.append((f'round{k+1}',*state,h['time']))
        m,S,E,r,start,u=state
        state=(h['mask'],h['after'],E+h['dust'],r+1,h['reset_mask'],h['retained_upgrades'])
    cases.append(('all37',g.ALL,83.,8524.,4,g.ALL,1023,120.))
    record=[]
    for name,m,S,E,r,start,u,t in cases:
        tr,H,R=configure(m,S,E,r,start,u,t)
        h1=fit_curve(tr[:,0],tr[:,2],parts=1)
        rat=rate_from_trace(tr,m,start,u);good=np.isfinite(rat)&(rat>0)
        print(name,'ticks',len(tr),'H1width',round(max(map(loss,h1)),4),'H2width',round(max(map(loss,H)),4),'ratewidth',round(max(map(loss,R)),4) if R else None,'H dust bound factor',round(10**(.12*max(map(loss,H))),4),flush=True)
        for s in H:
            ix=(tr[:,0]>=s.lo)&(tr[:,0]<=s.hi);_,lo,hi=s.evaluate(tr[ix,0])
            assert np.all(tr[ix,2]>=lo) and np.all(tr[ix,2]<=hi)
        record.append(dict(name=name,mask=int(m),S=S,earned=E,rounds=r,start=start,u=u,seconds=t,energy=[vars(s) for s in H],rate=[vars(s) for s in R]))
    from pathlib import Path
    Path(__file__).with_name('macro-production-v53.json').write_text(json.dumps(record,indent=2),encoding='utf8')
if __name__=='__main__':audit()
