import React, { useState, useEffect, useMemo, useRef } from 'react';
import {
  Briefcase, CheckCircle2, ChevronRight, ChevronLeft, ChevronDown, Sparkles,
  User, Lock, Mail, Eye, EyeOff, ArrowRight, Award, BarChart3, FileText,
  MessageSquare, Mic, MicOff, Send, Clock, Star, TrendingUp, BookOpen,
  Users, Settings, LogOut, Menu, X, Bell, Search, Upload, Plus, Trash2,
  Download, Check, AlertCircle, Shield, Zap, Target, Layers, Calendar,
  ExternalLink, Compass, GraduationCap, RefreshCw, Play, Filter, Copy, Gift,
  ScanFace, Camera, ShieldCheck, Volume2, VolumeX
} from 'lucide-react';
import FaceCapture from './FaceCapture';
import { InterviewCameraTile, DevicePreview, ReadinessRow } from './interviewMedia';
import { useDeviceReadiness, useNow } from './media';
import { useSpeechSynthesis, useSpeechRecognition, speechRecognitionSupported } from './speech';
import { VERIFY_TTL_MS, isValidFaceRecord } from './face';

// ============================================================================
// 1. CONFIGURATION & DESIGN TOKENS (Indeed-inspired trustworthy palette)
// ============================================================================
const PLAN_CONFIG = {
  Free: {
    name: 'Free',
    price: 0,
    priceLabel: '₹0',
    period: 'forever',
    tagline: 'Essential AI interview prep to get started',
    interviewsPerMonth: 5,
    resumeBuildsLimit: 1,
    historyLimit: 5,
    feedbackLevel: 'basic', // basic | detailed
    buddyFreePerMonth: 0,
    allRoles: false,
    improvementPlan: false,
    growthRoadmap: false,
    fullCourses: false,
    fullPlacements: false,
    badgeBg: 'bg-[#E8F0FC] text-[#2557A7] border-[#2557A7]/20',
  },
  Pro: {
    name: 'Pro',
    price: 499,
    priceLabel: '₹499',
    period: '/month',
    tagline: 'Deep role-specific practice & unlimited AI resumes',
    popular: true,
    interviewsPerMonth: 30,
    resumeBuildsLimit: Infinity,
    historyLimit: Infinity,
    feedbackLevel: 'detailed',
    buddyFreePerMonth: 0,
    allRoles: true,
    improvementPlan: false,
    growthRoadmap: false,
    fullCourses: true,
    fullPlacements: true,
    badgeBg: 'bg-[#2557A7] text-white border-[#2557A7]',
  },
  Premium: {
    name: 'Premium',
    price: 699,
    priceLabel: '₹699',
    period: '/month',
    tagline: 'Unlimited AI mock interviews, 30-day growth roadmap + a free 1:1 expert session every month',
    interviewsPerMonth: Infinity,
    resumeBuildsLimit: Infinity,
    historyLimit: Infinity,
    feedbackLevel: 'detailed',
    buddyFreePerMonth: 1,
    allRoles: true,
    improvementPlan: true,
    growthRoadmap: true,
    fullCourses: true,
    fullPlacements: true,
    badgeBg: 'bg-[#003A9B] text-white border-[#003A9B]',
  },
};

// Demo accounts (Replace with real Supabase auth in production)
const DEMO_ACCOUNTS = {
  'admin1@hiremate.in': {
    id: 'demo-1',
    name: 'Aarav Sharma',
    email: 'admin1@hiremate.in',
    password: '123456',
    plan: 'Free',
    phone: '+91 98765 43210',
    location: 'Bengaluru, India',
    headline: 'Aspiring Software & Product Specialist',
    linkedin: 'linkedin.com/in/aarav-sharma-hm',
  },
  'admin2@hiremate.in': {
    id: 'demo-2',
    name: 'Priya Nair',
    email: 'admin2@hiremate.in',
    password: '123456',
    plan: 'Pro',
    phone: '+91 98111 22334',
    location: 'Mumbai, India',
    headline: 'Product Manager | SaaS & Growth Analytics',
    linkedin: 'linkedin.com/in/priya-nair-pm',
  },
  'admin3@hiremate.in': {
    id: 'demo-3',
    name: 'Rohan Verma',
    email: 'admin3@hiremate.in',
    password: '123456',
    plan: 'Premium',
    phone: '+91 99220 44556',
    location: 'Delhi NCR, India',
    headline: 'Senior Full-Stack & Data Engineer',
    linkedin: 'linkedin.com/in/rohan-verma-dev',
  },
};

const ROLES_LIST = [
  'Product Manager',
  'Software Engineer',
  'Data Analyst',
  'Data Scientist',
  'Business Analyst',
  'Frontend Developer',
  'Backend Developer',
  'UI/UX Designer',
  'Marketing Manager',
  'HR Specialist',
  'Finance Analyst',
  'Sales Executive',
  'Other',
];

const EXPERIENCE_LEVELS = ['Fresher', '0-1 yrs', '1-3 yrs', '3-5 yrs', '5-8 yrs', '8+ yrs'];
const JOB_TYPES = ['Full-time', 'Part-time', 'Internship', 'Contract', 'Freelance'];

// ============================================================================
// 2. SEED DATA (Jobs, Tech Blog, Experts, Initial Records)
// ============================================================================
const SEED_JOBS = [
  { id: 'j1', title: 'Associate Product Manager', company: 'Razorpay', location: 'Bengaluru', type: 'Full-time', exp: '0-1 yrs', salary: '₹14–18 LPA', roleTag: 'Product Manager', skills: ['Product Strategy', 'SQL', 'User Research', 'A/B Testing', 'Agile'] },
  { id: 'j2', title: 'Software Engineer I (Frontend)', company: 'Flipkart', location: 'Bengaluru', type: 'Full-time', exp: '1-3 yrs', salary: '₹18–24 LPA', roleTag: 'Frontend Developer', skills: ['React', 'TypeScript', 'Tailwind CSS', 'Performance', 'REST APIs'] },
  { id: 'j3', title: 'Data Analyst - Growth', company: 'Swiggy', location: 'Bengaluru', type: 'Full-time', exp: '1-3 yrs', salary: '₹11–15 LPA', roleTag: 'Data Analyst', skills: ['SQL', 'Python', 'Tableau', 'Cohort Analysis', 'Excel'] },
  { id: 'j4', title: 'Graduate Software Engineer', company: 'Atlassian', location: 'Remote (India)', type: 'Full-time', exp: 'Fresher', salary: '₹22–28 LPA', roleTag: 'Software Engineer', skills: ['Data Structures', 'Java', 'JavaScript', 'System Design', 'Git'] },
  { id: 'j5', title: 'Product Manager - Core Payments', company: 'PhonePe', location: 'Bengaluru', type: 'Full-time', exp: '3-5 yrs', salary: '₹28–36 LPA', roleTag: 'Product Manager', skills: ['Roadmapping', 'Fintech', 'SQL', 'Stakeholder Management', 'Metrics'] },
  { id: 'j6', title: 'Business Analyst', company: 'Deloitte India', location: 'Gurugram', type: 'Full-time', exp: '0-1 yrs', salary: '₹8.5–12 LPA', roleTag: 'Business Analyst', skills: ['Requirement Gathering', 'SQL', 'Power BI', 'Process Mapping', 'Excel'] },
  { id: 'j7', title: 'Backend Developer (Node/Go)', company: 'CRED', location: 'Bengaluru', type: 'Full-time', exp: '1-3 yrs', salary: '₹20–27 LPA', roleTag: 'Backend Developer', skills: ['Node.js', 'PostgreSQL', 'Microservices', 'Redis', 'Docker'] },
  { id: 'j8', title: 'Data Scientist - Recommendations', company: 'Myntra', location: 'Bengaluru', type: 'Full-time', exp: '3-5 yrs', salary: '₹24–32 LPA', roleTag: 'Data Scientist', skills: ['Python', 'Machine Learning', 'PyTorch', 'SQL', 'Experimentation'] },
  { id: 'j9', title: 'UI/UX Product Designer', company: 'Zomato', location: 'Gurugram', type: 'Full-time', exp: '1-3 yrs', salary: '₹14–19 LPA', roleTag: 'UI/UX Designer', skills: ['Figma', 'Design Systems', 'Prototyping', 'Usability Testing', 'Interaction Design'] },
  { id: 'j10', title: 'Product Management Intern', company: 'Groww', location: 'Bengaluru', type: 'Internship', exp: 'Fresher', salary: '₹45,000/mo', roleTag: 'Product Manager', skills: ['Wireframing', 'Analytics', 'User Interviews', 'PRD Writing'] },
  { id: 'j11', title: 'Full Stack Software Engineer', company: 'Freshworks', location: 'Chennai', type: 'Full-time', exp: '1-3 yrs', salary: '₹15–21 LPA', roleTag: 'Software Engineer', skills: ['React', 'Node.js', 'SQL', 'AWS', 'System Design'] },
  { id: 'j12', title: 'Growth Marketing Manager', company: 'Nykaa', location: 'Mumbai', type: 'Full-time', exp: '3-5 yrs', salary: '₹16–22 LPA', roleTag: 'Marketing Manager', skills: ['Performance Marketing', 'SEO', 'Google Analytics', 'CRM', 'Attribution'] },
  { id: 'j13', title: 'Financial Planning Analyst', company: 'EY India', location: 'Mumbai', type: 'Full-time', exp: '1-3 yrs', salary: '₹10–14 LPA', roleTag: 'Finance Analyst', skills: ['Financial Modeling', 'Excel', 'Valuation', 'Forecasting', 'SQL'] },
  { id: 'j14', title: 'People Partner / HR Specialist', company: 'Zoho', location: 'Chennai', type: 'Full-time', exp: '1-3 yrs', salary: '₹8–11 LPA', roleTag: 'HR Specialist', skills: ['Talent Acquisition', 'HRBP', 'Employee Engagement', 'HR Analytics'] },
  { id: 'j15', title: 'Enterprise Account Executive', company: 'BrowserStack', location: 'Mumbai', type: 'Full-time', exp: '3-5 yrs', salary: '₹18–26 LPA', roleTag: 'Sales Executive', skills: ['B2B SaaS Sales', 'Negotiation', 'Pipeline Management', 'Discovery Calls'] },
  { id: 'j16', title: 'Frontend Engineer (React)', company: 'Postman', location: 'Bengaluru', type: 'Full-time', exp: '3-5 yrs', salary: '₹26–35 LPA', roleTag: 'Frontend Developer', skills: ['React', 'TypeScript', 'State Management', 'Web Performance', 'Testing'] },
  { id: 'j17', title: 'Data Analyst Intern', company: 'Meesho', location: 'Bengaluru', type: 'Internship', exp: 'Fresher', salary: '₹35,000/mo', roleTag: 'Data Analyst', skills: ['SQL', 'Excel', 'Python', 'Data Visualization'] },
  { id: 'j18', title: 'Senior Backend Architect', company: 'Zerodha', location: 'Bengaluru', type: 'Full-time', exp: '5-8 yrs', salary: '₹35–48 LPA', roleTag: 'Backend Developer', skills: ['Distributed Systems', 'Go', 'PostgreSQL', 'Kafka', 'High Availability'] },
  { id: 'j19', title: 'Strategy & Operations Analyst', company: 'Uber India', location: 'Hyderabad', type: 'Full-time', exp: '1-3 yrs', salary: '₹15–20 LPA', roleTag: 'Business Analyst', skills: ['SQL', 'Financial Modeling', 'Operations', 'Python', 'Stakeholder Alignment'] },
  { id: 'j20', title: 'AI Product Analyst', company: 'Ola Krutrim', location: 'Bengaluru', type: 'Full-time', exp: '0-1 yrs', salary: '₹13–17 LPA', roleTag: 'Data Analyst', skills: ['Prompt Engineering', 'Python', 'LLM Evaluation', 'SQL', 'Product Metrics'] },
  { id: 'j21', title: 'Contract UI Engineer', company: 'Swiggy', location: 'Remote (India)', type: 'Contract', exp: '1-3 yrs', salary: '₹1.2L/mo', roleTag: 'Frontend Developer', skills: ['React', 'CSS', 'Accessibility', 'Figma'] },
];

const BLOG_ARTICLES = [
  {
    id: 'b1',
    category: 'Hiring Trends',
    title: 'How AI-First Screening Is Reshaping 2026 Campus & Lateral Hiring',
    readTime: '5 min read',
    date: 'Dec 2, 2026',
    featured: true,
    summary: 'Over 74% of enterprise recruiters now combine structured competency rubrics with AI-assisted pre-screens. Here is what hiring managers actually score.',
    content: [
      'Recruitment in 2026 has shifted decisively from keyword stuffing to structured evidence of problem-solving. Rather than scanning solely for brand-name pedigrees, talent teams evaluate clarity of thought, quantified impact, and adaptability.',
      'In structured interviews, candidates who frame answers using clear context, concrete actions, and measurable outcomes score 31% higher on average than those giving generic summaries.',
      'Actionable takeaway: Practice articulating trade-offs out loud. Whether you are applying for product, engineering, or business operations, interviewers reward candidates who state assumptions upfront and validate results with numbers.'
    ],
    focusTools: ['Structured STAR+Metrics', 'SQL & Data Literacy', 'AI Workflow Fluency'],
  },
  {
    id: 'b2',
    category: 'Tech Roles',
    title: 'System Design & AI Integration: What Engineering Loops Expect Now',
    readTime: '6 min read',
    date: 'Nov 28, 2026',
    summary: 'Mid-level and senior developer interviews increasingly test how you integrate LLM pipelines, caching, and latency budgets into production architectures.',
    content: [
      'Traditional CRUD system design questions have evolved. Today, interviewers routinely ask how you handle streaming responses, vector retrieval latency, fallback reliability, and cost per request.',
      'Even for frontend roles, understanding optimistic UI updates, edge caching, and accessibility standards separates top-decile candidates from average applicants.',
      'Focus on clean API contracts, observability, and being able to explain why you chose a simpler architecture over an over-engineered one.'
    ],
    focusTools: ['TypeScript', 'PostgreSQL & Redis', 'Observability / OpenTelemetry'],
  },
  {
    id: 'b3',
    category: 'Non-Tech Roles',
    title: 'Data-Backed Storytelling for Product, Marketing & Ops Candidates',
    readTime: '4 min read',
    date: 'Nov 24, 2026',
    summary: 'Non-engineering roles are now deeply analytical. Learn how top PMs, analysts, and growth marketers showcase ROI in 45-minute case rounds.',
    content: [
      'Hiring teams for Product Management, Business Analysis, and Growth Marketing look for "metric ownership"—can you tie a daily workflow decision to retention, conversion, or margin?',
      'Bring a portfolio of 2–3 mini case breakdowns where you diagnosed a funnel drop-off, formed a hypothesis, ran an experiment, and measured lift.',
      'Even without a data science title, basic SQL querying and cohort interpretation give non-tech candidates an immediate edge.'
    ],
    focusTools: ['SQL', 'Amplitude / Mixpanel', 'Looker Studio / Power BI'],
  },
  {
    id: 'b4',
    category: 'Tools to Learn',
    title: 'Top 7 High-ROI Tools Recruiters Look For Across Resumes Right Now',
    readTime: '5 min read',
    date: 'Nov 19, 2026',
    summary: 'From SQL and Figma to Python automation and modern BI stacks—these practical tools boost resume ATS match rates across domains.',
    content: [
      '1. SQL (PostgreSQL/BigQuery): Universal across product, data, finance, and operations.',
      '2. Python (Pandas & Automation): Essential for data roles and increasingly valued in business and finance analysis.',
      '3. Figma: Expected not only for designers, but also for PMs and frontend engineers collaborating on rapid prototypes.',
      '4. Git & CI/CD Workflows: Baseline hygiene for any technical contributor.',
      '5. Notion / Linear / Jira: Demonstrating structured sprint execution and documentation clarity.'
    ],
    focusTools: ['SQL', 'Python', 'Figma', 'Linear / Jira'],
  },
  {
    id: 'b5',
    category: 'Company Watch',
    title: 'Inside High-Growth Indian Fintech & SaaS Hiring Playbooks',
    readTime: '6 min read',
    date: 'Nov 14, 2026',
    summary: 'How leading Bengaluru, Mumbai, and NCR product companies structure their 3-round evaluation loops and what causes late-stage rejections.',
    content: [
      'Top product companies have compressed hiring loops from 6 rounds down to 3 high-signal sessions: a practical craft round, a cross-functional collaboration deep dive, and a bar-raiser culture round.',
      'The #1 reason candidates fail at the final stage is vague ownership—saying "we built" without clarifying their specific decisions, trade-offs, and learnings when things went wrong.',
      'Prepare two crisp stories about a project that missed its initial target and how you course-corrected.'
    ],
    focusTools: ['Root-Cause Analysis', 'Cross-Functional Communication', 'Product Sense'],
  },
  {
    id: 'b6',
    category: 'Hiring Trends',
    title: 'Career Switchers: How to Bridge Domain Gaps Without Starting Over',
    readTime: '5 min read',
    date: 'Nov 9, 2026',
    summary: 'Transitioning from operations to product, or QA to full-stack? Reposition transferable proof-of-work so recruiters see immediate value.',
    content: [
      'Career switchers often undersell domain expertise they already possess. An operations lead moving into Product Management already understands customer pain points and execution bottlenecks better than most.',
      'Bridge the gap by building one end-to-end capstone artifact in your target role and placing it at the top of your resume.',
      'Use mock interviews to practice translating past terminology into the language of your target function.'
    ],
    focusTools: ['Portfolio Case Studies', 'Transferable Skill Mapping', 'ATS Keyword Alignment'],
  },
  {
    id: 'b7',
    category: 'Tech Roles',
    title: 'Mastering Behavioral & Leadership Rounds for Senior Developers',
    readTime: '4 min read',
    date: 'Nov 3, 2026',
    summary: 'Coding gets you in the door; architectural judgment, mentorship, and conflict resolution earn the Senior / Staff offer.',
    content: [
      'At 3–8+ years of experience, interviewers spend half the loop probing how you handle ambiguity, technical debt, and code review disagreements.',
      'Quantify engineering impact in business terms: latency reduced by 42%, cloud spend trimmed by ₹8L/year, or onboarding time cut in half.'
    ],
    focusTools: ['RFC Writing', 'Mentorship & Code Review', 'System Trade-offs'],
  },
  {
    id: 'b8',
    category: 'Tools to Learn',
    title: 'Building an ATS-Proof Resume That Still Reads Like a Human Wrote It',
    readTime: '4 min read',
    date: 'Oct 28, 2026',
    summary: 'Why clean single-column layouts beat fancy multi-column graphics every time—and how to balance keyword density with readability.',
    content: [
      'Applicant Tracking Systems parse text top-to-bottom, left-to-right. Multi-column tables, skill bars, and icons frequently scramble your contact info and work dates.',
      'Stick to standard section headers (Experience, Education, Skills, Projects), start every bullet with a strong action verb, and include measurable outcomes in at least 70% of bullets.'
    ],
    focusTools: ['Clean Single-Column Layout', 'Action Verb + Metric Formula', 'Role-Matched Keywords'],
  },
  {
    id: 'b9',
    category: 'Non-Tech Roles',
    title: 'Campus Placement Playbook: Standing Out as a Fresher in 2026',
    readTime: '5 min read',
    date: 'Oct 21, 2026',
    summary: 'When everyone has similar coursework, internships, hackathons, and crisp communication become your sharpest differentiators.',
    content: [
      'Recruiters interviewing fresh graduates look for coachability, structured thinking, and genuine curiosity about the company’s product.',
      'Before every interview, spend 20 minutes using the company’s app or product and prepare one thoughtful observation on how you would improve a user flow.'
    ],
    focusTools: ['Product Teardowns', 'Structured Communication', 'Capstone Projects'],
  },
];

const INTERVIEW_EXPERTS = [
  {
    id: 'e1',
    name: 'Ananya Deshmukh',
    role: 'Staff Product Manager',
    company: 'Razorpay',
    exp: '9 yrs exp',
    rating: 4.95,
    reviews: 142,
    specialties: ['Product Sense', 'APM & PM Loops', 'Fintech Case Studies'],
    bio: 'Led core checkout & merchant growth pods. Mentored 200+ PM candidates into top Indian & global product roles.',
  },
  {
    id: 'e2',
    name: 'Vikramaditya Rao',
    role: 'Engineering Manager',
    company: 'Atlassian',
    exp: '11 yrs exp',
    rating: 4.92,
    reviews: 118,
    specialties: ['System Design', 'Frontend & Full-Stack', 'Behavioral Bar-Raiser'],
    bio: 'Hiring committee lead specializing in scalable web architectures, DSA problem solving, and senior promotion prep.',
  },
  {
    id: 'e3',
    name: 'Meera Krishnan',
    role: 'Lead Data Scientist',
    company: 'Swiggy',
    exp: '8 yrs exp',
    rating: 4.97,
    reviews: 96,
    specialties: ['SQL & Analytics', 'ML Case Rounds', 'Career Switchers'],
    bio: 'Helps analysts and engineers master experimentation, metrics diagnosis, and structured data storytelling.',
  },
  {
    id: 'e4',
    name: 'Siddharth Malhotra',
    role: 'Principal UX Designer',
    company: 'Zomato',
    exp: '8 yrs exp',
    rating: 4.90,
    reviews: 84,
    specialties: ['Portfolio Walkthroughs', 'App Critiques', 'Whiteboard Challenges'],
    bio: 'Coaches UI/UX designers on articulating design trade-offs, design systems, and user research impact.',
  },
  {
    id: 'e5',
    name: 'Kavita Subramanian',
    role: 'Talent Acquisition Lead',
    company: 'Freshworks',
    exp: '10 yrs exp',
    rating: 4.94,
    reviews: 165,
    specialties: ['HR & Leadership Rounds', 'Salary Negotiation', 'Resume Positioning'],
    bio: 'Former hiring director offering insider perspective on what makes recruiters fast-track a candidate.',
  },
  {
    id: 'e6',
    name: 'Arjun Kapoor',
    role: 'Senior Strategy & Ops Manager',
    company: 'Uber',
    exp: '7 yrs exp',
    rating: 4.89,
    reviews: 73,
    specialties: ['Business Case Interviews', 'Guesstimates', 'Consulting & Ops'],
    bio: 'Ex-management consultant helping business analysts and freshers structure ambiguous case prompts.',
  },
];

const INITIAL_RECORDS = [
  {
    id: 'rec-101',
    date: '2026-11-28',
    role: 'Product Manager',
    experience: '1-3 yrs',
    duration: '14m 20s',
    overallScore: 76,
    percentile: 74,
    categories: {
      Communication: 80,
      'Role Knowledge': 74,
      'Problem Solving': 75,
      Confidence: 78,
      Structure: 72,
      'Resume Alignment': 77,
    },
    strengths: [
      'Clear articulation of user pain points and customer empathy',
      'Logical prioritization framework when discussing roadmap trade-offs',
    ],
    improvements: [
      'Quantify baseline and target success metrics earlier in product sense answers',
      'Highlight cross-functional conflict resolution with concrete examples',
    ],
    thingsToWorkOn: [
      'Define primary + guardrail metrics for every feature proposal',
      'Use the STAR+Impact format to keep answers under 2.5 minutes',
      'Add SQL funnel analysis metrics directly onto your resume bullets',
    ],
    qaBreakdown: [
      {
        q: 'How would you prioritize between fixing a checkout drop-off bug and launching a requested loyalty feature?',
        userAnswer: 'I would look at how many users are affected by the checkout bug first because revenue is directly impacted, then size the loyalty feature.',
        feedback: 'Good instinct on revenue impact, but quantify the expected lift and mention guardrail metrics.',
        betterAnswer: 'I would first size the revenue leakage from the checkout bug using funnel conversion data. If it affects >5% of daily transactions, fixing it yields immediate ROI. Meanwhile, I would validate demand for the loyalty feature via a lightweight MVP test before committing full sprint capacity.',
      },
      {
        q: 'Tell me about a time you used data to change a stakeholder’s mind.',
        userAnswer: 'In my last project, the team wanted to redesign the onboarding screen, so I pulled user drop-off numbers and showed step 2 was the main issue.',
        feedback: 'Solid scenario; specify the exact percentage improvement after shipping the change.',
        betterAnswer: 'Our team initially planned a full onboarding overhaul. I ran a cohort funnel query in SQL showing 62% of drop-offs occurred specifically on the KYC upload step. By simplifying just that step, we lifted completion from 38% to 61% in two weeks.',
      },
    ],
    resumeSuggestions: ['SQL Funnel Analysis', 'A/B Experimentation', 'Cross-Functional Roadmapping'],
    courses: [
      { title: 'Product Analytics & Metrics Mastery', provider: 'Reforge / Coursera', duration: '4 weeks', tag: 'Analytics' },
      { title: 'SQL for Product Managers', provider: 'DataCamp', duration: '2 weeks', tag: 'Technical' },
    ],
  },
];

const DEFAULT_RESUME_DRAFT = {
  template: 'classic', // classic | modern | executive
  personal: {
    fullName: 'Aarav Sharma',
    title: 'Product & Strategy Analyst',
    email: 'aarav.sharma@email.com',
    phone: '+91 98765 43210',
    location: 'Bengaluru, India',
    linkedin: 'linkedin.com/in/aarav-sharma',
  },
  summary: 'Results-driven professional with strong analytical, cross-functional execution, and user-centric problem-solving experience. Skilled at turning customer insights and SQL data into measurable product growth.',
  experience: [
    {
      id: 'exp-1',
      role: 'Associate Business & Product Analyst',
      company: 'FinEdge Technologies',
      duration: 'Jul 2024 – Present',
      bullets: [
        'Analyzed onboarding funnel drop-offs across 120K monthly users using SQL and Excel, identifying friction points that improved activation by 18%.',
        'Collaborated with engineering and design teams to ship 4 user-facing workflow enhancements on schedule.',
      ],
    },
  ],
  education: [
    {
      id: 'edu-1',
      degree: 'B.Tech in Computer Science & Engineering',
      institution: 'VIT Vellore',
      year: '2020 – 2024',
      score: 'CGPA: 8.6 / 10',
    },
  ],
  skills: ['SQL', 'Product Strategy', 'Data Analysis', 'Excel', 'User Research', 'Jira', 'Communication'],
  projects: [
    {
      id: 'proj-1',
      name: 'UPI Checkout Conversion Optimizer',
      description: 'Designed a 1-click payment retry flow prototype and A/B test plan projected to reduce failed payment churn by 14%.',
    },
  ],
  certifications: ['Google Data Analytics Professional Certificate', 'Product Management Foundations'],
};

// ============================================================================
// 3. HELPER COMPONENTS & LOGO
// ============================================================================
function HireMateLogo({ size = 'md', onClick }) {
  const textClass = size === 'lg' ? 'text-2xl' : size === 'sm' ? 'text-lg' : 'text-xl';
  return (
    <button
      type="button"
      onClick={onClick}
      className="inline-flex items-center gap-2 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#2557A7] rounded-md group"
      aria-label="HireMate Home"
    >
      <div className="w-8 h-8 rounded-lg bg-[#2557A7] flex items-center justify-center shadow-sm group-hover:bg-[#1D4486] transition-colors">
        <Briefcase className="w-4 h-4 text-white" />
      </div>
      <span className={`${textClass} font-bold tracking-tight`} style={{ fontFamily: "'Poppins', sans-serif" }}>
        <span className="text-[#003A9B]">Hire</span>
        <span className="text-[#2557A7]">Mate</span>
      </span>
    </button>
  );
}

function Modal({ open, onClose, title, children, maxWidth = 'max-w-lg' }) {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-[1px] animate-fadeIn">
      <div className={`bg-white rounded-xl border border-[#E4E2E0] shadow-xl w-full ${maxWidth} max-h-[90vh] flex flex-col overflow-hidden`}>
        <div className="flex items-center justify-between px-6 py-4 border-b border-[#E4E2E0]">
          <h3 className="text-lg font-semibold text-[#2D2D2D]" style={{ fontFamily: "'Poppins', sans-serif" }}>
            {title}
          </h3>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-[#6F6F6F] hover:text-[#2D2D2D] hover:bg-[#F3F2F1] transition-colors"
            aria-label="Close modal"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
        <div className="p-6 overflow-y-auto">{children}</div>
      </div>
    </div>
  );
}

