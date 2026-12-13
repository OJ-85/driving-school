import { nightDrivingText } from './night-driving-text'
import { pickerText } from './scenario-picker-text'
import { seasonalPatches } from './seasonal-crossing'

export const crossingWeather = {
  fi:{
    day:pickerText.fi.summerDry,dusk:nightDrivingText.fi.dusk,night:nightDrivingText.fi.night,
    'low-sun':'Kesä · matala aurinko',fog:'Kesä · sumu · märkä tie',snowfall:'Talvi · lumisade · luminen tie',
    slush:seasonalPatches.slush.conditions,leaves:seasonalPatches.leaves.conditions,
  },
  sv:{
    day:pickerText.sv.summerDry,dusk:nightDrivingText.sv.dusk,night:nightDrivingText.sv.night,
    'low-sun':'Sommar · lågt stående sol',fog:'Sommar · dimma · våt väg',snowfall:'Vinter · snöfall · snötäckt väg',
    slush:'Vår · slask och våt asfalt',leaves:'Höst · skymning och våta löv',
  },
  en:{
    day:pickerText.en.summerDry,dusk:nightDrivingText.en.dusk,night:nightDrivingText.en.night,
    'low-sun':'Summer · low sun',fog:'Summer · fog · wet road',snowfall:'Winter · snowfall · snow-covered road',
    slush:'Spring · slush and wet asphalt',leaves:'Autumn · dusk and wet leaves',
  },
}
