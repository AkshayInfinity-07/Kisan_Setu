import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { Card, CardContent, CardHeader, CardTitle } from './ui/card';
import { Badge } from './ui/badge';
import { Input } from './ui/input';
import { 
  TrendingUp, 
  TrendingDown, 
  Search, 
  MapPin, 
  Calendar,
  IndianRupee,
  BarChart3
} from 'lucide-react';
import { toast } from 'sonner';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

const MarketRates = () => {
  const [marketRates, setMarketRates] = useState([]);
  const [filteredRates, setFilteredRates] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');

  useEffect(() => {
    fetchMarketRates();
  }, []);

  useEffect(() => {
    filterRates();
  }, [marketRates, searchTerm]);

  const fetchMarketRates = async () => {
    try {
      const response = await axios.get(`${API}/market-rates`);
      setMarketRates(response.data);
    } catch (error) {
      toast.error('Failed to load market rates');
    } finally {
      setLoading(false);
    }
  };

  const filterRates = () => {
    let filtered = marketRates;

    if (searchTerm) {
      filtered = filtered.filter(rate =>
        rate.crop_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        rate.state.toLowerCase().includes(searchTerm.toLowerCase()) ||
        rate.market.toLowerCase().includes(searchTerm.toLowerCase()) ||
        rate.variety.toLowerCase().includes(searchTerm.toLowerCase())
      );
    }

    setFilteredRates(filtered);
  };

  const getPriceTrend = (minPrice, maxPrice, modalPrice) => {
    const range = maxPrice - minPrice;
    const position = (modalPrice - minPrice) / range;
    
    if (position > 0.6) return 'high';
    if (position < 0.4) return 'low';
    return 'moderate';
  };

  const getTrendIcon = (trend) => {
    switch (trend) {
      case 'high':
        return <TrendingUp className="h-4 w-4 text-green-600" />;
      case 'low':
        return <TrendingDown className="h-4 w-4 text-red-600" />;
      default:
        return <BarChart3 className="h-4 w-4 text-yellow-600" />;
    }
  };

  const getTrendColor = (trend) => {
    switch (trend) {
      case 'high':
        return 'bg-green-100 text-green-800';
      case 'low':
        return 'bg-red-100 text-red-800';
      default:
        return 'bg-yellow-100 text-yellow-800';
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
      {/* Header */}
      <div className="bg-gradient-to-r from-orange-600 to-red-600 rounded-lg p-8 text-white">
        <h1 className="text-3xl font-bold mb-2">Government Market Rates</h1>
        <p className="text-orange-100 text-lg">
          Real-time agricultural commodity prices from government markets
        </p>
      </div>

      {/* Search */}
      <Card>
        <CardContent className="p-6">
          <div className="relative max-w-md">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
            <Input
              type="text"
              placeholder="Search by crop, state, market..."
              className="pl-10"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
        </CardContent>
      </Card>

      {/* Market Rates Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {filteredRates.map((rate, index) => {
          const trend = getPriceTrend(rate.min_price, rate.max_price, rate.modal_price);
          
          return (
            <Card key={index} className="hover-lift">
              <CardHeader>
                <div className="flex items-center justify-between">
                  <CardTitle className="text-xl font-bold text-gray-900">
                    {rate.crop_name}
                  </CardTitle>
                  <Badge className={`${getTrendColor(trend)} flex items-center space-x-1`}>
                    {getTrendIcon(trend)}
                    <span className="capitalize">{trend}</span>
                  </Badge>
                </div>
                <div className="flex items-center text-sm text-gray-600">
                  <MapPin className="h-3 w-3 mr-1" />
                  <span>{rate.market}, {rate.state}</span>
                </div>
              </CardHeader>
              
              <CardContent>
                <div className="space-y-4">
                  {/* Variety */}
                  <div>
                    <p className="text-sm font-medium text-gray-700">Variety</p>
                    <p className="text-gray-900">{rate.variety}</p>
                  </div>

                  {/* Price Information */}
                  <div className="grid grid-cols-3 gap-4">
                    <div className="text-center">
                      <p className="text-xs text-gray-500 mb-1">Min Price</p>
                      <p className="text-sm font-semibold text-red-600 flex items-center justify-center">
                        <IndianRupee className="h-3 w-3 mr-1" />
                        {rate.min_price}
                      </p>
                    </div>
                    
                    <div className="text-center">
                      <p className="text-xs text-gray-500 mb-1">Modal Price</p>
                      <p className="text-lg font-bold text-gray-900 flex items-center justify-center">
                        <IndianRupee className="h-4 w-4 mr-1" />
                        {rate.modal_price}
                      </p>
                    </div>
                    
                    <div className="text-center">
                      <p className="text-xs text-gray-500 mb-1">Max Price</p>
                      <p className="text-sm font-semibold text-green-600 flex items-center justify-center">
                        <IndianRupee className="h-3 w-3 mr-1" />
                        {rate.max_price}
                      </p>
                    </div>
                  </div>

                  {/* Price Range Bar */}
                  <div className="space-y-2">
                    <div className="flex justify-between text-xs text-gray-500">
                      <span>₹{rate.min_price}</span>
                      <span>₹{rate.max_price}</span>
                    </div>
                    <div className="w-full bg-gray-200 rounded-full h-2">
                      <div 
                        className="bg-gradient-to-r from-red-500 via-yellow-500 to-green-500 h-2 rounded-full relative"
                      >
                        <div 
                          className="absolute top-0 w-1 h-2 bg-gray-800 rounded-full"
                          style={{
                            left: `${((rate.modal_price - rate.min_price) / (rate.max_price - rate.min_price)) * 100}%`
                          }}
                        />
                      </div>
                    </div>
                    <div className="text-center">
                      <span className="text-xs text-gray-500">
                        Modal: ₹{rate.modal_price}
                      </span>
                    </div>
                  </div>

                  {/* Date */}
                  <div className="flex items-center text-xs text-gray-500 pt-2 border-t">
                    <Calendar className="h-3 w-3 mr-1" />
                    <span>Updated: {new Date(rate.date).toLocaleDateString()}</span>
                  </div>
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>

      {filteredRates.length === 0 && !loading && (
        <Card>
          <CardContent className="p-12 text-center">
            <BarChart3 className="h-16 w-16 text-gray-300 mx-auto mb-4" />
            <h3 className="text-lg font-medium text-gray-900 mb-2">No market rates found</h3>
            <p className="text-gray-600">
              {searchTerm 
                ? "Try adjusting your search terms" 
                : "Market rates will be displayed here"
              }
            </p>
          </CardContent>
        </Card>
      )}

      {/* Disclaimer */}
      <Card className="bg-yellow-50 border-yellow-200">
        <CardContent className="p-6">
          <div className="flex items-start space-x-2">
            <div className="flex-shrink-0">
              <div className="w-2 h-2 bg-yellow-500 rounded-full mt-2"></div>
            </div>
            <div>
              <h3 className="text-sm font-medium text-yellow-800 mb-1">Disclaimer</h3>
              <p className="text-sm text-yellow-700">
                These are indicative government market rates and may vary based on quality, demand, and local market conditions. 
                Please verify current rates with your local market before making transactions.
              </p>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default MarketRates;