export const languages = {
  en: ['English', 'Where is the nearest train station?', 'Hello! It is lovely to meet you.'],
  nl: ['Dutch', 'Waar is het dichtstbijzijnde treinstation?', 'Hallo! Leuk je te ontmoeten.'],
  fr: ['French', 'Où est la gare la plus proche ?', 'Bonjour ! Ravi de vous rencontrer.'],
  de: ['German', 'Wo ist der nächste Bahnhof?', 'Hallo! Schön, dich kennenzulernen.'],
  el: [
    'Greek',
    'Πού είναι ο κοντινότερος σιδηροδρομικός σταθμός;',
    'Γεια σας! Χαίρομαι που σας γνωρίζω.',
  ],
  it: ['Italian', 'Dov’è la stazione ferroviaria più vicina?', 'Ciao! Piacere di conoscerti.'],
  pl: ['Polish', 'Gdzie jest najbliższa stacja kolejowa?', 'Cześć! Miło cię poznać.'],
  pt: [
    'Portuguese',
    'Onde fica a estação de comboios mais próxima?',
    'Olá! Prazer em conhecer você.',
  ],
  ro: ['Romanian', 'Unde este cea mai apropiată gară?', 'Bună! Îmi pare bine să te cunosc.'],
  es: ['Spanish', '¿Dónde está la estación de tren más cercana?', '¡Hola! Encantado de conocerte.'],
} as const;

export type Language = keyof typeof languages;
export type LanguagePair = { sourceLanguage: Language; targetLanguage: Language };
