import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import DashboardLayout from "@/components/DashboardLayout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { toast } from "sonner";
import { Loader2, TrendingUp, CheckCircle, Clock, XCircle, Bell } from "lucide-react";
import { z } from "zod";
import { LineChart, Line, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from "recharts";

interface FrameEntry {
  id: string;
  network: string;
  frame_count: number;
  date: string;
  reason: string | null;
  status: string;
  created_at: string;
}

// Comprehensive validation schema for frame entries
const frameEntrySchema = z.object({
  network: z.string()
    .trim()
    .min(1, { message: "Network name is required" })
    .max(100, { message: "Network name must be less than 100 characters" })
    .regex(/^[a-zA-Z0-9\s\-_.]+$/, { message: "Network name contains invalid characters. Only letters, numbers, spaces, hyphens, underscores, and periods are allowed" }),
  frameCount: z.string()
    .min(1, { message: "Frame count is required" })
    .transform(val => {
      const num = parseInt(val, 10);
      if (isNaN(num)) throw new Error("Frame count must be a valid number");
      return num;
    })
    .pipe(
      z.number()
        .int({ message: "Frame count must be a whole number" })
        .min(0, { message: "Frame count cannot be negative" })
        .max(1000000, { message: "Frame count is too large (max: 1,000,000)" })
    ),
  date: z.string()
    .min(1, { message: "Date is required" })
    .refine(val => {
      const date = new Date(val);
      const now = new Date();
      now.setHours(23, 59, 59, 999); // End of today
      const minDate = new Date('2020-01-01');
      return !isNaN(date.getTime()) && date >= minDate && date <= now;
    }, { message: "Date must be between January 1, 2020 and today" }),
  reason: z.string()
    .max(500, { message: "Reason must be less than 500 characters" })
    .optional()
    .transform(val => val || null)
});

const UserDashboard = () => {
  const [loading, setLoading] = useState(false);
  const [entries, setEntries] = useState<FrameEntry[]>([]);
  const [formData, setFormData] = useState({
    network: "",
    frameCount: "",
    date: new Date().toISOString().split("T")[0],
    reason: ""
  });

  useEffect(() => {
    fetchEntries();
  }, []);

  const fetchEntries = async () => {
    const { data: { session } } = await supabase.auth.getSession();
    if (!session) return;

    const { data, error } = await supabase
      .from("frame_entries")
      .select("*")
      .eq("user_id", session.user.id)
      .order("date", { ascending: false });

    if (error) {
      toast.error("Failed to fetch entries");
      return;
    }

    setEntries(data || []);
  };

  const sendAlert = async () => {
    if (!formData.reason.trim()) {
      toast.error("Please provide a reason before sending alert");
      return;
    }

    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) throw new Error("Not authenticated");

      await supabase.from("notifications").insert({
        user_id: session.user.id,
        message: `Alert for ${formData.network || 'entry'}: ${formData.reason}`,
        status: "unread",
      });

      toast.success("Alert sent to admins!");
    } catch (error: any) {
      toast.error("Failed to send alert");
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      // Validate input data
      const validated = frameEntrySchema.parse(formData);

      const { data: { session } } = await supabase.auth.getSession();
      if (!session) throw new Error("Not authenticated");

      const { error } = await supabase.from("frame_entries").insert({
        user_id: session.user.id,
        network: validated.network,
        frame_count: validated.frameCount,
        date: validated.date,
        reason: validated.reason
      });

      if (error) throw error;

      toast.success("Entry submitted and pending approval!");
      setFormData({
        network: "",
        frameCount: "",
        date: new Date().toISOString().split("T")[0],
        reason: ""
      });
      fetchEntries();
    } catch (error: any) {
      if (error instanceof z.ZodError) {
        // Display the first validation error
        toast.error(error.errors[0].message);
      } else {
        toast.error(error.message || "Failed to submit entry");
      }
    } finally {
      setLoading(false);
    }
  };

  // Calculate user statistics
  const userStats = {
    total: entries.length,
    approved: entries.filter(e => e.status === "approved").length,
    pending: entries.filter(e => e.status === "pending").length,
    rejected: entries.filter(e => e.status === "rejected").length,
    totalFrames: entries.reduce((sum, e) => sum + e.frame_count, 0)
  };

  // Prepare chart data - last 7 entries
  const recentEntries = entries.slice(0, 7).reverse();
  const trendData = recentEntries.map(entry => ({
    date: new Date(entry.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
    frames: entry.frame_count,
    network: entry.network
  }));

  // Network breakdown
  const networkBreakdown = entries.reduce((acc: any[], entry) => {
    const existing = acc.find(item => item.network === entry.network);
    if (existing) {
      existing.count += 1;
      existing.totalFrames += entry.frame_count;
    } else {
      acc.push({ network: entry.network, count: 1, totalFrames: entry.frame_count });
    }
    return acc;
  }, []);

  return (
    <DashboardLayout>
      <div className="max-w-6xl mx-auto space-y-6">
        <div>
          <h1 className="text-3xl font-bold text-foreground">My Dashboard</h1>
          <p className="text-muted-foreground mt-1">Track your frame entries and analytics</p>
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Total Entries</CardTitle>
              <TrendingUp className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{userStats.total}</div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Approved</CardTitle>
              <CheckCircle className="h-4 w-4 text-green-600" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-green-600">{userStats.approved}</div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Pending</CardTitle>
              <Clock className="h-4 w-4 text-yellow-600" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-yellow-600">{userStats.pending}</div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Total Frames</CardTitle>
              <TrendingUp className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{userStats.totalFrames.toLocaleString()}</div>
            </CardContent>
          </Card>
        </div>

        {/* Charts Row */}
        {entries.length > 0 && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Trend Chart */}
            <Card>
              <CardHeader>
                <CardTitle>Recent Activity</CardTitle>
                <CardDescription>Your last 7 frame entries</CardDescription>
              </CardHeader>
              <CardContent>
                <ResponsiveContainer width="100%" height={250}>
                  <LineChart data={trendData}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="date" />
                    <YAxis />
                    <Tooltip />
                    <Legend />
                    <Line type="monotone" dataKey="frames" stroke="#8b5cf6" name="Frame Count" />
                  </LineChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>

            {/* Network Breakdown */}
            <Card>
              <CardHeader>
                <CardTitle>Network Breakdown</CardTitle>
                <CardDescription>Total frames by network</CardDescription>
              </CardHeader>
              <CardContent>
                <ResponsiveContainer width="100%" height={250}>
                  <BarChart data={networkBreakdown}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="network" />
                    <YAxis />
                    <Tooltip />
                    <Legend />
                    <Bar dataKey="totalFrames" fill="#10b981" name="Total Frames" />
                  </BarChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>
          </div>
        )}

        <Card>
          <CardHeader>
            <CardTitle>New Entry</CardTitle>
            <CardDescription>Fill in the details for your frame count submission</CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="network">Network</Label>
                  <Input
                    id="network"
                    placeholder="e.g., Network A"
                    value={formData.network}
                    onChange={(e) => setFormData({ ...formData, network: e.target.value })}
                    required
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="frameCount">Frame Count</Label>
                  <Input
                    id="frameCount"
                    type="number"
                    placeholder="e.g., 1000"
                    value={formData.frameCount}
                    onChange={(e) => setFormData({ ...formData, frameCount: e.target.value })}
                    required
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="date">Date</Label>
                  <Input
                    id="date"
                    type="date"
                    value={formData.date}
                    onChange={(e) => setFormData({ ...formData, date: e.target.value })}
                    required
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="reason">Reason (Optional)</Label>
                  <div className="flex gap-2">
                    <Textarea
                      id="reason"
                      placeholder="e.g., Regular maintenance"
                      value={formData.reason}
                      onChange={(e) => setFormData({ ...formData, reason: e.target.value })}
                      className="min-h-[80px]"
                    />
                    <Button
                      type="button"
                      variant="outline"
                      onClick={sendAlert}
                      className="h-auto shrink-0"
                      title="Send alert to admins"
                    >
                      <Bell className="h-4 w-4 mr-2" />
                      Alert
                    </Button>
                  </div>
                </div>
              </div>

              <Button type="submit" disabled={loading} className="w-full md:w-auto">
                {loading ? <><Loader2 className="mr-2 h-4 w-4 animate-spin" /> Submitting...</> : "Submit Entry"}
              </Button>
            </form>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>My Submissions</CardTitle>
            <CardDescription>View all your past frame entries</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Network</TableHead>
                    <TableHead>Frame Count</TableHead>
                    <TableHead>Date</TableHead>
                    <TableHead>Reason</TableHead>
                    <TableHead>Status</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {entries.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={5} className="text-center text-muted-foreground">
                        No entries yet. Submit your first entry above!
                      </TableCell>
                    </TableRow>
                  ) : (
                    entries.map((entry) => (
                      <TableRow key={entry.id}>
                        <TableCell className="font-medium">{entry.network}</TableCell>
                        <TableCell>{entry.frame_count}</TableCell>
                        <TableCell>{new Date(entry.date).toLocaleDateString()}</TableCell>
                        <TableCell className="text-muted-foreground">{entry.reason || "-"}</TableCell>
                        <TableCell>
                          <span className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium ${
                            entry.status === 'approved' ? 'bg-green-100 text-green-800' :
                            entry.status === 'rejected' ? 'bg-red-100 text-red-800' :
                            'bg-yellow-100 text-yellow-800'
                          }`}>
                            {entry.status}
                          </span>
                        </TableCell>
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

export default UserDashboard;