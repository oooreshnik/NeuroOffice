
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import type { Express, Request, Response } from 'express';
import { STAR_MODELS, STAR_VOICES, STAR_ENDPOINT, starConfigured } from './starimg';

export const CASTING_PHRASE = "\u041d\u0443 \u0447\u0442\u043e, \u0433\u043e\u0442\u043e\u0432? \u041e\u0442\u043b\u0438\u0447\u043d\u043e! \u0422\u043e\u043b\u044c\u043a\u043e \u043e\u0431\u0435\u0449\u0430\u0439, \u0447\u0442\u043e \u043d\u0438\u0447\u0435\u0433\u043e \u043d\u0435 \u0441\u043b\u043e\u043c\u0430\u0435\u0448\u044c.";
export const CASTING_MODEL = STAR_MODELS[0];
export const CASTING_LIMIT_MS = 850;
const MAX_AUDIO_BYTES = 10 * 1024 * 1024;
type Voice = typeof STAR_VOICES[number];
type CastingStatus = 'ready' | 'missing' | 'uncertain' | 'failed';
type Entry = { status: Exclude<CastingStatus,'missing'>; startedAt: number; finishedAt?: number; reason?: string; providerStatus?: number; size?: number; sha256?: string };
type Manifest = { version: 1; phrase: string; model: string; lastAttemptAt: number; entries: Partial<Record<Voice,Entry>> };
type VoiceInfo = { id: Voice; status: CastingStatus; url?: string; reason?: string; providerStatus?: number; active?: boolean };
type Outcome = { httpStatus: number; voice: VoiceInfo; retryAfterMs?: number };
type Options = {
 root: string;
 configured?: () => boolean;
 request?: (voice: Voice) => Promise<globalThis.Response>;
 rateMs?: number;
};

const isVoice = (x: unknown): x is Voice => typeof x === 'string' && STAR_VOICES.includes(x as Voice);
const sha256 = (b: Buffer) => crypto.createHash('sha256').update(b).digest('hex');
const isMp3 = (b: Buffer) => b.length>=64 && b.length<=MAX_AUDIO_BYTES &&
 (b.subarray(0,3).toString('ascii')==='ID3' || (b[0]===255 && (b[1]&224)===224));
const codeOf = (e: unknown) => e && typeof e==='object' ? String((e as {code?:unknown}).code??'') : '';

async function requestStar(voice: Voice) {
 return fetch(STAR_ENDPOINT,{
  method:'POST',redirect:'error',signal:AbortSignal.timeout(90000),
  headers:{Authorization:'Bearer '+process.env.STARIMG_API_KEY,'Content-Type':'application/json'},
  body:JSON.stringify({model:CASTING_MODEL,input:CASTING_PHRASE,voice,response_format:'mp3'})
 });
}
async function boundedMp3(response: globalThis.Response): Promise<Buffer> {
 const length=Number(response.headers.get('content-length'));
 if(length>MAX_AUDIO_BYTES)throw new Error('audio_limit');
 const reader=response.body?.getReader();
 if(!reader) throw new Error('audio_missing');
 const chunks:Buffer[]=[];let total=0;
 try{
  for(;;){
   const {done,value}=await reader.read();if(done)break;
   total+=value.byteLength;if(total>MAX_AUDIO_BYTES){await reader.cancel();throw new Error('audio_limit')}
   chunks.push(Buffer.from(value));
  }
 }finally{reader.releaseLock()}
 const bytes=Buffer.concat(chunks,total);
 if(!isMp3(bytes))throw new Error('audio_invalid');
 return bytes;
}
function freshManifest(): Manifest {return {version:1,phrase:CASTING_PHRASE,model:CASTING_MODEL,lastAttemptAt:0,entries:{}}}
function writeAtomic(target:string,bytes:Buffer|string) {
 const temp=target+'.'+crypto.randomUUID()+'.tmp';
 let fd:number|undefined;
 try{
  fd=fs.openSync(temp,'wx',0o600);fs.writeFileSync(fd,bytes);fs.fsyncSync(fd);fs.closeSync(fd);fd=undefined;
  fs.renameSync(temp,target);
 }catch(e){if(fd!==undefined)try{fs.closeSync(fd)}catch{}try{fs.unlinkSync(temp)}catch{}throw e}
}

