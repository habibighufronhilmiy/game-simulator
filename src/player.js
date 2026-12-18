import * as THREE from 'three';

// Karakter Bapak Ujang dengan animasi jalan sederhana (ayun tangan & kaki).

export class Player {
  constructor(scene, opts = {}) {
    const { shirt = 0x3f6fa8, shirt2 = 0x355e8f, pants = 0x37404d, kid = false } = opts;
    this.group = new THREE.Group();
    this.rig = new THREE.Group(); // untuk bob badan
    this.group.add(this.rig);
    this.walk = 0;
    this.angle = Math.PI; // menghadap -z di awal

    const shirtMat = new THREE.MeshStandardMaterial({ color: shirt, roughness: 0.9 });
    const shirt2Mat = new THREE.MeshStandardMaterial({ color: shirt2, roughness: 0.9 });
    const skin = new THREE.MeshStandardMaterial({ color: 0xc98f5e, roughness: 0.8 });
    const dark = new THREE.MeshStandardMaterial({ color: 0x2a2420, roughness: 0.9 });
    const pantsMat = new THREE.MeshStandardMaterial({ color: pants, roughness: 0.9 });
    const wood = new THREE.MeshStandardMaterial({ color: 0x8a5a3b, roughness: 0.9 });

    // badan
    const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.3, 0.5, 4, 10), shirtMat);
    torso.position.y = 1.05;
    torso.castShadow = true;
    this.rig.add(torso);

    // sarung/pinggang
    const waist = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.36, 0.4, 10), shirt2Mat);
    waist.position.y = 0.62;
    waist.castShadow = true;
    this.rig.add(waist);

    // kepala
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.27, 14, 12), skin);
    head.position.y = 1.62;
    head.castShadow = true;
    this.rig.add(head);

    // peci
    const peci = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.23, 0.14, 14), dark);
    peci.position.y = 1.85;
    this.rig.add(peci);

    // mata
    for (const ex of [-0.09, 0.09]) {
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.03, 6, 5), dark);
      eye.position.set(ex, 1.65, 0.24);
      this.rig.add(eye);
    }
    // kumis
    const stache = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.035, 0.04), dark);
    stache.position.set(0, 1.55, 0.25);
    this.rig.add(stache);

    // tangan (pivot di bahu)
    const makeArm = (side) => {
      const g = new THREE.Group();
      g.position.set(side * 0.36, 1.32, 0);
      const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.065, 0.52, 8), shirtMat);
      arm.position.y = -0.26;
      arm.castShadow = true;
      g.add(arm);
      const hand = new THREE.Mesh(new THREE.SphereGeometry(0.075, 8, 6), skin);
      hand.position.y = -0.55;
      g.add(hand);
      this.rig.add(g);
      return g;
    };
    this.armL = makeArm(-1);
    this.armR = makeArm(1);

    // kaki (pivot di pinggul)
    const makeLeg = (side) => {
      const g = new THREE.Group();
      g.position.set(side * 0.16, 0.55, 0);
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.085, 0.5, 8), pantsMat);
      leg.position.y = -0.25;
      leg.castShadow = true;
      g.add(leg);
      const foot = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.07, 0.3), wood);
      foot.position.set(0, -0.52, 0.06);
      g.add(foot);
      this.rig.add(g);
      return g;
    };
    this.legL = makeLeg(-1);
    this.legR = makeLeg(1);

    this.group.position.set(0, 0, 16);
    this.group.rotation.y = this.angle;
    if (kid) this.group.scale.setScalar(0.72);
    scene.add(this.group);

    this.radius = 0.55;
  }

  get position() {
    return this.group.position;
  }

  collides(x, z, colliders) {
    if (Math.abs(x) > 55 || Math.abs(z) > 55) return true;
    for (const c of colliders) {
      if (Math.hypot(c.x - x, c.z - z) < c.r + this.radius) return true;
    }
    return false;
  }

  update(dt, move, colliders, speedMult) {
    const p = this.group.position;
    const len = Math.hypot(move.x, move.z);
    const moving = len > 0.01;
    if (moving) {
      const speed = 7 * speedMult;
      const dx = (move.x / len) * speed * dt;
      const dz = (move.z / len) * speed * dt;
      // sliding: coba penuh, lalu per sumbu
      if (!this.collides(p.x + dx, p.z + dz, colliders)) {
        p.x += dx;
        p.z += dz;
      } else if (!this.collides(p.x + dx, p.z, colliders)) {
        p.x += dx;
      } else if (!this.collides(p.x, p.z + dz, colliders)) {
        p.z += dz;
      }
      const target = Math.atan2(move.x, move.z);
      let diff = target - this.angle;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      this.angle += diff * Math.min(1, dt * 12);
      this.group.rotation.y = this.angle;
    }

    // animasi
    this.walk += dt * (moving ? 11 * speedMult : 2.2);
    const swing = moving ? Math.sin(this.walk) * 0.65 : Math.sin(this.walk) * 0.04;
    this.armL.rotation.x = swing;
    this.armR.rotation.x = -swing;
    this.legL.rotation.x = -swing * 0.9;
    this.legR.rotation.x = swing * 0.9;
    this.rig.position.y = moving ? Math.abs(Math.sin(this.walk)) * 0.06 : Math.sin(this.walk) * 0.012;
    this.rig.rotation.z = moving ? Math.sin(this.walk) * 0.02 : 0;
  }
}
