// src/pages/Feedback.jsx
import { useEffect, useMemo, useRef, useState, useContext } from "react";
import axios from "axios";
import { motion } from "framer-motion";
import { toast } from "react-hot-toast";
import { Paperclip, Send, Tag, Image, Loader2 } from "lucide-react";
import GeneralPage from "./GeneralPage";
import StarRating from "../components/StarRating";
import { AppContent } from "../context/AppContext.jsx";

const CATEGORIES = [
  { value: "bug", label: "Bug" },
  { value: "feature", label: "Feature request" },
  { value: "ux", label: "UX/UI" },
  { value: "content", label: "Content/Accuracy" },
  { value: "other", label: "Other" },
];

const SUGGESTED_TAGS = ["Chatbot", "Dashboard", "Calendar", "Auth", "Performance", "Design"];

export default function Feedback() {
  const { backendUrl } = useContext(AppContent);

  const [subject, setSubject] = useState("");
  const [category, setCategory] = useState("bug");
  const [rating, setRating] = useState(0);
  const [details, setDetails] = useState("");
  const [tags, setTags] = useState([]);
  const [email, setEmail] = useState("");
  const [files, setFiles] = useState([]);
  const [submitting, setSubmitting] = useState(false);
  const [touched, setTouched] = useState(false);

  const fileInputRef = useRef(null);

  const charCount = details.length;
  const maxChars = 1000;
  const minChars = 20;

  const isEmailValid = useMemo(
    () => !email || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email),
    [email]
  );
  const isValid =
    subject.trim().length >= 4 && isEmailValid && charCount >= minChars;

  // Warn on unload if user has typed stuff
  useEffect(() => {
    const hasData =
      subject || details || files.length || rating || tags.length || email;
    const handler = (e) => {
      if (!submitting && hasData) {
        e.preventDefault();
        e.returnValue = "";
      }
    };
    window.addEventListener("beforeunload", handler);
    return () => window.removeEventListener("beforeunload", handler);
  }, [subject, details, files, rating, tags, submitting, email]);

  const toggleTag = (t) => {
    setTags((prev) => (prev.includes(t) ? prev.filter((x) => x !== t) : [...prev, t]));
  };

  const onSelectFiles = (e) => {
    const selected = Array.from(e.target.files || []);
    const limited = selected.slice(0, 4); // cap at 4
    setFiles(limited);
  };

  const resetForm = () => {
    setSubject("");
    setCategory("bug");
    setRating(0);
    setDetails("");
    setTags([]);
    setEmail("");
    setFiles([]);
    setTouched(false);
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const onSubmit = async (e) => {
    e.preventDefault();
    setTouched(true);
    if (!isValid) {
      toast.error("Please complete the required fields.");
      return;
    }

    try {
      setSubmitting(true);

      // Build multipart/form-data so screenshots/files are supported
      const form = new FormData();
      form.append("subject", subject.trim());
      form.append("category", category);
      form.append("rating", String(rating || 0));
      form.append("details", details.trim());
      form.append("tags", JSON.stringify(tags || []));
      if (email) form.append("email", email.trim());
      files.slice(0, 4).forEach((f) => form.append("files", f));

      await axios.post(`${backendUrl}/api/feedback`, form, {
        headers: { "Content-Type": "multipart/form-data" },
        withCredentials: true,
      });

      toast.success("Feedback sent successfully 💌");
      resetForm();
    } catch (err) {
      console.error("[Feedback submit error]", err);
      const msg =
        err?.response?.data?.message ||
        err?.message ||
        "Could not submit feedback. Try again.";
      toast.error(msg);
    } finally {
      setSubmitting(false);
    }
  };

  const errorHint = (msg) => <p className="text-xs text-red-500 mt-1">{msg}</p>;

  return (
    <GeneralPage title="Feedback">
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        className="max-w-3xl mx-auto"
      >
        <p className="text-sm text-gray-500 mb-6">
          Help us make PrepMate sharper. Share bugs, ideas, and vibes. ✨
        </p>

        <form onSubmit={onSubmit} className="space-y-6">
          {/* Subject + Category */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="md:col-span-2">
              <label className="text-sm font-medium">Subject *</label>
              <input
                type="text"
                placeholder="e.g., Calendar tile doesn’t turn green"
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                onBlur={() => setTouched(true)}
                className="mt-1 w-full px-3 py-2 border rounded-lg bg-transparent focus:outline-none focus:ring"
              />
              {touched && subject.trim().length < 4 && errorHint("Add at least 4 characters.")}
            </div>

            <div>
              <label className="text-sm font-medium">Category *</label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="mt-1 w-full px-3 py-2 border rounded-lg bg-transparent focus:outline-none focus:ring"
              >
                {CATEGORIES.map((c) => (
                  <option key={c.value} value={c.value}>
                    {c.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Rating */}
          <div className="flex items-center justify-between">
            <div>
              <label className="text-sm font-medium">Overall experience</label>
              <div className="mt-1">
                <StarRating value={rating} onChange={setRating} />
              </div>
            </div>
            <div className="text-xs text-gray-500">Optional but helpful</div>
          </div>

          {/* Details */}
          <div>
            <label className="text-sm font-medium">Details *</label>
            <textarea
              rows={6}
              placeholder="What happened? Steps to reproduce? Or what would you like improved?"
              value={details}
              onChange={(e) => setDetails(e.target.value.slice(0, maxChars))}
              onBlur={() => setTouched(true)}
              className="mt-1 w-full px-3 py-2 border rounded-lg bg-transparent focus:outline-none focus:ring"
            />
            <div className="mt-1 flex items-center justify-between">
              {touched && charCount < minChars
                ? errorHint(`Please add at least ${minChars} characters.`)
                : <span />}
              <span
                className={`text-xs ${
                  charCount > maxChars * 0.9 ? "text-orange-500" : "text-gray-500"
                }`}
              >
                {charCount}/{maxChars}
              </span>
            </div>
          </div>

          {/* Tags */}
          <div>
            <label className="text-sm font-medium flex items-center gap-2">
              <Tag size={16} /> Tags (optional)
            </label>
            <div className="mt-2 flex flex-wrap gap-2">
              {SUGGESTED_TAGS.map((t) => {
                const active = tags.includes(t);
                return (
                  <button
                    key={t}
                    type="button"
                    onClick={() => toggleTag(t)}
                    className={`px-3 py-1 rounded-full border text-sm transition ${
                      active
                        ? "bg-blue-600 text-white border-blue-600"
                        : "hover:bg-gray-100 dark:hover:bg-gray-800"
                    }`}
                  >
                    {t}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Email + Attachments */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="text-sm font-medium">Contact email (optional)</label>
              <input
                type="email"
                placeholder="you@college.edu"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="mt-1 w-full px-3 py-2 border rounded-lg bg-transparent focus:outline-none focus:ring"
              />
              {touched && !isEmailValid && errorHint("Enter a valid email.")}
            </div>

            <div>
              <label className="text-sm font-medium flex items-center gap-2">
                <Image size={16} /> Screenshot / file (optional)
              </label>
              <div className="mt-1 flex items-center gap-2">
                <label className="px-3 py-2 border rounded-lg cursor-pointer hover:bg-gray-50 dark:hover:bg-gray-800">
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*,.pdf"
                    multiple
                    className="hidden"
                    onChange={onSelectFiles}
                  />
                  <span className="inline-flex items-center gap-2">
                    <Paperclip size={16} /> Choose files
                  </span>
                </label>
                <span className="text-xs text-gray-500">
                  {files.length ? `${files.length} selected` : "Up to 4 files"}
                </span>
              </div>
            </div>
          </div>

          {/* Submit */}
          <div className="flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={resetForm}
              className="px-4 py-2 border rounded-lg hover:bg-gray-50 dark:hover:bg-gray-800"
            >
              Reset
            </button>
            <motion.button
              whileTap={{ scale: 0.98 }}
              type="submit"
              disabled={!isValid || submitting}
              className={`px-4 py-2 rounded-lg text-white flex items-center gap-2 ${
                !isValid || submitting
                  ? "bg-blue-300 cursor-not-allowed"
                  : "bg-blue-600 hover:bg-blue-700"
              }`}
            >
              {submitting ? <Loader2 className="animate-spin" size={18} /> : <Send size={18} />}
              Submit feedback
            </motion.button>
          </div>
        </form>

        <p className="mt-6 text-xs text-gray-500">
          We’ll email you back if you provided an address. Attachments are optional.
        </p>
      </motion.div>
    </GeneralPage>
  );
}
