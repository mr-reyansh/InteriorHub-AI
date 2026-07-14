# Deployment Checklist

## Pre-Deployment

- [ ] All code committed and pushed to GitHub
- [ ] Tests passing locally (`npm run test`)
- [ ] No secrets in code (using .env files)
- [ ] .gitignore includes .env files
- [ ] README.md updated with deployment info
- [ ] Node version compatible (v18+)

## Azure Setup

- [ ] Azure subscription created and active
- [ ] Azure CLI installed locally
- [ ] GitHub connected to Azure (OAuth)
- [ ] Resource group created
- [ ] Azure SQL Database provisioned
- [ ] Azure Storage Account created
- [ ] Azure Communication Services configured
- [ ] Stripe keys obtained (production)

## Backend Deployment

- [ ] Create Azure App Service for backend
- [ ] Configure environment variables in App Service:
  - [ ] DB_SERVER
  - [ ] DB_USER
  - [ ] DB_PASSWORD
  - [ ] JWT secrets
  - [ ] Stripe keys
  - [ ] Azure storage connection strings
- [ ] Run database migrations (`database/schema.sql`)
- [ ] Deploy code to App Service
- [ ] Test API health endpoint
- [ ] Verify database connectivity
- [ ] Check logs for errors

## Frontend Deployment

- [ ] Build frontend locally: `npm run build`
- [ ] Test build output: `npm run preview`
- [ ] Create Azure Static Web App
- [ ] Configure environment variables (if needed)
- [ ] Deploy to Static Web App
- [ ] Verify frontend loads correctly
- [ ] Test API connectivity from frontend
- [ ] Check browser console for errors

## Post-Deployment Testing

- [ ] [ ] Homepage loads correctly
- [ ] [ ] Login/Signup works
- [ ] [ ] Can browse designers
- [ ] [ ] AI Style Match functions
- [ ] [ ] Appointment booking works
- [ ] [ ] Chat functionality works
- [ ] [ ] Payment (Stripe) processes
- [ ] [ ] Admin dashboard accessible
- [ ] [ ] SSL certificate valid
- [ ] [ ] Performance acceptable

## Monitoring & Maintenance

- [ ] Set up Application Insights
- [ ] Configure alerts for errors
- [ ] Set up log aggregation
- [ ] Enable auto-scaling if needed
- [ ] Schedule database backups
- [ ] Set up continuous deployment
- [ ] Monitor costs weekly

## Security Checklist

- [ ] HTTPS/SSL enabled
- [ ] CORS configured correctly
- [ ] Rate limiting enabled
- [ ] JWT secrets are strong
- [ ] No hardcoded credentials
- [ ] Database firewall configured
- [ ] API rate limits set
- [ ] Helmet security headers enabled
- [ ] OWASP best practices implemented
- [ ] Dependencies up to date

## Rollback Plan

- [ ] Keep previous deployment backup
- [ ] Document rollback procedure
- [ ] Test rollback in staging
- [ ] Know how to revert database
- [ ] Have deployment history documented
