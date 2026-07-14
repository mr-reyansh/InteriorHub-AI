# InteriorHub AI - Online Interior Design Consultation Platform

## 🏠 Overview
InteriorHub-AI is a premium **SaaS platform** that connects homeowners with professional interior designers, powered by AI recommendations. It provides a comprehensive solution for interior design consultation, AI-powered style matching, designer marketplace, and furniture shopping—all in one seamless platform.

## ✨ Key Features

### 🤖 **AI-Powered Tools**
- **AI Style Match**: Get instant interior design recommendations based on your preferences
- **GPT-4 Vision Integration**: AI-driven design analysis and suggestions
- **Rule-Based Hybrid Engine**: Intelligent recommendation system

### 👨‍💼 **Designer Marketplace**
- Browse professional interior designers
- View designer portfolios and ratings
- Book consultations directly
- Real-time chat with designers

### 📅 **Consultation Booking**
- Schedule appointments with designers
- Video consultations via Azure Communication Services
- Chat & notifications system

### 🛍️ **E-Commerce Integration**
- Curated furniture catalog
- Product recommendations
- Stripe payment processing
- Order management

### 📊 **Dashboard & Analytics**
- User dashboard (clients, designers, admins)
- Order tracking
- Review & rating system
- Admin analytics

## 🛠️ Tech Stack

### **Frontend**
- React 18 with Vite
- Tailwind CSS + ShadCN UI
- Framer Motion (animations)
- Recharts (analytics)
- Zustand (state management)
- Socket.IO (real-time updates)
- React Hook Form + Zod (form validation)

### **Backend**
- Node.js + Express
- Socket.IO (WebSockets)
- JWT Authentication
- Rate Limiting & Security

### **Database & Cloud**
- Azure SQL Database (MSSQL)
- Azure Blob Storage
- Azure Communication Services
- Stripe Payments

### **Services**
- OpenAI GPT-4 Vision
- Email notifications (Nodemailer/Azure)
- PDF generation (PDFKit)
- Image processing (Sharp)

## 📁 Project Structure
- `/frontend` - React application
- `/backend` - Express API server
- `/database` - SQL schema and seed scripts
- `/docs` - Architecture, API, and ER diagrams

## 🎯 Use Cases
- 🏠 Homeowners looking for interior design inspiration
- 💼 Professional designers managing client interactions
- 🛍️ Furniture retailers selling through the platform
- 👨‍💼 Admins managing the marketplace

## 🚀 Deployment Ready
- Scalable cloud infrastructure (Azure)
- Environment-based configuration
- Security best practices (Helmet, Rate Limiting)
- Logging & monitoring

## Setup Instructions

### 1. Database Setup
1. Create an Azure SQL Database instance (or use local SQL Server).
2. Run the DDL script located at `database/schema.sql` to generate the 16 tables.

### 2. Backend Setup
1. Navigate to `/backend` and run `npm install`.
2. Copy `.env.example` to `.env` and fill in your connection strings and secrets:
   - Azure SQL credentials
   - Azure Blob connection string
   - Stripe keys
   - JWT secrets
3. Start the server:
   ```bash
   npm run dev
   ```
   *The server runs on http://localhost:5000 by default.*

### 3. Frontend Setup
1. Navigate to `/frontend` and run `npm install`.
2. Start the Vite development server:
   ```bash
   npm run dev
   ```
   *The app runs on http://localhost:5173 by default.*

## Azure Deployment

### Backend (Azure VM)
1. Provision an Ubuntu Server VM in Azure.
2. Install Node.js (v18+) and PM2.
3. Clone the repository and run `npm install` in `/backend`.
4. Setup Nginx as a reverse proxy forwarding port 80/443 to localhost:5000.
5. Use PM2 to run the server: `pm2 start server.js --name interiorhub-api`.

### Frontend (Azure Static Web Apps)
1. Build the frontend: `npm run build`.
2. Deploy the `/dist` folder to Azure Static Web Apps or an Azure Storage Account configured for static website hosting.

## Features
- **Real-time Chat**: Powered by Socket.IO with typing indicators and read receipts.
- **Video Consultations**: Azure Communication Services integration.
- **Automated Design Reports**: Beautiful PDF generation with PDFKit.
- **AI Recommendations**: Rule-based engine fallback with GPT-4 Vision support.
- **Secure File Uploads**: Direct to Azure Blob Storage with streaming optimization.
