
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
const { ipcRenderer } = window.require('electron');

// =====================================================
// MODE MANAGEMENT: VIDEO IDLE vs 3D INTERACTIVE
// =====================================================
let currentMode = 'video';
let lastInteractionTime = Date.now();
let lastModeSwitch = 0;
const IDLE_TIMEOUT_MS = 30000;
const MODE_SWITCH_COOLDOWN = 1000;

const videoContainer = document.getElementById('idle-video-container');
const threeContainer = document.getElementById('three-container');
const idleVideo = document.getElementById('idle-video');

function switchToVideo() {
    const now = Date.now();
    if (currentMode === 'video') return;
    if (now - lastModeSwitch < MODE_SWITCH_COOLDOWN) return;

    currentMode = 'video';
    lastModeSwitch = now;
    videoContainer.classList.remove('hidden');
    threeContainer.classList.remove('visible');
    idleVideo.play().catch(() => { });
    console.log('Switched to VIDEO mode');
}

function switchTo3D() {
    const now = Date.now();
    if (currentMode === '3d') return;
    if (now - lastModeSwitch < MODE_SWITCH_COOLDOWN) return;

    currentMode = '3d';
    lastModeSwitch = now;
    lastInteractionTime = now;
    videoContainer.classList.add('hidden');
    threeContainer.classList.add('visible');
    idleVideo.pause();
    console.log('Switched to 3D mode');
}

// =====================================================
// SCENE SETUP
// =====================================================
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x000000);

const camera = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.1, 1000);
camera.position.set(0, 0, 5);

const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.toneMapping = THREE.NoToneMapping;
renderer.outputColorSpace = THREE.SRGBColorSpace;
threeContainer.appendChild(renderer.domElement);

// =====================================================
// LIGHTING (values saved from debug editor)
// =====================================================
const ambientLight = new THREE.AmbientLight(0xffffff, 10.0);
scene.add(ambientLight);

const directionalLight = new THREE.DirectionalLight(0xffffff, 12.0);
directionalLight.position.set(5, 10, 7.5);
scene.add(directionalLight);

const fillLight = new THREE.DirectionalLight(0xffffff, 10.0);
fillLight.position.set(-5, 5, -5);
scene.add(fillLight);

const topLight = new THREE.DirectionalLight(0xffffff, 8.0);
topLight.position.set(0, 15, 0);
scene.add(topLight);

const pointLight = new THREE.PointLight(0xff9900, 15, 100);
pointLight.position.set(-5, 0, 5);
scene.add(pointLight);

const frontLight = new THREE.PointLight(0xffffff, 12.0, 100);
frontLight.position.set(0, 0, 8);
scene.add(frontLight);

const rimLight = new THREE.PointLight(0xffffff, 10.0, 100);
rimLight.position.set(0, 5, -8);
scene.add(rimLight);

const bottomLight = new THREE.PointLight(0xffffff, 10.0, 100);
bottomLight.position.set(0, -8, 0);
scene.add(bottomLight);

// Controls disabled for production
const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
controls.dampingFactor = 0.05;
controls.enabled = false;

// =====================================================
// MODEL LOADING
// =====================================================
let targetModel = null;
const loader = new GLTFLoader();
const modelScale = 3.0;
const idleSpinSpeed = 0.5;

loader.load('3d models/wristwatch.glb', function (gltf) {
    targetModel = gltf.scene;
    const box = new THREE.Box3().setFromObject(targetModel);
    const size = box.getSize(new THREE.Vector3());
    const center = box.getCenter(new THREE.Vector3());

    targetModel.position.sub(center);
    const maxDim = Math.max(size.x, size.y, size.z);
    const scale = modelScale / maxDim;
    targetModel.scale.set(scale, scale, scale);
    scene.add(targetModel);
    console.log("Production model loaded");
}, undefined, function (error) {
    console.error('Model loading error:', error);
});

// =====================================================
// INTERACTION STATE
// =====================================================
let angularVelocity = 0.5;
const friction = 0.98;
const returnSpeed = 0.01;

