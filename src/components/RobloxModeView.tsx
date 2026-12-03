import { useMemo, useRef, useState } from 'react';
import {
  Gamepad2,
  Sparkles,
  Wrench,
  Ticket,
  Search,
  Copy,
  Check,
  ArrowLeft,
  BookOpen,
  Plus,
  Type as TypeIcon,
  ShieldAlert,
} from 'lucide-react';

type SectionTab = 'facts' | 'tricks' | 'codes';

interface RobloxFact {
  id: string;
  category: 'Historia' | 'Juegos' | 'Récords' | 'Curiosidades';
  title: string;
  body: string;
}

interface RobloxTrick {
  id: string;
  game: 'DOORS' | 'Construye un Barco' | 'MM2' | 'Brookhaven' | 'Blox Fruits' | 'Obbys';
  title: string;
  steps: string;
}

interface GameCode {
  id: string;
  game: 'DOORS' | 'Construye un Barco' | 'MM2' | 'Blox Fruits' | 'Arsenal';
  code: string;
  reward: string;
  note: string;
}

interface StoryChapter {
  number: number;
  title: string;
  paragraphs: string[];
}

const ROBLOX_FACTS: RobloxFact[] = [
  {
    id: 'f1',
    category: 'Historia',
    title: 'Antes se llamaba DynaBlocks (2004)',
    body: 'David Baszucki y Erik Cassel lanzaron las primeras pruebas internas en 2004 bajo el nombre DynaBlocks. En 2005 lo cambiaron a Roblox (unión de "Robots" y "Blocks") porque sonaba más fácil de recordar.',
  },
  {
    id: 'f2',
    category: 'Historia',
    title: 'El famoso sonido "OOF" no nació en Roblox',
    body: 'El mítico efecto al caer o morir provenía del juego Messiah (2000), compuesto por Joey Kuras. En 2022 fue reemplazado oficialmente por un sonido nuevo de "Deh" por temas de licencia.',
  },
  {
    id: 'f3',
    category: 'Historia',
    title: 'Los Tix (Tickets) se daban solo por entrar cada día',
    body: 'Hasta abril de 2016 existían los Tix junto a los Robux: recibías 10 Tix diarios simplemente por iniciar sesión y podías cambiarlos por Robux en la bolsa interna llamada Trade Currency.',
  },
  {
    id: 'f4',
    category: 'Curiosidades',
    title: 'La cabeza redonda clásica es un cilindro modificado',
    body: 'Aunque parece una esfera suave, el diseño original del avatar R6 está hecho de piezas tipo ladrillo con un bisel especial que recuerda a los bloques físicos de juguete.',
  },
  {
    id: 'f5',
    category: 'Juegos',
    title: 'DOORS fue creado por solo dos desarrolladores principales',
    body: 'Lightning_Splash y Redibles construyeron prácticamente todo el hotel original de DOORS, diseñando la música adaptativa, las luces parpadeantes y el comportamiento de cada entidad.',
  },
  {
    id: 'f6',
    category: 'Juegos',
    title: 'Las habitaciones A-000 a A-1000 en DOORS son un homenaje',
    body: 'La zona secreta "The Rooms" detrás de la puerta 60 es un tributo oficial al juego clásico "Rooms" de nicorocks5555, con la linterna recargable por batería de mano.',
  },
  {
    id: 'f7',
    category: 'Juegos',
    title: 'Build a Boat for Treasure empezó como un proyecto pequeño en 2016',
    body: 'Chillz Studios lanzó el juego en 2016 y la comunidad descubrió que el motor de físicas permite construir aviones, mechas gigantes, calculadoras y máquinas voladoras sin usar ni un solo bote.',
  },
  {
    id: 'f8',
    category: 'Juegos',
    title: 'Murder Mystery 2 lleva más de una década activo',
    body: 'Nikilis lanzó MM2 en 2014 inspirado en un modo clásico de Garry’s Mod. Hoy sigue siendo uno de los títulos con economía de cuchillos y armas más longeva de la plataforma.',
  },
  {
    id: 'f9',
    category: 'Récords',
    title: 'Brookhaven superó los 50 mil millones de visitas',
    body: 'Wolfpaq lanzó Brookhaven RP en 2020 con un mapa ligero sin pantallas de carga complejas; esa simplicidad lo llevó a romper récords históricos de jugadores simultáneos.',
  },
  {
    id: 'f10',
    category: 'Récords',
    title: 'Blox Fruits supera frecuentemente el millón de jugadores activos',
    body: 'Cada gran actualización de Blox Fruits ha llegado a saturar los servidores centrales de Roblox, acumulando decenas de miles de millones de visitas.',
  },
  {
    id: 'f11',
    category: 'Curiosidades',
    title: 'Existía el modo "Guest" (Invitado) sin cuenta',
    body: 'Hasta 2017 podías entrar a jugar sin registrarte como Guest 1234, usando la clásica gorra negra con el logo de Roblox y sin poder escribir libremente en el chat.',
  },
  {
    id: 'f12',
    category: 'Curiosidades',
    title: 'El primer sombrero de Domino Crown cuesta una fortuna',
    body: 'Los objetos "Limited" originales de 2007–2010 como Dominus Empyreus o Domino Crown alcanzan valores equivalentes a cientos de miles o millones de Robux entre coleccionistas.',
  },
  {
    id: 'f13',
    category: 'Historia',
    title: 'Builder’s Club (BC, TBC, OBC) fue el predecesor de Premium',
    body: 'Antes de Roblox Premium existían tres cascos de obra: amarillo (BC), naranja/rojo (TBC) y negro dorado (OBC), cada uno con Robux diarios y más espacios de grupo.',
  },
  {
    id: 'f14',
    category: 'Juegos',
    title: 'En MM2, el cuchillo tiene hitbox retrasada por ping',
    body: 'Los jugadores veteranos lanzan el cuchillo ligeramente delante de la dirección en la que corre el objetivo para compensar la latencia de red del servidor.',
  },
  {
    id: 'f15',
    category: 'Curiosidades',
    title: 'La cuenta #1 oficial es "Roblox" (y #2 era Erik Cassel)',
    body: 'Las cuentas con ID más bajo del sistema pertenecen a los fundadores y cuentas de prueba de 2006 como Admin, John Doe y Jane Doe.',
  },
  {
    id: 'f16',
    category: 'Curiosidades',
    title: 'Los Egg Hunts anuales escondían huevos por decenas de juegos',
    body: 'Desde 2008 hasta 2020, Roblox organizaba búsquedas gigantes de huevos coleccionables que otorgaban sombreros exclusivos gratuitos para tu avatar.',
  },
  {
    id: 'f17',
    category: 'Juegos',
    title: 'El mapa de Crossroads sigue siendo icónico desde 2006',
    body: 'Crossroads contenía el castillo negro, el trampolín, la torre de francotirador y las 4 armas clásicas: espada Linked Sword, lanzacohetes, tirachinas y superball.',
  },
  {
    id: 'f18',
    category: 'Récords',
    title: 'Adopt Me fue el primer juego en pasar 30 mil millones de visitas',
    body: 'Su sistema de intercambio de mascotas neón y mega-neón provocó caídas memorables de los servidores globales en múltiples actualizaciones de fin de semana.',
  },
];

