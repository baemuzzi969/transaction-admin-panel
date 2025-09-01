"use client"

import { useAuth } from "@/hooks/use-auth"
import type { ReactNode } from "react"

interface ProtectedRouteProps {
  children: ReactNode
  requiredRole?: string
  requiredPermission?: string
}

export function ProtectedRoute({ children, requiredRole, requiredPermission }: ProtectedRouteProps) {
  const { user, isLoading, isAuthenticated } = useAuth()

  return <>{children}</>
}
