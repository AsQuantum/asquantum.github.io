"""Exact rank seek: avoid scanning unaffordable high-cost combinations."""
def old_rank(db,cid,budget,last):
    if last is None:
        return db.execute("SELECT score,n,c,mask,purchase FROM v18_sets WHERE cid=? AND c<=? ORDER BY score DESC,n DESC,c DESC,mask DESC LIMIT 1",(cid,budget)).fetchone()
    return db.execute("SELECT score,n,c,mask,purchase FROM v18_sets WHERE cid=? AND c<=? AND (score,n,c,mask)<(?,?,?,?) ORDER BY score DESC,n DESC,c DESC,mask DESC LIMIT 1",(cid,budget,*last)).fetchone()
def rank(db,cid,budget,last):
    # All multi-node scores currently zero. Even if future scores are
    # nonzero, a cursor at zero can only move through zero or negative.
    if last is None or last[0]!=0:return old_rank(db,cid,budget,last)
    _,n,c,m=last
    row=db.execute("SELECT score,n,c,mask,purchase FROM v18_sets WHERE cid=? AND score=0 AND n=? AND c<=? AND (c,mask)<(?,?) ORDER BY c DESC,mask DESC LIMIT 1",(cid,n,min(c,budget),c,m)).fetchone()
    if row:return row
    # Exact equality on n allows the composite index to seek directly to
    # the highest affordable cost rather than walking every expensive set.
    for k in range(n-1,-1,-1):
        row=db.execute("SELECT score,n,c,mask,purchase FROM v18_sets WHERE cid=? AND score=0 AND n=? AND c<=? ORDER BY c DESC,mask DESC LIMIT 1",(cid,k,budget)).fetchone()
        if row:return row
    return db.execute("SELECT score,n,c,mask,purchase FROM v18_sets WHERE cid=? AND score<0 AND c<=? ORDER BY score DESC,n DESC,c DESC,mask DESC LIMIT 1",(cid,budget)).fetchone()
