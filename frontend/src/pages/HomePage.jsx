// src/pages/HomePage.jsx
import React, { useEffect, useState, useContext } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { FaArrowUp, FaInstagram, FaTwitter, FaEnvelope } from 'react-icons/fa';
import Navbar from "../components/Navbar.jsx";
import ImageCarousel from "../components/ImageCarousel.jsx";
import ramanImg from "../components/Images/raman.jpg";
import rohanImg from "../components/Images/rohan.jpg";
import ronakImg from "../components/Images/ronak.jpg";
import { useNavigate } from "react-router-dom";
import { AppContent } from "../context/AppContext.jsx";

const HomePage = () => {
  const { isLoggedin } = useContext(AppContent);
  const [theme, setTheme] = useState("light");
  const [activeIndex, setActiveIndex] = useState(null);
  const [showScrollTop, setShowScrollTop] = useState(false);

  const navigate = useNavigate();

  useEffect(() => {
    const observer = new MutationObserver(() => {
      const currentTheme = document.documentElement.getAttribute("data-theme");
      setTheme(currentTheme || "light");
    });

    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["data-theme"],
    });

    const initialTheme = document.documentElement.getAttribute("data-theme");
    setTheme(initialTheme || "light");

    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const onScroll = () => {
      setShowScrollTop(window.scrollY > 300);
    };
    window.addEventListener("scroll", onScroll);
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  // New: unified handler for the hero CTA based on auth state
  const handleGetStarted = () => {
    if (isLoggedin) {
      navigate("/chatbot");
    } else {
      navigate("/login");
    }
  };

  const isCoffee = theme === "coffee";

  // Professional color scheme for light and dark themes
  const getTextClasses = () => {
    if (isCoffee) return "text-gray-200";
    if (theme === "dark") return "text-gray-300";
    return "text-gray-700";
  };

  const getTickColor = () => {
    if (isCoffee) return "text-yellow-400";
    if (theme === "dark") return "text-teal-400";
    return "text-teal-600";
  };

  const getButtonClasses = () => {
    if (isCoffee) return "bg-yellow-600 text-white hover:scale-105";
    if (theme === "dark") return "bg-teal-500 text-white hover:scale-105";
    return "bg-teal-600 text-white hover:scale-105";
  };

  const faqData = [
    {
      question: "What is PrepMate?",
      answer:
        "PrepMate is a smart, AI-powered productivity tool that helps you organize your study schedule, track goals, and manage time more effectively using an interactive calendar and chatbot-based planning.",
    },
    {
      question: "How does the AI chatbot help?",
      answer:
        "The chatbot interacts with you to understand your availability, goals, and deadlines, then generates a tailored study plan that adapts as your schedule changes.",
    },
    {
      question: "Can I switch themes?",
      answer:
        "Yes! PrepMate supports Light, Dark, and Coffee themes that you can switch anytime for a more comfortable experience.",
    },
    {
      question: "Is this platform free to use?",
      answer:
        "Yes, PrepMate offers a free tier with core features. Premium versions with advanced features will be launched soon.",
    },
    {
      question: "Can I use PrepMate on mobile devices?",
      answer:
        "Absolutely. PrepMate is designed to be responsive and mobile-friendly, so you can stay productive on the go.",
    },
    {
      question: "How is my data protected?",
      answer:
        "We take your privacy seriously. Your data is securely stored and not shared with third parties. End-to-end encryption will also be available in future updates.",
    },
  ];

  const toggleFAQ = (index) => {
    setActiveIndex((prev) => (prev === index ? null : index));
  };

  const teamMembers = [
    {
      name: "Raman Garg",
      img: ramanImg,
      cv: "https://example.com/raman-cv.pdf",
    },
    {
      name: "Rohan Verma",
      img: rohanImg,
      cv: "https://example.com/rohan-cv.pdf",
    },
    {
      name: "Ronak",
      img: ronakImg,
      cv: "https://example.com/ronak-cv.pdf",
    },
  ];

  // Button label: personalized when logged in
  const heroButtonLabel = isLoggedin ? "Jump back in 🚀" : "Get Started";

  return (
    <div className="min-h-screen">
      <Navbar />

      {/* Hero Section */}
      <div id="home-section" className="flex flex-col lg:flex-row px-6 gap-6 mt-4 pt-20">
        <div className="lg:w-1/2 w-full flex items-start justify-center">
          <div className="w-[600px] h-auto">
            <ImageCarousel />
          </div>
        </div>
        <div className="lg:w-1/2 w-full flex flex-col justify-center items-center text-center">
          <motion.h1
            initial={{ opacity: 0, y: -30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8 }}
            className="text-4xl font-bold mb-4"
          >
            Welcome to PrepMate
          </motion.h1>
          <p className={`text-lg ${getTextClasses()} mb-2`}>
            Your personalized study planner and productivity partner.
          </p>
          <p className={`text-base ${getTextClasses()} mb-6 mt-3`}>
            Track your goals, manage your time, and prepare smartly — all in one place.
          </p>
          <motion.button
            onClick={handleGetStarted}
            whileHover={{ scale: 1.1 }}
            className={`mt-6 px-12 py-3 text-2xl rounded-full font-semibold transition-transform duration-500 shadow-lg ${getButtonClasses()}`}
          >
            {heroButtonLabel}
          </motion.button>
        </div>
      </div>

      {/* Features Section */}
      <div id="features-section" className="w-full flex flex-col items-center justify-center px-6 py-16 text-center">
        <h2 className="text-5xl font-bold mb-10">Features</h2>
        <p className={`max-w-6xl text-lg ${getTextClasses()} text-justify mb-12`}>
          Discover AI-powered tools to plan your studies smarter, not harder.
        </p>
        <div className="w-full flex justify-center">
          <ul className="grid grid-cols-1 sm:grid-cols-2 gap-y-4 gap-x-12 max-w-4xl text-left">
            {[
              "Personalized Goal Setting",
              "Dynamic Calendar Integration",
              "AI-Powered Chatbot Planner",
              "Time Optimization Engine",
              "Adaptive Scheduling",
              "Progress Tracking & Visual Feedback",
              "Smart Notifications & Reminders",
              "Theme Support (Light / Dark / Coffee)",
              "User-Friendly Interface",
              "Pehle istemaal kro, frr vishwaas kro"
            ].map((feature, index) => (
              <motion.li key={index} whileHover={{ scale: 1.02 }} className={`flex items-start sm:text-xl text-lg ${getTextClasses()}`}>
                <span className={`mr-3 mt-[2px] ${getTickColor()} text-xl`}>✓</span>
                <span>{feature}</span>
              </motion.li>
            ))}
          </ul>
        </div>
      </div>

      {/* FAQ Section */}
      <div id="faq-section" className="w-full px-6 py-16 flex flex-col items-center justify-center">
        <h2 className="text-5xl font-bold mb-10">Frequently Asked Questions</h2>
        <div className="w-full max-w-4xl">
          {faqData.map((faq, index) => (
            <div
              key={index}
              className={`border-b py-4 transition-all duration-300 ${
                isCoffee
                  ? "border-yellow-600"
                  : theme === "dark"
                  ? "border-teal-500"
                  : "border-teal-600"
              }`}
            >
              <button
                onClick={() => toggleFAQ(index)}
                className="flex justify-between w-full items-center text-left"
              >
                <span className={`text-xl font-semibold ${getTextClasses()}`}>
                  {faq.question}
                </span>
                <span className={`text-2xl font-bold ${getTickColor()}`}>
                  {activeIndex === index ? "-" : "+"}
                </span>
              </button>
              <AnimatePresence>
                {activeIndex === index && (
                  <motion.p
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: "auto" }}
                    exit={{ opacity: 0, height: 0 }}
                    className={`mt-3 text-base ${getTextClasses()}`}
                  >
                    {faq.answer}
                  </motion.p>
                )}
              </AnimatePresence>
            </div>
          ))}
        </div>
      </div>

      {/* Meet the Makers Section */}
      <section className="w-full px-6 py-20 bg-gradient-to-br from-[#e0f7fa] to-[#fff] dark:from-[#2a2a2a] dark:to-[#1f1f1f]">
        <h2 className="text-5xl font-bold text-center mb-12">Meet the Makers</h2>
        <div className="max-w-6xl mx-auto grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-12">
          {teamMembers.map((member, idx) => (
            <motion.a key={idx} href={member.cv} target="_blank" rel="noopener noreferrer" whileHover={{ scale: 1.08 }} className="group cursor-pointer flex flex-col items-center">
              <img src={member.img} alt={member.name} className="w-60 h-60 object-cover rounded-full shadow-lg transition-transform duration-300 group-hover:scale-110" />
              <h3 className="mt-4 text-xl font-semibold text-gray-800 dark:text-gray-200">{member.name}</h3>
            </motion.a>
          ))}
        </div>
      </section>

      {/* Scroll-to-Top Button */}
      {showScrollTop && (
        <button className="fixed bottom-6 right-6 bg-teal-600 text-white p-3 rounded-full shadow-lg hover:scale-110 transition" onClick={scrollToTop}>
          <FaArrowUp />
        </button>
      )}

      {/* Footer */}
      <footer className={`w-full px-6 py-10 mt-10 ${isCoffee ? "bg-yellow-900 text-white" : theme === "dark" ? "bg-gray-900 text-gray-300" : "bg-[#f9f9f9] text-gray-700"}`}>
        <div className="max-w-7xl mx-auto grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-8">
          <div>
            <h3 className="text-xl font-semibold mb-4">About Us</h3>
            <p className="text-sm">
              PrepMate is your personalized productivity companion. We help students and professionals plan smarter, not harder.
            </p>
          </div>
          <div>
            <h3 className="text-xl font-semibold mb-4">Legal</h3>
            <ul className="text-sm space-y-2">
              <li><a href="#" className={`hover:underline ${getTextClasses()}`}>Privacy Policy</a></li>
              <li><a href="#" className={`hover:underline ${getTextClasses()}`}>Terms & Conditions</a></li>
              <li><a href="#" className={`hover:underline ${getTextClasses()}`}>Trademark</a></li>
            </ul>
          </div>
          <div>
            <h3 className="text-xl font-semibold mb-4">Support</h3>
            <ul className="text-sm space-y-2">
              <li><a href="#" className={`hover:underline ${getTextClasses()}`}>Contact Us</a></li>
              <li><a href="#" className={`hover:underline ${getTextClasses()}`}>Help Center</a></li>
              <li><a href="#" className={`hover:underline ${getTextClasses()}`}>FAQs</a></li>
            </ul>
          </div>
          <div>
            <h3 className="text-xl font-semibold mb-4">Stay Connected</h3>
            <ul className="text-sm space-y-2">
              <li className="flex items-center gap-2">
                <FaEnvelope /> <a href="mailto:support@prepmate.com" className={`hover:underline ${getTextClasses()}`}>support@prepmate.com</a>
              </li>
              <li className="flex items-center gap-2">
                <FaInstagram /> <a href="#" className={`hover:underline ${getTextClasses()}`}>@prepmate</a>
              </li>
              <li className="flex items-center gap-2">
                <FaTwitter /> <a href="#" className={`hover:underline ${getTextClasses()}`}>@prepmate</a>
              </li>
            </ul>
          </div>
        </div>
        <div className="mt-10 text-center text-xs border-t pt-4 border-gray-400">
          © {new Date().getFullYear()} PrepMate. All rights reserved.
        </div>
      </footer>
    </div>
  );
};

export default HomePage;
