import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import {fileURLToPath} from 'node:url'
import {execFile} from 'node:child_process'
import {promisify} from 'node:util'
import {performance} from 'node:perf_hooks'

const exec=promisify(execFile),studio=fileURLToPath(new URL('../',import.meta.url))
const player=path.join(studio,'engine','player.mjs')
const source=path.join(studio,'public','library','office-kira-gesture.json')
const original=fs.readFileSync(source),data=JSON.parse(original)
const tempRoot=fs.realpathSync.native(os.tmpdir())
const chrome=process.env.CHROME||['C:/Program Files/Google/Chrome/Application/chrome.exe','C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe','/usr/bin/chromium','/usr/bin/google-chrome','/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'].find(fs.existsSync)

function fixture(t){
 const temp=fs.mkdtempSync(path.join(tempRoot,'lottie-production-player-'))
 const scratch=path.join(temp,'scratch'),cwd=path.join(temp,'output');fs.mkdirSync(scratch);fs.mkdirSync(cwd)
 t.after(()=>{
  const resolved=fs.realpathSync.native(temp)
  if(path.dirname(resolved)===tempRoot&&path.basename(resolved).startsWith('lottie-production-player-'))fs.rmSync(resolved,{recursive:true,force:true,maxRetries:5,retryDelay:200})
 })
 const run=(args,env={})=>exec(process.execPath,[player,source,...args],{cwd,env:{...process.env,TMP:scratch,TEMP:scratch,TMPDIR:scratch,...env},windowsHide:true,timeout:75000,maxBuffer:8*1024*1024,encoding:'buffer'})
 return {cwd,scratch,run}
}
const assertPng=(bytes,w,h)=>{assert.equal(bytes.subarray(0,8).toString('hex'),'89504e470d0a1a0a');assert.equal(bytes.readUInt32BE(16),w);assert.equal(bytes.readUInt32BE(20),h)}
function assertRoundtrip(cwd,smoke){
 const out=fs.readFileSync(path.join(cwd,'reopened.json'))
 assert.equal(JSON.stringify(JSON.parse(out)),JSON.stringify(data))
 const report=JSON.parse(fs.readFileSync(path.join(cwd,'editor.json'),'utf8'))
 assert.equal(report.roundTrip,true);assert.equal(report.editorSmoke,smoke);assert.equal(report.transient,true);assert.equal(report.revision,1)
 assert.deepEqual(fs.readFileSync(source),original)
}

test('production player: exact CLI roundtrip without Chromium, screenshots or durable project store',async t=>{
 const {cwd,scratch,run}=fixture(t),start=performance.now()
 const unavailableChrome=path.join(scratch,'not-installed-chromium.exe')
 await run(['studio','reopened.json'],{CHROME:unavailableChrome})
 t.diagnostic('CLI roundtrip ms: '+Math.round(performance.now()-start))
 assertRoundtrip(cwd,false)
 assert.deepEqual(fs.readdirSync(cwd).sort(),['editor.json','reopened.json'])
 assert.deepEqual(fs.readdirSync(scratch),[])
 const saved=fs.readFileSync(path.join(cwd,'reopened.json'))
 await assert.rejects(run(['studio','reopened.json'],{CHROME:unavailableChrome}),/Output exists/)
 await assert.rejects(run(['studio','bad.json','--bogus'],{CHROME:unavailableChrome}),/Usage:/)
 assert.deepEqual(fs.readFileSync(path.join(cwd,'reopened.json')),saved)
 assert.deepEqual(fs.readdirSync(cwd).sort(),['editor.json','reopened.json'])
 assert.deepEqual(fs.readdirSync(scratch),[])
})

test('explicit editor smoke opens real Studio UI and captures three PNGs; numeric renderer produces a real PNG',{skip:!chrome&&'Chromium not installed (set CHROME to run browser QA)'},async t=>{
 const {cwd,scratch,run}=fixture(t),start=performance.now()
 await run(['studio','reopened.json','--editor-smoke'],{CHROME:chrome})
 t.diagnostic('Editor smoke roundtrip ms: '+Math.round(performance.now()-start))
 assertRoundtrip(cwd,true)
 const expected=[0,Math.floor((data.op-data.ip)*.75),data.op-data.ip-1].map(f=>'editor-'+f+'.png')
 for(const name of expected)assertPng(fs.readFileSync(path.join(cwd,name)),390,844)
 assert.deepEqual(fs.readdirSync(cwd).sort(),['editor.json','reopened.json',...expected].sort())
 assert.deepEqual(fs.readdirSync(scratch).filter(n=>n.startsWith('no-lottie-roundtrip-')||n.startsWith('no-vfx-')),[])
 const renderStart=performance.now(),render=await run(['180','45'],{CHROME:chrome})
 t.diagnostic('Numeric renderer one-frame ms: '+Math.round(performance.now()-renderStart))
 assertPng(render.stdout,180,180)
 assert.deepEqual(fs.readdirSync(scratch).filter(n=>n.startsWith('no-lottie-roundtrip-')||n.startsWith('no-vfx-')),[])
 assert.deepEqual(fs.readdirSync(cwd).sort(),['editor.json','reopened.json',...expected].sort())
})
