-- Create default admin user for the transaction routing system
-- Password: Admin123!@# (change this immediately after first login)

db.users.insertOne({
  email: "admin@transactionrouting.com",
  password: "$2a$12$LQv3c1yqBwEHxPuNYkGGa.dh4/Dh2koGX6oq7zIm.JOuioc9A6Xem", // Admin123!@#
  name: "System Administrator",
  role: "admin",
  isActive: true,
  createdAt: new Date(),
  updatedAt: new Date(),
  permissions: [
    "users.read",
    "users.write",
    "users.delete",
    "transactions.read",
    "transactions.write",
    "transactions.delete",
    "routing.read",
    "routing.write",
    "routing.delete",
    "logs.read",
    "system.admin"
  ]
})

-- Create operator user for day-to-day operations
db.users.insertOne({
  email: "operator@transactionrouting.com",
  password: "$2a$12$LQv3c1yqBwEHxPuNYkGGa.dh4/Dh2koGX6oq7zIm.JOuioc9A6Xem", // Admin123!@#
  name: "System Operator",
  role: "operator",
  isActive: true,
  createdAt: new Date(),
  updatedAt: new Date(),
  permissions: [
    "transactions.read",
    "transactions.write",
    "routing.read",
    "routing.write",
    "logs.read"
  ]
})

-- Create viewer user for read-only access
db.users.insertOne({
  email: "viewer@transactionrouting.com",
  password: "$2a$12$LQv3c1yqBwEHxPuNYkGGa.dh4/Dh2koGX6oq7zIm.JOuioc9A6Xem", // Admin123!@#
  name: "System Viewer",
  role: "viewer",
  isActive: true,
  createdAt: new Date(),
  updatedAt: new Date(),
  permissions: [
    "transactions.read",
    "routing.read",
    "logs.read"
  ]
})
