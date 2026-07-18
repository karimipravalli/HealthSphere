export interface AssessmentInput {
  height: number; // cm
  weight: number; // kg
  bp_systolic: number;
  bp_diastolic: number;
  blood_sugar: number;
  sleep_hours: number;
  exercise_minutes: number;
  stress_level: 'low' | 'moderate' | 'high';
  water_intake_ml: number;
  smoking: boolean;
  alcohol: boolean;
}

export interface AssessmentResult {
  bmi: number;
  score: number;
  risk_level: 'Low' | 'Moderate' | 'High';
  deductions: { factor: string; points: number; tip: string }[];
}

const BMI_TIPS = {
  underweight: 'Your BMI is below 18.5. Add nutrient-dense foods like nuts, dairy, lean proteins, and whole grains to reach a healthy weight.',
  overweight: 'Your BMI is above 24.9. Aim for 150 min/week of moderate exercise and reduce processed sugars and refined carbs.',
  normal: '',
};

export function computeHealthScore(input: AssessmentInput): AssessmentResult {
  const heightM = input.height / 100;
  const bmi = heightM > 0 ? input.weight / (heightM * heightM) : 0;
  let score = 100;
  const deductions: AssessmentResult['deductions'] = [];

  if (bmi > 0 && (bmi < 18.5 || bmi > 24.9)) {
    score -= 10;
    deductions.push({
      factor: 'BMI outside healthy range',
      points: 10,
      tip: bmi < 18.5 ? BMI_TIPS.underweight : BMI_TIPS.overweight,
    });
  }

  if (input.bp_systolic > 130 || input.bp_diastolic > 85) {
    score -= 15;
    deductions.push({
      factor: 'Elevated blood pressure',
      points: 15,
      tip: 'Reduce sodium intake, practice stress management, and consult a physician if readings remain elevated.',
    });
  }

  if (input.blood_sugar > 140) {
    score -= 15;
    deductions.push({
      factor: 'High blood sugar',
      points: 15,
      tip: 'Limit refined sugars, choose low-GI foods, and discuss glucose monitoring with your doctor.',
    });
  }

  if (input.sleep_hours < 6 || input.sleep_hours > 9) {
    score -= 10;
    deductions.push({
      factor: 'Sleep outside recommended range',
      points: 10,
      tip: 'Aim for 7-9 hours. Maintain a consistent sleep schedule and limit screen time before bed.',
    });
  }

  if (input.exercise_minutes < 20) {
    score -= 10;
    deductions.push({
      factor: 'Low physical activity',
      points: 10,
      tip: 'Start with 20 minutes of brisk walking daily and gradually increase to 150 min/week.',
    });
  }

  if (input.stress_level === 'high') {
    score -= 10;
    deductions.push({
      factor: 'High stress level',
      points: 10,
      tip: 'Try 5 minutes of deep breathing daily, and consider mindfulness or journaling (see Mental Wellness).',
    });
  }

  if (input.water_intake_ml < 2000) {
    score -= 5;
    deductions.push({
      factor: 'Insufficient water intake',
      points: 5,
      tip: 'Drink at least 2 liters of water daily. Carry a refillable bottle as a visual reminder.',
    });
  }

  if (input.smoking) {
    score -= 15;
    deductions.push({
      factor: 'Smoking',
      points: 15,
      tip: 'Quitting smoking is the single most impactful change you can make. Consider nicotine replacement therapy and counseling.',
    });
  }

  if (input.alcohol) {
    score -= 10;
    deductions.push({
      factor: 'Alcohol consumption',
      points: 10,
      tip: 'Limit alcohol to occasional use. If you drink, stay below 14 units/week.',
    });
  }

  score = Math.max(0, Math.min(100, score));
  const risk_level: AssessmentResult['risk_level'] =
    score >= 80 ? 'Low' : score >= 50 ? 'Moderate' : 'High';

  return { bmi: Math.round(bmi * 10) / 10, score, risk_level, deductions };
}

export function bmiCategory(bmi: number): string {
  if (bmi < 18.5) return 'Underweight';
  if (bmi < 25) return 'Normal';
  if (bmi < 30) return 'Overweight';
  return 'Obese';
}
