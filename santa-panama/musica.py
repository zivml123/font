# Banda sonora original sintetizada: arpa/campanillas, colchón de cuerdas, cascabeles, tambores al estilo tamborito y efectos
import numpy as np, wave, sys
SR=44100; CORTO=len(sys.argv)>3 and sys.argv[3]=='corto'; D=30 if CORTO else 42; N=SR*D; L=np.zeros(N+SR*4); Rr=np.zeros(N+SR*4); rv=np.zeros((N+SR*4,2)); rng=np.random.default_rng(3)
def put(x,t,g=1,pan=0,rev=.3):
    i=int(t*SR)
    if i<0 or i>=N: return
    x=x[:len(L)-i]; l=x*g*np.sqrt((1-pan)/2); r=x*g*np.sqrt((1+pan)/2); L[i:i+len(x)]+=l; Rr[i:i+len(x)]+=r; rv[i:i+len(x),0]+=l*rev; rv[i:i+len(x),1]+=r*rev
f=lambda m:440*2**((m-69)/12)
def tt(d): return np.arange(int(d*SR))/SR
def bell(m,d=2.2): t=tt(d); q=f(m); return sum(a*np.sin(2*np.pi*q*k*t)*np.exp(-t*e) for k,a,e in[(1,1,2.2),(2.76,.45,4),(5.4,.22,7),(8.9,.1,11)])*np.minimum(1,t*400)
def pluck(m,d=1.4): t=tt(d); q=f(m); return sum(np.sin(2*np.pi*q*k*t)/k**1.5*np.exp(-t*(2.5+k*1.3)) for k in range(1,8))*np.minimum(1,t*300)
def string(m,d):
    t=tt(d+.8); q=f(m); e=np.minimum(1,t/.5)*np.clip((d+.8-t)/.8,0,1); o=0
    for de in(-.06,.0,.07):
        ph=2*np.pi*q*2**(de/12)*t+.12*np.sin(2*np.pi*5*t+de*50); o=o+sum(np.sin(k*ph)/k**1.7 for k in range(1,9))
    return o*e/3
def horn(m,d): t=tt(d+.3); q=f(m); e=np.minimum(1,t/.09)*np.clip((d+.3-t)/.3,0,1); return sum(np.sin(2*np.pi*q*k*t)/k**(2.2-.5*e) for k in range(1,8))*e
def noise(d,lo,hi):
    n=int(d*SR); X=np.fft.rfft(rng.standard_normal(n)); F=np.fft.rfftfreq(n,1/SR); X*=(1/(1+(lo/np.maximum(F,1))**4))*(1/(1+(F/hi)**4)); x=np.fft.irfft(X,n); return x/np.abs(x).max()
def jing(): t=tt(.22); return sum(np.sin(2*np.pi*q*t+p) for q,p in[(5210,0),(6480,1),(7630,2),(9120,3)])*np.exp(-t*24)*.3+noise(.22,6000,13000)*np.exp(-t*30)*.5
def drum(q,d=.4,s=.5): t=tt(d); return np.sin(2*np.pi*q*(t+.03*(1-np.exp(-t*30))))*np.exp(-t*11)+noise(d,900,5000)*np.exp(-t*60)*s
B=60/120*1.0; bar=4*B # 120 bpm → 21 compases de 2 s
ch=[[50,57,62,66],[47,54,59,62],[43,50,59,62],[45,52,57,61]]*3+[[43,50,59,62],[45,52,57,61],[42,49,57,61],[47,54,59,62],[43,50,59,62],[45,52,57,64],[50,57,62,66],[50,57,62,66],[50,57,62,66]]
mel={0:[(0,81,1),(1,78,1),(2,74,1.5),(3.5,76,.5)],1:[(0,78,2),(2,73,1),(3,74,1)],2:[(0,79,1),(1,78,.5),(1.5,76,.5),(2,74,2)],3:[(0,76,2.5),(3,73,1)],
4:[(0,81,1),(1,86,1),(2,85,.5),(2.5,83,.5),(3,81,1)],5:[(0,83,1.5),(1.5,81,.5),(2,78,2)],6:[(0,79,.5),(.5,81,.5),(1,83,1),(2,86,2)],7:[(0,85,1),(1,83,1),(2,81,2)],
8:[(0,86,1),(1,85,.5),(1.5,83,.5),(2,81,1),(3,78,1)],9:[(0,83,2),(2,78,1),(3,81,1)],10:[(0,79,1),(1,83,1),(2,81,1),(3,79,1)],11:[(0,76,1),(1,78,1),(2,79,1),(3,85,1)],
12:[(0,86,2),(2,83,1),(3,79,1)],13:[(0,81,2),(2,85,2)],14:[(0,81,2),(2,78,2)],15:[(0,83,4)],16:[(0,83,1),(1,86,1),(2,88,2)],17:[(0,85,2),(2,88,1),(3,91,1)],18:[(0,90,1.5),(1.5,88,.5),(2,86,2)],19:[(0,93,2),(2,90,2)],20:[(0,98,4)]}
SEQ=[0,1,3,4,5,6,7,8,12,13,16,17,18,19,20] if CORTO else range(21)
TD=21.08 if CORTO else 31.7 # toque de los patines
for k0,b in enumerate(SEQ):
    T=k0*bar; c=ch[b]; soft=.6 if b<4 else(.5 if b in(14,15) else 1)
    for m in c: put(string(m+(12 if m<55 else 0),bar),T,.040*soft,(m-57)/20,.5)
    put(string(c[0]-12 if c[0]>45 else c[0],bar),T,.06*soft,0,.2)
    if b<19:
        ar=[c[0]+12,c[1]+12,c[2]+12,c[3]+12,c[2]+24,c[3]+12,c[2]+12,c[1]+12]
        for i,m in enumerate(ar): put(pluck(m),T+i*B/2,.07*soft,.5*np.sin(i),.4)
    for s,m,d in mel[b]: put(bell(m),T+s*B,.085,.15,.6); (b>=4 and b not in(14,15)) and put(horn(m-12,d*B*.9),T+s*B,.05,-.2,.5)
    if b<20:
        for i in range(8): put(jing(),T+i*B/2+rng.normal()*.004,(.085 if i%2==0 else .045)*(1 if b<18 else .6),.3,.25)
    if 4<=b<20 and b not in(14,15):
        for s,q,g in[(0,82,.30),(.75,150,.14),(1.5,150,.18),(2,82,.24),(2.5,215,.12),(3,150,.18),(3.5,215,.14)]: put(drum(q),T+s*B,g*.8,-.3 if q>200 else .1,.2)
        for i in range(8): put(noise(.06,5000,12000)*np.exp(-tt(.06)*50),T+i*B/2,.035,-.4,.1)
