import type { FoodReference } from './food.ts';
export interface MealCandidate { input: string; name: string; reference?: FoodReference; grams?: number }
/** A small, explicit parser: unresolved foods and amounts remain for the user to verify. */
export function parseQuickMeal(text: string, foods: FoodReference[]): MealCandidate[] {
  const aliases: Array<[string,string]> = [['현미밥','usda:2708414'],['흰쌀밥','usda:2708408'],['흰밥','usda:2708408'],['쌀밥','usda:2708408'],['밥','usda:2708408'],['삶은 달걀','usda:2707154'],['삶은 계란','usda:2707154'],['달걀','usda:2707154'],['계란','usda:2707154'],['닭가슴살','usda:2705956'],['비빔밥','usda:2708950'],['떡볶이','usda:2708957'],['김치','usda:2710077'],['두부','usda:2707435'],['볶음밥','usda:2708951'],['달걀 프라이','usda:2707158'],['계란 프라이','usda:2707158'],['바나나','usda:2709224'],['우유','usda:2705385'],['사과','usda:2709215']];
  const koreanCounts: Record<string,number> = { 반:0.5, 한:1, 두:2, 세:3, 네:4 };
  return text.split(/[,，\n]+|\s+그리고\s+/).map(s=>s.trim()).filter(Boolean).slice(0,12).map(input => {
    const match = aliases.filter(([alias]) => input.startsWith(alias) && (input.length === alias.length || /[\s\d]/.test(input.charAt(alias.length)))).sort((a,b)=>b[0].length-a[0].length)[0];
    const reference = match && foods.find(f=>f.label===match[1]);
    const amount = input.match(/(\d+(?:\.\d+)?|반|한|두|세|네)\s*(그램|g|공기|개|그릇|인분|잔|조각)(?![가-힣])/i);
    let grams: number | undefined;
    if (amount && reference) {
      const count = koreanCounts[amount[1]!] ?? Number(amount[1]);
      if (Number.isFinite(count) && count > 0) {
        if (amount[2]!.toLowerCase()==='g' || amount[2]==='그램') grams=count;
        else if (reference.servingGrams && amount[2]===reference.servingLabel) grams=count*reference.servingGrams;
        if (grams !== undefined && (grams <= 0 || grams > 5000)) grams=undefined;
      }
    }
    return { input, name:reference?.name ?? input, reference, grams };
  });
}
