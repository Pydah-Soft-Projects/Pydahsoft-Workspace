import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import Footer from '../../components/Footer/Footer';
import { ThemeToggle } from '@/components/theme-toggle';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import {
  ArrowRightIcon,
  ShieldCheckIcon,
  ZapIcon,
  CheckCircle2Icon,
  ScrollTextIcon,
  FolderKanbanIcon,
  ClockIcon,
  VideoIcon,
  ChartAreaIcon,
  MenuIcon,
  XIcon,
  MapPinIcon,
  PhoneIcon,
  MailIcon,
} from 'lucide-react';

const presenterImg = '/project_leadership_presenter.png';
const aboutImg = '/about_collaboration.jpg';

export default function Landing({ user }) {
  const navigate = useNavigate();
  const location = useLocation();
  const [activeNav, setActiveNav] = useState('home');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [contactFormSubmitted, setContactFormSubmitted] = useState(false);
  const [contactFormData, setContactFormData] = useState({
    name: '',
    email: '',
    subject: 'General Inquiry',
    message: '',
  });

  useEffect(() => {
    document.title = 'PydahSoft | Workspace Platform';
  }, []);

  const handleNavClick = (e, targetId) => {
    if (e) e.preventDefault();
    setMobileMenuOpen(false);
    setActiveNav(targetId);

    const element = document.getElementById(targetId);
    if (element) {
      const yOffset = -76;
      const y = element.getBoundingClientRect().top + window.pageYOffset + yOffset;
      window.scrollTo({ top: y, behavior: 'smooth' });
    }
    window.history.pushState(null, '', `#${targetId}`);
  };

  useEffect(() => {
    const sections = ['home', 'platform', 'modules', 'contact'];
    const handleScroll = () => {
      const scrollPosition = window.scrollY + 160;
      for (const sectionId of sections) {
        const el = document.getElementById(sectionId);
        if (el) {
          const top = el.offsetTop;
          const height = el.offsetHeight;
          if (scrollPosition >= top && scrollPosition < top + height) {
            setActiveNav(sectionId);
            break;
          }
        }
      }
    };
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  useEffect(() => {
    const pathSection = location.pathname.replace('/', '');
    const hashSection = window.location.hash.replace('#', '').replace('/', '');
    const validSections = ['home', 'platform', 'modules', 'contact'];
    const target = validSections.includes(pathSection)
      ? pathSection
      : validSections.includes(hashSection)
        ? hashSection
        : null;

    if (target) {
      setActiveNav(target);
      setTimeout(() => {
        const el = document.getElementById(target);
        if (el) {
          const y = el.getBoundingClientRect().top + window.pageYOffset - 76;
          window.scrollTo({ top: y, behavior: 'smooth' });
        }
      }, 100);
    }
  }, [location.pathname, location.hash]);

  const handleContactSubmit = (e) => {
    e.preventDefault();
    setContactFormSubmitted(true);
    setTimeout(() => {
      setContactFormSubmitted(false);
      setContactFormData({
        name: '',
        email: '',
        subject: 'General Inquiry',
        message: '',
      });
    }, 4000);
  };

  const navLinks = [
    { id: 'home', label: 'Home' },
    { id: 'platform', label: 'Architecture' },
    { id: 'modules', label: 'Modules' },
    { id: 'contact', label: 'Contact' },
  ];

  const rolePillars = [
    {
      icon: <ShieldCheckIcon className="size-5" />,
      title: 'Executive Oversight',
      desc: 'Define projects, form teams, monitor live completion health, and review organization-wide utilization.',
    },
    {
      icon: <ZapIcon className="size-5" />,
      title: 'Team Lead Delegation',
      desc: 'Structure projects into modules, assign daily work plans, and verify submitted deliverables.',
    },
    {
      icon: <CheckCircle2Icon className="size-5" />,
      title: 'Focused Execution',
      desc: 'Track active task time with pause/resume precision, log daily work updates, and submit deliverables.',
    },
    {
      icon: <ScrollTextIcon className="size-5" />,
      title: 'Immutable Audit Trail',
      desc: 'Every assignment, status transition, review decision, and time entry is recorded for full traceability.',
    },
  ];

  const workspaceCapabilities = [
    {
      icon: <FolderKanbanIcon className="size-5" />,
      badge: 'Lifecycle',
      title: 'Projects, Modules & Tasks',
      desc: 'Hierarchical progress roll-ups from individual tasks into project modules and executive milestones.',
    },
    {
      icon: <ClockIcon className="size-5" />,
      badge: 'Execution',
      title: 'Time Tracking & Daily Plans',
      desc: 'Built-in timers, daily team work plans, and structured bullet-point work update submissions.',
    },
    {
      icon: <VideoIcon className="size-5" />,
      badge: 'Collaboration',
      title: 'Video Meetings & Team Chat',
      desc: 'Instant and scheduled WebRTC video conference rooms alongside real-time direct and team messaging.',
    },
    {
      icon: <ChartAreaIcon className="size-5" />,
      badge: 'Intelligence',
      title: 'Performance & Executive Reports',
      desc: 'Automated KPI scoring across timeliness, efficiency, and approval quality with exportable reports.',
    },
  ];

  return (
    <main className="min-h-screen bg-background text-foreground pt-16 relative overflow-x-hidden">
      {/* Ambient Campo Glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed -top-40 right-0 h-[480px] w-[480px] rounded-full bg-[#00c5b5]/10 blur-[140px] -z-10"
      />

      {/* Sticky Top Navbar */}
      <header className="landing-header-sticky border-b border-border/80 bg-card/90 backdrop-blur-xl">
        <div className="h-[2.5px] w-full bg-gradient-to-r from-[#071c46] via-[#00c5b5] to-[#38bdf8]" />
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-10">
          <Link
            to="/"
            onClick={(e) => handleNavClick(e, 'home')}
            className="flex items-center gap-2.5"
            aria-label="PydahSoft home"
          >
            <img
              src="/pydahsoft_logo.png"
              alt="PydahSoft"
              className="h-9 sm:h-10 w-auto object-contain dark:brightness-110"
            />
          </Link>

          <nav className="hidden md:flex items-center gap-7 text-sm font-medium">
            {navLinks.map((link) => (
              <a
                key={link.id}
                href={`#${link.id}`}
                onClick={(e) => handleNavClick(e, link.id)}
                className={`transition-colors py-1 ${
                  activeNav === link.id
                    ? 'text-[#00c5b5] font-semibold'
                    : 'text-muted-foreground hover:text-foreground'
                }`}
              >
                {link.label}
              </a>
            ))}
          </nav>

          <div className="flex items-center gap-2">
            <ThemeToggle />

            {user ? (
              <Button
                size="sm"
                onClick={() => navigate('/dashboard')}
                className="h-8 gap-1.5 text-xs font-semibold"
              >
                <span>Open Workspace</span>
                <ArrowRightIcon className="size-3.5" />
              </Button>
            ) : (
              <Button
                size="sm"
                onClick={() => navigate('/login')}
                className="hidden sm:inline-flex h-8 gap-1.5 text-xs font-semibold"
              >
                <span>Sign In</span>
                <ArrowRightIcon className="size-3.5" />
              </Button>
            )}

            <Button
              variant="outline"
              size="icon"
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="md:hidden size-8"
              aria-label="Toggle Menu"
            >
              {mobileMenuOpen ? <XIcon className="size-4" /> : <MenuIcon className="size-4" />}
            </Button>
          </div>
        </div>

        {mobileMenuOpen && (
          <div className="md:hidden border-t border-border bg-background px-4 py-3 space-y-1 shadow-lg">
            {navLinks.map((link) => (
              <a
                key={link.id}
                href={`#${link.id}`}
                onClick={(e) => handleNavClick(e, link.id)}
                className={`block rounded-lg px-3 py-2 text-xs font-medium ${
                  activeNav === link.id
                    ? 'bg-accent text-accent-foreground font-semibold'
                    : 'text-muted-foreground hover:bg-muted'
                }`}
              >
                {link.label}
              </a>
            ))}
            {!user && (
              <Button
                size="sm"
                className="mt-2 w-full h-8 text-xs font-semibold"
                onClick={() => {
                  setMobileMenuOpen(false);
                  navigate('/login');
                }}
              >
                Sign In to Workspace
              </Button>
            )}
          </div>
        )}
      </header>

      {/* Hero Section */}
      <section
        id="home"
        className="mx-auto grid max-w-7xl items-center gap-10 px-4 py-12 sm:px-6 lg:grid-cols-12 lg:px-10 lg:py-20"
      >
        <div className="lg:col-span-7 space-y-6">
          <Badge
            variant="outline"
            className="border-[#00c5b5]/40 bg-[#00c5b5]/10 text-[#009e91] dark:text-[#19d6c6] px-3 py-1 text-xs font-semibold"
          >
            Unified Project, Task &amp; Performance Ecosystem
          </Badge>

          <h1 className="text-4xl font-black tracking-tight sm:text-5xl lg:text-6xl leading-[1.06] text-[#071c46] dark:text-white">
            Make every project{' '}
            <span className="bg-gradient-to-r from-[#009e91] via-[#00c5b5] to-[#38bdf8] bg-clip-text text-transparent">
              accountable.
            </span>
          </h1>

          <p className="max-w-xl text-base sm:text-lg text-muted-foreground leading-relaxed">
            Connect project planning, team delegation, daily task execution, live time tracking, video collaboration, and performance analytics in one unified workspace.
          </p>

          <div className="flex flex-wrap items-center gap-3 pt-1">
            <Button
              size="lg"
              onClick={() => navigate(user ? '/dashboard' : '/login')}
              className="h-10 px-6 bg-[#071c46] text-white hover:bg-[#0b2452] dark:bg-[#00c5b5] dark:text-[#061638] dark:hover:bg-[#19d6c6] text-sm font-bold gap-2 shadow-md"
            >
              <span>{user ? 'Go to Workspace' : 'Access Workspace'}</span>
              <ArrowRightIcon className="size-4 text-[#19d6c6] dark:text-[#061638]" />
            </Button>
            <Button
              variant="outline"
              size="lg"
              onClick={(e) => handleNavClick(e, 'modules')}
              className="h-10 px-5 border-[#00c5b5]/40 hover:bg-[#00c5b5]/10 text-sm font-semibold"
            >
              Explore Modules
            </Button>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 border-t border-border pt-6 max-w-xl">
            <div>
              <span className="block text-xl font-bold tabular-nums">12</span>
              <span className="text-xs text-muted-foreground">Core Modules</span>
            </div>
            <div>
              <span className="block text-xl font-bold tabular-nums">360°</span>
              <span className="text-xs text-muted-foreground">Role Visibility</span>
            </div>
            <div>
              <span className="block text-xl font-bold tabular-nums">Live</span>
              <span className="text-xs text-muted-foreground">Time &amp; KPI Sync</span>
            </div>
            <div>
              <span className="block text-xl font-bold tabular-nums">100%</span>
              <span className="text-xs text-muted-foreground">Audit Traceability</span>
            </div>
          </div>
        </div>

        <div className="lg:col-span-5 flex items-center justify-center">
          <img
            src={presenterImg}
            alt="Project Lifecycle Architecture"
            className="w-full max-w-md h-auto object-contain rounded-2xl"
          />
        </div>
      </section>

      {/* Architecture & Accountability Section — Campo Royal Navy Showcase */}
      <section id="platform" className="border-y border-[#00c5b5]/20 bg-gradient-to-br from-[#061638] via-[#071c46] to-[#0b2452] text-white py-16 lg:py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-10 space-y-12">
          <div className="grid items-center gap-10 lg:grid-cols-12">
            <div className="lg:col-span-7 space-y-4">
              <span className="inline-flex items-center rounded-full bg-[#00c5b5]/15 border border-[#00c5b5]/35 px-3 py-1 text-xs font-bold uppercase tracking-widest text-[#19d6c6]">
                Accountability Chain
              </span>
              <h2 className="text-3xl font-extrabold tracking-tight sm:text-4xl text-white">
                One unbroken workflow from assignment to analytics.
              </h2>
              <p className="text-sm font-semibold text-[#19d6c6]">
                Superior → Project → Team → Team Lead → Tasks → Time Tracking → Review → Performance
              </p>
              <p className="text-sm sm:text-base text-slate-300 leading-relaxed max-w-2xl">
                Every logged hour, daily update, and reviewed deliverable rolls up automatically into module completion, project progress, and objective employee performance metrics.
              </p>
            </div>

            <div className="lg:col-span-5 flex justify-center">
              <img
                src={aboutImg}
                alt="Team Workflow Collaboration"
                className="w-full max-w-sm h-auto rounded-2xl border border-[#00c5b5]/30 object-cover shadow-xl"
              />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {rolePillars.map((item) => (
              <div
                key={item.title}
                className="rounded-2xl border border-white/12 bg-white/[0.06] backdrop-blur-xs p-5 transition-all hover:border-[#00c5b5]/60 hover:bg-white/[0.1]"
              >
                <div className="mb-3 flex size-10 items-center justify-center rounded-xl bg-[#00c5b5] text-[#061638] shadow-md shadow-[#00c5b5]/25">
                  {item.icon}
                </div>
                <h3 className="text-sm font-bold text-white">{item.title}</h3>
                <p className="mt-1.5 text-xs text-slate-300 leading-relaxed">
                  {item.desc}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Core Workspace Modules Section */}
      <section id="modules" className="py-16 lg:py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-10 space-y-10">
          <div className="max-w-2xl space-y-2">
            <span className="text-xs font-semibold uppercase tracking-widest text-[#009e91] dark:text-[#19d6c6]">
              Workspace Capabilities
            </span>
            <h2 className="text-3xl font-bold tracking-tight sm:text-4xl">
              Built for high-accountability teams
            </h2>
            <p className="text-sm text-muted-foreground">
              Purpose-built tools replacing fragmented trackers, spreadsheets, and status meetings.
            </p>
          </div>

          <div className="grid gap-5 md:grid-cols-2">
            {workspaceCapabilities.map((cap) => (
              <Card key={cap.title} className="transition-colors hover:border-[#00c5b5]/60">
                <CardHeader>
                  <div className="flex items-center justify-between mb-1">
                    <div className="flex size-10 items-center justify-center rounded-xl bg-[#00c5b5]/12 text-[#009e91] dark:text-[#19d6c6]">
                      {cap.icon}
                    </div>
                    <Badge variant="secondary" className="text-[11px]">
                      {cap.badge}
                    </Badge>
                  </div>
                  <CardTitle className="text-base font-bold">{cap.title}</CardTitle>
                  <CardDescription className="text-xs leading-relaxed">
                    {cap.desc}
                  </CardDescription>
                </CardHeader>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* Contact Section */}
      <section id="contact" className="border-t border-border bg-muted/40 py-16 lg:py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-10">
          <div className="grid gap-8 lg:grid-cols-12 items-start">
            <Card className="lg:col-span-7">
              <CardHeader>
                <CardTitle className="text-xl font-bold">Contact PydahSoft</CardTitle>
                <CardDescription className="text-xs">
                  Reach out for workspace onboarding or enterprise support.
                </CardDescription>
              </CardHeader>
              <CardContent>
                {contactFormSubmitted ? (
                  <div className="rounded-xl border border-[#00c5b5]/40 bg-[#00c5b5]/10 p-6 text-center space-y-1.5">
                    <p className="text-sm font-bold">Message Received</p>
                    <p className="text-xs text-muted-foreground">
                      Our team will get back to you shortly.
                    </p>
                  </div>
                ) : (
                  <form onSubmit={handleContactSubmit} className="space-y-4">
                    <div className="grid gap-4 sm:grid-cols-2">
                      <div className="space-y-1.5">
                        <Label htmlFor="contact-name" className="text-xs">Full Name</Label>
                        <Input
                          id="contact-name"
                          required
                          value={contactFormData.name}
                          onChange={(e) =>
                            setContactFormData({ ...contactFormData, name: e.target.value })
                          }
                          placeholder="Your name"
                          className="h-9 text-xs"
                        />
                      </div>
                      <div className="space-y-1.5">
                        <Label htmlFor="contact-email" className="text-xs">Work Email</Label>
                        <Input
                          id="contact-email"
                          type="email"
                          required
                          value={contactFormData.email}
                          onChange={(e) =>
                            setContactFormData({ ...contactFormData, email: e.target.value })
                          }
                          placeholder="name@company.com"
                          className="h-9 text-xs"
                        />
                      </div>
                    </div>

                    <div className="space-y-1.5">
                      <Label htmlFor="contact-message" className="text-xs">Message</Label>
                      <textarea
                        id="contact-message"
                        required
                        rows={4}
                        value={contactFormData.message}
                        onChange={(e) =>
                          setContactFormData({ ...contactFormData, message: e.target.value })
                        }
                        placeholder="How can we help?"
                        className="w-full rounded-lg border border-input bg-transparent px-3 py-2 text-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                      />
                    </div>

                    <Button type="submit" className="h-9 text-xs font-semibold gap-1.5">
                      <span>Send Message</span>
                      <ArrowRightIcon className="size-3.5" />
                    </Button>
                  </form>
                )}
              </CardContent>
            </Card>

            <Card className="lg:col-span-5">
              <CardHeader>
                <CardTitle className="text-base font-bold">
                  PydahSoft Private Limited
                </CardTitle>
                <CardDescription className="text-xs">
                  Corporate Headquarters
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4 text-xs">
                <div className="flex items-start gap-3">
                  <MapPinIcon className="size-4 text-[#00c5b5] shrink-0 mt-0.5" />
                  <span className="text-muted-foreground leading-relaxed">
                    Kakinada - Yanam Road, Patavala, Tallarevu (M), Kakinada District, Andhra Pradesh, India 533461
                  </span>
                </div>
                <div className="flex items-center gap-3">
                  <PhoneIcon className="size-4 text-[#00c5b5] shrink-0" />
                  <a href="tel:+919951354444" className="font-medium hover:text-[#00c5b5]">
                    +91 9951354444
                  </a>
                </div>
                <div className="flex items-center gap-3">
                  <MailIcon className="size-4 text-[#00c5b5] shrink-0" />
                  <a href="mailto:team@pydahsoft.in" className="font-medium hover:text-[#00c5b5]">
                    team@pydahsoft.in
                  </a>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </section>

      <Footer />
    </main>
  );
}
