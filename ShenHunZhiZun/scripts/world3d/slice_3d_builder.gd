class_name Slice3DBuilder
extends Node3D
## Builds the continuous, organic 3D vertical slice of Tengjia City (Zhuo Clan quarter):
##   1. 破旧阁楼（卓文出生点，支持屋顶平滑透明淡出 + 残破玉鼎 + 春儿）
##   2. 卓家外院（蜿蜒青石巷道、民居、厨房、桃树、竹林、残破白墙黛瓦）
##   3. 演武场与觉魂碑（八角石台、发光青玉觉魂碑、木质擂台、青铜火盆）
##   4. 卓家内院与凝香阁（垂花牌楼、莲花水池、白石拱桥、回廊、碧瓦飞檐凝香阁、青瓦主殿）
##   5. 卓家大门与藤甲城商业街（城门楼、垛口城墙、两层木楼商铺、三色布篷摊位、万宝阁）
##   6. 实时光影、昼夜切换、薄雾、花瓣/元气粒子、距离裁剪、MultiMesh草丛实例化、建筑遮挡淡出

signal interactables_updated(hint: String)

var player: Player3D = null
var sun_light: DirectionalLight3D = null
var world_env: WorldEnvironment = null
var _fade_roofs: Array[Dictionary] = []        # {node, box_min, box_max, mats}
var _occluder_buildings: Array[Dictionary] = [] # {node, center, radius, mats}
var _lantern_lights: Array[OmniLight3D] = []
var _proximity_labels: Array[Dictionary] = []   # {label, pos, radius, text}
var _interact_spots: Array[Dictionary] = []     # {id, pos, label, message, radius}
var _npc_nodes: Array[Dictionary] = []          # {node, base_y, phase}
var _night_mode: int = 0                        # 0=Day, 1=Dusk, 2=Night
var _elapsed: float = 0.0

var _mat_cache: Dictionary = {}
var _model_cache: Dictionary = {}
var _water_mat: ShaderMaterial = null


func _ready() -> void:
	_setup_environment()
	_build_terrain_and_paths()
	_build_water_pond()
	_build_architecture_slice()
	_build_foliage_and_props()
	_build_multimesh_grass_and_petals()
	_build_particles()
	_build_npcs()
	_build_player()
	set_time_of_day(0)


func _load_tex(path: String) -> Texture2D:
	if ResourceLoader.exists(path):
		var r: Resource = ResourceLoader.load(path)
		if r is Texture2D:
			return r as Texture2D
	var gp: String = ProjectSettings.globalize_path(path)
	if FileAccess.file_exists(path):
		var img: Image = Image.load_from_file(gp)
		if img != null and not img.is_empty():
			return ImageTexture.create_from_image(img)
	return null


func _get_ground_mat(prefix: String, uv_scale: Vector3, roughness: float = 0.88, tint: Color = Color(0.68, 0.66, 0.62)) -> StandardMaterial3D:
	var key: String = "%s_%s_%s" % [prefix, str(uv_scale), str(tint)]
	if _mat_cache.has(key):
		return _mat_cache[key] as StandardMaterial3D
	var mat: StandardMaterial3D = StandardMaterial3D.new()
	var alb: Texture2D = _load_tex("res://assets_3d/textures/%s_albedo.png" % prefix)
	var nrm: Texture2D = _load_tex("res://assets_3d/textures/%s_normal.png" % prefix)
	var rgh: Texture2D = _load_tex("res://assets_3d/textures/%s_rough.png" % prefix)
	if alb != null:
		mat.albedo_texture = alb
	mat.albedo_color = tint
	if nrm != null:
		mat.normal_enabled = true
		mat.normal_texture = nrm
		mat.normal_scale = 1.4
	if rgh != null:
		mat.roughness_texture = rgh
	mat.roughness = roughness
	mat.uv1_scale = uv_scale
	mat.texture_filter = BaseMaterial3D.TEXTURE_FILTER_LINEAR_WITH_MIPMAPS
	_mat_cache[key] = mat
	return mat


func _spawn_glb(glb_name: String, pos: Vector3, yaw_deg: float = 0.0, scale_f: float = 1.0, add_box_col: Vector3 = Vector3.ZERO, fade_roof: bool = false, is_occluder: bool = false) -> Node3D:
	var path: String = "res://assets_3d/models/%s.glb" % glb_name
	var packed: PackedScene = null
	if _model_cache.has(path):
		packed = _model_cache[path] as PackedScene
	elif ResourceLoader.exists(path):
		packed = ResourceLoader.load(path) as PackedScene
		_model_cache[path] = packed
	if packed == null:
		push_warning("Slice3DBuilder: Missing GLB %s" % path)
		return Node3D.new()
	var inst: Node3D = packed.instantiate() as Node3D
	inst.position = pos
	inst.rotation_degrees.y = yaw_deg
	inst.scale = Vector3.ONE * scale_f
	add_child(inst)

	if add_box_col.length_squared() > 0.01:
		var body: StaticBody3D = StaticBody3D.new()
		body.position = pos + Vector3(0.0, add_box_col.y * 0.5, 0.0)
		body.rotation_degrees.y = yaw_deg
		var col: CollisionShape3D = CollisionShape3D.new()
		var box: BoxShape3D = BoxShape3D.new()
		box.size = add_box_col
		col.shape = box
		body.add_child(col)
		add_child(body)

	if fade_roof:
		var roof_meshes: Array[MeshInstance3D] = []
		_find_named_meshes(inst, "FadeRoof", roof_meshes)
		var unique_mats: Array[StandardMaterial3D] = []
		for mi in roof_meshes:
			for s in range(mi.get_surface_override_material_count()):
				var orig: Material = mi.get_active_material(s)
				if orig is StandardMaterial3D:
					var dup: StandardMaterial3D = (orig as StandardMaterial3D).duplicate() as StandardMaterial3D
					mi.set_surface_override_material(s, dup)
					unique_mats.append(dup)
		_fade_roofs.append({
			"center": pos,
			"half_x": 3.7 * scale_f,
			"half_z": 3.0 * scale_f,
			"mats": unique_mats,
		})

	if is_occluder:
		var all_meshes: Array[MeshInstance3D] = []
		_collect_all_meshes(inst, all_meshes)
		var occ_mats: Array[StandardMaterial3D] = []
		for mi in all_meshes:
			if "Stone" in mi.name or "Plinth" in mi.name or "Base" in mi.name:
				continue
			for s in range(mi.get_surface_override_material_count()):
				var orig: Material = mi.get_active_material(s)
				if orig is StandardMaterial3D and (orig as StandardMaterial3D).emission_enabled == false:
					var dup: StandardMaterial3D = (orig as StandardMaterial3D).duplicate() as StandardMaterial3D
					mi.set_surface_override_material(s, dup)
					occ_mats.append(dup)
		_occluder_buildings.append({"center": pos, "radius": 6.0 * scale_f, "mats": occ_mats})

	return inst


