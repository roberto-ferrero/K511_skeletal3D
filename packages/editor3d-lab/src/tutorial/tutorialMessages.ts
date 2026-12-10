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
      editor: {
        title: "Get to know the editor",
        description:
          "A short tour of the interface: header, library, viewport, inspector and timeline. No files needed.",
        chapters: ["Header", "Library", "Viewport", "Inspector", "Timeline"],
        steps: {
          welcome:
            "Welcome to the 3D editor. You can come back to the guided tutorials from $t(tutorial.menu) at any time.",
          saveProject:
            "$t(projectFile.save) downloads the whole project (scene, library, animations and models) as one file.",
          openProject:
            "$t(projectFile.open) replaces the current project with a saved file. Undo brings the previous one back.",
          undo: "$t(undo) and $t(redo) step through your changes. Ctrl + Z works too.",
          addPrimitive:
            "Let's create something to work with: $t(addPrimitive) adds a box to the library and places a first copy in the scene.",
          library:
            "The $t(library) holds the assets: models, primitives and assemblies. Double-click one to edit it inside.",
          instances:
            "Instances lists the copies placed in the scene. The box is selected; Ctrl + click adds more to the selection.",
          viewport:
            "The $t(viewport) shows the scene in 3D. Drag to orbit, right button to pan and the wheel to zoom.",
          rotate:
            "The gizmo has three tools. $t(rotate) turns the selected object; the W, E and R keys switch tools.",
          move: "$t(translate) moves it along each axis. Drag the arrows of the gizmo.",
          frameSelection:
            "$t(frameSelection) centres the camera on the selected object (key F).",
          transform:
            "The $t(inspector) shows the properties of the selection. Here we type Scale 0.5 on each axis and the box becomes half its size.",
          animations:
            "$t(animation.collection) lists the animations of the scene or of the asset you are editing. Inside a rigged asset you switch between editing the skeleton and Pose to animate it.",
          addToTimeline:
            "$t(animation.addSelection) adds the box to the scene animation: it gets its own row in the timeline.",
          addPosition:
            "The row's + chooses what to animate. Add position: it gets a first keyframe at 0 s with the current value.",
          addRotation: "Add rotation as well, so the box can turn.",
          expandTracks:
            "Expand the box to see a row per property, with its value and its keyframes. Position, rotation and scale each hold x, y and z in one row.",
          keyEnd:
            "Move the playhead to 1 s, add a keyframe to position with value 1, 0, 0 and another to rotation with 0, 90, 0 (degrees). The diamonds appear on each row.",
          play: "Back to 0 s and press play: the box slides and turns between the two keyframes.",
          end: "That's the tour. Continue with “From pieces to animated character” to build and animate a character.",
        },
      },
      pulir: {
        title: "Polish the animation",
        description:
          "Continues the character's wave: Insert Pose, CUBICSPLINE curves and events in the timeline.",
        chapters: [
          "Starting point",
          "Insert Pose",
          "CUBICSPLINE curves",
          "Events",
        ],
        steps: {
          intro:
            "We have rebuilt the result of “From pieces to animated character”: the character with its 11-bone rig and the Wave animation, open in the timeline.",
          autoKeyOff:
            "Turn $t(animation.autoKey) off: posing a bone is then only a preview and records nothing.",
          poseHead:
            "Select head, move the playhead to 0.5 s and tilt the head: Z rotation 15°.",
          insertPose:
            "$t(animation.insertPose) records every bone at the playhead in one go: each bone gets its row in the timeline with a keyframe at 0.5 s.",
          headTrack:
            "Expand head to see its rotation track and the keyframe Insert Pose has just recorded.",
          armTrack: "Now collapse head and expand the arm, upper_arm.L.",
          selectKey:
            "Select the arm's first keyframe. The bar above shows its time and the interpolation of the segment that starts there.",
          spline:
            "Choose CUBICSPLINE, glTF's smooth curve: it passes through every keyframe with a tangent at each one. Without tangents of its own they are automatic.",
          tangent:
            "Its outgoing tangent (one number per component, units per second) sets how the arm leaves this keyframe: 0, 0, 0, 0 makes it start from rest. Empty means automatic.",
          splineDown:
            "The segment that lowers the arm, from the 0.5 s keyframe, also CUBICSPLINE. A GLB that already brings CUBICSPLINE keeps its keys and tangents when imported.",
          saveAnimation: "Save the animation.",
          play: "Back to 0 s and play: the arm accelerates and brakes smoothly.",
          family:
            "Events live in the timeline too. Pause and create an event family, Gestures, with the + on the Events row.",
          cue: "Move the playhead to 0.5 s, expand Events and add a cue to Gestures: the event fires each time the animation crosses it.",
          cueLabel:
            "Name it: pico (peak). Its label and an optional JSON payload are edited in the bar above.",
          saveEvents: "Save the animation with its event.",
          addRule:
            "$t(events.add) creates a rule for this asset: when the object is clicked, play Wave.",
          rule: 'The rule\'s event list now includes the timeline event: “"Wave" reaches «pico»”. Rules can react to it, play or stop animations.',
          saveAsset:
            "$t(saveAsset) stores the pose, the curves, the event and the rule.",
          end: "Place this asset in the scene and press $t(events.test): click it to wave, and the last event shows «pico» as the arm passes its peak.",
        },
      },
      piezas: {
        title: "From pieces to animated character",
        description:
          "Import a character cut into pieces, build its 11-bone rig and animate an arm.",
        animationName: "Wave",
        chapters: [
          "Import the pieces",
          "Select the pieces",
          "New Assembly3D",
          "Rig",
          "Animation",
        ],
        steps: {
          import: "Press $t(importGlb) to bring a model into the library.",
          chooseFile:
            "Choose character-piezas.glb. It is the character cut into 11 pieces, each with its pivot at the joint.",
          openModel:
            "Double-click the model to edit its pieces. They appear in the instances panel.",
          selectPieces:
            "The first piece is already selected. Ctrl + click adds the other ten to the selection.",
          extract:
            'Press $t(extract.toAssembly, {"count": 11}). It creates a new Assembly3D in the library with the 11 pieces, without touching the original.',
          openAssembly:
            "Double-click the new Assembly3D in the library to enter it.",
          createRig:
            "Press $t(rig.create). A rig is the skeleton that moves the pieces.",
          rootBone:
            "$t(rig.add) creates the first bone: the hips. Give it a name, its origin at the hip joint and a length, then apply.",
          chest:
            "With hips selected, $t(rig.addChild) creates a bone that hangs from it: the chest.",
          head: "Another child, now of the chest: the head.",
          upperArm:
            "Select chest and add the left upper arm, upper_arm.L. Rotating it 180° on X makes it point down.",
          forearm: "The forearm hangs from the upper arm: forearm.L.",
          mirrorArm:
            "Select upper_arm.L and press $t(rig.mirror). It copies the bone and its children to the other side: .L becomes .R.",
          thigh:
            "Select hips and add the left thigh, thigh.L, also pointing down.",
          shin: "The shin hangs from the thigh: shin.L.",
          mirrorLeg:
            "Mirror the leg too with $t(rig.mirror). That makes the 11 bones of the character.",
          bind: "$t(rig.autoBind) joins every piece to its nearest bone. The character is now rigged.",
          newAnimation:
            "Create an animation with the + of the $t(animation.collection) panel and give it a name.",
          pose: "Switch to $t(rig.pose). In this mode you rotate bones instead of shaping them.",
          autoKey:
            "$t(animation.autoKey) is on: every bone you rotate records a keyframe at the playhead.",
          selectArm: "Select the left upper arm, upper_arm.L.",
          keyStart:
            "With the playhead at 0 s, apply the starting rotation: a first keyframe.",
          expandTrack:
            "The timeline now has a track for upper_arm.L with that first keyframe. Expand it to watch the next keyframes being recorded.",
          keyRaise:
            "Move the playhead to 0.5 s and raise the arm: Z rotation −120°. $t(animation.autoKey) records it.",
          keyEnd:
            "At 1 s the arm goes back down: Z rotation 0. That is the third keyframe.",
          saveAnimation: "Save the animation.",
          play: "Go back to 0 s and press play to watch the wave.",
          saveAsset:
            "Finally, $t(saveAsset) stores the rig and the animation in the library.",
        },
      },
      arbol: {
        title: "A tree that sways (skinning)",
        description:
          "Import a tree made of one continuous mesh, give it a three-bone trunk, bind it as a skin and make it sway.",
        animationName: "Sway",
        chapters: [
          "Import the tree",
          "New Assembly3D",
          "Skeleton",
          "Skin",
          "Animation",
        ],
        steps: {
          import: "Press $t(importGlb) to bring a model into the library.",
          chooseFile:
            "Choose tree.glb. It is a single continuous mesh: trunk, branches and leaves, with no skeleton.",
          openModel:
            "Double-click the model to see what it is made of: one mesh element.",
          selectMesh: "Select the tree's mesh.",
          extract:
            'Press $t(extract.toAssembly, {"count": 1}). It creates a new Assembly3D in the library with the mesh, ready for a rig.',
          openAssembly:
            "Double-click the new Assembly3D in the library to enter it.",
          createRig:
            "Press $t(rig.create). This time the skeleton will not move whole pieces: it will bend the mesh.",
          rootBone:
            "$t(rig.add) creates the first bone, the base of the trunk: origin on the ground and 1 m long, up the trunk.",
          middleBone:
            "$t(rig.addChild) adds the middle of the trunk, starting where the first bone ends (1 m up).",
          topBone:
            "A third bone for the top of the tree. The trunk now has a chain of three bones.",
          selectPiece: "Select the tree's mesh in the instances panel.",
          bindSkin:
            "$t(rig.bindSkin) joins the mesh to the whole skeleton. Each vertex gets automatic weights from its distance to the bones, so near a joint it follows both bones and the bend is smooth.",
          newAnimation:
            "Create an animation with the + of the $t(animation.collection) panel and give it a name.",
          pose: "Switch to $t(rig.pose) to rotate the bones.",
          selectBone:
            "Select the middle bone. With $t(animation.autoKey) on, every rotation records a keyframe at the playhead.",
          keyStart:
            "At 0 s lean it 20° on Z. The trunk bends smoothly above the joint instead of breaking.",
          expandTrack:
            "Expand the bone's track in the timeline to watch the next keyframes being recorded.",
          keySway: "At 0.5 s lean it to the other side: Z rotation −20°.",
          keyEnd: "At 1 s back to 20°, so the loop joins up without a jump.",
          saveAnimation: "Save the animation.",
          play: "Go back to 0 s and press play: the tree sways in the wind.",
          saveAsset:
            "$t(saveAsset) stores the rig, the skin and the animation. Export GLB writes it as a real glTF skin.",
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
      editor: {
        title: "Conoce el editor",
        description:
          "Un recorrido corto por la interfaz: cabecera, librería, visor, inspector y timeline. Sin cargar archivos.",
        chapters: ["Cabecera", "Librería", "Visor", "Inspector", "Timeline"],
        steps: {
          welcome:
            "Bienvenido al editor 3D. Desde $t(tutorial.menu) puedes volver a los tutoriales guiados cuando quieras.",
          saveProject:
            "$t(projectFile.save) descarga todo el proyecto (escena, librería, animaciones y modelos) en un solo archivo.",
          openProject:
            "$t(projectFile.open) sustituye el proyecto actual por un archivo guardado. Deshacer recupera el anterior.",
          undo: "$t(undo) y $t(redo) recorren tus cambios. También funciona Ctrl + Z.",
          addPrimitive:
            "Creamos algo con lo que trabajar: $t(addPrimitive) añade una caja a la librería y coloca una primera copia en la escena.",
          library:
            "La $t(library) guarda los assets: modelos, primitivas y assemblies. Doble clic en uno para editarlo por dentro.",
          instances:
            "Instancias lista las copias colocadas en la escena. La caja está seleccionada; Ctrl + clic añade más a la selección.",
          viewport:
            "El $t(viewport) muestra la escena en 3D. Arrastra para orbitar, botón derecho para desplazar y rueda para el zoom.",
          rotate:
            "El gizmo tiene tres herramientas. $t(rotate) gira el objeto seleccionado; las teclas W, E y R cambian de herramienta.",
          move: "$t(translate) lo desplaza por cada eje. Arrastra las flechas del gizmo.",
          frameSelection:
            "$t(frameSelection) centra la cámara en el objeto seleccionado (tecla F).",
          transform:
            "El $t(inspector) muestra las propiedades de la selección. Escribimos Escalar 0,5 en cada eje y la caja queda a la mitad de tamaño.",
          animations:
            "$t(animation.collection) lista las animaciones de la escena o del asset que editas. Dentro de un asset con rig cambias entre editar el esqueleto y Pose para animarlo.",
          addToTimeline:
            "$t(animation.addSelection) añade la caja a la animación de la escena: tiene su propia fila en el timeline.",
          addPosition:
            "El + de la fila elige qué animar. Añade la posición: tiene un primer keyframe en 0 s con el valor actual.",
          addRotation:
            "Añade también la rotación, para que la caja pueda girar.",
          expandTracks:
            "Despliega la caja para ver una fila por propiedad, con su valor y sus keyframes. Posición, rotación y escala llevan x, y, z en una sola fila.",
          keyEnd:
            "Lleva el cabezal a 1 s, añade un keyframe a position con valor 1, 0, 0 y otro a rotation con 0, 90, 0 (grados). Los rombos aparecen en cada fila.",
          play: "Vuelve a 0 s y reproduce: la caja se desplaza y gira entre los dos keyframes.",
          end: "Fin del recorrido. Sigue con «De piezas a personaje animado» para montar y animar un personaje.",
        },
      },
      pulir: {
        title: "Pulir la animación",
        description:
          "Sigue con el saludo del personaje: Insertar pose, curvas CUBICSPLINE y eventos en el timeline.",
        chapters: [
          "Punto de partida",
          "Insertar pose",
          "Curvas CUBICSPLINE",
          "Eventos",
        ],
        steps: {
          intro:
            "Hemos rehecho el resultado de «De piezas a personaje animado»: el personaje con su rig de 11 huesos y la animación Saludo, abierta en el timeline.",
          autoKeyOff:
            "Desactiva $t(animation.autoKey): así posar un hueso es solo una vista previa y no graba nada.",
          poseHead:
            "Selecciona head, lleva el cabezal a 0,5 s e inclina la cabeza: rotación Z 15°.",
          insertPose:
            "$t(animation.insertPose) graba de una vez todos los huesos en el cabezal: cada hueso tiene su fila en el timeline con un keyframe en 0,5 s.",
          headTrack:
            "Despliega head para ver su pista de rotación y el keyframe que acaba de grabar Insertar pose.",
          armTrack: "Ahora pliega head y despliega el brazo, upper_arm.L.",
          selectKey:
            "Selecciona el primer keyframe del brazo. La barra de arriba muestra su tiempo y la interpolación del tramo que empieza en él.",
          spline:
            "Elige CUBICSPLINE, la curva suave de glTF: pasa por todos los keyframes con una tangente en cada uno. Si no tienen tangentes propias, son automáticas.",
          tangent:
            "Su tangente de salida (un número por componente, en unidades por segundo) decide cómo sale el brazo de este keyframe: 0, 0, 0, 0 lo hace arrancar desde parado. Vacía es automática.",
          splineDown:
            "El tramo que baja el brazo, desde el keyframe de 0,5 s, también CUBICSPLINE. Un GLB que ya trae CUBICSPLINE conserva sus keyframes y tangentes al importarlo.",
          saveAnimation: "Guarda la animación.",
          play: "Vuelve a 0 s y reproduce: el brazo acelera y frena con suavidad.",
          family:
            "Los eventos también están en el timeline. Pausa y crea una familia de eventos, Gestos, con el + de la fila Eventos.",
          cue: "Lleva el cabezal a 0,5 s, despliega Eventos y añade un evento a Gestos: se dispara cada vez que la animación pasa por él.",
          cueLabel:
            "Ponle nombre: pico. Su etiqueta y un payload JSON opcional se editan en la barra de arriba.",
          saveEvents: "Guarda la animación con su evento.",
          addRule:
            "$t(events.add) crea una regla para este asset: cuando se hace clic en el objeto, reproducir Saludo.",
          rule: 'La lista de eventos de la regla ya incluye el del timeline: «"Saludo" pasa por «pico»». Las reglas pueden reaccionar a él, reproduciendo o parando animaciones.',
          saveAsset:
            "$t(saveAsset) guarda la pose, las curvas, el evento y la regla.",
          end: "Coloca este asset en la escena y pulsa $t(events.test): haz clic para que salude, y el último evento muestra «pico» cuando el brazo pasa por arriba.",
        },
      },
      piezas: {
        title: "De piezas a personaje animado",
        description:
          "Importa un personaje partido en piezas, móntale un rig de 11 huesos y anima un brazo.",
        animationName: "Saludo",
        chapters: [
          "Importar las piezas",
          "Seleccionar las piezas",
          "Nuevo Assembly3D",
          "Rig",
          "Animación",
        ],
        steps: {
          import: "Pulsa $t(importGlb) para traer un modelo a la biblioteca.",
          chooseFile:
            "Elige character-piezas.glb. Es el personaje partido en 11 piezas, cada una con su punto de giro en la articulación.",
          openModel:
            "Haz doble clic en el modelo para editar sus piezas. Aparecen en el panel de instancias.",
          selectPieces:
            "La primera pieza ya está seleccionada. Con Ctrl + clic se añaden las otras diez a la selección.",
          extract:
            'Pulsa $t(extract.toAssembly, {"count": 11}). Crea en la biblioteca un Assembly3D nuevo con las 11 piezas, sin tocar el original.',
          openAssembly:
            "Haz doble clic en el Assembly3D nuevo de la biblioteca para entrar en él.",
          createRig:
            "Pulsa $t(rig.create). El rig es el esqueleto que mueve las piezas.",
          rootBone:
            "$t(rig.add) crea el primer hueso: la cadera (hips). Le damos nombre, el origen en la articulación de la cadera y una longitud, y lo aplicamos.",
          chest:
            "Con hips seleccionado, $t(rig.addChild) crea un hueso que cuelga de él: el pecho (chest).",
          head: "Otro hijo, ahora del pecho: la cabeza (head).",
          upperArm:
            "Selecciona chest y añade el brazo izquierdo, upper_arm.L. Girarlo 180° en X hace que apunte hacia abajo.",
          forearm: "El antebrazo cuelga del brazo: forearm.L.",
          mirrorArm:
            "Selecciona upper_arm.L y pulsa $t(rig.mirror). Copia el hueso y sus hijos al otro lado: .L pasa a .R.",
          thigh:
            "Selecciona hips y añade el muslo izquierdo, thigh.L, también hacia abajo.",
          shin: "La espinilla cuelga del muslo: shin.L.",
          mirrorLeg:
            "Refleja también la pierna con $t(rig.mirror). Ya están los 11 huesos del personaje.",
          bind: "$t(rig.autoBind) une cada pieza a su hueso más cercano. El personaje ya tiene su rig.",
          newAnimation:
            "Crea una animación con el + del panel $t(animation.collection) y ponle nombre.",
          pose: "Pasa a $t(rig.pose). En este modo giras los huesos en vez de darles forma.",
          autoKey:
            "$t(animation.autoKey) está activado: cada hueso que gires graba un keyframe en la posición del cabezal.",
          selectArm: "Selecciona el brazo izquierdo, upper_arm.L.",
          keyStart:
            "Con el cabezal en 0 s, aplica la rotación inicial: primer keyframe.",
          expandTrack:
            "El timeline ya tiene una pista para upper_arm.L con ese primer keyframe. Despliégala para ver cómo se graban los siguientes.",
          keyRaise:
            "Lleva el cabezal a 0,5 s y levanta el brazo: rotación Z −120°. $t(animation.autoKey) lo graba.",
          keyEnd:
            "En 1 s el brazo vuelve a bajar: rotación Z 0. Es el tercer keyframe.",
          saveAnimation: "Guarda la animación.",
          play: "Vuelve a 0 s y pulsa reproducir para ver el saludo.",
          saveAsset:
            "Por último, $t(saveAsset) guarda el rig y la animación en la biblioteca.",
        },
      },
      arbol: {
        title: "Un árbol que se mece (skinning)",
        description:
          "Importa un árbol hecho de una sola malla continua, dale un tronco de tres huesos, vincúlalo como piel y haz que se meza.",
        animationName: "Mecer",
        chapters: [
          "Importar el árbol",
          "Nuevo Assembly3D",
          "Esqueleto",
          "Piel",
          "Animación",
        ],
        steps: {
          import: "Pulsa $t(importGlb) para traer un modelo a la biblioteca.",
          chooseFile:
            "Elige tree.glb. Es una sola malla continua: tronco, ramas y hojas, sin esqueleto.",
          openModel:
            "Haz doble clic en el modelo para ver de qué está hecho: un único elemento de malla.",
          selectMesh: "Selecciona la malla del árbol.",
          extract:
            'Pulsa $t(extract.toAssembly, {"count": 1}). Crea en la biblioteca un Assembly3D nuevo con la malla, listo para un rig.',
          openAssembly:
            "Haz doble clic en el Assembly3D nuevo de la biblioteca para entrar en él.",
          createRig:
            "Pulsa $t(rig.create). Esta vez el esqueleto no moverá piezas enteras: doblará la malla.",
          rootBone:
            "$t(rig.add) crea el primer hueso, la base del tronco: origen en el suelo y 1 m de largo, tronco arriba.",
          middleBone:
            "$t(rig.addChild) añade el centro del tronco, que empieza donde acaba el primero (a 1 m).",
          topBone:
            "Un tercer hueso para la copa. El tronco ya tiene una cadena de tres huesos.",
          selectPiece:
            "Selecciona la malla del árbol en el panel de instancias.",
          bindSkin:
            "$t(rig.bindSkin) une la malla a todo el esqueleto. Cada vértice recibe pesos automáticos según su distancia a los huesos, así que cerca de una articulación sigue a los dos y la curva sale suave.",
          newAnimation:
            "Crea una animación con el + del panel $t(animation.collection) y ponle nombre.",
          pose: "Pasa a $t(rig.pose) para girar los huesos.",
          selectBone:
            "Selecciona el hueso del centro. Con $t(animation.autoKey) activado, cada giro graba un keyframe en la posición del cabezal.",
          keyStart:
            "En 0 s inclínalo 20° en Z. El tronco se curva con suavidad por encima de la articulación en vez de partirse.",
          expandTrack:
            "Despliega la pista del hueso en el timeline para ver cómo se graban los siguientes keyframes.",
          keySway: "En 0,5 s inclínalo al otro lado: rotación Z −20°.",
          keyEnd: "En 1 s vuelve a 20°, para que el bucle enlace sin salto.",
          saveAnimation: "Guarda la animación.",
          play: "Vuelve a 0 s y pulsa reproducir: el árbol se mece con el viento.",
          saveAsset:
            "$t(saveAsset) guarda el rig, la piel y la animación. Exportar GLB lo escribe como un skin glTF de verdad.",
        },
      },
    },
  },
};
