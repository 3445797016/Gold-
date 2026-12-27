extends Node
## Autoload: Parses map JSONs, caches definitions & textures with fallback safety,
## and supports asynchronous scene loading via ResourceLoader.

signal map_load_progress(map_id: String, progress: float)
signal map_load_failed(map_id: String, reason: String)

const MAPS_DIR: String = "res://data/maps/"

var _map_cache: Dictionary = {}
var _texture_cache: Dictionary = {}
var _fallback_texture: ImageTexture = null
var _npc_registry: Dictionary = {}
var _resource_registry: Dictionary = {}


func _ready() -> void:
	_build_fallback_texture()
	_load_registries()


func _build_fallback_texture() -> void:
	var img: Image = Image.create(64, 64, false, Image.FORMAT_RGBA8)
	img.fill(Color(0.55, 0.45, 0.35, 0.85))
	_fallback_texture = ImageTexture.create_from_image(img)


func _load_registries() -> void:
	var npc_data: Dictionary = load_json("res://data/npcs/npcs.json")
	for entry in npc_data.get("npcs", []):
		if entry is Dictionary and entry.has("id"):
			_npc_registry[str(entry["id"])] = entry
	var res_data: Dictionary = load_json("res://data/resources/resources.json")
	for entry in res_data.get("canon_resources_v4", []):
		if entry is Dictionary and entry.has("id"):
			_resource_registry[str(entry["id"])] = entry
	for entry in res_data.get("game_design_placeholder_resources", []):
		if entry is Dictionary and entry.has("id"):
			_resource_registry[str(entry["id"])] = entry


func load_json(path: String) -> Dictionary:
	if not FileAccess.file_exists(path):
		push_warning("MapLoader: JSON file missing: %s" % path)
		return {}
	var text: String = FileAccess.get_file_as_string(path)
	var parser: JSON = JSON.new()
	var err: Error = parser.parse(text)
	if err != OK:
		push_error("MapLoader: JSON parse error in %s at line %d: %s" % [path, parser.get_error_line(), parser.get_error_message()])
		return {}
	if parser.data is Dictionary:
		return parser.data as Dictionary
	return {}


func load_map_data(map_id: String, force_reload: bool = false) -> Dictionary:
	if not force_reload and _map_cache.has(map_id):
		return _map_cache[map_id] as Dictionary
	var path: String = "%s%s.json" % [MAPS_DIR, map_id]
	var data: Dictionary = load_json(path)
	if data.is_empty():
		map_load_failed.emit(map_id, "missing_or_invalid_json")
		return {}
	var validation_err: String = _validate_required_fields(data)
	if validation_err != "":
		map_load_failed.emit(map_id, validation_err)
		push_error("MapLoader: Map '%s' failed sanity check: %s" % [map_id, validation_err])
		return {}
	_map_cache[map_id] = data
	map_load_progress.emit(map_id, 1.0)
	return data


func _validate_required_fields(data: Dictionary) -> String:
	var required: Array[String] = [
		"id", "name", "type", "parent_id", "canon", "game_design",
		"player_spawns", "portals", "chunk_config", "terrain", "buildings"
	]
	for field in required:
		if not data.has(field):
			return "missing_field:%s" % field
	var canon: Dictionary = data.get("canon", {})
	if canon.has("coordinates") and canon["coordinates"] != null:
		return "canon_coordinates_must_be_null"
	return ""


func get_texture_safe(res_path: String) -> Texture2D:
	if _texture_cache.has(res_path):
		return _texture_cache[res_path] as Texture2D
	var tex: Texture2D = null
	if ResourceLoader.exists(res_path):
		var loaded: Resource = ResourceLoader.load(res_path)
		if loaded is Texture2D:
			tex = loaded as Texture2D
	if tex == null:
		# Direct image fallback works even before Godot editor import or when asset is missing.
		var global_path: String = ProjectSettings.globalize_path(res_path)
		if FileAccess.file_exists(res_path):
			var img: Image = Image.load_from_file(global_path)
			if img != null and not img.is_empty():
				tex = ImageTexture.create_from_image(img)
	if tex == null:
		push_warning("MapLoader: Missing texture '%s', using procedural fallback." % res_path)
		tex = _fallback_texture
	_texture_cache[res_path] = tex
	return tex


func request_scene_async(scene_path: String) -> Error:
	if not ResourceLoader.exists(scene_path):
		return ERR_FILE_NOT_FOUND
	return ResourceLoader.load_threaded_request(scene_path)


func poll_scene_async(scene_path: String) -> Dictionary:
	var progress: Array = []
	var status: ResourceLoader.ThreadLoadStatus = ResourceLoader.load_threaded_get_status(scene_path, progress)
	var pct: float = float(progress[0]) if progress.size() > 0 else 0.0
	var packed: PackedScene = null
	if status == ResourceLoader.THREAD_LOAD_LOADED:
		var res: Resource = ResourceLoader.load_threaded_get(scene_path)
		if res is PackedScene:
			packed = res as PackedScene
	return {"status": status, "progress": pct, "scene": packed}


func get_npc_info(npc_id: String) -> Dictionary:
	return (_npc_registry.get(npc_id, {}) as Dictionary)


func get_resource_info(resource_id: String) -> Dictionary:
	return (_resource_registry.get(resource_id, {}) as Dictionary)


func clear_cache() -> void:
	_map_cache.clear()
	_texture_cache.clear()
