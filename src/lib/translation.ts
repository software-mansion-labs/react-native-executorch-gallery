export const languages = {
  en: {
    name: 'English',
    suggestions: [
      { label: 'Travel', prompt: 'Where is the nearest train station?' },
      { label: 'Hello', prompt: 'Hello! It is lovely to meet you.' },
    ],
  },
  nl: {
    name: 'Dutch',
    suggestions: [
      { label: 'Reizen', prompt: 'Waar is het dichtstbijzijnde treinstation?' },
      { label: 'Hallo', prompt: 'Hallo! Leuk je te ontmoeten.' },
    ],
  },
  fr: {
    name: 'French',
    suggestions: [
      { label: 'Voyage', prompt: 'Où est la gare la plus proche ?' },
      { label: 'Bonjour', prompt: 'Bonjour ! Ravi de vous rencontrer.' },
    ],
  },
  de: {
    name: 'German',
    suggestions: [
      { label: 'Reise', prompt: 'Wo ist der nächste Bahnhof?' },
      { label: 'Hallo', prompt: 'Hallo! Schön, dich kennenzulernen.' },
    ],
  },
  el: {
    name: 'Greek',
    suggestions: [
      { label: 'Ταξίδι', prompt: 'Πού είναι ο κοντινότερος σιδηροδρομικός σταθμός;' },
      { label: 'Γεια σας', prompt: 'Γεια σας! Χαίρομαι που σας γνωρίζω.' },
    ],
  },
  it: {
    name: 'Italian',
    suggestions: [
      { label: 'Viaggio', prompt: 'Dov’è la stazione ferroviaria più vicina?' },
      { label: 'Ciao', prompt: 'Ciao! Piacere di conoscerti.' },
    ],
  },
  pl: {
    name: 'Polish',
    suggestions: [
      { label: 'Podróż', prompt: 'Gdzie jest najbliższa stacja kolejowa?' },
      { label: 'Powitanie', prompt: 'Cześć! Miło cię poznać.' },
    ],
  },
  pt: {
    name: 'Portuguese',
    suggestions: [
      { label: 'Viagem', prompt: 'Onde fica a estação de comboios mais próxima?' },
      { label: 'Olá', prompt: 'Olá! Prazer em conhecer você.' },
    ],
  },
  ro: {
    name: 'Romanian',
    suggestions: [
      { label: 'Călătorie', prompt: 'Unde este cea mai apropiată gară?' },
      { label: 'Bună', prompt: 'Bună! Îmi pare bine să te cunosc.' },
    ],
  },
  es: {
    name: 'Spanish',
    suggestions: [
      { label: 'Viaje', prompt: '¿Dónde está la estación de tren más cercana?' },
      { label: 'Hola', prompt: '¡Hola! Encantado de conocerte.' },
    ],
  },
} as const;

export type Language = keyof typeof languages;
export type LanguagePair = { sourceLanguage: Language; targetLanguage: Language };
