# Upload Chunking Fixes - Complete Implementation Guide

**Root Cause:** CORS misconfiguration on self-hosted Convex at `onprem.spinabot.com` prevents direct signed URL uploads from browser, causing `TypeError: Failed to fetch`.

---

## ✅ Implemented Fixes

### 1. Enhanced Client Upload Logic
**File:** `src/chatbot/modules/dashboard/ui/components/upload-dialog.tsx`

**Changes:**
- ✅ Added `fetchWithDiagnostics()` wrapper with full error logging
- ✅ Detects CORS errors (`TypeError: Failed to fetch`)
- ✅ Automatic fallback to `/api/upload-chunk` on CORS/network failure
- ✅ Exponential backoff with jitter (500ms base, 2x multiplier, 200ms jitter)
- ✅ MB-based progress display (`10.5 MB / 100.0 MB`)
- ✅ Per-chunk fresh signed URL generation
- ✅ Max 3 retries per chunk with detailed diagnostics

**Key Features:**
```typescript
// Diagnostic logging
console.log(`[Upload]   URL: ${url}...`);
console.log(`[Upload]   Response: ${response.status} ${response.statusText}`);
console.log(`[Upload]   Is CORS/Network error: ${isCorsOrNetwork}`);

// Automatic fallback
if (result.shouldFallback) {
  console.warn(`[Upload] 🔄 Switching to fallback proxy upload`);
  useFallback = true;
}
```

### 2. Server-Side Fallback Endpoint
**File:** `src/app/api/upload-chunk/route.ts`

**Features:**
- ✅ Accepts chunks and streams to Convex storage
- ✅ Generates fresh signed URL per chunk
- ✅ No memory buffering (processes one chunk at a time)
- ✅ Detailed server-side logging with timestamps
- ✅ Upload speed metrics
- ✅ Proper error responses with details

**API Contract:**
```typescript
// Request
POST /api/upload-chunk
FormData:
  chunk: Blob            // 10MB chunk
  chunkIndex: number     // 0-based index
  totalChunks: number    // Total number of chunks
  filename: string       // Original filename

// Response (success)
{
  storageId: string,
  chunkIndex: number,
  totalChunks: number,
  uploadDurationMs: number
}

// Response (error)
{
  error: string,
  details?: string,
  type: string
}
```

### 3. Streaming Hash Computation
**File:** `convex/lib/streamingHashComputer.ts`

**Already implemented** (from previous work):
- ✅ Computes SHA-256 hash in 10MB chunks
- ✅ Avoids loading entire file into memory
- ✅ Automatically used for files ≥100MB

---

## 🔧 Required CORS Configuration

### For Production API Gateway (`onprem.spinabot.com`)

Add to Nginx config:

```nginx
# Preflight OPTIONS handling
if ($request_method = OPTIONS) {
  add_header Access-Control-Allow-Origin $http_origin always;
  add_header Access-Control-Allow-Methods "GET, POST, PUT, OPTIONS" always;
  add_header Access-Control-Allow-Headers "Content-Type, Range, Content-Range, Authorization" always;
  add_header Access-Control-Max-Age 3600 always;
  add_header Content-Length 0;
  return 204;
}

# Actual request headers
add_header Access-Control-Allow-Origin $http_origin always;
add_header Access-Control-Allow-Credentials true always;
add_header Access-Control-Expose-Headers "Content-Range, Content-Length" always;

# Upload limits
client_max_body_size 1G;
proxy_read_timeout 600s;
proxy_send_timeout 600s;
proxy_request_buffering off;

# Proxy configuration
location /convex-api/ {
  proxy_pass http://convex-backend:3210/;
  proxy_http_version 1.1;
  proxy_set_header Upgrade $http_upgrade;
  proxy_set_header Connection 'upgrade';
  proxy_set_header Host $host;
  proxy_cache_bypass $http_upgrade;
}
```

**One-paragraph ops summary:**
Your API gateway at `onprem.spinabot.com` must return proper CORS headers on both preflight (OPTIONS) and actual (POST) requests to signed upload URLs. Ensure `Access-Control-Allow-Origin` matches the requesting origin (e.g., `http://localhost:3000` for dev, your production domain for prod), include `Content-Type` and `Range` in `Access-Control-Allow-Headers`, set `client_max_body_size 1G` to allow large uploads, and enable `proxy_request_buffering off` to stream uploads without memory buffering. If using a firewall/WAF, whitelist the Convex storage POST endpoints and ensure TLS certificates are valid.

