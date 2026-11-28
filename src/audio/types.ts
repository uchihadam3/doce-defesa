/** Public audio types of Doce Defesa (re-exported by ./index). */

export type MusicId =
  | 'menu' // title + main menu: a sweet music-box waltz with soft strings (the main theme)
  | 'map' // world map / level select: light, walking-tempo variation of the main theme, plucky
  | 'shop' // Dona Cocada's shop: cozy bossa nova, nylon guitar, brushed drums, vibraphone
  | 'battle1' // World 1 battle: upbeat chorinho groove, loopable, intensity layers
  | 'boss1' // World 1 boss (Sargento Colherada): comedic-tense march
  | 'cine_wonder' // cutscene: magic awakening at midnight
  | 'cine_love' // cutscene: the newlyweds, tender romantic theme
  | 'cine_danger' // cutscene: ants invade, sneaky pizzicato tension that rises
  | 'cine_sad' // cutscene: Canela is carried away, minor version of the love theme
  | 'cine_hope' // cutscene: Cravo decides to go after her, building, hopeful, brave
  | 'credits' // end/credits: full warm arrangement of the main theme
  // World 2 — "Pomar Cristalizado" (grandma's orchard at dawn)
  | 'battle2' // World 2 battle: bright baião / forró pé-de-serra (zabumba, triangle, sanfona), intensity layers
  | 'boss2' // World 2 boss (Dona Lagarta): sly chromatic 3/4 crawl that turns into the Borboleta-Rainha's airy waltz at intensity 1
  | 'cine_orchard' // cutscene: dawn over the crystal orchard, the main theme on flute then sanfona
  | 'cine_friend' // cutscene: Canela befriends the ant princess (music box, pizzicato, clarinet)
  | 'cine_lagarta' // cutscene: comic-ominous reveal of Dona Lagarta munching (low reeds, crunches)
  // World 3 — "Lago de Chocolate" (pink dusk over a chocolate lake)
  | 'battle3' // World 3 battle: swaying carimbó (curimbó drums, maracas, cavaquinho, clarinet/flute)
  | 'boss3' // World 3 boss (Capitão Besourão): D-minor sea-shanty waltz, oompah → brass theme → full crew
  | 'cine_lake' // cutscene: the main theme at dusk on vibraphone and flute
  | 'cine_captain' // cutscene: the Captain's pompous-comic theme
  // World 4 — "Bosque de Algodão-Doce" (night)
  | 'battle4' // World 4 battle: dreamy ciranda (surdo, ganzá, harp, guitar, flute lullaby)
  | 'boss4' // World 4 boss (Dona Aranha): sly A-minor tango (habanera pizz, sanfona, knitting clicks)
  | 'cine_night' // cutscene: the main theme as a lullaby on music box and celesta
  | 'cine_aranha' // cutscene: Dona Aranha's tango, slow and spooky
  // World 5 — "Picos de Sorvete"
  | 'battle5' // World 5 battle: sparkly D-major skating waltz (harp oom-pah-pah, glock, clarinet, sleigh bells)
  | 'boss5' // World 5 boss (Barão Gélido): pompous D-minor minuet (pizz, marimba, violin, brass)
  | 'cine_snow' // cutscene: the main theme as a slow skating waltz on celesta
  | 'cine_barao' // cutscene: the Barão's minuet, slow and frosty
  // World 6 — "Vulcão de Caramelo"
  | 'battle6' // World 6 battle: hot B-flat frevo (tuba, snare, surdo, clarinet, brass)
  | 'boss6' // World 6 boss (General Escorpião): D-minor maracatu (alfaias, gonguê, caixa, violin, brass)
  | 'cine_volcano' // cutscene: the main theme as a warm 3/4 on marimba
  | 'cine_escorpiao' // cutscene: the General's maracatu, slow and dark
  // World 7 — "Vila dos Biscoitos"
  | 'battle7' // World 7 battle: G-major xote (zabumba, triangle, viola, sanfona, flute)
  | 'boss7' // World 7 boss (Madame Centopeia): E-minor galope (tuba, snare, pizz, sanfona, brass)
  | 'cine_village' // cutscene: the main theme as a gentle 3/4 on viola and sanfona
  | 'cine_centopeia' // cutscene: the Madame's galope, slower and sneakier
  // World 8 — "Formigueiro Real" and the ending
  | 'battle8' // World 8 battle: proud F-major march (snare, tuba, pizz, guitar, brass)
  | 'boss8' // World 8 boss (Rainha Formiga): epic G-minor theme (ostinato, brass, choir, bells)
  | 'cine_anthill' // cutscene: the minor main theme, hushed
  | 'cine_rainha' // cutscene: the Queen's motif, slow and grand
  | 'cine_wedding' // the ending: the main theme as a triumphant wedding waltz
  // Secret World I — "Fábrica de Chiclete"
  | 'battle21' // bouncy D-major factory polka (tuba, marimba, wood block, clarinet)
  | 'boss21' // the Doctor's mad-scientist D-minor galop
  | 'cine_factory' // cutscene: the polka slow and sweet
  | 'cine_gafanhoto' // cutscene: the Doctor's sneaky motif
  // Secret World II — "Caverna de Rapadura"
  | 'battle51' // A-minor baião (zabumba, sanfona, viola)
  | 'boss51' // Dona Toupeira: stomping E-minor theme
  | 'cine_cave' // cutscene: the baião slow and echoing
  | 'cine_toupeira' // cutscene: the mole's sly motif
  // Secret World III — "O Banquete Proibido"
  | 'battle81' // grand B-flat waltz
  | 'boss81' // the King's pompous G-minor processional
  | 'cine_feast' // cutscene: the waltz soft and elegant
  | 'cine_escaravelho'; // cutscene: the King's motif

