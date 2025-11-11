import { useState } from "react";
import { useToast } from "@/components/ui/use-toast";
import { supabase } from "@/integrations/supabase/client";
import { Checkbox } from "antd";
import SecondaryButton from "../common/SecondaryButton";
import Input from "../common/Input";
import googleIcon from "@/assets/LogIn/googleIcon.svg";
import { useNavigate, Link } from "react-router-dom";
import { Button } from "@/components/ui/button";

export function SignUpForm() {
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const { toast } = useToast();
  const navigate = useNavigate();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      // Basic validation
      if (!fullName.trim()) {
        toast({
          variant: "destructive",
          title: "Name required",
          description: "Please enter your full name.",
        });
        setLoading(false);
        return;
      }

      if (!email.trim()) {
        toast({
          variant: "destructive",
          title: "Email required",
          description: "Please enter your email address.",
        });
        setLoading(false);
        return;
      }

      if (!password) {
        toast({
          variant: "destructive",
          title: "Password required",
          description: "Please enter a password.",
        });
        setLoading(false);
        return;
      }

      if (password.length < 6) {
        toast({
          variant: "destructive",
          title: "Password too short",
          description: "Password must be at least 6 characters long.",
        });
        setLoading(false);
        return;
      }

      if (password !== confirmPassword) {
        toast({
          variant: "destructive",
          title: "Password mismatch",
          description: "Passwords do not match. Please try again.",
        });
        setLoading(false);
        return;
      }

      console.log("Attempting to sign up with:", email);

      const { data, error } = await supabase.auth.signUp({
        email: email.trim(),
        password,
        options: {
          emailRedirectTo: `${window.location.origin}/dashboard`,
          data: {
            full_name: fullName.trim(),
          },
        },
      });

      console.log("Sign up response:", { data, error });

      if (error) {
        console.error("Sign up error:", error);

        // Check if user already exists
        if (
          error.message.toLowerCase().includes("already registered") ||
          error.message.toLowerCase().includes("already exists") ||
          error.message.toLowerCase().includes("email address already in use")
        ) {
          toast({
            variant: "destructive",
            title: "Account already exists",
            description:
              "This email is already registered. Please sign in instead.",
            action: (
              <Button
                variant="outline"
                size="sm"
                onClick={() => navigate("/signin")}
              >
                Sign In
              </Button>
            ),
          });
        } else {
          toast({
            variant: "destructive",
            title: "Sign up failed",
            description: error.message,
          });
        }
        setLoading(false);
        return;
      }

      if (data.user) {
        console.log("Sign up successful, user:", data.user.email);

        // Check if email confirmation is required
        if (data.user.email_confirmed_at) {
          toast({
            title: "Account created!",
            description: "You have been automatically signed in.",
          });

          // Force page reload for clean state
          window.location.href = "/dashboard";
        } else {
          toast({
            title: "Account created!",
            description:
              "Please check your email to verify your account before signing in.",
          });

          // Wait a bit before navigating so user can read the message
          setTimeout(() => navigate("/signin"), 2000);
        }
      }
    } catch (error) {
      console.error("Unexpected sign up error:", error);
      toast({
        variant: "destructive",
        title: "Sign up failed",
        description: "An unexpected error occurred. Please try again.",
      });
    } finally {
      setLoading(false);
    }
  };

  const handleSignUpWithGoogle = async () => {
    setLoading(true);
    try {
      console.log("Attempting Google sign up");

      const { error } = await supabase.auth.signInWithOAuth({
        provider: "google",
        options: {
          redirectTo: `${window.location.origin}/dashboard`,
        },
      });

      if (error) {
        console.error("Google sign up error:", error);
        toast({
          variant: "destructive",
          title: "Google sign up failed",
          description: error.message,
        });
        setLoading(false);
        return;
      }

      // If successful, user will be redirected by OAuth flow
      // No need to setLoading(false) as navigation will occur
    } catch (error) {
      console.error("Unexpected Google sign up error:", error);
      toast({
        variant: "destructive",
        title: "Google sign up failed",
        description: "An unexpected error occurred. Please try again.",
      });
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-4">
      <div className="flex flex-col gap-2 mb-6">
        <span className="text-[32px] font-semibold">Welcome Back</span>
        <span className="text-[16px] font-normal text-[#8692A6]">
          We are happy to have you back
        </span>
      </div>
      <div className="flex flex-col gap-2">
        <label className="text-[16px] font-medium text-[#9794AA]">
          Full Name
        </label>
        <Input
          type="text"
          value={fullName}
          onChange={(e) => setFullName(e.target.value)}
          placeholder="Enter your full name"
          required
        />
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

      <div className="flex flex-col gap-2">
        <label className="text-[16px] font-medium text-[#9794AA]">
          Confirm Password
        </label>
        <Input
          type="password"
          value={confirmPassword}
          onChange={(e) => setConfirmPassword(e.target.value)}
          placeholder="Confirm your password"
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
        {loading ? "Creating account..." : "Register Account"}
      </SecondaryButton>

      <div className="flex flex-row items-center gap-2 w-full">
        <div className="w-full h-[1px] bg-[#686677]"></div>
        <span className="text-[12px] font-norml text-[#CBCAD7]">or</span>
        <div className="w-full h-[1px] bg-[#686677]"></div>
      </div>

      <div
        onClick={handleSignUpWithGoogle}
        className="flex flex-row gap-2 w-full bg-[#100F14] rounded-[6px] px-4 py-3 items-center justify-center cursor-pointer hover:bg-[#1a1920] transition-colors"
      >
        <img src={googleIcon} alt="Google" className="w-5 h-5" />
        <span className="text-[16px] font-medium text-[#CBCAD7]">
          {loading ? "Signing up..." : "Register with Google"}
        </span>
      </div>

      <div className="text-[16px] font-normal text-[#8692A6]">
        Already have an account?{" "}
        <Link to="/signin">
          <span className="text-[#ffffff] underline cursor-pointer">
            Log in
          </span>
        </Link>
      </div>
    </form>
  );
}
