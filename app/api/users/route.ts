import { NextResponse } from "next/server"
import { withPermission, type AuthenticatedRequest } from "@/lib/auth/middleware"
import { UserCollection, SystemLogCollection } from "@/lib/database/collections"
import { hashPassword, validatePassword } from "@/lib/auth/password"
import type { CreateUserData } from "@/lib/models/User"

// GET /api/users - List users with filtering and pagination
export const GET = withPermission("users.read")(async (req: AuthenticatedRequest) => {
  try {
    const { searchParams } = new URL(req.url)
    const page = Number.parseInt(searchParams.get("page") || "1")
    const limit = Math.min(Number.parseInt(searchParams.get("limit") || "50"), 100)
    const skip = (page - 1) * limit

    // Build filters
    const { getDatabase } = await import("@/lib/mongodb")
    const db = await getDatabase()
    const filters: any = {}

    if (searchParams.get("role")) {
      filters.role = searchParams.get("role")
    }

    if (searchParams.get("isActive") !== null) {
      const isActive = searchParams.get("isActive")
      if (isActive === "true" || isActive === "false") {
        filters.isActive = isActive === "true"
      }
    }

    if (searchParams.get("search")) {
      const search = searchParams.get("search")
      filters.$or = [{ name: { $regex: search, $options: "i" } }, { email: { $regex: search, $options: "i" } }]
    }

    const users = await db
      .collection("users")
      .find(filters, { projection: { password: 0 } }) // Exclude password
      .sort({ createdAt: -1 })
      .limit(limit)
      .skip(skip)
      .toArray()

    const totalCount = await db.collection("users").countDocuments(filters)
    const totalPages = Math.ceil(totalCount / limit)

    return NextResponse.json({
      users,
      pagination: {
        page,
        limit,
        totalCount,
        totalPages,
        hasNext: page < totalPages,
        hasPrev: page > 1,
      },
    })
  } catch (error) {
    console.error("Get users error:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
})

// POST /api/users - Create new user
export const POST = withPermission("users.write")(async (req: AuthenticatedRequest) => {
  try {
    const body = await req.json()

    // Validate required fields
    const { email, password, name, role } = body

    if (!email || !password || !name || !role) {
      return NextResponse.json({ error: "Missing required fields: email, password, name, role" }, { status: 400 })
    }

    // Validate email format
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
    if (!emailRegex.test(email)) {
      return NextResponse.json({ error: "Invalid email format" }, { status: 400 })
    }

    // Validate password
    const passwordValidation = validatePassword(password)
    if (!passwordValidation.isValid) {
      return NextResponse.json({ error: passwordValidation.errors.join(", ") }, { status: 400 })
    }

    // Validate role
    const validRoles = ["admin", "operator", "viewer"]
    if (!validRoles.includes(role)) {
      return NextResponse.json({ error: "Invalid role" }, { status: 400 })
    }

    // Check if email already exists
    const existingUser = await UserCollection.findByEmail(email)
    if (existingUser) {
      return NextResponse.json({ error: "Email already exists" }, { status: 409 })
    }

    // Hash password
    const hashedPassword = await hashPassword(password)

    // Set default permissions based on role
    const defaultPermissions = {
      admin: [
        "users.read",
        "users.write",
        "users.delete",
        "transactions.read",
        "transactions.write",
        "transactions.delete",
        "routing.read",
        "routing.write",
        "routing.delete",
        "logs.read",
        "system.admin",
      ],
      operator: ["transactions.read", "transactions.write", "routing.read", "routing.write", "logs.read"],
      viewer: ["transactions.read", "routing.read", "logs.read"],
    }

    const userData: CreateUserData = {
      email,
      password: hashedPassword,
      name,
      role,
      permissions: body.permissions || defaultPermissions[role as keyof typeof defaultPermissions],
    }

    const user = await UserCollection.create(userData)

    // Log user creation
    await SystemLogCollection.create({
      level: "info",
      message: `User created: ${email}`,
      category: "auth",
      userId: req.user!.userId,
      metadata: { createdUserId: user._id, role, permissions: user.permissions },
    })

    // Return user without password
    const { password: _, ...userWithoutPassword } = user
    return NextResponse.json(userWithoutPassword, { status: 201 })
  } catch (error) {
    console.error("Create user error:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
})