const ROBLOX_TRICKS: RobloxTrick[] = [
  {
    id: 't1',
    game: 'DOORS',
    title: 'Escucha a Screech antes de mirar (y usa el sonido 3D)',
    steps: 'Cuando estás en una habitación oscura, espera el susurro "Psst!". No gires la cámara al azar: sube el volumen para oír de qué lado viene y gira rápido hacia sus ojos blancos para cancelar el ataque.',
  },
  {
    id: 't2',
    game: 'DOORS',
    title: 'Detectar a Dupe en las puertas numeradas',
    steps: 'Mira siempre el número de la puerta anterior antes de avanzar, o acércate pegado a la puerta falsa sin abrirla: si oyes un gruñido bajo detrás de ella, es Dupe. Si la placa está borrosa, Guiding Light suele iluminar el número real tras esperar un poco.',
  },
  {
    id: 't3',
    game: 'DOORS',
    title: 'Puerta 50 (Figure): agacharse + ruta por la alfombra',
    steps: 'En la biblioteca, mantente agachado todo el tiempo para no hacer ruido. Camina por los bordes de la alfombra y evita quedarte atrapado en esquinas estrechas; al recoger el papel y los 8 libros, usa la mesa central para rodear a Figure sin entrar en pánico.',
  },
  {
    id: 't4',
    game: 'DOORS',
    title: 'Sobrevivir a Ambush con el truco de entrar y salir del armario',
    steps: 'Ambush rebota entre 2 y 6 veces. Entra al armario justo cuando su estática sea fuerte, sal en cuanto pase el rugido para evitar que Hide te eche, y vuelve a entrar cuando escuches que regresa.',
  },
  {
    id: 't5',
    game: 'Construye un Barco',
    title: 'Motor volador clásico con bisagra (Hinge) + bloque de pegamento',
    steps: 'Coloca un bloque base, párate encima, pon una bisagra (Hinge) pegada a tus pies apuntando hacia adelante y borra la silla inferior. Al saltar y moverte, el avatar flota y puedes cruzar todas las fases sin tocar el agua.',
  },
  {
    id: 't6',
    game: 'Construye un Barco',
    title: 'Truco de los imanes (Magnet Glitch) para farmear oro rápido',
    steps: 'Une dos imanes opuestos con un asiento y un bloque de mantequilla (Butter Block) sobre una rueda o bisagra. Ajusta la orientación con la herramienta de rotación para generar empuje continuo hacia el cofre final.',
  },
  {
    id: 't7',
    game: 'Construye un Barco',
    title: 'Usar portales para teletransportarse directo al cofre',
    steps: 'Lleva un portal azul dentro de un cohete o avión rápido hasta el final del río y déjalo anclado cerca de la cascada del tesoro. El otro portal en tu base te permitirá enviar bloques o amigos en 1 segundo.',
  },
  {
    id: 't8',
    game: 'MM2',
    title: 'Técnica de "Wall-Bang" visual con cámara en tercera persona',
    steps: 'Gira la cámara en ángulo cercano a las esquinas sin sacar el cuerpo del personaje para ver quién viene por el pasillo o quién saca primero el cuchillo sin exponerte.',
  },
  {
    id: 't9',
    game: 'MM2',
    title: 'Lanzamiento predictivo (Lead Throw) como Asesino',
    steps: 'Si el Sheriff corre de lado, no apuntes directo a su torso: apunta medio cuerpo por delante de su trayectoria. Usa el salto + giro rápido para sorprender cuando esté recargando la pistola.',
  },
  {
    id: 't10',
    game: 'Brookhaven',
    title: 'Bóveda secreta detrás de la piscina y túnel del banco',
    steps: 'En varias casas estándar hay paredes falsas detrás de armarios o cuadros; además, en el banco puedes usar la tarjeta verde y colocar dinamita en la bóveda o escapar por el pasadizo tras los respiraderos.',
  },
  {
    id: 't11',
    game: 'Blox Fruits',
    title: 'Server Hop para jefes y frutas rápidas',
    steps: 'Después de derrotar a un jefe importante (como Vice Admiral, Smoke Admiral o Darkbeard), cambia de servidor desde el selector para reaparecer en otro con el jefe vivo sin esperar el cooldown completo.',
  },
  {
    id: 't12',
    game: 'Obbys',
    title: 'Wall-Hop y Corner Clip mecánicos en física R6',
    steps: 'En juegos con avatar R6, saltar pegado a la unión de dos bloques de pared mientras giras rápidamente la cámara 45°–90° (Shift Lock) permite impulsarte verticalmente en muros que parecen lisos.',
  },
];