func _find_named_meshes(node: Node, substr: String, out: Array[MeshInstance3D]) -> void:
	if node is MeshInstance3D and substr in node.name:
		out.append(node as MeshInstance3D)
	for c in node.get_children():
		_find_named_meshes(c, substr, out)


func _collect_all_meshes(node: Node, out: Array[MeshInstance3D]) -> void:
	if node is MeshInstance3D:
		out.append(node as MeshInstance3D)
	for c in node.get_children():
		_collect_all_meshes(c, out)


func _add_point_light(pos: Vector3, color: Color, energy: float, rng: float) -> OmniLight3D:
	var l: OmniLight3D = OmniLight3D.new()
	l.position = pos
	l.light_color = color
	l.light_energy = energy
	l.omni_range = rng
	l.omni_attenuation = 1.5
	l.shadow_enabled = false
	add_child(l)
	_lantern_lights.append(l)
	return l


func _add_proximity_label(text: String, pos: Vector3, radius: float = 11.5) -> void:
	var lbl: Label3D = Label3D.new()
	lbl.text = text
	lbl.position = pos
	lbl.billboard = BaseMaterial3D.BILLBOARD_ENABLED
	var sys_font: SystemFont = SystemFont.new()
	sys_font.font_names = PackedStringArray(["Noto Serif CJK SC", "Noto Sans CJK SC", "Microsoft YaHei", "PingFang SC", "SimHei"])
	lbl.font = sys_font
	lbl.font_size = 38
	lbl.pixel_size = 0.0095
	lbl.outline_size = 14
	lbl.modulate = Color(0.99, 0.93, 0.72, 0.0)
	lbl.outline_modulate = Color(0.05, 0.04, 0.03, 0.0)
	lbl.no_depth_test = true
	add_child(lbl)
	_proximity_labels.append({"label": lbl, "pos": pos, "radius": radius})


func _setup_environment() -> void:
	world_env = WorldEnvironment.new()
	var env: Environment = Environment.new()
	var sky: Sky = Sky.new()
	var sky_mat: ProceduralSkyMaterial = ProceduralSkyMaterial.new()
	sky_mat.sky_top_color = Color(0.24, 0.38, 0.54)
	sky_mat.sky_horizon_color = Color(0.72, 0.68, 0.58)
	sky_mat.ground_bottom_color = Color(0.18, 0.22, 0.16)
	sky.sky_material = sky_mat
	env.sky = sky
	env.background_mode = Environment.BG_SKY
	env.ambient_light_source = Environment.AMBIENT_SOURCE_COLOR
	env.ambient_light_color = Color(0.56, 0.64, 0.72)
	env.ambient_light_energy = 0.28
	env.tonemap_mode = Environment.TONE_MAPPER_ACES
	env.tonemap_exposure = 0.78
	env.glow_enabled = true
	env.glow_intensity = 0.24
	env.glow_bloom = 0.06
	env.glow_hdr_threshold = 1.4
	env.fog_enabled = true
	env.fog_light_color = Color(0.56, 0.60, 0.58)
	env.fog_density = 0.0045
	env.fog_sky_affect = 0.2
	world_env.environment = env
	add_child(world_env)

	sun_light = DirectionalLight3D.new()
	sun_light.name = "SunLight"
	sun_light.shadow_enabled = true
	sun_light.shadow_bias = 0.03
	sun_light.shadow_normal_bias = 1.4
	sun_light.shadow_opacity = 0.78
	sun_light.directional_shadow_max_distance = 110.0
	sun_light.rotation_degrees = Vector3(-48.0, -32.0, 0.0)
	add_child(sun_light)


