import { useFrame, useThree } from '@react-three/fiber'
import { useEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import type { Placement } from '../jewelry/placement'
import type { HandStore } from '../tracking/handStore'
import { getJewelryTransform } from './jewelryTransform'
import { createMetalModel, lightMetalModel } from './metal'
import type { Model } from './models'

// Slightly thinner than the hole, so the finger or arm never cuts into the piece
const OCCLUDER_THICKNESS = 0.95

// Share of the distance left after each frame when a piece moves to a new place on the hand
const PLACEMENT_EASING = 0.75
const NO_ROTATION = new THREE.Quaternion()

interface PieceProps {
  scene: THREE.Object3D
  model: Model
  handStore: HandStore
  placement: Placement
}

/** A ring or a bracelet on the hand, following every detected frame. */
export function Piece({ scene, model, handStore, placement }: PieceProps) {
  const groupRef = useRef<THREE.Group>(null)
  const turnRef = useRef<THREE.Group>(null)
  // The place the ring was last drawn for, and what is left of the way from there
  const drawnPlacementRef = useRef<Placement | null>(null)
  const offsetRef = useRef({ position: new THREE.Vector3(), rotation: new THREE.Quaternion() })
  const viewport = useThree((state) => state.viewport)
  const invalidate = useThree((state) => state.invalidate)
  const { metal } = placement
  const metalModel = useMemo(() => createMetalModel(scene, model, metal), [scene, model, metal])

  useEffect(() => invalidate(), [invalidate, placement, metalModel, viewport])

  useFrame(() => {
    const group = groupRef.current
    const turnGroup = turnRef.current
    if (!group || !turnGroup) return

    const hand = handStore.get()
    group.visible = hand !== null
    if (!hand) {
      drawnPlacementRef.current = null
      return
    }

    lightMetalModel(metalModel, metal, handStore.getLight())

    const target = getJewelryTransform(hand, viewport, placement)
    const targetTurn = THREE.MathUtils.degToRad(placement.turn)
    const offset = offsetRef.current

    if (drawnPlacementRef.current === null) {
      offset.position.set(0, 0, 0)
      offset.rotation.identity()
      turnGroup.rotation.x = targetTurn
    } else if (drawnPlacementRef.current !== placement) {
      offset.position.subVectors(group.position, target.position)
      offset.rotation.copy(group.quaternion).multiply(target.rotation.clone().invert())
    }
    drawnPlacementRef.current = placement

    // Only a change of place is eased; the hand itself is followed directly
    offset.position.multiplyScalar(PLACEMENT_EASING)
    offset.rotation.slerp(NO_ROTATION, 1 - PLACEMENT_EASING)
    const isMoving = offset.position.length() > target.holeWidth * 0.01
    turnGroup.rotation.x = THREE.MathUtils.lerp(targetTurn, turnGroup.rotation.x, PLACEMENT_EASING)
    const isTurning =
      offset.rotation.angleTo(NO_ROTATION) > 0.01 ||
      Math.abs(turnGroup.rotation.x - targetTurn) > 0.01
    if (isMoving || isTurning) invalidate()

    group.position.addVectors(target.position, offset.position)
    group.quaternion.multiplyQuaternions(offset.rotation, target.rotation)
    group.scale.setScalar(target.holeWidth / model.holeWidth)
  })

  const radius = (model.holeWidth / 2) * OCCLUDER_THICKNESS

  return (
    <group ref={groupRef} visible={false}>
      {/* Invisible finger or arm: fills only the depth buffer, hiding the far side of the piece */}
      <mesh
        rotation={[0, 0, Math.PI / 2]}
        scale={[radius, model.occluderLength * model.holeWidth, radius * model.holeDepth]}
        renderOrder={-1}
      >
        <cylinderGeometry args={[1, 1, 1, 48]} />
        <meshBasicMaterial colorWrite={false} />
      </mesh>
      {/* A cuff bends to the flat shape of the arm however it is turned, so it is turned while round */}
      <group scale={[1, 1, model.holeDepth]}>
        <group ref={turnRef}>
          <group scale={[1, 1, 1 / model.holeDepth]}>
            <primitive object={metalModel} />
          </group>
        </group>
      </group>
    </group>
  )
}
