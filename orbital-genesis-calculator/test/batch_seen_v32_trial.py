"""Batch point lookups with transaction-local answers.
A missing key is not globally cached: only the active batch may use it.
The sole queue writer must update its local map on every successful insert.
"""
def prefetch(db,keys,hot):
    keys=tuple(dict.fromkeys(keys))
    result={k:hot[k] for k in keys if k in hot}
    cold=[k for k in keys if k not in result]
    for i in range(0,len(cold),256):
        c=cold[i:i+256]
        result.update((k,None) for k in c)
        result.update(db.execute("SELECT k,t FROM seen WHERE k IN ("+",".join("?" for _ in c)+")",c))
    return result
