import * as THREE from 'three'
import type { Metal } from '../jewelry/placement'
import { NEUTRAL_LIGHT, type Light } from '../tracking/light'
import type { Model } from './models'

const METAL_COLORS: Record<Metal, number> = {
  silver: 0xe4e5e8,
  gold: 0xffcb76,
  rose: 0xfcc0aa,
}

export const EXPOSURE = 1.2
// Metal reflects more than the room the camera sees, so it follows the brightness only partly
const BRIGHTNESS_INFLUENCE = 0.65
const BRIGHTNESS_RANGE = { min: 0.2, max: 1.15 }

/** Makes a copy of a model in the given metal, with its hole in the origin. */
export function createMetalModel(scene: THREE.Object3D, { center }: Model, metal: Metal) {
  const clonedScene = scene.clone()
  const material = new THREE.MeshStandardMaterial({
    metalness: 1,
    roughness: 0.16,
    color: new THREE.Color(METAL_COLORS[metal]),
    envMapIntensity: 2,
  })

  clonedScene.traverse((child) => {
    if (child instanceof THREE.Mesh) {
      child.material = material
      child.castShadow = true
      child.receiveShadow = true
    }
  })

  clonedScene.position.copy(center).negate()
  return clonedScene
}

const tintedColor = new THREE.Color()

/** Colors the metal as it looks in the light of the room. */
export function lightMetalModel(metalModel: THREE.Object3D, metal: Metal, { tint }: Light) {
  tintedColor.set(METAL_COLORS[metal])
  tintedColor.r *= tint[0]
  tintedColor.g *= tint[1]
  tintedColor.b *= tint[2]
  metalModel.traverse((child) => {
    if (child instanceof THREE.Mesh) child.material.color.copy(tintedColor)
  })
}

/** How bright the whole scene is drawn, following the room the camera sees. */
export const getExposure = ({ brightness }: Light) =>
  EXPOSURE *
  THREE.MathUtils.clamp(
    (brightness / NEUTRAL_LIGHT.brightness) ** BRIGHTNESS_INFLUENCE,
    BRIGHTNESS_RANGE.min,
    BRIGHTNESS_RANGE.max
  )
