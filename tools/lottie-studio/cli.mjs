#!/usr/bin/env node
// Local agent-facing Lottie Studio client. No shell dispatch, arbitrary host or server paths.
import {recipes,compose,reference} from './public/recipes.mjs'
import {fileURLToPath as localPath} from 'node:url'
import fs from 'node:fs'
import path from 'node:path'
import crypto from 'node:crypto'
import {pathToFileURL} from 'node:url'
import {validateDocument,MAX_ANIMATION_BYTES} from './lib/store.mjs'
import {validateAnimation,validateTgs} from './lib/exports.mjs'

const ID=/^[a-z0-9][a-z0-9-]{0,79}$/,FORMATS=new Set(['json','tgs','lottie'])
const INPUT_LIMIT=MAX_ANIMATION_BYTES+1024*1024,RESPONSE_LIMIT=16*1024*1024
const HELP=`Lottie Studio · local agent CLI
Usage:
  node cli.mjs recipes
  node cli.mjs compose --preset hello [--name "Название"] [--seconds 4] [--energy 100] [--out file.json]
  node cli.mjs health
  node cli.mjs list
  node cli.mjs get <project-id> [--out animation.json] [--force]
  node cli.mjs inspect <animation.json>
  node cli.mjs inspect --id <project-id>
  node cli.mjs create --name "Название" --file animation.json
  node cli.mjs import --name "Название" --file animation.json|sticker.tgs|animation.lottie
  node cli.mjs update <project-id> --revision <n> --file animation.json [--name "Название"]
  node cli.mjs export <project-id> --format json|tgs|lottie --out file [--force]
All success output is structured JSON. No automatic overwrite, deletion, external network or server path.
Default endpoint http://127.0.0.1:8786; LOTTIE_STUDIO_PORT is a numeric loopback test override.
`
class CliError extends Error{constructor(code,message,{status,revision,exit=1}={}){super(message||code);this.code=code;this.status=status;this.revision=revision;this.exit=exit}}
const usage=message=>{throw new CliError('USAGE',message,{exit:2})}
const ensure=(ok,message)=>{if(!ok)usage(message)}
const projectId=v=>{ensure(typeof v==='string'&&ID.test(v),'Expected a valid project ID');return v}
const revision=v=>{ensure(typeof v==='string'&&/^[1-9]\d{0,14}$/.test(v)&&Number.isSafeInteger(Number(v)),'Supply the exact positive --revision from get/list');return Number(v)}
const name=v=>{ensure(typeof v==='string'&&v.trim().length>0&&v.trim().length<=120&&!/[\u0000-\u001f\u007f-\u009f\u2028\u2029]/.test(v),'Name must be 1–120 characters');return v.trim()}
const text=v=>typeof v==='string'?v.slice(0,320):''
export function parse(argv){
 const [command,...args]=argv
 if(!command||command==='--help'||command==='-h'||command==='help')return {command:'help'}
 const pos=[],options={}
 for(let i=0;i<args.length;i++){
  const arg=args[i]
  if(arg==='--force'){ensure(!('force'in options),'Repeated --force');options.force=true;continue}
  if(arg.startsWith('--')){const key=arg.slice(2);ensure(['name','file','revision','format','out','id','preset','seconds','energy'].includes(key),'Unknown option '+arg);ensure(!(key in options),'Repeated '+arg);ensure(i+1<args.length&&!args[i+1].startsWith('--'),'Missing value for '+arg);options[key]=args[++i]}
  else pos.push(arg)
 }
 const only=(keys,count)=>{ensure(pos.length===count,'Unexpected positional arguments for '+command);ensure(Object.keys(options).every(k=>keys.includes(k)),'Unsupported option for '+command)}
 if(command==='compose'){
  only(['preset','name','seconds','energy','out'],0)
  ensure(recipes.some(r=>r.id===options.preset),'Choose a preset from recipes')
  const seconds=Number(options.seconds??4),energy=Number(options.energy??100)
  ensure(seconds>=2&&seconds<=8&&Number.isInteger(energy)&&energy>=25&&energy<=130,'Expected seconds 2–8, energy 25–130')
  if(options.out!==undefined)ensure(options.out.toLowerCase().endsWith('.json'),'--out requires .json')
  return {command,preset:options.preset,seconds,energy,out:options.out,name:options.name===undefined?undefined:name(options.name)}
 }
 if(['health','list','recipes'].includes(command)){only([],0);return {command}}
 if(command==='get'){only(['out','force'],1);ensure(!options.force||options.out,'--force requires --out');return {command,id:projectId(pos[0]),out:options.out,force:!!options.force}}
 if(command==='inspect'){only(['id'],options.id?0:1);return {command,id:options.id?projectId(options.id):null,file:pos[0]}}
 if(['create','import'].includes(command)){only(['name','file'],0);ensure(options.name&&options.file,'--name and --file are required');return {command,name:name(options.name),file:options.file}}
 if(command==='update'){only(['name','file','revision'],1);ensure(options.file&&options.revision,'--revision and --file are required');return {command,id:projectId(pos[0]),file:options.file,revision:revision(options.revision),name:options.name===undefined?undefined:name(options.name)}}
 if(command==='export'){only(['format','out','force'],1);ensure(FORMATS.has(options.format)&&options.out,'--format json|tgs|lottie and --out are required');return {command,id:projectId(pos[0]),format:options.format,out:options.out,force:!!options.force}}
 usage('Unknown command '+command)
}
function endpoint(env){const raw=env.LOTTIE_STUDIO_PORT||'8786';ensure(/^\d{1,5}$/.test(raw)&&+raw>=1&&+raw<=65535,'LOTTIE_STUDIO_PORT must be 1–65535');return 'http://127.0.0.1:'+Number(raw)}
function strictJson(bytes){try{return JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(bytes))}catch{throw new CliError('INVALID_JSON','Expected valid UTF-8 JSON')}}
function readBytes(file,limit=INPUT_LIMIT){
 ensure(typeof file==='string'&&file.length>0&&file!=='-','Specify a local JSON file')
 const resolved=path.resolve(file),stat=fs.statSync(resolved)
 if(!stat.isFile()||stat.size>limit)throw new CliError('INVALID_FILE','Expected a regular local file no larger than '+limit+' bytes')
 const bytes=fs.readFileSync(resolved);if(bytes.length>limit)throw new CliError('INVALID_FILE','Input too large')
 return bytes
}
function readAnimation(file){const value=strictJson(readBytes(file));validateDocument(value);validateAnimation(value);return value}
function sameFile(a,b){return a.isFile()&&b.isFile()&&!a.isSymbolicLink()&&!b.isSymbolicLink()&&a.nlink===1&&b.nlink===1&&a.dev===b.dev&&a.ino===b.ino&&a.size===b.size&&a.mtimeMs===b.mtimeMs}
function writeOutput(file,bytes,force=false){
 ensure(typeof file==='string'&&file.length>0&&file!=='-','Specify an explicit output file')
 const requested=path.resolve(file),dir=fs.realpathSync.native(path.dirname(requested)),target=path.join(dir,path.basename(requested))
 if(!fs.statSync(dir).isDirectory())throw new CliError('INVALID_OUTPUT','Output parent must exist')
 let prior=null;try{prior=fs.lstatSync(target)}catch(err){if(err.code!=='ENOENT')throw err}
 if(prior&&!force)throw new CliError('OUTPUT_EXISTS','Output exists; choose another file or explicitly use --force')
 if(prior&&(!prior.isFile()||prior.isSymbolicLink()||prior.nlink!==1))throw new CliError('UNSAFE_OUTPUT','Refusing symlink, hardlink or non-file destination')
 // Create a unique temp in same directory then publish without an implicit overwrite.
 const tmp=path.join(dir,'.lottie-cli-'+crypto.randomUUID()+'.tmp')
 let fd
 try{
  fd=fs.openSync(tmp,'wx',0o600);fs.writeFileSync(fd,bytes);fs.fsyncSync(fd);fs.closeSync(fd);fd=undefined
  if(prior){const now=fs.lstatSync(target);if(!sameFile(prior,now))throw new CliError('OUTPUT_CHANGED','Output changed while preparing export');fs.renameSync(tmp,target)}
  else{try{fs.linkSync(tmp,target)}catch(err){if(err.code==='EEXIST')throw new CliError('OUTPUT_EXISTS','Output appeared while preparing export');throw err}}
 }finally{if(fd!==undefined)fs.closeSync(fd);try{fs.unlinkSync(tmp)}catch{}}
 return {path:target,bytes:bytes.length,sha256:crypto.createHash('sha256').update(bytes).digest('hex')}
}
async function boundedBody(response){
 const reader=response.body?.getReader();if(!reader)throw new CliError('INVALID_RESPONSE','Empty server response')
 const chunks=[];let total=0
 try{for(;;){const {done,value}=await reader.read();if(done)break;total+=value.byteLength;if(total>RESPONSE_LIMIT)throw new CliError('RESPONSE_TOO_LARGE','Server response exceeded limit');chunks.push(Buffer.from(value))}return Buffer.concat(chunks,total)}
 catch(err){await reader.cancel().catch(()=>{});throw err}
}
function client(env){
 const base=endpoint(env)
 return async(method,url,data,format=null,binaryType=null)=>{
  // Every URL is built from literal API prefix and a validated project ID.
  const opts={method,redirect:'error',headers:{Accept:format?'application/octet-stream':'application/json'},signal:AbortSignal.timeout(20000)}
  if(data!==undefined){opts.headers['Content-Type']=binaryType||'application/json';opts.body=binaryType?data:JSON.stringify(data)}
  let response;try{response=await fetch(base+url,opts)}catch{throw new CliError('SERVER_UNAVAILABLE','Local Lottie Studio is unavailable; start it and verify the loopback port')}
  const bytes=await boundedBody(response)
  if(!response.ok){let detail;try{detail=strictJson(bytes)}catch{}const code=text(detail?.error)||'HTTP_ERROR';throw new CliError(code,text(detail?.message)||'Server request failed',{status:response.status,revision:Number.isSafeInteger(detail?.revision)?detail.revision:undefined,exit:response.status===409?3:1})}
  if(format){
   const content=String(response.headers.get('content-type')||'').toLowerCase()
   if(format==='json'){if(!content.includes('json'))throw new CliError('INVALID_EXPORT','Unexpected JSON export type');const animation=strictJson(bytes);validateDocument(animation)}
   if(format==='tgs'&&!(bytes[0]===31&&bytes[1]===139))throw new CliError('INVALID_EXPORT','Expected gzip TGS')
   if(format==='lottie'&&!(bytes[0]===80&&bytes[1]===75))throw new CliError('INVALID_EXPORT','Expected dotLottie ZIP')
   return bytes
  }
  return strictJson(bytes)
 }
}
function record(v){if(!v||typeof v.id!=='string'||!ID.test(v.id)||!Number.isSafeInteger(v.revision)||v.revision<1||typeof v.name!=='string'||!v.animation)throw new CliError('INVALID_RESPONSE','Server did not return a project record');return v}
const summary=v=>({id:v.id,name:v.name,revision:v.revision,updatedAt:v.updatedAt})
async function importFile(file,api){const ext=path.extname(file).toLowerCase();if(ext==='.json')return readAnimation(file);ensure(['.tgs','.lottie'].includes(ext),'Import expects .json, .tgs or .lottie');const type=ext==='.tgs'?'application/x-tgsticker':'application/zip',bytes=readBytes(file,ext==='.tgs'?1024*1024:4*1024*1024);const value=await api('POST','/api/import',bytes,null,type);validateDocument(value?.animation);validateAnimation(value.animation);return value.animation}
function inspect(animation){validateDocument(animation);const a=validateAnimation(animation);let tgs;try{tgs={eligible:true,...validateTgs(animation)}}catch(e){tgs={eligible:false,code:text(e.code)||'TGS_INELIGIBLE',message:text(e.message)}}return {animation:a,tgs,featureCounts:{layers:animation.layers.length,assets:Array.isArray(animation.assets)?animation.assets.length:0,textLayers:animation.layers.filter(l=>l?.ty===5).length,shapeLayers:animation.layers.filter(l=>l?.ty===4).length,imageLayers:animation.layers.filter(l=>l?.ty===2).length}}}
export async function run(argv,{env=process.env}={}){
 const x=parse(argv)
 if(x.command==='help')return HELP
 if(x.command==='recipes')return {recipes,seconds:[2,8],energy:[25,130],fps:60}
 if(x.command==='compose'){
  const source=readAnimation(localPath(new URL('./public'+reference,import.meta.url)))
  const animation=compose(source,x)
  if(x.name)animation.nm=x.name
  const report=inspect(animation)
  if(x.out)return {preset:x.preset,...report,output:writeOutput(x.out,Buffer.from(JSON.stringify(animation)),false)}
  const created=record(await client(env)('POST','/api/projects',{name:animation.nm,animation}))
  return {...summary(created),preset:x.preset,preview:endpoint(env)+'/#project='+created.id,...report}
 }
 if(x.command==='inspect'&&!x.id&&path.extname(x.file).toLowerCase()==='.json')return inspect(readAnimation(x.file))
 const api=client(env),url=x.id?'/api/projects/'+projectId(x.id):''
 if(x.command==='health')return api('GET','/api/health')
 if(x.command==='list')return api('GET','/api/projects')
 if(x.command==='get'){const v=record(await api('GET',url));return x.out?{...summary(v),output:writeOutput(x.out,Buffer.from(JSON.stringify(v.animation,null,2)+'\n'),x.force)}:v}
 if(x.command==='inspect'){if(!x.id)return inspect(await importFile(x.file,api));const v=record(await api('GET',url));return {...summary(v),...inspect(v.animation)}}
 if(x.command==='create'||x.command==='import'){const animation=x.command==='create'?readAnimation(x.file):await importFile(x.file,api),v=record(await api('POST','/api/projects',{name:x.name,animation}));return summary(v)}
 if(x.command==='update'){
  const animation=readAnimation(x.file)
  let n=x.name
  if(n===undefined){const existing=record(await api('GET',url));if(existing.revision!==x.revision)throw new CliError('REVISION_CONFLICT','Project changed; reload before saving',{status:409,revision:existing.revision,exit:3});n=existing.name}
  const v=record(await api('PUT',url,{name:n,animation,revision:x.revision}));return summary(v)
 }
 if(x.command==='export'){const bytes=await api('GET',url+'/export/'+x.format,undefined,x.format);return {id:x.id,format:x.format,output:writeOutput(x.out,bytes,x.force)}}
 usage('Unknown command')
}
if(process.argv[1]&&pathToFileURL(path.resolve(process.argv[1])).href===import.meta.url){
 run(process.argv.slice(2)).then(v=>process.stdout.write(typeof v==='string'?v:JSON.stringify(v,null,2)+'\n')).catch(e=>{
  const result={error:text(e.code)||'CLI_ERROR',message:text(e.message)||'Command failed',...(Number.isInteger(e.status)?{status:e.status}:{}),...(Number.isSafeInteger(e.revision)?{revision:e.revision}:{})}
  process.stderr.write(JSON.stringify(result)+'\n');process.exitCode=e.exit||1
 })
}
