from fastapi import FastAPI, APIRouter, HTTPException, Depends, UploadFile, File, Form
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from fastapi.middleware.cors import CORSMiddleware
from dotenv import load_dotenv
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
import jwt
import bcrypt
from datetime import datetime, timedelta, timezone
from pathlib import Path
from pydantic import BaseModel, Field, EmailStr
from typing import List, Optional, Dict, Any
import uuid
import base64

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

# MongoDB connection
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client["krishiconnect"]

# JWT Configuration
JWT_SECRET = os.environ.get('JWT_SECRET', 'your-secret-key-change-in-production')
JWT_ALGORITHM = "HS256"
JWT_EXPIRATION_HOURS = 24

app = FastAPI(title="KrishiConnect API")
api_router = APIRouter(prefix="/api")
security = HTTPBearer()

# Pydantic Models
class UserCreate(BaseModel):
    name: str
    email: EmailStr
    password: str
    phone: str
    role: str  # "farmer" or "buyer"
    location: str

class UserLogin(BaseModel):
    email: EmailStr
    password: str

class User(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    name: str
    email: EmailStr
    phone: str
    role: str
    location: str
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class ProduceCreate(BaseModel):
    name: str
    category: str
    quantity: int
    unit: str
    price_per_unit: float
    location: str
    description: str
    image_base64: Optional[str] = None

class Produce(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    farmer_id: str
    farmer_name: str
    name: str
    category: str
    quantity: int
    unit: str
    price_per_unit: float
    location: str
    description: str
    image_url: Optional[str] = None
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    status: str = "available"

class CartItem(BaseModel):
    produce_id: str
    quantity: int
    price_per_unit: float

class OrderCreate(BaseModel):
    items: List[CartItem]
    total_amount: float
    delivery_address: str

class Order(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    buyer_id: str
    buyer_name: str
    farmer_id: str
    farmer_name: str
    items: List[Dict[str, Any]]
    total_amount: float
    delivery_address: str
    status: str = "pending"
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class MarketRate(BaseModel):
    crop_name: str
    state: str
    market: str
    variety: str
    min_price: float
    max_price: float
    modal_price: float
    date: str

# Authentication helpers
def hash_password(password: str) -> str:
    return bcrypt.hashpw(password.encode('utf-8'), bcrypt.gensalt()).decode('utf-8')

def verify_password(password: str, hashed: str) -> bool:
    return bcrypt.checkpw(password.encode('utf-8'), hashed.encode('utf-8'))

def create_jwt_token(user_data: dict) -> str:
    payload = {
        "user_id": user_data["id"],
        "email": user_data["email"],
        "role": user_data["role"],
        "exp": datetime.now(timezone.utc) + timedelta(hours=JWT_EXPIRATION_HOURS)
    }
    return jwt.encode(payload, JWT_SECRET, algorithm=JWT_ALGORITHM)

async def get_current_user(credentials: HTTPAuthorizationCredentials = Depends(security)):
    try:
        payload = jwt.decode(credentials.credentials, JWT_SECRET, algorithms=[JWT_ALGORITHM])
        user_id = payload.get("user_id")
        if user_id is None:
            raise HTTPException(status_code=401, detail="Invalid token")
        
        user = await db.users.find_one({"id": user_id})
        if user is None:
            raise HTTPException(status_code=401, detail="User not found")
        
        return User(**user)
    except jwt.ExpiredSignatureError:
        raise HTTPException(status_code=401, detail="Token expired")
    except jwt.JWTError:
        raise HTTPException(status_code=401, detail="Invalid token")

# Authentication endpoints
@api_router.post("/auth/register")
async def register(user_data: UserCreate):
    # Check if user already exists
    existing_user = await db.users.find_one({"email": user_data.email})
    if existing_user:
        raise HTTPException(status_code=400, detail="Email already registered")
    
    # Hash password
    hashed_password = hash_password(user_data.password)
    
    # Create user
    user = User(
        name=user_data.name,
        email=user_data.email,
        phone=user_data.phone,
        role=user_data.role,
        location=user_data.location
    )
    
    user_dict = user.dict()
    user_dict["password"] = hashed_password
    
    await db.users.insert_one(user_dict)
    
    # Create JWT token
    token = create_jwt_token(user.dict())
    
    return {"user": user, "token": token, "message": "User registered successfully"}

@api_router.post("/auth/login")
async def login(user_data: UserLogin):
    # Find user
    user = await db.users.find_one({"email": user_data.email})
    if not user:
        raise HTTPException(status_code=401, detail="Invalid credentials")
    
    # Verify password
    if not verify_password(user_data.password, user["password"]):
        raise HTTPException(status_code=401, detail="Invalid credentials")
    
    # Create JWT token
    user_obj = User(**user)
    token = create_jwt_token(user_obj.dict())
    
    return {"user": user_obj, "token": token, "message": "Login successful"}

@api_router.get("/auth/me")
async def get_me(current_user: User = Depends(get_current_user)):
    return current_user

# Produce endpoints
@api_router.post("/produce", response_model=Produce)
async def create_produce(
    produce_data: ProduceCreate,
    current_user: User = Depends(get_current_user)
):
    if current_user.role != "farmer":
        raise HTTPException(status_code=403, detail="Only farmers can add produce")
    
    produce = Produce(
        farmer_id=current_user.id,
        farmer_name=current_user.name,
        name=produce_data.name,
        category=produce_data.category,
        quantity=produce_data.quantity,
        unit=produce_data.unit,
        price_per_unit=produce_data.price_per_unit,
        location=produce_data.location,
        description=produce_data.description,
        image_url=produce_data.image_base64  # Store base64 directly for now
    )
    
    await db.produce.insert_one(produce.dict())
    return produce

@api_router.get("/produce", response_model=List[Produce])
async def get_produce(
    category: Optional[str] = None,
    location: Optional[str] = None,
    search: Optional[str] = None
):
    query = {"status": "available"}
    
    if category:
        query["category"] = category
    if location:
        query["location"] = {"$regex": location, "$options": "i"}
    if search:
        query["$or"] = [
            {"name": {"$regex": search, "$options": "i"}},
            {"description": {"$regex": search, "$options": "i"}}
        ]
    
    produce_list = await db.produce.find(query).to_list(length=None)
    return [Produce(**produce) for produce in produce_list]

@api_router.get("/produce/my", response_model=List[Produce])
async def get_my_produce(current_user: User = Depends(get_current_user)):
    if current_user.role != "farmer":
        raise HTTPException(status_code=403, detail="Only farmers can view their produce")
    
    produce_list = await db.produce.find({"farmer_id": current_user.id}).to_list(length=None)
    return [Produce(**produce) for produce in produce_list]

@api_router.put("/produce/{produce_id}")
async def update_produce(
    produce_id: str,
    produce_data: ProduceCreate,
    current_user: User = Depends(get_current_user)
):
    if current_user.role != "farmer":
        raise HTTPException(status_code=403, detail="Only farmers can update produce")
    
    existing_produce = await db.produce.find_one({"id": produce_id, "farmer_id": current_user.id})
    if not existing_produce:
        raise HTTPException(status_code=404, detail="Produce not found")
    
    update_data = produce_data.dict()
    if produce_data.image_base64:
        update_data["image_url"] = produce_data.image_base64
    
    await db.produce.update_one({"id": produce_id}, {"$set": update_data})
    return {"message": "Produce updated successfully"}

@api_router.delete("/produce/{produce_id}")
async def delete_produce(
    produce_id: str,
    current_user: User = Depends(get_current_user)
):
    if current_user.role != "farmer":
        raise HTTPException(status_code=403, detail="Only farmers can delete produce")
    
    result = await db.produce.delete_one({"id": produce_id, "farmer_id": current_user.id})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Produce not found")
    
    return {"message": "Produce deleted successfully"}

# Order endpoints
@api_router.post("/orders", response_model=Order)
async def create_order(
    order_data: OrderCreate,
    current_user: User = Depends(get_current_user)
):
    if current_user.role != "buyer":
        raise HTTPException(status_code=403, detail="Only buyers can place orders")
    
    # Get produce details for the order
    items_with_details = []
    total_calculated = 0
    farmer_id = None
    farmer_name = None
    
    for item in order_data.items:
        produce = await db.produce.find_one({"id": item.produce_id})
        if not produce:
            raise HTTPException(status_code=404, detail=f"Produce {item.produce_id} not found")
        
        if produce["quantity"] < item.quantity:
            raise HTTPException(status_code=400, detail=f"Insufficient quantity for {produce['name']}")
        
        if farmer_id is None:
            farmer_id = produce["farmer_id"]
            farmer_name = produce["farmer_name"]
        elif farmer_id != produce["farmer_id"]:
            raise HTTPException(status_code=400, detail="All items must be from the same farmer")
        
        item_total = item.quantity * item.price_per_unit
        total_calculated += item_total
        
        items_with_details.append({
            "produce_id": item.produce_id,
            "produce_name": produce["name"],
            "quantity": item.quantity,
            "price_per_unit": item.price_per_unit,
            "total": item_total
        })
    
    # Create order
    order = Order(
        buyer_id=current_user.id,
        buyer_name=current_user.name,
        farmer_id=farmer_id,
        farmer_name=farmer_name,
        items=items_with_details,
        total_amount=total_calculated,
        delivery_address=order_data.delivery_address
    )
    
    await db.orders.insert_one(order.dict())
    
    # Update produce quantities
    for item in order_data.items:
        await db.produce.update_one(
            {"id": item.produce_id},
            {"$inc": {"quantity": -item.quantity}}
        )
    
    return order

@api_router.get("/orders/my", response_model=List[Order])
async def get_my_orders(current_user: User = Depends(get_current_user)):
    if current_user.role == "buyer":
        orders = await db.orders.find({"buyer_id": current_user.id}).to_list(length=None)
    else:  # farmer
        orders = await db.orders.find({"farmer_id": current_user.id}).to_list(length=None)
    
    return [Order(**order) for order in orders]

@api_router.put("/orders/{order_id}/status")
async def update_order_status(
    order_id: str,
    status: str,
    current_user: User = Depends(get_current_user)
):
    order = await db.orders.find_one({"id": order_id})
    if not order:
        raise HTTPException(status_code=404, detail="Order not found")
    
    # Only farmer can update order status
    if current_user.role != "farmer" or order["farmer_id"] != current_user.id:
        raise HTTPException(status_code=403, detail="Not authorized to update this order")
    
    await db.orders.update_one({"id": order_id}, {"$set": {"status": status}})
    return {"message": "Order status updated successfully"}

# Market rates endpoint (mock data)
@api_router.get("/market-rates", response_model=List[MarketRate])
async def get_market_rates():
    # Mock government market rates data
    mock_rates = [
        MarketRate(
            crop_name="Rice",
            state="Punjab",
            market="Amritsar",
            variety="PR-121",
            min_price=1800,
            max_price=2100,
            modal_price=1950,
            date="2024-01-15"
        ),
        MarketRate(
            crop_name="Wheat",
            state="Haryana",
            market="Karnal",
            variety="HD-3086",
            min_price=2000,
            max_price=2300,
            modal_price=2150,
            date="2024-01-15"
        ),
        MarketRate(
            crop_name="Onion",
            state="Maharashtra",
            market="Nashik",
            variety="Red",
            min_price=1500,
            max_price=2000,
            modal_price=1750,
            date="2024-01-15"
        ),
        MarketRate(
            crop_name="Tomato",
            state="Karnataka",
            market="Bangalore",
            variety="Hybrid",
            min_price=800,
            max_price=1200,
            modal_price=1000,
            date="2024-01-15"
        )
    ]
    return mock_rates

# Statistics endpoint
@api_router.get("/stats")
async def get_stats(current_user: User = Depends(get_current_user)):
    if current_user.role == "farmer":
        produce_count = await db.produce.count_documents({"farmer_id": current_user.id})
        orders_count = await db.orders.count_documents({"farmer_id": current_user.id})
        total_revenue = await db.orders.aggregate([
            {"$match": {"farmer_id": current_user.id}},
            {"$group": {"_id": None, "total": {"$sum": "$total_amount"}}}
        ]).to_list(length=1)
        revenue = total_revenue[0]["total"] if total_revenue else 0
        
        return {
            "produce_count": produce_count,
            "orders_count": orders_count,
            "total_revenue": revenue
        }
    else:  # buyer
        orders_count = await db.orders.count_documents({"buyer_id": current_user.id})
        total_spent = await db.orders.aggregate([
            {"$match": {"buyer_id": current_user.id}},
            {"$group": {"_id": None, "total": {"$sum": "$total_amount"}}}
        ]).to_list(length=1)
        spent = total_spent[0]["total"] if total_spent else 0
        
        return {
            "orders_count": orders_count,
            "total_spent": spent
        }

# Include router
app.include_router(api_router)

# CORS
app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get('CORS_ORIGINS', '*').split(','),
    allow_methods=["*"],
    allow_headers=["*"],
)

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()