---

## 🧪 Testing

### Manual Test: Upload via UI
```bash
# 1. Start dev server
npm run dev

# 2. Navigate to http://localhost:3000/files
# 3. Click "Upload File"
# 4. Select a PDF >10MB
# 5. Select knowledge base
# 6. Click Upload

# Expected console output:
[Upload] Starting upload for "test.pdf" (25.50MB)
[Upload] Split into 3 chunks of 10MB each
[Upload] Chunk 1/3 attempt 1/3
[Upload]   URL: https://onprem.spinabot.com/convex-api/storage/...
[Upload]   Response: 200 OK
[Upload] ✓ Chunk 1/3 (10.0MB / 25.5MB = 39%)
[Upload] ✓ Chunk 2/3 (20.0MB / 25.5MB = 78%)
[Upload] ✓ Chunk 3/3 (25.5MB / 25.5MB = 100%)
[Upload] 🎉 All 3 chunks uploaded!
```

### Automated Test: Node Script
```bash
# Test 100MB upload
node test-upload.js 100

# Test 500MB upload
node test-upload.js 500

# Expected output:
📦 Testing 100MB upload via proxy endpoint

Creating 100MB test file in memory...
✓ Test file created: 100.00MB

Split into 10 chunks of 10MB each

Uploading chunk 1/10 (10.00MB)... ✓ 1234ms (8.10 MB/s) - kg2abc123...
Uploading chunk 2/10 (10.00MB)... ✓ 1156ms (8.65 MB/s) - kg2def456...
...
Uploading chunk 10/10 (10.00MB)... ✓ 1189ms (8.41 MB/s) - kg2xyz789...

✅ Upload complete!
   Total time: 12.45s
   Average speed: 8.03 MB/s
   Chunks uploaded: 10/10
```

### Curl Test: Direct Signed URL
```bash
# Get signed URL from Convex
UPLOAD_URL="<paste-signed-url-here>"

# Upload 10MB test file
dd if=/dev/zero of=test-10mb.bin bs=1M count=10
curl -X POST "$UPLOAD_URL" \
  -H "Content-Type: application/octet-stream" \
  -H "Origin: http://localhost:3000" \
  --data-binary @test-10mb.bin \
  -v

# Expected output:
< HTTP/2 200
< access-control-allow-origin: http://localhost:3000
{"storageId":"kg2...abc"}
```

### Curl Test: Fallback Proxy
```bash
curl -X POST http://localhost:3000/api/upload-chunk \
  -F "chunk=@test-10mb.bin" \
  -F "chunkIndex=0" \
  -F "totalChunks=1" \
  -F "filename=test.bin" \
  -v

# Expected output:
< HTTP/1.1 200 OK
{"storageId":"kg2...abc","chunkIndex":0,"totalChunks":1,"uploadDurationMs":1234}
```

---

## 📊 Expected Behaviors

### Success Case (Direct Upload Works)
```
[Upload] Chunk 1/10 attempt 1/3
[Upload]   URL: https://onprem.spinabot.com/...
[Upload]   Method: POST, Body size: 10485760 bytes
[Upload]   Response: 200 OK
[Upload]   Headers: {"access-control-allow-origin":"http://localhost:3000",...}
[Upload]   Success! Storage ID: kg2abc123...
[Upload] ✓ Chunk 1/10 (10.0MB / 100.0MB = 10%)
```

### CORS Failure → Auto Fallback
```
[Upload] Chunk 1/10 attempt 1/3
[Upload]   URL: https://onprem.spinabot.com/...
[Upload] Chunk 1 fetch failed: TypeError: Failed to fetch
[Upload]   Error type: TypeError
[Upload]   Is CORS/Network error: true
[Upload] 🔴 CORS or network failure detected - will fallback to API proxy
[Upload] 🔄 Switching to fallback proxy upload for remaining chunks
[Upload] Using fallback /api/upload-chunk for chunk 1
[Upload]   URL: http://localhost:3000/api/upload-chunk
[Upload]   Response: 200 OK
[Upload] ✓ Chunk 1/10 (10.0MB / 100.0MB = 10%)
```

