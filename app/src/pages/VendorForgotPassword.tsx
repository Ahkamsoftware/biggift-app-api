
import { useState } from "react";
import { Link } from "react-router-dom";
import { Mail, ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";

const VendorForgotPassword = () => {
  const [email, setEmail] = useState("");
  const [isSubmitted, setIsSubmitted] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    console.log("Vendor password reset requested for:", email);
    setIsSubmitted(true);
  };

  if (isSubmitted) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50 py-4 px-3 sm:py-8 sm:px-6 lg:px-8">
        <Card className="w-full max-w-xs sm:max-w-sm md:max-w-md">
          <CardHeader className="text-center px-4 sm:px-6">
            <CardTitle className="text-xl sm:text-2xl font-bold text-green-600">Check Your Email</CardTitle>
            <CardDescription className="text-gray-600 text-xs sm:text-sm">
              Password reset link sent successfully
            </CardDescription>
          </CardHeader>

          <CardContent className="text-center space-y-3 sm:space-y-4 px-4 sm:px-6">
            <div className="p-3 sm:p-4 bg-green-50 rounded-lg border border-green-200">
              <p className="text-green-800 text-xs sm:text-sm">
                We've sent a password reset link to <strong>{email}</strong>
              </p>
              <p className="text-green-700 text-xs sm:text-sm mt-2">
                Please check your email and click the link to reset your password.
              </p>
            </div>
          </CardContent>

          <CardFooter className="flex justify-center px-4 sm:px-6">
            <Link to="/vendor-login">
              <Button variant="outline" className="flex items-center gap-2 h-10 sm:h-11 text-sm">
                <ArrowLeft className="h-3 w-3 sm:h-4 sm:w-4" />
                Back to Vendor Login
              </Button>
            </Link>
          </CardFooter>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 py-4 px-3 sm:py-8 sm:px-6 lg:px-8">
      <Card className="w-full max-w-xs sm:max-w-sm md:max-w-md">
        <CardHeader className="text-center px-4 sm:px-6">
          <CardTitle className="text-xl sm:text-2xl font-bold text-gray-900">Forgot Password</CardTitle>
          <CardDescription className="text-gray-600 text-xs sm:text-sm">
            Enter your vendor email address to receive a password reset link
          </CardDescription>
        </CardHeader>

        <form onSubmit={handleSubmit}>
          <CardContent className="space-y-3 sm:space-y-4 px-4 sm:px-6">
            <div className="space-y-1 sm:space-y-2">
              <Label htmlFor="email" className="text-sm">Email Address</Label>
              <div className="relative">
                <Mail className="absolute left-3 top-3 h-3 w-3 sm:h-4 sm:w-4 text-gray-400" />
                <Input
                  id="email"
                  type="email"
                  placeholder="Enter your vendor email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="pl-8 sm:pl-10 h-10 sm:h-11"
                  required
                />
              </div>
            </div>
          </CardContent>

          <CardFooter className="flex flex-col space-y-3 sm:space-y-4 px-4 sm:px-6">
            <Button type="submit" className="w-full bg-green-600 hover:bg-green-700 h-10 sm:h-11 text-sm">
              Send Reset Link
            </Button>
            
            <Link to="/vendor-login">
              <Button variant="outline" className="w-full flex items-center gap-2 h-10 sm:h-11 text-sm">
                <ArrowLeft className="h-3 w-3 sm:h-4 sm:w-4" />
                Back to Vendor Login
              </Button>
            </Link>
          </CardFooter>
        </form>
      </Card>
    </div>
  );
};

export default VendorForgotPassword;
