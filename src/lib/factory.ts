import { defineSagaFactory, registerTerminalErrors } from "@kowalski21/restate-saga";
import type { Cradle } from "../container.js";

registerTerminalErrors([Error]);

export const { createWorkflow, createStep, createRestateWorkflow } =
  defineSagaFactory<Cradle, Cradle>({
    createScope: (rootContainer) => {
      return rootContainer.createScope<Cradle>();
    },
    disposeScope: true,
  });
