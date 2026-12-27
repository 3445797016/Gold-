extends Node
## Autoload: Portal validation and teleportation supporting quest, faction, item, and realm gates.

signal portal_blocked(portal_id: String, reason: String)
signal portal_used(portal_id: String, target_map_id: String, target_spawn_id: String)

var _active_portals: Dictionary = {}


func register_portals(portals: Array) -> void:
	_active_portals.clear()
	for p in portals:
		if p is Dictionary and p.has("id"):
			_active_portals[str(p["id"])] = p


func check_requirements(portal: Dictionary) -> Dictionary:
	var req: Dictionary = portal.get("requirements", {})
	if req.is_empty():
		return {"ok": true, "reason": ""}
	if req.has("quest_completed"):
		var qid: String = str(req["quest_completed"])
		if WorldState.get_quest_status(qid) != "completed":
			return {"ok": false, "reason": "需完成任务：%s" % qid}
	if req.has("item_id"):
		var iid: String = str(req["item_id"])
		if int(WorldState.inventory_items.get(iid, 0)) <= 0:
			return {"ok": false, "reason": "缺少凭证道具：%s" % iid}
	if req.has("min_realm_index"):
		var need: int = int(req["min_realm_index"])
		if WorldState.player_realm_index < need:
			return {"ok": false, "reason": "修炼境界不足"}
	if req.has("faction_id") and req.has("min_rep"):
		var fid: String = str(req["faction_id"])
		var rep: int = int(WorldState.faction_reputation.get(fid, 0))
		if rep < int(req["min_rep"]):
			return {"ok": false, "reason": "势力权限不足：%s" % fid}
	return {"ok": true, "reason": ""}


func use_portal(portal_id: String) -> bool:
	if not _active_portals.has(portal_id):
		portal_blocked.emit(portal_id, "unknown_portal")
		return false
	var portal: Dictionary = _active_portals[portal_id] as Dictionary
	var check: Dictionary = check_requirements(portal)
	if not bool(check["ok"]):
		portal_blocked.emit(portal_id, str(check["reason"]))
		return false
	var target_map: String = str(portal.get("target_map_id", ""))
	var target_spawn: String = str(portal.get("target_spawn_id", ""))
	if target_map == "":
		portal_blocked.emit(portal_id, "missing_target_map")
		return false
	var ok: bool = WorldManager.switch_map(target_map, target_spawn)
	if ok:
		portal_used.emit(portal_id, target_map, target_spawn)
	else:
		portal_blocked.emit(portal_id, "target_load_failed")
	return ok
