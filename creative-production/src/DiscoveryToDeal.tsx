import { AbsoluteFill, Html5Audio, Img, Sequence, staticFile, useCurrentFrame, interpolate } from 'remotion';
import { AssetLayer, Halftone, Kicker, MaskedTitle, SceneWipe, brand, type Asset } from './motion';

export type PilotProps = { product: Asset; message: Asset; deal: Asset; logo: Asset | null; audio: string };

const safe = { left: 96, right: 96 };
const page = { fontFamily: 'Arial, Helvetica, sans-serif', overflow: 'hidden' as const };
const section = { position: 'absolute' as const, ...safe };

function Discovery({ product }: { product: Asset }) {
  return <AbsoluteFill style={{ ...page, backgroundColor: brand.cream }}>
    <Halftone style={{ right: 0, top: 410, width: 390, height: 1020 }}/>
    <div style={{ ...section, top: 144 }}>
      <Kicker text="01 / Discover"/>
      <MaskedTitle delay={3} style={{ marginTop: 32 }}>A good find.</MaskedTitle>
    </div>
    <div style={{ position: 'absolute', left: 100, top: 470, width: 760, height: 1040,
      background: brand.lime, transform: 'rotate(-5deg)', borderRadius: 180 }}/>
    <AssetLayer asset={product} x={206} y={374} width={642} radius={24} angle={3} delay={12} zoom={.025}/>
    <div style={{ ...section, top: 1620, fontSize: 43, fontWeight: 600, color: brand.ink, lineHeight: 1.15 }}>
      Discover products and stores.
    </div>
  </AbsoluteFill>;
}

function Conversation({ message }: { message: Asset }) {
  const frame = useCurrentFrame();
  const extent = interpolate(frame, [4, 65], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
  return <AbsoluteFill style={{ ...page, backgroundColor: brand.orange }}>
    <Kicker text="02 / Connect" style={{ ...section, top: 144 }}/>
    <div style={{ position: 'absolute', width: 870, height: 870, left: 105, top: 470,
      borderRadius: '50%', border: '3px solid ' + brand.ink,
      transform: 'scale(' + (.74 + extent * .26) + ')' }}/>
    <div style={{ position: 'absolute', width: 690, height: 690, left: 195, top: 560,
      borderRadius: '50%', background: brand.lime }}/>
    <AssetLayer asset={message} width={820} x={130} y={786} angle={-3} radius={24} delay={20}/>
    <div style={{ ...section, top: 280 }}>
      <MaskedTitle size={91} delay={3}>Ask the seller.</MaskedTitle>
    </div>
    <div style={{ ...section, top: 1435 }}>
      <MaskedTitle size={70} delay={34}>Talk it through.</MaskedTitle>
      <div style={{ fontSize: 33, lineHeight: 1.22, marginTop: 22, color: brand.ink }}>
        A real conversation before the deal.
      </div>
    </div>
    <SceneWipe color={brand.cream}/>
  </AbsoluteFill>;
}

function Review({ deal }: { deal: Asset }) {
  const frame = useCurrentFrame();
  const travel = interpolate(frame, [0, 110], [-25, 0], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
  return <AbsoluteFill style={{ ...page, backgroundColor: brand.ink }}>
    <Halftone color={brand.lime} style={{ top: 370, left: 0, width: 1080, height: 1190, opacity: .12 }}/>
    <div style={{ ...section, top: 144 }}>
      <Kicker text="03 / Review" color={brand.lime}/>
      <MaskedTitle color={brand.cream} size={86} style={{ marginTop: 30 }}>Know the details.</MaskedTitle>
    </div>
    <div style={{ position: 'absolute', left: 250, top: 454, width: 615, height: 1100,
      backgroundColor: brand.orange, borderRadius: 36, transform: 'rotate(5deg) translateY(' + travel + 'px)' }}/>
    <AssetLayer asset={deal} width={590} x={220} y={420} delay={14} radius={24} angle={-2} zoom={.012}/>
    <div style={{ ...section, top: 1620, color: brand.cream, fontSize: 39, lineHeight: 1.18 }}>
      Review your deal summary.
    </div>
    <SceneWipe color={brand.orange}/>
  </AbsoluteFill>;
}

function End({ logo }: { logo: Asset | null }) {
  return <AbsoluteFill style={{ ...page, backgroundColor: brand.lime }}>
    <Halftone style={{ left: 570, top: 0, right: 0, bottom: 0 }}/>
    <div style={{ ...section, top: 385 }}>
      <MaskedTitle size={116} delay={0}>Find it.</MaskedTitle>
      <MaskedTitle size={116} delay={8}>Talk it</MaskedTitle>
      <MaskedTitle size={116} delay={16}>through.</MaskedTitle>
    </div>
    <div style={{ ...section, top: 1370 }}>
      {logo ? <Img src={staticFile(logo.file)} style={{ width: 420, height: 160, objectFit: 'contain', objectPosition: 'left center' }}/>
        : <div style={{ fontSize: 48, color: brand.ink, fontWeight: 600 }}>MartsPlaza</div>}
      <div style={{ fontSize: 25, color: brand.ink, marginTop: 26 }}>Creative production lab / 01</div>
    </div>
    <SceneWipe color={brand.ink}/>
  </AbsoluteFill>;
}

export function DiscoveryToDeal(props: PilotProps) {
  return <AbsoluteFill style={page}>
    <Html5Audio src={staticFile(props.audio)} volume={0.8}/>
    <Sequence from={0} durationInFrames={120}><Discovery product={props.product}/></Sequence>
    <Sequence from={120} durationInFrames={120}><Conversation message={props.message}/></Sequence>
    <Sequence from={240} durationInFrames={120}><Review deal={props.deal}/></Sequence>
    <Sequence from={360} durationInFrames={72}><End logo={props.logo}/></Sequence>
    <div style={{ position: 'absolute', left: 96, bottom: 118, padding: '11px 18px', borderRadius: 8,
      color: '#F5F2E9', backgroundColor: '#171A16', fontSize: 18, fontWeight: 700,
      letterSpacing: '.08em' }}>DEMO · INTERNAL PREVIEW</div>
  </AbsoluteFill>;
}
