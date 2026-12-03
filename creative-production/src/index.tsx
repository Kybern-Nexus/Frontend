import { Composition, registerRoot } from 'remotion';
import { DiscoveryToDeal, type PilotProps } from './DiscoveryToDeal';
import { ConnectedJourney, type ConnectedProps } from './ConnectedJourney';
import { WIDTH, HEIGHT, FPS, FRAMES } from './spatial';
import staged from './generated.json';

const props: PilotProps & { connected?: ConnectedProps } = staged;

function Root() {
  return <>
    <Composition id="DiscoveryToDeal" component={DiscoveryToDeal}
      width={1080} height={1920} fps={24} durationInFrames={432} defaultProps={props}/>
    {props.connected && <Composition id="ConnectedJourney" component={ConnectedJourney}
      width={WIDTH} height={HEIGHT} fps={FPS} durationInFrames={FRAMES} defaultProps={props.connected}/>}
  </>;
}

registerRoot(Root);
