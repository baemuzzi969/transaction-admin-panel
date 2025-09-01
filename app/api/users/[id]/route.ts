import { NextResponse } from "next/server"
import { withPermission, type AuthenticatedRequest } from "@/lib/auth/middleware"
import { UserCollection, SystemLogCollection } from "@/lib/database/collections"
import { hashPassword, validatePassword } from "@/lib/auth/password"
import type { UpdateUserData } from "@/lib/models/User"

interface RouteParams {
  params: { id: string }
}

// GET /api/users/[id] - Get specific user
export const GET = withPermission("users.read")(async (req: AuthenticatedRequest, { params }: RouteParams) => {
  try {
    const user = await UserCollection.findById(params.id)

    if (!user) {
      return NextResponse.json({ error: "User not found" }, { status: 404 })
    }

    // Return user without password
    const { password: _, ...userWithoutPassword } = user
    return NextResponse.json(userWithoutPassword)
  } catch (error) {
    console.error("Get user error:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
})

// PUT /api/users/[id] - Update user
export const PUT = withPermission("users.write")(async (req: AuthenticatedRequest, { params }: RouteParams) => {
  try {
    const body = await req.json()

    // Prevent users from modifying themselves unless they're admin
    if (params.id === req.user!.userId && req.user!.role !== "admin") {
      return NextResponse.json({ error: "Cannot modify your own account" }, { status: 403 })
    }

    const updateData: UpdateUserData = {}

    if (body.email) {
      // Validate email format
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
      if (!emailRegex.test(body.email)) {
        return NextResponse.json({ error: "Invalid email format" }, { status: 400 })
      }

      // Check if email already exists (excluding current user)
      const existingUser = await UserCollection.findByEmail(body.email)
      if (existingUser && existingUser._id !== params.id) {
        return NextResponse.json({ error: "Email already exists" }, { status: 409 })
      }

      updateData.email = body.email
    }

    if (body.name) updateData.name = body.name

    if (body.role) {
      const validRoles = ["admin", "operator", "viewer"]
      if (!validRoles.includes(body.role)) {
        return NextResponse.json({ error: "Invalid role" }, { status: 400 })
      }
      updateData.role = body.role
    }

    if (body.isActive !== undefined) updateData.isActive = body.isActive
    if (body.permissions) updateData.permissions = body.permissions

    // Handle password update
    if (body.password) {
      const passwordValidation = validatePassword(body.password)
      if (!passwordValidation.isValid) {
        return NextResponse.json({ error: passwordValidation.errors.join(", ") }, { status: 400 })
      }

      const hashedPassword = await hashPassword(body.password)
      updateData.password = hashedPassword
    }

    const user = await UserCollection.update(params.id, updateData)

    if (!user) {
      return NextResponse.json({ error: "User not found" }, { status: 404 })
    }

    // Log user update
    await SystemLogCollection.create({
      level: "info",
      message: `User updated: ${user.email}`,
      category: "auth",
      userId: req.user!.userId,
      metadata: { updatedUserId: user._id, updates: updateData },
    })

    // Return user without password
    const { password: _, ...userWithoutPassword } = user
    return NextResponse.json(userWithoutPassword)
  } catch (error) {
    console.error("Update user error:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
})

// DELETE /api/users/[id] - Delete user (deactivate)
export const DELETE = withPermission("users.delete")(async (req: AuthenticatedRequest, { params }: RouteParams) => {
  try {
    // Prevent users from deleting themselves
    if (params.id === req.user!.userId) {
      return NextResponse.json({ error: "Cannot delete your own account" }, { status: 403 })
    }

    // Soft delete by setting isActive to false
    const user = await UserCollection.update(params.id, { isActive: false })

    if (!user) {
      return NextResponse.json({ error: "User not found" }, { status: 404 })
    }

    // Log user deletion
    await SystemLogCollection.create({
      level: "warning",
      message: `User deactivated: ${user.email}`,
      category: "auth",
      userId: req.user!.userId,
      metadata: { deactivatedUserId: user._id, reason: "Manual deactivation" },
    })

    return NextResponse.json({ message: "User deactivated successfully" })
  } catch (error) {
    console.error("Delete user error:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
})
