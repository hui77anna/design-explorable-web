from pathlib import Path
import tempfile, subprocess, json, sys
base=Path(__file__).resolve().parents[1]
def test():
    with tempfile.TemporaryDirectory() as d:
        t=Path(d)
        source=t/'source.json'
        sample=json.loads((base/'assets/world/sample.json').read_text(encoding='utf8'))
        def run(book,path,expected):
            source.write_text(json.dumps(book),encoding='utf8')
            proc=subprocess.run([sys.executable,'-B',str(base/'scripts/make-world.py'),str(source),'-o',str(path)],capture_output=True)
            assert (proc.returncode==0)==expected,proc.stderr
            if expected:
                html=path.read_text(encoding='utf8')
                data=html.split('id="data">')[1].split('</script>')[0]
                assert json.loads(data)==book
                assert '<script src=' not in html and 'src="http' not in html
        for theme in ('ice','lava','moss','plain'):
            run(dict(sample,theme=theme,title='作品 </script> <b> & @@logic@@'),t/(theme+'.html'),True)
        dest=t/'studio.html'
        run(json.loads((base/'assets/world/studio.json').read_text(encoding='utf8')),dest,True)
        original=dest.read_bytes()
        run(sample,dest,False)
        assert original==dest.read_bytes()
        for fields in [dict(x=0,z=0),dict(url='javascript:alert(0)'),dict(action='bad'),dict(type='custom',parts=[]),dict(scale=-1)]:
            run(dict(sample,objects=[dict(sample['objects'][0],**fields)]),t/'bad.html',False)
        run(dict(sample,center=42),t/'bad.html',False)
    print('4 environments, custom model, escaped content, no overwrite and invalid manifests OK')
if __name__=='__main__':test()
