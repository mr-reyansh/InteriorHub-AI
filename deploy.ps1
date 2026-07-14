#!/usr/bin/env pwsh
# InteriorHub AI - Azure Deployment Script
# Run this script to automate Azure resource creation and deployment

param(
    [string]$Environment = "production",
    [string]$Location = "eastus"
)

Write-Host "🚀 InteriorHub AI - Azure Deployment Script" -ForegroundColor Cyan
Write-Host "Environment: $Environment | Location: $Location" -ForegroundColor Yellow

# Configuration
$resourceGroup = "interiorrhub-rg"
$appServiceBackend = "interiorrhub-api"
$appServiceFrontend = "interiorrhub-web"
$sqlServer = "interiorrhub-sql"
$sqlDatabase = "interiorrhub_db"
$storageAccount = "interiorrhubstorage"
$acsResource = "interiorrhub-acs"

# Colors
$Success = "Green"
$Error = "Red"
$Info = "Cyan"

function Write-Success {
    param([string]$Message)
    Write-Host "✓ $Message" -ForegroundColor $Success
}

function Write-Error {
    param([string]$Message)
    Write-Host "✗ $Message" -ForegroundColor $Error
}

function Write-Info {
    param([string]$Message)
    Write-Host "ℹ $Message" -ForegroundColor $Info
}

try {
    # 1. Login to Azure
    Write-Info "Step 1: Logging in to Azure..."
    az account show > $null 2>&1
    if ($LASTEXITCODE -ne 0) {
        az login
    }
    Write-Success "Azure login successful"

    # 2. Create Resource Group
    Write-Info "Step 2: Creating Resource Group..."
    az group create --name $resourceGroup --location $Location
    Write-Success "Resource Group created: $resourceGroup"

    # 3. Create Storage Account
    Write-Info "Step 3: Creating Storage Account..."
    az storage account create `
        --name $storageAccount `
        --resource-group $resourceGroup `
        --location $Location `
        --sku Standard_LRS
    Write-Success "Storage Account created: $storageAccount"

    # 4. Create SQL Server and Database
    Write-Info "Step 4: Creating Azure SQL Server and Database..."
    $sqlPassword = Read-Host "Enter SQL Server admin password (min 12 chars, uppercase, lowercase, numbers, symbols)"
    
    az sql server create `
        --name $sqlServer `
        --resource-group $resourceGroup `
        --location $Location `
        --admin-user azureAdmin `
        --admin-password $sqlPassword
    Write-Success "SQL Server created: $sqlServer"

    az sql db create `
        --resource-group $resourceGroup `
        --server $sqlServer `
        --name $sqlDatabase
    Write-Success "SQL Database created: $sqlDatabase"

    # 5. Create App Service Plan for Backend
    Write-Info "Step 5: Creating App Service Plan for Backend..."
    az appservice plan create `
        --name "interiorrhub-plan-api" `
        --resource-group $resourceGroup `
        --sku B2 `
        --is-linux
    Write-Success "App Service Plan created for API"

    # 6. Create App Service for Backend
    Write-Info "Step 6: Creating App Service for Backend..."
    az webapp create `
        --resource-group $resourceGroup `
        --plan "interiorrhub-plan-api" `
        --name $appServiceBackend `
        --runtime "NODE|18-lts"
    Write-Success "App Service created for backend: $appServiceBackend"

    # 7. Create Static Web App for Frontend
    Write-Info "Step 7: Creating Static Web App for Frontend..."
    az staticwebapp create `
        --name $appServiceFrontend `
        --resource-group $resourceGroup `
        --location $Location `
        --source https://github.com/mr-reyansh/InteriorHub-AI `
        --branch master `
        --app-location frontend `
        --output-location dist
    Write-Success "Static Web App created: $appServiceFrontend"

    # 8. Summary
    Write-Host "`n━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━" -ForegroundColor Cyan
    Write-Host "✅ DEPLOYMENT SETUP COMPLETE!" -ForegroundColor Green
    Write-Host "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━" -ForegroundColor Cyan

    Write-Info "Next Steps:"
    Write-Host "1. Set environment variables in Azure App Service" -ForegroundColor White
    Write-Host "2. Run database migrations" -ForegroundColor White
    Write-Host "3. Deploy backend code" -ForegroundColor White
    Write-Host "4. Deploy frontend code" -ForegroundColor White
    Write-Host "5. Configure GitHub Actions secrets" -ForegroundColor White

    Write-Info "Resources Created:"
    Write-Host "- Resource Group: $resourceGroup" -ForegroundColor White
    Write-Host "- SQL Server: $sqlServer" -ForegroundColor White
    Write-Host "- SQL Database: $sqlDatabase" -ForegroundColor White
    Write-Host "- Storage Account: $storageAccount" -ForegroundColor White
    Write-Host "- App Service (Backend): $appServiceBackend" -ForegroundColor White
    Write-Host "- Static Web App (Frontend): $appServiceFrontend" -ForegroundColor White

} catch {
    Write-Error "Deployment failed: $_"
    exit 1
}
