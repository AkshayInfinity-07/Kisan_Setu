import requests
import sys
import json
from datetime import datetime
import uuid

class KrishiConnectAPITester:
    def __init__(self, base_url="https://agrihub-3.preview.emergentagent.com/api"):
        self.base_url = base_url
        self.farmer_token = None
        self.buyer_token = None
        self.farmer_user = None
        self.buyer_user = None
        self.tests_run = 0
        self.tests_passed = 0
        self.produce_id = None
        self.order_id = None

    def run_test(self, name, method, endpoint, expected_status, data=None, token=None, params=None):
        """Run a single API test"""
        url = f"{self.base_url}/{endpoint}"
        headers = {'Content-Type': 'application/json'}
        if token:
            headers['Authorization'] = f'Bearer {token}'

        self.tests_run += 1
        print(f"\n🔍 Testing {name}...")
        print(f"   URL: {method} {url}")
        
        try:
            if method == 'GET':
                response = requests.get(url, headers=headers, params=params)
            elif method == 'POST':
                response = requests.post(url, json=data, headers=headers)
            elif method == 'PUT':
                response = requests.put(url, json=data, headers=headers, params=params)
            elif method == 'DELETE':
                response = requests.delete(url, headers=headers)

            success = response.status_code == expected_status
            if success:
                self.tests_passed += 1
                print(f"✅ Passed - Status: {response.status_code}")
                try:
                    return success, response.json()
                except:
                    return success, {}
            else:
                print(f"❌ Failed - Expected {expected_status}, got {response.status_code}")
                try:
                    error_detail = response.json()
                    print(f"   Error: {error_detail}")
                except:
                    print(f"   Error: {response.text}")
                return False, {}

        except Exception as e:
            print(f"❌ Failed - Network Error: {str(e)}")
            return False, {}

    def test_farmer_registration(self):
        """Test farmer registration"""
        timestamp = datetime.now().strftime('%H%M%S')
        farmer_data = {
            "name": f"Test Farmer {timestamp}",
            "email": f"farmer{timestamp}@test.com",
            "password": "TestPass123!",
            "phone": f"9876543{timestamp[-3:]}",
            "role": "farmer",
            "location": "Punjab, India"
        }
        
        success, response = self.run_test(
            "Farmer Registration",
            "POST",
            "auth/register",
            200,
            data=farmer_data
        )
        
        if success and 'token' in response:
            self.farmer_token = response['token']
            self.farmer_user = response['user']
            print(f"   Farmer ID: {self.farmer_user['id']}")
            return True
        return False

    def test_buyer_registration(self):
        """Test buyer registration"""
        timestamp = datetime.now().strftime('%H%M%S')
        buyer_data = {
            "name": f"Test Buyer {timestamp}",
            "email": f"buyer{timestamp}@test.com",
            "password": "TestPass123!",
            "phone": f"9876543{timestamp[-3:]}",
            "role": "buyer",
            "location": "Delhi, India"
        }
        
        success, response = self.run_test(
            "Buyer Registration",
            "POST",
            "auth/register",
            200,
            data=buyer_data
        )
        
        if success and 'token' in response:
            self.buyer_token = response['token']
            self.buyer_user = response['user']
            print(f"   Buyer ID: {self.buyer_user['id']}")
            return True
        return False

    def test_farmer_login(self):
        """Test farmer login"""
        if not self.farmer_user:
            return False
            
        login_data = {
            "email": self.farmer_user['email'],
            "password": "TestPass123!"
        }
        
        success, response = self.run_test(
            "Farmer Login",
            "POST",
            "auth/login",
            200,
            data=login_data
        )
        
        return success and 'token' in response

    def test_buyer_login(self):
        """Test buyer login"""
        if not self.buyer_user:
            return False
            
        login_data = {
            "email": self.buyer_user['email'],
            "password": "TestPass123!"
        }
        
        success, response = self.run_test(
            "Buyer Login",
            "POST",
            "auth/login",
            200,
            data=login_data
        )
        
        return success and 'token' in response

    def test_auth_me_farmer(self):
        """Test get current user for farmer"""
        success, response = self.run_test(
            "Get Current User (Farmer)",
            "GET",
            "auth/me",
            200,
            token=self.farmer_token
        )
        return success

    def test_auth_me_buyer(self):
        """Test get current user for buyer"""
        success, response = self.run_test(
            "Get Current User (Buyer)",
            "GET",
            "auth/me",
            200,
            token=self.buyer_token
        )
        return success

    def test_add_produce(self):
        """Test adding produce as farmer"""
        produce_data = {
            "name": "Fresh Tomatoes",
            "category": "Vegetables",
            "quantity": 100,
            "unit": "kg",
            "price_per_unit": 25.0,
            "location": "Punjab, India",
            "description": "Fresh organic tomatoes from farm",
            "image_base64": "data:image/jpeg;base64,/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAAYEBQYFBAYGBQYHBwYIChAKCgkJChQODwwQFxQYGBcUFhYaHSUfGhsjHBYWICwgIyYnKSopGR8tMC0oMCUoKSj/2wBDAQcHBwoIChMKChMoGhYaKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCj/wAARCAABAAEDASIAAhEBAxEB/8QAFQABAQAAAAAAAAAAAAAAAAAAAAv/xAAUEAEAAAAAAAAAAAAAAAAAAAAA/8QAFQEBAQAAAAAAAAAAAAAAAAAAAAX/xAAUEQEAAAAAAAAAAAAAAAAAAAAA/9oADAMBAAIRAxEAPwCdABmX/9k="
        }
        
        success, response = self.run_test(
            "Add Produce (Farmer)",
            "POST",
            "produce",
            200,
            data=produce_data,
            token=self.farmer_token
        )
        
        if success and 'id' in response:
            self.produce_id = response['id']
            print(f"   Produce ID: {self.produce_id}")
            return True
        return False

    def test_get_all_produce(self):
        """Test getting all produce"""
        success, response = self.run_test(
            "Get All Produce",
            "GET",
            "produce",
            200
        )
        return success

    def test_get_my_produce_farmer(self):
        """Test getting farmer's own produce"""
        success, response = self.run_test(
            "Get My Produce (Farmer)",
            "GET",
            "produce/my",
            200,
            token=self.farmer_token
        )
        return success

    def test_get_my_produce_buyer_forbidden(self):
        """Test that buyer cannot access farmer's produce endpoint"""
        success, response = self.run_test(
            "Get My Produce (Buyer - Should Fail)",
            "GET",
            "produce/my",
            403,
            token=self.buyer_token
        )
        return success

    def test_search_produce(self):
        """Test searching produce with filters"""
        success, response = self.run_test(
            "Search Produce by Category",
            "GET",
            "produce",
            200,
            params={"category": "Vegetables"}
        )
        return success

    def test_update_produce(self):
        """Test updating produce"""
        if not self.produce_id:
            return False
            
        update_data = {
            "name": "Premium Fresh Tomatoes",
            "category": "Vegetables",
            "quantity": 80,
            "unit": "kg",
            "price_per_unit": 30.0,
            "location": "Punjab, India",
            "description": "Premium organic tomatoes from farm"
        }
        
        success, response = self.run_test(
            "Update Produce (Farmer)",
            "PUT",
            f"produce/{self.produce_id}",
            200,
            data=update_data,
            token=self.farmer_token
        )
        return success

    def test_buyer_cannot_update_produce(self):
        """Test that buyer cannot update produce"""
        if not self.produce_id:
            return False
            
        update_data = {
            "name": "Hacked Tomatoes",
            "category": "Vegetables",
            "quantity": 1,
            "unit": "kg",
            "price_per_unit": 1.0,
            "location": "Hacker Location",
            "description": "This should not work"
        }
        
        success, response = self.run_test(
            "Update Produce (Buyer - Should Fail)",
            "PUT",
            f"produce/{self.produce_id}",
            403,
            data=update_data,
            token=self.buyer_token
        )
        return success

    def test_create_order(self):
        """Test creating order as buyer"""
        if not self.produce_id:
            return False
            
        order_data = {
            "items": [
                {
                    "produce_id": self.produce_id,
                    "quantity": 10,
                    "price_per_unit": 30.0
                }
            ],
            "total_amount": 300.0,
            "delivery_address": "123 Test Street, Delhi, India"
        }
        
        success, response = self.run_test(
            "Create Order (Buyer)",
            "POST",
            "orders",
            200,
            data=order_data,
            token=self.buyer_token
        )
        
        if success and 'id' in response:
            self.order_id = response['id']
            print(f"   Order ID: {self.order_id}")
            return True
        return False

    def test_farmer_cannot_create_order(self):
        """Test that farmer cannot create orders"""
        if not self.produce_id:
            return False
            
        order_data = {
            "items": [
                {
                    "produce_id": self.produce_id,
                    "quantity": 5,
                    "price_per_unit": 30.0
                }
            ],
            "total_amount": 150.0,
            "delivery_address": "456 Farmer Street, Punjab, India"
        }
        
        success, response = self.run_test(
            "Create Order (Farmer - Should Fail)",
            "POST",
            "orders",
            403,
            data=order_data,
            token=self.farmer_token
        )
        return success

    def test_get_buyer_orders(self):
        """Test getting buyer's orders"""
        success, response = self.run_test(
            "Get My Orders (Buyer)",
            "GET",
            "orders/my",
            200,
            token=self.buyer_token
        )
        return success

    def test_get_farmer_orders(self):
        """Test getting farmer's orders"""
        success, response = self.run_test(
            "Get My Orders (Farmer)",
            "GET",
            "orders/my",
            200,
            token=self.farmer_token
        )
        return success

    def test_update_order_status(self):
        """Test updating order status as farmer"""
        if not self.order_id:
            return False
            
        success, response = self.run_test(
            "Update Order Status (Farmer)",
            "PUT",
            f"orders/{self.order_id}/status",
            200,
            params={"status": "confirmed"},
            token=self.farmer_token
        )
        return success

    def test_buyer_cannot_update_order_status(self):
        """Test that buyer cannot update order status"""
        if not self.order_id:
            return False
            
        success, response = self.run_test(
            "Update Order Status (Buyer - Should Fail)",
            "PUT",
            f"orders/{self.order_id}/status",
            403,
            params={"status": "delivered"},
            token=self.buyer_token
        )
        return success

    def test_get_market_rates(self):
        """Test getting market rates"""
        success, response = self.run_test(
            "Get Market Rates",
            "GET",
            "market-rates",
            200
        )
        return success

    def test_get_farmer_stats(self):
        """Test getting farmer statistics"""
        success, response = self.run_test(
            "Get Stats (Farmer)",
            "GET",
            "stats",
            200,
            token=self.farmer_token
        )
        return success

    def test_get_buyer_stats(self):
        """Test getting buyer statistics"""
        success, response = self.run_test(
            "Get Stats (Buyer)",
            "GET",
            "stats",
            200,
            token=self.buyer_token
        )
        return success

    def test_delete_produce(self):
        """Test deleting produce as farmer"""
        if not self.produce_id:
            return False
            
        success, response = self.run_test(
            "Delete Produce (Farmer)",
            "DELETE",
            f"produce/{self.produce_id}",
            200,
            token=self.farmer_token
        )
        return success

    def test_buyer_cannot_delete_produce(self):
        """Test that buyer cannot delete produce"""
        # Create another produce item first
        produce_data = {
            "name": "Test Wheat",
            "category": "Grains",
            "quantity": 50,
            "unit": "kg",
            "price_per_unit": 20.0,
            "location": "Punjab, India",
            "description": "Test wheat for deletion test"
        }
        
        success, response = self.run_test(
            "Add Test Produce for Deletion",
            "POST",
            "produce",
            200,
            data=produce_data,
            token=self.farmer_token
        )
        
        if success and 'id' in response:
            test_produce_id = response['id']
            success, response = self.run_test(
                "Delete Produce (Buyer - Should Fail)",
                "DELETE",
                f"produce/{test_produce_id}",
                403,
                token=self.buyer_token
            )
            return success
        return False

