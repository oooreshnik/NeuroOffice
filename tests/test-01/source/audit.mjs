// Run from tests/test-01 after catalog.py. Does not open Studio or change any scene.
import assert from 'node:assert/strict'
import fs from 'node:fs'
import {createHash} from 'node:crypto'
import {importLottie,exportJson} from '../../../tools/lottie-studio/lib/exports.mjs'

const read=f=>JSON.parse(fs.readFileSync(f,'utf8'))
const manifest=read('manifest.json'), library=read('profile-library.json')
const hashes={}
function sha(f){
 if(!hashes[f]){
  const bytes=fs.readFileSync(f)
  assert(bytes.length>0,f)
  const data=/\.(?:json|py|mjs)$/.test(f)?bytes.toString('utf8').replace(/\r\n/g,'\n'):bytes
  hashes[f]=createHash('sha256').update(data).digest('hex')
 }
 return hashes[f]
}
assert.equal(sha(manifest.sources.music),manifest.sources.musicSha256)
for(const f of [...manifest.code,...manifest.sources.voice,manifest.sources.shots])sha(f)
assert.deepEqual(library.profiles.map(p=>p.id),manifest.profiles.map(p=>'test01/'+p.id))
const takes=new Set(), videos=new Set()
for(const [i,p] of manifest.profiles.entries()){
 const item=library.profiles[i]
 assert.equal(item.name,p.name)
 assert.equal(item.test_metrics.frames,p.frames)
 assert.deepEqual(item.beats,p.beats)
 for(const path of Object.values({...library.evidence,...item.assets}))assert(fs.existsSync('../../'+path),path)
 for(const path of Object.values({...p.files,...p.stems,...p.checks}))sha(path)
 const movie=read(p.files['animation.json'])
 assert.equal(movie.op,p.frames)
 assert.equal(movie.fr,30)
 assert.deepEqual(movie.assets,[])
 assert.deepEqual(importLottie(fs.readFileSync(p.files['source/edit.lottie'])),movie)
 assert.deepEqual(JSON.parse(exportJson(movie)),movie)
 assert.deepEqual(movie.markers.map(m=>m.tm),[0,...p.metrics.editFrames])
 assert(p.metrics.mouthCurveVerified && p.metrics.sourceCorrelation>.96 && p.metrics.truePeak<0)
 assert(p.playback.length===2 && p.playback.every(t=>t.ended))
 if(p.id>='K'){
  const loop='qa/'+p.id+'/loop-playback.json'
  assert(read(loop).ended && Math.abs(read(loop).duration-10)<.05)
  sha(loop)
 }
 assert.equal(sha(p.files['final.mp4']),p.metrics.sha256)
 videos.add(p.metrics.sha256)
 for(const line of p.lines){
  assert.equal(sha(line.take),line.sha256)
  takes.add(line.sha256)
 }
 console.log(p.id,p.frames,p.metrics.sha256.slice(0,12))
}
assert.equal(videos.size,manifest.profiles.length)
assert.equal(takes.size,manifest.profiles.length*7)
for(const f of fs.readdirSync('source/takes',{recursive:true}))if(f.endsWith('.wav'))sha('source/takes/'+f.replaceAll('\\','/'))
for(const ref of manifest.references)for(const f of ref.files)sha(f)
const sorted=Object.fromEntries(Object.entries(hashes).sort(([a],[b])=>a<b?-1:1))
const body=JSON.stringify({normalization:'LF for JSON, Python and MJS. Binary files unchanged.',sha256:sorted},null,2)+'\n'
if(process.argv.includes('--write'))fs.writeFileSync('qa/hashes.json',body)
else assert.equal(fs.readFileSync('qa/hashes.json','utf8').replace(/\r\n/g,'\n'),body)
console.log(videos.size,'masters,',takes.size,'takes,',Object.keys(hashes).length,'files')
