# Hardware Store Inventory (MERN)

## Setup
1. Install Node.js and MongoDB (or use a free MongoDB Atlas URI).
2. Server:
   cd server && cp .env.example .env   (edit JWT_SECRET, MONGO_URI)
   npm install && npm run dev
3. Client (new terminal):
   cd client && npm install && npm run dev
4. Open http://localhost:5173 and Sign up. The FIRST account becomes admin (can delete items); later accounts are staff.

## Security features
- bcrypt password hashing (12 rounds), JWT with 2h expiry
- Role-based access (only admin can delete)
- Helmet headers, CORS restricted to client URL, login rate limiting
- express-validator input validation, body size limit, mongoose schema validation
- Generic login error messages (no user enumeration)
