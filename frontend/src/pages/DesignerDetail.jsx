import React, { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, Star } from 'lucide-react';
import axios from 'axios';

export default function DesignerDetail() {
  const { id } = useParams();
  const [designer, setDesigner] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    let cancelled = false;
    const fetchDesigner = async () => {
      setLoading(true);
      try {
        const res = await axios.get(`${process.env.REACT_APP_API_URL || 'http://localhost:5000'}/api/designers/${id}`);
        if (!cancelled) {
          setDesigner(res.data.data?.designer || res.data.designer || null);
        }
      } catch (err) {
        if (!cancelled) setError(err?.response?.data?.message || err.message || 'Failed to load');
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    fetchDesigner();
    return () => { cancelled = true; };
  }, [id]);

  if (loading) return <div className="min-h-screen flex items-center justify-center">Loading...</div>;
  if (error) return <div className="min-h-screen flex items-center justify-center text-red-500">{error}</div>;
  if (!designer) return <div className="min-h-screen flex items-center justify-center">Designer not found</div>;

  return (
    <div className="min-h-screen bg-background p-8 flex items-center justify-center">
      <div className="w-full max-w-4xl glass-card p-8">
        <Link to="/designers" className="inline-flex items-center text-muted-foreground hover:text-primary transition-colors mb-6">
          <ArrowLeft className="w-4 h-4 mr-2" /> Back to Designers
        </Link>

        <div className="flex flex-col md:flex-row gap-8">
          <div className="flex-1">
            <h1 className="text-3xl font-bold mb-2 text-foreground">{designer.display_name || designer.name || designer.full_name}</h1>
            <div className="flex items-center gap-3 mb-4">
              <div className="flex items-center gap-1 bg-primary/10 px-3 py-1 rounded-md text-primary text-sm font-medium">
                <Star className="w-4 h-4" /> {designer.rating ?? '—'}
              </div>
              {designer.hourly_rate && <div className="text-sm text-muted-foreground">Hourly: ${designer.hourly_rate}</div>}
            </div>
            <p className="text-muted-foreground mb-4">{designer.specialization || designer.style || designer.bio}</p>
            {designer.location && <p className="mb-2"><strong>Location:</strong> {designer.location}</p>}
            {designer.languages && <p className="mb-4"><strong>Languages:</strong> {designer.languages}</p>}

            <div className="flex gap-4">
              <Link to={`/consultation?designerId=${designer.designer_id || designer.id}`} className="px-6 py-3 bg-primary text-primary-foreground rounded-lg font-medium">Book Consultation</Link>
              <button className="px-6 py-3 glass-card rounded-lg">Message Designer</button>
            </div>
          </div>

          <div className="w-full md:w-1/2">
            <h3 className="font-bold mb-3">Portfolio</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {(designer.portfolio || []).length === 0 && <div className="text-sm text-muted-foreground">No portfolio items yet.</div>}
              {(designer.portfolio || []).map((p) => (
                <div key={p.id || p.portfolio_id} className="rounded overflow-hidden">
                  <img src={p.image_url || p.url} alt={p.title || 'Portfolio image'} className="w-full h-40 object-cover" />
                  <div className="p-2 text-sm">
                    <div className="font-medium">{p.title}</div>
                    <div className="text-muted-foreground text-xs">{p.description}</div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
