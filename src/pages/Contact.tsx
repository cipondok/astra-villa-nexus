import { useState, useRef } from "react";
import { useNavigate } from "react-router-dom";
import {
  ArrowLeft,
  Send,
  CheckCircle,
  LifeBuoy,
  MessageCircle,
  Home,
  TrendingUp,
  ScrollText,
  Store,
  Settings,
  Ticket,
  History,
  Search,
  Bot,
  UserCheck,
  Eye,
  ShieldCheck,
  Calculator,
  Briefcase,
  FileSearch,
  FileBadge,
  Building2,
  ClipboardCheck,
  LayoutDashboard,
  KeyRound,
  LogIn,
  CreditCard,
  Paperclip,
  Sparkles,
  X,
  Lock,
} from "lucide-react";

import { SEOHead } from "@/components/SEOHead";
import EnhancedNavigation from "@/components/navigation/EnhancedNavigation";
import { supabase } from "@/integrations/supabase/client";
import { useTranslation } from "@/i18n/useTranslation";
import { useAuth } from "@/contexts/AuthContext";
import { useToast } from "@/hooks/use-toast";

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";

import { supportIntakeSchema, supportEmailDraft } from "@/lib/supportIntake";
import type { TicketCategory } from "@/components/support/types";

type SupportCategoryKey =
  | "general_inquiry"
  | "technical_support"
  | "account_issue"
  | "payment_issue"
  | "complaint"
  | "suggestion"
  | "other";

type ActionItem = {
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  onClick: () => void;
};

