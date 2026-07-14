import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { Upload, Image as ImageIcon, Sparkles, Loader2, ArrowRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import axios from 'axios';

export default function AIStyleMatch() {
  const [file, setFile] = useState(null);
  const [preview, setPreview] = useState(null);
  const [roomType, setRoomType] = useState('Living Room');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');

  const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000';
  const userToken = localStorage.getItem('token');

  const handleFileChange = (e) => {
    const selected = e.target.files[0];
    if (selected) {
      setFile(selected);
      const reader = new FileReader();
      reader.onloadend = () => setPreview(reader.result);
      reader.readAsDataURL(selected);
      setResult(null);
      setError('');
    }
  };

  const handleAnalyze = async () => {
    if (!file) {
      setError('Please upload an image of your room first.');
      return;
    }
    if (!userToken) {
      setError('Please log in to use the AI Style Match.');
      return;
    }

    setLoading(true);
    setError('');

    const formData = new FormData();
    formData.append('room_image', file);
    formData.append('room_type', roomType);

    try {
      const response = await axios.post(`${API_URL}/api/recommendations/analyze`, formData, {
        headers: {
          'Content-Type': 'multipart/form-data',
          Authorization: `Bearer ${userToken}`,
        },
      });
      
      // Artificial delay to simulate AI thinking for dramatic effect
      setTimeout(() => {
        setResult(response.data.data);
        setLoading(false);
      }, 2500);

    } catch (err) {
      console.error(err);
      setError('Failed to analyze image. Please try again.');
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-background relative overflow-hidden py-12 px-6">
      <div className="absolute top-[-10%] left-[-10%] w-96 h-96 bg-primary/20 rounded-full blur-3xl" />
      <div className="absolute bottom-[-10%] right-[-10%] w-96 h-96 bg-accent/20 rounded-full blur-3xl" />

      <div className="max-w-6xl mx-auto relative z-10">
        <div className="text-center mb-12">
          <h1 className="text-4xl md:text-5xl font-extrabold tracking-tight mb-4 text-foreground flex items-center justify-center gap-3">
            <Sparkles className="w-10 h-10 text-accent" />
            AI <span className="text-transparent bg-clip-text bg-gradient-to-r from-primary to-accent">Style Match</span>
          </h1>
          <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
            Upload a photo of your space and let our AI engine analyze the layout, lighting, and structure to suggest the perfect design style and color palette.
          </p>
        </div>

        <div className="grid lg:grid-cols-2 gap-12">
          {/* Upload Section */}
          <motion.div 
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            className="glass-card p-8 rounded-3xl"
          >
            <h2 className="text-2xl font-bold mb-6 flex items-center gap-2">
              <ImageIcon className="text-primary w-6 h-6" /> Your Space
            </h2>

            <div className="mb-6">
              <label className="block text-sm font-medium mb-2 text-muted-foreground">Select Room Type</label>
              <select 
                value={roomType}
                onChange={(e) => setRoomType(e.target.value)}
                className="w-full px-4 py-3 rounded-xl bg-background/50 border border-border focus:ring-2 focus:ring-primary focus:outline-none transition"
              >
                <option>Living Room</option>
                <option>Bedroom</option>
                <option>Kitchen</option>
                <option>Home Office</option>
                <option>Bathroom</option>
                <option>Dining Room</option>
              </select>
            </div>

            <div className="border-2 border-dashed border-border hover:border-primary/50 transition-colors rounded-2xl p-8 text-center relative bg-background/30 group">
              <input 
                type="file" 
                accept="image/*" 
                onChange={handleFileChange}
                className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-10" 
              />
              
              {preview ? (
                <div className="relative aspect-video rounded-xl overflow-hidden">
                  <img src={preview} alt="Room preview" className="w-full h-full object-cover" />
                  <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition flex items-center justify-center">
                    <span className="text-white font-medium bg-black/50 px-4 py-2 rounded-lg">Change Photo</span>
                  </div>
                </div>
              ) : (
                <div className="py-12">
                  <Upload className="w-12 h-12 text-muted-foreground mx-auto mb-4 group-hover:text-primary transition-colors" />
                  <p className="font-medium text-foreground mb-1">Drag & drop your room photo</p>
                  <p className="text-sm text-muted-foreground">or click to browse from your device</p>
                </div>
              )}
            </div>

            {error && (
              <div className="mt-4 p-4 bg-destructive/10 text-destructive rounded-xl text-sm font-medium">
                {error}
              </div>
            )}

            <button 
              onClick={handleAnalyze}
              disabled={loading || !file}
              className="w-full mt-8 py-4 bg-primary text-primary-foreground font-bold rounded-xl hover:bg-primary/90 disabled:opacity-50 disabled:cursor-not-allowed shadow-xl shadow-primary/30 transition flex justify-center items-center gap-2 text-lg"
            >
              {loading ? (
                <><Loader2 className="w-6 h-6 animate-spin" /> Analyzing Photo...</>
              ) : (
                <><Sparkles className="w-6 h-6" /> Generate AI Match</>
              )}
            </button>
          </motion.div>

          {/* Result Section */}
          <motion.div 
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            className="flex flex-col"
          >
            {result ? (
              <div className="glass-card p-8 rounded-3xl h-full flex flex-col relative overflow-hidden">
                <div className="absolute top-0 right-0 p-4 bg-primary/10 text-primary font-bold rounded-bl-2xl">
                  {result.confidenceScore}% Match
                </div>
                
                <h2 className="text-3xl font-bold mb-2 text-foreground">{result.suggestedStyle}</h2>
                <p className="text-muted-foreground mb-8 italic">"{result.analysis}"</p>

                <div className="space-y-8 flex-grow">
                  <div>
                    <h3 className="font-semibold text-lg mb-3">Suggested Color Palette</h3>
                    <div className="flex gap-4">
                      {result.colorPalette.map((color, i) => (
                        <div key={i} className="flex flex-col items-center gap-2">
                          <div 
                            className="w-16 h-16 rounded-full shadow-inner border border-white/10" 
                            style={{ backgroundColor: color }}
                          />
                          <span className="text-xs font-mono text-muted-foreground uppercase">{color}</span>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div>
                    <h3 className="font-semibold text-lg mb-2">Key Elements</h3>
                    <ul className="space-y-3">
                      <li className="flex gap-3 text-muted-foreground bg-background/50 p-3 rounded-lg">
                        <span className="font-bold text-foreground">Furniture:</span> {result.furnitureSuggestions}
                      </li>
                      <li className="flex gap-3 text-muted-foreground bg-background/50 p-3 rounded-lg">
                        <span className="font-bold text-foreground">Lighting:</span> {result.lightingSuggestions}
                      </li>
                    </ul>
                  </div>
                </div>

                <div className="mt-8 pt-8 border-t border-border flex flex-col sm:flex-row gap-4">
                  <Link to="/products" className="flex-1 py-3 bg-secondary text-secondary-foreground text-center font-bold rounded-xl hover:bg-secondary/90 transition">
                    Shop This Style
                  </Link>
                  <Link to={`/consultation?style=${encodeURIComponent(result.suggestedStyle)}`} className="flex-1 py-3 bg-primary text-primary-foreground text-center font-bold rounded-xl hover:bg-primary/90 transition flex items-center justify-center gap-2">
                    Book Designer <ArrowRight className="w-4 h-4" />
                  </Link>
                </div>
              </div>
            ) : (
              <div className="glass-card p-8 rounded-3xl h-full flex flex-col items-center justify-center text-center opacity-60 border-dashed border-2 border-border">
                <Sparkles className="w-16 h-16 text-muted-foreground mb-6" />
                <h3 className="text-xl font-bold mb-2">Awaiting Image Analysis</h3>
                <p className="text-muted-foreground max-w-md">
                  Upload a photo of your room on the left, and our AI will generate a personalized design profile right here.
                </p>
              </div>
            )}
          </motion.div>
        </div>
      </div>
    </div>
  );
}
