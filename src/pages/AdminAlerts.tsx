import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import DashboardLayout from "@/components/DashboardLayout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "sonner";
import { Loader2, Send } from "lucide-react";
import { z } from "zod";

interface User {
  id: string;
  username: string;
  email: string;
}

const AdminAlerts = () => {
  const [loading, setLoading] = useState(false);
  const [users, setUsers] = useState<User[]>([]);
  const [selectedUser, setSelectedUser] = useState("");
  const [message, setMessage] = useState("");

  useEffect(() => {
    fetchUsers();
  }, []);

  const fetchUsers = async () => {
    const { data, error } = await supabase
      .from("profiles")
      .select("id, username, email")
      .order("username");

    if (error) {
      toast.error("Failed to fetch users");
      return;
    }

    setUsers(data || []);
  };

  const handleSendAlert = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!selectedUser || !message.trim()) {
      toast.error("Please select a user and enter a message");
      return;
    }

    // Validate message
    const notificationSchema = z.object({
      message: z.string()
        .trim()
        .min(1, "Message cannot be empty")
        .max(1000, "Message too long (max 1000 characters)")
        .refine(
          msg => !/<script/i.test(msg),
          "Invalid content detected"
        ),
      selectedUser: z.string().uuid("Invalid user ID")
    });

    try {
      const validated = notificationSchema.parse({ 
        message: message.trim(), 
        selectedUser 
      });

      setLoading(true);

      const { error } = await supabase.from("notifications").insert({
        user_id: validated.selectedUser,
        message: validated.message,
        status: "unread"
      });

      if (error) throw error;

      toast.success("Alert sent successfully!");
      setMessage("");
      setSelectedUser("");
    } catch (error: any) {
      if (error instanceof z.ZodError) {
        toast.error(error.errors[0].message);
      } else {
        toast.error(error.message || "Failed to send alert");
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <DashboardLayout isAdmin>
      <div className="max-w-4xl mx-auto space-y-6">
        <div>
          <h1 className="text-3xl font-bold text-foreground">Send Alerts</h1>
          <p className="text-muted-foreground mt-1">Send notifications to individual users</p>
        </div>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Send className="h-5 w-5" />
              Compose Alert
            </CardTitle>
            <CardDescription>Select a user and compose your message</CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSendAlert} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="user">Select User</Label>
                <Select value={selectedUser} onValueChange={setSelectedUser}>
                  <SelectTrigger>
                    <SelectValue placeholder="Choose a user..." />
                  </SelectTrigger>
                  <SelectContent>
                    {users.map((user) => (
                      <SelectItem key={user.id} value={user.id}>
                        {user.username} ({user.email})
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="message">Message</Label>
                <Textarea
                  id="message"
                  placeholder="Enter your message here..."
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  rows={6}
                  required
                />
              </div>

              <Button type="submit" disabled={loading}>
                {loading ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Sending...
                  </>
                ) : (
                  <>
                    <Send className="mr-2 h-4 w-4" />
                    Send Alert
                  </>
                )}
              </Button>
            </form>
          </CardContent>
        </Card>
      </div>
    </DashboardLayout>
  );
};

export default AdminAlerts;