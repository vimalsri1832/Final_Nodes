import { polarClient } from "./polar";

/**
 * Syncs a Keycloak user to Polar.sh and creates a customer if needed
 */
export async function syncUserToPolar(email: string, name?: string) {
  try {
    // Try to get existing customer
    let customer;
    try {
      customer = await polarClient.customers.getStateExternal({
        externalId: email,
      });
      console.log(`Polar customer exists for ${email}`);
    } catch (error: any) {
      // Customer doesn't exist, create one
      if (error.message?.includes("Not found") || error.detail === "Not found") {
        console.log(`Creating Polar customer for ${email}`);
        
        // Create customer in Polar
        customer = await polarClient.customers.create({
          email: email,
          externalId: email,
          metadata: {
            name: name || email.split("@")[0],
            source: "keycloak",
          },
        });
        
        console.log(`Created Polar customer for ${email}`);
      } else {
        throw error;
      }
    }

    return customer;
  } catch (error) {
    console.error("Failed to sync user to Polar:", error);
    return null;
  }
}

/**
 * Checks if a user has an active subscription
 */
export async function hasActiveSubscription(email: string): Promise<boolean> {
  try {
    const customer = await polarClient.customers.getStateExternal({
      externalId: email,
    });

    return (
      customer.activeSubscriptions !== undefined &&
      customer.activeSubscriptions.length > 0
    );
  } catch (error) {
    console.error("Failed to check subscription status:", error);
    return false;
  }
}
