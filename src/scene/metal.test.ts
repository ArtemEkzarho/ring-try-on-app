import * as THREE from 'three'
import { describe, expect, it } from 'vitest'
import type { Light } from '../tracking/light'
import { getExposure, lightMetalModel } from './metal'

const inRoom = (brightness: number): Light => ({ brightness, tint: [1, 1, 1] })
const ORDINARY = getExposure(inRoom(0.55))

describe('getExposure', () => {
  it('dims the jewelry in a dim room, but less than the room, as metal still shines', () => {
    const halfAsBright = getExposure(inRoom(0.275))
    expect(halfAsBright).toBeLessThan(ORDINARY * 0.75)
    expect(halfAsBright).toBeGreaterThan(ORDINARY * 0.5)
  })

  it('never makes it black or washed out', () => {
    expect(getExposure(inRoom(0))).toBeGreaterThan(ORDINARY * 0.1)
    expect(getExposure(inRoom(1))).toBeGreaterThan(ORDINARY)
    expect(getExposure(inRoom(1))).toBeLessThan(ORDINARY * 1.25)
  })
})

describe('lightMetalModel', () => {
  const getColor = (tint: Light['tint'], frames: number) => {
    const material = new THREE.MeshStandardMaterial()
    const model = new THREE.Group().add(new THREE.Mesh(new THREE.BufferGeometry(), material))
    for (let i = 0; i < frames; i++) lightMetalModel(model, 'silver', { brightness: 0.55, tint })
    return material.color.toArray()
  }

  it('makes the metal warmer in warm light', () => {
    const [red, , blue] = getColor([1.2, 1, 0.8], 1)
    const [usualRed, , usualBlue] = getColor([1, 1, 1], 1)
    expect(red).toBeGreaterThan(usualRed)
    expect(blue).toBeLessThan(usualBlue)
  })

  it('keeps the color however long the light stays the same', () => {
    expect(getColor([1.2, 1, 0.8], 100)).toEqual(getColor([1.2, 1, 0.8], 1))
  })
})
