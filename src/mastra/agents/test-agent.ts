import { groq } from "@ai-sdk/groq";
import { Agent } from "@mastra/core/agent";
 
const testAgent = new Agent({
  name: "test-agent",
  instructions: "You are a helpful assistant that can answer questions and help with tasks that are given to you .",
  model: groq("meta-llama/llama-4-maverick-17b-128e-instruct")
});

export { testAgent };