const GAME_CODES: GameCode[] = [
  {
    id: 'c1',
    game: 'DOORS',
    code: 'FOUR',
    reward: 'Perillas (Knobs) + Revivir de celebración',
    note: 'Canjear en la tienda del lobby (Shop → Enter Code)',
  },
  {
    id: 'c2',
    game: 'DOORS',
    code: 'SCREECHSUCKS',
    reward: '50 Knobs extra',
    note: 'Código clásico de DOORS (algunos códigos rotan tras parches)',
  },
  {
    id: 'c3',
    game: 'DOORS',
    code: '500MVisits',
    reward: '100 Knobs + 1 Revive',
    note: 'Código conmemorativo de visitas en DOORS',
  },
  {
    id: 'c4',
    game: 'Construye un Barco',
    code: 'chillthrill709 was here',
    reward: 'Bloque secreto + recompensa especial',
    note: 'Escribir exactamente con espacios en Ajustes → Redeem Code',
  },
  {
    id: 'c5',
    game: 'Construye un Barco',
    code: '=D',
    reward: '5 de Oro gratis',
    note: 'Código clásico siempre recordado en Build a Boat',
  },
  {
    id: 'c6',
    game: 'Construye un Barco',
    code: '=P',
    reward: '5 de Oro gratis',
    note: 'Código clásico en Build a Boat for Treasure',
  },
  {
    id: 'c7',
    game: 'Construye un Barco',
    code: 'hi',
    reward: '5 de Oro gratis',
    note: 'Rápido de canjear en Ajustes',
  },
  {
    id: 'c8',
    game: 'Construye un Barco',
    code: 'Squid Army',
    reward: '22x Bloques de hielo + 22 de oro',
    note: 'Respeta mayúsculas en Squid Army',
  },
  {
    id: 'c9',
    game: 'Construye un Barco',
    code: 'Fuzzy Friend?',
    reward: 'Fuegos artificiales / globos especiales',
    note: 'Incluye el signo de interrogación al final',
  },
  {
    id: 'c10',
    game: 'Construye un Barco',
    code: 'Lurking Legend',
    reward: 'Globos y objetos decorativos',
    note: 'Canjeable en el menú de engranaje',
  },
  {
    id: 'c11',
    game: 'MM2',
    code: 'COMB4T2',
    reward: 'Cuchillo Combat II',
    note: 'Código clásico histórico de MM2 (inventario → Enter Code)',
  },
  {
    id: 'c12',
    game: 'MM2',
    code: 'PR1SM',
    reward: 'Cuchillo Prism',
    note: 'Código legado de creadores',
  },
  {
    id: 'c13',
    game: 'MM2',
    code: 'N30N',
    reward: 'Cuchillo Neon',
    note: 'Código legado clásico de MM2',
  },
  {
    id: 'c14',
    game: 'MM2',
    code: 'INF3CT3D',
    reward: 'Cuchillo Infected',
    note: 'Código legado clásico de MM2',
  },
  {
    id: 'c15',
    game: 'MM2',
    code: 'G003Y',
    reward: 'Cuchillo Goo',
    note: 'Código legado clásico de MM2',
  },
  {
    id: 'c16',
    game: 'MM2',
    code: 'R3PT1L3',
    reward: 'Cuchillo Reptile',
    note: 'Código legado clásico de MM2',
  },
  {
    id: 'c17',
    game: 'Blox Fruits',
    code: 'KITT_RESET',
    reward: 'Reinicio de estadísticas (Stat Reset)',
    note: 'Icono de regalo azul a la izquierda de la pantalla',
  },
  {
    id: 'c18',
    game: 'Blox Fruits',
    code: 'SUB2GAMERROBOT_EXP1',
    reward: '30 minutos de 2x EXP',
    note: 'Ideal para subir de nivel rápido',
  },
  {
    id: 'c19',
    game: 'Blox Fruits',
    code: 'SUB2OFFICIALNOOBIE',
    reward: '20 minutos de 2x EXP',
    note: 'Válido en todos los mares',
  },
  {
    id: 'c20',
    game: 'Blox Fruits',
    code: 'THEGREATACE',
    reward: '20 minutos de 2x EXP',
    note: 'Canjear antes de farmear jefes',
  },
  {
    id: 'c21',
    game: 'Arsenal',
    code: 'EPRIKA',
    reward: 'Locutor de voz Eprika',
    note: 'Botón de pájaro / regalo en el menú principal',
  },
  {
    id: 'c22',
    game: 'Arsenal',
    code: 'FLAMINGO',
    reward: 'Locutor de voz Flamingo',
    note: 'Voz clásica cómica durante partidas',
  },
];

