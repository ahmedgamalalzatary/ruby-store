"use client";

import { useEffect, useRef, useState } from "react";

/** A phone in a silicone case, in 3D. Drag to turn it; the case color eases to `color`.
 * three.js loads after the page, so the headline never waits for it. */
export function PhoneScene({ color, label }: { color: string; label: string }) {
  const host = useRef<HTMLDivElement>(null);
  const colorRef = useRef(color);
  const [failed, setFailed] = useState(false);

  colorRef.current = color;

  useEffect(() => {
    const el = host.current;
    if (!el) return;
    let disposed = false;
    let cleanup = () => {};

    (async () => {
      const THREE = await import("three");
      const { RoundedBoxGeometry } = await import("three/addons/geometries/RoundedBoxGeometry.js");
      const { RoomEnvironment } = await import("three/addons/environments/RoomEnvironment.js");
      if (disposed) return;

      let renderer: import("three").WebGLRenderer;
      try {
        renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: "low-power" });
      } catch {
        setFailed(true);
        return;
      }
      renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
      renderer.outputColorSpace = THREE.SRGBColorSpace;
      // Neutral keeps the candy colors true instead of washing them out.
      renderer.toneMapping = THREE.NeutralToneMapping;
      renderer.toneMappingExposure = 1.05;
      renderer.domElement.setAttribute("role", "img");
      renderer.domElement.setAttribute("aria-label", label);
      el.appendChild(renderer.domElement);

      const scene = new THREE.Scene();
      const pmrem = new THREE.PMREMGenerator(renderer);
      const envTexture = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
      scene.environment = envTexture;
      scene.environmentIntensity = 0.55;

      const camera = new THREE.PerspectiveCamera(28, 1, 0.1, 50);
      camera.position.set(0, 0, 8.4);

      const key = new THREE.DirectionalLight(0xffffff, 1.4);
      key.position.set(-3, 4, 5);
      scene.add(key);
      const rim = new THREE.DirectionalLight(0xdbe4ee, 1.4);
      rim.position.set(4, -1, -3);
      scene.add(rim);

      // ---- The phone and its case ----
      const phone = new THREE.Group();
      scene.add(phone);

      const caseMat = new THREE.MeshPhysicalMaterial({
        color: new THREE.Color(colorRef.current),
        roughness: 0.62,
        sheen: 0.2,
        sheenRoughness: 0.8,
        sheenColor: new THREE.Color("#ffffff"),
        clearcoat: 0.1,
        clearcoatRoughness: 0.5,
      });
      const lipMat = caseMat.clone();
      const W = 1.56;
      const H = 3.14;
      const D = 0.26;
      const body = new THREE.Mesh(new RoundedBoxGeometry(W, H, D, 10, 0.26), caseMat);
      phone.add(body);

      // The screen, seen when the phone turns around.
      const screen = new THREE.Mesh(
        new RoundedBoxGeometry(W - 0.14, H - 0.14, 0.02, 6, 0.2),
        new THREE.MeshPhysicalMaterial({ color: "#0d0b10", roughness: 0.08, metalness: 0.1, clearcoat: 1 }),
      );
      screen.position.z = -D / 2 - 0.005;
      phone.add(screen);
      const island = new THREE.Mesh(
        new RoundedBoxGeometry(0.42, 0.12, 0.02, 4, 0.06),
        new THREE.MeshBasicMaterial({ color: "#000000" }),
      );
      island.position.set(0, H / 2 - 0.22, -D / 2 - 0.02);
      phone.add(island);

      // Camera cut-out: a raised lip of the case around the phone's darker camera plate.
      const camX = W / 2 - 0.5;
      const camY = H / 2 - 0.5;
      const lip = new THREE.Mesh(new RoundedBoxGeometry(0.78, 0.78, 0.08, 6, 0.2), lipMat);
      lip.position.set(-camX, camY, D / 2);
      phone.add(lip);
      const plate = new THREE.Mesh(
        new RoundedBoxGeometry(0.66, 0.66, 0.1, 6, 0.16),
        new THREE.MeshPhysicalMaterial({ color: "#2b2530", roughness: 0.3, metalness: 0.3, clearcoat: 0.6 }),
      );
      plate.position.set(-camX, camY, D / 2 + 0.005);
      phone.add(plate);

      const ringMat = new THREE.MeshStandardMaterial({ color: "#c9ccd4", metalness: 1, roughness: 0.25 });
      const glassMat = new THREE.MeshPhysicalMaterial({
        color: "#0b0a12",
        roughness: 0.04,
        metalness: 0.2,
        clearcoat: 1,
        clearcoatRoughness: 0.02,
      });
      const lensGeo = new THREE.CylinderGeometry(0.115, 0.115, 0.07, 40);
      const glassGeo = new THREE.CylinderGeometry(0.088, 0.088, 0.075, 40);
      for (const [dx, dy] of [
        [-0.15, 0.15],
        [-0.15, -0.15],
        [0.15, 0],
      ]) {
        const ring = new THREE.Mesh(lensGeo, ringMat);
        ring.rotation.x = Math.PI / 2;
        ring.position.set(-camX + dx, camY + dy, D / 2 + 0.08);
        const glass = new THREE.Mesh(glassGeo, glassMat);
        glass.rotation.x = Math.PI / 2;
        glass.position.set(-camX + dx, camY + dy, D / 2 + 0.085);
        phone.add(ring, glass);
      }
      const flash = new THREE.Mesh(
        new THREE.CylinderGeometry(0.04, 0.04, 0.06, 20),
        new THREE.MeshBasicMaterial({ color: "#fff3cf" }),
      );
      flash.rotation.x = Math.PI / 2;
      flash.position.set(-camX + 0.17, camY + 0.2, D / 2 + 0.07);
      phone.add(flash);

      // A small cut ruby set into the back of the case: the shop's mark.
      const gem = new THREE.Mesh(
        new THREE.LatheGeometry(
          [new THREE.Vector2(0, 0), new THREE.Vector2(0.17, 0.05), new THREE.Vector2(0.12, 0.1), new THREE.Vector2(0, 0.1)],
          8,
        ),
        new THREE.MeshPhysicalMaterial({
          color: "#c8102e",
          roughness: 0.05,
          metalness: 0.1,
          clearcoat: 1,
          flatShading: true,
          emissive: "#5a0018",
          emissiveIntensity: 0.4,
        }),
      );
      gem.rotation.x = Math.PI / 2;
      gem.position.set(0, -0.25, D / 2 - 0.035);
      phone.add(gem);

      // Side buttons.
      const btnGeo = new RoundedBoxGeometry(0.05, 0.36, 0.09, 3, 0.02);
      for (const [x, y, h] of [
        [W / 2 + 0.01, 0.55, 1],
        [-W / 2 - 0.01, 0.75, 0.6],
        [-W / 2 - 0.01, 0.25, 1],
      ]) {
        const b = new THREE.Mesh(btnGeo, lipMat);
        b.position.set(x, y, 0);
        b.scale.y = h;
        phone.add(b);
      }

      phone.rotation.z = 0.14;

      // ---- Interaction ----
      const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      let yaw = -0.5;
      let pitch = -0.1;
      let velocity = 0;
      let dragging = false;
      let lastX = 0;
      let lastY = 0;
      let idleSince = performance.now();

      const canvas = renderer.domElement;
      const onDown = (e: PointerEvent) => {
        dragging = true;
        lastX = e.clientX;
        lastY = e.clientY;
        canvas.setPointerCapture(e.pointerId);
      };
      const onMove = (e: PointerEvent) => {
        if (!dragging) return;
        const dx = e.clientX - lastX;
        // In RTL layouts people still expect "drag right turns right".
        velocity = dx * 0.012;
        yaw += velocity;
        pitch = Math.max(-0.6, Math.min(0.6, pitch + (e.clientY - lastY) * 0.006));
        lastX = e.clientX;
        lastY = e.clientY;
      };
      const onUp = () => {
        dragging = false;
        idleSince = performance.now();
      };
      canvas.addEventListener("pointerdown", onDown);
      canvas.addEventListener("pointermove", onMove);
      canvas.addEventListener("pointerup", onUp);
      canvas.addEventListener("pointercancel", onUp);

      const resize = () => {
        const { width, height } = el.getBoundingClientRect();
        if (!width || !height) return;
        renderer.setSize(width, height, false);
        camera.aspect = width / height;
        camera.updateProjectionMatrix();
      };
      const ro = new ResizeObserver(resize);
      ro.observe(el);
      resize();

      let visible = true;
      const io = new IntersectionObserver(([entry]) => (visible = entry.isIntersecting));
      io.observe(el);

      const target = new THREE.Color();
      const darker = new THREE.Color();
      let frame = 0;
      const start = performance.now();
      const tick = (now: number) => {
        frame = requestAnimationFrame(tick);
        if (!visible) return;
        const t = (now - start) / 1000;

        target.set(colorRef.current);
        caseMat.color.lerp(target, 0.08);
        darker.copy(caseMat.color).multiplyScalar(0.86);
        lipMat.color.copy(darker);

        if (!dragging) {
          yaw += velocity;
          velocity *= 0.94;
          // After a while untouched, drift back to showing the back of the case.
          if (now - idleSince > 2500 && Math.abs(velocity) < 0.002) {
            const home = Math.round((yaw + 0.5) / (Math.PI * 2)) * Math.PI * 2 - 0.5;
            yaw += (home - yaw) * 0.02;
            pitch += (-0.1 - pitch) * 0.03;
          }
        }
        const sway = reduced ? 0 : Math.sin(t * 0.6) * 0.22;
        phone.rotation.y = yaw + sway;
        phone.rotation.x = pitch + (reduced ? 0 : Math.sin(t * 0.4) * 0.04);
        phone.position.y = reduced ? 0 : Math.sin(t * 0.9) * 0.06;
        renderer.render(scene, camera);
      };
      frame = requestAnimationFrame(tick);

      cleanup = () => {
        cancelAnimationFrame(frame);
        ro.disconnect();
        io.disconnect();
        canvas.removeEventListener("pointerdown", onDown);
        canvas.removeEventListener("pointermove", onMove);
        canvas.removeEventListener("pointerup", onUp);
        canvas.removeEventListener("pointercancel", onUp);
        scene.traverse((o) => {
          if (o instanceof THREE.Mesh) {
            o.geometry.dispose();
            (Array.isArray(o.material) ? o.material : [o.material]).forEach((m) => m.dispose());
          }
        });
        envTexture.dispose();
        pmrem.dispose();
        renderer.dispose();
        canvas.remove();
      };
    })().catch(() => setFailed(true));

    return () => {
      disposed = true;
      cleanup();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- the scene is built once; color is read from a ref
  }, []);

  useEffect(() => {
    host.current?.querySelector("canvas")?.setAttribute("aria-label", label);
  }, [label]);

  return (
    <div ref={host} style={{ position: "absolute", inset: "0 0 15%" }}>
      {failed && <p className="sr-only">{label}</p>}
    </div>
  );
}
