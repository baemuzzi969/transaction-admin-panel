export interface User {
  _id?: string
  email: string
  password: string
  name: string
  role: "admin" | "operator" | "viewer"
  isActive: boolean
  lastLogin?: Date
  createdAt: Date
  updatedAt: Date
  permissions: string[]
}

export interface CreateUserData {
  email: string
  password: string
  name: string
  role: "admin" | "operator" | "viewer"
  permissions?: string[]
}

export interface UpdateUserData {
  email?: string
  name?: string
  role?: "admin" | "operator" | "viewer"
  isActive?: boolean
  permissions?: string[]
}
