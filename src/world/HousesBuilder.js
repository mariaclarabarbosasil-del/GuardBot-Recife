import * as THREE from 'three';
import { DECOR_HOUSES } from '../config/stationsData.js';
import { SharedAssets } from './SharedAssets.js';
import { makeHouseNumberTexture } from '../utils/textures.js';
import { freezeStaticSubtree } from '../utils/dispose.js';
import { dampAngle } from '../utils/math.js';
import { store } from '../state/store.js';

const _localBotPos = new THREE.Vector3();

function createMosquitoSwarm(activeMosquitoSwarms, baseY = 0.65, radius = 0.46) {
    const swarm = new THREE.Group();
    const bugs = [];
    const { geometries: G, materials: M } = SharedAssets;

    for (let i = 0; i < 6; i++) {
        const bug = new THREE.Group();
        const body = new THREE.Mesh(G.mosquitoBody, M.mosquitoBody);
        body.scale.set(0.85, 0.85, 1.9);
        bug.add(body);

        const stripe = new THREE.Mesh(G.mosquitoStripe, M.mosquitoStripe);
        stripe.position.z = -0.02;
        bug.add(stripe);

        const wingL = new THREE.Mesh(G.mosquitoWing, M.mosquitoWing);
        wingL.position.set(-0.055, 0.025, 0);
        const wingR = new THREE.Mesh(G.mosquitoWing, M.mosquitoWing);
        wingR.position.set(0.055, 0.025, 0);
        bug.add(wingL, wingR);

        swarm.add(bug);
        bugs.push({
            bug,
            wingL,
            wingR,
            speed: 2.8 + Math.random() * 2.2,
            phase: (i / 6) * Math.PI * 2,
            rad: radius * (0.55 + Math.random() * 0.55),
            hOffset: baseY + Math.random() * 0.42
        });
    }

    const alertHalo = new THREE.Mesh(G.alertHalo, M.alertHalo);
    alertHalo.rotation.x = -Math.PI / 2;
    alertHalo.position.y = 0.09;
    swarm.add(alertHalo);

    swarm.userData = { bugs, alertHalo };
    activeMosquitoSwarms.push(swarm);
    return swarm;
}

function createHuman(shirtColor, gender = 'F') {
    const person = new THREE.Group();
    const { materials: M } = SharedAssets;
    const pantsMat = new THREE.MeshStandardMaterial({ color: gender === 'F' ? 0x1e3a8a : 0x334155, roughness: 0.8 });
    const shirtMat = new THREE.MeshStandardMaterial({ color: shirtColor, roughness: 0.7 });

    const legGeo = new THREE.CylinderGeometry(0.08, 0.07, 0.68, 8);
    const shoeGeo = new THREE.BoxGeometry(0.14, 0.09, 0.24);
    for (const lx of [-0.12, 0.12]) {
        const leg = new THREE.Mesh(legGeo, pantsMat);
        leg.position.set(lx, 0.36, 0);
        leg.castShadow = true;
        person.add(leg);

        const shoe = new THREE.Mesh(shoeGeo, M.humanShoe);
        shoe.position.set(lx, 0.05, 0.05);
        person.add(shoe);
    }

    const torso = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.56, 0.24), shirtMat);
    torso.position.y = 0.98;
    torso.castShadow = true;
    person.add(torso);

    const head = new THREE.Mesh(new THREE.SphereGeometry(0.18, 14, 14), M.humanSkin);
    head.position.y = 1.44;
    head.castShadow = true;
    person.add(head);

    const hair = new THREE.Mesh(
        new THREE.SphereGeometry(0.195, 12, 12, 0, Math.PI * 2, 0, Math.PI * (gender === 'F' ? 0.65 : 0.48)),
        M.humanHair
    );
    hair.position.set(0, 1.46, -0.02);
    person.add(hair);

    const eyeGeo = new THREE.SphereGeometry(0.022, 6, 6);
    for (const ex of [-0.06, 0.06]) {
        const eye = new THREE.Mesh(eyeGeo, M.humanEye);
        eye.position.set(ex, 1.46, 0.16);
        person.add(eye);
    }

    const armGeo = new THREE.CylinderGeometry(0.055, 0.05, 0.52, 8);
    const leftArm = new THREE.Group();
    leftArm.position.set(-0.28, 1.2, 0);
    const lMesh = new THREE.Mesh(armGeo, M.humanSkin);
    lMesh.position.y = -0.24;
    leftArm.add(lMesh);
    person.add(leftArm);

    const rightArm = new THREE.Group();
    rightArm.position.set(0.28, 1.2, 0);
    const rMesh = new THREE.Mesh(armGeo, M.humanSkin);
    rMesh.position.y = -0.24;
    rightArm.add(rMesh);
    person.add(rightArm);

    person.userData = {
        rightArm,
        leftArm,
        isWaving: false,
        lookAtRobot: null
    };
    return person;
}

