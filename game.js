
const canvas = document.getElementById("gameCanvas");
const engine = new BABYLON.Engine(canvas, true, {
    preserveDrawingBuffer: true,
    stencil: true
});

let scene, camera, player, car;
let driving = false;
let keys = {};
let joyX = 0, joyY = 0;
let carSpeed = 0;
let angle = 0;

function createMaterial(name, color) {
    const m = new BABYLON.StandardMaterial(name, scene);
    m.diffuseColor = BABYLON.Color3.FromHexString(color);
    return m;
}

function buildCity() {
    const ground = BABYLON.MeshBuilder.CreateGround(
        "ground", {width: 220, height: 220}, scene
    );
    ground.material = createMaterial("grass", "#62865B");

    const roadMat = createMaterial("road", "#33363B");
    const lineMat = createMaterial("lines", "#E6D99B");

    for (let i = -2; i <= 2; i++) {
        const road1 = BABYLON.MeshBuilder.CreateBox(
            "road", {width: 12, height: 0.08, depth: 220}, scene
        );
        road1.position.x = i * 40;
        road1.position.y = 0.05;
        road1.material = roadMat;

        const road2 = BABYLON.MeshBuilder.CreateBox(
            "road", {width: 220, height: 0.08, depth: 12}, scene
        );
        road2.position.z = i * 40;
        road2.position.y = 0.05;
        road2.material = roadMat;
    }

    for (let i = -2; i <= 2; i++) {
        for (let j = -2; j <= 2; j++) {
            const x = i * 40;
            const z = j * 40;

            for (let k = 0; k < 4; k++) {
                const bx = x + (k % 2) * 17 - 8.5;
                const bz = z + Math.floor(k / 2) * 17 - 8.5;

                const h = 7 + Math.random() * 17;
                const w = 7 + Math.random() * 3;

                const building = BABYLON.MeshBuilder.CreateBox(
                    "building",
                    {width: w, height: h, depth: w},
                    scene
                );

                building.position.set(bx, h / 2, bz);
                building.material = createMaterial(
                    "buildingMat",
                    ["#B6A18A", "#A5ABB2", "#C2B8A7", "#777E88"][Math.floor(Math.random() * 4)]
                );
            }
        }
    }
}

function createPlayer() {
    player = new BABYLON.TransformNode("player", scene);

    const body = BABYLON.MeshBuilder.CreateCapsule(
        "body", {height: 2, radius: 0.4}, scene
    );
    body.parent = player;
    body.position.y = 1;
    body.material = createMaterial("shirt", "#2469B4");

    const head = BABYLON.MeshBuilder.CreateSphere(
        "head", {diameter: 0.65}, scene
    );
    head.parent = player;
    head.position.y = 2.25;
    head.material = createMaterial("skin", "#D7A17A");

    player.position.set(0, 0, 5);
}

function createCar() {
    car = new BABYLON.TransformNode("car", scene);

    const body = BABYLON.MeshBuilder.CreateBox(
        "carBody", {width: 2.2, height: 0.8, depth: 4.2}, scene
    );
    body.parent = car;
    body.position.y = 0.85;
    body.material = createMaterial("carPaint", "#B52D29");

    const cabin = BABYLON.MeshBuilder.CreateBox(
        "cabin", {width: 1.7, height: 0.8, depth: 2}, scene
    );
    cabin.parent = car;
    cabin.position.set(0, 1.55, -0.25);
    cabin.material = createMaterial("windows", "#63899C");

    const wheelMat = createMaterial("tires", "#202020");

    for (const x of [-1.05, 1.05]) {
        for (const z of [-1.35, 1.35]) {
            const wheel = BABYLON.MeshBuilder.CreateCylinder(
                "wheel", {diameter: 0.8, height: 0.3, tessellation: 16}, scene
            );
            wheel.parent = car;
            wheel.position.set(x, 0.45, z);
            wheel.rotation.z = Math.PI / 2;
            wheel.material = wheelMat;
        }
    }

    car.position.set(5, 0, 5);
}

