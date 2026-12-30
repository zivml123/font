# Banda sonora original de «Tilo y la estrella perdida»
import numpy as np, wave, sys
SR=44100; D=45; N=SR*D; L=np.zeros(N+SR*4); Rr=np.zeros(N+SR*4); rv=np.zeros((N+SR*4,2)); rng=np.random.default_rng(3)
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
def mar(m,d=.9): t=tt(d); q=f(m); return (np.sin(2*np.pi*q*t)*np.exp(-t*6)+.35*np.sin(2*np.pi*q*3.93*t)*np.exp(-t*16)+.1*np.sin(2*np.pi*q*9.2*t)*np.exp(-t*40))*np.minimum(1,t*600)
def chirp(a,b,d): t=tt(d); q=a+(b-a)*(t/d); return np.sin(2*np.pi*np.cumsum(q)/SR)*np.sin(np.pi*t/d)**2
def croak(): t=tt(.16); q=1150-1800*t; return (np.sin(2*np.pi*np.cumsum(q)/SR)+.5*np.sin(4*np.pi*np.cumsum(q)/SR))*(.6+.4*np.sin(2*np.pi*58*t))*np.sin(np.pi*t/.16)
# cortes: 7, 14.5, 18, 23, 28, 33, 39 · estrella colocada: 36.9
B=.5; prog=[[45,52,57,64],[41,48,57,60],[48,55,60,64],[43,50,59,62]]
for k in range(4): # cielo: misterio
    c=prog[k%4]; [put(string(m,2),k*2,.045,(m-55)/20,.6) for m in c] if k<3 else [put(string(m,1.2),6,.035,0,.6) for m in c]
for i,m in enumerate([88,86,84,81,79,76,74,72,69,67,64,62]): put(bell(m,2),1+i*.48,.06,np.cos(i)*.5,.8)
for k,(t0,m) in enumerate([(7,57),(9,53),(11,60),(13,55),(15,57),(16.5,55)]): put(string(m,2),t0,.05,-.2,.4); put(string(m+7,2),t0,.03,.2,.4)
for i,(t0,m) in enumerate([(7.5,69),(7.75,72),(8,76),(8.75,74),(9.25,72),(9.5,69),(10,72),(10.25,76),(10.75,81),(11.5,79),(12,83),(12.5,84),(13,88),(13.5,91),(13.9,95)]): put(mar(m),t0,.13,.2*np.sin(i),.4)
for t0 in (7.9,8.15,9.4,9.65,15.4,16.0,16.2): put(croak(),t0,.07,.1,.35)
for i in range(16): put(chirp(rng.uniform(2600,4200),rng.uniform(3000,5200),rng.uniform(.07,.16)),7+i*.68+rng.uniform(0,.3),.016,rng.uniform(-.9,.9),.7)
put(bell(96,2.5),14.4,.14,.1,.8); put(bell(100,2.5),14.55,.10,.2,.8)
# vuelo 18–33: ritmo caribeño original en Do mayor
G=[[48,55,64,67],[45,57,60,64],[41,57,60,65],[43,55,62,67]]; tune=[[79,None,76,79,84,None,83,79],[81,None,84,81,76,None,79,None],[77,81,84,None,89,88,84,81],[83,None,86,83,79,None,81,83]]
for k in range(8):
    t0=18+k*2
    if t0>=33: break
    c=G[k%4]; up=0 if k<4 else 1
    for m in c: put(string(m,2),t0,.036,(m-57)/20,.4)
    put(string(c[0]-12,2),t0,.055,0,.1)
    for i in range(8):
        if t0+i*.25>=33: break
        m=tune[k%4][i]; T=t0+i*.25
        if m: put(mar(m),T,.13,.15,.35); up and put(bell(m,1),T,.04,.3,.5)
        if i in(0,3,6): put(pluck(c[1+(i//3)]+12),T,.09,-.3,.3)
        put(noise(.05,6000,12000)*np.exp(-tt(.05)*55),T,.05 if i%2 else .03,-.4,.1)
        if i in(0,3,4,6): put(drum(80 if i in(0,4) else 175),T,.26 if i in(0,4) else .14,.1,.2)
        if i%2==0: put(jing(),T,.03,.4,.3)
    for i in range(9): put(noise(.12,200,1500)*np.sin(np.pi*tt(.12)/.12)**2,t0+i*.232,.035,-.1,.1)
for m in (43,50,55,62,65): put(string(m,3.6),33,.045,(m-55)/20,.6)
for i in range(14): put(bell(67+[0,2,4,5,7,9,11][i%7]+12*(i//7),1.6),33.4+i*.245,.03+.004*i,np.sin(i)*.6,.7)
for m in (84,88,91,96,100,103): put(bell(m,3),36.9,.12,(m-94)/14,.9)
q=tt(1.4); put(np.sin(2*np.pi*52*q)*np.exp(-q*5),36.9,.4,0,.4); q=tt(2.5); put(noise(2.5,2500,9000)*np.exp(-q*2),36.9,.08,0,.6)
for k,c in enumerate([[48,55,64,72],[53,57,60,69],[43,55,59,67],[48,55,64,76]]):
    for m in c: put(string(m,2.05),37+k*2,.055,(m-58)/20,.6); put(horn(m,1.9),37+k*2,.022,-.2,.5)
    put(string(c[0]-12,2),37+k*2,.07,0,.2)
    for i in range(8): put(jing(),37+k*2+i*.25,.06 if i%2==0 else .03,.3,.3)
for t0,m in [(37,84),(37.75,83),(38,79),(38.5,76),(39,81),(39.75,84),(40,89),(40.5,88),(41,86),(41.75,83),(42,86),(42.5,91),(43,96)]: put(bell(m),t0,.09,.1,.7); put(horn(m-12,.5),t0,.05,-.2,.5)
t=tt(D); put(noise(D,150,900)*np.interp(t,[0,6.8,7.2,17.8,18.2,33,37,45],[.9,1,.12,.12,.9,.7,.3,.1]),0,.09,0,.1); q=tt(2.2); put(noise(2.2,400,6000)*np.sin(np.pi*q/2.2)**2,17.1,.13,0,.4)
for tb in map(float,sys.argv[2].split(',')):
    q=tt(1.6); put(noise(1.6,40,700)*np.exp(-q*5),tb+.25,.30,rng.uniform(-.6,.6),.7); cr=noise(1.4,2500,9000)*(rng.random(int(1.4*SR))>.985)*np.exp(-tt(1.4)*2.2); put(cr,tb+.75,.22,rng.uniform(-.6,.6),.4)
n=int(2.6*SR); ir=rng.standard_normal((n,2))*np.exp(-np.arange(n)/SR*2.4)[:,None]; M=len(L)+n; Z=1<<int(np.ceil(np.log2(M)))
wet=np.stack([np.fft.irfft(np.fft.rfft(rv[:,c],Z)*np.fft.rfft(ir[:,c],Z),Z)[:N] for c in(0,1)],1); wet*=.012
o=np.stack([L[:N],Rr[:N]],1)+wet; o*=np.minimum(1,t/.8)[:,None]*np.clip((D-t)/1.2,0,1)[:,None]; o=np.tanh(o/np.percentile(np.abs(o),99.9)*.95)*.89
wv=wave.open(sys.argv[1],'wb'); wv.setnchannels(2); wv.setsampwidth(2); wv.setframerate(SR); wv.writeframes((o*32767).astype('<i2').tobytes())
print('peak',np.abs(o).max(),'rms',o.std())
