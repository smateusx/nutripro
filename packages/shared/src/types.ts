export type UserRole = 'nutritionist' | 'patient';

export type PrescriptionStatus = 'draft' | 'active';

export interface Nutrients {
  kcal: number;
  protein: number;
  carbs: number;
  fat: number;
  fiber?: number;
}

export interface AppUser {
  uid: string;
  email: string;
  name: string;
  role: UserRole;
  crn?: string;
  phone?: string;
  brandColor?: string;
  photoUrl?: string;
  createdAt: string;
  updatedAt: string;
}

export interface Patient {
  id: string;
  nutritionistId: string;
  patientUserId?: string | null;
  activePrescriptionId?: string | null;
  name: string;
  email?: string;
  phone?: string;
  birthDate?: string;
  sex?: 'F' | 'M' | 'O';
  notes?: string;
  createdAt: string;
  updatedAt: string;
}

export interface Prescription {
  id: string;
  patientId: string;
  nutritionistId: string;
  patientUserId?: string | null;
  title: string;
  status: PrescriptionStatus;
  meals: Meal[];
  notes?: string;
  totals: Nutrients;
  createdAt: string;
  updatedAt: string;
}

export interface Anamnesis {
  id: string;
  patientId: string;
  nutritionistId: string;
  chiefComplaint?: string;
  goals?: string;
  medicalHistory?: string;
  medications?: string;
  allergies?: string;
  foodRestrictions?: string;
  lifestyle?: string;
  sleepHours?: number;
  activityLevel?: 'sedentary' | 'light' | 'moderate' | 'intense';
  updatedAt: string;
  createdAt: string;
}

export interface FoodItem {
  id: string;
  name: string;
  category: string;
  servingLabel: string;
  servingGrams: number;
  nutrientsPer100g: Nutrients;
  source: 'seed' | 'custom';
  nutritionistId?: string | null;
}

export interface PrescriptionItem {
  foodId: string;
  foodName: string;
  quantityGrams: number;
  nutrients: Nutrients;
  notes?: string;
}

export interface Meal {
  id: string;
  name: string;
  time?: string;
  items: PrescriptionItem[];
}

export interface MealLog {
  id: string;
  patientId: string;
  nutritionistId: string;
  patientUserId: string;
  date: string;
  mealName?: string;
  notes: string;
  photoUrl?: string | null;
  createdAt: string;
}

export interface Invite {
  code: string;
  patientId: string;
  nutritionistId: string;
  patientName: string;
  status: 'pending' | 'accepted' | 'revoked';
  createdAt: string;
  acceptedAt?: string | null;
  acceptedByUid?: string | null;
}

export type AppointmentStatus = 'scheduled' | 'done' | 'cancelled';

export interface Appointment {
  id: string;
  nutritionistId: string;
  patientId: string;
  patientName: string;
  title: string;
  notes?: string;
  startsAt: string;
  endsAt: string;
  status: AppointmentStatus;
  createdAt: string;
  updatedAt: string;
}

export type PaymentStatus = 'pending' | 'paid' | 'cancelled';

export interface Payment {
  id: string;
  nutritionistId: string;
  patientId: string;
  patientName: string;
  description: string;
  amount: number;
  status: PaymentStatus;
  paidAt?: string | null;
  createdAt: string;
  updatedAt: string;
}

export type MeasurementSource = 'nutritionist' | 'patient';

export interface BodyMeasurement {
  id: string;
  patientId: string;
  nutritionistId: string;
  patientUserId?: string | null;
  date: string;
  weightKg?: number | null;
  heightCm?: number | null;
  waistCm?: number | null;
  hipCm?: number | null;
  bodyFatPct?: number | null;
  notes?: string;
  recordedBy: MeasurementSource;
  createdAt: string;
}

export interface DietTemplate {
  id: string;
  nutritionistId: string;
  title: string;
  notes?: string;
  meals: Meal[];
  totals: Nutrients;
  createdAt: string;
  updatedAt: string;
}

export const MEAL_TEMPLATES: Array<{ id: string; name: string; time: string }> = [
  { id: 'cafe', name: 'Café da manhã', time: '08:00' },
  { id: 'lanche-manha', name: 'Lanche da manhã', time: '10:30' },
  { id: 'almoco', name: 'Almoço', time: '12:30' },
  { id: 'lanche-tarde', name: 'Lanche da tarde', time: '16:00' },
  { id: 'jantar', name: 'Jantar', time: '19:30' },
  { id: 'ceia', name: 'Ceia', time: '21:30' },
];

export const EMPTY_NUTRIENTS: Nutrients = {
  kcal: 0,
  protein: 0,
  carbs: 0,
  fat: 0,
  fiber: 0,
};
