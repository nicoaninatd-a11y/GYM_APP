// Datos iniciales, copiados de la planilla "NA Gym" (hojas PLAN, SKILLS y Consideraciones).
// Solo se usan la primera vez que abres la app. Después todo se edita desde la app.
// Cada fila: bloque | ejercicio | categoría | series | reps | kg | descanso (seg) | minutos
const ESC = 'Calentamiento|Escapula Shurgs|Solo logro|1|20|3|20|5';
const ELA = 'Calentamiento|Elastico Mangito|Solo logro|2 cada rango|15x2 cada rango||20|5';
const EST = 'Noche|Estiramiento (10 min)|Solo logro|||||10';
const ABS = 'Mañanero|10 min ABS|Solo logro|||||10';

const SEED = {
  inicio: '2026-11-02',
  semanas: 16,
  rutinas: {
    UPPER: [ESC, ELA,
      'Sesión|Presbanca|Peso|3|10-8|60|180|15',
      'Sesión|Dips|Reps|3|12||120|10',
      'Sesión|Mancuernas en banca|Peso|1|6|10|120|10',
      'Sesión|Tricep pull overhead|Peso|3|12|10|120|10',
      'Sesión|Remo|Peso|3|10|50|120|10',
      'Sesión|Dominadas|Reps|3|8||120|10',
      'Sesión|10 min ABS|Solo logro|||||10',
      'Sesión|Estiramiento (10 min)|Solo logro|||||10'],
    LOWER: [
      'Calentamiento|Saltos en Cajon|Solo logro|3|10||30|5',
      'Calentamiento|Sentadilla|Solo logro|2|20||30|5',
      'Sesión|Sentadillas con Peso|Peso|3|10|70|180|15',
      'Sesión|Deadlift|Peso|2|10|80|120|10',
      'Sesión|Leg extensions|Peso|3|16|50|120|10',
      'Sesión|Abs inclinado con peso|Peso|2|15||120|10',
      'Sesión|Dominadas|Reps|3|10||120|10',
      'Sesión|Bici Estatica|Tiempo|||||45', EST],
    PUSH: [ABS, ESC, ELA,
      'Sesión|Presbanca inclinada|Peso||||180|15',
      'Sesión|Lateral Raises|Peso||||120|10',
      'Sesión|Shoulder Press|Peso||||120|10',
      'Sesión|Press Machine|Peso||||120|10',
      'Sesión|Chest Fly|Peso||||120|10',
      'Sesión|Press Landmine|Peso||||120|10', EST],
    PULL: [ABS, ESC, ELA,
      'Sesión|Dominadas con Peso|Peso||||180|15',
      'Sesión|Remo|Peso||||120|10',
      'Sesión|Bent Over Row|Peso||||120|10',
      'Sesión|Tricep pulldown|Peso||||120|10',
      'Sesión|Bayesian curl|Peso||||120|10',
      'Sesión|Tricep pull overhead|Peso||||120|10', EST],
    LEGS: [
      'Mañanero|10 min Handstand Progression|Solo logro|||||10',
      'Calentamiento|Saltos en Cajon|Solo logro|3|10||30|5',
      'Calentamiento|Sentadilla|Solo logro|2|20||30|5',
      'Sesión|Power Cleans|Peso||||180|15',
      'Sesión|Sentadillas con Peso|Peso||||120|10',
      'Sesión|Leg Press|Peso||||120|10',
      'Sesión|Romanian deadlift|Peso||||120|10',
      'Sesión|Abducción y Aducción Pierna|Peso||||120|10',
      'Sesión|Pantorrilla Maquina|Peso||||120|10', EST],
    'CARDIO/ACCESORIOS': [
      'Cardio|Correr|Distancia|||||',
      ESC.replace('Calentamiento', 'Hombro'), ELA.replace('Calentamiento', 'Hombro'),
      'Hombro|Reverse Fly Hombros|Peso||||120|10',
      'Hombro|Halo+Shoulder Press|Peso||||120|10',
      'Antebrazo|Dumbell Wrist Curl|Peso||||120|10',
      'Antebrazo|Dumbel Wrist Extention|Peso||||120|10',
      'Cuello|Calentamiento cuello: flexión y extensión en todos los rangos|Solo logro|||||5',
      'Cuello|Neck Curl|Reps||||120|10',
      'Cuello|Neck Extention|Reps||||120|10',
      'Cuello|Neck Rotation (R&L)|Reps||||120|10', EST],
  },
  alternativas: {
    'Escapula Shurgs': 'Hangs+Shrug', 'Elastico Mangito': 'Peso Mangito',
    'Presbanca': 'Presbanca inclinada', 'Mancuernas en banca': 'Bayesian curl',
    'Saltos en Cajon': 'Skipping', 'Abs inclinado con peso': 'Leg raise',
    'Correr': 'HIIT, Trekking, Box',
  },
  notas: {
    'Escapula Shurgs': 'Mantener arriba cada rep',
    'Elastico Mangito': 'Llevar a cabo todos los rangos de movimiento del manguito contra resistencia',
    'Saltos en Cajon': 'Buscar altura en el salto',
    'Sentadilla': 'Llegar bien profundo',
  },
  // nombre, estado, unidad de distancia ('' = solo tiempo)
  habilidades: [['Natación', 'Focus', 'm'], ['Escalada', 'Inactivo', ''], ['Box', 'Inactivo', ''], ['Basket', 'Inactivo', '']],
};
