import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Calendar, Clock, MapPin, User, CheckCircle, XCircle } from 'lucide-react';
import axios from 'axios';

export default function DesignerDashboard() {
  const [appointments, setAppointments] = useState([]);
  const [stats, setStats] = useState({ pending: 0, confirmed: 0, completed: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000';
  const token = localStorage.getItem('token');
  const user = JSON.parse(localStorage.getItem('user') || '{}');

  useEffect(() => {
    if (user.role !== 'designer') {
      window.location.href = '/';
      return;
    }

    const fetchData = async () => {
      try {
        const [dashRes, apptRes] = await Promise.all([
          axios.get(`${API_URL}/api/designers/me/dashboard`, { headers: { Authorization: `Bearer ${token}` } }),
          axios.get(`${API_URL}/api/designers/me/appointments`, { headers: { Authorization: `Bearer ${token}` } })
        ]);
        
        setStats(dashRes.data.data.stats);
        setAppointments(apptRes.data.data);
      } catch (err) {
        setError('Failed to load dashboard data');
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, [token, user.role]);

  const handleStatusChange = async (id, action) => {
    try {
      await axios.patch(`${API_URL}/api/designers/me/appointments/${id}/${action}`, {}, {
        headers: { Authorization: `Bearer ${token}` }
      });
      // Refresh
      const apptRes = await axios.get(`${API_URL}/api/designers/me/appointments`, { headers: { Authorization: `Bearer ${token}` } });
      setAppointments(apptRes.data.data);
    } catch (err) {
      alert('Failed to update status');
    }
  };

  if (loading) return <div className="min-h-screen flex items-center justify-center">Loading Dashboard...</div>;
  if (error) return <div className="min-h-screen flex items-center justify-center text-red-500">{error}</div>;

  return (
    <div className="min-h-screen bg-background p-6 lg:p-12">
      <div className="max-w-7xl mx-auto">
        <div className="flex items-center justify-between mb-8">
          <h1 className="text-3xl font-bold">Designer Dashboard</h1>
          <div className="text-muted-foreground">Welcome back, {user.name}</div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-12">
          <div className="glass-card p-6 flex flex-col justify-center items-center">
            <div className="text-4xl font-bold text-primary mb-2">{stats.pending || 0}</div>
            <div className="text-muted-foreground">Pending Requests</div>
          </div>
          <div className="glass-card p-6 flex flex-col justify-center items-center">
            <div className="text-4xl font-bold text-accent mb-2">{stats.confirmed || 0}</div>
            <div className="text-muted-foreground">Upcoming Consultations</div>
          </div>
          <div className="glass-card p-6 flex flex-col justify-center items-center">
            <div className="text-4xl font-bold text-secondary mb-2">{stats.completed || 0}</div>
            <div className="text-muted-foreground">Completed</div>
          </div>
        </div>

        <h2 className="text-2xl font-bold mb-6">Your Bookings</h2>
        
        {appointments.length === 0 ? (
          <div className="glass-card p-12 text-center text-muted-foreground">
            No bookings yet. When clients book you, they will appear here!
          </div>
        ) : (
          <div className="grid gap-6">
            {appointments.map(apt => (
              <motion.div key={apt.id} initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="glass-card p-6 flex flex-col md:flex-row gap-6 items-start md:items-center justify-between">
                <div>
                  <div className="flex items-center gap-3 mb-2">
                    <span className={`px-3 py-1 rounded-full text-xs font-bold uppercase
                      ${apt.status === 'pending' ? 'bg-yellow-500/20 text-yellow-500' : ''}
                      ${apt.status === 'confirmed' ? 'bg-blue-500/20 text-blue-500' : ''}
                      ${apt.status === 'completed' ? 'bg-green-500/20 text-green-500' : ''}
                      ${apt.status === 'cancelled' ? 'bg-red-500/20 text-red-500' : ''}
                    `}>
                      {apt.status}
                    </span>
                    <span className="font-semibold text-lg">{apt.room_type} Design</span>
                  </div>
                  
                  <div className="space-y-2 text-sm text-muted-foreground mb-4">
                    <div className="flex items-center gap-2"><User className="w-4 h-4"/> Client: <strong className="text-foreground">{apt.user_name} ({apt.user_email})</strong></div>
                    <div className="flex items-center gap-2"><Calendar className="w-4 h-4"/> Date: {new Date(apt.appointment_date).toLocaleDateString()}</div>
                    <div className="flex items-center gap-2"><MapPin className="w-4 h-4"/> Type: {apt.consultation_type === 'video' ? 'Video Call' : 'In Person'}</div>
                  </div>
                  
                  {apt.notes && (
                    <div className="bg-background/50 p-3 rounded-lg text-sm italic border border-border">
                      "{apt.notes}"
                    </div>
                  )}
                </div>

                <div className="flex flex-col gap-3 min-w-[140px]">
                  {apt.status === 'pending' && (
                    <>
                      <button onClick={() => handleStatusChange(apt.id, 'accept')} className="px-4 py-2 bg-green-500 text-white rounded-lg flex items-center justify-center gap-2 hover:bg-green-600 transition"><CheckCircle className="w-4 h-4"/> Accept</button>
                      <button onClick={() => handleStatusChange(apt.id, 'reject')} className="px-4 py-2 bg-red-500/10 text-red-500 rounded-lg flex items-center justify-center gap-2 hover:bg-red-500/20 transition"><XCircle className="w-4 h-4"/> Reject</button>
                    </>
                  )}
                  {apt.status === 'confirmed' && (
                    <>
                      <button className="px-4 py-2 bg-primary text-primary-foreground rounded-lg flex items-center justify-center hover:bg-primary/90 transition">Join Video Call</button>
                      <button onClick={() => handleStatusChange(apt.id, 'complete')} className="px-4 py-2 bg-background border border-border text-foreground rounded-lg flex items-center justify-center hover:bg-accent/10 hover:text-accent transition">Mark Complete</button>
                    </>
                  )}
                </div>
              </motion.div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
