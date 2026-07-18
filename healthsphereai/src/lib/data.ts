export interface FirstAidGuide {
  id: string;
  title: string;
  icon: string;
  summary: string;
  steps: string[];
  warning: string;
}

export const FIRST_AID_GUIDES: FirstAidGuide[] = [
  {
    id: 'heart-attack',
    title: 'Heart Attack',
    icon: 'heart',
    summary: 'Chest pain or pressure that may spread to the arm, jaw, or back.',
    steps: [
      'Call emergency services immediately (112 / 911 / local number).',
      'Have the person sit down, rest, and try to keep calm.',
      'Loosen any tight clothing.',
      'If not allergic and no bleeding risk, chew an aspirin (300mg).',
      'If the person is unconscious and not breathing, begin CPR (100-120 compressions/min).',
      'Stay with them until help arrives.',
    ],
    warning: 'Do not drive yourself to the hospital. Do not give the person food or water.',
  },
  {
    id: 'stroke',
    title: 'Stroke (FAST Test)',
    icon: 'brain',
    summary: 'Use the FAST test — Face, Arms, Speech, Time.',
    steps: [
      'F — Face: Ask the person to smile. Does one side droop?',
      'A — Arms: Ask them to raise both arms. Does one arm drift downward?',
      'S — Speech: Ask them to repeat a simple phrase. Is speech slurred?',
      'T — Time: If any sign is present, call emergency services immediately.',
      'Note the time symptoms started — this is critical for treatment.',
      'Keep the person lying down with their head slightly raised.',
    ],
    warning: 'Never give food, drink, or medication to a suspected stroke victim.',
  },
  {
    id: 'burns',
    title: 'Burns',
    icon: 'flame',
    summary: 'Cool the burn quickly to limit tissue damage.',
    steps: [
      'Run cool (not cold) water over the burn for 20 minutes.',
      'Remove jewelry or tight clothing near the burn before swelling starts.',
      'Cover loosely with a clean, non-stick dressing or cling film.',
      'Take over-the-counter pain relief if needed.',
      'Seek medical help for burns larger than the palm of the hand, or on the face/hands/joints.',
    ],
    warning: 'Do not apply ice, butter, toothpaste, or any home remedy. Do not burst blisters.',
  },
  {
    id: 'snake-bite',
    title: 'Snake Bite',
    icon: 'wind',
    summary: 'Keep the victim calm and still to slow venom spread.',
    steps: [
      'Move away from the snake. Call emergency services.',
      'Keep the bitten limb still and below heart level.',
      'Remove rings, watches, and tight clothing near the bite.',
      'Wash the bite gently with soap and water.',
      'Note the time of the bite and the snake\'s appearance if safe.',
    ],
    warning: 'Do NOT cut the wound, suck out venom, apply a tourniquet, or give alcohol.',
  },
  {
    id: 'choking',
    title: 'Choking (Heimlich)',
    icon: 'wind',
    summary: 'For a conscious adult who cannot breathe, cough, or speak.',
    steps: [
      'Stand behind the person and wrap arms around their waist.',
      'Make a fist with one hand and place it thumb-side just above the navel.',
      'Grasp the fist with the other hand and give 5 quick upward thrusts.',
      'Repeat until the object is dislodged or the person becomes unconscious.',
      'If unconscious, begin CPR and call emergency services.',
    ],
    warning: 'Do not perform abdominal thrusts on infants under 1 year — use back blows instead.',
  },
  {
    id: 'bleeding',
    title: 'Severe Bleeding',
    icon: 'droplet',
    summary: 'Apply firm pressure to stop blood loss.',
    steps: [
      'Apply firm, direct pressure on the wound with a clean cloth.',
      'Keep pressure continuous — do not lift to check if bleeding stopped.',
      'Elevate the wound above heart level if possible.',
      'Add more cloth on top if blood soaks through; do not remove existing dressing.',
      'Call emergency services for deep or spurting wounds.',
    ],
    warning: 'Do not remove an embedded object — apply pressure around it instead.',
  },
];

export const QUOTES: string[] = [
  'You don\'t have to control your thoughts. You just have to stop letting them control you. — Dan Millman',
  'The greatest wealth is health. — Virgil',
  'Take care of your body. It\'s the only place you have to live. — Jim Rohn',
  'Healing takes time, and asking for help is a courageous step. — Mariska Hargitay',
  'Self-care is how you take your power back. — Lalah Delia',
  'Mental health is not a destination, but a process. It\'s about how you drive, not where you\'re going. — Noam Shpancer',
  'You are allowed to be both a masterpiece and a work in progress simultaneously. — Sophia Bush',
  'Rest is not idleness — it is the key to a healthy mind and body. — John Lubbock',
  'The mind is everything. What you think you become. — Buddha',
  'Happiness can be found even in the darkest of times, if one only remembers to turn on the light. — Albus Dumbledore',
];

export function quoteOfDay(): string {
  const idx = new Date().getDate() % QUOTES.length;
  return QUOTES[idx];
}

export function randomQuote(): string {
  return QUOTES[Math.floor(Math.random() * QUOTES.length)];
}
