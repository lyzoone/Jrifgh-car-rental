import { createHmac, timingSafeEqual } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";

const ACCESS_COOKIE = "jrifgh_preview_access";

function createAccessToken(password: string): string {
  return createHmac("sha256", password)
    .update("jrifgh-preview-access")
    .digest("hex");
}

function matchesSecret(input: string, expected: string): boolean {
  const inputBuffer = Buffer.from(input);
  const expectedBuffer = Buffer.from(expected);
  return inputBuffer.length === expectedBuffer.length && timingSafeEqual(inputBuffer, expectedBuffer);
}

export async function POST(request: NextRequest) {
  const password = process.env.COMING_SOON_PASSWORD;

  if (!password) {
    return NextResponse.json(
      { message: "Private access has not been configured yet. Add COMING_SOON_PASSWORD to the Preview environment." },
      { status: 503 },
    );
  }

  let submittedPassword = "";
  try {
    const body = await request.json();
    submittedPassword = typeof body.password === "string" ? body.password : "";
  } catch {
    return NextResponse.json({ message: "Invalid request." }, { status: 400 });
  }

  if (!matchesSecret(submittedPassword, password)) {
    return NextResponse.json({ message: "Incorrect password. Please try again." }, { status: 401 });
  }

  const response = NextResponse.json({ success: true });
  response.cookies.set({
    name: ACCESS_COOKIE,
    value: createAccessToken(password),
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24 * 7,
  });
  return response;
}
