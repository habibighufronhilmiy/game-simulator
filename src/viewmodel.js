import * as THREE from 'three';

// Tangan orang pertama yang bisa memegang barang (pancing, cangkir, HP).
// Menempel di kamera, jadi selalu ikut arah pandang.

export class ViewModel {
  constructor(camera) {
    this.group = new THREE.Group();
    camera.add(this.group);
    this.t = 0;
    this.held = null;

    const skin = new THREE.MeshStandardMaterial({ color: 0xc98f5e, roughness: 0.8 });
    const sleeve = new THREE.MeshStandardMaterial({ color: 0x3f6fa8, roughness: 0.9 });

    this.hand = new THREE.Group();
    this.hand.position.set(0.33, -0.3, -0.55);
    this.hand.rotation.set(-0.15, 0.12, 0);
    this.group.add(this.hand);

    // lampu kecil supaya tangan tetap terlihat saat malam
    const handLight = new THREE.PointLight(0xffe6c0, 0.35, 2.0, 2);
    handLight.position.set(0.2, -0.1, -0.35);
    this.group.add(handLight);

    // lengan bawah (dari bawah layar ke tangan)
    const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.085, 0.55, 8), skin);
    arm.position.set(0, -0.26, 0.12);
    arm.rotation.x = -0.38;
    this.hand.add(arm);

    // lengan baju
    const cuff = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.09, 0.16, 8), sleeve);
    cuff.position.set(0, -0.5, 0.2);
    cuff.rotation.x = -0.38;
    this.hand.add(cuff);

    // telapak
    const palm = new THREE.Mesh(new THREE.SphereGeometry(0.062, 10, 8), skin);
    palm.scale.set(1, 0.8, 1.1);
    this.hand.add(palm);

    // barang-barang
    this.items = {
      none: new THREE.Group(),
      rod: this.buildRod(),
      cup: this.buildCup(),
      phone: this.buildPhone(),
      money: this.buildMoney(),
    };
    for (const g of Object.values(this.items)) {
      g.visible = false;
      this.hand.add(g);
    }
    this.setHeld('none');
  }

  buildRod() {
    const g = new THREE.Group();
    const wood = new THREE.MeshStandardMaterial({ color: 0x6b4a2f, roughness: 0.9 });
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.02, 1.3, 6), wood);
    pole.rotation.x = -Math.PI / 2 + 0.32;
    pole.position.set(0, 0.2, -0.62);
    g.add(pole);
    const reel = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.05, 8), new THREE.MeshStandardMaterial({ color: 0x8a8f96, metalness: 0.6, roughness: 0.4 }));
    reel.rotation.z = Math.PI / 2;
    reel.position.set(0, 0.02, -0.02);
    g.add(reel);
    const line = new THREE.Mesh(
      new THREE.CylinderGeometry(0.002, 0.002, 0.9, 3),
      new THREE.MeshBasicMaterial({ color: 0xf0f0f0, transparent: true, opacity: 0.7 })
    );
    line.rotation.x = -Math.PI / 2 + 0.5;
    line.position.set(0, -0.15, -0.95);
    g.add(line);
    return g;
  }

  buildCup() {
    const g = new THREE.Group();
    const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.036, 0.1, 10), new THREE.MeshStandardMaterial({ color: 0xf0e6d2, roughness: 0.7 }));
    cup.position.set(0, 0.07, -0.03);
    g.add(cup);
    const coffee = new THREE.Mesh(new THREE.CircleGeometry(0.038, 10), new THREE.MeshStandardMaterial({ color: 0x3a2414, roughness: 1 }));
    coffee.rotation.x = -Math.PI / 2;
    coffee.position.set(0, 0.121, -0.03);
    g.add(coffee);
    const steam = new THREE.Mesh(
      new THREE.CylinderGeometry(0.012, 0.02, 0.08, 5),
      new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.25 })
    );
    steam.position.set(0, 0.17, -0.03);
    g.add(steam);
    return g;
  }

  buildPhone() {
    const g = new THREE.Group();
    const body = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.2, 0.015), new THREE.MeshStandardMaterial({ color: 0x1c1a18, roughness: 0.5 }));
    body.position.set(0, 0.1, -0.04);
    body.rotation.x = -0.35;
    g.add(body);
    const screen = new THREE.Mesh(
      new THREE.PlaneGeometry(0.095, 0.175),
      new THREE.MeshStandardMaterial({ color: 0x8fd0e8, emissive: 0x6ab0d8, emissiveIntensity: 0.8, roughness: 0.3 })
    );
    screen.position.set(0, 0.1, -0.032);
    screen.rotation.x = -0.35;
    g.add(screen);
    return g;
  }

  buildMoney() {
    const g = new THREE.Group();
    const green = new THREE.MeshStandardMaterial({ color: 0x7a9e5a, roughness: 0.85 });
    for (let i = 0; i < 5; i++) {
      const note = new THREE.Mesh(new THREE.BoxGeometry(0.17, 0.006, 0.095), green);
      note.position.set(0, 0.06 + i * 0.007, -0.03);
      note.rotation.y = 0.16 * i;
      g.add(note);
    }
    const band = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.045, 0.1), new THREE.MeshStandardMaterial({ color: 0xd8cba8, roughness: 0.9 }));
    band.position.set(0, 0.075, -0.03);
    g.add(band);
    return g;
  }

  setHeld(name) {
    if (this.held === name) return;
    this.held = name;
    for (const [key, g] of Object.entries(this.items)) g.visible = key === name;
  }

  update(dt, moving) {
    this.t += dt;
    const bob = moving ? Math.sin(this.t * 11) * 0.012 : Math.sin(this.t * 2) * 0.004;
    this.hand.position.y = -0.3 + bob;
    this.hand.rotation.z = Math.sin(this.t * (moving ? 11 : 2)) * (moving ? 0.025 : 0.008);
  }
}
