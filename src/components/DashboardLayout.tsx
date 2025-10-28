import { ReactNode, useEffect, useState } from "react";
import { useNavigate, Link, useLocation } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { LayoutDashboard, Bell, LogOut, Menu, X } from "lucide-react";
import { toast } from "sonner";

interface DashboardLayoutProps {
  children: ReactNode;
  isAdmin?: boolean;
  isReviewer?: boolean;
}

const DashboardLayout = ({ children, isAdmin = false, isReviewer = false }: DashboardLayoutProps) => {
  const navigate = useNavigate();
  const location = useLocation();
  const [username, setUsername] = useState("");
  const [sidebarOpen, setSidebarOpen] = useState(true);

  useEffect(() => {
    const fetchProfile = async () => {
      const { data: { session } } = await supabase.auth.getSession();
      if (session) {
        const { data } = await supabase
          .from("profiles")
          .select("username")
          .eq("id", session.user.id)
          .single();
        
        if (data) setUsername(data.username);
      }
    };
    fetchProfile();
  }, []);

  const handleLogout = async () => {
    await supabase.auth.signOut();
    toast.success("Logged out successfully");
    navigate("/login");
  };

  const navItems = isAdmin
    ? [
        { path: "/admin", label: "Dashboard", icon: LayoutDashboard },
        { path: "/admin/entries", label: "All Entries", icon: LayoutDashboard },
        { path: "/admin/alerts", label: "Send Alerts", icon: Bell },
      ]
    : isReviewer
    ? [
        { path: "/reviewer", label: "Review Entries", icon: LayoutDashboard },
        { path: "/reviewer/alerts", label: "Send Alerts", icon: Bell },
      ]
    : [
        { path: "/dashboard", label: "Submit Entry", icon: LayoutDashboard },
        { path: "/dashboard/alerts", label: "My Alerts", icon: Bell },
      ];

  return (
    <div className="min-h-screen bg-background flex">
      {/* Mobile menu button */}
      <button
        onClick={() => setSidebarOpen(!sidebarOpen)}
        className="fixed top-4 left-4 z-50 lg:hidden bg-card p-2 rounded-md border"
      >
        {sidebarOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
      </button>

      {/* Sidebar */}
      <aside
        className={`fixed lg:sticky top-0 h-screen bg-card border-r transition-all duration-300 z-40 ${
          sidebarOpen ? "w-64 left-0" : "-left-64 lg:w-16"
        }`}
      >
        <div className="p-6">
          <h2 className={`font-bold text-xl text-foreground transition-opacity ${!sidebarOpen && "lg:opacity-0"}`}>
            {isAdmin ? "Admin Panel" : isReviewer ? "Reviewer Panel" : "Dashboard"}
          </h2>
          {sidebarOpen && (
            <p className="text-sm text-muted-foreground mt-1">Welcome, {username}</p>
          )}
        </div>

        <nav className="px-3 space-y-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = location.pathname === item.path;
            return (
              <Link
                key={item.path}
                to={item.path}
                className={`flex items-center gap-3 px-3 py-2 rounded-lg transition-colors ${
                  isActive
                    ? "bg-primary text-primary-foreground"
                    : "hover:bg-secondary text-foreground"
                }`}
              >
                <Icon className="h-5 w-5 flex-shrink-0" />
                {sidebarOpen && <span>{item.label}</span>}
              </Link>
            );
          })}
        </nav>

        <div className="absolute bottom-6 left-0 right-0 px-3">
          <Button
            onClick={handleLogout}
            variant="outline"
            className={`w-full justify-start gap-3 ${!sidebarOpen && "lg:justify-center lg:px-0"}`}
          >
            <LogOut className="h-5 w-5 flex-shrink-0" />
            {sidebarOpen && <span>Logout</span>}
          </Button>
        </div>
      </aside>

      {/* Main content */}
      <main className="flex-1 p-4 lg:p-8 ml-16 lg:ml-0">
        {children}
      </main>

      {/* Overlay for mobile */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 bg-black/50 lg:hidden z-30"
          onClick={() => setSidebarOpen(false)}
        />
      )}
    </div>
  );
};

export default DashboardLayout;