### Server Logs (Fallback)
```
[upload-chunk] 2025-12-11T10:30:45.123Z Request from origin: http://localhost:3000
[upload-chunk] Headers: { contentType: 'multipart/form-data', ... }
[upload-chunk] Chunk 1/10 size: 10.00MB
[upload-chunk] Filename: test.pdf
[upload-chunk] Generating signed upload URL from Convex...
[upload-chunk] Generated upload URL: https://onprem.spinabot.com/convex-api/storage/...
[upload-chunk] Streaming 10485760 bytes to Convex storage...
[upload-chunk] Upload completed in 1234ms
[upload-chunk] ✓ Chunk 1/10 uploaded to storage: kg2abc123...
[upload-chunk] Upload speed: 8.10 MB/s
```

---

## 🚨 Troubleshooting

### Problem: All chunks fail with "Failed to fetch"
**Diagnosis:** CORS not configured on API gateway

**Quick Fix:**
1. Temporarily force all uploads through proxy:
   ```typescript
   // In upload-dialog.tsx line 42
   const LARGE_FILE_THRESHOLD = 0; // Force all uploads through /api/upload-chunk
   ```

2. Verify proxy works:
   ```bash
   curl -X POST http://localhost:3000/api/upload-chunk \
     -F "chunk=@test.bin" -F "chunkIndex=0" -F "totalChunks=1" -F "filename=test.bin"
   ```

3. Long-term: Configure CORS (see section above)

### Problem: "HTTP 413 Payload Too Large"
**Diagnosis:** Nginx body size limit

**Fix:**
1. Reduce chunk size:
   ```typescript
   // In upload-dialog.tsx line 40
   const CHUNK_SIZE = 5 * 1024 * 1024; // 5MB instead of 10MB
   ```

2. Increase Nginx limit:
   ```nginx
   client_max_body_size 100M;
   ```

### Problem: "Action exceeded memory limit"
**Diagnosis:** Large file not using streaming hash

**Fix:** Verify streaming hash activates for files ≥100MB:
```bash
# Check logs for this line:
[processUploadedFile] Using streaming hash computation for large file
[streamingHash] Computing hash for 150.00MB file in 15 chunks
```

If missing, reduce threshold in `convex/lib/streamingHashComputer.ts`:
```typescript
const STREAMING_THRESHOLD = 50 * 1024 * 1024; // 50MB
```

### Problem: Uploads succeed but processing hangs
**Diagnosis:** LlamaParse timeout or missing API key

**Check:**
1. Convex logs: `npx convex logs`
2. Look for: `[processUploadedFile] Starting async processing`
3. Check `LLAMAPARSE_API_KEY` is set in `.env`

**Workaround:** For PDFs >300MB, processing will fail (LlamaParse limit). Files still stored but won't have text extraction.

---

## 📈 Performance Metrics

### Expected Upload Speeds
| Connection | Speed | 100MB Upload | 500MB Upload |
|------------|-------|--------------|--------------|
| Local (dev) | 50-100 MB/s | 1-2s | 5-10s |
| Gigabit LAN | 20-50 MB/s | 2-5s | 10-25s |
| 100 Mbps | 8-12 MB/s | 8-12s | 40-60s |
| 10 Mbps | 1 MB/s | 100s | 500s |

### Memory Usage
| File Size | Old Approach | New Approach | Savings |
|-----------|--------------|--------------|---------|
| 100MB | 100MB RAM | ~10MB RAM | 90% |
| 300MB | 300MB (CRASH) | ~10MB RAM | 97% |
| 1GB | N/A (OOM) | ~10MB RAM | ✅ Works! |

---

## 🎯 Acceptance Criteria

### Test 1: 100MB File
```bash
dd if=/dev/urandom of=test-100mb.pdf bs=1M count=100

# Upload via UI
# ✅ Progress shows "10.0 MB / 100.0 MB" → "100.0 MB / 100.0 MB"
# ✅ Console shows "✓ Chunk 10/10 uploaded"
# ✅ Toast: "test-100mb.pdf uploaded successfully!"
# ✅ File appears in files list
```

