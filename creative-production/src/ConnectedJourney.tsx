import type { CSSProperties, ReactNode } from 'react';
import { AbsoluteFill, Html5Audio, Img, interpolateColors, staticFile, useCurrentFrame } from 'remotion';
import { Halftone, brand, type Asset } from './motion';
import { cameraAt, project, fitAsset, envelope, smooth, mix, FRAMES, type Camera, type Point } from './spatial';

export type ConnectedProps = {
  product: Asset; selector: Asset; offer: Asset; deal: Asset; logo: Asset | null; audio: string;
};

export function SpatialLayer({ camera, point, depth = 0, width, height, children, angle = 0,
  opacity = 1, style }: {
  camera: Camera; point: Point; depth?: number; width: number; height: number;
  children: ReactNode; angle?: number; opacity?: number; style?: CSSProperties;
}) {
  const p = project(point, depth, camera);
  return <div style={{ position: 'absolute', left: p.x, top: p.y, width, height,
    transform: 'translate(-50%,-50%) scale(' + p.scale + ') rotate(' + angle + 'deg)',
    transformOrigin: 'center', opacity, ...style }}>{children}</div>;
}

function Picture({ camera, asset, point, maxWidth, maxHeight, depth = 0, angle = 0, opacity = 1,
  radius = 18 }: {
  camera: Camera; asset: Asset; point: Point; maxWidth: number; maxHeight: number;
  depth?: number; angle?: number; opacity?: number; radius?: number;
}) {
  const dimensions = fitAsset(asset.width, asset.height, maxWidth, maxHeight);
  return <SpatialLayer camera={camera} point={point} depth={depth} {...dimensions}
    angle={angle} opacity={opacity} style={{ borderRadius: radius, overflow: 'hidden',
      boxShadow: '0 20px 48px rgba(23,26,22,.19)' }}>
    <Img src={staticFile(asset.file)} style={{ width: '100%', height: '100%', display: 'block', objectFit: 'contain' }}/>
  </SpatialLayer>;
}

// A single drawn path stays in world coordinates as the camera travels.
// It is an editorial motif, not a representation of real UI or network activity.
function ConnectionPath({ camera, frame }: { camera: Camera; frame: number }) {
  const points = [0,1380,2760,4140].map(x => project({x,y:1545},170,camera));
  const path = points.map((p,i) => (i ? 'L' : 'M') + p.x + ',' + p.y).join(' ');
  const opacity = 1-smooth((frame-354)/32);
  return <svg viewBox="0 0 1080 1920" style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', opacity }}>
    <path d={path} stroke={brand.ink} strokeWidth={2} fill="none" opacity={.2} strokeDasharray="12 18"/>
    {points.slice(0,3).map((p,i) => <g key={i}>
      <circle cx={p.x} cy={p.y} r={11*p.scale} fill={brand.orange}/>
      <circle cx={p.x} cy={p.y} r={24*p.scale} stroke={brand.orange} strokeWidth={2} fill="none" opacity={.35}/>
    </g>)}
  </svg>;
}

function Heading({ frame, start, end, eyebrow, title, detail, color = brand.ink }: {
  frame: number; start: number; end: number; eyebrow: string; title: string;
  detail?: string; color?: string;
}) {
  const alpha = envelope(frame,start,end,12);
  if (alpha <= 0) return null;
  return <div style={{position:'absolute',left:96,right:96,top:135,color,opacity:alpha,
    transform:'translateY('+(1-alpha)*18+'px)'}}>
    <div style={{fontSize:24,fontWeight:700,letterSpacing:'.13em',marginBottom:22}}>{eyebrow}</div>
    <div style={{fontSize:84,fontWeight:800,lineHeight:1.02,letterSpacing:'-.05em',whiteSpace:'pre-line'}}>{title}</div>
    {detail && <div style={{fontSize:31,lineHeight:1.25,marginTop:20,maxWidth:840}}>{detail}</div>}
  </div>;
}

function Note({ frame, start, end, children }: { frame:number; start:number; end:number; children:ReactNode }) {
  return <div style={{position:'absolute',left:96,right:96,top:1605,fontSize:39,
    lineHeight:1.17,fontWeight:600,color:brand.ink,opacity:envelope(frame,start,end,12)}}>{children}</div>;
}