func set_time_of_day(mode: int) -> void:
	_night_mode = mode % 3
	var env: Environment = world_env.environment
	var sky_mat: ProceduralSkyMaterial = env.sky.sky_material as ProceduralSkyMaterial
	if _night_mode == 0:  # Rich warm atmospheric xianxia afternoon (no washed-out whites!)
		sun_light.light_color = Color(1.0, 0.88, 0.72)
		sun_light.light_energy = 0.76
		sun_light.rotation_degrees = Vector3(-44.0, -38.0, 0.0)
		env.ambient_light_energy = 0.24
		env.ambient_light_color = Color(0.56, 0.64, 0.74)
		env.tonemap_exposure = 0.78
		env.fog_light_color = Color(0.58, 0.62, 0.58)
		env.fog_density = 0.0042
		sky_mat.sky_top_color = Color(0.24, 0.38, 0.54)
		sky_mat.sky_horizon_color = Color(0.72, 0.68, 0.58)
		for l in _lantern_lights:
			l.light_energy = 1.25
	elif _night_mode == 1:  # Golden dusk / sunset
		sun_light.light_color = Color(1.0, 0.58, 0.30)
		sun_light.light_energy = 0.68
		sun_light.rotation_degrees = Vector3(-22.0, -68.0, 0.0)
		env.ambient_light_energy = 0.20
		env.ambient_light_color = Color(0.52, 0.38, 0.34)
		env.tonemap_exposure = 0.80
		env.fog_light_color = Color(0.48, 0.36, 0.28)
		env.fog_density = 0.0065
		sky_mat.sky_top_color = Color(0.16, 0.18, 0.32)
		sky_mat.sky_horizon_color = Color(0.76, 0.44, 0.26)
		for l in _lantern_lights:
			l.light_energy = 2.6
	else:  # Atmospheric moonlit night with glowing red lanterns & cyan stele!
		sun_light.light_color = Color(0.40, 0.56, 0.88)
		sun_light.light_energy = 0.26
		sun_light.rotation_degrees = Vector3(-54.0, 28.0, 0.0)
		env.ambient_light_energy = 0.12
		env.ambient_light_color = Color(0.14, 0.20, 0.32)
		env.tonemap_exposure = 0.88
		env.fog_light_color = Color(0.06, 0.09, 0.14)
		env.fog_density = 0.0085
		sky_mat.sky_top_color = Color(0.03, 0.05, 0.10)
		sky_mat.sky_horizon_color = Color(0.08, 0.12, 0.20)
		for l in _lantern_lights:
			l.light_energy = 4.2


func get_time_label() -> String:
	return ["午时 · 晴岚", "酉时 · 暮霞", "子时 · 月照"][_night_mode]


func _add_slab(pos: Vector3, size: Vector3, mat: Material, rot_y: float = 0.0, collide: bool = true) -> MeshInstance3D:
	var mi: MeshInstance3D = MeshInstance3D.new()
	var box: BoxMesh = BoxMesh.new()
	box.size = size
	mi.mesh = box
	mi.material_override = mat
	mi.position = pos
	mi.rotation_degrees.y = rot_y
	add_child(mi)
	if collide:
		var sb: StaticBody3D = StaticBody3D.new()
		sb.position = pos
		sb.rotation_degrees.y = rot_y
		var cs: CollisionShape3D = CollisionShape3D.new()
		var bs: BoxShape3D = BoxShape3D.new()
		bs.size = size
		cs.shape = bs
		sb.add_child(cs)
		add_child(sb)
	return mi


func _build_terrain_and_paths() -> void:
	# Base sprawling lush meadow valley (no harsh naked grid!)
	_add_slab(Vector3(6.0, -0.5, 2.0), Vector3(175.0, 1.0, 145.0), _get_ground_mat("ground_grass", Vector3(24, 20, 1), 0.94))

	# Elevated distant misty mountain ridges enclosing the horizon naturally
	var rock_mat: StandardMaterial3D = _get_ground_mat("wall_stone", Vector3(6, 4, 1), 0.92)
	for ridge in [
		[Vector3(-64, 8, -48), Vector3(44, 18, 28), 18.0],
		[Vector3(-24, 10, -68), Vector3(54, 22, 26), -8.0],
		[Vector3(36, 9, -62), Vector3(50, 20, 28), 14.0],
		[Vector3(78, 7, -18), Vector3(26, 15, 62), -12.0],
	]:
		_add_slab(ridge[0], ridge[1], rock_mat, ridge[2], false)

	# 1. Outer courtyard worn dirt + curved irregular flagstone walkways
	var dirt_mat: StandardMaterial3D = _get_ground_mat("ground_dirt", Vector3(5, 5, 1), 0.95)
	var flag_mat: StandardMaterial3D = _get_ground_mat("ground_flagstone", Vector3(3.5, 3.5, 1), 0.85)
	var plaza_mat: StandardMaterial3D = _get_ground_mat("ground_plaza_carved", Vector3(5, 5, 1), 0.78)
	_add_slab(Vector3(-12.0, 0.02, 16.0), Vector3(40.0, 0.08, 30.0), dirt_mat, -4.0)

	# Organic curving flagstone stepping avenue: Loft -> Outer Yard -> Martial Arena -> Inner Archway
	var path_pts: Array = [
		[Vector3(-26, 0.08, 17), Vector3(5.2, 0.08, 7.2), 18.0],
		[Vector3(-20, 0.08, 13.5), Vector3(5.0, 0.08, 8.5), 42.0],
		[Vector3(-12, 0.08, 10.0), Vector3(5.4, 0.08, 9.0), 68.0],
		[Vector3(-3.5, 0.08, 8.0), Vector3(5.4, 0.08, 10.0), 82.0],
		[Vector3(5.0, 0.08, 6.5), Vector3(5.8, 0.08, 10.5), 62.0],
		# Branch north to Inner Courtyard Archway
		[Vector3(2.5, 0.12, -3.5), Vector3(4.8, 0.14, 14.0), 8.0],
		# Branch south-east to Zhuo Gatehouse & Commercial Street
		[Vector3(10.0, 0.08, 17.5), Vector3(5.6, 0.08, 16.0), -28.0],
		[Vector3(22.0, 0.08, 25.0), Vector3(11.5, 0.08, 22.0), -58.0],
		[Vector3(36.0, 0.08, 22.0), Vector3(11.5, 0.08, 24.0), -72.0],
		[Vector3(50.0, 0.08, 19.0), Vector3(10.5, 0.08, 20.0), -80.0],
	]
	for p in path_pts:
		_add_slab(p[0], p[1], flag_mat, p[2])

	# 2. Martial Arena elevated carved stone plaza (演武场)
	_add_slab(Vector3(17.0, 0.14, -2.0), Vector3(28.0, 0.34, 24.0), plaza_mat, -6.0)
	_add_slab(Vector3(17.0, 0.34, -2.0), Vector3(20.0, 0.18, 16.0), _get_ground_mat("ground_plaza_carved", Vector3(4, 4, 1), 0.72), -6.0)

	# 3. Inner Zhuo Courtyard raised garden terrace (内院)
	_add_slab(Vector3(-12.0, 0.24, -28.0), Vector3(38.0, 0.56, 30.0), _get_ground_mat("ground_flagstone", Vector3(7, 6, 1), 0.8), 5.0)
	# Courtyard lush lawn beds flanking Ningxiang Pavilion
	_add_slab(Vector3(-22.5, 0.53, -34.0), Vector3(12.0, 0.08, 12.0), _get_ground_mat("ground_grass", Vector3(3, 3, 1), 0.94), 5.0)