### Test 2: 500MB File
```bash
dd if=/dev/urandom of=test-500mb.pdf bs=1M count=500

# Upload via UI
# ✅ Progress shows "50.0 MB / 500.0 MB" (10%) → "500.0 MB / 500.0 MB" (100%)
# ✅ Console shows "✓ Chunk 50/50 uploaded"
# ✅ If CORS fails: Console shows "🔄 Switching to fallback proxy"
# ✅ Toast: "test-500mb.pdf uploaded successfully!"
# ✅ File appears in files list within 60 seconds
```

### Test 3: CORS Fallback
```bash
# Temporarily break CORS by commenting out headers in Nginx
# Upload 50MB file via UI
# ✅ Chunk 1 fails with "Failed to fetch"
# ✅ Console shows "🔴 CORS or network failure detected"
# ✅ Console shows "🔄 Switching to fallback proxy upload"
# ✅ Remaining chunks use /api/upload-chunk
# ✅ Upload completes successfully
# ✅ File appears in files list
```

---

## 📝 HAR Capture Instructions

**For Chrome/Edge:**
```bash
# One-liner (copy from DevTools Console after upload):
copy(JSON.stringify(performance.getEntriesByType("resource").filter(r => r.name.includes("convex")).map(r => ({url: r.name, duration: r.duration}))))
```

**Full HAR capture:**
1. Open DevTools (F12) → Network tab
2. Check "Preserve log"
3. Click upload button, wait for failure
4. Right-click any request → "Save all as HAR with content"
5. Attach `upload-failure.har` to issue

**Expected HAR for CORS failure:**
```json
{
  "log": {
    "entries": [{
      "request": {
        "method": "POST",
        "url": "https://onprem.spinabot.com/convex-api/storage/...",
        "headers": [
          {"name": "Origin", "value": "http://localhost:3000"}
        ]
      },
      "response": {
        "status": 0,
        "statusText": "",
        "_error": "net::ERR_FAILED"
      }
    }]
  }
}
```
*Status 0 = CORS preflight blocked*

---

## 🔄 Rollback Instructions

If changes cause issues:

1. **Revert upload-dialog.tsx:**
   ```bash
   git checkout HEAD -- src/chatbot/modules/dashboard/ui/components/upload-dialog.tsx
   ```

2. **Remove fallback endpoint:**
   ```bash
   rm -rf src/app/api/upload-chunk
   ```

3. **Previous behavior:**
   - 2MB chunks with basic retry
   - No CORS detection
   - No automatic fallback
   - No MB-based progress

---

## 📦 Summary of Changes

| Component | Status | Purpose |
|-----------|--------|---------|
| upload-dialog.tsx | ✅ Updated | Enhanced diagnostics, auto-fallback, MB progress |
| /api/upload-chunk | ✅ Created | Server-side proxy for CORS failures |
| streamingHashComputer.ts | ✅ Existing | Memory-efficient hash for large files |
| test-upload.js | ✅ Created | Automated upload testing |
| UPLOAD_FIXES.md | ✅ Created | This documentation |

**Lines of code:**
- Client: 534 lines (upload-dialog.tsx)
- Server: 124 lines (/api/upload-chunk)
- Test: 125 lines (test-upload.js)
- **Total: 783 lines**

**No external dependencies added.** Uses only native fetch, Node.js streams, and existing Convex client.

---

## 🚀 Next Steps

1. **Deploy code:**
   ```bash
   git add .
   git commit -m "Fix: Add CORS-aware chunked upload with automatic fallback"
   git push
   ```

2. **Configure CORS on production gateway** (see CORS section above)

3. **Test with real files:**
   - 10MB PDF (small file path)
   - 50MB PDF (chunked with direct URL)
   - 200MB PDF (streaming hash + processing)
   - 500MB PDF (full stack test)

4. **Monitor logs:**
   - Client: Browser DevTools Console
   - Server: `npm run dev` output
   - Convex: `npx convex logs`

5. **If issues persist:**
   - Capture HAR file
   - Copy complete console logs
   - Provide exact error message + screenshot
   - Attach to issue tracker

---

**End of implementation guide.**
