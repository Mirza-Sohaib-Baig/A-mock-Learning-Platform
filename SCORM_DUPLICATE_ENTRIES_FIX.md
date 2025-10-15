# 🔧 SCORM Duplicate Entries - FIXED

## 🚨 The Problem

The backend SCORM import was creating **duplicate file entries** for the same physical file, causing:
- React duplicate key errors in the frontend
- Two sidebar items showing for a single SCO
- Confusing user experience with "training" and "Coronavirus_Awareness" pointing to the same file

### Evidence from Frontend Logs:

```json
{
  "files": [
    {
      "path": "training.htm",
      "type": "content",
      "title": "Coronavirus_Awareness",
      "scorm": { "sco_id": "Res01Coronavirus1584086536023", "launch_file": "training.htm" }
    },
    {
      "path": "training.htm",  // ❌ DUPLICATE!
      "type": "content",
      "title": "training",
      "scorm": { "dependency": true, "dependency_of": "training.htm" }
    }
  ]
}
```

**The Issue**: Both entries point to `training.htm`, and the second one is marked as a "dependency" of itself!

---

## 🔍 Root Cause Analysis

### The Bug Location

**File**: `src/modules/scorm-import/services/scorm-package.service.ts`  
**Method**: `extractFilesFromResourceInfo()` (lines 850-918)

### What Was Happening (Before):

```typescript
// WRONG LOGIC
private extractFilesFromResourceInfo(resourceInfo, lessonId, title) {
  const href = "training.htm"; // Launch file
  const dependencies = ["training.htm", "js/bundle.js", "js/bundle.css", ...]; // All <file> elements
  
  // Step 1: Create entry for launch file ✅ CORRECT
  files.push({
    path: "training.htm",
    title: "Coronavirus_Awareness",
    scorm: { sco_id: "...", launch_file: "training.htm" }
  });
  
  // Step 2: Create entries for ALL dependencies ❌ WRONG!
  dependencies.forEach(dep => {
    files.push({
      path: dep,  // This includes "training.htm" again!
      scorm: { dependency: true }
    });
  });
  // Result: "training.htm" appears twice!
}
```

### Why It Happened:

1. **`extractDependencies()` extracted ALL `<file>` elements** from the SCORM manifest, including the launch file
2. **The launch file was added twice**: Once as the SCO, once as its own dependency
3. **Supporting files (CSS, JS, fonts) were added as content items**, which they shouldn't be

---

## ✅ The Fix

### Change #1: Skip Self-Referential Dependencies

```typescript
// FIXED LOGIC
dependencies.forEach((dep, index) => {
  // Skip if this dependency is the launch file itself
  if (dep === href) {
    this.logger.log(`Skipping dependency ${dep} as it's the launch file itself`);
    return; // Skip this iteration
  }
  
  // ... rest of logic
});
```

**Effect**: The launch file (`training.htm`) is no longer added twice.

### Change #2: Skip Supporting Files

```typescript
// Skip supporting files (CSS, JS, fonts, images) from appearing as content items
const extension = dep.split('.').pop()?.toLowerCase() || '';
const supportingFileExtensions = [
  'css', 'js', 'json',
  'woff', 'woff2', 'ttf', 'otf', 'eot',
  'svg', 'png', 'jpg', 'jpeg', 'gif', 'ico',
  'xml'
];

if (supportingFileExtensions.includes(extension)) {
  this.logger.log(`Skipping supporting file ${dep} from course manifest`);
  return; // Skip this iteration
}
```

**Effect**: CSS, JavaScript, fonts, and images are uploaded but NOT shown as separate content items in the course manifest.

### Change #3: Only Add Additional HTML Files

```typescript
// Only add HTML files that are NOT the launch file as separate content items
// (In case there are multiple HTML files like sections or pages)
if (extension === 'html' || extension === 'htm') {
  files.push({
    order: index + 2,
    title: this.extractFileName(dep),
    type: 'content',
    path: dep,
    scorm: { dependency: true, dependency_of: href }
  });
}
```

**Effect**: Only HTML files (other than the launch file) are added as additional content items. This handles multi-page SCORM courses correctly.

### Change #4: Correct Resource Type for SCOs

```typescript
// Before:
return scormType === 'sco' ? 'content' : 'quiz';

