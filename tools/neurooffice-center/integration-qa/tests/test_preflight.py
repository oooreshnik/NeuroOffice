from pathlib import Path
import sys,copy,unittest
P=Path(__file__).resolve().parent.parent
sys.path.insert(0,str(P))
import preflight as q
REPO=Path(sys.argv.pop(1))
class Checks(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.m=q.manifest_from(REPO,'stars4','04-five-stars',['vera','chatik','pasha'],'episodes/04-five-stars/Five-Stars.mp4')
    def check(self,edit,status,id=None):
        m=copy.deepcopy(self.m);edit(m)
        r=q.validate(REPO,m)
        self.assertEqual(r['status'],status,[(i['id'],i['message']) for i in r['checks'] if i['status']!='pass'])
        if id:self.assertTrue(any(i['id']==id and i['status']!='pass' for i in r['checks']))
    def test_original(self):self.check(lambda m:None,'ready')
    def test_duplicate(self):self.check(lambda m:m['characters'].append('vera'),'invalid','cast-selection')
    def test_unknown(self):self.check(lambda m:m['characters'].append('imaginary'),'invalid','cast-selection')
    def test_unsafe_path(self):self.check(lambda m:m.update(project='../secret.json'),'invalid','project-file')
    def test_hidden_path(self):self.check(lambda m:m.update(project='.git/config'),'invalid','project-file')
    def test_wrong_context(self):self.check(lambda m:m.update(context_episode_id='other'),'invalid','schema')
    def test_change(self):self.check(lambda m:m.update(project_sha256='0'*64),'invalid','project-fingerprint')
    def test_gap(self):self.check(lambda m:m['shots'][1].update(output=[61,150]),'invalid','timeline')
    def test_fade(self):self.check(lambda m:m['shots'][0].update(transition={'type':'fade-in','frames':400}),'invalid','timeline')
    def test_cue(self):self.check(lambda m:m['audio']['hits'].append(480),'invalid','audio-binding')
    def test_missing_master(self):self.check(lambda m:m.update(artifact='episodes/04-five-stars/no-file.mp4'),'not-ready','artifact-file')
    def test_audio_library(self):
        row={'id':'mix.stars4','source_frame':0,'intent':'metadata-only'}
        self.check(lambda m:m['audio_library_refs'].append(row),'ready')
        self.check(lambda m:m['audio_library_refs'].append({**row,'id':'unknown'}),'invalid','audio-library-0')
        self.check(lambda m:m['audio_library_refs'].append({**row,'source_frame':480}),'invalid','audio-library-0')
        self.check(lambda m:m['audio_library_refs'].append({**row,'intent':'reuse'}),'not-ready','audio-library-0')
    def test_no_master(self):self.check(lambda m:m.pop('artifact'),'not-ready','artifact-file')
    def test_motion(self):
        for group,who in [('robots','chatik'),('humans','vera')]:
            j=q.read(q.CENTER/'motion-library-drafts'/group/'manifest.json')
            c=next(x for x in j['characters'] if x['id']==who)
            clip=next(x for x in c['clips'] if x['id']==who+'.idle')
            row={'group':group,'character_id':who,'clip_id':clip['id'],'rig_id':c['rig']['id'],'rig_version':c['rig']['version'],'compatibility':clip['compatibility'],'output':[0,60],'blend_frames':8}
            self.check(lambda m:m['motion_clips'].append(row),'ready')
            self.check(lambda m:m['motion_clips'].append({**row,'rig_version':'wrong'}),'invalid','motion-0')
            self.check(lambda m:m['motion_clips'].append({**row,'output':[0,481]}),'invalid','motion-0')
            self.check(lambda m:m['motion_clips'].append({**row,'blend_frames':99}),'invalid','motion-0')
    def test_reference_prototype(self):
        j=q.read(q.CENTER/'motion-library-drafts/robots/manifest.json')
        c=next(x for x in j['characters'] if x['id']=='planchik')
        clip=next(x for x in c['clips'] if x['status']=='prototype')
        rig=c['prototypeRig']
        row={'group':'robots','character_id':c['id'],'clip_id':clip['id'],'rig_id':rig['id'],'rig_version':rig['version'],'compatibility':clip['compatibility'],'output':[0,min(60,clip['frames'])],'blend_frames':0}
        def edit(m):m['motion_clips'].append(row);m['characters'].append(c['id'])
        self.check(edit,'not-ready','motion-0')
if __name__=='__main__':unittest.main(verbosity=2)
