import { NextResponse } from "next/server";

// Receives quote requests, bookings and "Trimite camera mea" submissions.
// Demo: logs to the server console. Production: save to Firestore and/or email Sorin
// (e.g. Firebase Admin `db.collection("leads").add(...)` + Resend / WhatsApp notification).

export async function POST(req: Request) {
  let body: Record<string, unknown>;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ ok: false, error: "invalid json" }, { status: 400 });
  }
  if (!body?.nume || !body?.telefon) {
    return NextResponse.json({ ok: false, error: "nume și telefon sunt obligatorii" }, { status: 400 });
  }
  // keep logs small: drop the room snapshot image if present
  const { snapshot, ...rest } = body as { snapshot?: string };
  console.log("[lead]", new Date().toISOString(), JSON.stringify(rest), snapshot ? `(+snapshot ${Math.round(snapshot.length / 1024)} KB)` : "");
  return NextResponse.json({ ok: true });
}
