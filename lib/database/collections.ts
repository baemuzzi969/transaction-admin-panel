import { getDatabase } from "../mongodb"
import type { User, CreateUserData, UpdateUserData } from "../models/User"
import type { Transaction, CreateTransactionData, UpdateTransactionData } from "../models/Transaction"
import type { RoutingRule, CreateRoutingRuleData, UpdateRoutingRuleData } from "../models/RoutingRule"
import type { SystemLog, CreateSystemLogData } from "../models/SystemLog"
import { ObjectId } from "mongodb"

// User Collection Operations
export class UserCollection {
  static async create(userData: CreateUserData): Promise<User> {
    const db = await getDatabase()
    const now = new Date()

    const user: Omit<User, "_id"> = {
      ...userData,
      isActive: true,
      createdAt: now,
      updatedAt: now,
      permissions: userData.permissions || [],
    }

    const result = await db.collection<User>("users").insertOne(user as User)
    return { ...user, _id: result.insertedId.toString() }
  }

  static async findById(id: string): Promise<User | null> {
    const db = await getDatabase()
    return await db.collection<User>("users").findOne({ _id: new ObjectId(id) })
  }

  static async findByEmail(email: string): Promise<User | null> {
    const db = await getDatabase()
    return await db.collection<User>("users").findOne({ email })
  }

  static async update(id: string, updateData: UpdateUserData): Promise<User | null> {
    const db = await getDatabase()
    const result = await db
      .collection<User>("users")
      .findOneAndUpdate(
        { _id: new ObjectId(id) },
        { $set: { ...updateData, updatedAt: new Date() } },
        { returnDocument: "after" },
      )
    return result
  }

  static async findAll(limit = 50, skip = 0): Promise<User[]> {
    const db = await getDatabase()
    return await db.collection<User>("users").find({}).sort({ createdAt: -1 }).limit(limit).skip(skip).toArray()
  }
}

// Transaction Collection Operations
export class TransactionCollection {
  static async create(transactionData: CreateTransactionData): Promise<Transaction> {
    const db = await getDatabase()
    const now = new Date()

    const transaction: Omit<Transaction, "_id"> = {
      ...transactionData,
      status: "pending",
      createdAt: now,
      updatedAt: now,
      metadata: transactionData.metadata || {},
    }

    const result = await db.collection<Transaction>("transactions").insertOne(transaction as Transaction)
    return { ...transaction, _id: result.insertedId.toString() }
  }

  static async findById(id: string): Promise<Transaction | null> {
    const db = await getDatabase()
    return await db.collection<Transaction>("transactions").findOne({ _id: new ObjectId(id) })
  }

  static async findByTransactionId(transactionId: string): Promise<Transaction | null> {
    const db = await getDatabase()
    return await db.collection<Transaction>("transactions").findOne({ transactionId })
  }

  static async update(id: string, updateData: UpdateTransactionData): Promise<Transaction | null> {
    const db = await getDatabase()
    const result = await db
      .collection<Transaction>("transactions")
      .findOneAndUpdate(
        { _id: new ObjectId(id) },
        { $set: { ...updateData, updatedAt: new Date() } },
        { returnDocument: "after" },
      )
    return result
  }

  static async findAll(limit = 50, skip = 0, filters?: any): Promise<Transaction[]> {
    const db = await getDatabase()
    const query = filters || {}
    return await db
      .collection<Transaction>("transactions")
      .find(query)
      .sort({ createdAt: -1 })
      .limit(limit)
      .skip(skip)
      .toArray()
  }

  static async getStats(): Promise<any> {
    const db = await getDatabase()
    return await db
      .collection<Transaction>("transactions")
      .aggregate([
        {
          $group: {
            _id: "$status",
            count: { $sum: 1 },
            totalAmount: { $sum: "$amount" },
          },
        },
      ])
      .toArray()
  }
}

// Routing Rule Collection Operations
export class RoutingRuleCollection {
  static async create(ruleData: CreateRoutingRuleData): Promise<RoutingRule> {
    const db = await getDatabase()
    const now = new Date()

    const rule: Omit<RoutingRule, "_id"> = {
      ...ruleData,
      isActive: true,
      createdAt: now,
      updatedAt: now,
      usageCount: 0,
    }

    const result = await db.collection<RoutingRule>("routing_rules").insertOne(rule as RoutingRule)
    return { ...rule, _id: result.insertedId.toString() }
  }

  static async findById(id: string): Promise<RoutingRule | null> {
    const db = await getDatabase()
    return await db.collection<RoutingRule>("routing_rules").findOne({ _id: new ObjectId(id) })
  }

  static async update(id: string, updateData: UpdateRoutingRuleData): Promise<RoutingRule | null> {
    const db = await getDatabase()
    const result = await db
      .collection<RoutingRule>("routing_rules")
      .findOneAndUpdate(
        { _id: new ObjectId(id) },
        { $set: { ...updateData, updatedAt: new Date() } },
        { returnDocument: "after" },
      )
    return result
  }

  static async findActive(): Promise<RoutingRule[]> {
    const db = await getDatabase()
    return await db.collection<RoutingRule>("routing_rules").find({ isActive: true }).sort({ priority: 1 }).toArray()
  }

  static async findAll(limit = 50, skip = 0): Promise<RoutingRule[]> {
    const db = await getDatabase()
    return await db
      .collection<RoutingRule>("routing_rules")
      .find({})
      .sort({ priority: 1 })
      .limit(limit)
      .skip(skip)
      .toArray()
  }
}

// System Log Collection Operations
export class SystemLogCollection {
  static async create(logData: CreateSystemLogData): Promise<SystemLog> {
    const db = await getDatabase()

    const log: Omit<SystemLog, "_id"> = {
      ...logData,
      timestamp: new Date(),
      metadata: logData.metadata || {},
    }

    const result = await db.collection<SystemLog>("system_logs").insertOne(log as SystemLog)
    return { ...log, _id: result.insertedId.toString() }
  }

  static async findAll(limit = 100, skip = 0, filters?: any): Promise<SystemLog[]> {
    const db = await getDatabase()
    const query = filters || {}
    return await db
      .collection<SystemLog>("system_logs")
      .find(query)
      .sort({ timestamp: -1 })
      .limit(limit)
      .skip(skip)
      .toArray()
  }

  static async findByCategory(category: string, limit = 50): Promise<SystemLog[]> {
    const db = await getDatabase()
    return await db
      .collection<SystemLog>("system_logs")
      .find({ category })
      .sort({ timestamp: -1 })
      .limit(limit)
      .toArray()
  }
}
