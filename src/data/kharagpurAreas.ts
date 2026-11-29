import { KharagpurArea } from '../types/hospital';

export const KHARAGPUR_AREAS: KharagpurArea[] = [
  {
    id: 'iit-kgp',
    name: 'IIT Kharagpur Campus',
    shortLabel: 'IIT KGP Campus',
    lat: 22.3149,
    lng: 87.3105,
    description: 'Scholars Ave, Academic Zone & Halls of Residence',
  },
  {
    id: 'prembazar',
    name: 'Prembazar',
    shortLabel: 'Prembazar',
    lat: 22.3198,
    lng: 87.3025,
    description: 'Prembazar Gate & Hijli Co-operative Corridor',
  },
  {
    id: 'malancha',
    name: 'Malancha',
    shortLabel: 'Malancha',
    lat: 22.3408,
    lng: 87.3036,
    description: 'Malancha Main Rd & Rly Crossing North',
  },
  {
    id: 'inda',
    name: 'Inda',
    shortLabel: 'Inda',
    lat: 22.3492,
    lng: 87.3156,
    description: 'Inda Chowk, OT Road & KGP Sub-Division Hub',
  },
  {
    id: 'golbazar',
    name: 'Golbazar',
    shortLabel: 'Golbazar',
    lat: 22.3401,
    lng: 87.3282,
    description: 'Golbazar Market & Kharagpur Junction Area',
  },
];

export function computeDistanceKm(
  lat1: number,
  lng1: number,
  lat2: number,
  lng2: number
): number {
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLng = ((lng2 - lng1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLng / 2) *
      Math.sin(dLng / 2);
  return Math.round(R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a)) * 100) / 100;
}
