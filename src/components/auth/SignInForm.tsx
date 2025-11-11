import { useState } from "react";
import { useToast } from "@/components/ui/use-toast";
import { supabase } from "@/integrations/supabase/client";
import { Checkbox } from "antd";
import SecondaryButton from "../common/SecondaryButton";
import Input from "../common/Input";
import googleIcon from "@/assets/LogIn/googleIcon.svg";
import { useNavigate, Link } from "react-router-dom";
import { Button } from "@/components/ui/button";

const cleanupAuthState = () => {
  Object.keys(localStorage).forEach((key) => {
    if (key.startsWith("supabase.auth.") || key.includes("sb-")) {
      localStorage.removeItem(key);
    }
  });
  Object.keys(sessionStorage || {}).forEach((key) => {
    if (key.startsWith("supabase.auth.") || key.includes("sb-")) {
      sessionStorage.removeItem(key);
    }
  });
};

export function SignInForm() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const { toast } = useToast();
  const navigate = useNavigate();

  const handleResendVerification = async () => {
    if (!email) {
      toast({
        variant: "destructive",
        title: "Email required",
        description: "Please enter your email address to resend verification.",
      });
      return;
    }

    setLoading(true);
    try {
      const { error } = await supabase.auth.resend({
        type: "signup",
        email: email,
        options: {
          emailRedirectTo: `${window.location.origin}/dashboard`,
        },
      });

      if (error) {
        toast({
          variant: "destructive",
          title: "Failed to resend",
          description: error.message,
        });
        return;
      }

      toast({
        title: "Verification email sent!",
        description: "Please check your inbox and click the verification link.",
      });
    } catch (error) {
      console.error("Resend verification error:", error);
      toast({
        variant: "destructive",
        title: "Failed to resend",
        description: "An unexpected error occurred. Please try again.",
      });
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      console.log("Attempting to sign in with:", email);

      // Clean up existing state first
      cleanupAuthState();

      // Attempt global sign out to ensure clean state
      try {
        await supabase.auth.signOut({ scope: "global" });
      } catch (err) {
        // Continue even if this fails
        console.log("Global signout attempt:", err);
      }

      const { data, error } = await supabase.auth.signInWithPassword({
        email,
        password,
      });

      console.log("Sign in response:", { data, error });

      if (error) {
        console.error("Sign in error:", error);

        // Check if this might be an unverified email issue
        if (
          error.message.includes("Invalid login credentials") ||
          error.message.includes("Email not confirmed")
        ) {
          toast({
            variant: "destructive",
            title: "Sign in failed",
            description:
              "Invalid credentials or email not verified. If you just signed up, please check your email for a verification link.",
            action: (
              <Button
                variant="outline"
                size="sm"
                onClick={handleResendVerification}
              >
                Resend Verification
              </Button>
            ),
          });
        } else {
          toast({
            variant: "destructive",
            title: "Sign in failed",
            description: error.message,
          });
        }
        return;
      }

      if (data.user) {
        console.log("Sign in successful, user:", data.user.email);
        toast({
          title: "Welcome back!",
          description: "Successfully signed in.",
        });

        // Force page reload for clean state
        window.location.href = "/dashboard";
      }
    } catch (error) {
      console.error("Unexpected sign in error:", error);
      toast({
        variant: "destructive",
        title: "Sign in failed",
        description: "An unexpected error occurred. Please try again.",
      });
    } finally {
      setLoading(false);
    }
  };

  const handleSignInWithGoogle = async () => {
    setLoading(true);
    try {
      console.log("Attempting Google sign in");

      // Clean up existing state first
      cleanupAuthState();

      const { error } = await supabase.auth.signInWithOAuth({
        provider: "google",
        options: {
          redirectTo: `${window.location.origin}/dashboard`,
        },
      });

      if (error) {
        console.error("Google sign in error:", error);
        toast({
          variant: "destructive",
          title: "Google sign in failed",
          description: error.message,
        });
        setLoading(false);
        return;
      }

      // If successful, user will be redirected by OAuth flow
      // No need to setLoading(false) as navigation will occur
    } catch (error) {
      console.error("Unexpected Google sign in error:", error);
      toast({
        variant: "destructive",
        title: "Google sign in failed",
        description: "An unexpected error occurred. Please try again.",
      });
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-4 py-10">
      <div className="flex flex-col gap-2 mb-6">
        <span className="text-[32px] font-semibold">Welcome Back</span>
        <span className="text-[16px] font-normal text-[#8692A6]">
          We are happy to have you back
        </span>
      </div>
      <div className="flex flex-col gap-2">
        <label className="text-[16px] font-medium text-[#9794AA]">
          Email Address*
        </label>
        <Input
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="Enter your email address"
          required
        />
      </div>

      <div className="flex flex-col gap-2">
        <label className="text-[16px] font-medium text-[#9794AA]">
          Password
        </label>
        <Input
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder="Enter your password"
          required
        />
      </div>

      <div className="flex flex-row gap-4 mb-1">
        <Checkbox defaultChecked className="custom-checkbox" />
        <label className="text-[16px] font-medium text-[#CBCAD7]">
          I agree to terms & conditions
        </label>
      </div>
      <SecondaryButton type="submit" className="py-4" disabled={loading}>
        {loading ? "Logging in..." : "Login"}
      </SecondaryButton>

      <div className="flex flex-row items-center gap-2 w-full">
        <div className="w-full h-[1px] bg-[#686677]"></div>
        <span className="text-[12px] font-norml text-[#CBCAD7]">or</span>
        <div className="w-full h-[1px] bg-[#686677]"></div>
      </div>

      <div
        onClick={handleSignInWithGoogle}
        className="flex flex-row gap-2 w-full bg-[#100F14] rounded-[6px] px-4 py-3 items-center justify-center cursor-pointer hover:bg-[#1a1920] transition-colors"
      >
        <img src={googleIcon} alt="Google" className="w-5 h-5" />
        <span className="text-[16px] font-medium text-[#CBCAD7]">
          {loading ? "Signing in..." : "Login with Google"}
        </span>
      </div>

      <div className="text-[16px] font-normal text-[#8692A6]">
        Don't have an account?{" "}
        <Link to="/signup">
          <span className="text-[#ffffff] underline cursor-pointer">
            Register
          </span>
        </Link>
      </div>
    </form>
  );
}