func _build_water_pond() -> void:
	# Turquoise animated lotus pond sitting clearly ABOVE terrace slab (y=0.58 > terrace top 0.52)
	_water_mat = ShaderMaterial.new()
	var sh: Shader = Shader.new()
	sh.code = """
shader_type spatial;
render_mode blend_mix, depth_draw_opaque, cull_back, specular_schlick_ggx;
uniform vec3 shallow_col : source_color = vec3(0.10, 0.44, 0.48);
uniform vec3 deep_col : source_color = vec3(0.04, 0.18, 0.25);
void fragment() {
	float r1 = sin(UV.x * 28.0 + TIME * 1.4) * cos(UV.y * 24.0 - TIME * 1.1);
	float r2 = sin((UV.x + UV.y) * 38.0 - TIME * 1.8) * 0.5;
	float ripple = (r1 + r2) * 0.5 + 0.5;
	ALBEDO = mix(deep_col, shallow_col, ripple * 0.72 + 0.22);
	ROUGHNESS = 0.08 + ripple * 0.06;
	SPECULAR = 0.80;
	ALPHA = 0.94;
}
"""
	_water_mat.shader = sh
	var curb_mat: StandardMaterial3D = _get_ground_mat("wall_stone", Vector3(4, 1, 1), 0.9, Color(0.58, 0.55, 0.50))
	_add_slab(Vector3(-4.0, 0.54, -18.5), Vector3(17.2, 0.16, 11.6), curb_mat, 8.0, false)
	var pond: MeshInstance3D = MeshInstance3D.new()
	var pm: PlaneMesh = PlaneMesh.new()
	pm.size = Vector2(15.6, 10.0)
	pond.mesh = pm
	pond.material_override = _water_mat
	pond.position = Vector3(-4.0, 0.64, -18.5)
	pond.rotation_degrees.y = 8.0
	add_child(pond)

	# Floating emerald lily pads & pink lotus blossoms
	var pad_mat: StandardMaterial3D = StandardMaterial3D.new()
	pad_mat.albedo_color = Color(0.14, 0.36, 0.18)
	pad_mat.roughness = 0.72
	var lotus_mat: StandardMaterial3D = StandardMaterial3D.new()
	lotus_mat.albedo_color = Color(0.92, 0.46, 0.58)
	lotus_mat.roughness = 0.65
	for lp in [
		Vector3(-8.2, 0.66, -17.2), Vector3(-7.1, 0.66, -19.6), Vector3(-0.2, 0.66, -16.8),
		Vector3(1.1, 0.66, -19.5), Vector3(-6.4, 0.66, -21.0), Vector3(-0.9, 0.66, -20.8),
	]:
		var pad: MeshInstance3D = MeshInstance3D.new()
		var cm: CylinderMesh = CylinderMesh.new()
		cm.top_radius = 0.58
		cm.bottom_radius = 0.58
		cm.height = 0.04
		pad.mesh = cm
		pad.material_override = pad_mat
		pad.position = lp
		add_child(pad)
		if lp.x < -6.5 or lp.x > 0.5:
			var fl: MeshInstance3D = MeshInstance3D.new()
			var sm: SphereMesh = SphereMesh.new()
			sm.radius = 0.22
			sm.height = 0.22
			fl.mesh = sm
			fl.material_override = lotus_mat
			fl.position = lp + Vector3(0.0, 0.11, 0.0)
			add_child(fl)

	# White stone arch bridge spanning cleanly above the turquoise lotus pond
	_spawn_glb("bridge_stone_arch", Vector3(-3.8, 0.60, -18.5), 88.0, 1.12, Vector3(0.0, 0.0, 0.0))


