import { NextRequest, NextResponse } from "next/server";
import crypto from "crypto";

export const runtime = "nodejs";

// Meta Data Deletion Callback
// https://developers.facebook.com/docs/development/create-an-app/app-dashboard/data-deletion-callback
export async function GET() {
  return NextResponse.json({
    url: `${process.env.APP_URL || "https://family-finance-e4td4v4f1-reza-ffc5.vercel.app"}/data-deletion`,
    message: "Gunakan halaman ini untuk meminta penghapusan data.",
  });
}

export async function POST(req: NextRequest) {
  const formData = await req.formData().catch(() => null);
  const signedRequest = formData?.get("signed_request")?.toString() || "";
  const appSecret = process.env.WHATSAPP_APP_SECRET || process.env.META_APP_SECRET || "";

  let userId: string | null = null;
  if (signedRequest && appSecret) {
    const [encodedSig, payload] = signedRequest.split(".");
    if (encodedSig && payload) {
      const sig = Buffer.from(encodedSig.replace(/-/g, "+").replace(/_/g, "/"), "base64");
      const data = Buffer.from(payload.replace(/-/g, "+").replace(/_/g, "/"), "base64");
      const expected = crypto.createHmac("sha256", appSecret).update(payload).digest();
      if (crypto.timingSafeEqual(sig, expected)) {
        try {
          const json = JSON.parse(data.toString());
          userId = json.user_id || null;
        } catch {}
      }
    }
  }

  const confirmationCode = crypto.randomBytes(16).toString("hex");
  // In production, enqueue actual deletion job keyed by userId/confirmationCode.
  return NextResponse.json({
    url: `${process.env.APP_URL || "https://family-finance-e4td4v4f1-reza-ffc5.vercel.app"}/data-deletion?code=${confirmationCode}`,
    confirmation_code: confirmationCode,
    user_id: userId,
  });
}
