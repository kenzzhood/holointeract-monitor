"""
Quick Camera Test Script
Run this to verify your external webcam is working
Press 'q' to quit, 'c' to cycle cameras
"""
import cv2
import sys

def test_camera(camera_index):
    print(f"\n{'='*50}")
    print(f"Testing Camera {camera_index}")
    print(f"{'='*50}")
    
    # Try DirectShow first (Windows optimized)
    cap = cv2.VideoCapture(camera_index, cv2.CAP_DSHOW)
    if not cap.isOpened():
        cap = cv2.VideoCapture(camera_index)
        if not cap.isOpened():
            print(f"❌ Cannot open camera {camera_index}")
            return False
    
    # Set resolution
    cap.set(cv2.CAP_PROP_FRAME_WIDTH, 640)
    cap.set(cv2.CAP_PROP_FRAME_HEIGHT, 480)
    
    # Get actual resolution
    width = int(cap.get(cv2.CAP_PROP_FRAME_WIDTH))
    height = int(cap.get(cv2.CAP_PROP_FRAME_HEIGHT))
    fps = int(cap.get(cv2.CAP_PROP_FPS))
    
    print(f"✓ Camera opened successfully")
    print(f"  Resolution: {width}x{height}")
    print(f"  FPS: {fps}")
    print(f"\nShowing video feed...")
    print(f"Press 'q' to quit, 'c' to try next camera")
    
    while True:
        ret, frame = cap.read()
        if not ret:
            print("❌ Failed to read frame")
            break
        
        # Add info overlay
        frame = cv2.flip(frame, 1)  # Mirror for natural interaction
        cv2.putText(frame, f"Camera {camera_index} - {width}x{height}@{fps}fps", 
                    (10, 30), cv2.FONT_HERSHEY_SIMPLEX, 0.7, (0, 255, 0), 2)
        cv2.putText(frame, "Press 'q' to quit, 'c' for next camera", 
                    (10, 60), cv2.FONT_HERSHEY_SIMPLEX, 0.5, (255, 255, 255), 1)
        
        cv2.imshow(f'Camera {camera_index} Test', frame)
        
        key = cv2.waitKey(1) & 0xFF
        if key == ord('q'):
            cap.release()
            cv2.destroyAllWindows()
            return 'quit'
        elif key == ord('c'):
            cap.release()
            cv2.destroyAllWindows()
            return True
    
    cap.release()
    cv2.destroyAllWindows()
    return True

def main():
    print("\n" + "="*50)
    print("CAMERA DETECTION TEST")
    print("="*50)
    
    # Find all available cameras
    available_cameras = []
    for i in range(5):
        cap = cv2.VideoCapture(i)
        if cap is not None and cap.isOpened():
            ret, _ = cap.read()
            if ret:
                available_cameras.append(i)
                print(f"✓ Found camera {i}")
            cap.release()
    
    if not available_cameras:
        print("❌ No cameras detected!")
        sys.exit(1)
    
    print(f"\nTotal cameras found: {len(available_cameras)}")
    print(f"Indices: {available_cameras}")
    print(f"\nHighest index (typically external webcam): {max(available_cameras)}")
    print(f"Lowest index (typically laptop camera): {min(available_cameras)}")
    
    # Test cameras starting from the highest index
    current_idx = 0
    cameras_to_test = sorted(available_cameras, reverse=True)  # Start with highest
    
    while current_idx < len(cameras_to_test):
        result = test_camera(cameras_to_test[current_idx])
        if result == 'quit':
            break
        elif result == True:
            current_idx += 1
            if current_idx >= len(cameras_to_test):
                print("\n✓ All cameras tested. Restarting from beginning...")
                current_idx = 0
    
    print("\n✓ Test complete!")

if __name__ == "__main__":
    main()
