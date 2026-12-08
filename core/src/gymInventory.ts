import type { Equipment, Profile } from './types.ts';

export type EquipmentStatus = 'confirmed' | 'estimated' | 'unknown';
export type GymInventoryEntry = { id: Equipment; status: EquipmentStatus; maker?: string; note?: string };
/** User-provided inventory. A series name is not a verified model number. */
export const PROVIDED_GYM: readonly GymInventoryEntry[] = [
  { id: 'chestPressMachine', status: 'confirmed', maker: '개선스포츠 TALON' },
  { id: 'shoulderPressMachine', status: 'estimated', maker: '개선스포츠 TALON', note: '사진상 추정' },
  { id: 'latPulldown', status: 'estimated', maker: '개선스포츠 TALON', note: '사진상 추정' },
  { id: 'preacherCurlMachine', status: 'estimated', maker: '개선스포츠 TALON', note: '사진상 추정' },
  { id: 'twistMachine', status: 'confirmed', maker: '개선스포츠 TALON', note: '앉는 방식 또는 서는 방식 확인 필요' },
  { id: 'smithMachine', status: 'confirmed', maker: 'BESKO', note: '모델명 확인 필요' },
  { id: 'crossoverCable', status: 'confirmed', maker: '개선스포츠 TALON' },
  { id: 'dumbbell', status: 'confirmed' }, { id: 'barbell', status: 'confirmed' },
  { id: 'weightPlate', status: 'confirmed' }, { id: 'benchPressRack', status: 'confirmed' },
  { id: 'flatBench', status: 'confirmed' }, { id: 'workoutBench', status: 'confirmed', note: '각도 조절 여부 확인 필요' },
  { id: 'situpBench', status: 'confirmed' }, { id: 'backExtensionBench', status: 'estimated', note: '사진상 추정' },
  { id: 'treadmill', status: 'confirmed' }, { id: 'uprightBike', status: 'confirmed' },
  { id: 'recumbentBike', status: 'confirmed' }, { id: 'elliptical', status: 'confirmed' },
  { id: 'legPress', status: 'unknown' }, { id: 'legExtension', status: 'unknown' },
  { id: 'legCurl', status: 'unknown' }, { id: 'pecDeck', status: 'unknown' },
  { id: 'seatedRowMachine', status: 'unknown' }, { id: 'crunchMachine', status: 'unknown' },
  { id: 'seatedBackExtension', status: 'unknown' }, { id: 'torsoRotationMachine', status: 'unknown', note: '트위스트 머신과 같은 기구인지 확인 필요' },
];

/** Explicit action: replace the equipment selection with the provided inventory. */
export function applyProvidedGym(profile: Profile): Profile {
  const equipmentStatus = Object.fromEntries(PROVIDED_GYM.map(({ id, status }) => [id, status])) as Profile['equipmentStatus'];
  const equipment = PROVIDED_GYM.filter((item) => item.status === 'confirmed').map((item) => item.id);
  return { ...profile, equipment, equipmentStatus };
}

export function setGymEquipmentStatus(profile: Profile, id: Equipment, status: EquipmentStatus): Profile {
  const equipment = profile.equipment.filter((q) => q !== id);
  if (status === 'confirmed') equipment.push(id);
  return { ...profile, equipment, equipmentStatus: { ...profile.equipmentStatus, [id]: status } };
}
