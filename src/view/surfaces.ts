import * as T from 'three'
import { onSkyReflection, skyReflection } from './sky'

// Road and ground surface detail (backlog B-86, B-87). Textures are drawn once in code, so the
// download does not grow, and are sampled in world space from above: merged and scaled boxes
// never stretch them, and walls and kerb sides keep their plain colour.

export type SurfaceKind = 'asphalt' | 'slabs' | 'grass' | 'snow'

const looks: Record<SurfaceKind, {tile: number, broad: number, strength: number, roughness: number}> = {
  asphalt: {tile: 3.2, broad: 23, strength: 1, roughness: 0.92},
  slabs: {tile: 2, broad: 17, strength: 0.8, roughness: 0.85},
  grass: {tile: 2.6, broad: 19, strength: 1, roughness: 1},
  snow: {tile: 3.5, broad: 21, strength: 0.45, roughness: 0.75},
}

/** Shared by every surface: 0 dry … 1 soaked in rain. */
const wetness = {value: 0}
// Asphalt only samples the sky while it is wet: a dry road would pay for reflections it barely shows.
const asphalts = new Map<T.MeshStandardMaterial, boolean>()
function reflectWhenWet() {
  for (const [material, alwaysWet] of asphalts) {
    const sky = alwaysWet || wetness.value > 0 ? skyReflection() : null
    if (material.envMap !== sky) {
      material.envMap = sky
      material.needsUpdate = true
    }
  }
}
onSkyReflection(reflectWhenWet)

function seeded(seed: number) {
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    return seed / 2 ** 32
  }
}

/** Smooth value noise on a wrapping grid, so the texture tiles without seams. */
function valueNoise(size: number, cells: number, random: () => number) {
  const grid = Array.from({length: cells * cells}, random)
  const out = new Float32Array(size * size)
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const fx = x / size * cells, fy = y / size * cells
    const ix = Math.floor(fx), iy = Math.floor(fy)
    const tx = fx - ix, ty = fy - iy
    const sx = tx * tx * (3 - 2 * tx), sy = ty * ty * (3 - 2 * ty)
    const at = (i: number, j: number) => grid[((j % cells) * cells) + (i % cells)]
    const top = at(ix, iy) + (at(ix + 1, iy) - at(ix, iy)) * sx
    const bottom = at(ix, iy + 1) + (at(ix + 1, iy + 1) - at(ix, iy + 1)) * sx
    out[y * size + x] = top + (bottom - top) * sy
  }
  return out
}

/** R: fine detail around 0.5, G: broad mottling and patches around 0.5, B: puddle mask. */
function drawDetail(kind: SurfaceKind) {
  const size = 256, random = seeded({asphalt: 11, slabs: 23, grass: 37, snow: 51}[kind])
  const fine = valueNoise(size, 64, random), medium = valueNoise(size, 16, random)
  const broad = valueNoise(size, 6, random), puddles = valueNoise(size, 5, random)
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = size
  const ctx = canvas.getContext('2d')!
  const image = ctx.createImageData(size, size)
  for (let i = 0; i < size * size; i++) {
    const x = i % size, y = Math.floor(i / size)
    const g = 0.5 + (broad[i] - 0.5) * 0.9
    let r: number
    if (kind === 'asphalt') {
      // Aggregate: speckles of light stone in dark binder.
      const grain = random()
      r = 0.42 + (fine[i] - 0.5) * 0.35 + (grain > 0.93 ? 0.3 : grain < 0.12 ? -0.14 : 0) + (medium[i] - 0.5) * 0.25
    } else if (kind === 'slabs') {
      // 1 m concrete slabs in a 2 m tile, with dark joints and slightly different shades.
      const cell = (Math.floor(x / (size / 2)) * 7 + Math.floor(y / (size / 2)) * 13) % 5
      const joint = x % (size / 2) < 2 || y % (size / 2) < 2
      r = joint ? 0.12 : 0.47 + cell * 0.025 + (fine[i] - 0.5) * 0.18
    } else if (kind === 'grass') {
      r = 0.5 + (fine[i] - 0.5) * 0.55 + (random() - 0.5) * 0.25 + (medium[i] - 0.5) * 0.3
    } else {
      r = 0.55 + (fine[i] - 0.5) * 0.25 + (random() > 0.985 ? 0.3 : 0)
    }
    image.data[i * 4] = Math.max(0, Math.min(255, r * 255))
    image.data[i * 4 + 1] = Math.max(0, Math.min(255, g * 255))
    image.data[i * 4 + 2] = Math.max(0, Math.min(255, puddles[i] * 255))
    image.data[i * 4 + 3] = 255
  }
  ctx.putImageData(image, 0, 0)
  if (kind === 'asphalt') {
    // Crack sealing: thin dark tar lines that wander across the lane.
    ctx.strokeStyle = 'rgba(20,0,128,0.9)'
    ctx.lineWidth = 2
    for (let c = 0; c < 3; c++) {
      let x = random() * size, y = random() * size
      ctx.beginPath()
      ctx.moveTo(x, y)
      for (let s = 0; s < 14; s++) {
        x += (random() - 0.5) * 30
        y += 6 + random() * 10
        ctx.lineTo(x, y)
      }
      ctx.stroke()
    }
  }
  const texture = new T.CanvasTexture(canvas)
  texture.wrapS = texture.wrapT = T.RepeatWrapping
  texture.minFilter = T.LinearMipmapNearestFilter
  return texture
}

