'use client';
import {FormEvent,useEffect,useRef,useState} from 'react';
import {accountLabel,PasswordAccount,updateAccountPasswords} from './password-actions';
type Role='admin'|'editor'|'viewer';type Choice=Role|'none';
type Shared={id:string;email:string;trafoRole:Role|null;scadaRole:Role|null;trafoManaged?:boolean;scadaManaged?:boolean};
type Teyit={id:string;email:string;role:Role|null};
type PortalUser={id:string;email:string;role:Role|null;active?:boolean};
type Roles={trafo:Choice;scada:Choice;teyit:Choice;portal:Choice};
const URLS={shared:'https://uxbhhkoxcayjkbsxfabk.supabase.co',teyit:'https://xyphsavbyhpwkcwmvzgw.supabase.co'},KEYS={shared:'sb_publishable_IvnK60RCaP2upVGhyijtCA_tkPOvocY',teyit:'sb_publishable_8rhIC0pw3RUGClrdA_etLA_3FK0zzLJ'};
const label=(r:Choice)=>({admin:'Yönetici',editor:'Editör',viewer:'Görüntüleyici',none:'Kapalı'}[r]);
const colLabel=(k:keyof Roles)=>({trafo:'Trafo',scada:'SCADA',teyit:'Teyit',portal:'Portal'}[k]);
function RoleSelect({value,disabled,onChange,name}:{value:Choice;disabled?:boolean;onChange:(v:Choice)=>void;name:string}){return <select aria-label={name} value={value} disabled={disabled} onChange={e=>onChange(e.target.value as Choice)}>{(['none','viewer','editor','admin'] as Choice[]).map(v=><option value={v} key={v}>{label(v)}</option>)}</select>}
function PasswordDialog({email,accounts,tokens,onClose}:{email:string;accounts:PasswordAccount[];tokens:{shared:string;teyit:string;portal:string};onClose:(message?:string)=>void}){
 const dialog=useRef<HTMLDialogElement>(null);
 const [nextPassword,setNextPassword]=useState(''),[repeat,setRepeat]=useState(''),[show,setShow]=useState(false),[saving,setSaving]=useState(false),[error,setError]=useState(''),[pending,setPending]=useState(accounts),[updated,setUpdated]=useState<PasswordAccount[]>([]);
 useEffect(()=>{const trigger=document.activeElement as HTMLElement|null;dialog.current?.showModal();return()=>{if(trigger?.isConnected)trigger.focus()}},[]);
 function close(){if(!saving)onClose(updated.length?'Şifre güncellendi: '+email+' · '+updated.map(a=>accountLabel(a.target)).join(', ')+'. Tamamlanamayan: '+pending.map(a=>accountLabel(a.target)).join(', ')+'.':undefined)}
 function editPassword(value:string){setNextPassword(value);if(updated.length){setPending(accounts);setUpdated([]);setError('Yeni şifreyi değiştirdiğiniz için tüm hesaplar tekrar güncellenecek.')}}
 async function submit(e:FormEvent){
  e.preventDefault();if(saving)return;setError('');
  if(nextPassword.length<8){setError('Yeni şifre en az 8 karakter olmalı.');return}
  if(nextPassword!==repeat){setError('Yeni şifre ve tekrarı aynı olmalı.');return}
  setSaving(true);
  try{
   const result=await updateAccountPasswords(pending,nextPassword,tokens),done=[...updated,...result.updated];
   setUpdated(done);setPending(result.failed.map(f=>f.account));
   if(!result.failed.length){setNextPassword('');setRepeat('');onClose(email+' kullanıcısının şifresi güncellendi: '+done.map(a=>accountLabel(a.target)).join(', ')+'.')}
   else setError(result.failed.map(f=>accountLabel(f.account.target)+': '+f.error).join(' · '));
  }catch(e:any){setError(e.message||'Şifre güncellenemedi.')}finally{setSaving(false)}
 }
 return <dialog ref={dialog} className='passwordDialog' aria-labelledby='passwordTitle' onCancel={e=>{e.preventDefault();close()}}>
  <div className='passwordHead'><div><h2 id='passwordTitle'>Şifre Değiştir</h2><p>{email}</p></div><button className='closePassword' type='button' disabled={saving} aria-label='Şifre penceresini kapat' onClick={close}>×</button></div>
  <form onSubmit={submit}>
   <p className='passwordHint'>Yeni şifre bu kullanıcının aşağıdaki hesaplarına uygulanır:</p>
   <div className='accountChips'>{accounts.map(a=><span key={a.target}>{accountLabel(a.target)}</span>)}</div>
   <label htmlFor='adminNewPassword'>Yeni şifre<input id='adminNewPassword' name='admin-new-password' type={show?'text':'password'} autoComplete='new-password' required minLength={8} disabled={saving} value={nextPassword} onChange={e=>editPassword(e.target.value)}/></label>
   <small className='passwordHint'>En az 8 karakter.</small>
   <label htmlFor='adminRepeatPassword'>Yeni şifre (tekrar)<input id='adminRepeatPassword' name='admin-repeat-password' type={show?'text':'password'} autoComplete='new-password' required minLength={8} disabled={saving} value={repeat} onChange={e=>setRepeat(e.target.value)}/></label>
   <label className='showPassword'><input type='checkbox' checked={show} disabled={saving} onChange={e=>setShow(e.target.checked)}/>Şifreleri göster</label>
   {!!updated.length&&<p className='passwordSuccess' role='status'>Güncellendi: {updated.map(a=>accountLabel(a.target)).join(', ')}. Yeniden denediğinizde kalan hesaplar güncellenecek.</p>}
   {error&&<p className='passwordError' role='alert'>{error}</p>}
   <div className='passwordActions'><button className='cancelPassword' type='button' disabled={saving} onClick={close}>Vazgeç</button><button type='submit' disabled={saving||!pending.length}>{saving?'Şifre güncelleniyor…':updated.length?'Kalan Hesaplarda Yeniden Dene':'Şifreyi Güncelle'}</button></div>
  </form>
  <style jsx>{`.passwordDialog{width:min(540px,calc(100vw - 32px));max-height:calc(100dvh - 32px);overflow:auto;border:1px solid #d6e2ef;border-radius:18px;padding:24px;color:#172b45;background:white;box-shadow:0 24px 80px #10294435;font-family:Arial}.passwordDialog::backdrop{background:#10294480;backdrop-filter:blur(3px)}.passwordHead{display:flex;align-items:flex-start;justify-content:space-between;gap:12px}.passwordHead h2{font-size:23px;margin:0}.passwordHead p{margin:8px 0 0;color:#55718c;font-size:14px;overflow-wrap:anywhere}.closePassword{min-width:36px;min-height:36px;border:0;border-radius:50%;background:#edf3fa;color:#385a7b;font-size:23px;cursor:pointer}.passwordHint{font-size:12px;line-height:1.5;color:#637c96;display:block;margin:12px 0 6px}.accountChips{display:flex;flex-wrap:wrap;gap:6px;margin:10px 0 18px}.accountChips span{padding:7px 10px;border:1px solid #cfe1f7;border-radius:8px;background:#edf5ff;color:#255a92;font-size:12px;font-weight:700}label{display:grid;gap:7px;font-size:14px;font-weight:700;margin:14px 0 0}input{width:100%;box-sizing:border-box;min-height:44px;border:1px solid #c9d5e3;padding:10px 12px;border-radius:9px;font:inherit}input:focus-visible{outline:2px solid #2876dc;outline-offset:2px}.showPassword{display:flex;align-items:center;gap:8px;font-size:13px;font-weight:400}.showPassword input{width:17px;min-height:17px;margin:0;accent-color:#175fc4}.passwordActions{display:flex;justify-content:flex-end;gap:8px;flex-wrap:wrap;margin-top:24px}.passwordActions button{min-height:44px;border:1px solid #175fc4;border-radius:9px;padding:10px 14px;background:#175fc4;color:white;font:700 14px Arial;cursor:pointer}.passwordActions .cancelPassword{background:#f0f5fb;color:#31577c;border-color:#cfdeef}button:disabled{opacity:.5;cursor:default}.passwordError,.passwordSuccess{font-size:13px;line-height:1.5;padding:12px;border-radius:9px;overflow-wrap:anywhere}.passwordError{color:#9c2836;background:#fff0f1;border:1px solid #ffdade}.passwordSuccess{color:#1a6d4d;background:#eaf8ef;border:1px solid #ccebd9}@media(max-width:540px){.passwordDialog{padding:18px}.passwordActions button{flex:1}}`}</style>
 </dialog>;
}
export default function Users(){
 const [email,setEmail]=useState(''),[password,setPassword]=useState(''),[tokens,setTokens]=useState({shared:'',teyit:'',portal:''}),[shared,setShared]=useState<Shared[]>([]),[teyit,setTeyit]=useState<Teyit[]>([]),[portalUsers,setPortalUsers]=useState<PortalUser[]>([]),[draft,setDraft]=useState<Record<string,Roles>>({}),[busy,setBusy]=useState(false),[notice,setNotice]=useState(''),[error,setError]=useState(''),[query,setQuery]=useState(''),[newUser,setNewUser]=useState({email:'',password:'',trafo:'viewer' as Choice,scada:'viewer' as Choice,teyit:'viewer' as Choice,portal:'viewer' as Choice});
 const [passwordUser,setPasswordUser]=useState<string|null>(null);
 function accounts(mail:string):PasswordAccount[]{
  const rows:PasswordAccount[]=[];
  const s=shared.find(x=>x.email===mail),t=teyit.find(x=>x.email===mail),p=portalUsers.find(x=>x.email===mail);
  if(s)rows.push({target:'shared',id:s.id,email:s.email});
  if(t)rows.push({target:'teyit',id:t.id,email:t.email});
  if(p)rows.push({target:'portal',id:p.id,email:p.email});
  return rows;
 }
 async function call(target:'shared'|'teyit'|'portal',token:string,body?:unknown){const r=await fetch('/api/merkezi-kullanicilar?target='+target,{method:body?'POST':'GET',headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},body:body?JSON.stringify(body):undefined,cache:'no-store'});const d=await r.json();if(!r.ok)throw Error(d?.error||'İşlem başarısız');return d}
 async function login(target:'shared'|'teyit'){const r=await fetch(URLS[target]+'/auth/v1/token?grant_type=password',{method:'POST',headers:{apikey:KEYS[target],'Content-Type':'application/json'},body:JSON.stringify({email,password})});const a=await r.json();if(!r.ok||!a.access_token)throw Error(a?.error_description||'Giriş başarısız');const d=await call(target,a.access_token);return{token:a.access_token,users:d.users||[]}}
 async function connect(e:FormEvent){
  e.preventDefault();setBusy(true);setError('');setShared([]);setTeyit([]);setPortalUsers([]);setDraft({});
  const next={shared:'',teyit:'',portal:''},notes:string[]=[];
  await Promise.all((['shared','teyit'] as const).map(async target=>{
   try{
    const r=await login(target);
    next[target]=r.token;
    if(target==='shared')setShared(r.users);else setTeyit(r.users);
    notes.push((target==='shared'?'Trafo/SCADA':'Teyit')+' bağlandı');
   }catch(e:any){notes.push((target==='shared'?'Trafo/SCADA':'Teyit')+': '+e.message)}
  }));
  const adminToken=next.shared;
  if(adminToken){
   try{
    const p=await call('portal',adminToken);
    next.portal=adminToken;
    setPortalUsers(p.users||[]);
    notes.push('Portal bağlandı');
   }catch(e:any){notes.push('Portal: '+e.message)}
  }else{
   notes.push('Portal: Trafo/SCADA admin bağlantısı gerekli');
  }
  setTokens(next);setPassword('');setNotice(notes.join(' · '));setBusy(false);
 }
 const emails=Array.from(new Set([...shared.map(x=>x.email),...teyit.map(x=>x.email),...portalUsers.map(x=>x.email)])).sort((a,b)=>a.localeCompare(b,'tr'));
 const saved=(mail:string):Roles=>({
  trafo:shared.find(x=>x.email===mail)?.trafoRole||'none',
  scada:shared.find(x=>x.email===mail)?.scadaRole||'none',
  teyit:teyit.find(x=>x.email===mail)?.role||'none',
  portal:portalUsers.find(x=>x.email===mail)?.role||'none',
 });
 function change(mail:string,key:keyof Roles,value:Choice){setDraft(d=>({...d,[mail]:{...(d[mail]||saved(mail)),[key]:value}}))}
 async function save(mail:string,roles:Roles,pass=''){
  const failures:string[]=[],ok:string[]=[];
  const before=saved(mail),isNew=!emails.includes(mail);
  const sharedChanged=isNew||pass||roles.trafo!==before.trafo||roles.scada!==before.scada;
  const teyitChanged=isNew||pass||roles.teyit!==before.teyit;
  const portalChanged=isNew||pass||roles.portal!==before.portal;
  if(sharedChanged){if(!tokens.shared)failures.push('Trafo/SCADA yönetici bağlantısı yok');else try{const d=await call('shared',tokens.shared,{action:'save',email:mail,password:pass,trafoRole:roles.trafo==='none'?null:roles.trafo,scadaRole:roles.scada==='none'?null:roles.scada,trafoManaged:true,scadaManaged:true});setShared(d.users||[]);ok.push('Trafo/SCADA')}catch(e:any){failures.push('Trafo/SCADA: '+e.message)}}
  if(teyitChanged){if(!tokens.teyit)failures.push('Teyit yönetici bağlantısı yok');else try{const d=await call('teyit',tokens.teyit,{action:'save',email:mail,password:pass,role:roles.teyit==='none'?null:roles.teyit});setTeyit(d.users||[]);ok.push('Teyit')}catch(e:any){failures.push('Teyit: '+e.message)}}
  if(portalChanged){if(!tokens.portal)failures.push('Portal yönetici bağlantısı yok');else try{const d=await call('portal',tokens.portal,{action:'save',email:mail,password:pass,role:roles.portal==='none'?null:roles.portal});setPortalUsers(d.users||[]);ok.push('Portal')}catch(e:any){failures.push('Portal: '+e.message)}}
  if(failures.length)throw Error(`${mail}: ${ok.length?'Kaydedilen: '+ok.join(', ')+'. ':''}Tamamlanamayan: ${failures.join(' · ')}`);
 }
 async function saveDraft(){setBusy(true);setError('');const done:string[]=[];try{for(const [mail,roles]of Object.entries(draft)){await save(mail,roles);done.push(mail);}setNotice(`${done.length} kullanıcının yetkileri kaydedildi.`)}catch(e:any){setError(e.message)}finally{setDraft(d=>Object.fromEntries(Object.entries(d).filter(([mail])=>!done.includes(mail))));setBusy(false)}}
 async function create(e:FormEvent){e.preventDefault();setBusy(true);setError('');try{if(emails.includes(newUser.email.trim().toLowerCase()))throw Error('Bu kullanıcı mevcut. Yetkilerini tablodan düzenleyin.');await save(newUser.email.trim().toLowerCase(),newUser,newUser.password);setNotice('Kullanıcı oluşturuldu.');setNewUser({...newUser,email:'',password:''})}catch(e:any){setError(e.message)}finally{setBusy(false)}}
 return <main><header><div><small>BALIKESİR SİSTEM İŞLETME</small><h1>Merkezi Kullanıcı Yönetimi</h1><p>Her kişi tek satırda; değişiklikler Kaydet ile uygulanır.</p></div><a href='/'>← Portal</a></header>
 <form className='panel connect' onSubmit={connect}><label>Yönetici e-postası<input type='email' required autoComplete='username' value={email} onChange={e=>setEmail(e.target.value)}/></label><label>Şifre<input type='password' required autoComplete='current-password' value={password} onChange={e=>setPassword(e.target.value)}/></label><button disabled={busy}>Bağlan / Yenile</button></form>
 <p className='notice'>{notice||'Yönetici hesabınızla bağlantı kurun.'}</p>{error&&<p className='error' role='alert'>{error}</p>}
 {(tokens.shared||tokens.teyit||tokens.portal)&&<><div className='toolbar'><input aria-label='Kullanıcı ara' placeholder='E-posta ile ara' value={query} onChange={e=>setQuery(e.target.value)}/><span>{Object.keys(draft).length} kişi için taslak değişiklik</span><button disabled={busy||!Object.keys(draft).length} onClick={()=>void saveDraft()}>Değişiklikleri Kaydet</button><button disabled={busy} onClick={()=>setDraft({})}>Vazgeç</button></div>
 <div className='table panel'><table><thead><tr><th>Kullanıcı</th><th>Trafo</th><th>SCADA</th><th>Görüntülü Teyit</th><th>Portal</th><th>Değişiklik</th><th>Şifre</th></tr></thead><tbody>{emails.filter(x=>x.toLowerCase().includes(query.toLowerCase())).map(mail=>{const value=draft[mail]||saved(mail),before=saved(mail);return <tr key={mail}><th scope='row'>{mail}</th>{(['trafo','scada','teyit','portal'] as const).map(key=><td key={key}><RoleSelect name={mail+' '+colLabel(key)+' rolü'} value={value[key]} disabled={busy||!(key==='teyit'?tokens.teyit:key==='portal'?tokens.portal:tokens.shared)} onChange={v=>change(mail,key,v)}/></td>)}<td>{draft[mail]?(['trafo','scada','teyit','portal'] as const).filter(k=>value[k]!==before[k]).map(k=>`${colLabel(k)}: ${label(before[k])} → ${label(value[k])}`).join(' · '):'—'}</td><td className='passwordCell'><button className='passwordRowButton' type='button' disabled={busy} aria-label={mail+' şifresini değiştir'} onClick={()=>setPasswordUser(mail)}>Şifre Değiştir</button></td></tr>})}</tbody></table></div>
 <details className='panel'><summary>Yeni kullanıcı ekle</summary><form className='new' onSubmit={create}><label>E-posta<input required type='email' value={newUser.email} onChange={e=>setNewUser({...newUser,email:e.target.value})}/></label><label>İlk şifre<input required type='password' minLength={8} autoComplete='new-password' value={newUser.password} onChange={e=>setNewUser({...newUser,password:e.target.value})}/></label>{(['trafo','scada','teyit','portal'] as const).map(key=><label key={key}>{colLabel(key)}<RoleSelect name={'Yeni kullanıcı '+colLabel(key)} value={newUser[key]} onChange={v=>setNewUser({...newUser,[key]:v})}/></label>)}<button disabled={busy}>Kullanıcı Oluştur</button></form></details><p>“Kapalı” uygulama erişimini kaldırır. Mevcut kullanıcının rolünü değiştirmek için şifre girmek gerekmez. Sistemler arasında kısmi başarı olursa sonuç yukarıda belirtilir.</p></>}
 {passwordUser&&<PasswordDialog key={passwordUser} email={passwordUser} accounts={accounts(passwordUser)} tokens={tokens} onClose={message=>{setPasswordUser(null);if(message){setNotice(message);setError('')}}}/>}
 <style jsx>{`main{min-height:100vh;padding:28px max(16px,calc((100vw - 1340px)/2));background:#f4f7fb;color:#172b45;font-family:Arial}header,.toolbar{display:flex;align-items:center;gap:16px;justify-content:space-between;flex-wrap:wrap}h1{font-size:28px}.panel{background:white;border:1px solid #dce5ef;border-radius:14px;padding:18px;margin:16px 0}.connect,.new{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:14px;align-items:end}.new{margin-top:18px}label{display:grid;gap:7px;font-size:14px}input,button{min-height:44px;border:1px solid #c9d5e3;padding:10px 12px;border-radius:9px;font:inherit}button{background:#175fc4;color:white;cursor:pointer}button:disabled{opacity:.5}a{color:#175fc4}.table{overflow-x:auto}table{width:100%;border-collapse:collapse}th,td{text-align:left;padding:12px;border-bottom:1px solid #e2e8f0;font-size:14px}td:nth-last-child(2){min-width:160px;font-size:12px}td.passwordCell{min-width:150px}.passwordRowButton{min-height:38px;padding:8px 12px;background:#edf5ff;border-color:#bfd5f0;color:#17559b;font-size:13px;font-weight:700;white-space:nowrap}.passwordRowButton:hover{background:#dcecff}th{white-space:nowrap}.notice{color:#245746;background:#eaf8f0;padding:12px;border-radius:9px}.error{background:#fee2e2;color:#991b1b;padding:14px;border-radius:9px}summary{cursor:pointer;font-weight:700}p{line-height:1.6;font-size:14px}@media(max-width:700px){.connect,.new{grid-template-columns:1fr}h1{font-size:23px}.toolbar>input{width:100%}main{padding:16px}}`}</style><style jsx global>{`select{font:inherit;padding:10px;border:1px solid #c9d5e3;border-radius:8px;min-height:44px;background:white;color:#172b45}`}</style>
 </main>;
}
