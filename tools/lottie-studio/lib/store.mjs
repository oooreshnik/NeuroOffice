import fs from 'node:fs'
import path from 'node:path'
import crypto from 'node:crypto'

export class HttpError extends Error {
  constructor(status, code, message=code) { super(message); this.status=status; this.code=code }
}
export const MAX_ANIMATION_BYTES=3*1024*1024
const ID=/^[a-z0-9][a-z0-9-]{0,79}$/
const namePattern=/[\x00-\x1f\x7f-\x9f\u2028\u2029]/u
const byteLength=v=>Buffer.byteLength(JSON.stringify(v),'utf8')
const same=(a,b)=>process.platform==='win32'?a.toLowerCase()===b.toLowerCase():a===b
const fail=(code='INVALID_ANIMATION',message='Invalid animation')=>{throw new HttpError(400,code,message)}
function requireDir(dir) {
  const stat=fs.lstatSync(dir)
  if(!stat.isDirectory()||stat.isSymbolicLink()||!same(fs.realpathSync.native(dir),path.resolve(dir)))throw new Error('Unsafe storage directory')
}
function safeAsset(asset) {
  if(!Object.hasOwn(asset,'p'))return
  const p=asset.p,u=asset.u||''
  if(typeof p!=='string'||typeof u!=='string'||p.length>MAX_ANIMATION_BYTES||u.length>300)fail('INVALID_ASSET')
  if(asset.e===1||asset.e===true){
    if(u||!/^data:image\/(?:png|jpeg|webp);base64,[A-Za-z0-9+/]+={0,2}$/.test(p))fail('INVALID_ASSET','Only embedded raster images are accepted')
    return
  }
  const combined=u+p
  if(!/^(?:assets|library|references)\/(?:[A-Za-z0-9_-][A-Za-z0-9_.-]*\/)*[A-Za-z0-9_-][A-Za-z0-9_.-]*\.(?:png|jpe?g|webp|gif)$/i.test(combined)||combined.split('/').some(v=>v==='.'||v==='..'||v.endsWith('.')))fail('INVALID_ASSET','Asset must reference a local public raster')
}
export function validateDocument(animation) {
  if(!animation||typeof animation!=='object'||Array.isArray(animation))fail()
  let count=0
  function visit(v,depth=0){
    if(++count>120000||depth>64)fail('ANIMATION_TOO_COMPLEX')
    if(v===null||typeof v==='boolean'||typeof v==='string')return
    if(typeof v==='number'){if(!Number.isFinite(v))fail();return}
    if(Array.isArray(v)){for(const x of v)visit(x,depth+1);return}
    if(typeof v!=='object'||Object.getPrototypeOf(v)!==Object.prototype)fail()
    for(const [k,x] of Object.entries(v)){
      if(['__proto__','prototype','constructor','script','expression','eval'].includes(k)||k==='x'&&typeof x==='string'&&x.trim())fail('UNSAFE_EXPRESSION','Executable animation expressions are not accepted')
      if(typeof x==='string'&&/^(?:javascript:|vbscript:|data:text\/html|data:image\/svg\+xml)/i.test(x.trim()))fail('UNSAFE_CONTENT')
      visit(x,depth+1)
    }
  }
  visit(animation)
  if(byteLength(animation)>MAX_ANIMATION_BYTES)fail('ANIMATION_TOO_LARGE')
  if(typeof animation.v!=='string'||!animation.v||!Array.isArray(animation.layers)||![animation.fr,animation.ip,animation.op,animation.w,animation.h].every(Number.isFinite)||animation.fr<=0||animation.fr>240||animation.op<=animation.ip||animation.w<=0||animation.h<=0||animation.w>8192||animation.h>8192||animation.op-animation.ip>100000)fail('INVALID_LOTTIE','Expected a bounded Lottie animation document')
  if(animation.assets!==undefined){
    if(!Array.isArray(animation.assets)||animation.assets.length>1000)fail('INVALID_ASSET')
    for(const asset of animation.assets){if(!asset||typeof asset!=='object'||Array.isArray(asset))fail('INVALID_ASSET');safeAsset(asset)}
  }
  // Lottie web fonts can otherwise fetch externally.
  const fonts=animation.fonts?.list
  if(fonts!==undefined){
    if(!Array.isArray(fonts)||fonts.length>500)fail('INVALID_FONTS')
    for(const f of fonts)if(f?.fPath||[1,2,3].includes(f?.fOrigin))fail('INVALID_FONTS','External font loading is not accepted')
  }
  return animation
}
function validateName(value){
  if(typeof value!=='string'||!value.trim()||value.trim().length>120||namePattern.test(value))throw new HttpError(400,'INVALID_NAME','Project name must be 1–120 characters')
  return value.trim()
}
export function makeStore({dataDir,validateAnimation=validateDocument,now=()=>new Date()}){
  const dir=path.resolve(dataDir)
  let ancestor=dir
  while(!fs.existsSync(ancestor)){const parent=path.dirname(ancestor);if(parent===ancestor)throw Error('Storage ancestor unavailable');ancestor=parent}
  requireDir(ancestor)
  fs.mkdirSync(dir,{recursive:true})
  requireDir(dir)
  const file=id=>{
    if(typeof id!=='string'||!ID.test(id))throw new HttpError(404,'NOT_FOUND')
    requireDir(dir)
    return path.join(dir,id+'.json')
  }
  function load(id){
    const target=file(id)
    let fd
    try{
      const before=fs.lstatSync(target)
      if(!before.isFile()||before.isSymbolicLink()||before.nlink!==1||before.size>MAX_ANIMATION_BYTES+2048||!same(fs.realpathSync.native(target),target))throw new Error('Unsafe project file')
      fd=fs.openSync(target,fs.constants.O_RDONLY|(fs.constants.O_NOFOLLOW||0))
      const stat=fs.fstatSync(fd)
      if(!stat.isFile()||stat.nlink!==1||stat.ino!==before.ino||stat.dev!==before.dev||stat.size!==before.size)throw new Error('Project file changed')
      const data=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(fs.readFileSync(fd)))
      const after=fs.fstatSync(fd)
      if(after.size!==stat.size||after.mtimeMs!==stat.mtimeMs)throw new Error('Project file changed')
      if(data.id!==id||!Number.isSafeInteger(data.revision)||data.revision<1||typeof data.updatedAt!=='string'||!Number.isFinite(Date.parse(data.updatedAt)))throw new Error('Invalid stored record')
      validateName(data.name);validateAnimation(data.animation)
      return data
    }catch(e){if(e.code==='ENOENT')throw new HttpError(404,'NOT_FOUND');if(e.status===404)throw e;throw new HttpError(500,'PROJECT_STORAGE_ERROR','Stored project cannot be read safely')}
    finally{if(fd!==undefined)fs.closeSync(fd)}
  }
  function save(record,newRecord=false){
    const target=file(record.id)
    const tmp=path.join(dir,'.tmp-'+crypto.randomUUID())
    const body=JSON.stringify(record)
    if(Buffer.byteLength(body)>MAX_ANIMATION_BYTES+2048)throw new HttpError(413,'PROJECT_TOO_LARGE')
    let fd
    try{
      fd=fs.openSync(tmp,'wx',0o600);fs.writeFileSync(fd,body);fs.fsyncSync(fd);fs.closeSync(fd);fd=undefined
      requireDir(dir)
      if(newRecord){fs.linkSync(tmp,target);fs.unlinkSync(tmp)}
      else {const stat=fs.lstatSync(target);if(!stat.isFile()||stat.isSymbolicLink()||stat.nlink!==1||!same(fs.realpathSync.native(target),target))throw new Error('Unsafe destination');fs.renameSync(tmp,target)}
    }catch(e){throw new HttpError(500,'PROJECT_STORAGE_ERROR','Project could not be saved')}
    finally{if(fd!==undefined)fs.closeSync(fd);try{fs.unlinkSync(tmp)}catch{}}
    return record
  }
  function locked(id,fn){
    const target=file(id),lock=target+'.lock';let fd
    try{fd=fs.openSync(lock,'wx',0o600)}
    catch(e){if(e.code==='EEXIST')throw new HttpError(409,'PROJECT_BUSY','Another local writer holds this project. Retry after it completes.');throw new HttpError(500,'PROJECT_STORAGE_ERROR')}
    try{return fn()}finally{fs.closeSync(fd);try{fs.unlinkSync(lock)}catch{}}
  }
  return {
    list(){
      requireDir(dir)
      const records=[]
      for(const entry of fs.readdirSync(dir,{withFileTypes:true})){
        if(!entry.isFile()||!entry.name.endsWith('.json'))continue
        const id=entry.name.slice(0,-5);if(!ID.test(id))continue
        const {id:recordId,name,updatedAt,revision}=load(id)
        records.push({id:recordId,name,updatedAt,revision})
      }
      return records.sort((a,b)=>b.updatedAt.localeCompare(a.updatedAt)||a.id.localeCompare(b.id))
    },
    get:load,
    create({name,animation}={}){
      name=validateName(name);validateAnimation(animation)
      const slug=name.toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'').slice(0,40)||'project'
      const id=slug+'-'+crypto.randomBytes(6).toString('hex')
      return save({id,name,revision:1,animation,updatedAt:now().toISOString()},true)
    },
    update(id,{name,animation,revision}={}){
      if(!Number.isSafeInteger(revision)||revision<1)throw new HttpError(400,'INVALID_REVISION')
      return locked(id,()=>{
        const old=load(id)
        if(old.revision!==revision){const e=new HttpError(409,'REVISION_CONFLICT','Project changed; reload before saving');e.revision=old.revision;throw e}
        name=validateName(name);validateAnimation(animation)
        return save({id,name,animation,revision:old.revision+1,updatedAt:now().toISOString()})
      })
    },
    remove(id,revision){
      if(!Number.isSafeInteger(revision)||revision<1)throw new HttpError(400,'INVALID_REVISION')
      return locked(id,()=>{
        const old=load(id)
        if(old.revision!==revision){const e=new HttpError(409,'REVISION_CONFLICT','Project changed; reload before deleting');e.revision=old.revision;throw e}
        fs.unlinkSync(file(id));return {id,deleted:true}
      })
    }
  }
}