export class CastingService {
 private readonly root:string;
 private readonly manifestPath:string;
 private readonly lockPath:string;
 private readonly configured:()=>boolean;
 private readonly request:(voice:Voice)=>Promise<globalThis.Response>;
 private readonly rateMs:number;
 private active:Voice|null=null;
 constructor(options:Options){
  this.root=path.resolve(options.root);
  this.manifestPath=path.join(this.root,'manifest.json');
  this.lockPath=path.join(this.root,'generate.lock');
  this.configured=options.configured??starConfigured;
  this.request=options.request??requestStar;
  this.rateMs=Math.max(0,options.rateMs??CASTING_LIMIT_MS);
 }
 private audioPath(voice:Voice){return path.join(this.root,voice+'.mp3')}
 private load():Manifest|null{
  try {
   if(!fs.existsSync(this.manifestPath)){
    // Missing manifests must not lead to paid retries for orphaned audio or partial writes.
    if(fs.existsSync(this.root)&&fs.readdirSync(this.root).some(name=>name!=='generate.lock'))return null;
    return freshManifest();
   }
   const m=JSON.parse(fs.readFileSync(this.manifestPath,'utf8')) as Manifest;
   if(!m||m.version!==1||m.phrase!==CASTING_PHRASE||m.model!==CASTING_MODEL||!Number.isFinite(m.lastAttemptAt)||m.lastAttemptAt<0||!m.entries||typeof m.entries!=='object'||Array.isArray(m.entries))return null;
   for(const [key,value] of Object.entries(m.entries)){
    if(!isVoice(key)||!value||!['ready','uncertain','failed'].includes(value.status)||!Number.isFinite(value.startedAt))return null;
   }
   return m;
  }catch{return null}
 }
 private save(m:Manifest){writeAtomic(this.manifestPath,JSON.stringify(m,null,2)+'\n')}
 private readyBytes(voice:Voice,entry:Entry):Buffer|null{
  try{
   if(entry.status!=='ready'||!Number.isSafeInteger(entry.size)||!entry.sha256)return null;
   const f=this.audioPath(voice),stat=fs.statSync(f);
   if(!stat.isFile()||stat.size!==entry.size||stat.size>MAX_AUDIO_BYTES)return null;
   const b=fs.readFileSync(f);return isMp3(b)&&sha256(b)===entry.sha256?b:null;
  }catch{return null}
 }
 private info(voice:Voice,m:Manifest|null):VoiceInfo{
  if(!m)return {id:voice,status:'uncertain',reason:'manifest_unavailable'};
  const e=m.entries[voice];
  if(!e)return fs.existsSync(this.audioPath(voice))?{id:voice,status:'uncertain',reason:'orphan_audio'}:{id:voice,status:'missing'};
  if(e.status==='ready')return this.readyBytes(voice,e)?{id:voice,status:'ready',url:'/api/casting/audio/'+voice}:{id:voice,status:'uncertain',reason:'audio_unavailable'};
  return {id:voice,status:e.status,...(e.reason?{reason:e.reason}:{}),...(e.providerStatus?{providerStatus:e.providerStatus}:{}),...(this.active===voice?{active:true}:{})};
 }
 list(){
  const m=this.load();
  return {phrase:CASTING_PHRASE,model:CASTING_MODEL,voices:STAR_VOICES.map(v=>this.info(v,m)),providerReady:this.configured(),generationBlocked:!m||fs.existsSync(this.lockPath),rateLimitMs:this.rateMs};
 }
 audio(voice:Voice):Buffer|null{
  const m=this.load(),e=m?.entries[voice];return e?this.readyBytes(voice,e):null;
 }
 async generate(voice:Voice):Promise<Outcome>{
  let m=this.load(),info=this.info(voice,m);
  // Ready, failed and uncertain are terminal for this fixed one-attempt casting.
  if(info.status!=='missing')return {httpStatus:200,voice:info};
  if(!this.configured())return {httpStatus:503,voice:{...info,reason:'provider_not_configured'}};
  let lockToken:string|undefined;
  try{
   fs.mkdirSync(this.root,{recursive:true});
   const token=crypto.randomUUID();
   let fd:number|undefined;
   try{fd=fs.openSync(this.lockPath,'wx',0o600);lockToken=token;fs.writeFileSync(fd,token);fs.fsyncSync(fd)}
   finally{if(fd!==undefined)fs.closeSync(fd)}
  }catch(e){
   return {httpStatus:codeOf(e)==='EEXIST'?409:503,voice:{...info,reason:codeOf(e)==='EEXIST'?'busy_or_stale_lock':'storage_unavailable'},retryAfterMs:this.rateMs};
  }
  try{
   m=this.load();info=this.info(voice,m);
   if(info.status!=='missing'||!m)return {httpStatus:200,voice:info};
   const now=Date.now(),wait=Math.max(0,m.lastAttemptAt+this.rateMs-now);
   if(wait>0)return {httpStatus:429,voice:{...info,reason:'rate_limit'},retryAfterMs:wait};
   // Persist the irreversible claim before a provider call. If the process crashes
   // after this point, uncertainty stays on disk and no request is replayed.
   m.entries[voice]={status:'uncertain',startedAt:now,reason:'request_started'};
   m.lastAttemptAt=now;
   try{this.save(m)}catch{return {httpStatus:503,voice:this.info(voice,this.load())}}
   this.active=voice;
   const finish=(status:'failed'|'uncertain',reason:string,providerStatus?:number):Outcome=>{
    m!.entries[voice]={status,startedAt:now,finishedAt:Date.now(),reason,...(providerStatus!==undefined?{providerStatus}:{})};
    try{this.save(m!)}catch{}
    this.active=null;
    return {httpStatus:200,voice:this.info(voice,this.load())};
   };
   let response:globalThis.Response;
   try{response=await this.request(voice)}catch{return finish('uncertain','transport_or_timeout')}
   if(!response.ok){
    const status=response.status;
    try{await response.body?.cancel()}catch{}
    // An explicit client rejection is distinct from an ambiguous timeout/server failure.
    return finish(status>=400&&status<500&&status!==408&&status!==499?'failed':'uncertain','provider_http',status);
   }
   let bytes:Buffer;
   try{bytes=await boundedMp3(response)}catch{return finish('uncertain','invalid_or_incomplete_audio')}
   try{
    // Do not overwrite any file that appeared unexpectedly during an attempt.
    if(fs.existsSync(this.audioPath(voice)))return finish('uncertain','audio_path_occupied');
    writeAtomic(this.audioPath(voice),bytes);
    m.entries[voice]={status:'ready',startedAt:now,finishedAt:Date.now(),size:bytes.length,sha256:sha256(bytes)};
    this.save(m);this.active=null;
    return {httpStatus:200,voice:this.info(voice,this.load())};
   }catch{return finish('uncertain','audio_storage_error')}
  } finally{
   this.active=null;
   // A crashed process leaves its lock behind intentionally. Never delete
   // someone else's lock, and never auto-clear a stale lock.
   if(lockToken!==undefined)try{if(fs.readFileSync(this.lockPath,'utf8')===lockToken)fs.unlinkSync(this.lockPath)}catch{}
  }
 }
}
function localRequest(req:Request){
 const host=req.get('host')??'';
 if(!/^(localhost|127\.0\.0\.1)(:\d+)?$/i.test(host))return false;
 const origin=req.get('origin');
 return !origin||origin.toLowerCase()===('http://'+host).toLowerCase();
}
export function registerCastingRoutes(app:Express,options:Options){
 const svc=new CastingService(options);
 app.get('/api/casting',(req:Request,res:Response)=>{
  if(!localRequest(req))return res.status(403).json({error:'local_only'});
  res.setHeader('Cache-Control','no-store');return res.json(svc.list());
 });
 app.get('/api/casting/audio/:voice',(req:Request,res:Response)=>{
  if(!localRequest(req))return res.status(403).json({error:'local_only'});
  if(!isVoice(req.params.voice))return res.status(404).json({error:'voice_not_found'});
  const bytes=svc.audio(req.params.voice);if(!bytes)return res.status(404).json({error:'audio_not_ready'});
  res.setHeader('Content-Type','audio/mpeg');res.setHeader('Content-Length',String(bytes.length));
  res.setHeader('Cache-Control','private, no-store');res.setHeader('X-Content-Type-Options','nosniff');return res.send(bytes);
 });
 app.post('/api/casting/generate',async(req:Request,res:Response)=>{
  if(!localRequest(req))return res.status(403).json({error:'local_only'});
  if(!req.is('application/json'))return res.status(415).json({error:'json_required'});
  const body=req.body;
  if(!body||typeof body!=='object'||Array.isArray(body)||Object.keys(body).length!==1||!isVoice(body.voice))return res.status(400).json({error:'voice_not_allowed'});
  try{
   const result=await svc.generate(body.voice);
   res.setHeader('Cache-Control','no-store');
   if(result.retryAfterMs!==undefined)res.setHeader('Retry-After',String(Math.max(1,Math.ceil(result.retryAfterMs/1000))));
   return res.status(result.httpStatus).json({...result.voice,...(result.retryAfterMs!==undefined?{retryAfterMs:result.retryAfterMs}:{})});
  }catch{return res.status(503).json({id:body.voice,status:'uncertain',reason:'internal_storage_error'})}
 });
 return svc;
}
