
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import GUI from 'lil-gui';
const { ipcRenderer } = window.require('electron');

// --- SCENE SETUP ---
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x000000);

const camera = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.1, 1000);
camera.position.set(0, 0, 5);

const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.toneMapping = THREE.NoToneMapping;
renderer.outputColorSpace = THREE.SRGBColorSpace;
document.body.appendChild(renderer.domElement);

// =====================================================
// LIGHTING CONFIGURATION (Adjustable via GUI)
// =====================================================
const lightSettings = {
    // Ambient
    ambientIntensity: 10.0,
    ambientColor: '#ffffff',

    // Key Light (Directional)
    keyIntensity: 12.0,
    keyColor: '#ffffff',
    keyX: 5, keyY: 10, keyZ: 7.5,

    // Fill Light
    fillIntensity: 10.0,
    fillColor: '#ffffff',

    // Top Light
    topIntensity: 8.0,
    topColor: '#ffffff',

    // Front Light
    frontIntensity: 12.0,
    frontColor: '#ffffff',

    // Rim Light
    rimIntensity: 10.0,
    rimColor: '#ffffff',

    // Bottom Light
    bottomIntensity: 10.0,
    bottomColor: '#ffffff',

    // Background
    backgroundColor: '#000000',

    // Model
    modelScale: 3.0,
    idleSpinSpeed: 0.5,
    modelPath: 'shoe.glb',  // Current model file (from '3d models/' folder)
    videoPath: 'idle_video.mp4'   // Current idle video (from '3d models/Videos/' folder)
};

// Create Lights
const ambientLight = new THREE.AmbientLight(lightSettings.ambientColor, lightSettings.ambientIntensity);
scene.add(ambientLight);

const directionalLight = new THREE.DirectionalLight(lightSettings.keyColor, lightSettings.keyIntensity);
directionalLight.position.set(lightSettings.keyX, lightSettings.keyY, lightSettings.keyZ);
scene.add(directionalLight);

const fillLight = new THREE.DirectionalLight(lightSettings.fillColor, lightSettings.fillIntensity);
fillLight.position.set(-5, 5, -5);
scene.add(fillLight);

const topLight = new THREE.DirectionalLight(lightSettings.topColor, lightSettings.topIntensity);
topLight.position.set(0, 15, 0);
scene.add(topLight);

const pointLight = new THREE.PointLight(0xff9900, 15, 100);
pointLight.position.set(-5, 0, 5);
scene.add(pointLight);

const frontLight = new THREE.PointLight(lightSettings.frontColor, lightSettings.frontIntensity, 100);
frontLight.position.set(0, 0, 8);
scene.add(frontLight);

const rimLight = new THREE.PointLight(lightSettings.rimColor, lightSettings.rimIntensity, 100);
rimLight.position.set(0, 5, -8);
scene.add(rimLight);

// Bottom Light
const bottomLight = new THREE.PointLight(lightSettings.bottomColor, lightSettings.bottomIntensity, 100);
bottomLight.position.set(0, -8, 0);
scene.add(bottomLight);

// =====================================================
// GUI SETUP (Unity-like Editor)
// =====================================================
const gui = new GUI({ title: '🎨 Scene Editor', width: 320 });

// Background
const bgFolder = gui.addFolder('🖼️ Background');
bgFolder.addColor(lightSettings, 'backgroundColor').name('Color').onChange(v => {
    scene.background = new THREE.Color(v);
});

// Ambient Light
const ambientFolder = gui.addFolder('💡 Ambient Light');
ambientFolder.add(lightSettings, 'ambientIntensity', 0, 30, 0.5).name('Intensity').onChange(v => {
    ambientLight.intensity = v;
});
ambientFolder.addColor(lightSettings, 'ambientColor').name('Color').onChange(v => {
    ambientLight.color.set(v);
});

// Key Light
const keyFolder = gui.addFolder('☀️ Key Light (Main)');
keyFolder.add(lightSettings, 'keyIntensity', 0, 30, 0.5).name('Intensity').onChange(v => {
    directionalLight.intensity = v;
});
keyFolder.addColor(lightSettings, 'keyColor').name('Color').onChange(v => {
    directionalLight.color.set(v);
});
keyFolder.add(lightSettings, 'keyX', -20, 20, 1).name('Position X').onChange(v => {
    directionalLight.position.x = v;
});
keyFolder.add(lightSettings, 'keyY', -20, 20, 1).name('Position Y').onChange(v => {
    directionalLight.position.y = v;
});
keyFolder.add(lightSettings, 'keyZ', -20, 20, 1).name('Position Z').onChange(v => {
    directionalLight.position.z = v;
});

