import {NextRequest,NextResponse} from "next/server";

export const runtime="nodejs";
export const dynamic="force-dynamic";

const SB_URL="https://uxbhhkoxcayjkbsxfabk.supabase.co";
const SB_KEY="sb_publishable_IvnK60RCaP2upVGhyijtCA_tkPOvocY";

const endpoints={
 shared:"https://balikesir-trafo-degisimi.vercel.app/api/portal-kullanicilar",
 teyit:"https://goruntulu-teyit-v1.vercel.app/api/portal-users",
 portal:"https://sistem-isletme-portal.vercel.app/api/portal-kullanicilar",
} as const;
type Target=keyof typeof endpoints;
function target(v:string|null):Target|null{return v==='shared'||v==='teyit'||v==='portal'?v:null}
function fail(error:string,status=400){return NextResponse.json({ok:false,error},{status,headers:{"Cache-Control":"no-store"}})}
function bearer(req:NextRequest){const h=req.headers.get("authorization")||"";return h.startsWith("Bearer ")?h:""}
function portalSecret(){return (process.env.PORTAL_CRON_SECRET||process.env.PORTAL_ADMIN_SECRET||"").trim()}

async function requireAdmin(authHeader:string){
 const userRes=await fetch(`${SB_URL}/auth/v1/user`,{headers:{apikey:SB_KEY,Authorization:authHeader},cache:"no-store"});
 const user=await userRes.json().catch(()=>null);
 if(!userRes.ok||!user?.id)throw Object.assign(new Error("Yönetici oturumu doğrulanamadı."),{status:401});
 const profileRes=await fetch(`${SB_URL}/rest/v1/app_users?id=eq.${encodeURIComponent(user.id)}&select=role,email`,{headers:{apikey:SB_KEY,Authorization:authHeader,Accept:"application/json"},cache:"no-store"});
 const rows=await profileRes.json().catch(()=>[]);
 if(!profileRes.ok||!Array.isArray(rows)||rows[0]?.role!=="admin")throw Object.assign(new Error("Bu işlem yalnızca admin kullanıcılar içindir."),{status:403});
}

async function relay(url:string,auth:string,init:RequestInit={}){
 const r=await fetch(url,{...init,cache:"no-store",redirect:"error",headers:{Authorization:auth,"Content-Type":"application/json",...(init.headers||{})}});
 const text=await r.text();let data:any;try{data=JSON.parse(text)}catch{data={raw:text}}
 return NextResponse.json(data,{status:r.status,headers:{"Cache-Control":"no-store"}});
}

export async function GET(req:NextRequest){
 const t=target(new URL(req.url).searchParams.get("target"));if(!t)return fail("Geçerli hedef gerekli.");
 const auth=bearer(req);if(!auth)return fail("Yönetici oturumu gerekli.",401);
 if(t==="portal"){
  try{
   await requireAdmin(auth);
  }catch(e:any){return fail(e?.message||"Yetkisiz erişim.",Number(e?.status)||401)}
  const secret=portalSecret();
  if(!secret)return fail("PORTAL_CRON_SECRET ortam değişkeni tanımlı değil.",503);
  return relay(endpoints.portal,`Bearer ${secret}`);
 }
 return relay(endpoints[t],auth);
}

export async function POST(req:NextRequest){
 const t=target(new URL(req.url).searchParams.get("target"));if(!t)return fail("Geçerli hedef gerekli.");
 const auth=bearer(req);if(!auth)return fail("Yönetici oturumu gerekli.",401);
 const body=await req.text();
 if(t==="portal"){
  try{
   await requireAdmin(auth);
  }catch(e:any){return fail(e?.message||"Yetkisiz erişim.",Number(e?.status)||401)}
  const secret=portalSecret();
  if(!secret)return fail("PORTAL_CRON_SECRET ortam değişkeni tanımlı değil.",503);
  return relay(endpoints.portal,`Bearer ${secret}`,{method:"POST",body});
 }
 return relay(endpoints[t],auth,{method:"POST",body});
}
