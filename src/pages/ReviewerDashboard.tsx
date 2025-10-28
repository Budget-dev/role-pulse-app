import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import DashboardLayout from "@/components/DashboardLayout";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { toast } from "sonner";
import { Loader2, Check, X } from "lucide-react";

interface FrameEntry {
  id: string;
  network: string;
  frame_count: number;
  date: string;
  reason: string | null;
  status: string;
  created_at: string;
  user_id: string;
  username?: string;
}

const ReviewerDashboard = () => {
  const [loading, setLoading] = useState(false);
  const [entries, setEntries] = useState<FrameEntry[]>([]);

  useEffect(() => {
    fetchPendingEntries();
  }, []);

  const fetchPendingEntries = async () => {
    setLoading(true);
    try {
      const { data: entriesData, error } = await supabase
        .from("frame_entries")
        .select("*")
        .eq("status", "pending")
        .order("created_at", { ascending: false });

      if (error) throw error;

      // Fetch usernames for each entry
      const entriesWithUsernames = await Promise.all(
        (entriesData || []).map(async (entry) => {
          const { data: profileData } = await supabase
            .from("profiles")
            .select("username")
            .eq("id", entry.user_id)
            .single();

          return {
            ...entry,
            username: profileData?.username || "Unknown",
          };
        })
      );

      setEntries(entriesWithUsernames);
    } catch (error: any) {
      toast.error("Failed to fetch pending entries");
    } finally {
      setLoading(false);
    }
  };

  const handleApprove = async (id: string) => {
    try {
      const { data, error } = await supabase
        .from("frame_entries")
        .update({ status: "approved" })
        .eq("id", id)
        .eq("status", "pending")
        .select();

      if (error) {
        console.error("Approve error:", error);
        throw error;
      }

      if (!data || data.length === 0) {
        throw new Error("Entry not found or already processed");
      }

      toast.success("Entry approved!");
      await fetchPendingEntries();
    } catch (error: any) {
      console.error("Failed to approve:", error);
      toast.error(error.message || "Failed to approve entry");
    }
  };

  const handleReject = async (id: string) => {
    try {
      const { data, error } = await supabase
        .from("frame_entries")
        .update({ status: "rejected" })
        .eq("id", id)
        .eq("status", "pending")
        .select();

      if (error) {
        console.error("Reject error:", error);
        throw error;
      }

      if (!data || data.length === 0) {
        throw new Error("Entry not found or already processed");
      }

      toast.success("Entry rejected");
      await fetchPendingEntries();
    } catch (error: any) {
      console.error("Failed to reject:", error);
      toast.error(error.message || "Failed to reject entry");
    }
  };

  return (
    <DashboardLayout isReviewer>
      <div className="max-w-7xl mx-auto space-y-6">
        <div>
          <h1 className="text-3xl font-bold text-foreground">Review Pending Entries</h1>
          <p className="text-muted-foreground mt-1">Approve or reject user frame submissions</p>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>Pending Submissions</CardTitle>
            <CardDescription>Review and approve frame entries from users</CardDescription>
          </CardHeader>
          <CardContent>
            {loading ? (
              <div className="flex justify-center py-8">
                <Loader2 className="h-8 w-8 animate-spin text-primary" />
              </div>
            ) : (
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>User</TableHead>
                      <TableHead>Network</TableHead>
                      <TableHead>Frame Count</TableHead>
                      <TableHead>Date</TableHead>
                      <TableHead>Reason</TableHead>
                      <TableHead>Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {entries.length === 0 ? (
                      <TableRow>
                        <TableCell colSpan={6} className="text-center text-muted-foreground">
                          No pending entries to review
                        </TableCell>
                      </TableRow>
                    ) : (
                      entries.map((entry) => (
                        <TableRow key={entry.id}>
                          <TableCell className="font-medium">{entry.username}</TableCell>
                          <TableCell>{entry.network}</TableCell>
                          <TableCell>{entry.frame_count}</TableCell>
                          <TableCell>{new Date(entry.date).toLocaleDateString()}</TableCell>
                          <TableCell className="text-muted-foreground">{entry.reason || "-"}</TableCell>
                          <TableCell>
                            <div className="flex gap-2">
                              <Button
                                size="sm"
                                variant="default"
                                onClick={() => handleApprove(entry.id)}
                              >
                                <Check className="h-4 w-4 mr-1" />
                                Approve
                              </Button>
                              <Button
                                size="sm"
                                variant="destructive"
                                onClick={() => handleReject(entry.id)}
                              >
                                <X className="h-4 w-4 mr-1" />
                                Reject
                              </Button>
                            </div>
                          </TableCell>
                        </TableRow>
                      ))
                    )}
                  </TableBody>
                </Table>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </DashboardLayout>
  );
};

export default ReviewerDashboard;