func _build_architecture_slice() -> void:
	# === ZONE 1: 破旧阁楼（卓文出生点，支持屋顶平滑透明淡出！） ===
	_spawn_glb("loft_shabby", Vector3(-26.0, 0.06, 22.5), 24.0, 1.05, Vector3(0.0, 0.0, 0.0), true, false)
	# Colliders around back/side walls so player walks cleanly through the doorway
	_add_slab(Vector3(-26.0, 1.6, 19.3), Vector3(8.0, 3.0, 0.45), _get_ground_mat("wall_plaster", Vector3(1, 1, 1)), 24.0, true).visible = false
	_spawn_glb("jade_cauldron", Vector3(-24.8, 1.12, 21.8), 15.0, 0.92)
	_add_point_light(Vector3(-24.8, 2.2, 22.0), Color(0.28, 0.96, 0.84), 2.1, 7.5)
	_add_point_light(Vector3(-27.2, 3.0, 25.2), Color(1.0, 0.62, 0.24), 1.8, 9.0)
	_add_proximity_label("破旧阁楼 · 卓文居所", Vector3(-26.0, 6.4, 22.5), 13.0)
	_interact_spots.append({
		"id": "jade_ding",
		"pos": Vector3(-24.8, 0.8, 21.8),
		"radius": 3.4,
		"label": "[E] 察看 残破玉鼎",
		"message": "掌心玉鼎微微发烫，一丝古老玄奥的纹路一闪而逝（原著第0001章）。",
	})

	# === ZONE 2: 卓家外院（厨房、普通弟子居所、斑驳矮墙） ===
	_spawn_glb("house_common", Vector3(-13.5, 0.06, 24.0), -14.0, 1.05, Vector3(6.4, 3.5, 4.8), false, true)
	_add_point_light(Vector3(-12.5, 2.8, 26.8), Color(1.0, 0.64, 0.26), 1.5, 8.5)
	_add_proximity_label("卓家厨房", Vector3(-13.5, 5.8, 24.0), 11.0)

	_spawn_glb("house_common", Vector3(-18.5, 0.06, 6.5), 18.0, 1.0, Vector3(6.2, 3.5, 4.6), false, false)
	_spawn_glb("house_common", Vector3(-6.0, 0.06, 20.5), -108.0, 0.96, Vector3(6.0, 3.4, 4.4), false, true)
	_add_proximity_label("外院弟子居所", Vector3(-18.5, 5.5, 6.5), 9.5)

	# Weathered courtyard walls along organic angles (broken/varied, NOT rigid square!)
	for w in [
		[Vector3(-33, 0.0, 16), 88.0], [Vector3(-32, 0.0, 26), 102.0],
		[Vector3(-22, 0.0, 31), 16.0], [Vector3(-8, 0.0, 29), -12.0],
		[Vector3(-28, 0.0, 0.0), 8.0], [Vector3(-14, 0.0, -3.5), -4.0],
		[Vector3(-6, 0.0, -7.0), -10.0],
	]:
		_spawn_glb("courtyard_wall", w[0], w[1], 1.05, Vector3(6.0, 2.8, 0.7))

	# === ZONE 3: 演武场与觉魂碑 ===
	_spawn_glb("juexhun_stele", Vector3(17.5, 0.42, -3.5), -6.0, 1.15, Vector3(4.2, 6.0, 4.2))
	_add_point_light(Vector3(17.5, 4.2, -1.8), Color(0.22, 0.95, 0.85), 3.6, 15.0)
	_add_proximity_label("觉魂碑 · 觉魂仪式", Vector3(17.5, 8.2, -3.5), 14.0)
	_interact_spots.append({
		"id": "stele",
		"pos": Vector3(17.5, 0.5, -1.0),
		"radius": 4.2,
		"label": "[E] 触碰 觉魂碑",
		"message": "古碑微震，青芒流转——检测铠魂之日将至，玉鼎铠魂尚未显威（原著第0001章）。",
	})

	# Timber sparring stage
	_spawn_glb("sparring_stage", Vector3(25.0, 0.42, 3.8), -18.0, 0.88)
	_add_proximity_label("演武木台", Vector3(25.0, 5.2, 3.8), 10.5)

	# Bronze braziers flanking the ritual steps
	for bp in [Vector3(13.2, 0.42, 2.2), Vector3(21.5, 0.42, 0.8), Vector3(12.2, 0.42, -6.5), Vector3(22.5, 0.42, -7.8)]:
		_spawn_glb("brazier_bronze", bp, 0.0, 1.05, Vector3(1.1, 1.2, 1.1))
		_add_point_light(bp + Vector3(0.0, 1.6, 0.0), Color(1.0, 0.56, 0.16), 2.4, 9.5)

	# === ZONE 4: 卓家内院（垂花牌楼、凝香阁、青瓦主殿） ===
	_spawn_glb("archway_clan", Vector3(1.5, 0.18, -10.5), 8.0, 1.12)
	_add_point_light(Vector3(-0.6, 4.4, -9.2), Color(1.0, 0.34, 0.16), 2.2, 10.0)
	_add_point_light(Vector3(3.6, 4.4, -9.2), Color(1.0, 0.34, 0.16), 2.2, 10.0)
	_add_proximity_label("卓家内院牌楼", Vector3(1.5, 7.2, -10.5), 11.5)

	# Ningxiang Pavilion (凝香阁 — jade-glazed double-eave!)
	_spawn_glb("pavilion_ningxiang_jade", Vector3(-16.0, 0.52, -29.0), 12.0, 1.12, Vector3(9.6, 6.5, 6.8), false, true)
	_add_point_light(Vector3(-12.0, 4.6, -24.5), Color(1.0, 0.42, 0.18), 2.8, 12.0)
	_add_proximity_label("凝香阁（卓文原居所）", Vector3(-16.0, 11.2, -29.0), 14.5)
	_interact_spots.append({
		"id": "ningxiang",
		"pos": Vector3(-15.0, 0.55, -23.0),
		"radius": 4.2,
		"label": "[E] 凝视 凝香阁",
		"message": "内院元气比外院充沛数倍，此处曾是卓文原本的居所（原著第0001章）。",
	})

	# Inner Clan Blue-tiled Grand Hall (潜龙阁/内院主殿)
	_spawn_glb("hall_inner_blue", Vector3(-1.5, 0.52, -33.5), -4.0, 1.18, Vector3(11.4, 7.0, 7.4), false, true)
	_add_point_light(Vector3(-1.5, 4.8, -28.0), Color(1.0, 0.46, 0.2), 2.6, 12.0)
	_add_proximity_label("潜龙阁 · 卓家内院", Vector3(-1.5, 11.6, -33.5), 13.5)

	# === ZONE 5: 卓家府门与藤甲城商业街 ===
	_spawn_glb("gatehouse_city", Vector3(12.5, 0.06, 18.5), -32.0, 0.92)
	_add_point_light(Vector3(10.5, 4.8, 21.0), Color(1.0, 0.42, 0.16), 2.5, 12.0)
	_add_proximity_label("卓家府门", Vector3(12.5, 8.8, 18.5), 13.0)

	# Commercial street 2-story ancient shops curving naturally east-southeast
	_spawn_glb("shop_twostory", Vector3(26.0, 0.06, 17.5), -18.0, 1.05, Vector3(8.2, 5.5, 6.0), false, true)
	_spawn_glb("shop_twostory", Vector3(36.0, 0.06, 14.5), -14.0, 1.08, Vector3(8.4, 5.5, 6.0), false, true)
	_spawn_glb("shop_twostory", Vector3(28.5, 0.06, 33.0), 160.0, 1.04, Vector3(8.2, 5.5, 6.0), false, true)
	_add_point_light(Vector3(26.0, 3.6, 21.5), Color(1.0, 0.56, 0.22), 2.4, 11.0)
	_add_point_light(Vector3(36.0, 3.6, 18.5), Color(1.0, 0.56, 0.22), 2.4, 11.0)
	_add_point_light(Vector3(28.5, 3.6, 29.0), Color(1.0, 0.52, 0.2), 2.2, 11.0)

	# Golden-red 3-tier Wanbao Pavilion (万宝阁 — landmark anchor of commercial street!)
	_spawn_glb("pagoda_wanbao", Vector3(47.5, 0.06, 25.5), -24.0, 1.08, Vector3(6.8, 9.0, 6.8), false, true)
	_add_point_light(Vector3(44.5, 4.4, 27.5), Color(1.0, 0.65, 0.22), 3.2, 14.0)
	_add_proximity_label("万宝阁 · 藤甲城商市", Vector3(47.5, 11.5, 25.5), 16.0)

	# Outer city wall segment along north-east street flank
	for wx in [Vector3(44.0, 0.0, 6.5), Vector3(52.0, 0.0, 5.5)]:
		_spawn_glb("wall_city_segment", wx, -8.0, 1.05, Vector3(8.0, 5.5, 2.6))

	# Colorful cloth-awning market stalls displaying glowing spirit crystals
	var stalls: Array = [
		["stall_market_red", Vector3(22.0, 0.08, 22.8), -16.0],
		["stall_market_blue", Vector3(31.2, 0.08, 20.6), -12.0],
		["stall_market_ochre", Vector3(39.0, 0.08, 19.6), -15.0],
		["stall_market_red", Vector3(34.5, 0.08, 29.2), 165.0],
		["stall_market_blue", Vector3(24.0, 0.08, 30.8), 162.0],
	]
	for st in stalls:
		_spawn_glb(st[0], st[1], st[2], 1.0, Vector3(3.0, 2.2, 1.6))
		_add_point_light(st[1] + Vector3(0.0, 1.8, 0.0), Color(0.32, 0.88, 0.96), 0.9, 5.2)


