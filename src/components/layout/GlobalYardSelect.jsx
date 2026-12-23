import { useEffect, useState } from "react";
import { Warehouse } from "lucide-react";
import { api, getApiError } from "../../lib/api";
import { getSelectedYard, setSelectedYard } from "../../lib/yardSelection";
export default function GlobalYardSelect({ enabled }) {
  const [yards,setYards]=useState([]); const [loading,setLoading]=useState(true); const [error,setError]=useState(""); const [attempt,setAttempt]=useState(0);
  const selected=getSelectedYard();
  useEffect(() => {
    if (!enabled) return;
    const controller=new AbortController();
    const load=()=>{ setLoading(true); setError(""); api.get("/client/yards",{signal:controller.signal}).then(({data})=>{if(controller.signal.aborted)return;const next=data.yards||[];setYards(next);if(selected && !next.some(y=>y.id===selected))setSelectedYard("");}).catch(err=>{if(!controller.signal.aborted)setError(getApiError(err));}).finally(()=>{if(!controller.signal.aborted)setLoading(false);}); };
    load(); const refresh=event=>{if(event.detail?.type?.startsWith("booking:") || event.detail?.type?.startsWith("yard:"))load();};window.addEventListener("otli:realtime",refresh);return()=>{controller.abort();window.removeEventListener("otli:realtime",refresh);};
  },[enabled,selected,attempt]);
  if(!enabled)return null;
  return <div className="ot-yard-selector"><Warehouse size={17} aria-hidden="true"/><label className="sr-only" htmlFor="client-global-yard">Filter my records by yard</label><select id="client-global-yard" value={selected} onChange={e=>setSelectedYard(e.target.value)} disabled={loading&&!yards.length} title="Filters your existing bookings. New bookings are assigned a yard by administrators."><option value="">All Yards</option>{selected&&!yards.some(y=>y.id===selected)&&<option value={selected}>Selected yard</option>}{yards.map(y=><option key={y.id} value={y.id}>{y.name}</option>)}</select>{error&&<button type="button" title={error} className="text-xs text-red-700 underline" onClick={()=>setAttempt(n=>n+1)}>Retry yards</button>}</div>;
}
