import { images } from './images'

export type RoomId = 'sala' | 'comedor' | 'dormitorio' | 'bano'
type Position = [number, number, number]

export const eyeHeight = 1.58
export const roomWidth = 5.3
export const roomDepth = 4.1

export const roomOffsets: Record<RoomId, Position> = {
  sala: [0, 0, 0],
  comedor: [roomWidth, 0, 0],
  dormitorio: [roomWidth, 0, -roomDepth],
  bano: [roomWidth * 2, 0, -roomDepth],
}

type WallSide = 'left' | 'right' | 'back' | 'front'
export type Doorways = Partial<Record<WallSide, number>>

const livingDoorZ = 1.5
const bedroomDoorX = 1.83
const bathDoorZ = 1.5

export const roomDoorways: Record<RoomId, Doorways> = {
  sala: { right: livingDoorZ },
  comedor: { left: livingDoorZ, back: bedroomDoorX },
  dormitorio: { front: bedroomDoorX, right: bathDoorZ },
  bano: { left: bathDoorZ },
}

export type StreetNodeId =
  | 'sala-centro'
  | 'sala-detalle'
  | 'puerta-sala-comedor'
  | 'comedor-centro'
  | 'puerta-comedor-dormitorio'
  | 'dormitorio-centro'
  | 'puerta-dormitorio-bano'
  | 'bano-centro'

export interface StreetNode {
  id: StreetNodeId
  label: string
  room: RoomId
  position: Position
  initialLookAt: Position
  neighbors: readonly StreetNodeId[]
}

export const firstStreetNode: StreetNodeId = 'sala-centro'

export const streetNodes: Record<StreetNodeId, StreetNode> = {
  'sala-centro': {
    id: 'sala-centro', label: 'Centro de la sala', room: 'sala',
    position: [1.7, eyeHeight, 1.65], initialLookAt: [.25, .85, -.75],
    neighbors: ['sala-detalle', 'puerta-sala-comedor'],
  },
  'sala-detalle': {
    id: 'sala-detalle', label: 'Junto a la repisa y al mueble de TV', room: 'sala',
    position: [-.92, eyeHeight, -1.05], initialLookAt: [1.32, 1.05, -1.75],
    neighbors: ['sala-centro'],
  },
  'puerta-sala-comedor': {
    id: 'puerta-sala-comedor', label: 'Paso entre la sala y el comedor', room: 'comedor',
    position: [roomWidth / 2, eyeHeight, livingDoorZ], initialLookAt: [5.45, .75, 1.05],
    neighbors: ['sala-centro', 'comedor-centro'],
  },
  'comedor-centro': {
    id: 'comedor-centro', label: 'Centro del comedor', room: 'comedor',
    position: [7.18, eyeHeight, 1.64], initialLookAt: [5.05, .95, -.2],
    neighbors: ['puerta-sala-comedor', 'puerta-comedor-dormitorio'],
  },
  'puerta-comedor-dormitorio': {
    id: 'puerta-comedor-dormitorio', label: 'Paso entre el comedor y el dormitorio', room: 'dormitorio',
    position: [roomWidth + bedroomDoorX, eyeHeight, -roomDepth / 2], initialLookAt: [6.1, .85, -4.4],
    neighbors: ['comedor-centro', 'dormitorio-centro'],
  },
  'dormitorio-centro': {
    id: 'dormitorio-centro', label: 'Centro del dormitorio', room: 'dormitorio',
    position: [6.65, eyeHeight, -2.5], initialLookAt: [5.25, .85, -4.65],
    neighbors: ['puerta-comedor-dormitorio', 'puerta-dormitorio-bano'],
  },
  'puerta-dormitorio-bano': {
    id: 'puerta-dormitorio-bano', label: 'Paso entre el dormitorio y el baño', room: 'bano',
    position: [roomWidth * 1.5, eyeHeight, -roomDepth + bathDoorZ], initialLookAt: [10.83, .9, -4.85],
    neighbors: ['dormitorio-centro', 'bano-centro'],
  },
  'bano-centro': {
    id: 'bano-centro', label: 'Centro del baño', room: 'bano',
    position: [10.12, eyeHeight, -3.62], initialLookAt: [10.51, .91, -5.55],
    neighbors: ['puerta-dormitorio-bano'],
  },
}

type ShowroomPiece = {
  name: string
  room: RoomId
  productId: string
  catalogCategory: string
  catalogSearch?: string
  hotspot: [number, number, number]
  detail: string
  preview?: { image?: string; specs: string }
}

export const showroomPieces: ShowroomPiece[] = [
  {name:'Centro de mesa',room:'sala',productId:'fabela',catalogCategory:'mesas-de-centro',hotspot:[-.3,.6,.3],detail:'Fabela: sobre negro, nicho abierto, cajón lateral y patas negras.'},
  {name:'Mesa de TV',room:'sala',productId:'kevin',catalogCategory:'mesas-de-tv',hotspot:[.9,.72,-1.4],detail:'Kevin: estructura de madera, frentes plomo y compartimentos abiertos.'},
  {
    name: 'Repisa Carla',
    room: 'sala',
    productId: 'repisa-flotante',
    catalogCategory: 'repisas',
    catalogSearch: 'carla',
    hotspot: [2.12, 1.5, -1.9],
    detail: 'Dos repisas flotantes de 80 × 20 × 4 cm en acabado nogal.',
  },
  {name:'Aparador Escanor',room:'comedor',productId:'escanor',catalogCategory:'aparadores',hotspot:[-.7,1.18,-1.4],detail:'Escanor: volúmenes diagonales en madera sobre una base blanca escalonada.'},
  {
    name: 'Mesa de comedor Irene',
    room: 'comedor',
    productId: 'irene-comedor',
    catalogSearch: 'irene',
    catalogCategory: 'mesas-de-comedor',
    hotspot: [.4, 1, .55],
    detail: 'Tablero rectangular de acabado madera y estructura negra con patas cilíndricas.',
    preview: { image: images.diningIrene, specs: '180 × 75 × 90 cm' },
  },
  {
    name: 'Cama Alferez',
    room: 'dormitorio',
    productId: 'alferez',
    catalogCategory: 'soportes-de-cama',
    hotspot: [-1, .66, .88],
    detail: 'Base de acabado madera con zócalo negro y cabecera de tres paneles.',
    preview: { image: images.bedAlferez, specs: '165 × 90 × 205 cm' },
  },
  {name:'Ropero',room:'dormitorio',productId:'runa',catalogCategory:'roperos',hotspot:[.75,1.25,-1.3],detail:'Runa: seis puertas, laterales claros y centro de madera acanalada.'},
  {
    name: 'Mueble de baño Anastacio',
    room: 'bano',
    productId: 'anastacio',
    catalogCategory: 'muebles-de-bano',
    hotspot: [.22, 1.26, -1.88],
    detail: 'Organizador sobre inodoro con dos puertas, repisas y acabado wengue.',
  },
]

export function showroomCatalogHref(piece: Pick<ShowroomPiece, 'catalogCategory' | 'catalogSearch' | 'productId'>) {
  const query = new URLSearchParams({
    categoria: piece.catalogCategory,
    q: piece.catalogSearch ?? piece.productId,
  })
  return `#catalogo?${query}`
}
