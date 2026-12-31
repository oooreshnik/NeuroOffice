import http from 'node:http'
import fs from 'node:fs'
import path from 'node:path'
import {fileURLToPath,pathToFileURL} from 'node:url'
import {makeStore,validateDocument,HttpError,MAX_ANIMATION_BYTES} from './lib/store.mjs'
import * as formats from './lib/exports.mjs'

const HOME=path.dirname(fileURLToPath(import.meta.url))
const MAX_BODY=MAX_ANIMATION_BYTES+64*1024
const DEFAULT_PORT=8786
const normal=(a,b)=>process.platform==='win32'?a.toLowerCase()===b.toLowerCase():a===b
const STATIC=new Map([['.html','text/html; charset=utf-8'],['.js','text/javascript; charset=utf-8'],['.mjs','text/javascript; charset=utf-8'],['.css','text/css; charset=utf-8'],['.json','application/json; charset=utf-8'],['.png','image/png'],['.jpg','image/jpeg'],['.jpeg','image/jpeg'],['.webp','image/webp'],['.gif','image/gif'],['.ico','image/x-icon'],['.woff','font/woff'],['.woff2','font/woff2'],['.map','application/json; charset=utf-8']])
const CSP="default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; font-src 'self'; connect-src 'self'; media-src 'self' blob:; object-src 'none'; base-uri 'none'; frame-src 'none'; frame-ancestors 'none'; form-action 'none'"
function response(res,status,body,type='application/json; charset=utf-8',extra={}){
  const bytes=Buffer.isBuffer(body)?body:Buffer.from(typeof body==='string'?body:JSON.stringify(body),'utf8')
  res.writeHead(status,{'Content-Type':type,'Content-Length':bytes.length,'X-Content-Type-Options':'nosniff','Content-Security-Policy':CSP,'Referrer-Policy':'no-referrer','Cross-Origin-Resource-Policy':'same-origin','X-Frame-Options':'DENY','Cache-Control':'no-store',...extra})
  res.end(bytes)
}
function apiError(res,e){
  const status=Number.isInteger(e?.status)&&e.status>=400&&e.status<=599?e.status:500
  const code=e?.code&&typeof e.code==='string'&&/^[A-Z_]{1,50}$/.test(e.code)?e.code:'INTERNAL_ERROR'
  const message=status>=500?'Request could not be completed.':typeof e?.message==='string'?e.message.slice(0,200):code
  response(res,status,{error:code,message,...(status===409&&Number.isSafeInteger(e.revision)?{revision:e.revision}:{})})
}
function bad(status,code,message){return new HttpError(status,code,message)}
function contentType(req){return String(req.headers['content-type']||'').split(';')[0].trim().toLowerCase()}
async function readBody(req,limit=MAX_BODY){
  const length=req.headers['content-length']
  if(length!==undefined&&(!/^\d+$/.test(length)||Number(length)>limit)){req.resume();throw bad(413,'BODY_TOO_LARGE')}
  return new Promise((resolve,reject)=>{
    const chunks=[];let total=0,settled=false
    const fail=e=>{if(settled)return;settled=true;reject(e)}
    req.on('data',chunk=>{
      total+=chunk.length
      if(total>limit){chunks.length=0;fail(bad(413,'BODY_TOO_LARGE'));return}
      if(!settled)chunks.push(chunk)
    })
    req.on('end',()=>{if(!settled){settled=true;resolve(Buffer.concat(chunks,total))}})
    req.on('error',()=>fail(bad(400,'INVALID_BODY')))
    req.on('aborted',()=>fail(bad(400,'REQUEST_ABORTED')))
  })
}
async function json(req){
  if(contentType(req)!=='application/json')throw bad(415,'UNSUPPORTED_MEDIA_TYPE','Use application/json')
  const bytes=await readBody(req)
  let value
  try{value=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(bytes))}catch{throw bad(400,'INVALID_JSON')}
  if(!value||typeof value!=='object'||Array.isArray(value)||Object.hasOwn(value,'__proto__'))throw bad(400,'INVALID_JSON')
  return value
}
function checkedAnimation(animation){
  validateDocument(animation)
  try{return formats.validateAnimation(animation)}
  catch(e){throw bad(400,'INVALID_LOTTIE',typeof e?.message==='string'?e.message.slice(0,180):'Invalid Lottie document')}
}
function staticFile(publicDir,pathname){
  let decoded
  try{decoded=decodeURIComponent(pathname)}catch{throw bad(400,'BAD_PATH')}
  if(!decoded.startsWith('/')||/[\0\\:\x00-\x1f\x7f]/.test(decoded))throw bad(400,'BAD_PATH')
  const parts=(decoded==='/'?'/index.html':decoded).slice(1).split('/')
  if(parts.some(x=>!x||x==='.'||x==='..'||x.startsWith('.')||x.endsWith('.')||x.endsWith(' ')))throw bad(404,'NOT_FOUND')
  const root=fs.realpathSync.native(publicDir)
  if(!normal(path.resolve(publicDir),root)||fs.lstatSync(publicDir).isSymbolicLink())throw bad(404,'NOT_FOUND')
  let current=root
  try{
    for(const [i,name] of parts.entries()){
      current=path.join(current,name)
      const st=fs.lstatSync(current)
      if(st.isSymbolicLink()||!normal(fs.realpathSync.native(current),current)||(i<parts.length-1?!st.isDirectory():!st.isFile()||st.nlink!==1||st.size>20*1024*1024))throw Error('Unsafe public file')
    }
    const type=STATIC.get(path.extname(current).toLowerCase())
    if(!type)throw Error('Unsupported asset')
    return {type,data:fs.readFileSync(current)}
  }catch{throw bad(404,'NOT_FOUND')}
}
function localRequest(req,server){
  const port=server.address()?.port,host='127.0.0.1:'+port,origin='http://'+host
  if(req.socket.remoteAddress!=='127.0.0.1'&&req.socket.remoteAddress!=='::ffff:127.0.0.1')throw bad(403,'LOOPBACK_ONLY')
  if(req.headers.host!==host||req.headers.origin!==undefined&&req.headers.origin!==origin||req.headers['sec-fetch-site']==='cross-site')throw bad(403,'ORIGIN_DENIED')
  if(typeof req.url!=='string'||!req.url.startsWith('/')||req.url.startsWith('//')||/[\0\\]/.test(req.url)||/%(?:2e|2f|5c|00)/i.test(req.url.split('?')[0])||req.url.split('?')[0].split('/').some(x=>x==='.'||x==='..'))throw bad(400,'BAD_PATH')
  return new URL(req.url,origin)
}
export function createServer({dataDir=path.join(HOME,'data','projects'),publicDir=path.join(HOME,'public')}={}){
  const store=makeStore({dataDir,validateAnimation:checkedAnimation})
  const server=http.createServer({maxHeaderSize:8192,requestTimeout:15000,headersTimeout:8000},async(req,res)=>{
    try{
      const url=localRequest(req,server),pathname=url.pathname,method=req.method
      if(pathname==='/api/health'&&method==='GET')return response(res,200,{ok:true,service:'lottie-studio',version:'1.0.0'})
      if(pathname==='/api/projects'){
        if(method==='GET')return response(res,200,{projects:store.list()})
        if(method==='POST')return response(res,201,store.create(await json(req)))
        throw bad(405,'METHOD_NOT_ALLOWED')
      }
      if(pathname==='/api/import'&&method==='POST'){
        const type=contentType(req)
        let animation
        if(type==='application/json'){const body=await json(req);animation=body.animation??body}
        else if(['application/gzip','application/x-tgsticker','application/x-tgs'].includes(type)&&typeof formats.importTgs==='function'){
          try{animation=await formats.importTgs(await readBody(req,1024*1024))}catch(e){if(e instanceof HttpError)throw e;throw bad(400,'INVALID_IMPORT','Invalid or unsupported TGS file')}
        }else if(['application/zip','application/dotlottie+zip','application/x-lottie'].includes(type)&&typeof formats.importLottie==='function'){
          try{animation=await formats.importLottie(await readBody(req,4*1024*1024))}catch(e){if(e instanceof HttpError)throw e;throw bad(400,'INVALID_IMPORT','Invalid or unsupported dotLottie file')}
        }else throw bad(415,'UNSUPPORTED_MEDIA_TYPE','This import format is not supported')
        checkedAnimation(animation)
        return response(res,200,{animation})
      }
      const match=/^\/api\/projects\/([a-z0-9][a-z0-9-]{0,79})(?:\/export\/(json|tgs|lottie))?$/.exec(pathname)
      if(match){
        const [,id,format]=match
        if(format){
          if(method!=='GET')throw bad(405,'METHOD_NOT_ALLOWED')
          const record=store.get(id),fn={json:formats.exportJson,tgs:formats.exportTgs,lottie:formats.exportLottie}[format]
          let bytes
          try{bytes=await fn(record.animation)}catch(e){throw bad(422,'EXPORT_INCOMPATIBLE',typeof e?.message==='string'?e.message.slice(0,180):'Animation cannot be exported in this format')}
          if(!Buffer.isBuffer(bytes))throw Error('Export did not return bytes')
          return response(res,200,bytes,{json:'application/json; charset=utf-8',tgs:'application/x-tgsticker',lottie:'application/zip'}[format],{'Content-Disposition':'attachment; filename="'+record.id+'.'+format+'"'})
        }
        if(method==='GET')return response(res,200,store.get(id))
        if(method==='PUT')return response(res,200,store.update(id,await json(req)))
        if(method==='DELETE'){const body=await json(req);return response(res,200,store.remove(id,body.revision))}
        throw bad(405,'METHOD_NOT_ALLOWED')
      }
      if(pathname==='/api'||pathname.startsWith('/api/'))throw bad(404,'NOT_FOUND')
      if(method!=='GET'&&method!=='HEAD')throw bad(405,'METHOD_NOT_ALLOWED')
      const asset=staticFile(publicDir,pathname)
      if(method==='HEAD'){res.writeHead(200,{'Content-Type':asset.type,'Content-Length':asset.data.length,'Content-Security-Policy':CSP,'X-Content-Type-Options':'nosniff','Cache-Control':'no-store'});return res.end()}
      return response(res,200,asset.data,asset.type)
    }catch(e){if(!res.headersSent&&!res.destroyed)apiError(res,e);else res.end()}
  })
  server.on('clientError',(_e,socket)=>{if(socket.writable)socket.end('HTTP/1.1 400 Bad Request\r\nConnection: close\r\n\r\n')})
  return server
}
if(process.argv[1]&&pathToFileURL(path.resolve(process.argv[1])).href===import.meta.url){
  const value=process.env.PORT===undefined?DEFAULT_PORT:Number(process.env.PORT)
  if(!Number.isInteger(value)||value<0||value>65535){console.error('Invalid PORT');process.exitCode=1}
  else{
    const server=createServer()
    server.on('error',e=>{console.error(e.code==='EADDRINUSE'?'Port already occupied; no existing process was changed.':'Lottie Studio could not start.');process.exitCode=1})
    server.listen(value,'127.0.0.1',()=>console.log('Lottie Studio: http://127.0.0.1:'+server.address().port+'/'))
  }
}
