export interface Transaction {
  _id?: string
  transactionId: string
  amount: number
  currency: string
  status: "pending" | "processing" | "completed" | "failed" | "cancelled"
  type: "payment" | "refund" | "transfer" | "withdrawal"
  sourceAccount: string
  destinationAccount?: string
  routingRule?: string
  processingTime?: number
  errorMessage?: string
  metadata: Record<string, any>
  createdAt: Date
  updatedAt: Date
  processedAt?: Date
  userId?: string
}

export interface CreateTransactionData {
  transactionId: string
  amount: number
  currency: string
  type: "payment" | "refund" | "transfer" | "withdrawal"
  sourceAccount: string
  destinationAccount?: string
  metadata?: Record<string, any>
  userId?: string
}

export interface UpdateTransactionData {
  status?: "pending" | "processing" | "completed" | "failed" | "cancelled"
  routingRule?: string
  processingTime?: number
  errorMessage?: string
  processedAt?: Date
  metadata?: Record<string, any>
}
