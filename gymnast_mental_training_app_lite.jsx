import React, { useEffect, useMemo, useRef, useState } from "react";

/***************************************************
 * Gymnast Mental Training App Lite (React edition)
 * - Fix for previous parser error: removed raw HTML/doctype.
 * - No external libs; runs in this canvas.
 * - Simulated audio sessions (5 min each) per your request.
 * - LocalStorage with safe fallback.
 * - Basic tests included (open "Utvecklartester").
 ***************************************************/

/********************** Error Boundary **********************/
class ErrorBoundary extends React.Component {
  constructor(props){ super(props); this.state = { hasError:false, error:null }; }
  static getDerivedStateFromError(error){ return { hasError:true, error }; }
  componentDidCatch(error, info){ console.error("Render error:", error, info); }
  render(){
    if (this.state.hasError){
      return (
        <div style={{padding:20, background:'#ffe6df', borderRadius:16, color:'#b00020'}}>
          <h2>Hoppsan! Något gick fel.</h2>
          <p style={{whiteSpace:'pre-wrap'}}>{this.state.error?.message || 'Okänt fel'}</p>
          <button style={styles.btn} onClick={()=>this.setState({hasError:false, error:null})}>Försök igen</button>
        </div>
      );
    }
    return this.props.children;
  }
}

/********************** Helpers **********************/
function safeLocalStorage(){
  try {
    const k = "__test"; window.localStorage.setItem(k, "1"); window.localStorage.removeItem(k); return window.localStorage;
  } catch(e){
    console.warn("localStorage otillgänglig – använder minnesfallback.");
    const mem = new Map();
    return { getItem:(k)=>mem.get(k)||null, setItem:(k,v)=>mem.set(k,v), removeItem:(k)=>mem.delete(k) };
  }
}
const LS = safeLocalStorage();

function useLocalStorage(key, initialValue){
  const [value, setValue] = useState(()=>{ try{ const v = LS.getItem(key); return v? JSON.parse(v) : initialValue; } catch(e){ return initialValue; } });
  useEffect(()=>{ try{ LS.setItem(key, JSON.stringify(value)); } catch(e){} }, [key, value]);
  return [value, setValue];
}

function uid(prefix="id"){ return `${prefix}_${Math.random().toString(36).slice(2)}${Date.now()}`; }
function formatMinSec(total){ const s = Math.max(0, Math.floor(total)); const m = String(Math.floor(s/60)).padStart(2,'0'); const sec = String(s%60).padStart(2,'0'); return `${m}:${sec}`; }
function computeStreak(sessions){ let c=0; for(let i=0;;i++){ const d=new Date(); d.setDate(d.getDate()-i); const iso=d.toISOString().slice(0,10); const mins=sessions.filter(s=> (s.date||"").slice(0,10)===iso).reduce((a,s)=>a+Math.round((s.seconds||0)/60),0); if(mins>=5) c++; else break; } return c; }

/********************** Data **********************/
const AUDIO_TITLES = [
  "Muskulär avslappning",
  "Mental avslappning",
  "Målstyrning",
  "Självförtroende träning",
  "Triggerstyrning",
  "Attitydsträning",
  "Vända negativ inre dialog",
  "Så hanterar du stress och rädsla",
  "Positivt mindset",
  "När du överväger att sluta",
];

