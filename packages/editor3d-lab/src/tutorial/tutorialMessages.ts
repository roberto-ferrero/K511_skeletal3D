/** Texts of the tutorial layer and of each tutorial, in both languages. */
export const tutorialMessages = {
  en: {
    menu: "Tutorials",
    menuLabel: "Guided tutorials",
    menuMeta: "{{steps}} steps · {{chapters}} chapters",
    playing: "Playing tutorial",
    chapter: "Step {{number}} of {{total}} · {{title}}",
    progress: "{{current}} / {{total}}",
    previous: "Previous step",
    next: "Next step",
    autorun: "Autorun",
    autorunHint:
      "Goes on by itself after a short reading time. Untick it to stop.",
    finish: "Finish",
    exit: "Exit tutorial",
    retry: "Retry step",
    working: "Doing it…",
    preparing: "Preparing the step…",
    confirmTitle: "Start “{{title}}”",
    confirmBody:
      "The tutorial starts from an empty project and shows every click for you. Anything you have not saved will be lost. While it plays you can only move between steps or exit.",
    start: "Start tutorial",
    cancel: "Cancel",
    doneTitle: "Tutorial finished",
    doneBody:
      "You can keep working on the result. Press Exit tutorial to get the interface back.",
    missingFile:
      "{{file}} is not in the Object library folder. Copy it there, or point K511_OBJECT_LIBRARY at the folder and restart npm run dev.",
    noLibrary:
      "The Object library folder is not reachable. Run the editor with npm run dev, and keep the folder next to _Repos or set K511_OBJECT_LIBRARY.",
    targetMissing:
      "This step cannot find “{{target}}” in the interface. The app may have changed and this tutorial needs updating.",
    failed: "The tutorial stopped: {{error}}",
    picker: {
      title: "Open",
      folder: "Folder",
      name: "Name",
      type: "Type",
      typeGlb: "GLB model",
      fileName: "File name:",
      filter: "GLB models (*.glb)",
      open: "Open",
      cancel: "Cancel",
    },
    tutorials: {
      interfaz: {
        title: "The interface and the asset types",
        description:
          "A tour of the panels with three assets of different types: a primitive, a lamp made of pieces and a fish with a skeleton.",
        chapters: [
          "Header",
          "Library and asset types",
          "Scene",
          "Inside an asset",
          "Timeline",
        ],
        steps: {
          welcome:
            "Welcome to the 3D editor. The guided tutorials are always in $t(tutorial.menu).",
          project:
            "$t(projectFile.save) downloads the whole project (scene, library, animations and models) as one file; $t(projectFile.open) brings it back.",
          undo: "$t(undo) and $t(redo) step through your changes. Ctrl + Z works too.",
          addPrimitive:
            "The $t(library) holds the assets. $t(addPrimitive) adds a box to it and places a first copy in the scene.",
          importLamp: "$t(importGlb) brings a 3D model into the library.",
          chooseLamp:
            "Choose lamp.glb: a desk lamp made of four solid pieces, with no skeleton.",
          importFish: "Import another model.",
          chooseFish:
            "Choose fish.glb: a fish made of one mesh with a skeleton and three animations inside.",
          assetTypes:
            "Each asset has a type and its icon shows it. MeshObject: static meshes, like the box and the lamp. Assembly3D: an asset built from copies of other assets. RiggedAssembly: an asset with a skeleton, rigid when each piece follows one bone whole (built here) or skinning when the bones bend one continuous mesh (like the fish).",
          instances:
            "Instances lists the copies placed in the scene, the instances. The library holds each asset once; the scene can hold many copies of it.",
          inspector:
            "The $t(inspector) shows the properties of the selection. The three copies were at the origin: we set the lamp's Position X to −1.5 and the box's to 1.5.",
          viewport:
            "The $t(viewport) shows the scene in 3D: drag to orbit, right button to pan, wheel to zoom. $t(frameAll) fits everything in view.",
          tools:
            "The gizmo has three tools, $t(translate), $t(rotate) and $t(scale) (keys W, E, R), to change the selected object by hand.",
          openFish:
            "Double-click an asset in the library to edit it inside. The fish opens alone, with its own instances, animations and timeline.",
          assetType:
            "Inside an asset the inspector shows its type: RiggedAssembly · skinning, with the skeleton imported from the GLB.",
          animations:
            "$t(animation.collection) lists the asset's animations: the fish brings Nadar, Nadar rápido and Girar (swim, swim fast, turn). Every copy of the fish can play them.",
          timeline:
            "The timeline below shows the selected animation: one row per bone with its keyframes. Play it.",
          back: "$t(closeDraft) leaves the asset and returns to the scene.",
          sceneTimeline:
            "The scene has its own timeline. In it you move the copies and choose which animation each one plays and when.",
          end: "That's the tour. Continue with “Rigid rig: a desk lamp”.",
        },
      },
      rigido: {
        title: "Rigid rig: a desk lamp",
        description:
          "Build a four-bone skeleton for a lamp made of solid pieces, bind each piece to its bone, pose it and animate a nod.",
        asset: "Desk lamp",
        animation: "Nod",
        chapters: [
          "An asset for rigid rigging",
          "Skeleton",
          "Pose",
          "Animation",
        ],
        steps: {
          import: "Press $t(importGlb).",
          chooseFile:
            "Choose lamp.glb. It is ideal for a rigid rig: four solid pieces that never bend, each with its origin (its pivot) right at the joint it turns around.",
          openModel:
            "Double-click the lamp to see its pieces: base, lower_arm, upper_arm and head.",
          selectPieces:
            "The base is already selected. Ctrl + click adds the other three pieces.",
          extract:
            'Press $t(extract.toAssembly, {"count": 4}). It creates an Assembly3D with the four pieces, the kind of asset that can have a rig.',
          openAssembly:
            "Double-click the new Assembly3D in the library to enter it.",
          rename: "Give it a clear name in $t(assetName).",
          createRig:
            "Press $t(rig.create). In a rigid rig each piece will follow one bone whole, like the parts of a robot.",
          baseBone:
            "$t(rig.add) creates the first bone, the base: at the ground and pointing up.",
          lowerBone:
            "$t(rig.addChild) hangs a bone from the selected one: the lower arm, from the base's joint (0.12 m up). Bones are measured from their parent.",
          upperBone:
            "The upper arm starts at the top of the lower one. Turning it 90° on X makes it point forward.",
          headBone:
            "The head hangs from the end of the upper arm and points down (another 90° on X).",
          bind: "$t(rig.autoBind) binds each piece to the bone that starts at its pivot. The lamp is rigged.",
          pose: "Switch to $t(rig.pose) to rotate the bones instead of shaping them.",
          leanArm:
            "Select lower_arm and tilt it 25° on X: everything that hangs from it moves with it, rigidly.",
          raiseArm:
            "Select upper_arm and bend it −30° on X: only the head follows it.",
          resetPose:
            "Without an animation open, posing is only a preview. $t(rig.reset) puts the lamp back at rest.",
          newAnimation:
            "Create an animation with the + of $t(animation.collection) and give it a name.",
          selectHead:
            "Select head. $t(animation.autoKey) is on: every rotation records a keyframe at the playhead.",
          keyStart: "At 0 s, rotation X 0: the first keyframe.",
          expandTrack:
            "Expand the head's track in the timeline to see the keyframes being recorded.",
          keyNod: "At 0.5 s the head nods: X 40°.",
          keyEnd: "At 1 s it comes back: X 0.",
          saveAnimation: "Save the animation.",
          play: "Back to 0 s and play: the lamp nods.",
          saveAsset:
            "$t(saveAsset) stores the rig and the animation in the library.",
        },
      },
      piel: {
        title: "Skinning rig: the fish",
        description:
          "Give the fish (one continuous mesh) a four-bone spine and bind it as a skin, so the bones bend its body.",
        asset: "Fish",
        chapters: ["The fish", "Spine", "Skin", "Try it"],
        steps: {
          import: "Press $t(importGlb).",
          chooseFile:
            "Choose fish-mesh.glb: the fish as a single continuous mesh, with no skeleton. A body that must bend, not move in pieces, needs skinning.",
          openModel: "Double-click the model: it has one mesh element.",
          extract:
            'Select the mesh and press $t(extract.toAssembly, {"count": 1}): an Assembly3D with the fish, ready for a rig.',
          openAssembly:
            "Double-click the new Assembly3D in the library to enter it.",
          rename: "Call it Fish in $t(assetName).",
          createRig: "Press $t(rig.create).",
          headBone:
            "The first bone is the head. Bones grow along their Y, so −90° on X makes it point towards the tail; its origin is at the nose, 0.6 m up.",
          bodyBone:
            "$t(rig.addChild) continues the spine: body, starting where the head ends.",
          tailBone: "Then the tail.",
          finBone: "And the tail fin. The spine has four bones.",
          selectMesh: "Select the fish's mesh in the instances panel.",
          bindSkin:
            "$t(rig.bindSkin) binds the mesh to the whole skeleton. Each vertex gets automatic weights from its distance to the bones: near a joint it follows both, so the body bends smoothly.",
          topView:
            "Look from above: the Y of the orientation gizmo. The fish will bend sideways, as it does when it swims.",
          pose: "Switch to $t(rig.pose) to try it.",
          bendTail:
            "Select tail and turn it 30° on Z: the back of the body curves.",
          bendFin: "Turn fin 35° as well: the bend carries on to the tip.",
          resetPose:
            "The pose is only a preview: $t(rig.reset) straightens the fish again.",
          saveAsset: "$t(saveAsset) stores the skeleton and the skin.",
        },
      },
      pez: {
        title: "The fish swims and jumps",
        description:
          "Animate the skinned fish with Swim and Jump, then build a scene timeline where it swims, leaps and swims on.",
        swim: "Swim",
        jump: "Jump",
        chapters: ["Swim", "Jump", "Into the scene", "Scene timeline"],
        steps: {
          intro:
            "We have rebuilt the result of “Skinning rig: the fish”: the fish with its four-bone spine bound as a skin.",
          newSwim: "Create the Swim animation and switch to $t(rig.pose).",
          swimTail:
            "Select tail. With $t(animation.autoKey) we record Z 20° at 0 s, −20° at 0.5 s and 20° at 1 s: a sway that loops without a jump.",
          swimFin:
            "The fin sways the other way (−25°, 25°, −25°), so the body moves like a wave.",
          swimTrack: "Expand fin in the timeline: its three keyframes.",
          saveSwim: "Save Swim.",
          newJump: "Create a second animation, Jump.",
          jumpBody:
            "Select body and arch it on X: 0 at 0 s, −20° at 0.5 s, 0 at 1 s.",
          jumpTail: "The tail arches more: −30° at 0.5 s.",
          saveJump: "Save Jump.",
          saveAsset:
            "$t(saveAsset): the fish now carries its two animations to every copy.",
          back: "$t(closeDraft).",
          removeModel:
            "The scene still has the fish-mesh model we started from. Select it and $t(deleteSelection).",
          place:
            "Select Fish in the library and $t(placeSelected): a copy of the rigged fish in the scene.",
          duration: "The scene's timeline lasts 1 s. Make it 4 s.",
          addToTimeline:
            "With the fish selected, $t(animation.addSelection): it gets a row in the scene's timeline.",
          addChannels:
            "With the row's + add two properties: animation (which of its clips it plays) and position.",
          expand: "Expand the fish to see both rows.",
          keyStart:
            "At 0 s: position 0, 0, −2 and animation Swim. A clip plays from its keyframe until the next one, looping.",
          keyTakeOff:
            "At 1.5 s the fish reaches 0, 0, 0 and the animation changes to Jump.",
          keyPeak: "At 2 s it is in the air: position 0, 1.2, 0.6.",
          keyLand:
            "At 2.5 s it is back in the water at 0, 0, 1.2 and swims again: animation Swim.",
          keyEnd: "At 4 s it has swum on to 0, 0, 3.",
          saveScene: "Save the scene's animation.",
          play: "Back to 0 s and play: the fish swims, leaps and swims on.",
        },
      },
      zorro: {
        title: "The fox chases the butterfly",
        description:
          "Two animated models from the library: the fox gets a looping Jump, a closed path becomes the route, and the scene's timeline makes the fox run after the butterfly and jump now and then.",
        fox: "Fox",
        butterfly: "Butterfly",
        route: "Route",
        jump: "Jump",
        chapters: [
          "The models",
          "Jump",
          "The route",
          "The scene",
          "Scene timeline",
        ],
        steps: {
          importFox:
            "$t(importGlb) and choose the fox. It comes with one clip, Take 001: running.",
          importButterfly:
            "Import the butterfly too. Its clip is a looping flutter.",
          nameButterfly:
            "Open the butterfly, call it Butterfly and $t(saveAsset).",
          openFox: "Open the fox, call it Fox and look at it from the side.",
          newJump:
            "Create the Jump animation and switch to $t(rig.pose). With $t(animation.autoKey) every change records a keyframe.",
          crouch:
            "At 0 s it crouches: front legs back, hind legs forward, body level. Each bone turns on Z; the root (_rootJoint) stays on the ground.",
          takeOff:
            "At 0.25 s it takes off: nose up, legs stretched, the root rises.",
          apex: "At 0.5 s it is at the top, stretched out, its tail high.",
          landing:
            "At 0.75 s it comes down nose first, front legs reaching for the ground.",
          loop: "At 1 s the crouch again: the clip ends as it starts, so it loops.",
          saveJump: "Save Jump.",
          saveFox: "$t(saveAsset) and go back to the scene.",
          addPath:
            "$t(path.addPath): a path with one point, open for editing. Call it Route.",
          firstPoint: "Select its point and move it to 6, 0, 0.",
          morePoints:
            "$t(path.add) three times: 0, 0, −4 · −6, 0, 0 · 0, 0, 4.",
          close:
            "$t(path.closed) joins the last point to the first, and $t(path.smoothAll) rounds it into an oval.",
          savePath: "$t(saveAsset) and go back to the scene.",
          foxScale:
            "The fox model is huge: name its copy Fox and scale it 0.05 (about 1.4 m).",
          butterflyScale:
            "The butterfly is tiny: name it Butterfly and scale it 5.",
          routeName:
            "Name the path's copy Route: that is the name the timeline shows.",
          duration: "The scene's timeline lasts 1 s. Make it 10 s.",
          addFox:
            "Add the fox to the timeline with four properties: animation, path, progress and forward.",
          foxStart:
            "At 0 s: path Route, forward −X (where its head points), animation Take 001 and progress 0.",
          foxEnd: "At 10 s, progress 0.94: almost a whole lap.",
          foxJumps:
            "Jump at 3 s and at 6.5 s, and Take 001 again one second later. Then fold the fox.",
          addButterfly:
            "Add the butterfly with the same properties and position as well.",
          butterflyStart:
            "At 0 s: path Route, forward +Z, its Animation, progress 0.06 (just ahead of the fox) and position 0, 1, 0: one metre up.",
          butterflyFlight:
            "Its height goes up and down every 2.5 s, and at 10 s its progress reaches 1.",
          saveScene: "Save the scene's animation.",
          play: "Back to 0 s and play: the fox runs after the butterfly and jumps twice.",
          saveProject:
            "$t(projectFile.save) keeps it all in one file; $t(projectFile.open) brings it back.",
        },
      },
    },
  },
  es: {
    menu: "Tutoriales",
    menuLabel: "Tutoriales guiados",
    menuMeta: "{{steps}} pasos · {{chapters}} capítulos",
    playing: "Reproduciendo tutorial",
    chapter: "Paso {{number}} de {{total}} · {{title}}",
    progress: "{{current}} / {{total}}",
    previous: "Paso anterior",
    next: "Paso siguiente",
    autorun: "Autorun",
    autorunHint:
      "Avanza solo tras un breve tiempo de lectura. Desmárcalo para parar.",
    finish: "Terminar",
    exit: "Salir del tutorial",
    retry: "Reintentar paso",
    working: "Haciéndolo…",
    preparing: "Preparando el paso…",
    confirmTitle: "Empezar «{{title}}»",
    confirmBody:
      "El tutorial empieza con un proyecto vacío y hace cada clic por ti. Lo que no hayas guardado se perderá. Mientras se reproduce solo puedes cambiar de paso o salir.",
    start: "Empezar tutorial",
    cancel: "Cancelar",
    doneTitle: "Tutorial terminado",
    doneBody:
      "Puedes seguir trabajando con el resultado. Pulsa Salir del tutorial para recuperar la interfaz.",
    missingFile:
      "{{file}} no está en la carpeta Object library. Cópialo allí, o indica la carpeta con K511_OBJECT_LIBRARY y reinicia npm run dev.",
    noLibrary:
      "No se puede acceder a la carpeta Object library. Abre el editor con npm run dev y deja la carpeta junto a _Repos o define K511_OBJECT_LIBRARY.",
    targetMissing:
      "Este paso no encuentra «{{target}}» en la interfaz. Puede que la app haya cambiado y el tutorial necesite actualizarse.",
    failed: "El tutorial se ha detenido: {{error}}",
    picker: {
      title: "Abrir",
      folder: "Carpeta",
      name: "Nombre",
      type: "Tipo",
      typeGlb: "Modelo GLB",
      fileName: "Nombre de archivo:",
      filter: "Modelos GLB (*.glb)",
      open: "Abrir",
      cancel: "Cancelar",
    },
    tutorials: {
      interfaz: {
        title: "La interfaz y los tipos de asset",
        description:
          "Un recorrido por los paneles con tres assets de tipos distintos: una primitiva, un flexo hecho de piezas y un pez con esqueleto.",
        chapters: [
          "Cabecera",
          "Librería y tipos de asset",
          "Escena",
          "Dentro de un asset",
          "Timeline",
        ],
        steps: {
          welcome:
            "Bienvenido al editor 3D. Los tutoriales guiados están siempre en $t(tutorial.menu).",
          project:
            "$t(projectFile.save) descarga el proyecto entero (escena, librería, animaciones y modelos) en un archivo; $t(projectFile.open) lo recupera.",
          undo: "$t(undo) y $t(redo) recorren tus cambios. También funciona Ctrl + Z.",
          addPrimitive:
            "La $t(library) guarda los assets. $t(addPrimitive) añade una caja y coloca una primera copia en la escena.",
          importLamp: "$t(importGlb) trae un modelo 3D a la librería.",
          chooseLamp:
            "Elige lamp.glb: un flexo hecho de cuatro piezas rígidas, sin esqueleto.",
          importFish: "Importa otro modelo.",
          chooseFish:
            "Elige fish.glb: un pez hecho de una sola malla, con esqueleto y tres animaciones dentro.",
          assetTypes:
            "Cada asset tiene un tipo y su icono lo indica. MeshObject: mallas estáticas, como la caja y el flexo. Assembly3D: un asset hecho con copias de otros assets. RiggedAssembly: un asset con esqueleto, rígido cuando cada pieza sigue entera a un hueso (se monta aquí) o skinning cuando los huesos doblan una malla continua (como el pez).",
          instances:
            "Instancias lista las copias colocadas en la escena. La librería guarda cada asset una vez; la escena puede tener muchas copias suyas.",
          inspector:
            "El $t(inspector) muestra las propiedades de la selección. Las tres copias estaban en el origen: ponemos la Posición X del flexo en −1,5 y la de la caja en 1,5.",
          viewport:
            "El $t(viewport) muestra la escena en 3D: arrastra para orbitar, botón derecho para desplazar y rueda para el zoom. $t(frameAll) lo encaja todo en la vista.",
          tools:
            "El gizmo tiene tres herramientas, $t(translate), $t(rotate) y $t(scale) (teclas W, E, R), para cambiar a mano el objeto seleccionado.",
          openFish:
            "Doble clic en un asset de la librería para editarlo por dentro. El pez se abre solo, con sus propias instancias, animaciones y timeline.",
          assetType:
            "Dentro de un asset el inspector muestra su tipo: RiggedAssembly · skinning, con el esqueleto importado del GLB.",
          animations:
            "$t(animation.collection) lista las animaciones del asset: el pez trae Nadar, Nadar rápido y Girar. Cualquier copia del pez puede reproducirlas.",
          timeline:
            "El timeline de abajo muestra la animación seleccionada: una fila por hueso con sus keyframes. Reprodúcela.",
          back: "$t(closeDraft) sale del asset y vuelve a la escena.",
          sceneTimeline:
            "La escena tiene su propio timeline. En él mueves las copias y eliges qué animación reproduce cada una y cuándo.",
          end: "Fin del recorrido. Sigue con «Rig rígido: un flexo».",
        },
      },
      rigido: {
        title: "Rig rígido: un flexo",
        description:
          "Monta un esqueleto de cuatro huesos para un flexo hecho de piezas rígidas, une cada pieza a su hueso, pósalo y anima un asentimiento.",
        asset: "Flexo",
        animation: "Asentir",
        chapters: [
          "Un asset para rig rígido",
          "Esqueleto",
          "Pose",
          "Animación",
        ],
        steps: {
          import: "Pulsa $t(importGlb).",
          chooseFile:
            "Elige lamp.glb. Es ideal para un rig rígido: cuatro piezas sólidas que nunca se doblan, cada una con su origen (su punto de giro) justo en la articulación sobre la que gira.",
          openModel:
            "Doble clic en el flexo para ver sus piezas: base, lower_arm, upper_arm y head.",
          selectPieces:
            "La base ya está seleccionada. Con Ctrl + clic se añaden las otras tres.",
          extract:
            'Pulsa $t(extract.toAssembly, {"count": 4}). Crea un Assembly3D con las cuatro piezas, el tipo de asset que puede tener rig.',
          openAssembly:
            "Doble clic en el Assembly3D nuevo de la librería para entrar en él.",
          rename: "Ponle un nombre claro en $t(assetName).",
          createRig:
            "Pulsa $t(rig.create). En un rig rígido cada pieza seguirá entera a un hueso, como las partes de un robot.",
          baseBone:
            "$t(rig.add) crea el primer hueso, la base: en el suelo y apuntando hacia arriba.",
          lowerBone:
            "$t(rig.addChild) cuelga un hueso del seleccionado: el brazo inferior, desde la articulación de la base (a 0,12 m). Los huesos se miden desde su padre.",
          upperBone:
            "El brazo superior empieza al final del inferior. Girarlo 90° en X hace que apunte hacia delante.",
          headBone:
            "La cabeza cuelga del final del brazo superior y apunta hacia abajo (otros 90° en X).",
          bind: "$t(rig.autoBind) une cada pieza al hueso que empieza en su punto de giro. El flexo ya tiene rig.",
          pose: "Pasa a $t(rig.pose) para girar los huesos en vez de darles forma.",
          leanArm:
            "Selecciona lower_arm e inclínalo 25° en X: todo lo que cuelga de él se mueve con él, rígido.",
          raiseArm:
            "Selecciona upper_arm y dóblalo −30° en X: solo la cabeza lo sigue.",
          resetPose:
            "Sin una animación abierta, posar es solo una vista previa. $t(rig.reset) devuelve el flexo al reposo.",
          newAnimation:
            "Crea una animación con el + de $t(animation.collection) y ponle nombre.",
          selectHead:
            "Selecciona head. $t(animation.autoKey) está activado: cada giro graba un keyframe en la posición del cabezal.",
          keyStart: "En 0 s, rotación X 0: el primer keyframe.",
          expandTrack:
            "Despliega la pista de la cabeza en el timeline para ver cómo se graban los keyframes.",
          keyNod: "En 0,5 s la cabeza asiente: X 40°.",
          keyEnd: "En 1 s vuelve: X 0.",
          saveAnimation: "Guarda la animación.",
          play: "Vuelve a 0 s y reproduce: el flexo asiente.",
          saveAsset:
            "$t(saveAsset) guarda el rig y la animación en la librería.",
        },
      },
      piel: {
        title: "Rig con skinning: el pez",
        description:
          "Dale al pez (una malla continua) una columna de cuatro huesos y vincúlalo como piel, para que los huesos doblen su cuerpo.",
        asset: "Pez",
        chapters: ["El pez", "Columna", "Piel", "Probarlo"],
        steps: {
          import: "Pulsa $t(importGlb).",
          chooseFile:
            "Elige fish-mesh.glb: el pez como una sola malla continua, sin esqueleto. Un cuerpo que tiene que doblarse, no moverse a piezas, necesita skinning.",
          openModel:
            "Doble clic en el modelo: tiene un único elemento de malla.",
          extract:
            'Selecciona la malla y pulsa $t(extract.toAssembly, {"count": 1}): un Assembly3D con el pez, listo para un rig.',
          openAssembly:
            "Doble clic en el Assembly3D nuevo de la librería para entrar en él.",
          rename: "Llámalo Pez en $t(assetName).",
          createRig: "Pulsa $t(rig.create).",
          headBone:
            "El primer hueso es la cabeza. Los huesos crecen a lo largo de su Y, así que −90° en X lo hace apuntar hacia la cola; su origen está en el morro, a 0,6 m de altura.",
          bodyBone:
            "$t(rig.addChild) continúa la columna: body, que empieza donde acaba la cabeza.",
          tailBone: "Luego la cola, tail.",
          finBone: "Y la aleta, fin. La columna tiene cuatro huesos.",
          selectMesh: "Selecciona la malla del pez en el panel de instancias.",
          bindSkin:
            "$t(rig.bindSkin) une la malla a todo el esqueleto. Cada vértice recibe pesos automáticos según su distancia a los huesos: cerca de una articulación sigue a los dos, así que el cuerpo se dobla con suavidad.",
          topView:
            "Míralo desde arriba: la Y del gizmo de orientación. El pez se doblará de lado, como cuando nada.",
          pose: "Pasa a $t(rig.pose) para probarlo.",
          bendTail:
            "Selecciona tail y gíralo 30° en Z: la parte trasera del cuerpo se curva.",
          bendFin: "Gira también fin 35°: la curva sigue hasta la punta.",
          resetPose:
            "La pose es solo una vista previa: $t(rig.reset) endereza otra vez el pez.",
          saveAsset: "$t(saveAsset) guarda el esqueleto y la piel.",
        },
      },
      pez: {
        title: "El pez nada y salta",
        description:
          "Anima el pez con skinning con Nadar y Saltar, y monta un timeline de escena donde nada, salta y sigue nadando.",
        swim: "Nadar",
        jump: "Saltar",
        chapters: ["Nadar", "Saltar", "A la escena", "Timeline de escena"],
        steps: {
          intro:
            "Hemos rehecho el resultado de «Rig con skinning: el pez»: el pez con su columna de cuatro huesos vinculada como piel.",
          newSwim: "Crea la animación Nadar y pasa a $t(rig.pose).",
          swimTail:
            "Selecciona tail. Con $t(animation.autoKey) grabamos Z 20° en 0 s, −20° en 0,5 s y 20° en 1 s: un vaivén que enlaza en bucle sin salto.",
          swimFin:
            "La aleta se mueve al revés (−25°, 25°, −25°), así el cuerpo ondula.",
          swimTrack: "Despliega fin en el timeline: sus tres keyframes.",
          saveSwim: "Guarda Nadar.",
          newJump: "Crea una segunda animación, Saltar.",
          jumpBody:
            "Selecciona body y arquéalo en X: 0 en 0 s, −20° en 0,5 s, 0 en 1 s.",
          jumpTail: "La cola se arquea más: −30° en 0,5 s.",
          saveJump: "Guarda Saltar.",
          saveAsset:
            "$t(saveAsset): el pez lleva ya sus dos animaciones a todas sus copias.",
          back: "$t(closeDraft).",
          removeModel:
            "En la escena sigue el modelo fish-mesh del que partimos. Selecciónalo y pulsa $t(deleteSelection).",
          place:
            "Selecciona Pez en la librería y pulsa $t(placeSelected): una copia del pez con rig en la escena.",
          duration: "El timeline de la escena dura 1 s. Ponlo en 4 s.",
          addToTimeline:
            "Con el pez seleccionado, $t(animation.addSelection): tiene su fila en el timeline de la escena.",
          addChannels:
            "Con el + de la fila añade dos propiedades: animation (cuál de sus animaciones reproduce) y position.",
          expand: "Despliega el pez para ver las dos filas.",
          keyStart:
            "En 0 s: posición 0, 0, −2 y animación Nadar. Una animación suena desde su keyframe hasta el siguiente, en bucle.",
          keyTakeOff:
            "En 1,5 s el pez llega a 0, 0, 0 y la animación cambia a Saltar.",
          keyPeak: "En 2 s está en el aire: posición 0, 1.2, 0.6.",
          keyLand:
            "En 2,5 s vuelve al agua en 0, 0, 1.2 y nada otra vez: animación Nadar.",
          keyEnd: "En 4 s ha nadado hasta 0, 0, 3.",
          saveScene: "Guarda la animación de la escena.",
          play: "Vuelve a 0 s y reproduce: el pez nada, salta y sigue nadando.",
        },
      },
      zorro: {
        title: "El zorro persigue a la mariposa",
        description:
          "Dos modelos animados de la librería: el zorro gana un Saltar en bucle, un path cerrado hace de recorrido y el timeline de la escena hace que el zorro corra tras la mariposa y salte de vez en cuando.",
        fox: "Zorro",
        butterfly: "Mariposa",
        route: "Recorrido",
        jump: "Saltar",
        chapters: [
          "Los modelos",
          "Saltar",
          "El recorrido",
          "La escena",
          "Timeline de escena",
        ],
        steps: {
          importFox:
            "$t(importGlb) y elige el zorro. Trae un solo clip, Take 001: correr.",
          importButterfly:
            "Importa también la mariposa. Su clip es un aleteo en bucle.",
          nameButterfly: "Abre la mariposa, llámala Mariposa y $t(saveAsset).",
          openFox: "Abre el zorro, llámalo Zorro y míralo de lado.",
          newJump:
            "Crea la animación Saltar y pasa a $t(rig.pose). Con $t(animation.autoKey) cada cambio graba un keyframe.",
          crouch:
            "En 0 s se agacha: patas delanteras atrás, traseras adelante, cuerpo recto. Cada hueso gira en Z; la raíz (_rootJoint) sigue en el suelo.",
          takeOff:
            "En 0,25 s despega: hocico arriba, patas estiradas y la raíz sube.",
          apex: "En 0,5 s está en lo más alto, estirado y con la cola alta.",
          landing:
            "En 0,75 s baja de morro, con las patas delanteras buscando el suelo.",
          loop: "En 1 s, otra vez agachado: el clip acaba como empieza y encadena en bucle.",
          saveJump: "Guarda Saltar.",
          saveFox: "$t(saveAsset) y vuelve a la escena.",
          addPath:
            "$t(path.addPath): un path con un punto, abierto para editarlo. Llámalo Recorrido.",
          firstPoint: "Selecciona su punto y llévalo a 6, 0, 0.",
          morePoints: "$t(path.add) tres veces: 0, 0, −4 · −6, 0, 0 · 0, 0, 4.",
          close:
            "$t(path.closed) une el último punto con el primero y $t(path.smoothAll) lo redondea en un óvalo.",
          savePath: "$t(saveAsset) y vuelve a la escena.",
          foxScale:
            "El modelo del zorro es enorme: llama Zorro a su copia y escálala a 0,05 (unos 1,4 m).",
          butterflyScale:
            "La mariposa es diminuta: llámala Mariposa y escálala a 5.",
          routeName:
            "Llama Recorrido a la copia del path: es el nombre que muestra el timeline.",
          duration: "El timeline de la escena dura 1 s. Ponlo a 10 s.",
          addFox:
            "Añade el zorro al timeline con cuatro propiedades: animation, path, progress y forward.",
          foxStart:
            "En 0 s: path Recorrido, forward −X (hacia donde mira su cabeza), animation Take 001 y progress 0.",
          foxEnd: "En 10 s, progress 0,94: casi una vuelta entera.",
          foxJumps:
            "Saltar en 3 s y en 6,5 s, y otra vez Take 001 un segundo después. Después pliega el zorro.",
          addButterfly:
            "Añade la mariposa con las mismas propiedades y además position.",
          butterflyStart:
            "En 0 s: path Recorrido, forward +Z, su Animation, progress 0,06 (justo delante del zorro) y position 0, 1, 0: a un metro de altura.",
          butterflyFlight:
            "Su altura sube y baja cada 2,5 s, y en 10 s su progress llega a 1.",
          saveScene: "Guarda la animación de la escena.",
          play: "Vuelve a 0 s y reproduce: el zorro corre tras la mariposa y salta dos veces.",
          saveProject:
            "$t(projectFile.save) lo guarda todo en un archivo; $t(projectFile.open) lo recupera.",
        },
      },
    },
  },
};
