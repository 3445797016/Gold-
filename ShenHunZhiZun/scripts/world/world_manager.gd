extends Node
## Autoload: Manages L0-L4 world hierarchy, parent/child lookups, and cross-map transitions.

signal active_map_changed(map_id: String, map_data: Dictionary, spawn_id: String)

var hierarchy: Dictionary = {}
var nodes_by_id: Dictionary = {}
var current_map_id: String = ""
var current_map_data: Dictionary = {}


func _ready() -> void:
	load_hierarchy()


func load_hierarchy() -> void:
	hierarchy = MapLoader.load_json("res://data/world/world_hierarchy.json")
	nodes_by_id.clear()
	for node_dict in hierarchy.get("nodes", []):
		if node_dict is Dictionary and node_dict.has("id"):
			nodes_by_id[str(node_dict["id"])] = node_dict


func get_node_info(node_id: String) -> Dictionary:
	return nodes_by_id.get(node_id, {}) as Dictionary


func get_children_of(parent_id: String) -> Array[Dictionary]:
	var result: Array[Dictionary] = []
	for node_dict in hierarchy.get("nodes", []):
		if node_dict is Dictionary and str(node_dict.get("parent_id", "")) == parent_id:
			result.append(node_dict as Dictionary)
	return result


func get_ancestors(node_id: String) -> Array[Dictionary]:
	var chain: Array[Dictionary] = []
	var cursor: String = node_id
	var guard: int = 0
	while cursor != "" and nodes_by_id.has(cursor) and guard < 16:
		var info: Dictionary = nodes_by_id[cursor] as Dictionary
		chain.push_front(info)
		var p: Variant = info.get("parent_id", null)
		cursor = str(p) if p != null else ""
		guard += 1
	return chain


func get_playable_map_ids() -> Array[String]:
	var ids: Array[String] = []
	for node_dict in hierarchy.get("nodes", []):
		if node_dict is Dictionary and str(node_dict.get("status", "")) == "playable":
			ids.append(str(node_dict["id"]))
	return ids


func switch_map(map_id: String, spawn_id: String = "", bypass_lock_debug_only: bool = false) -> bool:
	if not bypass_lock_debug_only and not WorldState.is_map_unlocked(map_id):
		push_warning("WorldManager: Map '%s' is locked." % map_id)
		return false
	var data: Dictionary = MapLoader.load_map_data(map_id)
	if data.is_empty():
		return false
	current_map_id = map_id
	current_map_data = data
	WorldState.current_map_id = map_id
	var chosen_spawn: String = spawn_id
	if chosen_spawn == "":
		var gd: Dictionary = data.get("game_design", {})
		chosen_spawn = str(gd.get("default_spawn_id", ""))
	var sp: Vector2 = resolve_spawn_grid(data, chosen_spawn)
	WorldState.player_grid = sp
	active_map_changed.emit(map_id, data, chosen_spawn)
	return true


func resolve_spawn_grid(map_data: Dictionary, spawn_id: String) -> Vector2:
	var spawns: Array = map_data.get("player_spawns", [])
	for sp in spawns:
		if sp is Dictionary and str(sp.get("id", "")) == spawn_id:
			return Vector2(float(sp.get("x", 0)), float(sp.get("y", 0)))
	if spawns.size() > 0 and spawns[0] is Dictionary:
		var first: Dictionary = spawns[0] as Dictionary
		return Vector2(float(first.get("x", 0)), float(first.get("y", 0)))
	return Vector2.ZERO
