
const canvas = document.getElementById("gameCanvas");
const engine = new BABYLON.Engine(canvas, true, {
    antialias: true,
    preserveDrawingBuffer: true
});

let scene, camera, player, car;
let driving = false;
let joyX = 0, joyY = 0;
let carSpeed = 0;
let angle = 0;

const mats = {};

function material(name, color, roughness = 0.8) {
    if (mats[name]) return mats[name];
    const m = new BABYLON.StandardMaterial(name, scene);
    m.diffuseColor = BABYLON.Color3.FromHexString(color);
    m.specularColor = new BABYLON.Color3(0.2,0.2,0.2);
    mats[name] = m;
    return m;
}

function box(name, x, y, z, w, h, d, mat) {
    const m = BABYLON.MeshBuilder.CreateBox(name, {
        width:w, height:h, depth:d
    }, scene);
    m.position.set(x,y,z);
    m.material = mat;
    return m;
}

function createCity() {
    const grass = material("grass","#718C59");
    const road = material("road","#292D32");
    const sidewalk = material("sidewalk","#A8A6A0");
    const white = material("roadLines","#E5E0CB");
    const glass = material("glass","#426A83");
    const concrete = [
        material("building1","#B7A58D"),
        material("building2","#929BA3"),
        material("building3","#C4BDAE"),
        material("building4","#A18C80")
    ];

    const ground = BABYLON.MeshBuilder.CreateGround(
        "ground",{width:240,height:240},scene
    );
    ground.material = grass;

    // Ana yollar
    for(let i=-2;i<=2;i++){
        const p=i*40;

        box("verticalRoad",p,0.04,0,13,0.08,220,road);
        box("horizontalRoad",0,0.04,p,220,0.08,13,road);

        // Yol çizgileri
        for(let j=-5;j<=5;j++){
            box("line",p,0.09,j*19,0.18,0.02,6,white);
            box("line",j*19,0.09,p,6,0.02,0.18,white);
        }

        // Kaldırımlar
        box("sidewalk",p-8,0.13,0,2,0.22,220,sidewalk);
        box("sidewalk",p+8,0.13,0,2,0.22,220,sidewalk);
        box("sidewalk",0,0.13,p-8,220,0.22,2,sidewalk);
        box("sidewalk",0,0.13,p+8,220,0.22,2,sidewalk);
    }

    // Binalar
    for(let i=-2;i<=1;i++){
        for(let j=-2;j<=1;j++){
            const cx=i*40+20;
            const cz=j*40+20;

            for(let k=0;k<4;k++){
                const x=cx+(k%2===0?-9:9);
                const z=cz+(k<2?-9:9);
                const h=10+Math.random()*16;
                const w=9+Math.random()*2;
                const d=9+Math.random()*2;

                const building=box(
                    "building",x,h/2+0.2,z,w,h,d,
                    concrete[Math.floor(Math.random()*4)]
                );

                // Çatı
                box("roof",x,h+0.3,z,w+0.3,0.4,d+0.3,
                    material("roof","#65686D"));

                // Ön cephe pencereleri
                const floors=Math.floor(h/3);
                for(let f=0;f<floors;f++){
                    for(let a=-1;a<=1;a++){
                        box("window",x+a*2.5,1.8+f*3,z-d/2-0.07,
                            1.3,1.5,0.12,glass);
                    }
                }

                // Yan cephe pencereleri
                for(let f=0;f<floors;f++){
                    for(let a=-1;a<=1;a++){
                        box("window",x+w/2+0.07,1.8+f*3,z+a*2.5,
                            0.12,1.5,1.3,glass);
                    }
                }
            }
        }
    }

    // Ağaçlar
    const trunk=material("trunk","#70503A");
    const leaves=material("leaves","#376C39");

    for(let i=-2;i<=2;i++){
        for(let j=-2;j<=2;j++){
            if(i===0 && j===0) continue;
            for(let side of [-1,1]){
                const x=i*40+side*11;
                const z=j*40+11;

                const t=BABYLON.MeshBuilder.CreateCylinder(
                    "treeTrunk",{height:2.5,diameter:0.5},scene
                );
                t.position.set(x,1.25,z);
                t.material=trunk;

                const leaf=BABYLON.MeshBuilder.CreateSphere(
                    "treeLeaves",{diameter:3.5},scene
                );
                leaf.position.set(x,3.2,z);
                leaf.material=leaves;
            }
        }
    }

    // Sokak lambaları
    const metal=material("metal","#42474B");
    const lamp=material("lamp","#FFE9A6");

    for(let i=-2;i<=2;i++){
        for(let j=-2;j<=2;j++){
            const x=i*40+9;
            const z=j*40+9;

            const pole=BABYLON.MeshBuilder.CreateCylinder(
                "lampPole",{height:5,diameter:0.16},scene
            );
            pole.position.set(x,2.5,z);
            pole.material=metal;

            box("lampHead",x+0.6,5,z,1.3,0.18,0.35,lamp);
        }
    }
}

