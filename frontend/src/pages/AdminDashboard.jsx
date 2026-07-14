import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Users, Palette, Calendar, TrendingUp, ShieldCheck } from 'lucide-react';
import axios from 'axios';

export default function AdminDashboard() {
  const [stats, setStats] = useState({ totalUsers: 0, totalDesigners: 0, totalAppointments: 0 });
  const [dealings, setDealings] = useState([]);
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [activeTab, setActiveTab] = useState('dealings');

  const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000';
  const token = localStorage.getItem('token');
  const user = JSON.parse(localStorage.getItem('user') || '{}');

  useEffect(() => {
    if (user.role !== 'admin') {
      window.location.href = '/';
      return;
    }

    const fetchData = async () => {
      try {
        const [dashRes, usersRes] = await Promise.all([
          axios.get(`${API_URL}/api/admin/dashboard`, { headers: { Authorization: `Bearer ${token}` } }),
          axios.get(`${API_URL}/api/admin/users`, { headers: { Authorization: `Bearer ${token}` } })
        ]);
        
        setStats(dashRes.data.stats);
        setDealings(dashRes.data.dealings);
        setUsers(usersRes.data.data);
      } catch (err) {
        setError('Failed to load admin data');
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, [token, user.role]);

  if (loading) return <div className="min-h-screen flex items-center justify-center">Loading Admin Dashboard...</div>;
  if (error) return <div className="min-h-screen flex items-center justify-center text-red-500">{error}</div>;

  return (
    <div className="min-h-screen bg-background p-6 lg:p-12">
      <div className="max-w-7xl mx-auto relative z-10">
        
        <div className="flex items-center gap-3 mb-8">
          <ShieldCheck className="w-10 h-10 text-primary" />
          <div>
            <h1 className="text-3xl font-bold">Admin Dashboard</h1>
            <div className="text-muted-foreground">Platform Overview & Management</div>
          </div>
        </div>

        {/* Stats Grid */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-12">
          <div className="glass-card p-6 flex items-center gap-4 border-l-4 border-primary">
            <div className="w-12 h-12 bg-primary/10 rounded-full flex items-center justify-center shrink-0">
              <Users className="w-6 h-6 text-primary" />
            </div>
            <div>
              <div className="text-2xl font-bold">{stats.totalUsers}</div>
              <div className="text-muted-foreground text-sm">Total Customers</div>
            </div>
          </div>
          <div className="glass-card p-6 flex items-center gap-4 border-l-4 border-accent">
            <div className="w-12 h-12 bg-accent/10 rounded-full flex items-center justify-center shrink-0">
              <Palette className="w-6 h-6 text-accent" />
            </div>
            <div>
              <div className="text-2xl font-bold">{stats.totalDesigners}</div>
              <div className="text-muted-foreground text-sm">Active Designers</div>
            </div>
          </div>
          <div className="glass-card p-6 flex items-center gap-4 border-l-4 border-secondary">
            <div className="w-12 h-12 bg-secondary/10 rounded-full flex items-center justify-center shrink-0">
              <Calendar className="w-6 h-6 text-secondary" />
            </div>
            <div>
              <div className="text-2xl font-bold">{stats.totalAppointments}</div>
              <div className="text-muted-foreground text-sm">Total Bookings</div>
            </div>
          </div>
          <div className="glass-card p-6 flex items-center gap-4 border-l-4 border-green-500">
            <div className="w-12 h-12 bg-green-500/10 rounded-full flex items-center justify-center shrink-0">
              <TrendingUp className="w-6 h-6 text-green-500" />
            </div>
            <div>
              <div className="text-2xl font-bold">${dealings.reduce((sum, d) => sum + (Number(d.fee) || 50), 0)}</div>
              <div className="text-muted-foreground text-sm">Estimated Platform Volume</div>
            </div>
          </div>
        </div>

        <div className="flex gap-4 mb-6">
          <button 
            onClick={() => setActiveTab('dealings')}
            className={`px-6 py-2 rounded-lg font-bold transition ${activeTab === 'dealings' ? 'bg-primary text-primary-foreground shadow-lg' : 'bg-background border border-border hover:bg-white/5'}`}
          >
            Platform Dealings
          </button>
          <button 
            onClick={() => setActiveTab('users')}
            className={`px-6 py-2 rounded-lg font-bold transition ${activeTab === 'users' ? 'bg-primary text-primary-foreground shadow-lg' : 'bg-background border border-border hover:bg-white/5'}`}
          >
            User Directory
          </button>
        </div>

        {activeTab === 'dealings' && (
          <div className="glass-card overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-white/10 bg-black/20">
                    <th className="p-4 font-semibold text-muted-foreground">ID</th>
                    <th className="p-4 font-semibold text-muted-foreground">Date</th>
                    <th className="p-4 font-semibold text-muted-foreground">Customer</th>
                    <th className="p-4 font-semibold text-muted-foreground">Designer</th>
                    <th className="p-4 font-semibold text-muted-foreground">Project</th>
                    <th className="p-4 font-semibold text-muted-foreground">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {dealings.length === 0 ? (
                    <tr><td colSpan="6" className="p-8 text-center text-muted-foreground">No dealings recorded yet.</td></tr>
                  ) : dealings.map(d => (
                    <tr key={d.appointment_id} className="border-b border-white/5 hover:bg-white/5 transition">
                      <td className="p-4 font-mono text-sm">#{d.appointment_id}</td>
                      <td className="p-4">{new Date(d.appointment_date).toLocaleDateString()}</td>
                      <td className="p-4">
                        <div className="font-medium">{d.customer_name}</div>
                        <div className="text-xs text-muted-foreground">{d.customer_email}</div>
                      </td>
                      <td className="p-4">
                        <div className="font-medium">{d.designer_name}</div>
                        <div className="text-xs text-muted-foreground">{d.designer_email}</div>
                      </td>
                      <td className="p-4">{d.room_type}</td>
                      <td className="p-4">
                        <span className={`px-2 py-1 rounded text-xs font-bold uppercase
                          ${d.status === 'pending' ? 'bg-yellow-500/20 text-yellow-500' : ''}
                          ${d.status === 'confirmed' ? 'bg-blue-500/20 text-blue-500' : ''}
                          ${d.status === 'completed' ? 'bg-green-500/20 text-green-500' : ''}
                          ${d.status === 'cancelled' ? 'bg-red-500/20 text-red-500' : ''}
                        `}>
                          {d.status}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {activeTab === 'users' && (
          <div className="glass-card overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-white/10 bg-black/20">
                    <th className="p-4 font-semibold text-muted-foreground">Name</th>
                    <th className="p-4 font-semibold text-muted-foreground">Email</th>
                    <th className="p-4 font-semibold text-muted-foreground">Role</th>
                    <th className="p-4 font-semibold text-muted-foreground">Status</th>
                    <th className="p-4 font-semibold text-muted-foreground">Joined</th>
                  </tr>
                </thead>
                <tbody>
                  {users.map(u => (
                    <tr key={u.id} className="border-b border-white/5 hover:bg-white/5 transition">
                      <td className="p-4 font-medium">{u.name}</td>
                      <td className="p-4 text-muted-foreground">{u.email}</td>
                      <td className="p-4">
                        <span className={`px-2 py-1 rounded text-xs font-bold uppercase
                          ${u.role === 'admin' ? 'bg-purple-500/20 text-purple-500' : ''}
                          ${u.role === 'designer' ? 'bg-accent/20 text-accent' : ''}
                          ${u.role === 'user' ? 'bg-primary/20 text-primary' : ''}
                        `}>
                          {u.role}
                        </span>
                      </td>
                      <td className="p-4">
                        {u.is_active ? <span className="text-green-500 text-sm">Active</span> : <span className="text-red-500 text-sm">Inactive</span>}
                      </td>
                      <td className="p-4 text-sm text-muted-foreground">{new Date(u.created_at).toLocaleDateString()}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
