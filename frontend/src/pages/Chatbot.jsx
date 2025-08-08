import React, { useState } from "react";
import Navbar from "../components/Navbar.jsx"; // Adjust path if needed

// Sidebar Component
const Sidebar = () => (
  <div className="w-64 bg-base-200 p-4 flex flex-col">
    <h2 className="text-xl font-bold mb-4">Chats</h2>
    <ul className="flex-1 overflow-auto space-y-2">
      <li className="btn btn-ghost justify-start">New Chat</li>
    </ul>
    <button className="btn btn-outline mt-4">Settings</button>
  </div>
);

// Message Component
const Message = ({ sender, text }) => (
  <div className={`chat ${sender === "user" ? "chat-end" : "chat-start"} mb-2`}>
    <div className="chat-bubble">{text}</div>
  </div>
);

// Main Chatbot Component
const Chatbot = () => {
  const [messages, setMessages] = useState([
    { sender: "bot", text: "Hello! How can I assist you today?" },
  ]);
  const [input, setInput] = useState("");

  const sendMessage = () => {
    if (!input.trim()) return;

    const userMsg = { sender: "user", text: input };
    const botMsg = { sender: "bot", text: "Let me think..." };

    setMessages((prev) => [...prev, userMsg, botMsg]);
    setInput("");
  };

  return (
    <div className="flex flex-col h-screen">
      {/* Navbar at the top */}
      <Navbar />

      {/* Below Navbar: Sidebar + Chat UI */}
      <div className="flex flex-1 overflow-hidden">
        {/* Left Sidebar */}
        <Sidebar />

        {/* Chat Area */}
        <div className="flex flex-col flex-1 bg-base-100">
          {/* Messages */}
          <div className="flex-1 p-4 overflow-y-auto">
            {messages.map((msg, index) => (
              <Message key={index} {...msg} />
            ))}
          </div>

          {/* Input Section */}
          <div className="p-4 border-t border-base-300 bg-base-200">
            <div className="flex gap-2">
              <input
                type="text"
                className="input input-bordered flex-1"
                placeholder="Type your message..."
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && sendMessage()}
              />
              <button className="btn btn-primary" onClick={sendMessage}>
                Send
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Chatbot;
