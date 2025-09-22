import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../App';
import axios from 'axios';
import { Button } from './ui/button';
import { Card, CardContent, CardHeader, CardTitle } from './ui/card';
import { Badge } from './ui/badge';
import { 
  Plus, 
  Package, 
  ShoppingCart, 
  TrendingUp, 
  Edit, 
  Trash2,
  Eye,
  IndianRupee
} from 'lucide-react';
import { toast } from 'sonner';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

const FarmerDashboard = () => {
  const { user, token } = useAuth();
  const [produce, setProduce] = useState([]);
  const [stats, setStats] = useState({});
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const fetchDashboardData = async () => {
    try {
      const [produceResponse, statsResponse] = await Promise.all([
        axios.get(`${API}/produce/my`, {
          headers: { Authorization: `Bearer ${token}` }
        }),
        axios.get(`${API}/stats`, {
          headers: { Authorization: `Bearer ${token}` }
        })
      ]);

      setProduce(produceResponse.data);
      setStats(statsResponse.data);
    } catch (error) {
      toast.error('Failed to load dashboard data');
    } finally {
      setLoading(false);
    }
  };

  const deleteProduce = async (produceId) => {
    if (!window.confirm('Are you sure you want to delete this produce?')) {
      return;
    }

    try {
      await axios.delete(`${API}/produce/${produceId}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      
      setProduce(produce.filter(p => p.id !== produceId));
      toast.success('Produce deleted successfully');
      
      // Refresh stats
      const statsResponse = await axios.get(`${API}/stats`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setStats(statsResponse.data);
    } catch (error) {
      toast.error('Failed to delete produce');
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-green-600"></div>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto space-y-8">
      {/* Welcome Header */}
      <div className="bg-gradient-to-r from-green-600 to-green-700 rounded-lg p-8 text-white">
        <h1 className="text-3xl font-bold mb-2">Welcome back, {user.name}!</h1>
        <p className="text-green-100 text-lg">Manage your produce and track your sales</p>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <Card className="hover-lift">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600">Total Produce</p>
                <p className="text-3xl font-bold text-gray-900">{stats.produce_count || 0}</p>
              </div>
              <Package className="h-12 w-12 text-green-600" />
            </div>
          </CardContent>
        </Card>

        <Card className="hover-lift">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600">Orders Received</p>
                <p className="text-3xl font-bold text-gray-900">{stats.orders_count || 0}</p>
              </div>
              <ShoppingCart className="h-12 w-12 text-blue-600" />
            </div>
          </CardContent>
        </Card>

        <Card className="hover-lift">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600">Total Revenue</p>
                <p className="text-3xl font-bold text-gray-900 flex items-center">
                  <IndianRupee className="h-6 w-6 mr-1" />
                  {stats.total_revenue || 0}
                </p>
              </div>
              <TrendingUp className="h-12 w-12 text-orange-600" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Quick Actions */}
      <div className="flex flex-wrap gap-4">
        <Link to="/farmer/add-produce">
          <Button className="bg-green-600 hover:bg-green-700 text-white flex items-center space-x-2">
            <Plus className="h-4 w-4" />
            <span>Add New Produce</span>
          </Button>
        </Link>
        <Link to="/orders">
          <Button variant="outline" className="border-green-600 text-green-600 hover:bg-green-50 flex items-center space-x-2">
            <Eye className="h-4 w-4" />
            <span>View Orders</span>
          </Button>
        </Link>
        <Link to="/market-rates">
          <Button variant="outline" className="border-blue-600 text-blue-600 hover:bg-blue-50 flex items-center space-x-2">
            <TrendingUp className="h-4 w-4" />
            <span>Market Rates</span>
          </Button>
        </Link>
      </div>

      {/* Produce Listings */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center justify-between">
            <span>Your Produce Listings</span>
            <Badge variant="secondary">{produce.length} items</Badge>
          </CardTitle>
        </CardHeader>
        <CardContent>
          {produce.length === 0 ? (
            <div className="text-center py-12">
              <Package className="h-16 w-16 text-gray-300 mx-auto mb-4" />
              <h3 className="text-lg font-medium text-gray-900 mb-2">No produce listed yet</h3>
              <p className="text-gray-600 mb-6">Start by adding your first produce to begin selling</p>
              <Link to="/farmer/add-produce">
                <Button className="bg-green-600 hover:bg-green-700 text-white">
                  <Plus className="h-4 w-4 mr-2" />
                  Add Your First Produce
                </Button>
              </Link>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {produce.map((item) => (
                <Card key={item.id} className="hover-lift">
                  <div className="relative">
                    {item.image_url ? (
                      <img
                        src={item.image_url.startsWith('data:') ? item.image_url : `data:image/jpeg;base64,${item.image_url}`}
                        alt={item.name}
                        className="w-full h-48 object-cover rounded-t-lg"
                      />
                    ) : (
                      <div className="w-full h-48 bg-gray-200 rounded-t-lg flex items-center justify-center">
                        <Package className="h-16 w-16 text-gray-400" />
                      </div>
                    )}
                    <Badge 
                      variant={item.status === 'available' ? 'default' : 'secondary'} 
                      className="absolute top-2 right-2"
                    >
                      {item.status}
                    </Badge>
                  </div>
                  
                  <CardContent className="p-4">
                    <div className="space-y-2">
                      <div className="flex items-start justify-between">
                        <h3 className="font-semibold text-lg">{item.name}</h3>
                        <Badge variant="outline">{item.category}</Badge>
                      </div>
                      
                      <p className="text-gray-600 text-sm line-clamp-2">{item.description}</p>
                      
                      <div className="flex items-center justify-between text-sm text-gray-600">
                        <span>Qty: {item.quantity} {item.unit}</span>
                        <span className="flex items-center font-semibold text-green-600">
                          <IndianRupee className="h-3 w-3 mr-1" />
                          {item.price_per_unit}/{item.unit}
                        </span>
                      </div>
                      
                      <div className="flex items-center justify-between text-xs text-gray-500">
                        <span>📍 {item.location}</span>
                        <span>{new Date(item.created_at).toLocaleDateString()}</span>
                      </div>
                    </div>
                    
                    <div className="flex space-x-2 mt-4">
                      <Button
                        size="sm"
                        variant="outline"
                        className="flex-1 border-blue-600 text-blue-600 hover:bg-blue-50"
                      >
                        <Edit className="h-3 w-3 mr-1" />
                        Edit
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        className="flex-1 border-red-600 text-red-600 hover:bg-red-50"
                        onClick={() => deleteProduce(item.id)}
                      >
                        <Trash2 className="h-3 w-3 mr-1" />
                        Delete
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
};

export default FarmerDashboard;