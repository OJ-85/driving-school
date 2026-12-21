import roundaboutVoice from '../src/content/roundabout-voice.json'
import { describe, expect, it } from 'vitest'
import { createGraphicsQuality, defaultMedia, readMedia } from '../src/controls/media-preferences'
import { roadCue, routeVoiceCue, startRoad } from '../src/sim/exam-route'
import { route } from '../src/sim/exam-road'
import { startPractice } from '../src/sim/practice'
import { startExit } from '../src/sim/vehicle-exit'
import voice from '../src/content/route-voice.json'

describe('media preferences', () => {
  it('restores volume zero, independent audio switches and manual graphics quality', () => {
    const saved = { graphics:'low', mirrors:'low', volume:0, indicators:true, navigation:false }
    expect(readMedia(JSON.stringify({version:1, ...saved}))).toEqual({...saved, instructor:true, driving:true})
    expect(readMedia(JSON.stringify({version:1, ...saved, instructor:false, driving:false}))).toEqual({...saved, instructor:false, driving:false})
    expect(readMedia(JSON.stringify({version:1, instructor:false, navigation:false, indicators:false})).driving).toBe(false)
    expect(readMedia('{"version":1,"volume":105,"mirrors":false,"indicators":false}')).toEqual({...defaultMedia, indicators:false})
    expect(readMedia('{')).toEqual(defaultMedia)
    expect(readMedia('{"version":2,"volume":0}')).toEqual(defaultMedia)
  })
  it('reduces automatic rendering only after sustained slow active frames', () => {
    const quality = createGraphicsQuality()
    function frames(n: number, fps: number) { for (let i=0; i<n; i++) quality.sample(1/fps) }
    frames(31,20)
    quality.sample(4)
    frames(31,20)
    expect(quality.low).toBe(false)
    quality.resetSample()
    frames(200,60)
    frames(200,30)
    expect(quality.low).toBe(false)
    frames(92,20)
    expect(quality.low).toBe(true)
    frames(200,60)
    expect(quality.low).toBe(true)
    quality.select('standard')
    frames(100,15)
    expect(quality.low).toBe(false)
    quality.select('low')
    expect(quality.low).toBe(true)
    quality.select('auto')
    expect(quality.low).toBe(false)
  })
  it('retries automatic quality only on request and measures two fresh windows', () => {
    const quality = createGraphicsQuality()
    const slowWindow = () => { for (let i=0;i<6;i++) quality.sample(.25) }
    slowWindow()
    expect(quality.retryAutomatic()).toBe(false)
    slowWindow()
    expect(quality.low).toBe(true)
    expect(quality.retryAutomatic()).toBe(true)
    expect(quality.low).toBe(false)
    slowWindow()
    expect(quality.low).toBe(false)
    slowWindow()
    expect(quality.low).toBe(true)
    for (const setting of ['low','high','standard'] as const) {
      quality.select(setting)
      expect(quality.retryAutomatic()).toBe(false)
      expect(quality.low).toBe(setting==='low')
      expect(quality.high).toBe(setting==='high')
    }
  })
})

describe('Finnish exam navigation', () => {
  it('ships a local audio file for each caption', () => {
    const files = Object.keys(import.meta.glob('/src/audio/fi/*.mp3', { query:'?url' })).sort()
    expect(files).toEqual(Object.keys({...voice,...roundaboutVoice}).map(cue => '/src/audio/fi/' + cue + '.mp3').sort())
  })
  it.each([
    ['sv','höger','vänster','den gula rutan','Backa in','döda vinkeln'],
    ['en','right','left','yellow bay','Reverse into','blind spot'],
  ] as const)('uses the same turns and depot tasks in %s', (language,right,left,arrival,reverse,blindSpot) => {
    const road=startRoad(85)
    for (const [i,street] of route.streets.slice(1).entries()) {
      const cue=roadCue({...road,distance:street.at-179},language)
      expect(cue).toContain(street.name)
      expect(cue).toContain(i===0 ? right : left)
    }
    const approach=roadCue({...road,distance:route.finish-90},language)
    expect(approach).toContain(arrival)
    expect(approach).toContain('90 m')
    const parking=startPractice('reverse')
    expect(roadCue({...road,parking,gear:'R'},language)).toContain(reverse)
    expect(roadCue({...road,parking:{...parking,exit:startExit(85,1)},gear:'P'},language)).toContain(blindSpot)
  })
  it('presents the transcript for each spoken instruction in route order', () => {
    const road = startRoad(85)
    const points = [road, ...route.streets.slice(1).map(s => ({...road,distance:s.at-179})),
      {...road,distance:route.finish-90}, {...road, parking:startPractice('reverse'), gear:'D' as const}]
    expect(points.map(routeVoiceCue)).toEqual(Object.keys(voice))
    for (const point of points) expect(roadCue(point)).toContain(voice[routeVoiceCue(point)!])
    expect(routeVoiceCue({...road,distance:500})).toBeUndefined()
    expect(roadCue({...road,distance:500})).toContain('Lehmustie')
  })
})
