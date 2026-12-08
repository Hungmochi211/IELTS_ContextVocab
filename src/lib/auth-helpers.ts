import { NextResponse } from "next/server";
import { auth } from "@/auth";

export interface AuthenticatedUser {
  id: string;
  email: string;
  name: string | null;
}

export async function requireAuth(): Promise<
  { user: AuthenticatedUser; response: null } | { user: null; response: NextResponse }
> {
  const session = await auth();
  const userId = session?.user?.id;
  if (!userId || !session?.user?.email) {
    return {
      user: null,
      response: NextResponse.json(
        { error: "Unauthorized. Please sign in." },
        { status: 401 }
      ),
    };
  }

  return {
    user: {
      id: userId,
      email: session.user.email,
      name: session.user.name ?? null,
    },
    response: null,
  };
}
