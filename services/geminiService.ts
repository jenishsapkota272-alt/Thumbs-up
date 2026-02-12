
import { GoogleGenAI, Type } from "@google/genai";
import { RomanticPlan } from "../types";

const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

const FALLBACK_PLANS: RomanticPlan[] = [
  {
    title: "Celestial Serenade",
    description: "A breathtaking evening under a canopy of stars, where the world fades away and only our heartbeat remains.",
    menu: ["Amuse-bouche of Joy", "Lavender Honey Glazed Duck", "Rose Petal Macarons"]
  },
  {
    title: "Twilight in Venice",
    description: "Transport yourself to a candlelit terrace overlooking the water, filled with the scent of jasmine and old-world romance.",
    menu: ["Hand-pulled Lobster Ravioli", "Seared Sea Bass with Saffron", "Tiramisu della Casa"]
  },
  {
    title: "Enchanted Garden",
    description: "Surrounded by blooming flora and soft fairy lights, this is a sanctuary built just for our love story.",
    menu: ["Wild Mushroom Velouté", "Herb-crusted Rack of Lamb", "White Chocolate Raspberry Mousse"]
  }
];

export const generateRomanticPlan = async (): Promise<RomanticPlan> => {
  try {
    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: "Generate a unique, sophisticated and romantic candlelit dinner plan for two. Include a poetic title (max 4 words), a short romantic description (1 sentence), and a 3-item gourmet menu.",
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            title: { type: Type.STRING },
            description: { type: Type.STRING },
            menu: {
              type: Type.ARRAY,
              items: { type: Type.STRING }
            }
          },
          required: ["title", "description", "menu"]
        }
      }
    });

    const jsonStr = response.text.trim();
    return JSON.parse(jsonStr) as RomanticPlan;
  } catch (error: any) {
    // Gracefully handle quota or API errors by using one of our beautiful pre-written plans
    console.warn("API limit reached or error occurred, using local romantic plan.");
    return FALLBACK_PLANS[Math.floor(Math.random() * FALLBACK_PLANS.length)];
  }
};
