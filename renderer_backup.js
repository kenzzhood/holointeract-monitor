
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
const { ipcRenderer } = window.require('electron');

// --- SCENE SETUP ---
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x000000);

const camera = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.1, 1000);
camera.position.set(0, 0, 5);

const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
// PEPPER'S GHOST OPTIMIZATION: No tone mapping = maximum brightness
renderer.toneMapping = THREE.NoToneMapping;  // Was ACESFilmicToneMapping (darkens scene)
renderer.outputColorSpace = THREE.SRGBColorSpace;
document.body.appendChild(renderer.domElement);

// --- LIGHTING (EXTREME BRIGHTNESS FOR PEPPER'S GHOST) ---
// Over-compensating for ~60-70% light loss through reflection

// MAXIMUM ambient fill - floods the entire scene
const ambientLight = new THREE.AmbientLight(0xffffff, 10.0);  // Extreme
scene.add(ambientLight);

// Main key light - very powerful
const directionalLight = new THREE.DirectionalLight(0xffffff, 12);
directionalLight.position.set(5, 10, 7.5);
scene.add(directionalLight);

// Fill light from opposite side
const fillLight = new THREE.DirectionalLight(0xffffff, 10);
fillLight.position.set(-5, 5, -5);
scene.add(fillLight);

// Top light for even illumination
const topLight = new THREE.DirectionalLight(0xffffff, 8);
topLight.position.set(0, 15, 0);
scene.add(topLight);

// Dynamic point light (changes color with interaction)
const pointLight = new THREE.PointLight(0xff9900, 15, 100);
pointLight.position.set(-5, 0, 5);
scene.add(pointLight);

// Front point light for face illumination
const frontLight = new THREE.PointLight(0xffffff, 12, 100);
frontLight.position.set(0, 0, 8);
scene.add(frontLight);

// Back rim light for edge definition
const rimLight = new THREE.PointLight(0xffffff, 10, 100);
rimLight.position.set(0, 5, -8);
scene.add(rimLight);

// --- CONTROLS (Disabled for public display) ---
const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
controls.dampingFactor = 0.05;
controls.enabled = false;  // DISABLE mouse controls for public kiosk

// --- MODEL LOADING ---
let targetModel = null;
const loader = new GLTFLoader();

loader.load('wristwatch.glb', function (gltf) {
    targetModel = gltf.scene;

    const box = new THREE.Box3().setFromObject(targetModel);
    const size = box.getSize(new THREE.Vector3());
    const center = box.getCenter(new THREE.Vector3());

    targetModel.position.x += (targetModel.position.x - center.x);
    targetModel.position.y += (targetModel.position.y - center.y);
    targetModel.position.z += (targetModel.position.z - center.z);

    const maxDim = Math.max(size.x, size.y, size.z);
    const scale = 3.0 / maxDim;
    targetModel.scale.set(scale, scale, scale);

    scene.add(targetModel);
    console.log("Model loaded successfully");

}, undefined, function (error) {
    console.error('Model loading error:', error);
});

// --- PHYSICS STATE ---
let angularVelocity = 0.5;
const friction = 0.98;
const idleSpeed = 0.5;
const returnSpeed = 0.01;
const defaultScale = 3.0;

// --- INTERACTION STATE ---
let isPinching = false;
let pinchStartX = 0;
let pinchStartY = 0;
let pinchStartRotY = 0;
let pinchStartRotX = 0;
let targetRotationY = 0;
let targetRotationX = 0;

let isZooming = false;
let baseHandSize = 0.25;

let currentScale = 3.0;
let targetScale = 3.0;

let lastHandX = 0.5;
let lastFrameTime = Date.now();
let lastActivityTime = Date.now();

const rotationSmoothing = 0.25;
const scaleSmoothing = 0.08;

// AUTO-RESET: Return to default after inactivity
const IDLE_TIMEOUT_MS = 5000;  // 5 seconds

