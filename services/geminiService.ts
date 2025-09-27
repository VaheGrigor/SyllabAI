// services/geminiService.ts

import { GoogleGenAI, Type } from "@google/genai";
import { CoursePlan, Assignment } from "../types";

// Always use new GoogleGenAI({apiKey: process.env.API_KEY});
const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

// Schema for items generated from the initial syllabus text (NO fileName)
const initialItemSchema = {
    type: Type.OBJECT,
    properties: {
        title: {
        type: Type.STRING,
        description: "The title of the item, e.g., 'Read Chapter 1' or 'Introductory Quiz'."
        },
        type: {
        type: Type.STRING,
        description: "The type of item. Must be one of: 'assignment', 'discussion', 'quiz', or 'page'.",
        enum: ['assignment', 'discussion', 'quiz', 'page'],
        },
        points: {
            type: Type.NUMBER,
            description: "The point value of the item, if applicable.",
        },
        dueDate: {
            type: Type.STRING,
            description: "The due date for the item in YYYY-MM-DD format, if applicable.",
        },
    },
    required: ["title", "type"],
};

// Schema for items generated from an uploaded file (requires fileName)
const fileBasedItemSchema = {
    type: Type.OBJECT,
    properties: {
        title: {
        type: Type.STRING,
        description: "The title of the item, e.g., 'Read Chapter 1' or 'Introductory Quiz'."
        },
        type: {
        type: Type.STRING,
        description: "The type of item. Must be one of: 'assignment', 'discussion', 'quiz', or 'page'.",
        enum: ['assignment', 'discussion', 'quiz', 'page'],
        },
        points: {
            type: Type.NUMBER,
            description: "The point value of the item, if applicable.",
        },
        dueDate: {
            type: Type.STRING,
            description: "The due date for the item in YYYY-MM-DD format, if applicable.",
        },
        fileName: {
            type: Type.STRING,
            description: "The original filename of the document this item was created from.",
        }
    },
    required: ["title", "type", "fileName"],
};


const coursePlanSchema = {
  type: Type.OBJECT,
  properties: {
    modules: {
      type: Type.ARRAY,
      description: "A list of modules for the course.",
      items: {
        type: Type.OBJECT,
        properties: {
          title: {
            type: Type.STRING,
            description: "The title of the module, e.g., 'Week 1: Introduction to Biology'."
          },
          items: {
            type: Type.ARRAY,
            description: "A list of assignments, quizzes, or pages within the module.",
            items: initialItemSchema
          }
        },
        required: ["title", "items"],
      }
    }
  },
  required: ["modules"],
};


export async function generateCoursePlanFromSyllabus(syllabusText: string): Promise<CoursePlan> {
  if (!syllabusText) {
    throw new Error("Syllabus text cannot be empty.");
  }

  const prompt = `
    You are an expert instructional designer tasked with structuring a college course in a learning management system like Canvas.
    Analyze the following syllabus text and generate a structured course plan.
    The plan should be organized into modules, which might represent weeks, units, or topics.
    Each module should contain a list of items, such as assignments, discussions, quizzes, or informational pages.
    For each item, identify its title, type, and if available in the syllabus, its point value and due date.
    Do NOT invent any information that is not present in the syllabus. Do not create items that are linked to files.

    The output must be a valid JSON object that adheres to the provided schema.

    Syllabus Text:
    ---
    ${syllabusText}
    ---
  `;

  try {
    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: coursePlanSchema,
      },
    });
    
    // The response.text property provides the string output
    const jsonText = response.text;
    if (!jsonText) {
      throw new Error("Received an empty response from the AI.");
    }
    
    const coursePlan: CoursePlan = JSON.parse(jsonText);
    return coursePlan;
  } catch (error) {
    console.error("Error generating course plan:", error);
    // Add a more user-friendly error message
    if (error instanceof Error) {
        throw new Error(`Failed to generate course structure. The AI returned an error: ${error.message}`);
    }
    throw new Error("An unknown error occurred while generating the course structure.");
  }
}

const placementSchema = {
    type: Type.OBJECT,
    properties: {
        targetModuleTitle: {
            type: Type.STRING,
            description: "The exact title of the module from the existing course plan where this item should be placed."
        },
        newItem: fileBasedItemSchema,
    },
    required: ["targetModuleTitle", "newItem"],
};


export async function placeDocumentInCourse(
  documentText: string,
  documentName: string,
  currentPlan: CoursePlan
): Promise<{ targetModuleTitle: string; newItem: Assignment }> {
  const prompt = `
    You are an AI assistant helping a professor organize their course materials.
    You are given an existing course structure and the content of a new document.
    Your task is to determine the most logical module for this new document and create a new course item for it.

    1.  **Analyze the Document**: Read the document content to understand its purpose (e.g., assignment, reading, quiz).
    2.  **Find the Best Module**: Compare the document's topic to the module titles in the provided course structure. Choose the module where it fits best.
    3.  **Create a New Item**: Generate a new course item with a suitable title and type ('assignment', 'page', etc.). The new item's "fileName" must be the original document name provided.

    The output must be a valid JSON object adhering to the provided schema.

    ---
    EXISTING COURSE STRUCTURE:
    ${JSON.stringify(currentPlan, null, 2)}
    ---
    NEW DOCUMENT NAME: "${documentName}"
    ---
    NEW DOCUMENT CONTENT:
    ${documentText.substring(0, 4000)}
    ---
  `;

  try {
    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: placementSchema,
      },
    });

    const jsonText = response.text;
    if (!jsonText) {
      throw new Error("Received an empty placement response from the AI.");
    }

    return JSON.parse(jsonText);
  } catch (error) {
    console.error("Error placing document in course:", error);
    if (error instanceof Error) {
        throw new Error(`Failed to place document "${documentName}". The AI returned an error: ${error.message}`);
    }
    throw new Error(`An unknown error occurred while placing document "${documentName}".`);
  }
}

export async function isSyllabus(documentText: string): Promise<boolean> {
  // Use a snippet for efficiency
  const snippet = documentText.substring(0, 2000); 
  const prompt = `
    Based on the following text from a document, is this a course syllabus?
    Look for keywords like "course," "instructor," "grading," "schedule," "assignments," or "learning objectives."
    Respond with only the word "Yes" or "No".

    ---
    TEXT SNIPPET:
    ${snippet}
    ---
  `;

  try {
    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: prompt,
    });

    const text = response.text.trim().toLowerCase();
    return text === 'yes';
  } catch (error) {
    console.error("Error checking for syllabus:", error);
    // Default to false if there's an API error, preventing the flow from breaking.
    return false;
  }
}
