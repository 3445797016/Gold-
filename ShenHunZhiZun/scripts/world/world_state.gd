extends Node
## Autoload: Persistent world state surviving chunk/map unload and save/load round-trips.

signal state_changed(category: String, key: String, value: Variant)

var current_map_id: String = "tengjia_city"
var player_grid: Vector2 = Vector2(108.0, 136.0)
var player_facing: String = "north"
var player_realm_index: int = 0
var inventory_items: Dictionary = {}
var npc_states: Dictionary = {}
var quest_states: Dictionary = {}
var collected_resources: Dictionary = {}
var unlocked_maps: Dictionary = {
	"tengjia_city": true,
	"zhuo_old_loft": true,
	"zhuo_ningxiang_pavilion": true,
	"zhuo_martial_hall": true,
	"city_suburb_wasteland": true,
}
var map_deltas: Dictionary = {}
var faction_reputation: Dictionary = {"zhuo_clan": 0}


func reset_state() -> void:
	current_map_id = "tengjia_city"
	player_grid = Vector2(108.0, 136.0)
	player_facing = "north"
	player_realm_index = 0
	inventory_items.clear()
	npc_states.clear()
	quest_states.clear()
	collected_resources.clear()
	unlocked_maps = {
		"tengjia_city": true,
		"zhuo_old_loft": true,
		"zhuo_ningxiang_pavilion": true,
		"zhuo_martial_hall": true,
		"city_suburb_wasteland": true,
	}
	map_deltas.clear()
	faction_reputation = {"zhuo_clan": 0}
	state_changed.emit("system", "reset", true)


func set_npc_flag(npc_id: String, key: String, value: Variant) -> void:
	if not npc_states.has(npc_id):
		npc_states[npc_id] = {}
	(npc_states[npc_id] as Dictionary)[key] = value
	state_changed.emit("npc", npc_id, value)


func get_npc_flag(npc_id: String, key: String, default_value: Variant = null) -> Variant:
	if npc_states.has(npc_id) and (npc_states[npc_id] as Dictionary).has(key):
		return (npc_states[npc_id] as Dictionary)[key]
	return default_value


func set_quest_status(quest_id: String, status: String) -> void:
	quest_states[quest_id] = status
	state_changed.emit("quest", quest_id, status)


func get_quest_status(quest_id: String) -> String:
	return str(quest_states.get(quest_id, "not_started"))


func mark_resource_collected(map_id: String, resource_id: String) -> void:
	var full_key: String = "%s::%s" % [map_id, resource_id]
	collected_resources[full_key] = true
	state_changed.emit("resource", full_key, true)


func is_resource_collected(map_id: String, resource_id: String) -> bool:
	return bool(collected_resources.get("%s::%s" % [map_id, resource_id], false))


func unlock_map(map_id: String) -> void:
	unlocked_maps[map_id] = true
	state_changed.emit("unlock", map_id, true)


func is_map_unlocked(map_id: String) -> bool:
	return bool(unlocked_maps.get(map_id, false))


func record_map_delta(map_id: String, key: String, value: Variant) -> void:
	if not map_deltas.has(map_id):
		map_deltas[map_id] = {}
	(map_deltas[map_id] as Dictionary)[key] = value
	state_changed.emit("map_delta", map_id, key)


func to_dict() -> Dictionary:
	return {
		"version": 1,
		"current_map_id": current_map_id,
		"player_grid": [player_grid.x, player_grid.y],
		"player_facing": player_facing,
		"player_realm_index": player_realm_index,
		"inventory_items": inventory_items.duplicate(true),
		"npc_states": npc_states.duplicate(true),
		"quest_states": quest_states.duplicate(true),
		"collected_resources": collected_resources.duplicate(true),
		"unlocked_maps": unlocked_maps.duplicate(true),
		"map_deltas": map_deltas.duplicate(true),
		"faction_reputation": faction_reputation.duplicate(true),
	}


func from_dict(data: Dictionary) -> bool:
	if data.is_empty():
		return false
	current_map_id = str(data.get("current_map_id", "tengjia_city"))
	var gp: Array = data.get("player_grid", [108.0, 136.0])
	if gp.size() >= 2:
		player_grid = Vector2(float(gp[0]), float(gp[1]))
	player_facing = str(data.get("player_facing", "north"))
	player_realm_index = int(data.get("player_realm_index", 0))
	inventory_items = (data.get("inventory_items", {}) as Dictionary).duplicate(true)
	npc_states = (data.get("npc_states", {}) as Dictionary).duplicate(true)
	quest_states = (data.get("quest_states", {}) as Dictionary).duplicate(true)
	collected_resources = (data.get("collected_resources", {}) as Dictionary).duplicate(true)
	unlocked_maps = (data.get("unlocked_maps", {}) as Dictionary).duplicate(true)
	map_deltas = (data.get("map_deltas", {}) as Dictionary).duplicate(true)
	faction_reputation = (data.get("faction_reputation", {}) as Dictionary).duplicate(true)
	state_changed.emit("system", "loaded", true)
	return true
