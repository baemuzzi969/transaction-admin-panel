import { NextResponse } from "next/server"
import { withAuth, type AuthenticatedRequest } from "@/lib/auth/middleware"
import { SystemLogCollection } from "@/lib/database/collections"

// GET /api/logs - Get system logs with filtering
export const GET = withAuth(async (req: AuthenticatedRequest) => {
  try {
    const { searchParams } = new URL(req.url)
    const page = Number.parseInt(searchParams.get("page") || "1")
    const limit = Math.min(Number.parseInt(searchParams.get("limit") || "100"), 500) // Max 500 per page
    const skip = (page - 1) * limit

    // Build filters
    const filters: any = {}

    if (searchParams.get("level")) {
      filters.level = searchParams.get("level")
    }

    if (searchParams.get("category")) {
      filters.category = searchParams.get("category")
    }

    if (searchParams.get("userId")) {
      filters.userId = searchParams.get("userId")
    }

    if (searchParams.get("transactionId")) {
      filters.transactionId = searchParams.get("transactionId")
    }

    // Date range filtering
    if (searchParams.get("startDate") || searchParams.get("endDate")) {
      filters.timestamp = {}
      if (searchParams.get("startDate")) {
        filters.timestamp.$gte = new Date(searchParams.get("startDate")!)
      }
      if (searchParams.get("endDate")) {
        filters.timestamp.$lte = new Date(searchParams.get("endDate")!)
      }
    }

    // Message search
    if (searchParams.get("search")) {
      filters.message = { $regex: searchParams.get("search"), $options: "i" }
    }

    const logs = await SystemLogCollection.findAll(limit, skip, filters)

    // Get total count for pagination
    const { getDatabase } = await import("@/lib/mongodb")
    const db = await getDatabase()
    const totalCount = await db.collection("system_logs").countDocuments(filters)
    const totalPages = Math.ceil(totalCount / limit)

    return NextResponse.json({
      logs,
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
    console.error("Get logs error:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
})
