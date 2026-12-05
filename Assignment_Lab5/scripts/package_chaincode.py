from pathlib import Path
import io, tarfile, json
root=Path(__file__).resolve().parents[1]
out=root/'build';out.mkdir(exist_ok=True)
sources=[p for p in (root/'chaincode').rglob('*') if p.is_file() and 'node_modules' not in p.parts]
def archive(files):
    b=io.BytesIO()
    with tarfile.open(fileobj=b,mode='w:gz') as tf:
        for name,data in files:
            info=tarfile.TarInfo(name);info.size=len(data);info.mtime=0;info.mode=0o644
            tf.addfile(info,io.BytesIO(data))
    return b.getvalue()
# Source ZIP/tar for a console; Fabric 2.x lifecycle package for CLI/IBM.
source=archive([(str(p.relative_to(root/'chaincode')).replace('\\','/'),p.read_bytes()) for p in sources])
(out/'casino-source.tar.gz').write_bytes(source)
metadata=json.dumps({'path':'','type':'node','label':'casino_1.0'}).encode()
code=archive([('src/'+str(p.relative_to(root/'chaincode')).replace('\\','/'),p.read_bytes()) for p in sources])
(out/'casino_1.0.tar.gz').write_bytes(archive([('metadata.json',metadata),('code.tar.gz',code)]))
print('Created source archive and Fabric lifecycle package; deployment not performed.')