// After:
return scormType === 'sco' ? 'scorm' : 'content';  // ✅ Use 'scorm' type for SCOs
```

**Effect**: Frontend can now easily identify SCORM content by checking `type === 'scorm'`.

---

## 📊 Expected Result (After Fix)

### Before (Broken):
```json
{
  "lessons": [{
    "files": [
      {
        "path": "training.htm",
        "type": "content",  // ❌ Should be "scorm"
        "title": "Coronavirus_Awareness",
        "scorm": { "sco_id": "..." }
      },
      {
        "path": "training.htm",  // ❌ Duplicate!
        "type": "content",
        "title": "training",
        "scorm": { "dependency": true }
      }
    ]
  }]
}
```

### After (Fixed):
```json
{
  "lessons": [{
    "files": [
      {
        "path": "training.htm",
        "type": "scorm",  // ✅ Correct type
        "title": "Coronavirus_Awareness",
        "scorm": {
          "sco_id": "Res01Coronavirus1584086536023",
          "launch_file": "training.htm",
          "mastery_score": 80,
          "max_time_allowed": "PT30M",
          "completion_threshold": 1
        },
        "meta": {
          "scorm_type": "sco",
          "content_type": "text/html",
          "dependencies": ["training.htm", "js/bundle.js", "js/bundle.css", "fonts/..."]
        }
      }
      // ✅ No duplicate entry!
      // ✅ Supporting files (CSS, JS, fonts) are NOT shown here
    ]
  }]
}
```

---

## 🧪 Testing

### Backend Logs to Watch For:

After re-uploading a SCORM package, you should see in the backend logs:

```bash
[ScormPackageService] Skipping dependency training.htm as it's the launch file itself
[ScormPackageService] Skipping supporting file js/bundle.js from course manifest
[ScormPackageService] Skipping supporting file js/bundle.css from course manifest
[ScormPackageService] Skipping supporting file fonts/Roboto/Roboto-Bold.woff from course manifest
```

### Frontend Result:

```javascript
console.log('📦 Course Structure:', courseContent);
// Should show:
// - Only ONE file entry for "training.htm"
// - Type: "scorm" (not "content")
// - No CSS/JS/font files in the files array
```

---

## 🚀 What You Need to Do

### **Step 1: Server Auto-Reload**

Since you're running in dev mode, changes should auto-apply. Check terminal:
```
✓ File change detected. Starting incremental compilation...
✓ Compilation complete
```

### **Step 2: Re-upload SCORM Package** (Required!)

**CRITICAL**: The fix only applies to NEW imports!

1. Go to SCORM import page
2. Delete existing SCORM course
3. Upload the SCORM ZIP file again

### **Step 3: Verify in Frontend**

1. Navigate to the course
2. Open browser DevTools (F12) > Console
3. Check course structure logs

**Expected**:
- ✅ Only ONE sidebar item for "Coronavirus_Awareness"
- ✅ Type is "scorm"
- ✅ No duplicate entries
- ✅ No React key warnings

---

## 📝 Files Modified

1. **`src/modules/scorm-import/services/scorm-package.service.ts`**
   - Method: `extractFilesFromResourceInfo()` (lines 893-952)
     - Added check to skip self-referential dependencies
     - Added check to skip supporting files (CSS, JS, fonts, images)
     - Only add additional HTML files as content items
   - Method: `determineResourceType()` (lines 990-1008)
     - Changed return value for SCOs from `'content'` to `'scorm'`

---

## 🎯 Summary

### What Was Wrong:
1. ❌ Launch file added twice (once as SCO, once as dependency)
2. ❌ Supporting files (CSS, JS, fonts) shown as content items
3. ❌ Wrong type for SCORM content (`'content'` instead of `'scorm'`)

### What's Fixed:
1. ✅ Launch file added only once
2. ✅ Supporting files uploaded but not shown in manifest
3. ✅ SCORM content has correct type (`'scorm'`)
4. ✅ Frontend can easily identify and handle SCORM content

### Action Required:
⚠️ **Re-upload SCORM package** for changes to take effect!

---

## 🎉 Benefits

After this fix:
- ✅ No more duplicate entries in course manifest
- ✅ No more React duplicate key errors
- ✅ Cleaner course sidebar (only actual content items shown)
- ✅ Frontend can detect SCORM by checking `type === 'scorm'`
- ✅ Supporting files still work (they're uploaded, just not shown)
- ✅ Better user experience

---

**Once you re-upload, your SCORM content will display correctly with no duplicates!** 🚀





