export type Role = 'user' | 'admin';

export interface Profile {
  id: string;
  name: string;
  email: string;
  role: Role;
  phone: string | null;
  dob: string | null;
  gender: 'male' | 'female' | 'other' | null;
  profile_pic: string | null;
  created_at: string;
}

export interface HealthRecord {
  record_id: string;
  user_id: string;
  member_id: string | null;
  age: number | null;
  gender: string | null;
  height: number | null;
  weight: number | null;
  bmi: number | null;
  bp_systolic: number | null;
  bp_diastolic: number | null;
  blood_sugar: number | null;
  sleep_hours: number | null;
  exercise_minutes: number | null;
  stress_level: 'low' | 'moderate' | 'high' | null;
  water_intake_ml: number | null;
  smoking: boolean;
  alcohol: boolean;
  health_score: number | null;
  risk_level: 'Low' | 'Moderate' | 'High' | null;
  recorded_at: string;
}

export interface FamilyMember {
  member_id: string;
  primary_user_id: string;
  name: string;
  relation: string | null;
  dob: string | null;
  gender: 'male' | 'female' | 'other' | null;
  blood_group: string | null;
  created_at: string;
}

export interface VaccinationRecord {
  vaccine_id: string;
  member_id: string;
  vaccine_name: string;
  date_given: string | null;
  next_due_date: string | null;
  created_at: string;
}

export interface WomensHealthRecord {
  record_id: string;
  user_id: string;
  last_period_date: string | null;
  cycle_length: number | null;
  flow_intensity: 'light' | 'medium' | 'heavy' | null;
  pregnancy_week: number | null;
  pcos_flag: boolean;
  iron_level: string | null;
  symptoms: string | null;
  logged_at: string;
}

export interface MoodEntry {
  mood_id: string;
  user_id: string;
  mood_value: number;
  note: string | null;
  logged_at: string;
}

export interface EmergencyContact {
  contact_id: string;
  user_id: string;
  name: string;
  relation: string | null;
  phone: string;
  is_primary: boolean;
  created_at: string;
}

export interface NutritionPlan {
  plan_id: string;
  user_id: string;
  diet_type: 'veg' | 'non-veg' | null;
  budget_level: 'low' | 'medium' | 'high' | null;
  health_condition: string | null;
  bmi: number | null;
  generated_plan: string | null;
  created_at: string;
}

export interface MedicineReminder {
  reminder_id: string;
  user_id: string;
  member_id: string | null;
  medicine_name: string;
  dosage: string | null;
  frequency: string | null;
  time_of_day: string | null;
  start_date: string | null;
  end_date: string | null;
  active: boolean;
  created_at: string;
}

export interface Notification {
  notif_id: string;
  user_id: string;
  message: string;
  type: string | null;
  is_read: boolean;
  created_at: string;
}

export interface Appointment {
  appt_id: string;
  user_id: string;
  member_id: string | null;
  doctor_name: string;
  purpose: string | null;
  appt_date: string;
  appt_time: string | null;
  status: 'upcoming' | 'completed' | 'cancelled';
  created_at: string;
}

export interface HealthArticle {
  article_id: string;
  title: string;
  content: string;
  category: string | null;
  author_admin_id: string | null;
  published_at: string;
}
