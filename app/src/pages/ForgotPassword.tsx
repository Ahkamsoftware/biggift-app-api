import { ThemeToggle } from "@/theme/ThemeToggle";
import { useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { Helmet } from "react-helmet-async";
import { ArrowLeft, Eye, EyeOff } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { toast } from "@/hooks/use-toast";
import axiosClient from "@/api/axiosClient";
import { apiErrorMessage } from "@/lib/apiError";
import { LOGIN_PATHS, Role } from "@/lib/session";
import { passwordProblem } from "@/lib/password";

/** URL segment (matches /login/:type) -> role and API prefix. */
const ACCOUNT_TYPES: Record<string, { role: Role; api: string; label: string }> = {
  normal: { role: "customer", api: "/api/v1/auth", label: "" },
  admin: { role: "admin", api: "/api/v1/auth/admin", label: "Admin" },
  "client-admin": { role: "vendor", api: "/api/v1/auth/vendor", label: "Client Admin" },
  employee: { role: "employee", api: "/api/v1/auth/employee", label: "Employee" },
};

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const ForgotPassword = () => {
  const { type = "normal" } = useParams<{ type: string }>();
  const navigate = useNavigate();
  const account = ACCOUNT_TYPES[type] ?? ACCOUNT_TYPES.normal;
  const loginPath = LOGIN_PATHS[account.role];

  const [step, setStep] = useState<"email" | "reset">("email");
  const [email, setEmail] = useState("");
  const [otp, setOtp] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const requestCode = async (e?: React.FormEvent) => {
    e?.preventDefault();
    const trimmed = email.trim();
    if (!EMAIL_RE.test(trimmed)) {
      setError("Enter a valid email address.");
      return;
    }
    setError(null);
    setLoading(true);
    try {
      await axiosClient.post(`${account.api}/forgot-password`, { email: trimmed });
      setEmail(trimmed);
      setStep("reset");
      toast({
        title: "Check your email",
        description: "If an account exists for this email, we've sent a 6-digit code. It expires in 10 minutes.",
      });
    } catch (err) {
      setError(apiErrorMessage(err, "Couldn't send the code. Please try again."));
    } finally {
      setLoading(false);
    }
  };

  const resetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!/^\d{6}$/.test(otp)) {
      setError("Enter the 6-digit code from your email.");
      return;
    }
    const problem = passwordProblem(password);
    if (problem) {
      setError(problem);
      return;
    }
    if (password !== confirm) {
      setError("The passwords don't match.");
      return;
    }
    setError(null);
    setLoading(true);
    try {
      await axiosClient.post(`${account.api}/reset-password`, {
        email,
        otp_code: otp,
        new_password: password,
      });
      toast({ title: "Password updated", description: "Sign in with your new password." });
      navigate(loginPath, { replace: true });
    } catch (err) {
      setError(apiErrorMessage(err, "Couldn't reset your password. Please try again."));
    } finally {
      setLoading(false);
    }
  };

  const title = `Reset ${account.label ? `${account.label} ` : ""}password`;

  return (
    <div className="min-h-[calc(100dvh-4rem)] flex items-center justify-center bg-gray-50 px-4 py-12">
      <Helmet>
        <title>{title} | BigGift</title>
        <meta name="robots" content="noindex" />
      </Helmet>
      <Card className="w-full max-w-md relative">
        <ThemeToggle className="absolute right-3 top-3" />
        <CardHeader className="space-y-1">
          <CardTitle className="text-2xl font-bold text-center">{title}</CardTitle>
          <CardDescription className="text-center">
            {step === "email"
              ? "Enter your account email and we'll send you a 6-digit code."
              : <>Enter the code sent to <strong className="break-all">{email}</strong> and choose a new password.</>}
          </CardDescription>
        </CardHeader>

        {step === "email" ? (
          <form onSubmit={requestCode} noValidate>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="reset-email">Email</Label>
                <Input
                  id="reset-email"
                  type="email"
                  autoComplete="email"
                  inputMode="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@company.com"
                  required
                  autoFocus
                />
              </div>
              {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
              <Button type="submit" className="w-full" disabled={loading}>
                {loading ? "Sending…" : "Send code"}
              </Button>
            </CardContent>
          </form>
        ) : (
          <form onSubmit={resetPassword} noValidate>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="reset-otp">6-digit code</Label>
                <Input
                  id="reset-otp"
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  maxLength={6}
                  value={otp}
                  onChange={(e) => setOtp(e.target.value.replace(/\D/g, "").slice(0, 6))}
                  required
                  autoFocus
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="reset-password">New password</Label>
                <div className="relative">
                  <Input
                    id="reset-password"
                    type={showPassword ? "text" : "password"}
                    autoComplete="new-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="pr-10"
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                    aria-label={showPassword ? "Hide password" : "Show password"}
                    className="absolute inset-y-0 right-0 flex items-center px-3 text-muted-foreground hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded-r-md"
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
                <p className="text-xs text-muted-foreground">
                  At least 8 characters, with upper and lower case letters, a number and a special character.
                </p>
              </div>
              <div className="space-y-2">
                <Label htmlFor="reset-confirm">Confirm new password</Label>
                <Input
                  id="reset-confirm"
                  type={showPassword ? "text" : "password"}
                  autoComplete="new-password"
                  value={confirm}
                  onChange={(e) => setConfirm(e.target.value)}
                  required
                />
              </div>
              {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
              <Button type="submit" className="w-full" disabled={loading}>
                {loading ? "Updating…" : "Update password"}
              </Button>
              <button
                type="button"
                onClick={() => requestCode()}
                disabled={loading}
                className="w-full text-sm text-brand-600 hover:underline disabled:opacity-50"
              >
                Didn't get a code? Send again
              </button>
            </CardContent>
          </form>
        )}

        <CardFooter className="justify-center">
          <Link to={loginPath} className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground">
            <ArrowLeft className="h-4 w-4" />
            Back to sign in
          </Link>
        </CardFooter>
      </Card>
    </div>
  );
};

export default ForgotPassword;
