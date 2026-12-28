"use client";
import {FormEvent,useEffect,useState} from "react";

const SB_URL="https://uxbhhkoxcayjkbsxfabk.supabase.co";
const SB_KEY="sb_publishable_IvnK60RCaP2upVGhyijtCA_tkPOvocY";

type Health={reachable?:boolean;database?:boolean;lastBackupAt?:string|null;error?:string};
type Systems={trafo?:Health;scada?:Health;teyit?:Health;portal?:Health};
type Key="trafo"|"scada"|"teyit"|"portal";
type Session={email:string;token:string};
type Backup={name:string;path:string;created_at?:string|null;updated_at?:string|null;size?:number|null};

const meta={
  trafo:{name:"Trafo Değişimi",url:"https://balikesir-trafo-degisimi.vercel.app",tone:"#2563eb",soft:"#eff6ff",border:"#bfdbfe"},
  scada:{name:"SCADA Saha Kontrol",url:"https://scada-saha-kontrol-vercel.vercel.app",tone:"#059669",soft:"#ecfdf5",border:"#a7f3d0"},
  teyit:{name:"Görüntülü Teyit",url:"https://goruntulu-teyit-v1.vercel.app",tone:"#7c3aed",soft:"#f5f3ff",border:"#ddd6fe"},
  portal:{name:"Sistem İşletme Portalı",url:"https://sistem-isletme-portal.vercel.app",tone:"#d97706",soft:"#fffbeb",border:"#fde68a"}
} as const;

