# AI Quiz Generator

A production-ready AI Quiz Generator web application built with Vercel Serverless Functions and the Google Gemini API.

## Features

- **AI Powered**: Generates high-quality quizzes from notes or PDF uploads using Gemini Pro.
- **Customizable**: Choose question count, difficulty level, and question types (MCQ, True/False, Mixed).
- **Interactive UI**: Modern, responsive design with progress bars, timers, and smooth animations.
- **Results & History**: Track your scores, view detailed explanations, and see your quiz history.
- **PDF Export**: Download your generated quizzes as PDF files.
- **Privacy Focused**: Secure API key handling via Vercel Environment Variables.

## Tech Stack

- **Frontend**: HTML5, CSS3 (Tailwind-inspired custom styles), Vanilla JavaScript.
- **Backend**: Vercel Serverless Functions (Node.js).
- **AI**: Google Gemini API.
- **Deployment**: GitHub + Vercel.

## Setup Instructions

1. **Clone the repository**:
   ```bash
   git clone <your-repo-url>
   cd ai-quiz-generator
   ```

2. **Install dependencies**:
   ```bash
   npm install
   ```

3. **Configure Environment Variables**:
   - Create a `.env` file based on `.env.example`.
   - Add your `GEMINI_API_KEY`.

4. **Run locally**:
   ```bash
   npm start
   ```

## Deployment on Vercel

1. Push this project to a **Public** GitHub repository.
2. Import the repository into Vercel.
3. In the Vercel Dashboard, go to **Settings > Environment Variables**.
4. Add a new variable:
   - **Name**: `GEMINI_API_KEY`
   - **Value**: Your actual Gemini API Key.
5. Click **Redeploy**.

---

Created by **BINIT SARMA**