func _build_foliage_and_props() -> void:
	# Stone lanterns lining curved path
	for lp in [
		Vector3(-21.0, 0.08, 16.2), Vector3(-11.0, 0.08, 12.8), Vector3(0.5, 0.08, 10.6),
		Vector3(0.2, 0.12, -2.5), Vector3(-9.5, 0.52, -22.5), Vector3(-20.0, 0.52, -22.0),
		Vector3(19.5, 0.08, 25.0), Vector3(36.0, 0.08, 24.5),
	]:
		_spawn_glb("lantern_stone", lp, 0.0, 1.02)
		_add_point_light(lp + Vector3(0.0, 1.5, 0.0), Color(1.0, 0.68, 0.28), 1.6, 8.0)

	# Blooming peach trees (桃花树 — positioned so they frame without blocking the loft door ray)
	for tp in [
		[Vector3(-31.5, 0.08, 29.0), 1.15, 22.0], [Vector3(-4.0, 0.08, 14.0), 1.05, -18.0],
		[Vector3(-11.5, 0.56, -15.5), 1.25, 40.0], [Vector3(-22.5, 0.56, -24.0), 1.15, -35.0],
		[Vector3(6.5, 0.56, -22.0), 1.2, 12.0], [Vector3(41.5, 0.08, 30.0), 1.05, 80.0],
	]:
		_spawn_glb("tree_peach", tp[0], tp[2], tp[1])

	# Layered sculpted Chinese pines (苍松)
	for pp in [
		[Vector3(-32.0, 0.08, 18.0), 1.25, 10.0], [Vector3(-25.5, 0.08, 6.0), 1.35, 55.0],
		[Vector3(9.0, 0.16, -12.0), 1.4, -20.0], [Vector3(28.0, 0.16, -9.0), 1.35, 32.0],
		[Vector3(-26.0, 0.52, -38.0), 1.5, 70.0], [Vector3(11.0, 0.52, -36.0), 1.45, -12.0],
		[Vector3(54.0, 0.08, 18.0), 1.3, 45.0], [Vector3(18.0, 0.08, 36.0), 1.28, -48.0],
	]:
		_spawn_glb("tree_pine", pp[0], pp[2], pp[1])

	# Bamboo groves framing inner garden & shabby loft
	for bp in [
		[Vector3(-30.0, 0.08, 25.0), 1.05, 0.0], [Vector3(-19.0, 0.08, 19.5), 0.9, 45.0],
		[Vector3(-23.0, 0.52, -33.5), 1.2, 18.0], [Vector3(7.0, 0.52, -28.0), 1.15, -24.0],
		[Vector3(1.0, 0.08, 26.0), 1.0, 82.0],
	]:
		_spawn_glb("bamboo_grove", bp[0], bp[2], bp[1])

	# Karst taihu garden rocks around pond & arena
	for rp in [
		[Vector3(-10.0, 0.45, -18.5), 1.15, 22.0], [Vector3(2.8, 0.45, -17.5), 1.05, -40.0],
		[Vector3(10.0, 0.16, -6.5), 0.95, 15.0], [Vector3(-29.0, 0.08, 14.0), 1.1, 60.0],
	]:
		_spawn_glb("rock_taihu", rp[0], rp[2], rp[1])


