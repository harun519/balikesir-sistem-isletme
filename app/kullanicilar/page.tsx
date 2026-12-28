'use client';
import {FormEvent,useEffect,useRef,useState} from 'react';
import {accountLabel,PasswordAccount,updateAccountPasswords} from './password-actions';

type Role='admin'|'editor'|'viewer';
type Choice=Role|'none';
type Shared={id:string;email:string;trafoRole:Role|null;scadaRole:Role|null;trafoManaged?:boolean;scadaManaged?:boolean};
type Teyit={id:string;email:string;role:Role|null};
type PortalUser={id:string;email:string;role:Role|null;active?:boolean};
type Roles={trafo:Choice;scada:Choice;teyit:Choice;portal:Choice};

const URLS={
  shared:'https://uxbhhkoxcayjkbsxfabk.supabase.co',
  teyit:'https://xyphsavbyhpwkcwmvzgw.supabase.co'
};
const KEYS={
  shared:'sb_publishable_IvnK60RCaP2upVGhyijtCA_tkPOvocY',
  teyit:'sb_publishable_8rhIC0pw3RUGClrdA_etLA_3FK0zzLJ'
};

const label=(r:Choice)=>({admin:'Yönetici',editor:'Editör',viewer:'Görüntüleyici',none:'Kapalı'}[r]);
const colLabel=(k:keyof Roles)=>({trafo:'Trafo',scada:'SCADA',teyit:'Teyit',portal:'Portal'}[k]);
const initials=(mail:string)=>{
  const local=(mail.split('@')[0]||'').replace(/[^a-zA-Z0-9._-]/g,'');
  const parts=local.split(/[._-]+/).filter(Boolean);
  if(parts.length>=2)return ((parts[0]?.[0]||'')+(parts[1]?.[0]||'')).toUpperCase();
  return local.slice(0,2).toUpperCase()||'?';
};

function RoleSelect({value,disabled,onChange,name}:{value:Choice;disabled?:boolean;onChange:(v:Choice)=>void;name:string}){
  return (
    <select
      aria-label={name}
      className={`roleSelect role-${value}`}
      value={value}
      disabled={disabled}
      onChange={e=>onChange(e.target.value as Choice)}
    >
      {(['none','viewer','editor','admin'] as Choice[]).map(v=>(
        <option value={v} key={v}>{label(v)}</option>
      ))}
    </select>
  );
}

