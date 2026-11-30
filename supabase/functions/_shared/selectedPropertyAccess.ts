import { HttpError, serviceClient, type AuthContext } from "./auth.ts";
import { isLiveProperty, isPropertyManager } from "./selectedInputRules.ts";

/** Verify the actual listing and representation before privileged writes. */
export async function requirePropertyManager(ctx: AuthContext, propertyId: unknown) {
  if (typeof propertyId !== "string") throw new HttpError(400, "Property required");
  const client = serviceClient();
  const { data: property, error } = await client.from("properties")
    .select("id,owner_id,agent_id,approval_status,status,is_demo")
    .eq("id", propertyId).maybeSingle();
  if (error || !isLiveProperty(property)) throw new HttpError(404, "Property unavailable");
  if (ctx.isAdmin || ctx.isInternal) return property;
  if (!ctx.userId) throw new HttpError(401, "Authentication required");
  const { data: roles } = await client.from("user_roles").select("role")
    .eq("user_id", ctx.userId).eq("is_active", true);
  if (!isPropertyManager(property, ctx.userId, (roles || []).map(row => row.role))) {
    throw new HttpError(403, "Property management access required");
  }
  return property;
}