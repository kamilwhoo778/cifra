/* Per-user durable journal. Remote writes use row versions so a stale device
   cannot replace a newer document. A missing migration leaves local data intact. */
const books=(()=>{
  let handle,scope='',cache=new Map(),mode='idle',busy=null,epoch=0,tail=Promise.resolve(),again=false;
  const owner=()=>state.session?.user?.id;
  const event=()=>window.dispatchEvent(new Event('nacas-books'));
  const all=kind=>scope===owner()?[...cache.values()].filter(r=>!r.removed&&(!kind||kind===r.kind)).map(r=>({...r.payload,id:r.id,type:r.kind} )):[];
  const get=id=>{
    if(!id||scope!==owner())return;
    const r=cache.get(id);if(r&&!r.removed)return {...r.payload,id:r.id,type:r.kind};
  };
  const connect=()=>handle||(handle=new Promise((ok,fail)=>{
    const req=indexedDB.open('nacas-ledger',1);
    req.onupgradeneeded=()=>req.result.createObjectStore('records',{keyPath:['owner','id']}).createIndex('owner','owner');
    req.onerror=()=>fail(req.error);
    req.onsuccess=()=>ok(req.result);
  }));
  function serial(fn){
    const task=tail.then(fn,fn);tail=task.catch(()=>{});return task;
  }
  async function persist(rows,who){
    if(who!==owner()||who!==scope)throw Error('session');
    const db=await connect();
    await new Promise((ok,fail)=>{
      const tx=db.transaction('records','readwrite'),store=tx.objectStore('records');
      tx.oncomplete=ok;tx.onabort=()=>fail(tx.error);tx.onerror=()=>fail(tx.error);
      for(const row of rows)store.put(row);
    });
    if(who===scope&&who===owner())for(const row of rows)cache.set(row.id,row);
  }
  async function init(){
    const who=owner();
    if(!who)return;
    const generation=++epoch;
    if(who!==scope){scope=who;cache=new Map();busy=null;mode='idle'}
    try{
      const db=await connect();
      await serial(async()=>{
        if(generation!==epoch||who!==owner())return;
        const rows=await new Promise((ok,fail)=>{
          const req=db.transaction('records').objectStore('records').index('owner').getAll(who);
          req.onsuccess=()=>ok(req.result);req.onerror=()=>fail(req.error);
        });
        if(generation===epoch&&who===owner())cache=new Map(rows.map(r=>[r.id,r]));
      });
      if(who===owner()){event();sync()}
    }catch{mode='storage';event()}
  }
  async function write(values,who=owner()){
    if(!who||who!==scope||who!==owner())throw Error('session');
    await serial(async()=>{
      const rows=values.map(value=>{
        const {id=uuid(),type,removed=false,...payload}=value;
        const prior=cache.get(id);
        if(prior?.conflict)throw Error('conflict');
        return {id,owner:who,kind:type,payload:removed?{}:payload,removed,
          version:prior?.version||0,dirty:true,stamp:uuid()};
      });
      await persist(rows,who);
    });
    event();sync();
  }
  const dirty=()=>[...cache.values()].filter(x=>x.dirty);
  function sync(){
    if(!scope||scope!==owner()||!supabaseClient||mode==='storage')return;
    if(!navigator.onLine){mode='offline';event();return}
    if(busy){again=true;return busy.then(()=>busy)}
    const who=scope,generation=epoch,active=()=>who===owner()&&who===scope&&epoch===generation;
    mode='sync';event();
    async function run(){
      const remote=[];
      for(let offset=0;active();offset+=100){
        const {data,error}=await supabaseClient.from('nacas_books').select('id,kind,version,removed').eq('owner_id',who).order('id').range(offset,offset+99);
        if(error||!Array.isArray(data))throw error||Error('schema');
        remote.push(...data);if(data.length<100)break;
      }
      const changed=remote.filter(r=>Number(r.version)>Number(cache.get(r.id)?.version||0));
      for(let j=0;j<changed.length&&active();j+=6){
        const ids=changed.slice(j,j+6).map(r=>r.id);
        const {data,error}=await supabaseClient.from('nacas_books').select('id,kind,payload,version,removed').eq('owner_id',who).in('id',ids);
        if(error)throw error;
        await serial(async()=>{
          if(!active())return;
          const rows=data.map(r=>{
            const local=cache.get(r.id);
            return local?.dirty?{...local,conflict:r}:{...r,owner:who};
          });
          await persist(rows,who);
        });
      }
      for(const r of dirty()){
        if(!active())return;
        if(r.conflict)continue;
        const {data,error}=await supabaseClient.rpc('nacas_write_book',{
          p_id:r.id,p_kind:r.kind,p_payload:r.payload,p_version:r.version,p_removed:r.removed
        });
        if(error)throw error;
        if(!Number.isSafeInteger(data)||data<1){if(data===0){again=true;return}throw Error('schema')}
        await serial(async()=>{
          if(!active())return;
          const local=cache.get(r.id);
          await persist([{...local,version:data,dirty:local.stamp!==r.stamp}],who);
        });
      }
    }
    const task=run().then(()=>{
      if(active())mode=dirty().some(r=>r.conflict)?'conflict':'cloud';
    }).catch(e=>{
      if(active())mode=['42P01','PGRST205','PGRST202'].includes(e?.code)||e?.message==='schema'?'local':'offline';
    }).finally(()=>{
      if(task!==busy)return;
      busy=null;event();if(again){again=false;sync()}
    });
    busy=task;return task;
  }
  async function resolve(id,useLocal){
    const who=owner();
    await serial(async()=>{
      const local=cache.get(id),remote=local?.conflict;
      if(!remote)return;
      await persist([useLocal?{...local,version:remote.version,conflict:null,stamp:uuid()}:{...remote,owner:who}],who);
    });
    event();sync();
  }
  window.addEventListener('nacas-session-end',()=>{epoch++;scope='';cache.clear();busy=null;mode='idle';again=false});
  window.addEventListener('online',()=>sync());
  document.addEventListener('visibilitychange',()=>{if(!document.hidden&&scope)sync()});
  setInterval(()=>{if(scope&&mode==='cloud'&&!busy&&!document.hidden)sync()},180000);
  return {all,get,write,save:v=>write([v]),remove:r=>write([{...r,removed:true}]),init,sync,resolve,
    status:()=>mode,conflicts:()=>dirty().filter(r=>r.conflict),pending:()=>dirty().length};
})();
