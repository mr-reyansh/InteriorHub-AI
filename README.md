# InteriorHub AI - Online Interior Design Consultation Platform

A premium SaaS platform connecting homeowners with professional interior designers. Built with a modern, scalable architecture using React, Node.js, and Azure Cloud Services.

## Tech Stack
- **Frontend**: React 18, Vite, Tailwind CSS, ShadCN UI, Framer Motion, Zustand
- **Backend**: Node.js, Express, Socket.IO, PDFKit
- **Database**: Azure SQL Database (mssql)
- **Cloud Storage**: Azure Blob Storage
- **Video & Chat**: Azure Communication Services / Socket.IO
- **Payments**: Stripe
- **AI Engine**: GPT-4 Vision / Rule-based Hybrid Engine

## Project Structure
- `/frontend` - React application
- `/backend` - Express API server
- `/database` - SQL schema and seed scripts
- `/docs` - Architecture, API, and ER diagrams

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