function createDebrisPile(activeMosquitoSwarms) {
    const pile = new THREE.Group();
    const items = [];
    const { geometries: G, materials: M } = SharedAssets;

    const tireGroup = new THREE.Group();
    const tireMesh = new THREE.Mesh(G.tire, M.tireRubber);
    tireMesh.rotation.x = Math.PI / 2;
    tireMesh.castShadow = true;
    tireGroup.add(tireMesh);

    const tireWater = new THREE.Mesh(G.tireWater, M.tireWater);
    tireWater.position.y = 0.02;
    tireGroup.add(tireWater);
    tireGroup.position.set(0, 0.12, 0);
    tireGroup.userData = {
        basePos: tireGroup.position.clone(),
        baseRot: tireGroup.rotation.clone(),
        isTire: true,
        tireWater
    };
    pile.add(tireGroup);

    const tireMosquitoes = createMosquitoSwarm(activeMosquitoSwarms, 0.45, 0.42);
    pile.add(tireMosquitoes);

    const tireDrainGroup = new THREE.Group();
    const drainDrops = [];
    for (let i = 0; i < 16; i++) {
        const drop = new THREE.Mesh(G.waterDrop, M.drainDrop);
        drop.scale.set(0.8, 1.5, 0.8);
        tireDrainGroup.add(drop);
        drainDrops.push({
            mesh: drop,
            phase: i / 16,
            spreadX: (Math.random() - 0.5) * 0.28,
            spreadZ: (Math.random() - 0.5) * 0.22
        });
    }
    const splashPuddle = new THREE.Mesh(G.splashPuddle, M.splashPuddle);
    splashPuddle.rotation.x = -Math.PI / 2;
    splashPuddle.position.set(0, 0.03, 0.16);
    tireDrainGroup.add(splashPuddle);
    tireDrainGroup.visible = false;
    pile.add(tireDrainGroup);

    const makeBottle = (color, px, py, pz, rx = 0, rz = 0) => {
        const bg = new THREE.Group();
        const mat = new THREE.MeshStandardMaterial({ color, transparent: true, opacity: 0.82, roughness: 0.18 });
        const bBody = new THREE.Mesh(G.bottleBody, mat);
        bBody.position.y = 0.13;
        const bNeck = new THREE.Mesh(G.bottleNeck, mat);
        bNeck.position.y = 0.29;
        const bCap = new THREE.Mesh(G.bottleCap, M.bottleCap);
        bCap.position.y = 0.34;
        bg.add(bBody, bNeck, bCap);
        bg.position.set(px, py, pz);
        bg.rotation.set(rx, 0, rz);
        bg.userData = { basePos: bg.position.clone(), baseRot: bg.rotation.clone() };
        pile.add(bg);
        items.push(bg);
    };

    makeBottle(0x22c55e, -0.42, 0.0, 0.16, 0, 0.08);
    makeBottle(0x38bdf8, 0.44, 0.07, 0.18, Math.PI / 2, 0.6);
    makeBottle(0xd97706, 0.22, 0.06, -0.34, 0.55, -0.4);

    const can = new THREE.Mesh(G.tinCan, M.tinCan);
    can.position.set(-0.32, 0.06, -0.25);
    can.rotation.z = Math.PI / 2.2;
    can.userData = { basePos: can.position.clone(), baseRot: can.rotation.clone() };
    pile.add(can);
    items.push(can);

    const bag = new THREE.Mesh(G.trashBag, M.trashBag);
    bag.scale.set(1.0, 1.15, 0.9);
    bag.position.set(-0.56, 0.22, -0.08);
    bag.castShadow = true;
    bag.userData = { basePos: bag.position.clone(), baseRot: bag.rotation.clone() };
    pile.add(bag);
    items.push(bag);

    pile.userData = {
        tireGroup,
        tireWater,
        tireMosquitoes,
        tireDrainGroup,
        drainDrops,
        splashPuddle,
        smallItems: items
    };
    return pile;
}

