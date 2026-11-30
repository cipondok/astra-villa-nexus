import { requireAdmin, errorResponse } from "./auth.ts";
import { workerAccessGate } from "./workerAccessGate.ts";

/** Gate privileged workers before parsing input or touching shared records. */
export async function adminAccessResponse(req: Request): Promise<Response | null> {
  return workerAccessGate(req, requireAdmin, errorResponse);
}