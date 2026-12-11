import { ThemeToggle } from "@/theme/ThemeToggle";
import { useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { Eye, EyeOff } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import axiosClient from "@/api/axiosClient";
import { apiErrorMessage } from "@/lib/apiError";
import { notify } from "@/lib/notify";
import { LOGIN_PATHS } from "@/lib/session";
import { passwordProblem } from "@/lib/password";

/**
 * Landing page for employee invite emails:
 * {FRONTEND_BASE_URL}/setup-password?token=...
 */
const SetupPassword = () => {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const token = params.get("token")?.trim() ?? "";

  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [show, setShow] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const problem = passwordProblem(password);
    if (problem) return setError(problem);
    if (password !== confirm) return setError("The passwords don't match.");
    setError(null);
    setLoading(true);
    try {
      await axiosClient.post("/api/v1/users/employees/setup-password", { token, password });
      notify.success("Your account is ready. Sign in with your email and new password.", "Password set");
      navigate(LOGIN_PATHS.employee, { replace: true });
    } catch (err) {
      setError(
        apiErrorMessage(err, "This invite link is invalid or has expired. Ask your company admin to resend it.")
      );
    } finally {
      setLoading(false);
    }
  };

  if (token.length < 32) {
    return (
      <div className="min-h-[calc(100dvh-4rem)] flex items-center justify-center bg-gray-50 px-4 py-12">
        <Card className="w-full max-w-md text-center relative">
          <ThemeToggle className="absolute right-3 top-3" />
          <CardHeader>
            <CardTitle className="text-2xl">Invite link not valid</CardTitle>
            <CardDescription>
              This link is incomplete. Open the link from your invite email again, or ask your company
              admin to resend the invite.
            </CardDescription>
          </CardHeader>
          <CardFooter className="justify-center">
            <Link to={LOGIN_PATHS.employee} className="text-sm text-brand-600 hover:underline">
              Go to employee sign in
            </Link>
          </CardFooter>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-[calc(100dvh-4rem)] flex items-center justify-center bg-gray-50 px-4 py-12">
      <Card className="w-full max-w-md relative">
        <ThemeToggle className="absolute right-3 top-3" />
        <CardHeader className="space-y-1">
          <CardTitle className="text-2xl font-bold text-center">Set your password</CardTitle>
          <CardDescription className="text-center">
            Welcome to BIGGIFT. Choose a password to activate your employee account.
          </CardDescription>
        </CardHeader>
        <form onSubmit={submit} noValidate>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="setup-password">New password</Label>
              <div className="relative">
                <Input
                  id="setup-password"
                  type={show ? "text" : "password"}
                  autoComplete="new-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="pr-10"
                  autoFocus
                  required
                />
                <button
                  type="button"
                  onClick={() => setShow((v) => !v)}
                  aria-label={show ? "Hide password" : "Show password"}
                  className="absolute inset-y-0 right-0 flex items-center px-3 text-muted-foreground hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded-r-md"
                >
                  {show ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
              <p className="text-xs text-muted-foreground">
                At least 8 characters, with upper and lower case letters, a number and a special character.
              </p>
            </div>
            <div className="space-y-2">
              <Label htmlFor="setup-confirm">Confirm password</Label>
              <Input
                id="setup-confirm"
                type={show ? "text" : "password"}
                autoComplete="new-password"
                value={confirm}
                onChange={(e) => setConfirm(e.target.value)}
                required
              />
            </div>
            {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
            <Button type="submit" className="w-full" disabled={loading}>
              {loading ? "Activating…" : "Activate account"}
            </Button>
          </CardContent>
        </form>
      </Card>
    </div>
  );
};

export default SetupPassword;
