-- MongoDB Index Creation Script for Transaction Routing System
-- Run this script to create optimal indexes for performance

-- Users Collection Indexes
db.users.createIndex({ "email": 1 }, { unique: true })
db.users.createIndex({ "role": 1 })
db.users.createIndex({ "isActive": 1 })
db.users.createIndex({ "createdAt": -1 })

-- Transactions Collection Indexes
db.transactions.createIndex({ "transactionId": 1 }, { unique: true })
db.transactions.createIndex({ "status": 1 })
db.transactions.createIndex({ "type": 1 })
db.transactions.createIndex({ "createdAt": -1 })
db.transactions.createIndex({ "amount": 1 })
db.transactions.createIndex({ "currency": 1 })
db.transactions.createIndex({ "sourceAccount": 1 })
db.transactions.createIndex({ "userId": 1 })
db.transactions.createIndex({ "status": 1, "createdAt": -1 })

-- Routing Rules Collection Indexes
db.routing_rules.createIndex({ "isActive": 1, "priority": 1 })
db.routing_rules.createIndex({ "createdBy": 1 })
db.routing_rules.createIndex({ "name": 1 })
db.routing_rules.createIndex({ "usageCount": -1 })

-- System Logs Collection Indexes
db.system_logs.createIndex({ "timestamp": -1 })
db.system_logs.createIndex({ "level": 1 })
db.system_logs.createIndex({ "category": 1 })
db.system_logs.createIndex({ "userId": 1 })
db.system_logs.createIndex({ "transactionId": 1 })
db.system_logs.createIndex({ "category": 1, "timestamp": -1 })

-- Compound indexes for common queries
db.transactions.createIndex({ "status": 1, "type": 1, "createdAt": -1 })
db.system_logs.createIndex({ "level": 1, "category": 1, "timestamp": -1 })
