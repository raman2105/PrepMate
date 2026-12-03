import React from 'react';
import { Route, Routes } from 'react-router-dom';
import HomePage from "./pages/HomePage.jsx";
import Features from "./pages/Features.jsx";
import FAQ from "./pages/FAQ.jsx";
import AboutUs from "./pages/AboutUs.jsx";
import PrivacyPolicy from "./pages/PrivacyPolicy.jsx";
import Login from "./pages/Login.jsx";
import Chatbot from "./pages/Chatbot.jsx";
import Dashboard from "./pages/Dashboard.jsx";
import Portfolio from "./pages/Portfolio.jsx";
import Exploresheets from "./pages/Exploresheets.jsx";
import Mysheets from "./pages/Mysheets.jsx";
import Notes from "./pages/Notes.jsx";
import Contests from "./pages/Contests.jsx";
import Leaderboard from "./pages/Leaderboard.jsx";
import Feedback from "./pages/Feedback.jsx";
import EditProfile from "./pages/EditProfile.jsx";
import UpcomingContests from "./pages/UpcomingContests";
import './index.css';

const App = () => {
  return (
    <Routes>
      <Route path="/editprofile" element={<EditProfile />} />
      <Route path="/" element={<HomePage />} />
      <Route path="/features" element={<Features />} />
      <Route path="/faq" element={<FAQ />} />
      <Route path="/about" element={<AboutUs />} />
      <Route path="/privacy" element={<PrivacyPolicy />} />
      <Route path="/login" element={<Login />} />
      <Route path="/chatbot" element={<Chatbot />} />
      <Route path="/dashboard" element={<Dashboard />} />
      <Route path="/portfolio" element={<Portfolio />} /> 
      <Route path="/exploresheets" element={<Exploresheets />} /> 
      <Route path="/mysheets" element={<Mysheets />} />
      <Route path="/notes" element={<Notes />} /> 
      <Route path="/contests" element={<Contests />} /> 
      <Route path="/leaderboard" element={<Leaderboard />} /> 
      <Route path="/feedback" element={<Feedback />} />
      <Route path="/contact" element={<contactUs />} />   
      <Route path="/upcomming-contest" element={<UpcomingContests />} />
      
    </Routes>
  );
};

export default App;
