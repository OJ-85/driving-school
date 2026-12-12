import data from '../../data/osm/kallio-shared-paths-v1.json'
import { clipPolyline } from './clip-segment'

// Illustrative asphalt width. The source supplies centrelines only.
export const sharedPathWidth=3
const half=[data.width/2,data.height/2]
export const kallioSharedPaths=data.paths.flatMap(({id,points})=>clipPolyline(points,half).map(points=>({id,points})))
