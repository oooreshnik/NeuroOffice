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
  self.assertEqual(len(d['stories']),13);self.assertEqual(len(d['episodes']),5);self.assertEqual(len(d['cast']),19)
  self.assertTrue(all(x.get('status') for x in d['stories']))
  self.assertTrue(all(x.get('publication') for x in d['episodes']))
  self.assertTrue(all(x.get('asset_state') for x in d['cast']))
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
  with self.open('/audio/sfx.printer') as r:self.assertEqual(r.status,200)
  self.blocked('/audio/invalid-cue')
 def test_range(self):
  req=urllib.request.Request(self.base+'/repo/episodes/01-ya-za/office.mp4',headers={'Range':'bytes=0-99'})
  with urllib.request.urlopen(req) as r:self.assertEqual(r.status,206);self.assertEqual(len(r.read()),100)
 def test_no_write(self):
  with self.assertRaises(urllib.error.HTTPError) as ctx:urllib.request.urlopen(urllib.request.Request(self.base+'/api/index',data=b'{}',method='POST'))
  self.assertEqual(ctx.exception.code,405)
if __name__=='__main__':unittest.main(verbosity=2)
