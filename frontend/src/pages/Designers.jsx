import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Link } from 'react-router-dom';
import { ArrowLeft, Star, Heart, Image as ImageIcon } from 'lucide-react';
import axios from 'axios';

export default function Designers() {
  const [designers, setDesigners] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000';

  useEffect(() => {
    let cancelled = false;
    const fetchDesigners = async () => {
      try {
        const response = await axios.get(`${API_URL}/api/designers`);
        if (!cancelled) {
          setDesigners(response.data.data || []);
        }
      } catch (err) {
        if (!cancelled) setError('Failed to load designers');
      } finally {
        if (!cancelled) setLoading(false);
      }
    };
    fetchDesigners();
    return () => { cancelled = true; };
  }, []);

  return (
    <div className="min-h-screen bg-background relative overflow-hidden py-12 px-6">
      <div className="absolute top-0 left-0 w-full h-96 bg-primary/10 rounded-b-full blur-3xl" />
      
      <div className="max-w-7xl mx-auto relative z-10">
        <Link to="/" className="inline-flex items-center text-muted-foreground hover:text-primary transition-colors mb-8">
          <ArrowLeft className="w-4 h-4 mr-2" /> Back to Home
        </Link>

        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          className="mb-12 text-center"
        >
          <h1 className="text-4xl lg:text-5xl font-extrabold tracking-tight mb-4 text-foreground">
            Our <span className="text-transparent bg-clip-text bg-gradient-to-r from-primary to-accent">Designers</span>
          </h1>
          <p className="text-xl text-muted-foreground max-w-2xl mx-auto">
            Browse through our network of vetted professionals and find the perfect match for your next project.
          </p>
        </motion.div>

        {loading ? (
          <div className="text-center py-12">Loading designers...</div>
        ) : error ? (
          <div className="text-center py-12 text-destructive">{error}</div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-8">
            {designers.map((designer, index) => (
              <motion.div 
                key={designer.designer_id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5, delay: index * 0.1 }}
                className="glass-card overflow-hidden group flex flex-col h-full"
              >
                <div className="relative h-64 overflow-hidden">
                  <img src={designer.portfolio_cover_url || designer.avatar_url || "https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&w=400&q=80"} alt={designer.name} className="w-full h-full object-cover transition duration-500 group-hover:scale-105" />
                  <button className="absolute top-4 right-4 p-2 bg-white/30 backdrop-blur-md rounded-full text-white hover:bg-white/50 transition">
                    <Heart className="w-5 h-5" />
                  </button>
                  <div className="absolute bottom-4 left-4 right-4 bg-black/60 backdrop-blur-md rounded-xl p-3 text-white flex gap-2 overflow-x-auto snap-x hide-scrollbar">
                    {(designer.portfolio || []).length > 0 ? (
                      designer.portfolio.slice(0, 3).map((p, i) => (
                        <div key={i} className="w-12 h-12 rounded-lg shrink-0 overflow-hidden snap-start shadow-md border border-white/20">
                          <img src={p.image_url} alt="Portfolio thumbnail" className="w-full h-full object-cover" />
                        </div>
                      ))
                    ) : (
                      <div className="text-xs flex items-center text-white/70"><ImageIcon className="w-4 h-4 mr-1"/> No portfolio items</div>
                    )}
                  </div>
                </div>
                <div className="p-6 flex-grow flex flex-col">
                  <div className="flex justify-between items-start mb-2">
                    <h3 className="text-xl font-bold text-foreground">{designer.name}</h3>
                    <div className="flex items-center gap-1 bg-primary/10 px-2 py-1 rounded-md text-primary text-sm font-medium">
                      <Star className="w-4 h-4 fill-primary" /> {designer.rating || 'New'}
                    </div>
                  </div>
                  <p className="text-muted-foreground text-sm mb-4 line-clamp-2">{designer.specialization || designer.bio || "Interior Designer"}</p>
                  
                  <div className="mt-auto">
                    <div className="flex justify-between text-sm mb-4 pb-4 border-b border-border">
                      <span className="text-muted-foreground">Hourly Rate</span>
                      <span className="font-semibold">${designer.hourly_rate || '50'}/hr</span>
                    </div>
                    <Link to={`/designers/${designer.designer_id}`} className="w-full inline-block text-center py-3 bg-secondary/10 text-secondary hover:bg-secondary hover:text-white font-medium rounded-lg transition">
                      View Full Profile
                    </Link>
                  </div>
                </div>
              </motion.div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
