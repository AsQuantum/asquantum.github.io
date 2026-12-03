"""V5 physics diagnostics: isolate node effect, fixed reserves; not legal routes."""
from solve_event_v5 import sim,names,cost
from graph_search_v5 import bits,full,valid_order,combinations
import numpy as np,json,math,time
from pathlib import Path
ROOT=Path(__file__).parent
GROUPS=[('天琴座',1,7),('罗盘座',8,14),('天炉座',15,21),('时钟座',22,28),('凤凰座',29,36)]
def metrics(m,s,e,r,start=0,u=0):
    energy=sim(m,s,e,r,np.array([1e12,1e20,1e40]),energy_mode=True,limit=1800.,start_m=start,initial_u=u)
    dust=sim(m,s,e,r,np.array([9.,139.,3242.]),limit=1800.,start_m=start,initial_u=u)
    ch=sim(m,s,e,r,np.array([1e42]),challenge=True,limit=1800.,start_m=start,initial_u=u)
    def val(x):return float(x) if math.isfinite(x) else None
    return dict(e12=val(energy[0,0]),e20=val(energy[1,0]),e40=val(energy[2,0]),d9=val(dust[0,0]),d139=val(dust[1,0]),d3242=val(dust[2,0]),challenge=val(ch[0,0]),reward12=val(energy[0,1]))
def ratio(a,b,k):
    x=a[k];y=b[k];return x/y if x is not None and y is not None and y>0 else None
def compare(a,b):
    return {k:ratio(a,b,k) for k in ('e12','e20','e40','d9','d139','d3242','challenge')}
def main():
    # Isolated diagnostics intentionally bypass prerequisites, hold dust and price spending constant.
    baseline=metrics(0,0.,0.,0)
    # Common late baseline, no group complete; enough available upper orbits and earned dust.
    late=bits((0,1,2,4,5,6,8,9,10,11,12,13,14,15,16,17,18,19,20,22,23,24,25,26,27,29,30,31,32,33))
    # Omit all tested node's own bit; keep other background effects fixed.
    rows=[]
    for i,name in enumerate(names):
        m=1<<i
        a=metrics(m,0.,0.,0)
        reset=metrics(m,0.,0.,1,m,1023 if i==13 else 0)
        # Test reward wing at r=3 and earned-based/unused-based buffs with nonzero reserves.
        pre=late&~m
        b=metrics(pre,100.,500.,3,pre,1023 if pre&(1<<13) else 0)
        c=metrics(pre|m,100.,500.,3,pre,1023 if pre&(1<<13) else 0)
        d=metrics(pre|m,100.,500.,3,pre|m,1023 if (pre|m)&(1<<13) else 0)
        rows.append(dict(id=i,name=name,cost=int(cost[i]),isolated=a,reset=reset,early_ratio=compare(baseline,a),late_ratio=compare(b,c),late_reset_ratio=compare(b,d)))
    groups=[]
    for name,a,b in GROUPS:
        mask=bits(range(a,b+1))
        standalone=metrics(mask,100.,500.,3,mask,1023 if mask&(1<<13) else 0)
        base=metrics(0,100.,500.,3)
        # completion marginal in full group with each possible last node omitted.
        marginal=[]
        for i in range(a,b+1):
            m=mask^(1<<i)
            before=metrics(m,100.,500.,3,m,1023 if m&(1<<13) else 0)
            marginal.append(dict(id=i,name=names[i],ratio=compare(before,standalone)))
        groups.append(dict(name=name,full=standalone,ratio=compare(base,standalone),last_node=marginal))
    from solve_completion_diagnostic_v5 import sim as diagnostic
    # Compare exactly the same all-37 mask, start bonuses, dust and upgrades.
    # Only the selected constellation's completion flag changes.
    def completion(disabled):
        m=(1<<37)-1;s=100.;e=500.;r=3
        energy=diagnostic(m,s,e,r,np.array([1e12,1e20,1e40]),energy_mode=True,start_m=m,initial_u=1023,disable_group=disabled)
        dust=diagnostic(m,s,e,r,np.array([9.,139.,3242.]),start_m=m,initial_u=1023,disable_group=disabled)
        ch=diagnostic(m,s,e,r,np.array([1e42]),challenge=True,start_m=m,initial_u=1023,disable_group=disabled)
        def val(x):return float(x) if math.isfinite(x) else None
        return dict(e12=val(energy[0,0]),e20=val(energy[1,0]),e40=val(energy[2,0]),d9=val(dust[0,0]),d139=val(dust[1,0]),d3242=val(dust[2,0]),challenge=val(ch[0,0]))
    all_on=completion(-1)
    for g,(_,lo,hi) in zip(groups,GROUPS):
        off=completion(lo);g['completion_only_ratio']=compare(off,all_on);g['completion_only_off']=off
        print('COMPLETION ONLY',g['name'],g['completion_only_ratio'],flush=True)
    data=dict(model='V5-reset-corrected-dt0.1',baseline=baseline,late_mask=late,nodes=rows,groups=groups,completion_all_on=all_on)
    (ROOT/'node-benchmark-v5.json').write_text(json.dumps(data,ensure_ascii=False,indent=2,allow_nan=False),encoding='utf-8')
    print('BASE',baseline)
    for n in rows:
        print(n['id'],n['name'],n['cost'],round(n['isolated']['e12'],3),round(n['reset']['e12'],3),*(round(n['late_ratio'][k],4) if n['late_ratio'][k] is not None else '-' for k in ('e12','e40','d139','challenge')))
    print('GROUPS')
    for g in groups:print(g['name'],g['ratio'],[(x['name'],x['ratio']['e12'],x['ratio']['d139'],x['ratio']['challenge']) for x in g['last_node']])
if __name__=='__main__':main()
