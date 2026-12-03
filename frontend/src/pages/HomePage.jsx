import React, { useContext, useEffect, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { Link, useLocation, useNavigate } from "react-router-dom";
import {
  ArrowRight, ArrowUpRight, BookOpen, CalendarDays, Check, CheckCircle2,
  ChevronDown, Clock3, Compass, FileText, Heart, Lightbulb, ListTodo,
  MessageCircle, Moon, Play, Sparkles, Target, TrendingUp, Zap,
} from "lucide-react";
import Navbar from "../components/Navbar.jsx";
import { AppContent } from "../context/AppContext.jsx";

const features = [
  { icon: Sparkles, title: "AI study companion", description: "Talk through your goals, questions, and study challenges with an AI-powered assistant.", color: "lavender", wide: true },
  { icon: CalendarDays, title: "Plan your days", description: "Organize your schedule and keep important study sessions in view.", color: "mint" },
  { icon: ListTodo, title: "Tasks that make sense", description: "Break big goals into smaller, achievable next steps.", color: "peach" },
  { icon: FileText, title: "Notes in one place", description: "Capture ideas and keep your learning material organized.", color: "blue" },
  { icon: Target, title: "Stay focused", description: "Keep your priorities visible and make progress one session at a time.", color: "pink" },
];

const faqs = [
  { question: "What is PrepMate?", answer: "PrepMate brings study planning, task management, notes, and an AI-powered assistant into one student-friendly workspace." },
  { question: "How does the AI assistant help?", answer: "You can discuss your learning goals, ask questions, and get help organizing your study approach. Review AI-generated suggestions before relying on them." },
  { question: "Can I switch between light and dark mode?", answer: "Yes. Use the theme button in the navigation bar. PrepMate remembers your choice on this device." },
  { question: "Can I use PrepMate on my phone?", answer: "The landing page is designed for phones, tablets, and desktops. We're continuing to improve the rest of the workspace as well." },
  { question: "Do I need an account?", answer: "You can explore this landing page without an account. Sign in to access your personal workspace." },
];

function Reveal({ children, className = "", delay = 0 }) {
  const reduceMotion = useReducedMotion();
  return <motion.div className={className} initial={reduceMotion ? false : { opacity: 0, y: 22 }}
    whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, amount: 0.12 }}
    transition={{ duration: 0.55, ease: "easeOut", delay: reduceMotion ? 0 : delay }}>{children}</motion.div>;
}

function SectionHeading({ eyebrow, title, description }) {
  return <div className="pm-section-heading">
    <span className="pm-eyebrow">{eyebrow}</span>
    <h2>{title}</h2>
    {description && <p>{description}</p>}
  </div>;
}

