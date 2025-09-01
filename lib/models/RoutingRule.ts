export interface RoutingRule {
  _id?: string
  name: string
  description: string
  isActive: boolean
  priority: number
  conditions: RoutingCondition[]
  actions: RoutingAction[]
  createdBy: string
  createdAt: Date
  updatedAt: Date
  lastUsed?: Date
  usageCount: number
}

export interface RoutingCondition {
  field: string // e.g., 'amount', 'currency', 'type', 'sourceAccount'
  operator: "equals" | "greater_than" | "less_than" | "contains" | "in" | "not_in"
  value: any
  logicalOperator?: "AND" | "OR"
}

export interface RoutingAction {
  type: "route_to_processor" | "apply_fee" | "delay_processing" | "require_approval"
  parameters: Record<string, any>
}

export interface CreateRoutingRuleData {
  name: string
  description: string
  priority: number
  conditions: RoutingCondition[]
  actions: RoutingAction[]
  createdBy: string
}

export interface UpdateRoutingRuleData {
  name?: string
  description?: string
  isActive?: boolean
  priority?: number
  conditions?: RoutingCondition[]
  actions?: RoutingAction[]
}
