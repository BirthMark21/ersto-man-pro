# File Storage for Deployment

This document explains how file storage works in different deployment environments.

## Storage Methods

The application automatically selects the best storage method based on your environment:

### 1. **S3 Storage** (Recommended for Production)
- **When used**: When `AWS_ACCESS_KEY_ID`, `AWS_SECRET_ACCESS_KEY`, and `AWS_ENDPOINT_URL_S3` are configured
- **Best for**: Production deployments with high traffic
- **Pros**: Scalable, reliable, CDN-ready
- **Cons**: Requires S3 account and configuration

### 2. **MongoDB GridFS** (Automatic Fallback)
- **When used**: 
  - In serverless environments (Vercel, AWS Lambda, Railway, Fly.io)
  - When S3 is not configured
- **Best for**: Serverless deployments, small to medium files
- **Pros**: Works everywhere, no additional setup needed
- **Cons**: Uses database storage, may have size limits

### 3. **Local File Storage** (Development Only)
- **When used**: Local development when not in serverless environment
- **Best for**: Local development and testing
- **Pros**: Simple, no configuration needed
- **Cons**: Doesn't work in serverless environments

## Automatic Selection

The system automatically chooses the storage method in this order:

```
1. S3 (if configured) → Use S3
2. Serverless environment → Use GridFS
3. Local development → Use local file storage
```

## Deployment Scenarios

### Vercel Deployment

**Automatic**: Uses MongoDB GridFS (no configuration needed)

```env
# .env in Vercel
MONGO_URI=your_mongodb_connection_string
# No S3 config needed - GridFS will be used automatically
```

**With S3** (Optional, recommended for production):
```env
AWS_ACCESS_KEY_ID=your_key
AWS_SECRET_ACCESS_KEY=your_secret
AWS_ENDPOINT_URL_S3=https://your-s3-endpoint.com
S3_BUCKET_NAME=your-bucket
```

### Railway / Fly.io / Render

**Automatic**: Uses MongoDB GridFS

**With S3**: Configure S3 environment variables to use S3 instead

### Traditional VPS / Dedicated Server

**Local Storage**: Works if you have persistent disk storage

**GridFS**: Works automatically (recommended)

**S3**: Configure S3 environment variables to use S3

## Environment Variables

### For S3 Storage (Optional)
```env
AWS_ACCESS_KEY_ID=your_access_key
AWS_SECRET_ACCESS_KEY=your_secret_key
AWS_ENDPOINT_URL_S3=https://your-s3-endpoint.com
AWS_REGION=auto
S3_BUCKET_NAME=eresto
S3_BASE_URL=https://your-s3-endpoint.com
```

### For GridFS (Automatic - No config needed)
```env
MONGO_URI=your_mongodb_connection_string
# That's it! GridFS uses your existing MongoDB connection
```

### For Local Storage (Development only)
```env
UPLOAD_DIR=public/uploads  # Optional, defaults to public/uploads
```

## File Size Limits

- **GridFS**: Limited by MongoDB document size (16MB per chunk, unlimited total)
- **S3**: Virtually unlimited
- **Local Storage**: Limited by disk space

## Migration Between Storage Methods

Files are stored with URLs that indicate the storage method:
- S3: `https://your-s3-endpoint.com/bucket/path`
- GridFS: `/api/uploads/gridfs/{fileId}`
- Local: `/api/uploads/trainings/{filename}`

To migrate:
1. Old files continue to work (they're served from their original location)
2. New files use the current storage method
3. You can manually migrate old files if needed

## Recommendations

### Development
- Use local storage (automatic)
- Or GridFS if you want to test production behavior

### Production (Serverless)
- **Best**: Configure S3 for scalability
- **Good**: Use GridFS (automatic, no config needed)
- **Not recommended**: Local storage (doesn't work in serverless)

### Production (Traditional Server)
- **Best**: Configure S3 for scalability and reliability
- **Good**: Use GridFS (works well, uses existing MongoDB)
- **OK**: Local storage (if you have persistent disk)

## Troubleshooting

### Files not uploading in production
- Check if you're on a serverless platform (Vercel, etc.)
- GridFS should work automatically
- Verify MongoDB connection is working

### Want to use S3 instead
- Add S3 environment variables
- Restart your application
- New uploads will use S3

### Files not accessible
- Check file URLs in database
- Verify API routes are accessible
- Check MongoDB connection for GridFS files

## Testing Storage Methods

To test different storage methods locally:

```bash
# Test GridFS (simulate serverless)
VERCEL=1 npm run dev

# Test S3 (if configured)
# Just set S3 environment variables

# Test local storage (default)
npm run dev
```

