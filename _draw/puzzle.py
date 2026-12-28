"""Adds one piece to the puzzle of certificates on the About page, in the same pen.

    python3 _draw/puzzle.py N ICON      N: the number of the new last piece; ICON: a sketch from ICONS below, or "-"

The puzzle is laid from the bottom left up, three across on a wide screen (w) and two across on a phone (n).
A piece without a neighbor keeps its knob or its notch open, so the next piece always fits.
What it writes: _includes/puzzle/N.svg (the shapes the mouse meets) and assets/scenes/puzzle/wN.svg, nN.svg (the pen lines).
When N starts a new row, it also opens the top edges of the row below and makes the red string one row longer.
The sketch goes into _includes/puzzle/icon-new.svg: rename it to the place of its certificate in _data/certificates.yml.
Needs numpy and shapely."""
import math, os, re, sys
import numpy as np
from shapely.geometry import Polygon, LineString, box as rect
from shapely import affinity
ROOT=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..'); INC=os.path.join(ROOT,'_includes/puzzle/'); INK=os.path.join(ROOT,'assets/scenes/puzzle/')
KIND={'w':dict(cols=3,W=330,H=180,r=19.,k=1.,m=44),'n':dict(cols=2,W=176,H=204,r=14.,k=.8,m=33)}
def n1(v): t='%.1f'%v; return t[:-2] if t.endswith('.0') else t
def spline(P,n):
    P=np.asarray(P,float); Q=np.vstack([2*P[0]-P[1],P,2*P[-1]-P[-2]]); o=[]
    for i in range(1,len(Q)-2):
        for t in np.linspace(0,1,n,endpoint=False): a,b,c,d=Q[i-1:i+3]; o.append(.5*(2*b+(c-a)*t+(2*a-5*b+4*c-d)*t*t+(3*b-a-3*c+d)*t**3))
    return np.array(o+[P[-1]])
class Pad:
    """a sheet of paper and a pen whose line swells and thins"""
    def __init__(s,seed): s.rg=np.random.default_rng(seed); s.S=[]
    def smooth(s,p,step,amp,bow,over):
        p=np.asarray(p,float); d=np.hypot(*np.diff(p,axis=0).T); L=np.r_[0,np.cumsum(d)]; T=L[-1]
        if T<.8: return None
        if over: a,b=p[1]-p[0],p[-1]-p[-2]; p=p.copy(); p[0]-=a/max(np.hypot(*a),.01)*over*s.rg.random(); p[-1]+=b/max(np.hypot(*b),.01)*over*s.rg.random()
        n=max(3,int(T/step)+1); t=np.linspace(0,T,n); q=np.stack([np.interp(t,L,p[:,i]) for i in(0,1)],1)
        z=s.rg.normal(0,amp*.5,(n,2)); z=(z+np.roll(z,1,0)+np.roll(z,-1,0))/2; z[0]=z[-1]=0; u=np.linspace(0,math.pi,n)[:,None]
        return q+z+np.sin(u)*s.rg.normal(0,bow*.5,(1,2))
    def stroke(s,q,w,taper):
        if q is None: return
        n=len(q); d=np.gradient(q,axis=0); d/=np.maximum(np.hypot(*d.T),1e-6)[:,None]; v=np.c_[-d[:,1],d[:,0]]; t=np.linspace(0,1,n); e=np.ones(n)
        f=.14; e=np.where(t<f,taper[0]+(1-taper[0])*t/f,e); e=np.where(t>1-f,taper[1]+(1-taper[1])*(1-t)/f,e); e*=1+s.rg.normal(0,.05,n); h=(w*.5*e)[:,None]
        s.S.append(np.vstack([q+v*h,(q-v*h)[::-1]]))
    def line(s,p,w=1.5,amp=.5,bow=.7,over=2.,again=0.,step=6,taper=(.45,.4)):
        s.stroke(s.smooth(p,step,amp,bow,over),w,taper)
        if s.rg.random()<again: s.stroke(s.smooth(p,step+2,amp*1.5,bow*1.5,over+2),w*.55,(.2,.2))
    def poly(s,p,w=1.5,again=0.,**k):
        p=[np.array(q,float) for q in p]; [s.line([q,(q+r)/2,r],w,again=again,**k) for q,r in zip(p,p[1:]+p[:1])]
    def ring(s,x,y,r,w=1.5): A=np.radians(np.linspace(0,370,40)); s.line(np.c_[x+np.cos(A)*r,y+np.sin(A)*r],w,over=0,amp=.4,bow=.3,step=3)
    def fill(s,p,ang=58,gap=3.,w=.8,drop=.04):
        g=p if hasattr(p,'area') else Polygon(p).buffer(0); c=math.radians(ang); u=np.array([math.cos(c),math.sin(c)]); v=np.array([-u[1],u[0]]); o=np.array(g.centroid.coords[0]); R=max(g.bounds[2]-g.bounds[0],g.bounds[3]-g.bounds[1])
        for i in np.arange(-R,R,gap):
            if s.rg.random()<drop: continue
            q=o+v*(i+s.rg.normal(0,.25)); l=g.intersection(LineString([q-u*R*1.5,q+u*R*1.5]))
            for e in(l.geoms if hasattr(l,'geoms') else [l]):
                if e.geom_type!='LineString' or e.length<2: continue
                a,z=map(np.array,e.coords); t=s.rg.uniform(.75,1) if s.rg.random()<.3 else 1; s.stroke(s.smooth([a,(a+z)/2,a+(z-a)*t],8,.2,.5,0),w,(.8,.15))
    def svg(s):
        o=''
        for q in s.S: q=np.round(q*10).astype(int); o+=f'M{q[0][0]} {q[0][1]}l'+' '.join(f'{a} {b}' for a,b in np.diff(q,axis=0)).replace(' -','-')+'z'
        return f'<path transform="scale(.1)" d="{o}" fill="#25272b"/>'
