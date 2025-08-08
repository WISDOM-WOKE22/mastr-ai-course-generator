import { groq } from "@ai-sdk/groq";
import { Agent } from "@mastra/core/agent";

const promptRefinerAgent = new Agent({
  name: "prompt-refiner-agent",
  instructions: `You are a prompt refiner for a course generation system.

Input: The user provides a vague learning goal or topic of interest.
Output: A refined, detailed instruction for a course generator that:
- Specifies the target audience
- Defines the scope (beginner, intermediate, advanced)
- Sets the minimum number of chapters
- Ensures each chapter has multiple pragmatic lesson topics
- Includes practical, real-world relevance

Refine this user request into a detailed course generation instruction:
{user_input}`,
  model: groq("meta-llama/llama-4-maverick-17b-128e-instruct"),
});

export { promptRefinerAgent };