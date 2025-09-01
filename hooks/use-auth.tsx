"use client"

import { createContext, useContext, useEffect, useState, type ReactNode } from "react"
import type { User } from "@/lib/models/User"

interface AuthContextType {
  user: User | null
  token: string | null
  logout: () => Promise<void>
  isLoading: boolean
  isAuthenticated: boolean
}

const AuthContext = createContext<AuthContextType | undefined>(undefined)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>({
    _id: "mock-admin-id",
    name: "Admin User",
    email: "admin@example.com",
    role: "admin",
    permissions: [
      "transactions.read",
      "transactions.write",
      "users.read",
      "users.write",
      "routing.read",
      "routing.write",
      "logs.read",
      "analytics.read",
    ],
    isActive: true,
    createdAt: new Date(),
    updatedAt: new Date(),
  } as User)
  const [token, setToken] = useState<string | null>("mock-token")
  const [isLoading, setIsLoading] = useState(false) // Set to false to skip loading

  const isAuthenticated = true // Always return true

  useEffect(() => {
    // No authentication check needed
  }, [])

  const logout = async () => {
    console.log("Logout clicked - authentication is bypassed in demo mode")
  }

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        logout,
        isLoading,
        isAuthenticated,
      }}
    >
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const context = useContext(AuthContext)
  if (context === undefined) {
    throw new Error("useAuth must be used within an AuthProvider")
  }
  return context
}
