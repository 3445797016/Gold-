extends Node
## Autoload: JSON save/load persistence preserving map ID, player coordinates, facing, and WorldState.

const DEFAULT_SAVE_PATH: String = "user://save_slot_0.json"

signal game_saved(path: String)
signal game_loaded(path: String)


func save_game(path: String = DEFAULT_SAVE_PATH) -> bool:
	var payload: Dictionary = WorldState.to_dict()
	payload["saved_at_unix"] = Time.get_unix_time_from_system()
	var file: FileAccess = FileAccess.open(path, FileAccess.WRITE)
	if file == null:
		push_error("SaveManager: Failed to open save file for write: %s" % path)
		return false
	file.store_string(JSON.stringify(payload, "\t"))
	file.close()
	game_saved.emit(path)
	return true


func load_game(path: String = DEFAULT_SAVE_PATH) -> bool:
	if not FileAccess.file_exists(path):
		push_warning("SaveManager: Save file not found: %s" % path)
		return false
	var text: String = FileAccess.get_file_as_string(path)
	var parser: JSON = JSON.new()
	var err: Error = parser.parse(text)
	if err != OK or not (parser.data is Dictionary):
		push_error("SaveManager: Corrupt save file: %s" % path)
		return false
	var data: Dictionary = parser.data as Dictionary
	if not WorldState.from_dict(data):
		return false
	var saved_map: String = WorldState.current_map_id
	var saved_pos: Vector2 = WorldState.player_grid
	var ok: bool = WorldManager.switch_map(saved_map, "", true)
	if ok:
		WorldState.player_grid = saved_pos
		WorldManager.active_map_changed.emit(saved_map, WorldManager.current_map_data, "save_restore")
		game_loaded.emit(path)
	return ok


func has_save(path: String = DEFAULT_SAVE_PATH) -> bool:
	return FileAccess.file_exists(path)