/********************** App **********************/
export default function App(){
  const [activeTab, setActiveTab] = useState('ljud');
  const [name, setName] = useLocalStorage('gmtlite_name','');
  const [sessions, setSessions] = useLocalStorage('gmtlite_sessions', []);
  const [journal, setJournal] = useLocalStorage('gmtlite_journal', []);

  const totalMinutes = useMemo(()=> Math.round(sessions.reduce((a,s)=>a+(Number(s.seconds)||0),0)/60), [sessions]);
  const streak = useMemo(()=> computeStreak(sessions), [sessions]);

  const logSession = (payload)=>{
    if(!payload || !payload.type) return;
    const seconds = Math.max(0, Number(payload.seconds)||0);
    const date = payload.date || new Date().toISOString();
    setSessions(s=>[...s, {id: uid('sess'), ...payload, seconds, date}]);
  };

  const hoverUp = (e)=>{ e.currentTarget.style.transform='translateY(-1px)'; e.currentTarget.style.boxShadow='0 10px 18px rgba(255,143,112,0.18)'; };
  const hoverDown = (e)=>{ e.currentTarget.style.transform='none'; e.currentTarget.style.boxShadow='0 6px 14px rgba(255,143,112,0.12)'; };

  return (
    <div style={styles.page}>
      <header style={styles.header}>
        <div>
          <h1 style={{margin:0}}>Mental träning för gymnaster — Lite</h1>
          <p style={{margin:'6px 0 0', color:'#555'}}>Hej {name||'gymnast'}!</p>
        </div>
        <input
          style={styles.input}
          value={name}
          placeholder="Ditt namn (valfritt)"
          onChange={(e)=>setName(e.target.value)}
          onMouseEnter={hoverUp}
          onMouseLeave={hoverDown}
        />
      </header>

      <nav style={styles.tabs}>
        {[
          ['ovningar','Övningar'],
          ['ljud','Ljud'],
          ['journal','Journal'],
          ['statistik','Statistik'],
        ].map(([key,label])=> (
          <button key={key} onClick={()=>setActiveTab(key)} style={{...styles.tabBtn, ...(activeTab===key?styles.tabBtnActive:{})}} onMouseEnter={hoverUp} onMouseLeave={hoverDown}>{label}</button>
        ))}
      </nav>

      <main>
        <ErrorBoundary>
          {activeTab==='ovningar' && <Exercises onLogSession={logSession} />}
          {activeTab==='ljud' && <AudioTab onLogSession={logSession} />}
          {activeTab==='journal' && <JournalTab journal={journal} setJournal={setJournal} />}
          {activeTab==='statistik' && <StatsTab sessions={sessions} totalMinutes={totalMinutes} streak={streak} />}
        </ErrorBoundary>
      </main>

      <footer style={{textAlign:'center', fontSize:12, color:'#666', marginTop:24}}>All data lagras lokalt i din webbläsare.</footer>

      <DevTests />
    </div>
  );
}

/********************** Sections **********************/
function Exercises({ onLogSession }){
  return (
    <section style={styles.card}>
      <h3 style={styles.cardTitle}>Övningar</h3>
      <p className="muted" style={styles.muted}>Här kan du lägga till andning, visualisering och självprat vid behov.</p>
      <button style={{...styles.btn, ...styles.btnPrimary}} onClick={()=> onLogSession({type:'Övning – snabb', seconds:60, date:new Date().toISOString()})}>Logga snabbövning (1 min)</button>
    </section>
  );
}

function AudioTab({ onLogSession }){
  return (
    <section>
      <div style={styles.grid}>
        {AUDIO_TITLES.map((t, idx)=> (
          <div key={idx} style={styles.card}>
            <h3 style={styles.cardTitle}>{t}</h3>
            <p style={styles.muted}>Ca 5 minuter guidad övning (simulerad).</p>
            <button style={{...styles.btn, ...styles.btnPrimary}} onClick={()=> onLogSession({ type:`Ljud: ${t}`, seconds:300, date:new Date().toISOString() })}>Spela (simulera & logga)</button>
          </div>
        ))}
      </div>
    </section>
  );
}

function JournalTab({ journal, setJournal }){
  const [text, setText] = useState("");
  const save = ()=>{ if(!text.trim()) return; setJournal(j=> [{id:uid('jnl'), date:new Date().toISOString(), text:text.trim()}, ...j]); setText(""); };
  return (
    <section>
      <div style={styles.card}>
        <h3 style={styles.cardTitle}>Ny anteckning</h3>
        <textarea rows={4} value={text} onChange={(e)=>setText(e.target.value)} placeholder="Vad gick bra? Vad tar jag med mig?" style={styles.textarea} />
        <div style={{marginTop:8}}>
          <button style={{...styles.btn, ...styles.btnPrimary}} onClick={save}>Spara</button>
        </div>
      </div>
      <div style={styles.grid}>
        {journal.length===0 && <div style={styles.card}>Inga anteckningar ännu.</div>}
        {journal.map(e=> (
          <div key={e.id} style={styles.card}>
            <div style={{display:'flex', justifyContent:'space-between', alignItems:'center'}}>
              <strong>{new Date(e.date).toLocaleString()}</strong>
              <span style={{fontSize:12, background:'#eee', padding:'2px 6px', borderRadius:6}}>Journal</span>
            </div>
            <p style={{whiteSpace:'pre-wrap'}}>{e.text}</p>
          </div>
        ))}
      </div>
    </section>
  );
}

