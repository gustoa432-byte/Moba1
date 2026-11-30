import type {
  ArtifactId,
  BushZone,
  EnemyKind,
  HeroId,
  TalentOption,
  WallRect,
} from './types';

export const WORLD_WIDTH = 1200;
export const WORLD_HEIGHT = 700;

export const DAY_NIGHT_HALF_CYCLE = 40; // GDD §4.1: changes every 40 seconds
export const RIFT_RUNE_RESPAWN = 26;

export const SAMI_BASE_RADIUS = 26;
export const SAMI_MAX_RADIUS = 42;
export const SAMI_BASE_SPEED = 255;
export const SAMI_BASE_HP = 1200;
export const SAMI_DRAGEE_HP_BONUS = 150;
export const SAMI_DRAGEE_HEAL = 280;

export const HOOK_SPEED = 800;
export const HOOK_RETURN_MULT = 1.32;
export const HOOK_PULL_MULT = 1.18;
export const HOOK_MAX_DIST = 560;
export const HOOK_HIT_RADIUS = 16;
export const HOOK_DAMAGE = 185;
export const HOOK_RICOCHET_BONUS_DAMAGE = 65;
export const HOOK_MISS_COOLDOWN = 1.15;
export const HOOK_HIT_COOLDOWN = 1.45;

export const SMOKE_RADIUS = 122;
export const SMOKE_ENEMY_DPS = 145;
export const SMOKE_SELF_DPS = 24;
export const SMOKE_SLOW_FACTOR = 0.45;

export const ULT_DURATION = 1.8;
export const ULT_COOLDOWN = 5.0;
export const ULT_DPS = 275;
export const ULT_VAMP_RATIO = 1.15;
export const ULT_EXTRA_RANGE = 52;

// Lora (Witch of Forest Charms) constants matching GDD §5.3
export const LORA_PULL_BASE_SPEED = 140; // Exact 140 ms vector pull from GDD!
export const LORA_SIREN_RADIUS = 270;
export const LORA_SIREN_DURATION = 3.8;
export const LORA_FLASH_DELAY = 0.4;
export const LORA_FLASH_STUN = 1.2;

// Ren (Blade Fox) constants matching GDD §5.12
export const REN_DASH_DIST = 220;
export const REN_RETURN_DELAY = 0.55;
export const REN_ULT_RADIUS = 230;

export const MAX_ATTACK_TOKENS = 3;
export const PARTICLE_POOL_SIZE = 280;
export const FLOATING_POOL_SIZE = 48;

export const DRAGEE_COLORS = [
  '#F472B6',
  '#38BDF8',
  '#FACC15',
  '#A3E635',
  '#C084FC',
  '#FB923C',
] as const;

export interface HeroDefinition {
  id: HeroId;
  name: string;
  title: string;
  faction: string;
  role: string;
  baseHp: number;
  baseSpeed: number;
  baseRadius: number;
  accentColor: string;
  primaryName: string;
  primaryHint: string;
  skillName: string;
  skillHint: string;
  ultName: string;
  ultHint: string;
  ultCooldown: number;
  summary: string;
}

