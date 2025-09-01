import { NextResponse } from "next/server"
import { withAuth, type AuthenticatedRequest } from "@/lib/auth/middleware"
import { TransactionCollection, RoutingRuleCollection, SystemLogCollection } from "@/lib/database/collections"

interface RouteParams {
  params: { id: string }
}

// POST /api/transactions/[id]/process - Process a transaction
export const POST = withAuth(async (req: AuthenticatedRequest, { params }: RouteParams) => {
  try {
    const transaction = await TransactionCollection.findById(params.id)

    if (!transaction) {
      return NextResponse.json({ error: "Transaction not found" }, { status: 404 })
    }

    if (transaction.status !== "pending") {
      return NextResponse.json({ error: "Transaction is not in pending status" }, { status: 400 })
    }

    // Get active routing rules
    const routingRules = await RoutingRuleCollection.findActive()

    // Find matching routing rule
    let matchedRule = null
    for (const rule of routingRules) {
      if (evaluateRoutingConditions(transaction, rule.conditions)) {
        matchedRule = rule
        break
      }
    }

    // Update transaction status to processing
    await TransactionCollection.update(params.id, {
      status: "processing",
      routingRule: matchedRule?._id,
    })

    // Simulate processing (in real implementation, this would integrate with payment processors)
    const processingStartTime = Date.now()

    // Apply routing actions if rule matched
    let processingResult = { success: true, message: "Transaction processed successfully" }

    if (matchedRule) {
      processingResult = await applyRoutingActions(transaction, matchedRule.actions)

      // Update rule usage count
      await RoutingRuleCollection.update(matchedRule._id!, {
        usageCount: matchedRule.usageCount + 1,
        lastUsed: new Date(),
      })
    }

    const processingTime = Date.now() - processingStartTime

    // Update transaction with final status
    const finalStatus = processingResult.success ? "completed" : "failed"
    const updatedTransaction = await TransactionCollection.update(params.id, {
      status: finalStatus,
      processingTime,
      processedAt: new Date(),
      errorMessage: processingResult.success ? undefined : processingResult.message,
    })

    // Log processing result
    await SystemLogCollection.create({
      level: processingResult.success ? "info" : "error",
      message: `Transaction ${finalStatus}: ${transaction.transactionId}`,
      category: "transaction",
      userId: req.user!.userId,
      transactionId: transaction._id,
      routingRuleId: matchedRule?._id,
      metadata: {
        processingTime,
        routingRule: matchedRule?.name,
        result: processingResult,
      },
    })

    return NextResponse.json({
      transaction: updatedTransaction,
      processingResult,
      routingRule: matchedRule?.name,
    })
  } catch (error) {
    console.error("Process transaction error:", error)

    // Update transaction status to failed
    await TransactionCollection.update(params.id, {
      status: "failed",
      errorMessage: "Processing error occurred",
      processedAt: new Date(),
    })

    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
})

// Helper function to evaluate routing conditions
function evaluateRoutingConditions(transaction: any, conditions: any[]): boolean {
  if (!conditions || conditions.length === 0) return true

  let result = true
  let currentLogicalOperator = "AND"

  for (const condition of conditions) {
    const conditionResult = evaluateCondition(transaction, condition)

    if (currentLogicalOperator === "AND") {
      result = result && conditionResult
    } else {
      result = result || conditionResult
    }

    currentLogicalOperator = condition.logicalOperator || "AND"
  }

  return result
}

// Helper function to evaluate a single condition
function evaluateCondition(transaction: any, condition: any): boolean {
  const fieldValue = getFieldValue(transaction, condition.field)
  const conditionValue = condition.value

  switch (condition.operator) {
    case "equals":
      return fieldValue === conditionValue
    case "greater_than":
      return fieldValue > conditionValue
    case "less_than":
      return fieldValue < conditionValue
    case "contains":
      return String(fieldValue).toLowerCase().includes(String(conditionValue).toLowerCase())
    case "in":
      return Array.isArray(conditionValue) && conditionValue.includes(fieldValue)
    case "not_in":
      return Array.isArray(conditionValue) && !conditionValue.includes(fieldValue)
    default:
      return false
  }
}

// Helper function to get field value from transaction
function getFieldValue(transaction: any, field: string): any {
  const fields = field.split(".")
  let value = transaction

  for (const f of fields) {
    value = value?.[f]
  }

  return value
}

// Helper function to apply routing actions
async function applyRoutingActions(transaction: any, actions: any[]): Promise<{ success: boolean; message: string }> {
  try {
    for (const action of actions) {
      switch (action.type) {
        case "route_to_processor":
          // Simulate routing to specific processor
          console.log(`Routing transaction ${transaction.transactionId} to processor: ${action.parameters.processor}`)
          break
        case "apply_fee":
          // Simulate fee application
          console.log(`Applying fee of ${action.parameters.amount} to transaction ${transaction.transactionId}`)
          break
        case "delay_processing":
          // Simulate processing delay
          await new Promise((resolve) => setTimeout(resolve, action.parameters.delayMs || 1000))
          break
        case "require_approval":
          // In real implementation, this would create an approval request
          console.log(`Transaction ${transaction.transactionId} requires approval`)
          return { success: false, message: "Transaction requires manual approval" }
        default:
          console.log(`Unknown action type: ${action.type}`)
      }
    }

    return { success: true, message: "All routing actions applied successfully" }
  } catch (error) {
    return { success: false, message: `Error applying routing actions: ${error}` }
  }
}
