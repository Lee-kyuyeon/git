/** USDA FoodData Central FNDDS; quantities per 100g. Foods are examples, not personal data. */
export interface FoodReference { label: string; name: string; kcal: number; protein: number; fat: number; carbs: number; fdcId: number }
export const FOOD_REFERENCES: FoodReference[] = [
  { label: 'hamburger', name: '햄버거 (일반)', kcal: 288, protein: 17.51, fat: 14.38, carbs: 20.68, fdcId: 2706920 },
  { label: 'pizza', name: '치즈 피자 (치즈를 채운 도우)', kcal: 274, protein: 12.23, fat: 11.63, carbs: 30, fdcId: 2708618 },
  { label: 'chicken_curry', name: '치킨 커리 (밥 제외)', kcal: 107, protein: 6.48, fat: 6.48, carbs: 6.54, fdcId: 2706437 },
];
export function nutritionFor(reference: Pick<FoodReference, 'kcal' | 'protein' | 'fat' | 'carbs'>, grams: number) {
  if (!Number.isFinite(grams) || grams <= 0 || grams > 5000) return null;
  const round = (n: number) => Math.round(n * 10) / 10;
  return { kcal: round(reference.kcal * grams / 100), protein: round(reference.protein * grams / 100), fat: round(reference.fat * grams / 100), carbs: round(reference.carbs * grams / 100) };
}
