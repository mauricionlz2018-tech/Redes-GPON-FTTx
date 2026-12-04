export type SupportedLang = 'es' | 'en' | 'pt';

export type CategoryFilter =
  | 'todas'
  | 'presupuesto'
  | 'municipios'
  | 'infraestructura'
  | 'naps'
  | 'clientes'
  | 'sistema';

export interface GuideText {
  title: string;
  shortDesc: string;
  explanation: string;
  steps: string[];
  tip?: string;
}

export const CHATBOT_UI: Record<
  SupportedLang,
  {
    searchPlaceholder: string;
    clearSearch: string;
    backToMenu: string;
    closeAssistant: string;
    backToList: string;
    stepByStepTitle: string;
    technicalTip: string;
    viewAllGuides: string;
    welcomePrefix: string;
    welcomeFallbackName: string;
    welcomeDesc: string;
    directTechAnswer: string;
    viewFullExplanation: string;
    noGuidesFound: string;
    resetFilters: string;
    techKnowledgeBadge: string;
  }
> = {
  es: {
    searchPlaceholder: 'Buscar por postes, municipios, presupuesto, clientes...',
    clearSearch: 'Limpiar búsqueda',
    backToMenu: 'Volver al menú de opciones',
    closeAssistant: 'Cerrar asistente',
    backToList: 'Volver a la lista de temas',
    stepByStepTitle: 'Procedimiento Paso a Paso:',
    technicalTip: 'Recomendación técnica: ',
    viewAllGuides: 'Ver todas las guías y temas',
    welcomePrefix: 'Bienvenido,',
    welcomeFallbackName: 'Compañero',
    welcomeDesc: 'Selecciona una tarea o tema técnico para consultar el procedimiento detallado:',
    directTechAnswer: 'Respuesta Técnica Directa',
    viewFullExplanation: 'Ver explicación técnica completa',
    noGuidesFound: 'No se encontraron guías para la búsqueda actual.',
    resetFilters: 'Restablecer filtros de búsqueda',
    techKnowledgeBadge: 'Conocimiento Técnico'
  },
  en: {
    searchPlaceholder: 'Search poles, municipalities, optical budget, subscribers...',
    clearSearch: 'Clear search',
    backToMenu: 'Back to options menu',
    closeAssistant: 'Close assistant',
    backToList: 'Back to topics list',
    stepByStepTitle: 'Step-by-Step Procedure:',
    technicalTip: 'Technical tip: ',
    viewAllGuides: 'View all guides & topics',
    welcomePrefix: 'Welcome,',
    welcomeFallbackName: 'Team Member',
    welcomeDesc: 'Select a task or technical topic to view the detailed procedure:',
    directTechAnswer: 'Direct Technical Answer',
    viewFullExplanation: 'View full technical explanation',
    noGuidesFound: 'No guides found for your current search.',
    resetFilters: 'Reset search filters',
    techKnowledgeBadge: 'Technical Knowledge'
  },
  pt: {
    searchPlaceholder: 'Buscar por postes, municípios, orçamento, assinantes...',
    clearSearch: 'Limpar busca',
    backToMenu: 'Voltar ao menu de opções',
    closeAssistant: 'Fechar assistente',
    backToList: 'Voltar à lista de tópicos',
    stepByStepTitle: 'Procedimento Passo a Passo:',
    technicalTip: 'Recomendação técnica: ',
    viewAllGuides: 'Ver todos os guias e tópicos',
    welcomePrefix: 'Bem-vindo,',
    welcomeFallbackName: 'Colega',
    welcomeDesc: 'Selecione uma tarefa ou tópico técnico para consultar o procedimento detalhado:',
    directTechAnswer: 'Resposta Técnica Direta',
    viewFullExplanation: 'Ver explicação técnica completa',
    noGuidesFound: 'Nenhum guia encontrado para a busca atual.',
    resetFilters: 'Redefinir filtros de busca',
    techKnowledgeBadge: 'Conhecimento Técnico'
  }
};

