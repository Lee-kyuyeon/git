import type { Equipment, Profile } from './types.ts';

export type EquipmentStatus = 'confirmed' | 'estimated' | 'unknown';

/** Changing one item never overwrites the rest of a saved location. */
export function setGymEquipmentStatus(profile: Profile, id: Equipment, status: EquipmentStatus): Profile {
  const equipment = profile.equipment.filter((q) => q !== id);
  if (status === 'confirmed') equipment.push(id);
  return { ...profile, equipment, equipmentStatus: { ...profile.equipmentStatus, [id]: status } };
}
