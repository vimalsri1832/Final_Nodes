# Upload Troubleshooting Guide

## Common Issues and Solutions

### Error: "Failed to fetch (onprem.spinabot.com)"

**Symptoms:**
- Upload fails immediately with "Failed to fetch"
- Console shows: `TypeError: Failed to fetch`
- Error occurs at line 218 in upload-dialog.tsx

**Root Causes:**

#### 1. Network Connectivity Issue
**Check:**
```bash
# Test if you can reach the server
ping onprem.spinabot.com

# Test HTTPS connection
curl https://onprem.spinabot.com/convex-api
```

**Solutions:**
- Verify VPN connection if required
- Check firewall settings
- Ensure DNS resolves correctly
- Test with browser DevTools → Network tab

#### 2. CORS (Cross-Origin Resource Sharing) Issue
**Check Console for:**
```
Access to fetch at 'https://onprem.spinabot.com/...' from origin 'http://localhost:3000' has been blocked by CORS policy
```

**Solution:**
Convex server needs to allow requests from your origin. Check server CORS configuration.

#### 3. SSL Certificate Issue
**Symptoms:**
- Self-signed certificate warning
- NET::ERR_CERT_AUTHORITY_INVALID in console

**Solution:**
```bash
# For development only - accept self-signed cert
# Open in browser first:
https://onprem.spinabot.com/convex-api
# Click "Advanced" → "Proceed to site"
```

**Better Solution:**
Configure proper SSL certificate on on-prem server.

#### 4. Upload URL Generation Failed
**Check Console for:**
```
[Upload] ✓ Upload URL received: https://onprem.spinabot.com/api/storage/...
```

**If URL looks wrong:**
- Check Convex deployment URL in environment variables
- Verify `NEXT_PUBLIC_CONVEX_URL` in `.env.local`
- Ensure Convex backend is running

#### 5. Request Timeout
**Symptoms:**
- Upload works for small files
- Fails for files >5MB after 60-90 seconds

**Solution:**
Already implemented chunked upload for files >50MB. For files 5-50MB:
- Check network speed
- Consider lowering `LARGE_FILE_THRESHOLD` to 5MB instead of 50MB

---

## Diagnostic Steps

### Step 1: Check Browser Console
Open DevTools (F12) → Console tab and look for:

```
[Upload] Starting upload for "document.pdf" (15.23MB)
[Upload] ✓ Upload URL received: https://onprem...
[Upload] File size 15.23MB is below 50MB threshold
[Upload] Using direct upload strategy
[Upload] Blob type: application/pdf, Size: 15974400 bytes
[Upload] Sending POST request to Convex storage...
[Upload] Target URL: https://onprem.spinabot.com/api/storage/...
```

**If you see:**
- ❌ No logs → JavaScript error before upload starts
- ❌ Logs stop before "Response received" → Network issue
- ❌ "Request timeout" → Server not responding
- ❌ "Network error: Unable to reach upload server" → DNS/firewall issue

### Step 2: Check Network Tab
DevTools → Network tab → Filter "Fetch/XHR"

**Look for:**
- Request to `https://onprem.spinabot.com/api/storage/...`
- Status code:
  - 200 ✓ Success
  - 0 ❌ No response (network/CORS)
  - 400 ❌ Bad request (check payload)
  - 403 ❌ Forbidden (auth issue)
  - 413 ❌ Payload too large
  - 500 ❌ Server error

**Timing:**
- Queueing > 1s → Network congestion
- Waiting > 60s → Server processing issue
- Failed (red) → Network error

### Step 3: Test with curl
```bash
# Get an upload URL first (run in browser console)
const url = await generateUploadUrl();
console.log(url);

# Then test upload with curl
curl -X POST \
  -H "Content-Type: application/pdf" \
  --data-binary @test.pdf \
  "PASTE_UPLOAD_URL_HERE"
```

**Expected response:**
```json
{"storageId": "kg2abc123..."}
```

### Step 4: Check Convex Backend
```bash
# Is Convex backend running?
curl https://onprem.spinabot.com/convex-api

# Expected: JSON response with version info
```

---

## Quick Fixes

### Fix 1: Lower File Size Threshold
If network is unstable, use chunked upload for smaller files:

**Edit:** `src/chatbot/modules/dashboard/ui/components/upload-dialog.tsx`

```typescript
// Change from:
const LARGE_FILE_THRESHOLD = 50 * 1024 * 1024; // 50MB

// To:
const LARGE_FILE_THRESHOLD = 10 * 1024 * 1024; // 10MB
```

This will use chunked upload (more reliable) for files >10MB.

### Fix 2: Increase Timeout
If server is slow but reliable:

```typescript
// Change from:
const timeoutId = setTimeout(() => {
  controller.abort();
}, 90000); // 90 seconds

// To:
const timeoutId = setTimeout(() => {
  controller.abort();
}, 180000); // 3 minutes
```

### Fix 3: Add Retry Logic for Direct Upload
Currently only chunked upload retries. Add retry to direct upload:

```typescript
// In direct upload section:
let retries = 0;
const maxRetries = 3;

while (retries < maxRetries) {
  try {
    const result = await fetch(uploadUrl, {
      method: "POST",
      body: blob,
      signal: controller.signal,
    });
    
    // ... success logic
    break;
    
  } catch (error) {
    retries++;
    if (retries >= maxRetries) throw error;
    
    console.log(`[Upload] Direct upload attempt ${retries}/${maxRetries} failed, retrying...`);
    await new Promise(resolve => setTimeout(resolve, 2000));
  }
}
```

---

## Advanced Debugging

### Enable Verbose Logging
Already implemented! Check console for:
- `[Upload]` prefixed logs for all upload steps
- Error type and details
- Request/response information

### Monitor Network Traffic
```bash
# Windows PowerShell
Test-NetConnection onprem.spinabot.com -Port 443 -InformationLevel Detailed

# Check DNS resolution
nslookup onprem.spinabot.com

# Trace route
tracert onprem.spinabot.com
```

### Check Browser Compatibility
Ensure your browser supports:
- Fetch API with AbortController
- FormData with Blob
- Large file uploads

**Recommended browsers:**
- Chrome/Edge 90+
- Firefox 90+
- Safari 15+

### Verify Convex Configuration
Check `.env.local`:
```bash
NEXT_PUBLIC_CONVEX_URL=https://onprem.spinabot.com/convex-api
CONVEX_DEPLOYMENT=your-deployment-name
```

---

## Production Checklist

Before deploying to production:

- [ ] Test upload with various file sizes (1MB, 10MB, 50MB, 100MB)
- [ ] Verify CORS headers on Convex server
- [ ] Configure proper SSL certificates
- [ ] Set up monitoring for upload failures
- [ ] Implement retry logic for all upload methods
- [ ] Add upload analytics (success rate, average time)
- [ ] Test from different networks (wifi, mobile, VPN)
- [ ] Load test with concurrent uploads
- [ ] Monitor server resources during large uploads
- [ ] Set up alerts for high failure rates

---

## Getting Help

If issues persist:

1. **Collect logs:**
   - Browser console output (all `[Upload]` logs)
   - Network tab (export as HAR file)
   - Convex backend logs

2. **Document:**
   - File size and type
   - Browser and version
   - Network conditions
   - Error message and stack trace

3. **Test:**
   - Works with small files? (< 1MB)
   - Works on different network?
   - Works in incognito mode?
   - Works with different file type?

4. **Share:**
   - Console logs
   - Network tab screenshot
   - Error details from troubleshooting steps
