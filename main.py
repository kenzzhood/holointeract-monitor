import cv2
import mediapipe as mp
import socket
import math
import sys
import time

# --- CONFIGURATION ---
# OPTIMIZED FOR EXTERNAL WEBCAM: Lower resolution = faster processing
width, height = 640, 480  # Reduced from 1000x720 for better FPS
host, port = "127.0.0.1", 5052

# CROWD OPTIMIZATION
MIN_HAND_SIZE_THRESHOLD = 0.18  # Adjusted for lower resolution

# STABILITY
GESTURE_DEBOUNCE_FRAMES = 2  # Reduced for responsiveness

# --- MEDIAPIPE SETUP (OPTIMIZED) ---
mp_hands = mp.solutions.hands
hands = mp_hands.Hands(
    static_image_mode=False,      # Video mode for tracking
    max_num_hands=1,
    model_complexity=0,            # LITE MODEL for faster inference
    min_detection_confidence=0.7,  # Slightly lower for speed
    min_tracking_confidence=0.6    # Lower tracking = faster
)

# --- SOCKET SETUP ---
sock = socket.socket(socket.AF_INET, socket.SOCK_DGRAM)

# --- HELPER FUNCTIONS ---

def find_available_cameras():
    available = []
    for i in range(5):
        try:
            cap = cv2.VideoCapture(i)
            if cap is not None and cap.isOpened():
                ret, _ = cap.read()
                if ret:
                    available.append(i)
                    print(f"Camera {i} detected.")
                cap.release()
        except Exception as e:
            print(f"Error checking camera {i}: {e}")
    return available

def initialize_camera(camera_index):
    try:
        # Use DirectShow backend on Windows for better performance
        cap = cv2.VideoCapture(camera_index, cv2.CAP_DSHOW)
        if not cap.isOpened():
            # Fallback to default
            cap = cv2.VideoCapture(camera_index)
            if not cap.isOpened():
                return None
        
        ret, _ = cap.read()
        if not ret:
            cap.release()
            return None
        
        # PERFORMANCE OPTIMIZATIONS
        cap.set(cv2.CAP_PROP_FRAME_WIDTH, width)
        cap.set(cv2.CAP_PROP_FRAME_HEIGHT, height)
        cap.set(cv2.CAP_PROP_FPS, 30)
        cap.set(cv2.CAP_PROP_BUFFERSIZE, 1)       # Minimize buffer latency
        cap.set(cv2.CAP_PROP_FOURCC, cv2.VideoWriter_fourcc('M','J','P','G'))  # MJPG is faster
        
        print(f"Camera {camera_index} initialized at {width}x{height}")
        return cap
    except Exception as e:
        print(f"Camera init error: {e}")
        return None

def vector_distance(a, b):
    return math.sqrt((a.x - b.x)**2 + (a.y - b.y)**2 + (a.z - b.z)**2)

def distance_2d(a, b):
    return math.sqrt((a.x - b.x)**2 + (a.y - b.y)**2)

def detect_gestures(hand_landmarks, hand_size):
    thumb = hand_landmarks.landmark[mp_hands.HandLandmark.THUMB_TIP]
    index = hand_landmarks.landmark[mp_hands.HandLandmark.INDEX_FINGER_TIP]
    middle = hand_landmarks.landmark[mp_hands.HandLandmark.MIDDLE_FINGER_TIP]
    ring = hand_landmarks.landmark[mp_hands.HandLandmark.RING_FINGER_TIP]
    pinky = hand_landmarks.landmark[mp_hands.HandLandmark.PINKY_TIP]
    wrist = hand_landmarks.landmark[mp_hands.HandLandmark.WRIST]

    pinch_position = {
        'x': (thumb.x + index.x) / 2, 
        'y': (thumb.y + index.y) / 2, 
        'z': (thumb.z + index.z) / 2
    }
    
    measured_hand_size = distance_2d(wrist, middle)
    
    # ADAPTIVE PINCH THRESHOLD: Scales with hand size
    # When hand is close (large), allow bigger distance for pinch
    # Base threshold: 0.06 at hand_size 0.2
    # Scale factor: threshold increases proportionally with hand size
    pinch_threshold = 0.06 * (hand_size / 0.2)
    pinch_threshold = max(0.05, min(0.12, pinch_threshold))  # Clamp between 0.05 and 0.12
    
    pinch_distance = vector_distance(thumb, index)
    is_pinching = pinch_distance < pinch_threshold
    
    # STRICTER open hand detection - also scale with hand size
    spread_threshold = 0.06 * (hand_size / 0.2)
    fingers_extended = (
        pinch_distance > spread_threshold and
        vector_distance(index, middle) > 0.02 and
        vector_distance(middle, ring) > 0.01 and
        vector_distance(ring, pinky) > 0.01
    )
    
    return {
        'pinch': {
            'active': is_pinching,
            'position': pinch_position
        },
        'open_hand': {
            'active': fingers_extended,
            'hand_size': measured_hand_size,
            'position': {'x': wrist.x, 'y': wrist.y, 'z': wrist.z}
        }
    }

