/**
 * Panel help (the ⓘ button in each panel header). Each topic is a list of
 * pages; a page with `assetTypes` also lists the asset types with their icons.
 */
type HelpPage = { title: string; body: string[]; assetTypes?: boolean };
type HelpTopic = { title: string; pages: HelpPage[] };
type HelpMessages = {
  open: string;
  dialog: string;
  page: string;
  previous: string;
  next: string;
  close: string;
  types: Record<
    "mesh" | "assembly" | "rigid" | "skinned",
    {
      name: string;
      text: string;
    }
  >;
  topics: Record<
    "library" | "instances" | "viewport" | "inspector" | "timeline",
    HelpTopic
  >;
};

const en: HelpMessages = {
  open: "Help: {{panel}}",
  dialog: "Help · {{panel}}",
  page: "{{page}} of {{count}}",
  previous: "Previous",
  next: "Next",
  close: "Close",
  types: {
    mesh: {
      name: "MeshObject",
      text: "One mesh: geometry and materials, made of parts. Extract parts into new assets with Ctrl/Cmd + click.",
    },
    assembly: {
      name: "Assembly3D",
      text: "A group of copies of other assets, placed and animated together.",
    },
    rigid: {
      name: "RiggedAssembly · rigid",
      text: "An assembly with a rig built in the editor: each piece moves whole with its bone. You can add bones and IK chains.",
    },
    skinned: {
      name: "RiggedAssembly · skinning",
      text: "Imported from a GLB with its skeleton: the bones deform the mesh by vertex weights. It is posed and animated, its structure stays as imported.",
    },
  },
  topics: {
    library: {
      title: "Asset library",
      pages: [
        {
          title: "What the library holds",
          body: [
            "The library keeps the project's assets. An asset is a reusable definition: what you place in the scene are copies (instances) that follow the asset when it is saved.",
            "The preview at the top shows the selected asset. Double-click an asset to edit it; drag it to the viewport to place a copy, or onto a folder to move it.",
          ],
        },
        {
          title: "Asset types",
          body: ["Each asset shows the icon of its type:"],
          assetTypes: true,
        },
        {
          title: "Buttons",
          body: [
            "+ Add primitive: a new box, sphere or other basic MeshObject.",
            "Import GLB: brings in a model with its materials, skeleton and animations. The GLB file is kept as it is.",
            "New folder and Rename organize the library. Place selected adds a copy of the selected asset to what you are editing.",
          ],
        },
      ],
    },
    instances: {
      title: "Instances",
      pages: [
        {
          title: "The hierarchy",
          body: [
            "Instances lists what the scene or the open asset contains, as a tree. Each row is a copy of a library asset, or a part of an imported model.",
            "Click to select, Ctrl/Cmd + click to select several. Double-click enters an asset or isolates a mesh; double-click empty viewport space to go back one level.",
          ],
        },
        {
          title: "Imported models",
          body: [
            "In an imported model the tree shows its groups, meshes and bones as they come in the GLB. Bones are edited in the Inspector's Rig panel, meshes in Imported component.",
          ],
        },
      ],
    },
    viewport: {
      title: "Viewport",
      pages: [
        {
          title: "Navigating",
          body: [
            "Drag to orbit, right-drag to pan and use the wheel to zoom. F or Frame selection centres the selection; Frame all shows everything.",
            "The axes gizmo in the corner turns the view to look along an axis.",
          ],
        },
        {
          title: "Editing",
          body: [
            "Move, Rotate and Scale (W, E, R) choose the gizmo for the selection. Esc cancels a drag.",
            "Delete (Delete key) removes the selected instances, or the selected parts while editing a MeshObject, which always keeps one. Undo restores them.",
            "The path above the view (Library / asset / part) shows what you are editing; click a step to go back to it. The Item tab on the side shows the selection's numbers.",
          ],
        },
      ],
    },
    inspector: {
      title: "Inspector",
      pages: [
        {
          title: "Asset definition",
          body: [
            "Shows the type and name of the asset you are editing. Save Asset publishes the changes to every copy; Discard drops them; Back to scene leaves the asset.",
          ],
        },
        {
          title: "Animations and events",
          body: [
            "Animations lists the asset's clips: create, duplicate, rename, delete and choose the default one. The open clip is edited in the timeline.",
            "Events holds rules: when something happens (a click, a clip ends, a timeline event), play or stop an animation. They run with Test scene.",
          ],
        },
        {
          title: "Rig",
          body: [
            "Skeleton edits the bones' rest; Pose poses them over the open animation. Select a bone in the tree or the viewport and set its FK rotation.",
            "A rigid rig (built here) also creates bones, binds pieces and makes IK chains. A skinning rig (imported) keeps its structure.",
          ],
        },
      ],
    },
    timeline: {
      title: "Timeline",
      pages: [
        {
          title: "Playing and keys",
          body: [
            "Play, the time field and the ruler move the playhead. Each row is an object and its animated properties; diamonds are keyframes.",
            "Position, rotation and scale are one row each, with x, y and z together (rotation in degrees). On a frame with a keyframe of the selected object, the viewport gizmos edit that keyframe.",
            "Click a key to select it and change its time, value and interpolation in the bar above. Show selection in timeline adds the selected object.",
            "The shaded part of the ruler is the timeline's duration. Drag the bracket at its end to change it: it cannot be shorter than the last keyframe, and dragging past the right edge keeps extending it.",
          ],
        },
        {
          title: "Posing",
          body: [
            "With Auto-key on, every pose change records a key at the playhead. Insert pose keys all the bones at once; Copy, Paste and Paste mirrored reuse a pose.",
            "The interpolation picker sets the curve of a segment. CUBICSPLINE adds editable tangents.",
          ],
        },
        {
          title: "Events and saving",
          body: [
            "The Eventos group holds event families and their cues; rules can react to them.",
            "The disk button saves the animation into the asset and the arrow discards the changes. Save Asset publishes them.",
          ],
        },
      ],
    },
  },
};

