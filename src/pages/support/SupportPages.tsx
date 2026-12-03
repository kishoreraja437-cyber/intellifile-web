import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  CheckCircle2,
  ExternalLink,
  HelpCircle,
  Info,
  Mail,
  MessageSquare,
  Send,
  Star,
} from 'lucide-react';
import { MainLayout } from '../../layouts/MainLayout';
import {
  Badge,
  Button,
  Card,
  SectionHeader,
  Select,
  TextArea,
  TextInput,
} from '../../components/ui';
import { supportService } from '../../services/supportService';
import { useAuthStore } from '../../store/AuthContext';
import { useToast } from '../../store/ToastContext';
import { APP_CONFIG } from '../../utilities/constants';
import { ROUTES } from '../../utilities/navigation';

const FAQ_ITEMS = [
  {
    q: 'How do High, Medium, and Low priorities map across Android and Web?',
    a: 'All IMPORTANT, NORMAL, and LOW records in your MySQL database render consistently as High, Medium, and Low across IntelliFile Web.',
  },
  {
    q: 'How does AI Document Insight work?',
    a: 'Uploading a PDF, Word, or PowerPoint file extracts its text and generates a 6-section summary (Overview, Main Topics, Key Points, Important Details, Terms, Conclusion).',
  },
  {
    q: 'Can I preview Word (.docx) and PowerPoint (.pptx) files online?',
    a: 'Yes. The Document Viewer calls LibreOffice conversion on the PHP backend or lets you inspect extracted document text and download the original file.',
  },
] as const;

export function SupportPage() {
  return (
    <MainLayout
      pageTitle="Help & Support"
      pageSubtitle="Frequently asked questions, support tickets, and product feedback"
    >
      <div className="space-y-6 max-w-4xl">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <Link to={ROUTES.SUPPORT_CONTACT}>
            <Card padding="lg" interactive className="flex items-start gap-4 h-full">
              <div className="w-11 h-11 rounded-xl bg-[var(--container)] text-[var(--primary-dark)] flex items-center justify-center shrink-0">
                <Mail className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-base font-bold text-[var(--text)]">Contact Support</h2>
                <p className="mt-1 text-xs sm:text-sm text-[var(--text-muted)]">
                  Submit a support inquiry or issue report directly to the IntelliFile team.
                </p>
              </div>
            </Card>
          </Link>

          <Link to={ROUTES.SUPPORT_FEEDBACK}>
            <Card padding="lg" interactive className="flex items-start gap-4 h-full">
              <div className="w-11 h-11 rounded-xl bg-[var(--container)] text-[var(--primary-dark)] flex items-center justify-center shrink-0">
                <MessageSquare className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-base font-bold text-[var(--text)]">Send Feedback</h2>
                <p className="mt-1 text-xs sm:text-sm text-[var(--text-muted)]">
                  Rate your workspace experience and share feature ideas.
                </p>
              </div>
            </Card>
          </Link>
        </div>

        <Card padding="lg" className="space-y-4">
          <SectionHeader
            title="Frequently Asked Questions"
            action={<HelpCircle className="w-5 h-5 text-[var(--primary)]" />}
          />
          <div className="divide-y divide-[var(--border)]">
            {FAQ_ITEMS.map((faq) => (
              <div key={faq.q} className="py-3.5 space-y-1">
                <p className="text-sm font-semibold text-[var(--text)]">{faq.q}</p>
                <p className="text-xs sm:text-sm text-[var(--text-muted)] leading-relaxed">
                  {faq.a}
                </p>
              </div>
            ))}
          </div>
        </Card>
      </div>
    </MainLayout>
  );
}

