import { NextResponse } from "next/server"
import { withAuth, type AuthenticatedRequest } from "@/lib/auth/middleware"

// GET /api/analytics/export - Export analytics data
export const GET = withAuth(async (req: AuthenticatedRequest) => {
  try {
    const { searchParams } = new URL(req.url)
    const format = searchParams.get("format") || "json"
    const period = searchParams.get("period") || "30d"
    const type = searchParams.get("type") || "transactions"

    // Calculate date range
    const now = new Date()
    const startDate = new Date()

    switch (period) {
      case "1d":
        startDate.setDate(now.getDate() - 1)
        break
      case "7d":
        startDate.setDate(now.getDate() - 7)
        break
      case "30d":
        startDate.setDate(now.getDate() - 30)
        break
      case "90d":
        startDate.setDate(now.getDate() - 90)
        break
      case "1y":
        startDate.setFullYear(now.getFullYear() - 1)
        break
      default:
        startDate.setDate(now.getDate() - 30)
    }

    const { getDatabase } = await import("@/lib/mongodb")
    const db = await getDatabase()

    let data: any[] = []

    switch (type) {
      case "transactions":
        data = await db
          .collection("transactions")
          .find(
            { createdAt: { $gte: startDate, $lte: now } },
            {
              projection: {
                transactionId: 1,
                amount: 1,
                currency: 1,
                type: 1,
                status: 1,
                sourceAccount: 1,
                destinationAccount: 1,
                createdAt: 1,
                processedAt: 1,
                processingTime: 1,
              },
            },
          )
          .sort({ createdAt: -1 })
          .toArray()
        break

      case "users":
        data = await db
          .collection("users")
          .find(
            { createdAt: { $gte: startDate, $lte: now } },
            {
              projection: {
                name: 1,
                email: 1,
                role: 1,
                isActive: 1,
                createdAt: 1,
                lastLogin: 1,
              },
            },
          )
          .sort({ createdAt: -1 })
          .toArray()
        break

      case "logs":
        data = await db
          .collection("system_logs")
          .find(
            { timestamp: { $gte: startDate, $lte: now } },
            {
              projection: {
                level: 1,
                message: 1,
                category: 1,
                timestamp: 1,
                userId: 1,
                transactionId: 1,
              },
            },
          )
          .sort({ timestamp: -1 })
          .limit(10000) // Limit logs export
          .toArray()
        break

      default:
        return NextResponse.json({ error: "Invalid export type" }, { status: 400 })
    }

    if (format === "csv") {
      // Convert to CSV
      if (data.length === 0) {
        return new NextResponse("No data available", {
          headers: {
            "Content-Type": "text/csv",
            "Content-Disposition": `attachment; filename="${type}-${period}.csv"`,
          },
        })
      }

      const headers = Object.keys(data[0]).join(",")
      const rows = data.map((row) => Object.values(row).join(","))
      const csv = [headers, ...rows].join("\n")

      return new NextResponse(csv, {
        headers: {
          "Content-Type": "text/csv",
          "Content-Disposition": `attachment; filename="${type}-${period}.csv"`,
        },
      })
    }

    // Return JSON format
    return NextResponse.json({
      type,
      period,
      dateRange: { startDate, endDate: now },
      count: data.length,
      data,
    })
  } catch (error) {
    console.error("Export analytics error:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
})