export type SfxId =
  // UI
  | 'ui_hover' | 'ui_click' | 'ui_back' | 'ui_open' | 'ui_close' | 'ui_buy' | 'ui_deny' | 'ui_tab' | 'ui_toggle'
  | 'coin' | 'coins' | 'star' | 'unlock' | 'page'
  // economy / placement
  | 'sugar_spawn' | 'sugar_collect' | 'place' | 'bake_ready' | 'cant'
  // sweets
  | 'cupcake_shoot' | 'sprinkle_hit' | 'algodao_puff' | 'paodemel_grunt' | 'brigadeiro_wake' | 'brigadeiro_roll'
  | 'brigadeiro_boom' | 'bowling_hit' | 'beijinho_shoot' | 'coconut_hit' | 'casadinho_blast' | 'wedding_bells' | 'wedding_kiss'
  | 'sweet_scared' | 'sweet_happy' | 'sweet_land'
  // ants & enemies
  | 'ant_hit' | 'ant_die' | 'ant_grab' | 'ant_lift' | 'cap_pop' | 'carry_alarm' | 'sweet_rescued' | 'sweet_lost'
  | 'slice_stolen' | 'slice_rescued' | 'slice_lost' | 'miner_dig' | 'miner_emerge' | 'ant_squeak'
  // power
  | 'power_ready' | 'power_cast' | 'sprinkle_rain'
  // boss
  | 'boss_roar' | 'boss_whistle' | 'boss_slam' | 'boss_clang' | 'boss_hurt' | 'boss_defeat'
  // flow
  | 'wave_bell' | 'final_bell' | 'new_enemy' | 'countdown'
  // story / cinematic
  | 'studio_logo' // Uchihadam Production intro (~5s): whoosh, embers, fire roar into a low gong
  | 'title_reveal' // Doce Defesa logo reveal (~3s): sugary sparkle glissando + bright chime + soft pop
  | 'whoosh' | 'sparkle' | 'heart_pop' | 'door_creak' | 'moon_chime' | 'tiny_steps' | 'gasp' | 'thud' | 'magic'
  // ── World 2 (rendered lazily: when a World-2 track starts, or on first use) ──
  // sweets
  | 'pop_shoot' // popcorn kettle: lid rattle + 2–3 soft pops
  | 'pop_land' // popcorn hits: crunchy pop burst
  | 'boing' // jujuba trampoline: rubbery pitched boing
  | 'lemon_spray' // zesty mist hiss (short, soft)
  | 'crumble' // paçoca crumbling
  | 'crumb_trap' // sticky crunch: an ant gets stuck in paçoca crumbs
  | 'spatula_lift' | 'spatula_drop' // the spatula tool: scrape + lift / soft thunk + sparkle
  // ants & critters
  | 'lemon_dodge' // little "eek" + scurry (an ant changes lane)
  | 'leaf_block' | 'leaf_drop' // leaf shield: papery thwap / leaf falls off
  | 'cricket_jump' | 'cricket_chirp' // grilo: chirp + spring hop / quiet ambient chirp
  | 'soldier_shove' // ant soldier shoves a sweet: oomph + slide
  | 'scout_dash' // batedora: quick skitter whoosh
  | 'trail_scent' // soft sparkly zip: a speed trail appears
  | 'tamandua_call' | 'tamandua_lick' // anteater: playful snuffle-whistle / long slurpy tongue sweep (~1 s)
  // boss: Dona Lagarta → casulo → Borboleta-Rainha
  | 'munch' // cartoon crunchy chomps (~1.5 s)
  | 'cocoon' // silk wrapping + hardening shimmer (~1.5 s)
  | 'cocoon_hatch' // cracking + magical bloom
  | 'butterfly_flap' // soft wing whooshes (~1 s)
  | 'butterfly_pollen' // sparkly pollen dust
  | 'lagarta_laugh' // greedy musical giggle
  // story / scene
  | 'bird_morning' // 2–3 gentle bird calls
  | 'branch_rustle'
  | 'veil_find' // Cravo finds Canela's veil: tender 3-note music-box motif + sparkle
  // ── World 3 — "Lago de Chocolate" (lazy too) ──
  | 'splash' | 'boia_place' | 'churro_shoot' | 'churro_hit' | 'vespa_buzz' | 'bombom_boom'
  | 'cannon_fire' | 'cannon_hit' | 'ship_sink' | 'beetle_bump' | 'ball_break' | 'nibble' | 'ram_bump' | 'spoon_slam' | 'choc_bubble'
  // ── World 4 — "Bosque de Algodão-Doce" (night, lazy too) ──
  | 'star_shoot' | 'star_land' | 'yawn' | 'hypno' | 'snuff' | 'moth_flutter' | 'web_wrap' | 'spider_drop' | 'web_wall' | 'web_break'
  | 'moon_on' | 'moon_off' | 'lua_power' | 'aranha_laugh' | 'owl_hoot'
  // ── World 5 — "Picos de Sorvete" (lazy too) ──
  | 'blizzard_wind' | 'freeze' | 'thaw' | 'ice_shoot' | 'ice_freeze' | 'scoop_drop' | 'skate' | 'flea_hop' | 'steam_puff'
  | 'barao_blow' | 'barao_laugh' | 'sol_power'
  // ── World 6 — "Vulcão de Caramelo" (lazy too) ──
  | 'rumble' | 'erupt_land' | 'umbrella_block' | 'caramel_stick' | 'caramel_crack' | 'quindim_burst' | 'fire_shoot' | 'fire_boom' | 'prick' | 'tatu_bump' | 'chew' | 'ember_burst' | 'sting' | 'scuttle' | 'escorpiao_laugh' | 'chuva_power'
  // ── World 7 — "Vila dos Biscoitos" (lazy too) ──
  | 'disc_throw' | 'disc_whoosh' | 'hole_pop' | 'hole_clang' | 'swallow' | 'fortune' | 'chomp' | 'lady_flutter' | 'shell_hide' | 'stomp' | 'wall_build' | 'centopeia_laugh' | 'train_power'
  // ── World 8 — "Formigueiro Real" (lazy too) ──
  | 'tunnel_in' | 'tunnel_out' | 'glare' | 'nut_throw' | 'nut_crack' | 'royal_decree' | 'rainha_laugh' | 'wing_buzz' | 'rice_power'
  // ── Mundo Secreto I — Fábrica de Chiclete ──
  | 'belt_move' | 'gum_blow' | 'bubble_trap' | 'bubble_pop' | 'gum_splat' | 'confete_shoot' | 'pudim_throw' | 'pudim_splat' | 'wind_up' | 'forklift' | 'gaf_hop' | 'gaf_lever' | 'gaf_laugh' | 'factory_horn'
  // ── Mundo Secreto II — Caverna de Rapadura ──
  | 'cave_rumble' | 'rock_fall' | 'twist_shoot' | 'screech' | 'horn_hit' | 'horn_break' | 'worm_pop' | 'jaw_bite' | 'mole_dig' | 'mole_up' | 'mole_laugh' | 'cave_drip'
  // ── Mundo Secreto III — O Banquete Proibido ──
  | 'table_spin' | 'spin_warn' | 'truffle_shoot' | 'manjar_wave' | 'fly_buzz' | 'fly_eat' | 'serve' | 'king_bang' | 'king_laugh' | 'feast_fanfare';

