import type { BoltColor, FaceDir, Hole, Vec3 } from './types'
import { BOLT_LENGTHS } from './geometry'

/** World-space size of one grid cell. The cube spans [-1.5, 1.5] on each axis. */
export const CELL_SIZE = 1
export const CUBE_HALF = CELL_SIZE * 1.5

export const FACE_NORMALS: Record<FaceDir, Vec3> = {
  N: [0, 0, 1],
  S: [0, 0, -1],
  E: [1, 0, 0],
  W: [-1, 0, 0],
  U: [0, 1, 0],
  D: [0, -1, 0],
}

/** Euler rotation (radians) that turns a cylinder's default +Y axis to point
 * straight out of each face, i.e. along that face's outward normal. */
const FACE_ROTATIONS: Record<FaceDir, Vec3> = {
  N: [Math.PI / 2, 0, 0],
  S: [-Math.PI / 2, 0, 0],
  E: [0, 0, -Math.PI / 2],
  W: [0, 0, Math.PI / 2],
  U: [0, 0, 0],
  D: [Math.PI, 0, 0],
}

function cellCenter(i: number): number {
  return (i - 1) * CELL_SIZE
}

/** World position of a hole's mouth, on the cube's surface. */
export function holeSurfacePosition(hole: Hole): [number, number, number] {
  const [cx, cy, cz] = hole.cells[0]
  const pos: [number, number, number] = [cellCenter(cx), cellCenter(cy), cellCenter(cz)]
  const normal = FACE_NORMALS[hole.face]
  const axis = normal.findIndex(n => n !== 0)
  pos[axis] = normal[axis] * CUBE_HALF
  return pos
}

export function holeNormal(hole: Hole): Vec3 {
  return FACE_NORMALS[hole.face]
}

export function holeRotation(hole: Hole): Vec3 {
  return FACE_ROTATIONS[hole.face]
}

/** Euler rotation for a flat RingGeometry, whose default normal is +Z (not
 * +Y like the cylinders above), so it needs its own face-to-normal table. */
const RING_ROTATIONS: Record<FaceDir, Vec3> = {
  N: [0, 0, 0],
  S: [Math.PI, 0, 0],
  E: [0, Math.PI / 2, 0],
  W: [0, -Math.PI / 2, 0],
  U: [-Math.PI / 2, 0, 0],
  D: [Math.PI / 2, 0, 0],
}

export function holeBorderRotation(hole: Hole): Vec3 {
  return RING_ROTATIONS[hole.face]
}

/** The border ring sits just outside the surface (not recessed behind it) so
 * it isn't seen through the cube body's transmissive/refractive material,
 * which would double it up into a ghosted reflection. */
const BORDER_LIFT = 0.015

export function holeBorderPosition(hole: Hole): [number, number, number] {
  const surface = holeSurfacePosition(hole)
  const normal = holeNormal(hole)
  return [
    surface[0] + normal[0] * BORDER_LIFT,
    surface[1] + normal[1] * BORDER_LIFT,
    surface[2] + normal[2] * BORDER_LIFT,
  ]
}

/** Fraction of a cell's full depth a bolt's rendered mesh occupies — kept
 * just under 1 so neighbouring/opposite bolts never visually z-fight. */
const BOLT_FIT = 0.94

export function boltLength(color: BoltColor): number {
  return BOLT_LENGTHS[color] * CELL_SIZE * BOLT_FIT
}

/** Centre position of a bolt's mesh: flush with the surface at one end,
 * extending inward along the hole's channel. */
export function boltCenterPosition(hole: Hole, color: BoltColor): [number, number, number] {
  const surface = holeSurfacePosition(hole)
  const normal = holeNormal(hole)
  const half = boltLength(color) / 2
  return [
    surface[0] - normal[0] * half,
    surface[1] - normal[1] * half,
    surface[2] - normal[2] * half,
  ]
}
