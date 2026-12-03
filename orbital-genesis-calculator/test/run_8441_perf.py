"""Opt-in diagnostics for frozen 8441 solver. No changes to model or queue."""
import sys,os,time,ctypes,functools,collections,types
from pathlib import Path
ROOT=Path(__file__).resolve().parent/"verified8441"
sys.path.insert(0,str(ROOT))
from ctypes import wintypes as W
from graph_search_v31_exact import Search
from runtime_v29 import main
import scheduler_v29 as scheduler
import concurrent.futures as cf
from numba import set_num_threads,config
import report_v29

class IO(ctypes.Structure):
    _fields_=[(k,ctypes.c_ulonglong) for k in ("reads","writes","other","read_bytes","write_bytes","other_bytes")]
k32=ctypes.WinDLL("kernel32",use_last_error=True)
k32.OpenProcess.argtypes=[W.DWORD,W.BOOL,W.DWORD];k32.OpenProcess.restype=W.HANDLE
k32.CloseHandle.argtypes=[W.HANDLE];k32.CloseHandle.restype=W.BOOL
k32.GetProcessTimes.argtypes=[W.HANDLE,*([ctypes.POINTER(W.FILETIME)]*4)];k32.GetProcessTimes.restype=W.BOOL
k32.GetProcessIoCounters.argtypes=[W.HANDLE,ctypes.POINTER(IO)];k32.GetProcessIoCounters.restype=W.BOOL
def counter(pid):
    h=k32.OpenProcess(0x1000,False,pid)
    if not h:return None
    try:
        a,b,c,d=(W.FILETIME() for _ in range(4))
        if not k32.GetProcessTimes(h,ctypes.byref(a),ctypes.byref(b),ctypes.byref(c),ctypes.byref(d)):return None
        cpu=sum((v.dwHighDateTime<<32)|v.dwLowDateTime for v in (c,d))/1e7
        io=IO()
        if k32.GetProcessIoCounters(h,ctypes.byref(io)):return cpu,io.read_bytes,io.write_bytes
        return cpu,0,0
    finally:k32.CloseHandle(h)

class DiskMeter:
    """Physical disk counters, not process I/O (which includes cache hits)."""
    class Value(ctypes.Structure):
        _fields_=[("status",W.DWORD),("value",ctypes.c_double)]
    def __init__(self):
        self.q=ctypes.c_void_p();self.counters={}
        try:
            self.pdh=ctypes.WinDLL("pdh")
            self.pdh.PdhOpenQueryW.argtypes=[W.LPCWSTR,ctypes.c_size_t,ctypes.POINTER(ctypes.c_void_p)]
            self.pdh.PdhAddEnglishCounterW.argtypes=[ctypes.c_void_p,W.LPCWSTR,ctypes.c_size_t,ctypes.POINTER(ctypes.c_void_p)]
            self.pdh.PdhCollectQueryData.argtypes=[ctypes.c_void_p]
            self.pdh.PdhGetFormattedCounterValue.argtypes=[ctypes.c_void_p,W.DWORD,ctypes.c_void_p,ctypes.POINTER(self.Value)]
            self.pdh.PdhCloseQuery.argtypes=[ctypes.c_void_p]
            if self.pdh.PdhOpenQueryW(None,0,ctypes.byref(self.q)):return
            for key,counter_name in [("read","Disk Read Bytes/sec"),("write","Disk Write Bytes/sec"),("busy","% Disk Time"),("latency","Avg. Disk sec/Transfer"),("queue","Avg. Disk Queue Length")]:
                handle=ctypes.c_void_p()
                path="\\PhysicalDisk(_Total)\\"+counter_name
                if not self.pdh.PdhAddEnglishCounterW(self.q,path,0,ctypes.byref(handle)):self.counters[key]=handle
            self.pdh.PdhCollectQueryData(self.q)
        except (OSError,AttributeError):self.counters={}
    def sample(self):
        if not self.counters:return {}
        if self.pdh.PdhCollectQueryData(self.q):return {}
        result={}
        for key,h in self.counters.items():
            v=self.Value()
            if not self.pdh.PdhGetFormattedCounterValue(h,0x200,None,ctypes.byref(v)) and v.status in (0,1):result[key]=v.value
        return result
    def close(self):
        if self.q.value:self.pdh.PdhCloseQuery(self.q);self.q=ctypes.c_void_p()