function createHouseMesh(wallColor, roofColor, houseNumber = '') {
    const h = new THREE.Group();
    const { geometries: G, materials: M } = SharedAssets;

    const wallMat = new THREE.MeshStandardMaterial({ color: wallColor, roughness: 0.78 });
    const roofMat = new THREE.MeshStandardMaterial({ color: roofColor, roughness: 0.85 });

    const walls = new THREE.Mesh(G.houseWalls, wallMat);
    walls.position.set(0, 1.6, -0.1);
    walls.castShadow = true;
    walls.receiveShadow = true;
    h.add(walls);

    const roof = new THREE.Mesh(G.houseRoof, roofMat);
    roof.position.set(0, 4.05, -0.1);
    roof.rotation.y = Math.PI / 4;
    roof.castShadow = true;
    h.add(roof);

    const tankStand = new THREE.Mesh(G.tankStand, M.tankStand);
    tankStand.position.set(-2.25, 3.45, -1.65);
    h.add(tankStand);

    const waterTank = new THREE.Mesh(G.waterTank, M.waterTank);
    waterTank.position.set(-2.25, 4.08, -1.65);
    waterTank.castShadow = true;
    h.add(waterTank);

    const tankLid = new THREE.Mesh(G.tankLid, M.tankLid);
    tankLid.position.set(-2.25, 4.46, -1.65);
    h.add(tankLid);

    const porchFloor = new THREE.Mesh(G.porchFloor, M.porchFloor);
    porchFloor.position.set(0, 0.07, 2.45);
    porchFloor.receiveShadow = true;
    h.add(porchFloor);

    const porchRoof = new THREE.Mesh(G.porchRoof, roofMat);
    porchRoof.position.set(0, 2.52, 2.52);
    porchRoof.rotation.x = 0.22;
    porchRoof.castShadow = true;
    h.add(porchRoof);

    for (const px of [-2.95, 2.95]) {
        const pil = new THREE.Mesh(G.porchPillar, M.porchPillar);
        pil.position.set(px, 1.25, 2.75);
        pil.castShadow = true;
        h.add(pil);
    }

    for (const mx of [-3.28, 3.28]) {
        const sideWall = new THREE.Mesh(G.sideWall, M.muro);
        sideWall.position.set(mx, 0.48, 0.35);
        sideWall.castShadow = true;
        h.add(sideWall);

        const post = new THREE.Mesh(G.wallPost, M.coping);
        post.position.set(mx, 0.58, 2.86);
        h.add(post);
    }

    for (const fx of [-2.75, 2.75]) {
        const frontSeg = new THREE.Mesh(G.frontWallSeg, M.muro);
        frontSeg.position.set(fx, 0.44, 2.86);
        h.add(frontSeg);

        const gateLeaf = new THREE.Group();
        const topRail = new THREE.Mesh(G.gateRail, M.gate);
        topRail.position.y = 0.38;
        const botRail = new THREE.Mesh(G.gateRail, M.gate);
        botRail.position.y = -0.34;
        gateLeaf.add(topRail, botRail);

        for (let b = -2; b <= 2; b++) {
            const bar = new THREE.Mesh(G.gateBar, M.gate);
            bar.position.set(b * 0.12, 0.02, 0);
            gateLeaf.add(bar);
        }
        gateLeaf.position.set(fx > 0 ? 2.28 : -2.28, 0.45, 2.62);
        gateLeaf.rotation.y = fx > 0 ? Math.PI / 2.6 : -Math.PI / 2.6;
        h.add(gateLeaf);
    }

    const door = new THREE.Mesh(G.houseDoor, M.houseDoor);
    door.position.set(0, 1.15, 2.12);
    h.add(door);

    for (const wx of [-1.9, 1.9]) {
        const w = new THREE.Mesh(G.houseWindow, M.houseWindow);
        w.position.set(wx, 1.75, 2.12);
        h.add(w);
    }

    if (houseNumber) {
        const plate = new THREE.Mesh(
            G.housePlate,
            new THREE.MeshBasicMaterial({ map: makeHouseNumberTexture(houseNumber) })
        );
        plate.position.set(0, 2.86, 2.14);
        h.add(plate);
    }

    return h;
}

