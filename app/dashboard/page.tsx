import { MetricsOverview } from "@/components/dashboard/metrics-overview"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Activity, Clock, CheckCircle, XCircle } from "lucide-react"

export default function DashboardPage() {
  return (
    <div className="space-y-6">
      {/* Metrics Overview */}
      <div>
        <h2 className="text-lg font-semibold text-foreground mb-4">Overview</h2>
        <MetricsOverview />
      </div>

      {/* Recent Activity & System Status */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Recent Activity */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center space-x-2">
              <Activity className="w-5 h-5" />
              <span>Recent Activity</span>
            </CardTitle>
            <CardDescription>Latest transaction processing activities</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {[
                {
                  id: "TXN-001",
                  action: "Transaction Processed",
                  amount: "$1,250.00",
                  status: "completed",
                  time: "2 minutes ago",
                },
                {
                  id: "TXN-002",
                  action: "Routing Rule Applied",
                  amount: "$850.00",
                  status: "processing",
                  time: "5 minutes ago",
                },
                {
                  id: "TXN-003",
                  action: "Transaction Failed",
                  amount: "$2,100.00",
                  status: "failed",
                  time: "8 minutes ago",
                },
                {
                  id: "TXN-004",
                  action: "Transaction Processed",
                  amount: "$675.00",
                  status: "completed",
                  time: "12 minutes ago",
                },
              ].map((activity) => (
                <div
                  key={activity.id}
                  className="flex items-center justify-between py-2 border-b border-border last:border-0"
                >
                  <div className="flex items-center space-x-3">
                    {activity.status === "completed" && <CheckCircle className="w-4 h-4 text-green-600" />}
                    {activity.status === "processing" && <Clock className="w-4 h-4 text-yellow-600" />}
                    {activity.status === "failed" && <XCircle className="w-4 h-4 text-red-600" />}
                    <div>
                      <p className="text-sm font-medium text-foreground">{activity.action}</p>
                      <p className="text-xs text-muted-foreground">
                        {activity.id} • {activity.time}
                      </p>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="text-sm font-medium text-foreground">{activity.amount}</p>
                    <Badge
                      variant={
                        activity.status === "completed"
                          ? "default"
                          : activity.status === "processing"
                            ? "secondary"
                            : "destructive"
                      }
                      className="text-xs"
                    >
                      {activity.status}
                    </Badge>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* System Status */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center space-x-2">
              <CheckCircle className="w-5 h-5 text-green-600" />
              <span>System Status</span>
            </CardTitle>
            <CardDescription>Current system health and performance</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {[
                { service: "Transaction Processing", status: "operational", uptime: "99.9%" },
                { service: "Routing Engine", status: "operational", uptime: "99.8%" },
                { service: "Database", status: "operational", uptime: "100%" },
                { service: "API Gateway", status: "operational", uptime: "99.7%" },
                { service: "Monitoring", status: "operational", uptime: "99.9%" },
              ].map((service) => (
                <div key={service.service} className="flex items-center justify-between py-2">
                  <div className="flex items-center space-x-3">
                    <div className="w-2 h-2 bg-green-500 rounded-full"></div>
                    <span className="text-sm font-medium text-foreground">{service.service}</span>
                  </div>
                  <div className="flex items-center space-x-2">
                    <span className="text-xs text-muted-foreground">{service.uptime}</span>
                    <Badge variant="outline" className="text-xs text-green-600 border-green-600">
                      {service.status}
                    </Badge>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