let isPinching = false;
let pinchStartX = 0, pinchStartY = 0;
let pinchStartRotY = 0, pinchStartRotX = 0;
let targetRotationY = 0, targetRotationX = 0;

let isZooming = false;
let baseHandSize = 0.25;
let currentScale = modelScale;
let targetScale = modelScale;

let lastHandX = 0.5;
let lastFrameTime = Date.now();

const rotationSmoothing = 0.25;
const scaleSmoothing = 0.08;

// =====================================================
// UDP DATA HANDLING
// =====================================================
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

        const now = Date.now();
        const dt = (now - lastFrameTime) / 1000;
        lastFrameTime = now;

        let velocityX = 0;
        if (dt > 0 && dt < 0.5) velocityX = (wristX - lastHandX) / dt;
        lastHandX = wristX;

        // Switch to 3D on hand detection
        if (newPinch || openHand) {
            lastInteractionTime = now;
            if (currentMode === 'video') switchTo3D();
        }

        if (currentMode !== '3d') return;

        // PINCH = ROTATE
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
        } else {
            if (isPinching && targetModel) {
                targetRotationY = targetModel.rotation.y;
                targetRotationX = targetModel.rotation.x;
            }
            isPinching = false;
        }

        // OPEN HAND = ZOOM
        if (openHand && !newPinch && targetModel) {
            if (!isZooming) {
                isZooming = true;
                baseHandSize = handSize;
            }
            const sizeDelta = handSize - baseHandSize;
            targetScale = modelScale + (sizeDelta * 15.0);
            targetScale = THREE.MathUtils.clamp(targetScale, 0.5, 8.0);
            pointLight.color.setHex(0x00ffff);
        } else {
            isZooming = false;
        }

        // SWIPE
        if (openHand && !newPinch && !isZooming && Math.abs(velocityX) > 0.3) {
            angularVelocity += -velocityX * 0.03;
        }

        // IDLE
        if (!newPinch && !openHand) {
            targetScale = THREE.MathUtils.lerp(targetScale, modelScale, 0.02);
            pointLight.color.setHex(0xff9900);
        }
    } catch (e) { }
});

// =====================================================
// ANIMATION LOOP
// =====================================================
const clock = new THREE.Clock();

function animate() {
    requestAnimationFrame(animate);

    if (currentMode === 'video') {
        clock.getDelta();
        return;
    }

    const dt = clock.getDelta();
    const now = Date.now();

    // Return to video after timeout
    if (now - lastInteractionTime > IDLE_TIMEOUT_MS) {
        switchToVideo();
        if (targetModel) {
            targetRotationX = 0;
            targetRotationY = 0;
            targetScale = modelScale;
            angularVelocity = idleSpinSpeed;
        }
        return;
    }

    if (targetModel) {
        if (isPinching) {
            targetModel.rotation.y = THREE.MathUtils.lerp(targetModel.rotation.y, targetRotationY, rotationSmoothing);
            targetModel.rotation.x = THREE.MathUtils.lerp(targetModel.rotation.x, targetRotationX, rotationSmoothing);
        } else {
            targetModel.rotation.y += angularVelocity * dt;
            angularVelocity *= friction;
            angularVelocity = THREE.MathUtils.lerp(angularVelocity, idleSpinSpeed, returnSpeed);
            targetModel.rotation.x = THREE.MathUtils.lerp(targetModel.rotation.x, 0, dt * 0.5);
        }
        currentScale = THREE.MathUtils.lerp(currentScale, targetScale, scaleSmoothing);
        targetModel.scale.set(currentScale, currentScale, currentScale);
    }

    controls.update();
    renderer.render(scene, camera);
}

animate();

// =====================================================
// RESIZE & KIOSK
// =====================================================
window.addEventListener('resize', () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
});

document.addEventListener('contextmenu', e => e.preventDefault());
console.log('PRODUCTION MODE - Video idle with 3D interaction');
