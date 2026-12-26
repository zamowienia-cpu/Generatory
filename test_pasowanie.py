"""Optional solid intersection tests. Requires Node, numpy, trimesh and manifold3d."""
from pathlib import Path
import os
import subprocess
import tempfile
import manifold3d as m
import trimesh

def load(folder,name):
    mesh=trimesh.load(Path(folder)/(name+'.stl'))
    assert mesh.is_volume
    return m.Manifold(m.Mesh(mesh.vertices.astype('f'),mesh.faces.astype('I')))

with tempfile.TemporaryDirectory() as folder:
    subprocess.run(['node','test_bryly.js'],env={**os.environ,'STL_TEST_DIR':folder},check=True)
    for kind in ['nasuwana','zatrzask','gwint','skrajny']:
        body=load(folder,kind+'-body')
        lid=load(folder,kind+'-lid').rotate((180,0,0))
        pitch=6 if kind=='skrajny' else 4
        angles=[0]
        if kind=='gwint':
            angles=[45*i for i in range(25)]
        if kind=='skrajny':
            angles=[.75+i*7 for i in range(25)]+[22.5]
        for angle in angles:
            cap=lid.rotate((0,0,angle)).translate((0,0,52+pitch*angle/360))
            overlap=(body^cap).volume()
            assert abs(overlap)<.00001,(kind,angle,overlap)
        if kind=='zatrzask':
            assert (body^lid.translate((0,0,54))).volume()>0
        print(kind,'OK',flush=True)
