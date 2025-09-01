import { NextResponse } from "next/server"
import { withAuth, type AuthenticatedRequest } from "@/lib/auth/middleware"
import { TransactionCollection, SystemLogCollection } from "@/lib/database/collections"
import type { UpdateTransactionData } from "@/lib/models/Transaction"

interface RouteParams {
  params: { id: string }
}

// GET /api/transactions/[id] - Get specific transaction
export const GET = withAuth(async (req: AuthenticatedRequest, { params }: RouteParams) => {
  try {
    const transaction = await TransactionCollection.findById(params.id)

    if (!transaction) {
      return NextResponse.json({ error: "Transaction not found" }, { status: 404 })
    }

    return NextResponse.json(transaction)
  } catch (error) {
    console.error("Get transaction error:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
})

// PUT /api/transactions/[id] - Update transaction
export const PUT = withAuth(async (req: AuthenticatedRequest, { params }: RouteParams) => {
  try {
    const body = await req.json()

    // Validate status if provided
    if (body.status) {
      const validStatuses = ["pending", "processing", "completed", "failed", "cancelled"]
      if (!validStatuses.includes(body.status)) {
        return NextResponse.json({ error: "Invalid status" }, { status: 400 })
      }
    }

    const updateData: UpdateTransactionData = {}

    if (body.status) updateData.status = body.status
    if (body.routingRule) updateData.routingRule = body.routingRule
    if (body.processingTime) updateData.processingTime = body.processingTime
    if (body.errorMessage) updateData.errorMessage = body.errorMessage
    if (body.metadata) updateData.metadata = body.metadata

    // Set processedAt if status is completed or failed
    if (body.status === "completed" || body.status === "failed") {
      updateData.processedAt = new Date()
    }

    const transaction = await TransactionCollection.update(params.id, updateData)

    if (!transaction) {
      return NextResponse.json({ error: "Transaction not found" }, { status: 404 })
    }

    // Log transaction update
    await SystemLogCollection.create({
      level: "info",
      message: `Transaction updated: ${transaction.transactionId}`,
      category: "transaction",
      userId: req.user!.userId,
      transactionId: transaction._id,
      metadata: { updates: updateData },
    })

    return NextResponse.json(transaction)
  } catch (error) {
    console.error("Update transaction error:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
})

// DELETE /api/transactions/[id] - Delete transaction (soft delete by setting status to cancelled)
export const DELETE = withAuth(async (req: AuthenticatedRequest, { params }: RouteParams) => {
  try {
    // Check if user has permission to delete
    if (!req.user!.permissions.includes("transactions.delete")) {
      return NextResponse.json({ error: "Insufficient permissions" }, { status: 403 })
    }

    const transaction = await TransactionCollection.update(params.id, {
      status: "cancelled",
      errorMessage: `Cancelled by ${req.user!.email}`,
    })

    if (!transaction) {
      return NextResponse.json({ error: "Transaction not found" }, { status: 404 })
    }

    // Log transaction deletion
    await SystemLogCollection.create({
      level: "warning",
      message: `Transaction cancelled: ${transaction.transactionId}`,
      category: "transaction",
      userId: req.user!.userId,
      transactionId: transaction._id,
      metadata: { reason: "Manual cancellation" },
    })

    return NextResponse.json({ message: "Transaction cancelled successfully" })
  } catch (error) {
    console.error("Delete transaction error:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
})
