# Banda sonora y efectos originales de «Tilo contra el coco»
import numpy as np, wave, sys
SR=44100; D=60; N=SR*D; L=np.zeros(N+SR*4); Rr=np.zeros(N+SR*4); rv=np.zeros((N+SR*4,2)); rng=np.random.default_rng(3)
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
# cortes: 6.5, 14.5, 23, 34, 49 · golpes: 10.12 karate, 26.12 mazo, 31.35 agua, 41.8 toque, 55.0 coco
def gliss(a,b,d,v=0): t=tt(d); q=a*(b/a)**(t/d)*(1+v*np.sin(2*np.pi*6*t)); return np.sin(2*np.pi*np.cumsum(q)/SR)*np.minimum(1,t*30)*np.minimum(1,(d-t)*20)
def toc(q=900,d=.12): t=tt(d); return np.sin(2*np.pi*q*t)*np.exp(-t*45)+.5*np.sin(2*np.pi*q*1.52*t)*np.exp(-t*60)
def boing(d=1.3): t=tt(d); q=150+70*np.sin(2*np.pi*(11-4*t)*t)*np.exp(-t*2); p=2*np.pi*np.cumsum(q)/SR; return (np.sin(p)+.5*np.sin(2*p)+.25*np.sin(3*p))*np.exp(-t*2.6)
def golpe(d=.5): t=tt(d); return np.sin(2*np.pi*(70*t+9*(1-np.exp(-t*18))))*np.exp(-t*9)+.5*noise(d,100,900)*np.exp(-t*28)
def wah(m,d): t=tt(d); q=f(m)*(1+.012*np.sin(2*np.pi*5.5*t)); p=2*np.pi*np.cumsum(np.broadcast_to(q,t.shape))/SR; w=.5+.5*np.sin(2*np.pi*t/d*1.0-1.2); return sum(np.sin(k*p)/k*np.exp(-((k-1-5*w)/3)**2) for k in range(1,9))*np.minimum(1,t*25)*np.minimum(1,(d-t)*12)
def sorbo(d=.7): t=tt(d); return noise(d,900,3800)*(.55+.45*np.sin(2*np.pi*31*t))*np.sin(np.pi*t/d)**.6
B=.25
def paso(t0,n,mel,ch,g=1,bell2=False): # tema a contratiempo: bajo, plátano de marimba y platillo de escoba
    for i in range(n):
        T=t0+i*B; c=ch[(i//8)%len(ch)]
        if i%4==0: put(pluck(c[0]-12),T,.17*g,-.1,.1); put(drum(78),T,.16*g,0,.1)
        if i%4==2:
            for m in c[1:]: put(pluck(m),T,.05*g,.3,.2)
            put(drum(190),T,.09*g,.1,.2)
        put(noise(.05,6000,12000)*np.exp(-tt(.05)*60),T,(.035 if i%2 else .02)*g,-.4,.1); m=mel[i%len(mel)]
        if m: put(mar(m),T,.14*g,.12,.3); bell2 and put(bell(m+12,.8),T,.025*g,.3,.5)
C=[[48,64,67,72],[45,60,64,69],[41,57,60,65],[43,59,62,67]]; M1=[76,None,79,76,None,72,74,None,76,72,None,69,72,None,None,71,72,None,77,81,None,79,77,None,74,None,71,74,79,None,None,None]
paso(.15,18,M1,C); [put(toc(420+60*(k%2),.06),.15+k*.231,.035,-.3+k*.03,.1) for k in range(19)]
for m in (60,66,72,75): put(string(m,.9),4.95,.05,0,.4)
put(bell(91,1.5),5.0,.1,.1,.7); put(croak(),5.5,.08,0,.3)
for k,m in enumerate((45,46,45,46,47,48)): put(string(m,.62),6.9+k*.52,.075,-.2,.4); put(drum(60),6.9+k*.52,.14,0,.3)
q=tt(3); put((np.sin(2*np.pi*98*q)+.6*np.sin(2*np.pi*151*q)+.4*np.sin(2*np.pi*233*q))*np.exp(-q*1.3),7.0,.10,0,.7)
put(noise(.16,700,5000)*np.sin(np.pi*tt(.16)/.16)**2,10.0,.2,0,.1); put(toc(520,.2),10.12,.5,0,.3); put(golpe(),10.12,.3,0,.2)
for k in range(16): put(toc(1500,.05),10.25+k*.045,.05*np.exp(-k*.15),.1,.1)
for k in range(17): put(mar([84,83,82,81,80,81,82,83][k%8]-(k//8)*0),11.3+k*.128,.11,.2*np.sin(k),.2)
for k in range(6): put(croak(),11.35+k*.37,.11,0,.25); put(golpe(.2),11.4+k*.383,.10,0,.1)
for k,m in enumerate((67,66,65,60)): put(pluck(m),13.55+k*.2,.12,0,.3)
for k in range(44): put(drum(200),15.2+k*.036,.03+.0022*k,.1*np.sin(k),.2)
put(gliss(320,2300,1.5,.01),16.78,.13,0,.5); put(noise(.5,300,3000)*np.exp(-tt(.5)*6),16.76,.12,0,.2)
for k in range(9): put(toc(1900 if k%2 else 1500,.05),18.9+k*.25,.07,.1,.35)
t9=tt(3.4); put(noise(3.4,250,700)*np.sin(np.pi*t9/3.4)**2,18.2,.05,-.3,.4)
for k,m in enumerate((62,61,60)): put(wah(m,.34),20.85+k*.38,.10,0,.3)
put(wah(59,.95),21.99,.12,0,.35)
for i in range(11): put(drum(74 if i%2==0 else 150),23.1+i*.26,.16,0,.2); put(horn((43,50)[i%2],.2),23.1+i*.26,.07,-.2,.3)
for k in range(8): put(string(55+k,.3),25.0+k*.1,.05,.1,.3)
put(noise(.2,300,3000)*np.sin(np.pi*tt(.2)/.2)**2,25.95,.22,0,.1); put(golpe(),26.12,.5,0,.3); put(boing(),26.15,.34,0,.35)
u=0
for k in range(9): T=27+2.6*np.sqrt((k+1)/9)-.2; put(noise(.3,300,2600)*np.sin(np.pi*tt(.3)/.3)**2,T-.1,.14,.6*np.cos(k*3.1),.2); put(mar(72+k),T,.12,0,.3)
put(gliss(300,1500,2.6,.02),27.0,.045,0,.4); put(gliss(1900,300,1.72,.015),29.62,.12,0,.6); put(croak(),29.7,.12,-.2,.6); put(croak(),29.95,.08,-.1,.7)
q=tt(2); put(noise(2,300,7000)*np.exp(-q*2.6)*np.minimum(1,q*40),31.35,.30,0,.5); put(golpe(.6),31.35,.2,0,.4)
for k in range(3): put(gliss(1500,1050,.22,.03),32.1+k*.3,.035,.6,.7)
put(pluck(48),33.2,.2,0,.4)
for k,(m,d) in enumerate(((64,.5),(62,.5),(60,.5),(57,.9))): put(wah(m-12,d),34.2+k*.42,.07,-.1,.4)
BL=[45,None,45,48,None,50,51,52]; 
for i in range(26):
    T=35.5+i*.2; m=BL[i%8]
    if m: put(pluck(m-0),T,.20,0,.1); put(pluck(m+12),T,.05,0,.2)
    put(noise(.06,5000,11000)*np.exp(-tt(.06)*50),T,.06 if i%2 else .03,.3,.1); i%4==2 and put(toc(1100,.08),T,.12,-.2,.2)
    T<39 and put(toc(2600,.03),T+.05,.05,.4,.1)
put(gliss(500,900,.15),39.75,.07,.2,.3); put(gliss(900,1300,.12),40.9,.06,.2,.3); put(toc(1700,.09),41.8,.45,.1,.4); q=tt(.3); put(noise(.3,900,6000)*np.exp(-q*22),41.86,.35,0,.2)
for m in (72,76,79,84,88): put(string(m-12,2.2),42.0,.035,(m-79)/14,.8); put(bell(m,2.5),42.0+(m-72)*.02,.05,(m-79)/14,.9)
put(sorbo(.9),43.5,.10,.2,.1); put(sorbo(.7),44.55,.10,.2,.1)
for k,m in enumerate((58,57)): put(wah(m,.45+.4*k),45.75+k*.5,.09,0,.3)
for k,m in enumerate((67,72,76,79,84)): put(mar(m),47.45+k*.1,.14,0,.4)
put(croak(),48.1,.10,-.1,.3)
paso(49.0,21,M1,C,.85,True); put(bell(96,1.5),50.2,.09,0,.6); put(sorbo(.8),51.6,.06,-.2,.1); put(sorbo(.8),52.5,.06,.2,.1)
put(gliss(2300,520,.78),54.22,.13,0,.4); put(golpe(),55.0,.5,0,.2); put(toc(640,.25),55.0,.5,0,.3); q=tt(.35); put(noise(.35,900,6000)*np.exp(-q*20),55.04,.25,0,.2)
for k in range(10): put(bell([96,99,103,98][k%4],.7),55.2+k*.12,.045,np.sin(k*1.5)*.7,.6)
put(gliss(700,260,.5,.03),56.35,.07,-.1,.3); put(golpe(.7),56.92,.42,-.1,.3)
for k,m in enumerate((60,64,67,70)): put(horn(m,.2),57.45+k*.0,.05,0,.3)
for T,c in ((57.8,(72,76)),(57.95,(74,77)),(58.1,(76,79)),(58.4,(79,83)),(58.7,(84,88,48,60,64,67))):
    for m in c: put(mar(m),T,.13,0,.4); put(pluck(m-12 if m>70 else m),T,.08,.1,.3)
put(bell(96,2),58.7,.1,0,.7)
t=tt(D); put(noise(D,180,900)*(.55+.45*np.sin(2*np.pi*t/6.3))*np.interp(t,[0,59,60],[1,1,0]),0,.035,0,.1)
n=int(2.6*SR); ir=rng.standard_normal((n,2))*np.exp(-np.arange(n)/SR*2.4)[:,None]; M=len(L)+n; Z=1<<int(np.ceil(np.log2(M)))
wet=np.stack([np.fft.irfft(np.fft.rfft(rv[:,c],Z)*np.fft.rfft(ir[:,c],Z),Z)[:N] for c in(0,1)],1); wet*=.012
o=np.stack([L[:N],Rr[:N]],1)+wet; o*=np.minimum(1,t/.8)[:,None]*np.clip((D-t)/1.2,0,1)[:,None]; o=np.tanh(o/np.percentile(np.abs(o),99.9)*.95)*.89
wv=wave.open(sys.argv[1],'wb'); wv.setnchannels(2); wv.setsampwidth(2); wv.setframerate(SR); wv.writeframes((o*32767).astype('<i2').tobytes())
print('peak',np.abs(o).max(),'rms',o.std())
