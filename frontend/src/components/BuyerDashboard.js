import React, { useState, useEffect } from 'react';
import { useAuth } from '../App';
import axios from 'axios';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { Card, CardContent, CardHeader, CardTitle } from './ui/card';
import { Badge } from './ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from './ui/select';
import { 
  Search, 
  Filter, 
  ShoppingCart, 
  Package, 
  MapPin,
  Phone,
  User,
  IndianRupee,
  Plus,
  Minus
} from 'lucide-react';
import { toast } from 'sonner';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

const BuyerDashboard = () => {
  const { user, token } = useAuth();
  const [produce, setProduce] = useState([]);
  const [filteredProduce, setFilteredProduce] = useState([]);
  const [cart, setCart] = useState([]);
  const [stats, setStats] = useState({});
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('');
  const [selectedLocation, setSelectedLocation] = useState('');
  const [showCart, setShowCart] = useState(false);

  const categories = [
    'All', 'Cereals', 'Pulses', 'Vegetables', 'Fruits', 'Spices', 'Oil Seeds', 'Sugar Crops', 'Fiber Crops', 'Other'
  ];

  useEffect(() => {
    fetchData();
  }, []);

  useEffect(() => {
    filterProduce();
  }, [produce, searchTerm, selectedCategory, selectedLocation]);

  const fetchData = async () => {
    try {
      const [produceResponse, statsResponse] = await Promise.all([
        axios.get(`${API}/produce`),
        axios.get(`${API}/stats`, {
          headers: { Authorization: `Bearer ${token}` }
        })
      ]);

      setProduce(produceResponse.data);
      setStats(statsResponse.data);
    } catch (error) {
      toast.error('Failed to load produce data');
    } finally {
      setLoading(false);
    }
  };

  const filterProduce = () => {
    let filtered = produce;

    // Search filter
    if (searchTerm) {
      filtered = filtered.filter(item =>
        item.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        item.description.toLowerCase().includes(searchTerm.toLowerCase()) ||
        item.farmer_name.toLowerCase().includes(searchTerm.toLowerCase())
      );
    }

    // Category filter
    if (selectedCategory && selectedCategory !== 'All') {
      filtered = filtered.filter(item => item.category === selectedCategory);
    }

    // Location filter
    if (selectedLocation) {
      filtered = filtered.filter(item =>
        item.location.toLowerCase().includes(selectedLocation.toLowerCase())
      );
    }

    setFilteredProduce(filtered);
  };

  const addToCart = (product) => {
    const existingItem = cart.find(item => item.produce_id === product.id);
    
    if (existingItem) {
      if (existingItem.quantity >= product.quantity) {
        toast.error('Cannot add more than available quantity');
        return;
      }
      setCart(cart.map(item =>
        item.produce_id === product.id
          ? { ...item, quantity: item.quantity + 1 }
          : item
      ));
    } else {
      setCart([...cart, {
        produce_id: product.id,
        produce_name: product.name,
        farmer_name: product.farmer_name,
        quantity: 1,
        price_per_unit: product.price_per_unit,
        max_quantity: product.quantity,
        unit: product.unit
      }]);
    }
    
    toast.success('Added to cart');
  };

  const updateCartQuantity = (produceId, newQuantity) => {
    if (newQuantity === 0) {
      setCart(cart.filter(item => item.produce_id !== produceId));
    } else {
      setCart(cart.map(item =>
        item.produce_id === produceId
          ? { ...item, quantity: newQuantity }
          : item
      ));
    }
  };

  const getTotalCartValue = () => {
    return cart.reduce((total, item) => total + (item.quantity * item.price_per_unit), 0);
  };

  const placeOrder = async () => {
    if (cart.length === 0) {
      toast.error('Cart is empty');
      return;
    }

    try {
      const orderData = {
        items: cart.map(item => ({
          produce_id: item.produce_id,
          quantity: item.quantity,
          price_per_unit: item.price_per_unit
        })),
        total_amount: getTotalCartValue(),
        delivery_address: user.location // Using user's location as delivery address
      };

      await axios.post(`${API}/orders`, orderData, {
        headers: { Authorization: `Bearer ${token}` }
      });

      toast.success('Order placed successfully!');
      setCart([]);
      setShowCart(false);
      fetchData(); // Refresh data to update quantities
    } catch (error) {
      const message = error.response?.data?.detail || 'Failed to place order';
      toast.error(message);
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
      <div className="bg-gradient-to-r from-blue-600 to-blue-700 rounded-lg p-8 text-white">
        <div className="flex justify-between items-center">
          <div>
            <h1 className="text-3xl font-bold mb-2">Welcome, {user.name}!</h1>
            <p className="text-blue-100 text-lg">Find fresh produce directly from farmers</p>
          </div>
          <Button
            onClick={() => setShowCart(!showCart)}
            className="bg-white/20 hover:bg-white/30 text-white border-white/30"
          >
            <ShoppingCart className="h-4 w-4 mr-2" />
            Cart ({cart.length})
          </Button>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <Card className="hover-lift">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600">Total Orders</p>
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
                <p className="text-sm font-medium text-gray-600">Total Spent</p>
                <p className="text-3xl font-bold text-gray-900 flex items-center">
                  <IndianRupee className="h-6 w-6 mr-1" />
                  {stats.total_spent || 0}
                </p>
              </div>
              <Package className="h-12 w-12 text-green-600" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Search and Filters */}
      <Card>
        <CardContent className="p-6">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
              <Input
                type="text"
                placeholder="Search produce, farmer..."
                className="pl-10"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
            </div>

            <Select onValueChange={setSelectedCategory} value={selectedCategory}>
              <SelectTrigger>
                <SelectValue placeholder="All Categories" />
              </SelectTrigger>
              <SelectContent>
                {categories.map((category) => (
                  <SelectItem key={category} value={category}>
                    {category}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            <Input
              type="text"
              placeholder="Filter by location..."
              value={selectedLocation}
              onChange={(e) => setSelectedLocation(e.target.value)}
            />

            <Button
              variant="outline"
              onClick={() => {
                setSearchTerm('');
                setSelectedCategory('');
                setSelectedLocation('');
              }}
            >
              <Filter className="h-4 w-4 mr-2" />
              Clear Filters
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Shopping Cart Modal */}
      {showCart && (
        <Card className="border-2 border-blue-500">
          <CardHeader>
            <CardTitle className="flex items-center justify-between">
              <span>Shopping Cart</span>
              <Button variant="ghost" onClick={() => setShowCart(false)}>
                ✕
              </Button>
            </CardTitle>
          </CardHeader>
          <CardContent>
            {cart.length === 0 ? (
              <p className="text-gray-500 text-center py-4">Your cart is empty</p>
            ) : (
              <div className="space-y-4">
                {cart.map((item) => (
                  <div key={item.produce_id} className="flex items-center justify-between border-b pb-4">
                    <div className="flex-1">
                      <h4 className="font-medium">{item.produce_name}</h4>
                      <p className="text-sm text-gray-600">by {item.farmer_name}</p>
                      <p className="text-sm text-green-600 flex items-center">
                        <IndianRupee className="h-3 w-3 mr-1" />
                        {item.price_per_unit}/{item.unit}
                      </p>
                    </div>
                    <div className="flex items-center space-x-2">
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => updateCartQuantity(item.produce_id, item.quantity - 1)}
                        disabled={item.quantity <= 1}
                      >
                        <Minus className="h-3 w-3" />
                      </Button>
                      <span className="w-8 text-center">{item.quantity}</span>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => updateCartQuantity(item.produce_id, item.quantity + 1)}
                        disabled={item.quantity >= item.max_quantity}
                      >
                        <Plus className="h-3 w-3" />
                      </Button>
                    </div>
                    <div className="text-right ml-4">
                      <p className="font-medium flex items-center">
                        <IndianRupee className="h-3 w-3 mr-1" />
                        {(item.quantity * item.price_per_unit).toFixed(2)}
                      </p>
                    </div>
                  </div>
                ))}
                
                <div className="border-t pt-4">
                  <div className="flex justify-between items-center mb-4">
                    <span className="text-lg font-semibold">Total:</span>
                    <span className="text-lg font-bold text-green-600 flex items-center">
                      <IndianRupee className="h-5 w-5 mr-1" />
                      {getTotalCartValue().toFixed(2)}
                    </span>
                  </div>
                  <Button
                    className="w-full bg-green-600 hover:bg-green-700 text-white"
                    onClick={placeOrder}
                  >
                    Place Order
                  </Button>
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {/* Produce Listings */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center justify-between">
            <span>Available Produce</span>
            <Badge variant="secondary">{filteredProduce.length} items</Badge>
          </CardTitle>
        </CardHeader>
        <CardContent>
          {filteredProduce.length === 0 ? (
            <div className="text-center py-12">
              <Package className="h-16 w-16 text-gray-300 mx-auto mb-4" />
              <h3 className="text-lg font-medium text-gray-900 mb-2">No produce found</h3>
              <p className="text-gray-600">Try adjusting your search or filters</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {filteredProduce.map((item) => (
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
                    <Badge variant="default" className="absolute top-2 right-2">
                      {item.category}
                    </Badge>
                  </div>
                  
                  <CardContent className="p-4">
                    <div className="space-y-3">
                      <div>
                        <h3 className="font-semibold text-lg">{item.name}</h3>
                        <p className="text-sm text-gray-600 flex items-center">
                          <User className="h-3 w-3 mr-1" />
                          by {item.farmer_name}
                        </p>
                      </div>
                      
                      <p className="text-gray-600 text-sm line-clamp-2">{item.description}</p>
                      
                      <div className="flex items-center justify-between text-sm">
                        <span className="text-gray-600">Available: {item.quantity} {item.unit}</span>
                        <span className="flex items-center font-semibold text-green-600">
                          <IndianRupee className="h-3 w-3 mr-1" />
                          {item.price_per_unit}/{item.unit}
                        </span>
                      </div>
                      
                      <div className="flex items-center text-xs text-gray-500">
                        <MapPin className="h-3 w-3 mr-1" />
                        <span>{item.location}</span>
                      </div>
                    </div>
                    
                    <Button
                      className="w-full mt-4 bg-blue-600 hover:bg-blue-700 text-white"
                      onClick={() => addToCart(item)}
                      disabled={item.quantity === 0}
                    >
                      <ShoppingCart className="h-4 w-4 mr-2" />
                      {item.quantity === 0 ? 'Out of Stock' : 'Add to Cart'}
                    </Button>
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

export default BuyerDashboard;