def edge(A,B,r,sg,t0,rg):
    """one cut between two corners; sg: which way the knob points (0: a border of the puzzle)"""
    A,B=np.array(A,float),np.array(B,float); L=np.hypot(*(B-A)); u=(B-A)/L; v=np.array([-u[1],u[0]])
    if not sg: P=[(L*t,rg.normal(0,.7) if 0<t<1 else 0) for t in np.linspace(0,1,5)]
    else:
        c=L*t0; k=r*rg.uniform(.94,1.08); j=lambda s=.05: rg.normal(0,s*k)
        P=[(0,0),(c*.5,j()+.10*k*sg),(c-1.15*k,-.04*k*sg),(c-.62*k,.10*k*sg),(c-.56*k+j(),.55*k*sg),(c-.98*k+j(),1.05*k*sg),(c-.80*k,1.70*k*sg),(c+j(),2.0*k*sg),(c+.80*k,1.70*k*sg),(c+.98*k+j(),1.05*k*sg),(c+.56*k+j(),.55*k*sg),(c+.62*k,.10*k*sg),(c+1.15*k,-.04*k*sg),(c+(L-c)*.5,j()+.10*k*sg),(L,0)]
    return np.array([A+u*a+v*b for a,b in spline(P,8)])
def path(g):
    q=np.round(np.array(g.simplify(.25).exterior.coords)[:-1],1); m=(q+np.roll(q,-1,0))/2; return f'M{n1(m[-1][0])} {n1(m[-1][1])}'+''.join(f'Q{n1(a[0])} {n1(a[1])} {n1(c[0])} {n1(c[1])}' for a,c in zip(q,m))+'z'
def inside(g,k): return g.buffer(-1.5*k).buffer(-2.*k).buffer(2.*k)
def ink(s,seed,k):
    """pen outline, and hatching along the lower right side"""
    p=Pad(seed); c=np.array(s.exterior.coords); L=np.r_[0,np.cumsum(np.hypot(*np.diff(c,axis=0).T))]; T=L[-1]; n=6; z=T*p.rg.uniform(0,.12)
    at=lambda d:np.stack([np.interp(np.mod(d,T),L,c[:,i]) for i in(0,1)],1)
    for i in range(n): a,b=z+T*i/n,z+T*(i+1)/n+5*k; p.line(at(np.arange(a,b,2.6*k)),1.75*k,over=0,amp=.28*k,bow=.25*k,step=4*k,taper=(.5,.5))
    for i in(1,4): a=z+T*(i+.2)/n; p.line(at(np.arange(a,a+T*.13,2.6*k))+p.rg.normal(0,.5,2)*k,.9*k,over=0,amp=.5*k,bow=.5*k,step=5*k,taper=(.1,.1))
    e=s.difference(affinity.translate(s,-5.5*k,-7.*k)); [p.fill(q,ang=52,gap=3.3*k,w=.62*k) for q in(e.geoms if hasattr(e,'geoms') else [e]) if q.area>6]
    return p.svg()
