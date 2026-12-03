import { Composition, registerRoot } from 'remotion';
import { DiscoveryToDeal, type PilotProps } from './DiscoveryToDeal';
import staged from './generated.json';

const props: PilotProps = staged;

function Root() {
  return <Composition id="DiscoveryToDeal" component={DiscoveryToDeal}
    width={1080} height={1920} fps={24} durationInFrames={432} defaultProps={props}/>;
}

registerRoot(Root);
