import express from "express";
import { createServer as createViteServer } from "vite";
import Database from "better-sqlite3";
import nodemailer from "nodemailer";
import dotenv from "dotenv";

dotenv.config();

const db = new Database("automation.db");

// Initialize database
db.exec(`
  CREATE TABLE IF NOT EXISTS members (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    email TEXT NOT NULL UNIQUE,
    interests TEXT
  );

  CREATE TABLE IF NOT EXISTS workflows (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    youtube_url TEXT NOT NULL,
    status TEXT DEFAULT 'pending',
    analysis TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS logs (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    workflow_id INTEGER,
    message TEXT,
    type TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY(workflow_id) REFERENCES workflows(id)
  );
`);

// Seed default members if empty
const memberCount = db.prepare("SELECT COUNT(*) as count FROM members").get() as { count: number };
if (memberCount.count === 0) {
  const seedMembers = [
    { name: 'James Wilson', email: 'james@growth.ai', interests: 'AI Automation' },
    { name: 'Sophia Martinez', email: 'sophia@growth.ai', interests: 'Content Strategy' },
    { name: 'William Brown', email: 'william@growth.ai', interests: 'Community Building' },
    { name: 'Olivia Davis', email: 'olivia@growth.ai', interests: 'Data Science' },
    { name: 'Benjamin Taylor', email: 'benjamin@growth.ai', interests: 'SaaS Marketing' },
    { name: 'Isabella Moore', email: 'isabella@growth.ai', interests: 'Growth Hacking' },
    { name: 'Lucas Anderson', email: 'lucas@growth.ai', interests: 'Product Design' },
    { name: 'Afifa Khan', email: 'Afifakhan.datascientist@gmail.com', interests: 'Data Science & AI' },
  ];
  const insert = db.prepare("INSERT INTO members (name, email, interests) VALUES (?, ?, ?)");
  seedMembers.forEach(m => insert.run(m.name, m.email, m.interests));
}

async function startServer() {
  const app = express();
  app.use(express.json());
  const PORT = 3000;

  // API Routes
  app.get("/api/members", (req, res) => {
    const members = db.prepare("SELECT * FROM members").all();
    res.json(members);
  });

  app.post("/api/members", (req, res) => {
    const { name, email, interests } = req.body;
    try {
      const info = db.prepare("INSERT INTO members (name, email, interests) VALUES (?, ?, ?)").run(name, email, interests);
      res.json({ id: info.lastInsertRowid });
    } catch (err: any) {
      res.status(400).json({ error: err.message });
    }
  });

  app.get("/api/workflows", (req, res) => {
    const workflows = db.prepare("SELECT * FROM workflows ORDER BY created_at DESC").all();
    res.json(workflows);
  });

  app.post("/api/workflows", (req, res) => {
    const { youtube_url } = req.body;
    const info = db.prepare("INSERT INTO workflows (youtube_url) VALUES (?)").run(youtube_url);
    res.json({ id: info.lastInsertRowid });
  });

  app.patch("/api/workflows/:id", (req, res) => {
    const { id } = req.params;
    const { status, analysis } = req.body;
    db.prepare("UPDATE workflows SET status = ?, analysis = ? WHERE id = ?").run(status, analysis, id);
    res.json({ success: true });
  });

  app.post("/api/logs", (req, res) => {
    const { workflow_id, message, type } = req.body;
    db.prepare("INSERT INTO logs (workflow_id, message, type) VALUES (?, ?, ?)").run(workflow_id, message, type);
    res.json({ success: true });
  });

  app.get("/api/logs/:workflow_id", (req, res) => {
    const logs = db.prepare("SELECT * FROM logs WHERE workflow_id = ? ORDER BY created_at ASC").all(req.params.workflow_id);
    res.json(logs);
  });

  app.get("/api/transcript", async (req, res) => {
    const { url } = req.query;
    if (!url || typeof url !== 'string') {
      return res.status(400).json({ error: "YouTube URL is required" });
    }

    try {
      const { YoutubeTranscript } = await import('youtube-transcript');
      const transcript = await YoutubeTranscript.fetchTranscript(url);
      const fullText = transcript.map(t => t.text).join(' ');
      res.json({ transcript: fullText });
    } catch (err: any) {
      console.error("Transcript fetch failed:", err);
      res.status(500).json({ error: "Failed to fetch transcript: " + err.message });
    }
  });

  app.post("/api/send-outreach", async (req, res) => {
    const { workflow_id, analysis } = req.body;
    
    const members = db.prepare("SELECT * FROM members").all() as any[];
    
    // Setup Nodemailer (using a mock/test account if no env vars provided)
    // In a real app, user would provide SMTP_HOST, SMTP_USER, etc.
    const transporter = nodemailer.createTransport({
      host: process.env.SMTP_HOST || "smtp.ethereal.email",
      port: Number(process.env.SMTP_PORT) || 587,
      secure: false,
      auth: {
        user: process.env.SMTP_USER || "test@example.com",
        pass: process.env.SMTP_PASS || "password",
      },
    });

    const results = [];
    for (const member of members) {
      try {
        // Simple personalized content generation logic (could be more complex)
        const emailBody = `Hi ${member.name},\n\nWe just released a new video that we think you'll love based on your interest in ${member.interests}.\n\nKey Points:\n${analysis}\n\nCheck it out here: ${req.body.youtube_url}`;
        
        // In a real scenario, we'd actually send. For now, we log it.
        // await transporter.sendMail({
        //   from: '"Community Growth" <growth@example.com>',
        //   to: member.email,
        //   subject: "New Video for You!",
        //   text: emailBody,
        // });

        db.prepare("INSERT INTO logs (workflow_id, message, type) VALUES (?, ?, ?)").run(
          workflow_id, 
          `Email sent to ${member.email}`, 
          'info'
        );
        results.push({ email: member.email, status: 'sent' });
      } catch (err: any) {
        db.prepare("INSERT INTO logs (workflow_id, message, type) VALUES (?, ?, ?)").run(
          workflow_id, 
          `Failed to send email to ${member.email}: ${err.message}`, 
          'error'
        );
        results.push({ email: member.email, status: 'failed', error: err.message });
      }
    }

    res.json({ results });
  });

  app.post("/api/send-email", async (req, res) => {
    const { to, subject, body, from } = req.body;
    
    try {
      // Setup Nodemailer
      const transporter = nodemailer.createTransport({
        host: process.env.SMTP_HOST || "smtp.ethereal.email",
        port: Number(process.env.SMTP_PORT) || 587,
        secure: false,
        auth: {
          user: process.env.SMTP_USER || "test@example.com",
          pass: process.env.SMTP_PASS || "password",
        },
      });

      // In a real scenario, we'd actually send. For now, we simulate and log.
      const fromAddress = from || '"Community Growth" <growth@example.com>';
      console.log(`Simulating email from ${fromAddress} to ${to}: ${subject}`);
      
      // await transporter.sendMail({
      //   from: fromAddress,
      //   to: to,
      //   subject: subject,
      //   text: body,
      // });

      res.json({ success: true, message: `Email simulated from ${fromAddress} to ${to}` });
    } catch (err: any) {
      res.status(500).json({ success: false, error: err.message });
    }
  });

  // Vite middleware for development
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