function PasswordDialog({email,accounts,tokens,onClose}:{email:string;accounts:PasswordAccount[];tokens:{shared:string;teyit:string;portal:string};onClose:(message?:string)=>void}){
  const dialog=useRef<HTMLDialogElement>(null);
  const [nextPassword,setNextPassword]=useState('');
  const [repeat,setRepeat]=useState('');
  const [show,setShow]=useState(false);
  const [saving,setSaving]=useState(false);
  const [error,setError]=useState('');
  const [pending,setPending]=useState(accounts);
  const [updated,setUpdated]=useState<PasswordAccount[]>([]);

  useEffect(()=>{
    const trigger=document.activeElement as HTMLElement|null;
    dialog.current?.showModal();
    return()=>{if(trigger?.isConnected)trigger.focus()};
  },[]);

  function close(){
    if(!saving){
      onClose(
        updated.length
          ?'Şifre güncellendi: '+email+' · '+updated.map(a=>accountLabel(a.target)).join(', ')+(pending.length?'. Tamamlanamayan: '+pending.map(a=>accountLabel(a.target)).join(', ')+'.':'.')
          :undefined
      );
    }
  }

  function editPassword(value:string){
    setNextPassword(value);
    if(updated.length){
      setPending(accounts);
      setUpdated([]);
      setError('Yeni şifreyi değiştirdiğiniz için tüm hesaplar tekrar güncellenecek.');
    }
  }

  async function submit(e:FormEvent){
    e.preventDefault();
    if(saving)return;
    setError('');
    if(nextPassword.length<8){setError('Yeni şifre en az 8 karakter olmalı.');return}
    if(nextPassword!==repeat){setError('Yeni şifre ve tekrarı aynı olmalı.');return}
    setSaving(true);
    try{
      const result=await updateAccountPasswords(pending,nextPassword,tokens);
      const done=[...updated,...result.updated];
      setUpdated(done);
      setPending(result.failed.map(f=>f.account));
      if(!result.failed.length){
        setNextPassword('');
        setRepeat('');
        onClose(email+' kullanıcısının şifresi güncellendi: '+done.map(a=>accountLabel(a.target)).join(', ')+'.');
      }else{
        setError(result.failed.map(f=>accountLabel(f.account.target)+': '+f.error).join(' · '));
      }
    }catch(e:any){
      setError(e.message||'Şifre güncellenemedi.');
    }finally{
      setSaving(false);
    }
  }

  return (
    <dialog ref={dialog} className='pwDialog' aria-labelledby='passwordTitle' onCancel={e=>{e.preventDefault();close()}}>
      <div className='pwHead'>
        <div className='pwHeadLeft'>
          <span className='pwIcon' aria-hidden='true'>
            <svg viewBox='0 0 24 24' width='18' height='18' fill='none' stroke='currentColor' strokeWidth='2.2' strokeLinecap='round' strokeLinejoin='round'><rect x='3' y='11' width='18' height='11' rx='2'/><path d='M7 11V7a5 5 0 0 1 10 0v4'/></svg>
          </span>
          <div>
            <h2 id='passwordTitle'>Şifre Değiştir</h2>
            <p>{email}</p>
          </div>
        </div>
        <button className='pwClose' type='button' disabled={saving} aria-label='Şifre penceresini kapat' onClick={close}>×</button>
      </div>
      <form onSubmit={submit} className='pwBody'>
        <div className='pwSectionLabel'>Güncellenecek hesaplar</div>
        <div className='pwChips'>
          {accounts.map(a=><span key={a.target}>{accountLabel(a.target)}</span>)}
        </div>
        <label className='pwField' htmlFor='adminNewPassword'>
          <span>Yeni şifre</span>
          <input id='adminNewPassword' name='admin-new-password' type={show?'text':'password'} autoComplete='new-password' required minLength={8} disabled={saving} value={nextPassword} onChange={e=>editPassword(e.target.value)} placeholder='En az 8 karakter'/>
        </label>
        <label className='pwField' htmlFor='adminRepeatPassword'>
          <span>Yeni şifre (tekrar)</span>
          <input id='adminRepeatPassword' name='admin-repeat-password' type={show?'text':'password'} autoComplete='new-password' required minLength={8} disabled={saving} value={repeat} onChange={e=>setRepeat(e.target.value)} placeholder='Şifreyi tekrar yazın'/>
        </label>
        <label className='pwShow'>
          <input type='checkbox' checked={show} disabled={saving} onChange={e=>setShow(e.target.checked)}/>
          <span>Şifreleri göster</span>
        </label>
        {!!updated.length && <p className='pwOk' role='status'>Güncellendi: {updated.map(a=>accountLabel(a.target)).join(', ')}.</p>}
        {error && <p className='pwErr' role='alert'>{error}</p>}
        <div className='pwActions'>
          <button className='pwCancel' type='button' disabled={saving} onClick={close}>Vazgeç</button>
          <button className='pwSubmit' type='submit' disabled={saving||!pending.length}>
            {saving?'Güncelleniyor…':updated.length?'Kalanları Yeniden Dene':'Şifreyi Güncelle'}
          </button>
        </div>
      </form>
      <style jsx>{`
        .pwDialog{width:min(460px,calc(100vw - 24px));padding:0;border:1px solid #cbd5e1;border-radius:16px;background:#fff;color:#0f172a;box-shadow:0 24px 60px rgba(15,23,42,.35);overflow:hidden;font-family:system-ui,-apple-system,'Segoe UI',Roboto,sans-serif}
        .pwDialog::backdrop{background:rgba(15,23,42,.62);backdrop-filter:blur(3px)}
        .pwHead{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:16px 20px;background:#0f172a;color:#fff}
        .pwHeadLeft{display:flex;align-items:center;gap:11px;min-width:0}
        .pwIcon{width:34px;height:34px;border-radius:10px;background:#f59e0b;color:#0f172a;display:grid;place-items:center;flex-shrink:0}
        .pwHead h2{margin:0;font-size:15px;font-weight:700}
        .pwHead p{margin:2px 0 0;font-size:12px;color:#94a3b8;overflow-wrap:anywhere}
        .pwClose{width:30px;height:30px;border:0;border-radius:8px;background:#1e293b;color:#cbd5e1;font-size:20px;line-height:1;cursor:pointer;display:grid;place-items:center}
        .pwClose:hover{background:#334155;color:#fff}
        .pwBody{padding:18px 20px;display:grid;gap:12px}
        .pwSectionLabel{font-size:11px;font-weight:700;text-transform:uppercase;letter-spacing:.05em;color:#64748b}
        .pwChips{display:flex;flex-wrap:wrap;gap:6px;margin-top:-4px}
        .pwChips span{padding:4px 9px;border-radius:7px;background:#f1f5f9;border:1px solid #e2e8f0;color:#334155;font-size:11px;font-weight:700}
        .pwField{display:grid;gap:5px;font-size:12px;font-weight:600;color:#334155}
        .pwField input{width:100%;box-sizing:border-box;height:38px;border:1px solid #cbd5e1;border-radius:9px;padding:0 11px;font:inherit;font-size:13px;background:#fff;color:#0f172a}
        .pwField input:focus{outline:none;border-color:#2563eb;box-shadow:0 0 0 3px rgba(37,99,235,.15)}
        .pwShow{display:flex;align-items:center;gap:7px;font-size:12px;color:#475569;cursor:pointer;user-select:none}
        .pwShow input{width:15px;height:15px;margin:0;accent-color:#0f172a}
        .pwErr,.pwOk{margin:0;padding:10px 12px;border-radius:9px;font-size:12px;line-height:1.45;overflow-wrap:anywhere}
        .pwErr{background:#fef2f2;border:1px solid #fecaca;color:#991b1b}
        .pwOk{background:#ecfdf5;border:1px solid #a7f3d0;color:#065f46}
        .pwActions{display:flex;justify-content:flex-end;gap:8px;padding-top:6px;border-top:1px solid #f1f5f9}
        .pwActions button{height:36px;padding:0 14px;border-radius:9px;font-size:12px;font-weight:700;cursor:pointer}
        .pwCancel{background:#fff;border:1px solid #cbd5e1;color:#334155}
        .pwCancel:hover{background:#f8fafc}
        .pwSubmit{background:#0f172a;border:1px solid #0f172a;color:#fff}
        .pwSubmit:hover{background:#1e293b}
        .pwActions button:disabled{opacity:.45;cursor:default}
      `}</style>
    </dialog>
  );
}

