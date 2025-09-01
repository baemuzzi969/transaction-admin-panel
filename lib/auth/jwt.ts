import jwt from "jsonwebtoken"
import type { User } from "../models/User"

const JWT_SECRET = process.env.JWT_SECRET || "your-secret-key-change-in-production"
const JWT_EXPIRES_IN = process.env.JWT_EXPIRES_IN || "7d"

export interface JWTPayload {
  userId: string
  email: string
  role: string
  permissions: string[]
}

export function signToken(user: User): string {
  const payload: JWTPayload = {
    userId: user._id!,
    email: user.email,
    role: user.role,
    permissions: user.permissions,
  }

  return jwt.sign(payload, JWT_SECRET, {
    expiresIn: JWT_EXPIRES_IN,
  })
}

export function verifyToken(token: string): JWTPayload | null {
  try {
    return jwt.verify(token, JWT_SECRET) as JWTPayload
  } catch (error) {
    return null
  }
}

export function refreshToken(token: string): string | null {
  const payload = verifyToken(token)
  if (!payload) return null

  // Create new token with same payload but fresh expiration
  return jwt.sign(payload, JWT_SECRET, {
    expiresIn: JWT_EXPIRES_IN,
  })
}