export function resetDebrisPileVisuals(st, stationVisuals) {
    const pile = stationVisuals[st.id].debrisPile;
    pile.visible = true;
    const { tireGroup, tireWater, tireMosquitoes, tireDrainGroup, smallItems } = pile.userData;
    tireGroup.visible = true;
    tireGroup.position.copy(tireGroup.userData.basePos);
    tireGroup.rotation.copy(tireGroup.userData.baseRot);
    tireGroup.scale.setScalar(1);
    tireWater.visible = true;
    tireWater.scale.setScalar(1);
    tireMosquitoes.visible = true;
    tireDrainGroup.visible = false;
    for (const it of smallItems) {
        it.visible = true;
        it.position.copy(it.userData.basePos);
        it.rotation.copy(it.userData.baseRot);
        it.scale.setScalar(1);
    }
}

export function buildHouses(scene, interactionManager) {
    const stationVisuals = {};
    const activeMosquitoSwarms = [];
    const { geometries: G, materials: M } = SharedAssets;

    for (const st of store.stations) {
        const g = new THREE.Group();
        g.position.set(st.housePos.x, 0.13, st.housePos.z);
        if (st.facingZ === -1) g.rotation.y = Math.PI;

        const house = createHouseMesh(st.wallColor, st.roofColor, st.number);
        g.add(house);

        const potGroup = new THREE.Group();
        potGroup.position.set(-1.65, 0, 3.05);
        const saucerMat = new THREE.MeshStandardMaterial({
            color: st.hasDengue ? 0xef4444 : 0x22c55e,
            emissive: st.hasDengue ? 0x991b1b : 0x064e3b,
            emissiveIntensity: st.hasDengue ? 0.55 : 0.1
        });
        const saucer = new THREE.Mesh(G.potSaucer, saucerMat);
        saucer.position.y = 0.04;
        potGroup.add(saucer);

        const pot = new THREE.Mesh(G.potBody, M.terracottaPot);
        pot.position.y = 0.28;
        pot.castShadow = true;
        potGroup.add(pot);

        const leavesMat = new THREE.MeshStandardMaterial({
            color: st.needsWater ? 0x84cc16 : 0x15803d,
            roughness: 0.72
        });
        const leavesGroup = new THREE.Group();
        leavesGroup.position.y = 0.55;
        for (let i = 0; i < 6; i++) {
            const ang = (i / 6) * Math.PI * 2;
            const leaf = new THREE.Mesh(G.potLeaf, leavesMat);
            leaf.position.set(Math.cos(ang) * 0.16, 0.16, Math.sin(ang) * 0.16);
            leaf.rotation.z = Math.cos(ang) * 0.48;
            leaf.rotation.x = Math.sin(ang) * 0.48;
            leavesGroup.add(leaf);
        }
        potGroup.add(leavesGroup);

        const potMosquitoes = createMosquitoSwarm(activeMosquitoSwarms, 0.58, 0.46);
        potMosquitoes.visible = st.hasDengue;
        potGroup.add(potMosquitoes);
        g.add(potGroup);

        const debrisPile = createDebrisPile(activeMosquitoSwarms);
        debrisPile.position.set(1.65, 0, 3.12);
        debrisPile.visible = st.hasTrash;
        debrisPile.userData.tireMosquitoes.visible = st.hasTrash;
        g.add(debrisPile);

        const resident = createHuman(st.shirtColor, st.residentGender);
        resident.position.set(0.1, 0, 2.95);
        g.add(resident);

        scene.add(g);
        g.updateMatrixWorld(true);
        freezeStaticSubtree(house);

        if (interactionManager) {
            interactionManager.registerPickable(house, { type: 'station', stationId: st.id });
            interactionManager.registerPickable(resident, { type: 'station', stationId: st.id });
        }

        const potWorldPos = new THREE.Vector3();
        potGroup.getWorldPosition(potWorldPos);
        const trashWorldPos = new THREE.Vector3();
        debrisPile.getWorldPosition(trashWorldPos);
        const residentWorldPos = new THREE.Vector3();
        resident.getWorldPosition(residentWorldPos);

        stationVisuals[st.id] = {
            group: g,
            saucer,
            saucerMat,
            leavesMat,
            leavesGroup,
            potMosquitoes,
            debrisPile,
            resident,
            potWorldPos,
            trashWorldPos,
            residentWorldPos
        };
    }

    const decorGroup = new THREE.Group();
    for (const dh of DECOR_HOUSES) {
        const house = createHouseMesh(dh.wallColor, dh.roofColor, dh.number);
        house.position.set(dh.x, 0.13, dh.z);
        if (dh.facingZ === -1) house.rotation.y = Math.PI;
        decorGroup.add(house);
    }
    scene.add(decorGroup);
    freezeStaticSubtree(decorGroup);

    return {
        stationVisuals,
        syncAllStationsVisuals() {
            for (const st of store.stations) {
                const vis = stationVisuals[st.id];
                if (!vis) continue;
                vis.saucerMat.color.setHex(st.hasDengue ? 0xef4444 : 0x22c55e);
                vis.saucerMat.emissive.setHex(st.hasDengue ? 0x991b1b : 0x064e3b);
                vis.saucerMat.emissiveIntensity = st.hasDengue ? 0.55 : 0.1;
                vis.potMosquitoes.visible = st.hasDengue;
                vis.leavesMat.color.setHex(st.needsWater ? 0x84cc16 : 0x15803d);

                if (st.hasTrash) {
                    resetDebrisPileVisuals(st, stationVisuals);
                } else {
                    vis.debrisPile.visible = false;
                    vis.debrisPile.userData.tireMosquitoes.visible = false;
                    vis.debrisPile.userData.tireDrainGroup.visible = false;
                }

                vis.resident.userData.isWaving = false;
                vis.resident.userData.lookAtRobot = null;
                vis.resident.rotation.y = 0;
            }
        },
        updateAnimations(dt, now) {
            for (const swarm of activeMosquitoSwarms) {
                if (!swarm.visible) continue;
                const { bugs, alertHalo } = swarm.userData;
                alertHalo.scale.setScalar(0.88 + Math.sin(now * 5) * 0.16);
                for (const b of bugs) {
                    const a = now * b.speed + b.phase;
                    b.bug.position.set(
                        Math.cos(a) * b.rad,
                        b.hOffset + Math.sin(a * 2.3) * 0.14,
                        Math.sin(a * 1.4) * b.rad
                    );
                    b.bug.rotation.y = -a;
                    const flap = Math.sin(now * 42 + b.phase) * 0.75;
                    b.wingL.rotation.z = flap;
                    b.wingR.rotation.z = -flap;
                }
            }

            for (const st of store.stations) {
                const vis = stationVisuals[st.id];
                if (!vis) continue;
                const ud = vis.resident.userData;

                let desiredLocalYaw = 0;
                if (ud.lookAtRobot) {
                    _localBotPos.copy(ud.lookAtRobot.mesh.position);
                    vis.group.worldToLocal(_localBotPos);
                    desiredLocalYaw = Math.atan2(
                        _localBotPos.x - vis.resident.position.x,
                        _localBotPos.z - vis.resident.position.z
                    );
                }
                vis.resident.rotation.y = dampAngle(vis.resident.rotation.y, desiredLocalYaw, 6, dt);

                if (ud.isWaving) {
                    ud.rightArm.rotation.z = -2.4 + Math.sin(now * 10) * 0.35;
                } else {
                    ud.rightArm.rotation.z += (0 - ud.rightArm.rotation.z) * 0.1;
                }
            }
        }
    };
}
