import {checkDeviceReport} from './browser-device-check.mjs'

export default async function deviceExam(page,base) {
  return checkDeviceReport(page,base,'exam')
}
