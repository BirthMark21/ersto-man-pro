# Environment Variables Documentation

This document lists all environment variables required to run the EResto Restaurant Management System.

## Quick Setup

1. Copy `.env.example` to `.env.local`:
   ```bash
   cp .env.example .env.local
   ```

2. Fill in all required variables (marked with ⚠️ **REQUIRED**)

3. Generate secrets:
   ```bash
   # Generate NEXTAUTH_SECRET
   openssl rand -base64 32
   
   # Generate JWT_SECRET
   openssl rand -base64 32
   ```

---

## Required Environment Variables

### 🔐 Authentication & Security

#### `NEXTAUTH_SECRET` ⚠️ **REQUIRED**
- **Purpose**: Secret key for encrypting JWT tokens in NextAuth.js
- **Type**: String (base64 encoded)
- **Generate**: `openssl rand -base64 32`
- **Example**: `aBc123XyZ789...`
- **Used in**: `middleware.ts`, NextAuth configuration

#### `NEXTAUTH_URL` ⚠️ **REQUIRED**
- **Purpose**: Base URL of your application for NextAuth callbacks
- **Type**: String (URL)
- **Development**: `http://localhost:3000`
- **Production**: `https://yourdomain.com`
- **Used in**: NextAuth configuration

#### `GOOGLE_CLIENT_ID` ⚠️ **REQUIRED** (if using Google OAuth)
- **Purpose**: Google OAuth 2.0 Client ID
- **Type**: String
- **Get from**: [Google Cloud Console](https://console.cloud.google.com/apis/credentials)
- **Format**: `xxxxx.apps.googleusercontent.com`
- **Used in**: `app/api/auth/[...nextauth]/auth.ts`

#### `GOOGLE_CLIENT_SECRET` ⚠️ **REQUIRED** (if using Google OAuth)
- **Purpose**: Google OAuth 2.0 Client Secret
- **Type**: String
- **Get from**: [Google Cloud Console](https://console.cloud.google.com/apis/credentials)
- **Used in**: `app/api/auth/[...nextauth]/auth.ts`

#### `JWT_SECRET` ⚠️ **REQUIRED**
- **Purpose**: Secret for JWT token verification
- **Type**: String (base64 encoded)
- **Generate**: `openssl rand -base64 32`
- **Example**: `xYz789AbC123...`
- **Used in**: `lib/auth.ts`

---

### 🗄️ Database

#### `MONGO_URI` ⚠️ **REQUIRED**
- **Purpose**: MongoDB connection string
- **Type**: String (MongoDB URI)
- **Local**: `mongodb://localhost:27017/eresto_new`
- **Atlas**: `mongodb+srv://username:password@cluster.mongodb.net/eresto_new`
- **Default**: `mongodb://localhost:27017/eresto_new` (if not set)
- **Used in**: `lib/mongodb.ts`
- **Note**: Must include database name

---

### ☁️ AWS S3 / File Storage

#### `AWS_ACCESS_KEY_ID` ⚠️ **REQUIRED** (for file uploads)
- **Purpose**: AWS S3 access key ID
- **Type**: String
- **Get from**: AWS IAM Console or S3-compatible service
- **Used in**: `lib/s3config.ts`, `lib/s3tr.ts`

#### `AWS_SECRET_ACCESS_KEY` ⚠️ **REQUIRED** (for file uploads)
- **Purpose**: AWS S3 secret access key
- **Type**: String
- **Get from**: AWS IAM Console or S3-compatible service
- **Used in**: `lib/s3config.ts`, `lib/s3tr.ts`

#### `AWS_ENDPOINT_URL_S3` ⚠️ **REQUIRED** (for S3-compatible services)
- **Purpose**: S3-compatible service endpoint URL
- **Type**: String (URL)
- **AWS S3**: Leave empty or use `s3.amazonaws.com`
- **Tigris/Fly.io**: `https://fly.storage.tigris.dev`
- **Custom**: `https://your-s3-endpoint.com`
- **Used in**: `lib/s3config.ts`, `lib/s3tr.ts`

#### `AWS_REGION` (Optional)
- **Purpose**: AWS region for S3
- **Type**: String
- **Default**: `"auto"`
- **Examples**: `us-east-1`, `eu-west-1`, `auto`
- **Used in**: `lib/s3config.ts`, `lib/s3tr.ts`

#### `S3_BUCKET_NAME` (Optional)
- **Purpose**: S3 bucket name for storing files
- **Type**: String
- **Default**: `"eresto"`
- **Used in**: `utils/uploadImages.ts`, `lib/s3tr.ts`

#### `S3_BASE_URL` (Optional)
- **Purpose**: Base URL for constructing public file URLs
- **Type**: String (URL)
- **Default**: `"https://fly.storage.tigris.dev"`
- **Example**: `https://fly.storage.tigris.dev`
- **Used in**: `utils/uploadImages.ts`, `lib/s3tr.ts`

---

### ⚙️ Application Settings

#### `NODE_ENV` (Optional)
- **Purpose**: Node.js environment
- **Type**: String
- **Values**: `development`, `production`, `test`
- **Default**: Automatically set by Next.js
- **Used in**: `lib/mongodb.ts` (for connection pooling)

---

## Environment Variable Usage by File

### Authentication
- `app/api/auth/[...nextauth]/auth.ts`
  - `GOOGLE_CLIENT_ID`
  - `GOOGLE_CLIENT_SECRET`
  - `NEXTAUTH_SECRET` (via NextAuth)
  - `NEXTAUTH_URL` (via NextAuth)

### Database
- `lib/mongodb.ts`
  - `MONGO_URI`
  - `NODE_ENV`

### File Storage
- `lib/s3config.ts`
  - `AWS_ACCESS_KEY_ID`
  - `AWS_SECRET_ACCESS_KEY`
  - `AWS_REGION`
  - `AWS_ENDPOINT_URL_S3`

- `lib/s3tr.ts`
  - `AWS_ACCESS_KEY_ID`
  - `AWS_SECRET_ACCESS_KEY`
  - `AWS_REGION`
  - `AWS_ENDPOINT_URL_S3`
  - `S3_BUCKET_NAME`
  - `S3_BASE_URL`

- `utils/uploadImages.ts`
  - `S3_BUCKET_NAME`
  - `S3_BASE_URL`

### Security
- `middleware.ts`
  - `NEXTAUTH_SECRET`

- `lib/auth.ts`
  - `JWT_SECRET`

---

## Setup Instructions

### 1. Local Development

Create `.env.local` file in the project root:

```bash
# Copy the example file
cp .env.example .env.local

# Edit with your values
nano .env.local
```

### 2. Production (Vercel)

1. Go to your Vercel project settings
2. Navigate to "Environment Variables"
3. Add each variable with its value
4. Redeploy your application

### 3. Production (Other Platforms)

Set environment variables according to your hosting platform's documentation:
- **Docker**: Use `-e` flag or `.env` file
- **AWS**: Use Systems Manager Parameter Store or Secrets Manager
- **Heroku**: Use `heroku config:set KEY=value`

---

## Security Best Practices

1. ✅ **Never commit `.env.local` or `.env` to version control**
   - Already in `.gitignore`

2. ✅ **Use strong, randomly generated secrets**
   ```bash
   openssl rand -base64 32
   ```

3. ✅ **Use different secrets for development and production**

4. ✅ **Rotate secrets regularly** (especially in production)

5. ✅ **Limit AWS IAM permissions** to only what's needed for S3

6. ✅ **Use environment-specific values** (dev, staging, prod)

7. ✅ **Review access logs** for AWS S3 buckets

---

## Troubleshooting

### "Please define the MONGO_URI environment variable"
- **Solution**: Set `MONGO_URI` in your `.env.local` file

### "Missing NEXTAUTH_SECRET"
- **Solution**: Generate and set `NEXTAUTH_SECRET`

### "Invalid credentials" (AWS S3)
- **Solution**: Verify `AWS_ACCESS_KEY_ID` and `AWS_SECRET_ACCESS_KEY`

### Google OAuth not working
- **Solution**: 
  1. Verify `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET`
  2. Check authorized redirect URIs in Google Console
  3. Ensure `NEXTAUTH_URL` matches your app URL

### Images not uploading
- **Solution**: 
  1. Verify all AWS S3 variables are set
  2. Check S3 bucket permissions
  3. Verify `AWS_ENDPOINT_URL_S3` is correct

---

## Minimum Required Variables

To run the application with basic functionality (without file uploads or Google OAuth):

```env
NEXTAUTH_SECRET=your-secret
NEXTAUTH_URL=http://localhost:3000
MONGO_URI=mongodb://localhost:27017/eresto_new
JWT_SECRET=your-jwt-secret
```

For full functionality, include all variables listed in the "Required" sections above.

---

## Additional Resources

- [NextAuth.js Environment Variables](https://next-auth.js.org/configuration/options)
- [MongoDB Connection Strings](https://www.mongodb.com/docs/manual/reference/connection-string/)
- [AWS S3 Configuration](https://docs.aws.amazon.com/sdk-for-javascript/v3/developer-guide/s3-example-creating-buckets.html)
- [Google OAuth Setup](https://developers.google.com/identity/protocols/oauth2)