export type StingerId = 'victory' | 'defeat' | 'stars' | 'level_start' | 'world_clear';

export interface AudioApi {
  /** Call from the first user gesture (creates/resumes the AudioContext, starts pre-rendering). Safe to call many times. */
  unlock(): Promise<void>;
  /** Crossfade to a music track (null = fade out). Default fade 1.2s. Same track = no-op. */
  music(id: MusicId | null, opts?: { fade?: number }): void;
  /** Battle intensity 0..1: adds/removes layers of the battle/boss track smoothly. */
  intensity(v: number): void;
  /** One-shot. pan -1..1 (left/right of screen), vol 0..1 multiplier, pitch multiplier (1 = normal). */
  sfx(id: SfxId, opts?: { vol?: number; pan?: number; pitch?: number }): void;
  /** Short musical stingers; they duck the music briefly. 'stars' takes count 1..3 (plays rising notes). */
  stinger(id: StingerId, opts?: { count?: number }): void;
  /** Temporarily lower music (0..1 amount) for seconds (e.g. new-enemy card, pause menu). */
  duck(amount: number, seconds: number): void;
  setVolumes(v: { music?: number; sfx?: number }): void;
  /** Pause/resume everything (game paused / tab hidden). */
  setPaused(p: boolean): void;
}

export const MUSIC_IDS: MusicId[] = [
  'menu', 'map', 'shop', 'battle1', 'boss1', 'cine_wonder', 'cine_love', 'cine_danger', 'cine_sad', 'cine_hope', 'credits',
  'battle2', 'boss2', 'cine_orchard', 'cine_friend', 'cine_lagarta',
  'battle3', 'boss3', 'cine_lake', 'cine_captain',
  'battle4', 'boss4', 'cine_night', 'cine_aranha',
  'battle5', 'boss5', 'cine_snow', 'cine_barao',
  'battle6', 'boss6', 'cine_volcano', 'cine_escorpiao',
  'battle7', 'boss7', 'cine_village', 'cine_centopeia',
  'battle8', 'boss8', 'cine_anthill', 'cine_rainha', 'cine_wedding',
  'battle21', 'boss21', 'cine_factory', 'cine_gafanhoto',
  'battle51', 'boss51', 'cine_cave', 'cine_toupeira',
  'battle81', 'boss81', 'cine_feast', 'cine_escaravelho',
];