def main():
    print("🌾 KrishiConnect API Testing Suite")
    print("=" * 50)
    
    tester = KrishiConnectAPITester()
    
    # Test sequence
    test_sequence = [
        # Authentication Tests
        ("Farmer Registration", tester.test_farmer_registration),
        ("Buyer Registration", tester.test_buyer_registration),
        ("Farmer Login", tester.test_farmer_login),
        ("Buyer Login", tester.test_buyer_login),
        ("Auth Me - Farmer", tester.test_auth_me_farmer),
        ("Auth Me - Buyer", tester.test_auth_me_buyer),
        
        # Produce Management Tests
        ("Add Produce", tester.test_add_produce),
        ("Get All Produce", tester.test_get_all_produce),
        ("Get My Produce - Farmer", tester.test_get_my_produce_farmer),
        ("Get My Produce - Buyer (Forbidden)", tester.test_get_my_produce_buyer_forbidden),
        ("Search Produce", tester.test_search_produce),
        ("Update Produce", tester.test_update_produce),
        ("Update Produce - Buyer (Forbidden)", tester.test_buyer_cannot_update_produce),
        
        # Order Management Tests
        ("Create Order - Buyer", tester.test_create_order),
        ("Create Order - Farmer (Forbidden)", tester.test_farmer_cannot_create_order),
        ("Get Buyer Orders", tester.test_get_buyer_orders),
        ("Get Farmer Orders", tester.test_get_farmer_orders),
        ("Update Order Status - Farmer", tester.test_update_order_status),
        ("Update Order Status - Buyer (Forbidden)", tester.test_buyer_cannot_update_order_status),
        
        # Other Features
        ("Get Market Rates", tester.test_get_market_rates),
        ("Get Farmer Stats", tester.test_get_farmer_stats),
        ("Get Buyer Stats", tester.test_get_buyer_stats),
        
        # Cleanup Tests
        ("Delete Produce - Buyer (Forbidden)", tester.test_buyer_cannot_delete_produce),
        ("Delete Produce - Farmer", tester.test_delete_produce),
    ]
    
    failed_tests = []
    
    for test_name, test_func in test_sequence:
        try:
            if not test_func():
                failed_tests.append(test_name)
        except Exception as e:
            print(f"❌ {test_name} - Exception: {str(e)}")
            failed_tests.append(test_name)
    
    # Print final results
    print("\n" + "=" * 50)
    print("📊 FINAL TEST RESULTS")
    print("=" * 50)
    print(f"Tests Run: {tester.tests_run}")
    print(f"Tests Passed: {tester.tests_passed}")
    print(f"Tests Failed: {tester.tests_run - tester.tests_passed}")
    print(f"Success Rate: {(tester.tests_passed/tester.tests_run)*100:.1f}%")
    
    if failed_tests:
        print(f"\n❌ FAILED TESTS ({len(failed_tests)}):")
        for test in failed_tests:
            print(f"   - {test}")
    else:
        print("\n✅ ALL TESTS PASSED!")
    
    return 0 if len(failed_tests) == 0 else 1

if __name__ == "__main__":
    sys.exit(main())