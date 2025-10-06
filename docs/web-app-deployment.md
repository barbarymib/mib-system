# Web Application Deployment Guide

## Overview

This guide covers the deployment of the MiB Technology Web Application, a Next.js-based frontend that provides a modern, responsive interface for the multi-company IT request and billing management system.

## Table of Contents

1. [Application Architecture](#application-architecture)
2. [Development Setup](#development-setup)
3. [Build Process](#build-process)
4. [Deployment Options](#deployment-options)
5. [Production Hosting](#production-hosting)
6. [Environment Configuration](#environment-configuration)
7. [Performance Optimization](#performance-optimization)
8. [Monitoring & Analytics](#monitoring--analytics)
9. [Troubleshooting](#troubleshooting)

## Application Architecture

### Technology Stack

- **Framework**: Next.js 13+ with App Router
- **Language**: TypeScript
- **UI Library**: Material-UI (MUI) v5
- **State Management**: React Context API
- **Styling**: Emotion CSS-in-JS
- **Internationalization**: Custom i18n implementation
- **Authentication**: JWT-based with secure token storage
- **Real-time**: Socket.IO client for notifications

### Key Features

- **Responsive Design**: Mobile-first approach with RTL support
- **Bilingual Support**: English and Arabic with dynamic switching
- **Dark/Light Theme**: User preference-based theming
- **Real-time Notifications**: Live updates via WebSocket
- **Progressive Web App**: PWA capabilities for mobile experience
- **SEO Optimized**: Server-side rendering with Next.js

## Development Setup

### Prerequisites

- **Node.js**: Version 18.0 or higher
- **npm**: Version 8.0 or higher (or yarn/pnpm)
- **Git**: For version control

### Local Development

1. **Clone and Navigate:**
```bash
git clone https://github.com/YOUR_USERNAME/mib-technology-system.git
cd mib-technology-system/web
```

2. **Install Dependencies:**
```bash
npm install
# or
yarn install
```

3. **Environment Setup:**
```bash
cp .env.example .env.local
```

4. **Configure Environment Variables:**
```env
# .env.local
NEXT_PUBLIC_API_URL=http://localhost:3001/api/v1
NEXT_PUBLIC_APP_URL=http://localhost:3000
NEXT_PUBLIC_APP_NAME=MiB Technology
NEXT_PUBLIC_APP_DESCRIPTION=Multi-company IT request and billing management system
NEXT_PUBLIC_DEFAULT_LOCALE=en
NEXT_PUBLIC_SUPPORTED_LOCALES=en,ar
NEXT_PUBLIC_MAX_FILE_SIZE=10485760
NEXT_PUBLIC_ALLOWED_FILE_TYPES=jpg,jpeg,png,gif,pdf,doc,docx,xls,xlsx,txt
```

5. **Start Development Server:**
```bash
npm run dev
# or
yarn dev
```

The application will be available at `http://localhost:3000`

### Development Scripts

```bash
# Start development server
npm run dev

# Build for production
npm run build

# Start production server
npm start

# Run linting
npm run lint

# Fix linting issues
npm run lint:fix

# Type checking
npm run type-check

# Run tests
npm test

# Run tests in watch mode
npm run test:watch
```

## Build Process

### Production Build

1. **Build Application:**
```bash
cd web
npm run build
```

2. **Build Output:**
```
.next/
├── static/           # Static assets with hashing
├── server/          # Server-side code
└── standalone/      # Self-contained deployment (if enabled)
```

3. **Build Optimization:**
- **Code Splitting**: Automatic route-based splitting
- **Tree Shaking**: Dead code elimination
- **Minification**: JavaScript and CSS compression
- **Image Optimization**: Next.js Image component optimization
- **Bundle Analysis**: Use `npm run analyze` to inspect bundle size

### Docker Build

1. **Build Docker Image:**
```bash
# From project root
docker build -t mib-web:latest -f web/Dockerfile ./web
```

2. **Run Container:**
```bash
docker run -p 3000:3000 \
  -e NEXT_PUBLIC_API_URL=http://localhost:3001/api/v1 \
  mib-web:latest
```

3. **Multi-stage Dockerfile:**
```dockerfile
# Build stage
FROM node:18-alpine AS builder
WORKDIR /app
COPY package*.json ./
RUN npm ci --only=production
COPY . .
RUN npm run build

# Production stage
FROM node:18-alpine AS runner
WORKDIR /app
ENV NODE_ENV production
RUN addgroup --system --gid 1001 nodejs
RUN adduser --system --uid 1001 nextjs
COPY --from=builder /app/public ./public
COPY --from=builder --chown=nextjs:nodejs /app/.next/standalone ./
COPY --from=builder --chown=nextjs:nodejs /app/.next/static ./.next/static
USER nextjs
EXPOSE 3000
ENV PORT 3000
CMD ["node", "server.js"]
```

## Deployment Options

### 1. Vercel (Recommended for Next.js)

**Automatic Deployment:**
1. Connect GitHub repository to Vercel
2. Configure environment variables in Vercel dashboard
3. Automatic deployments on git push

**Manual Deployment:**
```bash
# Install Vercel CLI
npm i -g vercel

# Deploy
cd web
vercel

# Production deployment
vercel --prod
```

**Environment Variables in Vercel:**
```env
NEXT_PUBLIC_API_URL=https://your-api-domain.com/api/v1
NEXT_PUBLIC_APP_URL=https://your-app-domain.com
NEXT_PUBLIC_APP_NAME=MiB Technology
```

### 2. Netlify

**Deployment Steps:**
1. **Build Settings:**
   - Build command: `npm run build`
   - Publish directory: `.next`
   - Node version: 18

2. **netlify.toml Configuration:**
```toml
[build]
  command = "npm run build"
  publish = ".next"

[build.environment]
  NODE_VERSION = "18"

[[redirects]]
  from = "/*"
  to = "/index.html"
  status = 200

[[headers]]
  for = "/*"
  [headers.values]
    X-Frame-Options = "DENY"
    X-XSS-Protection = "1; mode=block"
    X-Content-Type-Options = "nosniff"
```

### 3. AWS Amplify

**Deployment Configuration:**
```yaml
version: 1
frontend:
  phases:
    preBuild:
      commands:
        - cd web
        - npm ci
    build:
      commands:
        - npm run build
  artifacts:
    baseDirectory: web/.next
    files:
      - '**/*'
  cache:
    paths:
      - web/node_modules/**/*
```

### 4. Self-Hosted (VPS/Dedicated Server)

**Using PM2:**
```bash
# Install PM2 globally
npm install -g pm2

# Build application
npm run build

# Start with PM2
pm2 start npm --name "mib-web" -- start

# Save PM2 configuration
pm2 save
pm2 startup
```

**Nginx Configuration:**
```nginx
server {
    listen 80;
    server_name your-domain.com;

    location / {
        proxy_pass http://localhost:3000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_cache_bypass $http_upgrade;
    }

    # Static assets caching
    location /_next/static/ {
        proxy_pass http://localhost:3000;
        add_header Cache-Control "public, max-age=31536000, immutable";
    }
}
```

## Production Hosting

### Environment Configuration

**Production Environment Variables:**
```env
# .env.production
NEXT_PUBLIC_API_URL=https://api.yourdomain.com/api/v1
NEXT_PUBLIC_APP_URL=https://yourdomain.com
NEXT_PUBLIC_APP_NAME=MiB Technology
NEXT_PUBLIC_APP_DESCRIPTION=Multi-company IT request and billing management system
NEXT_PUBLIC_DEFAULT_LOCALE=en
NEXT_PUBLIC_SUPPORTED_LOCALES=en,ar
NEXT_PUBLIC_MAX_FILE_SIZE=10485760
NEXT_PUBLIC_ALLOWED_FILE_TYPES=jpg,jpeg,png,gif,pdf,doc,docx,xls,xlsx,txt

# Analytics (optional)
NEXT_PUBLIC_GA_TRACKING_ID=GA_MEASUREMENT_ID
NEXT_PUBLIC_HOTJAR_ID=HOTJAR_ID

# Error Tracking (optional)
NEXT_PUBLIC_SENTRY_DSN=SENTRY_DSN

# Feature Flags
NEXT_PUBLIC_ENABLE_PWA=true
NEXT_PUBLIC_ENABLE_ANALYTICS=true
```

### SSL/HTTPS Configuration

**Let's Encrypt with Certbot:**
```bash
# Install Certbot
sudo apt install certbot python3-certbot-nginx

# Obtain SSL certificate
sudo certbot --nginx -d yourdomain.com

# Auto-renewal
sudo crontab -e
# Add: 0 12 * * * /usr/bin/certbot renew --quiet
```

### CDN Configuration

**Cloudflare Setup:**
1. Add domain to Cloudflare
2. Configure DNS records
3. Enable caching rules for static assets
4. Set up page rules for optimization

**Cache Rules:**
```
/_next/static/* - Cache Everything, Edge TTL: 1 year
/api/* - Bypass Cache
/* - Standard Caching
```

## Performance Optimization

### Build Optimization

**next.config.js Configuration:**
```javascript
/** @type {import('next').NextConfig} */
const nextConfig = {
  // Enable experimental features
  experimental: {
    appDir: true,
  },
  
  // Image optimization
  images: {
    domains: ['your-api-domain.com'],
    formats: ['image/webp', 'image/avif'],
  },
  
  // Compression
  compress: true,
  
  // Bundle analyzer (development only)
  ...(process.env.ANALYZE === 'true' && {
    webpack: (config) => {
      config.plugins.push(
        new (require('@next/bundle-analyzer'))({
          enabled: true,
        })
      );
      return config;
    },
  }),
  
  // Internationalization
  i18n: {
    locales: ['en', 'ar'],
    defaultLocale: 'en',
    localeDetection: false,
  },
  
  // Security headers
  async headers() {
    return [
      {
        source: '/(.*)',
        headers: [
          {
            key: 'X-Frame-Options',
            value: 'DENY',
          },
          {
            key: 'X-Content-Type-Options',
            value: 'nosniff',
          },
          {
            key: 'Referrer-Policy',
            value: 'origin-when-cross-origin',
          },
        ],
      },
    ];
  },
};

module.exports = nextConfig;
```

### Runtime Optimization

**Code Splitting:**
```typescript
// Dynamic imports for heavy components
import dynamic from 'next/dynamic';

const HeavyComponent = dynamic(() => import('../components/HeavyComponent'), {
  loading: () => <p>Loading...</p>,
  ssr: false, // Disable SSR for client-only components
});
```

**Image Optimization:**
```typescript
import Image from 'next/image';

// Optimized image component
<Image
  src="/logo.png"
  alt="MiB Technology"
  width={200}
  height={100}
  priority // For above-the-fold images
  placeholder="blur"
  blurDataURL="data:image/jpeg;base64,..."
/>
```

**Font Optimization:**
```typescript
import { Inter } from 'next/font/google';

const inter = Inter({
  subsets: ['latin'],
  display: 'swap',
});

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className={inter.className}>
      <body>{children}</body>
    </html>
  );
}
```

## Monitoring & Analytics

### Performance Monitoring

**Web Vitals Tracking:**
```typescript
// pages/_app.tsx
import { getCLS, getFID, getFCP, getLCP, getTTFB } from 'web-vitals';

function sendToAnalytics(metric: any) {
  // Send to your analytics service
  console.log(metric);
}

export function reportWebVitals(metric: any) {
  sendToAnalytics(metric);
}

// Automatic tracking
getCLS(sendToAnalytics);
getFID(sendToAnalytics);
getFCP(sendToAnalytics);
getLCP(sendToAnalytics);
getTTFB(sendToAnalytics);
```

**Error Tracking with Sentry:**
```typescript
// sentry.client.config.js
import * as Sentry from '@sentry/nextjs';

Sentry.init({
  dsn: process.env.NEXT_PUBLIC_SENTRY_DSN,
  tracesSampleRate: 1.0,
  environment: process.env.NODE_ENV,
});
```

### Analytics Integration

**Google Analytics 4:**
```typescript
// lib/gtag.ts
export const GA_TRACKING_ID = process.env.NEXT_PUBLIC_GA_TRACKING_ID;

export const pageview = (url: string) => {
  window.gtag('config', GA_TRACKING_ID, {
    page_path: url,
  });
};

export const event = ({ action, category, label, value }: any) => {
  window.gtag('event', action, {
    event_category: category,
    event_label: label,
    value: value,
  });
};
```

### Health Checks

**API Health Check:**
```typescript
// pages/api/health.ts
import type { NextApiRequest, NextApiResponse } from 'next';

export default function handler(req: NextApiRequest, res: NextApiResponse) {
  const healthcheck = {
    uptime: process.uptime(),
    message: 'OK',
    timestamp: Date.now(),
    environment: process.env.NODE_ENV,
    version: process.env.npm_package_version,
  };

  try {
    res.status(200).json(healthcheck);
  } catch (error) {
    healthcheck.message = error;
    res.status(503).json(healthcheck);
  }
}
```

## Troubleshooting

### Common Issues

**1. Build Failures:**
```bash
# Clear Next.js cache
rm -rf .next

# Clear node_modules and reinstall
rm -rf node_modules package-lock.json
npm install

# Check for TypeScript errors
npm run type-check
```

**2. Environment Variable Issues:**
```bash
# Verify environment variables are loaded
console.log('API URL:', process.env.NEXT_PUBLIC_API_URL);

# Check if variables are properly prefixed with NEXT_PUBLIC_
# Only NEXT_PUBLIC_ variables are available in the browser
```

**3. Hydration Errors:**
```typescript
// Use dynamic imports for client-only components
import dynamic from 'next/dynamic';

const ClientOnlyComponent = dynamic(
  () => import('../components/ClientOnlyComponent'),
  { ssr: false }
);
```

**4. Memory Issues:**
```bash
# Increase Node.js memory limit
NODE_OPTIONS="--max-old-space-size=4096" npm run build

# Or in package.json
"scripts": {
  "build": "NODE_OPTIONS='--max-old-space-size=4096' next build"
}
```

### Performance Issues

**Bundle Size Analysis:**
```bash
# Install bundle analyzer
npm install --save-dev @next/bundle-analyzer

# Analyze bundle
ANALYZE=true npm run build
```

**Lighthouse Audits:**
```bash
# Install Lighthouse CLI
npm install -g lighthouse

# Run audit
lighthouse http://localhost:3000 --output html --output-path ./lighthouse-report.html
```

### Debugging

**Development Debugging:**
```typescript
// Enable debug mode
const debug = process.env.NODE_ENV === 'development';

if (debug) {
  console.log('Debug info:', data);
}
```

**Production Error Logging:**
```typescript
// Error boundary component
class ErrorBoundary extends React.Component {
  constructor(props: any) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError(error: any) {
    return { hasError: true };
  }

  componentDidCatch(error: any, errorInfo: any) {
    console.error('Error caught by boundary:', error, errorInfo);
    // Send to error tracking service
  }

  render() {
    if (this.state.hasError) {
      return <h1>Something went wrong.</h1>;
    }

    return this.props.children;
  }
}
```

## Security Considerations

### Content Security Policy

```typescript
// next.config.js
const securityHeaders = [
  {
    key: 'Content-Security-Policy',
    value: `
      default-src 'self';
      script-src 'self' 'unsafe-eval' 'unsafe-inline' *.google-analytics.com;
      style-src 'self' 'unsafe-inline' fonts.googleapis.com;
      font-src 'self' fonts.gstatic.com;
      img-src 'self' data: *.google-analytics.com;
      connect-src 'self' *.google-analytics.com;
    `.replace(/\s{2,}/g, ' ').trim()
  }
];
```

### Environment Security

```bash
# Never commit .env files
echo ".env*" >> .gitignore

# Use different .env files for different environments
.env.local          # Local development
.env.development    # Development environment
.env.staging        # Staging environment
.env.production     # Production environment
```

## Maintenance

### Regular Tasks

**Weekly:**
- Update dependencies: `npm update`
- Check for security vulnerabilities: `npm audit`
- Review performance metrics
- Monitor error rates

**Monthly:**
- Update Next.js version
- Review and optimize bundle size
- Update documentation
- Security audit

### Backup Strategy

**Code Backup:**
- Git repository (primary)
- Automated GitHub backups
- Local development backups

**Configuration Backup:**
```bash
# Backup environment configurations
tar -czf config-backup-$(date +%Y%m%d).tar.gz \
  .env.production \
  next.config.js \
  package.json
```

---

**Last Updated**: January 2024  
**Version**: 1.0.0  
**Maintainer**: MiB Technology Team