function AppIcon({appKey}:{appKey:Key}){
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

async function loginAdmin(email:string,password:string):Promise<Session>{
  const r=await fetch(`${SB_URL}/auth/v1/token?grant_type=password`,{
    method:"POST",
    headers:{apikey:SB_KEY,"Content-Type":"application/json"},
    body:JSON.stringify({email,password})
  });
  const d=await r.json().catch(()=>({}));
  if(!r.ok||!d.access_token||!d.user?.id)throw new Error(d?.error_description||d?.msg||"Giriş başarısız.");
  const p=await fetch(`${SB_URL}/rest/v1/app_users?id=eq.${encodeURIComponent(d.user.id)}&select=role,email`,{
    headers:{apikey:SB_KEY,Authorization:`Bearer ${d.access_token}`},
    cache:"no-store"
  });
  const rows=await p.json().catch(()=>[]);
  if(!p.ok||!Array.isArray(rows)||rows[0]?.role!=="admin")throw new Error("Bu bölüm yalnızca admin kullanıcılar içindir.");
  return {email:String(rows[0]?.email||d.user.email||email),token:String(d.access_token)};
}

function fmt(v?:string|null){
  if(!v)return "Henüz yok";
  try{
    return new Date(v).toLocaleString("tr-TR",{
      timeZone:"Europe/Istanbul",
      day:"2-digit",
      month:"2-digit",
      year:"numeric",
      hour:"2-digit",
      minute:"2-digit"
    });
  }catch{return v}
}

function fmtSize(n?:number|null){
  if(!n||!Number.isFinite(n)||n<=0)return "";
  if(n<1024)return `${n} B`;
  if(n<1024*1024)return `${Math.round(n/1024)} KB`;
  return `${(n/(1024*1024)).toFixed(1)} MB`;
}

export default function Kurtarma(){
  const [email,setEmail]=useState("");
  const [password,setPassword]=useState("");
  const [session,setSession]=useState<Session|null>(null);
  const [systems,setSystems]=useState<Systems>({});
  const [selected,setSelected]=useState<Key|null>(null);
  const [backups,setBackups]=useState<Partial<Record<Key,Backup[]>>>({});
  const [busy,setBusy]=useState(false);
  const [msg,setMsg]=useState("");
  const [success,setSuccess]=useState("");

  async function load(){
    try{
      const r=await fetch("/api/kurtarma-durum",{cache:"no-store"});
      const d=await r.json();
      setSystems(d.systems||{});
    }catch{
      setMsg("Servis bilgileri alınamadı.");
    }
  }

  useEffect(()=>{if(session)void load()},[session]);

  async function connect(e:FormEvent){
    e.preventDefault();
    setBusy(true);
    setMsg("");
    try{
      setSession(await loginAdmin(email.trim(),password));
      setPassword("");
    }catch(e:any){
      setMsg(e.message);
    }finally{
      setBusy(false);
    }
  }

  async function list(key:Key){
    if(!session)return;
    setBusy(true);
    setMsg("");
    try{
      const r=await fetch(`/api/kurtarma-yedek?app=${key}`,{
        headers:{Authorization:`Bearer ${session.token}`},
        cache:"no-store"
      });
      const d=await r.json();
      if(!r.ok)throw new Error(d.error||"Yedekler alınamadı.");
      setBackups(x=>({...x,[key]:d.backups||[]}));
    }catch(e:any){
      setMsg(e.message);
    }finally{
      setBusy(false);
    }
  }

  async function choose(key:Key){
    if(selected===key)return setSelected(null);
    setSelected(key);
    await list(key);
  }

  async function restore(key:Key,b:Backup){
    if(!session||!confirm(`${meta[key].name} “${b.name}” yedeğine geri yüklensin mi? İşlem öncesi güvenlik yedeği alınır.`))return;
    setBusy(true);
    setMsg("");
    setSuccess("");
    try{
      const r=await fetch("/api/kurtarma-yedek",{
        method:"POST",
        headers:{Authorization:`Bearer ${session.token}`,"Content-Type":"application/json"},
        body:JSON.stringify({app:key,action:"restore",path:b.path,confirm:"GERI YUKLE"})
      });
      const d=await r.json();
      if(!r.ok)throw new Error(d.error||"Geri yükleme başarısız.");
      setSuccess(`${meta[key].name} başarıyla geri yüklendi.`);
      await Promise.all([list(key),load()]);
    }catch(e:any){
      setMsg(e.message);
    }finally{
      setBusy(false);
    }
  }

  const items=(Object.keys(meta) as Key[]).map(key=>({key,...meta[key],data:systems[key]}));

  return (
    <div className="shell">
      <header className="topbar">
        <div className="topbarInner">
          <div className="brand">
            <div className="brandBadge" aria-hidden="true">
              <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>
            </div>
            <div>
              <div className="brandTitle">Acil Kurtarma Merkezi</div>
              <div className="brandSub">Balıkesir Sistem İşletme · 4 Uygulama Yedek ve Geri Yükleme</div>
            </div>
          </div>
          <div className="topbarRight">
            {session && (
              <div className="adminPill">
                <span className="adminTag">ADMIN</span>
                <span className="adminMail">{session.email}</span>
                <button className="logoutBtn" type="button" onClick={()=>{setSession(null);setSelected(null)}}>Çıkış</button>
              </div>
            )}
            <a className="backBtn" href="/">← Ana Portal</a>
          </div>
        </div>
      </header>

      <main className="content">
        {!session ? (
          <section className="loginWrap">
            <div className="loginCard">
              <div className="loginHead">
                <div className="loginIcon" aria-hidden="true">
                  <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>
                </div>
                <div>
                  <h1>Yönetici Doğrulaması</h1>
                  <p>Trafo, SCADA, Görüntülü Teyit ve Portal yedek işlemleri yalnızca admin kullanıcılar içindir.</p>
                </div>
              </div>
              <form className="loginForm" onSubmit={connect}>
                <label className="field">
                  <span>Yönetici e-postası</span>
                  <input type="email" required autoComplete="username" placeholder="ad.soyad@uludagenerji.com.tr" value={email} onChange={e=>setEmail(e.target.value)}/>
                </label>
                <label className="field">
                  <span>Şifre</span>
                  <input type="password" required autoComplete="current-password" placeholder="••••••••" value={password} onChange={e=>setPassword(e.target.value)}/>
                </label>
                <button className="primaryBtn" disabled={busy}>{busy?"Doğrulanıyor…":"Admin Girişi"}</button>
              </form>
              {msg && <div className="banner err" role="alert">{msg}</div>}
            </div>
          </section>
        ) : (
          <>
            {msg && <div className="banner err" role="alert">{msg}</div>}
            {success && <div className="banner ok" role="status">{success}</div>}

            <section className="grid">
              {items.map(x=>{
                const isOpen=selected===x.key;
                const svcOk=Boolean(x.data?.reachable);
                const dbOk=Boolean(x.data?.database);
                return (
                  <button
                    key={x.key}
                    type="button"
                    className={`card ${isOpen?"selected":""}`}
                    style={{"--tone":x.tone,"--soft":x.soft,"--bdr":x.border} as React.CSSProperties}
                    onClick={()=>void choose(x.key)}
                  >
                    <div className="cardTop">
                      <div className="appId">
                        <div className="appIcon"><AppIcon appKey={x.key}/></div>
                        <div className="appText">
                          <h2>{x.name}</h2>
                          <span>{x.url.replace("https://","")}</span>
                        </div>
                      </div>
                      <span className={`togglePill ${isOpen?"open":""}`}>
                        {isOpen?"Kapat ↑":"Yedekleri Aç ↓"}
                      </span>
                    </div>

                    <div className="metaRow">
                      <div className="miniStat">
                        <span>Servis</span>
                        <em className={svcOk?"mOk":"mWarn"}>{svcOk?"Çalışıyor":"Kontrol"}</em>
                      </div>
                      <div className="miniStat">
                        <span>Veritabanı</span>
                        <em className={dbOk?"mOk":"mWarn"}>{dbOk?"Bağlı":"Kontrol"}</em>
                      </div>
                      <div className="miniStat miniWide">
                        <span>Son Yedek</span>
                        <strong>{fmt(x.data?.lastBackupAt)}</strong>
                      </div>
                    </div>
                  </button>
                );
              })}
            </section>

            {selected && (
              <section className="detailCard" style={{"--tone":meta[selected].tone,"--soft":meta[selected].soft,"--bdr":meta[selected].border} as React.CSSProperties}>
                <div className="detailHead">
                  <div className="appId">
                    <div className="appIcon"><AppIcon appKey={selected}/></div>
                    <div>
                      <h2>{meta[selected].name} — Yedek Geçmişi</h2>
                      <p>Geri yükleme başlamadan önce mevcut verinin güvenlik yedeği otomatik alınır.</p>
                    </div>
                  </div>
                  <button className="ghostBtn" type="button" onClick={()=>void list(selected)} disabled={busy}>
                    {busy?"Yükleniyor…":"↻ Yenile"}
                  </button>
                </div>

                <div className="backupList">
                  {(backups[selected]||[]).length ? (
                    (backups[selected]||[]).map(b=>{
                      const sz=fmtSize(b.size);
                      return (
                        <div className="backupRow" key={b.path}>
                          <div className="backupInfo">
                            <strong>{b.name}</strong>
                            <span>
                              {fmt(b.created_at||b.updated_at)}
                              {sz ? ` · ${sz}` : ""}
                            </span>
                          </div>
                          <button className="restoreBtn" type="button" onClick={()=>void restore(selected,b)} disabled={busy}>
                            Geri Yükle
                          </button>
                        </div>
                      );
                    })
                  ) : (
                    <div className="emptyState">
                      {busy?"Yedekler yükleniyor…":"Bu uygulama için listelenecek yedek bulunamadı."}
                    </div>
                  )}
                </div>
              </section>
            )}
          </>
        )}
      </main>

      <style jsx>{`
        .shell{min-height:100vh;background:#f1f5f9;color:#0f172a;font-family:system-ui,-apple-system,'Segoe UI',Roboto,sans-serif}
        .topbar{position:sticky;top:0;z-index:20;background:#0f172a;color:#fff;border-bottom:1px solid #1e293b;box-shadow:0 4px 16px rgba(15,23,42,.18)}
        .topbarInner{max-width:1280px;margin:0 auto;padding:12px 20px;display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap}
        .brand{display:flex;align-items:center;gap:11px}
        .brandBadge{width:36px;height:36px;border-radius:10px;background:#f59e0b;color:#0f172a;display:grid;place-items:center;flex-shrink:0}
        .brandTitle{font-size:15px;font-weight:800;letter-spacing:-.01em}
        .brandSub{font-size:11px;color:#94a3b8;margin-top:1px}
        .topbarRight{display:flex;align-items:center;gap:10px;flex-wrap:wrap}

        .adminPill{display:inline-flex;align-items:center;gap:8px;height:34px;padding:0 6px 0 8px;border-radius:9px;background:#1e293b;border:1px solid #334155}
        .adminTag{font-size:10px;font-weight:800;padding:2px 6px;border-radius:5px;background:#f59e0b;color:#0f172a}
        .adminMail{font-size:12px;color:#e2e8f0;font-weight:500}
        .logoutBtn{height:24px;padding:0 8px;border:0;border-radius:6px;background:#334155;color:#f8fafc;font-size:11px;font-weight:700;cursor:pointer}
        .logoutBtn:hover{background:#ef4444}

        .backBtn{display:inline-flex;align-items:center;height:34px;padding:0 12px;border-radius:9px;background:#1e293b;border:1px solid #334155;color:#e2e8f0;font-size:12px;font-weight:600;text-decoration:none}
        .backBtn:hover{background:#334155;color:#fff}

        .content{max-width:1280px;margin:0 auto;padding:18px 20px 36px;display:grid;gap:14px}

        .loginWrap{display:grid;place-items:center;padding:48px 0}
        .loginCard{width:min(440px,100%);background:#fff;border:1px solid #e2e8f0;border-radius:16px;padding:24px;box-shadow:0 12px 32px rgba(15,23,42,.07);display:grid;gap:16px}
        .loginHead{display:flex;align-items:flex-start;gap:12px}
        .loginIcon{width:40px;height:40px;border-radius:11px;background:#fef3c7;border:1px solid #fde68a;color:#b45309;display:grid;place-items:center;flex-shrink:0}
        .loginHead h1{margin:0;font-size:18px;font-weight:800;color:#0f172a}
        .loginHead p{margin:3px 0 0;font-size:12.5px;color:#64748b;line-height:1.45}
        .loginForm{display:grid;gap:11px}

        .field{display:grid;gap:4px;font-size:11.5px;font-weight:700;color:#475569}
        .field input{height:38px;border:1px solid #cbd5e1;border-radius:9px;padding:0 11px;font:inherit;font-size:13px;font-weight:400;background:#fff;color:#0f172a;box-sizing:border-box}
        .field input:focus{outline:none;border-color:#2563eb;box-shadow:0 0 0 3px rgba(37,99,235,.14)}

        .primaryBtn{height:38px;border:0;border-radius:9px;background:#0f172a;color:#fff;font-size:13px;font-weight:700;cursor:pointer;padding:0 16px}
        .primaryBtn:hover{background:#1e293b}
        .primaryBtn:disabled{opacity:.5;cursor:default}

        .banner{margin:0;padding:10px 13px;border-radius:10px;font-size:12.5px;line-height:1.45;font-weight:500}
        .banner.ok{background:#ecfdf5;border:1px solid #a7f3d0;color:#065f46}
        .banner.err{background:#fef2f2;border:1px solid #fecaca;color:#991b1b}

        .grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:14px}
        .card{background:#fff;border:1px solid #e2e8f0;border-top:3px solid var(--tone);border-radius:14px;padding:15px 16px;text-align:left;cursor:pointer;display:flex;flex-direction:column;gap:12px;box-shadow:0 2px 10px rgba(15,23,42,.04);transition:box-shadow 140ms ease,transform 140ms ease,border-color 140ms ease}
        .card:hover{box-shadow:0 6px 20px rgba(15,23,42,.09);transform:translateY(-1px)}
        .card.selected{box-shadow:0 0 0 2px var(--tone),0 8px 24px rgba(15,23,42,.1);border-color:var(--tone)}

        .cardTop{display:flex;align-items:center;justify-content:space-between;gap:10px}
        .appId{display:flex;align-items:center;gap:10px;min-width:0}
        .appIcon{width:38px;height:38px;border-radius:10px;background:var(--soft);border:1px solid var(--bdr);color:var(--tone);display:grid;place-items:center;flex-shrink:0}
        .appText{min-width:0;text-align:left}
        .appText h2{margin:0;font-size:15px;font-weight:800;color:#0f172a;line-height:1.2}
        .appText span{display:block;font-size:11px;color:#64748b;margin-top:2px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}

        .togglePill{display:inline-flex;align-items:center;padding:5px 10px;border-radius:999px;font-size:11px;font-weight:700;background:#f1f5f9;border:1px solid #e2e8f0;color:#334155;white-space:nowrap;flex-shrink:0}
        .togglePill.open{background:var(--tone);border-color:var(--tone);color:#fff}

        .metaRow{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px;width:100%}
        .miniStat{background:#f8fafc;border:1px solid #e2e8f0;border-radius:9px;padding:8px 10px;display:flex;align-items:center;justify-content:space-between;gap:6px}
        .miniWide{grid-column:span 2}
        .miniStat span{font-size:11px;font-weight:600;color:#64748b}
        .miniStat em{font-style:normal;font-size:10px;font-weight:800;padding:2px 7px;border-radius:999px}
        .mOk{background:#dcfce7;color:#166534}
        .mWarn{background:#fef3c7;color:#92400e}
        .miniStat strong{font-size:12px;font-weight:700;color:#0f172a;font-variant-numeric:tabular-nums}

        .detailCard{background:#fff;border:1px solid #e2e8f0;border-top:3px solid var(--tone);border-radius:14px;overflow:hidden;box-shadow:0 4px 16px rgba(15,23,42,.06)}
        .detailHead{display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap;padding:14px 16px;background:#f8fafc;border-bottom:1px solid #e2e8f0}
        .detailHead h2{margin:0;font-size:14.5px;font-weight:800;color:#0f172a}
        .detailHead p{margin:2px 0 0;font-size:11.5px;color:#64748b}

        .ghostBtn{height:33px;padding:0 12px;border-radius:8px;background:#fff;border:1px solid #cbd5e1;color:#334155;font-size:12px;font-weight:700;cursor:pointer}
        .ghostBtn:hover{background:#f1f5f9}
        .ghostBtn:disabled{opacity:.5;cursor:default}

        .backupList{display:grid}
        .backupRow{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:11px 16px;border-bottom:1px solid #f1f5f9}
        .backupRow:last-child{border-bottom:0}
        .backupRow:hover{background:#f8fafc}
        .backupInfo{min-width:0;display:grid;gap:2px}
        .backupInfo strong{font-size:13px;font-weight:700;color:#0f172a;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-family:ui-monospace,SFMono-Regular,Menlo,monospace}
        .backupInfo span{font-size:11.5px;color:#64748b;font-variant-numeric:tabular-nums}

        .restoreBtn{height:32px;padding:0 13px;border:0;border-radius:8px;background:#0f172a;color:#fff;font-size:12px;font-weight:700;cursor:pointer;white-space:nowrap;flex-shrink:0}
        .restoreBtn:hover{background:#dc2626}
        .restoreBtn:disabled{opacity:.45;cursor:default}

        .emptyState{padding:28px 16px;text-align:center;font-size:13px;color:#64748b}

        @media(max-width:900px){
          .grid{grid-template-columns:1fr}
        }
        @media(max-width:600px){
          .topbarInner,.content{padding-left:12px;padding-right:12px}
          .adminMail{display:none}
          .backupRow{flex-direction:column;align-items:flex-start}
          .restoreBtn{width:100%}
        }
      `}</style>
    </div>
  );
}
