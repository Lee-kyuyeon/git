/** USDA FoodData Central FNDDS; quantities per 100g. Foods are examples, not personal data. */
export interface FoodReference { label: string; name: string; kcal: number; protein: number; fat: number; carbs: number; fdcId: number; source?: string; sourceUrl?: string; servingGrams?: number; servingLabel?: string }
export const FOOD_REFERENCES: FoodReference[] = [
  { label: 'hamburger', name: '햄버거 (일반)', kcal: 288, protein: 17.51, fat: 14.38, carbs: 20.68, fdcId: 2706920 },
  { label: 'pizza', name: '치즈 피자 (치즈를 채운 도우)', kcal: 274, protein: 12.23, fat: 11.63, carbs: 30, fdcId: 2708618 },
  { label: 'chicken_curry', name: '치킨 커리 (밥 제외)', kcal: 107, protein: 6.48, fat: 6.48, carbs: 6.54, fdcId: 2706437 },
];
/** USDA FNDDS 2021–2022, per 100g, public domain; translated names retain preparation context. */
FOOD_REFERENCES.push(
  { label: "usda:2708408", name: "흰쌀밥 (기름 없이 조리)", kcal: 129.0, protein: 2.67, fat: 0.28, carbs: 27.99, fdcId: 2708408, servingGrams: 200, servingLabel: "공기" },
  { label: "usda:2708414", name: "현미밥 (기름 없이 조리)", kcal: 123.0, protein: 2.43, fat: 1.11, carbs: 25.76, fdcId: 2708414, servingGrams: 200, servingLabel: "공기" },
  { label: "usda:2710077", name: "김치", kcal: 15.0, protein: 1.1, fat: 0.5, carbs: 2.4, fdcId: 2710077 },
  { label: "usda:2707154", name: "삶은 달걀", kcal: 143.0, protein: 12.4, fat: 9.96, carbs: 0.96, fdcId: 2707154, servingGrams: 50, servingLabel: "개" },
  { label: "usda:2705956", name: "닭가슴살 구이 (껍질 제외)", kcal: 161.0, protein: 30.22, fat: 3.52, carbs: 0.0, fdcId: 2705956, servingGrams: 100, servingLabel: "조각" },
  { label: "usda:2709224", name: "바나나 생과일", kcal: 97.0, protein: 0.74, fat: 0.28, carbs: 22.71, fdcId: 2709224, servingGrams: 120, servingLabel: "개" },
  { label: "usda:2709215", name: "사과 생과일", kcal: 61.0, protein: 0.17, fat: 0.15, carbs: 14.8, fdcId: 2709215, servingGrams: 180, servingLabel: "개" },
  { label: "usda:2709699", name: "구운 고구마 (기름 없음)", kcal: 82.0, protein: 1.64, fat: 0.39, carbs: 17.98, fdcId: 2709699 },
  { label: "usda:2709644", name: "익힌 브로콜리 (외식)", kcal: 77.0, protein: 2.55, fat: 4.66, carbs: 6.2, fdcId: 2709644 },
  { label: "usda:2705385", name: "우유 전지방", kcal: 61.0, protein: 3.27, fat: 3.2, carbs: 4.63, fdcId: 2705385, servingGrams: 200, servingLabel: "잔" },
  { label: "usda:2706286", name: "연어 구이", kcal: 274.0, protein: 25.4, fat: 18.4, carbs: 0.01, fdcId: 2706286 },
  { label: "usda:2705422", name: "그릭 요거트 플레인 전지방", kcal: 94.0, protein: 8.78, fat: 4.39, carbs: 4.75, fdcId: 2705422 },
  { label: "usda:2707598", name: "흰 식빵", kcal: 267.0, protein: 9.43, fat: 3.59, carbs: 49.2, fdcId: 2707598 },
  { label: "usda:2708950", name: "비빔밥 (미국 조사 기준)", kcal: 76.0, protein: 5.5, fat: 2.44, carbs: 8.11, fdcId: 2708950, servingGrams: 400, servingLabel: "그릇" },
  { label: "usda:2708957", name: "떡볶이 (미국 조사 기준)", kcal: 131.0, protein: 4.11, fat: 4.05, carbs: 19.61, fdcId: 2708957, servingGrams: 200, servingLabel: "인분" },
  { label: "usda:2709152", name: "라면 국물 포함 (미국 조사 기준)", kcal: 66.0, protein: 1.53, fat: 2.64, carbs: 9.04, fdcId: 2709152, servingGrams: 450, servingLabel: "그릇" },
  { label: "usda:2708162", name: "라이스 케이크", kcal: 392.0, protein: 7.1, fat: 4.3, carbs: 81.1, fdcId: 2708162 },
  { label: "usda:2709223", name: "아보카도 생과일", kcal: 160.0, protein: 2.0, fat: 14.66, carbs: 8.53, fdcId: 2709223 },
  { label: "usda:2709784", name: "오이 생것", kcal: 16.0, protein: 0.62, fat: 0.18, carbs: 2.95, fdcId: 2709784 },
  { label: "usda:2709171", name: "오렌지 생과일", kcal: 50.0, protein: 0.92, fat: 0.14, carbs: 11.78, fdcId: 2709171 },
  { label: "usda:2709283", name: "딸기 생과일", kcal: 36.0, protein: 0.64, fat: 0.22, carbs: 7.96, fdcId: 2709283 },
  { label: "usda:2709384", name: "구운 감자 (껍질 제외)", kcal: 93.0, protein: 1.95, fat: 0.1, carbs: 21.45, fdcId: 2709384 },
  { label: "usda:2705901", name: "돼지고기 삼겹살", kcal: 404.0, protein: 26.58, fat: 32.24, carbs: 0.0, fdcId: 2705901 },
  { label: "usda:2705824", name: "소고기 스테이크 (일반)", kcal: 229.0, protein: 27.0, fat: 12.88, carbs: 0.0, fdcId: 2705824 },
  { label: "usda:2706363", name: "삶은 새우", kcal: 90.0, protein: 17.19, fat: 1.28, carbs: 1.15, fdcId: 2706363 },
  { label: "usda:2710375", name: "커피 (블랙, 추출)", kcal: 1.0, protein: 0.12, fat: 0.02, carbs: 0.0, fdcId: 2710375 },
  { label: "usda:2707416", name: "삶은 병아리콩 (기름 없음)", kcal: 163.0, protein: 8.81, fat: 2.58, carbs: 27.26, fdcId: 2707416 },
  { label: "usda:2705709", name: "체더 치즈", kcal: 409.0, protein: 23.3, fat: 34.0, carbs: 2.44, fdcId: 2705709 },
  { label: "usda:2707537", name: "땅콩버터", kcal: 598.0, protein: 22.21, fat: 51.36, carbs: 22.31, fdcId: 2707537 },
  { label: "usda:2709988", name: "말린 해조류", kcal: 298.0, protein: 31.84, fat: 4.01, carbs: 52.39, fdcId: 2709988 },
  { label: "usda:2705424", name: "그릭 요거트 플레인 무지방", kcal: 59.0, protein: 10.3, fat: 0.37, carbs: 3.64, fdcId: 2705424 },
  { label: "usda:2707435", name: "두부", kcal: 61.0, protein: 7.17, fat: 3.69, carbs: 1.18, fdcId: 2707435 },
  { label: "usda:2706311", name: "참치 통조림 (일반)", kcal: 85.0, protein: 19.0, fat: 0.94, carbs: 0.08, fdcId: 2706311 },
  { label: "usda:2709237", name: "포도 생과일", kcal: 83.0, protein: 0.9, fat: 0.2, carbs: 19.4, fdcId: 2709237 },
  { label: "usda:2709249", name: "복숭아 생과일", kcal: 46.0, protein: 0.91, fat: 0.27, carbs: 10.1, fdcId: 2709249 },
  { label: "usda:2709254", name: "배 생과일", kcal: 59.0, protein: 0.37, fat: 0.15, carbs: 15.18, fdcId: 2709254 },
  { label: "usda:2709270", name: "수박 생과일", kcal: 30.0, protein: 0.61, fat: 0.15, carbs: 7.55, fdcId: 2709270 },
  { label: "usda:2709275", name: "블루베리 생과일", kcal: 64.0, protein: 0.7, fat: 0.31, carbs: 14.57, fdcId: 2709275 },
  { label: "usda:2708951", name: "채소 볶음밥 (고기 제외, 미국 조사 기준)", kcal: 174.0, protein: 3.84, fat: 3.19, carbs: 32.5, fdcId: 2708951 },
  { label: "usda:2708953", name: "닭고기 볶음밥 (미국 조사 기준)", kcal: 173.0, protein: 7.28, fat: 3.66, carbs: 27.62, fdcId: 2708953 },
  { label: "usda:2705404", name: "가당 두유", kcal: 53.0, protein: 3.41, fat: 2.05, carbs: 5.22, fdcId: 2705404 },
  { label: "usda:2705405", name: "무가당 두유", kcal: 38.0, protein: 3.55, fat: 2.12, carbs: 1.29, fdcId: 2705405 },
  { label: "usda:2705386", name: "저지방 우유 (2%)", kcal: 50.0, protein: 3.36, fat: 1.9, carbs: 4.9, fdcId: 2705386 },
  { label: "usda:2705854", name: "다진 소고기 (일반)", kcal: 261.0, protein: 25.55, fat: 16.82, carbs: 0.0, fdcId: 2705854 },
  { label: "usda:2706030", name: "닭다리살 구이 (껍질 제외)", kcal: 178.0, protein: 24.61, fat: 8.1, carbs: 0.0, fdcId: 2706030 },
  { label: "usda:2708356", name: "쌀국수 면 (조리 후)", kcal: 107.0, protein: 1.78, fat: 0.2, carbs: 23.87, fdcId: 2708356 },
  { label: "usda:2709789", name: "상추 생것", kcal: 20.0, protein: 0.92, fat: 0.1, carbs: 3.69, fdcId: 2709789 },
  { label: "usda:2709660", name: "당근 생것", kcal: 44.0, protein: 0.87, fat: 0.24, carbs: 9.68, fdcId: 2709660 },
  { label: "usda:2709773", name: "양배추 생것", kcal: 31.0, protein: 0.96, fat: 0.23, carbs: 6.38, fdcId: 2709773 },
  { label: "usda:2710791", name: "익힌 시금치 (재료 기준)", kcal: 33.0, protein: 3.42, fat: 0.71, carbs: 3.11, fdcId: 2710791 },
  { label: "usda:2710797", name: "익힌 버섯 (재료 기준)", kcal: 39.0, protein: 3.62, fat: 0.43, carbs: 5.16, fdcId: 2710797 },
  { label: "usda:2707158", name: "달걀 프라이 (기름 사용)", kcal: 192.0, protein: 11.56, fat: 15.81, carbs: 0.9, fdcId: 2707158 },
  { label: "usda:2709719", name: "토마토 생것", kcal: 20.0, protein: 0.82, fat: 0.31, carbs: 4.04, fdcId: 2709719 },
  { label: "usda:2706241", name: "대구 구이", kcal: 126.0, protein: 18.98, fat: 5.04, carbs: 0.01, fdcId: 2706241 },
  { label: "usda:2706265", name: "고등어 구이", kcal: 221.0, protein: 25.45, fat: 12.27, carbs: 0.0, fdcId: 2706265 },
  { label: "usda:2708352", name: "국수 면 (조리 후)", kcal: 137.0, protein: 4.51, fat: 2.06, carbs: 25.01, fdcId: 2708352 },
  { label: "usda:2710386", name: "카페 라테 (일반)", kcal: 43.0, protein: 2.81, fat: 1.61, carbs: 4.35, fdcId: 2710386 },
  { label: "usda:2709702", name: "삶은 고구마 (기름 없음)", kcal: 82.0, protein: 1.64, fat: 0.39, carbs: 17.98, fdcId: 2709702 },
);
export function nutritionFor(reference: Pick<FoodReference, 'kcal' | 'protein' | 'fat' | 'carbs'>, grams: number) {
  if (!Number.isFinite(grams) || grams <= 0 || grams > 5000) return null;
  const round = (n: number) => Math.round(n * 10) / 10;
  return { kcal: round(reference.kcal * grams / 100), protein: round(reference.protein * grams / 100), fat: round(reference.fat * grams / 100), carbs: round(reference.carbs * grams / 100) };
}