const es: HelpMessages = {
  open: "Ayuda: {{panel}}",
  dialog: "Ayuda · {{panel}}",
  page: "{{page}} de {{count}}",
  previous: "Anterior",
  next: "Siguiente",
  close: "Cerrar",
  types: {
    mesh: {
      name: "MeshObject",
      text: "Una malla: geometría y materiales, hecha de partes. Con Ctrl/Cmd + clic puedes sacar partes a assets nuevos.",
    },
    assembly: {
      name: "Assembly3D",
      text: "Un grupo de copias de otros assets, colocadas y animadas juntas.",
    },
    rigid: {
      name: "RiggedAssembly · rígido",
      text: "Un assembly con un rig creado en el editor: cada pieza se mueve entera con su hueso. Puedes añadir huesos y cadenas IK.",
    },
    skinned: {
      name: "RiggedAssembly · skinning",
      text: "Importado de un GLB con su esqueleto: los huesos deforman la malla por pesos de vértice. Se posa y se anima; su estructura queda como se importó.",
    },
  },
  topics: {
    library: {
      title: "Librería de assets",
      pages: [
        {
          title: "Qué guarda la librería",
          body: [
            "La librería guarda los assets del proyecto. Un asset es una definición reutilizable: lo que colocas en la escena son copias (instancias) que siguen al asset cuando lo guardas.",
            "La vista previa de arriba muestra el asset seleccionado. Doble clic en un asset para editarlo; arrástralo al visor para colocar una copia, o sobre una carpeta para moverlo.",
          ],
        },
        {
          title: "Tipos de asset",
          body: ["Cada asset muestra el icono de su tipo:"],
          assetTypes: true,
        },
        {
          title: "Botones",
          body: [
            "+ Añadir primitiva: un MeshObject básico nuevo, como una caja o una esfera.",
            "Importar GLB: trae un modelo con sus materiales, esqueleto y animaciones. El archivo GLB se conserva tal cual.",
            "Nueva carpeta y Renombrar ordenan la librería. Colocar selección añade una copia del asset seleccionado a lo que estás editando.",
          ],
        },
      ],
    },
    instances: {
      title: "Instancias",
      pages: [
        {
          title: "La jerarquía",
          body: [
            "Instancias muestra en árbol lo que contiene la escena o el asset abierto. Cada fila es una copia de un asset de la librería, o una parte de un modelo importado.",
            "Clic para seleccionar, Ctrl/Cmd + clic para seleccionar varias. Doble clic entra en un asset o aísla una malla; doble clic en el visor vacío vuelve un nivel atrás.",
          ],
        },
        {
          title: "Modelos importados",
          body: [
            "En un modelo importado el árbol muestra sus grupos, mallas y huesos tal como vienen en el GLB. Los huesos se editan en el panel Rig del Inspector, y las mallas en Componente importado.",
          ],
        },
      ],
    },
    viewport: {
      title: "Visor",
      pages: [
        {
          title: "Moverse por la escena",
          body: [
            "Arrastra para orbitar, arrastra con el botón derecho para desplazar y usa la rueda para el zoom. F o Encuadrar selección centra la selección; Encuadrar todo lo muestra todo.",
            "El gizmo de ejes de la esquina gira la vista para mirar a lo largo de un eje.",
          ],
        },
        {
          title: "Editar",
          body: [
            "Mover, Rotar y Escalar (W, E, R) eligen el gizmo de la selección. Esc cancela un arrastre.",
            "Eliminar (tecla Supr) quita las instancias seleccionadas, o las partes seleccionadas al editar un MeshObject, que siempre conserva una. Deshacer las recupera.",
            "La ruta sobre la vista (Librería / asset / parte) indica qué estás editando; pulsa un paso para volver a él. La pestaña Item del lateral muestra los números de la selección.",
          ],
        },
      ],
    },
    inspector: {
      title: "Inspector",
      pages: [
        {
          title: "Definición del asset",
          body: [
            "Muestra el tipo y el nombre del asset que editas. Guardar asset publica los cambios en todas sus copias; Descartar los deshace; Volver a escena sale del asset.",
          ],
        },
        {
          title: "Animaciones y eventos",
          body: [
            "Animaciones lista los clips del asset: crear, duplicar, renombrar, borrar y elegir el de por defecto. El clip abierto se edita en el timeline.",
            "Eventos guarda reglas: cuando pasa algo (un clic, termina un clip, un evento del timeline), reproducir o parar una animación. Se ejecutan con Probar escena.",
          ],
        },
        {
          title: "Rig",
          body: [
            "Esqueleto edita el reposo de los huesos; Pose los posa sobre la animación abierta. Selecciona un hueso en el árbol o en el visor y ajusta su rotación FK.",
            "Un rig rígido (creado aquí) además crea huesos, vincula piezas y hace cadenas IK. Un rig con skinning (importado) mantiene su estructura.",
          ],
        },
      ],
    },
    timeline: {
      title: "Timeline",
      pages: [
        {
          title: "Reproducir y keyframes",
          body: [
            "Reproducir, el campo de tiempo y la regla mueven el cabezal. Cada fila es un objeto y sus propiedades animadas; los rombos son keyframes.",
            "Posición, rotación y escala son una fila cada una, con x, y, z juntos (la rotación en grados). En un frame con un keyframe del objeto seleccionado, los gizmos del visor editan ese keyframe.",
            "Pulsa un keyframe para seleccionarlo y cambiar su tiempo, valor e interpolación en la barra de arriba. Mostrar selección en timeline añade el objeto seleccionado.",
            "La parte sombreada de la regla es la duración del timeline. Arrastra el corchete del final para cambiarla: no puede quedar antes del último keyframe, y si lo llevas más allá del borde derecho sigue ampliándose.",
          ],
        },
        {
          title: "Posar",
          body: [
            "Con Auto-key, cada cambio de pose graba un keyframe en el cabezal. Insertar pose graba todos los huesos a la vez; Copiar, Pegar y Pegar en espejo reutilizan una pose.",
            "El selector de interpolación fija la curva de un tramo. CUBICSPLINE añade tangentes editables.",
          ],
        },
        {
          title: "Eventos y guardar",
          body: [
            "El grupo Eventos guarda familias de eventos y sus eventos; las reglas pueden reaccionar a ellos.",
            "El botón del disco guarda la animación en el asset y la flecha descarta los cambios. Guardar asset los publica.",
          ],
        },
      ],
    },
  },
};

export const helpMessages = { en, es };
export type HelpTopicId = keyof HelpMessages["topics"];