const textures = new Map<SurfaceKind, T.Texture>()

/**
 * Adds surface detail to a ground material. Without a DOM (unit tests) the material is left as it is.
 * Asphalt also turns wet and reflective in rain, with puddles in the low spots.
 */
export function surfaceDetail<M extends T.MeshStandardMaterial>(material: M, kind: SurfaceKind, alwaysWet = false): M {
  if (typeof document === 'undefined') return material
  if (!textures.has(kind)) textures.set(kind, drawDetail(kind))
  const look = looks[kind]
  material.roughness = look.roughness
  if (kind === 'asphalt') {
    material.envMapIntensity = 0.65
    asphalts.set(material, alwaysWet)
    reflectWhenWet()
  }
  material.onBeforeCompile = shader => {
    shader.uniforms.groundDetail = {value: textures.get(kind)}
    shader.uniforms.groundLook = {value: new T.Vector3(look.tile, look.broad, look.strength)}
    shader.uniforms.groundWet = alwaysWet ? {value: 1} : kind === 'asphalt' ? wetness : {value: 0}
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vGround;\nvarying float vGroundUp;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        vGround = (modelMatrix * vec4(transformed, 1.)).xyz;
        vGroundUp = normalize(mat3(modelMatrix) * objectNormal).y;`)
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>
        uniform sampler2D groundDetail;
        uniform float groundWet;
        uniform vec3 groundLook;
        varying vec3 vGround;
        varying float vGroundUp;
        vec4 groundSample;
        float groundTop;`)
      .replace('#include <color_fragment>', `#include <color_fragment>
        groundTop = smoothstep(0.6, 0.9, vGroundUp);
        // One texture read on dry ground (fine grain and mottling); the puddle mask, at a larger
        // scale, is read only while wet. Software renderers pay for every read on every pixel.
        groundSample = vec4(0.5, 0.5, 1., 0.);
        if (groundTop > 0.) {
          groundSample.rg = texture2D(groundDetail, vGround.xz / groundLook.x).rg;
          if (groundWet > 0.) groundSample.b = texture2D(groundDetail, vGround.xz / groundLook.y + 0.37).b;
        }
        float groundShade = (0.72 + 0.56 * groundSample.r) * (0.86 + 0.28 * groundSample.g);
        diffuseColor.rgb *= mix(1., groundShade, groundTop * groundLook.z);
        // Water darkens the surface; puddles collect where the broad noise is low.
        float groundPuddle = groundWet * smoothstep(0.38, 0.3, groundSample.b) * groundTop;
        diffuseColor.rgb *= mix(1., 0.55, groundWet * groundTop) * mix(1., 0.75, groundPuddle);`)
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
        roughnessFactor = clamp(roughnessFactor + (groundSample.r - 0.5) * 0.25 * groundTop, 0.05, 1.);
        roughnessFactor = mix(roughnessFactor, 0.4, groundWet * groundTop);
        roughnessFactor = mix(roughnessFactor, 0.06, groundPuddle);`)
  }
  // One program for every surface kind: the look differs only in uniforms.
  material.customProgramCacheKey = () => 'ground'
  material.needsUpdate = true
  return material
}

/** Rain wets every asphalt surface; the sky reflection grows with the water. */
export function setWetness(value: number) {
  if (wetness.value === value) return
  wetness.value = value
  reflectWhenWet()
}

/** Which surface a plain ground colour stands for; undefined keeps it untextured. */
export function surfaceFor(color: number): SurfaceKind | undefined {
  if (grass.has(color)) return 'grass'
  if (slabs.has(color)) return 'slabs'
  if (snow.has(color)) return 'snow'
  const hsl = new T.Color(color).getHSL({h: 0, s: 0, l: 0}, T.SRGBColorSpace)
  // Road greys: dark and nearly colourless. Darker tyres and lighter posts stay plain.
  return hsl.s < 0.24 && hsl.l > 0.22 && hsl.l < 0.4 ? 'asphalt' : undefined
}
const grass = new Set([0x92a775, 0x90885d, 0xa6af76, 0x7da35a, 0x93a873])
const slabs = new Set([0xbeb9a6, 0xb8a899, 0xcac9be])
const snow = new Set([0xe7eeed, 0xcbd6d6, 0xf1f3eb])

/**
 * Draws flat ground slightly deeper the lower it lies under the paving (`top` metres), in proportion to the
 * viewing distance. Stacked lawns are millimetres apart, which is too little for the depth buffer when
 * seen from high above; close to the ground the shift is a few millimetres.
 */
export function stackedGround<M extends T.Material>(material: M, top = 0.042): M {
  material.onBeforeCompile = shader => {
    shader.vertexShader = shader.vertexShader.replace('#include <project_vertex>', `#include <project_vertex>
      vec4 groundDeeper = projectionMatrix * vec4(mvPosition.xyz * (1. + 0.06 * max(${top.toFixed(4)} - transformed.y, 0.)), 1.);
      gl_Position.z = groundDeeper.z * gl_Position.w / groundDeeper.w;`)
  }
  material.customProgramCacheKey = () => 'stacked-ground-' + top
  return material
}
