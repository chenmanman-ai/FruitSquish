"""Procedural citrus peel snap and soft press, no recordings."""
import math, random, struct, wave
from pathlib import Path
rng=random.Random(127)
for name,hard in [('soft',False),('snap',True)]:
    rate=44100
    samples=[]
    bursts=[(rng.uniform(.002,.13),rng.uniform(.05,.29)) for _ in range(16)]
    smooth=0
    for i in range(int(rate*.24)):
        t=i/rate
        smooth=.77*smooth+.23*rng.uniform(-1,1)
        x=.45*math.sin(2*math.pi*(280*t-720*t*t))*math.exp(-29*t)
        x+=smooth*math.exp(-38*t)
        if hard:
            x+=rng.uniform(-1,1)*sum(a*math.exp(-450*(t-u)) for u,a in bursts if t>u)
            x+=.52*math.sin(2*math.pi*(890*t-3900*t*t))*math.exp(-62*t)
        samples.append(int(27000*max(-1,min(1,x))*min(1,t*1700)))
    with wave.open(str(Path(__file__).parent/'web'/(name+'.wav')),'wb') as f:
        f.setparams((1,2,rate,0,'NONE',''))
        f.writeframes(struct.pack('<%dh'%len(samples),*samples))
