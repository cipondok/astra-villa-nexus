import { useState, useEffect } from "react";
import { SEOHead } from "@/components/SEOHead";
import { useTranslation } from "@/i18n/useTranslation";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import { Checkbox } from "@/components/ui/checkbox";
import { Eye, EyeOff, Mail, KeyRound, ShieldAlert } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";
import { EmailValidationIndicator } from "@/components/auth/EmailValidationIndicator";
import { PasswordStrengthBar } from "@/components/auth/PasswordStrengthBar";
import { getPasswordError } from "@/lib/passwordPolicy";
import SignupPromotionBanner from "@/components/auth/SignupPromotionBanner";
import { useLoginSecurity } from "@/hooks/useLoginSecurity";
import { REGISTRATION_ROLE_OPTIONS, toSignupRole, toProfileType } from "@/lib/registrationRoles";
import { LISTER_ROLES } from "@/lib/listerOnboarding";
import { Check } from "lucide-react";

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";

const Auth = () => {
  const { t } = useTranslation();
  const { signIn, signUp, user } = useAuth();
  const navigate = useNavigate();
  const { toast } = useToast();
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showRegisterPassword, setShowRegisterPassword] = useState(false);

  // Login form state
  const [loginEmail, setLoginEmail] = useState("");
  const [loginPassword, setLoginPassword] = useState("");
  const [rememberMe, setRememberMe] = useState(false);

  // Progressive login security
  const {
    isLocked, lockoutRemaining, recordFailedAttempt, recordSuccess,
    logLoginActivity, isDisposableEmail, checkDisposableEmailDB,
    checkServerLockout, recordAttemptServer
  } = useLoginSecurity();

  // Register form state
  const [registerEmail, setRegisterEmail] = useState("");
  const [registerPassword, setRegisterPassword] = useState("");
  const [registerName, setRegisterName] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [registerPurpose, setRegisterPurpose] = useState<string>("");


  // Password reset state
  const [resetEmail, setResetEmail] = useState("");
  const [resetDialogOpen, setResetDialogOpen] = useState(false);
  const [resetLoading, setResetLoading] = useState(false);

  // Load remembered email on mount
  useEffect(() => {
    const rememberedEmail = localStorage.getItem('rememberEmail');
    if (rememberedEmail) {
      setLoginEmail(rememberedEmail);
      setRememberMe(true);
    }
  }, []);

  // No manual lockout countdown needed — useLoginSecurity handles it

  // If already authenticated, redirect to home
  if (user) {
    navigate("/");
    return null;
  }

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();

    // Server-side lockout check first
    if (isLocked) {
      toast({
        title: "Account temporarily locked",
        description: `Too many failed attempts. Please wait ${lockoutRemaining} seconds.`,
        variant: "destructive",
      });
      return;
    }

    setLoading(true);

    try {
      // Check server lockout before attempting login
      const lockCheck = await checkServerLockout(loginEmail);
      if (lockCheck.locked) {
        const mins = Math.ceil(lockCheck.remainingSeconds / 60);
        toast({
          title: "Account temporarily locked",
          description: `Too many failed attempts. Please wait ${mins} minute${mins > 1 ? 's' : ''}.`,
          variant: "destructive",
        });
        setLoading(false);
        return;
      }

      const { success, error } = await signIn(loginEmail, loginPassword);
      
      if (success) {
        recordSuccess();
        // Record success on server
        await recordAttemptServer(loginEmail, true, user?.id);
        
        if (rememberMe) {
          localStorage.setItem('rememberEmail', loginEmail);
        } else {
          localStorage.removeItem('rememberEmail');
        }
        
        toast({
          title: "Login successful!",
          description: "Welcome back to Astra Villa",
        });
        navigate("/");
      } else {
        const failureReason = error?.message || "Invalid credentials";
        // Record failure on server (handles lockout creation)
        const result = await recordAttemptServer(loginEmail, false, undefined, failureReason);

        if (result.locked) {
          toast({
            title: "Account temporarily locked",
            description: `Too many failed attempts. Please wait ${result.lockDurationMin} minute${(result.lockDurationMin || 0) > 1 ? 's' : ''}.`,
            variant: "destructive",
          });
        } else {
          toast({
            title: "Login failed",
            description: `${failureReason}. ${result.attemptsUntilLock ?? '?'} attempt${(result.attemptsUntilLock ?? 0) !== 1 ? 's' : ''} remaining.`,
            variant: "destructive",
          });
        }
      }
    } catch (error: any) {
      toast({
        title: "Error",
        description: error?.message || "An error occurred during login",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const handlePasswordReset = async (e: React.FormEvent) => {
    e.preventDefault();
    setResetLoading(true);

    try {
      const { error } = await supabase.auth.resetPasswordForEmail(resetEmail, {
        redirectTo: `${window.location.origin}/reset-password`,
      });

      if (error) {
        toast({
          title: "Reset failed",
          description: error.message,
          variant: "destructive",
        });
      } else {
        toast({
          title: "Reset email sent!",
          description: "Check your inbox for password reset instructions",
        });
        setResetDialogOpen(false);
        setResetEmail("");
      }
    } catch (error: any) {
      toast({
        title: "Error",
        description: error?.message || "An error occurred",
        variant: "destructive",
      });
    } finally {
      setResetLoading(false);
    }
  };

  const handleSocialLogin = async (provider: 'google' | 'facebook') => {
    try {
      const { error } = await supabase.auth.signInWithOAuth({
        provider,
        options: {
          redirectTo: `${window.location.origin}/`,
        }
      });

      if (error) {
        toast({
          title: "Login failed",
          description: error.message,
          variant: "destructive",
        });
      }
    } catch (error: any) {
      toast({
        title: "Error",
        description: error?.message || "An error occurred during social login",
        variant: "destructive",
      });
    }
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!registerPurpose) {
      toast({
        title: t('auth.selectPurposeTitle', 'Select an account purpose'),
        description: t('auth.selectPurposeDesc', 'Tell us what you are joining ASTRA Villa for.'),
        variant: "destructive",
      });
      return;
    }



    // Email validation
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(registerEmail)) {
      toast({
        title: "Invalid email",
        description: "Please enter a valid email address",
        variant: "destructive",
      });
      return;
    }

    // Disposable email check (client-side fast)
    if (isDisposableEmail(registerEmail)) {
      toast({
        title: "Registration blocked",
        description: "Disposable email addresses are not allowed. Please use a permanent email.",
        variant: "destructive",
      });
      return;
    }

    // Async disposable email check (database)
    const isDisposable = await checkDisposableEmailDB(registerEmail);
    if (isDisposable) {
      toast({
        title: "Registration blocked",
        description: "This email domain is not accepted. Please use a valid email provider.",
        variant: "destructive",
      });
      return;
    }

    // Password validation
    if (registerPassword !== confirmPassword) {
      toast({
        title: "Passwords don't match",
        description: "Please make sure your passwords match",
        variant: "destructive",
      });
      return;
    }

    // Shared policy: length, complexity, weak-password list, no name/email.
    const passwordError = getPasswordError(registerPassword, { email: registerEmail, name: registerName });
    if (passwordError) {
      toast({
        title: "Password too weak",
        description: passwordError,
        variant: "destructive",
      });
      return;
    }

    setLoading(true);

    try {
      const { success, error } = await signUp(
        registerEmail,
        registerPassword,
        registerName,
        toSignupRole(registerPurpose),
      );

      if (success) {
        // Best-effort: mirror the selection on the profile (role itself is set
        // server-side by the signup trigger from auth metadata).
        try {
          const { data: { user: newUser } } = await supabase.auth.getUser();
          if (newUser) {
            await supabase
              .from('profiles')
              .update({ profile_type: toProfileType(registerPurpose) as any })
              .eq('id', newUser.id);
          }
        } catch (profileErr) {
          console.warn('profile_type update skipped', profileErr);
        }

        toast({
          title: "Registration successful!",
          description: "Please check your email to verify your account before logging in.",
        });
      } else {

        toast({
          title: "Registration failed",
          description: error?.message || "Unable to create account",
          variant: "destructive",
        });
      }
    } catch (error: any) {
      toast({
        title: "Error",
        description: error?.message || "An error occurred during registration",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };


  return (
    <div className="min-h-dvh flex items-center justify-center bg-gradient-to-br from-gold-primary/5 via-background to-accent/5 px-4 py-12">
      <SEOHead
        title={t('seo.auth.title')}
        description={t('seo.auth.description')}
        noIndex={true}
      />
      <Card className="w-full max-w-md shadow-xl border-gold-primary/15 bg-primary-foreground/5 backdrop-blur-2xl">
        <CardHeader className="text-center pb-4">
          <CardTitle className="text-3xl font-bold bg-gradient-to-r from-gold-primary to-gold-primary/70 bg-clip-text text-transparent">
            Astra Villa
          </CardTitle>
          <CardDescription>
            {t('authModal.orDivider', 'Login or create an account to continue')}
          </CardDescription>
        </CardHeader>
        <CardContent>
          {/* Signup Promotion Banner */}
          <SignupPromotionBanner onSignupClick={() => {
            const tabTrigger = document.querySelector('[value="register"]') as HTMLButtonElement;
            tabTrigger?.click();
          }} />
          
          <Tabs defaultValue="login" className="w-full">
            <TabsList className="grid w-full grid-cols-2 bg-primary-foreground/5 rounded-lg border border-gold-primary/10">
               <TabsTrigger value="login" className="rounded-md data-[state=active]:bg-gold-primary data-[state=active]:text-background">{t('authModal.login')}</TabsTrigger>
               <TabsTrigger value="register" className="rounded-md data-[state=active]:bg-gold-primary data-[state=active]:text-background">{t('authModal.register')}</TabsTrigger>
            </TabsList>

            <TabsContent value="login" className="space-y-4 mt-4">
              {/* Social Login Buttons */}
              <div className="space-y-3">
                <Button
                  type="button"
                  variant="outline"
                  className="w-full h-11 rounded-lg border-gold-primary/15 hover:bg-gold-primary/10 hover:border-gold-primary/30 transition-colors"
                  onClick={() => handleSocialLogin('google')}
                >
                  <svg className="mr-2 h-4 w-4" viewBox="0 0 24 24">
                    <path fill="currentColor" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
                    <path fill="currentColor" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
                    <path fill="currentColor" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" />
                    <path fill="currentColor" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" />
                  </svg>
                  {t('authModal.googleLogin')}
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  className="w-full h-11 rounded-lg border-gold-primary/15 hover:bg-gold-primary/10 hover:border-gold-primary/30 transition-colors"
                  onClick={() => handleSocialLogin('facebook')}
                >
                  <svg className="mr-2 h-4 w-4" fill="currentColor" viewBox="0 0 24 24">
                    <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z"/>
                  </svg>
                  {t('auth.orContinueWith', 'Continue with Facebook')}
                </Button>
              </div>

              <div className="relative">
                <div className="absolute inset-0 flex items-center">
                  <Separator className="w-full" />
                </div>
                <div className="relative flex justify-center text-xs uppercase">
                  <span className="bg-background px-2 text-muted-foreground">
                    {t('authModal.orDivider')}
                  </span>
                </div>
              </div>

              <form onSubmit={handleLogin} className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="login-email">{t('authModal.email')}</Label>
                  <Input
                    id="login-email"
                    type="email"
                    value={loginEmail}
                    onChange={(e) => setLoginEmail(e.target.value)}
                    placeholder="your@email.com"
                    className="h-11 rounded-lg border-gold-primary/15 focus:border-gold-primary/40 focus:ring-2 focus:ring-gold-primary/15 transition-colors"
                    required
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="login-password">{t('authModal.password')}</Label>
                  <div className="relative">
                    <Input
                      id="login-password"
                      type={showPassword ? "text" : "password"}
                      value={loginPassword}
                      onChange={(e) => setLoginPassword(e.target.value)}
                      placeholder="••••••••"
                      className="h-11 rounded-lg border-gold-primary/15 focus:border-gold-primary/40 focus:ring-2 focus:ring-gold-primary/15 pr-10 transition-colors"
                      required
                    />
                    <Button
                      type="button" variant="ghost" size="icon"
                      aria-label={showPassword ? t('authModal.hidePassword', 'Hide password') : t('authModal.showPassword', 'Show password')}
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-0 top-1/2 -translate-y-1/2 min-h-11 min-w-11 text-muted-foreground hover:text-foreground"
                    >
                      {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                    </Button>
                  </div>
                </div>

                {/* Remember me & Forgot password */}
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-2">
                    <Checkbox 
                      id="remember-me" 
                      checked={rememberMe}
                      onCheckedChange={(checked) => setRememberMe(checked as boolean)}
                    />
                    <Label htmlFor="remember-me" className="text-sm font-normal cursor-pointer">
                       {t('authModal.rememberMe')}
                    </Label>
                  </div>
                  
                  <Dialog open={resetDialogOpen} onOpenChange={setResetDialogOpen}>
                    <DialogTrigger asChild>
                      <Button variant="link" className="px-0 h-auto text-sm text-gold-primary hover:text-gold-primary/80">
                        {t('authModal.forgotPassword')}
                      </Button>
                    </DialogTrigger>
                    <DialogContent className="sm:max-w-md">
                      <DialogHeader>
                        <DialogTitle className="flex items-center gap-2">
                          <KeyRound className="h-5 w-5" />
                           {t('authModal.resetPassword')}
                         </DialogTitle>
                         <DialogDescription>
                           {t('authModal.resetDescription')}
                         </DialogDescription>
                      </DialogHeader>
                      <form onSubmit={handlePasswordReset} className="space-y-4 mt-4">
                        <div className="space-y-2">
                          <Label htmlFor="reset-email">{t('authModal.email')}</Label>
                          <Input
                            id="reset-email"
                            type="email"
                            value={resetEmail}
                            onChange={(e) => setResetEmail(e.target.value)}
                            placeholder="your@email.com"
                            required
                          />
                          <EmailValidationIndicator email={resetEmail} />
                        </div>
                        <Button type="submit" className="w-full" disabled={resetLoading}>
                          {resetLoading ? t('common.loading') : t('authModal.sendResetLink')}
                        </Button>
                      </form>
                    </DialogContent>
                  </Dialog>
                </div>

                <Button
                  type="submit"
                  className="w-full h-11 rounded-lg bg-gradient-to-r from-gold-primary to-gold-primary/80 hover:opacity-90 text-background font-semibold shadow-md shadow-gold-primary/20 hover:shadow-lg hover:shadow-gold-primary/30 transition-all"
                  disabled={loading}
                >
                  {loading ? t('authModal.signingIn') : t('authModal.loginBtn')}
                </Button>
              </form>
            </TabsContent>

            <TabsContent value="register" className="space-y-4 mt-4">
              {/* Step 1 — account purpose (role) */}
              <div className="space-y-3">
                <div>
                  <h2 className="text-base font-semibold text-foreground">
                    {t('auth.rolePickerTitle', 'What are you joining ASTRA Villa for?')}
                  </h2>
                  <p className="text-xs text-muted-foreground mt-1">
                    {t('auth.rolePickerSubtitle', 'Choose your main account purpose. You can add more roles later in Profile settings.')}
                  </p>
                </div>
                <div role="radiogroup" aria-label={t('auth.rolePickerTitle', 'What are you joining ASTRA Villa for?')} className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {REGISTRATION_ROLE_OPTIONS.map((opt) => {
                    const active = registerPurpose === opt.value;
                    const Icon = opt.icon;
                    return (
                      <button
                        key={opt.value}
                        type="button"
                        role="radio"
                        aria-checked={active}
                        onClick={() => setRegisterPurpose(opt.value)}
                        className={`text-left rounded-xl border p-3 min-h-[44px] transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-gold-primary/50 ${
                          active
                            ? 'border-gold-primary bg-gold-primary/10'
                            : 'border-gold-primary/15 hover:border-gold-primary/40 hover:bg-gold-primary/5'
                        }`}
                      >
                        <span className="flex items-center gap-2">
                          <span className={`h-7 w-7 rounded-md flex items-center justify-center ${active ? 'bg-gold-primary text-background' : 'bg-muted text-muted-foreground'}`}>
                            <Icon className="h-3.5 w-3.5" />
                          </span>
                          <span className="text-[13px] font-semibold text-foreground">{opt.label}</span>
                          {active && <Check className="ml-auto h-4 w-4 text-gold-primary" />}
                        </span>
                        <span className="mt-1.5 block text-[11px] leading-snug text-muted-foreground">{opt.description}</span>
                      </button>
                    );
                  })}
                </div>
                {(LISTER_ROLES as readonly string[]).includes(registerPurpose) && (
                  <p role="note" className="mt-2 rounded-lg border border-gold-primary/30 bg-gold-primary/5 p-2.5 text-[11px] leading-snug text-muted-foreground">
                    {t('listerOnboarding.signupHint')}
                  </p>
                )}
              </div>

              {/* Social Registration Buttons */}
              <div className="space-y-3">

                <Button
                  type="button"
                  variant="outline"
                  className="w-full h-11 rounded-lg border-gold-primary/15 hover:bg-gold-primary/10 hover:border-gold-primary/30 transition-colors"
                  onClick={() => handleSocialLogin('google')}
                >
                  <svg className="mr-2 h-4 w-4" viewBox="0 0 24 24">
                    <path fill="currentColor" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
                    <path fill="currentColor" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
                    <path fill="currentColor" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" />
                    <path fill="currentColor" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" />
                  </svg>
                  {t('authModal.googleLogin', 'Sign up with Google')}
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  className="w-full h-11 rounded-lg border-gold-primary/15 hover:bg-gold-primary/10 hover:border-gold-primary/30 transition-colors"
                  onClick={() => handleSocialLogin('facebook')}
                >
                  <svg className="mr-2 h-4 w-4" fill="currentColor" viewBox="0 0 24 24">
                    <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z"/>
                  </svg>
                  {t('auth.orContinueWith', 'Sign up with Facebook')}
                </Button>
              </div>

              <div className="relative">
                <div className="absolute inset-0 flex items-center">
                  <Separator className="w-full" />
                </div>
                <div className="relative flex justify-center text-xs uppercase">
                  <span className="bg-background px-2 text-muted-foreground">
                    Or {t('authModal.register').toLowerCase()} with email
                  </span>
                </div>
              </div>

              <form onSubmit={handleRegister} className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="register-name">{t('authModal.fullName')}</Label>
                  <Input
                    id="register-name"
                    type="text"
                    value={registerName}
                    onChange={(e) => setRegisterName(e.target.value)}
                    placeholder="John Doe"
                    className="h-11 rounded-lg border-gold-primary/15 focus:border-gold-primary/40 focus:ring-2 focus:ring-gold-primary/15 transition-colors"
                    required
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="register-email">{t('authModal.email')}</Label>
                  <Input
                    id="register-email"
                    type="email"
                    value={registerEmail}
                    onChange={(e) => setRegisterEmail(e.target.value)}
                    placeholder="your@email.com"
                    className="h-11 rounded-lg border-gold-primary/15 focus:border-gold-primary/40 focus:ring-2 focus:ring-gold-primary/15 transition-colors"
                    required
                  />
                  <EmailValidationIndicator email={registerEmail} />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="register-password">{t('authModal.password')}</Label>
                  <div className="relative">
                    <Input
                      id="register-password"
                      type={showRegisterPassword ? "text" : "password"}
                      value={registerPassword}
                      onChange={(e) => setRegisterPassword(e.target.value)}
                      placeholder="••••••••"
                      className="h-11 rounded-lg border-gold-primary/15 focus:border-gold-primary/40 focus:ring-2 focus:ring-gold-primary/15 pr-10 transition-colors"
                      required
                    />
                    <Button
                      type="button" variant="ghost" size="icon"
                      aria-label={showRegisterPassword ? t('authModal.hidePassword', 'Hide password') : t('authModal.showPassword', 'Show password')}
                      onClick={() => setShowRegisterPassword(!showRegisterPassword)}
                      className="absolute right-0 top-1/2 -translate-y-1/2 min-h-11 min-w-11 text-muted-foreground hover:text-foreground"
                    >
                      {showRegisterPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                    </Button>
                  </div>
                  <PasswordStrengthBar password={registerPassword} email={registerEmail} name={registerName} />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="confirm-password">{t('authModal.confirmPassword')}</Label>
                  <Input
                    id="confirm-password"
                    type={showRegisterPassword ? "text" : "password"}
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="••••••••"
                    className="h-11 rounded-lg border-gold-primary/15 focus:border-gold-primary/40 focus:ring-2 focus:ring-gold-primary/15 transition-colors"
                    required
                  />
                  {confirmPassword && registerPassword !== confirmPassword && (
                    <p className="text-xs text-destructive mt-1">{t('authModal.passwordsDontMatch')}</p>
                  )}
                  {confirmPassword && registerPassword === confirmPassword && confirmPassword.length > 0 && (
                    <p className="text-xs text-chart-1 mt-1">✓ Passwords match</p>
                  )}
                </div>
                <Button
                  type="submit"
                  className="w-full h-11 rounded-lg bg-gradient-to-r from-gold-primary to-gold-primary/80 hover:opacity-90 text-background font-semibold shadow-md shadow-gold-primary/20 hover:shadow-lg hover:shadow-gold-primary/30 transition-all"
                  disabled={loading}
                >
                  {loading ? t('authModal.creatingAccount') : t('authModal.registerBtn')}
                </Button>
              </form>
            </TabsContent>
          </Tabs>
        </CardContent>
      </Card>
    </div>
  );
};

export default Auth;
