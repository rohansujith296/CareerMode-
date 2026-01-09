# AI Training & Customization Guide

This guide explains how to customize the AI model for the SFBM Lens project, including how to add training data and switch to external models like Hugging Face.

## 1. Adding Training Data (Local Coach)

The "Local Coach" (`drawing-coach.ts`) uses a rules-based engine combined with Gemini for feedback. You can improve its accuracy by adding more "training scenarios" to the codebase.

### Location
Currently, logic is hardcoded in `src/lib/ai/drawing-coach.ts`.

### How to Add Scenarios
To add specific feedback for common mistakes (e.g., "Forgot to jump down at point load"), you can extend the `analyzeDrawing` function.

**Example:**
```typescript
// src/lib/ai/drawing-coach.ts

// Add a new check
if (hasPointLoad && !hasVerticalJump) {
  return {
    feedback: [{
      type: 'correction',
      message: 'At a point load, the Shear Force diagram should jump vertically!',
      position: pointLoadPosition
    }]
  };
}
```

## 2. Switching to Hugging Face (Fine-Tuning)

If you want to replace Gemini with a specialized model hosted on Hugging Face, follow these steps.

### Step 1: Prepare Dataset
Create a JSON dataset of beam problems and their correct feedback.
```json
[
  {
    "input": "Beam length 10m, Point load 50kN at 5m. User drew a straight line.",
    "output": "Incorrect. Point loads cause a sudden change in shear force."
  }
]
```

### Step 2: Train/Fine-Tune
Use a library like `transformers` (Python) to fine-tune a model (e.g., Llama-3 or Mistral) on your dataset.

### Step 3: Integrate API
Replace the `getGeminiModel` call in `src/lib/ai/gemini-client.ts` with a fetch call to your Hugging Face Inference Endpoint.

```typescript
// src/lib/ai/huggingface-client.ts
export async function queryHuggingFace(prompt: string) {
  const response = await fetch(
    "https://api-inference.huggingface.co/models/your-username/your-model",
    {
      headers: { Authorization: `Bearer ${process.env.HF_API_TOKEN}` },
      method: "POST",
      body: JSON.stringify({ inputs: prompt }),
    }
  );
  return await response.json();
}
```

## 3. Uploading Documents for RAG

To "train" the current Gemini model with specific documents (RAG - Retrieval Augmented Generation), you would typically:
1.  Parse your PDFs/Text files.
2.  Store them in a vector database (like Pinecone or Supabase pgvector).
3.  Before sending a prompt to Gemini, search your database for relevant context and append it to the prompt.

*Note: This project currently uses direct prompting. To add RAG, you would need to set up a backend API route to handle the vector search.*
