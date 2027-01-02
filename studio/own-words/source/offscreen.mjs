// Use a clean, owned headless browser for the composite. No existing profile or UI.
import {createRequire} from 'node:module'
const {chromium:engine}=createRequire(import.meta.url)('playwright')
export async function chromium(fn){
 const browser=await engine.launch({headless:true,...(process.env.CHROME?{executablePath:process.env.CHROME}:process.platform==='win32'?{channel:'msedge'}:{}),args:['--disable-gpu']})
 try{
  const page=await browser.newPage({viewport:{width:1080,height:1920}})
  await page.route('**/*',route=>route.abort())
  const session=await page.context().newCDPSession(page)
  const call=(m,o)=>session.send(m,o)
  const ev=async expression=>{
   const x=await call('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true})
   if(x.exceptionDetails)throw Error(x.exceptionDetails.exception?.description??x.exceptionDetails.text)
   return x.result.value
  }
  await fn(call,ev)
 }finally{await browser.close()}
}