/** Public Open Food Facts database, ODbL: https://world.openfoodfacts.org/data */
export async function searchOnlineFoods(query: string, signal?: AbortSignal): Promise<FoodReference[]> {
  const term = query.trim();
  if (!term || term.length > 80) return [];
  const params = new URLSearchParams({ search_terms: term, search_simple: '1', action: 'process', json: '1', page_size: '24', fields: 'code,product_name,product_name_ko,brands,nutriments,serving_size' });
  const response = await fetch(`https://world.openfoodfacts.org/cgi/search.pl?${params}`, { signal });
  if (!response.ok) throw new Error(`식품 검색 실패 (${response.status})`);
  const data = await response.json() as { products?: Array<Record<string, unknown>> };
  return (data.products ?? []).flatMap((p) => {
    const n = p.nutriments as Record<string, unknown> | undefined;
    const name = String(p.product_name_ko || p.product_name || '').trim();
    const code = String(p.code || '');
    const kcal = n?.['energy-kcal_100g'], protein = n?.proteins_100g, carbs = n?.carbohydrates_100g, fat = n?.fat_100g;
    if (!name || !/^\d{4,20}$/.test(code) || ![kcal, protein, carbs, fat].every(v => typeof v === 'number' && Number.isFinite(v) && v >= 0)) return [];
    if ((kcal as number) > 900 || [protein, carbs, fat].some(v => (v as number) > 100) || (protein as number) + (carbs as number) + (fat as number) > 110) return [];
    return [{ label: `off:${code}`, name: `${name}${p.brands ? ` · ${String(p.brands)}` : ''}`, kcal: kcal as number, protein: protein as number, carbs: carbs as number, fat: fat as number, fdcId: 0, source: 'Open Food Facts', sourceUrl: `https://world.openfoodfacts.org/product/${code}` }];
  });
}
