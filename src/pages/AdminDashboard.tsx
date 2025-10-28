import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import DashboardLayout from "@/components/DashboardLayout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { BarChart, Bar, LineChart, Line, PieChart, Pie, Cell, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from "recharts";
import { Users, FileCheck, Clock, XCircle, TrendingUp, Activity } from "lucide-react";
import { Loader2 } from "lucide-react";

interface Stats {
  totalUsers: number;
  totalEntries: number;
  approvedEntries: number;
  rejectedEntries: number;
  pendingEntries: number;
}

const AdminDashboard = () => {
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState<Stats>({
    totalUsers: 0,
    totalEntries: 0,
    approvedEntries: 0,
    rejectedEntries: 0,
    pendingEntries: 0,
  });
  const [activityData, setActivityData] = useState<any[]>([]);
  const [networkData, setNetworkData] = useState<any[]>([]);

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const fetchDashboardData = async () => {
    setLoading(true);
    try {
      // Fetch user count
      const { count: userCount } = await supabase
        .from("profiles")
        .select("*", { count: "exact", head: true });

      // Fetch entry stats
      const { data: entriesData } = await supabase
        .from("frame_entries")
        .select("status, network, date, frame_count");

      const totalEntries = entriesData?.length || 0;
      const approvedEntries = entriesData?.filter((e) => e.status === "approved").length || 0;
      const rejectedEntries = entriesData?.filter((e) => e.status === "rejected").length || 0;
      const pendingEntries = entriesData?.filter((e) => e.status === "pending").length || 0;

      setStats({
        totalUsers: userCount || 0,
        totalEntries,
        approvedEntries,
        rejectedEntries,
        pendingEntries,
      });

      // Process activity data (last 7 days)
      const last7Days = Array.from({ length: 7 }, (_, i) => {
        const date = new Date();
        date.setDate(date.getDate() - (6 - i));
        return date.toISOString().split("T")[0];
      });

      const activityByDay = last7Days.map((date) => {
        const dayEntries = entriesData?.filter((e) => e.date === date) || [];
        return {
          date: new Date(date).toLocaleDateString("en-US", { weekday: "short" }),
          entries: dayEntries.length,
          frames: dayEntries.reduce((sum, e) => sum + e.frame_count, 0),
        };
      });
      setActivityData(activityByDay);

      // Process network distribution
      const networkGroups = entriesData?.reduce((acc: any, entry) => {
        acc[entry.network] = (acc[entry.network] || 0) + 1;
        return acc;
      }, {}) || {};

      const networkStats = Object.entries(networkGroups).map(([name, value]) => ({
        name,
        value,
      }));
      setNetworkData(networkStats);

    } catch (error: any) {
      console.error("Failed to fetch dashboard data:", error);
    } finally {
      setLoading(false);
    }
  };

  const COLORS = ["hsl(var(--primary))", "hsl(var(--accent))", "hsl(var(--destructive))", "hsl(var(--secondary))"];

  const statusData = [
    { name: "Approved", value: stats.approvedEntries, color: "hsl(var(--accent))" },
    { name: "Pending", value: stats.pendingEntries, color: "hsl(var(--secondary))" },
    { name: "Rejected", value: stats.rejectedEntries, color: "hsl(var(--destructive))" },
  ];

  const statCards = [
    { title: "Total Users", value: stats.totalUsers, icon: Users, color: "text-primary" },
    { title: "Total Entries", value: stats.totalEntries, icon: Activity, color: "text-primary" },
    { title: "Approved", value: stats.approvedEntries, icon: FileCheck, color: "text-accent" },
    { title: "Pending", value: stats.pendingEntries, icon: Clock, color: "text-secondary-foreground" },
    { title: "Rejected", value: stats.rejectedEntries, icon: XCircle, color: "text-destructive" },
  ];

  if (loading) {
    return (
      <DashboardLayout isAdmin>
        <div className="flex items-center justify-center min-h-[60vh]">
          <Loader2 className="h-12 w-12 animate-spin text-primary" />
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout isAdmin>
      <div className="max-w-7xl mx-auto space-y-6">
        {/* Header */}
        <div className="flex items-center gap-3">
          <div className="h-12 w-12 rounded-lg bg-primary/10 flex items-center justify-center">
            <TrendingUp className="h-6 w-6 text-primary" />
          </div>
          <div>
            <h1 className="text-3xl font-bold text-foreground">Analytics Dashboard</h1>
            <p className="text-muted-foreground">Real-time insights and performance metrics</p>
          </div>
        </div>

        {/* Stats Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
          {statCards.map((stat, index) => {
            const Icon = stat.icon;
            return (
              <Card key={index} className="relative overflow-hidden">
                <CardHeader className="pb-2">
                  <div className="flex items-center justify-between">
                    <CardTitle className="text-sm font-medium text-muted-foreground">
                      {stat.title}
                    </CardTitle>
                    <Icon className={`h-4 w-4 ${stat.color}`} />
                  </div>
                </CardHeader>
                <CardContent>
                  <div className={`text-3xl font-bold ${stat.color}`}>
                    {stat.value}
                  </div>
                </CardContent>
                <div className={`absolute bottom-0 left-0 right-0 h-1 ${stat.color} opacity-20`} />
              </Card>
            );
          })}
        </div>

        {/* Charts Row 1 */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Activity Chart */}
          <Card>
            <CardHeader>
              <CardTitle>7-Day Activity Trend</CardTitle>
            </CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={300}>
                <LineChart data={activityData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                  <XAxis dataKey="date" stroke="hsl(var(--muted-foreground))" />
                  <YAxis stroke="hsl(var(--muted-foreground))" />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: "hsl(var(--card))",
                      border: "1px solid hsl(var(--border))",
                      borderRadius: "var(--radius)",
                    }}
                  />
                  <Legend />
                  <Line
                    type="monotone"
                    dataKey="entries"
                    stroke="hsl(var(--primary))"
                    strokeWidth={2}
                    name="Entries"
                  />
                  <Line
                    type="monotone"
                    dataKey="frames"
                    stroke="hsl(var(--accent))"
                    strokeWidth={2}
                    name="Total Frames"
                  />
                </LineChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>

          {/* Status Distribution */}
          <Card>
            <CardHeader>
              <CardTitle>Entry Status Distribution</CardTitle>
            </CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={300}>
                <PieChart>
                  <Pie
                    data={statusData}
                    cx="50%"
                    cy="50%"
                    labelLine={false}
                    label={({ name, percent }) => `${name}: ${(percent * 100).toFixed(0)}%`}
                    outerRadius={100}
                    fill="#8884d8"
                    dataKey="value"
                  >
                    {statusData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip
                    contentStyle={{
                      backgroundColor: "hsl(var(--card))",
                      border: "1px solid hsl(var(--border))",
                      borderRadius: "var(--radius)",
                    }}
                  />
                </PieChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>
        </div>

        {/* Network Distribution */}
        <Card>
          <CardHeader>
            <CardTitle>Network Distribution</CardTitle>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={networkData}>
                <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                <XAxis dataKey="name" stroke="hsl(var(--muted-foreground))" />
                <YAxis stroke="hsl(var(--muted-foreground))" />
                <Tooltip
                  contentStyle={{
                    backgroundColor: "hsl(var(--card))",
                    border: "1px solid hsl(var(--border))",
                    borderRadius: "var(--radius)",
                  }}
                />
                <Bar dataKey="value" name="Entries">
                  {networkData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>
    </DashboardLayout>
  );
};

export default AdminDashboard;