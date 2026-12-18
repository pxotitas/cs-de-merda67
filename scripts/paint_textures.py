"""Pinta public/textures-hd (64 px) a partir de public/textures (16 px).

Rode na raiz depois de criar ou mudar uma textura: python3 scripts/paint_textures.py
Precisa de: pip install numpy pillow
"""
import numpy as np, glob, os
from PIL import Image, ImageFilter
S='public/textures/';O='public/textures-hd/';os.makedirs(O,exist_ok=True)
def up2(a):
    """Scale2x com borda que se repete: aumenta sem borrar e arredonda as escadinhas."""
    A=np.roll(a,1,0);D=np.roll(a,-1,0);C=np.roll(a,1,1);B=np.roll(a,-1,1)
    near=lambda p,q:(np.abs(p-q).sum(-1)<34)[...,None]
    h,w,_=a.shape;o=np.repeat(np.repeat(a,2,0),2,1)
    c=near(C,A)&~near(C,D)&~near(A,B);o[0::2,0::2]=np.where(c,(A+C)/2,a)
    c=near(A,B)&~near(A,C)&~near(B,D);o[0::2,1::2]=np.where(c,(A+B)/2,a)
    c=near(D,C)&~near(D,B)&~near(C,A);o[1::2,0::2]=np.where(c,(C+D)/2,a)
    c=near(B,D)&~near(B,A)&~near(D,C);o[1::2,1::2]=np.where(c,(B+D)/2,a)
    return o
def blur(x,r):
    k=np.exp(-np.arange(-3*r,3*r+1)**2/(2*r*r+1e-6));k/=k.sum();n=len(k)//2
    for ax in(0,1): x=sum(np.roll(x,i-n,ax)*k[i] for i in range(len(k)))
    return x
def noise(rng,r): x=blur(rng.normal(size=(64,64)),r);return x/np.abs(x).max()
WOOD=('planks','log_side','barrel','crate');ROCK=('stone','cobble','brick','tomb','sandstone','clay','plaster','roof');SOFT=('wool','burlap','camo','glove');LEAF=('grass_top','leaves','hay','dirt','sand')
for f in sorted(glob.glob(S+'*.png')):
    n=os.path.basename(f)[:-4];rng=np.random.default_rng(sum(map(ord,n)))
    a=np.array(Image.open(f).convert('RGBA')).astype(float)
    rgb=up2(up2(a[...,:3]));al=np.asarray(Image.fromarray(a[...,3].astype('uint8')).resize((64,64),Image.NEAREST)).astype(float)
    if al.min()<250:
        al4=up2(up2(np.repeat(a[...,3:],3,2)))[...,0];al=np.where(al4>127,255,0)
        m=a[...,3:]>127;fill=np.where(m,a[...,:3],a[...,:3][m[...,0]].mean(0));rgb=up2(up2(fill))
    lum=rgb.mean(-1)
    # relevo: cada pedaço claro vira um volume com luz de cima à esquerda
    h=blur(lum,1.1);gx=np.roll(h,1,1)-np.roll(h,-1,1);gy=np.roll(h,1,0)-np.roll(h,-1,0)
    relief=np.clip(-(gx+gy)/60,-1,1)*-1
    k=.16 if not any(w in n for w in SOFT) else .07
    g=np.zeros((64,64))
    if any(w in n for w in WOOD):
        y=np.arange(64)[:,None];vert='log_side' in n or n=='barrel'
        x=rng.normal(size=(64,64));x=sum(np.roll(x,i,0 if vert else 1) for i in range(22))/22;x/=np.abs(x).max();g=.11*x+.03*noise(rng,.6)
    elif any(w in n for w in SOFT):
        yy,xx=np.mgrid[:64,:64];g=.045*(((xx+yy)%4<2)*2-1)+.03*noise(rng,.6)
    elif any(w in n for w in LEAF):
        g=.1*noise(rng,.7)+.06*noise(rng,2.2)
        if n.startswith('grass_top'):
            b=np.zeros((64,64))
            for _ in range(230):
                x,y,l=rng.integers(64),rng.integers(64),rng.integers(3,8);v=rng.choice([-.13,.1,.17]);s=rng.choice([-1,0,0,1])
                for i in range(l): b[(y-i)%64,(x+(s*i)//3)%64]=v*(.5+.5*i/l)
            g=g*.6+b
    elif any(w in n for w in ROCK): g=.07*noise(rng,.7)+.08*noise(rng,3)
    elif n in('metal','gun_dark','gun_metal','blade'):
        x=rng.normal(size=(64,64));x=sum(np.roll(x,i,1) for i in range(30))/30;g=.05*x/np.abs(x).max()
    elif n.startswith('plastic'): g=.02*noise(rng,2)
    else: g=.03*noise(rng,.7)
    o=rgb*(1+k*relief+g)[...,None]
    if 'lantern' in n or 'water'==n: o=np.stack([blur(rgb[...,i],1.4) for i in range(3)],-1)*(1+g*.6)[...,None]
    Image.fromarray(np.dstack([np.clip(o,0,255),al]).astype('uint8'),'RGBA').save(O+n+'.png')