export const SFX_IDS: SfxId[] = [
  'ui_hover', 'ui_click', 'ui_back', 'ui_open', 'ui_close', 'ui_buy', 'ui_deny', 'ui_tab', 'ui_toggle',
  'coin', 'coins', 'star', 'unlock', 'page',
  'sugar_spawn', 'sugar_collect', 'place', 'bake_ready', 'cant',
  'cupcake_shoot', 'sprinkle_hit', 'algodao_puff', 'paodemel_grunt', 'brigadeiro_wake', 'brigadeiro_roll',
  'brigadeiro_boom', 'bowling_hit', 'beijinho_shoot', 'coconut_hit', 'casadinho_blast', 'wedding_bells', 'wedding_kiss',
  'sweet_scared', 'sweet_happy', 'sweet_land',
  'ant_hit', 'ant_die', 'ant_grab', 'ant_lift', 'cap_pop', 'carry_alarm', 'sweet_rescued', 'sweet_lost',
  'slice_stolen', 'slice_rescued', 'slice_lost', 'miner_dig', 'miner_emerge', 'ant_squeak',
  'power_ready', 'power_cast', 'sprinkle_rain',
  'boss_roar', 'boss_whistle', 'boss_slam', 'boss_clang', 'boss_hurt', 'boss_defeat',
  'wave_bell', 'final_bell', 'new_enemy', 'countdown',
  'studio_logo', 'title_reveal',
  'whoosh', 'sparkle', 'heart_pop', 'door_creak', 'moon_chime', 'tiny_steps', 'gasp', 'thud', 'magic',
  // World 2
  'pop_shoot', 'pop_land', 'boing', 'lemon_spray', 'crumble', 'crumb_trap', 'spatula_lift', 'spatula_drop',
  'lemon_dodge', 'leaf_block', 'leaf_drop', 'cricket_jump', 'cricket_chirp', 'soldier_shove', 'scout_dash', 'trail_scent',
  'tamandua_call', 'tamandua_lick',
  'munch', 'cocoon', 'cocoon_hatch', 'butterfly_flap', 'butterfly_pollen', 'lagarta_laugh',
  'bird_morning', 'branch_rustle', 'veil_find',
  // World 3
  'splash', 'boia_place', 'churro_shoot', 'churro_hit', 'vespa_buzz', 'bombom_boom',
  'cannon_fire', 'cannon_hit', 'ship_sink', 'beetle_bump', 'ball_break', 'nibble', 'ram_bump', 'spoon_slam', 'choc_bubble',
  // World 4
  'star_shoot', 'star_land', 'yawn', 'hypno', 'snuff', 'moth_flutter', 'web_wrap', 'spider_drop', 'web_wall', 'web_break',
  'moon_on', 'moon_off', 'lua_power', 'aranha_laugh', 'owl_hoot',
  // World 5
  'blizzard_wind', 'freeze', 'thaw', 'ice_shoot', 'ice_freeze', 'scoop_drop', 'skate', 'flea_hop', 'steam_puff',
  'barao_blow', 'barao_laugh', 'sol_power',
  // World 6
  'rumble', 'erupt_land', 'umbrella_block', 'caramel_stick', 'caramel_crack', 'quindim_burst', 'fire_shoot', 'fire_boom', 'prick', 'tatu_bump', 'chew', 'ember_burst', 'sting', 'scuttle', 'escorpiao_laugh', 'chuva_power',
  // World 7
  'disc_throw', 'disc_whoosh', 'hole_pop', 'hole_clang', 'swallow', 'fortune', 'chomp', 'lady_flutter', 'shell_hide', 'stomp', 'wall_build', 'centopeia_laugh', 'train_power',
  // World 8
  'tunnel_in', 'tunnel_out', 'glare', 'nut_throw', 'nut_crack', 'royal_decree', 'rainha_laugh', 'wing_buzz', 'rice_power',
  'belt_move', 'gum_blow', 'bubble_trap', 'bubble_pop', 'gum_splat', 'confete_shoot', 'pudim_throw', 'pudim_splat', 'wind_up', 'forklift', 'gaf_hop', 'gaf_lever', 'gaf_laugh', 'factory_horn',
  'cave_rumble', 'rock_fall', 'twist_shoot', 'screech', 'horn_hit', 'horn_break', 'worm_pop', 'jaw_bite', 'mole_dig', 'mole_up', 'mole_laugh', 'cave_drip',
  'table_spin', 'spin_warn', 'truffle_shoot', 'manjar_wave', 'fly_buzz', 'fly_eat', 'serve', 'king_bang', 'king_laugh', 'feast_fanfare',
];

export const STINGER_IDS: StingerId[] = ['victory', 'defeat', 'stars', 'level_start', 'world_clear'];
