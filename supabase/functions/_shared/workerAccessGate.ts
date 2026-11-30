/** Runtime-independent adapter so the access boundary can be regression-tested. */
export async function workerAccessGate(
  req: Request,
  authorize: (req: Request) => Promise<unknown>,
  deniedResponse: (error: unknown) => Response,
): Promise<Response | null> {
  if (req.method === "OPTIONS") return null;
  try {
    await authorize(req);
    return null;
  } catch (error) {
    return deniedResponse(error);
  }
}