// --- UDP DATA HANDLING ---
ipcRenderer.on('udp-data', (event, message) => {
    try {
        const v = message.split(',').map(parseFloat);
        if (v.length < 8) return;

        const newPinch = v[0] === 1;
        const pinchX = v[1];
        const pinchY = v[2];

        const openHand = v[4] === 1;
        const handSize = v[5];
        const wristX = v[6];

        // Velocity for swipe
        const now = Date.now();
        const dt = (now - lastFrameTime) / 1000;
        lastFrameTime = now;

        let velocityX = 0;
        if (dt > 0 && dt < 0.5) {
            velocityX = (wristX - lastHandX) / dt;
        }
        lastHandX = wristX;

        // Track activity
        if (newPinch || openHand) {
            lastActivityTime = now;
        }

        // ========================================
        // MODE 1: PINCH = ROTATE (X and Y)
        // ========================================
        if (newPinch && targetModel) {
            if (!isPinching) {
                isPinching = true;
                pinchStartX = pinchX;
                pinchStartY = pinchY;
                pinchStartRotY = targetModel.rotation.y;
                pinchStartRotX = targetModel.rotation.x;
                targetRotationY = targetModel.rotation.y;
                targetRotationX = targetModel.rotation.x;
                angularVelocity = 0;
            }

            const deltaX = pinchX - pinchStartX;
            targetRotationY = pinchStartRotY + (deltaX * 8.0);

            const deltaY = pinchY - pinchStartY;
            targetRotationX = pinchStartRotX + (deltaY * 6.0);
            targetRotationX = THREE.MathUtils.clamp(targetRotationX, -1.2, 1.2);

            pointLight.color.setHex(0xff00ff);
            pointLight.intensity = 5;

        } else {
            if (isPinching && targetModel) {
                targetRotationY = targetModel.rotation.y;
                targetRotationX = targetModel.rotation.x;
            }
            isPinching = false;
        }

        // ========================================
        // MODE 2: OPEN HAND = ZOOM
        // ========================================
        if (openHand && !newPinch && targetModel) {
            if (!isZooming) {
                isZooming = true;
                baseHandSize = handSize;
            }

            const sizeDelta = handSize - baseHandSize;
            targetScale = defaultScale + (sizeDelta * 15.0);
            targetScale = THREE.MathUtils.clamp(targetScale, 0.5, 8.0);

            pointLight.color.setHex(0x00ffff);
            pointLight.intensity = 5;

        } else {
            isZooming = false;
        }

        // ========================================
        // MODE 3: SWIPE
        // ========================================
        if (openHand && !newPinch && !isZooming) {
            if (Math.abs(velocityX) > 0.3) {
                angularVelocity += -velocityX * 0.03;
            }
        }

        // ========================================
        // IDLE STATE
        // ========================================
        if (!newPinch && !openHand) {
            // Return scale to default
            targetScale = THREE.MathUtils.lerp(targetScale, defaultScale, 0.02);

            // Color feedback
            if (Math.abs(angularVelocity) > 2.0) {
                pointLight.color.setHex(0xffff00);
                pointLight.intensity = 4;
            } else {
                pointLight.color.setHex(0xff9900);
                pointLight.intensity = 2;
            }
        }
    } catch (e) {
        // Silent error handling for production
    }
});

// --- ANIMATION LOOP ---
const clock = new THREE.Clock();

function animate() {
    requestAnimationFrame(animate);
    const dt = clock.getDelta();
    const now = Date.now();

    if (targetModel) {
        // AUTO-RESET after inactivity
        if (now - lastActivityTime > IDLE_TIMEOUT_MS) {
            // Slowly return to neutral
            targetRotationX = THREE.MathUtils.lerp(targetRotationX, 0, 0.02);
            targetScale = THREE.MathUtils.lerp(targetScale, defaultScale, 0.02);
        }

        // Smooth rotation
        if (isPinching) {
            targetModel.rotation.y = THREE.MathUtils.lerp(
                targetModel.rotation.y,
                targetRotationY,
                rotationSmoothing
            );
            targetModel.rotation.x = THREE.MathUtils.lerp(
                targetModel.rotation.x,
                targetRotationX,
                rotationSmoothing
            );
        } else {
            targetModel.rotation.y += angularVelocity * dt;
            angularVelocity *= friction;
            angularVelocity = THREE.MathUtils.lerp(angularVelocity, idleSpeed, returnSpeed);

            // Return X to neutral
            targetModel.rotation.x = THREE.MathUtils.lerp(targetModel.rotation.x, 0, dt * 0.5);
        }

        // Smooth scale
        currentScale = THREE.MathUtils.lerp(currentScale, targetScale, scaleSmoothing);
        targetModel.scale.set(currentScale, currentScale, currentScale);
    }

    controls.update();
    renderer.render(scene, camera);
}

animate();

// --- RESIZE ---
window.addEventListener('resize', () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
});

// --- PREVENT CONTEXT MENU (Right-click) for kiosk ---
document.addEventListener('contextmenu', e => e.preventDefault());
