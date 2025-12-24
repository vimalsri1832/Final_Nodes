import { cookies } from "next/headers";
import { polarClient } from "@/lib/polar";

export async function POST(req: Request) {
  const cookieStore = await cookies();
  const email = cookieStore.get("email")?.value;

  console.log("Polar checkout request for:", email);

  if (!email) {
    return Response.json({ error: "Not authenticated" }, { status: 401 });
  }

  try {
    const { productId } = await req.json();

    console.log("Creating Polar checkout for product:", productId);

    // Determine the correct base URL for both local and Cloud Run deployments
    const baseUrl = process.env.NEXT_PUBLIC_APP_URL || 
                    process.env.APP_URL || 
                    new URL(req.url).origin;
    
    const successUrl = `${baseUrl}/workflows`;

    // Create checkout session with Polar - correct SDK method
    const checkout = await polarClient.checkouts.create({
      products: [productId],
      customerEmail: email,
      successUrl: successUrl,
    });

    console.log("Polar checkout created:", checkout.url);

    return Response.json({ url: checkout.url });
  } catch (error: any) {
    console.error("Polar checkout error:", error);
    return Response.json(
      { error: error.message || "Failed to create checkout" },
      { status: 500 }
    );
  }
}
