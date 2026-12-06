---
name: quota-radar
description: Check, compare, sync, or open the shared Antigravity Quota Radar & AI Credits dashboard for the user and their friends. Use when the user asks about their friends' Antigravity quota, remaining usage, 5-hour or weekly reset times, AI credits, or wants to open the Quota Radar side panel.
---

# Antigravity Quota Radar (`agy-radar`)

Use the `agy-radar` MCP server tools (`agy-radar_agy_radar`) whenever the user asks about their own or their friends' Antigravity usage, remaining model quotas, reset timers, or AI credits:

1. **Open interactive Side Panel (`open_quota_radar`)**:
   - Call `open_quota_radar` when the user wants to view the visual radar dashboard, set up or join a room, or inspect live usage rings inside Antigravity.
2. **Check & Compare Friends' Usage (`check_team_usage`)**:
   - Call `check_team_usage` when the user asks a quick question in chat (e.g., *"How much Gemini 5h quota does my friend have left?"* or *"When does our quota reset?"*).
3. **Force Immediate Sync (`sync_my_usage`)**:
   - Call `sync_my_usage` when the user asks to push/refresh their latest local `agy usage` and `/credits` to the shared room right now.
