export interface NutritionInput {
  bmi: number;
  age: number;
  dietType: 'veg' | 'non-veg';
  budget: 'low' | 'medium' | 'high';
  condition: string; // e.g. 'diabetic', 'hypertension', 'none'
}

interface MealTemplate {
  title: string;
  meals: string[];
  notes: string[];
}

const TEMPLATES: Record<string, MealTemplate> = {
  'underweight|veg|none': {
    title: 'High-Calorie Vegetarian Plan (Weight Gain)',
    meals: [
      'Breakfast: Oats porridge with banana, peanut butter, and whole milk',
      'Mid-morning: Greek yogurt with honey and mixed nuts',
      'Lunch: Brown rice, rajma curry, paneer, and a drizzle of ghee',
      'Snack: Banana smoothie with dates and almond butter',
      'Dinner: Whole-wheat roti, dal, and mixed-veg sabzi with avocado',
    ],
    notes: [
      'Add 300-500 calories above maintenance daily',
      'Include protein at every meal for muscle gain',
      'Healthy fats (nuts, ghee, avocado) help reach calorie goals',
    ],
  },
  'underweight|non-veg|none': {
    title: 'High-Calorie Non-Vegetarian Plan (Weight Gain)',
    meals: [
      'Breakfast: 3-egg omelette with cheese, toast, and whole milk',
      'Mid-morning: Greek yogurt with honey and walnuts',
      'Lunch: Brown rice, grilled chicken breast, and lentil soup',
      'Snack: Banana and peanut butter smoothie with whey protein',
      'Dinner: Grilled salmon, quinoa, and roasted vegetables with olive oil',
    ],
    notes: [
      'Aim for 1.6-2.2g protein per kg bodyweight',
      'Healthy fats from fish, nuts, and olive oil',
      'Strength training 3x/week to convert surplus into muscle',
    ],
  },
  'normal|veg|none': {
    title: 'Balanced Vegetarian Maintenance Plan',
    meals: [
      'Breakfast: Oats with fruits, seeds, and low-fat milk',
      'Lunch: Brown rice, mixed dal, sabzi, and salad',
      'Snack: Roasted chana and seasonal fruit',
      'Dinner: 2 rotis, paneer or tofu curry, and stir-fried vegetables',
    ],
    notes: [
      'Maintain current calorie intake',
      'Variety of colored vegetables for micronutrients',
      'Stay hydrated (2+ liters water)',
    ],
  },
  'normal|non-veg|none': {
    title: 'Balanced Non-Vegetarian Maintenance Plan',
    meals: [
      'Breakfast: 2 eggs, whole-grain toast, and fruit',
      'Lunch: Brown rice, grilled chicken or fish, and salad',
      'Snack: Handful of almonds and an apple',
      'Dinner: Lean meat or fish, quinoa, and roasted vegetables',
    ],
    notes: [
      'Choose lean proteins (chicken, fish)',
      'Limit red meat to 1-2 servings/week',
      'Include omega-3 rich fish twice a week',
    ],
  },
  'overweight|veg|none': {
    title: 'Calorie-Controlled Vegetarian Plan (Weight Loss)',
    meals: [
      'Breakfast: Moong dal chilla with mint chutney',
      'Lunch: Large salad, 1 roti, and dal (no rice)',
      'Snack: Cucumber sticks and green tea',
      'Dinner: Vegetable soup, grilled paneer, and steamed vegetables',
    ],
    notes: [
      'Create a 500-calorie daily deficit',
      'Prioritize protein and fiber for satiety',
      'Avoid fried foods and sugary drinks',
    ],
  },
  'overweight|non-veg|none': {
    title: 'Calorie-Controlled Non-Vegetarian Plan (Weight Loss)',
    meals: [
      'Breakfast: 2 egg whites, spinach, and black coffee',
      'Lunch: Grilled chicken salad with olive oil dressing',
      'Snack: Carrot sticks and hummus',
      'Dinner: Baked fish, steamed broccoli, and small portion of quinoa',
    ],
    notes: [
      '500-calorie daily deficit',
      'Lean proteins keep you full longer',
      'No late-night snacking',
    ],
  },
  'obese|veg|none': {
    title: 'Low-Calorie Vegetarian Plan (Aggressive Weight Loss)',
    meals: [
      'Breakfast: Vegetable smoothie (spinach, cucumber, apple)',
      'Lunch: Large vegetable salad with sprouts and lemon dressing',
      'Snack: Roasted makhana',
      'Dinner: Clear vegetable soup and grilled tofu',
    ],
    notes: [
      'Consult a physician before aggressive deficits',
      'Focus on non-starchy vegetables',
      'Walk 30+ minutes daily',
    ],
  },
  'obese|non-veg|none': {
    title: 'Low-Calorie Non-Vegetarian Plan (Aggressive Weight Loss)',
    meals: [
      'Breakfast: 3 egg whites with tomato and onion',
      'Lunch: Grilled chicken breast with large green salad',
      'Snack: Celery sticks with Greek yogurt dip',
      'Dinner: Steamed fish with stir-fried greens',
    ],
    notes: [
      'Medical supervision recommended',
      'Protein preserves muscle during deficit',
      'Eliminate liquid calories',
    ],
  },
};

const CONDITION_OVERRIDES: Record<string, Partial<MealTemplate>> = {
  diabetic: {
    title: 'Diabetic-Friendly Plan (Low-GI)',
    notes: [
      'Choose low-GI foods (oats, barley, lentils)',
      'Avoid refined sugar and white rice',
      'Space carbs evenly across meals',
      'Monitor blood glucose regularly',
    ],
  },
  hypertension: {
    title: 'DASH Plan (Low Sodium)',
    notes: [
      'Limit sodium to under 1500mg/day',
      'Increase potassium (bananas, spinach, beans)',
      'Avoid processed and packaged foods',
    ],
  },
  pcos: {
    title: 'PCOS-Friendly Plan (Low-GI, Anti-Inflammatory)',
    notes: [
      'Low-GI carbs to manage insulin resistance',
      'Anti-inflammatory foods (turmeric, berries, leafy greens)',
      'Include lean protein at every meal',
    ],
  },
  anemia: {
    title: 'Iron-Rich Plan',
    notes: [
      'Pair iron sources with vitamin C for absorption',
      'Leafy greens, lentils, and (if non-veg) lean red meat',
      'Avoid coffee/tea within 1 hour of iron-rich meals',
    ],
  },
};

export function generatePlan(input: NutritionInput): string {
  let category: string;
  if (input.bmi < 18.5) category = 'underweight';
  else if (input.bmi < 25) category = 'normal';
  else if (input.bmi < 30) category = 'overweight';
  else category = 'obese';

  const key = `${category}|${input.dietType}|none`;
  let template = TEMPLATES[key] ?? TEMPLATES[`normal|${input.dietType}|none`];

  const conditionKey = input.condition.toLowerCase();
  let lines: string[] = [template.title];

  if (CONDITION_OVERRIDES[conditionKey]) {
    const override = CONDITION_OVERRIDES[conditionKey];
    if (override.title) lines[0] = `${template.title} + ${override.title}`;
    if (override.notes) {
      lines.push('', 'Condition-Specific Notes:');
      lines.push(...override.notes.map((n) => `- ${n}`));
    }
  }

  lines.push('', 'Daily Meals:');
  lines.push(...template.meals.map((m) => `- ${m}`));

  lines.push('', 'General Notes:');
  lines.push(...template.notes.map((n) => `- ${n}`));

  lines.push('', `Budget: ${input.budget} — adjust portion sizes and ingredient sources accordingly.`);

  return lines.join('\n');
}
