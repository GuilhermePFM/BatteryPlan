// The precomputed scenario, shared by the home page's teaser and the results
// page. Fetched once per page load.
import { useEffect, useState } from "react";
import { CONTRACT_VERSION, MODEL_VERSION, type Result, type RunRecord } from "../contracts/types";
import { scenarioUrl } from "./config";

export type Scenario =
  | { state: "loading" }
  | { state: "ready"; result: Result; example: boolean }
  | { state: "missing" };

/** Accepts a run-record with the result inline, or a bare result, of the current model only. */
function resultOf(payload: unknown): Result | null {
  if (!payload || typeof payload !== "object") return null;
  const record = payload as Partial<RunRecord> & Partial<Result>;
  const result = record.result && typeof record.result === "object" ? record.result : (record as Result);
  return result.version === CONTRACT_VERSION && result.model_version === MODEL_VERSION && result.detail ? result : null;
}

async function loadScenario(): Promise<Scenario> {
  try {
    const response = await fetch(scenarioUrl, { headers: { Accept: "application/json" } });
    // A static host answers a missing file with the app's index.html.
    const type = response.headers.get("Content-Type") ?? "";
    if (response.ok && !type.includes("text/html")) {
      const result = resultOf(await response.json());
      if (result) return { state: "ready", result, example: false };
    }
  } catch {
    // fall through
  }
  if (import.meta.env.DEV) {
    const example = await import("../../../contracts/examples/v2/result.example.json");
    const result = resultOf(example.default);
    if (result) return { state: "ready", result, example: true };
  }
  return { state: "missing" };
}

let pending: Promise<Scenario> | null = null;

export function useScenario(): Scenario {
  const [scenario, setScenario] = useState<Scenario>({ state: "loading" });
  useEffect(() => {
    let live = true;
    pending ??= loadScenario();
    pending.then((s) => live && setScenario(s));
    return () => {
      live = false;
    };
  }, []);
  return scenario;
}
