import React, { useState, useEffect } from "react";
import Navbar from "../components/Navbar.jsx";
import { toast, Toaster } from "react-hot-toast";

// Theme icons (as in your original)
import light_user from "../components/Images/light/user.png";
import light_email from "../components/Images/light/email.png";
import light_password from "../components/Images/light/password.png";
import dark_user from "../components/Images/dark/user.png";
import dark_email from "../components/Images/dark/email.png";
import dark_password from "../components/Images/dark/password.png";
import coffee_user from "../components/Images/coffee/user.png";
import coffee_email from "../components/Images/coffee/email.png";
import coffee_password from "../components/Images/coffee/password.png";

const iconMap = {
  light: {
    user: light_user,
    email: light_email,
    password: light_password,
  },
  dark: {
    user: dark_user,
    email: dark_email,
    password: dark_password,
  },
  coffee: {
    user: coffee_user,
    email: coffee_email,
    password: coffee_password,
  },
};

const Login = () => {
  const [action, setAction] = useState("Login");
  const [theme, setTheme] = useState("light");

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  // Theme setup
  useEffect(() => {
    const savedTheme = localStorage.getItem("theme");
    const currentTheme =
      document.documentElement.getAttribute("data-theme") || savedTheme || "light";
    setTheme(currentTheme);
    localStorage.setItem("theme", currentTheme);

    const observer = new MutationObserver(() => {
      const newTheme = document.documentElement.getAttribute("data-theme");
      if (newTheme) {
        setTheme(newTheme);
        localStorage.setItem("theme", newTheme);
      }
    });

    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["data-theme"],
    });

    return () => observer.disconnect();
  }, []);

  const isCoffee = theme === "coffee";
  const isDark = theme === "dark";

  const inputClass = `flex items-center w-full h-[70px] px-5 rounded-md transition-colors duration-300 border ${
    isCoffee
      ? "bg-yellow-800 text-white placeholder-yellow-300 border-yellow-700 focus:ring-yellow-400"
      : isDark
      ? "bg-gray-800 text-white placeholder-gray-400 border-gray-700 focus:ring-cyan-500"
      : "bg-gray-100 text-black placeholder-gray-500 border-gray-300 focus:ring-cyan-400"
  } focus:ring-2`;

  const buttonClass = (active) =>
    `px-8 py-3 rounded-full font-bold text-lg cursor-pointer transition-all duration-300 shadow-md hover:scale-[1.03] ${
      active
        ? isCoffee
          ? "bg-yellow-400 text-black hover:bg-yellow-300"
          : "bg-cyan-400 text-white hover:bg-cyan-500"
        : isCoffee || isDark
        ? "bg-gray-700 text-gray-300 hover:bg-gray-600"
        : "bg-gray-100 text-gray-500 hover:bg-gray-200"
    }`;

  const containerClass = `flex flex-col items-center mx-auto mt-24 p-8 w-full max-w-[550px] rounded-2xl shadow-2xl transition-colors duration-500 animate-fade-in-down ${
    isCoffee
      ? "bg-yellow-900 text-white"
      : isDark
      ? "bg-gray-900 text-white"
      : "bg-white text-gray-800"
  }`;

  // 🔐 SignUp/Login handler
  const handleAuth = () => {
    if (!email || !password || (action === "Sign Up" && !name)) {
      toast.error("Please fill in all fields.");
      return;
    }

    const users = JSON.parse(localStorage.getItem("users")) || [];

    if (action === "Sign Up") {
      const userExists = users.some((user) => user.email === email);
      if (userExists) {
        toast.error("Email already registered.");
        return;
      }

      users.push({ name, email, password });
      localStorage.setItem("users", JSON.stringify(users));
      toast.success("Account created! You can now login.");
      setAction("Login");
      setName("");
      setEmail("");
      setPassword("");
    } else {
      const user = users.find(
        (u) => u.email === email && u.password === password
      );

      if (user) {
        toast.success(`Welcome back, ${user.name}!`);
        // You can redirect or set login flag here
      } else {
        toast.error("Invalid email or password.");
      }
    }
  };

  return (
    <div className="min-h-screen">
      <Navbar />
      <Toaster />

      <div className={containerClass}>
        <div className="text-center">
          <h2 className="text-4xl font-bold">{action}</h2>
          <div
            className={`w-[61px] h-[6px] mx-auto mt-1 mb-6 rounded-lg ${
              isCoffee ? "bg-yellow-400" : "bg-cyan-400"
            }`}
          ></div>
        </div>

        <div className="flex flex-col gap-5 w-full">
          {action === "Sign Up" && (
            <div className={inputClass}>
              <img src={iconMap[theme].user} alt="user" className="w-6 h-6 mr-3" />
              <input
                type="text"
                placeholder="Name"
                className="flex-1 bg-transparent outline-none text-lg placeholder-inherit"
                value={name}
                onChange={(e) => setName(e.target.value)}
              />
            </div>
          )}

          <div className={inputClass}>
            <img src={iconMap[theme].email} alt="email" className="w-6 h-6 mr-3" />
            <input
              type="email"
              placeholder="Email"
              className="flex-1 bg-transparent outline-none text-lg placeholder-inherit"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </div>

          <div className={inputClass}>
            <img src={iconMap[theme].password} alt="password" className="w-6 h-6 mr-3" />
            <input
              type="password"
              placeholder="Password"
              className="flex-1 bg-transparent outline-none text-lg placeholder-inherit"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </div>
        </div>

        {action === "Sign Up" ? null : (
          <div className="mt-5 text-sm self-start text-gray-500 dark:text-gray-400">
            Lost Password?{" "}
            <span
              className={`cursor-pointer font-medium ${
                isCoffee ? "text-yellow-300" : "text-cyan-400"
              }`}
            >
              Click Here
            </span>
          </div>
        )}

        <div className="flex gap-6 mt-10">
          <div
            className={buttonClass(action === "Sign Up")}
            onClick={() => setAction("Sign Up")}
          >
            Sign Up
          </div>
          <div
            className={buttonClass(action === "Login")}
            onClick={() => setAction("Login")}
          >
            Login
          </div>
        </div>

        <button
          onClick={handleAuth}
          className="mt-6 w-full py-3 rounded-md bg-green-500 text-white font-semibold hover:bg-green-600 transition"
        >
          {action}
        </button>
      </div>
    </div>
  );
};

export default Login;
