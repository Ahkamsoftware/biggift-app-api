import axios from 'axios';
import MockAdapter from 'axios-mock-adapter';
import themesData from '../assets/themes.json';
import aboutData from '../assets/about.json';
import usersData from '../assets/users.json';

// Create a mock adapter instance
const mock = new MockAdapter(axios, { delayResponse: 500 });

// In-memory users array (starts with data from users.json)
let users = [...usersData];

// Mock the themes API endpoint
mock.onGet('/api/themes').reply(200, {
  success: true,
  data: themesData
});

// Mock the catalogue request endpoint
mock.onPost('/api/catalogue-request').reply(200, {
  success: true,
  message: 'Catalogue request submitted successfully'
});

// Mock the about API endpoint
mock.onGet('/api/about').reply(200, {
  success: true,
  data: aboutData
});

// Mock login endpoint
mock.onPost('/api/login').reply((config) => {
  const { email, password } = JSON.parse(config.data);
  
  const user = users.find(u => u.email === email && u.password === password);
  
  if (user) {
    const { password: _, ...userWithoutPassword } = user;
    return [200, {
      success: true,
      data: {
        token: `fake-jwt-token-${user.id}`,
        user: userWithoutPassword
      }
    }];
  } else {
    return [401, {
      success: false,
      message: 'Invalid email or password'
    }];
  }
});

// Mock register endpoint
mock.onPost('/api/register').reply((config) => {
  const { name, email, phone, password } = JSON.parse(config.data);
  
  // Check if user already exists
  const existingUser = users.find(u => u.email === email);
  
  if (existingUser) {
    return [400, {
      success: false,
      message: 'User with this email already exists'
    }];
  }
  
  // Create new user
  const newUser = {
    id: users.length + 1,
    name,
    email,
    phone,
    password
  };
  
  users.push(newUser);
  
  const { password: _, ...userWithoutPassword } = newUser;
  return [201, {
    success: true,
    data: {
      token: `fake-jwt-token-${newUser.id}`,
      user: userWithoutPassword
    }
  }];
});

// Mock profile endpoints
mock.onGet('/mock/profile.json').reply(200, {
  "id": 1,
  "name": "John Doe",
  "email": "john.doe@company.com",
  "phone": "9454534777",
  "company": "Tech Solutions Inc.",
  "designation": "Marketing Manager",
  "avatar": "https://images.unsplash.com/photo-1502685104226-ee32379fefbe",
  "orders": 3,
  "favorites": 2
});

// Mock address endpoints
mock.onGet('/mock/address.json').reply(200, [
  {
    "id": 1,
    "type": "Office",
    "name": "Tech Solutions Inc.",
    "address": "123 Business Park, Sector 18",
    "city": "Gurgaon",
    "state": "Haryana",
    "pincode": "122015",
    "phone": "011-45678901",
    "isDefault": true
  },
  {
    "id": 2,
    "type": "Home",
    "name": "John Doe",
    "address": "456 Residential Complex, Block A",
    "city": "New Delhi",
    "state": "Delhi",
    "pincode": "110001",
    "phone": "9454534777",
    "isDefault": false
  },
  {
    "id": 3,
    "type": "Custom",
    "name": "Rent 120",
    "address": "789 Rental Plaza, Near Central Mall",
    "city": "Bangalore",
    "state": "Karnataka",
    "pincode": "560001",
    "phone": "9876543210",
    "isDefault": false
  }
]);