class Meter:
    def __init__(self):
        self.disk=DiskMeter();self.pools=[];self.tot=collections.Counter();self.calls=collections.Counter();self.stack=[];self.prev={};self.prev_t=time.perf_counter();self.last=self.prev_t
        self.interval=max(10.,float(os.getenv("SOLVER_PERF_SECONDS","30")))
        self.prev[os.getpid()]=counter(os.getpid())
    def wrap(self,fn,label):
        @functools.wraps(fn)
        def wrapped(*a,**kw):
            start=time.perf_counter();self.stack.append(0.)
            try:return fn(*a,**kw)
            finally:
                dt=time.perf_counter()-start
                child=self.stack.pop()
                self.tot[label]+=max(0.,dt-child);self.calls[label]+=1
                if self.stack:self.stack[-1]+=dt
        return wrapped
    def pool(self,*a,**kw):
        p=cf.ProcessPoolExecutor(*a,**kw)
        init=kw.get("initializer")
        self.pools.append(("写入" if getattr(init,"__name__","")=="init_writer" else "模拟",p))
        return p
    def emit(self,s):
        t=time.perf_counter()
        if t-self.last<self.interval:return
        dt=t-self.prev_t;self.last=t;self.prev_t=t
        roles={os.getpid():"主进程"}
        for role,p in self.pools:
            for pid in (getattr(p,"_processes",None) or {}):roles[pid]=role
        cpu=collections.defaultdict(list);io=collections.Counter();now={}
        for pid,role in roles.items():
            v=counter(pid)
            if v is None:continue
            now[pid]=v;old=self.prev.get(pid)
            if old is None:old=(0.,0,0) # newly spawned, lifetime lies within sampling window
            cpu[role].append(max(0.,v[0]-old[0])/dt*100)
            io["read"]+=max(0,v[1]-old[1]);io["write"]+=max(0,v[2]-old[2])
        self.prev=now
        def cpuval(role):return sum(cpu[role])
        n=len(cpu["模拟"]);w=cpuval("写入");sim=cpuval("模拟");maincpu=cpuval("主进程")
        top=" / ".join(f"{k} {v/dt*100:.0f}%({self.calls[k]:,}次)" for k,v in self.tot.most_common(4))
        rest=max(0.,dt-sum(v for k,v in self.tot.most_common(4)))
        print(f"  性能 {dt:.0f}s | CPU 主 {maincpu:.0f}% / 模拟 {sim:.0f}%({n}进程, 单均{sim/max(1,n):.0f}%) / 写入 {w:.0f}% | 队列 普通 {s.counts[0]:,} / 组合 {s.counts[1]:,}",flush=True)
        print(f"  主线程耗时（不重复计时） {top} / 其他 {rest/dt*100:.0f}% | 进程I/O 读 {io['read']/dt/2**20:.1f} / 写 {io['write']/dt/2**20:.1f} MiB/s",flush=True)
        if n and sim/n<35 and maincpu>=80:
            hint="模拟供给不足或主线程瓶颈；优先优化上列耗时；依据证明下界和吞吐选择进程/下界线程配置"
        elif n and sim/n>80:
            hint="模拟负载高；可测试增加模拟进程"
        elif w>=80:
            hint="写入进程CPU较忙；检查压缩、事务及写入积压"
        else:hint="需结合等待、队列水位及吞吐率判断"
        print("  建议 "+hint,flush=True)
        disk=self.disk.sample()
        if disk:
            print(f"  实际物理磁盘（全机） 读 {disk.get('read',0)/2**20:.1f} / 写 {disk.get('write',0)/2**20:.1f} MiB/s | 忙碌 {disk.get('busy',0):.0f}% | 平均延迟 {disk.get('latency',0)*1000:.2f}ms | 队列 {disk.get('queue',0):.2f}",flush=True)
        self.tot.clear();self.calls.clear()

def run(base=Search,scheduler_module=scheduler,version=31):
    meter=Meter()
    class Profile(base):
        def __init__(self,*a,**kw):
            super().__init__(*a,**kw)
            # Parent constructor configures 4 native threads. Override only here.
            n=int(os.getenv("SOLVER_BOUND_THREADS","4"))
            set_num_threads(max(1,min(n,config.NUMBA_NUM_THREADS)))
            for name,label in (("expand","组合扩展"),("apply_normal","生产结果处理"),("lower","状态下界"),("event_bounds","事件下界"),("checkpoint","提交检查点"),("select_work","取队列"),("duplicate","精确去重"),("grow_one","组合生成"),("make_group","事件入队"),("current","状态有效性")):
                setattr(self,name,meter.wrap(getattr(self,name),label))
            for name,label in (("prepare_normal_batch","跨状态批量下界"),("_make_certified_group","证书入队")):
                if hasattr(self,name):setattr(self,name,meter.wrap(getattr(self,name),label))
            for name,label in (("decode","轨迹解压"),("consumer","轨迹转换"),("writer_item","写入封装")):
                setattr(scheduler_module.w,name,meter.wrap(getattr(scheduler_module.w,name),label))
            meter.prev_t=meter.last=time.perf_counter();meter.prev={os.getpid():counter(os.getpid())}
            print(f"性能诊断开启：下界线程 {max(1,min(n,config.NUMBA_NUM_THREADS))}，每 {meter.interval:g}s 采样一次；CPU 100% = 单逻辑线程",flush=True)
        def progress(self,force=False):
            super().progress(force)
            meter.emit(self)
    scheduler_module.cf=types.SimpleNamespace(ProcessPoolExecutor=meter.pool,wait=meter.wrap(cf.wait,"等待任务"),FIRST_COMPLETED=cf.FIRST_COMPLETED)
    try:main(Profile,version=version,previous=30)
    finally:meter.disk.close()
if __name__=="__main__":run()
