class_name Interactable
extends Area2D
## Base interactable node for NPCs, portals, resources, quest triggers, and cultivation spots.

@export var interact_id: String = ""
@export var display_name: String = ""
@export var kind: String = "generic"  # portal | npc | resource | quest_trigger
@export var payload: Dictionary = {}

signal interacted(interactable: Interactable)


func get_prompt() -> String:
	match kind:
		"portal":
			return "[E] %s" % display_name
		"npc":
			return "[E] 对话：%s" % display_name
		"resource":
			return "[E] 采集/参悟：%s" % display_name
		"quest_trigger":
			return "[E] 触发：%s" % display_name
		_:
			return "[E] 交互：%s" % display_name


func trigger() -> String:
	interacted.emit(self)
	match kind:
		"portal":
			var pid: String = str(payload.get("id", interact_id))
			var ok: bool = PortalManager.use_portal(pid)
			return "正在前往 %s..." % display_name if ok else "无法通行：%s" % display_name
		"npc":
			var lines: Array = payload.get("dialogue", [])
			var line: String = str(lines[0]) if lines.size() > 0 else "……"
			WorldState.set_npc_flag(interact_id, "met", true)
			return "%s：「%s」" % [display_name, line]
		"resource":
			var map_id: String = WorldManager.current_map_id
			if WorldState.is_resource_collected(map_id, interact_id):
				return "%s 已被采集/参悟过。" % display_name
			WorldState.mark_resource_collected(map_id, interact_id)
			var item_ref: String = str(payload.get("resource_ref", interact_id))
			WorldState.inventory_items[item_ref] = int(WorldState.inventory_items.get(item_ref, 0)) + 1
			return "获得/参悟：%s" % display_name
		"quest_trigger":
			var qid: String = str(payload.get("quest_id", ""))
			if qid != "":
				QuestManager.trigger_quest(qid)
			return "剧情节点已记录：%s" % display_name
		_:
			return "与 %s 交互。" % display_name
