"""Write a project archive without local installations, intermediate files, or caches."""
from pathlib import Path
from zipfile import ZipFile, ZIP_DEFLATED
root=Path('.')
sources=['README.md','.gitignore','package.json','package-lock.json','preview.png','独乐寺观音阁.glb',
         'public/index.html','public/style.css','public/view.js','public/NOTICE.txt','public/poster.webp',
         'public/song.woff2','public/photos/plate.webp','assets/field/sources.tsv','assets/maps/letters.json','assets/guanyin.glb']
for pattern in ['src/*.mjs','src/*.js','src/*.cpp','src/*.py','src/*.html','src/*.css',
                'assets/maps/*.jpg','assets/field/*.jpg','public/*.glb.gz','public/photos/[0-9]*.jpg']:
    sources.extend(p.as_posix() for p in sorted(root.glob(pattern)))
name='独乐寺观音阁·工程.zip'
with ZipFile(name,'w',ZIP_DEFLATED,compresslevel=6) as archive:
    for file in sources:archive.write(file,'dule/'+file)
with ZipFile(name) as archive:
    assert archive.testzip() is None
    print(name,Path(name).stat().st_size,'bytes',len(archive.namelist()),'files')
