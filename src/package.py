"""Write a project archive without local installations, intermediate files, or caches."""
from pathlib import Path
from zipfile import ZipFile, ZIP_DEFLATED
root=Path('.')
sources=['README.md','.gitignore','package.json','package-lock.json','preview.png','section.png','comparison.png','joinery.png','独乐寺观音阁.glb']
for directory in ['src','public','assets']:
    sources.extend(p.as_posix() for p in sorted(Path(directory).rglob('*')) if p.is_file() and '__pycache__' not in p.parts)
name='独乐寺观音阁·工程.zip'
with ZipFile(name,'w',ZIP_DEFLATED,compresslevel=6) as archive:
    for file in sources:archive.write(file,'dule/'+file)
with ZipFile(name) as archive:
    assert archive.testzip() is None
    print(name,Path(name).stat().st_size,'bytes',len(archive.namelist()),'files')
