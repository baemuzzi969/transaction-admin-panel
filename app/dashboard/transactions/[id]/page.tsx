"use client"

import { useState, useEffect } from "react"
import { useRouter } from "next/navigation"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Separator } from "@/components/ui/separator"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { ArrowLeft, Play, X, RefreshCw } from "lucide-react"
import type { Transaction } from "@/lib/models/Transaction"

interface TransactionDetailsPageProps {
  params: { id: string }
}

export default function TransactionDetailsPage({ params }: TransactionDetailsPageProps) {
  const [transaction, setTransaction] = useState<Transaction | null>(null)
  const [loading, setLoading] = useState(true)
  const [processing, setProcessing] = useState(false)
  const [error, setError] = useState("")
  const router = useRouter()

  const fetchTransaction = async () => {
    try {
      setLoading(true)
      const token = localStorage.getItem("auth-token")
      const response = await fetch(`/api/transactions/${params.id}`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      })

      if (response.ok) {
        const data = await response.json()
        setTransaction(data)
      } else {
        setError("Transaction not found")
      }
    } catch (error) {
      setError("Failed to load transaction")
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchTransaction()
  }, [params.id])

  const handleProcessTransaction = async () => {
    try {
      setProcessing(true)
      const token = localStorage.getItem("auth-token")
      const response = await fetch(`/api/transactions/${params.id}/process`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
        },
      })

      if (response.ok) {
        fetchTransaction()
      }
    } catch (error) {
      console.error("Failed to process transaction:", error)
    } finally {
      setProcessing(false)
    }
  }

  const handleCancelTransaction = async () => {
    try {
      const token = localStorage.getItem("auth-token")
      const response = await fetch(`/api/transactions/${params.id}`, {
        method: "DELETE",
        headers: {
          Authorization: `Bearer ${token}`,
        },
      })

      if (response.ok) {
        fetchTransaction()
      }
    } catch (error) {
      console.error("Failed to cancel transaction:", error)
    }
  }

  const getStatusBadge = (status: string) => {
    const variants = {
      pending: "secondary",
      processing: "default",
      completed: "default",
      failed: "destructive",
      cancelled: "outline",
    } as const

    return (
      <Badge variant={variants[status as keyof typeof variants]} className="text-sm">
        {status.charAt(0).toUpperCase() + status.slice(1)}
      </Badge>
    )
  }

  const formatCurrency = (amount: number, currency: string) => {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: currency || "USD",
    }).format(amount)
  }

  const formatDate = (date: string) => {
    return new Date(date).toLocaleString()
  }

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="h-8 bg-muted rounded animate-pulse"></div>
        <div className="h-64 bg-muted rounded animate-pulse"></div>
      </div>
    )
  }

  if (error || !transaction) {
    return (
      <div className="space-y-6">
        <Button variant="outline" onClick={() => router.back()}>
          <ArrowLeft className="w-4 h-4 mr-2" />
          Back
        </Button>
        <Alert variant="destructive">
          <AlertDescription>{error || "Transaction not found"}</AlertDescription>
        </Alert>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center space-x-4">
          <Button variant="outline" onClick={() => router.back()}>
            <ArrowLeft className="w-4 h-4 mr-2" />
            Back
          </Button>
          <div>
            <h1 className="text-2xl font-bold text-foreground">Transaction Details</h1>
            <p className="text-muted-foreground">{transaction.transactionId}</p>
          </div>
        </div>
        <div className="flex items-center space-x-2">
          <Button variant="outline" size="sm" onClick={fetchTransaction}>
            <RefreshCw className="w-4 h-4 mr-2" />
            Refresh
          </Button>
          {transaction.status === "pending" && (
            <Button onClick={handleProcessTransaction} disabled={processing}>
              <Play className="w-4 h-4 mr-2" />
              {processing ? "Processing..." : "Process"}
            </Button>
          )}
          {(transaction.status === "pending" || transaction.status === "processing") && (
            <Button variant="destructive" onClick={handleCancelTransaction}>
              <X className="w-4 h-4 mr-2" />
              Cancel
            </Button>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Transaction Information */}
        <Card>
          <CardHeader>
            <CardTitle>Transaction Information</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <p className="text-sm font-medium text-muted-foreground">Status</p>
                <div className="mt-1">{getStatusBadge(transaction.status)}</div>
              </div>
              <div>
                <p className="text-sm font-medium text-muted-foreground">Type</p>
                <p className="mt-1 capitalize">{transaction.type}</p>
              </div>
            </div>

            <Separator />

            <div className="grid grid-cols-2 gap-4">
              <div>
                <p className="text-sm font-medium text-muted-foreground">Amount</p>
                <p className="mt-1 text-lg font-semibold">{formatCurrency(transaction.amount, transaction.currency)}</p>
              </div>
              <div>
                <p className="text-sm font-medium text-muted-foreground">Currency</p>
                <p className="mt-1">{transaction.currency}</p>
              </div>
            </div>

            <Separator />

            <div>
              <p className="text-sm font-medium text-muted-foreground">Source Account</p>
              <p className="mt-1 font-mono text-sm">{transaction.sourceAccount}</p>
            </div>

            {transaction.destinationAccount && (
              <div>
                <p className="text-sm font-medium text-muted-foreground">Destination Account</p>
                <p className="mt-1 font-mono text-sm">{transaction.destinationAccount}</p>
              </div>
            )}

            {transaction.routingRule && (
              <div>
                <p className="text-sm font-medium text-muted-foreground">Routing Rule</p>
                <p className="mt-1 font-mono text-sm">{transaction.routingRule}</p>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Processing Information */}
        <Card>
          <CardHeader>
            <CardTitle>Processing Information</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <p className="text-sm font-medium text-muted-foreground">Created</p>
                <p className="mt-1 text-sm">{formatDate(transaction.createdAt.toString())}</p>
              </div>
              <div>
                <p className="text-sm font-medium text-muted-foreground">Updated</p>
                <p className="mt-1 text-sm">{formatDate(transaction.updatedAt.toString())}</p>
              </div>
            </div>

            {transaction.processedAt && (
              <div>
                <p className="text-sm font-medium text-muted-foreground">Processed</p>
                <p className="mt-1 text-sm">{formatDate(transaction.processedAt.toString())}</p>
              </div>
            )}

            {transaction.processingTime && (
              <div>
                <p className="text-sm font-medium text-muted-foreground">Processing Time</p>
                <p className="mt-1 text-sm">{transaction.processingTime}ms</p>
              </div>
            )}

            {transaction.errorMessage && (
              <div>
                <p className="text-sm font-medium text-muted-foreground">Error Message</p>
                <Alert variant="destructive" className="mt-1">
                  <AlertDescription>{transaction.errorMessage}</AlertDescription>
                </Alert>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Metadata */}
      {transaction.metadata && Object.keys(transaction.metadata).length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Metadata</CardTitle>
          </CardHeader>
          <CardContent>
            <pre className="text-sm bg-muted p-4 rounded-lg overflow-x-auto">
              {JSON.stringify(transaction.metadata, null, 2)}
            </pre>
          </CardContent>
        </Card>
      )}
    </div>
  )
}
