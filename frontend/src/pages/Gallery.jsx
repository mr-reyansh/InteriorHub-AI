import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { Search, Filter, Star } from 'lucide-react';

const Gallery = () => {
  const [portfolios, setPortfolios] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedStyle, setSelectedStyle] = useState('all');
  const [selectedRoom, setSelectedRoom] = useState('all');

  const styles = [
    'all', 'modern', 'minimalist', 'scandinavian', 'bohemian',
    'industrial', 'traditional', 'contemporary', 'rustic', 'luxury'
  ];

  const rooms = [
    'all', 'living room', 'bedroom', 'kitchen', 'bathroom',
    'office', 'dining room', 'hallway', 'entryway'
  ];

  useEffect(() => {
    fetchPortfolios();
  }, []);

  const fetchPortfolios = async () => {
    try {
      setLoading(true);
      const response = await axios.get(
        `${import.meta.env.VITE_API_URL || 'http://localhost:5000'}/api/portfolios`,
        { params: { limit: 100 } }
      );
      setPortfolios(response.data.portfolios || []);
    } catch (error) {
      console.error('Error fetching portfolios:', error);
      setPortfolios([]);
    } finally {
      setLoading(false);
    }
  };

  const filterPortfolios = () => {
    let filtered = portfolios;

    if (searchTerm) {
      filtered = filtered.filter(p =>
        p.title?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        p.description?.toLowerCase().includes(searchTerm.toLowerCase())
      );
    }

    if (selectedStyle !== 'all') {
      filtered = filtered.filter(p => {
        const tags = p.style_tags ? JSON.parse(p.style_tags) : [];
        return tags.includes(selectedStyle);
      });
    }

    if (selectedRoom !== 'all') {
      filtered = filtered.filter(p =>
        p.room_type?.toLowerCase() === selectedRoom.toLowerCase()
      );
    }

    return filtered;
  };

  const filteredPortfolios = filterPortfolios();

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100 py-12">
      <div className="max-w-7xl mx-auto px-4">
        {/* Header */}
        <div className="mb-12">
          <h1 className="text-4xl font-bold text-gray-900 mb-4">Design Inspiration Gallery</h1>
          <p className="text-lg text-gray-600 max-w-2xl">
            Explore beautiful interior design projects from our professional designers.
            Find inspiration for your next home transformation.
          </p>
        </div>

        {/* Search and Filters */}
        <div className="bg-white rounded-lg shadow-lg p-6 mb-12">
          {/* Search Bar */}
          <div className="flex items-center gap-2 mb-6 p-3 bg-slate-50 rounded-lg border border-slate-200">
            <Search className="w-5 h-5 text-gray-400" />
            <input
              type="text"
              placeholder="Search designs by title or description..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="flex-1 bg-transparent outline-none text-gray-700"
            />
          </div>

          {/* Filter Tabs */}
          <div className="grid md:grid-cols-2 gap-6">
            {/* Style Filter */}
            <div>
              <label className="flex items-center gap-2 text-sm font-semibold text-gray-700 mb-3">
                <Filter className="w-4 h-4" />
                Design Style
              </label>
              <div className="flex flex-wrap gap-2">
                {styles.map(style => (
                  <button
                    key={style}
                    onClick={() => setSelectedStyle(style)}
                    className={`px-4 py-2 rounded-full text-sm font-medium transition-all ${
                      selectedStyle === style
                        ? 'bg-blue-600 text-white'
                        : 'bg-slate-100 text-gray-700 hover:bg-slate-200'
                    }`}
                  >
                    {style.charAt(0).toUpperCase() + style.slice(1)}
                  </button>
                ))}
              </div>
            </div>

            {/* Room Filter */}
            <div>
              <label className="flex items-center gap-2 text-sm font-semibold text-gray-700 mb-3">
                <Filter className="w-4 h-4" />
                Room Type
              </label>
              <div className="flex flex-wrap gap-2">
                {rooms.map(room => (
                  <button
                    key={room}
                    onClick={() => setSelectedRoom(room)}
                    className={`px-4 py-2 rounded-full text-sm font-medium transition-all ${
                      selectedRoom === room
                        ? 'bg-green-600 text-white'
                        : 'bg-slate-100 text-gray-700 hover:bg-slate-200'
                    }`}
                  >
                    {room.charAt(0).toUpperCase() + room.slice(1)}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Clear Filters */}
          {(searchTerm || selectedStyle !== 'all' || selectedRoom !== 'all') && (
            <button
              onClick={() => {
                setSearchTerm('');
                setSelectedStyle('all');
                setSelectedRoom('all');
              }}
              className="mt-4 text-sm text-blue-600 hover:text-blue-700 font-medium"
            >
              Clear all filters
            </button>
          )}
        </div>

        {/* Results */}
        {loading ? (
          <div className="text-center py-12">
            <div className="inline-block animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
            <p className="mt-4 text-gray-600">Loading gallery...</p>
          </div>
        ) : filteredPortfolios.length === 0 ? (
          <div className="text-center py-12 bg-white rounded-lg">
            <p className="text-gray-600 text-lg">No designs found. Try adjusting your filters.</p>
          </div>
        ) : (
          <>
            <p className="text-sm text-gray-600 mb-6">
              Showing <span className="font-semibold">{filteredPortfolios.length}</span> design{filteredPortfolios.length !== 1 ? 's' : ''}
            </p>

            {/* Portfolio Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
              {filteredPortfolios.map(portfolio => (
                <div
                  key={portfolio.id}
                  className="bg-white rounded-lg overflow-hidden shadow-md hover:shadow-xl transition-all duration-300 group cursor-pointer"
                >
                  {/* Image Container */}
                  <div className="relative h-64 overflow-hidden bg-gray-200">
                    <img
                      src={portfolio.image_url}
                      alt={portfolio.title}
                      className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-300"
                    />
                    {portfolio.is_featured && (
                      <div className="absolute top-3 right-3 bg-yellow-400 text-gray-900 px-3 py-1 rounded-full text-xs font-semibold flex items-center gap-1">
                        <Star className="w-3 h-3" />
                        Featured
                      </div>
                    )}
                  </div>

                  {/* Content */}
                  <div className="p-4">
                    <h3 className="text-lg font-semibold text-gray-900 mb-2 line-clamp-2">
                      {portfolio.title}
                    </h3>

                    <p className="text-sm text-gray-600 mb-3 line-clamp-2">
                      {portfolio.description}
                    </p>

                    {/* Style Tags */}
                    {portfolio.style_tags && (
                      <div className="flex flex-wrap gap-2 mb-3">
                        {JSON.parse(portfolio.style_tags).slice(0, 3).map((tag, idx) => (
                          <span
                            key={idx}
                            className="inline-block bg-blue-100 text-blue-700 text-xs px-2 py-1 rounded"
                          >
                            {tag}
                          </span>
                        ))}
                      </div>
                    )}

                    {/* Room Type & Year */}
                    <div className="flex justify-between items-center text-xs text-gray-500 pt-3 border-t border-gray-200">
                      <span className="font-medium">{portfolio.room_type || 'Project'}</span>
                      {portfolio.project_year && (
                        <span>{portfolio.project_year}</span>
                      )}
                    </div>

                    {/* Project Cost */}
                    {portfolio.project_cost && (
                      <div className="mt-3 pt-3 border-t border-gray-200">
                        <p className="text-sm font-semibold text-gray-900">
                          Project Budget: ${portfolio.project_cost.toLocaleString()}
                        </p>
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </>
        )}
      </div>
    </div>
  );
};

export default Gallery;
