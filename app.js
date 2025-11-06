import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';

export default function SolarSystem() {
  const containerRef = useRef(null);
  const [speed, setSpeed] = useState(1);
  const [showOrbits, setShowOrbits] = useState(true);
  const [selectedPlanet, setSelectedPlanet] = useState(null);
  const sceneRef = useRef(null);
  const rendererRef = useRef(null);
  const cameraRef = useRef(null);
  const planetsRef = useRef([]);

  useEffect(() => {
    if (!containerRef.current) return;

    // Scene setup
    const scene = new THREE.Scene();
    sceneRef.current = scene;
    
    const camera = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.1, 1000);
    camera.position.set(0, 50, 100);
    camera.lookAt(0, 0, 0);
    cameraRef.current = camera;

    const renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setSize(window.innerWidth, window.innerHeight);
    containerRef.current.appendChild(renderer.domElement);
    rendererRef.current = renderer;

    // Lighting
    const sunLight = new THREE.PointLight(0xffffff, 2, 0);
    sunLight.position.set(0, 0, 0);
    scene.add(sunLight);

    const ambientLight = new THREE.AmbientLight(0x333333);
    scene.add(ambientLight);

    // Sun
    const sunGeometry = new THREE.SphereGeometry(5, 32, 32);
    const sunMaterial = new THREE.MeshBasicMaterial({ color: 0xffff00 });
    const sun = new THREE.Mesh(sunGeometry, sunMaterial);
    scene.add(sun);

    // Planet data: [name, size, distance, color, speed, tilt]
    const planetData = [
      ['Mercury', 0.8, 12, 0x8c7853, 4.15, 0.03],
      ['Venus', 1.5, 18, 0xffc649, 1.62, 177.4],
      ['Earth', 1.6, 25, 0x4169e1, 1, 23.5],
      ['Mars', 1.2, 32, 0xcd5c5c, 0.53, 25.2],
      ['Jupiter', 3.5, 45, 0xdaa520, 0.08, 3.1],
      ['Saturn', 3, 58, 0xf4a460, 0.03, 26.7],
      ['Uranus', 2.2, 70, 0x4fd0e7, 0.01, 97.8],
      ['Neptune', 2.1, 80, 0x4169e1, 0.006, 28.3]
    ];

    const planets = [];

    planetData.forEach(([name, size, distance, color, orbitSpeed, tilt]) => {
      // Orbit line
      const orbitGeometry = new THREE.BufferGeometry();
      const orbitPoints = [];
      for (let i = 0; i <= 64; i++) {
        const angle = (i / 64) * Math.PI * 2;
        orbitPoints.push(
          Math.cos(angle) * distance,
          0,
          Math.sin(angle) * distance
        );
      }
      orbitGeometry.setAttribute('position', new THREE.Float32BufferAttribute(orbitPoints, 3));
      const orbitMaterial = new THREE.LineBasicMaterial({ color: 0x444444, transparent: true, opacity: 0.3 });
      const orbitLine = new THREE.Line(orbitGeometry, orbitMaterial);
      scene.add(orbitLine);

      // Planet
      const geometry = new THREE.SphereGeometry(size, 32, 32);
      const material = new THREE.MeshStandardMaterial({ color });
      const planet = new THREE.Mesh(geometry, material);
      
      // Add rings to Saturn
      if (name === 'Saturn') {
        const ringGeometry = new THREE.RingGeometry(size * 1.5, size * 2.2, 32);
        const ringMaterial = new THREE.MeshBasicMaterial({ 
          color: 0xc9b181, 
          side: THREE.DoubleSide,
          transparent: true,
          opacity: 0.7
        });
        const ring = new THREE.Mesh(ringGeometry, ringMaterial);
        ring.rotation.x = Math.PI / 2;
        planet.add(ring);
      }

      planet.rotation.z = (tilt * Math.PI) / 180;
      scene.add(planet);

      planets.push({
        name,
        mesh: planet,
        distance,
        angle: Math.random() * Math.PI * 2,
        orbitSpeed,
        orbitLine,
        size
      });
    });

    planetsRef.current = planets;

    // Stars background
    const starsGeometry = new THREE.BufferGeometry();
    const starVertices = [];
    for (let i = 0; i < 1000; i++) {
      const x = (Math.random() - 0.5) * 500;
      const y = (Math.random() - 0.5) * 500;
      const z = (Math.random() - 0.5) * 500;
      starVertices.push(x, y, z);
    }
    starsGeometry.setAttribute('position', new THREE.Float32BufferAttribute(starVertices, 3));
    const starsMaterial = new THREE.PointsMaterial({ color: 0xffffff, size: 0.5 });
    const stars = new THREE.Points(starsGeometry, starsMaterial);
    scene.add(stars);

    // Mouse controls
    let isDragging = false;
    let previousMousePosition = { x: 0, y: 0 };
    let cameraRotation = { x: 0, y: 0 };
    let cameraDistance = 100;

    const onMouseDown = (e) => {
      isDragging = true;
      previousMousePosition = { x: e.clientX, y: e.clientY };
    };

    const onMouseMove = (e) => {
      if (!isDragging) return;
      
      const deltaX = e.clientX - previousMousePosition.x;
      const deltaY = e.clientY - previousMousePosition.y;
      
      cameraRotation.y += deltaX * 0.005;
      cameraRotation.x += deltaY * 0.005;
      cameraRotation.x = Math.max(-Math.PI / 2, Math.min(Math.PI / 2, cameraRotation.x));
      
      previousMousePosition = { x: e.clientX, y: e.clientY };
    };

    const onMouseUp = () => {
      isDragging = false;
    };

    const onWheel = (e) => {
      e.preventDefault();
      cameraDistance += e.deltaY * 0.05;
      cameraDistance = Math.max(20, Math.min(200, cameraDistance));
    };

    renderer.domElement.addEventListener('mousedown', onMouseDown);
    renderer.domElement.addEventListener('mousemove', onMouseMove);
    renderer.domElement.addEventListener('mouseup', onMouseUp);
    renderer.domElement.addEventListener('wheel', onWheel);

    // Animation loop
    const animate = () => {
      requestAnimationFrame(animate);

      // Update planet positions
      planets.forEach((planet) => {
        planet.angle += planet.orbitSpeed * 0.001 * speed;
        planet.mesh.position.x = Math.cos(planet.angle) * planet.distance;
        planet.mesh.position.z = Math.sin(planet.angle) * planet.distance;
        planet.mesh.rotation.y += 0.01;
      });

      // Update camera position
      camera.position.x = Math.sin(cameraRotation.y) * Math.cos(cameraRotation.x) * cameraDistance;
      camera.position.y = Math.sin(cameraRotation.x) * cameraDistance;
      camera.position.z = Math.cos(cameraRotation.y) * Math.cos(cameraRotation.x) * cameraDistance;
      camera.lookAt(0, 0, 0);

      renderer.render(scene, camera);
    };

    animate();

    // Handle window resize
    const handleResize = () => {
      camera.aspect = window.innerWidth / window.innerHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(window.innerWidth, window.innerHeight);
    };

    window.addEventListener('resize', handleResize);

    // Cleanup
    return () => {
      window.removeEventListener('resize', handleResize);
      renderer.domElement.removeEventListener('mousedown', onMouseDown);
      renderer.domElement.removeEventListener('mousemove', onMouseMove);
      renderer.domElement.removeEventListener('mouseup', onMouseUp);
      renderer.domElement.removeEventListener('wheel', onWheel);
      containerRef.current?.removeChild(renderer.domElement);
      renderer.dispose();
    };
  }, []);

  // Update orbit visibility
  useEffect(() => {
    if (planetsRef.current.length > 0) {
      planetsRef.current.forEach(planet => {
        planet.orbitLine.visible = showOrbits;
      });
    }
  }, [showOrbits]);

  const focusOnPlanet = (planetName) => {
    const planet = planetsRef.current.find(p => p.name === planetName);
    if (planet && cameraRef.current) {
      setSelectedPlanet(planetName);
      // Animate camera to planet (simplified version)
      const targetDistance = planet.size * 5;
      cameraRef.current.position.set(
        planet.mesh.position.x + targetDistance,
        targetDistance / 2,
        planet.mesh.position.z + targetDistance
      );
      cameraRef.current.lookAt(planet.mesh.position);
    }
  };

  return (
    <div className="relative w-full h-screen bg-black overflow-hidden">
      <div ref={containerRef} className="w-full h-full" />
      
      {/* Controls Panel */}
      <div className="absolute top-4 left-4 bg-gray-900 bg-opacity-90 text-white p-4 rounded-lg shadow-lg max-w-xs">
        <h2 className="text-xl font-bold mb-3">Solar System Explorer</h2>
        
        <div className="mb-4">
          <label className="block text-sm mb-2">Orbit Speed: {speed.toFixed(1)}x</label>
          <input
            type="range"
            min="0"
            max="5"
            step="0.1"
            value={speed}
            onChange={(e) => setSpeed(parseFloat(e.target.value))}
            className="w-full"
          />
        </div>

        <div className="mb-4">
          <label className="flex items-center cursor-pointer">
            <input
              type="checkbox"
              checked={showOrbits}
              onChange={(e) => setShowOrbits(e.target.checked)}
              className="mr-2"
            />
            <span className="text-sm">Show Orbits</span>
          </label>
        </div>

        <div className="mb-2">
          <h3 className="text-sm font-semibold mb-2">Focus on Planet:</h3>
          <div className="grid grid-cols-2 gap-2">
            {['Mercury', 'Venus', 'Earth', 'Mars', 'Jupiter', 'Saturn', 'Uranus', 'Neptune'].map(planet => (
              <button
                key={planet}
                onClick={() => focusOnPlanet(planet)}
                className={`text-xs py-1 px-2 rounded transition ${
                  selectedPlanet === planet
                    ? 'bg-blue-600'
                    : 'bg-gray-700 hover:bg-gray-600'
                }`}
              >
                {planet}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Instructions */}
      <div className="absolute bottom-4 right-4 bg-gray-900 bg-opacity-90 text-white p-3 rounded-lg text-sm">
        <p><strong>Controls:</strong></p>
        <p>🖱️ Click + Drag to rotate</p>
        <p>🔍 Scroll to zoom</p>
      </div>
    </div>
  );
}
// Paste the entire React component code here
// Then at the bottom add:
const root = ReactDOM.createRoot(document.getElementById('root'));
root.render(<SolarSystem />);