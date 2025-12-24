import prisma from "./db";

/**
 * Syncs a user to Prisma (PostgreSQL) after successful Keycloak login
 * Call this from your login route after authentication
 */
export async function syncUserToPrisma(email: string) {
  try {
    // Check if user already exists
    const existingUser = await prisma.user.findUnique({
      where: { email },
    });

    if (!existingUser) {
      // Create new user in Prisma
      await prisma.user.create({
        data: {
          id: email, // Using email as ID for Keycloak users
          name: email.split("@")[0],
          email: email,
          emailVerified: true, // Keycloak handles verification
        },
      });

      console.log(`Created Prisma user for ${email}`);
    } else {
      console.log(`Prisma user already exists for ${email}`);
    }
  } catch (error) {
    console.error("Failed to sync user to Prisma:", error);
    // Don't throw - allow login to proceed even if Prisma sync fails
  }
}
