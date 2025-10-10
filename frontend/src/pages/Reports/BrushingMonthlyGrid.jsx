import { useEffect, useState } from "react";
import axios from "axios";

export default function BrushingMonthlyGrid({ classLevel="บริบาล 2", year=2025, month=10 }) {
  const [data,setData] = useState({ days: [], rows: [] });
  const [loading,setLoading] = useState(true);
  const [error,setError] = useState("");

  useEffect(()=>{
    (async()=>{
      try{
        const r = await axios.get("http://localhost:8000/api/brushing/monthly-grid", {
          params: { class: classLevel, year, month }
        });
        setData(r.data);
      }catch(e){
        setError(e?.response?.data?.message || e.message || "Error");
      }finally{
        setLoading(false);
      }
    })();
  }, [classLevel,year,month]);

  if (loading) return <div>Loading…</div>;
  if (error)   return <div style={{color:'red'}}>Error: {error}</div>;

  const { days, rows } = data;

  return (
    <div style={{overflowX:'auto'}}>
      <table className="table table-sm">
        <thead>
          <tr>
            <th>#</th>
            <th>ชื่อ</th>
            {days.map((d,i)=><th key={i}>{new Date(d).getDate()}</th>)}
            <th>รวม(✅)</th>
            <th>ไม่แปรง(❌)</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r,idx)=>(
            <tr key={r.student_id}>
              <td>{idx+1}</td>
              <td>{r.name}</td>
              {r.days.map((v,i)=><td key={i} style={{textAlign:'center'}}>{v? '✅':'—'}</td>)}
              <td>{r.brushed}</td>
              <td>{r.missed}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
