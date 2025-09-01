"use client"

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { TrendingUp, TrendingDown, DollarSign, Activity, Clock, Target } from "lucide-react"

interface AnalyticsSummaryProps {
  data: {
    volumeTrends: any[]
    successRateTrends: any[]
    typeDistribution: any[]
    routingPerformance: any[]
  }
}

export function AnalyticsSummary({ data }: AnalyticsSummaryProps) {
  // Calculate summary metrics
  const totalVolume = data.volumeTrends.reduce((sum, item) => sum + item.volume, 0)
  const totalTransactions = data.volumeTrends.reduce((sum, item) => sum + item.count, 0)
  const avgTransactionAmount = totalTransactions > 0 ? totalVolume / totalTransactions : 0

  const avgSuccessRate =
    data.successRateTrends.length > 0
      ? data.successRateTrends.reduce((sum, item) => sum + item.successRate, 0) / data.successRateTrends.length
      : 0

  const avgProcessingTime =
    data.routingPerformance.length > 0
      ? data.routingPerformance.reduce((sum, item) => sum + (item.avgProcessingTime || 0), 0) /
        data.routingPerformance.length
      : 0

  const topPerformingRule =
    data.routingPerformance.length > 0
      ? data.routingPerformance.reduce((prev, current) => (current.successRate > prev.successRate ? current : prev))
      : null

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: "USD",
    }).format(amount)
  }

  const formatNumber = (num: number) => {
    return new Intl.NumberFormat("en-US").format(num)
  }

  const getTrendIcon = (value: number, threshold = 0) => {
    if (value > threshold) {
      return <TrendingUp className="h-4 w-4 text-green-600" />
    }
    return <TrendingDown className="h-4 w-4 text-red-600" />
  }

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
      {/* Total Volume */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle className="text-sm font-medium">Total Volume</CardTitle>
          <DollarSign className="h-4 w-4 text-muted-foreground" />
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-bold">{formatCurrency(totalVolume)}</div>
          <div className="flex items-center space-x-2 mt-2">
            {getTrendIcon(totalVolume, 1000000)}
            <p className="text-xs text-muted-foreground">{totalTransactions} transactions</p>
          </div>
        </CardContent>
      </Card>

      {/* Average Transaction Amount */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle className="text-sm font-medium">Avg Transaction</CardTitle>
          <Activity className="h-4 w-4 text-muted-foreground" />
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-bold">{formatCurrency(avgTransactionAmount)}</div>
          <p className="text-xs text-muted-foreground mt-2">Per transaction</p>
        </CardContent>
      </Card>

      {/* Success Rate */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle className="text-sm font-medium">Success Rate</CardTitle>
          <Target className="h-4 w-4 text-muted-foreground" />
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-bold">{avgSuccessRate.toFixed(1)}%</div>
          <div className="flex items-center space-x-2 mt-2">
            {getTrendIcon(avgSuccessRate, 95)}
            <Badge variant={avgSuccessRate >= 95 ? "default" : "secondary"} className="text-xs">
              {avgSuccessRate >= 95 ? "Excellent" : "Needs Attention"}
            </Badge>
          </div>
        </CardContent>
      </Card>

      {/* Average Processing Time */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle className="text-sm font-medium">Avg Processing Time</CardTitle>
          <Clock className="h-4 w-4 text-muted-foreground" />
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-bold">{Math.round(avgProcessingTime)}ms</div>
          <div className="flex items-center space-x-2 mt-2">
            {getTrendIcon(-avgProcessingTime, -1000)} {/* Negative because lower is better */}
            <p className="text-xs text-muted-foreground">Average response time</p>
          </div>
        </CardContent>
      </Card>

      {/* Top Performing Rule */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle className="text-sm font-medium">Top Routing Rule</CardTitle>
          <TrendingUp className="h-4 w-4 text-muted-foreground" />
        </CardHeader>
        <CardContent>
          <div className="text-lg font-bold text-balance">{topPerformingRule?.name || "No rules active"}</div>
          {topPerformingRule && (
            <div className="flex items-center space-x-2 mt-2">
              <Badge variant="default" className="text-xs">
                {topPerformingRule.successRate.toFixed(1)}% success
              </Badge>
              <p className="text-xs text-muted-foreground">{formatNumber(topPerformingRule.count)} uses</p>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Most Popular Transaction Type */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle className="text-sm font-medium">Popular Type</CardTitle>
          <Activity className="h-4 w-4 text-muted-foreground" />
        </CardHeader>
        <CardContent>
          <div className="text-lg font-bold capitalize">
            {data.typeDistribution.length > 0
              ? data.typeDistribution.reduce((prev, current) => (current.count > prev.count ? current : prev))._id
              : "No data"}
          </div>
          {data.typeDistribution.length > 0 && (
            <div className="flex items-center space-x-2 mt-2">
              <Badge variant="outline" className="text-xs">
                {formatNumber(
                  data.typeDistribution.reduce((prev, current) => (current.count > prev.count ? current : prev)).count,
                )}{" "}
                transactions
              </Badge>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
