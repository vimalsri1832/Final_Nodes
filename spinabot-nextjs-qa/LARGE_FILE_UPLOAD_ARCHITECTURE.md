# Large File Upload Architecture (Up to 1GB)

## Overview

This document explains the optimized architecture for handling file uploads up to 1GB while working within the constraints of Convex and LlamaParse.

## 🔍 Research-Based Constraints

### LlamaParse Limits
- **Maximum file size:** 300MB (NOT 1GB!)
- **Maximum processing time:** 30 minutes
- **Free tier:** 1,000 pages/day
- **Paid tier:** 7,000 pages/week + $0.003/additional page
- **Storage:** Files cached for 48 hours, then deleted
- **Source:** [LlamaParse FAQ](https://docs.cloud.llamaindex.ai/llamaparse/faq)

### Convex Limits
- **Action memory:** 512MB (Node.js runtime) / 64MB (Convex runtime)
- **Action timeout:** 10 minutes
- **HTTP action size:** 20MB (must use upload URLs for larger files)
- **Upload URL:** No size limit, 2-minute timeout per POST
- **Storage limits:** 1GB (starter) / 100GB (professional) / unlimited (enterprise)
- **Sources:**
  - [Convex Actions](https://docs.convex.dev/functions/actions)
  - [Convex Limits](https://docs.convex.dev/production/state/limits)
  - [File Upload](https://docs.convex.dev/file-storage/upload-files)

## 🏗️ Architecture Design

### File Size Categories

| Size Range | Upload Strategy | Hash Strategy | PDF Processing | Status |
|------------|----------------|---------------|----------------|---------|
| 0-1MB | Proxy via Next.js | Standard in-memory | LlamaParse or GPT-4o | ✅ Working |
| 1MB-100MB | Direct chunked (2MB) | Standard in-memory | LlamaParse or Streaming | ✅ Working |
| 100MB-300MB | Direct chunked (2MB) | **Streaming hash** | **Streaming processor** | ✅ Optimized |
| 300MB-1GB | Direct chunked (2MB) | **Streaming hash** | **Cannot process PDFs** | ⚠️ Storage only |

### Key Optimizations

#### 1. **Streaming Content Hash (New!)**

**Problem:**
```typescript
// ❌ Old approach - loads entire file into memory
const blob = await ctx.storage.get(storageId);
const bytes = await blob.arrayBuffer(); // 1GB file = 1GB RAM = CRASH!
const hash = await contentHashFromArrayBuffer(bytes);
```

**Solution:**
```typescript
// ✅ New approach - streams file in 10MB chunks
import { computeStreamingContentHash } from "../lib/streamingHashComputer";

if (fileSize >= 100MB) {
  hash = await computeStreamingContentHash(ctx, storageId);
  // Uses Node.js crypto.createHash() with streaming
  // Memory usage: ~10MB regardless of file size!
}
```

**How it works:**
1. Fetches file in 10MB chunks using HTTP Range headers
2. Updates hash incrementally with each chunk
3. Never loads more than 10MB into memory at once
4. Compatible with Convex storage's signed URLs
5. Source: [Node.js Crypto Streaming](https://nodejs.org/api/crypto.html)

#### 2. **Streaming PDF Processor (Existing)**

For PDFs >50MB, processes in 10MB chunks with checkpoints:
- Creates resumable checkpoint in DB
- Extracts text from each chunk via LlamaParse
- Saves progress every chunk
- Can resume if interrupted

**Location:** `convex/lib/streamPdfProcessor.ts`

#### 3. **Chunked Upload (Existing)**

For files >1MB, client-side chunking:
- Splits file into 2MB chunks
- Uploads each chunk separately
- Gets storageId for each chunk
- Passes first storageId to processor

**Location:** `src/chatbot/modules/dashboard/ui/components/upload-dialog.tsx`

## 📊 Upload Flow Diagram

```
┌─────────────────────────────────────────────────────────────┐
│                    User Selects File                         │
└────────────────────────┬────────────────────────────────────┘
                         │
                         ▼
              ┌──────────────────────┐
              │  Is file > 1MB?      │
              └──────┬───────────────┘
                     │
         ┌───────────┴────────────┐
         │                        │
         ▼ NO                     ▼ YES
┌──────────────────┐    ┌──────────────────────┐
│ Proxy Upload     │    │ Chunked Direct Upload │
│ via /api/upload  │    │ (2MB chunks)          │
│ Single request   │    │ Multiple requests     │
└────────┬─────────┘    └──────────┬─────────────┘
         │                         │
         └──────────┬──────────────┘
                    │
                    ▼
         ┌─────────────────────┐
         │ processUploadedFile │
         │      (Action)       │
         └──────────┬──────────┘
                    │
                    ▼
         ┌─────────────────────┐
         │ Get file metadata   │
         │ Check size          │
         └──────────┬──────────┘
                    │
        ┌───────────┴────────────┐
        │                        │
        ▼ <100MB                 ▼ >=100MB
┌──────────────────┐    ┌──────────────────────┐
│ Standard Hash    │    │ Streaming Hash       │
│ (in-memory)      │    │ (10MB chunks)        │
│ contentHashFrom  │    │ computeStreaming     │
│ ArrayBuffer()    │    │ ContentHash()        │
└────────┬─────────┘    └──────────┬───────────┘
         │                         │
         └──────────┬──────────────┘
                    │
                    ▼
         ┌─────────────────────┐
         │ Is PDF and >50MB?   │
         └──────────┬──────────┘
                    │
        ┌───────────┴────────────┐
        │                        │
        ▼ NO                     ▼ YES
┌──────────────────┐    ┌──────────────────────┐
│ Standard Extract │    │ Streaming Processor  │
│ extractText      │    │ processLargePdf      │
│ Content()        │    │ InChunks()           │
│                  │    │ (10MB chunks)        │
└────────┬─────────┘    └──────────┬───────────┘
         │                         │
         └──────────┬──────────────┘
                    │
                    ▼
         ┌─────────────────────┐
         │ Add to RAG          │
         │ - namespace         │
         │ - extracted text    │
         │ - content hash      │
         │ - metadata          │
         └──────────┬──────────┘
                    │
                    ▼
         ┌─────────────────────┐
         │ Increment KB count  │
         │ Send notification   │
         │ Return success      │
         └─────────────────────┘
```

## 🎯 What Works for 1GB Files

### ✅ Supported Operations

1. **Upload to Convex Storage**
   - ✅ Chunked upload (no memory issues)
   - ✅ File stored in Convex storage
   - ✅ Available via signed URLs

2. **Metadata Storage**
   - ✅ File info stored in RAG system
   - ✅ Linked to knowledge base
   - ✅ Organization isolation

3. **Content Hash**
   - ✅ Streaming hash computation
   - ✅ No memory limit issues
   - ✅ Deduplication support

### ⚠️ Limitations for Large Files

1. **PDF Text Extraction (300MB+ PDFs)**
   - ❌ LlamaParse max: 300MB
   - ❌ Cannot extract text content
   - ⚠️ Workaround: Store as binary, mark as "not indexed"

2. **Non-PDF Large Files (>500MB)**
   - ⚠️ May hit action memory limits during extraction
   - ⚠️ Consider skipping text extraction for very large non-text files

## 🔧 Configuration

### Environment Variables

```bash
# LlamaParse (required for PDF processing)
LLAMAPARSE_API_KEY=llx-xxx...
LLAMAPARSE_BASE_URL=https://api.cloud.llamaindex.ai

# Convex (auto-configured)
NEXT_PUBLIC_CONVEX_URL=https://onprem.spinabot.com/convex-api
CONVEX_DEPLOY_KEY=spinabot-onprem|xxx...
```

### Thresholds (configurable)

```typescript
// Upload strategy threshold
const PROXY_UPLOAD_THRESHOLD = 1 * 1024 * 1024; // 1MB

// Hash strategy threshold
const STREAMING_HASH_THRESHOLD = 100 * 1024 * 1024; // 100MB

// PDF processing threshold
const STREAMING_PDF_THRESHOLD = 50 * 1024 * 1024; // 50MB

// Chunk size
const UPLOAD_CHUNK_SIZE = 2 * 1024 * 1024; // 2MB
const PROCESSING_CHUNK_SIZE = 10 * 1024 * 1024; // 10MB
```

## 📁 Key Files

| File | Purpose | Status |
|------|---------|--------|
| `convex/lib/streamingHashComputer.ts` | Streaming hash for large files | ✅ New |
| `convex/lib/streamPdfProcessor.ts` | Streaming PDF text extraction | ✅ Existing |
| `convex/private/files.ts` | File upload orchestration | ✅ Updated |
| `src/.../upload-dialog.tsx` | Client-side upload UI | ✅ Existing |
| `src/app/api/upload/route.ts` | Proxy for small files | ✅ Existing |

## 🧪 Testing Recommendations

### Test Cases

1. **Small files (<1MB)**
   ```
   ✓ Should use proxy upload
   ✓ Should use standard hash
   ✓ Should process immediately
   ```

2. **Medium files (1-100MB)**
   ```
   ✓ Should use chunked upload
   ✓ Should use standard hash
   ✓ PDFs >50MB should use streaming processor
   ```

3. **Large files (100-300MB)**
   ```
   ✓ Should use chunked upload
   ✓ Should use streaming hash
   ✓ PDFs should use streaming processor
   ✓ Should NOT hit memory limits
   ```

4. **Very large files (300MB-1GB)**
   ```
   ✓ Should upload successfully
   ✓ Should use streaming hash
   ✓ PDFs should fail gracefully (LlamaParse limit)
   ✓ Should store in RAG without text content
   ```

### Manual Testing

```bash
# Test 100MB file
curl -X POST http://localhost:3000/api/upload \
  -F "file=@test-100mb.pdf"

# Test 500MB file
curl -X POST http://localhost:3000/api/upload \
  -F "file=@test-500mb.pdf"

# Monitor Convex logs
npx convex dev
# Watch for:
# - "[streamingHash] Computing hash..."
# - "[streamPdfProcessor] Processing chunk X/Y"
# - No "out of memory" errors
```

## 📈 Performance Characteristics

### Memory Usage

| File Size | Old Approach | New Approach | Savings |
|-----------|--------------|--------------|---------|
| 100MB | 100MB RAM | ~10MB RAM | 90% |
| 300MB | 300MB RAM (CRASH!) | ~10MB RAM | 97% |
| 1GB | N/A (OOM) | ~10MB RAM | ✅ Works! |

### Processing Time Estimates

| File Size | Upload Time (50 Mbps) | Hash Time | Text Extraction (PDF) |
|-----------|----------------------|-----------|----------------------|
| 1MB | <1s | <1s | 5-10s |
| 10MB | 2s | 1s | 10-20s |
| 100MB | 16s | 5s | 1-3min |
| 300MB | 48s | 15s | 3-10min |
| 1GB | 2.5min | 50s | N/A (limit) |

## 🚀 Future Enhancements

### Potential Improvements

1. **Upload Resumability**
   - Track upload chunks in checkpoint table
   - Allow resume from last successful chunk
   - Useful for unreliable connections

2. **Alternative PDF Processing**
   - Self-hosted PDF extraction for files >300MB
   - Break large PDFs into smaller parts
   - Process each part separately

3. **Parallel Chunk Processing**
   - Upload multiple chunks simultaneously
   - Requires coordination logic
   - Could reduce upload time by 3-5x

4. **Progress Streaming**
   - Real-time hash computation progress
   - Visible to user during upload
   - WebSocket or SSE updates

## 🔗 References

- [Convex File Storage](https://docs.convex.dev/file-storage)
- [Convex Actions](https://docs.convex.dev/functions/actions)
- [Convex Limits](https://docs.convex.dev/production/state/limits)
- [LlamaParse Documentation](https://docs.llamaindex.ai/en/stable/llama_cloud/llama_parse/)
- [LlamaParse FAQ](https://docs.cloud.llamaindex.ai/llamaparse/faq)
- [Node.js Crypto Streaming](https://nodejs.org/api/crypto.html)
- [Node.js Hash Streaming Example](https://www.bennadel.com/blog/2819-consuming-the-crypto-hash-algorithms-as-a-stream-in-node-js.htm)

## ✅ Summary

**Can you upload 1GB files?**
- ✅ YES for storage
- ✅ YES for hashing (streaming)
- ⚠️ NO for PDF text extraction (300MB LlamaParse limit)
- ⚠️ PARTIAL for other text extraction (depends on file type)

**Key Achievement:**
By implementing streaming hash computation, we've eliminated the memory bottleneck that previously prevented large file handling. Files up to 1GB can now be uploaded, hashed, and stored without hitting Convex action memory limits.

**Trade-off:**
PDF files >300MB cannot have their text extracted due to LlamaParse limitations, but they can still be stored and managed in the system.
