#!/usr/bin/env node
// Reclassify existing data.json with improved keywords (no re-scraping needed)

const fs = require('fs');

const CATEGORIES = {
  paz: [
    'paz', 'peace', 'acuerdo de paz', 'peace agreement', 'reconciliación', 'reconciliacion', 'reconciliation',
    'posconflicto', 'postconflicto', 'post-conflict', 'cese al fuego', 'ceasefire', 'cease-fire',
    'negociación de paz', 'process of peace', 'proceso de paz', 'peacebuilding', 'peacekeeping',
    'comisión de la verdad', 'comision de la verdad', 'truth commission', 'verdad abierta',
    'reincorporación', 'reincorporacion', 'reincorporation', 'exguerrillero', 'exguerrillera', 'former guerr',
    'desmovilización', 'desmovilizacion', 'demobilization', 'demobilisation',
    'JEP', 'PDET', 'acuerdo final', 'firma del acuerdo', 'implementación del acuerdo',
    'silencio de los fusiles', 'silence of the guns', 'liderazgo social', 'social leadership',
    'cinco años', 'five years', 'searching for peace', 'buscando la paz', 'bittersweet',
    'ethnic chapter', 'capítulo étnico', 'unpaid balance', 'saldo pendiente'
  ],
  seguridad: [
    'seguridad', 'security', 'violencia', 'violence', 'crimen', 'crime', 'criminal',
    'crimen organizado', 'organized crime', 'organised crime', 'criminal governance',
    'criminalidad', 'delincuencia', 'delinquency', 'policía', 'policia', 'police',
    'fuerzas armadas', 'armed forces', 'fuerza pública', 'fuerza publica', 'ejército', 'ejercito', 'army', 'military',
    'milicia', 'militia', 'paramilitar', 'paramilitaries', 'guerrilla', 'FARC', 'ELN',
    'orden público', 'public order', 'inseguridad', 'conflict', 'armed conflict', 'conflicto armado',
    'cibercrimen', 'cybercrimen', 'cybercrime', 'defensa', 'defense', 'defence',
    'armas', 'weapons', 'fusil', 'governance of violence', 'war', 'guerra',
    'Catatumbo', 'tri-border', 'frontera ilícita',
    'militarización', 'militarizacion', 'militarization', 'bacrim', 'bandas criminales',
    'ilegalidad', 'illegality', 'crimen transnacional', 'transnational crime',
    'pandillas', 'gangs', 'extorsión', 'extorsion', 'extortion', 'secuestro', 'kidnapping'
  ],
  drogas: [
    'droga', 'drug', 'narcotráfico', 'narcotrafico', 'drug trafficking', 'narcótico', 'narcotico', 'narcotic',
    'coca', 'cocaína', 'cocaina', 'cocaine', 'ilícito', 'ilicito', 'illicit',
    'cultivo ilícito', 'cultivo ilicito', 'illicit crop', 'illicit frontier',
    'estupefaciente', 'psicoactivo', 'psychoactive', 'heroína', 'heroina', 'heroin',
    'marihuana', 'cannabis', 'opiáceo', 'opiaceo', 'opioid',
    'PNIS', 'sustitución de cultivos', 'sustitucion de cultivos', 'crop substitution',
    'drogas ilegales', 'illegal drugs', 'antidrogas', 'antidorgas', 'drug policy', 'política de drogas',
    'UNGASS', 'ungass', 'control de la oferta', 'supply control', 'lucha contra las drogas',
    'war on drugs', 'política antidroga'
  ],
  sindicatos: [
    'sindicato', 'sindical', 'sindicalismo', 'sindicalista', 'trade union', 'labor union', 'labour union',
    'central obrera', 'CGT', 'CUT', 'CTC', 'organización sindical', 'organizacion sindical',
    'movimiento obrero', 'huelga', 'strike', 'negociación colectiva', 'negociacion colectiva',
    'collective bargaining', 'convenio colectivo', 'collective agreement', 'unión sindical', 'union sindical',
    'organización de trabajadores', 'organizacion de trabajadores', 'workers organization'
  ],
  'derechos laborales': [
    'derechos laborales', 'labor rights', 'labour rights', 'laboral', 'trabajo digno', 'decent work',
    'trabajo decente', 'condiciones de trabajo', 'working conditions', 'empleo', 'employment',
    'empleado', 'trabajador', 'trabajadora', 'worker', 'salario mínimo', 'salario minimo', 'minimum wage',
    'informalidad laboral', 'informal labor', 'informal labour', 'precarización', 'precarizacion', 'precarious work',
    'contrato laboral', 'labor contract', 'reforma laboral', 'labor reform', 'explotación laboral',
    'explotacion laboral', 'labor exploitation', 'workforce', 'mano de obra',
    'trabajo del futuro', 'future of work', 'riders', 'plataformas digitales de trabajo',
    'economía del cuidado', 'economy of care', 'care economy', 'trabajo no remunerado',
    'pensión', 'pension', 'reforma pensional', 'sistema pensional', 'covid-19 trabajo',
    'trabajo en colombia'
  ],
  'medio ambiente': [
    'medio ambiente', 'ambiente', 'environment', 'environmental', 'ambiental', 'ecología', 'ecologia', 'ecological',
    'ecológico', 'ecologico', 'biodiversidad', 'biodiversity', 'recursos naturales', 'natural resources',
    'ecosistema', 'ecosystem', 'deforestación', 'deforestacion', 'deforestation',
    'contaminación', 'contaminacion', 'pollution', 'bosque', 'forest', 'selva', 'jungle', 'Amazon',
    'sostenibilidad', 'sustainability', 'sostenible', 'sustainable', 'sustentable',
    'Escazú', 'Escazu', 'licenciamiento ambiental', 'environmental licensing',
    'environmental degradation', 'degradación ambiental',
    'agua', 'water resources', 'recursos hídricos', 'calidad del aire', 'air quality',
    'cuenca', 'river basin', 'ciénaga', 'cienaga', 'humedal', 'wetland', 'pesca', 'fishing',
    'sector extractivo', 'extractive sector', 'extractivismo', 'minería', 'mineria', 'mining',
    'paisaje', 'landscape', 'conservación', 'conservacion', 'conservation',
    'planicies inundables', 'floodplain', 'Magdalena', 'Cauca', 'cambio estructural socioecológico',
    'socioecológico', 'socioecologico', 'transformación social-ecológica', 'social-ecological',
    'Orinoquia', 'Orinoqu', 'Orinoquía', 'Orinoco', 'Ciénaga Grande', 'Cienaga Grande',
    'Río+20', 'Rio+20', 'Río 20', 'Rio 20', 'cumbre ambiental', 'cumbre del clima',
    'green', 'verde', 'inversión verde', 'green investment'
  ],
  'transición energética': [
    'energía', 'energia', 'energy', 'energético', 'energetico', 'energetic',
    'transición energética', 'transicion energetica', 'energy transition',
    'energía renovable', 'energia renovable', 'renewable energy', 'renewables',
    'carbono', 'carbon', 'descarbonización', 'descarbonizacion', 'decarbonization',
    'cambio climático', 'cambio climatico', 'climate change', 'clima', 'climate',
    'combustible fósil', 'combustible fosil', 'fossil fuel', 'carbón', 'coal',
    'petróleo', 'petroleo', 'oil', 'gas natural', 'natural gas',
    'solar', 'eólica', 'eolica', 'wind', 'emisiones', 'emissions',
    'calentamiento global', 'global warming', 'COP', 'net zero', 'neutralidad climática'
  ],
  participación: [
    'participación política', 'participacion politica', 'political participation',
    'democracia', 'democracy', 'democrático', 'democratico', 'democratic',
    'electoral', 'elecciones', 'election', 'elections', 'voto', 'vote', 'voting',
    'votación', 'votacion', 'ciudadanía', 'ciudadania', 'citizenship', 'ciudadano', 'citizen',
    'representación política', 'representacion politica', 'political representation',
    'partido político', 'partido politico', 'political party', 'sufragio', 'suffrage',
    'gobernanza', 'governance', 'gobernabilidad', 'governability',
    'congreso', 'congress', 'legislatura', 'legislature', 'parliament', 'parlamento',
    'legislativo', 'legislative', 'reforma política', 'politica exterior', 'foreign policy',
    'ultraderecha', 'far right', 'extrema derecha', 'movimiento político', 'político', 'politico',
    'política pública', 'politica publica', 'public policy',
    'ordenamiento territorial', 'territorial planning', 'era Petro', 'gobierno Petro',
    'sociedad civil', 'civil society', 'advocacy', 'cabildeo',
    'geopolítica', 'geopolitica', 'geopolitical', 'multilateralismo', 'multilateralism',
    'globalización', 'globalizacion', 'globalization', 'relaciones internacionales',
    'international relations', 'política exterior', 'Caribe', 'Venezuela', 'autoritarismo',
    'authoritarianism', 'populismo', 'polarización', 'polarizacion', 'polarization',
    'movimiento social', 'social movement', 'internet governance',
    'internet', 'gobernanza de internet', 'acuerdo comercial', 'trade agreement',
    'unión europea', 'union europea', 'European Union', 'reforma', 'reform',
    'concejalas', 'concejales', 'alcaldía', 'alcaldia', 'municipio', 'municipal',
    'ciudad', 'city', 'urbano', 'urban', 'Medellín', 'medellin', 'Bogotá', 'bogota',
    'integración', 'integracion', 'integration', 'constituyente', 'constituyentes',
    'America Latina', 'América Latina', 'latinoamerica', 'latin america', 'APEC',
    'Asia', 'China', 'India', 'brasil', 'Brazil', 'Guatemala', 'geopolit'
  ],
  'derechos humanos': [
    'derechos humanos', 'human rights', 'DDHH', 'derechos fundamentales', 'fundamental rights',
    'violación de derechos', 'rights violation', 'defensor', 'defensora', 'defender',
    'víctima', 'victima', 'victim', 'tortura', 'torture', 'desaparición forzada', 'desaparicion forzada',
    'enforced disappearance', 'desplazamiento forzado', 'forced displacement', 'refugiado', 'refugee',
    'persecución', 'persecucion', 'persecution', 'discriminación', 'discriminacion', 'discrimination',
    'impunidad', 'impunity', 'reparación', 'reparacion', 'reparations', 'transitional justice',
    'justicia transicional', 'LGBTIQ', 'LGBTI', 'LGBT', 'género', 'genero', 'gender',
    'mujer', 'mujeres', 'woman', 'women', 'feminista', 'feminist', 'feminism', 'feminismo',
    'acoso sexual', 'sexual harassment', 'violencia de género', 'violencia de genero', 'gender violence',
    'étnico', 'etnico', 'ethnic', 'indígena', 'indigena', 'indigenous', 'afro', 'afrodescendiente',
    'unidad de búsqueda', 'search unit', 'disappearance gap',
    'arcoíris', 'arcoiris', 'activismo', 'activism',
    'xenofobia', 'xenophobia', 'migración', 'migracion', 'migration', 'migrante', 'migrant',
    'migratori', 'cárcel', 'carcel', 'prision', 'prisiones', 'penitenciar', 'hacinamiento', 'overcrowding',
    'privación de libertad', 'privacion de libertad', 'acceso a la justicia', 'access to justice',
    'reforma a la justicia', 'justice reform', 'dignidad', 'dignity', 'personas venezolanas',
    'flujos migratorio', 'políticas migratorias', 'politicas migratorias'
  ],
  'justicia social': [
    'justicia social', 'social justice', 'desigualdad', 'inequality', 'equidad', 'equity',
    'pobreza', 'poverty', 'inclusión social', 'inclusion social', 'social inclusion',
    'exclusión social', 'exclusion social', 'social exclusion', 'redistribución', 'redistribucion', 'redistribution',
    'brecha', 'gap', 'vulnerabilidad', 'vulnerability', 'vulnerable',
    'política social', 'politica social', 'social policy', 'protección social', 'proteccion social', 'social protection',
    'bienestar social', 'social welfare', 'welfare', 'desarrollo social', 'social development',
    'tributario', 'tributaria', 'tributación', 'tributacion', 'fiscal', 'impuesto', 'tax', 'taxation',
    'rural welfare', 'bienestar rural', 'desarrollo rural', 'rural development',
    'reforma agraria', 'agrarian reform', 'tierra', 'land reform', 'agro',
    'desarrollo productivo', 'productive development', 'política comercial', 'trade policy',
    'liderazgo comunitario', 'community leadership', 'comunidad',
    'cambio estructural', 'structural change', 'transformación social', 'social transformation',
    'economía', 'economia', 'economy', 'macroeconómica', 'macroeconomica', 'macroeconomic',
    'pensiones', 'pension reform', 'reforma pensional', 'seguridad social', 'social security',
    'servicios públicos', 'public services',
    'innovación', 'innovacion', 'innovation', 'tecnología', 'tecnologia', 'technology',
    'productividad', 'productivity', 'comercio', 'trade', 'competitividad', 'competitiveness'
  ],
  género: [
    'género', 'genero', 'gender', 'feminismo', 'feminista', 'feminist', 'feminism',
    'perspectiva de género', 'enfoque de género', 'transversalización de género', 'transversalizacion de genero',
    'igualdad de género', 'equidad de género', 'brecha de género', 'estudios de género',
    'violencia de género', 'violencia contra la mujer', 'violencia basada en género',
    'femicidio', 'feminicidio', 'feminicide',
    'mujer', 'mujeres', 'woman', 'women', 'femenino', 'femenina',
    'LGBTIQ', 'LGBTI', 'LGBT', 'diversidad sexual', 'identidad de género', 'orientación sexual',
    'machismo', 'patriarcado', 'sexismo', 'masculinidad', 'masculinidades',
    'economía feminista', 'feminist economics', 'teoría feminista',
    'acoso sexual', 'sexual harassment', 'violencia sexual', 'sexual violence',
    'derechos sexuales', 'derechos reproductivos', 'salud sexual', 'salud reproductiva',
    'empoderamiento de la mujer', 'women empowerment', 'arcoíris', 'arcoiris',
    'estudios feministas'
  ],
  paridad: [
    'paridad', 'parity', 'paridad de género', 'paridad política',
    'representación de mujeres', 'representación femenina', 'women in politics', 'women in power',
    'mujeres en la política', 'mujeres en política', 'mujeres políticas', 'mujeres en cargos',
    'liderazgo femenino', 'liderazgo de mujeres', "women's leadership", 'liderazgo político de mujeres',
    'cuota de género', 'cuota electoral', 'cuotas', 'quota', 'gender quota',
    'acción afirmativa', 'affirmative action', 'discriminación positiva',
    'candidatas', 'candidatura femenina', 'concejalas', 'alcaldesa', 'alcaldesas',
    'carrera de las mujeres', 'mujeres en el congreso', 'women in congress',
    'igualdad política', 'political equality', 'brecha de representación'
  ],
  juventud: [
    'juventud', 'joven', 'jóvenes', 'jovenes', 'youth', 'young', 'young people',
    'adolescente', 'adolescentes', 'adolescencia', 'adolescence',
    'niñez', 'niños', 'niñas', 'infancia', 'childhood', 'menor de edad', 'menores',
    'generación', 'generacional', 'intergeneracional', 'intergenerational',
    'estudiante', 'estudiantes', 'student', 'students', 'universitario', 'universitaria',
    'desempleo juvenil', 'youth unemployment', 'empleo juvenil', 'youth employment',
    'participación juvenil', 'youth participation', 'liderazgo juvenil', 'youth leadership',
    'movimiento estudiantil', 'student movement', 'primera infancia', 'early childhood',
    'política de juventud', 'youth policy', 'derechos de los niños', "children's rights"
  ],
  cuidado: [
    'cuidado', 'cuidadora', 'cuidadoras', 'cuidador', 'cuidadores', 'caregiver', 'caregiving',
    'economía del cuidado', 'care economy', 'economy of care', 'trabajo de cuidado', 'care work',
    'trabajo doméstico', 'domestic work', 'trabajo no remunerado', 'unpaid work', 'unpaid care',
    'trabajo del hogar', 'household work', 'labores domésticas',
    'crianza', 'maternidad', 'maternidade', 'paternidad',
    'conciliación laboral', 'conciliacion laboral', 'conciliación familia', 'conciliacion familia',
    'corresponsabilidad', 'co-responsabilidad', 'corresponsability',
    'sistema de cuidado', 'red de cuidado', 'políticas de cuidado', 'care policy',
    'dependencia funcional', 'adulto mayor', 'adultos mayores', 'vejez', 'envejecimiento',
    'discapacidad', 'disability', 'personas con discapacidad'
  ],
  internacional: [
    'internacional', 'international',
    'relaciones internacionales', 'international relations',
    'política exterior', 'politica exterior', 'foreign policy',
    'geopolítica', 'geopolitica', 'geopolitical', 'geopolit',
    'globalización', 'globalizacion', 'globalization',
    'multilateral', 'multilateralismo', 'multilateralism',
    'bilateral', 'diplomacia', 'diplomacy', 'diplomático', 'diplomatico', 'diplomatic',
    'integración regional', 'integracion regional', 'regional integration',
    'América Latina', 'America Latina', 'latinoamerica', 'latin america',
    'Caribe', 'Caribbean', 'Suramérica', 'Suramerica', 'South America',
    'Venezuela', 'Ecuador', 'Brasil', 'Brazil', 'Argentina', 'Chile', 'Perú', 'Peru',
    'Bolivia', 'México', 'Mexico', 'Guatemala', 'Centroamérica', 'Centroamerica',
    'Estados Unidos', 'United States', 'EEUU', 'USA',
    'China', 'Asia', 'India', 'APEC', 'Asia Pacífico', 'Asia Pacifico',
    'Unión Europea', 'Union Europea', 'European Union',
    'Naciones Unidas', 'United Nations', 'ONU', 'OEA', 'CELAC',
    'MERCOSUR', 'Mercosur', 'Unasur', 'Comunidad Andina', 'CAN',
    'tratado de libre comercio', 'free trade', 'TLC', 'acuerdo comercial',
    'ALBA', 'ALCA', 'Plan Puebla', 'Consejo de Seguridad',
    'guerra fría', 'cold war', 'imperialismo', 'imperialism'
  ],
  cooperación: [
    'cooperación', 'cooperacion', 'cooperation',
    'cooperación internacional', 'cooperacion internacional', 'international cooperation',
    'cooperación para el desarrollo', 'cooperacion para el desarrollo', 'development cooperation',
    'ayuda al desarrollo', 'development aid', 'aid',
    'asistencia para el desarrollo', 'asistencia oficial para el desarrollo', 'AOD', 'ODA',
    'cooperación técnica', 'cooperacion tecnica', 'technical cooperation',
    'cooperación sur-sur', 'cooperacion sur-sur', 'south-south cooperation',
    'cooperación triangular', 'triangular cooperation',
    'cooperación bilateral', 'bilateral cooperation', 'cooperación multilateral',
    'agencia de cooperación', 'donor', 'donante', 'financiamiento internacional',
    'international funding', 'fondo internacional', 'banco mundial', 'world bank',
    'BID', 'PNUD', 'UNDP', 'ONU', 'Naciones Unidas', 'United Nations'
  ]
};

