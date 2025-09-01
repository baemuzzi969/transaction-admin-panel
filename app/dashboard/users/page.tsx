"use client"

import { useState } from "react"
import { UserTable } from "@/components/users/user-table"
import { UserFilters } from "@/components/users/user-filters"
import { CreateUserDialog } from "@/components/users/create-user-dialog"

export default function UsersPage() {
  const [filters, setFilters] = useState({})
  const [refreshKey, setRefreshKey] = useState(0)

  const handleFiltersChange = (newFilters: any) => {
    setFilters(newFilters)
  }

  const handleRefresh = () => {
    setRefreshKey((prev) => prev + 1)
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-foreground">User Management</h1>
          <p className="text-muted-foreground">Manage user accounts, roles, and permissions</p>
        </div>
        <CreateUserDialog onUserCreated={handleRefresh} />
      </div>

      <UserFilters onFiltersChange={handleFiltersChange} />

      <UserTable key={refreshKey} filters={filters} onRefresh={handleRefresh} />
    </div>
  )
}
