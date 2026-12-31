import context as c
import unittest
from pathlib import Path

class ContextTests(unittest.TestCase):
    def setUp(self):
        self.repo=c.Repo(c.DEFAULT_REPO)
    def test_catalog(self):
        d=c.catalog(self.repo)
        self.assertEqual(d['schema'],c.SCHEMA)
        shared=[s for s in d['stories'] if s['source'].startswith('editorial/shorts-66/')]
        local=list((self.repo.root/'tools/writers-room/data/scripts-13').glob('[0-9][0-9].json'))
        self.assertEqual(len(shared),66)
        self.assertEqual((len(d['episodes']),len(d['stories']),len(d['characters']),len(d['stages'])),(5,66+len(local),19,5))
        for key in ['episodes','stories','characters','stages']:
            self.assertEqual(len({x['id'] for x in d[key]}),len(d[key]))
        self.assertTrue(all(s['status']=='proposed' for s in d['stories']))
    def test_safe_paths(self):
        for name in ['../foo','studio/../../x','/studio/README.md','C:/studio/a','studio/.env','studio/node_modules/foo','studio\\README.md']:
            with self.subTest(name=name),self.assertRaises(ValueError): c.safe(self.repo.root,name)
        self.assertTrue(c.safe(self.repo.root,'studio/README.md').is_relative_to(self.repo.root))
    def test_output_guard(self):
        with self.assertRaises(ValueError): c.output_path(self.repo.root/'unsafe.json')
    def test_real_pilot(self):
        m,chars,b=c.selected(self.repo,'04-five-stars',None,'motion',['vera'],'cut-01')
        self.assertEqual(b,[])
        self.assertEqual(m['schema'],c.EPISODE_SCHEMA)
        self.assertEqual(m['cast_ids'],['vera'])
        self.assertEqual(m['fps'],30)
        self.assertEqual((m['shots'][0]['from'],m['shots'][0]['to']),(0,60))
        self.assertEqual(m['project']['path'],'studio/projects/stars4.json')
        self.assertTrue(all(x['character_id']=='vera' for x in m['motion_registry']))
        self.assertTrue(all(x['duration_frames'] for r in m['motion_registry'] for x in r['clips'] if x['status']=='ready'))
        text=c.render_context(m,chars,b)
        metric=c.metrics(self.repo,text)
        self.assertIsNone(metric['provider_tokens'])
        self.assertEqual(metric['emitted_context']['bytes'],len(text.encode('utf8')))
        self.assertLess(metric['emitted_context']['bytes'],metric['baseline']['bytes'])
    def test_invalid_shot(self):
        with self.assertRaises(ValueError): c.selected(self.repo,'04-five-stars',None,'motion',['vera'],'cut-9999')
    def test_invalid_character(self):
        with self.assertRaises(ValueError): c.selected(self.repo,'04-five-stars',None,'motion',['invalid-hero'],None)
    def test_missing_source(self):
        m,chars,b=c.selected(self.repo,'05-rollback',None,'motion',['planchik'],None)
        self.assertTrue(any('No editable project' in s for s in b))
        self.assertTrue(any('reference' in s for s in b))
    def test_proposed_story(self):
        m,chars,b=c.selected(self.repo,None,'С01','scene',[],None)
        self.assertIsNone(m['approved_story_id'])
        self.assertTrue(any('not approved' in s for s in b))
        self.assertIn('editorial/shorts-66/theme-01.json',self.repo.reads)
        self.assertNotIn('editorial/shorts-66/theme-02.json',self.repo.reads)
        if self.repo.exists('tools/writers-room/data/scripts-13/01.json'):
            c.selected(self.repo,None,'01','scene',[],None)
            self.assertIn('tools/writers-room/data/scripts-13/01.json',self.repo.reads)
        self.assertNotIn('tools/writers-room/data/scripts-13/02.json',self.repo.reads)
    def test_select_individual_packet(self):
        for key in ('С02','C02','abd211a2ec8f44539d01e60a1d9964a0','story:abd211a2ec8f44539d01e60a1d9964a0:v1'):
            m,_,_=c.selected(self.repo,None,key,'scripting',[],None)
            self.assertEqual(m['story']['title'],'Ёлка на удалёнке')
        with self.assertRaises(ValueError):
            c.selected(self.repo,None,'C67','scripting',[],None)
    def test_no_canonical_writes(self):
        before=self.repo.revision()
        c.selected(self.repo,'04-five-stars',None,'motion',['vera'],'cut-01')
        self.assertEqual(before,self.repo.revision())

if __name__=='__main__':unittest.main(verbosity=2)