const INITIAL_PEAR_CHAPTERS: StoryChapter[] = [
  {
    number: 1,
    title: 'El origen de Don Perón en el lobby de Crossroads',
    paragraphs: [
      'Todo comenzó en un servidor olvidado de 2008, cuando un jugador distraído dejó caer una pera verde brillante justo en medio del puente de Crossroads mientras intentaba equiparse la espada Linked Sword y un bloque de madera al mismo tiempo. Nadie le prestó atención durante trece años, hasta que una tormenta de lag atravesó el mapa y la pera abrió dos ojos redondos y unas gafas marrones idénticas a las de un programador cansado.',
      '—¿Por qué todos corren hacia la torre con lanzacohetes si nadie ha regado el árbol del centro? —preguntó Don Perón con voz grave, mientras rodaba lentamente sobre la hierba cuadrada del mapa. Un avatar Noob amarillo y azul se detuvo en seco, miró la fruta parlante y solo pudo responder con un salto repetido tres veces.',
      'Aquel día, Don Perón comprendió que el universo de bloques escondía un secreto mucho más grande que los Robux o las coronas Domino: debajo de cada juego existía un sótano invisible hecho de líneas de código olvidadas, tornillos flojos y notas de voz de jugadores que habían olvidado cerrar sesión en 2012.',
    ],
  },
  {
    number: 2,
    title: 'La travesía en un barco hecho con dos sillas y una pera',
    paragraphs: [
      'Decidido a encontrar la Biblioteca de la Pera Suprema, Don Perón viajó hasta el muelle de Construye un Barco para el Tesoro. Allí conoció a Mateo, un ingeniero que llevaba cuatro horas intentando hacer despegar un crucero de 800 bloques de titanio que siempre terminaba girando como una lavadora en la primera cascada.',
      '—Quita todo ese metal —dijo la pera rodando sobre la paleta de construcción—. Dame cuatro bloques de madera húmeda, dos globos rojos, una bisagra torcida y un bloque de mantequilla. Confía en la aerodinámica frutal.',
      'Cuando zarparon, el servidor entero se quedó mirando boquiabierto. Mientras los barcos gigantes se partían contra las rocas del cañón de cristal, el pequeño taburete con una pera encima salió disparado por encima de las nubes, atravesó el escenario de los hongos gigantes, esquivó las bolas de boliche voladoras y aterrizó exactamente frente al cofre dorado... solo para descubrir que dentro no había oro, sino un ticket arrugado con el número "Puerta 001".',
    ],
  },
  {
    number: 3,
    title: 'El susurro en la Puerta 13 del Hotel Infinito',
    paragraphs: [
      'Sin saber cómo, la pera y Mateo aparecieron en la recepción de un hotel silencioso iluminado por lámparas verdes. En el mostrador había una campana oxidada y un cartel escrito a tiza: "No mires atrás cuando escuches un Psst, a menos que seas una fruta con linterna".',
      'Avanzaron puerta tras puerta. En la habitación 13, las luces parpadearon con un zumbido eléctrico que hizo vibrar los tallos de Don Perón. Rush se acercaba a toda velocidad desde el pasillo trasero rompiendo bombillas a su paso. Mateo saltó dentro del armario izquierdo; Don Perón, al ser demasiado redondo para girar el picaporte, rodó velozmente bajo una mesa de caoba y se camufló junto a una lámpara verde fingiendo ser un adorno decorativo de porcelana.',
      'Rush pasó rugiendo como un tren de carga, dejando un rastro de chispas azules. Cuando el silencio regresó, la pera abrió un ojo y encontró tirada en la alfombra una llave de bronce marcada con el número 14 y una pegatina que decía: "Pista 1 de la Pera Cósmica: sigue hasta la Sala 50".',
    ],
  },
  {
    number: 4,
    title: 'El duelo silencioso en la Biblioteca de Figure',
    paragraphs: [
      'Al abrir las pesadas puertas dobles de la habitación 50, el aire olía a papel antiguo y a peligro. En el centro de la gran biblioteca de dos pisos caminaba Figure, dando pasos pesados que hacían temblar cada estantería. Mateo se agachó de inmediato, conteniendo la respiración.',
      'Don Perón rodó suavemente por la alfombra roja buscando los libros brillantes con símbolos ocultos. Cada vez que Figure se acercaba olfateando el aire, la pera se quedaba tan quieta que parecía un pisapapeles olvidado por el bibliotecario. Recogieron el triángulo, el círculo, el pentágono, la X y el cuadrado. Cuando descifraron el candado de cinco dígitos en el piso superior, el clic metálico resonó por toda la sala.',
      'Figure rugió y cargó escaleras arriba, pero la pera lanzó un libro polvoriento hacia la esquina opuesta para distraerlo mientras Mateo abría la salida. Tras cruzar el pasillo de la tienda de Jeff —donde compraron un crucifijo y una botella de jugo de manzana verde—, vieron una puerta lateral que no aparecía en ningún mapa normal: en lugar de número tenía grabado el contorno de una pera gigante.',
    ],
  },
  {
    number: 5,
    title: 'La conspiración del cuchillo de Neón en MM2',
    paragraphs: [
      'Al cruzar esa puerta oculta cayeron directamente en la mansión nocturna de Murder Mystery 2. La partida ya había empezado y el reloj marcaba dos minutos con diez segundos. Un jugador vestido de detective buscaba pistas junto a la chimenea mientras alguien escondido detrás de las cortinas afilaba un cuchillo brillante de color verde esmeralda.',
      '—¡Cuidado, el Sheriff está distraído recogiendo monedas! —susurró Don Perón desde la repisa de los trofeos. Justo cuando el asesino lanzó el cuchillo en diagonal hacia el vestíbulo, la pera rodó por el borde de la mesa, cayó sobre una bandeja de plata y desvió el lanzamiento por tres centímetros exactos.',
      'El arma se clavó en un retrato antiguo del fundador, revelando un pasadizo secreto tras la chimenea. El Sheriff aprovechó el instante para reaccionar, pero en lugar de terminar la ronda, el pasadizo absorbió a Mateo, al Sheriff y a Don Perón hacia una dimensión todavía más extraña: un obby interminable suspendido sobre un océano de estática verde.',
    ],
  },
  {
    number: 6,
    title: 'El Obby de las mil plataformas invisibles',
    paragraphs: [
      'Frente a ellos se extendía un puente hecho de pequeños ladrillos transparentes que solo brillaban durante medio segundo cada diez segundos. Al fondo flotaba una isla con un cartel luminoso: "Si llegas sin caer, conocerás el secreto real de la Pera".',
      'El Sheriff intentó correr rápido y cayó directo al vacío soltando un clásico "OOF!" que rebotó por las nubes cuadradas durante cinco segundos. Mateo aprendió la lección: activó el Shift Lock imaginario, calculó cada salto borde con borde y usó pequeños giros de cámara en las esquinas para ganar impulso en los muros verticales.',
      'Don Perón avanzaba rodando al ritmo exacto de los destellos. En la plataforma 67 —donde alguien había dejado pintado con aerosol "el 67 es un bodrio"— encontraron una placa de presión dorada. Al pisarla juntos, un ascensor de cristal descendió desde el cielo llevando un teclado gigante con solo dos teclas iluminadas: la Z y la M.',
    ],
  },
  {
    number: 7,
    title: 'La ciudad dormida de Brookhaven y el sótano del Banco',
    paragraphs: [
      'El ascensor no subió: bajó cincuenta pisos bajo tierra y abrió sus puertas en mitad de una noche lluviosa en Brookhaven. Todas las casas estaban vacías, las farolas parpadeaban en verde menta y el reloj de la plaza mayor marcaba las 04:04 de la madrugada.',
      'Siguieron unas huellas de semillas brillantes desde la fuente hasta la puerta trasera del banco. Dentro de la cámara acorazada, en lugar de billetes o lingotes, había cientos de computadoras antiguas ejecutando pantallas llenas de decimales de Pi convertidos en mosaicos de píxeles verdes y mensajes en código Morse que repetían sin descanso: "LA PERA RECUERDA TODO".',
      'En el centro de la sala flotaba un cofre sellado con tres cerraduras: una pedía un código Morse, otra pedía el decimal número 314 de Pi, y la tercera pedía el nombre original de Roblox en 2004. Mateo y Don Perón resolvieron las tres en menos de un minuto, y el cofre se abrió liberando un mapa estelar hacia el Tercer Mar.',
    ],
  },
  {
    number: 8,
    title: 'Tormenta de frutas en los mares de Blox Fruits',
    paragraphs: [
      'Emergieron en la cubierta de un galeón que navegaba entre islas flotantes. El viento traía ecos de tambores de guerra y el cielo estaba partido en dos por una aurora esmeralda. Un capitán pirata con sombrero de tres picos les explicó que la "Fruta Pera Mitológica" llevaba siglos desaparecida bajo el remolino central.',
      'Navegaron durante tres días virtuales esquivando Reyes Marinos de treinta metros que rugían bajo las olas cuadradas. Don Perón demostró que podía girar sobre su propio eje a mil revoluciones por minuto, generando un pequeño escudo de viento verde alrededor del timón cada vez que una ola amenazaba con partir el mástil.',
      'Cuando alcanzaron el ojo del remolino, las aguas se abrieron formando una escalera de caracol hecha de prismas de cristal. Descendieron hasta una cámara silenciosa donde reposaba la auténtica Pera Primordial: una esfera luminosa que contenía la memoria de cada partida jamás jugada en el universo.',
    ],
  },
  {
    number: 9,
    title: 'El juicio de las entidades olvidadas',
    paragraphs: [
      'Antes de poder tocar la Pera Primordial, el suelo tembló y aparecieron tres siluetas nacidas de viejos bugs del motor de físicas: el Fantasma del Ping de 9,999 ms, el Titán del Lag Gráfico y el Guardián de las Texturas Rosas y Negras.',
      '—Nadie puede leer la Historia Completa —tronó el Titán del Lag, ralentizando el tiempo hasta que cada paso duraba cuatro segundos—. ¡Todo juego debe terminar tarde o temprano!',
      'Pero Don Perón sacó de su bolsillo el bloque de mantequilla que había guardado desde Construye un Barco, lo lanzó contra los engranajes del Fantasma del Ping, y Mateo usó el CrucifiXio de la tienda de Jeff para congelar las texturas defectuosas en un marco dorado perfecto. El camino quedó libre por fin.',
    ],
  },
  {
    number: 10,
    title: 'La biblioteca de las mil historias interminables',
    paragraphs: [
      'Al tocar la Pera Primordial, no hubo explosión ni pantalla de victoria. En su lugar, las paredes de la cámara se disolvieron en un horizonte infinito lleno de estanterías que se extendían hacia arriba, hacia abajo y hacia los lados como un fractal de Sierpiński sin final.',
      'Cada libro contenía las aventuras de un jugador distinto: el que pasó seis horas construyendo un puente de sillas hasta la luna; la jugadora que venció la Puerta 100 con medio punto de vida y sin linterna; el grupo de amigos que se quedó hablando hasta las tres de la mañana en una casa de Brookhaven solo riéndose de un sombrero gigante.',
      'Don Perón sonrió tras sus gafas marrones. Comprendió entonces por qué la historia debía ser tan larga: porque cada vez que alguien abre una pestaña nueva, prueba un atajo secreto o inventa una locura en un servidor vacío, nace un capítulo nuevo que nadie ha leído todavía.',
    ],
  },
  {
    number: 11,
    title: 'El regreso al navegador verde',
    paragraphs: [
      'Un portal circular de color esmeralda —muy parecido a un icono de navegador reimaginado desde cero— se abrió en mitad de la biblioteca infinita. Mateo ajustó su mochila, miró hacia atrás a los mundos de bloques flotantes y preguntó si tendrían que despedirse.',
      '—¿Despedirnos? ¡Para nada! —respondió Don Perón guiñando un ojo—. Ahora vivimos dentro de cada botón secreto, detrás de cada atajo de teclado y entre los píxeles escondidos de la pantalla. Solo tienes que pulsar una tecla cuando quieras volver a encontrarnos.',
      'Cruzaron el portal juntos mientras miles de luciérnagas digitales iluminaban el camino de vuelta. Pero justo cuando pensaban que la crónica terminaba ahí, una última página en blanco comenzó a escribirse sola al final del libro...',
    ],
  },
  {
    number: 12,
    title: 'El secreto detrás de la última página (que nunca es la última)',
    paragraphs: [
      'En aquella página apareció un mensaje brillante escrito en tinta verde fosforescente: "Gracias por llegar hasta aquí, viajero. Pero la verdadera historia de la Pera no cabe en doce capítulos: si pulsas el botón de abajo, el telar cósmico seguirá escribiendo capítulos nuevos para siempre".',
      'Don Perón se acomodó su sombrero de Explorador, sacó una taza de té caliente con sabor a pera asada y miró al lector directamente a través del cristal del monitor. Mateo probó la tecla telegráfica del rincón, enviando un breve "· — · · —" que significaba: "Seguimos adelante".',
      'Y así fue como descubrieron que las mejores historias no terminan cuando se acaba la tinta, sino cuando tú decides cerrar el libro... o seguir generando capítulos nuevos hasta el infinito y más allá.',
    ],
  },
];