function StatsTab({ sessions, totalMinutes, streak }){
  const recent = [...sessions].reverse().slice(0,50);
  const days = useMemo(()=>{
    const map={};
    sessions.forEach(s=>{ const d=(s.date||"").slice(0,10); map[d]=(map[d]||0)+Math.round((Number(s.seconds)||0)/60); });
    const arr=[]; for(let i=13;i>=0;i--){ const d=new Date(); d.setDate(d.getDate()-i); const iso=d.toISOString().slice(0,10); arr.push({date:iso.slice(5), min: map[iso]||0}); }
    return arr;
  }, [sessions]);

  return (
    <section>
      <div style={styles.grid}>
        <div style={styles.card}>
          <h3 style={styles.cardTitle}>Översikt</h3>
          <div style={{display:'flex', justifyContent:'space-between'}}>
            <div><div style={styles.muted}>Totalt</div><div style={{fontSize:22}}>{totalMinutes} min</div></div>
            <div><div style={styles.muted}>Streak</div><div style={{fontSize:22}}>{streak} dagar</div></div>
          </div>
          <div style={{marginTop:10}}>
            <div style={styles.muted}>Senaste 14 dagar (minuter/dag)</div>
            <div style={{display:'grid', gridTemplateColumns:'repeat(14, 1fr)', gap:4, alignItems:'end', height:80, marginTop:6}}>
              {days.map((d,i)=> <div key={i} title={`${d.date}: ${d.min} min`} style={{background:'#ffc1b0', height:`${Math.min(100, d.min*5)}%`, borderRadius:6}} />)}
            </div>
            <div style={{display:'grid', gridTemplateColumns:'repeat(14, 1fr)', gap:4, fontSize:10, color:'#555', marginTop:4}}>
              {days.map((d,i)=> <div key={i} style={{textAlign:'center'}}>{d.date.slice(2)}</div>)}
            </div>
          </div>
        </div>

        <div style={styles.card}>
          <h3 style={styles.cardTitle}>Passhistorik</h3>
          {recent.length===0 && <div style={styles.muted}>Inga pass loggade ännu.</div>}
          {recent.length>0 && (
            <div style={{overflowX:'auto'}}>
              <table style={{width:'100%', borderCollapse:'collapse'}}>
                <thead>
                  <tr>
                    <th style={styles.th}>Datum</th>
                    <th style={styles.th}>Typ</th>
                    <th style={styles.th}>Tid</th>
                  </tr>
                </thead>
                <tbody>
                  {recent.map(s=> (
                    <tr key={s.id}>
                      <td style={styles.td}>{new Date(s.date).toLocaleString()}</td>
                      <td style={styles.td}>{s.type}</td>
                      <td style={styles.td}>{Math.round((Number(s.seconds)||0)/60)} min</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}

/********************** Tests **********************/
function DevTests(){
  const [results, setResults] = useState([]);
  useEffect(()=>{
    const r=[]; const assert=(name, cond)=> r.push({name, pass: !!cond});
    // formatMinSec
    assert('formatMinSec(0) === 00:00', formatMinSec(0)==='00:00');
    assert('formatMinSec(59) === 00:59', formatMinSec(59)==='00:59');
    assert('formatMinSec(60) === 01:00', formatMinSec(60)==='01:00');
    assert('formatMinSec(125) === 02:05', formatMinSec(125)==='02:05');
    // uid uniqueness
    const ids=new Set(Array.from({length:100},()=>uid('t'))); assert('uid unique 100', ids.size===100);
    // computeStreak
    const today=new Date(); const iso=(d)=>d.toISOString(); const addDays=(n)=>{const d=new Date(); d.setDate(d.getDate()+n); return d;};
    assert('streak none = 0', computeStreak([])===0);
    assert('streak today 5min = 1', computeStreak([{date:iso(today), seconds:300}])===1);
    assert('streak 2 days = 2', computeStreak([{date:iso(today), seconds:300},{date:iso(addDays(-1)), seconds:300}])===2);
    assert('streak yesterday only = 0', computeStreak([{date:iso(addDays(-1)), seconds:300}])===0);
    assert('streak today 4min = 0', computeStreak([{date:iso(today), seconds:240}])===0);
    setResults(r); console.table(r.map(x=>({test:x.name, pass:x.pass})));
  },[]);
  return (
    <details style={{marginTop:16}}>
      <summary style={{cursor:'pointer'}}>Utvecklartester (klicka för att visa)</summary>
      <ul>
        {results.map((t,i)=>(<li key={i} style={{color:t.pass?'green':'red'}}>{t.pass?'✔':'✖'} {t.name}</li>))}
      </ul>
    </details>
  );
}

/********************** Styles **********************/
const styles = {
  page: { maxWidth: 1000, margin:'0 auto', padding:20, fontFamily:'SF Pro Rounded, Nunito, Poppins, ui-sans-serif, system-ui, -apple-system, Segoe UI, Roboto, Helvetica, Arial, sans-serif', color:'#1a1124', background:'radial-gradient(1200px 600px at -10% -10%, #fff3ef, transparent 60%), radial-gradient(1000px 500px at 110% 10%, #f7f4ff, transparent 60%)' },
  header: { display:'flex', justifyContent:'space-between', alignItems:'center', gap:12, marginBottom:16, padding:14, borderRadius:24, background:'linear-gradient(180deg, rgba(255,255,255,0.92), rgba(255,255,255,0.72))', boxShadow:'0 8px 24px rgba(255, 143, 112, 0.12)', backdropFilter:'blur(6px)' },
  input: { padding:12, border:'1px solid rgba(255,143,112,0.25)', borderRadius:999, minWidth:220, outline:'none', background:'#fff', boxShadow:'0 2px 8px rgba(255,143,112,0.10)', transition:'box-shadow .2s, transform .08s' },
  tabs: { display:'flex', gap:8, flexWrap:'wrap', marginBottom:12 },
  tabBtn: { padding:'10px 16px', border:'1px solid rgba(255,143,112,0.20)', borderRadius:999, background:'linear-gradient(180deg, rgba(255,255,255,0.95), rgba(255,255,255,0.8))', cursor:'pointer', boxShadow:'0 6px 14px rgba(255,143,112,0.12)', transition:'transform .08s ease, box-shadow .2s ease' },
  tabBtnActive: { background:'linear-gradient(180deg, #ffd8cc, #ffc1b0)', color:'#1a1124', borderColor:'#ffc1b0' },
  card: { border:'1px solid rgba(255,143,112,0.18)', borderRadius:28, padding:16, background:'linear-gradient(180deg, rgba(255,255,255,0.95), rgba(255,255,255,0.85))', boxShadow:'0 12px 28px rgba(118, 92, 255, 0.08), 0 4px 10px rgba(255,143,112,0.10)', backdropFilter:'blur(8px)' },
  cardTitle: { marginTop:0, marginBottom:8, letterSpacing:0.2, fontWeight:700 },
  btn: { padding:'10px 14px', border:'1px solid rgba(255,143,112,0.25)', borderRadius:999, background:'linear-gradient(180deg, rgba(255,255,255,0.98), rgba(255,255,255,0.86))', cursor:'pointer', boxShadow:'0 6px 14px rgba(255,143,112,0.12)', transition:'transform .08s ease, box-shadow .2s ease' },
  btnPrimary: { background:'linear-gradient(180deg, #ffb199, #ff8f70)', color:'#fff', borderColor:'#ff8f70' },
  muted: { color:'#6a6472', fontSize:12 },
  textarea: { width:'100%', padding:12, border:'1px solid rgba(255,143,112,0.25)', borderRadius:16, background:'#fff' },
  grid: { display:'grid', gridTemplateColumns:'repeat(auto-fit, minmax(260px, 1fr))', gap:16 },
  th: { textAlign:'left', borderBottom:'1px solid rgba(255,143,112,0.25)', padding:'8px 6px' },
  td: { borderTop:'1px solid rgba(255,143,112,0.18)', padding:'6px' }
};

// Named export if needed externally
export { ErrorBoundary };