// ============================================================================
// 4. MAIN APPLICATION
// ============================================================================
export default function App() {
  // Inject Google Font Poppins + Custom Keyframes for floating animations
  useEffect(() => {
    if (!document.getElementById('hiremate-fonts')) {
      const link = document.createElement('link');
      link.id = 'hiremate-fonts';
      link.rel = 'stylesheet';
      link.href = 'https://fonts.googleapis.com/css2?family=Poppins:wght@500;600;700&display=swap';
      document.head.appendChild(link);
    }
    if (!document.getElementById('hiremate-styles')) {
      const style = document.createElement('style');
      style.id = 'hiremate-styles';
      style.innerHTML = `
        body { font-family: Arial, Helvetica, sans-serif; background-color: #F3F2F1; color: #2D2D2D; }
        h1, h2, h3, h4, .font-heading { font-family: 'Poppins', sans-serif; }
        @keyframes floatSlow {
          0%, 100% { transform: translateY(0px); }
          50% { transform: translateY(-9px); }
        }
        @keyframes floatReverse {
          0%, 100% { transform: translateY(0px); }
          50% { transform: translateY(8px); }
        }
        .animate-float-1 { animation: floatSlow 5s ease-in-out infinite; }
        .animate-float-2 { animation: floatReverse 6s ease-in-out infinite; }
        .animate-float-3 { animation: floatSlow 5.5s ease-in-out 1s infinite; }
        @keyframes fadeIn {
          from { opacity: 0; transform: translateY(6px); }
          to { opacity: 1; transform: translateY(0); }
        }
        .animate-fadeIn { animation: fadeIn 0.25s ease-out forwards; }
        @media print {
          body * { visibility: hidden; }
          #resume-a4-preview, #resume-a4-preview * { visibility: visible; }
          #resume-a4-preview { position: fixed; left: 0; top: 0; width: 100%; box-shadow: none !important; border: none !important; }
        }
      `;
      document.head.appendChild(style);
    }
  }, []);

  // --------------------------------------------------------------------------
  // GLOBAL PERSISTED STATE (localStorage-backed store)
  // --------------------------------------------------------------------------
  const loadState = (key, fallback) => {
    try {
      const saved = localStorage.getItem(`hiremate_${key}`);
      return saved ? JSON.parse(saved) : fallback;
    } catch {
      return fallback;
    }
  };

  const [currentUser, setCurrentUser] = useState(() => loadState('user', null));
  const [route, setRoute] = useState(() => (loadState('user', null) ? '/app/home' : '/'));
  const [intendedRoute, setIntendedRoute] = useState(null);
  const [loginNotice, setLoginNotice] = useState('');
  const [toast, setToast] = useState(null);

  // Per-user usage & career state
  const [usage, setUsage] = useState(() =>
    loadState('usage', {
      interviewsUsed: 0,
      resumeBuildsUsed: 0,
      buddyDiscountUsed: false,
      referralsCount: 1,
    })
  );

  const [onboarding, setOnboarding] = useState(() =>
    loadState('onboarding', {
      completed: false,
      role: 'Product Manager',
      customRole: '',
      experience: '1-3 yrs',
      jobTypes: ['Full-time'],
      resumes: [
        {
          id: 'res-default',
          name: 'Aarav_Sharma_Resume_2026.pdf',
          uploadedAt: '2026-11-25',
          atsScore: 84,
          qualifications: ['B.Tech in Computer Science (8.6 CGPA)', 'Google Data Analytics Certified'],
          highlights: [
            'Improved onboarding activation by 18% across 120K monthly users',
            'Led cross-functional product sprints with engineering & design',
          ],
          skills: ['SQL', 'Product Strategy', 'Data Analysis', 'Excel', 'User Research', 'Jira'],
          gaps: ['Missing explicit A/B Testing metrics', 'Add stakeholder leadership keywords'],
        },
      ],
      activeResumeId: 'res-default',
    })
  );

  const [records, setRecords] = useState(() => loadState('records', INITIAL_RECORDS));
  const [resumeDraft, setResumeDraft] = useState(() => loadState('resumeDraft', DEFAULT_RESUME_DRAFT));
  const [aiResumeSuggestions, setAiResumeSuggestions] = useState(() =>
    loadState('aiResumeSuggestions', ['A/B Experimentation', 'Cohort Funnel Analysis', 'Stakeholder Alignment'])
  );
  const [appliedJobIds, setAppliedJobIds] = useState(() => loadState('appliedJobs', []));
  const [bookedSessions, setBookedSessions] = useState(() => loadState('bookedSessions', []));
  const [profileChecklist, setProfileChecklist] = useState(() =>
    loadState('profileChecklist', {
      basicInfo: true,
      targetRole: true,
      resumeUploaded: true,
      linkedinAdded: false,
      firstInterview: false,
    })
  );
  const [selectedReportId, setSelectedReportId] = useState(null);
  const [interviewPresetJob, setInterviewPresetJob] = useState(null);
  const [upgradeModalPlan, setUpgradeModalPlan] = useState(null);

  // Face ID: numeric face templates (never photos), keyed by account email.
  // Demo storage = this browser's localStorage; production should be server-side.
  const [faces, setFaces] = useState(() => loadState('faces', {}));
  // In memory only, so every new session has to verify again.
  const [faceVerifiedAt, setFaceVerifiedAt] = useState(null);
  // Shown right after login: 'enroll' (first time) or 'verify' (returning).
  const [faceGate, setFaceGate] = useState(null);

  // Free monthly Interview Buddy sessions already used: { [email]: { month, count } }
  const [buddyFree, setBuddyFree] = useState(() => loadState('buddyFree', {}));

  // Persist updates to localStorage
  useEffect(() => {
    localStorage.setItem('hiremate_user', JSON.stringify(currentUser));
  }, [currentUser]);
  useEffect(() => {
    localStorage.setItem('hiremate_usage', JSON.stringify(usage));
  }, [usage]);
  useEffect(() => {
    localStorage.setItem('hiremate_onboarding', JSON.stringify(onboarding));
  }, [onboarding]);
  useEffect(() => {
    localStorage.setItem('hiremate_records', JSON.stringify(records));
  }, [records]);
  useEffect(() => {
    localStorage.setItem('hiremate_resumeDraft', JSON.stringify(resumeDraft));
  }, [resumeDraft]);
  useEffect(() => {
    localStorage.setItem('hiremate_aiResumeSuggestions', JSON.stringify(aiResumeSuggestions));
  }, [aiResumeSuggestions]);
  useEffect(() => {
    localStorage.setItem('hiremate_appliedJobs', JSON.stringify(appliedJobIds));
  }, [appliedJobIds]);
  useEffect(() => {
    localStorage.setItem('hiremate_bookedSessions', JSON.stringify(bookedSessions));
  }, [bookedSessions]);
  useEffect(() => {
    localStorage.setItem('hiremate_profileChecklist', JSON.stringify(profileChecklist));
  }, [profileChecklist]);
  useEffect(() => {
    localStorage.setItem('hiremate_faces', JSON.stringify(faces));
  }, [faces]);
  useEffect(() => {
    localStorage.setItem('hiremate_buddyFree', JSON.stringify(buddyFree));
  }, [buddyFree]);

  const showToast = (message, type = 'info') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3600);
  };

  // Protected route guard
  const navigate = (target) => {
    if (target.startsWith('/app') && !currentUser) {
      setIntendedRoute(target);
      setLoginNotice('Please log in to access your HireMate workspace.');
      setRoute('/login');
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    setRoute(target);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleLoginSuccess = (userObj, customTarget = null) => {
    setCurrentUser(userObj);
    // Reset demo usage counters cleanly for the newly logged-in persona
    setUsage({
      interviewsUsed: 0,
      resumeBuildsUsed: 0,
      buddyDiscountUsed: false,
      referralsCount: userObj.plan === 'Free' ? 1 : 2,
    });
    setResumeDraft((prev) => ({
      ...prev,
      personal: {
        ...prev.personal,
        fullName: userObj.name,
        email: userObj.email,
      },
    }));
    // Face ID step right after sign-in: set it up the first time, verify afterwards.
    const faceKey = (userObj.email || '').toLowerCase();
    setFaceVerifiedAt(null);
    setFaceGate(isValidFaceRecord(faces[faceKey]) ? 'verify' : 'enroll');
    const dest = customTarget || intendedRoute || '/app/home';
    setIntendedRoute(null);
    setLoginNotice('');
    setRoute(dest);
    showToast(`Welcome back, ${userObj.name}! Signed in on the ${userObj.plan} plan.`, 'success');
  };

  const handleLogout = () => {
    setCurrentUser(null);
    setFaceGate(null);
    setFaceVerifiedAt(null);
    localStorage.removeItem('hiremate_user');
    setRoute('/');
    showToast('You have been logged out.', 'info');
  };

  // Derived plan & quota calculations
  const activePlanKey = currentUser?.plan || 'Free';
  const activePlan = PLAN_CONFIG[activePlanKey] || PLAN_CONFIG.Free;

  // Face ID + free monthly Interview Buddy session (per account, per calendar month)
  const userKey = (currentUser?.email || '').toLowerCase();
  const faceRecord = isValidFaceRecord(faces[userKey]) ? faces[userKey] : null;
  const nowDate = new Date();
  const monthKey = `${nowDate.getFullYear()}-${String(nowDate.getMonth() + 1).padStart(2, '0')}`;
  const buddyFreeUsed = buddyFree[userKey]?.month === monthKey ? buddyFree[userKey].count : 0;
  const buddyFreeLeft = Math.max(0, (activePlan.buddyFreePerMonth || 0) - buddyFreeUsed);

  const handleFaceEnrolled = ({ descriptors }) => {
    setFaces((prev) => ({
      ...prev,
      [userKey]: { version: 1, enrolledAt: new Date().toISOString(), descriptors },
    }));
    setFaceVerifiedAt(Date.now());
    showToast('Face ID is set up. Only you can take interviews on this profile.', 'success');
  };
  const handleFaceVerified = () => {
    setFaceVerifiedAt(Date.now());
    showToast('Identity verified.', 'success');
  };
  const handleFaceRemoved = () => {
    setFaces((prev) => {
      const next = { ...prev };
      delete next[userKey];
      return next;
    });
    setFaceVerifiedAt(null);
    showToast('Face ID data deleted from this browser.', 'info');
  };
  const redeemBuddyFree = () => {
    setBuddyFree((prev) => ({ ...prev, [userKey]: { month: monthKey, count: buddyFreeUsed + 1 } }));
  };

  const interviewsLeft =
    activePlan.interviewsPerMonth === Infinity
      ? Infinity
      : Math.max(0, activePlan.interviewsPerMonth - usage.interviewsUsed);

  const resumeBuildsLeft =
    activePlan.resumeBuildsLimit === Infinity
      ? Infinity
      : Math.max(0, activePlan.resumeBuildsLimit - usage.resumeBuildsUsed);

  const profileCompletionPct = useMemo(() => {
    const vals = Object.values(profileChecklist);
    const done = vals.filter(Boolean).length;
    return Math.round((done / vals.length) * 100);
  }, [profileChecklist]);

  const activeResume = useMemo(() => {
    return onboarding.resumes.find((r) => r.id === onboarding.activeResumeId) || onboarding.resumes[0];
  }, [onboarding]);

  const effectiveRole = onboarding.role === 'Other' && onboarding.customRole ? onboarding.customRole : onboarding.role;

  // ==========================================================================
  // 5. PUBLIC VIEWS: LANDING (/), LOGIN (/login), PRICING (/pricing)
  // ==========================================================================
  if (route === '/') {
    return (
      <LandingPage
        currentUser={currentUser}
        navigate={navigate}
        onSignup={(name, email) => {
          const newUser = {
            id: `user-${Date.now()}`,
            name: name || email.split('@')[0],
            email,
            plan: 'Free',
            phone: '+91 98000 11223',
            location: 'Bengaluru, India',
            headline: 'Career Candidate on HireMate',
            linkedin: '',
          };
          setOnboarding((prev) => ({ ...prev, completed: false }));
          handleLoginSuccess(newUser, '/app/home');
        }}
        toast={toast}
      />
    );
  }

  if (route === '/login') {
    return (
      <LoginPage
        navigate={navigate}
        loginNotice={loginNotice}
        onLogin={handleLoginSuccess}
        toast={toast}
      />
    );
  }

  if (route === '/pricing') {
    return (
      <PricingPage
        currentUser={currentUser}
        activePlanKey={activePlanKey}
        navigate={navigate}
        onSelectPlan={(planName) => {
          if (!currentUser) {
            setIntendedRoute('/app/home');
            setLoginNotice(`Please log in to continue with the ${planName} plan.`);
            setRoute('/login');
            return;
          }
          setRoute('/app/home');
          showToast(`Viewing ${planName} plan experience`, 'info');
          if (
            (activePlanKey === 'Free' && (planName === 'Pro' || planName === 'Premium')) ||
            (activePlanKey === 'Pro' && planName === 'Premium')
          ) {
            setUpgradeModalPlan(planName);
          }
        }}
        toast={toast}
      />
    );
  }

  // ==========================================================================
  // 5b. FACE ID STEP (right after login)
  // ==========================================================================
  if (currentUser && faceGate) {
    return (
      <FaceGateScreen
        mode={faceGate}
        currentUser={currentUser}
        enrolled={faceRecord?.descriptors || []}
        toast={toast}
        onEnrolled={(result) => {
          handleFaceEnrolled(result);
          setFaceGate(null);
        }}
        onVerified={() => {
          handleFaceVerified();
          setFaceGate(null);
        }}
        onSkip={() => {
          setFaceGate(null);
          showToast('Face ID is required before every interview. You can do it from the interview page.', 'info');
        }}
        onLogout={handleLogout}
      />
    );
  }

  // ==========================================================================
  // 6. PROTECTED APP SHELL (/app/*)
  // ==========================================================================
  return (
    <AppShell
      currentUser={currentUser}
      activePlan={activePlan}
      activePlanKey={activePlanKey}
      route={route}
      navigate={navigate}
      onLogout={handleLogout}
      interviewsLeft={interviewsLeft}
      resumeBuildsLeft={resumeBuildsLeft}
      usage={usage}
      buddyFreeLeft={buddyFreeLeft}
      profileCompletionPct={profileCompletionPct}
      toast={toast}
      upgradeModalPlan={upgradeModalPlan}
      setUpgradeModalPlan={setUpgradeModalPlan}
      showToast={showToast}
    >
      {route === '/app/home' && (
        <AppHome
          currentUser={currentUser}
          activePlan={activePlan}
          onboarding={onboarding}
          setOnboarding={setOnboarding}
          effectiveRole={effectiveRole}
          activeResume={activeResume}
          interviewsLeft={interviewsLeft}
          resumeBuildsLeft={resumeBuildsLeft}
          records={records}
          usage={usage}
          setUsage={setUsage}
          navigate={navigate}
          showToast={showToast}
          setUpgradeModalPlan={setUpgradeModalPlan}
          setProfileChecklist={setProfileChecklist}
        />
      )}

      {route === '/app/interview' && (
        <InterviewPage
          currentUser={currentUser}
          activePlan={activePlan}
          onboarding={onboarding}
          setOnboarding={setOnboarding}
          effectiveRole={effectiveRole}
          activeResume={activeResume}
          interviewsLeft={interviewsLeft}
          usage={usage}
          setUsage={setUsage}
          records={records}
          setRecords={setRecords}
          aiResumeSuggestions={aiResumeSuggestions}
          setAiResumeSuggestions={setAiResumeSuggestions}
          resumeDraft={resumeDraft}
          setResumeDraft={setResumeDraft}
          presetJob={interviewPresetJob}
          clearPresetJob={() => setInterviewPresetJob(null)}
          faceRecord={faceRecord}
          faceVerifiedAt={faceVerifiedAt}
          onFaceEnrolled={handleFaceEnrolled}
          onFaceVerified={handleFaceVerified}
          navigate={navigate}
          showToast={showToast}
          setUpgradeModalPlan={setUpgradeModalPlan}
          setProfileChecklist={setProfileChecklist}
        />
      )}

      {route === '/app/interview-score' && (
        <InterviewScorePage records={records} navigate={navigate} />
      )}

      {route === '/app/overall-score' && (
        <OverallScorePage
          records={records}
          activeResume={activeResume}
          navigate={navigate}
        />
      )}

      {route === '/app/records' && (
        <RecordsPage
          records={records}
          activePlan={activePlan}
          selectedReportId={selectedReportId}
          setSelectedReportId={setSelectedReportId}
          navigate={navigate}
          setUpgradeModalPlan={setUpgradeModalPlan}
          aiResumeSuggestions={aiResumeSuggestions}
          setResumeDraft={setResumeDraft}
          showToast={showToast}
        />
      )}

      {route === '/app/resume-builder' && (
        <ResumeBuilderPage
          activePlan={activePlan}
          resumeDraft={resumeDraft}
          setResumeDraft={setResumeDraft}
          aiResumeSuggestions={aiResumeSuggestions}
          setAiResumeSuggestions={setAiResumeSuggestions}
          resumeBuildsLeft={resumeBuildsLeft}
          usage={usage}
          setUsage={setUsage}
          onboarding={onboarding}
          setOnboarding={setOnboarding}
          showToast={showToast}
          setUpgradeModalPlan={setUpgradeModalPlan}
        />
      )}

      {route === '/app/placement' && (
        <PlacementPage
          activePlan={activePlan}
          effectiveRole={effectiveRole}
          onboarding={onboarding}
          activeResume={activeResume}
          records={records}
          appliedJobIds={appliedJobIds}
          setAppliedJobIds={setAppliedJobIds}
          onPrepForJob={(job) => {
            setInterviewPresetJob(job);
            navigate('/app/interview');
          }}
          showToast={showToast}
          setUpgradeModalPlan={setUpgradeModalPlan}
        />
      )}

      {route === '/app/tech-blog' && <TechBlogPage />}

      {route === '/app/interview-buddy' && (
        <InterviewBuddyPage
          activePlan={activePlan}
          buddyFreeLeft={buddyFreeLeft}
          onRedeemBuddyFree={redeemBuddyFree}
          usage={usage}
          setUsage={setUsage}
          bookedSessions={bookedSessions}
          setBookedSessions={setBookedSessions}
          showToast={showToast}
        />
      )}

      {route === '/app/profile' && (
        <ProfilePage
          currentUser={currentUser}
          setCurrentUser={setCurrentUser}
          activePlan={activePlan}
          interviewsLeft={interviewsLeft}
          resumeBuildsLeft={resumeBuildsLeft}
          usage={usage}
          setUsage={setUsage}
          onboarding={onboarding}
          setOnboarding={setOnboarding}
          profileChecklist={profileChecklist}
          setProfileChecklist={setProfileChecklist}
          profileCompletionPct={profileCompletionPct}
          navigate={navigate}
          showToast={showToast}
          setUpgradeModalPlan={setUpgradeModalPlan}
        />
      )}

      {route === '/app/settings' && (
        <SettingsPage
          currentUser={currentUser}
          onLogout={handleLogout}
          showToast={showToast}
          faceRecord={faceRecord}
          faceVerifiedAt={faceVerifiedAt}
          onFaceEnrolled={handleFaceEnrolled}
          onFaceVerified={handleFaceVerified}
          onFaceRemoved={handleFaceRemoved}
        />
      )}
    </AppShell>
  );
}

// ============================================================================
// FACE ID STEP — shown right after login (enroll the first time, verify after)
// ============================================================================
function FaceGateScreen({ mode, currentUser, enrolled, toast, onEnrolled, onVerified, onSkip, onLogout }) {
  const isEnroll = mode === 'enroll';
  return (
    <div className="min-h-screen bg-[#F3F2F1] flex flex-col">
      {toast && (
        <div className="fixed bottom-5 right-5 z-50 bg-[#003A9B] text-white px-4 py-3 rounded-lg shadow-lg text-sm">
          {toast.message}
        </div>
      )}
      <header className="bg-white border-b border-[#E4E2E0] px-6 h-16 flex items-center justify-between">
        <HireMateLogo />
        <button onClick={onLogout} className="text-xs font-semibold text-[#6F6F6F] hover:text-[#2D2D2D]">
          Not you? Log out
        </button>
      </header>

      <div className="flex-1 flex items-center justify-center p-4 py-8">
        <div className="w-full max-w-md bg-white rounded-xl border border-[#E4E2E0] shadow-md p-6 sm:p-8 space-y-5">
          <div>
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#E8F0FC] text-[#2557A7] text-[11px] font-bold font-heading mb-3">
              <ShieldCheck className="w-3.5 h-3.5" /> Face ID
            </div>
            <h1 className="text-2xl font-bold text-[#2D2D2D]">
              {isEnroll ? 'Set up Face ID' : `Verify it’s you, ${String(currentUser?.name || '').split(' ')[0]}`}
            </h1>
            <p className="text-sm text-[#6F6F6F] mt-1">
              {isEnroll
                ? 'Register your face once. After that, only you can give interviews on this profile.'
                : 'Quick face check to confirm this is your profile.'}
            </p>
          </div>

          <FaceCapture
            mode={mode}
            enrolled={enrolled}
            onSuccess={isEnroll ? onEnrolled : onVerified}
          />

          <button
            type="button"
            onClick={onSkip}
            className="w-full text-center text-xs font-semibold text-[#6F6F6F] hover:text-[#2557A7]"
          >
            Skip for now — interviews stay locked until you {isEnroll ? 'set this up' : 'verify'}
          </button>
        </div>
      </div>
    </div>
  );
}

// ============================================================================
// LANDING PAGE ( / )
// ============================================================================
function LandingPage({ currentUser, navigate, onSignup, toast }) {
  const [selectedPersona, setSelectedPersona] = useState('graduate');
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [formError, setFormError] = useState('');

  const personas = {
    graduate: {
      id: 'graduate',
      title: 'New Graduate',
      subtitle: 'Freshers & final-year students preparing for campus or off-campus placements',
      icon: GraduationCap,
      stat: '3.2x higher first-round clearance rate',
      badge: 'Ideal for Campus Placements',
      benefits: [
        'Practice campus placement & entry-level interviews with zero judgment',
        '5 free mock sessions every month to build real speaking confidence',
        'Benchmark your communication and problem-solving score against peers',
        'Build your first ATS-friendly resume with 1 free AI Resume Builder pass',
        'Refer 2 classmates to unlock 15 days of Pro access for free',
      ],
    },
    experienced: {
      id: 'experienced',
      title: 'Experienced Professional',
      subtitle: 'Working professionals targeting senior roles, switches, or salary jumps',
      icon: Briefcase,
      stat: 'Avg. +24% interview score improvement in 3 sessions',
      badge: 'Role-Specific Depth',
      benefits: [
        'Structured, domain-deep mock interviews tailored to your exact experience bracket',
        'Detailed critique on architectural trade-offs, leadership, and metric ownership',
        'Track score progression across sessions and pinpoint hidden resume gaps',
        'Unlimited AI Resume Builder & tailoring on Pro and Premium plans',
        'Direct job matches ranked dynamically by your live interview readiness',
      ],
    },
    switcher: {
      id: 'switcher',
      title: 'Career Switcher',
      subtitle: 'Professionals pivoting into Product, Tech, Data, or Business roles',
      icon: Compass,
      stat: 'Clear 30-day skill & role transition roadmap',
      badge: 'Guided Domain Pivot',
      benefits: [
        'Identify the exact gap between your current background and target role expectations',
        'Percentile benchmarking so you know when you are truly interview-ready',
        'Personalised 30-day improvement plan and step-by-step growth roadmap (Premium)',
        'Curated course recommendations mapped to your weakest evaluation areas',
        'AI resume repositioning that translates past achievements into target-role keywords',
      ],
    },
  };

  const activePersona = personas[selectedPersona];

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!fullName.trim() || !email.trim() || password.length < 4) {
      setFormError('Please enter your name, a valid email, and a password (min 4 characters).');
      return;
    }
    setFormError('');
    onSignup(fullName.trim(), email.trim());
  };

  return (
    <div className="min-h-screen flex flex-col bg-white text-[#2D2D2D]">
      {toast && (
        <div className="fixed bottom-5 right-5 z-50 bg-[#003A9B] text-white px-4 py-3 rounded-lg shadow-lg text-sm flex items-center gap-2 animate-fadeIn">
          <Sparkles className="w-4 h-4 text-[#E8F0FC]" />
          <span>{toast.message}</span>
        </div>
      )}

      {/* Sticky Top Navbar */}
      <header className="sticky top-0 z-40 bg-white/95 backdrop-blur border-b border-[#E4E2E0]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <HireMateLogo onClick={() => navigate('/')} />

          <nav className="hidden md:flex items-center gap-8 text-sm font-medium text-[#2D2D2D]">
            <a href="#features" className="hover:text-[#2557A7] transition-colors">Features</a>
            <a href="#how-it-works" className="hover:text-[#2557A7] transition-colors">How it works</a>
            <button
              type="button"
              onClick={() => navigate('/pricing')}
              className="hover:text-[#2557A7] transition-colors"
            >
              Pricing
            </button>
          </nav>

          <div className="flex items-center gap-3">
            {currentUser ? (
              <button
                onClick={() => navigate('/app/home')}
                className="px-5 py-2 rounded-full bg-[#2557A7] hover:bg-[#1D4486] text-white text-sm font-semibold font-heading transition-all shadow-sm"
              >
                Go to Workspace
              </button>
            ) : (
              <>
                <button
                  onClick={() => navigate('/login')}
                  className="px-4 py-2 text-sm font-semibold text-[#2557A7] hover:bg-[#E8F0FC] rounded-full transition-colors font-heading"
                >
                  Log in
                </button>
                <a
                  href="#signup-card"
                  className="px-5 py-2 rounded-full bg-[#2557A7] hover:bg-[#1D4486] text-white text-sm font-semibold font-heading transition-all shadow-sm"
                >
                  Sign up
                </a>
              </>
            )}
          </div>
        </div>
      </header>

      {/* Hero Section: Two-Column Split (Left floating hiring collage, Right signup card) */}
      <section className="relative overflow-hidden bg-gradient-to-b from-[#F8FAFD] to-white border-b border-[#E4E2E0]">
        {/* Decorative light blue background blobs */}
        <div className="absolute -top-24 -left-24 w-96 h-96 rounded-full bg-[#E8F0FC]/80 blur-3xl pointer-events-none" />
        <div className="absolute top-40 left-1/3 w-72 h-72 rounded-full bg-[#2557A7]/5 blur-2xl pointer-events-none" />

        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 lg:py-16">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-8 items-center">
            {/* LEFT (55% -> 7 cols): Headline + Floating Hiring Visuals */}
            <div className="lg:col-span-7 space-y-6 relative">
              <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#E8F0FC] text-[#003A9B] text-xs font-semibold font-heading">
                <Sparkles className="w-3.5 h-3.5 text-[#2557A7]" />
                AI-Powered Career & Mock Interview Portal
              </div>

              <h1 className="text-3xl sm:text-4xl lg:text-[44px] font-bold text-[#003A9B] leading-tight tracking-tight">
                Know exactly where you stand before your next interview
              </h1>

              <p className="text-base sm:text-lg text-[#6F6F6F] max-w-2xl leading-relaxed">
                Practice with AI that gives real, role-specific feedback, analyses your resume, and benchmarks your readiness—so you walk in confident, not guessing.
              </p>

              {/* Floating Hiring Collage */}
              <div className="relative pt-4 pb-6 min-h-[290px] sm:min-h-[310px]">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 relative z-10">
                  {/* Floating Card 1: Interview Score */}
                  <div className="animate-float-1 bg-white rounded-xl border border-[#E4E2E0] p-4 shadow-md flex items-center justify-between">
                    <div>
                      <p className="text-xs text-[#6F6F6F] font-medium">AI Interview Score</p>
                      <div className="flex items-baseline gap-2 mt-1">
                        <span className="text-2xl font-bold text-[#003A9B] font-heading">82</span>
                        <span className="text-xs text-[#6F6F6F]">/ 100</span>
                        <span className="text-xs font-semibold text-[#1B7F4B] bg-[#1B7F4B]/10 px-2 py-0.5 rounded-full">
                          +14% vs last
                        </span>
                      </div>
                    </div>
                    <div className="w-11 h-11 rounded-full bg-[#E8F0FC] flex items-center justify-center text-[#2557A7] font-bold font-heading text-sm">
                      A
                    </div>
                  </div>

                  {/* Floating Card 2: Percentile Badge */}
                  <div className="animate-float-2 bg-white rounded-xl border border-[#E4E2E0] p-4 shadow-md flex items-center gap-3.5">
                    <div className="w-10 h-10 rounded-lg bg-[#1B7F4B]/10 flex items-center justify-center text-[#1B7F4B] shrink-0">
                      <Award className="w-5 h-5" />
                    </div>
                    <div>
                      <span className="inline-block text-xs font-bold text-[#1B7F4B] uppercase tracking-wide font-heading">
                        Percentile: Top 18%
                      </span>
                      <p className="text-xs text-[#6F6F6F] mt-0.5">Benchmarked across 14,200+ Product candidates</p>
                    </div>
                  </div>

                  {/* Floating Card 3: AI Interviewer Bubble */}
                  <div className="animate-float-3 bg-[#003A9B] text-white rounded-xl p-4 shadow-md sm:col-span-2">
                    <div className="flex items-center justify-between mb-1.5">
                      <span className="text-xs font-semibold text-[#E8F0FC] flex items-center gap-1.5 font-heading">
                        <MessageSquare className="w-3.5 h-3.5" /> AI Interviewer • Follow-up Question
                      </span>
                      <span className="text-[11px] bg-white/15 px-2 py-0.5 rounded-full">Role-Tailored</span>
                    </div>
                    <p className="text-sm text-white/95 leading-snug">
                      “You mentioned lifting activation by 18% on your resume—which guardrail metric did you track to ensure retention didn’t dip?”
                    </p>
                  </div>

                  {/* Floating Card 4: Resume ATS Card */}
                  <div className="animate-float-2 bg-white rounded-xl border border-[#E4E2E0] p-3.5 shadow-sm flex items-center justify-between">
                    <div className="flex items-center gap-2.5">
                      <div className="w-9 h-9 rounded-lg bg-[#E8F0FC] flex items-center justify-center text-[#2557A7]">
                        <FileText className="w-4 h-4" />
                      </div>
                      <div>
                        <p className="text-xs font-semibold text-[#2D2D2D] font-heading">Resume ATS Check</p>
                        <p className="text-[11px] text-[#6F6F6F]">3 skills auto-synced</p>
                      </div>
                    </div>
                    <span className="px-2.5 py-1 rounded-full bg-[#1B7F4B]/10 text-[#1B7F4B] text-xs font-bold font-heading">
                      ATS 91%
                    </span>
                  </div>

                  {/* Floating Card 5: Job Match & Calendar */}
                  <div className="animate-float-1 bg-white rounded-xl border border-[#E4E2E0] p-3.5 shadow-sm flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#E8F0FC] text-[#2557A7] text-xs font-semibold font-heading">
                      <Target className="w-3.5 h-3.5" /> Job Match 94%
                    </span>
                    <span className="inline-flex items-center gap-1 text-xs text-[#6F6F6F]">
                      <Calendar className="w-3.5 h-3.5 text-[#2557A7]" /> Thu 3:00 PM
                    </span>
                  </div>
                </div>
              </div>
            </div>

            {/* RIGHT (45% -> 5 cols): Signup Card */}
            <div className="lg:col-span-5" id="signup-card">
              <div className="bg-white rounded-xl border border-[#E4E2E0] shadow-lg p-6 sm:p-8">
                <h2 className="text-xl font-bold text-[#2D2D2D] font-heading">
                  Create your free HireMate account
                </h2>
                <p className="text-sm text-[#6F6F6F] mt-1">
                  Start practicing in under 60 seconds.
                </p>

                <form onSubmit={handleSubmit} className="mt-5 space-y-4">
                  {formError && (
                    <div className="p-3 rounded-lg bg-[#C62828]/10 border border-[#C62828]/30 text-xs text-[#C62828]">
                      {formError}
                    </div>
                  )}
                  <div>
                    <label className="block text-xs font-semibold text-[#2D2D2D] mb-1">Full name</label>
                    <input
                      type="text"
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      placeholder="e.g. Aarav Sharma"
                      className="w-full px-3.5 py-2.5 rounded-lg border border-[#E4E2E0] text-sm focus:outline-none focus:border-[#2557A7] focus:ring-2 focus:ring-[#2557A7]/20"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#2D2D2D] mb-1">Email address</label>
                    <input
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="you@example.com"
                      className="w-full px-3.5 py-2.5 rounded-lg border border-[#E4E2E0] text-sm focus:outline-none focus:border-[#2557A7] focus:ring-2 focus:ring-[#2557A7]/20"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#2D2D2D] mb-1">Password</label>
                    <input
                      type="password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Create a password"
                      className="w-full px-3.5 py-2.5 rounded-lg border border-[#E4E2E0] text-sm focus:outline-none focus:border-[#2557A7] focus:ring-2 focus:ring-[#2557A7]/20"
                    />
                  </div>

                  <button
                    type="submit"
                    className="w-full py-3 rounded-full bg-[#2557A7] hover:bg-[#1D4486] text-white font-semibold text-sm font-heading transition-all shadow-sm flex items-center justify-center gap-2"
                  >
                    Create account <ArrowRight className="w-4 h-4" />
                  </button>
                </form>

                <div className="my-5 flex items-center gap-3">
                  <div className="h-px bg-[#E4E2E0] flex-1" />
                  <span className="text-xs text-[#6F6F6F] uppercase">or continue with</span>
                  <div className="h-px bg-[#E4E2E0] flex-1" />
                </div>

                {/* SSO Signup Buttons */}
                <div className="grid grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => onSignup('Google Candidate', 'candidate.google@hiremate.in')}
                    className="py-2.5 px-3 rounded-lg border border-[#E4E2E0] hover:bg-[#F3F2F1] text-xs font-semibold text-[#2D2D2D] flex items-center justify-center gap-2 transition-colors"
                  >
                    <span className="w-4 h-4 rounded-full bg-[#EA4335] text-white text-[10px] font-bold flex items-center justify-center">
                      G
                    </span>
                    Google
                  </button>
                  <button
                    type="button"
                    onClick={() => onSignup('LinkedIn Candidate', 'candidate.linkedin@hiremate.in')}
                    className="py-2.5 px-3 rounded-lg border border-[#E4E2E0] hover:bg-[#F3F2F1] text-xs font-semibold text-[#2D2D2D] flex items-center justify-center gap-2 transition-colors"
                  >
                    <span className="w-4 h-4 rounded bg-[#0A66C2] text-white text-[10px] font-bold flex items-center justify-center">
                      in
                    </span>
                    LinkedIn
                  </button>
                </div>

                <div className="mt-5 pt-4 border-t border-[#E4E2E0] text-center space-y-2">
                  <p className="text-xs text-[#6F6F6F]">
                    Already have an account?{' '}
                    <button
                      type="button"
                      onClick={() => navigate('/login')}
                      className="text-[#2557A7] font-semibold hover:underline"
                    >
                      Log in
                    </button>
                  </p>
                  <p className="text-[11px] text-[#1B7F4B] font-medium flex items-center justify-center gap-1">
                    <CheckCircle2 className="w-3.5 h-3.5" /> Free forever plan • No card required
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Persona Selector Section ("Who are you preparing as?") */}
      <section className="py-16 bg-[#F3F2F1] border-b border-[#E4E2E0]">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto mb-10">
            <h2 className="text-2xl sm:text-3xl font-bold text-[#003A9B]">
              Who are you preparing as?
            </h2>
            <p className="text-sm sm:text-base text-[#6F6F6F] mt-2">
              Select your career stage to see how HireMate tailors interviews, resume insights, and growth plans for you.
            </p>
          </div>

          {/* 3 Clickable Persona Cards */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
            {Object.values(personas).map((p) => {
              const Icon = p.icon;
              const isSelected = selectedPersona === p.id;
              return (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => setSelectedPersona(p.id)}
                  className={`text-left p-5 rounded-xl border-2 transition-all duration-200 ${
                    isSelected
                      ? 'border-[#2557A7] bg-[#E8F0FC] shadow-md -translate-y-0.5'
                      : 'border-[#E4E2E0] bg-white hover:border-[#2557A7]/50 hover:shadow-sm'
                  }`}
                >
                  <div className="flex items-center justify-between mb-3">
                    <div
                      className={`w-10 h-10 rounded-lg flex items-center justify-center ${
                        isSelected ? 'bg-[#2557A7] text-white' : 'bg-[#E8F0FC] text-[#2557A7]'
                      }`}
                    >
                      <Icon className="w-5 h-5" />
                    </div>
                    {isSelected && (
                      <span className="text-xs font-semibold text-[#2557A7] bg-white px-2.5 py-0.5 rounded-full font-heading">
                        Selected
                      </span>
                    )}
                  </div>
                  <h3 className="text-lg font-bold text-[#2D2D2D]">{p.title}</h3>
                  <p className="text-xs text-[#6F6F6F] mt-1 leading-relaxed">{p.subtitle}</p>
                </button>
              );
            })}
          </div>

          {/* Smooth In-Page Transition Benefits Panel */}
          <div
            key={activePersona.id}
            className="bg-white rounded-xl border border-[#E4E2E0] p-6 sm:p-8 shadow-sm animate-fadeIn"
          >
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
              <div className="lg:col-span-8 space-y-4">
                <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#E8F0FC] text-[#2557A7] text-xs font-semibold font-heading">
                  {activePersona.badge}
                </div>
                <h3 className="text-xl sm:text-2xl font-bold text-[#003A9B]">
                  How HireMate accelerates {activePersona.title}s
                </h3>
                <ul className="space-y-2.5">
                  {activePersona.benefits.map((b, i) => (
                    <li key={i} className="flex items-start gap-2.5 text-sm text-[#2D2D2D]">
                      <CheckCircle2 className="w-4 h-4 text-[#1B7F4B] shrink-0 mt-0.5" />
                      <span>{b}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="lg:col-span-4 bg-[#F8FAFD] rounded-xl border border-[#E4E2E0] p-5 space-y-4">
                <div className="text-xs font-semibold uppercase tracking-wider text-[#6F6F6F] font-heading">
                  Outcome Benchmark
                </div>
                <div className="text-xl font-bold text-[#003A9B] font-heading leading-snug">
                  {activePersona.stat}
                </div>
                <p className="text-xs text-[#6F6F6F]">
                  Includes unlimited resume uploads & AI gap detection on every plan.
                </p>
                <a
                  href="#signup-card"
                  className="w-full py-2.5 px-4 rounded-full bg-[#2557A7] hover:bg-[#1D4486] text-white text-xs font-semibold font-heading flex items-center justify-center gap-1.5 transition-colors"
                >
                  Start as {activePersona.title} <ChevronRight className="w-4 h-4" />
                </a>
              </div>
            </div>
          </div>

          {/* Check Pricing Button */}
          <div className="mt-8 text-center">
            <button
              type="button"
              onClick={() => navigate('/pricing')}
              className="inline-flex items-center gap-2 px-8 py-3.5 rounded-full bg-[#003A9B] hover:bg-[#1D4486] text-white font-semibold text-sm font-heading shadow-md transition-all"
            >
              Check Pricing & Compare Plans <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </section>

      {/* How It Works Strip */}
      <section id="how-it-works" className="py-16 bg-white border-b border-[#E4E2E0]">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto mb-12">
            <h2 className="text-2xl sm:text-3xl font-bold text-[#003A9B]">How HireMate Works</h2>
            <p className="text-sm text-[#6F6F6F] mt-2">Four structured steps from resume upload to job-ready confidence.</p>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {[
              { step: '01', title: 'Set Role & Experience', desc: 'Choose your target role, experience bracket, and preferred job type.' },
              { step: '02', title: 'Upload or Build Resume', desc: 'Upload existing PDFs unlimited times or generate an ATS resume with AI.' },
              { step: '03', title: 'Take AI Mock Interview', desc: 'Answer conversational, resume-aware questions via text or voice.' },
              { step: '04', title: 'Act on Your Report', desc: 'Sync spoken skills to your resume, follow roadmaps, and apply to matched jobs.' },
            ].map((item) => (
              <div key={item.step} className="p-5 rounded-xl border border-[#E4E2E0] bg-[#F8FAFD]">
                <span className="text-xs font-bold text-[#2557A7] bg-[#E8F0FC] px-2.5 py-1 rounded-full font-heading">
                  Step {item.step}
                </span>
                <h3 className="text-base font-bold text-[#2D2D2D] mt-3">{item.title}</h3>
                <p className="text-xs text-[#6F6F6F] mt-1.5 leading-relaxed">{item.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Features Grid */}
      <section id="features" className="py-16 bg-[#F3F2F1]">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto mb-12">
            <h2 className="text-2xl sm:text-3xl font-bold text-[#003A9B]">Everything You Need to Land the Offer</h2>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {[
              { icon: MessageSquare, title: 'AI Mock Interviews', desc: 'Conversational follow-ups grounded in your actual resume projects and target role.' },
              { icon: Target, title: 'Role-Specific Practice', desc: 'Tailored question banks for Product, Software, Data, Design, Marketing, HR & Finance.' },
              { icon: BarChart3, title: 'Benchmark Scoring', desc: '6-dimension scorecards with peer percentiles and longitudinal progress tracking.' },
              { icon: FileText, title: 'ATS Resume Builder', desc: 'Auto-captures skills you mentioned in interviews so you can add them in 1 click.' },
              { icon: Briefcase, title: 'Dynamic Placement Matches', desc: 'Open roles ranked by live match % that updates as your interview scores rise.' },
              { icon: Users, title: '1:1 Interview Buddy', desc: 'Book live mock rounds with industry mentors—50% off your first session, and 1 free session every month on Premium.' },
            ].map((f, idx) => {
              const Icon = f.icon;
              return (
                <div key={idx} className="bg-white p-6 rounded-xl border border-[#E4E2E0] shadow-sm">
                  <div className="w-10 h-10 rounded-lg bg-[#E8F0FC] text-[#2557A7] flex items-center justify-center mb-4">
                    <Icon className="w-5 h-5" />
                  </div>
                  <h3 className="text-base font-bold text-[#2D2D2D]">{f.title}</h3>
                  <p className="text-xs text-[#6F6F6F] mt-1.5 leading-relaxed">{f.desc}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-white border-t border-[#E4E2E0] py-8 mt-auto">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-4">
          <HireMateLogo size="sm" onClick={() => navigate('/')} />
          <p className="text-xs text-[#6F6F6F]">
            © {new Date().getFullYear()} HireMate Career Technologies. Built for confident candidates.
          </p>
          <div className="flex items-center gap-5 text-xs text-[#6F6F6F]">
            <button onClick={() => navigate('/pricing')} className="hover:text-[#2557A7]">Pricing</button>
            <button onClick={() => navigate('/login')} className="hover:text-[#2557A7]">Log in</button>
          </div>
        </div>
      </footer>
    </div>
  );
}

// ============================================================================
// LOGIN PAGE ( /login )
// ============================================================================
function LoginPage({ navigate, loginNotice, onLogin, toast }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPw, setShowPw] = useState(false);
  const [error, setError] = useState('');
  const [forgotOpen, setForgotOpen] = useState(false);
  const [resetSent, setResetSent] = useState(false);

  const handleLogin = (e) => {
    e.preventDefault();
    const cleanEmail = email.trim().toLowerCase();
    const demoMatch = DEMO_ACCOUNTS[cleanEmail];
    if (demoMatch) {
      if (password === demoMatch.password) {
        setError('');
        onLogin(demoMatch);
        return;
      } else {
        setError('Invalid password. Hint: Demo accounts use 123456.');
        return;
      }
    }
    if (cleanEmail && password.length >= 4) {
      setError('');
      onLogin({
        id: `user-${Date.now()}`,
        name: cleanEmail.split('@')[0],
        email: cleanEmail,
        plan: 'Free',
        phone: '+91 98000 11223',
        location: 'Bengaluru, India',
        headline: 'HireMate Candidate',
        linkedin: '',
      });
      return;
    }
    setError('Please enter a valid email and password.');
  };

  return (
    <div className="min-h-screen bg-[#F3F2F1] flex flex-col">
      {toast && (
        <div className="fixed bottom-5 right-5 z-50 bg-[#003A9B] text-white px-4 py-3 rounded-lg shadow-lg text-sm">
          {toast.message}
        </div>
      )}

      <header className="bg-white border-b border-[#E4E2E0] px-6 h-16 flex items-center justify-between">
        <HireMateLogo onClick={() => navigate('/')} />
        <button
          onClick={() => navigate('/pricing')}
          className="text-sm font-semibold text-[#2557A7] hover:underline font-heading"
        >
          View Pricing
        </button>
      </header>

      <div className="flex-1 flex items-center justify-center p-4 py-10">
        <div className="w-full max-w-md space-y-5">
          {loginNotice && (
            <div className="p-3.5 rounded-xl bg-[#E8F0FC] border border-[#2557A7]/30 text-xs text-[#003A9B] font-medium flex items-center gap-2">
              <AlertCircle className="w-4 h-4 text-[#2557A7] shrink-0" />
              <span>{loginNotice}</span>
            </div>
          )}

          <div className="bg-white rounded-xl border border-[#E4E2E0] shadow-md p-6 sm:p-8">
            <h1 className="text-2xl font-bold text-[#2D2D2D]">Welcome back</h1>
            <p className="text-sm text-[#6F6F6F] mt-1">Sign in to continue your interview prep.</p>

            <form onSubmit={handleLogin} className="mt-6 space-y-4">
              {error && (
                <div className="p-3 rounded-lg bg-[#C62828]/10 border border-[#C62828]/30 text-xs text-[#C62828]">
                  {error}
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold text-[#2D2D2D] mb-1">Email</label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="admin1@hiremate.in"
                  className="w-full px-3.5 py-2.5 rounded-lg border border-[#E4E2E0] text-sm focus:outline-none focus:border-[#2557A7]"
                />
              </div>

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="block text-xs font-semibold text-[#2D2D2D]">Password</label>
                  <button
                    type="button"
                    onClick={() => {
                      setForgotOpen(true);
                      setResetSent(false);
                    }}
                    className="text-xs text-[#2557A7] hover:underline"
                  >
                    Forgot password?
                  </button>
                </div>
                <div className="relative">
                  <input
                    type={showPw ? 'text' : 'password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="123456"
                    className="w-full px-3.5 py-2.5 rounded-lg border border-[#E4E2E0] text-sm focus:outline-none focus:border-[#2557A7] pr-10"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPw(!showPw)}
                    className="absolute right-3 top-2.5 text-[#6F6F6F] hover:text-[#2D2D2D]"
                    aria-label="Toggle password visibility"
                  >
                    {showPw ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                className="w-full py-3 rounded-full bg-[#2557A7] hover:bg-[#1D4486] text-white font-semibold text-sm font-heading transition-all shadow-sm"
              >
                Log in
              </button>
            </form>

            <div className="my-5 flex items-center gap-3">
              <div className="h-px bg-[#E4E2E0] flex-1" />
              <span className="text-xs text-[#6F6F6F]">or</span>
              <div className="h-px bg-[#E4E2E0] flex-1" />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() =>
                  onLogin({
                    id: 'sso-g',
                    name: 'Google User',
                    email: 'google.user@hiremate.in',
                    plan: 'Free',
                    phone: '',
                    location: 'Bengaluru, India',
                    headline: 'Candidate',
                    linkedin: '',
                  })
                }
                className="py-2.5 px-3 rounded-lg border border-[#E4E2E0] hover:bg-[#F3F2F1] text-xs font-semibold flex items-center justify-center gap-2"
              >
                <span className="w-4 h-4 rounded-full bg-[#EA4335] text-white text-[10px] font-bold flex items-center justify-center">G</span>
                Google
              </button>
              <button
                type="button"
                onClick={() =>
                  onLogin({
                    id: 'sso-in',
                    name: 'LinkedIn User',
                    email: 'linkedin.user@hiremate.in',
                    plan: 'Free',
                    phone: '',
                    location: 'Mumbai, India',
                    headline: 'Candidate',
                    linkedin: '',
                  })
                }
                className="py-2.5 px-3 rounded-lg border border-[#E4E2E0] hover:bg-[#F3F2F1] text-xs font-semibold flex items-center justify-center gap-2"
              >
                <span className="w-4 h-4 rounded bg-[#0A66C2] text-white text-[10px] font-bold flex items-center justify-center">in</span>
                LinkedIn
              </button>
            </div>

            <p className="text-xs text-center text-[#6F6F6F] mt-5">
              New to HireMate?{' '}
              <button onClick={() => navigate('/')} className="text-[#2557A7] font-semibold hover:underline">
                Create a free account
              </button>
            </p>
          </div>

          {/* Demo Accounts Quick-Fill Card */}
          <div className="bg-white rounded-xl border border-[#2557A7]/30 p-4 shadow-sm">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-bold text-[#003A9B] uppercase tracking-wider font-heading">
                Demo Accounts (Password: 123456)
              </span>
              <span className="text-[11px] text-[#6F6F6F]">Click to autofill</span>
            </div>
            <div className="space-y-2">
              {Object.values(DEMO_ACCOUNTS).map((acc) => (
                <button
                  key={acc.email}
                  type="button"
                  onClick={() => {
                    setEmail(acc.email);
                    setPassword('123456');
                    setError('');
                  }}
                  className="w-full flex items-center justify-between px-3 py-2 rounded-lg bg-[#F8FAFD] hover:bg-[#E8F0FC] border border-[#E4E2E0] text-left transition-colors"
                >
                  <div>
                    <div className="text-xs font-semibold text-[#2D2D2D]">{acc.email}</div>
                    <div className="text-[11px] text-[#6F6F6F]">{acc.name}</div>
                  </div>
                  <span
                    className={`text-[11px] font-bold px-2.5 py-0.5 rounded-full font-heading ${
                      acc.plan === 'Premium'
                        ? 'bg-[#003A9B] text-white'
                        : acc.plan === 'Pro'
                        ? 'bg-[#2557A7] text-white'
                        : 'bg-[#E8F0FC] text-[#2557A7]'
                    }`}
                  >
                    {acc.plan} ({PLAN_CONFIG[acc.plan].priceLabel})
                  </span>
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      <Modal open={forgotOpen} onClose={() => setForgotOpen(false)} title="Reset Password (Demo)">
        {resetSent ? (
          <div className="space-y-4 text-center py-2">
            <CheckCircle2 className="w-10 h-10 text-[#1B7F4B] mx-auto" />
            <p className="text-sm text-[#2D2D2D]">
              If an account exists for <strong>{email || 'your email'}</strong>, a reset link has been dispatched. For demo accounts, use password <code className="bg-[#F3F2F1] px-1.5 py-0.5 rounded">123456</code>.
            </p>
            <button
              onClick={() => setForgotOpen(false)}
              className="px-6 py-2 rounded-full bg-[#2557A7] text-white text-xs font-semibold font-heading"
            >
              Back to Login
            </button>
          </div>
        ) : (
          <div className="space-y-4">
            <p className="text-xs text-[#6F6F6F]">Enter your registered email address to receive a password reset link.</p>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className="w-full px-3.5 py-2.5 rounded-lg border border-[#E4E2E0] text-sm"
            />
            <button
              onClick={() => setResetSent(true)}
              className="w-full py-2.5 rounded-full bg-[#2557A7] text-white text-xs font-semibold font-heading"
            >
              Send Reset Link
            </button>
          </div>
        )}
      </Modal>
    </div>
  );
}

// ============================================================================
// PRICING PAGE ( /pricing )
// ============================================================================
function PricingPage({ currentUser, activePlanKey, navigate, onSelectPlan, toast }) {
  const [openFaq, setOpenFaq] = useState(0);

  const rows = [
    { label: 'Mock interviews per month', free: '5 interviews', pro: '30 interviews', premium: 'Unlimited' },
    { label: 'AI Feedback depth', free: 'Basic summary', pro: 'Detailed role-based', premium: 'Detailed role-based' },
    { label: 'Role-specific practice', free: 'Limited roles', pro: 'All 12+ roles', premium: 'All 12+ roles' },
    { label: 'Benchmark percentile score', free: true, pro: true, premium: true },
    { label: 'Resume upload & AI analysis', free: 'Unlimited', pro: 'Unlimited', premium: 'Unlimited' },
    { label: 'AI Resume Builder', free: '1 free build', pro: 'Unlimited', premium: 'Unlimited' },
    { label: 'Personalised improvement plan', free: false, pro: false, premium: true },
    { label: '30-day growth roadmap', free: false, pro: false, premium: true },
    { label: 'Course recommendations', free: 'Basic', pro: 'Full catalog', premium: 'Full catalog' },
    { label: 'Placement job suggestions', free: 'Limited', pro: 'Full live matches', premium: 'Full live matches' },
    { label: 'Interview records & history', free: 'Last 5 sessions', pro: 'Full history', premium: 'Full history' },
    { label: 'Interview Buddy (1:1 expert)', free: '50% off 1st session', pro: '50% off 1st session', premium: '50% off 1st session' },
    { label: 'Free 1:1 Interview Buddy session', free: false, pro: false, premium: '1 free session / month' },
    { label: 'Face ID identity check before interviews', free: true, pro: true, premium: true },
  ];

  const renderCell = (val) => {
    if (val === true) return <Check className="w-5 h-5 text-[#1B7F4B] mx-auto" />;
    if (val === false) return <span className="text-[#6F6F6F]">—</span>;
    return <span className="text-xs sm:text-sm font-medium text-[#2D2D2D]">{val}</span>;
  };

  const faqs = [
    { q: 'Can I upload my existing resume multiple times on the Free plan?', a: 'Yes! Uploading and analyzing your existing PDF/DOCX resumes is 100% unlimited across Free, Pro, and Premium plans. Only creating/exporting a new resume with our AI Resume Builder is limited to 1 free use on the Free plan.' },
    { q: 'How does the 50% discount on Interview Buddy work?', a: 'Every user on any plan gets 50% off their very first 1:1 live session with an industry expert (₹499 instead of ₹999). Subsequent sessions are billed at the standard ₹999 rate.' },
    { q: 'What is the free monthly Interview Buddy session on Premium?', a: 'Premium members get one free 45-minute 1:1 live mock interview with an industry expert every calendar month. It is applied automatically when you book, resets on the 1st of each month, and unused sessions do not roll over. Your 50% off first-session offer stays available for any extra sessions.' },
    { q: 'Why does HireMate ask for my face and camera?', a: 'Face ID makes sure only you can take interviews on your profile. You register once, then a quick camera check confirms it is you before each interview. We save a numeric face template, not your photo, and you can delete it any time in Settings. Your video is never recorded or uploaded.' },
    { q: 'Can I cancel or switch plans anytime?', a: 'Yes, all paid subscriptions are billed monthly and can be cancelled at any time without lock-in.' },
  ];

  return (
    <div className="min-h-screen bg-[#F3F2F1] flex flex-col">
      {toast && (
        <div className="fixed bottom-5 right-5 z-50 bg-[#003A9B] text-white px-4 py-3 rounded-lg shadow-lg text-sm">
          {toast.message}
        </div>
      )}

      <header className="bg-white border-b border-[#E4E2E0] sticky top-0 z-30">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <HireMateLogo onClick={() => navigate('/')} />
          <div className="flex items-center gap-3">
            {currentUser ? (
              <button
                onClick={() => navigate('/app/home')}
                className="px-5 py-2 rounded-full bg-[#2557A7] text-white text-xs font-semibold font-heading"
              >
                Back to App ({activePlanKey})
              </button>
            ) : (
              <>
                <button
                  onClick={() => navigate('/login')}
                  className="px-4 py-2 text-xs font-semibold text-[#2557A7] font-heading"
                >
                  Log in
                </button>
                <button
                  onClick={() => navigate('/')}
                  className="px-5 py-2 rounded-full bg-[#2557A7] text-white text-xs font-semibold font-heading"
                >
                  Sign up Free
                </button>
              </>
            )}
          </div>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-12 flex-1 w-full">
        <div className="text-center max-w-2xl mx-auto mb-10">
          <h1 className="text-3xl sm:text-4xl font-bold text-[#003A9B]">
            Simple, Transparent Career Prep Pricing
          </h1>
          <p className="text-sm sm:text-base text-[#6F6F6F] mt-2">
            Start free forever. Upgrade when you want deeper role-based feedback, unlimited AI resumes, and a personalised growth roadmap.
          </p>
        </div>

        {/* Comparison Table */}
        <div className="bg-white rounded-xl border border-[#E4E2E0] shadow-md overflow-x-auto">
          <table className="w-full min-w-[680px] border-collapse">
            <thead>
              <tr className="border-b border-[#E4E2E0]">
                <th className="p-6 text-left align-bottom w-1/4 bg-[#F8FAFD]">
                  <span className="text-xs font-bold uppercase tracking-wider text-[#6F6F6F] font-heading">
                    Compare Features
                  </span>
                </th>

                {['Free', 'Pro', 'Premium'].map((planKey) => {
                  const p = PLAN_CONFIG[planKey];
                  const isCurrent = currentUser && activePlanKey === planKey;
                  return (
                    <th
                      key={planKey}
                      className={`p-6 text-center align-top w-1/4 border-l border-[#E4E2E0] ${
                        p.popular ? 'bg-[#E8F0FC]/50' : ''
                      }`}
                    >
                      <div className="min-h-[24px] mb-1">
                        {p.popular && (
                          <span className="inline-block px-3 py-0.5 rounded-full bg-[#2557A7] text-white text-[11px] font-bold uppercase tracking-wide font-heading">
                            Most Popular
                          </span>
                        )}
                        {isCurrent && (
                          <span className="inline-block ml-1 px-2.5 py-0.5 rounded-full bg-[#1B7F4B] text-white text-[11px] font-bold font-heading">
                            Current Plan
                          </span>
                        )}
                      </div>
                      <div className="text-xl font-bold text-[#003A9B] font-heading">{p.name}</div>
                      <div className="mt-2 flex items-baseline justify-center gap-1">
                        <span className="text-3xl font-bold text-[#2D2D2D] font-heading">{p.priceLabel}</span>
                        <span className="text-xs text-[#6F6F6F]">{p.period}</span>
                      </div>
                      <p className="text-xs text-[#6F6F6F] font-normal mt-2">{p.tagline}</p>
                    </th>
                  );
                })}
              </tr>
            </thead>

            <tbody className="divide-y divide-[#E4E2E0]">
              {rows.map((row, idx) => (
                <tr key={idx} className="hover:bg-[#F8FAFD]/80 transition-colors">
                  <td className="p-4 pl-6 text-xs sm:text-sm font-semibold text-[#2D2D2D] bg-[#F8FAFD]/50">
                    {row.label}
                  </td>
                  <td className="p-4 text-center border-l border-[#E4E2E0]">{renderCell(row.free)}</td>
                  <td className="p-4 text-center border-l border-[#E4E2E0] bg-[#E8F0FC]/20">{renderCell(row.pro)}</td>
                  <td className="p-4 text-center border-l border-[#E4E2E0]">{renderCell(row.premium)}</td>
                </tr>
              ))}
            </tbody>

            <tfoot>
              <tr className="border-t-2 border-[#E4E2E0] bg-[#F8FAFD]">
                <td className="p-5 pl-6 text-xs text-[#6F6F6F]">Billed monthly. Cancel anytime.</td>
                {['Free', 'Pro', 'Premium'].map((planKey) => {
                  const p = PLAN_CONFIG[planKey];
                  return (
                    <td key={planKey} className="p-5 text-center border-l border-[#E4E2E0]">
                      <button
                        type="button"
                        onClick={() => onSelectPlan(planKey)}
                        className={`w-full py-2.5 px-4 rounded-full text-xs sm:text-sm font-semibold font-heading transition-all ${
                          p.popular
                            ? 'bg-[#2557A7] hover:bg-[#1D4486] text-white shadow-sm'
                            : 'bg-white hover:bg-[#E8F0FC] text-[#2557A7] border border-[#2557A7]'
                        }`}
                      >
                        Get Started
                      </button>
                    </td>
                  );
                })}
              </tr>
            </tfoot>
          </table>
        </div>

        {/* FAQ */}
        <div className="max-w-3xl mx-auto mt-12">
          <h2 className="text-xl font-bold text-[#003A9B] text-center mb-6">Frequently Asked Questions</h2>
          <div className="space-y-3">
            {faqs.map((item, idx) => (
              <div key={idx} className="bg-white rounded-xl border border-[#E4E2E0] overflow-hidden">
                <button
                  type="button"
                  onClick={() => setOpenFaq(openFaq === idx ? -1 : idx)}
                  className="w-full px-5 py-4 text-left flex items-center justify-between font-semibold text-sm text-[#2D2D2D] font-heading"
                >
                  <span>{item.q}</span>
                  <ChevronDown className={`w-4 h-4 text-[#6F6F6F] transition-transform ${openFaq === idx ? 'rotate-180' : ''}`} />
                </button>
                {openFaq === idx && (
                  <div className="px-5 pb-4 text-xs sm:text-sm text-[#6F6F6F] leading-relaxed border-t border-[#E4E2E0]/60 pt-3">
                    {item.a}
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      </main>
    </div>
  );
}

// ============================================================================
// APP SHELL (Top Ribbon + Left Profile Dropdown + Collapsible Sidebar)
// ============================================================================
function AppShell({
  currentUser,
  activePlan,
  activePlanKey,
  route,
  navigate,
  onLogout,
  interviewsLeft,
  resumeBuildsLeft,
  usage,
  buddyFreeLeft,
  profileCompletionPct,
  toast,
  upgradeModalPlan,
  setUpgradeModalPlan,
  showToast,
  children,
}) {
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const profileRef = useRef(null);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (profileRef.current && !profileRef.current.contains(e.target)) {
        setProfileOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const navItems = [
    { path: '/app/home', label: 'Home', icon: Layers },
    { path: '/app/interview', label: 'Give Interview', icon: MessageSquare, badge: interviewsLeft === Infinity ? '∞' : `${interviewsLeft}` },
    { path: '/app/interview-score', label: 'Interview Score', icon: BarChart3 },
    { path: '/app/resume-builder', label: 'Resume Builder', icon: FileText },
    { path: '/app/overall-score', label: 'Overall Score', icon: Award },
    { path: '/app/placement', label: 'Placement', icon: Briefcase },
    { path: '/app/tech-blog', label: 'Tech Blog', icon: BookOpen },
    { path: '/app/interview-buddy', label: 'Interview Buddy', icon: Users, tag: buddyFreeLeft > 0 ? '1 FREE' : '50% OFF' },
    { path: '/app/records', label: 'Records', icon: Clock },
    { path: '/app/profile', label: 'Profile', icon: User },
    { path: '/app/settings', label: 'Settings', icon: Settings },
  ];

  const interviewsPct =
    activePlan.interviewsPerMonth === Infinity
      ? 100
      : Math.round((interviewsLeft / activePlan.interviewsPerMonth) * 100);

  return (
    <div className="min-h-screen flex flex-col bg-[#F3F2F1] text-[#2D2D2D]">
      {/* Global Toast */}
      {toast && (
        <div className="fixed bottom-5 right-5 z-50 bg-[#003A9B] text-white px-4 py-3 rounded-lg shadow-xl text-xs sm:text-sm flex items-center gap-2 animate-fadeIn">
          <CheckCircle2 className="w-4 h-4 text-[#E8F0FC] shrink-0" />
          <span>{toast.message}</span>
        </div>
      )}

      {/* TOP RIBBON */}
      <header className="sticky top-0 z-40 bg-white border-b border-[#E4E2E0] h-16 px-4 flex items-center justify-between">
        {/* Far Left: Hamburger + Logo + Profile Dropdown */}
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => {
              if (window.innerWidth < 1024) {
                setMobileDrawerOpen(!mobileDrawerOpen);
              } else {
                setSidebarOpen(!sidebarOpen);
              }
            }}
            className="p-2 rounded-lg text-[#2D2D2D] hover:bg-[#F3F2F1] transition-colors"
            aria-label="Toggle navigation menu"
          >
            <Menu className="w-5 h-5" />
          </button>

          <HireMateLogo size="sm" onClick={() => navigate('/app/home')} />

          <div className="h-6 w-px bg-[#E4E2E0] mx-1 hidden sm:block" />

          {/* Profile Section on Top Left Ribbon */}
          <div className="relative" ref={profileRef}>
            <button
              type="button"
              onClick={() => setProfileOpen(!profileOpen)}
              className="flex items-center gap-2.5 px-2.5 py-1.5 rounded-full border border-[#E4E2E0] hover:border-[#2557A7] bg-[#F8FAFD] transition-all"
            >
              <div className="w-7 h-7 rounded-full bg-[#2557A7] text-white text-xs font-bold flex items-center justify-center font-heading">
                {currentUser?.name?.charAt(0)?.toUpperCase() || 'U'}
              </div>
              <span className="text-xs font-semibold text-[#2D2D2D] hidden md:inline max-w-[120px] truncate">
                {currentUser?.name}
              </span>
              <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full border font-heading ${activePlan.badgeBg}`}>
                {activePlanKey}
              </span>
              <ChevronDown className={`w-3.5 h-3.5 text-[#6F6F6F] transition-transform ${profileOpen ? 'rotate-180' : ''}`} />
            </button>

            {/* Profile Dropdown Menu */}
            {profileOpen && (
              <div className="absolute left-0 mt-2 w-80 bg-white rounded-xl border border-[#E4E2E0] shadow-xl z-50 overflow-hidden animate-fadeIn">
                {/* 1. Highlighted Current Plan Header */}
                <div className="p-4 bg-[#E8F0FC]/70 border-b border-[#E4E2E0]">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-xs font-bold text-[#2D2D2D] font-heading">{currentUser?.name}</p>
                      <p className="text-[11px] text-[#6F6F6F]">{currentUser?.email}</p>
                    </div>
                    <span className={`text-xs font-bold px-3 py-1 rounded-full font-heading shadow-xs ${activePlan.badgeBg}`}>
                      {activePlanKey} Plan
                    </span>
                  </div>
                </div>

                {/* 2. Highlighted Remaining Quotas */}
                <div className="p-4 border-b border-[#E4E2E0] space-y-3 bg-white">
                  <div className="text-[11px] font-bold uppercase tracking-wider text-[#003A9B] font-heading">
                    Your Remaining Quota ({activePlanKey})
                  </div>

                  {/* Interviews Left */}
                  <div className="p-2.5 rounded-lg bg-[#E8F0FC]/50 border border-[#2557A7]/20">
                    <div className="flex items-center justify-between text-xs mb-1">
                      <span className="font-semibold text-[#2D2D2D]">Interviews left</span>
                      <span className="font-bold text-[#2557A7] font-heading">
                        {interviewsLeft === Infinity
                          ? 'Unlimited'
                          : `${interviewsLeft} of ${activePlan.interviewsPerMonth}`}
                      </span>
                    </div>
                    <div className="w-full h-1.5 bg-[#E4E2E0] rounded-full overflow-hidden">
                      <div
                        className="h-full bg-[#2557A7] rounded-full transition-all"
                        style={{ width: `${interviewsPct}%` }}
                      />
                    </div>
                  </div>

                  {/* AI Resume Builds Left */}
                  <div className="p-2.5 rounded-lg bg-[#F8FAFD] border border-[#E4E2E0]">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold text-[#2D2D2D]">AI Resume Builds left</span>
                      <span className="font-bold text-[#003A9B] font-heading">
                        {resumeBuildsLeft === Infinity ? 'Unlimited' : `${resumeBuildsLeft} of 1`}
                      </span>
                    </div>
                    <div className="flex items-center justify-between text-[11px] text-[#6F6F6F] mt-1">
                      <span>Resume uploads & analysis</span>
                      <span className="text-[#1B7F4B] font-semibold">Unlimited</span>
                    </div>
                  </div>

                  {/* Interview Buddy Offer */}
                  <div className="flex items-center justify-between text-xs px-1">
                    <span className="text-[#6F6F6F]">Interview Buddy</span>
                    <span className="font-semibold text-[#1B7F4B]">
                      {buddyFreeLeft > 0
                        ? '1 free session this month'
                        : activePlan.buddyFreePerMonth > 0
                        ? 'Free session used · renews on the 1st'
                        : usage.buddyDiscountUsed
                        ? 'Standard ₹999/session'
                        : '50% off 1st session'}
                    </span>
                  </div>
                </div>

                {/* 3. Complete Profile & Resume Links */}
                <div className="p-2 space-y-1">
                  <button
                    type="button"
                    onClick={() => {
                      setProfileOpen(false);
                      navigate('/app/profile');
                    }}
                    className="w-full flex items-center justify-between px-3 py-2 rounded-lg hover:bg-[#F3F2F1] text-xs font-semibold text-[#2D2D2D]"
                  >
                    <span className="flex items-center gap-2">
                      <User className="w-4 h-4 text-[#2557A7]" />
                      Complete your profile
                    </span>
                    <span className="px-2 py-0.5 rounded-full bg-[#E8F0FC] text-[#2557A7] font-bold font-heading">
                      {profileCompletionPct}%
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setProfileOpen(false);
                      navigate('/app/resume-builder');
                    }}
                    className="w-full flex items-center gap-2 px-3 py-2 rounded-lg hover:bg-[#F3F2F1] text-xs font-semibold text-[#2D2D2D]"
                  >
                    <FileText className="w-4 h-4 text-[#2557A7]" />
                    Update / Build your resume
                  </button>

                  {activePlanKey !== 'Premium' && (
                    <button
                      type="button"
                      onClick={() => {
                        setProfileOpen(false);
                        navigate('/pricing');
                      }}
                      className="w-full flex items-center justify-between px-3 py-2 rounded-lg bg-[#E8F0FC]/60 hover:bg-[#E8F0FC] text-xs font-bold text-[#003A9B] font-heading"
                    >
                      <span className="flex items-center gap-2">
                        <Zap className="w-4 h-4 text-[#2557A7]" />
                        Upgrade plan
                      </span>
                      <ChevronRight className="w-4 h-4" />
                    </button>
                  )}

                  <div className="border-t border-[#E4E2E0] my-1" />

                  <button
                    type="button"
                    onClick={() => {
                      setProfileOpen(false);
                      onLogout();
                    }}
                    className="w-full flex items-center gap-2 px-3 py-2 rounded-lg hover:bg-[#C62828]/10 text-xs font-semibold text-[#C62828]"
                  >
                    <LogOut className="w-4 h-4" />
                    Log out
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Right Quick Actions */}
        <div className="flex items-center gap-3">
          <div className="relative">
            <button
              type="button"
              onClick={() => setNotifOpen(!notifOpen)}
              className="p-2 rounded-full hover:bg-[#F3F2F1] text-[#6F6F6F] relative"
              aria-label="Notifications"
            >
              <Bell className="w-5 h-5" />
              <span className="w-2 h-2 rounded-full bg-[#2557A7] absolute top-2 right-2" />
            </button>
            {notifOpen && (
              <div className="absolute right-0 mt-2 w-72 bg-white rounded-xl border border-[#E4E2E0] shadow-lg p-3 z-50 text-xs space-y-2">
                <div className="font-bold text-[#2D2D2D] font-heading px-1">Notifications</div>
                <div className="p-2.5 rounded-lg bg-[#E8F0FC]/60 text-[#2D2D2D]">
                  Your resume ATS score is <strong>84%</strong>. Add 2 interview keywords to hit 92%!
                </div>
                <div className="p-2.5 rounded-lg bg-[#F8FAFD] text-[#6F6F6F]">
                  New 2026 Hiring Trends article published in Tech Blog.
                </div>
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={() => navigate('/app/interview')}
            className="px-4 py-2 rounded-full bg-[#2557A7] hover:bg-[#1D4486] text-white text-xs sm:text-sm font-semibold font-heading shadow-sm flex items-center gap-1.5 transition-all"
          >
            <Play className="w-3.5 h-3.5 fill-current" /> Give Interview
          </button>
        </div>
      </header>

      {/* BODY: Left Sidebar + Main Content */}
      <div className="flex-1 flex relative">
        {/* Desktop Sidebar */}
        <aside
          className={`hidden lg:flex flex-col bg-white border-r border-[#E4E2E0] transition-all duration-200 shrink-0 ${
            sidebarOpen ? 'w-60' : 'w-[72px]'
          }`}
        >
          <nav className="flex-1 py-4 px-2.5 space-y-1">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = route === item.path;
              return (
                <button
                  key={item.path}
                  type="button"
                  onClick={() => navigate(item.path)}
                  title={!sidebarOpen ? item.label : undefined}
                  className={`w-full flex items-center justify-between px-3 py-2.5 rounded-lg text-xs font-semibold transition-all ${
                    isActive
                      ? 'bg-[#E8F0FC] text-[#2557A7] border-l-4 border-[#2557A7]'
                      : 'text-[#2D2D2D] hover:bg-[#F3F2F1]'
                  }`}
                >
                  <span className="flex items-center gap-3 min-w-0">
                    <Icon className={`w-4 h-4 shrink-0 ${isActive ? 'text-[#2557A7]' : 'text-[#6F6F6F]'}`} />
                    {sidebarOpen && <span className="truncate font-heading">{item.label}</span>}
                  </span>
                  {sidebarOpen && item.badge && (
                    <span className="px-2 py-0.5 rounded-full bg-[#2557A7] text-white text-[10px] font-bold font-heading">
                      {item.badge}
                    </span>
                  )}
                  {sidebarOpen && item.tag && (
                    <span className="px-1.5 py-0.5 rounded bg-[#1B7F4B]/10 text-[#1B7F4B] text-[9px] font-bold font-heading">
                      {item.tag}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>

          {/* Referral Card in Sidebar */}
          {sidebarOpen && (
            <div className="p-3 m-3 rounded-xl bg-gradient-to-br from-[#003A9B] to-[#2557A7] text-white space-y-2">
              <div className="flex items-center gap-1.5 text-xs font-bold font-heading">
                <Gift className="w-4 h-4 text-[#E8F0FC]" /> Refer & Earn Pro
              </div>
              <p className="text-[11px] text-white/90 leading-snug">
                Refer 2 friends, get <strong>Pro for 15 days</strong> free!
              </p>
              <button
                type="button"
                onClick={() => navigate('/app/profile')}
                className="w-full py-1.5 rounded-full bg-white text-[#003A9B] text-[11px] font-bold font-heading hover:bg-[#E8F0FC] transition-colors"
              >
                Invite Friends ({usage.referralsCount}/2)
              </button>
            </div>
          )}
        </aside>

        {/* Mobile Drawer */}
        {mobileDrawerOpen && (
          <div className="fixed inset-0 z-50 lg:hidden flex">
            <div className="fixed inset-0 bg-black/40" onClick={() => setMobileDrawerOpen(false)} />
            <div className="relative w-64 bg-white h-full shadow-xl flex flex-col z-10">
              <div className="h-16 px-4 border-b border-[#E4E2E0] flex items-center justify-between">
                <HireMateLogo size="sm" onClick={() => { navigate('/app/home'); setMobileDrawerOpen(false); }} />
                <button onClick={() => setMobileDrawerOpen(false)} className="p-1.5 text-[#6F6F6F]">
                  <X className="w-5 h-5" />
                </button>
              </div>
              <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
                {navItems.map((item) => {
                  const Icon = item.icon;
                  const isActive = route === item.path;
                  return (
                    <button
                      key={item.path}
                      onClick={() => {
                        navigate(item.path);
                        setMobileDrawerOpen(false);
                      }}
                      className={`w-full flex items-center justify-between px-3 py-2.5 rounded-lg text-xs font-semibold ${
                        isActive ? 'bg-[#E8F0FC] text-[#2557A7]' : 'text-[#2D2D2D] hover:bg-[#F3F2F1]'
                      }`}
                    >
                      <span className="flex items-center gap-3">
                        <Icon className="w-4 h-4" />
                        <span className="font-heading">{item.label}</span>
                      </span>
                    </button>
                  );
                })}
              </nav>
            </div>
          </div>
        )}

        {/* Main Workspace Canvas */}
        <main className="flex-1 min-w-0 p-4 sm:p-6 lg:p-8 max-w-7xl mx-auto w-full">
          {children}
        </main>
      </div>

      {/* Demo Upgrade Modal */}
      <Modal
        open={Boolean(upgradeModalPlan)}
        onClose={() => setUpgradeModalPlan(null)}
        title={`Upgrade to HireMate ${upgradeModalPlan || ''}`}
      >
        {upgradeModalPlan && (
          <div className="space-y-4">
            <div className="p-4 rounded-xl bg-[#E8F0FC] border border-[#2557A7]/20">
              <div className="flex items-center justify-between">
                <div>
                  <span className="text-xs font-bold uppercase text-[#2557A7] font-heading">Selected Tier</span>
                  <h4 className="text-lg font-bold text-[#003A9B]">{upgradeModalPlan} Plan</h4>
                </div>
                <div className="text-right">
                  <span className="text-2xl font-bold text-[#2D2D2D] font-heading">
                    {PLAN_CONFIG[upgradeModalPlan]?.priceLabel}
                  </span>
                  <span className="text-xs text-[#6F6F6F]">/month</span>
                </div>
              </div>
            </div>
            <p className="text-xs text-[#6F6F6F] leading-relaxed">
              <strong>Demo Checkout Notice:</strong> In this interactive preview, account tiers are bound to your login credentials (<code className="bg-[#F3F2F1] px-1 rounded">admin1</code> = Free, <code className="bg-[#F3F2F1] px-1 rounded">admin2</code> = Pro, <code className="bg-[#F3F2F1] px-1 rounded">admin3</code> = Premium). Log in with <code className="bg-[#F3F2F1] px-1 rounded">admin2@hiremate.in</code> or <code className="bg-[#F3F2F1] px-1 rounded">admin3@hiremate.in</code> (password <code className="bg-[#F3F2F1] px-1 rounded">123456</code>) to test full Pro/Premium capabilities live!
            </p>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setUpgradeModalPlan(null)}
                className="px-4 py-2 rounded-full border border-[#E4E2E0] text-xs font-semibold text-[#2D2D2D]"
              >
                Close
              </button>
              <button
                type="button"
                onClick={() => {
                  setUpgradeModalPlan(null);
                  showToast(`Demo checkout acknowledged for ${upgradeModalPlan} plan.`, 'success');
                }}
                className="px-5 py-2 rounded-full bg-[#2557A7] text-white text-xs font-semibold font-heading"
              >
                Confirm Demo Preview
              </button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}

// ============================================================================
// APP HOME: STEPWISE ONBOARDING WIZARD + DASHBOARD ( /app/home )
// ============================================================================
function AppHome({
  currentUser,
  activePlan,
  onboarding,
  setOnboarding,
  effectiveRole,
  activeResume,
  interviewsLeft,
  resumeBuildsLeft,
  records,
  usage,
  navigate,
  showToast,
  setUpgradeModalPlan,
  setProfileChecklist,
}) {
  const [step, setStep] = useState(1);
  const [roleSearch, setRoleSearch] = useState('');
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [analyzingResume, setAnalyzingResume] = useState(false);

  const filteredRoles = ROLES_LIST.filter((r) =>
    r.toLowerCase().includes(roleSearch.toLowerCase())
  );

  const toggleJobType = (jt) => {
    setOnboarding((prev) => {
      const exists = prev.jobTypes.includes(jt);
      const next = exists ? prev.jobTypes.filter((x) => x !== jt) : [...prev.jobTypes, jt];
      return { ...prev, jobTypes: next.length ? next : [jt] };
    });
  };

  // Unlimited resume upload & AI analysis on ALL plans
  const handleResumeUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setAnalyzingResume(true);
    setTimeout(() => {
      const newId = `res-${Date.now()}`;
      const newResume = {
        id: newId,
        name: file.name,
        uploadedAt: new Date().toISOString().slice(0, 10),
        atsScore: Math.floor(81 + Math.random() * 12),
        qualifications: [
          `Relevant academic & domain credentials for ${effectiveRole}`,
          'Verified project delivery & analytical problem-solving background',
        ],
        highlights: [
          `Strong alignment with ${onboarding.experience} ${effectiveRole} expectations`,
          'Demonstrated measurable execution across cross-functional initiatives',
        ],
        skills: ['SQL', 'Communication', 'Problem Solving', effectiveRole.split(' ')[0], 'Agile', 'Data Analysis'],
        gaps: [
          'Quantify 2 more bullet points with percentage outcomes',
          `Include role-specific keywords for ${effectiveRole}`,
        ],
      };
      setOnboarding((prev) => ({
        ...prev,
        resumes: [newResume, ...prev.resumes],
        activeResumeId: newId,
      }));
      setProfileChecklist((prev) => ({ ...prev, resumeUploaded: true }));
      setAnalyzingResume(false);
      showToast(`AI analyzed "${file.name}" — ATS Score: ${newResume.atsScore}%`, 'success');
    }, 1100);
  };

  // STEPWISE ONBOARDING WIZARD
  if (!onboarding.completed) {
    return (
      <div className="max-w-3xl mx-auto space-y-6 animate-fadeIn">
        {/* Progress Header */}
        <div className="bg-white rounded-xl border border-[#E4E2E0] p-6 shadow-sm">
          <div className="flex items-center justify-between mb-3">
            <div>
              <span className="text-xs font-bold uppercase tracking-wider text-[#2557A7] font-heading">
                Step {step} of 4 • Career Setup
              </span>
              <h1 className="text-xl sm:text-2xl font-bold text-[#003A9B] mt-0.5">
                Personalise your HireMate AI Coach
              </h1>
            </div>
            <span className="text-xs font-semibold text-[#6F6F6F] font-heading">{step * 25}% complete</span>
          </div>

          <div className="w-full h-2 bg-[#E4E2E0] rounded-full overflow-hidden">
            <div
              className="h-full bg-[#2557A7] transition-all duration-300 rounded-full"
              style={{ width: `${step * 25}%` }}
            />
          </div>

          {/* Step 1: Target Role (Custom Searchable Dropdown) */}
          {step === 1 && (
            <div className="mt-8 space-y-5 animate-fadeIn">
              <div>
                <h2 className="text-lg font-bold text-[#2D2D2D]">Which role are you aiming for?</h2>
                <p className="text-xs text-[#6F6F6F] mt-1">
                  HireMate calibrates interview difficulty, technical depth, and job matches around your target role.
                </p>
              </div>

              <div className="relative">
                <button
                  type="button"
                  onClick={() => setDropdownOpen(!dropdownOpen)}
                  className="w-full px-4 py-3.5 rounded-xl border-2 border-[#2557A7] bg-[#F8FAFD] flex items-center justify-between text-left"
                >
                  <span className="flex items-center gap-2.5 text-sm font-semibold text-[#2D2D2D]">
                    <Briefcase className="w-4 h-4 text-[#2557A7]" />
                    {onboarding.role}
                  </span>
                  <ChevronDown className={`w-4 h-4 text-[#2557A7] transition-transform ${dropdownOpen ? 'rotate-180' : ''}`} />
                </button>

                {dropdownOpen && (
                  <div className="mt-2 bg-white rounded-xl border border-[#E4E2E0] shadow-lg p-3 z-20">
                    <div className="relative mb-2">
                      <Search className="w-4 h-4 text-[#6F6F6F] absolute left-3 top-2.5" />
                      <input
                        type="text"
                        value={roleSearch}
                        onChange={(e) => setRoleSearch(e.target.value)}
                        placeholder="Search roles (e.g. Product Manager, Data Analyst)..."
                        className="w-full pl-9 pr-3 py-2 rounded-lg border border-[#E4E2E0] text-xs focus:outline-none focus:border-[#2557A7]"
                      />
                    </div>
                    <div className="max-h-52 overflow-y-auto divide-y divide-[#F3F2F1]">
                      {filteredRoles.map((r) => (
                        <button
                          key={r}
                          type="button"
                          onClick={() => {
                            setOnboarding((prev) => ({ ...prev, role: r }));
                            setDropdownOpen(false);
                          }}
                          className={`w-full px-3 py-2.5 text-left text-xs font-semibold flex items-center justify-between rounded-lg ${
                            onboarding.role === r ? 'bg-[#E8F0FC] text-[#2557A7]' : 'hover:bg-[#F3F2F1] text-[#2D2D2D]'
                          }`}
                        >
                          <span>{r}</span>
                          {onboarding.role === r && <Check className="w-4 h-4 text-[#2557A7]" />}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              {onboarding.role === 'Other' && (
                <div>
                  <label className="block text-xs font-semibold text-[#2D2D2D] mb-1">Specify your target role</label>
                  <input
                    type="text"
                    value={onboarding.customRole}
                    onChange={(e) => setOnboarding((prev) => ({ ...prev, customRole: e.target.value }))}
                    placeholder="e.g. Cloud Security Architect"
                    className="w-full px-3.5 py-2.5 rounded-lg border border-[#E4E2E0] text-sm"
                  />
                </div>
              )}
            </div>
          )}

          {/* Step 2: Experience Level */}
          {step === 2 && (
            <div className="mt-8 space-y-5 animate-fadeIn">
              <div>
                <h2 className="text-lg font-bold text-[#2D2D2D]">How much experience do you have?</h2>
                <p className="text-xs text-[#6F6F6F] mt-1">
                  Includes Fresher / campus candidates through senior leadership brackets.
                </p>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                {EXPERIENCE_LEVELS.map((exp) => {
                  const selected = onboarding.experience === exp;
                  return (
                    <button
                      key={exp}
                      type="button"
                      onClick={() => setOnboarding((prev) => ({ ...prev, experience: exp }))}
                      className={`p-4 rounded-xl border-2 text-center font-semibold text-sm font-heading transition-all ${
                        selected
                          ? 'border-[#2557A7] bg-[#E8F0FC] text-[#003A9B] shadow-xs'
                          : 'border-[#E4E2E0] bg-white hover:border-[#2557A7]/40 text-[#2D2D2D]'
                      }`}
                    >
                      {exp}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Step 3: Job Type */}
          {step === 3 && (
            <div className="mt-8 space-y-5 animate-fadeIn">
              <div>
                <h2 className="text-lg font-bold text-[#2D2D2D]">What type of opportunity are you looking for?</h2>
                <p className="text-xs text-[#6F6F6F] mt-1">Select one or more options.</p>
              </div>
              <div className="flex flex-wrap gap-3">
                {JOB_TYPES.map((jt) => {
                  const selected = onboarding.jobTypes.includes(jt);
                  return (
                    <button
                      key={jt}
                      type="button"
                      onClick={() => toggleJobType(jt)}
                      className={`px-5 py-3 rounded-full border-2 text-xs sm:text-sm font-semibold font-heading flex items-center gap-2 transition-all ${
                        selected
                          ? 'border-[#2557A7] bg-[#E8F0FC] text-[#003A9B]'
                          : 'border-[#E4E2E0] bg-white text-[#2D2D2D] hover:border-[#2557A7]/40'
                      }`}
                    >
                      {selected && <Check className="w-4 h-4 text-[#2557A7]" />}
                      {jt}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Step 4: Resume Upload (Unlimited) OR AI Resume Builder */}
          {step === 4 && (
            <div className="mt-8 space-y-6 animate-fadeIn">
              <div>
                <h2 className="text-lg font-bold text-[#2D2D2D]">Add your resume for AI question training</h2>
                <p className="text-xs text-[#6F6F6F] mt-1">
                  Upload existing resumes <strong>unlimited times for free</strong> on any plan, or create a new ATS resume using our AI Resume Builder.
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* Unlimited Upload Box */}
                <label className="border-2 border-dashed border-[#2557A7]/50 hover:border-[#2557A7] bg-[#F8FAFD] rounded-xl p-5 flex flex-col items-center justify-center text-center cursor-pointer transition-colors">
                  <Upload className="w-8 h-8 text-[#2557A7] mb-2" />
                  <span className="text-sm font-bold text-[#003A9B] font-heading">
                    {analyzingResume ? 'AI Analyzing Resume...' : 'Upload Existing Resume (PDF/DOCX)'}
                  </span>
                  <span className="text-[11px] text-[#1B7F4B] font-semibold mt-1">
                    Unlimited uploads & AI analysis on all plans
                  </span>
                  <input type="file" accept=".pdf,.doc,.docx" onChange={handleResumeUpload} className="hidden" />
                </label>

                {/* AI Resume Builder Alternative */}
                <div className="border border-[#E4E2E0] bg-white rounded-xl p-5 flex flex-col justify-between">
                  <div>
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-xs font-bold text-[#2557A7] uppercase font-heading">Don’t have one?</span>
                      <span className="text-[11px] px-2 py-0.5 rounded-full bg-[#E8F0FC] text-[#003A9B] font-semibold">
                        {resumeBuildsLeft === Infinity ? 'Unlimited builds' : `${resumeBuildsLeft} free build left`}
                      </span>
                    </div>
                    <h3 className="text-sm font-bold text-[#2D2D2D]">Build with AI Resume Builder</h3>
                    <p className="text-xs text-[#6F6F6F] mt-1">
                      Free plan includes 1 free AI resume build; Pro & Premium include unlimited builds.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setOnboarding((prev) => ({ ...prev, completed: true }));
                      navigate('/app/resume-builder');
                    }}
                    className="mt-4 w-full py-2.5 px-4 rounded-full bg-[#E8F0FC] hover:bg-[#2557A7] text-[#2557A7] hover:text-white text-xs font-bold font-heading transition-colors"
                  >
                    Open AI Resume Builder →
                  </button>
                </div>
              </div>

              {/* Uploaded Resumes List */}
              {onboarding.resumes.length > 0 && (
                <div className="space-y-2">
                  <div className="text-xs font-bold text-[#2D2D2D] font-heading">Your Uploaded Resumes (Select active):</div>
                  {onboarding.resumes.map((r) => (
                    <div
                      key={r.id}
                      onClick={() => setOnboarding((prev) => ({ ...prev, activeResumeId: r.id }))}
                      className={`p-3 rounded-lg border flex items-center justify-between cursor-pointer ${
                        onboarding.activeResumeId === r.id
                          ? 'border-[#2557A7] bg-[#E8F0FC]/50'
                          : 'border-[#E4E2E0] bg-white'
                      }`}
                    >
                      <div className="flex items-center gap-2.5">
                        <FileText className="w-4 h-4 text-[#2557A7]" />
                        <div>
                          <div className="text-xs font-semibold text-[#2D2D2D]">{r.name}</div>
                          <div className="text-[11px] text-[#6F6F6F]">Uploaded {r.uploadedAt}</div>
                        </div>
                      </div>
                      <span className="px-2.5 py-0.5 rounded-full bg-[#1B7F4B]/10 text-[#1B7F4B] text-xs font-bold font-heading">
                        ATS {r.atsScore}%
                      </span>
                    </div>
                  ))}
                </div>
              )}

              {/* AI Resume Insights Card */}
              {activeResume && (
                <div className="p-5 rounded-xl bg-[#F8FAFD] border border-[#2557A7]/30 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-[#003A9B] flex items-center gap-1.5 font-heading">
                      <Sparkles className="w-4 h-4 text-[#2557A7]" /> AI Resume Insights (Used to train your interview)
                    </span>
                    <span className="text-xs font-bold text-[#1B7F4B] font-heading">ATS Score: {activeResume.atsScore}/100</span>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                    <div>
                      <div className="font-semibold text-[#2D2D2D] mb-1">Key Qualifications & Highlights</div>
                      <ul className="space-y-1 text-[#6F6F6F] list-disc pl-4">
                        {activeResume.qualifications.map((q, i) => <li key={i}>{q}</li>)}
                        {activeResume.highlights.map((h, i) => <li key={`h-${i}`}>{h}</li>)}
                      </ul>
                    </div>
                    <div>
                      <div className="font-semibold text-[#2D2D2D] mb-1">Extracted Skills & Detected Gaps</div>
                      <div className="flex flex-wrap gap-1 mb-2">
                        {activeResume.skills.map((s) => (
                          <span key={s} className="px-2 py-0.5 rounded bg-white border border-[#E4E2E0] text-[11px] text-[#2D2D2D]">
                            {s}
                          </span>
                        ))}
                      </div>
                      <p className="text-[11px] text-[#D97706]">Gap: {activeResume.gaps[0]}</p>
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Wizard Navigation Footer */}
          <div className="mt-8 pt-5 border-t border-[#E4E2E0] flex items-center justify-between">
            <button
              type="button"
              disabled={step === 1}
              onClick={() => setStep(step - 1)}
              className="px-4 py-2 rounded-full border border-[#E4E2E0] text-xs font-semibold text-[#2D2D2D] disabled:opacity-40 flex items-center gap-1"
            >
              <ChevronLeft className="w-4 h-4" /> Back
            </button>

            {step < 4 ? (
              <button
                type="button"
                onClick={() => setStep(step + 1)}
                className="px-6 py-2.5 rounded-full bg-[#2557A7] hover:bg-[#1D4486] text-white text-xs font-semibold font-heading flex items-center gap-1.5"
              >
                Next Step <ChevronRight className="w-4 h-4" />
              </button>
            ) : (
              <button
                type="button"
                onClick={() => {
                  setOnboarding((prev) => ({ ...prev, completed: true }));
                  navigate('/app/interview');
                }}
                className="px-6 py-2.5 rounded-full bg-[#1B7F4B] hover:bg-[#15663C] text-white text-xs sm:text-sm font-semibold font-heading flex items-center gap-1.5 shadow-sm"
              >
                Start Your First Interview <ArrowRight className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>
      </div>
    );
  }

  // DASHBOARD VIEW (After Onboarding Completed)
  const latestRecord = records[0];
  return (
    <div className="space-y-6 animate-fadeIn">
      {/* Greeting Banner */}
      <div className="bg-white rounded-xl border border-[#E4E2E0] p-6 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-2 mb-1">
            <span className="px-2.5 py-0.5 rounded-full bg-[#E8F0FC] text-[#2557A7] text-xs font-bold font-heading">
              {effectiveRole} • {onboarding.experience}
            </span>
            <span className="text-xs text-[#6F6F6F]">{onboarding.jobTypes.join(', ')}</span>
          </div>
          <h1 className="text-2xl font-bold text-[#003A9B]">
            Welcome back, {currentUser?.name}
          </h1>
          <p className="text-xs sm:text-sm text-[#6F6F6F] mt-1">
            Your AI interviewer is trained on <strong>{activeResume?.name || 'your profile'}</strong>.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => setOnboarding((prev) => ({ ...prev, completed: false }))}
            className="px-4 py-2.5 rounded-full border border-[#E4E2E0] hover:bg-[#F3F2F1] text-xs font-semibold text-[#2D2D2D] font-heading"
          >
            Edit Career Preferences
          </button>
          <button
            type="button"
            onClick={() => navigate('/app/interview')}
            className="px-5 py-2.5 rounded-full bg-[#2557A7] hover:bg-[#1D4486] text-white text-xs sm:text-sm font-semibold font-heading shadow-sm flex items-center gap-1.5"
          >
            <Play className="w-4 h-4 fill-current" /> Start Mock Interview
          </button>
        </div>
      </div>

      {/* Quick Stat Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white p-5 rounded-xl border border-[#E4E2E0]">
          <div className="text-xs text-[#6F6F6F] font-medium">Interviews Remaining ({activePlan.name})</div>
          <div className="text-2xl font-bold text-[#2557A7] font-heading mt-1">
            {interviewsLeft === Infinity ? 'Unlimited' : `${interviewsLeft} / ${activePlan.interviewsPerMonth}`}
          </div>
          <div className="text-[11px] text-[#6F6F6F] mt-1">Resets monthly</div>
        </div>

        <div className="bg-white p-5 rounded-xl border border-[#E4E2E0]">
          <div className="text-xs text-[#6F6F6F] font-medium">Latest Interview Score</div>
          <div className="text-2xl font-bold text-[#003A9B] font-heading mt-1">
            {latestRecord ? `${latestRecord.overallScore}/100` : '—'}
          </div>
          <div className="text-[11px] text-[#1B7F4B] font-semibold mt-1">
            {latestRecord ? `Top ${100 - latestRecord.percentile}% peer benchmark` : 'Take your first session'}
          </div>
        </div>

        <div className="bg-white p-5 rounded-xl border border-[#E4E2E0]">
          <div className="text-xs text-[#6F6F6F] font-medium">Active Resume ATS Score</div>
          <div className="text-2xl font-bold text-[#1B7F4B] font-heading mt-1">
            {activeResume?.atsScore || 84}%
          </div>
          <div className="text-[11px] text-[#6F6F6F] mt-1 truncate">{activeResume?.name}</div>
        </div>

        <div className="bg-white p-5 rounded-xl border border-[#E4E2E0]">
          <div className="text-xs text-[#6F6F6F] font-medium">AI Resume Builds Left</div>
          <div className="text-2xl font-bold text-[#2D2D2D] font-heading mt-1">
            {resumeBuildsLeft === Infinity ? 'Unlimited' : `${resumeBuildsLeft} free`}
          </div>
          <div className="text-[11px] text-[#2557A7] font-semibold mt-1">Uploads: Unlimited</div>
        </div>
      </div>

      {/* Continue Where You Left Off + Recommended Actions */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 bg-white rounded-xl border border-[#E4E2E0] p-6 space-y-4">
          <h2 className="text-base font-bold text-[#2D2D2D]">Continue Where You Left Off</h2>
          <div className="p-4 rounded-xl bg-[#F8FAFD] border border-[#E4E2E0] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <span className="text-[11px] font-bold uppercase text-[#2557A7] font-heading">Next Recommended Session</span>
              <h3 className="text-base font-bold text-[#003A9B] mt-0.5">
                {effectiveRole} — Competency & Resume Deep-Dive
              </h3>
              <p className="text-xs text-[#6F6F6F] mt-1">
                6 AI questions tailored to {onboarding.experience} experience and your uploaded resume.
              </p>
            </div>
            <button
              type="button"
              onClick={() => navigate('/app/interview')}
              className="px-5 py-2.5 rounded-full bg-[#2557A7] hover:bg-[#1D4486] text-white text-xs font-semibold font-heading shrink-0"
            >
              Launch Room
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
            <button
              type="button"
              onClick={() => navigate('/app/resume-builder')}
              className="p-4 rounded-xl border border-[#E4E2E0] hover:border-[#2557A7] text-left transition-colors"
            >
              <div className="flex items-center gap-2 text-xs font-bold text-[#003A9B] font-heading">
                <FileText className="w-4 h-4 text-[#2557A7]" /> Sync Interview Keywords to Resume
              </div>
              <p className="text-xs text-[#6F6F6F] mt-1">
                Add skills discovered during mock interviews straight into your ATS template.
              </p>
            </button>

            <button
              type="button"
              onClick={() => navigate('/app/placement')}
              className="p-4 rounded-xl border border-[#E4E2E0] hover:border-[#2557A7] text-left transition-colors"
            >
              <div className="flex items-center gap-2 text-xs font-bold text-[#003A9B] font-heading">
                <Briefcase className="w-4 h-4 text-[#2557A7]" /> Explore Matched Openings
              </div>
              <p className="text-xs text-[#6F6F6F] mt-1">
                21 active roles ranked by your live interview & resume match score.
              </p>
            </button>
          </div>
        </div>

        {/* Referral & Expert Buddy Promo Card */}
        <div className="bg-white rounded-xl border border-[#E4E2E0] p-6 flex flex-col justify-between space-y-5">
          <div className="space-y-3">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#1B7F4B]/10 text-[#1B7F4B] text-xs font-bold font-heading">
              <Users className="w-3.5 h-3.5" /> 1:1 Expert Coaching
            </span>
            <h3 className="text-base font-bold text-[#2D2D2D]">Practice with a Human Interview Buddy</h3>
            <p className="text-xs text-[#6F6F6F] leading-relaxed">
              Book a 45-minute live mock interview with mentors from Razorpay, Atlassian, and Swiggy. Get <strong>50% OFF</strong> your first session (₹499 instead of ₹999).
            </p>
          </div>
          <button
            type="button"
            onClick={() => navigate('/app/interview-buddy')}
            className="w-full py-2.5 rounded-full bg-[#003A9B] hover:bg-[#1D4486] text-white text-xs font-semibold font-heading"
          >
            Claim 50% First-Session Offer
          </button>
        </div>
      </div>
    </div>
  );
}

// ============================================================================
// AI CONVERSATIONAL INTERVIEW & REPORT ENGINE ( /app/interview )
// ============================================================================
function InterviewPage({
  activePlan,
  onboarding,
  effectiveRole,
  activeResume,
  interviewsLeft,
  usage,
  setUsage,
  records,
  setRecords,
  aiResumeSuggestions,
  setAiResumeSuggestions,
  resumeDraft,
  setResumeDraft,
  presetJob,
  clearPresetJob,
  faceRecord,
  faceVerifiedAt,
  onFaceEnrolled,
  onFaceVerified,
  navigate,
  showToast,
  setUpgradeModalPlan,
  setProfileChecklist,
}) {
  const [stage, setStage] = useState('setup'); // setup | active | report
  const [role, setRole] = useState(presetJob?.roleTag || effectiveRole);
  const [experience, setExperience] = useState(onboarding.experience);
  const [jobType, setJobType] = useState(presetJob?.type || onboarding.jobTypes[0] || 'Full-time');
  const [companyContext, setCompanyContext] = useState(presetJob?.company || '');

  useEffect(() => {
    if (presetJob) {
      setRole(presetJob.roleTag || effectiveRole);
      setCompanyContext(presetJob.company);
      clearPresetJob();
    }
  }, [presetJob]);

  // Conversational Room State
  const [messages, setMessages] = useState([]);
  const [qIndex, setQIndex] = useState(0);
  const [userInput, setUserInput] = useState('');
  const [aiTyping, setAiTyping] = useState(false);
  const [secondsElapsed, setSecondsElapsed] = useState(0);
  const [generatedReport, setGeneratedReport] = useState(null);
  const chatEndRef = useRef(null);

  // --- Face ID + camera/microphone readiness ---
  const devices = useDeviceReadiness();
  const now = useNow(15000);
  const [faceModal, setFaceModal] = useState(null); // 'enroll' | 'verify' | null
  const faceEnrolled = Boolean(faceRecord);
  const faceFresh = faceEnrolled && faceVerifiedAt != null && now - faceVerifiedAt < VERIFY_TTL_MS;
  const faceMinutesLeft = faceFresh ? Math.max(1, Math.ceil((VERIFY_TTL_MS - (now - faceVerifiedAt)) / 60000)) : 0;
  const cameraReady = devices.camera === 'granted';
  const micReady = devices.mic === 'granted';
  const voiceInputSupported = speechRecognitionSupported();

  // --- Voice: interviewer speaks (TTS), candidate answers by voice (STT) ---
  const tts = useSpeechSynthesis();
  const [voiceOn, setVoiceOn] = useState(true); // interviewer reads questions aloud
  const [micOn, setMicOn] = useState(true); // listen for spoken answers
  const [interim, setInterim] = useState('');
  const [micNotice, setMicNotice] = useState('');
  const voiceOnRef = useRef(true);
  const micOnRef = useRef(true);
  const spokenIdx = useRef(-1);
  const stt = useSpeechRecognition({
    lang: 'en-IN',
    onFinal: (text) => setUserInput((prev) => (prev ? `${prev} ${text}` : text)),
    onInterim: setInterim,
    onError: (code) => {
      micOnRef.current = false;
      setMicOn(false);
      setMicNotice(
        code === 'not-allowed' || code === 'service-not-allowed'
          ? 'Microphone is blocked. Allow it in the address bar, or type your answers.'
          : code === 'audio-capture'
          ? 'No microphone found. Type your answers instead.'
          : code === 'network'
          ? 'Voice typing needs an internet connection. Type your answers instead.'
          : 'Voice typing stopped. You can type your answers.'
      );
    },
  });

  const TOTAL_QUESTIONS = 5;

  // Dynamic role + resume question generator
  const questionBank = useMemo(() => {
    const resumeHighlight = activeResume?.highlights?.[0] || 'your recent project work';
    const resumeSkill = activeResume?.skills?.[0] || 'analytical problem solving';
    const companyPrefix = companyContext ? `For this ${companyContext} ${role} opportunity, ` : '';
    return [
      `${companyPrefix}walk me through your background and tell me how ${resumeHighlight.toLowerCase()} prepares you for a ${role} (${experience}) role.`,
      `Looking at your resume, you list ${resumeSkill}. Describe a challenging problem where you applied ${resumeSkill} and had to make a tough trade-off.`,
      `Imagine you are in your first 30 days as a ${role} (${jobType}). A key metric suddenly drops by 15%. How do you diagnose the root cause step by step?`,
      `Tell me about a time a stakeholder or teammate disagreed with your recommendation. How did you align everyone and what was the measurable outcome?`,
      `What is one tool, framework, or domain skill you have been sharpening recently that isn't fully highlighted on your resume yet?`,
    ];
  }, [role, experience, jobType, companyContext, activeResume]);

  useEffect(() => {
    if (stage !== 'active') return;
    const timer = setInterval(() => setSecondsElapsed((s) => s + 1), 1000);
    return () => clearInterval(timer);
  }, [stage]);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, aiTyping]);

  // Speak each new interviewer message, then (if the mic is on) listen for the answer.
  useEffect(() => {
    if (stage !== 'active') return;
    const idx = messages.length - 1;
    const last = messages[idx];
    if (!last || last.sender !== 'ai' || idx <= spokenIdx.current) return;
    spokenIdx.current = idx;
    stt.stop();
    const listenNext = () => {
      if (micOnRef.current) stt.start();
    };
    if (voiceOnRef.current && tts.supported) tts.speak(last.text, listenNext);
    else listenNext();
  }, [messages, stage]);

  // Leaving the room (report screen) silences the voice and the mic.
  useEffect(() => {
    if (stage !== 'active') {
      stt.stop();
      tts.cancel();
    }
  }, [stage]);

  // What the main button does next: Face ID → camera → start.
  const nextStep = !faceEnrolled ? 'enroll' : !faceFresh ? 'verify' : !cameraReady ? 'devices' : 'start';

  const startInterview = () => {
    if (interviewsLeft === 0) {
      setUpgradeModalPlan('Pro');
      return;
    }
    // Re-check at click time: the 10-minute window may have just run out.
    const freshNow = faceEnrolled && faceVerifiedAt != null && Date.now() - faceVerifiedAt < VERIFY_TTL_MS;
    if (!faceEnrolled) {
      setFaceModal('enroll');
      return;
    }
    if (!freshNow) {
      setFaceModal('verify');
      return;
    }
    if (!cameraReady) {
      devices.request();
      return;
    }

    devices.stopPreview(); // free the mic for speech recognition
    const useMic = micReady && voiceInputSupported;
    micOnRef.current = useMic;
    setMicOn(useMic);
    setMicNotice(
      useMic
        ? ''
        : !voiceInputSupported
        ? 'Voice answers are not supported in this browser. Type your answers; the interviewer will still speak.'
        : 'Microphone is off. Type your answers, or turn the mic on.'
    );
    voiceOnRef.current = true;
    setVoiceOn(true);
    setInterim('');
    setUserInput('');
    spokenIdx.current = -1;
    setStage('active');
    setSecondsElapsed(0);
    setQIndex(0);
    setMessages([
      {
        sender: 'ai',
        text: `Hi! I'm your HireMate AI Interviewer. I've reviewed your resume (${activeResume?.name || 'profile'}) and calibrated this 5-question session for ${role} (${experience}). Let's begin:\n\nQuestion 1 of ${TOTAL_QUESTIONS}: ${questionBank[0]}`,
      },
    ]);
  };

  const toggleMic = () => {
    if (!voiceInputSupported) {
      showToast('Voice answers need Chrome, Edge or Safari. You can type instead.', 'info');
      return;
    }
    if (micOn) {
      micOnRef.current = false;
      setMicOn(false);
      stt.stop();
    } else {
      micOnRef.current = true;
      setMicOn(true);
      setMicNotice('');
      if (!tts.speaking) stt.start();
    }
  };

  const toggleVoice = () => {
    if (voiceOn) {
      voiceOnRef.current = false;
      setVoiceOn(false);
      if (tts.speaking) {
        tts.cancel();
        if (micOnRef.current) stt.start();
      }
    } else {
      voiceOnRef.current = true;
      setVoiceOn(true);
    }
  };

  const skipSpeaking = () => {
    tts.cancel();
    if (micOnRef.current) stt.start();
  };

  const finishAndGenerateReport = (finalMsgs) => {
    const userAnswers = finalMsgs.filter((m) => m.sender === 'user').map((m) => m.text);
    const avgLen = userAnswers.reduce((acc, t) => acc + t.split(' ').length, 0) / Math.max(1, userAnswers.length);
    const baseScore = Math.min(93, Math.max(66, Math.round(68 + Math.min(avgLen, 45) * 0.5)));
    const percentile = Math.min(96, Math.max(55, baseScore - 3));

    // Extract keywords spoken in answers that are missing from resume
    const combinedSpeech = userAnswers.join(' ').toLowerCase();
    const candidateKeywords = ['Python', 'Kubernetes', 'A/B Testing', 'Stakeholder Alignment', 'Figma', 'System Design', 'Tableau', 'Prompt Engineering'];
    const discoveredSkills = candidateKeywords.filter(
      (kw) =>
        combinedSpeech.includes(kw.toLowerCase()) &&
        !resumeDraft.skills.some((s) => s.toLowerCase() === kw.toLowerCase())
    );
    const suggestedResumeAdds =
      discoveredSkills.length > 0
        ? discoveredSkills
        : [`${role} Metrics Ownership`, 'Cross-Functional Execution'];

    const report = {
      id: `rec-${Date.now()}`,
      date: new Date().toISOString().slice(0, 10),
      role,
      experience,
      duration: `${Math.floor(secondsElapsed / 60)}m ${secondsElapsed % 60}s`,
      overallScore: baseScore,
      percentile,
      faceVerified: faceEnrolled,
      categories: {
        Communication: Math.min(96, baseScore + 3),
        'Role Knowledge': baseScore,
        'Problem Solving': Math.max(62, baseScore - 2),
        Confidence: Math.min(95, baseScore + 2),
        Structure: Math.max(60, baseScore - 4),
        'Resume Alignment': Math.min(96, baseScore + 4),
      },
      strengths: [
        `Clear contextual framing tailored to ${role} expectations`,
        'Directly connected resume experience to real problem-solving scenarios',
      ],
      improvements: [
        'State quantitative impact metrics (%, ₹, latency, or conversion lift) in your opening sentence',
        'Explicitly call out trade-offs and alternative options you considered',
      ],
      thingsToWorkOn: [
        `Practice 2 structured case drills focused on ${role} edge cases`,
        'Keep answers concise (90–150 seconds) using Situation → Action → Metric',
        'Sync newly discussed tools onto your resume before applying',
      ],
      qaBreakdown: questionBank.slice(0, Math.max(1, userAnswers.length)).map((q, idx) => ({
        q,
        userAnswer: userAnswers[idx] || 'Skipped response',
        feedback:
          (userAnswers[idx]?.length || 0) > 60
            ? 'Good structured detail! Adding a concrete percentage outcome would elevate this to a top-10% answer.'
            : 'Response was brief—expand with specific actions you personally owned and the measurable result.',
        betterAnswer: `In my previous project, I diagnosed the bottleneck using data, aligned engineering and product stakeholders on a 2-week fix, and lifted the core KPI by 19% while keeping error rates below 0.5%.`,
      })),
      resumeSuggestions: suggestedResumeAdds,
      courses: [
        { title: `Advanced ${role} Interview Masterclass`, provider: 'Coursera', duration: '3 weeks', tag: role },
        { title: 'Structured Problem Solving & Executive Communication', provider: 'edX', duration: '2 weeks', tag: 'Communication' },
        { title: 'Practical SQL & Experimentation Analytics', provider: 'DataCamp', duration: '2 weeks', tag: 'Data' },
      ],
    };

    // Decrement interviewsLeft, save record, update suggestions
    setUsage((prev) => ({ ...prev, interviewsUsed: prev.interviewsUsed + 1 }));
    setRecords((prev) => [report, ...prev]);
    setAiResumeSuggestions((prev) => Array.from(new Set([...suggestedResumeAdds, ...prev])));
    setProfileChecklist((prev) => ({ ...prev, firstInterview: true }));
    setGeneratedReport(report);
    setStage('report');
    showToast('Interview completed! Full AI report saved to Records.', 'success');
  };

  const handleSendAnswer = (e) => {
    e.preventDefault();
    if (!userInput.trim() || aiTyping) return;
    stt.stop();
    tts.cancel();
    setInterim('');
    const answerText = userInput.trim();
    const updatedMsgs = [...messages, { sender: 'user', text: answerText }];
    setMessages(updatedMsgs);
    setUserInput('');

    const nextIdx = qIndex + 1;
    if (nextIdx >= TOTAL_QUESTIONS) {
      setAiTyping(true);
      setTimeout(() => {
        setAiTyping(false);
        finishAndGenerateReport(updatedMsgs);
      }, 900);
      return;
    }

    setAiTyping(true);
    setTimeout(() => {
      setAiTyping(false);
      setQIndex(nextIdx);
      const followUpAck =
        answerText.split(' ').length > 18
          ? 'Thanks for sharing that concrete context.'
          : 'Got it—let’s dig a bit deeper.';
      setMessages((prev) => [
        ...prev,
        {
          sender: 'ai',
          text: `${followUpAck}\n\nQuestion ${nextIdx + 1} of ${TOTAL_QUESTIONS}: ${questionBank[nextIdx]}`,
        },
      ]);
    }, 850);
  };

  // 1. SETUP SCREEN
  if (stage === 'setup') {
    return (
      <div className="max-w-3xl mx-auto space-y-6 animate-fadeIn">
        <div className="bg-white rounded-xl border border-[#E4E2E0] p-6 sm:p-8 shadow-sm space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-[#E4E2E0] pb-4">
            <div>
              <h1 className="text-2xl font-bold text-[#003A9B]">AI Mock Interview Setup</h1>
              <p className="text-xs sm:text-sm text-[#6F6F6F] mt-1">
                Confirm your session parameters. Questions adapt dynamically to your resume and role.
              </p>
            </div>
            <span className="px-3 py-1 rounded-full bg-[#E8F0FC] text-[#2557A7] text-xs font-bold font-heading self-start">
              {interviewsLeft === Infinity ? 'Unlimited sessions' : `${interviewsLeft} sessions left`}
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-[#2D2D2D] mb-1">Target Role</label>
              <select
                value={role}
                onChange={(e) => setRole(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-lg border border-[#E4E2E0] text-sm bg-white"
              >
                {ROLES_LIST.filter((r) => r !== 'Other').map((r) => (
                  <option key={r} value={r}>{r}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#2D2D2D] mb-1">Experience Bracket</label>
              <select
                value={experience}
                onChange={(e) => setExperience(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-lg border border-[#E4E2E0] text-sm bg-white"
              >
                {EXPERIENCE_LEVELS.map((exp) => (
                  <option key={exp} value={exp}>{exp}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#2D2D2D] mb-1">Opportunity Type</label>
              <select
                value={jobType}
                onChange={(e) => setJobType(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-lg border border-[#E4E2E0] text-sm bg-white"
              >
                {JOB_TYPES.map((jt) => (
                  <option key={jt} value={jt}>{jt}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#2D2D2D] mb-1">Target Company (Optional)</label>
              <input
                type="text"
                value={companyContext}
                onChange={(e) => setCompanyContext(e.target.value)}
                placeholder="e.g. Razorpay, Flipkart, Atlassian"
                className="w-full px-3.5 py-2.5 rounded-lg border border-[#E4E2E0] text-sm"
              />
            </div>
          </div>

          <div className="p-4 rounded-xl bg-[#F8FAFD] border border-[#E4E2E0] flex items-center justify-between">
            <div className="flex items-center gap-3">
              <FileText className="w-5 h-5 text-[#2557A7]" />
              <div>
                <div className="text-xs font-bold text-[#2D2D2D]">Active Resume Context</div>
                <div className="text-xs text-[#6F6F6F]">
                  {activeResume?.name || 'Default Profile'} (ATS {activeResume?.atsScore || 84}%)
                </div>
              </div>
            </div>
            <button
              type="button"
              onClick={() => navigate('/app/resume-builder')}
              className="text-xs font-semibold text-[#2557A7] hover:underline"
            >
              Update Resume
            </button>
          </div>

          {/* Before you start: Face ID, camera, microphone */}
          <div className="rounded-xl border border-[#E4E2E0] px-4">
            <div className="pt-3 text-xs font-bold uppercase tracking-wider text-[#6F6F6F] font-heading">
              Before you start
            </div>
            <div className="divide-y divide-[#E4E2E0]">
              <ReadinessRow
                icon={ScanFace}
                title="Face ID"
                tone={faceFresh ? 'ok' : 'warn'}
                pill={faceFresh ? 'Verified' : faceEnrolled ? 'Verify now' : 'Not set up'}
                detail={
                  faceFresh
                    ? `Confirmed it's you. Valid for about ${faceMinutesLeft} more min.`
                    : faceEnrolled
                    ? 'A quick face check confirms it’s you before each interview.'
                    : 'Register your face once. After that, only you can take interviews on this profile.'
                }
                action={
                  !faceFresh && (
                    <button
                      type="button"
                      onClick={() => setFaceModal(faceEnrolled ? 'verify' : 'enroll')}
                      className="px-4 py-1.5 rounded-full bg-[#2557A7] hover:bg-[#1D4486] text-white text-xs font-semibold font-heading"
                    >
                      {faceEnrolled ? 'Verify' : 'Set up'}
                    </button>
                  )
                }
              />
              <ReadinessRow
                icon={Camera}
                title="Camera"
                tone={cameraReady ? 'ok' : devices.camera === 'prompt' || devices.camera === 'unknown' ? 'warn' : 'bad'}
                pill={
                  cameraReady
                    ? 'Allowed'
                    : devices.camera === 'denied'
                    ? 'Blocked'
                    : ['missing', 'busy', 'unsupported', 'error'].includes(devices.camera)
                    ? 'Unavailable'
                    : 'Needs permission'
                }
                detail={
                  cameraReady
                    ? 'You’ll see yourself during the interview, like a video call. Nothing is recorded.'
                    : devices.cameraMessage || 'Needed so you appear on camera during the interview.'
                }
                action={
                  <button
                    type="button"
                    onClick={() => devices.request()}
                    disabled={devices.busy}
                    className="px-4 py-1.5 rounded-full border border-[#2557A7] text-[#2557A7] hover:bg-[#E8F0FC] text-xs font-semibold font-heading disabled:opacity-50"
                  >
                    {devices.busy ? 'Checking…' : cameraReady && micReady ? 'Test devices' : 'Allow camera & mic'}
                  </button>
                }
              />
              <ReadinessRow
                icon={Mic}
                title="Microphone & voice"
                tone={micReady && voiceInputSupported ? 'ok' : 'warn'}
                pill={
                  micReady && voiceInputSupported
                    ? 'Ready'
                    : micReady
                    ? 'Typing only'
                    : devices.mic === 'denied'
                    ? 'Blocked'
                    : ['missing', 'busy', 'unsupported', 'error'].includes(devices.mic)
                    ? 'Unavailable'
                    : 'Needs permission'
                }
                detail={
                  micReady && voiceInputSupported
                    ? 'The interviewer reads each question aloud and your spoken answers are turned into text.'
                    : micReady
                    ? 'This browser can’t turn speech into text (use Chrome, Edge or Safari). The interviewer still speaks; type your answers.'
                    : devices.micMessage || 'Optional. Without it you can still type your answers.'
                }
              />
            </div>
            <DevicePreview stream={devices.stream} />
            <div className="h-3" />
          </div>

          {interviewsLeft === 0 ? (
            <div className="p-4 rounded-xl bg-[#C62828]/10 border border-[#C62828]/30 flex flex-col sm:flex-row items-center justify-between gap-3">
              <span className="text-xs font-semibold text-[#C62828]">
                You have used all 5 Free mock interviews for this month.
              </span>
              <button
                type="button"
                onClick={() => navigate('/pricing')}
                className="px-5 py-2 rounded-full bg-[#2557A7] text-white text-xs font-semibold font-heading"
              >
                Upgrade to Pro (30/mo)
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={startInterview}
              disabled={devices.busy}
              className="w-full py-3.5 rounded-full bg-[#2557A7] hover:bg-[#1D4486] disabled:opacity-60 text-white font-semibold text-sm font-heading shadow-md flex items-center justify-center gap-2 transition-all"
            >
              {nextStep === 'enroll' && (<><ScanFace className="w-4 h-4" /> Set up Face ID to continue</>)}
              {nextStep === 'verify' && (<><ScanFace className="w-4 h-4" /> Verify your face to continue</>)}
              {nextStep === 'devices' && (<><Camera className="w-4 h-4" /> Allow camera &amp; microphone to continue</>)}
              {nextStep === 'start' && (<><Play className="w-4 h-4 fill-current" /> Start Conversational AI Interview</>)}
            </button>
          )}
        </div>

        <Modal
          open={faceModal !== null}
          onClose={() => setFaceModal(null)}
          title={faceModal === 'enroll' ? 'Set up Face ID' : 'Verify it’s you'}
        >
          {faceModal && (
            <FaceCapture
              key={faceModal}
              mode={faceModal}
              enrolled={faceRecord?.descriptors || []}
              onSuccess={(result) => {
                if (faceModal === 'enroll') onFaceEnrolled(result);
                else onFaceVerified(result);
                devices.markGranted('camera'); // Face ID already got camera access
                setFaceModal(null);
              }}
              onCancel={() => setFaceModal(null)}
            />
          )}
        </Modal>
      </div>
    );
  }

  // 2. ACTIVE CONVERSATIONAL ROOM (video call style: camera, voice, chat)
  if (stage === 'active') {
    const mins = String(Math.floor(secondsElapsed / 60)).padStart(2, '0');
    const secs = String(secondsElapsed % 60).padStart(2, '0');
    return (
      <div className="max-w-6xl mx-auto grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_300px] gap-4 animate-fadeIn">
        <div className="order-2 lg:order-1 bg-white rounded-xl border border-[#E4E2E0] shadow-md flex flex-col h-[78vh] overflow-hidden">
          {/* Room Header */}
          <div className="px-5 py-3.5 bg-[#003A9B] text-white flex items-center justify-between">
            <div>
              <div className="text-xs font-bold font-heading flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-[#1B7F4B] animate-pulse" />
                Live AI Interview • {role} ({experience})
              </div>
              <div className="text-[11px] text-[#E8F0FC]">
                Question {qIndex + 1} of {TOTAL_QUESTIONS}
              </div>
            </div>

            <div className="flex items-center gap-3">
              <span className="px-3 py-1 rounded-full bg-white/15 text-xs font-mono">
                {mins}:{secs}
              </span>
              <button
                type="button"
                onClick={() => finishAndGenerateReport(messages)}
                className="px-3.5 py-1.5 rounded-full bg-white text-[#003A9B] hover:bg-[#E8F0FC] text-xs font-bold font-heading"
              >
                End & Generate Report
              </button>
            </div>
          </div>

          {/* Chat Stream */}
          <div className="flex-1 p-5 overflow-y-auto space-y-4 bg-[#F8FAFD]">
            {messages.map((m, idx) => (
              <div
                key={idx}
                className={`flex ${m.sender === 'user' ? 'justify-end' : 'justify-start'}`}
              >
                <div
                  className={`max-w-[82%] rounded-2xl px-4 py-3 text-sm leading-relaxed whitespace-pre-line shadow-xs ${
                    m.sender === 'user'
                      ? 'bg-[#2557A7] text-white rounded-br-none'
                      : 'bg-white border border-[#E4E2E0] text-[#2D2D2D] rounded-bl-none'
                  }`}
                >
                  {m.sender === 'ai' && (
                    <div className="text-[11px] font-bold text-[#2557A7] mb-1 font-heading">
                      HireMate AI Interviewer
                    </div>
                  )}
                  {m.text}
                </div>
              </div>
            ))}

            {aiTyping && (
              <div className="flex justify-start">
                <div className="bg-white border border-[#E4E2E0] rounded-2xl px-4 py-3 text-xs text-[#6F6F6F] flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-[#2557A7] animate-bounce" />
                  <span className="w-2 h-2 rounded-full bg-[#2557A7] animate-bounce delay-75" />
                  <span className="w-2 h-2 rounded-full bg-[#2557A7] animate-bounce delay-150" />
                  <span className="ml-1">Analyzing response...</span>
                </div>
              </div>
            )}
            <div ref={chatEndRef} />
          </div>

          {/* Live captions of what the mic is hearing */}
          {interim && (
            <div className="px-4 py-2 bg-[#FFF7E6] border-t border-[#E4E2E0] text-xs text-[#6F6F6F] italic" aria-live="polite">
              Hearing: {interim}
            </div>
          )}

          {/* Input Bar */}
          <form onSubmit={handleSendAnswer} className="p-3.5 bg-white border-t border-[#E4E2E0] flex items-center gap-2">
            <button
              type="button"
              onClick={toggleMic}
              className={`p-2.5 rounded-full border transition-colors ${
                stt.listening
                  ? 'bg-[#C62828] text-white border-[#C62828] animate-pulse'
                  : micOn
                  ? 'border-[#2557A7] text-[#2557A7] hover:bg-[#E8F0FC]'
                  : 'border-[#E4E2E0] text-[#6F6F6F] hover:bg-[#F3F2F1]'
              }`}
              title={micOn ? 'Microphone on — click to mute' : 'Microphone off — click to speak your answers'}
              aria-pressed={micOn}
            >
              {micOn ? <Mic className="w-4 h-4" /> : <MicOff className="w-4 h-4" />}
            </button>

            <input
              type="text"
              value={userInput}
              onChange={(e) => setUserInput(e.target.value)}
              placeholder={
                stt.listening
                  ? 'Listening… speak your answer, then press Send'
                  : 'Type your answer (include metrics & specific examples)...'
              }
              className="flex-1 px-4 py-2.5 rounded-full border border-[#E4E2E0] text-sm focus:outline-none focus:border-[#2557A7]"
            />

            <button
              type="submit"
              disabled={!userInput.trim() || aiTyping}
              className="px-5 py-2.5 rounded-full bg-[#2557A7] hover:bg-[#1D4486] disabled:opacity-40 text-white text-xs font-semibold font-heading flex items-center gap-1.5"
            >
              Send <Send className="w-3.5 h-3.5" />
            </button>
          </form>
        </div>

        {/* Side panel: your camera + voice controls */}
        <aside className="order-1 lg:order-2 space-y-3">
          <InterviewCameraTile className="aspect-[4/3] w-full max-h-52 lg:max-h-none" />

          <div className="bg-white rounded-xl border border-[#E4E2E0] p-3.5 space-y-3">
            <div className="flex items-center gap-2 text-xs font-semibold text-[#2D2D2D]" role="status" aria-live="polite">
              {tts.speaking ? (
                <>
                  <Volume2 className="w-4 h-4 text-[#2557A7] animate-pulse" /> Interviewer is speaking…
                </>
              ) : stt.listening ? (
                <>
                  <Mic className="w-4 h-4 text-[#C62828] animate-pulse" /> Listening — speak your answer
                </>
              ) : (
                <>
                  <MessageSquare className="w-4 h-4 text-[#6F6F6F]" /> Your turn — type or use the mic
                </>
              )}
            </div>

            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={toggleVoice}
                aria-pressed={voiceOn}
                className={`flex items-center justify-center gap-1.5 py-2 rounded-lg border text-[11px] font-semibold ${
                  voiceOn ? 'border-[#2557A7] text-[#2557A7] bg-[#E8F0FC]' : 'border-[#E4E2E0] text-[#6F6F6F]'
                }`}
              >
                {voiceOn ? <Volume2 className="w-3.5 h-3.5" /> : <VolumeX className="w-3.5 h-3.5" />}
                AI voice {voiceOn ? 'on' : 'off'}
              </button>
              <button
                type="button"
                onClick={toggleMic}
                aria-pressed={micOn}
                className={`flex items-center justify-center gap-1.5 py-2 rounded-lg border text-[11px] font-semibold ${
                  micOn ? 'border-[#2557A7] text-[#2557A7] bg-[#E8F0FC]' : 'border-[#E4E2E0] text-[#6F6F6F]'
                }`}
              >
                {micOn ? <Mic className="w-3.5 h-3.5" /> : <MicOff className="w-3.5 h-3.5" />}
                Mic {micOn ? 'on' : 'off'}
              </button>
            </div>

            {tts.speaking && (
              <button
                type="button"
                onClick={skipSpeaking}
                className="w-full py-1.5 rounded-lg bg-[#F3F2F1] hover:bg-[#E4E2E0] text-[11px] font-semibold text-[#2D2D2D]"
              >
                Skip voice &amp; answer now
              </button>
            )}

            {micNotice && (
              <p className="text-[11px] leading-relaxed text-[#B45309] bg-[#D97706]/10 rounded-lg p-2">{micNotice}</p>
            )}

            <p className="text-[11px] leading-relaxed text-[#6F6F6F]">
              Your video isn’t recorded or uploaded. Voice typing uses your browser’s speech service and works best in Chrome or Edge.
            </p>
          </div>
        </aside>
      </div>
    );
  }

  // 3. POST-INTERVIEW REPORT SCREEN
  return (
    <InterviewReportView
      report={generatedReport}
      activePlan={activePlan}
      onBack={() => setStage('setup')}
      onAddSkillToResume={(skill) => {
        setResumeDraft((prev) => ({
          ...prev,
          skills: prev.skills.includes(skill) ? prev.skills : [...prev.skills, skill],
        }));
        showToast(`Added "${skill}" to your AI Resume Builder!`, 'success');
      }}
      navigate={navigate}
      setUpgradeModalPlan={setUpgradeModalPlan}
    />
  );
}

// Reusable Full Report Renderer (used after interview AND from Records)
function InterviewReportView({
  report,
  activePlan,
  onBack,
  onAddSkillToResume,
  navigate,
  setUpgradeModalPlan,
}) {
  if (!report) return null;
  const isFree = activePlan.name === 'Free';
  const isPremium = activePlan.name === 'Premium';

  return (
    <div className="max-w-5xl mx-auto space-y-6 animate-fadeIn">
      {/* Top Score Header */}
      <div className="bg-white rounded-xl border border-[#E4E2E0] p-6 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div>
          <button
            type="button"
            onClick={onBack}
            className="text-xs font-semibold text-[#2557A7] hover:underline flex items-center gap-1 mb-2"
          >
            <ChevronLeft className="w-3.5 h-3.5" /> Back
          </button>
          <h1 className="text-2xl font-bold text-[#003A9B]">
            AI Interview Performance Report
          </h1>
          <p className="text-xs text-[#6F6F6F] mt-1">
            Role: <strong>{report.role}</strong> ({report.experience}) • Duration: {report.duration} • Date: {report.date}
          </p>
          {report.faceVerified && (
            <span className="inline-flex items-center gap-1 mt-2 px-2.5 py-0.5 rounded-full bg-[#1B7F4B]/10 text-[#1B7F4B] text-[11px] font-bold font-heading">
              <ShieldCheck className="w-3.5 h-3.5" /> Identity verified with Face ID
            </span>
          )}
        </div>

        <div className="flex items-center gap-4">
          <div className="px-5 py-3 rounded-xl bg-[#E8F0FC] border border-[#2557A7]/20 text-center">
            <div className="text-[11px] font-bold uppercase text-[#2557A7] font-heading">Overall Score</div>
            <div className="text-3xl font-bold text-[#003A9B] font-heading">{report.overallScore}/100</div>
          </div>
          <div className="px-5 py-3 rounded-xl bg-[#1B7F4B]/10 border border-[#1B7F4B]/20 text-center">
            <div className="text-[11px] font-bold uppercase text-[#1B7F4B] font-heading">Peer Benchmark</div>
            <div className="text-2xl font-bold text-[#1B7F4B] font-heading">Top {100 - report.percentile}%</div>
          </div>
        </div>
      </div>

      {/* Category Breakdown + Strengths/Improvements */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-6 bg-white rounded-xl border border-[#E4E2E0] p-6 space-y-4">
          <h2 className="text-base font-bold text-[#2D2D2D]">6-Dimension Competency Breakdown</h2>
          <div className="space-y-3">
            {Object.entries(report.categories).map(([cat, val]) => (
              <div key={cat}>
                <div className="flex justify-between text-xs font-semibold mb-1">
                  <span className="text-[#2D2D2D]">{cat}</span>
                  <span className="text-[#2557A7] font-heading">{val}/100</span>
                </div>
                <div className="w-full h-2.5 bg-[#F3F2F1] rounded-full overflow-hidden">
                  <div className="h-full bg-[#2557A7] rounded-full" style={{ width: `${val}%` }} />
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="lg:col-span-6 bg-white rounded-xl border border-[#E4E2E0] p-6 space-y-4">
          <div>
            <h3 className="text-sm font-bold text-[#1B7F4B] flex items-center gap-1.5">
              <CheckCircle2 className="w-4 h-4" /> Key Strengths
            </h3>
            <ul className="mt-2 space-y-1.5 text-xs text-[#2D2D2D] list-disc pl-4">
              {report.strengths.map((s, i) => <li key={i}>{s}</li>)}
            </ul>
          </div>

          <div className="pt-2 border-t border-[#E4E2E0]">
            <h3 className="text-sm font-bold text-[#D97706] flex items-center gap-1.5">
              <AlertCircle className="w-4 h-4" /> Scope for Improvement
            </h3>
            <ul className="mt-2 space-y-1.5 text-xs text-[#2D2D2D] list-disc pl-4">
              {(isFree ? report.improvements.slice(0, 1) : report.improvements).map((imp, i) => (
                <li key={i}>{imp}</li>
              ))}
            </ul>
          </div>

          {!isFree && (
            <div className="pt-2 border-t border-[#E4E2E0]">
              <h3 className="text-sm font-bold text-[#003A9B]">Things to Work On Next</h3>
              <ul className="mt-2 space-y-1 text-xs text-[#6F6F6F] list-disc pl-4">
                {report.thingsToWorkOn.map((t, i) => <li key={i}>{t}</li>)}
              </ul>
            </div>
          )}
        </div>
      </div>

      {/* "Add to Your Resume" Actionable Suggestions */}
      <div className="bg-white rounded-xl border border-[#2557A7]/30 p-6 space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h3 className="text-base font-bold text-[#003A9B] flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-[#2557A7]" /> AI Resume Sync: Skills Spoken in Interview
            </h3>
            <p className="text-xs text-[#6F6F6F]">
              You demonstrated these competencies during your answers, but they aren’t highlighted on your resume yet:
            </p>
          </div>
          <button
            type="button"
            onClick={() => navigate('/app/resume-builder')}
            className="text-xs font-semibold text-[#2557A7] hover:underline font-heading"
          >
            Open AI Resume Builder →
          </button>
        </div>

        <div className="flex flex-wrap gap-2.5 pt-1">
          {report.resumeSuggestions.map((skill) => (
            <button
              key={skill}
              type="button"
              onClick={() => onAddSkillToResume(skill)}
              className="px-3.5 py-2 rounded-full bg-[#E8F0FC] hover:bg-[#2557A7] text-[#2557A7] hover:text-white text-xs font-semibold font-heading flex items-center gap-1.5 transition-colors"
            >
              <Plus className="w-3.5 h-3.5" /> Add “{skill}” to Resume
            </button>
          ))}
        </div>
      </div>

      {/* Detailed Q&A Breakdown & Courses (Gated on Free) */}
      {isFree ? (
        <div className="bg-white rounded-xl border border-[#E4E2E0] p-6 text-center space-y-3">
          <Lock className="w-7 h-7 text-[#2557A7] mx-auto" />
          <h3 className="text-base font-bold text-[#2D2D2D]">
            Unlock Question-by-Question Model Answers & Full Course Recommendations
          </h3>
          <p className="text-xs text-[#6F6F6F] max-w-lg mx-auto">
            Free plans include your summary score, percentile, and resume keyword sync. Upgrade to Pro (₹499/mo) for full Q&A critiques, or Premium (₹699/mo) for a 30-day growth roadmap.
          </p>
          <button
            type="button"
            onClick={() => setUpgradeModalPlan('Pro')}
            className="px-6 py-2.5 rounded-full bg-[#2557A7] text-white text-xs font-semibold font-heading"
          >
            Upgrade to Unlock Full Report
          </button>
        </div>
      ) : (
        <>
          {/* Question-by-question feedback */}
          <div className="bg-white rounded-xl border border-[#E4E2E0] p-6 space-y-4">
            <h3 className="text-base font-bold text-[#2D2D2D]">Question-by-Question AI Critique</h3>
            <div className="space-y-4">
              {report.qaBreakdown.map((item, idx) => (
                <div key={idx} className="p-4 rounded-xl bg-[#F8FAFD] border border-[#E4E2E0] space-y-2">
                  <div className="text-xs font-bold text-[#003A9B] font-heading">Q{idx + 1}: {item.q}</div>
                  <div className="text-xs text-[#2D2D2D]"><strong>Your answer:</strong> {item.userAnswer}</div>
                  <div className="text-xs text-[#D97706]"><strong>AI Feedback:</strong> {item.feedback}</div>
                  <div className="text-xs text-[#1B7F4B] bg-white p-2.5 rounded-lg border border-[#1B7F4B]/20">
                    <strong>Suggested Stronger Answer:</strong> {item.betterAnswer}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Recommended Courses */}
          <div className="bg-white rounded-xl border border-[#E4E2E0] p-6 space-y-4">
            <h3 className="text-base font-bold text-[#2D2D2D]">Recommended Courses & Profile Boosters</h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {report.courses.map((c, idx) => (
                <div key={idx} className="p-4 rounded-xl border border-[#E4E2E0] bg-[#F8FAFD] flex flex-col justify-between">
                  <div>
                    <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded bg-[#E8F0FC] text-[#2557A7] font-heading">
                      {c.tag}
                    </span>
                    <h4 className="text-sm font-bold text-[#2D2D2D] mt-2">{c.title}</h4>
                    <p className="text-xs text-[#6F6F6F] mt-1">{c.provider} • {c.duration}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => navigate('/app/tech-blog')}
                    className="mt-3 text-xs font-semibold text-[#2557A7] hover:underline flex items-center gap-1"
                  >
                    Explore Skill Guide <ExternalLink className="w-3 h-3" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        </>
      )}

      {/* Premium Exclusive: Personalised Improvement Plan & Growth Roadmap */}
      {isPremium ? (
        <div className="bg-gradient-to-br from-[#003A9B] to-[#2557A7] text-white rounded-xl p-6 space-y-4 shadow-md">
          <div className="flex items-center justify-between">
            <h3 className="text-lg font-bold font-heading flex items-center gap-2">
              <Award className="w-5 h-5" /> Premium 30-Day Personalised Growth Roadmap
            </h3>
            <span className="text-xs bg-white/20 px-3 py-1 rounded-full font-heading">Unlocked</span>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-3 text-xs">
            {[
              { week: 'Week 1', focus: 'Resume & ATS Calibration', task: 'Integrate spoken interview skills and quantify top 5 project bullets.' },
              { week: 'Week 2', focus: 'Core Domain Drills', task: `Complete 3 focused ${report.role} case mock rounds targeting 85+ score.` },
              { week: 'Week 3', focus: '1:1 Expert Calibration', task: 'Book an Interview Buddy session to validate executive presence.' },
              { week: 'Week 4', focus: 'Targeted Applications', task: 'Apply to top 90%+ matched roles in Placement with tailored pitch.' },
            ].map((w) => (
              <div key={w.week} className="bg-white/10 backdrop-blur rounded-xl p-3.5 border border-white/15">
                <div className="font-bold text-[#E8F0FC] font-heading">{w.week}: {w.focus}</div>
                <p className="mt-1 text-white/90 leading-relaxed">{w.task}</p>
              </div>
            ))}
          </div>
        </div>
      ) : (
        <div className="bg-white rounded-xl border border-[#003A9B]/30 p-5 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div>
            <span className="text-[11px] font-bold uppercase text-[#003A9B] font-heading">Premium Feature</span>
            <h4 className="text-sm font-bold text-[#2D2D2D]">Personalised Improvement Plan & 30-Day Growth Roadmap</h4>
            <p className="text-xs text-[#6F6F6F]">Available on Premium (₹699/month) for structured week-by-week career acceleration.</p>
          </div>
          <button
            type="button"
            onClick={() => setUpgradeModalPlan('Premium')}
            className="px-5 py-2 rounded-full bg-[#003A9B] text-white text-xs font-semibold font-heading shrink-0"
          >
            View Premium
          </button>
        </div>
      )}
    </div>
  );
}

// ============================================================================
// INTERVIEW SCORE ( /app/interview-score )
// ============================================================================
function InterviewScorePage({ records, navigate }) {
  const latest = records[0];
  const ordered = [...records].reverse();

  return (
    <div className="space-y-6 animate-fadeIn">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-[#003A9B]">Interview Score & Peer Percentile</h1>
          <p className="text-xs sm:text-sm text-[#6F6F6F]">Track your mock interview performance across sessions.</p>
        </div>
        <button
          onClick={() => navigate('/app/interview')}
          className="px-5 py-2.5 rounded-full bg-[#2557A7] text-white text-xs font-semibold font-heading self-start"
        >
          Take Another Interview
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-white rounded-xl border border-[#E4E2E0] p-6 text-center space-y-2">
          <div className="text-xs font-bold uppercase text-[#6F6F6F] font-heading">Latest Session Score</div>
          <div className="text-5xl font-bold text-[#003A9B] font-heading py-2">
            {latest ? latest.overallScore : 0}
            <span className="text-lg text-[#6F6F6F]">/100</span>
          </div>
          <p className="text-xs text-[#6F6F6F]">{latest ? `${latest.role} • ${latest.date}` : 'No sessions yet'}</p>
        </div>

        <div className="bg-white rounded-xl border border-[#E4E2E0] p-6 text-center space-y-2">
          <div className="text-xs font-bold uppercase text-[#6F6F6F] font-heading">Peer Percentile Rank</div>
          <div className="text-5xl font-bold text-[#1B7F4B] font-heading py-2">
            {latest ? `${latest.percentile}th` : '—'}
          </div>
          <p className="text-xs text-[#1B7F4B] font-semibold">
            {latest ? `Ahead of ${latest.percentile}% of candidates in ${latest.role}` : 'Complete a session to benchmark'}
          </p>
        </div>

        <div className="bg-white rounded-xl border border-[#E4E2E0] p-6 space-y-3">
          <div className="text-xs font-bold uppercase text-[#6F6F6F] font-heading">Score Progression</div>
          <div className="flex items-end gap-3 h-28 pt-4">
            {ordered.map((r, i) => (
              <div key={r.id} className="flex-1 flex flex-col items-center gap-1">
                <span className="text-[11px] font-bold text-[#2557A7] font-heading">{r.overallScore}</span>
                <div
                  className="w-full max-w-[36px] bg-[#2557A7] rounded-t-md transition-all"
                  style={{ height: `${Math.max(20, r.overallScore * 0.8)}px` }}
                />
                <span className="text-[10px] text-[#6F6F6F]">S{i + 1}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {latest && (
        <div className="bg-white rounded-xl border border-[#E4E2E0] p-6 space-y-4">
          <h2 className="text-base font-bold text-[#2D2D2D]">Latest Competency Breakdown</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {Object.entries(latest.categories).map(([cat, score]) => (
              <div key={cat} className="p-4 rounded-xl bg-[#F8FAFD] border border-[#E4E2E0]">
                <div className="flex justify-between text-xs font-bold mb-2">
                  <span>{cat}</span>
                  <span className="text-[#2557A7] font-heading">{score}%</span>
                </div>
                <div className="w-full h-2 bg-[#E4E2E0] rounded-full overflow-hidden">
                  <div className="h-full bg-[#2557A7] rounded-full" style={{ width: `${score}%` }} />
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

// ============================================================================
// OVERALL READINESS SCORE ( /app/overall-score )
// ============================================================================
function OverallScorePage({ records, activeResume, navigate }) {
  const avgInterview = records.length
    ? Math.round(records.reduce((a, r) => a + r.overallScore, 0) / records.length)
    : 72;
  const atsScore = activeResume?.atsScore || 84;
  const consistency = Math.min(100, 65 + records.length * 8);
  const compositeScore = Math.round(avgInterview * 0.5 + atsScore * 0.3 + consistency * 0.2);

  return (
    <div className="space-y-6 animate-fadeIn">
      <div>
        <h1 className="text-2xl font-bold text-[#003A9B]">Overall Career Readiness Score</h1>
        <p className="text-xs sm:text-sm text-[#6F6F6F]">
          Composite index combining your AI Interview Average (50%), Resume ATS Score (30%), and Practice Consistency (20%).
        </p>
      </div>

      <div className="bg-white rounded-xl border border-[#E4E2E0] p-6 sm:p-8 shadow-sm grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
        <div className="lg:col-span-4 text-center p-6 rounded-xl bg-[#E8F0FC] border border-[#2557A7]/20">
          <div className="text-xs font-bold uppercase text-[#2557A7] font-heading">Readiness Index</div>
          <div className="text-5xl font-bold text-[#003A9B] font-heading my-2">{compositeScore}/100</div>
          <span className="inline-block px-3 py-1 rounded-full bg-[#1B7F4B] text-white text-xs font-bold font-heading">
            {compositeScore >= 80 ? 'Strong Hire Ready' : 'Progressing Well'}
          </span>
        </div>

        <div className="lg:col-span-8 grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="p-4 rounded-xl border border-[#E4E2E0] bg-[#F8FAFD]">
            <div className="text-xs text-[#6F6F6F]">Interview Average (50%)</div>
            <div className="text-2xl font-bold text-[#2D2D2D] font-heading mt-1">{avgInterview}%</div>
            <p className="text-[11px] text-[#6F6F6F] mt-1">Across {records.length} recorded sessions</p>
          </div>
          <div className="p-4 rounded-xl border border-[#E4E2E0] bg-[#F8FAFD]">
            <div className="text-xs text-[#6F6F6F]">Resume ATS Score (30%)</div>
            <div className="text-2xl font-bold text-[#1B7F4B] font-heading mt-1">{atsScore}%</div>
            <p className="text-[11px] text-[#6F6F6F] mt-1">Keyword & structure match</p>
          </div>
          <div className="p-4 rounded-xl border border-[#E4E2E0] bg-[#F8FAFD]">
            <div className="text-xs text-[#6F6F6F]">Practice Consistency (20%)</div>
            <div className="text-2xl font-bold text-[#2557A7] font-heading mt-1">{consistency}%</div>
            <p className="text-[11px] text-[#6F6F6F] mt-1">Active weekly momentum</p>
          </div>
        </div>
      </div>

      {/* Scope for Improvement Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {[
          {
            title: 'Boost Interview Metric Depth',
            desc: 'Quantifying impact in behavioral answers can lift your interview average by +8 points.',
            cta: 'Practice Now',
            to: '/app/interview',
          },
          {
            title: 'Sync Spoken Resume Keywords',
            desc: 'Add skills surfaced in recent mock interviews directly into your ATS resume.',
            cta: 'Open Resume Builder',
            to: '/app/resume-builder',
          },
          {
            title: 'Validate with an Industry Mentor',
            desc: 'Use your 50% first-session discount for a live human calibration round.',
            cta: 'Book Interview Buddy',
            to: '/app/interview-buddy',
          },
        ].map((card, i) => (
          <div key={i} className="bg-white rounded-xl border border-[#E4E2E0] p-5 flex flex-col justify-between">
            <div>
              <h3 className="text-sm font-bold text-[#2D2D2D]">{card.title}</h3>
              <p className="text-xs text-[#6F6F6F] mt-1.5 leading-relaxed">{card.desc}</p>
            </div>
            <button
              onClick={() => navigate(card.to)}
              className="mt-4 text-xs font-bold text-[#2557A7] hover:underline flex items-center gap-1 font-heading"
            >
              {card.cta} <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}

// ============================================================================
// RECORDS & SESSION COMPARISON ( /app/records )
// ============================================================================
function RecordsPage({
  records,
  activePlan,
  selectedReportId,
  setSelectedReportId,
  navigate,
  setUpgradeModalPlan,
  setResumeDraft,
  showToast,
}) {
  const [roleFilter, setRoleFilter] = useState('All');
  const [compareIds, setCompareIds] = useState([]);

  const visibleRecords =
    activePlan.historyLimit === Infinity ? records : records.slice(0, activePlan.historyLimit);

  const filtered = visibleRecords.filter((r) => roleFilter === 'All' || r.role === roleFilter);

  const activeReport = records.find((r) => r.id === selectedReportId);
  if (activeReport) {
    return (
      <InterviewReportView
        report={activeReport}
        activePlan={activePlan}
        onBack={() => setSelectedReportId(null)}
        onAddSkillToResume={(skill) => {
          setResumeDraft((prev) => ({
            ...prev,
            skills: prev.skills.includes(skill) ? prev.skills : [...prev.skills, skill],
          }));
          showToast(`Added "${skill}" to Resume Builder`, 'success');
        }}
        navigate={navigate}
        setUpgradeModalPlan={setUpgradeModalPlan}
      />
    );
  }

  const toggleCompare = (id) => {
    setCompareIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : prev.length < 3 ? [...prev, id] : prev
    );
  };

  const comparedSessions = records.filter((r) => compareIds.includes(r.id));

  return (
    <div className="space-y-6 animate-fadeIn">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-[#003A9B]">Interview Records & Cumulative Insights</h1>
          <p className="text-xs sm:text-sm text-[#6F6F6F]">
            Review past AI reports, compare sessions side by side, and track cumulative growth.
          </p>
        </div>

        <select
          value={roleFilter}
          onChange={(e) => setRoleFilter(e.target.value)}
          className="px-3.5 py-2 rounded-lg border border-[#E4E2E0] bg-white text-xs font-semibold"
        >
          <option value="All">All Roles ({visibleRecords.length})</option>
          {Array.from(new Set(records.map((r) => r.role))).map((role) => (
            <option key={role} value={role}>{role}</option>
          ))}
        </select>
      </div>

      {/* Cumulative Summary Card */}
      <div className="bg-white rounded-xl border border-[#E4E2E0] p-5 grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="p-4 rounded-xl bg-[#1B7F4B]/5 border border-[#1B7F4B]/20">
          <div className="text-xs font-bold text-[#1B7F4B] font-heading mb-1">Cumulative Recurring Strengths</div>
          <p className="text-xs text-[#2D2D2D]">
            Consistent clarity in structured communication, strong resume-to-role narrative alignment, and customer-centric framing.
          </p>
        </div>
        <div className="p-4 rounded-xl bg-[#D97706]/5 border border-[#D97706]/20">
          <div className="text-xs font-bold text-[#D97706] font-heading mb-1">Cumulative Focus Areas</div>
          <p className="text-xs text-[#2D2D2D]">
            Lead with quantified metrics earlier in case answers and explicitly mention guardrail trade-offs.
          </p>
        </div>
      </div>

      {/* Side-by-Side Comparison Panel (when 2+ sessions selected) */}
      {comparedSessions.length >= 2 && (
        <div className="bg-white rounded-xl border-2 border-[#2557A7] p-5 space-y-3 animate-fadeIn">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-[#003A9B]">
              Side-by-Side Session Comparison ({comparedSessions.length} selected)
            </h3>
            <button onClick={() => setCompareIds([])} className="text-xs text-[#6F6F6F] hover:underline">
              Clear selection
            </button>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {comparedSessions.map((s) => (
              <div key={s.id} className="p-4 rounded-xl bg-[#F8FAFD] border border-[#E4E2E0] space-y-2">
                <div className="text-xs font-bold text-[#2D2D2D]">{s.role} ({s.date})</div>
                <div className="text-2xl font-bold text-[#2557A7] font-heading">{s.overallScore}/100</div>
                <div className="space-y-1 text-[11px]">
                  {Object.entries(s.categories).map(([k, v]) => (
                    <div key={k} className="flex justify-between">
                      <span className="text-[#6F6F6F]">{k}</span>
                      <span className="font-semibold">{v}%</span>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Records Table */}
      <div className="bg-white rounded-xl border border-[#E4E2E0] overflow-x-auto shadow-xs">
        <table className="w-full text-left border-collapse min-w-[600px]">
          <thead>
            <tr className="bg-[#F8FAFD] border-b border-[#E4E2E0] text-xs font-bold text-[#6F6F6F] font-heading">
              <th className="p-4">Compare</th>
              <th className="p-4">Date</th>
              <th className="p-4">Target Role</th>
              <th className="p-4">Duration</th>
              <th className="p-4">Score</th>
              <th className="p-4 text-right">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#E4E2E0] text-xs">
            {filtered.map((rec) => (
              <tr key={rec.id} className="hover:bg-[#F8FAFD]">
                <td className="p-4">
                  <input
                    type="checkbox"
                    checked={compareIds.includes(rec.id)}
                    onChange={() => toggleCompare(rec.id)}
                    className="rounded border-[#E4E2E0] text-[#2557A7]"
                  />
                </td>
                <td className="p-4 text-[#6F6F6F]">{rec.date}</td>
                <td className="p-4 font-bold text-[#2D2D2D]">{rec.role} ({rec.experience})</td>
                <td className="p-4 text-[#6F6F6F]">{rec.duration}</td>
                <td className="p-4">
                  <span className="px-2.5 py-1 rounded-full bg-[#E8F0FC] text-[#2557A7] font-bold font-heading">
                    {rec.overallScore}/100
                  </span>
                </td>
                <td className="p-4 text-right">
                  <button
                    type="button"
                    onClick={() => setSelectedReportId(rec.id)}
                    className="px-3.5 py-1.5 rounded-full bg-[#2557A7] text-white font-semibold font-heading"
                  >
                    Open Report
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {activePlan.historyLimit !== Infinity && records.length > activePlan.historyLimit && (
        <div className="p-4 rounded-xl bg-[#E8F0FC] border border-[#2557A7]/30 flex items-center justify-between text-xs">
          <span>Free plan displays your last 5 sessions. Upgrade to Pro for unlimited history.</span>
          <button
            onClick={() => setUpgradeModalPlan('Pro')}
            className="px-4 py-1.5 rounded-full bg-[#2557A7] text-white font-semibold font-heading"
          >
            Upgrade
          </button>
        </div>
      )}
    </div>
  );
}

// ============================================================================
// AI RESUME BUILDER ( /app/resume-builder )
// ============================================================================
function ResumeBuilderPage({
  activePlan,
  resumeDraft,
  setResumeDraft,
  aiResumeSuggestions,
  setAiResumeSuggestions,
  resumeBuildsLeft,
  usage,
  setUsage,
  showToast,
  setUpgradeModalPlan,
}) {
  const [newSkill, setNewSkill] = useState('');

  // Live ATS Score computation
  const liveAtsScore = useMemo(() => {
    let score = 62;
    if (resumeDraft.summary.length > 60) score += 8;
    if (resumeDraft.skills.length >= 6) score += 10;
    if (resumeDraft.experience.some((e) => e.bullets.some((b) => /\d+%|\d+/.test(b)))) score += 10;
    if (resumeDraft.projects.length > 0) score += 5;
    if (resumeDraft.certifications.length > 0) score += 4;
    return Math.min(99, score);
  }, [resumeDraft]);

  const improveBulletWithAI = (expId, bIdx) => {
    setResumeDraft((prev) => ({
      ...prev,
      experience: prev.experience.map((exp) => {
        if (exp.id !== expId) return exp;
        const updatedBullets = exp.bullets.map((b, i) => {
          if (i !== bIdx) return b;
          if (b.includes('Spearheaded')) return b;
          return `Spearheaded ${b.charAt(0).toLowerCase() + b.slice(1).replace(/\.$/, '')}, driving a measurable 22% efficiency gain across key product KPIs.`;
        });
        return { ...exp, bullets: updatedBullets };
      }),
    }));
    showToast('AI enhanced bullet with stronger action verb & metric!', 'success');
  };

  const handleBuildAndExportPDF = () => {
    if (resumeBuildsLeft === 0) {
      setUpgradeModalPlan('Pro');
      return;
    }
    setUsage((prev) => ({ ...prev, resumeBuildsUsed: prev.resumeBuildsUsed + 1 }));
    showToast('ATS Resume compiled! Opening print / Save as PDF dialog...', 'success');
    setTimeout(() => window.print(), 300);
  };

  return (
    <div className="space-y-6 animate-fadeIn">
      {/* Header Bar */}
      <div className="bg-white rounded-xl border border-[#E4E2E0] p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#003A9B]">AI ATS Resume Builder</h1>
          <p className="text-xs text-[#6F6F6F] mt-0.5">
            Build ATS-friendly resumes enriched with insights captured from your mock interviews.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="px-3.5 py-1.5 rounded-full bg-[#1B7F4B]/10 text-[#1B7F4B] text-xs font-bold font-heading">
            Live ATS Score: {liveAtsScore}/100
          </div>
          <div className="px-3.5 py-1.5 rounded-full bg-[#E8F0FC] text-[#2557A7] text-xs font-bold font-heading">
            {resumeBuildsLeft === Infinity ? 'Unlimited AI Builds' : `${resumeBuildsLeft} Free Build Left`}
          </div>
          <button
            type="button"
            onClick={handleBuildAndExportPDF}
            className="px-5 py-2.5 rounded-full bg-[#2557A7] hover:bg-[#1D4486] text-white text-xs font-semibold font-heading flex items-center gap-1.5 shadow-sm"
          >
            <Download className="w-4 h-4" /> Build & Download PDF
          </button>
        </div>
      </div>

      {/* AI Suggestions Strip from Past Interviews */}
      {aiResumeSuggestions.length > 0 && (
        <div className="bg-[#E8F0FC]/70 border border-[#2557A7]/30 rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="text-xs">
            <span className="font-bold text-[#003A9B] font-heading flex items-center gap-1.5">
              <Sparkles className="w-4 h-4 text-[#2557A7]" /> AI Interview Takeaways — Recommended to Add:
            </span>
            <p className="text-[#6F6F6F] mt-0.5">Click any suggestion to insert it into your resume skills immediately.</p>
          </div>
          <div className="flex flex-wrap gap-2">
            {aiResumeSuggestions.map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => {
                  setResumeDraft((prev) => ({
                    ...prev,
                    skills: prev.skills.includes(s) ? prev.skills : [...prev.skills, s],
                  }));
                  setAiResumeSuggestions((prev) => prev.filter((x) => x !== s));
                  showToast(`Added "${s}" to your resume!`, 'success');
                }}
                className="px-3 py-1.5 rounded-full bg-white hover:bg-[#2557A7] text-[#2557A7] hover:text-white border border-[#2557A7]/30 text-xs font-semibold font-heading flex items-center gap-1 transition-colors"
              >
                <Plus className="w-3.5 h-3.5" /> {s}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Split View: Left Editor Form, Right Live A4 Preview */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* LEFT EDITOR (6 cols) */}
        <div className="lg:col-span-6 space-y-5 bg-white rounded-xl border border-[#E4E2E0] p-5 sm:p-6">
          {/* Template Switcher */}
          <div>
            <label className="block text-xs font-bold text-[#2D2D2D] mb-2 font-heading">ATS Template Style</label>
            <div className="grid grid-cols-3 gap-2">
              {[
                { id: 'classic', name: 'Classic Clean' },
                { id: 'modern', name: 'Modern Navy' },
                { id: 'executive', name: 'Executive Minimal' },
              ].map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setResumeDraft((prev) => ({ ...prev, template: t.id }))}
                  className={`py-2 px-3 rounded-lg border text-xs font-semibold font-heading ${
                    resumeDraft.template === t.id
                      ? 'border-[#2557A7] bg-[#E8F0FC] text-[#003A9B]'
                      : 'border-[#E4E2E0] text-[#6F6F6F]'
                  }`}
                >
                  {t.name}
                </button>
              ))}
            </div>
          </div>

          {/* Personal Details */}
          <div className="space-y-3 border-t border-[#E4E2E0] pt-4">
            <h3 className="text-sm font-bold text-[#003A9B]">Personal Details</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <input
                type="text"
                value={resumeDraft.personal.fullName}
                onChange={(e) => setResumeDraft((p) => ({ ...p, personal: { ...p.personal, fullName: e.target.value } }))}
                placeholder="Full Name"
                className="px-3 py-2 rounded-lg border border-[#E4E2E0] text-xs"
              />
              <input
                type="text"
                value={resumeDraft.personal.title}
                onChange={(e) => setResumeDraft((p) => ({ ...p, personal: { ...p.personal, title: e.target.value } }))}
                placeholder="Target Headline"
                className="px-3 py-2 rounded-lg border border-[#E4E2E0] text-xs"
              />
              <input
                type="text"
                value={resumeDraft.personal.email}
                onChange={(e) => setResumeDraft((p) => ({ ...p, personal: { ...p.personal, email: e.target.value } }))}
                placeholder="Email"
                className="px-3 py-2 rounded-lg border border-[#E4E2E0] text-xs"
              />
              <input
                type="text"
                value={resumeDraft.personal.location}
                onChange={(e) => setResumeDraft((p) => ({ ...p, personal: { ...p.personal, location: e.target.value } }))}
                placeholder="City, Country"
                className="px-3 py-2 rounded-lg border border-[#E4E2E0] text-xs"
              />
            </div>
          </div>

          {/* Summary */}
          <div className="space-y-2 border-t border-[#E4E2E0] pt-4">
            <h3 className="text-sm font-bold text-[#003A9B]">Professional Summary</h3>
            <textarea
              rows={3}
              value={resumeDraft.summary}
              onChange={(e) => setResumeDraft((p) => ({ ...p, summary: e.target.value }))}
              className="w-full px-3 py-2 rounded-lg border border-[#E4E2E0] text-xs leading-relaxed"
            />
          </div>

          {/* Experience + AI Bullet Improver */}
          <div className="space-y-3 border-t border-[#E4E2E0] pt-4">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-[#003A9B]">Work Experience</h3>
              <button
                type="button"
                onClick={() =>
                  setResumeDraft((p) => ({
                    ...p,
                    experience: [
                      ...p.experience,
                      {
                        id: `exp-${Date.now()}`,
                        role: 'Product / Business Intern',
                        company: 'TechCorp India',
                        duration: 'Jan 2024 – Jun 2024',
                        bullets: ['Conducted competitive benchmarking and user interviews across 40+ customers.'],
                      },
                    ],
                  }))
                }
                className="text-xs font-semibold text-[#2557A7] hover:underline flex items-center gap-1"
              >
                <Plus className="w-3.5 h-3.5" /> Add Role
              </button>
            </div>

            {resumeDraft.experience.map((exp) => (
              <div key={exp.id} className="p-3.5 rounded-xl bg-[#F8FAFD] border border-[#E4E2E0] space-y-2.5">
                <div className="grid grid-cols-2 gap-2">
                  <input
                    type="text"
                    value={exp.role}
                    onChange={(e) =>
                      setResumeDraft((p) => ({
                        ...p,
                        experience: p.experience.map((x) => (x.id === exp.id ? { ...x, role: e.target.value } : x)),
                      }))
                    }
                    className="px-2.5 py-1.5 rounded border border-[#E4E2E0] text-xs font-semibold bg-white"
                  />
                  <input
                    type="text"
                    value={exp.company}
                    onChange={(e) =>
                      setResumeDraft((p) => ({
                        ...p,
                        experience: p.experience.map((x) => (x.id === exp.id ? { ...x, company: e.target.value } : x)),
                      }))
                    }
                    className="px-2.5 py-1.5 rounded border border-[#E4E2E0] text-xs bg-white"
                  />
                </div>
                {exp.bullets.map((b, bIdx) => (
                  <div key={bIdx} className="space-y-1">
                    <textarea
                      rows={2}
                      value={b}
                      onChange={(e) =>
                        setResumeDraft((p) => ({
                          ...p,
                          experience: p.experience.map((x) =>
                            x.id === exp.id
                              ? { ...x, bullets: x.bullets.map((old, idx) => (idx === bIdx ? e.target.value : old)) }
                              : x
                          ),
                        }))
                      }
                      className="w-full px-2.5 py-1.5 rounded border border-[#E4E2E0] text-xs bg-white"
                    />
                    <button
                      type="button"
                      onClick={() => improveBulletWithAI(exp.id, bIdx)}
                      className="text-[11px] font-bold text-[#2557A7] hover:underline flex items-center gap-1 font-heading"
                    >
                      <Sparkles className="w-3 h-3" /> AI Improve Bullet with Metrics
                    </button>
                  </div>
                ))}
              </div>
            ))}
          </div>

          {/* Skills Manager */}
          <div className="space-y-2.5 border-t border-[#E4E2E0] pt-4">
            <h3 className="text-sm font-bold text-[#003A9B]">Core Skills</h3>
            <div className="flex flex-wrap gap-1.5">
              {resumeDraft.skills.map((skill) => (
                <span
                  key={skill}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#E8F0FC] text-[#003A9B] text-xs font-semibold"
                >
                  {skill}
                  <button
                    type="button"
                    onClick={() =>
                      setResumeDraft((p) => ({ ...p, skills: p.skills.filter((x) => x !== skill) }))
                    }
                    className="hover:text-[#C62828]"
                  >
                    ×
                  </button>
                </span>
              ))}
            </div>
            <div className="flex gap-2">
              <input
                type="text"
                value={newSkill}
                onChange={(e) => setNewSkill(e.target.value)}
                placeholder="Add skill (e.g. Python, Figma)..."
                className="flex-1 px-3 py-1.5 rounded-lg border border-[#E4E2E0] text-xs"
              />
              <button
                type="button"
                onClick={() => {
                  if (!newSkill.trim()) return;
                  setResumeDraft((p) => ({
                    ...p,
                    skills: p.skills.includes(newSkill.trim()) ? p.skills : [...p.skills, newSkill.trim()],
                  }));
                  setNewSkill('');
                }}
                className="px-4 py-1.5 rounded-lg bg-[#2557A7] text-white text-xs font-semibold font-heading"
              >
                Add
              </button>
            </div>
          </div>
        </div>

        {/* RIGHT LIVE A4 PREVIEW (6 cols) */}
        <div className="lg:col-span-6 sticky top-20">
          <div
            id="resume-a4-preview"
            className="bg-white rounded-xl border border-[#E4E2E0] shadow-md p-7 sm:p-9 space-y-5 text-[#2D2D2D]"
          >
            {/* Header varies by ATS template */}
            <div
              className={`pb-4 ${
                resumeDraft.template === 'modern'
                  ? 'border-b-4 border-[#2557A7]'
                  : resumeDraft.template === 'executive'
                  ? 'text-center border-b border-[#2D2D2D]'
                  : 'border-b-2 border-[#E4E2E0]'
              }`}
            >
              <h2 className="text-2xl font-bold text-[#003A9B] tracking-tight">
                {resumeDraft.personal.fullName}
              </h2>
              <div className="text-xs font-semibold text-[#2557A7] mt-0.5 font-heading">
                {resumeDraft.personal.title}
              </div>
              <div className="text-[11px] text-[#6F6F6F] mt-1.5">
                {resumeDraft.personal.email} • {resumeDraft.personal.phone} • {resumeDraft.personal.location}
              </div>
            </div>

            <div>
              <h4 className="text-xs font-bold uppercase tracking-wider text-[#003A9B] border-b border-[#E4E2E0] pb-1 mb-2">
                Professional Summary
              </h4>
              <p className="text-xs leading-relaxed text-[#2D2D2D]">{resumeDraft.summary}</p>
            </div>

            <div>
              <h4 className="text-xs font-bold uppercase tracking-wider text-[#003A9B] border-b border-[#E4E2E0] pb-1 mb-2">
                Experience
              </h4>
              <div className="space-y-3">
                {resumeDraft.experience.map((exp) => (
                  <div key={exp.id}>
                    <div className="flex justify-between text-xs font-bold">
                      <span>{exp.role} — {exp.company}</span>
                      <span className="text-[#6F6F6F] font-normal">{exp.duration}</span>
                    </div>
                    <ul className="list-disc pl-4 mt-1 space-y-1 text-xs text-[#2D2D2D]">
                      {exp.bullets.map((b, i) => <li key={i}>{b}</li>)}
                    </ul>
                  </div>
                ))}
              </div>
            </div>

            <div>
              <h4 className="text-xs font-bold uppercase tracking-wider text-[#003A9B] border-b border-[#E4E2E0] pb-1 mb-2">
                Core Skills
              </h4>
              <p className="text-xs text-[#2D2D2D] leading-relaxed">
                {resumeDraft.skills.join('  •  ')}
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <h4 className="text-xs font-bold uppercase tracking-wider text-[#003A9B] border-b border-[#E4E2E0] pb-1 mb-2">
                  Education
                </h4>
                {resumeDraft.education.map((ed) => (
                  <div key={ed.id} className="text-xs">
                    <div className="font-bold">{ed.degree}</div>
                    <div className="text-[#6F6F6F]">{ed.institution} ({ed.year}) • {ed.score}</div>
                  </div>
                ))}
              </div>

              <div>
                <h4 className="text-xs font-bold uppercase tracking-wider text-[#003A9B] border-b border-[#E4E2E0] pb-1 mb-2">
                  Key Projects & Certifications
                </h4>
                {resumeDraft.projects.map((pr) => (
                  <div key={pr.id} className="text-xs mb-1.5">
                    <span className="font-bold">{pr.name}:</span> {pr.description}
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

// ============================================================================
// PLACEMENT JOB BOARD ( /app/placement )
// ============================================================================
function PlacementPage({
  activePlan,
  effectiveRole,
  activeResume,
  records,
  appliedJobIds,
  setAppliedJobIds,
  onPrepForJob,
  showToast,
  setUpgradeModalPlan,
}) {
  const [searchTerm, setSearchTerm] = useState('');
  const [typeFilter, setTypeFilter] = useState('All');
  const [locationFilter, setLocationFilter] = useState('All');

  const latestScore = records[0]?.overallScore || 75;
  const userSkillsLower = (activeResume?.skills || []).map((s) => s.toLowerCase());

  // Dynamically compute Match % based on target role, resume skills, and interview score
  const rankedJobs = useMemo(() => {
    return SEED_JOBS.map((job) => {
      let match = 62;
      if (job.roleTag.toLowerCase() === effectiveRole.toLowerCase()) match += 16;
      else if (job.roleTag.toLowerCase().includes(effectiveRole.split(' ')[0].toLowerCase())) match += 9;

      const skillHits = job.skills.filter((s) => userSkillsLower.includes(s.toLowerCase())).length;
      match += skillHits * 4;
      match += Math.round((latestScore - 70) * 0.25);
      return { ...job, matchPct: Math.min(98, Math.max(58, match)) };
    }).sort((a, b) => b.matchPct - a.matchPct);
  }, [effectiveRole, userSkillsLower, latestScore]);

  const filteredJobs = rankedJobs.filter((j) => {
    const matchesSearch =
      j.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
      j.company.toLowerCase().includes(searchTerm.toLowerCase()) ||
      j.skills.some((s) => s.toLowerCase().includes(searchTerm.toLowerCase()));
    const matchesType = typeFilter === 'All' || j.type === typeFilter;
    const matchesLoc = locationFilter === 'All' || j.location.includes(locationFilter);
    return matchesSearch && matchesType && matchesLoc;
  });

  const displayedJobs = activePlan.fullPlacements ? filteredJobs : filteredJobs.slice(0, 6);

  return (
    <div className="space-y-6 animate-fadeIn">
      <div className="bg-white rounded-xl border border-[#E4E2E0] p-6 shadow-xs flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#003A9B]">AI-Matched Placement Openings</h1>
          <p className="text-xs sm:text-sm text-[#6F6F6F] mt-1">
            Match percentages dynamically update from your <strong>{effectiveRole}</strong> profile, resume skills, and latest interview score ({latestScore}/100).
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Search role, company, skill..."
            className="px-3.5 py-2 rounded-lg border border-[#E4E2E0] text-xs"
          />
          <select
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value)}
            className="px-3 py-2 rounded-lg border border-[#E4E2E0] text-xs bg-white"
          >
            <option value="All">All Types</option>
            {JOB_TYPES.map((jt) => <option key={jt} value={jt}>{jt}</option>)}
          </select>
          <select
            value={locationFilter}
            onChange={(e) => setLocationFilter(e.target.value)}
            className="px-3 py-2 rounded-lg border border-[#E4E2E0] text-xs bg-white"
          >
            <option value="All">All Locations</option>
            <option value="Bengaluru">Bengaluru</option>
            <option value="Mumbai">Mumbai</option>
            <option value="Gurugram">Gurugram</option>
            <option value="Remote">Remote</option>
          </select>
        </div>
      </div>

      {/* Skills to unlock higher matches banner */}
      <div className="bg-[#E8F0FC]/70 border border-[#2557A7]/25 rounded-xl p-4 flex flex-wrap items-center justify-between gap-3 text-xs">
        <div>
          <span className="font-bold text-[#003A9B] font-heading">Skills to boost your match score above 95%: </span>
          <span className="text-[#2D2D2D]">A/B Testing • System Design • Power BI • Cohort Analysis</span>
        </div>
        <span className="text-[#2557A7] font-semibold">Auto-calibrated after every interview</span>
      </div>

      {/* Job Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {displayedJobs.map((job) => {
          const isApplied = appliedJobIds.includes(job.id);
          return (
            <div key={job.id} className="bg-white rounded-xl border border-[#E4E2E0] p-5 shadow-xs flex flex-col justify-between space-y-4">
              <div>
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h3 className="text-base font-bold text-[#2D2D2D]">{job.title}</h3>
                    <p className="text-xs font-semibold text-[#6F6F6F] mt-0.5">
                      {job.company} • {job.location} • {job.type} ({job.exp})
                    </p>
                  </div>
                  <span className="px-3 py-1 rounded-full bg-[#1B7F4B]/10 text-[#1B7F4B] text-xs font-bold font-heading shrink-0">
                    {job.matchPct}% Match
                  </span>
                </div>

                <div className="text-xs font-bold text-[#003A9B] mt-2 font-heading">{job.salary}</div>

                <div className="flex flex-wrap gap-1.5 mt-3">
                  {job.skills.map((s) => (
                    <span key={s} className="px-2.5 py-0.5 rounded bg-[#F3F2F1] text-[11px] text-[#2D2D2D]">
                      {s}
                    </span>
                  ))}
                </div>
              </div>

              <div className="pt-3 border-t border-[#E4E2E0] flex items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => onPrepForJob(job)}
                  className="px-4 py-2 rounded-full bg-[#E8F0FC] hover:bg-[#2557A7] text-[#2557A7] hover:text-white text-xs font-bold font-heading transition-colors"
                >
                  Prep for This Job
                </button>
                <button
                  type="button"
                  disabled={isApplied}
                  onClick={() => {
                    setAppliedJobIds((prev) => [...prev, job.id]);
                    showToast(`Application submitted for ${job.title} at ${job.company}!`, 'success');
                  }}
                  className={`px-5 py-2 rounded-full text-xs font-semibold font-heading ${
                    isApplied
                      ? 'bg-[#1B7F4B]/15 text-[#1B7F4B]'
                      : 'bg-[#2557A7] hover:bg-[#1D4486] text-white'
                  }`}
                >
                  {isApplied ? 'Applied ✓' : 'Quick Apply'}
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {!activePlan.fullPlacements && (
        <div className="bg-white rounded-xl border border-[#2557A7]/30 p-5 text-center space-y-2">
          <p className="text-xs text-[#6F6F6F]">
            Showing top 6 matches on the Free plan. Unlock all 21+ curated openings on Pro or Premium.
          </p>
          <button
            onClick={() => setUpgradeModalPlan('Pro')}
            className="px-5 py-2 rounded-full bg-[#2557A7] text-white text-xs font-semibold font-heading"
          >
            Unlock Full Placement Feed
          </button>
        </div>
      )}
    </div>
  );
}

// ============================================================================
// TECH BLOG & HIRING TRENDS ( /app/tech-blog )
// ============================================================================
function TechBlogPage() {
  const [category, setCategory] = useState('All');
  const [search, setSearch] = useState('');
  const [readingArticle, setReadingArticle] = useState(null);

  const categories = ['All', 'Hiring Trends', 'Tech Roles', 'Non-Tech Roles', 'Tools to Learn', 'Company Watch'];

  const filtered = BLOG_ARTICLES.filter((a) => {
    const matchCat = category === 'All' || a.category === category;
    const matchQ =
      a.title.toLowerCase().includes(search.toLowerCase()) ||
      a.summary.toLowerCase().includes(search.toLowerCase());
    return matchCat && matchQ;
  });

  const featured = BLOG_ARTICLES[0];

  return (
    <div className="space-y-6 animate-fadeIn">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#003A9B]">Hiring Trends & Career Intelligence</h1>
          <p className="text-xs sm:text-sm text-[#6F6F6F]">
            What tech & non-tech companies are hiring for, emerging tools to learn, and interview insights.
          </p>
        </div>
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search trends, tools, roles..."
          className="px-4 py-2 rounded-full border border-[#E4E2E0] bg-white text-xs w-full md:w-64"
        />
      </div>

      {/* Category Pills */}
      <div className="flex flex-wrap gap-2">
        {categories.map((cat) => (
          <button
            key={cat}
            onClick={() => setCategory(cat)}
            className={`px-4 py-1.5 rounded-full text-xs font-semibold font-heading transition-colors ${
              category === cat
                ? 'bg-[#2557A7] text-white'
                : 'bg-white border border-[#E4E2E0] text-[#2D2D2D] hover:bg-[#E8F0FC]'
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      {/* Featured Banner */}
      {category === 'All' && !search && (
        <div className="bg-gradient-to-r from-[#003A9B] to-[#2557A7] text-white rounded-xl p-6 sm:p-8 shadow-md space-y-3">
          <span className="inline-block px-3 py-1 rounded-full bg-white/20 text-xs font-bold font-heading">
            Featured • {featured.category}
          </span>
          <h2 className="text-xl sm:text-2xl font-bold leading-snug">{featured.title}</h2>
          <p className="text-xs sm:text-sm text-white/90 max-w-3xl">{featured.summary}</p>
          <button
            onClick={() => setReadingArticle(featured)}
            className="px-5 py-2 rounded-full bg-white text-[#003A9B] text-xs font-bold font-heading inline-flex items-center gap-1.5"
          >
            Read Full Briefing <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Articles Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {filtered.map((art) => (
          <div key={art.id} className="bg-white rounded-xl border border-[#E4E2E0] p-5 flex flex-col justify-between shadow-xs">
            <div className="space-y-2.5">
              <div className="flex items-center justify-between text-[11px]">
                <span className="px-2.5 py-0.5 rounded-full bg-[#E8F0FC] text-[#2557A7] font-bold font-heading">
                  {art.category}
                </span>
                <span className="text-[#6F6F6F]">{art.readTime}</span>
              </div>
              <h3 className="text-base font-bold text-[#2D2D2D] leading-snug">{art.title}</h3>
              <p className="text-xs text-[#6F6F6F] leading-relaxed">{art.summary}</p>
              <div className="flex flex-wrap gap-1 pt-1">
                {art.focusTools.map((t) => (
                  <span key={t} className="px-2 py-0.5 rounded bg-[#F3F2F1] text-[10px] font-semibold text-[#2D2D2D]">
                    Focus: {t}
                  </span>
                ))}
              </div>
            </div>

            <button
              onClick={() => setReadingArticle(art)}
              className="mt-4 pt-3 border-t border-[#E4E2E0] text-xs font-bold text-[#2557A7] hover:underline flex items-center justify-between font-heading"
            >
              <span>Read Article</span>
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        ))}
      </div>

      <Modal
        open={Boolean(readingArticle)}
        onClose={() => setReadingArticle(null)}
        title={readingArticle?.category || 'Article'}
        maxWidth="max-w-2xl"
      >
        {readingArticle && (
          <div className="space-y-4">
            <h2 className="text-xl font-bold text-[#003A9B]">{readingArticle.title}</h2>
            <div className="text-xs text-[#6F6F6F]">{readingArticle.date} • {readingArticle.readTime}</div>
            <div className="space-y-3 text-sm text-[#2D2D2D] leading-relaxed">
              {readingArticle.content.map((para, i) => <p key={i}>{para}</p>)}
            </div>
            <div className="p-3.5 rounded-xl bg-[#E8F0FC]/60">
              <div className="text-xs font-bold text-[#003A9B] font-heading mb-1.5">Tools & Skills to Focus On:</div>
              <div className="flex flex-wrap gap-1.5">
                {readingArticle.focusTools.map((t) => (
                  <span key={t} className="px-2.5 py-1 rounded-full bg-white text-xs font-semibold text-[#2557A7]">
                    {t}
                  </span>
                ))}
              </div>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}

// ============================================================================
// INTERVIEW BUDDY — 1:1 EXPERT MENTORSHIP ( /app/interview-buddy )
// ============================================================================
function InterviewBuddyPage({
  activePlan,
  buddyFreeLeft,
  onRedeemBuddyFree,
  usage,
  setUsage,
  bookedSessions,
  setBookedSessions,
  showToast,
}) {
  const [bookingExpert, setBookingExpert] = useState(null);
  const [slotDate, setSlotDate] = useState('2026-12-10');
  const [slotTime, setSlotTime] = useState('06:00 PM IST');

  // Premium: 1 free 1:1 session each calendar month. It is used before any
  // paid/discounted session, and does not use up the 50% first-session offer.
  const hasFreePerk = (activePlan.buddyFreePerMonth || 0) > 0;
  const useFreeCredit = buddyFreeLeft > 0;
  const isFirstSessionDiscount = !useFreeCredit && !usage.buddyDiscountUsed;
  const currentPrice = useFreeCredit ? 0 : isFirstSessionDiscount ? 499 : 999;

  const nextReset = new Date();
  nextReset.setMonth(nextReset.getMonth() + 1, 1);
  const resetLabel = nextReset.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });

  const confirmBooking = () => {
    if (!bookingExpert) return;
    setBookedSessions((prev) => [
      {
        id: `bk-${Date.now()}`,
        expertName: bookingExpert.name,
        company: bookingExpert.company,
        date: slotDate,
        time: slotTime,
        paid: currentPrice,
        free: useFreeCredit,
      },
      ...prev,
    ]);
    if (useFreeCredit) {
      onRedeemBuddyFree();
      showToast(`Free Premium session booked with ${bookingExpert.name}!`, 'success');
    } else {
      setUsage((prev) => ({ ...prev, buddyDiscountUsed: true }));
      showToast(`1:1 Session booked with ${bookingExpert.name} for ₹${currentPrice}!`, 'success');
    }
    setBookingExpert(null);
  };

  return (
    <div className="space-y-6 animate-fadeIn">
      {/* 50% Off Promo Banner */}
      <div className="bg-gradient-to-r from-[#003A9B] to-[#2557A7] text-white rounded-xl p-6 sm:p-8 shadow-md flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="space-y-2">
          <span className="inline-block px-3 py-1 rounded-full bg-[#1B7F4B] text-white text-xs font-bold uppercase font-heading">
            {useFreeCredit
              ? 'Premium perk: 1 free session this month'
              : isFirstSessionDiscount
              ? '50% OFF Your First Expert Session'
              : 'Standard Member Pricing'}
          </span>
          <h1 className="text-2xl sm:text-3xl font-bold">
            1:1 Live Mock Interviews with Industry Mentors
          </h1>
          <p className="text-xs sm:text-sm text-white/90 max-w-2xl">
            Pair AI practice with human hiring-manager calibration. Get unfiltered feedback on executive presence, whiteboard cases, and salary negotiation.
          </p>
        </div>

        <div className="bg-white/10 backdrop-blur rounded-xl p-4 text-center shrink-0 border border-white/20">
          <div className="text-xs text-[#E8F0FC]">Your Session Rate</div>
          <div className="flex items-baseline justify-center gap-2 mt-1">
            {(isFirstSessionDiscount || useFreeCredit) && (
              <span className="text-sm line-through text-white/60">₹999</span>
            )}
            <span className="text-3xl font-bold font-heading">{useFreeCredit ? 'FREE' : `₹${currentPrice}`}</span>
          </div>
          <div className="text-[11px] text-[#E8F0FC] mt-0.5">
            {useFreeCredit
              ? 'Included with Premium'
              : isFirstSessionDiscount
              ? '50% first-time discount applied'
              : 'Then ₹999/session'}
          </div>
        </div>
      </div>

      {/* Premium monthly perk status */}
      {hasFreePerk && (
        <div
          className={`rounded-xl border p-4 flex items-center gap-3 text-xs ${
            useFreeCredit
              ? 'bg-[#1B7F4B]/5 border-[#1B7F4B]/30 text-[#1B7F4B]'
              : 'bg-white border-[#E4E2E0] text-[#6F6F6F]'
          }`}
        >
          <Gift className="w-5 h-5 shrink-0" />
          <span>
            {useFreeCredit ? (
              <>
                <strong>Your free 1:1 session for this month is ready.</strong> Pick an expert below to book it at no cost.
              </>
            ) : (
              <>
                <strong className="text-[#2D2D2D]">You’ve used this month’s free 1:1 session.</strong> The next one unlocks on {resetLabel}. Extra sessions are billed normally.
              </>
            )}
          </span>
        </div>
      )}

      {/* Booked Sessions Strip */}
      {bookedSessions.length > 0 && (
        <div className="bg-white rounded-xl border border-[#1B7F4B]/30 p-4 space-y-2">
          <div className="text-xs font-bold text-[#1B7F4B] font-heading">Your Upcoming 1:1 Expert Sessions</div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {bookedSessions.map((b) => (
              <div key={b.id} className="p-3 rounded-lg bg-[#1B7F4B]/5 text-xs flex justify-between items-center">
                <span><strong>{b.expertName}</strong> ({b.company}) • {b.date} at {b.time}</span>
                <span className="font-bold text-[#1B7F4B]">{b.free ? 'Free (Premium)' : `Paid ₹${b.paid}`}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Experts Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {INTERVIEW_EXPERTS.map((exp) => (
          <div key={exp.id} className="bg-white rounded-xl border border-[#E4E2E0] p-5 flex flex-col justify-between shadow-xs space-y-4">
            <div className="space-y-3">
              <div className="flex items-start justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-11 h-11 rounded-full bg-[#E8F0FC] text-[#003A9B] font-bold flex items-center justify-center font-heading">
                    {exp.name.split(' ').map((n) => n[0]).join('')}
                  </div>
                  <div>
                    <h3 className="text-sm font-bold text-[#2D2D2D]">{exp.name}</h3>
                    <p className="text-xs font-semibold text-[#2557A7]">{exp.role} @ {exp.company}</p>
                    <p className="text-[11px] text-[#6F6F6F]">{exp.exp}</p>
                  </div>
                </div>
                <span className="inline-flex items-center gap-1 text-xs font-bold text-[#D97706]">
                  <Star className="w-3.5 h-3.5 fill-current" /> {exp.rating}
                </span>
              </div>

              <p className="text-xs text-[#6F6F6F] leading-relaxed">{exp.bio}</p>

              <div className="flex flex-wrap gap-1.5">
                {exp.specialties.map((sp) => (
                  <span key={sp} className="px-2.5 py-0.5 rounded-full bg-[#F3F2F1] text-[11px] font-medium text-[#2D2D2D]">
                    {sp}
                  </span>
                ))}
              </div>
            </div>

            <div className="pt-3 border-t border-[#E4E2E0] flex items-center justify-between">
              <div>
                {(isFirstSessionDiscount || useFreeCredit) && (
                  <span className="text-xs line-through text-[#6F6F6F] mr-1.5">₹999</span>
                )}
                <span className="text-base font-bold text-[#003A9B] font-heading">
                  {useFreeCredit ? 'FREE' : `₹${currentPrice}`}
                </span>
              </div>
              <button
                type="button"
                onClick={() => setBookingExpert(exp)}
                className="px-4 py-2 rounded-full bg-[#2557A7] hover:bg-[#1D4486] text-white text-xs font-semibold font-heading"
              >
                {useFreeCredit ? 'Book Free Session' : 'Book 1:1 Session'}
              </button>
            </div>
          </div>
        ))}
      </div>

      {/* Slot Booking Modal */}
      <Modal
        open={Boolean(bookingExpert)}
        onClose={() => setBookingExpert(null)}
        title={`Book 1:1 Session with ${bookingExpert?.name || ''}`}
      >
        {bookingExpert && (
          <div className="space-y-4">
            <p className="text-xs text-[#6F6F6F]">
              45-minute live video mock interview + written scorecard with <strong>{bookingExpert.name}</strong> ({bookingExpert.role}, {bookingExpert.company}).
            </p>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold mb-1">Select Date</label>
                <input
                  type="date"
                  value={slotDate}
                  onChange={(e) => setSlotDate(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-[#E4E2E0] text-xs"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Time Slot</label>
                <select
                  value={slotTime}
                  onChange={(e) => setSlotTime(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-[#E4E2E0] text-xs bg-white"
                >
                  <option>11:00 AM IST</option>
                  <option>04:00 PM IST</option>
                  <option>06:00 PM IST</option>
                  <option>08:30 PM IST</option>
                </select>
              </div>
            </div>

            <div className="p-3.5 rounded-xl bg-[#E8F0FC] flex items-center justify-between text-xs">
              <span className="font-semibold text-[#003A9B]">
                {useFreeCredit
                  ? 'Premium monthly free session applied'
                  : isFirstSessionDiscount
                  ? 'First Session 50% Discount Applied'
                  : 'Standard Session Fee'}
              </span>
              <span className="text-lg font-bold text-[#003A9B] font-heading">
                {useFreeCredit ? 'FREE' : `₹${currentPrice}`}
              </span>
            </div>

            <button
              type="button"
              onClick={confirmBooking}
              className="w-full py-2.5 rounded-full bg-[#2557A7] text-white text-xs font-semibold font-heading"
            >
              {useFreeCredit ? 'Confirm Free Booking' : `Confirm Booking (₹${currentPrice})`}
            </button>
          </div>
        )}
      </Modal>
    </div>
  );
}

// ============================================================================
// PROFILE & REFERRAL TRACKER ( /app/profile )
// ============================================================================
function ProfilePage({
  currentUser,
  setCurrentUser,
  activePlan,
  interviewsLeft,
  resumeBuildsLeft,
  usage,
  setUsage,
  onboarding,
  setOnboarding,
  profileChecklist,
  setProfileChecklist,
  profileCompletionPct,
  navigate,
  showToast,
  setUpgradeModalPlan,
}) {
  const [name, setName] = useState(currentUser?.name || '');
  const [headline, setHeadline] = useState(currentUser?.headline || '');
  const [location, setLocation] = useState(currentUser?.location || '');
  const [linkedin, setLinkedin] = useState(currentUser?.linkedin || '');

  const saveProfile = (e) => {
    e.preventDefault();
    setCurrentUser((prev) => ({ ...prev, name, headline, location, linkedin }));
    setProfileChecklist((prev) => ({
      ...prev,
      basicInfo: true,
      linkedinAdded: Boolean(linkedin.trim()),
    }));
    showToast('Profile details updated!', 'success');
  };

  return (
    <div className="space-y-6 animate-fadeIn">
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Editable Details */}
        <form onSubmit={saveProfile} className="lg:col-span-2 bg-white rounded-xl border border-[#E4E2E0] p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h1 className="text-xl font-bold text-[#003A9B]">My Profile</h1>
            <span className="px-3 py-1 rounded-full bg-[#E8F0FC] text-[#2557A7] text-xs font-bold font-heading">
              {profileCompletionPct}% Complete
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold mb-1">Full Name</label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full px-3.5 py-2 rounded-lg border border-[#E4E2E0] text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Email (Account ID)</label>
              <input
                type="text"
                disabled
                value={currentUser?.email || ''}
                className="w-full px-3.5 py-2 rounded-lg border border-[#E4E2E0] bg-[#F3F2F1] text-xs text-[#6F6F6F]"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Professional Headline</label>
              <input
                type="text"
                value={headline}
                onChange={(e) => setHeadline(e.target.value)}
                className="w-full px-3.5 py-2 rounded-lg border border-[#E4E2E0] text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Location</label>
              <input
                type="text"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                className="w-full px-3.5 py-2 rounded-lg border border-[#E4E2E0] text-xs"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold mb-1">LinkedIn Profile URL</label>
              <input
                type="text"
                value={linkedin}
                onChange={(e) => setLinkedin(e.target.value)}
                placeholder="linkedin.com/in/your-handle"
                className="w-full px-3.5 py-2 rounded-lg border border-[#E4E2E0] text-xs"
              />
            </div>
          </div>

          <button
            type="submit"
            className="px-6 py-2.5 rounded-full bg-[#2557A7] hover:bg-[#1D4486] text-white text-xs font-semibold font-heading"
          >
            Save Profile Changes
          </button>
        </form>

        {/* Plan & Usage + Referral Card */}
        <div className="space-y-4">
          <div className="bg-white rounded-xl border border-[#E4E2E0] p-5 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase text-[#6F6F6F] font-heading">Enrolled Plan</span>
              <span className={`px-3 py-0.5 rounded-full text-xs font-bold font-heading ${activePlan.badgeBg}`}>
                {activePlan.name} ({activePlan.priceLabel})
              </span>
            </div>
            <div className="text-xs space-y-1.5 pt-2 border-t border-[#E4E2E0]">
              <div className="flex justify-between">
                <span className="text-[#6F6F6F]">Interviews Remaining:</span>
                <span className="font-bold text-[#2557A7]">
                  {interviewsLeft === Infinity ? 'Unlimited' : `${interviewsLeft} of ${activePlan.interviewsPerMonth}`}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#6F6F6F]">AI Resume Builds Left:</span>
                <span className="font-bold text-[#003A9B]">
                  {resumeBuildsLeft === Infinity ? 'Unlimited' : `${resumeBuildsLeft} of 1`}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#6F6F6F]">Resume Uploads:</span>
                <span className="font-bold text-[#1B7F4B]">Unlimited</span>
              </div>
            </div>
            {activePlan.name !== 'Premium' && (
              <button
                onClick={() => setUpgradeModalPlan(activePlan.name === 'Free' ? 'Pro' : 'Premium')}
                className="w-full py-2 rounded-full bg-[#2557A7] text-white text-xs font-semibold font-heading"
              >
                Upgrade Plan
              </button>
            )}
          </div>

          {/* Referral Widget */}
          <div className="bg-gradient-to-br from-[#003A9B] to-[#2557A7] text-white rounded-xl p-5 space-y-3">
            <h3 className="text-sm font-bold font-heading flex items-center gap-1.5">
              <Gift className="w-4 h-4" /> Refer 2 Friends, Get Pro for 15 Days
            </h3>
            <p className="text-xs text-white/90">
              Share your invite link. Once 2 friends join, 15 days of Pro unlocks automatically!
            </p>
            <div className="flex items-center justify-between bg-white/15 px-3 py-2 rounded-lg text-xs">
              <span className="truncate">hiremate.in/invite/{currentUser?.id}</span>
              <button
                type="button"
                onClick={() => {
                  setUsage((p) => ({ ...p, referralsCount: Math.min(2, p.referralsCount + 1) }));
                  showToast('Referral link copied! Referral progress updated.', 'success');
                }}
                className="ml-2 px-2.5 py-1 rounded bg-white text-[#003A9B] font-bold font-heading shrink-0"
              >
                Copy
              </button>
            </div>
            <div className="text-[11px] text-[#E8F0FC] font-semibold">
              Progress: {usage.referralsCount} / 2 friends joined
            </div>
          </div>
        </div>
      </div>

      {/* Checklist & Resume Manager */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="bg-white rounded-xl border border-[#E4E2E0] p-5 space-y-3">
          <h3 className="text-sm font-bold text-[#2D2D2D]">Profile Completion Checklist</h3>
          {[
            { key: 'basicInfo', label: 'Complete basic personal details' },
            { key: 'targetRole', label: 'Select target role & experience level' },
            { key: 'resumeUploaded', label: 'Upload or build an ATS resume' },
            { key: 'linkedinAdded', label: 'Add LinkedIn profile link' },
            { key: 'firstInterview', label: 'Complete first AI mock interview' },
          ].map((item) => (
            <div key={item.key} className="flex items-center gap-2.5 text-xs">
              <CheckCircle2
                className={`w-4 h-4 ${profileChecklist[item.key] ? 'text-[#1B7F4B]' : 'text-[#E4E2E0]'}`}
              />
              <span className={profileChecklist[item.key] ? 'text-[#2D2D2D]' : 'text-[#6F6F6F]'}>
                {item.label}
              </span>
            </div>
          ))}
        </div>

        <div className="bg-white rounded-xl border border-[#E4E2E0] p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-[#2D2D2D]">Saved Resumes ({onboarding.resumes.length})</h3>
            <button
              onClick={() => navigate('/app/resume-builder')}
              className="text-xs font-semibold text-[#2557A7] hover:underline"
            >
              + Build New
            </button>
          </div>
          {onboarding.resumes.map((r) => (
            <div key={r.id} className="p-3 rounded-lg border border-[#E4E2E0] flex items-center justify-between text-xs">
              <div>
                <div className="font-semibold text-[#2D2D2D]">{r.name}</div>
                <div className="text-[11px] text-[#6F6F6F]">ATS {r.atsScore}%</div>
              </div>
              <button
                onClick={() => setOnboarding((p) => ({ ...p, activeResumeId: r.id }))}
                className={`px-3 py-1 rounded-full font-semibold font-heading ${
                  onboarding.activeResumeId === r.id
                    ? 'bg-[#1B7F4B] text-white'
                    : 'bg-[#E8F0FC] text-[#2557A7]'
                }`}
              >
                {onboarding.activeResumeId === r.id ? 'Default' : 'Set Default'}
              </button>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

// ============================================================================
// SETTINGS ( /app/settings )
// ============================================================================
function SettingsPage({
  currentUser,
  onLogout,
  showToast,
  faceRecord,
  faceVerifiedAt,
  onFaceEnrolled,
  onFaceVerified,
  onFaceRemoved,
}) {
  const [emailAlerts, setEmailAlerts] = useState(true);
  const [jobDigest, setJobDigest] = useState(true);
  const [confirmDelete, setConfirmDelete] = useState(false);

  // Changing or deleting Face ID needs a fresh face check first, otherwise
  // anyone on a logged-in device could swap in their own face.
  const now = useNow(15000);
  const [faceModal, setFaceModal] = useState(null); // { mode: 'enroll' | 'verify', then: 'rescan' | 'delete' | null }
  const [confirmFaceDelete, setConfirmFaceDelete] = useState(false);
  const faceFresh = Boolean(faceRecord) && faceVerifiedAt != null && now - faceVerifiedAt < VERIFY_TTL_MS;
  const enrolledOn = faceRecord?.enrolledAt
    ? new Date(faceRecord.enrolledAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })
    : '';

  const requestFaceChange = (action) => {
    if (action === 'delete') {
      if (!faceFresh) {
        setFaceModal({ mode: 'verify', then: 'delete' });
        return;
      }
      setConfirmFaceDelete(true);
      return;
    }
    // re-scan
    if (!faceFresh) setFaceModal({ mode: 'verify', then: 'rescan' });
    else setFaceModal({ mode: 'enroll', then: null });
  };

  return (
    <div className="max-w-2xl mx-auto space-y-6 animate-fadeIn">
      <div className="bg-white rounded-xl border border-[#E4E2E0] p-6 space-y-5">
        <h1 className="text-xl font-bold text-[#003A9B]">Account Settings</h1>

        <div className="space-y-4 text-xs">
          <div className="py-2 border-b border-[#E4E2E0] space-y-3">
            <div className="flex items-start justify-between gap-3">
              <div>
                <div className="font-bold text-[#2D2D2D] flex items-center gap-1.5">
                  <ScanFace className="w-4 h-4 text-[#2557A7]" /> Face ID
                </div>
                <div className="text-[#6F6F6F] mt-0.5">
                  {faceRecord
                    ? `Registered on ${enrolledOn}. Only this face can start interviews on your profile.`
                    : 'Not set up. Register your face so only you can take interviews on your profile.'}
                </div>
                <div className="text-[#6F6F6F] mt-0.5">
                  We store a numeric face template in this browser, not your photo. Video is never recorded.
                </div>
              </div>
              <span
                className={`shrink-0 px-3 py-1 rounded-full font-bold font-heading ${
                  faceRecord ? 'bg-[#1B7F4B]/10 text-[#1B7F4B]' : 'bg-[#D97706]/10 text-[#B45309]'
                }`}
              >
                {faceRecord ? 'Active' : 'Off'}
              </span>
            </div>

            {confirmFaceDelete ? (
              <div className="p-3 rounded-xl bg-[#C62828]/10 border border-[#C62828]/30 space-y-2">
                <p className="text-[#2D2D2D]">
                  Delete your Face ID? You will need to register again before your next interview.
                </p>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      onFaceRemoved();
                      setConfirmFaceDelete(false);
                    }}
                    className="px-4 py-1.5 rounded-full bg-[#C62828] text-white font-semibold font-heading"
                  >
                    Yes, delete face data
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmFaceDelete(false)}
                    className="px-4 py-1.5 rounded-full bg-white border border-[#E4E2E0] font-semibold"
                  >
                    Cancel
                  </button>
                </div>
              </div>
            ) : (
              <div className="flex flex-wrap gap-2">
                {faceRecord ? (
                  <>
                    <button
                      type="button"
                      onClick={() => requestFaceChange('rescan')}
                      className="px-4 py-1.5 rounded-full border border-[#2557A7] text-[#2557A7] hover:bg-[#E8F0FC] font-semibold font-heading"
                    >
                      Re-scan my face
                    </button>
                    <button
                      type="button"
                      onClick={() => requestFaceChange('delete')}
                      className="px-4 py-1.5 rounded-full border border-[#C62828] text-[#C62828] hover:bg-[#C62828]/10 font-semibold font-heading"
                    >
                      Delete face data
                    </button>
                  </>
                ) : (
                  <button
                    type="button"
                    onClick={() => setFaceModal({ mode: 'enroll', then: null })}
                    className="px-4 py-1.5 rounded-full bg-[#2557A7] hover:bg-[#1D4486] text-white font-semibold font-heading"
                  >
                    Set up Face ID
                  </button>
                )}
              </div>
            )}
            {faceRecord && !faceFresh && (
              <p className="text-[11px] text-[#6F6F6F]">
                Changing or deleting Face ID asks for a quick face check first.
              </p>
            )}
          </div>

          <div className="flex items-center justify-between py-2 border-b border-[#E4E2E0]">
            <div>
              <div className="font-bold text-[#2D2D2D]">Interview Reminder Notifications</div>
              <div className="text-[#6F6F6F]">Get weekly practice nudges and report summaries.</div>
            </div>
            <input
              type="checkbox"
              checked={emailAlerts}
              onChange={(e) => {
                setEmailAlerts(e.target.checked);
                showToast('Notification preferences saved.', 'info');
              }}
              className="w-4 h-4 accent-[#2557A7]"
            />
          </div>

          <div className="flex items-center justify-between py-2 border-b border-[#E4E2E0]">
            <div>
              <div className="font-bold text-[#2D2D2D]">AI Placement Match Digest</div>
              <div className="text-[#6F6F6F]">Notify when new roles match 90%+ with your profile.</div>
            </div>
            <input
              type="checkbox"
              checked={jobDigest}
              onChange={(e) => {
                setJobDigest(e.target.checked);
                showToast('Job digest preference saved.', 'info');
              }}
              className="w-4 h-4 accent-[#2557A7]"
            />
          </div>

          <div className="flex items-center justify-between py-2">
            <div>
              <div className="font-bold text-[#2D2D2D]">Interface Theme</div>
              <div className="text-[#6F6F6F]">Clean High-Trust Daylight Palette</div>
            </div>
            <span className="px-3 py-1 rounded-full bg-[#E8F0FC] text-[#2557A7] font-bold font-heading">
              Light Mode
            </span>
          </div>
        </div>

        <div className="pt-4 border-t border-[#E4E2E0]">
          <h3 className="text-xs font-bold text-[#C62828] uppercase font-heading mb-2">Danger Zone</h3>
          {confirmDelete ? (
            <div className="p-4 rounded-xl bg-[#C62828]/10 border border-[#C62828]/30 space-y-3">
              <p className="text-xs text-[#2D2D2D]">
                Are you sure you want to reset demo session data for <strong>{currentUser?.email}</strong>?
              </p>
              <div className="flex gap-2">
                <button
                  onClick={() => {
                    localStorage.clear();
                    onLogout();
                  }}
                  className="px-4 py-1.5 rounded-full bg-[#C62828] text-white text-xs font-semibold font-heading"
                >
                  Yes, Reset & Log Out
                </button>
                <button
                  onClick={() => setConfirmDelete(false)}
                  className="px-4 py-1.5 rounded-full bg-white border border-[#E4E2E0] text-xs font-semibold"
                >
                  Cancel
                </button>
              </div>
            </div>
          ) : (
            <button
              onClick={() => setConfirmDelete(true)}
              className="px-4 py-2 rounded-full border border-[#C62828] text-[#C62828] hover:bg-[#C62828]/10 text-xs font-semibold font-heading"
            >
              Delete / Reset Demo Account
            </button>
          )}
        </div>
      </div>

      <Modal
        open={faceModal !== null}
        onClose={() => setFaceModal(null)}
        title={faceModal?.mode === 'enroll' ? 'Set up Face ID' : 'Verify it’s you'}
      >
        {faceModal && (
          <FaceCapture
            key={`${faceModal.mode}-${faceModal.then}`}
            mode={faceModal.mode}
            enrolled={faceRecord?.descriptors || []}
            onSuccess={(result) => {
              if (faceModal.mode === 'enroll') {
                onFaceEnrolled(result);
                setFaceModal(null);
                return;
              }
              onFaceVerified(result);
              const next = faceModal.then;
              if (next === 'rescan') setFaceModal({ mode: 'enroll', then: null });
              else {
                setFaceModal(null);
                if (next === 'delete') setConfirmFaceDelete(true);
              }
            }}
            onCancel={() => setFaceModal(null)}
          />
        )}
      </Modal>
    </div>
  );
}
