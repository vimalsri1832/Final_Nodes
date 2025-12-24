# 1GB File Upload System - Testing Plan

## System Overview
The new architecture supports file uploads up to 1GB using:
- **Chunked uploads** (5MB chunks) for large files (>50MB)
- **Streaming processor** (10MB chunks) for PDF extraction
- **Checkpoint-based** resumable processing
- **Progress tracking** with real-time UI updates

## File Size Tiers
| Tier | Size Range | Upload Method | Processing Method |
|------|-----------|---------------|-------------------|
| Small | < 5MB | Direct to Convex | Standard extraction |
| Medium | 5-50MB | Direct to Convex | Standard extraction |
| Large | 50MB-1GB | Chunked upload | Streaming processor |

## Test Cases

### 1. Small File Upload (< 5MB)
**Test File:** 2MB PDF
**Expected Behavior:**
- ✅ Direct upload to Convex (single request)
- ✅ Standard text extraction (non-streaming)
- ✅ No progress bar shown
- ✅ Upload completes in seconds
- ✅ Success toast notification
- ✅ File appears in knowledge base

**Test Steps:**
1. Open upload dialog
2. Select knowledge base
3. Drop 2MB PDF file
4. Click "Upload"
5. Verify dialog closes after upload
6. Verify success notification
7. Check file in knowledge base list

### 2. Medium File Upload (5-50MB)
**Test File:** 20MB PDF
**Expected Behavior:**
- ✅ Direct upload to Convex (single request)
- ✅ Standard text extraction (non-streaming)
- ✅ No progress bar shown
- ✅ Upload completes within ~30 seconds
- ✅ Success toast notification
- ✅ File appears in knowledge base

**Test Steps:**
1. Open upload dialog
2. Select knowledge base
3. Drop 20MB PDF file
4. Click "Upload"
5. Verify dialog stays open during upload
6. Verify success notification
7. Check file in knowledge base list

### 3. Large File Upload (50MB-1GB) - Core Test
**Test File:** 100MB PDF
**Expected Behavior:**
- ✅ Chunked upload (20 chunks of 5MB)
- ✅ Progress bar appears and updates
- ✅ Progress shows 5%, 10%, 15%... up to 100%
- ✅ Dialog stays open during upload
- ✅ Dialog closes after upload complete
- ✅ "Processing..." notification appears
- ✅ Streaming processor activates (10MB chunks)
- ✅ LlamaParse extraction per chunk
- ✅ Checkpoints saved after each chunk
- ✅ Progress notifications every 10 processing chunks
- ✅ Final success notification
- ✅ File appears in knowledge base with extracted text

**Test Steps:**
1. Open upload dialog
2. Select knowledge base
3. Drop 100MB PDF file
4. Click "Upload"
5. **Verify progress bar appears**
6. **Watch progress increment: 5% → 10% → ... → 100%**
7. Verify dialog closes when upload completes
8. Check browser console for chunk logs:
   - `[Upload] Using chunked upload`
   - `[Upload] Chunk 1/20 (5%)`
   - `[Upload] Chunk 20/20 (100%)`
   - `[Upload] ✓ Upload complete! Storage ID: ...`
9. Wait for processing to complete (~10-20 min for 100MB)
10. Check for progress notifications in app
11. Verify file appears in knowledge base
12. Test search/retrieval from the file

### 4. Network Interruption Recovery
**Test File:** 200MB PDF
**Expected Behavior:**
- ✅ Upload starts with chunked method
- ✅ Progress bar shows current progress
- ✅ Network interruption causes chunk retry
- ✅ Retries up to 3 times per chunk
- ✅ Continues from last successful chunk
- ✅ Eventually completes upload

**Test Steps:**
1. Start uploading 200MB file
2. Open DevTools → Network tab
3. When progress reaches ~30%, go offline briefly
4. Verify retry messages in console:
   - `[Upload] Chunk X failed, retrying (1/3)...`
5. Go back online
6. Verify upload continues from last successful chunk
7. Verify final success

### 5. Processing Checkpoint Recovery
**Test File:** 500MB PDF
**Expected Behavior:**
- ✅ Upload completes successfully
- ✅ Processing starts (streaming mode)
- ✅ Checkpoints saved every 10MB
- ✅ If process crashes, can resume from last checkpoint
- ✅ No duplicate extraction

**Test Steps:**
1. Upload 500MB PDF file
2. Wait for processing to start
3. Check Convex dashboard for checkpoint record:
   - Status: "processing"
   - ProcessedBytes increasing
   - CurrentChunk incrementing
