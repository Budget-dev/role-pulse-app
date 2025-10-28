import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import Index from "./pages/Index";
import Signup from "./pages/Signup";
import Login from "./pages/Login";
import UserDashboard from "./pages/UserDashboard";
import UserAlerts from "./pages/UserAlerts";
import AdminDashboard from "./pages/AdminDashboard";
import AdminEntries from "./pages/AdminEntries";
import AdminAlerts from "./pages/AdminAlerts";
import ReviewerDashboard from "./pages/ReviewerDashboard";
import ReviewerAlerts from "./pages/ReviewerAlerts";
import ProtectedRoute from "./components/ProtectedRoute";
import NotFound from "./pages/NotFound";

const queryClient = new QueryClient();

const App = () => (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <Toaster />
      <Sonner />
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<Index />} />
          <Route path="/signup" element={<Signup />} />
          <Route path="/login" element={<Login />} />
          <Route 
            path="/dashboard" 
            element={
              <ProtectedRoute>
                <UserDashboard />
              </ProtectedRoute>
            } 
          />
          <Route 
            path="/dashboard/alerts" 
            element={
              <ProtectedRoute>
                <UserAlerts />
              </ProtectedRoute>
            } 
          />
          <Route 
            path="/admin" 
            element={
              <ProtectedRoute requireAdmin>
                <AdminDashboard />
              </ProtectedRoute>
            } 
          />
          <Route 
            path="/admin/entries" 
            element={
              <ProtectedRoute requireAdmin>
                <AdminEntries />
              </ProtectedRoute>
            } 
          />
          <Route 
            path="/admin/alerts"
            element={
              <ProtectedRoute requireAdmin>
                <AdminAlerts />
              </ProtectedRoute>
            } 
          />
          <Route 
            path="/reviewer" 
            element={
              <ProtectedRoute requireReviewer>
                <ReviewerDashboard />
              </ProtectedRoute>
            } 
          />
          <Route 
            path="/reviewer/alerts" 
            element={
              <ProtectedRoute requireReviewer>
                <ReviewerAlerts />
              </ProtectedRoute>
            } 
          />
          {/* ADD ALL CUSTOM ROUTES ABOVE THE CATCH-ALL "*" ROUTE */}
          <Route path="*" element={<NotFound />} />
        </Routes>
      </BrowserRouter>
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;
