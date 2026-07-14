import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { Link, useLocation } from 'react-router-dom';
import { Calendar, Clock, User, ArrowLeft } from 'lucide-react';
import axios from 'axios';

export default function Consultation() {
  const { search } = useLocation();
  const params = new URLSearchParams(search);
  const designerId = params.get('designerId');

  const [designerName, setDesignerName] = useState(null);
  const [designers, setDesigners] = useState([]);
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState({
    roomType: 'Living Room',
    date: '',
    notes: '',
    selectedDesignerId: ''
  });
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000';
  const userToken = localStorage.getItem('token');

  useEffect(() => {
    let cancelled = false;
    const fetchDesigner = async () => {
      if (!designerId) {
        try {
          const res = await axios.get(`${API_URL}/api/designers`);
          if (!cancelled) setDesigners(res.data.data || []);
        } catch (err) {
          console.error("Failed to fetch designers", err);
        }
        return;
      }
      try {
        const res = await axios.get(`${API_URL}/api/designers/${designerId}`);
        if (!cancelled) setDesignerName(res.data.data?.designer?.display_name || res.data.data?.designer?.name || res.data.designer?.display_name || res.data.designer?.name || null);
      } catch (err) {
        // ignore silently – designer name is optional
      }
    };
    fetchDesigner();
    return () => { cancelled = true; };
  }, [designerId]);

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    if (!userToken) {
      setError('Please log in to book a consultation');
      setTimeout(() => window.location.href = '/login', 1500);
      return;
    }

    const finalDesignerId = designerId || formData.selectedDesignerId;

    if (!finalDesignerId) {
      setError('Please select a designer');
      return;
    }

    if (!formData.date) {
      setError('Please select a date');
      return;
    }

    try {
      setLoading(true);

      const response = await axios.post(
        `${API_URL}/api/appointments`,
        {
          designer_id: parseInt(finalDesignerId),
          appointment_date: formData.date,
          room_type: formData.roomType,
          notes: formData.notes,
          user_notes: formData.notes,
          consultation_type: 'video'
        },
        {
          headers: { Authorization: `Bearer ${userToken}` }
        }
      );

      setSuccess('✅ Booking confirmed! Redirecting to your appointments...');
      setTimeout(() => {
        window.location.href = '/orders';
      }, 2000);
    } catch (err) {
      console.error('Booking error:', err);
      setError(err.response?.data?.message || 'Failed to book appointment. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-background relative overflow-hidden flex items-center justify-center p-6">
      <div className="absolute top-[-10%] right-[-10%] w-96 h-96 bg-primary/20 rounded-full blur-3xl" />
      <div className="absolute bottom-[-10%] left-[-10%] w-96 h-96 bg-accent/20 rounded-full blur-3xl" />

      <motion.div 
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.5 }}
        className="w-full max-w-4xl glass-card p-8 md:p-12 relative z-10"
      >
        <Link to="/" className="inline-flex items-center text-muted-foreground hover:text-primary transition-colors mb-8">
          <ArrowLeft className="w-4 h-4 mr-2" /> Back to Home
        </Link>

        <div className="grid md:grid-cols-2 gap-12">
          <div>
            <h1 className="text-4xl font-extrabold tracking-tight mb-4 text-foreground">
              Book a <span className="text-transparent bg-clip-text bg-gradient-to-r from-primary to-accent">Consultation</span>
            </h1>
            <p className="text-muted-foreground text-lg mb-8">
              Schedule a 1-on-1 session with our expert interior designers to bring your dream space to life.
            </p>

            <div className="space-y-6">
              <div className="flex items-start gap-4">
                <div className="w-12 h-12 rounded-2xl bg-primary/10 flex items-center justify-center shrink-0">
                  <User className="w-6 h-6 text-primary" />
                </div>
                <div>
                  <h3 className="font-bold text-foreground">Personalized Match</h3>
                  <p className="text-muted-foreground text-sm">We'll connect you with a designer whose style matches yours.</p>
                </div>
              </div>
              <div className="flex items-start gap-4">
                <div className="w-12 h-12 rounded-2xl bg-accent/10 flex items-center justify-center shrink-0">
                  <Calendar className="w-6 h-6 text-accent" />
                </div>
                <div>
                  <h3 className="font-bold text-foreground">Flexible Scheduling</h3>
                  <p className="text-muted-foreground text-sm">Pick a time that works best for your busy schedule.</p>
                </div>
              </div>
              <div className="flex items-start gap-4">
                <div className="w-12 h-12 rounded-2xl bg-secondary/10 flex items-center justify-center shrink-0">
                  <Clock className="w-6 h-6 text-secondary" />
                </div>
                <div>
                  <h3 className="font-bold text-foreground">45-Minute Session</h3>
                  <p className="text-muted-foreground text-sm">Comprehensive review of your space and style goals.</p>
                </div>
              </div>
            </div>
          </div>

          <div className="glass p-6 rounded-2xl border border-white/20">
            <h2 className="text-xl font-bold mb-6 text-foreground">Select Details</h2>
            
            {error && (
              <div className="mb-4 p-3 bg-red-500/10 border border-red-500 rounded-lg text-red-500 text-sm">
                {error}
              </div>
            )}
            
            {success && (
              <div className="mb-4 p-3 bg-green-500/10 border border-green-500 rounded-lg text-green-500 text-sm">
                {success}
              </div>
            )}
            
            <form className="space-y-4" onSubmit={handleSubmit}>
              <div>
                <label className="block text-sm font-medium mb-1 text-muted-foreground">Room Type</label>
                <select 
                  name="roomType"
                  value={formData.roomType}
                  onChange={handleInputChange}
                  className="w-full px-4 py-3 rounded-lg bg-background border border-border focus:ring-2 focus:ring-primary focus:outline-none transition"
                >
                  <option>Living Room</option>
                  <option>Bedroom</option>
                  <option>Kitchen</option>
                  <option>Home Office</option>
                  <option>Bathroom</option>
                  <option>Dining Room</option>
                </select>
              </div>
              {!designerId && (
                <div>
                  <label className="block text-sm font-medium mb-1 text-muted-foreground">Select Designer</label>
                  <select 
                    name="selectedDesignerId"
                    value={formData.selectedDesignerId}
                    onChange={handleInputChange}
                    className="w-full px-4 py-3 rounded-lg bg-background border border-border focus:ring-2 focus:ring-primary focus:outline-none transition"
                  >
                    <option value="">-- Choose a Designer --</option>
                    {designers.map(d => (
                      <option key={d.designer_id} value={d.designer_id}>{d.name} ({d.rating || 'New'})</option>
                    ))}
                  </select>
                </div>
              )}
              <div>
                <label className="block text-sm font-medium mb-1 text-muted-foreground">Preferred Date</label>
                <input 
                  type="date"
                  name="date"
                  value={formData.date}
                  onChange={handleInputChange}
                  required
                  className="w-full px-4 py-3 rounded-lg bg-background border border-border focus:ring-2 focus:ring-primary focus:outline-none transition" 
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1 text-muted-foreground">Additional Notes</label>
                <textarea 
                  name="notes"
                  rows="3" 
                  placeholder="Tell us about your project..."
                  value={formData.notes}
                  onChange={handleInputChange}
                  className="w-full px-4 py-3 rounded-lg bg-background border border-border focus:ring-2 focus:ring-primary focus:outline-none transition resize-none"
                />
              </div>
              {designerName && <div className="text-sm text-muted-foreground">Booking with: <strong className="text-foreground">{designerName}</strong></div>}
              <button 
                type="submit"
                disabled={loading}
                className="w-full py-4 bg-primary text-primary-foreground font-bold rounded-lg hover:bg-primary/90 disabled:bg-primary/50 disabled:cursor-not-allowed shadow-lg shadow-primary/30 transition transform hover:-translate-y-1"
              >
                {loading ? 'Processing...' : 'Confirm Booking'}
              </button>
            </form>
          </div>
        </div>
      </motion.div>
    </div>
  );
}