function createPlayer(){
    player=new BABYLON.TransformNode("player",scene);

    const body=BABYLON.MeshBuilder.CreateCapsule(
        "body",{height:1.5,radius:0.38},scene
    );
    body.parent=player;
    body.position.y=1;
    body.material=material("shirt","#245BA4");

    const head=BABYLON.MeshBuilder.CreateSphere(
        "head",{diameter:0.55},scene
    );
    head.parent=player;
    head.position.y=2;
    head.material=material("skin","#D5A17E");

    player.position.set(0,0,10);
}

function createCar(){
    car=new BABYLON.TransformNode("car",scene);

    const red=material("carRed","#B92724");
    const dark=material("carDark","#171C22");
    const windows=material("carWindows","#517B91");
    const lights=material("carLights","#F5E7C1");

    // Alt gövde
    let m=box("carBody",0,0,0,2.1,0.7,4.4,red);
    m.parent=car;

    // Kaput
    m=box("hood",0,0.48,1.25,1.95,0.3,1.5,red);
    m.parent=car;

    // Bagaj
    m=box("trunk",0,0.48,-1.55,1.95,0.3,1,red);
    m.parent=car;

    // Kabin
    m=box("cabin",0,1.05,-0.25,1.7,0.95,2.1,windows);
    m.parent=car;

    // Tavan
    m=box("roof",0,1.57,-0.25,1.7,0.12,2.1,red);
    m.parent=car;

    // Ön cam
    m=box("windshield",0,1.12,0.85,1.55,0.68,0.08,windows);
    m.parent=car;
    m.rotation.x=-0.18;

    // Tamponlar
    for(const z of [-2.25,2.25]){
        m=box("bumper",0,-0.12,z,2.15,0.25,0.2,dark);
        m.parent=car;
    }

    // Farlar
    for(const x of [-0.72,0.72]){
        m=box("headlight",x,0.35,2.22,0.45,0.2,0.08,lights);
        m.parent=car;
    }

    // Tekerlekler
    for(const x of [-1.08,1.08]){
        for(const z of [-1.4,1.4]){
            const wheel=BABYLON.MeshBuilder.CreateCylinder(
                "wheel",{diameter:0.8,height:0.3,tessellation:24},scene
            );
            wheel.parent=car;
            wheel.position.set(x,-0.2,z);
            wheel.rotation.z=Math.PI/2;
            wheel.material=dark;
        }
    }

    car.position.set(0,0,5);
}