// Fill Light
const fillFolder = gui.addFolder('🌤️ Fill Light');
fillFolder.add(lightSettings, 'fillIntensity', 0, 30, 0.5).name('Intensity').onChange(v => {
    fillLight.intensity = v;
});
fillFolder.addColor(lightSettings, 'fillColor').name('Color').onChange(v => {
    fillLight.color.set(v);
});

// Top Light
const topFolder = gui.addFolder('⬆️ Top Light');
topFolder.add(lightSettings, 'topIntensity', 0, 30, 0.5).name('Intensity').onChange(v => {
    topLight.intensity = v;
});
topFolder.addColor(lightSettings, 'topColor').name('Color').onChange(v => {
    topLight.color.set(v);
});

// Front Light
const frontFolder = gui.addFolder('👁️ Front Light');
frontFolder.add(lightSettings, 'frontIntensity', 0, 30, 0.5).name('Intensity').onChange(v => {
    frontLight.intensity = v;
});
frontFolder.addColor(lightSettings, 'frontColor').name('Color').onChange(v => {
    frontLight.color.set(v);
});

// Rim Light
const rimFolder = gui.addFolder('✨ Rim Light (Back)');
rimFolder.add(lightSettings, 'rimIntensity', 0, 30, 0.5).name('Intensity').onChange(v => {
    rimLight.intensity = v;
});
rimFolder.addColor(lightSettings, 'rimColor').name('Color').onChange(v => {
    rimLight.color.set(v);
});

// Bottom Light
const bottomFolder = gui.addFolder('⬇️ Bottom Light');
bottomFolder.add(lightSettings, 'bottomIntensity', 0, 30, 0.5).name('Intensity').onChange(v => {
    bottomLight.intensity = v;
});
bottomFolder.addColor(lightSettings, 'bottomColor').name('Color').onChange(v => {
    bottomLight.color.set(v);
});

// Model Settings
const modelFolder = gui.addFolder('📦 Model');
modelFolder.add(lightSettings, 'modelScale', 0.5, 10, 0.1).name('Default Scale');
modelFolder.add(lightSettings, 'idleSpinSpeed', 0, 3, 0.1).name('Idle Spin Speed');

// Available models list (populated via IPC)
const modelDropdown = { current: lightSettings.modelPath };
let modelController = null;

// Request model list from main process
ipcRenderer.send('get-models');
ipcRenderer.on('models-list', (event, models) => {
    if (models.length > 0) {
        console.log('Available models:', models);
        // Remove old controller if exists
        if (modelController) modelController.destroy();
        // Create dropdown with actual file list
        modelController = modelFolder.add(modelDropdown, 'current', models).name('Select Model').onChange(v => {
            lightSettings.modelPath = v;
            loadModel(v);
        });
    }
});

// Function to load a new model (from '3d models/' folder)
function loadModel(modelPath) {
    if (targetModel) {
        scene.remove(targetModel);
        targetModel = null;
    }

    const fullPath = '3d models/' + modelPath;  // Add folder prefix

    loader.load(fullPath, function (gltf) {
        targetModel = gltf.scene;

        const box = new THREE.Box3().setFromObject(targetModel);
        const size = box.getSize(new THREE.Vector3());
        const center = box.getCenter(new THREE.Vector3());

        targetModel.position.x += (targetModel.position.x - center.x);
        targetModel.position.y += (targetModel.position.y - center.y);
        targetModel.position.z += (targetModel.position.z - center.z);

        const maxDim = Math.max(size.x, size.y, size.z);
        const scale = lightSettings.modelScale / maxDim;
        targetModel.scale.set(scale, scale, scale);

        scene.add(targetModel);
        console.log(`Model loaded: ${fullPath}`);

    }, undefined, function (error) {
        console.error('Model loading error:', error);
        alert('Failed to load model: ' + fullPath);
    });
}

// =====================================================
// VIDEO SELECTION
// =====================================================
const videoFolder = gui.addFolder('🎬 Idle Video');

// Available videos list (populated via IPC)
const videoDropdown = { current: lightSettings.videoPath };
let videoController = null;

// Request video list from main process
ipcRenderer.send('get-videos');
ipcRenderer.on('videos-list', (event, videos) => {
    if (videos.length > 0) {
        console.log('Available videos:', videos);
        // Remove old controller if exists
        if (videoController) videoController.destroy();
        // Create dropdown with actual file list
        videoController = videoFolder.add(videoDropdown, 'current', videos).name('Select Video').onChange(v => {
            lightSettings.videoPath = v;
            console.log('Video selected:', v);

            // Update the live video element
            const videoElement = document.getElementById('idle-video');
            if (videoElement) {
                videoElement.src = `3d models/Videos/${v}`;
                videoElement.play().catch(e => console.error("Error playing video:", e));
            }
        });
    }
});

