"""Consolidated exact solver entry point."""
from solver8441 import bootstrap
from solver8441.runtime import run
if __name__=="__main__":
    import sys
    if "--kernel-check" in sys.argv:
        from solver8441.checks import check
        check()
    else:run(version=67)
