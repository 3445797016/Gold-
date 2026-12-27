extends Node
## Autoload: Quest progression state machine backed by WorldState and data/quests/quests.json.

signal quest_updated(quest_id: String, status: String)

var vertical_slice_quests: Array = []
var main_story_index: Array = []
var _quest_by_id: Dictionary = {}


func _ready() -> void:
	load_quests()


func load_quests() -> void:
	var data: Dictionary = MapLoader.load_json("res://data/quests/quests.json")
	vertical_slice_quests = data.get("vertical_slice_quests", [])
	main_story_index = data.get("v5_main_story_index", [])
	_quest_by_id.clear()
	for q in vertical_slice_quests:
		if q is Dictionary and q.has("id"):
			_quest_by_id[str(q["id"])] = q
	for q in main_story_index:
		if q is Dictionary and q.has("id"):
			_quest_by_id[str(q["id"])] = q


func get_quest(quest_id: String) -> Dictionary:
	return _quest_by_id.get(quest_id, {}) as Dictionary


func trigger_quest(quest_id: String) -> String:
	var current: String = WorldState.get_quest_status(quest_id)
	if current == "completed":
		return "completed"
	WorldState.set_quest_status(quest_id, "completed")
	quest_updated.emit(quest_id, "completed")
	var q: Dictionary = get_quest(quest_id)
	if q.has("unlock_next") and q["unlock_next"] != null:
		var next_id: String = str(q["unlock_next"])
		if WorldState.get_quest_status(next_id) == "not_started":
			WorldState.set_quest_status(next_id, "active")
			quest_updated.emit(next_id, "active")
	return "completed"
