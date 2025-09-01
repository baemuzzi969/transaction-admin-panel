import { NextResponse } from "next/server"
import { withAuth, type AuthenticatedRequest } from "@/lib/auth/middleware"

// GET /api/analytics/overview - Get comprehensive analytics overview
export const GET = withAuth(async (req: AuthenticatedRequest) => {
  try {
    const { searchParams } = new URL(req.url)
    const period = searchParams.get("period") || "30d"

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
        startDate.setDate(now.getDate() - 30)
    }

    const { getDatabase } = await import("@/lib/mongodb")
    const db = await getDatabase()

    // Get transaction volume trends
    const volumeTrends = await db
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
            volume: { $sum: "$amount" },
            avgAmount: { $avg: "$amount" },
          },
        },
        {
          $sort: { "_id.year": 1, "_id.month": 1, "_id.day": 1 },
        },
      ])
      .toArray()

    // Get success rate trends
    const successRateTrends = await db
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
            total: { $sum: 1 },
            successful: {
              $sum: {
                $cond: [{ $eq: ["$status", "completed"] }, 1, 0],
              },
            },
          },
        },
        {
          $addFields: {
            successRate: {
              $multiply: [{ $divide: ["$successful", "$total"] }, 100],
            },
          },
        },
        {
          $sort: { "_id.year": 1, "_id.month": 1, "_id.day": 1 },
        },
      ])
      .toArray()

    // Get transaction type distribution
    const typeDistribution = await db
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
            volume: { $sum: "$amount" },
          },
        },
      ])
      .toArray()

    // Get currency distribution
    const currencyDistribution = await db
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
            volume: { $sum: "$amount" },
          },
        },
        {
          $sort: { count: -1 },
        },
      ])
      .toArray()

    // Get routing rule performance
    const routingPerformance = await db
      .collection("transactions")
      .aggregate([
        {
          $match: {
            createdAt: { $gte: startDate, $lte: now },
            routingRule: { $exists: true, $ne: null },
          },
        },
        {
          $lookup: {
            from: "routing_rules",
            localField: "routingRule",
            foreignField: "_id",
            as: "rule",
          },
        },
        {
          $unwind: "$rule",
        },
        {
          $group: {
            _id: "$rule.name",
            count: { $sum: 1 },
            successful: {
              $sum: {
                $cond: [{ $eq: ["$status", "completed"] }, 1, 0],
              },
            },
            avgProcessingTime: { $avg: "$processingTime" },
          },
        },
        {
          $addFields: {
            successRate: {
              $multiply: [{ $divide: ["$successful", "$count"] }, 100],
            },
          },
        },
        {
          $sort: { count: -1 },
        },
      ])
      .toArray()

    // Get hourly distribution
    const hourlyDistribution = await db
      .collection("transactions")
      .aggregate([
        {
          $match: {
            createdAt: { $gte: startDate, $lte: now },
          },
        },
        {
          $group: {
            _id: { $hour: "$createdAt" },
            count: { $sum: 1 },
            volume: { $sum: "$amount" },
          },
        },
        {
          $sort: { _id: 1 },
        },
      ])
      .toArray()

    return NextResponse.json({
      period,
      dateRange: { startDate, endDate: now },
      volumeTrends,
      successRateTrends,
      typeDistribution,
      currencyDistribution,
      routingPerformance,
      hourlyDistribution,
    })
  } catch (error) {
    console.error("Get analytics overview error:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
})
