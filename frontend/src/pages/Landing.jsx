import React from 'react';
import { ArrowRight, Star, Quote, Sparkles } from 'lucide-react';
import { motion } from 'framer-motion';
import { Link } from 'react-router-dom';

export default function Landing() {
  const userToken = localStorage.getItem('token');
  const user = JSON.parse(localStorage.getItem('user') || 'null');

  const handleLogout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    window.location.reload();
  };

  return (
    <div className="relative overflow-hidden bg-background">
      {/* Background decorations */}
      <div className="absolute top-[-10%] left-[-10%] w-96 h-96 bg-primary/20 rounded-full blur-3xl" />
      <div className="absolute bottom-[-10%] right-[-10%] w-96 h-96 bg-accent/20 rounded-full blur-3xl" />
      
      {/* Navigation */}
      <nav className="relative z-10 glass sticky top-0 px-6 py-4 flex items-center justify-between">
        <div className="text-2xl font-bold text-primary tracking-tight">InteriorHub <span className="text-accent">AI</span></div>
        <div className="flex gap-4 items-center">
          {userToken ? (
            <>
              <span className="text-sm font-medium mr-2">Hello, {user?.name?.split(' ')[0] || 'User'}</span>
              <Link to="/orders" className="px-4 py-2 rounded-lg font-medium text-foreground hover:bg-slate-100 dark:hover:bg-slate-800 transition flex items-center justify-center">My Dashboard</Link>
              <button onClick={handleLogout} className="px-4 py-2 bg-destructive/10 text-destructive rounded-lg font-medium hover:bg-destructive/20 transition flex items-center justify-center">Logout</button>
            </>
          ) : (
            <>
              <Link to="/login" className="px-4 py-2 rounded-lg font-medium text-foreground hover:bg-slate-100 dark:hover:bg-slate-800 transition flex items-center justify-center">Log In</Link>
              <Link to="/signup" className="px-4 py-2 bg-primary text-primary-foreground rounded-lg font-medium hover:bg-primary/90 shadow-lg shadow-primary/30 transition flex items-center justify-center">Get Started</Link>
            </>
          )}
        </div>
      </nav>

      {/* Hero Section */}
      <main className="relative z-10 px-6 py-20 max-w-7xl mx-auto flex flex-col lg:flex-row items-center gap-12">
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8 }}
          className="flex-1 space-y-8"
        >
          <h1 className="text-5xl lg:text-7xl font-extrabold leading-tight tracking-tight">
            Design your dream space with <span className="text-transparent bg-clip-text bg-gradient-to-r from-primary to-accent">AI precision</span>.
          </h1>
          <p className="text-xl text-muted-foreground max-w-xl">
            Connect with professional interior designers, get instant AI recommendations, and shop curated furniture all in one place.
          </p>
            <div className="flex flex-col sm:flex-row gap-4 mt-12 justify-center items-center">
              <Link to="/ai-style-match" className="px-8 py-4 bg-accent text-accent-foreground rounded-xl font-bold text-lg hover:bg-accent/90 shadow-xl shadow-accent/30 hover:-translate-y-1 transition transform duration-200 flex items-center justify-center gap-2">
                <Sparkles className="w-5 h-5" /> Try AI Style Match
              </Link>
              <Link to="/consultation" className="px-8 py-4 bg-primary text-primary-foreground rounded-xl font-bold text-lg hover:bg-primary/90 shadow-xl shadow-primary/30 hover:-translate-y-1 transition transform duration-200">
                Book a Consultation
              </Link>
              <Link to="/designers" className="px-8 py-4 bg-background/50 backdrop-blur border border-white/20 text-foreground rounded-xl font-bold text-lg hover:bg-background/80 transition flex items-center gap-2 group">
                View Designers <ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
              </Link>
            </div>
        </motion.div>
        
        <motion.div 
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.8, delay: 0.2 }}
          className="flex-1 relative w-full"
        >
          <div className="relative w-full aspect-square max-w-lg mx-auto glass-card p-4 overflow-hidden group shadow-2xl">
            <img 
              src="https://images.unsplash.com/photo-1600210492486-724fe5c67fb0?auto=format&fit=crop&w=800&q=80" 
              alt="Modern Living Room" 
              className="w-full h-full object-cover rounded-xl group-hover:scale-105 transition duration-700"
            />
            
            {/* Floating Glass UI Element */}
            <motion.div 
              initial={{ y: 20, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              transition={{ delay: 1 }}
              className="absolute bottom-8 right-8 glass px-6 py-4 rounded-xl flex items-center gap-4 shadow-xl"
            >
              <div className="w-12 h-12 bg-accent/20 rounded-full flex items-center justify-center">
                <span className="text-2xl">✨</span>
              </div>
              <div>
                <div className="text-sm font-bold text-foreground">AI Style Match</div>
                <div className="text-xs text-muted-foreground">Contemporary Minimalist</div>
              </div>
            </motion.div>
          </div>
        </motion.div>
      </main>
    </div>
  );
}
