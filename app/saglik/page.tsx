export const dynamic = "force-dynamic";

type HealthPayload={ok?:boolean;database?:boolean;lastDataAt?:string|null;lastBackupAt?:string|null;backupScheduleConfigured?:boolean;latencyMs?:number;error?:string};
type Check={ok:boolean;ms:number;data?:HealthPayload};

async function ping(url:string):Promise<Check>{
 const t=Date.now();
 try{
  const controller=new AbortController();
  const timer=setTimeout(()=>controller.abort(),8000);
  const r=await fetch(url,{cache:"no-store",signal:controller.signal,headers:{"Cache-Control":"no-cache"}});
  clearTimeout(timer);
  let data:HealthPayload|undefined;
  try{data=await r.json()}catch{}
  return {ok:r.ok&&data?.ok!==false,ms:Date.now()-t,data};
 }catch{
  return {ok:false,ms:Date.now()-t};
 }
}

const systems=[
 {key:"trafo",name:"Trafo Değişimi",url:"https://balikesir-trafo-degisimi.vercel.app",health:"https://balikesir-trafo-degisimi.vercel.app/api/health",dbLabel:"Supabase",backup:"Ayın 1 ve 15’i · 08:30",tone:"#2563eb",soft:"#eff6ff",border:"#bfdbfe"},
 {key:"scada",name:"SCADA Saha Kontrol",url:"https://scada-saha-kontrol-vercel.vercel.app",health:"https://scada-saha-kontrol-vercel.vercel.app/api/health",dbLabel:"Supabase",backup:"Ayın 1 ve 15’i · 03:00",tone:"#059669",soft:"#ecfdf5",border:"#a7f3d0"},
 {key:"teyit",name:"Görüntülü Teyit",url:"https://goruntulu-teyit-v1.vercel.app",health:"https://goruntulu-teyit-v1.vercel.app/api/version",dbLabel:"Supabase",backup:"Ayın 1 ve 15’i · 03:00",tone:"#7c3aed",soft:"#f5f3ff",border:"#ddd6fe"},
 {key:"portal",name:"Sistem İşletme Portalı",url:"https://sistem-isletme-portal.vercel.app",health:"https://sistem-isletme-portal.vercel.app/api/health",dbLabel:"Neon PG",backup:"Ayın 1 ve 15’i · 03:30",tone:"#d97706",soft:"#fffbeb",border:"#fde68a"}
] as const;

type AppKey = (typeof systems)[number]["key"];

function AppIcon({appKey}:{appKey:AppKey}){
 if(appKey==="trafo"){
  return <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><path d="M13 2 3 14h9l-1 8 10-12h-9l1-8z"/></svg>;
 }
 if(appKey==="scada"){
  return <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round"><rect x="2" y="3" width="20" height="14" rx="2"/><path d="M8 21h8M12 17v4M6 11l3-3 3 3 4-4"/></svg>;
 }
 if(appKey==="teyit"){
  return <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round"><path d="m16 13 5.223 3.482a.5.5 0 0 0 .777-.416V7.87a.5.5 0 0 0-.752-.432L16 10.5"/><rect x="2" y="6" width="14" height="12" rx="2"/></svg>;
 }
 return <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="3" width="18" height="18" rx="3"/><path d="M3 9h18M9 21V9"/></svg>;
}

function fmtDate(v?:string|null){
 if(!v)return "Henüz yok";
 try{return new Date(v).toLocaleString("tr-TR",{timeZone:"Europe/Istanbul",day:"2-digit",month:"2-digit",year:"numeric",hour:"2-digit",minute:"2-digit"})}catch{return v}
}
function age(v?:string|null){
 if(!v)return null;
 const n=Date.now()-new Date(v).getTime();
 if(!Number.isFinite(n))return null;
 const h=Math.max(0,Math.floor(n/3600000));
 if(h<1)return "yeni";
 if(h<24)return `${h} sa önce`;
 return `${Math.floor(h/24)} gün önce`;
}
function backupHealthy(v?:string|null){
 if(!v)return false;
 return Date.now()-new Date(v).getTime()<=17*24*3600000;
}

