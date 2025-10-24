import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import DashboardLayout from "@/components/DashboardLayout";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { toast } from "sonner";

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

  useEffect(() => {
    fetchAllEntries();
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

  return (
    <DashboardLayout isAdmin>
      <div className="max-w-7xl mx-auto space-y-6">
        <div>
          <h1 className="text-3xl font-bold text-foreground">All Frame Entries</h1>
          <p className="text-muted-foreground mt-1">View all user submissions</p>
        </div>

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