export function ContactSupportPage() {
  const { user } = useAuthStore();
  const { showToast } = useToast();

  const [name, setName] = useState(user?.full_name ?? '');
  const [email, setEmail] = useState(user?.email ?? '');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [ticketId, setTicketId] = useState<number | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const res = await supportService.submitContact({
        name: name.trim(),
        email: email.trim(),
        subject: subject.trim(),
        message: message.trim(),
      });
      setTicketId(res.ticketId ?? 1);
      showToast({ title: 'Support request sent', description: res.message, variant: 'success' });
    } catch (err) {
      showToast({
        title: 'Submission failed',
        description: err instanceof Error ? err.message : undefined,
        variant: 'danger',
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <MainLayout
      pageTitle="Contact Support"
      pageSubtitle="Submit a support ticket"
      backTo={{ label: 'Back to Help Center', to: ROUTES.SUPPORT }}
    >
      <Card padding="lg" className="max-w-xl">
        {ticketId ? (
          <div className="py-6 text-center space-y-4">
            <div className="w-12 h-12 mx-auto rounded-2xl bg-[var(--success-bg)] text-[var(--success)] flex items-center justify-center">
              <CheckCircle2 className="w-6 h-6" />
            </div>
            <h2 className="text-lg font-bold text-[var(--text)]">Support Ticket #{ticketId}</h2>
            <p className="text-sm text-[var(--text-muted)]">
              Your inquiry has been saved. Our team will follow up at <strong>{email}</strong>.
            </p>
            <div className="flex justify-center gap-2 pt-2">
              <Link to={ROUTES.SUPPORT}>
                <Button variant="secondary">Back to Help Center</Button>
              </Link>
              <Button onClick={() => setTicketId(null)}>Send Another</Button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <SectionHeader title="New Support Inquiry" />
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <TextInput
                label="Your Name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
              />
              <TextInput
                label="Email Address"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </div>
            <TextInput
              label="Subject"
              placeholder="Briefly describe your question"
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              required
            />
            <TextArea
              label="Message"
              rows={5}
              placeholder="Include steps or document details if relevant..."
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              required
            />
            <Button type="submit" loading={submitting} leftIcon={<Send className="w-4 h-4" />}>
              Submit Ticket
            </Button>
          </form>
        )}
      </Card>
    </MainLayout>
  );
}

export function FeedbackPage() {
  const { user } = useAuthStore();
  const { showToast } = useToast();

  const [rating, setRating] = useState(5);
  const [category, setCategory] = useState<'BUG' | 'IDEA' | 'EXPERIENCE'>('EXPERIENCE');
  const [feedbackText, setFeedbackText] = useState('');
  const [email, setEmail] = useState(user?.email ?? '');
  const [submitting, setSubmitting] = useState(false);
  const [sent, setSent] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const msg = await supportService.submitFeedback({
        rating,
        category,
        feedback_text: feedbackText.trim(),
        email: email.trim() || undefined,
      });
      setSent(true);
      showToast({ title: 'Feedback saved', description: msg, variant: 'success' });
    } catch (err) {
      showToast({
        title: 'Feedback failed',
        description: err instanceof Error ? err.message : undefined,
        variant: 'danger',
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <MainLayout
      pageTitle="Send Feedback"
      pageSubtitle="Help shape IntelliFile Web"
      backTo={{ label: 'Back to Help Center', to: ROUTES.SUPPORT }}
    >
      <Card padding="lg" className="max-w-xl">
        {sent ? (
          <div className="py-6 text-center space-y-4">
            <div className="w-12 h-12 mx-auto rounded-2xl bg-[var(--success-bg)] text-[var(--success)] flex items-center justify-center">
              <CheckCircle2 className="w-6 h-6" />
            </div>
            <h2 className="text-lg font-bold text-[var(--text)]">Thank you for your feedback!</h2>
            <p className="text-sm text-[var(--text-muted)]">
              Your {rating}-star {category.toLowerCase()} note was recorded in IntelliFile.
            </p>
            <Button
              onClick={() => {
                setSent(false);
                setFeedbackText('');
              }}
            >
              Submit More Feedback
            </Button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <SectionHeader title="Rate Your Experience" />

            <div className="space-y-1.5">
              <span className="block text-xs sm:text-sm font-semibold text-[var(--text)]">
                Overall Rating
              </span>
              <div className="flex items-center gap-2">
                {[1, 2, 3, 4, 5].map((star) => (
                  <button
                    key={star}
                    type="button"
                    onClick={() => setRating(star)}
                    className="p-1.5 rounded-lg hover:bg-[var(--container)]/60 transition-colors cursor-pointer"
                  >
                    <Star
                      className={`w-6 h-6 ${
                        star <= rating
                          ? 'fill-[#F59E0B] text-[#F59E0B]'
                          : 'text-[var(--border-strong)]'
                      }`}
                    />
                  </button>
                ))}
              </div>
            </div>

            <Select
              label="Category"
              value={category}
              onChange={(e) => setCategory(e.target.value as 'BUG' | 'IDEA' | 'EXPERIENCE')}
              options={[
                { value: 'EXPERIENCE', label: 'General Experience' },
                { value: 'IDEA', label: 'Feature Idea' },
                { value: 'BUG', label: 'Bug Report' },
              ]}
            />

            <TextInput
              label="Contact Email (Optional)"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />

            <TextArea
              label="Feedback Details"
              rows={4}
              placeholder="What worked well or what would you like improved?"
              value={feedbackText}
              onChange={(e) => setFeedbackText(e.target.value)}
              required
            />

            <Button type="submit" loading={submitting} leftIcon={<Send className="w-4 h-4" />}>
              Submit Feedback
            </Button>
          </form>
        )}
      </Card>
    </MainLayout>
  );
}

export function AboutPage() {
  return (
    <MainLayout
      pageTitle="About IntelliFile"
      pageSubtitle="Platform details and architecture"
      backTo={{ label: 'Back to Profile', to: ROUTES.PROFILE }}
    >
      <Card padding="lg" className="max-w-2xl space-y-5">
        <div className="flex items-center gap-4">
          <div className="w-14 h-14 rounded-2xl bg-[var(--container)]/75 border border-[var(--border)] flex items-center justify-center p-2">
            <img src="/assets/mainlogo.png" alt="IntelliFile" className="w-10 h-10 object-contain" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-lg font-bold text-[var(--text)]">{APP_CONFIG.appName} Web</h2>
              <Badge variant="aqua">v1.0.0</Badge>
            </div>
            <p className="text-xs sm:text-sm text-[var(--text-muted)]">
              React + TypeScript + Vite workspace connected to IntelliFile PHP & MySQL.
            </p>
          </div>
        </div>

        <div className="rounded-xl border border-[var(--border)] bg-[var(--surface-subtle)] p-4 space-y-2 text-xs text-[var(--text-muted)]">
          <div className="flex items-center gap-2 font-semibold text-[var(--text)]">
            <Info className="w-4 h-4 text-[var(--primary)]" />
            <span>Capabilities</span>
          </div>
          <p>
            High / Medium / Low priority workflow, Universal 6-Section AI Insights, LibreOffice Word & PowerPoint PDF preview, Duplicate File Detective, ZIP Archive Extractor, and 4-digit App Lock.
          </p>
        </div>

        <div className="flex flex-wrap gap-2.5">
          <Link to={ROUTES.SUPPORT}>
            <Button variant="secondary" size="sm">
              Help & Support
            </Button>
          </Link>
          <Link to={ROUTES.DESIGN_SYSTEM}>
            <Button variant="outline" size="sm" rightIcon={<ExternalLink className="w-3.5 h-3.5" />}>
              Design System UI Kit
            </Button>
          </Link>
        </div>
      </Card>
    </MainLayout>
  );
}