# --- MAIN EXECUTION ---

def main():
    print("=" * 50)
    print("HOLOINTERACT - PRODUCTION MODE")
    print("Optimized for public display environment")
    print("=" * 50)
    
    available_cameras = find_available_cameras()
    if not available_cameras:
        print("FATAL: No cameras detected!")
        sys.exit(1)

    camera_to_use = max(available_cameras)
    print(f"Using camera: {camera_to_use}")
    
    cap = initialize_camera(camera_to_use)
    if cap is None:
        print("FATAL: Camera initialization failed!")
        sys.exit(1)

    print("System ready. Waiting for interactions...")
    print("  - PINCH = Rotate")
    print("  - OPEN HAND = Zoom")
    print("  - WAVE = Spin")

    # Debounce counters
    pinch_frames = 0
    open_frames = 0
    no_hand_frames = 0
    
    # Error tracking
    consecutive_errors = 0
    MAX_ERRORS = 10
    
    last_valid_data = [0, 0.5, 0.5, 0, 0, 0.2, 0.5, 0.5]

    while True:
        try:
            success, img = cap.read()
            if not success:
                consecutive_errors += 1
                if consecutive_errors > MAX_ERRORS:
                    print("Too many frame errors, reinitializing camera...")
                    cap.release()
                    time.sleep(1)
                    cap = initialize_camera(camera_to_use)
                    consecutive_errors = 0
                continue
            
            consecutive_errors = 0
            img = cv2.flip(img, 1)
            results = hands.process(cv2.cvtColor(img, cv2.COLOR_BGR2RGB))
            
            # Default: No hand
            data = [0, 0.5, 0.5, 0, 0, 0.2, 0.5, 0.5]
            hand_detected = False

            if results.multi_hand_landmarks:
                hand = results.multi_hand_landmarks[0]
                
                wrist_lm = hand.landmark[mp_hands.HandLandmark.WRIST]
                middle_mcp_lm = hand.landmark[mp_hands.HandLandmark.MIDDLE_FINGER_MCP]
                hand_check_size = math.sqrt(
                    (wrist_lm.x - middle_mcp_lm.x)**2 + 
                    (wrist_lm.y - middle_mcp_lm.y)**2
                )
                
                # CROWD FILTER: Only process if hand is close enough
                if hand_check_size > MIN_HAND_SIZE_THRESHOLD:
                    hand_detected = True
                    no_hand_frames = 0
                    gestures = detect_gestures(hand, hand_check_size)
                    
                    # DEBOUNCE: Count consecutive frames
                    if gestures['pinch']['active']:
                        pinch_frames += 1
                        open_frames = 0
                    elif gestures['open_hand']['active']:
                        open_frames += 1
                        pinch_frames = 0
                    else:
                        pinch_frames = max(0, pinch_frames - 1)
                        open_frames = max(0, open_frames - 1)
                    
                    # Build data packet with debounced gestures
                    data = [
                        1 if pinch_frames >= GESTURE_DEBOUNCE_FRAMES else 0,
                        gestures['pinch']['position']['x'],
                        gestures['pinch']['position']['y'],
                        gestures['pinch']['position']['z'],
                        1 if open_frames >= GESTURE_DEBOUNCE_FRAMES else 0,
                        gestures['open_hand']['hand_size'],
                        gestures['open_hand']['position']['x'],
                        gestures['open_hand']['position']['y'],
                    ]
                    last_valid_data = data
            
            if not hand_detected:
                no_hand_frames += 1
                pinch_frames = max(0, pinch_frames - 2)  # Faster decay
                open_frames = max(0, open_frames - 2)
                
                # After 30 frames (~1 sec) of no hand, send idle
                if no_hand_frames > 30:
                    data = [0, 0.5, 0.5, 0, 0, 0.2, 0.5, 0.5]
                else:
                    # Brief loss - maintain last gestures with decay
                    data = last_valid_data.copy()
                    data[0] = 1 if pinch_frames >= GESTURE_DEBOUNCE_FRAMES else 0
                    data[4] = 1 if open_frames >= GESTURE_DEBOUNCE_FRAMES else 0

            sock.sendto(str.encode(','.join(map(str, data))), (host, port))

            if cv2.waitKey(1) & 0xFF == ord('q'):
                break
                
        except Exception as e:
            print(f"Runtime error: {e}")
            consecutive_errors += 1
            if consecutive_errors > MAX_ERRORS:
                print("Critical error threshold reached, attempting recovery...")
                time.sleep(2)
                consecutive_errors = 0

    cap.release()
    print("System shutdown complete.")

if __name__ == "__main__":
    main()
