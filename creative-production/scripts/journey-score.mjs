// New, deterministic scratch arrangement for the continuous camera experiment.
// Normalization controls PCM RMS and peak, not perceptual LUFS. Listen before use.
export function makeJourneyScore(duration = 20, sampleRate = 48000) {
  if (!Number.isFinite(duration) || duration <= 0 || duration > 60 ||
      !Number.isSafeInteger(sampleRate) || sampleRate < 8000 || sampleRate > 48000) throw new Error('Invalid score settings');
  const n=Math.floor(duration*sampleRate);
  const raw=new Float32Array(n);
  const tau=2*Math.PI, beat=60/108;
  const roots=[130.813,110,146.832,97.999];
  const chords=[[1,1.259921,1.498307],[1,1.189207,1.498307],[1,1.189207,1.498307],[1,1.259921,1.498307]];
  let seed=62381,last=0,squares=0,peak=0;
  for(let i=0;i<n;i++){
    const t=i/sampleRate, b=Math.floor(t/beat), q=t%beat;
    const bar=Math.floor(b/4)%4, root=roots[bar];
    const eighth=(t+.11)%(beat/2), sixteenth=t%(beat/4);
    seed=(Math.imul(seed,1664525)+1013904223)>>>0;
    const noise=seed/2147483648-1, high=noise-last;last=noise;
    const kick=(b%4===0||b%4===2?.23:.12)*Math.exp(-q*24)*
      Math.sin(tau*(48*q+3*(1-Math.exp(-q*38))));
    const snare=(b%4===1||b%4===3)?.075*high*Math.exp(-q*28):0;
    const hat=.022*high*Math.exp(-sixteenth*65);
    const bass=.13*Math.sin(tau*(root/2)*q)*Math.exp(-q*3.5)*Math.min(1,q*220);
    const tone=root*chords[bar][Math.floor((t+.11)/(beat/2))%3]*2;
    const pluck=.115*(Math.sin(tau*tone*eighth)+.22*Math.sin(tau*2*tone*eighth))*
      Math.exp(-eighth*8)*Math.min(1,eighth*200);
    const chord=.035*chords[bar].reduce((sum,m)=>sum+Math.sin(tau*root*m*t),0)/3;
    const accent=[4.65,9.45,14.65,16].reduce((sum,on)=>{
      const d=t-on;
      return d>=0&&d<.5?sum+.055*Math.sin(tau*(240*d+110*d*d))*Math.exp(-d*8):sum;
    },0);
    const fade=Math.max(0,Math.min(1,t/.25,(duration-t)/.9));
    const v=(kick+snare+hat+bass+pluck+chord+accent)*fade;
    raw[i]=v;squares+=v*v;peak=Math.max(peak,Math.abs(v));
  }
  const rms=Math.sqrt(squares/Math.max(1,n));
  const gain=Math.min(.15/Math.max(rms,1e-9),.86/Math.max(peak,1e-9),5);
  const wav=Buffer.alloc(44+n*2);
  wav.write('RIFF',0);wav.writeUInt32LE(wav.length-8,4);wav.write('WAVEfmt ',8);
  wav.writeUInt32LE(16,16);wav.writeUInt16LE(1,20);wav.writeUInt16LE(1,22);
  wav.writeUInt32LE(sampleRate,24);wav.writeUInt32LE(sampleRate*2,28);
  wav.writeUInt16LE(2,32);wav.writeUInt16LE(16,34);wav.write('data',36);wav.writeUInt32LE(n*2,40);
  for(let i=0;i<n;i++)wav.writeInt16LE(Math.round(raw[i]*gain*32767),44+i*2);
  return wav;
}