export default async function Saglik(){
 const rows=await Promise.all(systems.map(async s=>{
  const [app,health]=await Promise.all([ping(s.url),ping(s.health)]);
  const db=health.data?.database===true;
  const backupOk=backupHealthy(health.data?.lastBackupAt);
  const cronOk=health.data?.backupScheduleConfigured===true;
  const healthy=app.ok&&db&&backupOk&&cronOk;
  return {...s,app,health,db,backupOk,cronOk,healthy};
 }));

 const allOk=rows.every(r=>r.healthy);
 const appUp=rows.filter(r=>r.app.ok).length;
 const dbUp=rows.filter(r=>r.db).length;
 const bkUp=rows.filter(r=>r.backupOk).length;
 const checked=new Date().toLocaleString("tr-TR",{timeZone:"Europe/Istanbul",day:"2-digit",month:"2-digit",year:"numeric",hour:"2-digit",minute:"2-digit",second:"2-digit"});
 const issueCount=rows.reduce((n,r)=>n+(!r.app.ok?1:0)+(!r.db?1:0)+(!r.backupOk?1:0)+(!r.cronOk?1:0),0);

 return (
  <div className="shell">
   <header className="topbar">
    <div className="topbarInner">
     <div className="brand">
      <div className="brandBadge" aria-hidden="true">
       <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round"><path d="M22 12h-4l-3 9L9 3l-3 9H2"/></svg>
      </div>
      <div>
       <div className="brandTitle">Sistem Sağlığı</div>
       <div className="brandSub">Balıkesir Sistem İşletme · 4 Uygulama Canlı İzleme</div>
      </div>
     </div>
     <div className="topbarRight">
      <span className={`liveBadge ${allOk?"ok":"bad"}`}>
       <i/>{allOk?`${rows.length}/${rows.length} Sağlıklı`:`${issueCount} Uyarı`}
      </span>
      <a className="backBtn" href="/">← Ana Portal</a>
     </div>
    </div>
   </header>

   <main className="content">
    <section className="statusBar">
     <div className="kpiRow">
      <div className={`kpi ${allOk?"ok":"bad"}`}>
       <span>Genel Durum</span>
       <b>{allOk?"Çalışıyor":"Kontrol"}</b>
      </div>
      <div className={`kpi ${appUp===rows.length?"ok":"bad"}`}>
       <span>Uygulamalar</span>
       <b>{appUp}/{rows.length}</b>
      </div>
      <div className={`kpi ${dbUp===rows.length?"ok":"bad"}`}>
       <span>Veritabanı</span>
       <b>{dbUp}/{rows.length}</b>
      </div>
      <div className={`kpi ${bkUp===rows.length?"ok":"bad"}`}>
       <span>Yedekleme</span>
       <b>{bkUp}/{rows.length}</b>
      </div>
     </div>
     <div className="checkedMeta">
      <span className="checkedLabel">Son kontrol</span>
      <strong>{checked}</strong>
      <a className="refreshBtn" href="/saglik">Yenile</a>
     </div>
    </section>

    <section className="grid">
     {rows.map(r=>{
      const backupAge=age(r.health.data?.lastBackupAt);
      const dbMs=r.health.data?.latencyMs??r.health.ms;
      return (
       <article className="card" key={r.key} style={{"--tone":r.tone,"--soft":r.soft,"--bdr":r.border} as React.CSSProperties}>
        <div className="cardTop">
         <div className="appId">
          <div className="appIcon"><AppIcon appKey={r.key}/></div>
          <div className="appText">
           <h2>{r.name}</h2>
           <span>{r.url.replace("https://","")}</span>
          </div>
         </div>
         <span className={`statePill ${r.healthy?"ok":"bad"}`}>
          <i/>{r.healthy?"Sağlıklı":"Kontrol"}
         </span>
        </div>

        <div className="metrics">
         <div className="metric">
          <div className="metricHead">
           <span>Uygulama</span>
           <em className={r.app.ok?"mOk":"mBad"}>{r.app.ok?"Aktif":"Hata"}</em>
          </div>
          <strong>{r.app.ok?`${r.app.ms} ms`:"Erişim yok"}</strong>
         </div>

         <div className="metric">
          <div className="metricHead">
           <span>{r.dbLabel}</span>
           <em className={r.db?"mOk":"mBad"}>{r.db?"Bağlı":"Yok"}</em>
          </div>
          <strong>{r.db?`${dbMs} ms`:(r.health.data?.error||"Bağlantı yok")}</strong>
         </div>

         <div className="metric">
          <div className="metricHead">
           <span>Son Veri</span>
           <em className="mInfo">Bilgi</em>
          </div>
          <strong>{fmtDate(r.health.data?.lastDataAt)}</strong>
         </div>

         <div className="metric">
          <div className="metricHead">
           <span>Oto. Yedek</span>
           <em className={r.cronOk?"mOk":"mBad"}>{r.cronOk?"Tanımlı":"Eksik"}</em>
          </div>
          <strong>{r.backup}</strong>
         </div>

         <div className="metric metricWide">
          <div className="metricHead">
           <span>Son Yedek</span>
           <em className={r.backupOk?"mOk":"mBad"}>{r.backupOk?(backupAge||"Güncel"):"Eski / Yok"}</em>
          </div>
          <strong>{fmtDate(r.health.data?.lastBackupAt)}</strong>
         </div>
        </div>

        <div className="cardFoot">
         <span className="planTag">2 haftada bir yedek</span>
         <a className="openBtn" href={r.url} target="_blank" rel="noreferrer">Uygulamayı Aç ↗</a>
        </div>
       </article>
      );
     })}
    </section>

    <p className="footNote">
     Bu ekran canlı erişim, veritabanı yanıtı ve son yedek tarihini kontrol eder. Geri yükleme bütünlüğü ve aylık trafik kotası ayrıca doğrulanmalıdır.
    </p>
   </main>

   <style>{`
    *{box-sizing:border-box}
    body{margin:0;background:#f1f5f9;color:#0f172a;font-family:system-ui,-apple-system,'Segoe UI',Roboto,sans-serif}
    .shell{min-height:100vh;background:#f1f5f9}
    .topbar{position:sticky;top:0;z-index:20;background:#0f172a;color:#fff;border-bottom:1px solid #1e293b;box-shadow:0 4px 16px rgba(15,23,42,.18)}
    .topbarInner{max-width:1280px;margin:0 auto;padding:12px 20px;display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap}
    .brand{display:flex;align-items:center;gap:11px}
    .brandBadge{width:36px;height:36px;border-radius:10px;background:#f59e0b;color:#0f172a;display:grid;place-items:center;flex-shrink:0}
    .brandTitle{font-size:15px;font-weight:800;letter-spacing:-.01em}
    .brandSub{font-size:11px;color:#94a3b8;margin-top:1px}
    .topbarRight{display:flex;align-items:center;gap:10px}
    .liveBadge{display:inline-flex;align-items:center;gap:6px;height:30px;padding:0 11px;border-radius:999px;font-size:11.5px;font-weight:700;border:1px solid transparent}
    .liveBadge i{width:7px;height:7px;border-radius:50%;display:block}
    .liveBadge.ok{background:rgba(16,185,129,.15);border-color:rgba(16,185,129,.35);color:#6ee7b7}
    .liveBadge.ok i{background:#10b981}
    .liveBadge.bad{background:rgba(244,63,94,.16);border-color:rgba(244,63,94,.38);color:#fda4af}
    .liveBadge.bad i{background:#f43f5e}
    .backBtn{display:inline-flex;align-items:center;height:34px;padding:0 12px;border-radius:9px;background:#1e293b;border:1px solid #334155;color:#e2e8f0;font-size:12px;font-weight:600;text-decoration:none}
    .backBtn:hover{background:#334155;color:#fff}

    .content{max-width:1280px;margin:0 auto;padding:18px 20px 32px;display:grid;gap:14px}

    .statusBar{display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap;background:#fff;border:1px solid #e2e8f0;border-radius:13px;padding:10px 14px;box-shadow:0 2px 8px rgba(15,23,42,.04)}
    .kpiRow{display:flex;align-items:center;gap:8px;flex-wrap:wrap}
    .kpi{display:flex;align-items:baseline;gap:7px;padding:6px 11px;border-radius:9px;background:#f8fafc;border:1px solid #e2e8f0}
    .kpi span{font-size:11px;font-weight:600;color:#64748b}
    .kpi b{font-size:13px;font-weight:800}
    .kpi.ok b{color:#059669}
    .kpi.bad b{color:#dc2626}

    .checkedMeta{display:flex;align-items:center;gap:9px;font-size:12px;color:#475569;flex-wrap:wrap}
    .checkedLabel{color:#64748b;font-size:11px;font-weight:600}
    .checkedMeta strong{color:#0f172a;font-size:12px;font-variant-numeric:tabular-nums}
    .refreshBtn{display:inline-flex;align-items:center;height:30px;padding:0 11px;border-radius:8px;background:#0f172a;color:#fff;text-decoration:none;font-size:11.5px;font-weight:700}
    .refreshBtn:hover{background:#1e293b}

    .grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:14px}
    .card{background:#fff;border:1px solid #e2e8f0;border-top:3px solid var(--tone);border-radius:14px;padding:15px 16px;box-shadow:0 3px 12px rgba(15,23,42,.05);display:flex;flex-direction:column;gap:12px}
    .cardTop{display:flex;align-items:center;justify-content:space-between;gap:10px}
    .appId{display:flex;align-items:center;gap:10px;min-width:0}
    .appIcon{width:38px;height:38px;border-radius:10px;background:var(--soft);border:1px solid var(--bdr);color:var(--tone);display:grid;place-items:center;flex-shrink:0}
    .appText{min-width:0}
    .appText h2{margin:0;font-size:15px;font-weight:800;color:#0f172a;line-height:1.2}
    .appText span{display:block;font-size:11px;color:#64748b;margin-top:2px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}

    .statePill{display:inline-flex;align-items:center;gap:5px;padding:4px 9px;border-radius:999px;font-size:11px;font-weight:700;white-space:nowrap;flex-shrink:0}
    .statePill i{width:6px;height:6px;border-radius:50%;display:block}
    .statePill.ok{background:#ecfdf5;border:1px solid #a7f3d0;color:#065f46}
    .statePill.ok i{background:#10b981}
    .statePill.bad{background:#fef2f2;border:1px solid #fecaca;color:#991b1b}
    .statePill.bad i{background:#ef4444}

    .metrics{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}
    .metric{background:#f8fafc;border:1px solid #e2e8f0;border-radius:10px;padding:9px 11px;display:grid;gap:4px;min-width:0}
    .metricWide{grid-column:span 2}
    .metricHead{display:flex;align-items:center;justify-content:space-between;gap:6px}
    .metricHead span{font-size:11px;font-weight:600;color:#64748b}
    .metricHead em{font-style:normal;font-size:10px;font-weight:800;padding:2px 7px;border-radius:999px;white-space:nowrap}
    .mOk{background:#dcfce7;color:#166534}
    .mBad{background:#fee2e2;color:#991b1b}
    .mInfo{background:#e0f2fe;color:#075985}
    .metric strong{font-size:12.5px;font-weight:700;color:#0f172a;font-variant-numeric:tabular-nums;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}

    .cardFoot{display:flex;align-items:center;justify-content:space-between;gap:8px;padding-top:4px;border-top:1px solid #f1f5f9}
    .planTag{font-size:11px;font-weight:600;color:#64748b}
    .openBtn{display:inline-flex;align-items:center;height:31px;padding:0 12px;border-radius:8px;background:var(--tone);color:#fff;text-decoration:none;font-size:11.5px;font-weight:700;transition:filter 120ms ease}
    .openBtn:hover{filter:brightness(.92)}

    .footNote{margin:0;text-align:center;font-size:11.5px;color:#64748b;line-height:1.5}

    @media(max-width:960px){
     .grid{grid-template-columns:1fr}
    }
    @media(max-width:600px){
     .topbarInner,.content{padding-left:12px;padding-right:12px}
     .metrics{grid-template-columns:1fr}
     .metricWide{grid-column:span 1}
     .checkedMeta{width:100%;justify-content:space-between}
    }
   `}</style>
  </div>
 );
}
