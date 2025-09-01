import { NextResponse } from "next/server"
import { withAuth, type AuthenticatedRequest } from "@/lib/auth/middleware"
import { TransactionCollection, SystemLogCollection } from "@/lib/database/collections"
import type { CreateTransactionData } from "@/lib/models/Transaction"

// GET /api/transactions - List transactions with filtering and pagination
export const GET = withAuth(async (req: AuthenticatedRequest) => {
  try {
    const { searchParams } = new URL(req.url)
    const page = Number.parseInt(searchParams.get("page") || "1")
    const limit = Math.min(Number.parseInt(searchParams.get("limit") || "50"), 100) // Max 100 per page
    const skip = (page - 1) * limit

    // Build filters
    const filters: any = {}

    if (searchParams.get("status")) {
      filters.status = searchParams.get("status")
    }

    if (searchParams.get("type")) {
      filters.type = searchParams.get("type")
    }

    if (searchParams.get("currency")) {
      filters.currency = searchParams.get("currency")
    }

    if (searchParams.get("sourceAccount")) {
      filters.sourceAccount = { $regex: searchParams.get("sourceAccount"), $options: "i" }
    }

    if (searchParams.get("transactionId")) {
      filters.transactionId = { $regex: searchParams.get("transactionId"), $options: "i" }
    }

    // Date range filtering
    if (searchParams.get("startDate") || searchParams.get("endDate")) {
      filters.createdAt = {}
      if (searchParams.get("startDate")) {
        filters.createdAt.$gte = new Date(searchParams.get("startDate")!)
      }
      if (searchParams.get("endDate")) {
        filters.createdAt.$lte = new Date(searchParams.get("endDate")!)
      }
    }

    // Amount range filtering
    if (searchParams.get("minAmount")) {
      filters.amount = { ...filters.amount, $gte: Number.parseFloat(searchParams.get("minAmount")!) }
    }
    if (searchParams.get("maxAmount")) {
      filters.amount = { ...filters.amount, $lte: Number.parseFloat(searchParams.get("maxAmount")!) }
    }

    const transactions = await TransactionCollection.findAll(limit, skip, filters)

    // Get total count for pagination
    const { getDatabase } = await import("@/lib/mongodb")
    const db = await getDatabase()
    const totalCount = await db.collection("transactions").countDocuments(filters)

    const totalPages = Math.ceil(totalCount / limit)

    return NextResponse.json({
      transactions,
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
    console.error("Get transactions error:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
})

// POST /api/transactions - Create new transaction
export const POST = withAuth(async (req: AuthenticatedRequest) => {
  try {
    const body = await req.json()

    // Validate required fields
    const { transactionId, amount, currency, type, sourceAccount } = body

    if (!transactionId || !amount || !currency || !type || !sourceAccount) {
      return NextResponse.json(
        { error: "Missing required fields: transactionId, amount, currency, type, sourceAccount" },
        { status: 400 },
      )
    }

    // Validate amount
    if (typeof amount !== "number" || amount <= 0) {
      return NextResponse.json({ error: "Amount must be a positive number" }, { status: 400 })
    }

    // Validate type
    const validTypes = ["payment", "refund", "transfer", "withdrawal"]
    if (!validTypes.includes(type)) {
      return NextResponse.json({ error: "Invalid transaction type" }, { status: 400 })
    }

    // Check if transaction ID already exists
    const existingTransaction = await TransactionCollection.findByTransactionId(transactionId)
    if (existingTransaction) {
      return NextResponse.json({ error: "Transaction ID already exists" }, { status: 409 })
    }

    const transactionData: CreateTransactionData = {
      transactionId,
      amount,
      currency,
      type,
      sourceAccount,
      destinationAccount: body.destinationAccount,
      metadata: body.metadata || {},
      userId: req.user!.userId,
    }

    const transaction = await TransactionCollection.create(transactionData)

    // Log transaction creation
    await SystemLogCollection.create({
      level: "info",
      message: `Transaction created: ${transactionId}`,
      category: "transaction",
      userId: req.user!.userId,
      transactionId: transaction._id,
      metadata: { amount, currency, type },
    })

    return NextResponse.json(transaction, { status: 201 })
  } catch (error) {
    console.error("Create transaction error:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
})
