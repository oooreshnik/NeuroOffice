// Owned off-screen Chromium instance. No npm dependencies, port or existing browser profile.
import {spawn} from 'node:child_process'
import {once} from 'node:events'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
export async function chromium(fn){
 const exe=process.env.CHROME||['C:/Program Files/Google/Chrome/Application/chrome.exe','C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe','/usr/bin/chromium','/usr/bin/google-chrome','/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'].find(fs.existsSync)
 if(!exe)throw Error('Set CHROME to Chromium executable')
 const profile=fs.mkdtempSync(path.join(os.tmpdir(),'no-vfx-'))
 const proc=spawn(exe,['--headless=new','--disable-gpu','--disable-background-networking','--disable-sync','--no-default-browser-check','--no-first-run','--disable-extensions','--remote-debugging-pipe','--user-data-dir='+profile,'about:blank'],{stdio:['ignore','ignore','ignore','pipe','pipe'],windowsHide:true})
 let seq=0,buf='',sessionId
 const open=new Map()
 proc.stdio[4].setEncoding('utf8').on('data',s=>{
   buf+=s
   for(let i;(i=buf.indexOf('\0'))>=0;){
     const m=JSON.parse(buf.slice(0,i));buf=buf.slice(i+1)
     open.get(m.id)?.(m);open.delete(m.id)
   }
 })
 const call=(method,params={})=>new Promise((resolve,reject)=>{
   const id=++seq,timer=setTimeout(()=>reject(Error(method+' timeout')),30000)
   open.set(id,m=>{clearTimeout(timer);m.error?reject(Error(m.error.message)):resolve(m.result)})
   proc.stdio[3].write(JSON.stringify({id,method,params,sessionId})+'\0')
 })
 try{
   const {targetId}=await call('Target.createTarget',{url:'about:blank'})
   sessionId=(await call('Target.attachToTarget',{targetId,flatten:true})).sessionId
   const evaluate=async expression=>{
     const x=await call('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true})
     if(x.exceptionDetails)throw Error(x.exceptionDetails.exception?.description??x.exceptionDetails.text)
     return x.result.value
   }
   await fn(call,evaluate)
 }finally{
   sessionId=undefined
   const exited=once(proc,'exit')
   await call('Browser.close').catch(()=>proc.kill())
   await exited
   fs.rmSync(profile,{recursive:true,force:true,maxRetries:5,retryDelay:200})
 }
}