export function ConnectedJourney({ product, selector, offer, deal, logo, audio }: ConnectedProps) {
  const frame=useCurrentFrame();
  const camera=cameraAt(frame);
  const background=interpolateColors(frame,[0,110,148,225,262,348,385,FRAMES-1],
    [brand.cream,brand.cream,brand.lime,brand.lime,brand.cream,brand.cream,brand.ink,brand.ink]);
  const transfer=smooth((frame-225)/37);
  const offerPoint={x:mix(1380,2760,transfer),y:mix(1100,720,transfer)};
  const buttonAlpha=smooth((frame-156)/15)*(1-smooth((frame-246)/16));
  const panelAlpha=smooth((frame-240)/22);
  const productTilt=mix(-4,0,smooth(frame/32));
  return <AbsoluteFill style={{backgroundColor:background,fontFamily:'Arial, Helvetica, sans-serif',overflow:'hidden'}}>
    <Html5Audio src={staticFile(audio)} volume={1}/>
    <SpatialLayer camera={camera} point={{x:0,y:1000}} depth={230} width={810} height={1210}
      angle={-9} style={{backgroundColor:brand.lime,borderRadius:90}}><Halftone style={{inset:0}}/></SpatialLayer>
    <SpatialLayer camera={camera} point={{x:1380,y:985}} depth={190} width={760} height={760}
      style={{border:'2px solid '+brand.ink,borderRadius:'50%',opacity:.22}}><Halftone style={{inset:0,borderRadius:'50%'}}/></SpatialLayer>
    <SpatialLayer camera={camera} point={{x:2760,y:1000}} depth={220} width={750} height={1180}
      angle={6} style={{backgroundColor:brand.orange,borderRadius:48}}/>
    <ConnectionPath camera={camera} frame={frame}/>
    <Picture camera={camera} asset={product} point={{x:0,y:1000}} maxWidth={720} maxHeight={1090}
      angle={productTilt}/>
    <Picture camera={camera} asset={selector} point={{x:1380,y:825}} maxWidth={840} maxHeight={160}
      opacity={smooth((frame-119)/25)} radius={12}/>
    <Picture camera={camera} asset={deal} point={{x:2760,y:1000}} maxWidth={690} maxHeight={1100}
      opacity={panelAlpha}/>
    {/* The same real control travels with the camera and fades into the review context.
        It is not a simulated click or a morph that changes the authentic UI. */}
    <Picture camera={camera} asset={offer} point={offerPoint} maxWidth={560} maxHeight={125}
      depth={mix(-30,-160,transfer)} opacity={buttonAlpha} radius={12}/>
    <Heading frame={frame} start={-16} end={94} eyebrow="01 / DISCOVER" title={'Find something\nworth a look.'}/>
    <Note frame={frame} start={10} end={111}>Discover products and stores.</Note>
    <Note frame={frame} start={92} end={136}>Room to talk price.</Note>
    <Heading frame={frame} start={132} end={226} eyebrow="02 / NEGOTIATE"
      title={'Talk it through.'} detail="Choose the product. Review the offer."/>
    <Note frame={frame} start={155} end={230}>Keep the conversation about the product.</Note>
    <Heading frame={frame} start={248} end={347} eyebrow="03 / REVIEW" title="Know the deal."/>
    <Note frame={frame} start={267} end={334}>Check the price and terms before you agree.</Note>
    <SpatialLayer camera={camera} point={{x:4140,y:990}} width={900} height={1150}
      opacity={smooth((frame-356)/29)}>
      <Halftone color={brand.lime} style={{left:500,right:0,top:0,bottom:30,opacity:.23}}/>
      <div style={{position:'absolute',top:80,left:0,right:0,color:brand.cream,
        fontSize:118,lineHeight:.96,letterSpacing:'-.06em',fontWeight:800}}>
        Good finds.<br/><span style={{color:brand.lime}}>Real</span><br/>connections.
      </div>
      <div style={{position:'absolute',left:0,bottom:112}}>
        {logo ? <Img src={staticFile(logo.file)} style={{width:460,height:140,objectFit:'contain',
          objectPosition:'left center',backgroundColor:brand.cream,padding:16,borderRadius:12}}/>
          : <div style={{fontSize:48,fontWeight:600,color:brand.cream}}>MartsPlaza</div>}
        <div style={{fontSize:25,letterSpacing:'.08em',color:brand.cream,marginTop:24}}>CREATIVE LAB / 02</div>
      </div>
    </SpatialLayer>
    <div style={{position:'absolute',left:96,bottom:112,backgroundColor:brand.ink,color:brand.cream,
      fontSize:18,fontWeight:700,padding:'10px 16px',borderRadius:6,border:'1px solid rgba(245,242,233,.3)'}}>
      DEMO · INTERNAL PREVIEW
    </div>
    <div style={{position:'absolute',right:96,bottom:115,width:160,height:5,backgroundColor:'rgba(222,117,5,.25)'}}>
      <div style={{height:'100%',width:(frame/(FRAMES-1)*100)+'%',backgroundColor:brand.orange}}/>
    </div>
  </AbsoluteFill>;
}
