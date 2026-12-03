"""Read contiguous affordable ranks without one SQLite query per candidate."""
def ranks(db,cid,budget,last,limit):
    if limit<=0:return []
    fields="SELECT score,n,c,mask,purchase FROM v18_sets WHERE cid=?"
    order=" ORDER BY score DESC,n DESC,c DESC,mask DESC LIMIT ?"
    if last is None or last[0]!=0:
        if last is None:
            return db.execute(fields+" AND c<=?"+order,(cid,budget,limit)).fetchall()
        return db.execute(fields+" AND c<=? AND (score,n,c,mask)<(?,?,?,?)"+order,(cid,budget,*last,limit)).fetchall()
    _,n,c,m=last
    out=db.execute(fields+" AND score=0 AND n=? AND c<=? AND (c,mask)<(?,?) ORDER BY c DESC,mask DESC LIMIT ?",(cid,n,min(c,budget),c,m,limit)).fetchall()
    for k in range(n-1,-1,-1):
        if len(out)>=limit:break
        out.extend(db.execute(fields+" AND score=0 AND n=? AND c<=? ORDER BY c DESC,mask DESC LIMIT ?",(cid,k,budget,limit-len(out))).fetchall())
    if len(out)<limit:
        out.extend(db.execute(fields+" AND score<0 AND c<=?"+order,(cid,budget,limit-len(out))).fetchall())
    return out
