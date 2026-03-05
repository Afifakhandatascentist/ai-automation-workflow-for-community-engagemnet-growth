import React, { useState, useEffect } from 'react';
import { 
  Play, 
  Users, 
  Video, 
  Mail, 
  CheckCircle2, 
  AlertCircle, 
  Loader2, 
  Plus, 
  ArrowRight,
  Activity,
  Database,
  ExternalLink,
  Search,
  Zap
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { analyzeVideo } from './services/geminiService';
import { GoogleGenAI } from "@google/genai";

// Types
interface Member {
  id: number;
  name: string;
  email: string;
  interests: string;
}

interface Workflow {
  id: number;
  youtube_url: string;
  status: 'pending' | 'analyzing' | 'outreach' | 'completed' | 'failed';
  analysis: string;
  created_at: string;
}

interface Log {
  id: number;
  workflow_id: number;
  message: string;
  type: 'info' | 'error';
  created_at: string;
}

/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

// Initial Mock Data
const INITIAL_MEMBERS: Member[] = [
  { id: 101, name: 'James Wilson', email: 'james@growth.ai', interests: 'AI Automation' },
  { id: 102, name: 'Sophia Martinez', email: 'sophia@growth.ai', interests: 'Content Strategy' },
  { id: 103, name: 'William Brown', email: 'william@growth.ai', interests: 'Community Building' },
  { id: 104, name: 'Olivia Davis', email: 'olivia@growth.ai', interests: 'Data Science' },
  { id: 105, name: 'Benjamin Taylor', email: 'benjamin@growth.ai', interests: 'SaaS Marketing' },
  { id: 106, name: 'Isabella Moore', email: 'isabella@growth.ai', interests: 'Growth Hacking' },
  { id: 107, name: 'Lucas Anderson', email: 'lucas@growth.ai', interests: 'Product Design' },
  { id: 108, name: 'Afifa Khan', email: 'Afifakhan.datascientist@gmail.com', interests: 'Data Science & AI' },
];

export default function App() {
  const [activeTab, setActiveTab] = useState<'dashboard' | 'members' | 'workflows' | 'email'>('dashboard');
  const [members, setMembers] = useState<Member[]>(INITIAL_MEMBERS);
  const [workflows, setWorkflows] = useState<Workflow[]>([]);
  const [youtubeUrl, setYoutubeUrl] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);
  const [selectedWorkflow, setSelectedWorkflow] = useState<Workflow | null>(null);
  const [logs, setLogs] = useState<Log[]>([]);

  // Form states
  const [newMember, setNewMember] = useState({ name: '', email: '', interests: '' });
  const [newEmail, setNewEmail] = useState({ from: 'Afifakhan.datascientist@gmail.com', to: 'Asifkhanrazakhan@gmail.com', subject: 'Personalized Outreach', body: 'Hello, I would like to share some insights with you.' });
  const [emailStatus, setEmailStatus] = useState<string | null>(null);
  const [isGeneratingAI, setIsGeneratingAI] = useState(false);

  useEffect(() => {
    fetchMembers();
    fetchWorkflows();
  }, []);

  const fetchMembers = async () => {
    try {
      const res = await fetch('/api/members');
      const data = await res.json();
      if (data && data.length > 0) {
        setMembers([...INITIAL_MEMBERS, ...data]);
      }
    } catch (e) { console.error(e); }
  };

  const fetchWorkflows = async () => {
    try {
      const res = await fetch('/api/workflows');
      const data = await res.json();
      setWorkflows(data);
    } catch (e) { console.error(e); }
  };

  const fetchLogs = async (workflowId: number) => {
    try {
      const res = await fetch(`/api/logs/${workflowId}`);
      const data = await res.json();
      setLogs(data);
    } catch (e) { console.error(e); }
  };

  const handleAIGenerateManual = async () => {
    if (!newEmail.to) {
      alert("Please specify a recipient first.");
      return;
    }

    setIsGeneratingAI(true);
    setEmailStatus('AI GENERATING...');

    try {
      const member = members.find(m => m.email.toLowerCase() === newEmail.to.toLowerCase());
      const latestWorkflow = workflows.find(w => w.status === 'completed');
      
      let context = "";
      if (latestWorkflow) {
        try {
          const analysis = JSON.parse(latestWorkflow.analysis);
          context = `Video Summary: ${analysis.summary}`;
        } catch (e) {
          context = `Video Context: ${latestWorkflow.analysis}`;
        }
      }

      const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
      const prompt = `Write a personalized outreach email from Afifa Khan (Data Scientist & AI Expert) to ${member ? member.name : 'a potential partner'} (${newEmail.to}). 
      ${member ? `Interests: ${member.interests}` : ''}
      ${context ? `Context: ${context}` : ''}
      The tone should be professional, data-driven, and engaging. 
      Return JSON with "subject" and "body" fields.`;

      const response = await ai.models.generateContent({
        model: "gemini-3-flash-preview",
        contents: prompt,
        config: { responseMimeType: "application/json" }
      });

      const content = JSON.parse(response.text);
      setNewEmail(prev => ({
        ...prev,
        subject: content.subject,
        body: content.body
      }));
      setEmailStatus('AI GENERATION COMPLETE');
      setTimeout(() => setEmailStatus(null), 3000);
    } catch (err) {
      console.error(err);
      setEmailStatus('AI GENERATION FAILED');
      setTimeout(() => setEmailStatus(null), 3000);
    } finally {
      setIsGeneratingAI(false);
    }
  };

  const handleAddMember = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await fetch('/api/members', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(newMember),
      });
      if (res.ok) {
        setNewMember({ name: '', email: '', interests: '' });
        fetchMembers();
      }
    } catch (err) { console.error(err); }
  };

  const handleSendEmail = async () => {
    setEmailStatus('SENDING...');
    try {
      const res = await fetch('/api/send-email', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(newEmail),
      });
      if (res.ok) {
        setEmailStatus('TRANSMISSION SUCCESSFUL');
        // Keep the from address but clear others if needed, 
        // or just leave it for the user to see the success.
        setTimeout(() => setEmailStatus(null), 3000);
      } else {
        setEmailStatus('TRANSMISSION FAILED');
        setTimeout(() => setEmailStatus(null), 3000);
      }
    } catch (err) { 
      console.error(err);
      setEmailStatus('ERROR DETECTED');
      setTimeout(() => setEmailStatus(null), 3000);
    }
  };

  const handleSmartOutreach = async (member: Member) => {
    const latestWorkflow = workflows.find(w => w.status === 'completed');
    if (!latestWorkflow) {
      alert("Please process at least one video to get context for smart outreach.");
      return;
    }

    let summary = "";
    try {
      const analysis = JSON.parse(latestWorkflow.analysis);
      summary = analysis.summary;
    } catch (e) {
      summary = latestWorkflow.analysis;
    }

    setEmailStatus(`GENERATING FOR ${member.name.toUpperCase()}...`);
    
    try {
      const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
      const response = await ai.models.generateContent({
        model: "gemini-3-flash-preview",
        contents: `Write a short, highly personalized email to ${member.name} (Interests: ${member.interests}) encouraging them to watch a video with this summary: ${summary}. The email should be professional yet engaging, mentioning their specific interests. Return JSON with "subject" and "body" fields.`,
        config: { responseMimeType: "application/json" }
      });

      const content = JSON.parse(response.text);
      
      const res = await fetch('/api/send-email', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          to: member.email,
          subject: content.subject,
          body: content.body
        }),
      });

      if (res.ok) {
        setEmailStatus(`TRANSMITTED TO ${member.name.toUpperCase()}`);
        setTimeout(() => setEmailStatus(null), 3000);
      } else {
        setEmailStatus('TRANSMISSION FAILED');
        setTimeout(() => setEmailStatus(null), 3000);
      }
    } catch (err) {
      console.error(err);
      setEmailStatus('AI GENERATION ERROR');
      setTimeout(() => setEmailStatus(null), 3000);
    }
  };

  const startWorkflow = async () => {
    if (!youtubeUrl) return;
    setIsProcessing(true);
    
    try {
      const wRes = await fetch('/api/workflows', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ youtube_url: youtubeUrl }),
      });
      const { id: workflowId } = await wRes.json();
      
      await fetch(`/api/workflows/${workflowId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: 'analyzing' }),
      });
      await fetch('/api/logs', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ workflow_id: workflowId, message: 'Starting AI video analysis...', type: 'info' }),
      });

      const analysis = await analyzeVideo(youtubeUrl);
      const analysisStr = JSON.stringify(analysis);

      await fetch(`/api/workflows/${workflowId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: 'outreach', analysis: analysisStr }),
      });
      await fetch('/api/logs', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ workflow_id: workflowId, message: 'Analysis complete. Starting outreach...', type: 'info' }),
      });

      await fetch('/api/send-outreach', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ workflow_id: workflowId, analysis: analysis.summary, youtube_url: youtubeUrl }),
      });

      await fetch(`/api/workflows/${workflowId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: 'completed' }),
      });
      await fetch('/api/logs', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ workflow_id: workflowId, message: 'Workflow completed successfully.', type: 'info' }),
      });

      setYoutubeUrl('');
      fetchWorkflows();
    } catch (error: any) {
      console.error(error);
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <div className="min-h-screen bg-paper text-ink font-sans selection:bg-accent selection:text-ink bg-grid relative">
      {/* Sidebar */}
      <nav className="fixed left-0 top-8 h-[calc(100%-2rem)] w-20 md:w-64 border-r-2 border-ink bg-white z-50">
        <div className="p-6 border-b-2 border-ink hidden md:block">
          <h1 className="text-4xl font-display leading-none tracking-tighter">
            GROWTH<span className="text-accent">.</span>AI
          </h1>
          <p className="text-[10px] font-mono opacity-40 mt-1 uppercase tracking-widest">Autonomous Growth Engine</p>
        </div>
        <div className="mt-8 space-y-2 px-2 md:px-4">
          {[
            { id: 'dashboard', icon: Activity, label: 'Dashboard' },
            { id: 'members', icon: Users, label: 'Community' },
            { id: 'email', icon: Mail, label: 'Outreach' },
            { id: 'workflows', icon: Database, label: 'Workflows' },
          ].map((item) => (
            <button
              key={item.id}
              onClick={() => setActiveTab(item.id as any)}
              className={`w-full flex items-center justify-center md:justify-start gap-4 p-4 transition-all duration-200 brutal-border-sm ${
                activeTab === item.id 
                  ? 'bg-accent text-white translate-x-[2px] translate-y-[2px] shadow-none' 
                  : 'bg-white hover:bg-accent/10'
              }`}
            >
              <item.icon size={20} strokeWidth={2.5} />
              <span className="hidden md:block font-display text-lg uppercase tracking-tight">{item.label}</span>
            </button>
          ))}
        </div>
      </nav>

      {/* Main Content */}
      <main className="pl-20 md:pl-64 min-h-screen pb-12">
        <div className="p-6 md:p-12 max-w-7xl mx-auto">
          <AnimatePresence mode="wait">
            {activeTab === 'dashboard' && (
              <motion.div
                key="dashboard"
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -20 }}
                className="space-y-12"
              >
                {/* Hero Section */}
                <header className="space-y-6">
                  <div className="flex items-center gap-4">
                    <div className="h-px flex-1 bg-ink/10" />
                    <span className="hardware-label">Operational Overview</span>
                    <div className="h-px flex-1 bg-ink/10" />
                  </div>
                  <h2 className="text-7xl md:text-9xl font-display uppercase leading-[0.8] tracking-tighter">
                    DOMINATE <br />
                    <span className="text-accent underline decoration-ink decoration-4 underline-offset-8">ENGAGEMENT</span>
                  </h2>
                </header>

                {/* Trigger Section */}
                <section className="brutal-card relative overflow-hidden group">
                  <div className="absolute -top-24 -right-24 w-64 h-64 bg-accent/5 rounded-full blur-3xl group-hover:bg-accent/10 transition-colors" />
                  
                  <div className="relative z-10">
                    <div className="flex items-center gap-4 mb-10">
                      <div className="w-14 h-14 bg-ink text-paper flex items-center justify-center brutal-border rotate-3">
                        <Video size={32} />
                      </div>
                      <div>
                        <h3 className="text-4xl font-display uppercase tracking-tight">Launch Pipeline</h3>
                        <p className="hardware-label opacity-50">Input source URL to begin autonomous processing</p>
                      </div>
                    </div>
                    
                    <div className="flex flex-col lg:flex-row gap-6">
                      <div className="flex-1 relative">
                        <div className="absolute left-6 top-1/2 -translate-y-1/2 text-ink/30">
                          <Search size={24} />
                        </div>
                        <input
                          type="text"
                          placeholder="PASTE YOUTUBE URL..."
                          value={youtubeUrl}
                          onChange={(e) => setYoutubeUrl(e.target.value)}
                          className="w-full bg-paper border-2 border-ink p-6 pl-16 text-2xl font-mono tracking-tighter focus:outline-none focus:bg-white transition-all placeholder:opacity-20 brutal-border-sm"
                        />
                      </div>
                      <button
                        onClick={startWorkflow}
                        disabled={isProcessing || !youtubeUrl}
                        className="brutal-btn text-3xl px-16 py-6 flex items-center justify-center gap-4 min-w-[320px] group/btn"
                      >
                        {isProcessing ? (
                          <>
                            <Loader2 className="animate-spin" size={32} />
                            <span>PROCESSING</span>
                          </>
                        ) : (
                          <>
                            <Play size={32} fill="currentColor" className="group-hover/btn:scale-110 transition-transform" />
                            <span>EXECUTE</span>
                          </>
                        )}
                      </button>
                    </div>
                  </div>
                </section>

                {/* Stats Grid */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
                  {[
                    { label: 'Community Size', value: members.length, icon: Users, color: 'bg-blue-400', trend: '+12%' },
                    { label: 'Active Pipelines', value: workflows.length, icon: Activity, color: 'bg-emerald-400', trend: 'OPTIMAL' },
                    { label: 'Total Outreach', value: workflows.filter(w => w.status === 'completed').length * members.length, icon: Mail, color: 'bg-accent', trend: 'SCALING' },
                  ].map((stat, i) => (
                    <motion.div
                      key={i}
                      whileHover={{ y: -8, rotate: i % 2 === 0 ? 1 : -1 }}
                      className="brutal-card group"
                    >
                      <div className="flex justify-between items-start mb-8">
                        <div className={`w-14 h-14 ${stat.color} flex items-center justify-center brutal-border group-hover:-rotate-12 transition-transform`}>
                          <stat.icon size={28} />
                        </div>
                        <span className="hardware-label text-[8px] border border-ink/20 px-2 py-1">{stat.trend}</span>
                      </div>
                      <p className="hardware-label opacity-40 mb-1">{stat.label}</p>
                      <p className="text-6xl font-display tracking-tighter leading-none">{stat.value}</p>
                    </motion.div>
                  ))}
                </div>
              </motion.div>
            )}

            {activeTab === 'members' && (
              <motion.div
                key="members"
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                className="space-y-12"
              >
                <div className="flex items-end justify-between border-b-4 border-ink pb-6">
                  <h3 className="text-7xl font-display uppercase tracking-tighter">Community <span className="text-accent">Database</span></h3>
                  <div className="text-right hidden md:block">
                    <p className="hardware-label">Total Records</p>
                    <p className="text-4xl font-display">{members.length.toString().padStart(3, '0')}</p>
                  </div>
                </div>
                
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-12">
                  <div className="lg:col-span-8 space-y-4">
                    {members.map((m, i) => (
                      <motion.div
                        key={m.id}
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: i * 0.03 }}
                        className="brutal-card flex flex-col md:flex-row justify-between items-center gap-6 hover:bg-accent/5"
                      >
                        <div className="flex items-center gap-6">
                          <div className="w-20 h-20 bg-hardware text-paper flex items-center justify-center font-display text-4xl brutal-border relative">
                            {m.name[0]}
                            <div className="absolute -bottom-1 -right-1 w-4 h-4 bg-accent border border-ink" />
                          </div>
                          <div>
                            <h4 className="text-2xl font-display uppercase tracking-tight">{m.name}</h4>
                            <p className="text-sm font-mono opacity-50">{m.email}</p>
                          </div>
                        </div>
                        <div className="flex items-center gap-3">
                          <div className="text-right">
                            <p className="hardware-label opacity-40">Interests</p>
                            <span className="text-sm font-bold uppercase tracking-widest">{m.interests || 'GENERAL'}</span>
                          </div>
                          <button 
                            onClick={() => handleSmartOutreach(m)}
                            title="Smart Outreach"
                            className="w-12 h-12 flex items-center justify-center brutal-border bg-accent text-white hover:bg-ink transition-all group/smart"
                          >
                            <Zap size={24} className="group-hover/smart:scale-110 transition-transform" />
                          </button>
                          <button 
                            onClick={() => { setActiveTab('email'); setNewEmail({ ...newEmail, to: m.email }); }}
                            className="w-12 h-12 flex items-center justify-center brutal-border bg-white hover:bg-ink hover:text-paper transition-all"
                          >
                            <ArrowRight size={24} />
                          </button>
                        </div>
                      </motion.div>
                    ))}
                    {members.length === 0 && (
                      <div className="brutal-border border-dashed border-4 p-32 text-center opacity-20">
                        <Users size={80} className="mx-auto mb-6" />
                        <p className="font-display text-4xl uppercase">Zero Records Detected</p>
                      </div>
                    )}
                  </div>

                  <div className="lg:col-span-4">
                    <div className="hardware-panel p-8 sticky top-24">
                      <div className="flex items-center gap-3 mb-10">
                        <Plus className="text-accent" />
                        <h4 className="text-3xl font-display uppercase">Add Entity</h4>
                      </div>
                      <form onSubmit={handleAddMember} className="space-y-8">
                        <div className="space-y-3">
                          <label className="hardware-label">Subject Name</label>
                          <input
                            type="text"
                            required
                            value={newMember.name}
                            onChange={(e) => setNewMember({ ...newMember, name: e.target.value })}
                            className="w-full bg-ink/50 border-2 border-ink/30 p-4 font-mono text-sm focus:border-accent focus:outline-none transition-colors"
                          />
                        </div>
                        <div className="space-y-3">
                          <label className="hardware-label">Communication Channel</label>
                          <input
                            type="email"
                            required
                            value={newMember.email}
                            onChange={(e) => setNewMember({ ...newMember, email: e.target.value })}
                            className="w-full bg-ink/50 border-2 border-ink/30 p-4 font-mono text-sm focus:border-accent focus:outline-none transition-colors"
                          />
                        </div>
                        <div className="space-y-3">
                          <label className="hardware-label">Interest Profile</label>
                          <input
                            type="text"
                            value={newMember.interests}
                            onChange={(e) => setNewMember({ ...newMember, interests: e.target.value })}
                            className="w-full bg-ink/50 border-2 border-ink/30 p-4 font-mono text-sm focus:border-accent focus:outline-none transition-colors"
                          />
                        </div>
                        <button type="submit" className="w-full brutal-btn text-2xl py-5">
                          Initialize
                        </button>
                      </form>
                    </div>
                  </div>
                </div>
              </motion.div>
            )}

            {activeTab === 'email' && (
              <motion.div
                key="email"
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -20 }}
                className="space-y-12"
              >
                <div className="flex items-end justify-between border-b-4 border-ink pb-6">
                  <h3 className="text-7xl font-display uppercase tracking-tighter">Outreach <span className="text-accent">Center</span></h3>
                  <div className="text-right hidden md:block">
                    <p className="hardware-label">Active Transmissions</p>
                    <p className="text-4xl font-display">LIVE</p>
                  </div>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-12 gap-12">
                  <div className="lg:col-span-4 space-y-6">
                    <div className="hardware-panel p-8">
                      <h4 className="text-2xl font-display uppercase mb-6 flex items-center gap-3">
                        <Users size={20} className="text-accent" />
                        Select Recipient
                      </h4>
                      <div className="space-y-2 max-h-[500px] overflow-y-auto pr-2 custom-scrollbar">
                        {members.map((m) => (
                          <button
                            key={m.id}
                            onClick={() => setNewEmail({ ...newEmail, to: m.email })}
                            className={`w-full text-left p-4 brutal-border-sm transition-all ${
                              newEmail.to === m.email ? 'bg-accent text-white' : 'bg-white hover:bg-accent/5'
                            }`}
                          >
                            <p className="font-display uppercase text-sm">{m.name}</p>
                            <p className="font-mono text-[10px] opacity-60">{m.email}</p>
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>

                  <div className="lg:col-span-8">
                    <div className="brutal-card space-y-8">
                      <div className="flex items-center justify-between mb-4">
                        <div className="flex items-center gap-4">
                          <div className="w-12 h-12 bg-ink text-paper flex items-center justify-center brutal-border">
                            <Mail size={24} />
                          </div>
                          <h4 className="text-3xl font-display uppercase">Compose Transmission</h4>
                        </div>
                        <button
                          onClick={handleAIGenerateManual}
                          disabled={isGeneratingAI || !newEmail.to}
                          className="flex items-center gap-2 px-4 py-2 brutal-border-sm bg-accent text-white hover:bg-ink transition-all text-xs font-bold uppercase"
                        >
                          {isGeneratingAI ? <Loader2 className="animate-spin" size={14} /> : <Zap size={14} />}
                          AI Personalize
                        </button>
                      </div>

                      <div className="space-y-6">
                        <div className="space-y-2">
                          <label className="hardware-label">Sender Address (From)</label>
                          <input
                            type="email"
                            value={newEmail.from}
                            onChange={(e) => setNewEmail({ ...newEmail, from: e.target.value })}
                            className="w-full bg-paper border-2 border-ink p-4 font-mono text-sm focus:outline-none focus:bg-white transition-all brutal-border-sm"
                            placeholder="SENDER EMAIL..."
                          />
                        </div>
                        <div className="space-y-2">
                          <label className="hardware-label">Recipient Address (To)</label>
                          <input
                            type="email"
                            value={newEmail.to}
                            onChange={(e) => setNewEmail({ ...newEmail, to: e.target.value })}
                            className="w-full bg-paper border-2 border-ink p-4 font-mono text-sm focus:outline-none focus:bg-white transition-all brutal-border-sm"
                            placeholder="SELECT FROM LIST OR TYPE..."
                          />
                        </div>
                        <div className="space-y-2">
                          <label className="hardware-label">Subject Line</label>
                          <input
                            type="text"
                            value={newEmail.subject}
                            onChange={(e) => setNewEmail({ ...newEmail, subject: e.target.value })}
                            className="w-full bg-paper border-2 border-ink p-4 font-mono text-sm focus:outline-none focus:bg-white transition-all brutal-border-sm"
                            placeholder="ENTER SUBJECT..."
                          />
                        </div>
                        <div className="space-y-2">
                          <label className="hardware-label">Message Payload</label>
                          <textarea
                            rows={8}
                            value={newEmail.body}
                            onChange={(e) => setNewEmail({ ...newEmail, body: e.target.value })}
                            className="w-full bg-paper border-2 border-ink p-4 font-mono text-sm focus:outline-none focus:bg-white transition-all brutal-border-sm resize-none"
                            placeholder="WRITE YOUR MESSAGE..."
                          />
                        </div>
                        <button
                          onClick={handleSendEmail}
                          disabled={!newEmail.to || !newEmail.subject || !newEmail.body || emailStatus === 'SENDING...'}
                          className="brutal-btn w-full text-3xl py-6 flex items-center justify-center gap-4 group"
                        >
                          <Mail size={32} className="group-hover:scale-110 transition-transform" />
                          <span>{emailStatus || 'SEND TRANSMISSION'}</span>
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              </motion.div>
            )}

            {activeTab === 'workflows' && (
              <motion.div
                key="workflows"
                initial={{ opacity: 0, scale: 1.05 }}
                animate={{ opacity: 1, scale: 1 }}
                className="space-y-12"
              >
                <div className="flex items-center gap-8">
                  <h3 className="text-7xl font-display uppercase tracking-tighter shrink-0">Pipeline <span className="text-accent">Logs</span></h3>
                  <div className="h-1 flex-1 bg-ink" />
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-12 gap-12">
                  <div className="lg:col-span-4 space-y-4 max-h-[800px] overflow-y-auto pr-2 custom-scrollbar">
                    {workflows.map((w) => (
                      <motion.div
                        key={w.id}
                        onClick={() => { setSelectedWorkflow(w); fetchLogs(w.id); }}
                        whileHover={{ x: 8 }}
                        className={`p-6 brutal-border-sm cursor-pointer transition-all relative group ${
                          selectedWorkflow?.id === w.id ? 'bg-hardware text-paper' : 'bg-white hover:bg-accent/5'
                        }`}
                      >
                        {selectedWorkflow?.id === w.id && (
                          <div className="absolute left-0 top-0 w-1 h-full bg-accent" />
                        )}
                        <div className="flex justify-between items-start mb-4">
                          <span className="hardware-label opacity-50">PROC_ID_{w.id.toString().padStart(4, '0')}</span>
                          <div className={`flex items-center gap-2 text-[10px] font-bold uppercase ${
                            w.status === 'completed' ? 'text-emerald-500' : 'text-accent'
                          }`}>
                            <div className={`w-1.5 h-1.5 rounded-full bg-current ${w.status !== 'completed' && 'animate-pulse'}`} />
                            {w.status}
                          </div>
                        </div>
                        <p className="text-sm font-mono truncate mb-3">{w.youtube_url}</p>
                        <div className="flex justify-between items-center">
                          <p className="hardware-label opacity-30">{new Date(w.created_at).toLocaleDateString()}</p>
                          <ArrowRight size={14} className="opacity-0 group-hover:opacity-100 transition-opacity" />
                        </div>
                      </motion.div>
                    ))}
                  </div>

                  <div className="lg:col-span-8">
                    <div className="hardware-panel min-h-[700px] flex flex-col">
                      {selectedWorkflow ? (
                        <div className="flex-1 flex flex-col">
                          <header className="p-8 border-b border-paper/10 bg-white/5">
                            <div className="flex justify-between items-center mb-4">
                              <span className="hardware-label">Data Inspection Module</span>
                              <span className="hardware-value opacity-50">{new Date(selectedWorkflow.created_at).toLocaleString()}</span>
                            </div>
                            <p className="text-3xl font-display break-all leading-none text-accent">{selectedWorkflow.youtube_url}</p>
                          </header>

                          <div className="flex-1 p-8 space-y-12 overflow-y-auto max-h-[600px]">
                            {/* Analysis Results */}
                            {selectedWorkflow.analysis && (
                              <div className="space-y-8">
                                <div className="flex items-center gap-4">
                                  <div className="w-10 h-10 bg-accent text-ink flex items-center justify-center brutal-border-sm">
                                    <Activity size={20} />
                                  </div>
                                  <h5 className="text-4xl font-display uppercase">AI Intelligence Output</h5>
                                </div>
                                
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                                  {(() => {
                                    try {
                                      const analysis = JSON.parse(selectedWorkflow.analysis);
                                      return (
                                        <>
                                          <div className="brutal-border-sm bg-white/5 p-6 space-y-4 md:col-span-2">
                                            <span className="hardware-label opacity-50">Transcription / Detailed Summary</span>
                                            <p className="text-sm leading-relaxed font-light whitespace-pre-wrap">{analysis.transcription || analysis.summary}</p>
                                          </div>
                                          {analysis.keyPoints && (
                                            <div className="brutal-border-sm bg-white/5 p-6 space-y-4 md:col-span-2">
                                              <span className="hardware-label opacity-50">Key Points & Takeaways</span>
                                              <ul className="space-y-2">
                                                {analysis.keyPoints.map((point: string, idx: number) => (
                                                  <li key={idx} className="flex gap-3 text-sm font-light">
                                                    <span className="text-accent font-bold">0{idx + 1}</span>
                                                    {point}
                                                  </li>
                                                ))}
                                              </ul>
                                            </div>
                                          )}
                                          <div className="brutal-border-sm bg-white/5 p-6 space-y-4">
                                            <span className="hardware-label opacity-50">Executive Summary</span>
                                            <p className="text-sm leading-relaxed font-light">{analysis.summary}</p>
                                          </div>
                                          <div className="brutal-border-sm bg-white/5 p-6 space-y-4">
                                            <span className="hardware-label opacity-50">Target Demographics</span>
                                            <p className="text-sm leading-relaxed font-light">{analysis.audienceInsights}</p>
                                          </div>
                                          <div className="brutal-border-sm bg-accent text-ink p-8 md:col-span-2 relative overflow-hidden">
                                            <div className="absolute top-0 right-0 p-2 opacity-20">
                                              <Mail size={64} />
                                            </div>
                                            <span className="hardware-label text-ink/60 mb-4 block">Generated Outreach Protocol</span>
                                            <p className="text-2xl font-display italic leading-tight">"{analysis.outreachTemplate}"</p>
                                          </div>
                                        </>
                                      );
                                    } catch {
                                      return (
                                        <div className="brutal-border-sm bg-white/5 p-6 md:col-span-2">
                                          <span className="hardware-label opacity-50">Raw Analysis Data</span>
                                          <p className="font-mono text-sm mt-4">{selectedWorkflow.analysis}</p>
                                        </div>
                                      );
                                    }
                                  })()}
                                </div>
                              </div>
                            )}

                            {/* Logs Terminal */}
                            <div className="space-y-6">
                              <div className="flex items-center justify-between border-b border-paper/10 pb-4">
                                <div className="flex items-center gap-3">
                                  <div className="w-2 h-2 rounded-full bg-accent animate-pulse" />
                                  <h5 className="hardware-label">Real-time Execution Logs</h5>
                                </div>
                                <span className="hardware-value opacity-30 text-[10px]">BUFFER_ACTIVE</span>
                              </div>
                              <div className="bg-black/40 p-6 font-mono text-[12px] h-80 overflow-y-auto brutal-border-sm border-paper/10">
                                {logs.map((log) => (
                                  <div key={log.id} className="flex gap-6 py-2 border-b border-paper/5 last:border-0 group">
                                    <span className="opacity-20 shrink-0 group-hover:opacity-50 transition-opacity">[{new Date(log.created_at).toLocaleTimeString()}]</span>
                                    <span className={`shrink-0 font-bold tracking-widest ${log.type === 'error' ? 'text-red-500' : 'text-accent'}`}>
                                      {log.type.toUpperCase()}
                                    </span>
                                    <span className="opacity-70 group-hover:opacity-100 transition-opacity">{log.message}</span>
                                  </div>
                                ))}
                                {logs.length === 0 && <p className="opacity-20 italic font-mono">Waiting for process initialization...</p>}
                              </div>
                            </div>
                          </div>
                        </div>
                      ) : (
                        <div className="h-full flex flex-col items-center justify-center text-center p-20 space-y-8">
                          <div className="w-32 h-32 bg-white/5 rounded-full flex items-center justify-center brutal-border-sm opacity-20">
                            <Database size={64} />
                          </div>
                          <div>
                            <p className="text-5xl font-display uppercase opacity-20">Awaiting Selection</p>
                            <p className="hardware-label opacity-10 mt-2">Choose a pipeline from the archive to begin inspection</p>
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </main>

      {/* Footer / Status Bar */}
      <footer className="fixed bottom-0 left-0 w-full h-8 border-t-2 border-ink bg-white flex items-center px-6 justify-between z-[100]">
        <div className="flex items-center gap-6">
          <span className="text-[9px] font-mono opacity-40 uppercase hidden md:block">CPU_LOAD: 0.04%</span>
          <span className="text-[9px] font-mono opacity-40 uppercase hidden md:block">MEM_USAGE: 124MB</span>
        </div>
        <div className="flex items-center gap-6">
          <span className="text-[9px] font-mono opacity-40 uppercase">ENV: PRODUCTION_ALPHA</span>
          <span className="text-[9px] font-mono font-bold text-accent uppercase">Growth.AI v1.0.4</span>
        </div>
      </footer>
    </div>
  );
}