export const CATEGORY_LABELS: Record<SupportedLang, Record<CategoryFilter, string>> = {
  es: {
    todas: 'Todas',
    presupuesto: 'Presupuesto',
    municipios: 'Municipios',
    infraestructura: 'Planta Externa',
    naps: 'Cajas NAP',
    clientes: 'Abonados',
    sistema: 'Sistema'
  },
  en: {
    todas: 'All',
    presupuesto: 'Budget',
    municipios: 'Municipalities',
    infraestructura: 'Outside Plant',
    naps: 'NAP Boxes',
    clientes: 'Subscribers',
    sistema: 'System'
  },
  pt: {
    todas: 'Todas',
    presupuesto: 'Orçamento',
    municipios: 'Municípios',
    infraestructura: 'Planta Externa',
    naps: 'Caixas NAP',
    clientes: 'Assinantes',
    sistema: 'Sistema'
  }
};

export const STEP_GUIDES_I18N: Record<SupportedLang, Record<string, GuideText>> = {
  es: {
    'optical-budget': {
      title: '¿Cómo calcular el presupuesto óptico bidireccional (ITU-T)?',
      shortDesc: 'Atenuación espectral 1490nm/1310nm, splitters y semáforo de margen.',
      explanation:
        'Para evaluar la viabilidad de potencia y margen de seguridad de un enlace GPON bajo la norma ITU-T G.984.2:',
      steps: [
        'En el Mapa de Red, selecciona la Caja NAP o el enlace de fibra que deseas diagnosticar.',
        'Abre la pestaña "Presupuesto Óptico" en el panel de detalle técnico.',
        'Selecciona la Clase de Óptica configurada en la OLT: Clase B+ (margen 28.5 dB) o Clase C+ (margen 32.0 dB).',
        'El sistema calcula automáticamente la atenuación espectral: 0.25 dB/km en Downstream (1490 nm) y 0.35 dB/km en Upstream (1310 nm).',
        'Aplica las pérdidas de conectores (1.4 dB fijos por 4 pares SC/APC), empalmes de fusión (0.1 dB cada uno) y la inserción del splitter óptico de la NAP.',
        'Verifica el semáforo de salud óptica: Verde (Margen >= 5 dB, Conforme), Ámbar (3 a 4.9 dB, Precaución) o Rojo (< 3 dB, Crítico).'
      ],
      tip: 'En troncales rurales con distancias mayores a 15 km se aconseja instalar módulos Clase C+ para mantener un margen seguro superior a 5 dB.'
    },
    'municipalities-nav': {
      title: '¿Cómo navegar y delimitar por municipio en el mapa?',
      shortDesc: 'Despliegue perimetral oficial y navegación rápida entre localidades.',
      explanation:
        'Para centrar la vista y demarcar los límites territoriales de una jurisdicción operativa:',
      steps: [
        'En la barra superior del mapa, selecciona el municipio deseado (Ixtlahuaca, Jocotitlán, Atlacomulco, San José del Rincón, San Felipe del Progreso, Jiquipilco, Acambay/Dongu o El Oro).',
        'El visor Leaflet volará suavemente a la cabecera municipal ajustando el nivel de zoom óptimo de forma automática.',
        'Se dibujará el contorno perimetral oficial en línea punteada y se cargará únicamente la infraestructura de ese municipio para mantener el máximo rendimiento.',
        'Si deseas cargar todos los municipios a la vez, usa el botón "Ver toda la infraestructura" y confirma la advertencia de rendimiento.'
      ],
      tip: 'Filtrar por municipio evita saturar la memoria del teléfono o computadora al trabajar con más de 1,000 elementos.'
    },
    'poles-gasas-lod': {
      title: '¿Cómo visualizar y gestionar postes y gasas técnicas (LOD)?',
      shortDesc: 'Optimización a 60 FPS a nivel de calle (zoom 15+) sin saturar la pantalla.',
      explanation:
        'Para consultar postes y bucles de reserva técnica de Planta Externa con alto rendimiento gráfico:',
      steps: [
        'En el panel de capas de Planta Externa, marca las casillas "Postes CFE", "Postes Propuestos" o "Gasas de Reserva".',
        'A nivel de zoom regional o general (zoom 10 a 14), los postes se mantienen ocultos para evitar que la computadora o celular se trabe.',
        'Acércate con zoom 15 o superior a la calle o localidad de trabajo; los postes y gasas se mostrarán al instante de forma ágil.',
        'Haz clic sobre cualquier poste para consultar su placa oficial CFE, altura, material y coordenadas GPS.',
        'Si desactivas la casilla de la capa, los marcadores se retiran inmediatamente del visor.'
      ],
      tip: 'La optimización por nivel de detalle (LOD) asegura 60 FPS constantes incluso con miles de postes en la base de datos.'
    },
    'fiber-routes-colors': {
      title: '¿Cómo trazar rutas de fibra con colores personalizados?',
      shortDesc: 'Trazado interactivo con vértices arrastrables y paleta libre.',
      explanation:
        'Para digitalizar nuevos tendidos de fibra óptica troncal o ramales de distribución:',
      steps: [
        'En la barra superior del mapa, presiona el botón "+ Troncal / Ramal".',
        'Haz clic en el mapa siguiendo la trayectoria de postes o calles para fijar los vértices del cable.',
        'Al guardar, elige el tipo de tramo (Troncal 96H/48H/12H o Ramal/Distribución) y el color deseado en la paleta.',
        'Puedes editar o eliminar cualquier línea existente haciendo clic sobre ella en el mapa.'
      ],
      tip: 'El color elegido se respeta fielmente y persiste al cerrar y reabrir sesión en cualquier dispositivo.'
    },
    'adjust-gps-pin': {
      title: '¿Cómo afinar la posición de postes y cajas con el pin GPS?',
      shortDesc: 'Ajuste preciso de ubicación en mapa satelital.',
      explanation:
        'Para calibrar la posición exacta de un elemento físico en terreno sobre la cartografía satelital:',
      steps: [
        'Abre el formulario de edición del poste, mufa o Caja NAP en el mapa.',
        'Ajusta la latitud/longitud manualmente o usa el botón de GPS actual en campo.',
        'Presiona "Guardar Cambios" para asentar la nueva posición en la base de datos central.'
      ],
      tip: 'Activa la vista de satélite para identificar con facilidad las sombras de postes y esquinas reales.'
    },
    'add-nap': {
      title: '¿Cómo agregar una nueva Caja NAP en el mapa?',
      shortDesc: 'Registro georreferenciado de caja con sus 16 puertos listos.',
      explanation:
        'Para desplegar una nueva caja terminal óptica (NAP) en la red pasiva:',
      steps: [
        'Ve a la pestaña "Mapa de Red" en la barra de navegación.',
        'Haz clic en el botón "+ Caja NAP" y selecciona el punto exacto en el mapa.',
        'Indica el identificador, la zona y las coordenadas GPS.',
        'Pulsa en guardar; la NAP quedará registrada al instante con sus 16 puertos.'
      ],
      tip: 'Si el nombre ya existe en la red, el sistema te avisará al instante para evitar duplicidades.'
    },
    'connect-client': {
      title: '¿Cómo conectar y dar de alta a un abonado?',
      shortDesc: 'Asignación de puerto óptico, contrato y equipo ONT del cliente.',
      explanation:
        'Para dar de alta a un suscriptor y conectarlo a un puerto físico libre:',
      steps: [
        'En el mapa, haz clic sobre el icono de la Caja NAP donde se hará la acometida.',
        'En la matriz de 16 puertos, ubica un puerto verde (Libre) y presiona "Asignar Abonado".',
        'Ingresa el código de cliente, nombre, marca de ONT, dirección MAC y potencia Rx.',
        'Haz clic en confirmar; el puerto pasará a color azul (Ocupado).'
      ],
      tip: 'En campo sin señal celular, el cambio se guarda en modo Offline y se sincroniza automáticamente al reconectar.'
    },
    'release-port': {
      title: '¿Cómo liberar un puerto de fibra óptica?',
      shortDesc: 'Desvincular contrato por baja y regresar el conector a Libre.',
      explanation:
        'Cuando un cliente cancela o se muda de domicilio y necesitas liberar el conector:',
      steps: [
        'Asegúrate de contar con permisos de Soporte o Administrador.',
        'Abre la Caja NAP en el mapa o búscala en el padrón de la pestaña "Abonados".',
        'Selecciona el puerto ocupado (azul) y presiona "Liberar Puerto".',
        'Confirma la acción; el puerto volverá a estar disponible en color verde.'
      ],
      tip: 'Toda liberación de conector queda auditada en el sistema con fecha, hora y usuario.'
    },
    'download-pdf': {
      title: '¿Cómo descargar el reporte de saturación en PDF?',
      shortDesc: 'Generación del informe ejecutivo oficial con métricas de red.',
      explanation:
        'Para generar y descargar el reporte de capacidad de la red GPON en formato PDF:',
      steps: [
        'Ingresa a la sección "Reportes PDF" en la barra de navegación.',
        'Revisa las métricas globales (Total de Cajas NAP, Puertos totales, Libres y Saturación).',
        'Haz clic en "Descargar Reporte PDF" para guardar el documento oficial en tu dispositivo.'
      ],
      tip: 'El PDF incluye el estado de saturación por caja para facilitar auditorías y planeación de expansión.'
    },
    'manage-users': {
      title: '¿Cómo dar de alta nuevo personal o técnicos?',
      shortDesc: 'Registro de técnicos de campo, soporte o administradores.',
      explanation:
        'Con rol de Administrador, puedes incorporar nuevos integrantes a las cuadrillas:',
      steps: [
        'Dirígete a la sección "Personal" en el menú de navegación.',
        'Haz clic en el botón "+ Agregar Personal" situado arriba a la derecha.',
        'Introduce el nombre completo, correo/usuario, rol (Técnico, Soporte o Admin) y contraseña.',
        'Pulsa guardar para activar el acceso de inmediato.'
      ],
      tip: 'El técnico podrá ingresar al sistema de inmediato con las credenciales registradas.'
    },
    'offline-mode': {
      title: '¿Cómo usar el sistema sin conexión (Modo Offline)?',
      shortDesc: 'Continuidad de trabajo en campo y zonas rurales sin cobertura.',
      explanation:
        'Si sales a campo a zonas sin señal celular o WiFi, la plataforma sigue activa:',
      steps: [
        'El sistema guarda automáticamente la cartografía y puertos en la memoria local (IndexedDB).',
        'Si se corta la conexión, verás el indicador "Offline" en la barra superior.',
        'Puedes seguir registrando asignaciones o GPS; al recuperar señal se sincronizan automáticamente.'
      ],
      tip: 'Puedes instalar la aplicación con el botón "APK" de la barra superior para usarla como app nativa.'
    }
  },
  en: {
    'optical-budget': {
      title: 'How to calculate bidirectional optical budget (ITU-T)?',
      shortDesc: '1490nm/1310nm spectral attenuation, splitters, and safety margin.',
      explanation:
        'To evaluate optical power viability and safety margin for a GPON link under ITU-T G.984.2:',
      steps: [
        'On the Network Map, open "OLT / ODF Logical Map" and go to the "Optical Budget" tab.',
        'Set the link distance (km) between the OLT and the NAP box.',
        'Select the primary splitter (e.g., 1:8 = 10.50 dB) and secondary splitter in the NAP (e.g., 1:16 = 13.80 dB).',
        'The system automatically calculates fiber attenuation at 0.25 dB/km Downstream (1490 nm) and 0.35 dB/km Upstream (1310 nm).',
        'It adds 4 SC/APC connectors (1.40 dB) and fusion splices (0.10 dB each).',
        'Check the health badge: Green (Margin >= 5.0 dB Optimal), Amber (3.0–4.9 dB Alert), or Red (< 3.0 dB Critical).'
      ],
      tip: 'For rural trunks longer than 15 km, Class C+ optics are recommended to keep a safe margin above 5 dB.'
    },
    'municipalities-nav': {
      title: 'How to filter and navigate by municipality on the map?',
      shortDesc: 'Per-municipality loading for 60 FPS performance without lag.',
      explanation:
        'To focus the map and load only the infrastructure for a specific municipality:',
      steps: [
        'In the municipality bar above the map (or by tapping a polygon), choose a municipality (e.g., San José del Rincón, Ixtlahuaca, Jocotitlán).',
        'The map smoothly flies to that municipality, highlights its boundary, and loads only its NAP boxes, routes, closures, and poles.',
        'To load every municipality at once, click "View all infrastructure" and confirm the performance warning modal.'
      ],
      tip: 'Filtering by municipality prevents overloading phones and browsers when working with over 1,000 network elements.'
    },
    'poles-gasas-lod': {
      title: 'How to view and manage poles and slack loops (LOD)?',
      shortDesc: '60 FPS street-level optimization (zoom 15+) without clutter.',
      explanation:
        'To inspect outside-plant poles and slack loops with smooth performance:',
      steps: [
        'Open the "Layers" menu on the map and make sure "CFE Poles", "Proposed Poles", or "Slack Loops" are checked.',
        'At regional zoom levels (zoom 10–14), poles stay hidden to prevent device lag.',
        'Zoom in to street level (zoom 15+) and nearby poles and slack loops will appear immediately.',
        'Click any pole or slack loop to inspect its details, open Street View, edit, or delete it.'
      ],
      tip: 'Level-of-Detail (LOD) virtualization keeps the map at 60 FPS even with thousands of poles in the database.'
    },
    'fiber-routes-colors': {
      title: 'How to trace fiber routes with custom colors?',
      shortDesc: 'Interactive route drawing with custom fiber capacity and colors.',
      explanation:
        'To digitize new trunk fiber routes or distribution branches:',
      steps: [
        'In the map toolbar, click "+ Trunk / Branch".',
        'Click along streets or poles on the map to place route vertices.',
        'Click "Save", choose the cable type (96F/48F/12F Trunk or Distribution) and your desired line color.',
        'You can click any existing route on the map to inspect, edit, or delete it.'
      ],
      tip: 'Your selected route color is preserved across sessions and devices.'
    },
    'adjust-gps-pin': {
      title: 'How to fine-tune pole and NAP GPS coordinates?',
      shortDesc: 'Accurate satellite placement without manual typing errors.',
      explanation:
        'To calibrate the exact field coordinates of an outside-plant element:',
      steps: [
        'Open the edit modal for the pole, closure, slack loop, or NAP box.',
        'Use the current device GPS button or adjust latitude/longitude directly.',
        'Click "Save Changes" to persist the updated coordinates.'
      ],
      tip: 'Switch to HD Satellite view to clearly spot pole shadows and street corners.'
    },
    'add-nap': {
      title: 'How to register a new NAP Box on the map?',
      shortDesc: 'Georeferenced NAP creation with 16 ports ready to assign.',
      explanation:
        'To deploy a new optical NAP terminal box on the passive network:',
      steps: [
        'Go to the "Network Map" tab.',
        'Click "+ NAP Box" and tap the desired location on the map.',
        'Enter the identifier, zone, and verify GPS coordinates.',
        'Save the box; it is immediately created with 16 free ports.'
      ],
      tip: 'If the NAP identifier already exists, the system alerts you immediately to avoid duplicates.'
    },
    'connect-client': {
      title: 'How to connect and assign a subscriber?',
      shortDesc: 'Optical port assignment, contract ID, and customer ONT.',
      explanation:
        'To register a new subscriber and link them to a free physical port:',
      steps: [
        'Click a NAP box marker on the map to open its 16-port matrix.',
        'Select any green (Free) port and click "Assign Subscriber".',
        'Fill in customer code, full name, ONT brand, MAC address, and Rx power.',
        'Confirm the assignment; the port immediately turns blue (Occupied).'
      ],
      tip: 'If you are offline in the field, the assignment is queued locally and synced automatically once signal returns.'
    },
    'release-port': {
      title: 'How to release an occupied fiber port?',
      shortDesc: 'Disconnect a cancelled contract and return the port to Free.',
      explanation:
        'When a subscriber cancels service and you need to free up the NAP port:',
      steps: [
        'Sign in with Support or Administrator permissions.',
        'Open the NAP box on the map or find the subscriber in the "Subscribers" tab.',
        'Select the blue (Occupied) port and click "Release Port".',
        'Confirm the action; the port returns to green (Free).'
      ],
      tip: 'Every port release is logged for operational auditing.'
    },
    'download-pdf': {
      title: 'How to download the PDF saturation report?',
      shortDesc: 'Generate an official executive report with network metrics.',
      explanation:
        'To export the GPON network capacity and saturation report as PDF:',
      steps: [
        'Open the "PDF Reports" tab in the top navigation bar.',
        'Review global metrics (Total NAP boxes, ports, free ports, and saturation).',
        'Click "Download PDF Report" to save the formatted document to your device.'
      ],
      tip: 'The PDF includes per-box saturation status for expansion planning.'
    },
    'manage-users': {
      title: 'How to add new staff or field technicians?',
      shortDesc: 'Register field technicians, support agents, or administrators.',
      explanation:
        'As an Administrator, you can create accounts for new team members:',
      steps: [
        'Go to the "Staff" tab in the navigation bar.',
        'Click "+ Add Staff" at the top right.',
        'Enter full name, email/username, role (Technician, Support, or Admin), and password.',
        'Save to grant immediate access.'
      ],
      tip: 'New staff can sign in immediately with their assigned credentials.'
    },
    'offline-mode': {
      title: 'How to use the system offline (Offline Mode)?',
      shortDesc: 'Uninterrupted field work in rural areas without cellular signal.',
      explanation:
        'When working in areas without cellular or Wi-Fi coverage, the platform keeps running:',
      steps: [
        'Map data and NAP ports are cached locally in IndexedDB on your device.',
        'When connection drops, an "Offline" indicator appears in the top bar.',
        'You can keep inspecting boxes and queuing port assignments or GPS updates.',
        'Once connectivity returns, queued changes sync automatically with the server.'
      ],
      tip: 'You can install the app using the "APK" button in the top bar for a native app experience.'
    }
  },
  pt: {
    'optical-budget': {
      title: 'Como calcular o orçamento óptico bidirecional (ITU-T)?',
      shortDesc: 'Atenuação espectral 1490nm/1310nm, splitters e margem de segurança.',
      explanation:
        'Para avaliar a viabilidade de potência e margem de segurança de um enlace GPON sob a norma ITU-T G.984.2:',
      steps: [
        'No Mapa de Rede, abra "Mapeamento Lógico OLT / ODF" e acesse a aba "Orçamento Óptico".',
        'Defina a distância do trecho (km) entre a OLT e a caixa NAP.',
        'Selecione o splitter primário (ex.: 1:8 = 10.50 dB) e o secundário na NAP (ex.: 1:16 = 13.80 dB).',
        'O sistema calcula automaticamente a atenuação da fibra em 0.25 dB/km na Descida (1490 nm) e 0.35 dB/km na Subida (1310 nm).',
        'Soma 4 conectores SC/APC (1.40 dB) e as fusões térmicas (0.10 dB cada).',
        'Verifique o semáforo: Verde (Margem >= 5.0 dB Ótimo), Âmbar (3.0–4.9 dB Alerta) ou Vermelho (< 3.0 dB Crítico).'
      ],
      tip: 'Em troncos rurais acima de 15 km, recomenda-se óptica Classe C+ para manter margem segura acima de 5 dB.'
    },
    'municipalities-nav': {
      title: 'Como filtrar e navegar por município no mapa?',
      shortDesc: 'Carregamento por município para manter 60 FPS sem travamentos.',
      explanation:
        'Para focar o mapa e carregar apenas a infraestrutura de um município específico:',
      steps: [
        'Na barra de municípios acima do mapa (ou tocando em um polígono), escolha um município (ex.: San José del Rincón, Ixtlahuaca, Jocotitlán).',
        'O mapa centraliza automaticamente no município, destaca seus limites e carrega apenas suas caixas NAP, rotas, emendas e postes.',
        'Para exibir todos os municípios juntos, clique em "Ver toda a infraestrutura" e confirme o aviso de desempenho.'
      ],
      tip: 'Filtrar por município evita sobrecarregar celulares e computadores ao lidar com mais de 1.000 elementos.'
    },
    'poles-gasas-lod': {
      title: 'Como visualizar e gerenciar postes e sobras técnicas (LOD)?',
      shortDesc: 'Otimização a 60 FPS em nível de rua (zoom 15+) sem poluir a tela.',
      explanation:
        'Para consultar postes e sobras técnicas da Planta Externa com alto desempenho:',
      steps: [
        'Abra o menu "Camadas" no mapa e confirme se "Postes CFE", "Postes Propostos" ou "Sobras Técnicas" estão marcados.',
        'Em zoom regional (10–14), os postes ficam ocultos para evitar lentidão.',
        'Aproxime o zoom para o nível da rua (zoom 15+) para exibir imediatamente os postes e sobras.',
        'Clique em qualquer poste para ver detalhes, abrir Street View, editar ou excluir.'
      ],
      tip: 'A virtualização por nível de detalhe (LOD) garante 60 FPS mesmo com milhares de postes cadastrados.'
    },
    'fiber-routes-colors': {
      title: 'Como traçar rotas de fibra com cores personalizadas?',
      shortDesc: 'Traçado interativo com capacidade de fibras e cores livres.',
      explanation:
        'Para digitalizar novas rotas tronco ou ramais de distribuição:',
      steps: [
        'Na barra do mapa, clique em "+ Tronco / Ramal".',
        'Clique ao longo das ruas ou postes para definir os vértices do cabo.',
        'Clique em "Salvar", escolha o tipo de cabo (Tronco 96FO/48FO/12FO ou Distribuição) e a cor desejada.',
        'Você pode clicar em qualquer rota existente no mapa para editar ou excluir.'
      ],
      tip: 'A cor selecionada é mantida e sincronizada entre sessões e dispositivos.'
    },
    'adjust-gps-pin': {
      title: 'Como ajustar coordenadas GPS de postes e caixas?',
      shortDesc: 'Posicionamento preciso no mapa de satélite.',
      explanation:
        'Para calibrar a localização exata de um elemento físico em campo:',
      steps: [
        'Abra o formulário de edição do poste, emenda, sobra ou caixa NAP.',
        'Use o botão de GPS atual ou ajuste latitude e longitude manualmente.',
        'Clique em "Salvar Alterações" para gravar a nova posição.'
      ],
      tip: 'Ative a visualização Satélite HD para identificar postes e esquinas reais com clareza.'
    },
    'add-nap': {
      title: 'Como cadastrar uma nova Caixa NAP no mapa?',
      shortDesc: 'Registro georreferenciado com 16 portas prontas para uso.',
      explanation:
        'Para implantar uma nova caixa terminal óptica (NAP) na rede passiva:',
      steps: [
        'Acesse a aba "Mapa de Rede".',
        'Clique em "+ Caixa NAP" e toque no local exato no mapa.',
        'Informe o identificador, a zona e confira as coordenadas GPS.',
        'Salve; a caixa NAP será criada imediatamente com 16 portas livres.'
      ],
      tip: 'Se o nome já existir na rede, o sistema avisará imediatamente para evitar duplicidades.'
    },
    'connect-client': {
      title: 'Como conectar e cadastrar um assinante?',
      shortDesc: 'Atribuição de porta óptica, contrato e ONT do cliente.',
      explanation:
        'Para cadastrar um assinante e vinculá-lo a uma porta física livre:',
      steps: [
        'Clique no marcador da Caixa NAP no mapa para abrir a matriz de 16 portas.',
        'Escolha uma porta verde (Livre) e clique em "Atribuir Assinante".',
        'Preencha código do cliente, nome, marca da ONT, endereço MAC e potência Rx.',
        'Confirme; a porta mudará imediatamente para azul (Ocupado).'
      ],
      tip: 'Sem internet em campo, a operação fica salva em modo Offline e sincroniza automaticamente ao reconectar.'
    },
    'release-port': {
      title: 'Como liberar uma porta de fibra óptica?',
      shortDesc: 'Desvincular contrato cancelado e retornar a porta para Livre.',
      explanation:
        'Quando um cliente cancela ou muda de endereço e você precisa liberar a porta:',
      steps: [
        'Entre com permissões de Suporte ou Administrador.',
        'Abra a Caixa NAP no mapa ou localize o assinante na aba "Assinantes".',
        'Selecione a porta azul (Ocupado) e clique em "Liberar Porta".',
        'Confirme a ação; a porta voltará a ficar verde (Livre).'
      ],
      tip: 'Toda liberação fica registrada para auditoria operacional.'
    },
    'download-pdf': {
      title: 'Como baixar o relatório de saturação em PDF?',
      shortDesc: 'Geração de relatório executivo oficial com métricas da rede.',
      explanation:
        'Para exportar o relatório de capacidade e saturação da rede GPON em PDF:',
      steps: [
        'Acesse a aba "Relatórios PDF" no menu superior.',
        'Confira os indicadores globais (Total de Caixas NAP, portas, livres e saturação).',
        'Clique em "Baixar Relatório PDF" para salvar o documento no dispositivo.'
      ],
      tip: 'O PDF inclui a saturação por caixa para planejamento de expansão.'
    },
    'manage-users': {
      title: 'Como cadastrar novos técnicos ou equipe?',
      shortDesc: 'Registro de técnicos de campo, suporte ou administradores.',
      explanation:
        'Com perfil Administrador, você pode criar acessos para novos colaboradores:',
      steps: [
        'Vá para a aba "Equipe" no menu superior.',
        'Clique em "+ Adicionar Equipe" no canto superior direito.',
        'Preencha nome completo, usuário/e-mail, perfil (Técnico, Suporte ou Admin) e senha.',
        'Salve para liberar o acesso imediatamente.'
      ],
      tip: 'O novo membro poderá entrar no sistema imediatamente com suas credenciais.'
    },
    'offline-mode': {
      title: 'Como usar o sistema sem internet (Modo Offline)?',
      shortDesc: 'Continuidade de trabalho em campo e zonas rurais sem sinal.',
      explanation:
        'Em áreas sem cobertura celular ou Wi-Fi, a plataforma continua operando:',
      steps: [
        'Os dados do mapa e portas ficam armazenados localmente no IndexedDB do dispositivo.',
        'Sem conexão, o indicador "Offline" aparece na barra superior.',
        'Você pode continuar consultando caixas e enfileirando atribuições ou atualizações GPS.',
        'Ao recuperar o sinal, todas as alterações sincronizam automaticamente.'
      ],
      tip: 'Instale o aplicativo pelo botão "APK" na barra superior para usar como app nativo.'
    }
  }
};