const REALM_LOCATIONS = [
  'el Cañón de Cristal de Construye un Barco',
  'el Pasillo 200 del Hotel Infinito',
  'la Torre del Reloj de Brookhaven',
  'la Isla Esmeralda del Cuarto Mar',
  'la Cúpula de Hielo de los Servidores VIP',
  'el Laberinto de Luces Verdes de The Rooms',
  'la Bóveda Subterránea de MM2',
  'el Mirador Fractal de Crossroads',
];

const ALLIES_OR_FOES = [
  'un ingeniero armado con tres bloques de pegamento',
  'un antiguo Sheriff retirado con pistola de agua láser',
  'un espectro amigable hecho de código Morse',
  'un coleccionista de sombreros Domino perdidos',
  'una bandada de patos geométricos con físicas R6',
  'el Guardián de las Llaves Oxidadas',
];

const ARTIFACTS = [
  'una brújula que apunta al número Pi exacto',
  'un fragmento de la Perla Verde Primordial',
  'un mapa dibujado en una servilleta del lobby',
  'una linterna que nunca pierde batería',
  'el código maestro de la Puerta Secreta',
  'un cristal que traduce suspiros en código Morse',
];

function generateMoreChapters(startNumber: number, count: number): StoryChapter[] {
  const created: StoryChapter[] = [];
  for (let i = 0; i < count; i++) {
    const num = startNumber + i;
    const loc = REALM_LOCATIONS[(num * 3 + 1) % REALM_LOCATIONS.length];
    const ally = ALLIES_OR_FOES[(num * 5 + 2) % ALLIES_OR_FOES.length];
    const art = ARTIFACTS[(num * 7 + 4) % ARTIFACTS.length];

    created.push({
      number: num,
      title: `Crónica #${num}: El misterio en ${loc}`,
      paragraphs: [
        `En el capítulo ${num} de esta interminable odisea, Don Perón y Mateo aterrizaron sin aviso previo en ${loc}. El aire zumbaba con ecos de teclados antiguos y cada baldosa del suelo cambiaba de color según el dígito decimal correspondiente de Pi que brillaba en el horizonte.`,
        `Mientras inspeccionaban el terreno en busca de provisiones, se toparon cara a cara con ${ally}, quien llevaba siglos custodiando ${art}. Lejos de iniciar una batalla innecesaria, la pera cósmica entabló una larga conversación filosófica sobre cómo sobrevivir a las caídas de servidor sin perder el sentido del humor.`,
        `Tras superar tres acertijos mecánicos, reparar un puente roto con apenas cuatro tablas de pino y esquivar por los pelos una trampa de bloques invisibles, lograron obtener la siguiente pista del gran rompecabezas infinito. La leyenda de la Pera crecía un capítulo más, dejando claro que el viaje apenas estaba comenzando.`,
      ],
    });
  }
  return created;
}