export default function Users(){
  const [email,setEmail]=useState('');
  const [password,setPassword]=useState('');
  const [tokens,setTokens]=useState({shared:'',teyit:'',portal:''});
  const [shared,setShared]=useState<Shared[]>([]);
  const [teyit,setTeyit]=useState<Teyit[]>([]);
  const [portalUsers,setPortalUsers]=useState<PortalUser[]>([]);
  const [draft,setDraft]=useState<Record<string,Roles>>({});
  const [busy,setBusy]=useState(false);
  const [notice,setNotice]=useState('');
  const [error,setError]=useState('');
  const [query,setQuery]=useState('');
  const [showNew,setShowNew]=useState(false);
  const [newUser,setNewUser]=useState({email:'',password:'',trafo:'viewer' as Choice,scada:'viewer' as Choice,teyit:'viewer' as Choice,portal:'viewer' as Choice});
  const [passwordUser,setPasswordUser]=useState<string|null>(null);

  const connected=Boolean(tokens.shared||tokens.teyit||tokens.portal);

  function accounts(mail:string):PasswordAccount[]{
    const rows:PasswordAccount[]=[];
    const s=shared.find(x=>x.email===mail);
    const t=teyit.find(x=>x.email===mail);
    const p=portalUsers.find(x=>x.email===mail);
    if(s)rows.push({target:'shared',id:s.id,email:s.email});
    if(t)rows.push({target:'teyit',id:t.id,email:t.email});
    if(p)rows.push({target:'portal',id:p.id,email:p.email});
    return rows;
  }

  async function call(target:'shared'|'teyit'|'portal',token:string,body?:unknown){
    const r=await fetch('/api/merkezi-kullanicilar?target='+target,{
      method:body?'POST':'GET',
      headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},
      body:body?JSON.stringify(body):undefined,
      cache:'no-store'
    });
    const d=await r.json();
    if(!r.ok)throw Error(d?.error||'İşlem başarısız');
    return d;
  }

  async function login(target:'shared'|'teyit'){
    const r=await fetch(URLS[target]+'/auth/v1/token?grant_type=password',{
      method:'POST',
      headers:{apikey:KEYS[target],'Content-Type':'application/json'},
      body:JSON.stringify({email,password})
    });
    const a=await r.json();
    if(!r.ok||!a.access_token)throw Error(a?.error_description||'Giriş başarısız');
    const d=await call(target,a.access_token);
    return{token:a.access_token,users:d.users||[]};
  }

  async function connect(e:FormEvent){
    e.preventDefault();
    setBusy(true);
    setError('');
    setShared([]);
    setTeyit([]);
    setPortalUsers([]);
    setDraft({});
    const next={shared:'',teyit:'',portal:''};
    const notes:string[]=[];
    await Promise.all((['shared','teyit'] as const).map(async target=>{
      try{
        const r=await login(target);
        next[target]=r.token;
        if(target==='shared')setShared(r.users);
        else setTeyit(r.users);
        notes.push((target==='shared'?'Trafo/SCADA':'Teyit')+' bağlandı');
      }catch(e:any){
        notes.push((target==='shared'?'Trafo/SCADA':'Teyit')+': '+e.message);
      }
    }));
    const adminToken=next.shared;
    if(adminToken){
      try{
        const p=await call('portal',adminToken);
        next.portal=adminToken;
        setPortalUsers(p.users||[]);
        notes.push('Portal bağlandı');
      }catch(e:any){
        notes.push('Portal: '+e.message);
      }
    }else{
      notes.push('Portal: Trafo/SCADA admin bağlantısı gerekli');
    }
    setTokens(next);
    setPassword('');
    setNotice(notes.join(' · '));
    setBusy(false);
  }

  const emails=Array.from(new Set([...shared.map(x=>x.email),...teyit.map(x=>x.email),...portalUsers.map(x=>x.email)])).sort((a,b)=>a.localeCompare(b,'tr'));
  const filtered=emails.filter(x=>x.toLowerCase().includes(query.trim().toLowerCase()));

  const saved=(mail:string):Roles=>({
    trafo:shared.find(x=>x.email===mail)?.trafoRole||'none',
    scada:shared.find(x=>x.email===mail)?.scadaRole||'none',
    teyit:teyit.find(x=>x.email===mail)?.role||'none',
    portal:portalUsers.find(x=>x.email===mail)?.role||'none',
  });

  const activeCount=(key:keyof Roles)=>emails.filter(m=>saved(m)[key]!=='none').length;

  function change(mail:string,key:keyof Roles,value:Choice){
    setDraft(d=>{
      const base=d[mail]||saved(mail);
      const next={...base,[key]:value};
      const orig=saved(mail);
      const same=next.trafo===orig.trafo&&next.scada===orig.scada&&next.teyit===orig.teyit&&next.portal===orig.portal;
      if(same){
        const copy={...d};
        delete copy[mail];
        return copy;
      }
      return {...d,[mail]:next};
    });
  }

  async function save(mail:string,roles:Roles,pass=''){
    const failures:string[]=[];
    const ok:string[]=[];
    const before=saved(mail);
    const isNew=!emails.includes(mail);
    const sharedChanged=isNew||pass||roles.trafo!==before.trafo||roles.scada!==before.scada;
    const teyitChanged=isNew||pass||roles.teyit!==before.teyit;
    const portalChanged=isNew||pass||roles.portal!==before.portal;
    if(sharedChanged){
      if(!tokens.shared)failures.push('Trafo/SCADA yönetici bağlantısı yok');
      else try{
        const d=await call('shared',tokens.shared,{action:'save',email:mail,password:pass,trafoRole:roles.trafo==='none'?null:roles.trafo,scadaRole:roles.scada==='none'?null:roles.scada,trafoManaged:true,scadaManaged:true});
        setShared(d.users||[]);
        ok.push('Trafo/SCADA');
      }catch(e:any){failures.push('Trafo/SCADA: '+e.message)}
    }
    if(teyitChanged){
      if(!tokens.teyit)failures.push('Teyit yönetici bağlantısı yok');
      else try{
        const d=await call('teyit',tokens.teyit,{action:'save',email:mail,password:pass,role:roles.teyit==='none'?null:roles.teyit});
        setTeyit(d.users||[]);
        ok.push('Teyit');
      }catch(e:any){failures.push('Teyit: '+e.message)}
    }
    if(portalChanged){
      if(!tokens.portal)failures.push('Portal yönetici bağlantısı yok');
      else try{
        const d=await call('portal',tokens.portal,{action:'save',email:mail,password:pass,role:roles.portal==='none'?null:roles.portal});
        setPortalUsers(d.users||[]);
        ok.push('Portal');
      }catch(e:any){failures.push('Portal: '+e.message)}
    }
    if(failures.length)throw Error(`${mail}: ${ok.length?'Kaydedilen: '+ok.join(', ')+'. ':''}Tamamlanamayan: ${failures.join(' · ')}`);
  }

  async function saveDraft(){
    setBusy(true);
    setError('');
    const done:string[]=[];
    try{
      for(const [mail,roles] of Object.entries(draft)){
        await save(mail,roles);
        done.push(mail);
      }
      setNotice(`${done.length} kullanıcının yetkileri kaydedildi.`);
    }catch(e:any){
      setError(e.message);
    }finally{
      setDraft(d=>Object.fromEntries(Object.entries(d).filter(([mail])=>!done.includes(mail))));
      setBusy(false);
    }
  }

  async function create(e:FormEvent){
    e.preventDefault();
    setBusy(true);
    setError('');
    try{
      const mail=newUser.email.trim().toLowerCase();
      if(emails.includes(mail))throw Error('Bu kullanıcı mevcut. Yetkilerini tablodan düzenleyin.');
      await save(mail,newUser,newUser.password);
      setNotice(`${mail} oluşturuldu.`);
      setNewUser({email:'',password:'',trafo:'viewer',scada:'viewer',teyit:'viewer',portal:'viewer'});
      setShowNew(false);
    }catch(e:any){
      setError(e.message);
    }finally{
      setBusy(false);
    }
  }

  const draftCount=Object.keys(draft).length;

  return (
    <div className='shell'>
      <header className='topbar'>
        <div className='topbarInner'>
          <div className='brand'>
            <div className='brandBadge' aria-hidden='true'>
              <svg viewBox='0 0 24 24' width='18' height='18' fill='none' stroke='currentColor' strokeWidth='2.3' strokeLinecap='round' strokeLinejoin='round'><path d='M13 2L3 14h9l-1 8 10-12h-9l1-8z'/></svg>
            </div>
            <div>
              <div className='brandTitle'>Merkezi Kullanıcı Yönetimi</div>
              <div className='brandSub'>Balıkesir Sistem İşletme · 4 Uygulama Tek Panel</div>
            </div>
          </div>
          <div className='topbarRight'>
            {connected && (
              <div className='connDots' aria-label='Bağlantı durumları'>
                <span className={`dot ${tokens.shared?'on':'off'}`}><i/>Trafo/SCADA</span>
                <span className={`dot ${tokens.teyit?'on':'off'}`}><i/>Teyit</span>
                <span className={`dot ${tokens.portal?'on':'off'}`}><i/>Portal</span>
              </div>
            )}
            <a className='backBtn' href='/'>← Ana Portal</a>
          </div>
        </div>
      </header>

      <main className='content'>
        {!connected ? (
          <section className='loginWrap'>
            <div className='loginCard'>
              <div className='loginHead'>
                <div className='loginIcon' aria-hidden='true'>
                  <svg viewBox='0 0 24 24' width='20' height='20' fill='none' stroke='currentColor' strokeWidth='2.1' strokeLinecap='round' strokeLinejoin='round'><path d='M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2'/><circle cx='9' cy='7' r='4'/><path d='M22 21v-2a4 4 0 0 0-3-3.87'/><path d='M16 3.13a4 4 0 0 1 0 7.75'/></svg>
                </div>
                <div>
                  <h1>Yönetici Girişi</h1>
                  <p>Trafo, SCADA, Görüntülü Teyit ve Portal hesaplarını tek ekrandan yönetin.</p>
                </div>
              </div>
              <form className='loginForm' onSubmit={connect}>
                <label className='field'>
                  <span>Yönetici e-postası</span>
                  <input type='email' required autoComplete='username' placeholder='ad.soyad@uludagenerji.com.tr' value={email} onChange={e=>setEmail(e.target.value)}/>
                </label>
                <label className='field'>
                  <span>Şifre</span>
                  <input type='password' required autoComplete='current-password' placeholder='••••••••' value={password} onChange={e=>setPassword(e.target.value)}/>
                </label>
                <button className='primaryBtn' disabled={busy}>{busy?'Bağlanılıyor…':'Bağlan ve Listele'}</button>
              </form>
              {notice && <p className='statusBox ok'>{notice}</p>}
              {error && <p className='statusBox err' role='alert'>{error}</p>}
            </div>
          </section>
        ) : (
          <>
            <div className='reconnectRow'>
              <form className='miniConnect' onSubmit={connect}>
                <input type='email' required autoComplete='username' aria-label='Yönetici e-postası' placeholder='Yönetici e-postası' value={email} onChange={e=>setEmail(e.target.value)}/>
                <input type='password' required autoComplete='current-password' aria-label='Şifre' placeholder='Şifre' value={password} onChange={e=>setPassword(e.target.value)}/>
                <button className='ghostBtn' disabled={busy}>{busy?'…':'Yenile'}</button>
              </form>
              <div className='statRow'>
                <div className='statChip'><b>{emails.length}</b><span>Kullanıcı</span></div>
                <div className='statChip'><b>{activeCount('trafo')}</b><span>Trafo</span></div>
                <div className='statChip'><b>{activeCount('scada')}</b><span>SCADA</span></div>
                <div className='statChip'><b>{activeCount('teyit')}</b><span>Teyit</span></div>
                <div className='statChip portalChip'><b>{activeCount('portal')}</b><span>Portal</span></div>
              </div>
            </div>

            {notice && <div className='banner ok'>{notice}</div>}
            {error && <div className='banner err' role='alert'>{error}</div>}

            <div className='toolbar'>
              <div className='searchBox'>
                <svg viewBox='0 0 24 24' width='15' height='15' fill='none' stroke='currentColor' strokeWidth='2' strokeLinecap='round' strokeLinejoin='round' aria-hidden='true'><circle cx='11' cy='11' r='8'/><path d='m21 21-4.3-4.3'/></svg>
                <input aria-label='Kullanıcı ara' placeholder='E-posta ile ara...' value={query} onChange={e=>setQuery(e.target.value)}/>
              </div>
              <div className='toolbarRight'>
                <span className={`draftPill ${draftCount>0?'active':''}`}>
                  {draftCount>0?`${draftCount} kişide değişiklik`:'Değişiklik yok'}
                </span>
                {draftCount>0 && (
                  <button className='ghostBtn' type='button' disabled={busy} onClick={()=>setDraft({})}>Vazgeç</button>
                )}
                <button className='saveBtn' type='button' disabled={busy||draftCount===0} onClick={()=>void saveDraft()}>
                  {busy?'Kaydediliyor…':'Kaydet'}
                </button>
                <button className='newToggleBtn' type='button' onClick={()=>setShowNew(v=>!v)}>
                  {showNew?'Formu Kapat':'+ Yeni Kullanıcı'}
                </button>
              </div>
            </div>

            {showNew && (
              <form className='newCard' onSubmit={create}>
                <div className='newCardHead'>Yeni Kullanıcı Oluştur</div>
                <div className='newGrid'>
                  <label className='field'>
                    <span>E-posta</span>
                    <input required type='email' placeholder='ornek@uludagenerji.com.tr' value={newUser.email} onChange={e=>setNewUser({...newUser,email:e.target.value})}/>
                  </label>
                  <label className='field'>
                    <span>İlk Şifre</span>
                    <input required type='password' minLength={8} autoComplete='new-password' placeholder='En az 8 karakter' value={newUser.password} onChange={e=>setNewUser({...newUser,password:e.target.value})}/>
                  </label>
                  {(['trafo','scada','teyit','portal'] as const).map(key=>(
                    <label className='field' key={key}>
                      <span>{colLabel(key)}</span>
                      <RoleSelect name={'Yeni kullanıcı '+colLabel(key)} value={newUser[key]} onChange={v=>setNewUser({...newUser,[key]:v})}/>
                    </label>
                  ))}
                  <div className='newSubmitWrap'>
                    <button className='primaryBtn' disabled={busy}>Oluştur</button>
                  </div>
                </div>
              </form>
            )}

            <div className='tableCard'>
              <div className='tableScroll'>
                <table>
                  <thead>
                    <tr>
                      <th>Kullanıcı</th>
                      <th>Trafo</th>
                      <th>SCADA</th>
                      <th>Görüntülü Teyit</th>
                      <th>Portal</th>
                      <th className='thRight'>Şifre</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filtered.map(mail=>{
                      const value=draft[mail]||saved(mail);
                      const before=saved(mail);
                      const changed=(['trafo','scada','teyit','portal'] as const).filter(k=>value[k]!==before[k]);
                      return (
                        <tr key={mail} className={changed.length?'rowDirty':''}>
                          <th scope='row'>
                            <div className='userCell'>
                              <span className='avatar'>{initials(mail)}</span>
                              <div className='userMeta'>
                                <span className='userMail'>{mail}</span>
                                {changed.length>0 && (
                                  <span className='diffText'>
                                    {changed.map(k=>`${colLabel(k)}: ${label(before[k])} → ${label(value[k])}`).join(' · ')}
                                  </span>
                                )}
                              </div>
                            </div>
                          </th>
                          {(['trafo','scada','teyit','portal'] as const).map(key=>(
                            <td key={key}>
                              <RoleSelect
                                name={mail+' '+colLabel(key)+' rolü'}
                                value={value[key]}
                                disabled={busy||!(key==='teyit'?tokens.teyit:key==='portal'?tokens.portal:tokens.shared)}
                                onChange={v=>change(mail,key,v)}
                              />
                            </td>
                          ))}
                          <td className='tdRight'>
                            <button
                              className='pwBtn'
                              type='button'
                              disabled={busy}
                              aria-label={mail+' şifresini değiştir'}
                              onClick={()=>setPasswordUser(mail)}
                            >
                              <svg viewBox='0 0 24 24' width='13' height='13' fill='none' stroke='currentColor' strokeWidth='2.2' strokeLinecap='round' strokeLinejoin='round' aria-hidden='true'><rect x='3' y='11' width='18' height='11' rx='2'/><path d='M7 11V7a5 5 0 0 1 10 0v4'/></svg>
                              Şifre
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                    {filtered.length===0 && (
                      <tr><td colSpan={6} className='emptyRow'>Aramanıza uyan kullanıcı bulunamadı.</td></tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
            <p className='footNote'>“Kapalı” uygulama erişimini kaldırır, kayıt geçmişini korur. Mevcut kullanıcıların rolünü değiştirmek için şifre gerekmez.</p>
          </>
        )}
      </main>

      {passwordUser && (
        <PasswordDialog
          key={passwordUser}
          email={passwordUser}
          accounts={accounts(passwordUser)}
          tokens={tokens}
          onClose={message=>{
            setPasswordUser(null);
            if(message){setNotice(message);setError('')}
          }}
        />
      )}

      <style jsx>{`
        .shell{min-height:100vh;background:#f1f5f9;color:#0f172a;font-family:system-ui,-apple-system,'Segoe UI',Roboto,sans-serif}
        .topbar{position:sticky;top:0;z-index:20;background:#0f172a;color:#fff;border-bottom:1px solid #1e293b;box-shadow:0 4px 16px rgba(15,23,42,.18)}
        .topbarInner{max-width:1320px;margin:0 auto;padding:12px 20px;display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap}
        .brand{display:flex;align-items:center;gap:11px}
        .brandBadge{width:36px;height:36px;border-radius:10px;background:#f59e0b;color:#0f172a;display:grid;place-items:center;flex-shrink:0}
        .brandTitle{font-size:15px;font-weight:800;letter-spacing:-.01em}
        .brandSub{font-size:11px;color:#94a3b8;margin-top:1px}
        .topbarRight{display:flex;align-items:center;gap:10px;flex-wrap:wrap}
        .connDots{display:flex;align-items:center;gap:6px}
        .dot{display:inline-flex;align-items:center;gap:5px;padding:4px 9px;border-radius:999px;font-size:11px;font-weight:600;border:1px solid transparent}
        .dot i{width:6px;height:6px;border-radius:50%;display:block}
        .dot.on{background:rgba(16,185,129,.14);border-color:rgba(16,185,129,.35);color:#6ee7b7}
        .dot.on i{background:#10b981}
        .dot.off{background:rgba(244,63,94,.12);border-color:rgba(244,63,94,.3);color:#fda4af}
        .dot.off i{background:#f43f5e}
        .backBtn{display:inline-flex;align-items:center;height:34px;padding:0 12px;border-radius:9px;background:#1e293b;border:1px solid #334155;color:#e2e8f0;font-size:12px;font-weight:600;text-decoration:none}
        .backBtn:hover{background:#334155;color:#fff}

        .content{max-width:1320px;margin:0 auto;padding:18px 20px 36px;display:grid;gap:12px}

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

        .reconnectRow{display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap;background:#fff;border:1px solid #e2e8f0;border-radius:12px;padding:10px 12px}
        .miniConnect{display:flex;align-items:center;gap:8px;flex-wrap:wrap}
        .miniConnect input{height:34px;border:1px solid #cbd5e1;border-radius:8px;padding:0 10px;font-size:12.5px;width:190px;background:#f8fafc;color:#0f172a}
        .miniConnect input:focus{outline:none;border-color:#2563eb;background:#fff}

        .statRow{display:flex;align-items:center;gap:6px;flex-wrap:wrap}
        .statChip{display:inline-flex;align-items:center;gap:5px;height:30px;padding:0 10px;border-radius:8px;background:#f8fafc;border:1px solid #e2e8f0;font-size:11.5px;color:#475569}
        .statChip b{color:#0f172a;font-size:12.5px}
        .statChip.portalChip{background:#fffbeb;border-color:#fde68a;color:#92400e}
        .statChip.portalChip b{color:#78350f}

        .statusBox,.banner{margin:0;padding:10px 13px;border-radius:10px;font-size:12.5px;line-height:1.45;font-weight:500}
        .statusBox.ok,.banner.ok{background:#ecfdf5;border:1px solid #a7f3d0;color:#065f46}
        .statusBox.err,.banner.err{background:#fef2f2;border:1px solid #fecaca;color:#991b1b}

        .toolbar{display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap}
        .searchBox{position:relative;display:flex;align-items:center;flex:1;min-width:220px;max-width:340px}
        .searchBox svg{position:absolute;left:11px;color:#94a3b8;pointer-events:none}
        .searchBox input{width:100%;height:36px;padding:0 12px 0 34px;border:1px solid #cbd5e1;border-radius:9px;background:#fff;font-size:13px;color:#0f172a}
        .searchBox input:focus{outline:none;border-color:#2563eb;box-shadow:0 0 0 3px rgba(37,99,235,.12)}
        .toolbarRight{display:flex;align-items:center;gap:8px;flex-wrap:wrap}

        .draftPill{display:inline-flex;align-items:center;height:30px;padding:0 10px;border-radius:999px;font-size:11.5px;font-weight:600;background:#e2e8f0;color:#475569}
        .draftPill.active{background:#fef3c7;border:1px solid #fcd34d;color:#92400e}

        .ghostBtn,.saveBtn,.newToggleBtn{height:36px;padding:0 13px;border-radius:9px;font-size:12.5px;font-weight:700;cursor:pointer;white-space:nowrap}
        .ghostBtn{background:#fff;border:1px solid #cbd5e1;color:#334155}
        .ghostBtn:hover{background:#f8fafc}
        .saveBtn{background:#2563eb;border:1px solid #2563eb;color:#fff}
        .saveBtn:hover{background:#1d4ed8}
        .newToggleBtn{background:#f59e0b;border:1px solid #d97706;color:#0f172a}
        .newToggleBtn:hover{background:#fbbf24}
        .ghostBtn:disabled,.saveBtn:disabled{opacity:.45;cursor:default}

        .newCard{background:#fff;border:1px solid #fde68a;border-radius:12px;padding:14px 16px;box-shadow:0 4px 14px rgba(15,23,42,.05)}
        .newCardHead{font-size:12px;font-weight:800;color:#92400e;text-transform:uppercase;letter-spacing:.04em;margin-bottom:10px}
        .newGrid{display:grid;grid-template-columns:1.6fr 1.2fr repeat(4,.85fr) auto;gap:10px;align-items:end}
        .newSubmitWrap{display:flex}

        .tableCard{background:#fff;border:1px solid #e2e8f0;border-radius:13px;overflow:hidden;box-shadow:0 2px 10px rgba(15,23,42,.04)}
        .tableScroll{overflow-x:auto}
        table{width:100%;border-collapse:collapse;min-width:780px}
        thead th{background:#0f172a;color:#e2e8f0;font-size:11px;font-weight:700;text-transform:uppercase;letter-spacing:.05em;padding:10px 12px;text-align:left;white-space:nowrap}
        .thRight,.tdRight{text-align:right}
        tbody tr{border-bottom:1px solid #e2e8f0;transition:background-color 120ms ease}
        tbody tr:last-child{border-bottom:0}
        tbody tr:nth-child(even){background:#f8fafc}
        tbody tr:hover{background:#f1f5f9}
        tbody tr.rowDirty{background:#fffbeb !important;box-shadow:inset 4px 0 0 #f59e0b}
        tbody th,tbody td{padding:7px 12px;vertical-align:middle}

        .userCell{display:flex;align-items:center;gap:9px}
        .avatar{width:28px;height:28px;border-radius:8px;background:#e2e8f0;color:#334155;font-size:10.5px;font-weight:800;display:grid;place-items:center;flex-shrink:0}
        .userMeta{display:grid;gap:2px}
        .userMail{font-size:13px;font-weight:600;color:#0f172a;white-space:nowrap}
        .diffText{font-size:10.5px;font-weight:600;color:#b45309;white-space:nowrap}

        .pwBtn{display:inline-flex;align-items:center;gap:5px;height:30px;padding:0 10px;border-radius:7px;background:#f8fafc;border:1px solid #cbd5e1;color:#334155;font-size:11.5px;font-weight:700;cursor:pointer;white-space:nowrap}
        .pwBtn:hover{background:#0f172a;border-color:#0f172a;color:#fff}
        .pwBtn:disabled{opacity:.45;cursor:default}

        .emptyRow{padding:28px !important;text-align:center;color:#64748b;font-size:13px}
        .footNote{margin:0;font-size:12px;color:#64748b;text-align:center}

        @media(max-width:1050px){
          .newGrid{grid-template-columns:repeat(2,minmax(0,1fr))}
        }
        @media(max-width:680px){
          .topbarInner,.content{padding-left:12px;padding-right:12px}
          .miniConnect input{width:100%}
          .newGrid{grid-template-columns:1fr}
          .searchBox{max-width:none;width:100%}
        }
      `}</style>
      <style jsx global>{`
        .roleSelect{height:30px;padding:0 8px;border-radius:7px;font-size:12px;font-weight:700;cursor:pointer;min-width:118px;border:1px solid #cbd5e1;background:#fff;color:#0f172a;transition:filter 120ms ease}
        .roleSelect:hover:not(:disabled){filter:brightness(.96)}
        .roleSelect:focus{outline:none;box-shadow:0 0 0 2px rgba(245,158,11,.45)}
        .roleSelect:disabled{opacity:.5;cursor:default}
        .roleSelect.role-admin{background:#fef3c7;border-color:#fcd34d;color:#92400e}
        .roleSelect.role-editor{background:#e0f2fe;border-color:#7dd3fc;color:#075985}
        .roleSelect.role-viewer{background:#ecfdf5;border-color:#6ee7b7;color:#065f46}
        .roleSelect.role-none{background:#f1f5f9;border-color:#e2e8f0;color:#64748b;font-weight:600}
      `}</style>
    </div>
  );
}
