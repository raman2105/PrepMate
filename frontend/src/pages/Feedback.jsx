import React, { useEffect, useMemo, useRef, useState, useContext } from "react";
import axios from "axios";
import { toast } from "react-hot-toast";
import {
  MessageSquareHeart, Sparkles, Send, Loader2, Bug, Lightbulb,
  Palette, BookOpen, MessageCircle, Star, Paperclip, X, Check,
  ArrowRight, ShieldCheck, Heart, Mail, FileText, UploadCloud
} from "lucide-react";
import GeneralPage from "./GeneralPage";
import { AppContent } from "../context/AppContext.jsx";

const CATEGORIES = [
  { value: "bug", label: "Report a bug", hint: "Something isn't working", Icon: Bug },
  { value: "feature", label: "Suggest a feature", hint: "An idea to make PrepMate better", Icon: Lightbulb },
  { value: "ux", label: "Design & experience", hint: "Make things easier to use", Icon: Palette },
  { value: "content", label: "Content & accuracy", hint: "Something needs correcting", Icon: BookOpen },
  { value: "other", label: "Something else", hint: "Anything on your mind", Icon: MessageCircle },
];
const SUGGESTED_TAGS = ["Chatbot", "Dashboard", "Calendar", "Notes", "Explore Sheets", "Performance", "Design", "Other"];
const MAX_FILES = 4;
const MAX_CHARS = 1000;
const MIN_CHARS = 20;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default function Feedback() {
  const { backendUrl } = useContext(AppContent);
  const [subject, setSubject] = useState("");
  const [category, setCategory] = useState("bug");
  const [rating, setRating] = useState(0);
  const [hoverRating, setHoverRating] = useState(0);
  const [details, setDetails] = useState("");
  const [tags, setTags] = useState([]);
  const [email, setEmail] = useState("");
  const [files, setFiles] = useState([]);
  const [submitting, setSubmitting] = useState(false);
  const [touched, setTouched] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const fileInputRef = useRef(null);
  const dirty = !!(subject || details || files.length || rating || tags.length || email);
  const isEmailValid = !email.trim() || EMAIL_RE.test(email.trim());
  const isValid = subject.trim().length >= 4 && details.trim().length >= MIN_CHARS && isEmailValid;
  const ratingLabels = ["", "Needs improvement", "Could be better", "It's okay", "Really good", "Absolutely love it"];

  useEffect(() => {
    const handler = e => {
      if (!submitting && dirty && !submitted) { e.preventDefault(); e.returnValue = ""; }
    };
    window.addEventListener("beforeunload", handler);
    return () => window.removeEventListener("beforeunload", handler);
  }, [dirty, submitting, submitted]);

  const resetForm = () => {
    setSubject(""); setCategory("bug"); setRating(0); setHoverRating(0);
    setDetails(""); setTags([]); setEmail(""); setFiles([]);
    setTouched(false); setSubmitted(false);
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const onSelectFiles = e => {
    const picked = Array.from(e.target.files || []);
    const accepted = picked.filter(file => file.type.startsWith("image/") || file.type === "application/pdf");
    if (accepted.length !== picked.length) toast.error("Only images and PDFs are supported.");
    const merged = [...files, ...accepted].filter((file, i, arr) =>
      arr.findIndex(other => other.name === file.name && other.size === file.size) === i
    );
    if (merged.length > MAX_FILES) toast.error("You can attach up to 4 files.");
    setFiles(merged.slice(0, MAX_FILES));
    e.target.value = "";
  };

  const submit = async e => {
    e.preventDefault();
    setTouched(true);
    if (!isValid || submitting) { if (!isValid) toast.error("Please complete the required fields."); return; }
    setSubmitting(true);
    try {
      const form = new FormData();
      form.append("subject", subject.trim());
      form.append("category", category);
      form.append("rating", String(rating));
      form.append("details", details.trim());
      form.append("tags", JSON.stringify(tags));
      if (email.trim()) form.append("email", email.trim());
      files.forEach(file => form.append("files", file));
      await axios.post(`${backendUrl}/api/feedback`, form, { withCredentials: true });
      setSubmitted(true);
      toast.success("Feedback sent successfully!");
      // Do not reset until the user chooses to send another message.
    } catch (err) {
      console.error("[Feedback submit error]", err);
      toast.error(err?.response?.data?.message || err?.response?.data?.error || err?.message || "Could not submit feedback.");
    } finally {
      setSubmitting(false);
    }
  };

  const currentCategory = CATEGORIES.find(c => c.value === category);
  return (
    <GeneralPage title="Feedback">
      <div data-pm-feedback className="pmf-root">
        <div className="pmf-hero">
          <div className="pmf-hero-content">
            <div className="pmf-eyebrow"><Sparkles size={14}/> HELP SHAPE PREPMATE</div>
            <h2>Good ideas make <span>great products.</span></h2>
            <p>Your voice matters here. Tell us what's working, what isn't, or what you'd love to see next.</p>
            <div className="pmf-hero-pills">
              <span><Heart size={13}/> Built with students</span>
              <span><MessageSquareHeart size={13}/> Powered by feedback</span>
            </div>
          </div>
          <div className="pmf-hero-illustration" aria-hidden="true">
            <div className="pmf-orbit pmf-orbit-1"/><div className="pmf-orbit pmf-orbit-2"/>
            <div className="pmf-illustration-card"><MessageSquareHeart size={55} strokeWidth={1.4}/><span className="pmf-illustration-star">✦</span></div>
          </div>
        </div>

        {submitted ? (
          <div className="pmf-success">
            <span className="pmf-success-icon"><Check size={33}/></span>
            <div className="pmf-eyebrow">MESSAGE DELIVERED</div>
            <h3>Thank you for making<br/>PrepMate better.</h3>
            <p>We've received your feedback. Every suggestion helps us build a more thoughtful experience for students.</p>
            <button type="button" className="pmf-primary" onClick={resetForm}><MessageCircle size={17}/> Send more feedback <ArrowRight size={16}/></button>
          </div>
        ) : (
          <div className="pmf-layout">
            <form onSubmit={submit} className="pmf-form" noValidate>
              <div className="pmf-form-header">
                <span className="pmf-section-icon"><MessageSquareHeart size={21}/></span>
                <div><h3>Share your feedback</h3><p>We're all ears. Tell us what you think.</p></div>
              </div>

              <div className="pmf-section">
                <div className="pmf-step-heading"><span className="pmf-step">01</span><div><h4>What would you like to share?</h4><p>Choose the option that fits best.</p></div></div>
                <div className="pmf-category-grid">
                  {CATEGORIES.map(({ value, label, hint, Icon }) => (
                    <button type="button" key={value} onClick={() => setCategory(value)}
                      aria-pressed={category === value} className={`pmf-category ${category === value ? "selected" : ""}`}>
                      <span className="pmf-category-icon"><Icon size={19}/></span>
                      <span className="min-w-0 flex-1"><strong>{label}</strong><small>{hint}</small></span>
                      <span className="pmf-radio">{category === value && <Check size={12}/>}</span>
                    </button>
                  ))}
                </div>
              </div>

              <div className="pmf-section">
                <div className="pmf-step-heading"><span className="pmf-step">02</span><div><h4>Tell us a little more</h4><p>Details help us understand and improve.</p></div></div>
                <div className="pmf-field">
                  <label htmlFor="pmf-subject">Subject <span>*</span></label>
                  <input id="pmf-subject" value={subject} maxLength={140} onBlur={() => setTouched(true)}
                    onChange={e => setSubject(e.target.value)} placeholder="Give your feedback a short title"
                    aria-invalid={touched && subject.trim().length < 4}/>
                  {touched && subject.trim().length < 4 && <small className="pmf-error">Please enter at least 4 characters.</small>}
                </div>
                <div className="pmf-field">
                  <label htmlFor="pmf-details">Your message <span>*</span></label>
                  <textarea id="pmf-details" rows={6} maxLength={MAX_CHARS} value={details}
                    onBlur={() => setTouched(true)} onChange={e => setDetails(e.target.value)}
                    placeholder="What happened? What could be better? Share as much detail as you'd like..."
                    aria-invalid={touched && details.trim().length < MIN_CHARS}/>
                  <div className="pmf-field-bottom">
                    <span>{touched && details.trim().length < MIN_CHARS ? <span className="pmf-error">Please enter at least {MIN_CHARS} characters.</span> : "The more specific, the more helpful."}</span>
                    <span>{details.length}/{MAX_CHARS}</span>
                  </div>
                </div>
                <div className="pmf-field">
                  <label>Related areas <em>Optional</em></label>
                  <div className="pmf-tags">
                    {SUGGESTED_TAGS.map(tag => <button key={tag} type="button" onClick={() => setTags(prev => prev.includes(tag) ? prev.filter(t => t !== tag) : [...prev, tag])}
                      className={`pmf-tag ${tags.includes(tag) ? "active" : ""}`} aria-pressed={tags.includes(tag)}>
                      {tags.includes(tag) && <Check size={12}/>} {tag}
                    </button>)}
                  </div>
                </div>
              </div>

              <div className="pmf-section">
                <div className="pmf-step-heading"><span className="pmf-step">03</span><div><h4>How has your experience been?</h4><p>A quick rating helps us see the bigger picture.</p></div></div>
                <div className="pmf-rating-box">
                  <div><strong>Rate your experience</strong><p>Optional, but always appreciated.</p></div>
                  <div className="pmf-rating-side">
                    <div className="pmf-stars" onMouseLeave={() => setHoverRating(0)}>
                      {[1,2,3,4,5].map(value => <button key={value} type="button" aria-label={`${value} star${value === 1 ? "" : "s"}`}
                        onMouseEnter={() => setHoverRating(value)} onFocus={() => setHoverRating(value)}
                        onBlur={() => setHoverRating(0)} onClick={() => setRating(value)}
                        className={value <= (hoverRating || rating) ? "active" : ""}>
                        <Star size={27} fill={value <= (hoverRating || rating) ? "currentColor" : "none"}/>
                      </button>)}
                    </div>
                    <small>{ratingLabels[hoverRating || rating] || "Choose a rating"}</small>
                  </div>
                </div>
              </div>

              <div className="pmf-section pmf-section-last">
                <div className="pmf-step-heading"><span className="pmf-step">04</span><div><h4>Anything else to add?</h4><p>Attachments and contact details are optional.</p></div></div>
                <div className="pmf-field">
                  <label htmlFor="pmf-email">Contact email <em>Optional</em></label>
                  <div className="pmf-input-icon"><Mail size={17}/><input id="pmf-email" type="email" value={email}
                    onChange={e => setEmail(e.target.value)} onBlur={() => setTouched(true)}
                    placeholder="you@example.com" aria-invalid={touched && !isEmailValid}/></div>
                  {touched && !isEmailValid && <small className="pmf-error">Please enter a valid email address.</small>}
                  <small className="pmf-hint">Add an email if you'd like us to be able to follow up.</small>
                </div>
                <div className="pmf-field">
                  <label>Supporting files <em>Optional</em></label>
                  <div className="pmf-upload">
                    <input ref={fileInputRef} type="file" accept="image/*,.pdf" multiple onChange={onSelectFiles} id="pmf-files" className="sr-only"/>
                    <label htmlFor="pmf-files" className="pmf-upload-label"><span className="pmf-upload-icon"><UploadCloud size={23}/></span><strong>Click to upload screenshots or files</strong><small>Images or PDF · Up to 4 files</small></label>
                  </div>
                  {files.length > 0 && <div className="pmf-file-list">{files.map((file, i) => <div key={`${file.name}-${i}`} className="pmf-file">
                    <FileText size={15}/><span className="truncate flex-1">{file.name}</span><button type="button" onClick={() => setFiles(prev => prev.filter((_, index) => index !== i))} aria-label={`Remove ${file.name}`}><X size={15}/></button>
                  </div>)}</div>}
                </div>
              </div>

              <div className="pmf-form-footer">
                <button type="button" className="pmf-secondary" onClick={resetForm} disabled={submitting}>Clear form</button>
                <button type="submit" className="pmf-primary" disabled={!isValid || submitting}>
                  {submitting ? <Loader2 size={17} className="animate-spin"/> : <Send size={17}/>}
                  {submitting ? "Sending..." : "Send feedback"} <ArrowRight size={16}/>
                </button>
              </div>
            </form>

            <aside className="pmf-aside">
              <div className="pmf-aside-card pmf-aside-feature">
                <span className="pmf-aside-icon"><Lightbulb size={22}/></span>
                <h3>Every idea counts.</h3>
                <p>Whether it's a tiny bug or a game-changing idea, we want to hear it.</p>
                <div className="pmf-quote">“The best products are built by listening to the people who use them.”</div>
              </div>
              <div className="pmf-aside-card">
                <h4>What makes great feedback?</h4>
                <div className="pmf-tip"><span>01</span><p><strong>Be specific</strong><small>Tell us exactly what happened or what you'd change.</small></p></div>
                <div className="pmf-tip"><span>02</span><p><strong>Share context</strong><small>Which page or feature were you using?</small></p></div>
                <div className="pmf-tip"><span>03</span><p><strong>Add a screenshot</strong><small>A visual can make an issue much easier to understand.</small></p></div>
              </div>
              <div className="pmf-privacy"><ShieldCheck size={19}/><p><strong>Your feedback matters.</strong><br/>Your message is sent through PrepMate's existing feedback endpoint.</p></div>
            </aside>
          </div>
        )}

        <style>{`
          [data-pm-feedback]{--pf-card:#fff;--pf-soft:#F8F7FF;--pf-border:#E9E7F1;--pf-text:#28243F;--pf-muted:#817E94;color:var(--pf-text)}
          :root[data-theme="dark"] [data-pm-feedback]{--pf-card:#202235;--pf-soft:#282A40;--pf-border:#393A52;--pf-text:#F3F1FF;--pf-muted:#B5B2CB}
          [data-pm-feedback] .pmf-hero{position:relative;overflow:hidden;border:1px solid #E7E0FF;border-radius:16px;background:linear-gradient(110deg,#F1EDFF,#FAF8FF 62%,#EAF8F0);padding:19px 24px;color:#28243F}
          [data-pm-feedback] .pmf-hero-content{position:relative;z-index:1;max-width:100%}
          [data-pm-feedback] .pmf-eyebrow{display:flex;align-items:center;gap:7px;color:#7467E8;font-size:10px;font-weight:900;letter-spacing:.14em}
          [data-pm-feedback] .pmf-hero h2{margin:7px 0 5px;font-size:clamp(20px,2.2vw,27px);font-weight:900;line-height:1.16;letter-spacing:-.04em}
          [data-pm-feedback] .pmf-hero h2 span{color:#7467E8}
          [data-pm-feedback] .pmf-hero p{max-width:720px;color:#77728F;font-size:12px;line-height:1.55}
          [data-pm-feedback] .pmf-hero-pills{display:none;flex-wrap:wrap;gap:9px;margin-top:19px}
          [data-pm-feedback] .pmf-hero-pills span{display:flex;align-items:center;gap:7px;border:1px solid #E7E1FF;border-radius:99px;background:rgba(255,255,255,.75);padding:8px 11px;color:#6A608E;font-size:11px;font-weight:800}
          [data-pm-feedback] .pmf-hero-illustration{position:absolute;right:7%;top:50%;transform:translateY(-50%);width:210px;height:210px;display:none;place-items:center}
          [data-pm-feedback] .pmf-orbit{position:absolute;border:1px solid #D6CBFF;border-radius:50%}.pmf-orbit-1{inset:0}.pmf-orbit-2{inset:23px}
          [data-pm-feedback] .pmf-illustration-card{position:relative;display:grid;place-items:center;width:118px;height:118px;transform:rotate(-9deg);border-radius:32px;background:linear-gradient(135deg,#E0D8FF,#fff);color:#7467E8;box-shadow:0 18px 34px #7467E833}
          [data-pm-feedback] .pmf-illustration-star{position:absolute;right:-14px;top:-22px;font-size:36px}
          [data-pm-feedback] .pmf-layout{display:grid;grid-template-columns:minmax(0,1fr) 270px;align-items:start;gap:20px;margin-top:24px}
          [data-pm-feedback] .pmf-form,[data-pm-feedback] .pmf-aside-card{border:1px solid var(--pf-border);border-radius:20px;background:var(--pf-card);box-shadow:0 6px 26px #322D6410}
          [data-pm-feedback] .pmf-form{min-width:0;overflow:hidden}
          [data-pm-feedback] .pmf-form-header{display:flex;align-items:center;gap:13px;padding:23px 26px;border-bottom:1px solid var(--pf-border)}
          [data-pm-feedback] .pmf-section-icon{display:grid;place-items:center;flex-shrink:0;width:46px;height:46px;border-radius:14px;background:#EEEAFE;color:#7467E8}
          [data-pm-feedback] .pmf-form-header h3{font-size:19px;font-weight:900;letter-spacing:-.03em}
          [data-pm-feedback] .pmf-form-header p,[data-pm-feedback] .pmf-step-heading p{margin-top:3px;color:var(--pf-muted);font-size:12px}
          [data-pm-feedback] .pmf-section{padding:26px;border-bottom:1px solid var(--pf-border)}
          [data-pm-feedback] .pmf-section-last{border-bottom:0}
          [data-pm-feedback] .pmf-step-heading{display:flex;align-items:center;gap:12px;margin-bottom:22px}
          [data-pm-feedback] .pmf-step{display:grid;place-items:center;flex-shrink:0;width:36px;height:36px;border-radius:11px;background:#EEEAFE;color:#7467E8;font-size:12px;font-weight:900}
          [data-pm-feedback] .pmf-step-heading h4{font-size:15px;font-weight:900}
          [data-pm-feedback] .pmf-category-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}
          [data-pm-feedback] .pmf-category{display:flex;align-items:center;gap:10px;min-width:0;text-align:left;padding:14px 11px;border:1px solid var(--pf-border);border-radius:12px;background:var(--pf-card);transition:border .15s,background .15s}
          [data-pm-feedback] .pmf-category:hover{border-color:#C8BFFF}
          [data-pm-feedback] .pmf-category.selected{border-color:#7467E8;background:#F5F2FF}
          :root[data-theme="dark"] [data-pm-feedback] .pmf-category.selected{background:#302D4E}
          [data-pm-feedback] .pmf-category-icon{display:grid;place-items:center;flex-shrink:0;width:36px;height:36px;border-radius:10px;background:var(--pf-soft);color:#7467E8}
          [data-pm-feedback] .pmf-category strong{display:block;font-size:12px;font-weight:900}
          [data-pm-feedback] .pmf-category small{display:block;margin-top:3px;color:var(--pf-muted);font-size:10px;line-height:1.4}
          [data-pm-feedback] .pmf-radio{display:grid;place-items:center;flex-shrink:0;width:18px;height:18px;border:1.5px solid #C9C4D7;border-radius:50%;margin-left:auto;color:#fff}
          [data-pm-feedback] .pmf-category.selected .pmf-radio{background:#7467E8;border-color:#7467E8}
          [data-pm-feedback] .pmf-field{margin-top:18px}
          [data-pm-feedback] .pmf-field>label{display:block;margin-bottom:8px;font-size:12px;font-weight:900}
          [data-pm-feedback] .pmf-field>label span{color:#E25A72}
          [data-pm-feedback] .pmf-field>label em{margin-left:5px;color:var(--pf-muted);font-size:11px;font-style:normal;font-weight:500}
          [data-pm-feedback] .pmf-field input:not([type=file]),[data-pm-feedback] .pmf-field textarea{display:block;width:100%;border:1px solid var(--pf-border);border-radius:11px;background:var(--pf-soft);padding:12px 14px;color:var(--pf-text);font-size:13px;outline:0;transition:border-color .15s,box-shadow .15s}
          [data-pm-feedback] .pmf-field textarea{min-height:140px;resize:vertical;line-height:1.7}
          [data-pm-feedback] .pmf-field input:focus,[data-pm-feedback] .pmf-field textarea:focus{border-color:#7467E8;box-shadow:0 0 0 3px #7467E81A}
          [data-pm-feedback] .pmf-field input::placeholder,[data-pm-feedback] .pmf-field textarea::placeholder{color:var(--pf-muted)}
          [data-pm-feedback] .pmf-field [aria-invalid=true]{border-color:#E25A72!important}
          [data-pm-feedback] .pmf-field-bottom{display:flex;justify-content:space-between;gap:10px;margin-top:7px;color:var(--pf-muted);font-size:10px}
          [data-pm-feedback] .pmf-error{display:block;margin-top:6px;color:#E25A72;font-size:11px}
          [data-pm-feedback] .pmf-hint{display:block;margin-top:7px;color:var(--pf-muted);font-size:11px}
          [data-pm-feedback] .pmf-tags{display:flex;flex-wrap:wrap;gap:8px}
          [data-pm-feedback] .pmf-tag{display:flex;align-items:center;gap:4px;padding:8px 11px;border:1px solid var(--pf-border);border-radius:8px;background:var(--pf-card);color:var(--pf-muted);font-size:11px;font-weight:800}
          [data-pm-feedback] .pmf-tag:hover{border-color:#C8BFFF;color:#7467E8}
          [data-pm-feedback] .pmf-tag.active{border-color:#7467E8;background:#EEEAFE;color:#6659CB}
          [data-pm-feedback] .pmf-rating-box{display:flex;align-items:center;justify-content:space-between;gap:15px;flex-wrap:wrap;padding:17px;border:1px solid var(--pf-border);border-radius:12px;background:var(--pf-soft)}
          [data-pm-feedback] .pmf-rating-box strong{font-size:12px;font-weight:900}
          [data-pm-feedback] .pmf-rating-box p{margin-top:5px;color:var(--pf-muted);font-size:11px}
          [data-pm-feedback] .pmf-rating-side{text-align:right}
          [data-pm-feedback] .pmf-stars{display:flex;gap:3px}
          [data-pm-feedback] .pmf-stars button{display:grid;place-items:center;padding:3px;color:#CAC6D8;transition:color .15s,transform .15s}
          [data-pm-feedback] .pmf-stars button:hover{transform:scale(1.1)}
          [data-pm-feedback] .pmf-stars button.active{color:#F2B64B}
          [data-pm-feedback] .pmf-rating-side small{color:var(--pf-muted);font-size:10px}
          [data-pm-feedback] .pmf-input-icon{position:relative}
          [data-pm-feedback] .pmf-input-icon svg{position:absolute;top:50%;left:14px;transform:translateY(-50%);color:var(--pf-muted)}
          [data-pm-feedback] .pmf-input-icon input{padding-left:41px!important}
          [data-pm-feedback] .pmf-upload{border:1px dashed #C9C1EB;border-radius:12px;background:var(--pf-soft)}
          [data-pm-feedback] .pmf-upload-label{display:flex;align-items:center;flex-direction:column;justify-content:center;gap:6px;min-height:128px;padding:17px;text-align:center;cursor:pointer}
          [data-pm-feedback] .pmf-upload-icon{display:grid;place-items:center;width:39px;height:39px;border-radius:11px;background:#EEEAFE;color:#7467E8}
          [data-pm-feedback] .pmf-upload-label strong{font-size:12px;font-weight:900}
          [data-pm-feedback] .pmf-upload-label small{font-size:11px;color:var(--pf-muted)}
          [data-pm-feedback] .pmf-file-list{display:grid;gap:6px;margin-top:10px}
          [data-pm-feedback] .pmf-file{display:flex;align-items:center;gap:8px;padding:9px 11px;border:1px solid var(--pf-border);border-radius:8px;color:var(--pf-muted);font-size:11px}
          [data-pm-feedback] .pmf-file button{color:#D44F65}
          [data-pm-feedback] .pmf-form-footer{display:flex;align-items:center;justify-content:flex-end;gap:10px;padding:20px 26px;background:var(--pf-soft);border-top:1px solid var(--pf-border)}
          [data-pm-feedback] .pmf-primary,[data-pm-feedback] .pmf-secondary{display:inline-flex;align-items:center;justify-content:center;gap:9px;padding:12px 17px;border-radius:11px;font-size:12px;font-weight:900}
          [data-pm-feedback] .pmf-primary{background:#7467E8;color:white;box-shadow:0 7px 17px #7467E82C}
          [data-pm-feedback] .pmf-primary:hover:not(:disabled){background:#6356D7}
          [data-pm-feedback] .pmf-primary:disabled{opacity:.5;cursor:not-allowed}
          [data-pm-feedback] .pmf-secondary{border:1px solid var(--pf-border);background:var(--pf-card);color:var(--pf-text)}
          [data-pm-feedback] .pmf-aside{display:grid;gap:15px}
          [data-pm-feedback] .pmf-aside-card{padding:22px}
          [data-pm-feedback] .pmf-aside-feature{background:linear-gradient(160deg,#F1EDFF,#FBFAFF);color:#28243F;border-color:#E4DDFF}
          [data-pm-feedback] .pmf-aside-icon{display:grid;place-items:center;width:46px;height:46px;border-radius:14px;background:#E2DCFF;color:#7467E8}
          [data-pm-feedback] .pmf-aside-feature h3{margin-top:20px;font-size:21px;font-weight:900;letter-spacing:-.03em}
          [data-pm-feedback] .pmf-aside-feature p{margin-top:10px;color:#77728F;font-size:12px;line-height:1.75}
          [data-pm-feedback] .pmf-quote{margin-top:22px;padding:15px;border-radius:12px;background:#FFFFFFB8;color:#70638E;font-size:12px;font-style:italic;line-height:1.8}
          [data-pm-feedback] .pmf-aside-card h4{font-size:14px;font-weight:900}
          [data-pm-feedback] .pmf-tip{display:flex;gap:12px;margin-top:21px}
          [data-pm-feedback] .pmf-tip>span{display:grid;place-items:center;flex-shrink:0;width:29px;height:29px;border-radius:9px;background:#EEEAFE;color:#7467E8;font-size:10px;font-weight:900}
          [data-pm-feedback] .pmf-tip strong{display:block;font-size:12px;font-weight:900}
          [data-pm-feedback] .pmf-tip small{display:block;margin-top:4px;color:var(--pf-muted);font-size:11px;line-height:1.6}
          [data-pm-feedback] .pmf-privacy{display:flex;align-items:flex-start;gap:10px;padding:14px;color:var(--pf-muted);font-size:11px;line-height:1.7}
          [data-pm-feedback] .pmf-privacy svg{flex-shrink:0;color:#2E9A76}
          [data-pm-feedback] .pmf-privacy strong{color:var(--pf-text)}
          [data-pm-feedback] .pmf-success{display:flex;align-items:center;flex-direction:column;justify-content:center;margin-top:24px;padding:80px 25px;border:1px solid var(--pf-border);border-radius:20px;background:var(--pf-card);text-align:center}
          [data-pm-feedback] .pmf-success-icon{display:grid;place-items:center;width:76px;height:76px;margin-bottom:25px;border-radius:24px;background:#DDF4E7;color:#24845E}
          [data-pm-feedback] .pmf-success h3{margin-top:16px;font-size:clamp(23px,4vw,33px);font-weight:900;letter-spacing:-.04em;line-height:1.3}
          [data-pm-feedback] .pmf-success>p{max-width:460px;margin:15px 0 25px;color:var(--pf-muted);font-size:13px;line-height:1.8}
          @media(max-width:1100px){[data-pm-feedback] .pmf-layout{grid-template-columns:minmax(0,1fr) 230px}[data-pm-feedback] .pmf-hero-illustration{right:2%;opacity:.6}}
          @media(max-width:800px){[data-pm-feedback] .pmf-layout{grid-template-columns:1fr}[data-pm-feedback] .pmf-aside{grid-template-columns:repeat(2,minmax(0,1fr))}[data-pm-feedback] .pmf-privacy{grid-column:1/-1}[data-pm-feedback] .pmf-hero-illustration{display:none}}
          @media(max-width:550px){[data-pm-feedback] .pmf-hero{padding:16px 17px}[data-pm-feedback] .pmf-category-grid{grid-template-columns:1fr}[data-pm-feedback] .pmf-form-header,[data-pm-feedback] .pmf-section{padding:20px 17px}[data-pm-feedback] .pmf-form-footer{padding:16px}[data-pm-feedback] .pmf-aside{grid-template-columns:1fr}[data-pm-feedback] .pmf-rating-side{text-align:left}}
        `}</style>
      </div>
    </GeneralPage>
  );
}
