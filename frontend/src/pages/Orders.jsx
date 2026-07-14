import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { Package, ChevronDown, Download, MapPin, Calendar } from 'lucide-react';

const Orders = () => {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [expandedOrder, setExpandedOrder] = useState(null);
  const [filter, setFilter] = useState('all');

  const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000';
  const userToken = localStorage.getItem('token');

  const statusColors = {
    pending: 'bg-yellow-100 text-yellow-800',
    processing: 'bg-blue-100 text-blue-800',
    shipped: 'bg-purple-100 text-purple-800',
    delivered: 'bg-green-100 text-green-800',
    cancelled: 'bg-red-100 text-red-800'
  };

  useEffect(() => {
    fetchOrders();
  }, []);

  const fetchOrders = async () => {
    try {
      setLoading(true);
      const response = await axios.get(`${API_URL}/api/orders`, {
        headers: { Authorization: `Bearer ${userToken}` }
      });
      setOrders(response.data.orders || []);
    } catch (error) {
      console.error('Error fetching orders:', error);
    } finally {
      setLoading(false);
    }
  };

  const filterOrders = () => {
    if (filter === 'all') return orders;
    return orders.filter(order => order.status === filter);
  };

  const downloadInvoice = async (orderId) => {
    try {
      const response = await axios.get(
        `${API_URL}/api/orders/${orderId}/invoice`,
        {
          headers: { Authorization: `Bearer ${userToken}` },
          responseType: 'blob'
        }
      );
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `invoice-${orderId}.pdf`);
      document.body.appendChild(link);
      link.click();
      link.parentElement.removeChild(link);
    } catch (error) {
      console.error('Error downloading invoice:', error);
      alert('Failed to download invoice');
    }
  };

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    });
  };

  const filteredOrders = filterOrders();

  return (
    <div className="min-h-screen bg-gray-50 py-12">
      <div className="max-w-4xl mx-auto px-4">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-4xl font-bold text-gray-900 mb-2">My Orders</h1>
          <p className="text-gray-600">View and manage your purchases</p>
        </div>

        {/* Filter Tabs */}
        <div className="flex gap-2 mb-8 overflow-x-auto pb-2">
          {['all', 'pending', 'processing', 'shipped', 'delivered', 'cancelled'].map(status => (
            <button
              key={status}
              onClick={() => setFilter(status)}
              className={`px-4 py-2 rounded-lg font-medium whitespace-nowrap transition-colors ${
                filter === status
                  ? 'bg-blue-600 text-white'
                  : 'bg-white text-gray-700 hover:bg-gray-100 border border-gray-200'
              }`}
            >
              {status.charAt(0).toUpperCase() + status.slice(1)}
            </button>
          ))}
        </div>

        {/* Orders List */}
        {loading ? (
          <div className="flex justify-center py-12">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
          </div>
        ) : filteredOrders.length === 0 ? (
          <div className="bg-white rounded-lg shadow p-12 text-center">
            <Package className="w-16 h-16 text-gray-300 mx-auto mb-4" />
            <p className="text-gray-600 text-lg mb-4">No orders yet</p>
            <a
              href="/products"
              className="inline-block bg-blue-600 hover:bg-blue-700 text-white px-6 py-2 rounded-lg font-semibold transition-colors"
            >
              Start Shopping
            </a>
          </div>
        ) : (
          <div className="space-y-4">
            {filteredOrders.map(order => (
              <div key={order.id} className="bg-white rounded-lg shadow overflow-hidden hover:shadow-lg transition-shadow">
                {/* Order Header */}
                <button
                  onClick={() => setExpandedOrder(expandedOrder === order.id ? null : order.id)}
                  className="w-full p-6 flex items-center justify-between hover:bg-gray-50 transition-colors"
                >
                  <div className="flex-1 text-left">
                    <div className="flex items-center gap-4">
                      <div>
                        <h3 className="font-semibold text-gray-900 mb-1">
                          Order #{order.id}
                        </h3>
                        <div className="flex flex-col md:flex-row md:items-center gap-2 md:gap-4 text-sm text-gray-600">
                          <div className="flex items-center gap-1">
                            <Calendar className="w-4 h-4" />
                            {formatDate(order.created_at)}
                          </div>
                          <div className="flex items-center gap-1">
                            <Package className="w-4 h-4" />
                            {order.items?.length || 0} item{order.items?.length !== 1 ? 's' : ''}
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-4">
                    <div className="text-right hidden md:block">
                      <p className="text-2xl font-bold text-gray-900">
                        ${order.total?.toFixed(2) || '0.00'}
                      </p>
                      <span className={`inline-block px-3 py-1 rounded-full text-sm font-semibold ${
                        statusColors[order.status] || statusColors.pending
                      }`}>
                        {order.status?.charAt(0).toUpperCase() + order.status?.slice(1) || 'Pending'}
                      </span>
                    </div>

                    <ChevronDown className={`w-5 h-5 text-gray-400 transition-transform ${
                      expandedOrder === order.id ? 'rotate-180' : ''
                    }`} />
                  </div>
                </button>

                {/* Order Details */}
                {expandedOrder === order.id && (
                  <div className="border-t border-gray-200 p-6 bg-gray-50">
                    {/* Items */}
                    <div className="mb-6">
                      <h4 className="font-semibold text-gray-900 mb-4">Items</h4>
                      <div className="space-y-3">
                        {order.items?.map(item => (
                          <div key={item.id} className="flex gap-4 bg-white p-3 rounded-lg">
                            <img
                              src={item.image_url || 'https://via.placeholder.com/60'}
                              alt={item.name}
                              className="w-16 h-16 object-cover rounded"
                            />
                            <div className="flex-1">
                              <p className="font-semibold text-gray-900">{item.name}</p>
                              <p className="text-sm text-gray-600">
                                Qty: {item.quantity} × ${item.price?.toFixed(2) || '0.00'}
                              </p>
                            </div>
                            <p className="font-semibold text-gray-900">
                              ${(item.quantity * item.price)?.toFixed(2) || '0.00'}
                            </p>
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* Shipping Address */}
                    {order.shipping_address && (
                      <div className="mb-6 bg-white p-4 rounded-lg">
                        <h4 className="font-semibold text-gray-900 mb-2 flex items-center gap-2">
                          <MapPin className="w-4 h-4" />
                          Shipping Address
                        </h4>
                        <p className="text-gray-700">
                          {order.shipping_address.first_name} {order.shipping_address.last_name}
                        </p>
                        <p className="text-gray-700">
                          {order.shipping_address.address}
                        </p>
                        <p className="text-gray-700">
                          {order.shipping_address.city}, {order.shipping_address.state} {order.shipping_address.zip_code}
                        </p>
                        <p className="text-gray-700">{order.shipping_address.country}</p>
                      </div>
                    )}

                    {/* Order Summary */}
                    <div className="bg-white p-4 rounded-lg mb-6">
                      <div className="space-y-2 text-sm">
                        <div className="flex justify-between">
                          <span className="text-gray-600">Subtotal:</span>
                          <span className="font-semibold">${order.subtotal?.toFixed(2) || '0.00'}</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-gray-600">Tax:</span>
                          <span className="font-semibold">${order.tax?.toFixed(2) || '0.00'}</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-gray-600">Shipping:</span>
                          <span className="font-semibold">${order.shipping?.toFixed(2) || '0.00'}</span>
                        </div>
                        <div className="flex justify-between border-t border-gray-200 pt-2 text-lg">
                          <span className="font-semibold">Total:</span>
                          <span className="font-bold text-blue-600">${order.total?.toFixed(2) || '0.00'}</span>
                        </div>
                      </div>
                    </div>

                    {/* Status Timeline */}
                    {order.status_history && (
                      <div className="mb-6 bg-white p-4 rounded-lg">
                        <h4 className="font-semibold text-gray-900 mb-4">Status History</h4>
                        <div className="space-y-3">
                          {order.status_history.map((history, idx) => (
                            <div key={idx} className="flex items-start gap-3">
                              <div className="w-3 h-3 rounded-full bg-blue-600 mt-1.5 flex-shrink-0"></div>
                              <div>
                                <p className="font-semibold text-gray-900 capitalize">
                                  {history.status}
                                </p>
                                <p className="text-sm text-gray-600">
                                  {formatDate(history.date)}
                                </p>
                                {history.message && (
                                  <p className="text-sm text-gray-700 mt-1">{history.message}</p>
                                )}
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Actions */}
                    <div className="flex flex-wrap gap-3">
                      <button
                        onClick={() => downloadInvoice(order.id)}
                        className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg font-semibold transition-colors"
                      >
                        <Download className="w-4 h-4" />
                        Download Invoice
                      </button>
                      {['pending', 'processing'].includes(order.status) && (
                        <button className="flex items-center gap-2 border border-red-600 text-red-600 hover:bg-red-50 px-4 py-2 rounded-lg font-semibold transition-colors">
                          Cancel Order
                        </button>
                      )}
                      <button className="flex items-center gap-2 border border-blue-600 text-blue-600 hover:bg-blue-50 px-4 py-2 rounded-lg font-semibold transition-colors">
                        Contact Support
                      </button>
                    </div>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default Orders;
