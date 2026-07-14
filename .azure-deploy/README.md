# Azure Deployment Guide

## Prerequisites
- Azure CLI installed (`az` command available)
- Azure subscription with active billing
- GitHub account connected to Azure
- Node.js v18+

## Deployment Steps

### 1. Create Azure Resources

```bash
# Set variables
$resourceGroup = "interiorrhub-rg"
$location = "eastus"
$appServiceBackend = "interiorrhub-api"
$appServiceFrontend = "interiorrhub-web"
$sqlServer = "interiorrhub-sql"
$sqlDatabase = "interiorrhub_db"
$storageAccount = "interiorrhubstorage"

# Login to Azure
az login

# Create resource group
az group create --name $resourceGroup --location $location

# Create Azure SQL Server and Database
az sql server create `
  --resource-group $resourceGroup `
  --name $sqlServer `
  --admin-user azureAdmin `
  --admin-password "YourSecurePassword123!"

az sql db create `
  --resource-group $resourceGroup `
  --server $sqlServer `
  --name $sqlDatabase

# Create Storage Account
az storage account create `
  --name $storageAccount `
  --resource-group $resourceGroup `
  --location $location

# Create App Service Plans
az appservice plan create `
  --name "interiorrhub-plan-api" `
  --resource-group $resourceGroup `
  --sku B2 `
  --is-linux

az appservice plan create `
  --name "interiorrhub-plan-web" `
  --resource-group $resourceGroup `
  --sku S1

# Create App Services
az webapp create `
  --resource-group $resourceGroup `
  --plan "interiorrhub-plan-api" `
  --name $appServiceBackend `
  --runtime "NODE|18-lts"

az staticwebapp create `
  --name $appServiceFrontend `
  --resource-group $resourceGroup `
  --location $location
```

### 2. Deploy Backend

```bash
cd backend

# Configure App Service settings
az webapp config appsettings set `
  --resource-group $resourceGroup `
  --name $appServiceBackend `
  --settings `
    NODE_ENV=production `
    PORT=8080 `
    DB_SERVER=your-server.database.windows.net `
    DB_USER=azureAdmin `
    DB_PASSWORD=YourSecurePassword123! `
    DB_NAME=interiorrhub_db `
    STRIPE_SECRET_KEY=your_stripe_key `
    JWT_SECRET=your_jwt_secret

# Deploy from GitHub
az webapp deployment github-actions add `
  --repo-url https://github.com/mr-reyansh/InteriorHub-AI `
  --branch master `
  --resource-group $resourceGroup `
  --name $appServiceBackend
```

### 3. Deploy Frontend

```bash
cd frontend

# Build
npm run build

# Deploy to Static Web Apps
az staticwebapp create `
  --name interiorrhub-web `
  --resource-group $resourceGroup `
  --source https://github.com/mr-reyansh/InteriorHub-AI `
  --branch master `
  --api-location backend `
  --app-location frontend `
  --output-location dist
```

### 4. Run Database Migrations

```bash
# Connect to Azure SQL and run schema.sql
sqlcmd -S your-server.database.windows.net -U azureAdmin -P "YourSecurePassword123!" -d interiorrhub_db -i database/schema.sql
```

## Production Environment Variables

Set these in Azure Key Vault and reference in App Service:

```
PORT=8080
NODE_ENV=production
DB_SERVER=<your-sql-server>.database.windows.net
DB_USER=<sql-user>
DB_PASSWORD=<secure-password>
DB_NAME=interiorrhub_db
DB_ENCRYPT=true
AZURE_STORAGE_CONNECTION_STRING=<your-storage-connection-string>
AZURE_STORAGE_CONTAINER_NAME=interiorrhub-media
AZURE_COMMUNICATION_CONNECTION_STRING=<your-acs-connection-string>
JWT_SECRET=<random-secure-secret>
JWT_REFRESH_SECRET=<random-secure-secret>
STRIPE_SECRET_KEY=<stripe-production-key>
STRIPE_WEBHOOK_SECRET=<stripe-webhook-key>
FRONTEND_URL=https://interiorrhub-web.azurestaticapps.net
```

## Monitoring

```bash
# View logs
az webapp log tail --name $appServiceBackend --resource-group $resourceGroup

# Monitor performance
az monitor metrics list-definitions --resource /subscriptions/{sub-id}/resourceGroups/$resourceGroup/providers/Microsoft.Web/sites/$appServiceBackend
```

## Rollback

```bash
# Rollback to previous deployment
az webapp deployment slot swap `
  --resource-group $resourceGroup `
  --name $appServiceBackend `
  --slot staging
```