// Mock favorites endpoints
mock.onGet('/mock/favorites.json').reply(200, [
  {
    "id": 1,
    "name": "Premium Cotton T-Shirt",
    "price": 899,
    "originalPrice": 1199,
    "image": "https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?w=600&auto=format&fit=crop&q=60&ixlib=rb-4.1.0&ixid=M3wxMjA3fDB8MHxzZWFyY2h8M3x8dCUyMHNoaXJ0fGVufDB8fDB8fHww",
    "category": "Apparel",
    "rating": 4.5,
    "inStock": true
  },
  {
    "id": 2,
    "name": "Wireless Power Bank",
    "price": 2499,
    "originalPrice": 2999,
    "image": "https://images.unsplash.com/photo-1632156752398-2b2cb4e6c907?q=80&w=1026&auto=format&fit=crop&ixlib=rb-4.1.0&ixid=M3wxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8fA%3D%3D",
    "category": "Electronics", 
    "rating": 4.8,
    "inStock": true
  },
  {
    "id": 3,
    "name": "Wired Power Bank",
    "price": 2499,
    "originalPrice": 2999,
    "image": "https://images.unsplash.com/photo-1632156752398-2b2cb4e6c907?q=80&w=1026&auto=format&fit=crop&ixlib=rb-4.1.0&ixid=M3wxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8fA%3D%3D",
    "category": "Electronics", 
    "rating": 4.8,
    "inStock": true
  },
  {
    "id": 4,
    "name": "Charger",
    "price": 2499,
    "originalPrice": 2999,
    "image": "https://images.unsplash.com/photo-1632156752398-2b2cb4e6c907?q=80&w=1026&auto=format&fit=crop&ixlib=rb-4.1.0&ixid=M3wxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8fA%3D%3D",
    "category": "Electronics", 
    "rating": 4.8,
    "inStock": true
  }
]);

// Mock orders endpoints
mock.onGet('/mock/orders.json').reply(200, [
  {
    "id": "ORD-001",
    "orderNumber": "ORD-001",
    "date": "15/01/2024",
    "status": "Delivered",
    "total": 2550,
    "items": [
      {
        "name": "Premium Welcome Kit",
        "image": "https://images.unsplash.com/photo-1722888061836-b3bae5fc5320?w=600&auto=format&fit=crop&q=60&ixlib=rb-4.1.0&ixid=M3wxMjA3fDB8MHxzZWFyY2h8M3x8cHJlbWl1bW4lMjB3ZWxjb21lJTIwa2l0fGVufDB8fDB8fHww",
        "qty": 1,
        "price": 1500
      },
      {
        "name": "Branded T-Shirt",
        "image": "https://images.unsplash.com/photo-1722888061836-b3bae5fc5320?w=600&auto=format&fit=crop&q=60&ixlib=rb-4.1.0&ixid=M3wxMjA3fDB8MHxzZWFyY2h8M3x8cHJlbWl1bW4lMjB3ZWxjb21lJTIwa2l0fGVufDB8fDB8fHww",
        "qty": 1,
        "price": 1050
      }
    ],
    "deliveryAddress": "Tech Solutions Inc., 123 Business Park"
  },
  {
    "id": "ORD-002",
    "orderNumber": "ORD-002",
    "date": "10/01/2024",
    "status": "Out for Delivery",
    "total": 1250,
    "items": [
      {
        "name": "Branded Water Bottle",
        "image": "https://images.unsplash.com/photo-1695793303287-d5f4005ed721?w=600&auto=format&fit=crop&q=60&ixlib=rb-4.1.0&ixid=M3wxMjA3fDB8MHxzZWFyY2h8MTJ8fEJyYW5kZWQlMjBXYXRlciUyMEJvdHRsZXxlbnwwfHwwfHx8MA%3D%3D",
        "qty": 2,
        "price": 250
      },
      {
        "name": "Notebook",
        "image": "https://images.unsplash.com/photo-1524995997946-a1c2e315a42f?ixlib=rb-4.0.3&auto=format&fit=crop&w=400&q=80",
        "qty": 1,
        "price": 750
      }
    ],
    "deliveryAddress": "Home Address, 456 Residential Complex"
  },
  {
    "id": "ORD-003",
    "orderNumber": "ORD-003",
    "date": "05/01/2024",
    "status": "Processing",
    "total": 3200,
    "items": [
      {
        "name": "Corporate Gift Set",
        "image": "https://plus.unsplash.com/premium_photo-1728609343439-f254cfd8faaa?w=600&auto=format&fit=crop&q=60&ixlib=rb-4.1.0&ixid=M3wxMjA3fDB8MHxzZWFyY2h8NjV8fENvcnBvcmF0ZSUyMEdpZnQlMjBTZXR8ZW58MHx8MHx8fDA%3D",
        "qty": 1,
        "price": 2000
      }
    
    ],
    "deliveryAddress": "Tech Solutions Inc., 123 Business Park"
  }
]
);
// Products API endpoints
export const fetchProducts = async () => {
  return axios.get('/data/products.json');
};

export const fetchCustomizationOptions = async () => {
  return axios.get('/data/customization.json');
};
export const fetchCart = async () => {
  return axios.get('/data/cart.json');
};
export default mock;