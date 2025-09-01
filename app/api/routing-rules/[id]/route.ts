import { NextResponse } from "next/server"
import { withAuth, withPermission, type AuthenticatedRequest } from "@/lib/auth/middleware"
import { RoutingRuleCollection, SystemLogCollection } from "@/lib/database/collections"
import type { UpdateRoutingRuleData } from "@/lib/models/RoutingRule"

interface RouteParams {
  params: { id: string }
}

// GET /api/routing-rules/[id] - Get specific routing rule
export const GET = withAuth(async (req: AuthenticatedRequest, { params }: RouteParams) => {
  try {
    const rule = await RoutingRuleCollection.findById(params.id)

    if (!rule) {
      return NextResponse.json({ error: "Routing rule not found" }, { status: 404 })
    }

    return NextResponse.json(rule)
  } catch (error) {
    console.error("Get routing rule error:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
})

// PUT /api/routing-rules/[id] - Update routing rule
export const PUT = withPermission("routing.write")(async (req: AuthenticatedRequest, { params }: RouteParams) => {
  try {
    const body = await req.json()

    const updateData: UpdateRoutingRuleData = {}

    if (body.name) updateData.name = body.name
    if (body.description) updateData.description = body.description
    if (body.isActive !== undefined) updateData.isActive = body.isActive
    if (body.priority !== undefined) {
      if (typeof body.priority !== "number" || body.priority < 1) {
        return NextResponse.json({ error: "Priority must be a positive number" }, { status: 400 })
      }
      updateData.priority = body.priority
    }
    if (body.conditions) updateData.conditions = body.conditions
    if (body.actions) updateData.actions = body.actions

    const rule = await RoutingRuleCollection.update(params.id, updateData)

    if (!rule) {
      return NextResponse.json({ error: "Routing rule not found" }, { status: 404 })
    }

    // Log rule update
    await SystemLogCollection.create({
      level: "info",
      message: `Routing rule updated: ${rule.name}`,
      category: "routing",
      userId: req.user!.userId,
      routingRuleId: rule._id,
      metadata: { updates: updateData },
    })

    return NextResponse.json(rule)
  } catch (error) {
    console.error("Update routing rule error:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
})

// DELETE /api/routing-rules/[id] - Delete routing rule
export const DELETE = withPermission("routing.delete")(async (req: AuthenticatedRequest, { params }: RouteParams) => {
  try {
    // Soft delete by setting isActive to false
    const rule = await RoutingRuleCollection.update(params.id, { isActive: false })

    if (!rule) {
      return NextResponse.json({ error: "Routing rule not found" }, { status: 404 })
    }

    // Log rule deletion
    await SystemLogCollection.create({
      level: "warning",
      message: `Routing rule deactivated: ${rule.name}`,
      category: "routing",
      userId: req.user!.userId,
      routingRuleId: rule._id,
      metadata: { reason: "Manual deactivation" },
    })

    return NextResponse.json({ message: "Routing rule deactivated successfully" })
  } catch (error) {
    console.error("Delete routing rule error:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
})