export const HERO_DEFINITIONS: Record<HeroId, HeroDefinition> = {
  samy: {
    id: 'samy',
    name: 'Сэми',
    title: 'Дзен-Швейцар',
    faction: 'Разлом Эпох',
    role: 'Танк-ловец',
    baseHp: SAMI_BASE_HP,
    baseSpeed: SAMI_BASE_SPEED,
    baseRadius: SAMI_BASE_RADIUS,
    accentColor: '#C81D25',
    primaryName: 'Бархатный канат',
    primaryHint: '1 рикошет · Притянуть',
    skillName: 'Сладкий угар',
    skillHint: 'Дым + замедление',
    ultName: 'Обслуживание Люкс',
    ultHint: 'Укус в упор + вампиризм',
    ultCooldown: ULT_COOLDOWN,
    summary:
      'Хук с 1 рикошетом от стен и колонн, облако драже и вампирический укус с бесконечным ростом HP.',
  },
  ren: {
    id: 'ren',
    name: 'Рэн',
    title: 'Лис-клинок',
    faction: 'Разлом Эпох',
    role: 'Ассасин',
    baseHp: 940,
    baseSpeed: 295,
    baseRadius: 23,
    accentColor: '#F97316',
    primaryName: 'Парные клинки',
    primaryHint: 'Быстрый выпад-клив',
    skillName: 'Выпад Тени',
    skillHint: 'Крит + возврат в силуэт',
    ultName: 'Танец Клинков',
    ultHint: 'Серия ударов по всем',
    ultCooldown: 6.5,
    summary:
      'Проскальзывает сквозь врагов с крит-ударом и возвращается в теневой силуэт через 0.55 сек.',
  },
  lora: {
    id: 'lora',
    name: 'Лора',
    title: 'Ведьма Лесных Чар',
    faction: 'Древний Орден',
    role: 'Маг-контроль',
    baseHp: 900,
    baseSpeed: 265,
    baseRadius: 23,
    accentColor: '#34D399',
    primaryName: 'Сгусток пыльцы',
    primaryHint: 'Дальний выстрел · Дурман',
    skillName: 'Вспышка Чар',
    skillHint: 'Стан 1.2с по области',
    ultName: 'Зов Сирены',
    ultHint: 'Вектор тяги 140 мс',
    ultCooldown: 7.5,
    summary:
      'Гипнотическая вспышка чар и ульта-вектор, неумолимо притягивающая врагов во время стрельбы.',
  },
};

export interface ArtifactDefinition {
  id: ArtifactId;
  name: string;
  shortName: string;
  cooldown: number;
  description: string;
}

export const ARTIFACT_DEFINITIONS: Record<ArtifactId, ArtifactDefinition> = {
  blink: {
    id: 'blink',
    name: 'Блинк-модуль',
    shortName: 'Блинк',
    cooldown: 11,
    description: 'Мгновенный телепорт к курсору сквозь снаряды.',
  },
  bkb: {
    id: 'bkb',
    name: 'Эгида Чистоты',
    shortName: 'Эгида',
    cooldown: 14,
    description: '1.5 сек иммунитета к урону и контролю.',
  },
  force: {
    id: 'force',
    name: 'Импульс-жезл',
    shortName: 'Импульс',
    cooldown: 10,
    description: 'Резкий тактический рывок вперёд по направлению.',
  },
  blademail: {
    id: 'blademail',
    name: 'Шипованный Панцирь',
    shortName: 'Панцирь',
    cooldown: 13,
    description: '2 сек возвращает 70% входящего урона врагам.',
  },
};

export const HERO_TALENTS: Record<HeroId, TalentOption[]> = {
  samy: [
    {
      id: 'samy_hook_reach',
      hero: 'samy',
      title: 'Длинный Бархат',
      description: 'Дальность хука-рикошета увеличена на +25%.',
      statTag: '+25% Хук',
    },
    {
      id: 'samy_smoke_wide',
      hero: 'samy',
      title: 'Густой Угар',
      description: 'Радиус облака «Сладкий Угар» увеличен на +30%.',
      statTag: '+30% Дым',
    },
    {
      id: 'samy_ult_vamp',
      hero: 'samy',
      title: 'Королевский Аппетит',
      description: 'Вампиризм ульты «Обслуживание Люкс» усилен на +40%.',
      statTag: '+40% Хил',
    },
    {
      id: 'samy_swift_step',
      hero: 'samy',
      title: 'Скороход Лобби',
      description: 'Постоянный бонус +35 к скорости бега Сэми.',
      statTag: '+35 МС',
    },
  ],
  ren: [
    {
      id: 'ren_shadow_crit',
      hero: 'ren',
      title: 'Лезвие Сумерек',
      description: 'Крит-урон «Выпада Тени» увеличен на +45%.',
      statTag: '+45% Крит',
    },
    {
      id: 'ren_dance_wide',
      hero: 'ren',
      title: 'Вихрь Клинков',
      description: 'Радиус ульты «Танец Клинков» больше на +35%.',
      statTag: '+35% Радиус',
    },
    {
      id: 'ren_swift_fox',
      hero: 'ren',
      title: 'Лисий Шаг',
      description: 'Постоянный бонус +40 к скорости передвижения.',
      statTag: '+40 МС',
    },
  ],
  lora: [
    {
      id: 'lora_deep_charm',
      hero: 'lora',
      title: 'Глубокий Гипноз',
      description: '«Вспышка Чар» оглушает врагов на +0.5 сек дольше.',
      statTag: '+0.5с Стан',
    },
    {
      id: 'lora_strong_siren',
      hero: 'lora',
      title: 'Неотвратимый Зов',
      description: 'Вектор тяги «Зова Сирены» усилен со 140 до 195 мс.',
      statTag: '195 мс Тяга',
    },
    {
      id: 'lora_moth_wings',
      hero: 'lora',
      title: 'Крылья Мотылька',
      description: 'Постоянный бонус +35 к скорости передвижения Лоры.',
      statTag: '+35 МС',
    },
  ],
};