const Contact = () => {
  const { language, setLanguage } = useTranslation();
  const navigate = useNavigate();
  const { toast } = useToast();
  const { user } = useAuth();

  const [isSubmitting, setIsSubmitting] = useState(false);
  const submittingRef = useRef(false);
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [attachment, setAttachment] = useState<File | null>(null);
  const [formData, setFormData] = useState({
    name: "",
    email: "",
    phone: "",
    subject: "",
    category: "general_inquiry" as SupportCategoryKey,
    message: "",
  });

  const toggleLanguage = () => setLanguage(language === "en" ? "id" : "en");

  const handleInputChange = (field: keyof typeof formData, value: string) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
  };

  const presetForm = (
    category: SupportCategoryKey,
    subject: string,
  ) => {
    setFormData((prev) => ({ ...prev, category, subject }));
    document
      .getElementById("support-form")
      ?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const openLiveChat = () => {
    window.dispatchEvent(new CustomEvent("astra:open-support-chat"));
    toast({
      title: "Live Chat",
      description:
        "Connecting you to the ASTRA Villa AI assistant — human support availability is not guaranteed.",
    });
  };

  const goToTickets = () => {
    if (!user) {
      toast({
        title: "Sign in required",
        description: "Please sign in to view and manage your support tickets.",
      });
      navigate("/auth");
      return;
    }
    navigate("/profile");
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submittingRef.current) return;
    const validated = supportIntakeSchema.safeParse(formData);
    if (!validated.success) {
      toast({ title: "Please check your details", description: "Enter a valid name, email, subject and a message of 10–5000 characters.", variant: "destructive" });
      return;
    }
    if (!user?.id) {
      window.location.href = supportEmailDraft(validated.data);
      toast({ title: "Email draft opened", description: "Send the message from your email app to cs@astravilla.com. It has not been submitted here." });
      return;
    }
    submittingRef.current = true;
    setIsSubmitting(true);
    try {
      const input = validated.data;
      const { error } = await supabase.from("support_tickets").insert({
        user_id: user.id, category: input.category as TicketCategory,
        subject: input.subject, description: input.message, priority: "normal",
        metadata: { source: "contact_page", contact_name: input.name, contact_email: input.email, contact_phone: input.phone },
      });
      if (error) throw error;
      setIsSubmitted(true);
      toast({ title: "Support request received", description: "Your request was saved for administrator review. Email delivery is not currently configured." });
    } catch {
      toast({ title: "Could not submit", description: "Please try again, or email cs@astravilla.com.", variant: "destructive" });
    } finally { submittingRef.current = false; setIsSubmitting(false); }
  };

  const supportGroups: {
    title: string;
    description: string;
    icon: React.ComponentType<{ className?: string }>;
    items: ActionItem[];
  }[] = [
    {
      title: "Customer Support Center",
      description: "Open, track and manage your support tickets.",
      icon: LifeBuoy,
      items: [
        {
          label: "Open Support Ticket",
          icon: Ticket,
          onClick: () => presetForm("general_inquiry", "New support ticket"),
        },
        { label: "Track Existing Tickets", icon: Search, onClick: goToTickets },
        { label: "View Ticket History", icon: History, onClick: goToTickets },
      ],
    },
    {
      title: "Live Chat",
      description: "AI-first response, human escalation when needed.",
      icon: MessageCircle,
      items: [
        { label: "Connect to ASTRA Villa Support", icon: MessageCircle, onClick: openLiveChat },
        { label: "AI Assistant First Response", icon: Bot, onClick: openLiveChat },
        { label: "Human Support Escalation", icon: UserCheck, onClick: openLiveChat },
      ],
    },
    {
      title: "Property Assistance",
      description: "Inquiries, viewings and listing verification.",
      icon: Home,
      items: [
        {
          label: "Property Inquiry",
          icon: Home,
          onClick: () => presetForm("general_inquiry", "Property inquiry"),
        },
        {
          label: "Viewing Request",
          icon: Eye,
          onClick: () => presetForm("general_inquiry", "Property viewing request"),
        },
        {
          label: "Property Verification Request",
          icon: ShieldCheck,
          onClick: () => presetForm("general_inquiry", "Property verification request"),
        },
      ],
    },
    {
      title: "Investment Assistance",
      description: "Consultation, ROI analysis and investor support.",
      icon: TrendingUp,
      items: [
        {
          label: "Investment Consultation",
          icon: TrendingUp,
          onClick: () => presetForm("general_inquiry", "Investment consultation"),
        },
        {
          label: "ROI Analysis Request",
          icon: Calculator,
          onClick: () => presetForm("general_inquiry", "ROI analysis request"),
        },
        {
          label: "Investor Support",
          icon: Briefcase,
          onClick: () => presetForm("general_inquiry", "Investor support"),
        },
      ],
    },
    {
      title: "Legal & Documentation",
      description: "Due diligence, ownership and PMA support.",
      icon: ScrollText,
      items: [
        {
          label: "Due Diligence Request",
          icon: FileSearch,
          onClick: () => presetForm("general_inquiry", "Due diligence request"),
        },
        {
          label: "Ownership Verification",
          icon: FileBadge,
          onClick: () => presetForm("general_inquiry", "Ownership verification"),
        },
        {
          label: "PMA Support",
          icon: ScrollText,
          onClick: () => presetForm("general_inquiry", "PMA support"),
        },
      ],
    },
    {
      title: "Vendor Support",
      description: "Registration, verification and dashboard help.",
      icon: Store,
      items: [
        {
          label: "Vendor Registration",
          icon: Building2,
          onClick: () => presetForm("general_inquiry", "Vendor registration"),
        },
        {
          label: "Vendor Verification",
          icon: ClipboardCheck,
          onClick: () => presetForm("general_inquiry", "Vendor verification"),
        },
        {
          label: "Vendor Dashboard Support",
          icon: LayoutDashboard,
          onClick: () => presetForm("technical_support", "Vendor dashboard support"),
        },
      ],
    },
    {
      title: "Technical Support",
      description: "Account, login, platform and billing.",
      icon: Settings,
      items: [
        {
          label: "Account Issues",
          icon: KeyRound,
          onClick: () => presetForm("account_issue", "Account issue"),
        },
        {
          label: "Login Problems",
          icon: LogIn,
          onClick: () => presetForm("account_issue", "Login problem"),
        },
        {
          label: "Platform Support",
          icon: Settings,
          onClick: () => presetForm("technical_support", "Platform support"),
        },
        {
          label: "Billing Support",
          icon: CreditCard,
          onClick: () => presetForm("payment_issue", "Billing support"),
        },
      ],
    },
  ];

  const ticketStatuses = [
    { label: "Open", tone: "bg-muted text-foreground border-border" },
    { label: "In Review", tone: "bg-muted text-foreground border-border" },
    { label: "Awaiting Customer", tone: "bg-muted text-foreground border-border" },
    { label: "Resolved", tone: "bg-muted text-foreground border-border" },
    { label: "Closed", tone: "bg-muted text-muted-foreground border-border" },
  ];

  const categoryOptions: { value: SupportCategoryKey; label: string }[] = [
    { value: "general_inquiry", label: "General Inquiry" },
    { value: "technical_support", label: "Technical Support" },
    { value: "account_issue", label: "Account / Login" },
    { value: "payment_issue", label: "Billing / Payment" },
    { value: "complaint", label: "Complaint" },
    { value: "suggestion", label: "Suggestion" },
    { value: "other", label: "Other" },
  ];

  return (
    <div className="min-h-screen bg-background">
      <SEOHead
        title="Contact ASTRA Villa Support Center"
        description="Contact ASTRA Villa about your account or property listing. Signed-in users can open a support ticket; visitors can draft an email to cs@astravilla.com."
      />
      <EnhancedNavigation language={language} onLanguageToggle={toggleLanguage} />

      {/* Hero */}
      <section className="relative pt-24 pb-12 px-4 sm:px-6 lg:px-8 overflow-hidden">
        <div
          className="absolute inset-0 -z-10 opacity-60"
          style={{
            background:
              "radial-gradient(60% 50% at 50% 0%, hsl(var(--primary) / 0.15), transparent 70%)",
          }}
        />
        <div className="max-w-6xl mx-auto">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => navigate(-1)}
            className="mb-4 -ml-2 h-8"
          >
            <ArrowLeft className="h-4 w-4 mr-1" />
            Back
          </Button>
          <div className="text-center max-w-3xl mx-auto">
            <Badge variant="outline" className="mb-4 border-primary/40 text-primary">
              <Sparkles className="h-3 w-3 mr-1" />
              Enterprise Support Center
            </Badge>
            <h1 className="text-3xl sm:text-4xl md:text-5xl font-semibold tracking-tight text-foreground">
              Contact ASTRA Villa
            </h1>
            <p className="mt-4 text-sm sm:text-base text-muted-foreground">
              Our team is here to help with property, investment, legal, finance,
              management and platform support.
            </p>
            <div className="mt-6 flex flex-wrap justify-center gap-2">
              <Button onClick={openLiveChat} className="h-10">
                <MessageCircle className="h-4 w-4 mr-2" />
                Start Live Chat
              </Button>
              <Button
                variant="outline"
                className="h-10"
                onClick={() => presetForm("general_inquiry", "New support ticket")}
              >
                <Ticket className="h-4 w-4 mr-2" />
                Open Ticket
              </Button>
              <Button variant="ghost" className="h-10" onClick={goToTickets}>
                <History className="h-4 w-4 mr-2" />
                My Tickets
              </Button>
            </div>
          </div>
        </div>
      </section>

      {/* Support Groups */}
      <section className="px-4 sm:px-6 lg:px-8 pb-12">
        <div className="max-w-6xl mx-auto grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {supportGroups.map((group) => {
            const GroupIcon = group.icon;
            return (
              <Card
                key={group.title}
                className="relative overflow-hidden border-border/60 bg-card/60 backdrop-blur-md hover:border-primary/40 transition-colors"
              >
                <CardHeader className="p-5 pb-3">
                  <div className="flex items-center gap-3">
                    <div className="h-10 w-10 rounded-xl bg-primary/10 border border-primary/20 flex items-center justify-center">
                      <GroupIcon className="h-5 w-5 text-primary" />
                    </div>
                    <div>
                      <CardTitle className="text-base">{group.title}</CardTitle>
                      <CardDescription className="text-xs">
                        {group.description}
                      </CardDescription>
                    </div>
                  </div>
                </CardHeader>
                <CardContent className="p-5 pt-0 space-y-1.5">
                  {group.items.map((item) => {
                    const ItemIcon = item.icon;
                    return (
                      <button
                        key={item.label}
                        type="button"
                        onClick={item.onClick}
                        className="w-full flex items-center gap-2 text-left text-sm px-3 py-2 rounded-lg border border-transparent hover:border-primary/30 hover:bg-primary/5 transition-colors text-foreground/90"
                      >
                        <ItemIcon className="h-4 w-4 text-primary shrink-0" />
                        <span className="truncate">{item.label}</span>
                      </button>
                    );
                  })}
                </CardContent>
              </Card>
            );
          })}
        </div>
      </section>

      {/* Contact Form + Sidebar */}
      <section id="support-form" className="px-4 sm:px-6 lg:px-8 pb-16">
        <div className="max-w-6xl mx-auto grid lg:grid-cols-3 gap-6">
          <Card className="lg:col-span-2 border-border/60 bg-card/60 backdrop-blur-md">
            <CardHeader className="p-5">
              <CardTitle className="flex items-center gap-2 text-lg">
                <Send className="h-5 w-5 text-primary" />
                Submit to Support Center
              </CardTitle>
              <CardDescription className="text-xs">
                Signed-in requests are saved for administrator review. Visitors can open an email draft to cs@astravilla.com.
              </CardDescription>
            </CardHeader>
            <CardContent className="p-5 pt-0">
              {isSubmitted ? (
                <div className="flex flex-col items-center justify-center py-12 text-center">
                  <div className="w-14 h-14 rounded-full bg-primary/10 border border-primary/20 flex items-center justify-center mb-4">
                    <CheckCircle className="h-7 w-7 text-primary" />
                  </div>
                  <h3 className="text-base font-semibold">Request received</h3>
                  <p className="text-sm text-muted-foreground mt-1 max-w-sm">
                    Your support request has been logged in the ASTRA Villa Support Center.
                    {user
                      ? " Contact cs@astravilla.com for updates."
                      : ""}
                  </p>
                </div>
              ) : (
                <form onSubmit={handleSubmit} className="space-y-4">
                  <div className="grid sm:grid-cols-2 gap-4">
                    <div className="space-y-1.5">
                      <Label htmlFor="name" className="text-xs">Full Name</Label>
                      <Input
                        id="name"
                        maxLength={200}
                        value={formData.name}
                        onChange={(e) => handleInputChange("name", e.target.value)}
                        required
                        className="h-10"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label htmlFor="email" className="text-xs">Email</Label>
                      <Input
                        id="email"
                        maxLength={254}
                        type="email"
                        value={formData.email}
                        onChange={(e) => handleInputChange("email", e.target.value)}
                        required
                        className="h-10"
                      />
                    </div>
                  </div>
                  <div className="grid sm:grid-cols-2 gap-4">
                    <div className="space-y-1.5">
                      <Label htmlFor="phone" className="text-xs">Phone Number</Label>
                      <Input
                        id="phone"
                        maxLength={30}
                        type="tel"
                        value={formData.phone}
                        onChange={(e) => handleInputChange("phone", e.target.value)}
                        className="h-10"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label htmlFor="category" className="text-xs">Category</Label>
                      <Select
                        value={formData.category}
                        onValueChange={(value) =>
                          handleInputChange("category", value)
                        }
                      >
                        <SelectTrigger id="category" className="min-h-11">
                          <SelectValue placeholder="Select category" />
                        </SelectTrigger>
                        <SelectContent>
                          {categoryOptions.map((opt) => (
                            <SelectItem key={opt.value} value={opt.value}>
                              {opt.label}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="subject" className="text-xs">Subject</Label>
                    <Input
                      id="subject"
                        maxLength={200}
                      value={formData.subject}
                      onChange={(e) => handleInputChange("subject", e.target.value)}
                      required
                      className="h-10"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="message" className="text-xs">Message</Label>
                    <Textarea
                      id="message"
                        maxLength={5000}
                      value={formData.message}
                      onChange={(e) => handleInputChange("message", e.target.value)}
                      required
                      rows={5}
                      className="resize-none"
                    />
                  </div>

                  <p className="text-xs text-muted-foreground">Attachments are not available here. Do not send sensitive identity documents.</p>

                  <Button
                    type="submit"
                    className="w-full h-11"
                    disabled={isSubmitting}
                  >
                    {isSubmitting ? (
                      <>
                        <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-current mr-2" />
                        Submitting…
                      </>
                    ) : (
                      <>
                        <Send className="h-4 w-4 mr-2" />
                        {user ? "Submit to Support Center" : "Open email draft"}
                      </>
                    )}
                  </Button>

                  <p className="text-[11px] text-muted-foreground flex items-center gap-1.5">
                    <Lock className="h-3 w-3" />
                    Submissions are routed into the ASTRA Villa Admin → Customer Support
                    Center when signed in. Email drafts are sent only when you send them in your email app.
                  </p>
                </form>
              )}
            </CardContent>
          </Card>

          {/* Sidebar */}
          <div className="space-y-4">
            <Card className="border-border/60 bg-card/60 backdrop-blur-md">
              <CardHeader className="p-5 pb-3">
                <CardTitle className="text-base flex items-center gap-2">
                  <LayoutDashboard className="h-4 w-4 text-primary" />
                  Account & Support
                </CardTitle>
                <CardDescription className="text-xs">
                  {user
                    ? "Submit a support request or contact cs@astravilla.com."
                    : "Sign in to submit a support request, or email cs@astravilla.com."}
                </CardDescription>
              </CardHeader>
              <CardContent className="p-5 pt-0 space-y-2">
                <Button
                  variant="outline"
                  className="w-full justify-start h-10"
                  onClick={goToTickets}
                >
                  <Ticket className="h-4 w-4 mr-2 text-primary" />
                  {user ? "Open account" : "Sign in"}
                </Button>
                <Button
                  variant="outline"
                  className="w-full justify-start h-10"
                  onClick={openLiveChat}
                >
                  <MessageCircle className="h-4 w-4 mr-2 text-primary" />
                  Chat with Support
                </Button>
              </CardContent>
            </Card>

            <Card className="border-border/60 bg-card/60 backdrop-blur-md">
              <CardHeader className="p-5 pb-3">
                <CardTitle className="text-base">Ticket Status</CardTitle>
                <CardDescription className="text-xs">
                  Every request moves through these stages.
                </CardDescription>
              </CardHeader>
              <CardContent className="p-5 pt-0 flex flex-wrap gap-2">
                {ticketStatuses.map((s) => (
                  <span
                    key={s.label}
                    className={`text-[11px] px-2 py-1 rounded-md border ${s.tone}`}
                  >
                    {s.label}
                  </span>
                ))}
              </CardContent>
            </Card>

            <Card className="border-border/60 bg-card/60 backdrop-blur-md">
              <CardHeader className="p-5 pb-3">
                <CardTitle className="text-base flex items-center gap-2">
                  <Bot className="h-4 w-4 text-primary" />
                  AI-Powered First Response
                </CardTitle>
              </CardHeader>
              <CardContent className="p-5 pt-0 text-xs text-muted-foreground space-y-2">
                <p>
                  The AI assistant may help with general questions. For account or listing issues, contact cs@astravilla.com; response times are not guaranteed.
                </p>
                <p>
                  Signed-in support requests are saved for administrator review. Visitor email drafts must be sent from your own email app.
                </p>
              </CardContent>
            </Card>
          </div>
        </div>
      </section>
    </div>
  );
};

export default Contact;
