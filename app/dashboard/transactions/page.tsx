"use client"

import { useState } from "react"
import { TransactionTable } from "@/components/transactions/transaction-table"
import { TransactionFilters } from "@/components/transactions/transaction-filters"
import { CreateTransactionDialog } from "@/components/transactions/create-transaction-dialog"

export default function TransactionsPage() {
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
          <h1 className="text-2xl font-bold text-foreground">Transactions</h1>
          <p className="text-muted-foreground">Manage and monitor all transaction processing</p>
        </div>
        <CreateTransactionDialog onTransactionCreated={handleRefresh} />
      </div>

      <TransactionFilters onFiltersChange={handleFiltersChange} />

      <TransactionTable key={refreshKey} filters={filters} onRefresh={handleRefresh} />
    </div>
  )
}
