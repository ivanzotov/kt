import {Composition} from 'remotion'
import {FPS, TOTAL_FRAMES} from './time'
import {Video} from './Video'

export const Root = () => (
  <Composition id="Video" component={Video} durationInFrames={TOTAL_FRAMES} fps={FPS} width={1920} height={1080} defaultProps={{audit: false}} />
)