def shape(i,v):
    """the outline of a piece that is already there"""
    t=open(f'{INC}{i}.svg').read(); d=re.search(rf'class="pz {v}"[^>]*><path d="([^"]+)"',t).group(1); return Polygon([tuple(map(float,q)) for q in re.findall(r'Q(\S+) (\S+) ',d)]).buffer(0)
def write(i,S):
    """S: the outlines w and n; None keeps what is there"""
    o=''
    for v,K in KIND.items():
        if S.get(v) is None: o+=re.search(rf'<svg class="pz {v}".*?</svg>',open(f'{INC}{i}.svg').read()).group(0); continue
        g=S[v]; d=path(g); m=K['m']; o+=f'<svg class="pz {v}" viewBox="0 0 {K["W"]} {K["H"]}" aria-hidden="true"><path d="{d}"/></svg>'
        open(f'{INK}{v}{i}.svg','w').write(f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="{-m} {-m} {K["W"]+2*m} {K["H"]+2*m}"><path fill="#fff" d="{d}"/>{ink(g,i*7+(v=="n"),K["k"])}</svg>')
    open(f'{INC}{i}.svg','w').write(o)
def knob(i,v):
    """which way the knob on the top edge of piece i points (-1: up), and where: the other way than on its lower edge"""
    K=KIND[v]; g=shape(i,v); x,y=np.array(g.exterior.coords).T; H=K['H']; down=y.max()>H+10
    if down: c=x[y>H+15].mean()
    else: a=np.array(g.intersection(LineString([(20,H-20),(K['W']-20,H-20)])).envelope.bounds); l=LineString([(12,H-20),(K['W']-12,H-20)]).difference(g); c=l.centroid.x
    return (-1 if down else 1),(.83 if c<K['W']/2 else .17)
def opened(i,v,sg,t0,rg):
    """piece i with a cut instead of a border on top; returns the piece and the cut"""
    K=KIND[v]; g=shape(i,v).buffer(1.5*K['k'],join_style=2); xs=np.array(g.intersection(rect(-60,6,K['W']+60,9)).bounds); 
    side=[max(xs[0],-3) if xs[0]>-9 else 0,min(xs[2],K['W']+3) if xs[2]<K['W']+9 else K['W']]
    E=edge((side[0],0),(side[1],0),K['r'],sg,t0,rg); g=g.union(rect(side[0],-60,side[1],8)); above=Polygon(np.vstack([[(side[0]-90,-200),(side[0]-90,0)],E,[(side[1]+90,0),(side[1]+90,-200)]])).buffer(0)
    h=g.difference(above); h=max(h.geoms,key=lambda q:q.area) if hasattr(h,'geoms') else h; return inside(h,K['k']),E
def longer():
    """the red string, one row (190) longer"""
    f=INC+'up.svg'; s=open(f).read(); L=int(re.search(r'viewBox="0 0 26 (\d+)"',s).group(1)); N=L+190
    d=re.search(r'class="str"[^>]*d="([^"]+)"',s).group(1); P=np.array([(float(a),float(b)) for a,b in re.findall(r'Q(\S+) (\S+) ',d)]); P=P[P[:,0]<=L]; back=P[(P[:,0]<L)&(P[:,0]>=L-196)][::-1]; Q=np.vstack([P,np.c_[2*L-back[:,0],back[:,1]]])
    m=(Q+np.roll(Q,-1,0))/2; t=f'M{n1(Q[0][0])} {n1(Q[0][1])}'+''.join(f'Q{n1(a[0])} {n1(a[1])} {n1(c[0])} {n1(c[1])}' for a,c in zip(Q[1:-1],m[1:-1])); y=lambda x:np.interp(x,Q[:,0],Q[:,1])
    A=[(float(re.search(r'--d:([\d.]+)s',a).group(1)),[float(z) for z in re.findall(r'-?[\d.]+',a.split(' d="')[1])]) for a in re.findall(r'<path class="arr"[^>]*>',s)]
    tip=[(max(a[0::2]),a[1::2][np.argmax(a[0::2])]) for _,a in A]; fr=[x/L for x,_ in tip]; dl=[q for q,_ in A]; n=len(A)+1; X=np.linspace(N/n,N-14,n); o=''
    for i,x in enumerate(X):
        _,a=A[i%len(A)]; tx,ty=tip[i%len(A)]; b=[v+(x-tx if j%2==0 else y(x)-y(tx)) for j,v in enumerate(a)]; o+=f'<path class="arr" style="--d:{np.interp(x/N,[0]+fr,[0]+dl):.2f}s" d="M{n1(b[0])} {n1(b[1])}Q{n1(b[2])} {n1(b[3])} {n1(b[4])} {n1(b[5])}Q{n1(b[6])} {n1(b[7])} {n1(b[8])} {n1(b[9])}"/>'
    open(f,'w').write(f'<svg class="up" viewBox="0 0 26 {N}" aria-hidden="true"><g transform="translate(0 {N}) rotate(-90)"><path class="str" pathLength="1" d="{t}"/>{o}</g></svg>')
# ---- what the certificates are about, in a frame of 96 x 62
def layers(p):
    """the layers of a map, one above the other: ground, streets, houses; and a pin"""
    q=lambda y:[(12,y),(46,y-10),(84,y-1),(50,y+10.4)]; at=lambda y,a,b:(12+34*a+38*b,y-10*a+9*b)
    p.line([(12,48),(50,58.4),(84,47)],1.6,over=.6); p.line([(12,48),(17,46.4)],1.4,over=0); p.line([(84,47),(79,45.8)],1.4,over=0); p.fill([(12,48),(50,58.4),(84,47),(79,45.8),(50,54),(17,46.4)],62,2.,.8)
    p.line([(12,37),(50,47.4),(84,36)],1.6,over=.6); p.line([(12,37),(17,35.4)],1.4,over=0); p.line([(84,36),(79,34.8)],1.4,over=0)
    p.poly(q(25),1.7,over=.4); p.line([at(25,.5,0),at(25,.5,1)],1.1,over=0); p.line([at(25,0,.36),at(25,1,.36)],1.1,over=0); p.line([at(25,0,.7),at(25,1,.7)],1.1,over=0)
    p.fill([at(25,.08,.06),at(25,.42,.06),at(25,.42,.3),at(25,.08,.3)],70,1.5,.95,0); p.fill([at(25,.08,.76),at(25,.42,.76),at(25,.42,.95),at(25,.08,.95)],70,1.5,.95,0)
    p.line([(56,22),(50.4,13),(49.4,8),(52,3.6),(56.2,2),(60.6,3.6),(63,8),(61.8,13),(56,22)],1.8,over=0,amp=.2,bow=.2,step=3); A=np.radians(np.linspace(0,370,40)); p.line(np.c_[56.2+np.cos(A)*2.7,8.6+np.sin(A)*2.7],1.2,over=0,amp=.05,bow=.05,step=.9)
ICONS=dict(layers=layers)
def icon(name,seed): p=Pad(seed); ICONS[name](p); open(INC+'icon-new.svg','w').write(f'<svg class="pz-i" viewBox="0 0 96 62" aria-hidden="true">{p.svg()}</svg>')
def add(N):
    new={}; change={}
    for v,K in KIND.items():
        c=K['cols']; W,H=K['W'],K['H']; rg=np.random.default_rng(N*11+ord(v)); col=(N-1)%c
        if col: raise SystemExit(f'Piece {N} is not the first of a row in the layout "{v}": its left side has to follow the open side of piece {N-1}. That case is not written yet.')
        E=None
        for i in range(N-c,N):
            sg,t0=knob(i,v); g,e=opened(i,v,sg,t0,rg); change.setdefault(i,{})[v]=g; print(v,i,'top',('knob' if sg<0 else 'notch'),t0); E=e if i==N-c else E
        right=edge((W,0),(W+E[-1][0]-W,H),K['r'],1,.33,rg); top=edge((0,0),(W,0),K['r'],0,.5,rg); left=edge((0,0),(0,H),K['r'],0,.5,rg)
        P=Polygon(np.vstack([top,right,(E+[0,H])[::-1],left[::-1]])).buffer(0); new[v]=inside(P,K['k'])
    for i,S in change.items(): write(i,S)
    write(N,new); longer()
if __name__=='__main__':
    N=int(sys.argv[1]); add(N)
    if len(sys.argv)>2 and sys.argv[2]!='-': icon(sys.argv[2],N+30)