export const ARENA_WALLS: WallRect[] = [
  // Outer Split-Era Rift perimeter walls
  { id: 'top', x: 44, y: 36, w: 1112, h: 28, kind: 'border' },
  { id: 'bottom', x: 44, y: 636, w: 1112, h: 28, kind: 'border' },
  { id: 'left', x: 44, y: 36, w: 28, h: 628, kind: 'border', era: 'past' },
  { id: 'right', x: 1128, y: 36, w: 28, h: 628, kind: 'border', era: 'future' },
  // Central Rift columns (Left-tinted Past runes / Right-tinted Cyber monoliths)
  { id: 'pillar-top', x: 560, y: 174, w: 52, h: 124, kind: 'pillar', era: 'past' },
  { id: 'pillar-bottom', x: 560, y: 402, w: 52, h: 124, kind: 'pillar', era: 'future' },
];

export const ARENA_BUSHES: BushZone[] = [
  // Past side: Ancient forest thickets
  { id: 'bush-past-top', x: 170, y: 108, w: 130, h: 78, era: 'past' },
  { id: 'bush-past-bottom', x: 170, y: 514, w: 130, h: 78, era: 'past' },
  // Future side: Cyber-Syndicate holographic camo fields
  { id: 'bush-future-top', x: 900, y: 108, w: 130, h: 78, era: 'future' },
  { id: 'bush-future-bottom', x: 900, y: 514, w: 130, h: 78, era: 'future' },
];

export interface WaveDefinition {
  title: string;
  subtitle: string;
  spawns: Array<{ kind: EnemyKind; x: number; y: number }>;
}

export const WAVE_DEFINITIONS: WaveDefinition[] = [
  {
    title: 'Раунд 1 · Бой 3 на 3',
    subtitle: 'Снайпер Грэй, Кабан Брут и Лис Рэн вышли на центр руин!',
    spawns: [
      { kind: 'sniper', x: 960, y: 210 },
      { kind: 'bruiser', x: 890, y: 375 },
      { kind: 'phantom', x: 830, y: 505 },
    ],
  },
  {
    title: 'Раунд 2 · Натиск Синдиката',
    subtitle: 'Двойной прорыв к Закатной Батарейке!',
    spawns: [
      { kind: 'sniper', x: 950, y: 185 },
      { kind: 'bruiser', x: 850, y: 350 },
      { kind: 'phantom', x: 910, y: 515 },
    ],
  },
  {
    title: 'Волна 3 · Минное поле',
    subtitle: 'Фантомы Векса ставят взрывные ловушки — используй артефакт [F]!',
    spawns: [
      { kind: 'phantom', x: 860, y: 200 },
      { kind: 'bruiser', x: 950, y: 355 },
      { kind: 'phantom', x: 860, y: 500 },
    ],
  },
  {
    title: 'Волна 4 · Натиск Эпох',
    subtitle: 'Смешанный отряд — лови Закатную Батарейку в центре разлома!',
    spawns: [
      { kind: 'sniper', x: 990, y: 160 },
      { kind: 'bruiser', x: 850, y: 265 },
      { kind: 'phantom', x: 860, y: 445 },
      { kind: 'sniper', x: 990, y: 545 },
    ],
  },
  {
    title: 'Волна 5 · Финал Разлома',
    subtitle: 'Последний натиск Кибер-Синдиката — удержи арену!',
    spawns: [
      { kind: 'bruiser', x: 850, y: 190 },
      { kind: 'sniper', x: 1010, y: 170 },
      { kind: 'phantom', x: 900, y: 350 },
      { kind: 'sniper', x: 1010, y: 530 },
      { kind: 'bruiser', x: 850, y: 510 },
    ],
  },
];

