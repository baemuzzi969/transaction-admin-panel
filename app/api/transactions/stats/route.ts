import { NextResponse } from "next/server"
import { withAuth, type AuthenticatedRequest } from "@/lib/auth/middleware"

// GET /api/transactions/stats - Get transaction statistics
export const GET = withAuth(async (req: AuthenticatedRequest) => {
  try {
    const { searchParams } = new URL(req.url)
    const period = searchParams.get("period") || "7d" // 1d, 7d, 30d, 90d, 1y

    // Calculate date range based on period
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
        startDate.setDate(now.getDate() - 7)
    }

    const { getDatabase } = await import("@/lib/mongodb")
    const db = await getDatabase()

    // Get basic stats
    const basicStats = await db
      .collection("transactions")
      .aggregate([
        {
          $match: {
            createdAt: { $gte: startDate, $lte: now },
          },
        },
        {
          $group: {
            _id: "$status",
            count: { $sum: 1 },
            totalAmount: { $sum: "$amount" },
            avgAmount: { $avg: "$amount" },
          },
        },
      ])
      .toArray()

    // Get stats by type
    const typeStats = await db
      .collection("transactions")
      .aggregate([
        {
          $match: {
            createdAt: { $gte: startDate, $lte: now },
          },
        },
        {
          $group: {
            _id: "$type",
            count: { $sum: 1 },
            totalAmount: { $sum: "$amount" },
          },
        },
      ])
      .toArray()

    // Get daily transaction volume
    const dailyStats = await db
      .collection("transactions")
      .aggregate([
        {
          $match: {
            createdAt: { $gte: startDate, $lte: now },
          },
        },
        {
          $group: {
            _id: {
              year: { $year: "$createdAt" },
              month: { $month: "$createdAt" },
              day: { $dayOfMonth: "$createdAt" },
            },
            count: { $sum: 1 },
            totalAmount: { $sum: "$amount" },
          },
        },
        {
          $sort: { "_id.year": 1, "_id.month": 1, "_id.day": 1 },
        },
      ])
      .toArray()

    // Get top currencies
    const currencyStats = await db
      .collection("transactions")
      .aggregate([
        {
          $match: {
            createdAt: { $gte: startDate, $lte: now },
          },
        },
        {
          $group: {
            _id: "$currency",
            count: { $sum: 1 },
            totalAmount: { $sum: "$amount" },
          },
        },
        {
          $sort: { count: -1 },
        },
        {
          $limit: 10,
        },
      ])
      .toArray()

    // Calculate totals
    const totalTransactions = basicStats.reduce((sum, stat) => sum + stat.count, 0)
    const totalVolume = basicStats.reduce((sum, stat) => sum + stat.totalAmount, 0)
    const avgTransactionAmount = totalTransactions > 0 ? totalVolume / totalTransactions : 0

    // Calculate success rate
    const completedStats = basicStats.find((stat) => stat._id === "completed")
    const successRate = totalTransactions > 0 ? ((completedStats?.count || 0) / totalTransactions) * 100 : 0

    return NextResponse.json({
      period,
      dateRange: { startDate, endDate: now },
      summary: {
        totalTransactions,
        totalVolume,
        avgTransactionAmount,
        successRate: Math.round(successRate * 100) / 100,
      },
      statusBreakdown: basicStats,
      typeBreakdown: typeStats,
      dailyVolume: dailyStats,
      topCurrencies: currencyStats,
    })
  } catch (error) {
    console.error("Get transaction stats error:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
})