export function RobloxModeView() {
  const [activeTab, setActiveTab] = useState<SectionTab>('facts');
  const [search, setSearch] = useState('');
  const [factCategory, setFactCategory] = useState<string>('Todas');
  const [codeGameFilter, setCodeGameFilter] = useState<string>('Todos');
  const [copiedId, setCopiedId] = useState<string | null>(null);

  // Secret Pear Story State
  const [secretOpen, setSecretOpen] = useState(false);
  const [chapters, setChapters] = useState<StoryChapter[]>(INITIAL_PEAR_CHAPTERS);
  const [storyFontSize, setStoryFontSize] = useState<'base' | 'lg' | 'xl'>('lg');
  const [readProgress, setReadProgress] = useState(0);

  const storyScrollRef = useRef<HTMLDivElement | null>(null);
  const chapterRefs = useRef<Record<number, HTMLElement | null>>({});

  const q = search.trim().toLowerCase();

  const filteredFacts = useMemo(() => {
    return ROBLOX_FACTS.filter((f) => {
      if (factCategory !== 'Todas' && f.category !== factCategory) return false;
      if (!q) return true;
      return (
        f.title.toLowerCase().includes(q) ||
        f.body.toLowerCase().includes(q) ||
        f.category.toLowerCase().includes(q)
      );
    });
  }, [factCategory, q]);

  const filteredTricks = useMemo(() => {
    return ROBLOX_TRICKS.filter((t) => {
      if (!q) return true;
      return (
        t.game.toLowerCase().includes(q) ||
        t.title.toLowerCase().includes(q) ||
        t.steps.toLowerCase().includes(q)
      );
    });
  }, [q]);

  const filteredCodes = useMemo(() => {
    return GAME_CODES.filter((c) => {
      if (codeGameFilter !== 'Todos' && c.game !== codeGameFilter) return false;
      if (!q) return true;
      return (
        c.game.toLowerCase().includes(q) ||
        c.code.toLowerCase().includes(q) ||
        c.reward.toLowerCase().includes(q) ||
        c.note.toLowerCase().includes(q)
      );
    });
  }, [codeGameFilter, q]);

  const handleCopyCode = async (id: string, code: string) => {
    try {
      await navigator.clipboard.writeText(code);
      setCopiedId(id);
      window.setTimeout(() => {
        setCopiedId((prev) => (prev === id ? null : prev));
      }, 1800);
    } catch {
      // Clipboard blocked in restricted iframe
    }
  };

  const totalStoryWords = useMemo(() => {
    return chapters.reduce((acc, ch) => {
      const words = ch.paragraphs.join(' ').trim().split(/\s+/).length;
      return acc + words;
    }, 0);
  }, [chapters]);

  const handleStoryScroll = (e: React.UIEvent<HTMLDivElement>) => {
    const el = e.currentTarget;
    const maxScroll = el.scrollHeight - el.clientHeight;
    if (maxScroll <= 0) {
      setReadProgress(100);
      return;
    }
    setReadProgress(Math.min(100, Math.round((el.scrollTop / maxScroll) * 100)));
  };

  const handleExtendStory = (count = 5) => {
    setChapters((prev) => [...prev, ...generateMoreChapters(prev.length + 1, count)]);
  };

  // SECRET STORY VIEW ("La historia de la Pera - LARGAAAAAAAAAAAAAAAAAAA")
  if (secretOpen) {
    const textClass =
      storyFontSize === 'base'
        ? 'text-sm leading-relaxed'
        : storyFontSize === 'lg'
          ? 'text-base leading-relaxed'
          : 'text-lg leading-loose';

    return (
      <div className="h-full w-full flex flex-col bg-[#0B120E] text-[#E6ECE8] overflow-hidden">
        {/* Story Top Header */}
        <header className="shrink-0 px-5 py-3.5 border-b border-[#26382E] bg-[#111A15] flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setSecretOpen(false)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-[#26382E] bg-[#17231C] hover:bg-[#1E2E25] text-xs font-medium m3-transition"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Volver al Modo Robloxiano</span>
            </button>
            <div>
              <h1 className="text-sm md:text-base font-bold font-display text-[#4ADE80]">
                🍐 Secreto Desbloqueado: La Crónica Interminable de la Pera
              </h1>
              <p className="text-[11px] text-[#93A69B] font-mono tabular-nums">
                {chapters.length} capítulos · {totalStoryWords.toLocaleString('es-ES')} palabras ·{' '}
                {readProgress}% leído
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="flex items-center gap-1 bg-[#17231C] border border-[#26382E] rounded-xl p-1">
              <TypeIcon className="w-3.5 h-3.5 text-[#93A69B] mx-1.5" />
              {(['base', 'lg', 'xl'] as const).map((sz) => (
                <button
                  key={sz}
                  type="button"
                  onClick={() => setStoryFontSize(sz)}
                  className={`px-2 py-1 rounded-lg text-xs font-medium ${
                    storyFontSize === sz
                      ? 'bg-[#22C55E] text-[#052E16] font-semibold'
                      : 'text-[#93A69B] hover:text-[#E6ECE8]'
                  }`}
                >
                  {sz === 'base' ? 'S' : sz === 'lg' ? 'M' : 'L'}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={() => handleExtendStory(5)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#22C55E] text-[#052E16] text-xs font-semibold hover:opacity-95 m3-transition whitespace-nowrap"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Alargar historia (+5 capítulos)</span>
            </button>
          </div>
        </header>

        {/* Thin reading progress bar */}
        <div className="h-1 w-full bg-[#17231C] shrink-0">
          <div
            className="h-full bg-[#22C55E] transition-all duration-150"
            style={{ width: `${readProgress}%` }}
          />
        </div>

        {/* Body: Chapter Index Sidebar + Long Story Text */}
        <div className="flex-1 min-h-0 flex overflow-hidden">
          <aside className="hidden md:flex flex-col w-64 shrink-0 border-r border-[#26382E] bg-[#111A15]/60 p-3 overflow-y-auto space-y-1">
            <div className="text-[11px] font-semibold text-[#93A69B] px-2 pb-2 flex items-center gap-1.5">
              <BookOpen className="w-3.5 h-3.5 text-[#34D399]" />
              <span>Índice de Capítulos ({chapters.length})</span>
            </div>
            {chapters.map((ch) => (
              <button
                key={ch.number}
                type="button"
                onClick={() => {
                  chapterRefs.current[ch.number]?.scrollIntoView({
                    behavior: 'smooth',
                    block: 'start',
                  });
                }}
                className="w-full text-left px-2.5 py-2 rounded-xl text-xs text-[#93A69B] hover:text-[#E6ECE8] hover:bg-[#17231C] truncate m3-transition"
                title={ch.title}
              >
                <span className="font-mono text-[#34D399] mr-1.5">{ch.number}.</span>
                {ch.title}
              </button>
            ))}
          </aside>

          <div
            ref={storyScrollRef}
            onScroll={handleStoryScroll}
            className="flex-1 overflow-y-auto px-6 py-8 md:px-12"
          >
            <article className="max-w-3xl mx-auto space-y-10">
              <div className="rounded-2xl border border-[#26382E] bg-[#111A15] p-6 space-y-3 text-center">
                <div className="text-5xl select-none" aria-hidden="true">
                  🍐
                </div>
                <h2 className="text-2xl md:text-3xl font-bold font-display text-[#4ADE80]">
                  La Pera de la Pera: Historia Largo-Infinita del Metaverso
                </h2>
                <p className="text-xs md:text-sm text-[#93A69B] leading-relaxed">
                  Encontraste el botón secreto. Prepárate para leer la saga completa de Don Perón,
                  Mateo y los mundos ocultos entre bloques, puertas y barcos imposibles.
                </p>
              </div>

              {chapters.map((ch) => (
                <section
                  key={ch.number}
                  ref={(el) => {
                    chapterRefs.current[ch.number] = el;
                  }}
                  className="space-y-4 pb-8 border-b border-[#26382E]/80"
                >
                  <div className="space-y-1">
                    <div className="text-xs font-mono text-[#34D399]">
                      Capítulo {ch.number}
                    </div>
                    <h3 className="text-xl font-bold font-display text-[#E6ECE8]">
                      {ch.title}
                    </h3>
                  </div>
                  <div className={`space-y-4 text-[#D0DCD4] ${textClass}`}>
                    {ch.paragraphs.map((p, idx) => (
                      <p key={idx}>{p}</p>
                    ))}
                  </div>
                </section>
              ))}

              <div className="rounded-2xl border border-[#26382E] bg-[#111A15] p-6 text-center space-y-4">
                <h3 className="text-base font-bold font-display">
                  ¿Todavía quieres una historia más larga?
                </h3>
                <p className="text-xs text-[#93A69B]">
                  Llevas {chapters.length} capítulos y {totalStoryWords.toLocaleString('es-ES')}{' '}
                  palabras. Puedes seguir alargándola todo lo que quieras.
                </p>
                <div className="flex flex-wrap items-center justify-center gap-3">
                  <button
                    type="button"
                    onClick={() => handleExtendStory(5)}
                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#22C55E] text-[#052E16] text-xs font-semibold hover:opacity-95"
                  >
                    <Plus className="w-4 h-4" />
                    <span>Generar 5 capítulos más</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleExtendStory(15)}
                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl border border-[#26382E] bg-[#17231C] hover:bg-[#1E2E25] text-xs font-semibold"
                  >
                    <Plus className="w-4 h-4 text-[#34D399]" />
                    <span>Generar 15 capítulos gigantes (+15)</span>
                  </button>
                </div>
              </div>
            </article>
          </div>
        </div>
      </div>
    );
  }

  // MAIN MODO ROBLOXIANO VIEW
  return (
    <div className="h-full w-full overflow-y-auto bg-[#F4F7F5] dark:bg-[#0B120E] text-[#0F1A14] dark:text-[#E6ECE8]">
      <div className="max-w-5xl mx-auto px-6 py-7 space-y-6">
        {/* Top Header */}
        <header className="rounded-2xl border border-[#D0DCD4] dark:border-[#26382E] bg-[#FFFFFF] dark:bg-[#111A15] p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <div className="w-12 h-12 rounded-2xl bg-[#DCFCE7] dark:bg-[#143324] text-[#16A34A] dark:text-[#34D399] flex items-center justify-center shrink-0">
              <Gamepad2 className="w-6 h-6" />
            </div>
            <div>
              <h1 className="text-xl md:text-2xl font-bold font-display tracking-tight">
                Modo Robloxiano
              </h1>
              <p className="text-xs text-[#4B5E53] dark:text-[#93A69B] mt-0.5">
                Atajo rápido [ M ] · {ROBLOX_FACTS.length} datos curiosos, {ROBLOX_TRICKS.length}{' '}
                trucos pro y {GAME_CODES.length} códigos de juegos
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {/* Search */}
            <div className="flex items-center gap-2 px-3 py-2 rounded-xl bg-[#F4F7F5] dark:bg-[#0B120E] border border-[#D0DCD4] dark:border-[#26382E] focus-within:border-[#16A34A] dark:focus-within:border-[#34D399] w-full sm:w-64">
              <Search className="w-4 h-4 text-[#4B5E53] dark:text-[#93A69B] shrink-0" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Buscar DOORS, MM2, barco..."
                aria-label="Buscar en Modo Robloxiano"
                className="flex-1 bg-transparent text-xs outline-none placeholder:text-[#4B5E53]/70 dark:placeholder:text-[#93A69B]/70"
              />
            </div>

            {/* Secret Pear Button */}
            <button
              type="button"
              onClick={() => setSecretOpen(true)}
              title="Secreto oculto: ¿qué pasa si presionas la pera?"
              className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl border border-[#16A34A]/40 dark:border-[#34D399]/40 bg-[#DCFCE7]/70 dark:bg-[#143324]/80 hover:bg-[#DCFCE7] dark:hover:bg-[#143324] text-[#14532D] dark:text-[#A7F3D0] text-xs font-semibold m3-transition whitespace-nowrap"
            >
              <span aria-hidden="true">🍐</span>
              <span>Botón secreto...</span>
            </button>
          </div>
        </header>

        {/* Section Tabs */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center p-1 rounded-xl bg-[#EBF1ED] dark:bg-[#17231C] border border-[#D0DCD4] dark:border-[#26382E]">
            <button
              type="button"
              onClick={() => setActiveTab('facts')}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold m3-transition ${
                activeTab === 'facts'
                  ? 'bg-[#FFFFFF] dark:bg-[#111A15] text-[#16A34A] dark:text-[#34D399] shadow-sm'
                  : 'text-[#4B5E53] dark:text-[#93A69B] hover:text-[#0F1A14] dark:hover:text-[#E6ECE8]'
              }`}
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>Datos Curiosos ({filteredFacts.length})</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('tricks')}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold m3-transition ${
                activeTab === 'tricks'
                  ? 'bg-[#FFFFFF] dark:bg-[#111A15] text-[#16A34A] dark:text-[#34D399] shadow-sm'
                  : 'text-[#4B5E53] dark:text-[#93A69B] hover:text-[#0F1A14] dark:hover:text-[#E6ECE8]'
              }`}
            >
              <Wrench className="w-3.5 h-3.5" />
              <span>Trucos y Mecánicas ({filteredTricks.length})</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('codes')}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold m3-transition ${
                activeTab === 'codes'
                  ? 'bg-[#FFFFFF] dark:bg-[#111A15] text-[#16A34A] dark:text-[#34D399] shadow-sm'
                  : 'text-[#4B5E53] dark:text-[#93A69B] hover:text-[#0F1A14] dark:hover:text-[#E6ECE8]'
              }`}
            >
              <Ticket className="w-3.5 h-3.5" />
              <span>Códigos de Juegos ({filteredCodes.length})</span>
            </button>
          </div>

          {activeTab === 'facts' && (
            <div className="flex flex-wrap items-center gap-1.5">
              {['Todas', 'Historia', 'Juegos', 'Récords', 'Curiosidades'].map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setFactCategory(cat)}
                  className={`px-2.5 py-1.5 rounded-lg text-xs font-medium m3-transition ${
                    factCategory === cat
                      ? 'bg-[#16A34A] dark:bg-[#22C55E] text-white dark:text-[#052E16] font-semibold'
                      : 'bg-[#FFFFFF] dark:bg-[#111A15] border border-[#D0DCD4] dark:border-[#26382E] text-[#4B5E53] dark:text-[#93A69B]'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>
          )}

          {activeTab === 'codes' && (
            <div className="flex flex-wrap items-center gap-1.5">
              {['Todos', 'DOORS', 'Construye un Barco', 'MM2', 'Blox Fruits', 'Arsenal'].map(
                (game) => (
                  <button
                    key={game}
                    type="button"
                    onClick={() => setCodeGameFilter(game)}
                    className={`px-2.5 py-1.5 rounded-lg text-xs font-medium m3-transition ${
                      codeGameFilter === game
                        ? 'bg-[#16A34A] dark:bg-[#22C55E] text-white dark:text-[#052E16] font-semibold'
                        : 'bg-[#FFFFFF] dark:bg-[#111A15] border border-[#D0DCD4] dark:border-[#26382E] text-[#4B5E53] dark:text-[#93A69B]'
                    }`}
                  >
                    {game}
                  </button>
                )
              )}
            </div>
          )}
        </div>

        {/* Tab 1: Facts */}
        {activeTab === 'facts' && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {filteredFacts.map((fact) => (
              <article
                key={fact.id}
                className="rounded-2xl border border-[#D0DCD4] dark:border-[#26382E] bg-[#FFFFFF] dark:bg-[#111A15] p-5 space-y-2"
              >
                <div className="text-[11px] font-semibold text-[#16A34A] dark:text-[#34D399]">
                  {fact.category}
                </div>
                <h2 className="text-base font-bold font-display">{fact.title}</h2>
                <p className="text-xs md:text-sm text-[#4B5E53] dark:text-[#93A69B] leading-relaxed">
                  {fact.body}
                </p>
              </article>
            ))}
          </div>
        )}

        {/* Tab 2: Pro Tricks & Legal Mechanics */}
        {activeTab === 'tricks' && (
          <div className="space-y-4">
            <div className="rounded-2xl border border-[#D0DCD4] dark:border-[#26382E] bg-[#DCFCE7]/50 dark:bg-[#143324]/50 p-4 flex items-center gap-3 text-xs text-[#14532D] dark:text-[#A7F3D0]">
              <ShieldAlert className="w-4 h-4 shrink-0" />
              <span>
                Trucos legales dentro de las mecánicas y físicas oficiales de cada juego (sin
                programas externos ni riesgo de baneo).
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {filteredTricks.map((trick) => (
                <article
                  key={trick.id}
                  className="rounded-2xl border border-[#D0DCD4] dark:border-[#26382E] bg-[#FFFFFF] dark:bg-[#111A15] p-5 space-y-2"
                >
                  <div className="text-[11px] font-semibold text-[#16A34A] dark:text-[#34D399]">
                    {trick.game}
                  </div>
                  <h2 className="text-base font-bold font-display">{trick.title}</h2>
                  <p className="text-xs md:text-sm text-[#4B5E53] dark:text-[#93A69B] leading-relaxed">
                    {trick.steps}
                  </p>
                </article>
              ))}
            </div>
          </div>
        )}

        {/* Tab 3: Game Codes */}
        {activeTab === 'codes' && (
          <div className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {filteredCodes.map((item) => {
                const isCopied = copiedId === item.id;
                return (
                  <article
                    key={item.id}
                    className="rounded-2xl border border-[#D0DCD4] dark:border-[#26382E] bg-[#FFFFFF] dark:bg-[#111A15] p-4 flex items-center justify-between gap-4"
                  >
                    <div className="min-w-0 space-y-1">
                      <div className="text-[11px] font-semibold text-[#16A34A] dark:text-[#34D399]">
                        {item.game}
                      </div>
                      <div className="font-mono text-sm font-bold truncate">{item.code}</div>
                      <div className="text-xs text-[#0F1A14] dark:text-[#E6ECE8]">
                        {item.reward}
                      </div>
                      <div className="text-[11px] text-[#4B5E53] dark:text-[#93A69B]">
                        {item.note}
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => void handleCopyCode(item.id, item.code)}
                      className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-[#D0DCD4] dark:border-[#26382E] bg-[#F4F7F5] dark:bg-[#17231C] hover:bg-[#DCFCE7] dark:hover:bg-[#143324] text-xs font-semibold shrink-0 m3-transition"
                    >
                      {isCopied ? (
                        <>
                          <Check className="w-3.5 h-3.5 text-[#16A34A] dark:text-[#34D399]" />
                          <span>Copiado</span>
                        </>
                      ) : (
                        <>
                          <Copy className="w-3.5 h-3.5" />
                          <span>Copiar</span>
                        </>
                      )}
                    </button>
                  </article>
                );
              })}
            </div>
            <p className="text-xs text-[#4B5E53] dark:text-[#93A69B]">
              Nota: algunos códigos antiguos o de eventos en DOORS y MM2 pueden expirar tras
              actualizaciones del creador.
            </p>
          </div>
        )}

        {/* Mysterious Footer Secret Trigger */}
        <section className="rounded-2xl border border-dashed border-[#16A34A]/45 dark:border-[#34D399]/45 bg-[#FFFFFF] dark:bg-[#111A15] p-5 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <span className="text-2xl select-none" aria-hidden="true">
              🍐
            </span>
            <div>
              <h2 className="text-sm font-bold font-display">
                ¿Viste una pera escondida por aquí?
              </h2>
              <p className="text-xs text-[#4B5E53] dark:text-[#93A69B]">
                Si te atreves a pulsar este botón secreto, desbloquearás una historia muy pero que
                muy larga...
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setSecretOpen(true)}
            className="px-4 py-2.5 rounded-xl bg-[#16A34A] dark:bg-[#22C55E] text-white dark:text-[#052E16] text-xs font-semibold hover:opacity-95 m3-transition whitespace-nowrap"
          >
            Abrir historia secreta de la Pera
          </button>
        </section>
      </div>
    </div>
  );
}
