/** Official references and the scope of each comparison. */
export const GUIDE_SOURCES: Record<string, { url: string; scope: string; name?: string }> = {
  bw_squat: { url: 'https://www.acefitness.org/resources/everyone/exercise-library/135/bodyweight-squat/', scope: '수행 순서와 호흡' },
  machine_chest_press: { url: 'https://www.acefitness.org/resources/everyone/exercise-library/188/seated-chest-press/', scope: '일반적인 준비 자세와 수행 순서' },
  machine_shoulder_press: { url: 'https://www.acefitness.org/resources/everyone/exercise-library/186/seated-shoulder-press/', scope: '일반적인 준비 자세와 수행 순서' },
  lat_pulldown: { url: 'https://www.acefitness.org/resources/everyone/exercise-library/158/seated-lat-pulldown/', scope: '일반적인 준비 자세와 수행 순서' },
  triceps_pushdown: { url: 'https://www.acefitness.org/resources/everyone/exercise-library/185/triceps-pushdowns/', scope: '일반적인 준비 자세와 수행 순서' },
  db_curl: { url: 'https://www.nhs.uk/live-well/exercise/strength-exercises/', scope: '팔을 몸 옆에 두고 어깨 쪽으로 올린 뒤 천천히 내리는 일반 수행 순서', name: 'NHS' },
  calf_raise: { url: 'https://www.nhs.uk/live-well/exercise/strength-exercises/', scope: '발뒤꿈치를 편안한 범위에서 천천히 들어 올리는 일반적인 동작', name: 'NHS' },
};
