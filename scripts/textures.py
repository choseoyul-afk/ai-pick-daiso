# 제형 질감 그림을 계산으로 만들어 src/tex/ 에 저장합니다. numpy, scipy, Pillow가 필요합니다. 사이트를 만들 때는 필요 없습니다.
import numpy as np
from scipy.ndimage import gaussian_filter as G, map_coordinates as M
from PIL import Image
S=900;R=np.random.default_rng
Y,X=np.mgrid[0:S,0:S]/S
def N(seed,s,sy=None):
    a=G(R(seed).standard_normal((S,S)),(s if sy is None else sy,s),mode='wrap');return (a-a.mean())/a.std()
def light(h,k,L=(-.5,-.6,.62),p=40):
    gy,gx=np.gradient(h*k);n=np.dstack([-gx,-gy,np.ones_like(h)]);n/=np.linalg.norm(n,axis=2,keepdims=True)
    L=np.array(L)/np.linalg.norm(L);d=np.clip(n@L,0,1);H=L+np.array([0,0,1]);H/=np.linalg.norm(H);return d,np.clip(n@H,0,1)**p
def ramp(v,cs):
    v=np.clip(v,0,1);xs=np.linspace(0,1,len(cs));cs=np.array([[int(c[i:i+2],16) for i in(1,3,5)] for c in cs]);return np.dstack([np.interp(v,xs,cs[:,i]) for i in range(3)])
def save(n,rgb,spec=0,sc=(255,255,255)):
    s=np.clip(spec,0,1)[...,None] if np.ndim(spec) else 0
    im=np.clip(rgb*(1-s)+np.array(sc)*s,0,255).astype('uint8');Image.fromarray(im).resize((560,560),Image.LANCZOS).save(f'src/tex/{n}.webp',quality=72 if n!='eye' else 45,method=6)
def nz(d):lo,hi=np.percentile(d,[1,99]);return (d-lo)/(hi-lo)
# 크림: 스패출러로 떠낸 물결
u=Y*1+X*.55+.10*np.sin(X*4.2+.6)+.035*N(1,110);h=np.abs(np.sin(u*np.pi*3.1))**.62*70+N(2,38)*2.2+np.sin(u*np.pi*3.1*9+N(3,80)*.5)*1.1
h=G(h,3);d,s=light(h,1,p=26);save('cream',ramp(nz(d),['#cbb3a6','#ead9cf','#f8f0ea','#fffdfb']),s*.35)
# 세럼: 맑은 젤과 기포
b=N(5,150);h=N(6,95)*26;rgb=ramp(.5+.2*b+.18*(X-Y),['#cf8425','#e6a340','#f3bf66','#fbdfa6']);d,s=light(h,1,p=60);rgb=rgb*(.86+.2*nz(d))[...,None];sp=s*.35;r=R(8)
for _ in range(46):
    cx,cy=r.random(2);q=.008+.055*r.random()**3.2;D=np.hypot(X-cx,Y-cy)/q;ins=D<1
    rim=np.exp(-((D-.93)/.07)**2);an=((X-cx)*.6+(Y-cy)*.8)/q
    rgb=rgb*(1-(.34*rim*(an<.2)+.05*ins)[...,None])+np.array([255,236,190])*((.5*np.clip(an,0,1)*ins*np.clip(D,0,1)**3)[...,None])
    sp=np.maximum(sp,np.exp(-(((X-cx)/q+.42)**2+((Y-cy)/q+.45)**2)/.022)*.95)
save('serum',rgb,sp,(255,252,242))
# 토너: 물결에 비친 빛
wx,wy=N(11,70)*26,N(12,70)*26;yy,xx=np.mgrid[0:S,0:S];c=0
for i,sg in enumerate((46,30)):
    f=M(N(13+i,sg),[(yy+wy)%(S-1),(xx+wx)%(S-1)],order=1,mode='wrap');c=c+np.exp(-(np.abs(f)/.11)**.9)*(.75 if i==0 else .4)
c=G(c,1.6);save('toner',ramp(.42+.13*N(15,130),['#7fb0c4','#a3cbd9','#c5e0e8','#e2f1f4']),np.clip(c,0,1)*.8)
# 립: 매끈하게 밀린 결
v=Y*.86-X*.5+.05*np.sin(X*5);t=X*.86+Y*.5;W=N(21,9,9)
st=np.interp(v,np.linspace(v.min(),v.max(),2600),G(R(22).standard_normal(2600),14)*7+G(R(23).standard_normal(2600),75)*150)
h=G(st+N(24,120)*20,3);d,s=light(h,1,L=(-.35,-.75,.55),p=34);save('lip',ramp(nz(d),['#4f0614','#8f1029','#bb1f3b','#d94a5f']),s*.5,(255,205,205))
# 베이스: 흐르는 액체의 주름
q=N(31,130);q2=N(32,120);u=Y*.9+X*.35+.12*q;h=np.sin(u*np.pi*3.2+.75*q2)*62+np.sin(u*np.pi*6.4+q)*5
h=G(h,5);d,s=light(h,1,L=(-.45,-.6,.66),p=46);save('base',ramp(nz(d),['#b07f60','#cda07e','#dfb798','#eed2ba']),s*.62,(255,246,236))
# 아이: 압축된 펄 파우더
gr=N(41,1.6)*.5+N(42,4)*.7;em=np.tanh(np.sin((X*.8+Y*.6)*np.pi*7)*3)*6
h=G(em,5)*1.5+gr;d,s=light(h,.55,p=20);g=R(43).random((S,S));gl=G((g>.9972).astype(float),.9);gl=np.clip(gl/gl.max()*1.5,0,1)
save('eye',ramp(nz(d),['#4b343d','#7d5a63','#a88085','#cfaaa4']),np.clip(s*.12+gl*.85,0,1),(255,232,220))