4. **Optional:** Kill the Convex backend mid-process
5. Restart backend
6. Verify processing resumes from last checkpoint
7. Verify no duplicate text in final result

### 6. Error Handling
**Test Cases:**
- ❌ Upload fails (network error) → Shows error toast
- ❌ Chunk retries exceed max (3) → Shows error toast, resets progress
- ❌ Processing fails (LlamaParse timeout) → Checkpoint marked as failed
- ❌ Invalid file type → Rejected by dropzone
- ❌ No knowledge base selected → Upload button disabled

**Test Steps:**
1. Try each error scenario
2. Verify appropriate error messages
3. Verify UI resets properly
4. Verify no orphaned data

### 7. Concurrent Uploads
**Test Files:** 3 x 100MB PDFs
**Expected Behavior:**
- ✅ Each upload tracked separately
- ✅ Each has unique uploadId
- ✅ Progress tracked independently
- ✅ No interference between uploads

**Test Steps:**
1. Open 3 browser tabs
2. Start uploading 100MB file in each tab
3. Verify each shows its own progress
4. Verify all complete successfully

### 8. Progress Bar UX
**Test File:** 150MB PDF
**Expected Behavior:**
- ✅ Progress bar appears when upload starts
- ✅ Shows percentage (e.g., "47%")
- ✅ Visual bar animates smoothly
- ✅ Progress text updates: "Uploading..."
- ✅ Bar reaches 100% before dialog closes

**Test Steps:**
1. Upload 150MB file
2. Watch progress bar for smooth animation
3. Verify percentage text matches visual bar
4. Verify no jumps or glitches
5. Verify bar stays at 100% briefly before close

### 9. End-to-End Integration
**Test File:** 800MB PDF (large technical manual)
**Expected Behavior:**
- ✅ Full upload → process → extract → RAG pipeline
- ✅ All checkpoints saved correctly
- ✅ Progress notifications sent
- ✅ Text extraction complete
- ✅ Searchable in chatbot
- ✅ Answers reference correct pages

**Test Steps:**
1. Upload 800MB PDF
2. Monitor entire pipeline (30-60 minutes)
3. Check logs for each stage:
   - Upload chunks (160 chunks of 5MB)
   - Processing chunks (80 chunks of 10MB)
   - LlamaParse API calls
   - Checkpoint updates
   - RAG embedding
4. Test chatbot with questions about the content
5. Verify answers are accurate and cite sources

## Performance Benchmarks
| File Size | Expected Upload Time | Expected Processing Time |
|-----------|---------------------|-------------------------|
| 5MB | 2-5 seconds | 10-30 seconds |
| 20MB | 5-15 seconds | 30-60 seconds |
| 100MB | 2-5 minutes | 10-20 minutes |
| 500MB | 10-20 minutes | 50-100 minutes |
| 1GB | 20-40 minutes | 100-200 minutes |

*Times assume stable network and on-prem Convex instance*

## Monitoring Points

### Browser Console
```
[Upload] File: document.pdf, Size: 156.23MB
[Upload] Using chunked upload
[Upload] Chunk 1/32 (3%)
[Upload] Chunk 2/32 (6%)
...
[Upload] Chunk 32/32 (100%)
[Upload] ✓ Upload complete! Storage ID: kg2abc...
```

### Convex Dashboard
- Check `processingCheckpoints` table for records
- Verify `status` transitions: uploading → processing → completed
- Watch `processedBytes` increment
- Check `extractedTextChunks` array grows

### Network Tab
- Watch chunked requests to `/api/upload-chunk`
- Verify 5MB payload per request
- Check response times
- Monitor for 429/500 errors

## Known Limitations
1. **In-memory chunk storage**: API route uses Map (not production-ready for multiple instances)
   - **Fix for production**: Use Redis or S3 for chunk storage
2. **Full file loading**: `storage.get()` loads entire file into memory before slicing
   - **Fix for production**: Implement true streaming with range requests
3. **LlamaParse limits**: ~100MB per file in single call
   - **Mitigation**: Chunking works around this
4. **Processing time**: 1GB file takes 1-2 hours to process
   - **Mitigation**: Background processing with checkpoints

## Success Criteria
✅ 100MB file uploads and processes completely  
✅ Progress bar shows accurate updates  
✅ Checkpoint recovery works after interruption  
✅ No memory issues in Convex actions  
✅ Extracted text searchable in chatbot  
✅ Error handling works for all edge cases  
✅ UI remains responsive during upload  

## Post-Testing
1. Review error logs for any issues
2. Check Convex storage usage (1GB limit)
3. Clean up test files from knowledge base
4. Document any bugs or improvements needed
5. Update user documentation with new file size limits
