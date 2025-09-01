import { NextResponse } from "next/server"
import { withAuth, type AuthenticatedRequest } from "@/lib/auth/middleware"
import { SystemLogCollection } from "@/lib/database/collections"

export const POST = withAuth(async (req: AuthenticatedRequest) => {
  try {
    // Log logout
    await SystemLogCollection.create({
      level: "info",
      message: `User logged out: ${req.user!.email}`,
      category: "auth",
      userId: req.user!.userId,
      metadata: { email: req.user!.email },
      ipAddress: req.headers.get("x-forwarded-for") || "unknown",
      userAgent: req.headers.get("user-agent") || "unknown",
    })

    const response = NextResponse.json({ message: "Logged out successfully" })

    // Clear the auth cookie
    response.cookies.set("auth-token", "", {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "strict",
      maxAge: 0,
    })

    return response
  } catch (error) {
    console.error("Logout error:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
})