function setupControls() {
    const ui = document.createElement("div");
    ui.innerHTML = `
    <div id="joystick" style="
      position:fixed;left:25px;bottom:35px;width:125px;height:125px;
      border-radius:50%;background:#ffffff55;border:3px solid #ffffffaa;
      z-index:10;touch-action:none;">
      <div id="stick" style="
        position:absolute;left:36px;top:36px;width:48px;height:48px;
        border-radius:50%;background:#ffffffcc;"></div>
    </div>
    <button id="action" style="
      position:fixed;right:25px;bottom:45px;padding:20px;
      border:0;border-radius:18px;background:#d94b38;color:white;
      font-size:16px;font-weight:bold;z-index:10;">ARABAYA BİN</button>
    <div style="
      position:fixed;top:15px;left:15px;color:white;
      font:bold 16px Arial;text-shadow:1px 2px 4px black;z-index:10;">
      OPEN WORLD MOBILE
    </div>
    `;
    document.body.appendChild(ui);

    const joystick = document.getElementById("joystick");
    const stick = document.getElementById("stick");

    function moveStick(e) {
        const rect = joystick.getBoundingClientRect();
        const x = e.clientX - (rect.left + rect.width / 2);
        const y = e.clientY - (rect.top + rect.height / 2);
        const max = 38;
        const len = Math.hypot(x, y);
        const scale = len > max ? max / len : 1;

        joyX = x * scale / max;
        joyY = y * scale / max;

        stick.style.left = (36 + joyX * 38) + "px";
        stick.style.top = (36 + joyY * 38) + "px";
    }

    joystick.addEventListener("pointerdown", e => {
        joystick.setPointerCapture(e.pointerId);
        moveStick(e);
    });

    joystick.addEventListener("pointermove", e => {
        if (e.buttons) moveStick(e);
    });

    function resetStick() {
        joyX = 0;
        joyY = 0;
        stick.style.left = "36px";
        stick.style.top = "36px";
    }

    joystick.addEventListener("pointerup", resetStick);
    joystick.addEventListener("pointercancel", resetStick);

    document.getElementById("action").onclick = () => {
        const button = document.getElementById("action");
        driving = !driving;

        if (driving) {
            player.setEnabled(false);
            carSpeed = 0;
            button.textContent = "ARABADAN İN";
        } else {
            player.setEnabled(true);
            player.position.x = car.position.x + 3;
            player.position.z = car.position.z;
            button.textContent = "ARABAYA BİN";
        }
    };

    window.addEventListener("keydown", e => keys[e.key.toLowerCase()] = true);
    window.addEventListener("keyup", e => keys[e.key.toLowerCase()] = false);
}

function createGame() {
    scene = new BABYLON.Scene(engine);
    scene.clearColor = new BABYLON.Color4(0.53, 0.75, 0.91, 1);

    const light = new BABYLON.HemisphericLight(
        "sun", new BABYLON.Vector3(0, 1, 0), scene
    );
    light.intensity = 0.9;

    buildCity();
    createPlayer();
    createCar();

    camera = new BABYLON.FreeCamera(
        "camera", new BABYLON.Vector3(0, 6, -10), scene
    );
    camera.setTarget(new BABYLON.Vector3(0, 1, 0));
    camera.attachControl(canvas, true);
    camera.inputs.clear();

    setupControls();

    scene.onBeforeRenderObservable.add(() => {
        const dt = Math.min(engine.getDeltaTime() / 1000, 0.05);

        const forward = -joyY || 
            (keys["w"] || keys["arrowup"] ? 1 : 0) -
            (keys["s"] || keys["arrowdown"] ? 1 : 0);

        const side =
            joyX ||
            (keys["d"] || keys["arrowright"] ? 1 : 0) -
            (keys["a"] || keys["arrowleft"] ? 1 : 0);

        if (driving) {
            carSpeed += forward * 13 * dt;
            carSpeed *= 0.97;

            carSpeed = Math.max(-7, Math.min(22, carSpeed));

            angle += side * 1.7 * dt * (carSpeed >= 0 ? 1 : -1);
            car.rotation.y = angle;

            car.position.x += Math.sin(angle) * carSpeed * dt;
            car.position.z += Math.cos(angle) * carSpeed * dt;

        } else {
            const speed = 7 * dt;
            angle += side * 2 * dt;
            player.rotation.y = angle;

            player.position.x += Math.sin(angle) * forward * speed;
            player.position.z += Math.cos(angle) * forward * speed;
        }

        const target = driving ? car.position : player.position;

        camera.position.x += (target.x - Math.sin(angle) * 9 - camera.position.x) * 0.08;
        camera.position.y += (6 - camera.position.y) * 0.08;
        camera.position.z += (target.z - Math.cos(angle) * 9 - camera.position.z) * 0.08;

        camera.setTarget(new BABYLON.Vector3(
            target.x, target.y + 1.5, target.z
        ));
    });

    return scene;
}

scene = createGame();

engine.runRenderLoop(() => {
    if (scene) scene.render();
});

window.addEventListener("resize", () => engine.resize());