# efectos
t=tt(D); w=noise(D,150,900); env=np.interp(t,[0,2,6,11,15,19,21,23,24,30] if CORTO else [0,3,8,15,23,29,31.5,34,36,42],[.5,.8,1,1,.8,1,.7,.15,.06,.05]); put(w*env*(.75+.25*np.sin(t*1.7)),0,.13,0,.1)
sea=noise(D,200,2500); put(sea*np.interp(t,[0,10,11,19,24,30] if CORTO else [0,15,18,29,36,42],[0,0,.5,.8,.35,.3])*(.55+.45*np.sin(t*.9)**2),0,.06,.2,.1)
for a,g in([(6.5,.25),(10.5,.25),(14.5,.25),(19,.35)] if CORTO else [(8,.25),(15,.25),(23,.25),(28.9,.35)]): d=1.6; q=tt(d); put(noise(d,300,5000)*np.sin(np.pi*q/d)**2,a-.9,g*.5,0,.4)
q=tt(1.2); put((np.sin(2*np.pi*46*q)*np.exp(-q*6)+noise(1.2,60,600)*np.exp(-q*7)*.7),TD,.5,0,.4); q=tt(2.9); put(noise(2.9,900,5000)*np.exp(-q*1.3),TD,.10,.1,.2)
for i in range(46): put(bell(86+[0,2,4,7,9,12,14][i%7]+(i//7)%2*12,1.0),TD-.1+i*.075,.018,rng.uniform(-.8,.8),.7)
import json
for tb in map(float,sys.argv[2].split(',')):
    q=tt(1.6); put(noise(1.6,40,700)*np.exp(-q*5),tb+.25,.30,rng.uniform(-.6,.6),.7); cr=noise(1.4,2500,9000)*(rng.random(int(1.4*SR))>.985)*np.exp(-tt(1.4)*2.2); put(cr,tb+.75,.22,rng.uniform(-.6,.6),.4)
n=int(2.6*SR); ir=rng.standard_normal((n,2))*np.exp(-np.arange(n)/SR*2.4)[:,None]; M=len(L)+n; Z=1<<int(np.ceil(np.log2(M)))
wet=np.stack([np.fft.irfft(np.fft.rfft(rv[:,c],Z)*np.fft.rfft(ir[:,c],Z),Z)[:N] for c in(0,1)],1); wet*=.012
o=np.stack([L[:N],Rr[:N]],1)+wet; o*=np.minimum(1,t/.8)[:,None]*np.clip((D-t)/1.2,0,1)[:,None]; o=np.tanh(o/np.percentile(np.abs(o),99.9)*.95)*.89
wv=wave.open(sys.argv[1],'wb'); wv.setnchannels(2); wv.setsampwidth(2); wv.setframerate(SR); wv.writeframes((o*32767).astype('<i2').tobytes())
print('peak',np.abs(o).max(),'rms',o.std())
