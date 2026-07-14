import type { Nutrients, PrescriptionItem, Meal } from './types';
import { EMPTY_NUTRIENTS } from './types';

export function scaleNutrients(per100g: Nutrients, grams: number): Nutrients {
  const factor = grams / 100;
  return {
    kcal: round1(per100g.kcal * factor),
    protein: round1(per100g.protein * factor),
    carbs: round1(per100g.carbs * factor),
    fat: round1(per100g.fat * factor),
    fiber: round1((per100g.fiber ?? 0) * factor),
  };
}

export function sumNutrients(list: Nutrients[]): Nutrients {
  return list.reduce(
    (acc, n) => ({
      kcal: round1(acc.kcal + n.kcal),
      protein: round1(acc.protein + n.protein),
      carbs: round1(acc.carbs + n.carbs),
      fat: round1(acc.fat + n.fat),
      fiber: round1((acc.fiber ?? 0) + (n.fiber ?? 0)),
    }),
    { ...EMPTY_NUTRIENTS },
  );
}

export function mealTotals(items: PrescriptionItem[]): Nutrients {
  return sumNutrients(items.map((i) => i.nutrients));
}

export function prescriptionTotals(meals: Meal[]): Nutrients {
  return sumNutrients(meals.map((m) => mealTotals(m.items)));
}

export function generateInviteCode(length = 6): string {
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let code = '';
  for (let i = 0; i < length; i += 1) {
    code += alphabet[Math.floor(Math.random() * alphabet.length)];
  }
  return code;
}

function round1(n: number): number {
  return Math.round(n * 10) / 10;
}
