import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { LayoutDashboard, LogIn, UserPlus } from "lucide-react";

const Index = () => {
  return (
    <div className="min-h-screen bg-background flex items-center justify-center p-4">
      <div className="max-w-3xl text-center space-y-8">
        <div>
          <h1 className="text-5xl font-bold text-foreground mb-4">
          LabelTrack Pro
          </h1>
          <p className="text-xl text-muted-foreground">
          Empowering precision. Tracking every frame, every asset, every time.
          </p>
        </div>

        <div className="flex flex-col sm:flex-row gap-4 justify-center">
          <Button asChild size="lg" className="gap-2">
            <Link to="/signup">
              <UserPlus className="h-5 w-5" />
              Sign Up
            </Link>
          </Button>
          <Button asChild size="lg" variant="outline" className="gap-2">
            <Link to="/login">
              <LogIn className="h-5 w-5" />
              Log In
            </Link>
          </Button>
        </div>

        <div className="mt-12 grid grid-cols-1 md:grid-cols-2 gap-6 text-left">
          {/* <div className="p-6 border rounded-lg bg-card">
            <h3 className="font-semibold text-lg mb-2">For Users</h3>
            <ul className="space-y-2 text-muted-foreground">
              <li>• Submit daily frame entries</li>
              <li>• Track your submission history</li>
              <li>• Receive alerts from admins</li>
            </ul>
          </div> */}
          {/* <div className="p-6 border rounded-lg bg-card">
            <h3 className="font-semibold text-lg mb-2">For Admins</h3>
            <ul className="space-y-2 text-muted-foreground">
              <li>• View all user submissions</li>
              <li>• Monitor frame counts system-wide</li>
              <li>• Send alerts to individual users</li>
            </ul>
          </div> */}
        </div>
      </div>
    </div>
  );
};

export default Index;