export const GODOT_PROTOTYPE_SCRIPT = `extends Node2D

# ==========================================
# РАЗЛОМ ЭПОХ (Rift Clash) — ПРОТОТИП GODOT 4 (Compatibility / OpenGL 3.3)
# Герой №1: СЭМИ (Дзен-Швейцар)
# WASD — Бег | ЛКМ — Бархатный канат (1 рикошет от стен!)
# ПРОБЕЛ — Сладкий угар (Дым из короны) | ПКМ — Ульта Обслуживание Люкс
# ==========================================

var sami_pos := Vector2(300, 320)
var sami_radius := 26.0
var sami_speed := 240.0
var sami_max_hp := 1200.0
var sami_hp := 1200.0
var dragee_stacks := 0
var dragee_colors := [Color.HOT_PINK, Color.CYAN, Color.GOLD, Color.GREEN_YELLOW, Color.VIOLET]

enum HookState { READY, FLYING, RETURNING, PULLING_ENEMY }
var hook_state := HookState.READY
var hook_pos := Vector2.ZERO
var hook_dir := Vector2.ZERO
var hook_bounce_point := Vector2.ZERO
var has_bounced := false
var hook_speed := 750.0
var hook_max_dist := 520.0
var hook_traveled := 0.0
var hook_cooldown := 0.0

var smoke_active := false
var smoke_radius := 115.0
var smoke_dps := 140.0
var smoke_self_dps := 25.0
var smoke_angle := 0.0

var ult_active := false
var ult_timer := 0.0
var ult_duration := 1.8
var ult_cooldown := 0.0
var ult_dps := 260.0

var enemy_pos := Vector2(800, 320)
var enemy_radius := 22.0
var enemy_max_hp := 900.0
var enemy_hp := 900.0
var enemy_alive := true
var enemy_respawn_timer := 0.0
var enemy_ai_dir := Vector2(0, 1)

var walls: Array[Rect2] = [
\tRect2(50, 40, 1050, 25),
\tRect2(50, 580, 1050, 25),
\tRect2(50, 40, 25, 565),
\tRect2(1075, 40, 25, 565),
\tRect2(520, 170, 40, 120),
\tRect2(520, 360, 40, 120)
]

func _ready() -> void:
\tvar label := Label.new()
\tlabel.position = Vector2(70, 70)
\tlabel.text = "РАЗЛОМ ЭПОХ: СЭМИ (Дзен-Швейцар)\\n[WASD] - Бег | [ЛКМ] - Хук с рикошетом | [ПРОБЕЛ] - Дым | [ПКМ] - Ульта"
\tadd_child(label)

func _unhandled_input(event: InputEvent) -> void:
\tif event is InputEventMouseButton and event.pressed and event.button_index == MOUSE_BUTTON_LEFT:
\t\tif hook_state == HookState.READY and hook_cooldown <= 0.0 and not ult_active:
\t\t\thook_state = HookState.FLYING
\t\t\thook_pos = sami_pos
\t\t\thook_dir = (get_global_mouse_position() - sami_pos).normalized()
\t\t\thook_traveled = 0.0
\t\t\thas_bounced = false
\tif event is InputEventMouseButton and event.pressed and event.button_index == MOUSE_BUTTON_RIGHT:
\t\tif ult_cooldown <= 0.0 and enemy_alive and not ult_active:
\t\t\tif sami_pos.distance_to(enemy_pos) <= sami_radius + enemy_radius + 45.0:
\t\t\t\tult_active = true
\t\t\t\tult_timer = ult_duration
\t\t\t\tult_cooldown = 5.0
\tif event is InputEventKey and event.pressed and event.keycode == KEY_SPACE:
\t\tsmoke_active = not smoke_active`;
