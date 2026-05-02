import { eq, and } from "drizzle-orm";
import { db } from "../db";
import { admins, adminSessions } from "../schema";

/**
 * Retrieves an admin session by token.
 */
export async function getAdminBySessionToken(sessionToken: string) {
  const result = await db.select({
    admin_id: admins.admin_id,
    email: admins.email,
    name: admins.name,
  })
  .from(adminSessions)
  .innerJoin(admins, eq(adminSessions.admin_id, admins.admin_id))
  .where(eq(adminSessions.session_token, sessionToken));

  return result[0];
}

/**
 * Deletes an admin session by token.
 */
export async function deleteAdminSession(sessionToken: string) {
  await db.delete(adminSessions).where(eq(adminSessions.session_token, sessionToken));
}

/**
 * Authenticates an admin and creates a session.
 * For now, this is a placeholder as you'll need password hashing (e.g. bcrypt).
 */
export async function createAdminSession(adminId: number) {
  const sessionToken = crypto.randomUUID();
  
  await db.insert(adminSessions).values({
    admin_id: adminId,
    session_token: sessionToken,
  });

  return sessionToken;
}
