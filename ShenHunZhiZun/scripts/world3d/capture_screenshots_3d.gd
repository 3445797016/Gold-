extends Node
## Automated real-render screenshot capture for visual QA of all 8 required shots.
## Run under xvfb-run + Mesa OpenGL3:
##   xvfb-run -a -s "-screen 0 1280x720x24" godot4 --rendering-driver opengl3 --path ShenHunZhiZun res://tests/Capture3D.tscn

const OUT_DIR: String = "res://screenshots/"


func _ready() -> void:
	DirAccess.make_dir_recursive_absolute(ProjectSettings.globalize_path(OUT_DIR))
	call_deferred("_capture_all")


func _wait_frames(n: int = 8) -> void:
	for _i in range(n):
		await get_tree().process_frame


func _snap(filename: String) -> void:
	await _wait_frames(10)
	var img: Image = get_viewport().get_texture().get_image()
	if img != null and not img.is_empty():
		var full: String = ProjectSettings.globalize_path(OUT_DIR + filename)
		img.save_png(full)
		print("[SHOT] Saved %s (%dx%d)" % [filename, img.get_width(), img.get_height()])
	else:
		printerr("[SHOT_ERR] Empty image for %s" % filename)


func _capture_all() -> void:
	var slice_scene: PackedScene = load("res://scenes/vertical_slice/ZhuoTengjiaSlice3D.tscn") as PackedScene
	var inst: Node = slice_scene.instantiate()
	get_tree().root.add_child(inst)
	await _wait_frames(12)

	var world: Slice3DBuilder = inst.get_node("Slice3DBuilder") as Slice3DBuilder
	var p: Player3D = world.player

	# 1. Default player exploration view (卓家外院青石巷道 — 屋顶完整闭合不提前淡出)
	world.set_time_of_day(0)
	p.global_position = Vector3(-16.0, 0.2, 13.5)
	p.set_camera_zoom(18.5)
	await _snap("06_default_exploration.png")

	# 2. Zhuo Wen birthplace (破旧阁楼内部 — 屋顶自动透明淡出，见残破玉鼎与春儿)
	p.global_position = Vector3(-25.8, 0.65, 22.8)
	p.set_camera_zoom(12.5)
	await _snap("01_birthplace_loft.png")

	# 3. Outer courtyard street (卓家外院街道与厨房)
	p.global_position = Vector3(-8.0, 0.2, 14.5)
	p.set_camera_zoom(19.5)
	await _snap("02_outer_courtyard_street.png")

	# 4. Inner courtyard & Ningxiang Pavilion (卓家内院、碧波莲池、白石拱桥与凝香阁)
	p.global_position = Vector3(-7.0, 0.6, -21.0)
	p.set_camera_zoom(24.0)
	await _snap("03_inner_courtyard_ningxiang.png")

	# 5. Martial Arena & Juexhun Stele (演武场与发光青玉觉魂碑)
	p.global_position = Vector3(17.5, 0.55, 1.0)
	p.set_camera_zoom(21.5)
	await _snap("04_martial_arena_stele.png")

	# 6. Tengjia commercial street & Wanbao Pavilion (卓家门外商业街与万宝阁)
	p.global_position = Vector3(33.5, 0.2, 23.5)
	p.set_camera_zoom(23.5)
	await _snap("05_commercial_street.png")

	# 7. Night lighting effect (子时月照 + 红灯笼/火盆/觉魂碑发光)
	world.set_time_of_day(2)
	p.global_position = Vector3(17.5, 0.55, 1.0)
	p.set_camera_zoom(21.5)
	await _snap("07_night_lighting.png")

	# 8. Building occlusion fade (走至凝香阁后方触发建筑透明遮挡)
	world.set_time_of_day(0)
	p.global_position = Vector3(-16.0, 0.6, -34.0)
	p.set_camera_zoom(20.0)
	await _snap("08_building_occlusion.png")

	print("=== ALL 8 SCREENSHOTS CAPTURED ===")
	get_tree().quit(0)