function normalize(str) {
  if (!str) return '';
  return str.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
}

function classifyPublication(title, description, author) {
  const text = normalize(`${title} ${description || ''} ${author || ''}`);
  const matched = [];

  for (const [category, keywords] of Object.entries(CATEGORIES)) {
    for (const kw of keywords) {
      if (text.includes(normalize(kw))) {
        matched.push(category);
        break;
      }
    }
  }

  return matched;
}

const data = JSON.parse(fs.readFileSync('./data.json', 'utf8'));

let reclassified = 0;
for (const pub of data.publications) {
  const newCats = classifyPublication(pub.title, pub.description, pub.author);
  if (JSON.stringify(newCats) !== JSON.stringify(pub.categories)) reclassified++;
  pub.categories = newCats;
}

const catCounts = {};
for (const pub of data.publications) {
  if (pub.categories.length === 0) {
    catCounts['sin categoría'] = (catCounts['sin categoría'] || 0) + 1;
  }
  for (const cat of pub.categories) {
    catCounts[cat] = (catCounts[cat] || 0) + 1;
  }
}

console.log(`Reclassified ${reclassified} publications\n`);
console.log('Publications per category:');
for (const [cat, count] of Object.entries(catCounts).sort((a, b) => b[1] - a[1])) {
  console.log(`  ${cat}: ${count}`);
}

data.categories = Object.keys(CATEGORIES);
data.category_keywords = CATEGORIES;
fs.writeFileSync('./data.json', JSON.stringify(data, null, 2), 'utf8');
console.log('\ndata.json updated.');
