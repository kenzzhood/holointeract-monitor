# FIXES APPLIED - HoloInteract Hand Tracking Issues
**Date:** 2026-02-05
**Issues Fixed:** Camera selection & Hand interaction detection

---

## Problems Identified

### 1. Wrong Camera Being Used
- **Issue:** System was using `min(available_cameras)` which always selects camera index 0 (laptop camera)
- **External webcams** typically have higher indices (1, 2, 3, etc.)
- **Your external webcam** was detected but ignored

### 2. Hand Interaction Not Working
- **Root causes:**
  - Hand size threshold too high (0.18) - required users to be very close
  - MediaPipe confidence thresholds too strict (0.7/0.6)
  - No debug output to see what's happening

---

## Fixes Applied

### Fix #1: Camera Selection (main.py, line 253)
**Changed:**
```python
camera_to_use = min(available_cameras)  # OLD - picks laptop camera
```

**To:**
```python
camera_to_use = max(available_cameras)  # NEW - picks external webcam
```

**Why:** External webcams have higher indices. The system now automatically selects the highest-numbered camera.

---

### Fix #2: Improved Hand Detection Sensitivity

#### A. Lowered Hand Size Threshold (line 21)
```python
MIN_HAND_SIZE_THRESHOLD = 0.15  # Reduced from 0.18
```
- Users can now interact from further away
- Better for public displays where people may be hesitant to get too close

#### B. Lowered MediaPipe Confidence (lines 32-33)
```python
min_detection_confidence=0.6  # Reduced from 0.7
min_tracking_confidence=0.5    # Reduced from 0.6
```
- Faster initial hand detection
- Better tracking continuity

---

### Fix #3: Added Debug Output (line 365+)
Now prints real-time feedback:
```
✓ Hand: PINCH | Size: 0.23
✓ Hand: OPEN HAND | Size: 0.28
✓ Hand: DETECTED (no gesture) | Size: 0.19
```

---

## How to Test

### Step 1: Test Camera Detection
```bash
cd "d:\Holointeract Monitor Version"
python test_camera.py
```

**Expected output:**
```
✓ Found camera 0
✓ Found camera 1
Total cameras found: 2
Highest index (typically external webcam): 1
```

You should see your **external webcam** video feed (camera 1).
- Press `c` to cycle through cameras
- Press `q` to quit

---

### Step 2: Run Full System
```bash
# Start the Python hand tracking
python main.py
```

**Expected output:**
```
Camera 0 detected.
Camera 1 detected.
✓ Using camera: 1 (from available: [0, 1])
  → External webcams typically have higher indices
Camera 1 initialized at 640x480
System ready. Waiting for interactions...
```

**Then start Electron app:**
```bash
npm start
```

---

### Step 3: Test Hand Interactions

Wave your hand in front of the **external webcam**. You should see:

**Console output:**
```
✓ Hand: DETECTED (no gesture) | Size: 0.19
✓ Hand: PINCH | Size: 0.23
✓ Hand: OPEN HAND | Size: 0.28
```

**On screen:**
- Video should switch to 3D model when hand detected
- **PINCH** (thumb + index together) = Rotate model
- **OPEN HAND** (all fingers spread) = Zoom in/out
- **SWIPE** (open hand moving fast) = Spin model

---

## Gesture Guide

### Pinch Gesture (Rotation)
1. Make a pinching motion with thumb and index finger
2. Move hand left/right to rotate horizontally
3. Move hand up/down to tilt vertically
4. The accent light will turn **MAGENTA** when pinching

### Open Hand Gesture (Zoom)
1. Show your open palm with fingers spread
2. Move hand closer to camera = Zoom IN
3. Move hand further away = Zoom OUT
4. The accent light will turn **CYAN** when zooming

### Swipe Gesture (Spin)
1. Show open palm
2. Quickly move hand left or right
3. Model will spin in that direction
4. Friction gradually slows it down

---

## Troubleshooting

### Still using laptop camera?
1. Check `test_camera.py` output - which cameras are detected?
2. Manually set camera in `main.py` line 253:
   ```python
   camera_to_use = 1  # Force camera 1
   ```

### Hand not detected?
- Get closer to camera (within 2-3 feet)
- Ensure good lighting
- Check console for "✓ Hand:" messages
- Lower threshold more in `main.py` line 21:
  ```python
  MIN_HAND_SIZE_THRESHOLD = 0.12  # Even lower
  ```

### Gestures not working?
- Make clear, deliberate gestures
- For PINCH: Actually touch thumb and index together
- For OPEN HAND: Spread ALL fingers wide apart
- Check console shows "PINCH" or "OPEN HAND" status

### Model not appearing?
- Wait 1-2 seconds after hand detection
- Check that `3d models/wristwatch.glb` exists
- Look for "Production model loaded" in console

---

## Files Modified

1. **main.py**
   - Line 21: Reduced MIN_HAND_SIZE_THRESHOLD
   - Lines 32-33: Lowered MediaPipe confidence
   - Line 253: Changed to use max() instead of min()
   - Lines 365+: Added debug output

2. **test_camera.py** (NEW)
   - Diagnostic tool to verify camera setup

---

## Next Steps

If issues persist:

1. **Run camera test first:**
   ```bash
   python test_camera.py
   ```

2. **Check which camera you see:**
   - Is it the external webcam?
   - What's the camera index?

3. **Adjust thresholds:**
   - Edit `main.py` line 21 for distance sensitivity
   - Edit `main.py` lines 32-33 for detection sensitivity

4. **Force specific camera:**
   - Edit `main.py` line 253 to hardcode camera index

---

## Technical Notes

### Camera Selection Logic
- Windows assigns indices sequentially as devices are detected
- Built-in laptop cameras are usually index 0
- USB webcams get higher indices based on USB port order
- Using `cv2.CAP_DSHOW` backend for better Windows performance

### Hand Detection Pipeline
1. MediaPipe detects 21 hand landmarks
2. Calculate hand size (wrist to middle finger distance)
3. Filter out small hands (far away or background noise)
4. Detect gestures based on finger positions
5. Debounce for 2 frames to avoid jitter
6. Send UDP data to Electron app

### Performance Optimizations
- 640x480 resolution for fast processing
- Model complexity 0 (lite model)
- MJPEG codec for reduced CPU load
- Buffer size = 1 for minimal latency
