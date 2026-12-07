class TerminalScene3D {
  constructor(containerId) {
    this.container = document.getElementById(containerId);
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0xffffff);

    const width = this.container.clientWidth || 800;
    const height = this.container.clientHeight || 480;

    this.camera = new THREE.PerspectiveCamera(42, width / height, 0.1, 1000);
    this.camera.position.set(0, 86, 94);

    this.renderer = new THREE.WebGLRenderer({
      antialias: true,
      preserveDrawingBuffer: true
    });
    this.renderer.setSize(width, height);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.container.appendChild(this.renderer.domElement);

    this.controls = new THREE.OrbitControls(this.camera, this.renderer.domElement);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.06;
    this.controls.maxPolarAngle = Math.PI * 0.48;
    this.controls.target.set(0, 2, 18);

    this.tankLevelBars = [];
    this.flowPulses = [];
    this.tankBranchPulses = [];
    this.queueShips = [];
    this.mlaArms = [];
    this.mooringLines = [];
    this.animatedShips = []; // Menyimpan referens radar, baling-baling, asap, wake, lampu navigasi

    this._initLights();
    this._buildSeaAndLandDXF();
    this._buildRoadNetworkDXF();
    this._buildStorageTanks6DXF();
    this._buildBuildingsDXF();
    this._buildTrestleAndJettyDXF();
    this._buildTankersDXF();

    window.addEventListener("resize", () => this.onResize());
  }

  _initLights() {
    const hemi = new THREE.HemisphereLight(0xffffff, 0x9ca3af, 0.94);
    hemi.position.set(0, 95, 0);
    this.scene.add(hemi);

    const sun = new THREE.DirectionalLight(0xffffff, 0.95);
    sun.position.set(45, 100, 55);
    sun.castShadow = true;
    sun.shadow.mapSize.width = 2048;
    sun.shadow.mapSize.height = 2048;
    const d = 110;
    sun.shadow.camera.left = -d;
    sun.shadow.camera.right = d;
    sun.shadow.camera.top = d;
    sun.shadow.camera.bottom = -d;
    this.scene.add(sun);
  }

  _createWaterCheckerTexture() {
    const canvas = document.createElement("canvas");
    canvas.width = 256;
    canvas.height = 256;
    const ctx = canvas.getContext("2d");

    ctx.fillStyle = "#1b62b7";
    ctx.fillRect(0, 0, 256, 256);

    ctx.fillStyle = "#0e478d";
    ctx.fillRect(0, 0, 128, 128);
    ctx.fillRect(128, 128, 128, 128);

    // Subtle wave highlight lines
    ctx.strokeStyle = "rgba(255, 255, 255, 0.14)";
    ctx.lineWidth = 2;
    for (let y = 16; y < 256; y += 32) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.quadraticCurveTo(64, y - 5, 128, y);
      ctx.quadraticCurveTo(192, y + 5, 256, y);
      ctx.stroke();
    }

    const tex = new THREE.CanvasTexture(canvas);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(7, 7);
    this.seaTexture = tex;
    return tex;
  }

  _buildSeaAndLandDXF() {
    const seaTex = this._createWaterCheckerTexture();
    const seaGeo = new THREE.BoxGeometry(150, 1.6, 130);
    const seaMat = new THREE.MeshStandardMaterial({
      map: seaTex,
      roughness: 0.32,
      metalness: 0.08
    });
    this.seaMesh = new THREE.Mesh(seaGeo, seaMat);
    this.seaMesh.position.set(0, 0.6, 65);
    this.seaMesh.receiveShadow = true;
    this.scene.add(this.seaMesh);

    const landGeo = new THREE.BoxGeometry(150, 2.0, 56);
    const landMat = new THREE.MeshStandardMaterial({ color: 0x8b8d90, roughness: 0.85 });
    const land = new THREE.Mesh(landGeo, landMat);
    land.position.set(0, 0.9, -28);
    land.receiveShadow = true;
    this.scene.add(land);

    const shoreline = new THREE.Mesh(
      new THREE.BoxGeometry(150, 2.15, 0.9),
      new THREE.MeshStandardMaterial({ color: 0x52525b, roughness: 0.7 })
    );
    shoreline.position.set(0, 0.95, -0.2);
    this.scene.add(shoreline);
  }

  _buildRoadNetworkDXF() {
    const roadMat = new THREE.MeshStandardMaterial({ color: 0x0a0a0a, roughness: 0.9 });

    const frontRoad = new THREE.Mesh(new THREE.BoxGeometry(118, 0.16, 3.4), roadMat);
    frontRoad.position.set(0, 1.98, -4.5);
    frontRoad.receiveShadow = true;
    this.scene.add(frontRoad);

    const midRoad = new THREE.Mesh(new THREE.BoxGeometry(86, 0.16, 3.0), roadMat);
    midRoad.position.set(-4, 1.98, -24.5);
    midRoad.receiveShadow = true;
    this.scene.add(midRoad);

    [-25.5, 25.5].forEach((xRoad) => {
      const vRoad = new THREE.Mesh(new THREE.BoxGeometry(3.0, 0.16, 46), roadMat);
      vRoad.position.set(xRoad, 1.98, -26);
      vRoad.receiveShadow = true;
      this.scene.add(vRoad);
    });
  }

  _buildStorageTanks6DXF() {
    const bundMat = new THREE.MeshStandardMaterial({ color: 0x4b5563, roughness: 0.7 });
    const bundBack = new THREE.Mesh(new THREE.BoxGeometry(45, 0.9, 0.5), bundMat);
    bundBack.position.set(0, 2.35, -42.5);
    this.scene.add(bundBack);

    const bundFront = new THREE.Mesh(new THREE.BoxGeometry(45, 0.9, 0.5), bundMat);
    bundFront.position.set(0, 2.35, -8.5);
    this.scene.add(bundFront);

    [-22.5, 22.5].forEach((bx) => {
      const bundSide = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.9, 34), bundMat);
      bundSide.position.set(bx, 2.35, -25.5);
      this.scene.add(bundSide);
    });

    const tankCoords = [
      [-14.5, -15.8],
      [0, -15.8],
      [14.5, -15.8],
      [-14.5, -33.8],
      [0, -33.8],
      [14.5, -33.8]
    ];

    const tankBodyMat = new THREE.MeshStandardMaterial({
      color: 0xf59e0b,
      roughness: 0.38,
      metalness: 0.12
    });
    const darkRimMat = new THREE.MeshStandardMaterial({ color: 0x1f2937, roughness: 0.6 });
    const gaugeBgMat = new THREE.MeshBasicMaterial({ color: 0x111827 });
    const gaugeFillMat = new THREE.MeshBasicMaterial({ color: 0x22c55e });

    tankCoords.forEach(([x, z]) => {
      const radius = 5.3;
      const height = 10.5;

      const tank = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, height, 32), tankBodyMat);
      tank.position.set(x, 1.9 + height / 2, z);
      tank.castShadow = true;
      tank.receiveShadow = true;
      this.scene.add(tank);

      const topRim = new THREE.Mesh(new THREE.TorusGeometry(radius, 0.16, 10, 32), darkRimMat);
      topRim.rotation.x = Math.PI / 2;
      topRim.position.set(x, 1.9 + height, z);
      this.scene.add(topRim);

      const centerCap = new THREE.Mesh(new THREE.CylinderGeometry(0.65, 0.65, 0.35, 16), darkRimMat);
      centerCap.position.set(x, 1.9 + height + 0.15, z);
      this.scene.add(centerCap);

      const gaugeBg = new THREE.Mesh(new THREE.BoxGeometry(0.55, height * 0.82, 0.18), gaugeBgMat);
      gaugeBg.position.set(x, 1.9 + height / 2, z + radius + 0.04);
      this.scene.add(gaugeBg);

      const gaugeFill = new THREE.Mesh(new THREE.BoxGeometry(0.36, height * 0.8, 0.24), gaugeFillMat);
      gaugeFill.position.set(x, 1.9 + height * 0.1, z + radius + 0.06);
      this.scene.add(gaugeFill);

      this.tankLevelBars.push({
        mesh: gaugeFill,
        maxH: height * 0.8,
        baseY: 1.9 + height * 0.1
      });
    });

    const yellowPipeMat = new THREE.MeshStandardMaterial({ color: 0xeab308, roughness: 0.4 });
    const greyPipeMat = new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.5 });

    [-15.8, -33.8].forEach((pz) => {
      const header = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 31, 12), yellowPipeMat);
      header.rotation.z = Math.PI / 2;
      header.position.set(0, 2.7, pz + 6.0);
      this.scene.add(header);
    });

    [-14.5, 0, 14.5].forEach((px) => {
      const conn = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 24, 12), greyPipeMat);
      conn.rotation.x = Math.PI / 2;
      conn.position.set(px, 2.6, -22);
      this.scene.add(conn);
    });

    // Pulsa aliran CPO cabang di area tank farm
    const branchMat = new THREE.MeshBasicMaterial({ color: 0xfacc15 });
    [-14.5, 0, 14.5].forEach((px, idx) => {
      const bPulse = new THREE.Mesh(new THREE.SphereGeometry(0.34, 8, 8), branchMat);
      bPulse.position.set(px, 2.95, -10 - idx * 4);
      this.scene.add(bPulse);
      this.tankBranchPulses.push({ mesh: bPulse, x: px, phase: idx * 0.33 });
    });
  }

  _buildBuildingsDXF() {
    const royalBlueMat = new THREE.MeshStandardMaterial({ color: 0x0033cc, roughness: 0.4 });
    const brightRedMat = new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.45 });
    const pureWhiteMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.45 });
    const lightGreyMat = new THREE.MeshStandardMaterial({ color: 0xa1a1aa, roughness: 0.6 });
    const blackMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.55 });

    const blueTopLeft = new THREE.Mesh(new THREE.BoxGeometry(7.2, 4.0, 6.2), royalBlueMat);
    blueTopLeft.position.set(-34, 3.9, -31);
    blueTopLeft.castShadow = true;
    this.scene.add(blueTopLeft);

    const redBottomLeft = new THREE.Mesh(new THREE.BoxGeometry(5.2, 4.2, 5.2), brightRedMat);
    redBottomLeft.position.set(-34, 4.0, -12.5);
    redBottomLeft.castShadow = true;
    this.scene.add(redBottomLeft);

    const blackSiloBehindRed = new THREE.Mesh(new THREE.CylinderGeometry(2.3, 2.3, 4.6, 24), blackMat);
    blackSiloBehindRed.position.set(-34, 4.2, -17.5);
    blackSiloBehindRed.castShadow = true;
    this.scene.add(blackSiloBehindRed);

    const pumpHouse = new THREE.Group();
    pumpHouse.position.set(-11, 1.9, -7.0);

    const pBody = new THREE.Mesh(new THREE.BoxGeometry(9.2, 3.0, 3.0), pureWhiteMat);
    pBody.position.y = 1.5;
    pBody.castShadow = true;
    pumpHouse.add(pBody);

    const pAccent = new THREE.Mesh(new THREE.BoxGeometry(9.4, 0.6, 1.2), royalBlueMat);
    pAccent.position.set(0, 3.1, -0.6);
    pumpHouse.add(pAccent);

    // Kipas / turbin pendingin stasiun pompa yang berputar saat pompa aktif
    this.pumpRotor = new THREE.Group();
    this.pumpRotor.position.set(-2.5, 3.3, 0.4);
    const bladeMat = new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.6 });
    for (let b = 0; b < 4; b++) {
      const blade = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.1, 0.25), bladeMat);
      blade.rotation.y = (b * Math.PI) / 2;
      this.pumpRotor.add(blade);
    }
    pumpHouse.add(this.pumpRotor);

    this.pumpBeacon = new THREE.Mesh(
      new THREE.SphereGeometry(0.65, 16, 16),
      new THREE.MeshStandardMaterial({ color: 0x16a34a, emissive: 0x15803d, emissiveIntensity: 0.6 })
    );
    this.pumpBeacon.position.set(0, 4.0, 0);
    pumpHouse.add(this.pumpBeacon);
    this.scene.add(pumpHouse);

    const blueFrontRight = new THREE.Mesh(new THREE.BoxGeometry(8.2, 2.8, 3.2), royalBlueMat);
    blueFrontRight.position.set(12, 3.3, -7.0);
    blueFrontRight.castShadow = true;
    this.scene.add(blueFrontRight);

    const greyBottomRight = new THREE.Mesh(new THREE.BoxGeometry(6.8, 3.0, 4.8), lightGreyMat);
    greyBottomRight.position.set(34, 3.4, -11);
    greyBottomRight.castShadow = true;
    this.scene.add(greyBottomRight);

    const rightBlackDetail = new THREE.Mesh(new THREE.BoxGeometry(1.4, 2.2, 2.2), blackMat);
    rightBlackDetail.position.set(38.5, 3.0, -11);
    this.scene.add(rightBlackDetail);
  }

  _buildTrestleAndJettyDXF() {
    const greyDeckMat = new THREE.MeshStandardMaterial({ color: 0x9ca3af, roughness: 0.65 });
    const lightGreyMat = new THREE.MeshStandardMaterial({ color: 0xd1d5db, roughness: 0.6 });
    const yellowMat = new THREE.MeshStandardMaterial({ color: 0xeab308, roughness: 0.45 });
    const royalBlueMat = new THREE.MeshStandardMaterial({ color: 0x0033cc, roughness: 0.4 });
    const pureWhiteMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.4 });
    const pileMat = new THREE.MeshStandardMaterial({ color: 0x374151, metalness: 0.35 });
    const steelPipeMat = new THREE.MeshStandardMaterial({ color: 0x64748b, metalness: 0.5, roughness: 0.35 });

    const trestle = new THREE.Mesh(new THREE.BoxGeometry(4.8, 0.7, 38), greyDeckMat);
    trestle.position.set(0, 2.2, 15);
    trestle.castShadow = true;
    this.scene.add(trestle);

    [-1.4, 1.4].forEach((xOff) => {
      const pipeYellow = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 38, 10), yellowMat);
      pipeYellow.rotation.x = Math.PI / 2;
      pipeYellow.position.set(xOff, 2.75, 15);
      this.scene.add(pipeYellow);
    });

    for (let z = 2; z <= 32; z += 6) {
      [-1.8, 1.8].forEach((x) => {
        const pile = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 2.8, 10), pileMat);
        pile.position.set(x, 0.9, z);
        this.scene.add(pile);
      });
    }

    const jettyHead = new THREE.Mesh(new THREE.BoxGeometry(15.5, 1.0, 7.2), lightGreyMat);
    jettyHead.position.set(0, 2.35, 36.5);
    jettyHead.castShadow = true;
    this.scene.add(jettyHead);

    // Fender karet hitam di sisi dermaga
    [-5.5, 0, 5.5].forEach((fx) => {
      const fender = new THREE.Mesh(
        new THREE.BoxGeometry(1.4, 1.1, 0.6),
        new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.8 })
      );
      fender.position.set(fx, 2.2, 40.2);
      this.scene.add(fender);
    });

    const jettyCabin = new THREE.Mesh(new THREE.BoxGeometry(2.8, 2.2, 2.2), royalBlueMat);
    jettyCabin.position.set(-4.2, 3.9, 35.4);
    this.scene.add(jettyCabin);

    [-16.0, 16.0].forEach((cx) => {
      const catwalk = new THREE.Mesh(new THREE.BoxGeometry(16.5, 0.4, 1.4), yellowMat);
      catwalk.position.set(cx, 2.45, 36.5);
      this.scene.add(catwalk);
    });

    [-25, 25].forEach((dx) => {
      const dolphin = new THREE.Mesh(new THREE.BoxGeometry(3.2, 1.2, 3.2), pureWhiteMat);
      dolphin.position.set(dx, 2.35, 36.5);
      this.scene.add(dolphin);
    });

    [-1.5, 1.5].forEach((mx) => {
      const mlaGroup = new THREE.Group();
      mlaGroup.position.set(mx, 2.85, 39.0);

      const riser = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.28, 4.0, 12), steelPipeMat);
      riser.position.y = 2.0;
      mlaGroup.add(riser);

      const pivot = new THREE.Group();
      pivot.position.set(0, 3.8, 0);

      const boom = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.18, 4.2, 12), yellowMat);
      boom.rotation.x = Math.PI / 2.6;
      boom.position.set(0, -0.45, 1.85);
      pivot.add(boom);

      // Kopling flensa merah di ujung lengan MLA
      const coupler = new THREE.Mesh(
        new THREE.CylinderGeometry(0.26, 0.26, 0.35, 12),
        new THREE.MeshStandardMaterial({ color: 0xdc2626, metalness: 0.5 })
      );
      coupler.rotation.x = Math.PI / 2.6;
      coupler.position.set(0, -1.15, 3.7);
      pivot.add(coupler);

      mlaGroup.add(pivot);
      this.scene.add(mlaGroup);
      this.mlaArms.push(pivot);
    });

    const mainPipe = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 50, 14), steelPipeMat);
    mainPipe.rotation.x = Math.PI / 2;
    mainPipe.position.set(0, 2.9, 13);
    this.scene.add(mainPipe);

    const pulseMat = new THREE.MeshBasicMaterial({ color: 0xfacc15 });
    for (let i = 0; i < 12; i++) {
      const pulse = new THREE.Mesh(new THREE.SphereGeometry(0.42, 10, 10), pulseMat);
      pulse.position.set(0, 3.05, 38 - i * 4.2);
      this.scene.add(pulse);
      this.flowPulses.push(pulse);
    }
  }

  _createDXFTanker(hullHex = 0x00e600) {
    const ship = new THREE.Group();

    const hullMat = new THREE.MeshStandardMaterial({ color: hullHex, roughness: 0.38, metalness: 0.1 });
    const bootTopMat = new THREE.MeshStandardMaterial({ color: 0x7f1d1d, roughness: 0.5 });
    const blackMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.5 });
    const yellowMat = new THREE.MeshStandardMaterial({ color: 0xeab308, roughness: 0.4 });
    const domeMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.35 });
    const whiteMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.38 });
    const glassMat = new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.15, metalness: 0.8 });
    const steelMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.65, roughness: 0.3 });
    const orangeLifeboatMat = new THREE.MeshStandardMaterial({ color: 0xf97316, roughness: 0.35 });
    const redMat = new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.4 });
    const bronzeMat = new THREE.MeshStandardMaterial({ color: 0xd97706, metalness: 0.85, roughness: 0.25 });

    // 1. Lambung Bawah (Waterline / Boot-top stripe) & Lambung Utama
    const lowerHull = new THREE.Mesh(new THREE.BoxGeometry(27.2, 0.85, 7.5), bootTopMat);
    lowerHull.position.y = 0.55;
    ship.add(lowerHull);

    const centerHull = new THREE.Mesh(new THREE.BoxGeometry(27, 2.35, 7.4), hullMat);
    centerHull.position.y = 2.05;
    centerHull.castShadow = true;
    centerHull.receiveShadow = true;
    ship.add(centerHull);

    // Garis trim putih pemisah lambung
    const trimLine = new THREE.Mesh(new THREE.BoxGeometry(27.3, 0.16, 7.55), whiteMat);
    trimLine.position.y = 1.0;
    ship.add(trimLine);

    // 2. Buritan (Stern) & Kemudi + Baling-baling Perunggu Berputar
    const stern = new THREE.Mesh(new THREE.BoxGeometry(6.4, 3.1, 7.6), blackMat);
    stern.position.set(-16.0, 1.7, 0);
    stern.castShadow = true;
    ship.add(stern);

    const rudder = new THREE.Mesh(new THREE.BoxGeometry(0.9, 1.3, 0.25), blackMat);
    rudder.position.set(-19.3, 0.7, 0);
    ship.add(rudder);

    const propeller = new THREE.Group();
    propeller.position.set(-19.5, 0.75, 0);
    for (let b = 0; b < 4; b++) {
      const blade = new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.15, 0.26), bronzeMat);
      blade.rotation.x = (b * Math.PI) / 2;
      propeller.add(blade);
    }
    ship.add(propeller);

    // 3. Haluan (Bow), Forecastle Deck, Jangkar Kiri-Kanan & Tiang Haluan
    const bowCone = new THREE.Mesh(new THREE.ConeGeometry(5.2, 8.4, 4), blackMat);
    bowCone.rotation.z = -Math.PI / 2;
    bowCone.rotation.x = Math.PI / 4;
    bowCone.scale.set(1.0, 0.48, 1.0);
    bowCone.position.set(17.5, 1.65, 0);
    bowCone.castShadow = true;
    ship.add(bowCone);

    const forecastle = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.65, 6.2), blackMat);
    forecastle.position.set(14.5, 3.45, 0);
    ship.add(forecastle);

    // Jangkar Port & Starboard
    [-3.75, 3.75].forEach((az) => {
      const anchor = new THREE.Mesh(new THREE.BoxGeometry(0.75, 1.1, 0.22), steelMat);
      anchor.position.set(15.2, 2.35, az);
      ship.add(anchor);
    });

    // Windlass jangkar & tiang haluan
    const windlass = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.35, 2.4, 10), steelMat);
    windlass.rotation.x = Math.PI / 2;
    windlass.position.set(14.8, 3.95, 0);
    ship.add(windlass);

    const bowMast = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.12, 3.2, 8), whiteMat);
    bowMast.position.set(15.6, 5.2, 0);
    ship.add(bowMast);

    // 4. Dek Kargo: 12 Tangki Kubah (Cargo Tank Domes), Catwalk Tengah, Pipa & Katup Merah
    for (let i = 0; i < 6; i++) {
      const dx = -8.5 + i * 3.8;
      [-2.15, 2.15].forEach((dz) => {
        const dome = new THREE.Mesh(new THREE.CylinderGeometry(0.65, 0.72, 0.55, 14), domeMat);
        dome.position.set(dx, 3.45, dz);
        ship.add(dome);

        const hatchCap = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.45, 0.14, 12), blackMat);
        hatchCap.position.set(dx, 3.78, dz);
        ship.add(hatchCap);
      });
    }

    // Catwalk / Flying Bridge memanjang di tengah dek
    const catwalk = new THREE.Mesh(new THREE.BoxGeometry(24.5, 0.22, 1.1), whiteMat);
    catwalk.position.set(-0.5, 3.95, 0);
    ship.add(catwalk);

    // Pipa Kargo Kuning & Pipa Pemanas Silver + Katup Merah
    [-0.9, 0.9].forEach((pz) => {
      const mainLine = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 23.5, 10), yellowMat);
      mainLine.rotation.z = Math.PI / 2;
      mainLine.position.set(-0.5, 3.45, pz);
      ship.add(mainLine);
    });

    const steamLine = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 23.5, 10), steelMat);
    steamLine.rotation.z = Math.PI / 2;
    steamLine.position.set(-0.5, 3.42, 0);
    ship.add(steamLine);

    [-6, 0, 6].forEach((vx) => {
      const valve = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.06, 6, 12), redMat);
      valve.rotation.x = Math.PI / 2;
      valve.position.set(vx, 3.75, 0.9);
      ship.add(valve);
    });

    // 5. Stasiun Manifold Tengah & Crane Selang Kargo
    [-2.7, 2.7].forEach((mz) => {
      const manifoldTray = new THREE.Mesh(new THREE.BoxGeometry(3.6, 0.85, 1.7), yellowMat);
      manifoldTray.position.set(0, 3.55, mz);
      ship.add(manifoldTray);

      [-0.8, 0.8].forEach((nx) => {
        const nozzle = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.9, 10), redMat);
        nozzle.rotation.x = Math.PI / 2;
        nozzle.position.set(nx, 3.7, mz + (mz > 0 ? 0.65 : -0.65));
        ship.add(nozzle);
      });
    });

    // Deck Hose Crane di tengah kapal
    const cranePedestal = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.5, 2.6, 12), yellowMat);
    cranePedestal.position.set(2.4, 4.5, 0);
    ship.add(cranePedestal);

    const craneBoom = new THREE.Mesh(new THREE.BoxGeometry(4.6, 0.32, 0.35), yellowMat);
    craneBoom.rotation.z = 0.32;
    craneBoom.position.set(4.4, 6.2, 0);
    ship.add(craneBoom);

    // 6. Pagar Pengaman Dek (Perimeter Railings)
    const railMat = new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.5 });
    [-3.62, 3.62].forEach((rz) => {
      const sideRail = new THREE.Mesh(new THREE.BoxGeometry(25.5, 0.12, 0.1), railMat);
      sideRail.position.set(-0.2, 3.75, rz);
      ship.add(sideRail);
    });

    // 7. Anjungan Bertingkat (3-Tier Accommodation), Jendela Kaca, Sekoci Oranye, Radar & Cerobong Asap
    const cabinTier1 = new THREE.Mesh(new THREE.BoxGeometry(4.8, 2.2, 6.2), whiteMat);
    cabinTier1.position.set(-15.0, 4.3, 0);
    cabinTier1.castShadow = true;
    ship.add(cabinTier1);

    const cabinTier2 = new THREE.Mesh(new THREE.BoxGeometry(3.8, 1.8, 5.4), whiteMat);
    cabinTier2.position.set(-14.7, 6.2, 0);
    cabinTier2.castShadow = true;
    ship.add(cabinTier2);

    // Bridge Wheelhouse + Sayap Anjungan (Bridge Wings) + Kaca Gelap
    const bridgeDeck = new THREE.Mesh(new THREE.BoxGeometry(3.0, 1.4, 7.8), whiteMat);
    bridgeDeck.position.set(-14.4, 7.7, 0);
    bridgeDeck.castShadow = true;
    ship.add(bridgeDeck);

    const bridgeGlass = new THREE.Mesh(new THREE.BoxGeometry(3.08, 0.55, 7.9), glassMat);
    bridgeGlass.position.set(-14.4, 7.85, 0);
    ship.add(bridgeGlass);

    // Dua Sekoci Penyelamat Oranye di sisi kiri & kanan buritan
    [-3.45, 3.45].forEach((lz) => {
      const lifeboat = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.85, 0.95), orangeLifeboatMat);
      lifeboat.position.set(-15.2, 5.4, lz);
      ship.add(lifeboat);
    });

    // Tiang Radar & Scanner Radar Berputar 360 derajat
    const radarMast = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.22, 2.2, 10), whiteMat);
    radarMast.position.set(-14.2, 9.4, 0);
    ship.add(radarMast);

    const radarScanner = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.22, 2.5), whiteMat);
    radarScanner.position.set(-14.2, 10.3, 0);
    ship.add(radarScanner);

    // Cerobong Asap (Funnel) dengan aksen oranye & partikel asap bergerak
    const funnel = new THREE.Mesh(new THREE.BoxGeometry(1.5, 2.4, 1.8), blackMat);
    funnel.position.set(-16.8, 7.9, 0);
    ship.add(funnel);

    const funnelStripe = new THREE.Mesh(new THREE.BoxGeometry(1.56, 0.55, 1.86), orangeLifeboatMat);
    funnelStripe.position.set(-16.8, 8.3, 0);
    ship.add(funnelStripe);

    const smokePuffs = [];
    const smokeMat = new THREE.MeshBasicMaterial({
      color: 0xe2e8f0,
      transparent: true,
      opacity: 0.55
    });
    for (let s = 0; s < 4; s++) {
      const puff = new THREE.Mesh(new THREE.SphereGeometry(0.45 + s * 0.14, 8, 8), smokeMat.clone());
      puff.position.set(-16.8 - s * 0.8, 9.3 + s * 0.7, 0);
      ship.add(puff);
      smokePuffs.push({ mesh: puff, offset: s * 0.25 });
    }

    // Lampu Navigasi Port (Merah), Starboard (Hijau), Masthead (Putih)
    const portMat = new THREE.MeshBasicMaterial({ color: 0xef4444 });
    const stbdMat = new THREE.MeshBasicMaterial({ color: 0x22c55e });
    const mastMat = new THREE.MeshBasicMaterial({ color: 0xffffff });

    const portLight = new THREE.Mesh(new THREE.SphereGeometry(0.32, 8, 8), portMat);
    portLight.position.set(-14.4, 7.8, 4.05);
    ship.add(portLight);

    const stbdLight = new THREE.Mesh(new THREE.SphereGeometry(0.32, 8, 8), stbdMat);
    stbdLight.position.set(-14.4, 7.8, -4.05);
    ship.add(stbdLight);

    const mastLight = new THREE.Mesh(new THREE.SphereGeometry(0.28, 8, 8), mastMat);
    mastLight.position.set(15.6, 6.85, 0);
    ship.add(mastLight);

    // Riak air (Wake) di buritan saat kapal bergerak
    const wakeMat = new THREE.MeshBasicMaterial({
      color: 0xf8fafc,
      transparent: true,
      opacity: 0.72
    });
    const wakeTrail = new THREE.Mesh(new THREE.BoxGeometry(6.5, 0.12, 4.8), wakeMat);
    wakeTrail.position.set(-22.5, 0.25, 0);
    wakeTrail.visible = false;
    ship.add(wakeTrail);

    this.animatedShips.push({
      group: ship,
      radarScanner,
      propeller,
      smokePuffs,
      portLight,
      stbdLight,
      mastLight,
      wakeTrail
    });

    return ship;
  }

  _buildTankersDXF() {
    this.activeTanker = this._createDXFTanker(0x00e600);
    this.activeTanker.position.set(0, 0.4, 44.5);
    this.scene.add(this.activeTanker);

    // 4 Tali Tambat (Bow, Forward Spring, Aft Spring, Stern) ke Dolphin & Jetty Head
    const lineMat = new THREE.LineBasicMaterial({ color: 0xf8fafc });
    const ropeAnchors = [
      [new THREE.Vector3(-15, 3.3, 41.2), new THREE.Vector3(-25, 2.95, 36.5)],
      [new THREE.Vector3(-6, 3.3, 41.0), new THREE.Vector3(-7.2, 2.85, 39.8)],
      [new THREE.Vector3(6, 3.3, 41.0), new THREE.Vector3(7.2, 2.85, 39.8)],
      [new THREE.Vector3(15, 3.3, 41.2), new THREE.Vector3(25, 2.95, 36.5)]
    ];
    ropeAnchors.forEach(([p1, p2]) => {
      const geo = new THREE.BufferGeometry().setFromPoints([p1, p2]);
      const line = new THREE.Line(geo, lineMat);
      this.scene.add(line);
      this.mooringLines.push(line);
    });

    const cols = [-44, 0, 44];
    const startZ = 59;
    const rowSpacing = 11.5;

    for (let i = 0; i < 25; i++) {
      const row = Math.floor(i / cols.length);
      const col = i % cols.length;
      const qx = cols[col] + (row % 2 === 0 ? -3 : 3);
      const qz = startZ + row * rowSpacing;
      const rotY = col === 0 ? 0.04 : col === 2 ? -0.04 : 0.01;

      const qShip = this._createDXFTanker(0x8c8c8c);
      qShip.position.set(qx, 0.4, qz);
      qShip.rotation.y = rotY;
      qShip.visible = false;
      this.scene.add(qShip);
      this.queueShips.push(qShip);
    }
  }

  setCameraPreset(preset) {
    const presets = {
      overview: { pos: [0, 86, 94], target: [0, 2, 18] },
      top: { pos: [0, 145, 24], target: [0, 0, 24] },
      jetty: { pos: [34, 24, 68], target: [0, 3, 40] },
      tanks: { pos: [42, 36, 12], target: [0, 5, -24] },
      pump: { pos: [-26, 20, 16], target: [-6, 3, -7] }
    };
    const p = presets[preset] || presets.overview;
    this.camera.position.set(...p.pos);
    this.controls.target.set(...p.target);
    this.controls.update();
  }

  getSnapshotDataURL() {
    this.renderer.render(this.scene, this.camera);
    return this.renderer.domElement.toDataURL("image/png");
  }

  updateVisuals(state, dt) {
    const t = performance.now() * 0.001;

    // 1. Animasi gelombang permukaan laut
    if (this.seaTexture) {
      this.seaTexture.offset.x = (t * 0.03) % 1;
      this.seaTexture.offset.y = (t * 0.02) % 1;
    }

    // 2. Level cairan 6 tangki timbun
    const ratio = Math.max(0.05, Math.min(1.0, state.tankLevelPct / 100));
    this.tankLevelBars.forEach((bar) => {
      const h = bar.maxH * ratio;
      bar.mesh.scale.y = ratio;
      bar.mesh.position.y = bar.baseY + h / 2;
    });

    // 3. Dinamika sandar, draft muatan (kapal naik saat bongkar, turun saat muat), & lengan MLA
    const cargoRatio = Math.max(0, Math.min(1, state.shipCargoRemaining / Math.max(1, state.cargoPerShip)));
    const loadFraction = state.simMode === "unloading" ? cargoRatio : 1 - cargoRatio;
    const draftOffset = (0.5 - loadFraction) * 0.65; // Kapal lebih tinggi saat kosong, lebih dalam saat penuh

    let shipX = 0;
    let shipZ = 44.5;
    let shipYaw = 0;
    let mlaAngle = 0;
    const isIdle = state.shipPhase === "idle";
    this.activeTanker.visible = !isIdle;

    // Skala kapal proporsional terhadap kapasitas muatan (3.000 - 20.000 ton)
    const shipScale = 0.86 + Math.max(0, Math.min(1, (state.cargoPerShip - 3000) / 17000)) * 0.28;
    this.activeTanker.scale.set(shipScale, 0.92 + (shipScale - 0.86) * 0.5, shipScale);

    const isMoving = state.shipPhase === "berthing" || state.shipPhase === "departing";

    if (isIdle) {
      shipX = -46;
      shipZ = 54.5;
      shipYaw = -0.18;
      mlaAngle = -0.58;
    } else if (state.shipPhase === "berthing") {
      const p = state.phaseProgress;
      const ease = 1 - Math.pow(1 - p, 2);
      shipX = -46 * (1 - ease);
      shipZ = 54.5 - 10.0 * ease;
      shipYaw = -0.18 * (1 - ease);
      mlaAngle = -0.58;
    } else if (state.shipPhase === "pumping") {
      shipX = 0;
      shipZ = 44.5;
      shipYaw = 0;
      mlaAngle = 0.03 + Math.sin(t * 2.2) * 0.015;
    } else if (state.shipPhase === "departing") {
      const p = state.phaseProgress;
      const ease = p * p;
      shipX = 48 * ease;
      shipZ = 44.5 + 10.5 * ease;
      shipYaw = 0.2 * ease;
      mlaAngle = -0.58;
    }

    this.activeTanker.position.x = shipX;
    this.activeTanker.position.z = shipZ;
    this.activeTanker.position.y = 0.4 + draftOffset + Math.sin(t * 2.2) * 0.11;
    this.activeTanker.rotation.y = shipYaw;
    this.activeTanker.rotation.z = Math.sin(t * 1.7) * 0.015;
    this.activeTanker.rotation.x = Math.cos(t * 1.4) * 0.012;

    this.mlaArms.forEach((arm) => {
      arm.rotation.x += (mlaAngle - arm.rotation.x) * Math.min(1, dt * 6);
    });

    const isMoored = state.shipPhase === "pumping";
    this.mooringLines.forEach((l) => {
      l.visible = isMoored;
    });

    // 4. Visualisasi antrian kapal riil di perairan (DES) & animasi detail tiap kapal
    const queueCountSource = typeof state.lqInst === "number" ? state.lqInst : Math.round(state.lq);
    const exactQueueCount = Math.max(0, Math.min(this.queueShips.length, queueCountSource));
    this.queueShips.forEach((qShip, idx) => {
      qShip.visible = idx < exactQueueCount;
      if (qShip.visible) {
        qShip.position.y = 0.4 + Math.sin(t * 1.9 + idx * 0.5) * 0.14;
        qShip.rotation.z = Math.sin(t * 1.5 + idx) * 0.018;
      }
    });

    const blinkOn = Math.floor(t * 2) % 2 === 0;
    this.animatedShips.forEach((anim, idx) => {
      if (!anim.group.visible) return;
      // Radar berputar terus
      anim.radarScanner.rotation.y += dt * 3.2;

      // Baling-baling & riak buritan aktif saat kapal bergerak
      const activeMoving = idx === 0 && isMoving && state.isRunning;
      anim.propeller.rotation.x += dt * (activeMoving ? 24 : 2.5);
      anim.wakeTrail.visible = activeMoving;
      if (activeMoving) {
        anim.wakeTrail.scale.x = 0.9 + Math.sin(t * 14) * 0.15;
      }

      // Asap cerobong naik & memudar secara siklik
      anim.smokePuffs.forEach((sp) => {
        const cycle = (t * 0.55 + sp.offset) % 1;
        sp.mesh.position.x = -16.8 - cycle * 3.2;
        sp.mesh.position.y = 9.2 + cycle * 2.6;
        sp.mesh.scale.setScalar(0.7 + cycle * 0.9);
        sp.mesh.material.opacity = (1 - cycle) * 0.48;
      });

      // Kedip lampu navigasi
      anim.mastLight.visible = blinkOn;
    });

    // 5. Indikator Stasiun Pompa & Rotor Pendingin
    if (state.status === "danger") {
      this.pumpBeacon.material.color.setHex(0xdc2626);
      this.pumpBeacon.material.emissive.setHex(0x991b1b);
    } else if (state.status === "warn") {
      this.pumpBeacon.material.color.setHex(0xf97316);
      this.pumpBeacon.material.emissive.setHex(0xc2410c);
    } else {
      this.pumpBeacon.material.color.setHex(0x16a34a);
      this.pumpBeacon.material.emissive.setHex(0x15803d);
    }

    const isPumping = state.isRunning && state.shipPhase === "pumping" && !state.starvedTank && !state.tankBlocked;
    if (this.pumpRotor && isPumping) {
      this.pumpRotor.rotation.y += dt * (state.jettyPumpRate / 120);
    }

    // 6. Aliran CPO di Trestle & Percabangan 6 Tangki
    const flowSpeed = isPumping ? (state.jettyPumpRate / 500) * 16 : 0;
    this.flowPulses.forEach((p) => {
      p.visible = isPumping;
      if (state.simMode === "unloading") {
        p.position.z -= flowSpeed * dt;
        if (p.position.z < -12) p.position.z = 38;
      } else {
        p.position.z += flowSpeed * dt;
        if (p.position.z > 38) p.position.z = -12;
      }
    });

    this.tankBranchPulses.forEach((bp) => {
      bp.mesh.visible = isPumping;
      if (isPumping) {
        const prog = (t * (state.jettyPumpRate / 650) + bp.phase) % 1;
        bp.mesh.position.z = state.simMode === "unloading" ? -10 - prog * 24 : -34 + prog * 24;
      }
    });

    this.controls.update();
    this.renderer.render(this.scene, this.camera);
  }

  onResize() {
    const width = this.container.clientWidth || 800;
    const height = this.container.clientHeight || 480;
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(width, height);
  }
}