function WorkspacePreview() {
  const [activeTab, setActiveTab] = useState("Overview");
  const tabs = ["Overview", "My tasks", "Study plan"];
  return (
    <div className="pm-preview" aria-label="Illustrative preview of a PrepMate study workspace">
      <div className="pm-preview__topbar"><span className="pm-preview__dots"><i /><i /><i /></span><span>PrepMate workspace</span><span className="pm-preview__demo">Illustrative preview</span></div>
      <div className="pm-preview__body">
        <aside className="pm-preview__sidebar">
          <div className="pm-preview__sidebar-brand"><BookOpen size={17} /> Study space</div>
          {tabs.map((tab, i) => {
            const Icon = [Compass, ListTodo, CalendarDays][i];
            return <button key={tab} type="button" onClick={() => setActiveTab(tab)} className={activeTab === tab ? "active" : ""}>
              <Icon size={16} /> <span>{tab}</span>
            </button>;
          })}
          <div className="pm-preview__sidebar-bottom"><Sparkles size={16} /> Your learning companion</div>
        </aside>
        <div className="pm-preview__content">
          <div className="pm-preview__welcome"><div><span className="pm-preview__kicker">YOUR SPACE TO GROW</span><h3>{activeTab === "Overview" ? "Let's make today count ✨" : activeTab === "My tasks" ? "One task at a time ✨" : "Your week, your pace ✨"}</h3><p>Small steps lead to big progress.</p></div><span className="pm-preview__avatar">S</span></div>
          <div className="pm-preview__stats">
            <div><span><CheckCircle2 size={17} /> Tasks</span><strong>3 of 5</strong><small>Example day</small></div>
            <div><span><Clock3 size={17} /> Focus time</span><strong>2h 30m</strong><small>Example session</small></div>
            <div><span><Target size={17} /> Goal</span><strong>Keep going</strong><small>You're doing great</small></div>
          </div>
          <div className="pm-preview__lower">
            <div className="pm-preview__panel"><div className="pm-preview__panel-title"><strong>Today's priorities</strong><ListTodo size={17} /></div>
              {[{ name: "Review data structures", time: "9:00 AM", done: true }, { name: "Practice algorithms", time: "11:30 AM", done: true }, { name: "Revise class notes", time: "4:00 PM", done: false }].map(t => <div className="pm-preview__task" key={t.name}><span className={t.done ? "pm-preview__check done" : "pm-preview__check"}>{t.done && <Check size={12} />}</span><span>{t.name}<small>{t.time}</small></span></div>)}
            </div>
            <div className="pm-preview__panel pm-preview__ai"><div className="pm-preview__panel-title"><strong><Sparkles size={16} /> A little encouragement</strong></div><p>You've got this! Pick one thing, give it your attention, and build from there.</p><span>Make room for progress <ArrowUpRight size={14} /></span></div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function HomePage() {
  const { isLoggedin } = useContext(AppContent);
  const navigate = useNavigate();
  const location = useLocation();
  const [activeFaq, setActiveFaq] = useState(null);
  const reduceMotion = useReducedMotion();
  const start = () => navigate(isLoggedin ? "/chatbot" : "/login");

  useEffect(() => {
    if (!location.hash) return;
    const id = decodeURIComponent(location.hash.slice(1));
    const timer = window.setTimeout(() => document.getElementById(id)?.scrollIntoView({ behavior: "smooth" }), 80);
    return () => window.clearTimeout(timer);
  }, [location.hash, location.pathname]);

  return <div className="pm-landing">
    <Navbar />
    <main>
      <section id="home-section" className="pm-hero">
        <div className="pm-hero__glow pm-hero__glow--one" aria-hidden="true" /><div className="pm-hero__glow pm-hero__glow--two" aria-hidden="true" />
        <div className="pm-container pm-hero__inner">
          <motion.div className="pm-hero__copy" initial={reduceMotion ? false : { opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.65 }}>
            <span className="pm-hero__pill"><Sparkles size={15} /> YOUR AI-POWERED STUDY SPACE <span>✦</span></span>
            <h1>Your study goals,<br /><span>finally in sync.</span></h1>
            <p>Less time figuring out what to study. More time making it happen. Bring your plans, tasks, notes, and AI study companion together in one happy place.</p>
            <div className="pm-hero__actions"><button className="pm-button pm-button--primary" type="button" onClick={start}>{isLoggedin ? "Continue studying" : "Start your journey"}<ArrowRight size={18} /></button><a className="pm-button pm-button--secondary" href="#features-section">Explore features <ArrowUpRight size={18} /></a></div>
            <div className="pm-hero__note"><span className="pm-hero__note-icon"><Heart size={15} fill="currentColor" /></span> Made for curious minds and ambitious students</div>
          </motion.div>
          <motion.div className="pm-hero__visual" initial={reduceMotion ? false : { opacity: 0, y: 35, scale: 0.97 }} animate={{ opacity: 1, y: 0, scale: 1 }} transition={{ duration: 0.8, delay: 0.12 }}>
            <div className="pm-float pm-float--spark"><Sparkles size={19} /> AI-powered</div>
            <WorkspacePreview />
            <div className="pm-float pm-float--focus"><Zap size={18} /> You've got this!</div>
          </motion.div>
        </div>
      </section>

      <section id="features-section" className="pm-section pm-features"><div className="pm-container">
        <Reveal><SectionHeading eyebrow="EVERYTHING IN ONE PLACE" title={<>A little more organized.<br /><span className="pm-gradient-text">A lot more unstoppable.</span></>} description="Your study essentials, thoughtfully brought together so you can focus on what matters." /></Reveal>
        <div className="pm-feature-grid">{features.map((f, i) => { const Icon = f.icon; return <Reveal key={f.title} className={`pm-feature-card pm-feature-card--${f.color} ${f.wide ? "pm-feature-card--wide" : ""}`} delay={i * 0.04}><div className="pm-feature-card__icon"><Icon size={24} /></div><h3>{f.title}</h3><p>{f.description}</p><span className="pm-feature-card__decoration" aria-hidden="true"><Icon size={96} strokeWidth={1} /></span></Reveal>; })}</div>
      </div></section>

      <section id="how-it-works" className="pm-section pm-how"><div className="pm-container">
        <Reveal><SectionHeading eyebrow="SIMPLE BY DESIGN" title="A better study day in three steps." description="No complicated setup. Just a clearer path from where you are to where you want to be." /></Reveal>
        <div className="pm-steps">{[
          { icon: Target, title: "Set your direction", text: "Start with what you want to learn and what matters most right now." },
          { icon: Sparkles, title: "Make a plan", text: "Use PrepMate's tools and AI assistant to shape your next steps." },
          { icon: TrendingUp, title: "Keep moving forward", text: "Work through tasks, revisit your notes, and build a steady routine." },
        ].map((step, i) => { const Icon = step.icon; return <Reveal className="pm-step" key={step.title} delay={i * 0.08}><div className="pm-step__number">0{i + 1}</div><div className="pm-step__icon"><Icon size={25} /></div><h3>{step.title}</h3><p>{step.text}</p></Reveal>; })}</div>
      </div></section>

      <section className="pm-section pm-ai-section"><div className="pm-container"><Reveal><div className="pm-ai-spotlight"><div className="pm-ai-spotlight__copy"><span className="pm-eyebrow">A LITTLE HELP GOES A LONG WAY</span><h2>Meet your new<br /><span>study sidekick.</span></h2><p>Stuck on where to begin? Need to organize a busy week? Talk it through with your AI study companion and turn overwhelm into a starting point.</p><button className="pm-button pm-button--primary" type="button" onClick={start}>Meet your assistant <ArrowRight size={18} /></button></div><div className="pm-chat-demo"><div className="pm-chat-demo__header"><span><Sparkles size={17} /> PrepMate AI</span><span className="pm-chat-demo__online">Example conversation</span></div><div className="pm-chat-demo__bubble pm-chat-demo__bubble--user">I have a lot to study this week. Where do I start?</div><div className="pm-chat-demo__bubble pm-chat-demo__bubble--ai"><span><Sparkles size={15} /> PrepMate</span><p>Let's make it manageable! 💜</p><p>Start by listing your subjects and deadlines. Then we'll break your work into smaller sessions, starting with the most urgent topic.</p></div><div className="pm-chat-demo__input">Ask me anything... <ArrowRight size={17} /></div></div></div></Reveal></div></section>

      <section id="faq-section" className="pm-section pm-faq"><div className="pm-container pm-faq__layout"><Reveal><div><span className="pm-eyebrow">GOOD TO KNOW</span><h2>Questions?<br /><span className="pm-gradient-text">We've got answers.</span></h2><p>Everything you need to know before getting started.</p><div className="pm-faq__illustration"><MessageCircle size={48} /><span>Curiosity looks good on you.</span></div></div></Reveal><div className="pm-faq__items">{faqs.map((faq, i) => <div className="pm-faq__item" key={faq.question}><button type="button" onClick={() => setActiveFaq(activeFaq === i ? null : i)} aria-expanded={activeFaq === i} aria-controls={`pm-faq-answer-${i}`}><span>{faq.question}</span><ChevronDown size={20} className={activeFaq === i ? "pm-faq__chevron open" : "pm-faq__chevron"} /></button><AnimatePresence initial={false}>{activeFaq === i && <motion.div id={`pm-faq-answer-${i}`} initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: reduceMotion ? 0 : 0.22 }} className="pm-faq__answer"><p>{faq.answer}</p></motion.div>}</AnimatePresence></div>)}</div></div></section>

      <section className="pm-final-cta"><div className="pm-container"><Reveal><div className="pm-final-cta__inner"><span className="pm-final-cta__spark"><Lightbulb size={27} /></span><h2>Your next chapter starts here.</h2><p>Good plans. Small steps. Big possibilities. Let's make studying feel a little lighter.</p><button className="pm-button pm-button--light" type="button" onClick={start}>{isLoggedin ? "Back to my studies" : "Get started with PrepMate"} <ArrowRight size={18} /></button><span className="pm-final-cta__shape pm-final-cta__shape--one" /><span className="pm-final-cta__shape pm-final-cta__shape--two" /></div></Reveal></div></section>
    </main>
    <footer className="pm-footer"><div className="pm-container"><div className="pm-footer__top"><div className="pm-footer__brand"><Link to="/" className="pm-brand"><span className="pm-brand__mark"><BookOpen size={21} /></span><span>PrepMate<span className="pm-brand__dot">.</span></span></Link><p>A calmer, smarter place to plan your learning journey.</p></div><div className="pm-footer__links"><div><strong>Explore</strong><a href="#features-section">Features</a><a href="#how-it-works">How it works</a><a href="#faq-section">FAQ</a></div><div><strong>Your workspace</strong><Link to={isLoggedin ? "/dashboard" : "/login"}>{isLoggedin ? "Dashboard" : "Log in"}</Link><Link to={isLoggedin ? "/chatbot" : "/login"}>AI assistant</Link></div></div></div><div className="pm-footer__bottom"><span>© {new Date().getFullYear()} PrepMate. Made for the love of learning.</span><span>Plan with purpose. Grow at your pace. <Heart size={14} /></span></div></div></footer>
  </div>;
}
