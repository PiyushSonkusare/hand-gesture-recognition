import aslData from '../data/aslInstructions.json';

const GROQ_API_URL = "https://api.groq.com/openai/v1/chat/completions";
const GROQ_API_KEY = import.meta.env.VITE_GROQ_API_KEY || "";
const DEFAULT_MODEL = "llama-3.1-8b-instant"; // Optimized for instant chat

const COMMON_SIGN_DESCRIPTIONS: Record<string, string[]> = aslData;

const SYSTEM_PROMPT = `
You are an ASL instructor.

Give only bullet points explaining hand gesture.

Rules:
• Max 5 points
• Each under 10 words
• No extra text
• Focus on hand shape and movement
`;

export class GroqService {
    /**
     * Generates a natural sentence from a sequence of gestures.
     */
    async generateSentence(gestureSequence: string): Promise<string> {
        if (!gestureSequence) return "";

        try {
            const response = await fetch(GROQ_API_URL, {
                method: "POST",
                headers: {
                    "Authorization": `Bearer ${GROQ_API_KEY}`,
                    "Content-Type": "application/json",
                },
                body: JSON.stringify({
                    model: DEFAULT_MODEL,
                    messages: [
                        {
                            role: "system",
                            content: "Convert the ASL sequence to a natural English sentence. Fix spelling. Output ONLY the sentence. No extra text.",
                        },
                        {
                            role: "user",
                            content: `Input sequence: "${gestureSequence}"`,
                        },
                    ],
                    temperature: 0.2,
                    max_tokens: 1024,
                }),
            });

            const data = await response.json();
            if (data.error) throw new Error(data.error.message);
            return data.choices[0].message.content.trim();
        } catch (error) {
            console.error("Groq Sentence Generation Error:", error);
            return "Error generating sentence via Groq.";
        }
    }

    /**
     * Generates text instructions for learning a sign.
     */
    async generateSignInstructions(token: string): Promise<string> {
        const lowerToken = token.toUpperCase();
        if (COMMON_SIGN_DESCRIPTIONS[lowerToken]) {
            return COMMON_SIGN_DESCRIPTIONS[lowerToken].map(p => `• ${p}`).join('\n');
        }

        try {
            const response = await fetch(GROQ_API_URL, {
                method: "POST",
                headers: {
                    "Authorization": `Bearer ${GROQ_API_KEY}`,
                    "Content-Type": "application/json",
                },
                body: JSON.stringify({
                    model: DEFAULT_MODEL,
                    temperature: 0.2,
                    messages: [
                        {
                            role: "system",
                            content: SYSTEM_PROMPT,
                        },
                        {
                            role: "user",
                            content: `Explain sign for: ${token}`,
                        },
                    ],
                }),
            });

            const data = await response.json();
            if (data.error) throw new Error(data.error.message);
            return data.choices[0].message.content.trim();
        } catch (error) {
            console.error("Groq Instruction Error:", error);
            return "Instructions unavailable.";
        }
    }

    /**
     * Handles multi-turn chat conversations.
     */
    async sendMessage(message: string, history: { role: string; content: string }[] = [], role: 'teacher' | 'translator' | 'assistant' = 'assistant'): Promise<string> {
        const trimmedMsg = message.trim().toLowerCase();

        // Aggressive case-insensitive lookup
        for (const [sign, points] of Object.entries(COMMON_SIGN_DESCRIPTIONS)) {
            const lowerSign = sign.toLowerCase();
            // Direct match (e.g., "A") or part of a "how to" question
            if (trimmedMsg === lowerSign || (trimmedMsg.includes(lowerSign) && (trimmedMsg.includes("sign") || trimmedMsg.includes("how") || trimmedMsg.includes("what") || trimmedMsg.includes("explain")))) {
                return `Here is how to sign "${sign}":\n${points.map(p => `• ${p}`).join('\n')}`;
            }
        }

        const SYSTEM_PROMPTS = {
            teacher: `You are a strict ASL Teacher. Use short bullet points ONLY (•). Zero fluff.
      CRITICAL: For every gesture, you MUST only output its description from the database. 
      Do NOT add "holds hand out" or flowery text. No intro/outro.
      DATABASE:\n${Object.entries(COMMON_SIGN_DESCRIPTIONS).map(([k, v]) => `- ${k}: ${v.join(', ')}`).join('\n      ')}`,
            translator: "Concise ASL Translator. Polite, brief English only.",
            assistant: "Polite SignSense AI. Short, friendly helper."
        };

        try {
            if (!GROQ_API_KEY) {
                return "Groq API Key is missing. Please check your .env.local file.";
            }

            const response = await fetch(GROQ_API_URL, {
                method: "POST",
                headers: {
                    "Authorization": `Bearer ${GROQ_API_KEY}`,
                    "Content-Type": "application/json",
                },
                body: JSON.stringify({
                    model: DEFAULT_MODEL,
                    messages: [
                        { role: "system", content: SYSTEM_PROMPTS[role] },
                        ...history,
                        { role: "user", content: message },
                    ],
                    temperature: 0.7,
                }),
            });

            const data = await response.json();
            if (data.error) throw new Error(data.error.message);
            return data.choices[0].message.content;
        } catch (error: any) {
            console.error("Groq Chat Error:", error);
            return `Connection error: ${error.message || "Unknown Error"}. Please try again.`;
        }
    }
}

export const groqService = new GroqService();
