extends Node
## Real Godot 4.3 headless integration test harness for ShenHunZhiZun.
## Run via: godot4 --headless --path ShenHunZhiZun res://tests/TestRunner.tscn

var passed: int = 0
var failed: int = 0


func _ready() -> void:
	call_deferred("_run_all")


func _assert(cond: bool, label: String) -> void:
	if cond:
		passed += 1
		print("[PASS] %s" % label)
	else:
		failed += 1
		printerr("[FAIL] %s" % label)


func _run_all() -> void:
	print("=== ShenHunZhiZun Godot 4.3 Headless Test Suite ===")
	var tree: SceneTree = get_tree()
	var root: Window = tree.root
	var world_mgr: Node = root.get_node_or_null("WorldManager")
	var world_state: Node = root.get_node_or_null("WorldState")
	var portal_mgr: Node = root.get_node_or_null("PortalManager")
	var save_mgr: Node = root.get_node_or_null("SaveManager")
	var map_loader: Node = root.get_node_or_null("MapLoader")

	_assert(world_mgr != null and world_state != null and portal_mgr != null and save_mgr != null and map_loader != null, "Autoload singletons initialized")

	# 1. IsoMath round-trip check
	var g0: Vector2 = Vector2(108.5, 136.25)
	var w0: Vector2 = IsoMath.grid_to_world(g0, Vector2(128, 64))
	var g1: Vector2 = IsoMath.world_to_grid(w0, Vector2(128, 64))
	_assert(g0.distance_to(g1) < 0.001, "IsoMath 2:1 grid<->world round-trip accurate")

	# 2. Boot Main.tscn cleanly and check Tengjia City loaded
	var main_packed: PackedScene = load("res://scenes/world/Main.tscn") as PackedScene
	_assert(main_packed != null, "Main.tscn loaded as PackedScene")
	var main_inst: Node = main_packed.instantiate()
	root.add_child(main_inst)
	await tree.process_frame
	await tree.process_frame

	var host: MapHost = main_inst.get_node("MapHost") as MapHost
	var player: PlayerController = host.player
	_assert(host != null and player != null, "MapHost and reparented Player initialized")
	_assert(world_mgr.current_map_id == "tengjia_city", "Boots directly into tengjia_city")
	_assert(host.ground_layer != null and host.ground_layer.get_used_cells().size() > 0, "TileMapLayer painted isometric cells in Tengjia City (%d cells)" % host.ground_layer.get_used_cells().size())

	# 3. Diagonal movement normalization check
	var card_v: Vector2 = player.compute_normalized_velocity(Vector2(1, 0))
	var diag_v: Vector2 = player.compute_normalized_velocity(Vector2(1, 1))
	_assert(absf(card_v.length() - diag_v.length()) < 0.01, "Diagonal movement speed matches cardinal speed")

	# 4. Collision check on Zhuo building & city wall & south gate
	_assert(host.nav_manager.is_blocked(Vector2i(103, 134)), "Building tile (破旧阁楼) properly blocks movement")
	_assert(host.nav_manager.is_blocked(Vector2i(96, 100)), "City wall tile properly blocks movement")
	_assert(not host.nav_manager.is_blocked(Vector2i(127, 160)), "South gate opening is walkable")

	# 5. Chunk streaming: load radius=2 around (108,136), verify anti-duplicate, hysteresis & delayed unload
	var initial_loaded: int = host.chunk_manager.loaded_chunks.size()
	_assert(initial_loaded > 0 and initial_loaded <= 25, "ChunkManager initial load count sane (%d <= 25)" % initial_loaded)
	var before_dup_events: int = host.chunk_manager.load_events
	host.chunk_manager.update_player_grid(Vector2(108.5, 136.5))
	_assert(host.chunk_manager.load_events == before_dup_events, "ChunkManager prevents duplicate instantiation inside same chunk")

	host.chunk_manager.update_player_grid(Vector2(220, 220))
	_assert(host.chunk_manager.pending_unload.size() > 0, "ChunkManager queues out-of-range chunks for delayed unload")
	host.chunk_manager.tick(1.0)
	_assert(host.chunk_manager.unload_events == 0, "ChunkManager honors unload delay hysteresis (no instant unload at 1s)")
	host.chunk_manager.tick(3.0)
	_assert(host.chunk_manager.unload_events > 0, "ChunkManager unloads distant chunks after delay expires (%d unloaded)" % host.chunk_manager.unload_events)

	# 6. Portal bidirectional switching + WorldState persistence across map unload
	world_state.set_npc_flag("npc_chuner", "test_flag", "persisted_ok")
	_assert(portal_mgr.use_portal("p_enter_old_loft"), "Portal enters zhuo_old_loft")
	_assert(world_mgr.current_map_id == "zhuo_old_loft", "Active map switched to zhuo_old_loft")
	_assert(portal_mgr.use_portal("p_exit_loft"), "Return portal exits back to tengjia_city")
	_assert(world_mgr.current_map_id == "tengjia_city", "Returned to tengjia_city")
	_assert(str(world_state.get_npc_flag("npc_chuner", "test_flag", "")) == "persisted_ok", "WorldState persisted across map switches")

	_assert(portal_mgr.use_portal("p_enter_martial"), "Portal enters zhuo_martial_hall")
	_assert(portal_mgr.use_portal("p_exit_martial"), "Return portal exits zhuo_martial_hall")
	_assert(portal_mgr.use_portal("p_enter_ningxiang"), "Portal enters zhuo_ningxiang_pavilion")
	_assert(portal_mgr.use_portal("p_exit_ningxiang"), "Return portal exits zhuo_ningxiang_pavilion")
	_assert(portal_mgr.use_portal("p_exit_suburb"), "South gate exits to city_suburb_wasteland")
	_assert(world_mgr.current_map_id == "city_suburb_wasteland", "Active map switched to city_suburb_wasteland")
	_assert(portal_mgr.use_portal("p_back_tengjia"), "North road returns to tengjia_city")

	# 7. Save & Load round-trip restoring exact custom coordinates and state
	player.set_grid_position(Vector2(130.25, 131.75), host.tile_size)
	world_state.mark_resource_collected("tengjia_city", "res_tj_herb_01")
	var test_save: String = "user://test_slot_verify.json"
	_assert(save_mgr.save_game(test_save), "SaveManager saved state to JSON")
	world_state.reset_state()
	player.set_grid_position(Vector2(108.0, 136.0), host.tile_size)
	_assert(not world_state.is_resource_collected("tengjia_city", "res_tj_herb_01"), "State cleared before reload")
	_assert(save_mgr.load_game(test_save), "SaveManager reloaded JSON")
	await tree.process_frame
	_assert(world_state.is_resource_collected("tengjia_city", "res_tj_herb_01"), "Collected resource state restored after load")
	_assert(player.current_grid.distance_to(Vector2(130.25, 131.75)) < 0.05, "Player exact coordinates restored after load (got %s)" % str(player.current_grid))

	# Clean temp test save
	DirAccess.remove_absolute(ProjectSettings.globalize_path(test_save))

	# 8. Missing texture fallback does not crash
	var fallback_tex: Texture2D = map_loader.get_texture_safe("res://assets/nonexistent_missing_texture.png")
	_assert(fallback_tex != null, "Missing texture falls back safely without crashing")

	print("=== SUMMARY: %d passed, %d failed ===" % [passed, failed])
	tree.quit(0 if failed == 0 else 1)