// Export Settings Button
const exportFolder = gui.addFolder('💾 Save Settings');
exportFolder.add({
    saveSettings: function () {
        // Send settings to main process to save to renderer.js
        ipcRenderer.send('save-settings', {
            ambientIntensity: lightSettings.ambientIntensity,
            keyIntensity: lightSettings.keyIntensity,
            keyX: lightSettings.keyX,
            keyY: lightSettings.keyY,
            keyZ: lightSettings.keyZ,
            fillIntensity: lightSettings.fillIntensity,
            topIntensity: lightSettings.topIntensity,
            frontIntensity: lightSettings.frontIntensity,
            rimIntensity: lightSettings.rimIntensity,
            bottomIntensity: lightSettings.bottomIntensity,
            modelScale: lightSettings.modelScale,
            idleSpinSpeed: lightSettings.idleSpinSpeed,
            modelPath: lightSettings.modelPath
        });

        // Also save video path to index.html
        ipcRenderer.send('save-video-path', lightSettings.videoPath);
    }
}, 'saveSettings').name('💾 Save to File');

// Listen for save confirmation
ipcRenderer.on('settings-saved', (event, result) => {
    if (result.success) {
        alert('✅ Settings saved!\nLighting → renderer.js\nVideo → index.html\n\nRestart the app to apply changes.');
    } else {
        alert('❌ Failed to save: ' + result.error);
    }
});

// Close some folders by default
fillFolder.close();
topFolder.close();
rimFolder.close();
exportFolder.close();

// --- CONTROLS ---
const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
controls.dampingFactor = 0.05;

// --- MODEL LOADING (from '3d models/' folder) ---
let targetModel = null;
const loader = new GLTFLoader();

// Load initial model with folder prefix
loader.load('3d models/' + lightSettings.modelPath, function (gltf) {
    targetModel = gltf.scene;

    const box = new THREE.Box3().setFromObject(targetModel);
    const size = box.getSize(new THREE.Vector3());
    const center = box.getCenter(new THREE.Vector3());

    targetModel.position.x += (targetModel.position.x - center.x);
    targetModel.position.y += (targetModel.position.y - center.y);
    targetModel.position.z += (targetModel.position.z - center.z);

    const maxDim = Math.max(size.x, size.y, size.z);
    const scale = lightSettings.modelScale / maxDim;
    targetModel.scale.set(scale, scale, scale);

    scene.add(targetModel);
    console.log("Model loaded - USE GUI TO ADJUST LIGHTING");

}, undefined, function (error) {
    console.error('Model loading error:', error);
});

// --- PHYSICS STATE ---
let angularVelocity = 0.5;
const friction = 0.98;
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

const IDLE_TIMEOUT_MS = 5000;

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

        const now = Date.now();
        const dt = (now - lastFrameTime) / 1000;
        lastFrameTime = now;

        let velocityX = 0;
        if (dt > 0 && dt < 0.5) {
            velocityX = (wristX - lastHandX) / dt;
        }
        lastHandX = wristX;

        if (newPinch || openHand) {
            lastActivityTime = now;
        }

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
            pointLight.intensity = 15;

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
            targetScale = lightSettings.modelScale + (sizeDelta * 15.0);
            targetScale = THREE.MathUtils.clamp(targetScale, 0.5, 8.0);

            pointLight.color.setHex(0x00ffff);
            pointLight.intensity = 15;

        } else {
            isZooming = false;
        }

        // SWIPE
        if (openHand && !newPinch && !isZooming) {
            if (Math.abs(velocityX) > 0.3) {
                angularVelocity += -velocityX * 0.03;
            }
        }

        // IDLE
        if (!newPinch && !openHand) {
            targetScale = THREE.MathUtils.lerp(targetScale, lightSettings.modelScale, 0.02);

            if (Math.abs(angularVelocity) > 2.0) {
                pointLight.color.setHex(0xffff00);
                pointLight.intensity = 15;
            } else {
                pointLight.color.setHex(0xff9900);
                pointLight.intensity = 15;
            }
        }
    } catch (e) {
        // Silent
    }
});

// --- ANIMATION LOOP ---
const clock = new THREE.Clock();

function animate() {
    requestAnimationFrame(animate);
    const dt = clock.getDelta();
    const now = Date.now();

    if (targetModel) {
        if (now - lastActivityTime > IDLE_TIMEOUT_MS) {
            targetRotationX = THREE.MathUtils.lerp(targetRotationX, 0, 0.02);
            targetScale = THREE.MathUtils.lerp(targetScale, lightSettings.modelScale, 0.02);
        }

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
            angularVelocity = THREE.MathUtils.lerp(angularVelocity, lightSettings.idleSpinSpeed, returnSpeed);

            targetModel.rotation.x = THREE.MathUtils.lerp(targetModel.rotation.x, 0, dt * 0.5);
        }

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
