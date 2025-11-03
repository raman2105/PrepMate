## 🧩 Environment Setup

Before running PrepMate locally, you need to create your own **environment files**.
These files store private configuration keys and must **never** be shared or pushed to GitHub.

---

### 🔒 Backend (`/backend/.env`)

Create a file named `.env` inside the **backend** folder and include the following variables:

```bash
MONGO_URI=your_mongodb_connection_string
PORT=5000
JWT_SECRET=your_secret_key
NODE_ENV=development

# SMTP / Email (Brevo or other)
SMTP_USER=your_smtp_user
SMTP_PASS=your_smtp_password
SENDER_EMAIL=your_verified_sender_email

# Gemini API (AI integration)
GEMINI_API_KEY=your_gemini_api_key

# Feedback system credentials
FEEDBACK_SMTP_USER=your_feedback_smtp_user
FEEDBACK_SMTP_PASS=your_feedback_smtp_password
FEEDBACK_RECEIVER=your_feedback_receiver_email
FEEDBACK_FROM=your_feedback_sender_email
```

> ⚠️ **Never** use actual credentials from production or personal accounts in development.
> Each developer should use their **own test or dummy API keys and SMTP credentials**.

---

### 🌐 Frontend (`/frontend/.env`)

Create a file named `.env` inside the **frontend** folder with the following variable:

```bash
VITE_BACKEND_URL=https://your-backend-url.onrender.com
```

This should point to your deployed backend (Render, Vercel, etc.) during production,
or `http://localhost:5000` during local development.

---

### ✅ Notes

* `.env` files are already included in `.gitignore` to prevent accidental uploads.
* Example templates can be found as:

  * `backend/.env.example`
  * `frontend/.env.example`
* Update these examples if you add new environment variables in the project.

---

**Security Tip:**
If you ever accidentally commit your `.env` file, immediately:

1. Remove it using `git rm --cached backend/.env frontend/.env`.
2. Rotate all keys and passwords.
3. Commit again and push the safe version.
