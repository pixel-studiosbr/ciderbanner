import {CONFIG,SDK_ROOT} from './config.js';
import {GAME,medals,payload,required,resolveFlags,emptyProgress,evaluate,recordResult} from './medals.js';
const prefix='cinderbanner.pixel.v1.';
const store={get(k){try{return localStorage.getItem(prefix+k)}catch{return null}},set(k,v){try{localStorage.setItem(prefix+k,v)}catch{}},del(k){try{localStorage.removeItem(prefix+k)}catch{}}};
let active=store.get('uid')||'guest', A,F,auth,db,boot,ready=false,profile=null,serverFlags={},status='Modo local',error='',busy=null,timer=null,historyPending=false,historyRecorded=false;
const listeners=new Set();
const memory=new Map();
function local(key=active){if(memory.has(key))return memory.get(key);let v;try{v=JSON.parse(store.get('progress.'+key)||'null')}catch{};const e=emptyProgress();v={...e,...v,flags:resolveFlags(v?.flags),totals:{...e.totals,...v?.totals}};memory.set(key,v);return v;}
function saveLocal(p,key=active){memory.set(key,p);store.set('progress.'+key,JSON.stringify(p));}
function notify(){for(const fn of listeners)try{fn()}catch{};}
function toast(added){if(!added.length||typeof document==='undefined')return;const box=document.createElement('div');box.className='pixel-toast';box.setAttribute('role','status');box.textContent=added.length===1?'Medalha desbloqueada: '+medals.find(m=>m.id===added[0])?.name:`${added.length} medalhas desbloqueadas!`;document.body.append(box);setTimeout(()=>box.remove(),4000);}
function apply(p){const old=local();if(JSON.stringify(old)===JSON.stringify(p))return;saveLocal(p);toast(Object.keys(p.flags).filter(id=>!old.flags[id]));notify();schedule();}
export function observeSave(s){try{apply(evaluate(local(),s))}catch(e){console.warn('Pixel Medals',e)}}
export function observeResult(s,r,summary,diff,token){try{apply(recordResult(local(),s,r,summary,diff,token))}catch(e){console.warn('Pixel Medals',e)}}
export function subscribe(fn){listeners.add(fn);return()=>listeners.delete(fn)}
export function state(){return {user:auth?.currentUser||null,ready,profile,status,error,flags:local().flags,guestFlags:local('guest').flags,online:typeof navigator==='undefined'||navigator.onLine,active};}
function err(e){error=e?.code||e?.message||String(e);status='Sincronização pendente';notify();}
const ref=(uid,...path)=>F.doc(db,'players',uid,...path);
async function verified(){const u=auth?.currentUser;if(!u?.emailVerified)throw new Error('Confirme seu e-mail antes de sincronizar.');return u;}
async function ensureSession(user){const uid=user?.emailVerified?user.uid:'guest';active=uid;serverFlags={};profile=null;historyRecorded=false;if(uid==='guest')store.del('uid');else store.set('uid',uid);ready=true;status=uid==='guest'?(user?'Confirme seu e-mail':'Modo visitante'):'Conectado';error='';notify();if(uid!=='guest'){try{const snap=await F.getDoc(ref(uid));if(auth.currentUser?.uid!==uid)return;profile=snap.data()||null;notify();if(profile)schedule(0);}catch(e){err(e)}}}
export async function init(){if(typeof window==='undefined')return;return boot??=(async()=>{try{const [app,a,f]=await Promise.all(['app','auth','firestore'].map(n=>import(/* @vite-ignore */ SDK_ROOT+'firebase-'+n+'.js')));A=a;F=f;const client=app.getApps().find(x=>x.name==='pixel-id')||app.initializeApp(CONFIG,'pixel-id');auth=A.getAuth(client);auth.languageCode='pt-BR';db=F.getFirestore(client);await auth.authStateReady();await ensureSession(auth.currentUser);A.onAuthStateChanged(auth,u=>{if((u?.emailVerified?u.uid:'guest')!==active||!ready)void ensureSession(u);else notify()});return auth;}catch(e){boot=null;err(e);return null}})();}
async function connection(){if(!await init())throw new Error('Não foi possível conectar ao Firebase. Verifique a internet.');}
export async function login(email,password){await connection();const c=await A.signInWithEmailAndPassword(auth,email.trim(),password);await ensureSession(c.user);}
export async function google(){await connection();const provider=new A.GoogleAuthProvider();provider.setCustomParameters({prompt:'select_account'});const c=await A.signInWithPopup(auth,provider);await ensureSession(c.user);}
export async function register(email,password){await connection();const c=await A.createUserWithEmailAndPassword(auth,email.trim(),password);await A.sendEmailVerification(c.user);await ensureSession(c.user);}
export async function reset(email){await connection();await A.sendPasswordResetEmail(auth,email.trim());}
export async function resend(){await connection();if(auth.currentUser)await A.sendEmailVerification(auth.currentUser);}
export async function refresh(){await connection();const u=auth.currentUser;if(!u)return;await A.reload(u);await u.getIdToken(true);await ensureSession(u);}
export async function logout(){await connection();await A.signOut(auth);await ensureSession(null);}
export async function createProfile(nickname,avatar){await connection();const u=await verified();nickname=nickname.trim();if(nickname.length<2||nickname.length>24||/[<>\r\n]/.test(nickname))throw new Error('Apelido inválido.');const target=ref(u.uid);await F.runTransaction(db,async tx=>{const snap=await tx.get(target);if(!snap.exists())tx.set(target,{nickname,avatar,visible:false});});await ensureSession(u);}
export function played(){historyPending=true;schedule(0);}
export function importGuest(){if(active==='guest'||!auth?.currentUser?.emailVerified)throw new Error('Entre no Pixel ID primeiro.');const p=local(),g=local('guest');apply({...p,flags:resolveFlags({...p.flags,...g.flags})});}
function schedule(ms=1000){if(!ready||active==='guest'||!profile)return;clearTimeout(timer);timer=setTimeout(()=>void sync().catch(()=>{}),ms);}
export async function sync(){if(busy)return busy;busy=(async()=>{try{await connection();const u=await verified(),uid=u.uid;if(active!==uid)throw new Error('Sessão alterada.');if(!profile)throw new Error('Crie seu perfil Pixel ID antes de sincronizar.');status='Sincronizando…';error='';notify();const catalog=F.doc(db,'pixelReleases',GAME);const existing=await F.getDoc(catalog);if(!existing.exists())await F.setDoc(catalog,{payload}); else if(existing.data()?.payload!==payload)throw new Error('O catálogo publicado difere desta versão. Atualize as regras e o catálogo.');if(auth.currentUser?.uid!==uid)return;
const target=ref(uid,'achievementsV2',GAME);const submitted=local(uid).flags;const merged=await F.runTransaction(db,async tx=>{if(auth.currentUser?.uid!==uid)throw new Error('Sessão alterada.');const snap=await tx.get(target);const remote=snap.data()||{};const next=resolveFlags({...remote,...submitted});if(Object.keys(next).length&&Object.keys(next).some(k=>remote[k]!==true))tx.set(target,next);return next;});
if(auth.currentUser?.uid!==uid||active!==uid)return;serverFlags=merged;const p=local(uid);saveLocal({...p,flags:resolveFlags({...merged,...p.flags})},uid);
if(historyPending&&!historyRecorded){await F.setDoc(ref(uid,'history',GAME),{lastPlayed:F.serverTimestamp()});historyRecorded=true;}
status='Sincronizado';notify();if(Object.keys(local(uid).flags).some(k=>!serverFlags[k]))schedule(200);return merged;
}catch(e){err(e);throw e}finally{busy=null}})();return busy;}
if(typeof window!=='undefined'){window.addEventListener('online',()=>{void init().then(()=>schedule(0))});window.addEventListener('focus',()=>schedule(200));window.addEventListener('storage',e=>{if(e.key?.startsWith(prefix+'progress.')){memory.delete(e.key.slice((prefix+'progress.').length));notify();}});}
