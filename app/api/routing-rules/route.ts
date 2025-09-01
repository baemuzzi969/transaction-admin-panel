import { NextResponse } from "next/server"
import { withAuth, withPermission, type AuthenticatedRequest } from "@/lib/auth/middleware"
import { RoutingRuleCollection, SystemLogCollection } from "@/lib/database/collections"
import type { CreateRoutingRuleData } from "@/lib/models/RoutingRule"

// GET /api/routing-rules - List routing rules
export const GET = withAuth(async (req: AuthenticatedRequest) => {
  try {
    const { searchParams } = new URL(req.url)
    const page = Number.parseInt(searchParams.get("page") || "1")
    const limit = Math.min(Number.parseInt(searchParams.get("limit") || "50"), 100)
    const skip = (page - 1) * limit

    const rules = await RoutingRuleCollection.findAll(limit, skip)

    // Get total count for pagination
    const { getDatabase } = await import("@/lib/mongodb")
    const db = await getDatabase()
    const totalCount = await db.collection("routing_rules").countDocuments()
    const totalPages = Math.ceil(totalCount / limit)

    return NextResponse.json({
      rules,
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
    console.error("Get routing rules error:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
})

// POST /api/routing-rules - Create new routing rule
export const POST = withPermission("routing.write")(async (req: AuthenticatedRequest) => {
  try {
    const body = await req.json()

    // Validate required fields
    const { name, description, priority, conditions, actions } = body

    if (!name || !description || priority === undefined || !conditions || !actions) {
      return NextResponse.json(
        { error: "Missing required fields: name, description, priority, conditions, actions" },
        { status: 400 },
      )
    }

    // Validate priority
    if (typeof priority !== "number" || priority < 1) {
      return NextResponse.json({ error: "Priority must be a positive number" }, { status: 400 })
    }

    // Validate conditions array
    if (!Array.isArray(conditions) || conditions.length === 0) {
      return NextResponse.json({ error: "Conditions must be a non-empty array" }, { status: 400 })
    }

    // Validate actions array
    if (!Array.isArray(actions) || actions.length === 0) {
      return NextResponse.json({ error: "Actions must be a non-empty array" }, { status: 400 })
    }

    const ruleData: CreateRoutingRuleData = {
      name,
      description,
      priority,
      conditions,
      actions,
      createdBy: req.user!.userId,
    }

    const rule = await RoutingRuleCollection.create(ruleData)

    // Log rule creation
    await SystemLogCollection.create({
      level: "info",
      message: `Routing rule created: ${name}`,
      category: "routing",
      userId: req.user!.userId,
      routingRuleId: rule._id,
      metadata: { priority, conditionsCount: conditions.length, actionsCount: actions.length },
    })

    return NextResponse.json(rule, { status: 201 })
  } catch (error) {
    console.error("Create routing rule error:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
})
