
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { useNavigate, Link } from "react-router-dom";
import { useToast } from "@/hooks/use-toast";

const VendorLogin = () => {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const navigate = useNavigate();
  const { toast } = useToast();

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);

    // Simple validation
    if (!email || !password) {
      toast({
        title: "Error",
        description: "Please fill in all fields",
        variant: "destructive",
      });
      setIsLoading(false);
      return;
    }

    // Basic email validation
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      toast({
        title: "Error",
        description: "Please enter a valid email address",
        variant: "destructive",
      });
      setIsLoading(false);
      return;
    }

    // Simulate login process
    setTimeout(() => {
      // For demo purposes, accept any email with password "vendor123"
      if (password === "vendor123") {
        toast({
          title: "Success",
          description: "Vendor login successful!",
        });
        navigate("/vendor-admin");
      } else {
        toast({
          title: "Error",
          description: "Invalid credentials",
          variant: "destructive",
        });
      }
      setIsLoading(false);
    }, 1000);
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 py-4 px-3 sm:py-8 sm:px-6 lg:px-8">
      <Card className="w-full max-w-xs sm:max-w-sm md:max-w-md">
        <CardHeader className="space-y-1 px-4 sm:px-6">
          <CardTitle className="text-xl sm:text-2xl font-bold text-center">Vendor Login</CardTitle>
          <CardDescription className="text-center text-xs sm:text-sm">
            Enter your vendor credentials to access the vendor panel
          </CardDescription>
        </CardHeader>
        <CardContent className="px-4 sm:px-6">
          <form onSubmit={handleLogin} className="space-y-3 sm:space-y-4">
            <div className="space-y-1 sm:space-y-2">
              <Label htmlFor="email" className="text-sm">Email</Label>
              <Input
                id="email"
                type="email"
                placeholder="vendor@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="h-10 sm:h-11"
                required
              />
            </div>
            <div className="space-y-1 sm:space-y-2">
              <Label htmlFor="password" className="text-sm">Password</Label>
              <Input
                id="password"
                type="password"
                placeholder="Enter your password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="h-10 sm:h-11"
                required
              />
            </div>
            <Button 
              type="submit" 
              className="w-full h-10 sm:h-11 bg-green-600 hover:bg-green-700 text-sm sm:text-base" 
              disabled={isLoading}
            >
              {isLoading ? "Logging in..." : "Login"}
            </Button>
          </form>
        </CardContent>
        <CardFooter className="flex flex-col space-y-2 sm:space-y-3 px-4 sm:px-6">
          <Link to="/vendor-forgot-password" className="text-xs sm:text-sm text-green-600 hover:text-green-700">
            Forgot Password?
          </Link>
          <div className="text-xs sm:text-sm text-gray-600 text-center">
            Don't have a vendor account?{" "}
            <Link to="/vendor-register" className="text-green-600 hover:text-green-700 font-medium">
              Register here
            </Link>
          </div>
          <div className="mt-3 sm:mt-4 text-xs sm:text-sm text-gray-600 text-center">
            <p>Demo credentials: any email with password "vendor123"</p>
          </div>
        </CardFooter>
      </Card>
    </div>
  );
};

export default VendorLogin;
