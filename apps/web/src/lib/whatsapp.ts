import type { Meal, Prescription } from '@nutripro/shared';

/** Remove tudo que não for dígito; BR com DDI 55 se faltar. */
export function normalizePhoneForWhatsApp(phone?: string | null): string | null {
  if (!phone) return null;
  let digits = phone.replace(/\D/g, '');
  if (!digits) return null;
  if (digits.length <= 11) digits = `55${digits}`;
  return digits;
}

export function openWhatsApp(phone: string | null | undefined, message: string) {
  const text = encodeURIComponent(message);
  const digits = normalizePhoneForWhatsApp(phone);
  const url = digits
    ? `https://wa.me/${digits}?text=${text}`
    : `https://wa.me/?text=${text}`;
  window.open(url, '_blank', 'noopener,noreferrer');
}

export function inviteWhatsAppMessage(patientName: string, code: string, nutriName?: string) {
  const who = nutriName ? `seu nutricionista ${nutriName}` : 'seu nutricionista';
  return (
    `Olá, ${patientName}!\n\n` +
    `Aqui é ${who} pelo NutriPro.\n` +
    `Para ver sua dieta no app, use o código de convite:\n\n` +
    `*${code}*\n\n` +
    `Abra o app NutriPro Paciente → “Tenho um código de convite”.`
  );
}

function mealBlock(meal: Meal): string {
  const lines = meal.items.map(
    (i) => `  • ${i.foodName} — ${i.quantityGrams}g`,
  );
  const header = meal.time ? `${meal.name} (${meal.time})` : meal.name;
  return `${header}\n${lines.length ? lines.join('\n') : '  (sem itens)'}`;
}

export function dietWhatsAppMessage(
  patientName: string,
  rx: Pick<Prescription, 'title' | 'meals' | 'totals' | 'notes'>,
  nutriName?: string,
) {
  const meals = (rx.meals || []).map(mealBlock).join('\n\n');
  const macros =
    `Macros: ${rx.totals?.kcal ?? 0} kcal · ` +
    `P ${rx.totals?.protein ?? 0}g · C ${rx.totals?.carbs ?? 0}g · G ${rx.totals?.fat ?? 0}g`;
  return (
    `Olá, ${patientName}!\n\n` +
    `Segue o plano *${rx.title}*` +
    (nutriName ? ` (NutriPro · ${nutriName})` : '') +
    `:\n\n${meals}\n\n${macros}` +
    (rx.notes ? `\n\nObs.: ${rx.notes}` : '')
  );
}