function setupControls(){
    const ui=document.createElement("div");

    ui.innerHTML=`
    <div id="joystick" style="
    position:fixed;left:22px;bottom:35px;width:120px;height:120px;
    border-radius:50%;background:#ffffff55;
    border:3px solid #ffffffaa;z-index:10;touch-action:none;">
      <div id="stick" style="
      position:absolute;left:35px;top:35px;width:50px;height:50px;
      border-radius:50%;background:#ffffffdd;"></div>
    </div>
    <button id="action" style="
    position:fixed;right:22px;bottom:48px;padding:19px;
    border:0;border-radius:16px;background:#D83F30;color:white;
    font-weight:bold;font-size:15px;z-index:10;">
    ARABAYA BİN
    </button>
    <div style="
    position:fixed;top:15px;left:15px;color:white;
    font:bold 17px Arial;text-shadow:1px 2px 4px black;z-index:10;">
    OPEN WORLD MOBILE
    </div>`;

    document.body.appendChild(ui);

    const joystick=document.getElementById("joystick");
    const stick=document.getElementById("stick");

    function move(e){
        const r=joystick.getBoundingClientRect();
        let x=e.clientX-(r.left+r.width/2);
        let y=e.clientY-(r.top+r.height/2);
        const len=Math.hypot(x,y);
        const scale=len>38?38/len:1;
        joyX=x*scale/38;
        joyY=y*scale/38;
        stick.style.left=(35+joyX*38)+"px";
        stick.style.top=(35+joyY*38)+"px";
    }

    function reset(){
        joyX=0;
        joyY=0;
        stick.style.left="35px";
        stick.style.top="35px";
    }

    joystick.addEventListener("pointerdown",e=>{
        joystick.setPointerCapture(e.pointerId);
        move(e);
    });
    joystick.addEventListener("pointermove",e=>{
        if(e.buttons) move(e);
    });
    joystick.addEventListener("pointerup",reset);
    joystick.addEventListener("pointercancel",reset);

    document.getElementById("action").onclick=()=>{
        driving=!driving;

        if(driving){
            player.setEnabled(false);
            carSpeed=0;
            document.getElementById("action").textContent="ARABADAN İN";
        }else{
            player.setEnabled(true);
            player.position.x=car.position.x+3;
            player.position.z=car.position.z;
            document.getElementById("action").textContent="ARABAYA BİN";
        }
    };

    window.addEventListener("keydown",e=>keys[e.key.toLowerCase()]=true);
    window.addEventListener("keyup",e=>keys[e.key.toLowerCase()]=false);
}

let keys={};

function createGame(){
    scene=new BABYLON.Scene(engine);
    scene.clearColor=new BABYLON.Color4(0.53,0.75,0.92,1);

    const light=new BABYLON.HemisphericLight(
        "sun",new BABYLON.Vector3(0,1,0),scene
    );
    light.intensity=0.95;

    const sun=new BABYLON.DirectionalLight(
        "sunLight",new BABYLON.Vector3(-0.5,-1,0.5),scene
    );
    sun.intensity=0.5;

    createCity();
    createPlayer();
    createCar();

    camera=new BABYLON.FreeCamera(
        "camera",new BABYLON.Vector3(0,6,-9),scene
    );
    camera.inputs.clear();

    setupControls();

    scene.onBeforeRenderObservable.add(()=>{
        const dt=Math.min(engine.getDeltaTime()/1000,0.05);

        const forward=-joyY+
            (keys["w"]||keys["arrowup"]?1:0)-
            (keys["s"]||keys["arrowdown"]?1:0);

        const side=joyX+
            (keys["d"]||keys["arrowright"]?1:0)-
            (keys["a"]||keys["arrowleft"]?1:0);

        if(driving){
            carSpeed+=forward*12*dt;
            carSpeed*=0.985;
            carSpeed=Math.max(-7,Math.min(22,carSpeed));

            angle+=side*1.4*dt*(carSpeed>=0?1:-1);
            car.rotation.y=angle;

            car.position.x+=Math.sin(angle)*carSpeed*dt;
            car.position.z+=Math.cos(angle)*carSpeed*dt;
        }else{
            angle+=side*2*dt;
            player.rotation.y=angle;

            player.position.x+=Math.sin(angle)*forward*7*dt;
            player.position.z+=Math.cos(angle)*forward*7*dt;
        }

        const target=driving?car.position:player.position;

        const desired=new BABYLON.Vector3(
            target.x-Math.sin(angle)*9,
            6,
            target.z-Math.cos(angle)*9
        );

        camera.position=BABYLON.Vector3.Lerp(
            camera.position,desired,0.09
        );

        camera.setTarget(new BABYLON.Vector3(
            target.x,target.y+1.3,target.z
        ));
    });

    return scene;
}

scene=createGame();

engine.runRenderLoop(()=>{
    scene.render();
});

window.addEventListener("resize",()=>engine.resize());
