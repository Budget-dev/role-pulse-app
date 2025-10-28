import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import DashboardLayout from "@/components/DashboardLayout";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { toast } from "sonner";
import { BarChart, Bar, LineChart, Line, PieChart, Pie, Cell, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from "recharts";
import { Users, TrendingUp, CheckCircle, XCircle } from "lucide-react";

interface FrameEntry {
  id: string;
  network: string;
  frame_count: number;
  date: string;
  reason: string | null;
  created_at: string;
  profiles: {
    username: string;
  };
}

const AdminDashboard = () => {
  const [entries, setEntries] = useState<FrameEntry[]>([]);
  const [stats, setStats] = useState({
    totalUsers: 0,
    totalEntries: 0,
    approvedEntries: 0,
    rejectedEntries: 0,
    pendingEntries: 0
  });

  useEffect(() => {
    fetchAllEntries();
    fetchStats();
  }, []);

  const fetchAllEntries = async () => {
    const { data, error } = await supabase
      .from("frame_entries")
      .select("*, user_id")
      .order("date", { ascending: false });

    if (error) {
      toast.error("Failed to fetch entries");
      return;
    }

    // Fetch usernames separately
    const entriesWithUsernames = await Promise.all(
      (data || []).map(async (entry) => {
        const { data: profile } = await supabase
          .from("profiles")
          .select("username")
          .eq("id", entry.user_id)
          .single();
        
        return {
          ...entry,
          profiles: { username: profile?.username || "Unknown" }
        };
      })
    );

    setEntries(entriesWithUsernames as any);
  };

  const fetchStats = async () => {
    try {
      // Get total users
      const { count: userCount } = await supabase
        .from("profiles")
        .select("*", { count: "exact", head: true });

      // Get all entries with status
      const { data: allEntries } = await supabase
        .from("frame_entries")
        .select("status");

      const approved = allEntries?.filter(e => e.status === "approved").length || 0;
      const rejected = allEntries?.filter(e => e.status === "rejected").length || 0;
      const pending = allEntries?.filter(e => e.status === "pending").length || 0;

      setStats({
        totalUsers: userCount || 0,
        totalEntries: allEntries?.length || 0,
        approvedEntries: approved,
        rejectedEntries: rejected,
        pendingEntries: pending
      });
    } catch (error) {
      console.error("Failed to fetch stats:", error);
    }
  };

  // Prepare chart data
  const statusData = [
    { name: "Approved", value: stats.approvedEntries, color: "#10b981" },
    { name: "Rejected", value: stats.rejectedEntries, color: "#ef4444" },
    { name: "Pending", value: stats.pendingEntries, color: "#f59e0b" }
  ];

  // Network distribution data
  const networkData = entries.reduce((acc: any[], entry) => {
    const existing = acc.find(item => item.network === entry.network);
    if (existing) {
      existing.count += 1;
      existing.totalFrames += entry.frame_count;
    } else {
      acc.push({ network: entry.network, count: 1, totalFrames: entry.frame_count });
    }
    return acc;
  }, []);

  // Daily trend data (last 7 days)
  const last7Days = Array.from({ length: 7 }, (_, i) => {
    const date = new Date();
    date.setDate(date.getDate() - (6 - i));
    return date.toISOString().split('T')[0];
  });

  const dailyData = last7Days.map(date => {
    const dayEntries = entries.filter(e => e.date === date);
    return {
      date: new Date(date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
      entries: dayEntries.length,
      frames: dayEntries.reduce((sum, e) => sum + e.frame_count, 0)
    };
  });

  return (
    <DashboardLayout isAdmin>
      <div className="max-w-7xl mx-auto space-y-6">
        <div>
          <h1 className="text-3xl font-bold text-foreground">Admin Dashboard</h1>
          <p className="text-muted-foreground mt-1">Complete overview of all system data and analytics</p>
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Total Users</CardTitle>
              <Users className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{stats.totalUsers}</div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Total Entries</CardTitle>
              <TrendingUp className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{stats.totalEntries}</div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Approved</CardTitle>
              <CheckCircle className="h-4 w-4 text-green-600" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-green-600">{stats.approvedEntries}</div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Rejected</CardTitle>
              <XCircle className="h-4 w-4 text-red-600" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-red-600">{stats.rejectedEntries}</div>
            </CardContent>
          </Card>
        </div>

        {/* Charts Row */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Status Distribution Pie Chart */}
          <Card>
            <CardHeader>
              <CardTitle>Entry Status Distribution</CardTitle>
              <CardDescription>Breakdown of all submission statuses</CardDescription>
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
                    outerRadius={80}
                    fill="#8884d8"
                    dataKey="value"
                  >
                    {statusData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>

          {/* Daily Trend Line Chart */}
          <Card>
            <CardHeader>
              <CardTitle>7-Day Activity Trend</CardTitle>
              <CardDescription>Daily entries and frame counts</CardDescription>
            </CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={300}>
                <LineChart data={dailyData}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="date" />
                  <YAxis />
                  <Tooltip />
                  <Legend />
                  <Line type="monotone" dataKey="entries" stroke="#8b5cf6" name="Entries" />
                  <Line type="monotone" dataKey="frames" stroke="#10b981" name="Total Frames" />
                </LineChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>
        </div>

        {/* Network Distribution Bar Chart */}
        <Card>
          <CardHeader>
            <CardTitle>Network Distribution</CardTitle>
            <CardDescription>Total frames per network</CardDescription>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={networkData}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="network" />
                <YAxis />
                <Tooltip />
                <Legend />
                <Bar dataKey="totalFrames" fill="#8b5cf6" name="Total Frames" />
                <Bar dataKey="count" fill="#10b981" name="Entry Count" />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Daily Frame Entries</CardTitle>
            <CardDescription>Complete list of all frame count submissions from all users</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Username</TableHead>
                    <TableHead>Network</TableHead>
                    <TableHead>Frame Count</TableHead>
                    <TableHead>Date</TableHead>
                    <TableHead>Reason</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {entries.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={5} className="text-center py-8 text-muted-foreground">
                        No entries yet
                      </TableCell>
                    </TableRow>
                  ) : (
                    entries.map((entry) => (
                      <TableRow key={entry.id}>
                        <TableCell className="font-medium">{entry.profiles?.username}</TableCell>
                        <TableCell>{entry.network}</TableCell>
                        <TableCell>{entry.frame_count}</TableCell>
                        <TableCell>{new Date(entry.date).toLocaleDateString()}</TableCell>
                        <TableCell className="text-muted-foreground">{entry.reason || "-"}</TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </div>
          </CardContent>
        </Card>
      </div>
    </DashboardLayout>
  );
};

export default AdminDashboard;