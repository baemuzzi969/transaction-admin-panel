export interface SystemLog {
  _id?: string
  level: "info" | "warning" | "error" | "debug"
  message: string
  category: "transaction" | "routing" | "auth" | "system" | "api"
  userId?: string
  transactionId?: string
  routingRuleId?: string
  metadata: Record<string, any>
  timestamp: Date
  ipAddress?: string
  userAgent?: string
}

export interface CreateSystemLogData {
  level: "info" | "warning" | "error" | "debug"
  message: string
  category: "transaction" | "routing" | "auth" | "system" | "api"
  userId?: string
  transactionId?: string
  routingRuleId?: string
  metadata?: Record<string, any>
  ipAddress?: string
  userAgent?: string
}
