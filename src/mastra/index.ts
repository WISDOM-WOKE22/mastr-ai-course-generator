
import { Mastra } from '@mastra/core/mastra';
import { PinoLogger } from '@mastra/loggers';
import { LibSQLStore } from '@mastra/libsql';
import { weatherWorkflow } from './workflows/weather-workflow';
import { courseWorkflow } from './workflows/course-workflow';
import { weatherAgent } from './agents/weather-agent';
import { promptRefinerAgent, testAgent, outlineAgent, lessonContentAgent, evaluatorAgent } from "./agents"

export const mastra = new Mastra({
  workflows: { weatherWorkflow, courseWorkflow },
  agents: { weatherAgent, testAgent, promptRefinerAgent, outlineAgent, lessonContentAgent, evaluatorAgent },
  storage: new LibSQLStore({
    // stores telemetry, evals, ... into memory storage, if it needs to persist, change to file:../mastra.db
    url: ":memory:",
  }),
  logger: new PinoLogger({
    name: 'Mastra',
    level: 'info',
  }),
});
