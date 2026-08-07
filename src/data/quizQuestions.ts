import type { QuizQuestion } from "../types/game";

export const quizQuestions: QuizQuestion[] = [
  {
    id: "death",
    title: "El final de tu antigua vida",
    prompt: "¿Cómo encontraste tu final?",
    answers: [
      {
        id: "death-protection",
        label: "Me apuñalaron protegiendo a alguien.",
        description: "Tu último acto fue resistir el daño por otra persona.",
        compatibilityTags: ["resilience", "strength"],
        supportSkillId: "physical-resistance",
      },
      {
        id: "death-fire",
        label: "Me consumió un incendio brutal.",
        description: "El fuego fue la última sensación que atravesó tu cuerpo.",
        compatibilityTags: ["fire", "elemental", "resilience"],
        supportSkillId: "fire-resistance",
      },
      {
        id: "death-disease",
        label: "Una enfermedad me fue apagando.",
        description: "Aprendiste a soportar un cuerpo que se debilitaba poco a poco.",
        compatibilityTags: ["resilience", "nature", "adaptable"],
        supportSkillId: "regenerative-body",
      },
    ],
  },
  {
    id: "last-thought",
    title: "El deseo que quedó atrás",
    prompt: "¿Cuál fue tu último pensamiento?",
    answers: [
      {
        id: "thought-curiosity",
        label: "Aún había tantas cosas que no entendía...",
        description: "Tu deseo de comprender busca una mente capaz de analizarlo todo.",
        compatibilityTags: ["magic", "spirit", "adaptable"],
        preferredUniqueSkillId: "great-sage",
      },
      {
        id: "thought-hunger",
        label: "Tenía tanta hambre, quería devorar el mundo.",
        description: "El hambre se convirtió en una voluntad de absorber y crecer.",
        compatibilityTags: ["predator", "strength", "adaptable"],
        preferredUniqueSkillId: "predator",
      },
      {
        id: "thought-pain",
        label: "Desearía no haber sentido tanto dolor.",
        description: "Tu voluntad busca avanzar aunque el cuerpo ya no pueda sentir dolor.",
        compatibilityTags: ["resilience", "strength", "shadow"],
        preferredUniqueSkillId: "pain-nullification",
      },
    ],
  },
  {
    id: "desired-form",
    title: "La forma de tu nueva vida",
    prompt: "¿Qué forma deseas en tu nueva vida?",
    answers: [
      {
        id: "form-slime",
        label: "Algo que no necesite respirar ni dormir.",
        description: "Una existencia flexible, mágica y libre de las limitaciones humanas.",
        compatibilityTags: ["amorphous", "magic", "water"],
        raceBonuses: { slime: 0.8 },
      },
      {
        id: "form-goblin",
        label: "Alguien fuerte que proteja a los suyos.",
        description: "Una vida construida alrededor de la fuerza, la comunidad y la protección.",
        compatibilityTags: ["strength", "resilience", "craft"],
        raceBonuses: { goblin: 0.8 },
      },
    ],
  },
  {
    id: "power-affinity",
    title: "El poder que deseas dominar",
    prompt: "¿Qué tipo de poder deseas dominar?",
    answers: [
      {
        id: "power-magic",
        label: "Magia y elementos.",
        description: "Tu voluntad se orienta a comprender y controlar la energía del mundo.",
        compatibilityTags: ["magic", "elemental"],
      },
      {
        id: "power-body",
        label: "Cuerpo y armas.",
        description: "Prefieres confiar en la fuerza, la resistencia y la disciplina.",
        compatibilityTags: ["strength", "resilience", "craft"],
      },
      {
        id: "power-hunt",
        label: "Velocidad y caza.",
        description: "Tu instinto busca el movimiento, la precisión y el momento exacto.",
        compatibilityTags: ["agility", "predator", "beast"],
      },
      {
        id: "power-spirit",
        label: "Espíritu y alma.",
        description: "Tu deseo se conecta con lo invisible, lo espiritual y lo eterno.",
        compatibilityTags: ["spirit", "undead", "shadow"],
      },
    ],
  },
  {
    id: "belonging",
    title: "El lugar al que perteneces",
    prompt: "¿Dónde te sentirías en casa?",
    answers: [
      {
        id: "home-forest",
        label: "En un bosque rodeado de naturaleza.",
        description: "La vida salvaje, los sentidos y el crecimiento constante te atraen.",
        compatibilityTags: ["nature", "beast", "magic"],
      },
      {
        id: "home-mountain",
        label: "En montañas y fortalezas.",
        description: "Te identificas con la resistencia, la piedra y el trabajo bien hecho.",
        compatibilityTags: ["stone", "craft", "strength"],
      },
      {
        id: "home-water-sky",
        label: "Entre ríos, mares y cielos abiertos.",
        description: "Buscas libertad, movimiento y una forma de vida adaptable.",
        compatibilityTags: ["water", "reptile", "sky", "flight"],
      },
      {
        id: "home-ruins",
        label: "En ruinas antiguas y lugares de sombra.",
        description: "Lo desconocido, la memoria y los poderes olvidados despiertan tu interés.",
        compatibilityTags: ["shadow", "undead", "spirit"],
      },
    ],
  },
];

export const questionsById = Object.fromEntries(
  quizQuestions.map((question) => [question.id, question]),
) as Record<string, QuizQuestion>;
