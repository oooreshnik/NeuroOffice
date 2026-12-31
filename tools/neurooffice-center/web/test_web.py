import unittest,threading,urllib.request,urllib.error,json
import server
from pathlib import Path
class Test(unittest.TestCase):
 @classmethod
 def setUpClass(c):
  c.s=server.ThreadingHTTPServer(('127.0.0.1',0),server.Handler)
  c.base='http://127.0.0.1:'+str(c.s.server_port)
  threading.Thread(target=c.s.serve_forever,daemon=True).start()
 @classmethod
 def tearDownClass(c):c.s.shutdown();c.s.server_close()
 def open(self,path):return urllib.request.urlopen(self.base+path)
 def test_catalog(self):
  with self.open('/api/index') as r:d=json.load(r)
  new=[s for s in d['stories'] if s.get('collection')=='shorts-66']
  self.assertEqual(len(new),66)
  self.assertEqual(len(d['episodes']),5);self.assertEqual(len(d['cast']),19)
  self.assertIn('YouTube',d['research'])
  self.assertEqual({name for s in new for name in s['characters']},{c['name'] for c in d['cast']})
  self.assertEqual(sorted(s['pick']['rank'] for s in new if s['pick']),list(range(1,13)))
  self.assertEqual(len({s['category'] for s in new}),11)
  self.assertEqual(len({s['source'] for s in new}),11)
  reading=server.read(server.REPO/'editorial/shorts-66/READING.md')
  for field in ('id','title','hook','punchline','number'):
   self.assertEqual(len({s[field] for s in new}),66)
  for s in new:
   self.assertEqual(s['packet']['origin']['id'],s['id'])
   self.assertEqual(s['packet']['ideas'][0]['beats'],s['beats'])
   self.assertIn(s['id'],reading)
   self.assertIn(s['punchline'],reading)
   self.assertIn('Чатик',s['characters'])
   self.assertTrue(s['notes'] and s['visual_gag'] and s['mechanism'])
   self.assertEqual(s['status'],'proposed')
   self.assertIn(s['hook'],s['beats'][0]);self.assertIn(s['punchline'],s['beats'][-2])
   cursor=0
   for beat in s['beats']:
    start,end=map(int,beat.split(' с. ')[0].split('–'))
    self.assertEqual(start,cursor);self.assertGreater(end,start)
    cursor=end
   self.assertEqual(cursor,s['duration']);self.assertTrue(15<=cursor<=30)
   for field in ('source','script'):
    self.assertIsNotNone(server.safe_file(server.REPO,s[field],server.REPO_ROOTS))
  for path in ('/stories.js','/repo/'+new[0]['source'],'/repo/'+new[0]['script']):
   with self.open(path) as r:self.assertEqual(r.status,200)
  self.assertTrue(all(x.get('status') for x in d['stories']))
  self.assertTrue(all(x.get('publication') for x in d['episodes']))
  self.assertTrue(all(x.get('asset_state') for x in d['cast']))
  self.assertEqual({x['id'] for x in d['episodes'] if x['format']=='short_sketch'},set(d['canon']['legacy_short_ids']))
  self.assertTrue(all(x['format'] is None for x in d['episodes'] if x['id'] not in d['canon']['legacy_short_ids']))
  participation={x['id']:x.get('participation') for x in d['cast']}
  self.assertEqual(sum(v=='regular' for v in participation.values()),11)
  self.assertEqual(sum(v=='guest' for v in participation.values()),8)
  self.assertEqual(participation['chatik'],'regular')
  self.assertEqual({k for k,v in participation.items() if v=='guest'},{'planchik','fact','iskra','bukva','buffer','econom','tick','zen'})
 def test_canon(self):
  with self.open('/api/index') as r:d=json.load(r)
  self.assertEqual(d['bible'][0]['path'],'universe/CANON.md')
  self.assertTrue(d['bible'][0]['text'])
  with self.open('/repo/universe/canon.json') as r:
   self.assertEqual(d['canon'],json.load(r))
  self.assertEqual(d['canon']['status'],'approved_foundation')
  self.assertEqual(set(d['canon']['legacy_short_ids']),{'01-ya-za','02-quiet-exit','03-not-a-robot','04-five-stars','05-rollback'})
  self.assertIsNone(server.episode_format('06-unknown',d['canon']))
  self.assertIsNone(server.episode_format('01-ya-za',{}))
  for key,participation in [('permanent_cast_ids','regular'),('reserved_guest_ids','guest')]:
   self.assertEqual(set(d['canon'][key]),{x['id'] for x in d['cast'] if x.get('participation')==participation})
  main=d['canon']['formats']['main_episode'];short=d['canon']['formats']['short_sketch']
  self.assertEqual((main['aspect_ratio'],main['duration_seconds'],main['loop_required']),('16:9',{'min':180,'max':300},False))
  self.assertEqual((short['aspect_ratio'],short['duration_seconds'],short['main_episode_number']),('9:16',{'min':15,'max':30},False))
  with self.open('/repo/universe/CANON.md') as r:
   self.assertEqual(d['bible'][0]['text'],r.read().decode('utf-8-sig').replace('\r\n','\n'))
 def test_assets(self):
  for u in ['/','/app.js','/style.css','/repo/cast/robots/chatik/portrait.png','/repo/episodes/01-ya-za/README.md','/center/motion-library-drafts/robots/manifest.json']:
   with self.open(u) as r:self.assertEqual(r.status,200)
 def blocked(self,path):
  with self.assertRaises(urllib.error.HTTPError) as ctx:self.open(path)
  self.assertEqual(ctx.exception.code,404)
 def test_traversal(self):
  for p in ['/repo/tools/tembr/.env.local','/repo/cast/../../.git/config','/repo/cast/%2e%2e/%2e%2e/.git/config','/center/../web/server.py','/audio/../../foo','/repo/studio/media/nofoley.wav','/repo/cast/manifest.json:stream','/repo/cast/..%5c..%5c.env']:
   self.blocked(p)
 def test_lottie(self):
  with self.open('/lottie/library/office-cast.json') as r: actors=json.load(r)['characters']
  self.assertTrue({'vera','chatik'}.issubset({c['id'] for c in actors}))
  for c in actors:
   with self.open('/lottie/library/office-'+c['id']+'.json') as r: a=json.load(r)
   self.assertEqual(a['layers'][0]['mn'],'neurooffice.'+c['id'])
   self.assertEqual(a['fr'],60)
  for path in ['/lottie/perform.mjs','/lottie/vendor/lottie_light.min.js','/lottie.js']:
   with self.open(path) as r:self.assertIn('javascript',r.headers['Content-Type'])
  for path in ['/lottie/../server.py','/lottie/library/../app.mjs','/lottie/data/projects','/lottie/server.mjs']:self.blocked(path)
 def test_audio(self):
  # The printer belongs to the optional local two-words probe.
  with self.open('/audio/mix.office') as r:self.assertEqual(r.status,200)
  if (server.REPO/'studio/two-words/audio/printer.wav').is_file():
   with self.open('/audio/sfx.printer') as r:self.assertEqual(r.status,200)
  else:
   self.blocked('/audio/sfx.printer')
  self.blocked('/audio/invalid-cue')
 def test_range(self):
  req=urllib.request.Request(self.base+'/repo/episodes/01-ya-za/office.mp4',headers={'Range':'bytes=0-99'})
  with urllib.request.urlopen(req) as r:self.assertEqual(r.status,206);self.assertEqual(len(r.read()),100)
 def test_no_write(self):
  with self.assertRaises(urllib.error.HTTPError) as ctx:urllib.request.urlopen(urllib.request.Request(self.base+'/api/index',data=b'{}',method='POST'))
  self.assertEqual(ctx.exception.code,405)
if __name__=='__main__':unittest.main(verbosity=2)