func _build_multimesh_grass_and_petals() -> void:
	# Instanced MultiMesh tufts (high-performance GPU instancing!)
	var rng: RandomNumberGenerator = RandomNumberGenerator.new()
	rng.seed = 2026
	var count: int = 420
	var mm: MultiMesh = MultiMesh.new()
	mm.transform_format = MultiMesh.TRANSFORM_3D
	mm.instance_count = count
	var blade: BoxMesh = BoxMesh.new()
	blade.size = Vector3(0.14, 0.42, 0.08)
	mm.mesh = blade

	var gmat: StandardMaterial3D = StandardMaterial3D.new()
	gmat.albedo_color = Color(0.28, 0.44, 0.22)
	gmat.roughness = 0.92
	var mmi: MultiMeshInstance3D = MultiMeshInstance3D.new()
	mmi.multimesh = mm
	mmi.material_override = gmat
	mmi.visibility_range_end = 70.0
	for i in range(count):
		var px: float = rng.randf_range(-42.0, 56.0)
		var pz: float = rng.randf_range(-42.0, 42.0)
		var t: Transform3D = Transform3D()
		t.basis = Basis(Vector3.UP, rng.randf_range(0.0, TAU)).scaled(Vector3(1.0, rng.randf_range(0.65, 1.35), 1.0))
		t.origin = Vector3(px, 0.16, pz)
		mm.set_instance_transform(i, t)
	add_child(mmi)


func _build_particles() -> void:
	# Rising cyan spirit-qi motes at 觉魂碑
	var qi: CPUParticles3D = CPUParticles3D.new()
	qi.position = Vector3(17.5, 1.2, -3.5)
	qi.amount = 36
	qi.lifetime = 3.2
	qi.emission_shape = CPUParticles3D.EMISSION_SHAPE_SPHERE
	qi.emission_sphere_radius = 1.9
	qi.direction = Vector3(0, 1, 0)
	qi.spread = 22.0
	qi.initial_velocity_min = 0.8
	qi.initial_velocity_max = 1.8
	qi.gravity = Vector3.ZERO
	var qm: SphereMesh = SphereMesh.new()
	qm.radius = 0.08
	qm.height = 0.16
	qi.mesh = qm
	var qmat: StandardMaterial3D = StandardMaterial3D.new()
	qmat.albedo_color = Color(0.28, 0.98, 0.88)
	qmat.emission_enabled = true
	qmat.emission = Color(0.22, 0.96, 0.86)
	qmat.emission_energy_multiplier = 3.2
	qi.material_override = qmat
	add_child(qi)

	# Drifting pink peach-blossom petals across the inner courtyard & outer lane
	var pt: CPUParticles3D = CPUParticles3D.new()
	pt.position = Vector3(-8.0, 5.2, -16.0)
	pt.amount = 48
	pt.lifetime = 6.5
	pt.emission_shape = CPUParticles3D.EMISSION_SHAPE_BOX
	pt.emission_box_extents = Vector3(28.0, 1.8, 28.0)
	pt.direction = Vector3(1.0, -0.55, 0.6)
	pt.spread = 28.0
	pt.initial_velocity_min = 0.45
	pt.initial_velocity_max = 1.15
	pt.gravity = Vector3(0.0, -0.18, 0.0)
	var pm: QuadMesh = QuadMesh.new()
	pm.size = Vector2(0.18, 0.12)
	pt.mesh = pm
	var pmat: StandardMaterial3D = StandardMaterial3D.new()
	pmat.albedo_color = Color(0.98, 0.68, 0.76, 0.92)
	pmat.billboard_mode = BaseMaterial3D.BILLBOARD_ENABLED
	pt.material_override = pmat
	add_child(pt)


func _build_npcs() -> void:
	var npcs: Array = [
		["char_chuner", Vector3(-22.8, 0.08, 26.8), 145.0, "春儿", "「三少爷，粥还热着，您刚醒快趁热喝些。」"],
		["char_elder", Vector3(14.5, 0.45, -0.6), 40.0, "演武执事", "「觉魂仪式将启，依次上前触碰觉魂碑！」"],
		["char_elder", Vector3(-11.0, 0.1, 14.0), -25.0, "卓家管事", "「内院重地，非核心弟子不可擅闯。」"],
		["char_merchant", Vector3(23.2, 0.1, 24.2), 18.0, "摊主", "「上好元晶碎石与伤药，刚从城郊带回！」"],
		["char_merchant", Vector3(32.0, 0.1, 22.0), -22.0, "商贩", "「万宝阁今日收灵草，价格公道。」"],
		["char_merchant", Vector3(43.5, 0.1, 28.0), -55.0, "仓木大师", "「年轻人，眼光不错，可要看看老夫藏品？」"],
	]
	for n in npcs:
		var node: Node3D = _spawn_glb(n[0], n[1], n[2], 1.0, Vector3(0.6, 1.7, 0.6))
		_npc_nodes.append({"node": node, "base_y": n[1].y, "phase": randf() * TAU})
		_add_proximity_label(n[3], n[1] + Vector3(0.0, 2.35, 0.0), 8.5)
		_interact_spots.append({
			"id": n[3],
			"pos": n[1],
			"radius": 3.0,
			"label": "[E] 对话：%s" % n[3],
			"message": "%s：%s" % [n[3], n[4]],
		})


