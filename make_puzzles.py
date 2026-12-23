"""Build the 30 laser templates with shapely 2.2, numpy and svgpathtools."""
import json
import math
from pathlib import Path
import numpy as np
from shapely import Polygon, Point, LineString, MultiPoint, voronoi_polygons, unary_union, get_parts
from svgpathtools import parse_path

def radial(count, ratio, phase=-math.pi/2):
    return [(math.cos(phase+i*math.pi/count)*(1 if i%2==0 else ratio),
             math.sin(phase+i*math.pi/count)*(1 if i%2==0 else ratio)) for i in range(2*count)]

def curve(d):
    points=[]
    for s in parse_path(d):
        for t in np.linspace(0,1,1 if s.__class__.__name__=='Line' else 70,endpoint=False):
            p=s.point(t)
            points.append((p.real,p.imag))
    return points

shapes={
 'klasyczne':('Klasyczne', [6,24,100], [(0,0),(4,0),(4,3),(0,3)]),
 'serce':('Serce',[4,12,30],curve('M100 38 C40 -38 -36 45 21 112 Q39 134 100 182 Q161 134 179 112 C236 45 160 -38 100 38 Z')),
 'kolo':('Koło',[8,20,48],radial(160,1)),
 'motyl':('Motyl',[8,18,36],curve('M100 47 C55 -6 -12 -18 7 47 Q12 76 33 87 C-13 147 55 194 95 134 Q100 151 105 134 C145 194 213 147 167 87 Q188 76 193 47 C212 -18 145 -6 100 47 Z')),
 'kot':('Kotek',[6,15,32],curve('M17 7 Q18 0 25 4 L66 30 Q100 21 134 30 L175 4 Q182 0 183 7 L187 68 C229 189 -29 189 13 68 Z')),
 'gwiazda':('Gwiazda',[5,15,25],radial(5,.56)),
 'ryba':('Rybka',[6,14,28],curve('M5 74 C39 7 122 0 164 56 L215 21 Q225 14 223 27 Q211 74 223 121 Q225 134 215 127 L164 92 C122 148 39 141 5 74 Z')),
 'kwiat':('Kwiatek',[7,19,37],[(math.cos(a)*(1-.14*math.cos(6*a)),math.sin(a)*(1-.14*math.cos(6*a))) for a in np.linspace(0,2*math.pi,480,endpoint=False)]),
 'domek':('Domek',[5,12,24],[(0,82),(100,0),(200,82),(185,82),(185,179),(15,179),(15,82)]),
 'choinka':('Choinka',[7,16,30],[(100,0),(167,81),(142,81),(184,145),(158,145),(200,211),(121,211),(121,239),(79,239),(79,211),(0,211),(42,145),(16,145),(58,81),(33,81)])
}

def norm(points):
    p=np.asarray(points,dtype=float)
    p-=p.min(axis=0)
    return Polygon(p*200/p[:,0].max()).simplify(.004)

def cells_for(shape,n,idx):
    if idx==0:
        nx,ny={6:(3,2),24:(6,4),100:(10,10)}[n]
        xs,ys=np.linspace(0,200,nx+1),np.linspace(0,150,ny+1)
        return [Polygon([(x,y),(xx,y),(xx,yy),(x,yy)]) for x,xx in zip(xs,xs[1:]) for y,yy in zip(ys,ys[1:])]
    # Relax sites inside the silhouette. Reject disconnected cells and thin slivers.
    rng=np.random.default_rng(idx*100+n)
    best=None
    for attempt in range(10):
        pts=[]
        while len(pts)<n:
            pt=rng.random(2)*shape.bounds[2:]
            if shape.contains(Point(pt)):pts.append(pt)
        for _ in range(13):
            polys=voronoi_polygons(MultiPoint(pts),extend_to=shape)
            cells=[poly.intersection(shape) for poly in get_parts(polys)]
            pts=[cell.centroid.coords[0] if shape.contains(cell.centroid) else cell.representative_point().coords[0] for cell in cells]
        if any(c.geom_type!='Polygon' or len(c.interiors) or c.is_empty for c in cells):continue
        quality=min(c.area/c.length for c in cells)
        if best is None or quality>best[0]:best=quality,cells
    assert best is not None
    return best[1]

def make(shape,n,idx):
    cells=cells_for(shape,n,idx)
    assert len(cells)==n
    # Index every original segment by its endpoints. Shared segments occur twice.
    nodes=[]; lookup={}; segments={}; faces=[]
    for cell in cells:
        face=[]
        for x,y in list(cell.exterior.coords)[:-1]:
            key=(round(x,5),round(y,5))
            if key not in lookup:
                lookup[key]=len(nodes);nodes.append(key)
            face.append(lookup[key])
        faces.append(face)
        for a,b in zip(face,face[1:]+face[:1]):
            edge=tuple(sorted((a,b)))
            segments[edge]=segments.get(edge,0)+1
    assert len(nodes)-len(segments)+n==1
    assert max(segments.values())==2
    border={}
    for (a,b),count in segments.items():
        if count==1:
            border.setdefault(a,[]).append(b)
            border.setdefault(b,[]).append(a)
    outer=[min(border)]
    while len(outer)<len(border):
        v=border[outer[-1]]
        assert len(v)==2
        outer.append(v[1] if len(outer)>1 and v[0]==outer[-2] else v[0])
    assert len(set(outer))==len(border) and outer[0] in border[outer[-1]]
    outline=Polygon([nodes[k] for k in outer])
    assert outline.is_valid
    shared={e:LineString([nodes[i] for i in e]) for e,c in segments.items() if c==2}
    cuts=[]
    for (a,b),line in shared.items():
        mid=line.centroid
        # A tab is contained in its own disk. Bounding radii by half the
        # distance to nearby cuts keeps opposite tabs from crossing.
        gap=min(mid.distance(other) for other in shared.values() if other is not line)
        radius=min(.48*gap,.9*mid.distance(outline.boundary),.36*line.length)
        cuts.append([a,b,round(radius,5)])
    return dict(nodes=nodes,faces=faces,outer=outer,cuts=cuts)

if __name__=='__main__':
    data={}
    for idx,(slug,(label,counts,points)) in enumerate(shapes.items()):
        shape=norm(points)
        print(slug,flush=True)
        data[slug]=dict(label=label,height=round(shape.bounds[3],5),levels=[make(shape,n,idx) for n in counts])
    Path('generatory/puzzle/wzory.js').write_text('const designs='+json.dumps(data,ensure_ascii=False,separators=(',',':'))+'\n')