func _build_player() -> void:
	player = Player3D.new()
	player.name = "Player3D"
	# Default exploration spawn: outer courtyard flagstone path looking across shabby loft, peach tree & gatehouse!
	player.position = Vector3(-18.5, 0.2, 16.5)
	var col: CollisionShape3D = CollisionShape3D.new()
	var cap: CapsuleShape3D = CapsuleShape3D.new()
	cap.radius = 0.36
	cap.height = 1.65
	col.shape = cap
	col.position = Vector3(0.0, 0.85, 0.0)
	player.add_child(col)

	var model_holder: Node3D = Node3D.new()
	model_holder.name = "ModelRoot"
	player.add_child(model_holder)
	var pmesh: Node3D = _spawn_glb("char_zhuowen", Vector3.ZERO, 0.0, 1.02)
	pmesh.get_parent().remove_child(pmesh)
	model_holder.add_child(pmesh)

	var pivot: Node3D = Node3D.new()
	pivot.name = "CamPivot"
	pivot.position = Vector3(0.0, 1.15, 0.0)
	player.add_child(pivot)
	var cam: Camera3D = Camera3D.new()
	cam.name = "Camera3D"
	pivot.add_child(cam)

	add_child(player)
	player._apply_camera_rig()


func get_zone_name(p: Vector3) -> String:
	if p.x < -19.0 and p.z > 16.0:
		return "破旧阁楼"
	if p.z < -11.0:
		return "卓家内院 · 凝香阁"
	if p.x > 6.0 and p.z < 10.0:
		return "卓家演武场"
	if p.x > 16.0 and p.z >= 10.0:
		return "藤甲城商业街"
	return "卓家外院"


func _process(delta: float) -> void:
	_elapsed += delta
	if player == null:
		return
	var ppos: Vector3 = player.global_position

	# 1. Idle breathing on NPCs
	for n in _npc_nodes:
		var node: Node3D = n["node"] as Node3D
		if is_instance_valid(node):
			node.position.y = float(n["base_y"]) + sin(_elapsed * 2.2 + float(n["phase"])) * 0.025

	# 2. Smooth roof fade when entering 破旧阁楼
	for fr in _fade_roofs:
		var c: Vector3 = fr["center"] as Vector3
		var inside: bool = absf(ppos.x - c.x) < float(fr["half_x"]) and absf(ppos.z - c.z) < float(fr["half_z"])
		var target_a: float = 0.14 if inside else 1.0
		for mat in fr["mats"]:
			var sm: StandardMaterial3D = mat as StandardMaterial3D
			if target_a < 0.99:
				sm.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
			sm.albedo_color.a = lerpf(sm.albedo_color.a, target_a, clampf(7.0 * delta, 0.0, 1.0))
			if target_a >= 0.99 and sm.albedo_color.a > 0.96:
				sm.transparency = BaseMaterial3D.TRANSPARENCY_DISABLED

	# 3. Building occlusion fade when player walks behind tall buildings relative to 45° camera
	for ob in _occluder_buildings:
		var c: Vector3 = ob["center"] as Vector3
		var behind: bool = (ppos.x < c.x + 2.5 and ppos.z < c.z + 2.5) and ppos.distance_to(c) < float(ob["radius"]) + 4.5
		var target_a: float = 0.36 if behind else 1.0
		for mat in ob["mats"]:
			var sm: StandardMaterial3D = mat as StandardMaterial3D
			if target_a < 0.99:
				sm.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
			sm.albedo_color.a = lerpf(sm.albedo_color.a, target_a, clampf(7.0 * delta, 0.0, 1.0))
			if target_a >= 0.99 and sm.albedo_color.a > 0.96:
				sm.transparency = BaseMaterial3D.TRANSPARENCY_DISABLED

	# 4. Proximity-ONLY labels (zero cluttered simultaneous labels!)
	for pl in _proximity_labels:
		var lbl: Label3D = pl["label"] as Label3D
		var d: float = ppos.distance_to(pl["pos"] as Vector3)
		var r: float = float(pl["radius"])
		var a: float = clampf(1.0 - (d - r * 0.45) / (r * 0.55), 0.0, 1.0)
		lbl.modulate.a = a
		lbl.outline_modulate.a = a * 0.95

	# 5. Contextual interaction hint
	var best_hint: String = ""
	var best_d: float = 999.0
	for sp in _interact_spots:
		var d: float = ppos.distance_to(sp["pos"] as Vector3)
		if d < float(sp["radius"]) and d < best_d:
			best_d = d
			best_hint = str(sp["label"])
	if best_hint != player.get_interact_hint():
		player.set_interact_hint(best_hint)
		interactables_updated.emit(best_hint)


func _unhandled_input(event: InputEvent) -> void:
	if event.is_action_pressed("toggle_night"):
		set_time_of_day(_night_mode + 1)
	elif event.is_action_pressed("interact") and player != null:
		var ppos: Vector3 = player.global_position
		for sp in _interact_spots:
			if ppos.distance_to(sp["pos"] as Vector3) < float(sp["radius"]):
				player.interacted_text.emit(str(sp["message"]))
				break
