// Field-level help text for the Reforger server config editor.
//
// All descriptions are summarized from Bohemia Interactive's official wiki
// and treated as authoritative. Keep entries short and link out for detail.
//
// Source: https://community.bistudio.com/wiki/Arma_Reforger:Server_Config

export const REFORGER_DOCS_URL =
  'https://community.bistudio.com/wiki/Arma_Reforger:Server_Config'

export const FIELD_DOCS: Record<string, string> = {
  // Root / network
  bindAddress:
    'IP the server socket binds to. Usually leave empty (resolves to 0.0.0.0) so it accepts any interface. Only set this if you need to restrict to a specific network interface.',
  bindPort:
    'UDP port the server socket binds to. Range 1–65535, default 2001. Usually leave this out so it matches publicPort.',
  publicAddress:
    'Public IP clients connect to (or the forwarding machine\'s IP). Leave empty to auto-detect. The string "local" auto-detects the local network card.',
  publicPort:
    'UDP port registered with the backend. If the server has a public IP, set this equal to bindPort. Range 1–65535, default 2001.',

  // a2s
  'a2s.address':
    'IP the Steam Query (A2S) socket binds to. Required. Restricts A2S queries to a specific interface.',
  'a2s.port':
    'Steam Query UDP port that listens for A2S requests. Range 1–65535, default 17777.',

  // rcon
  'rcon.address':
    'IP the RCON socket binds to. Required. Restricts RCON to a specific interface.',
  'rcon.port':
    'Port the RCON protocol listens on. Range 1–65535, default 19999.',
  'rcon.password':
    'Required for RCON to start. No spaces; must be at least 3 characters long.',
  'rcon.permission':
    'Permission level for all RCON clients: "admin" allows any command, "monitor" only allows commands that don\'t change server state.',
  'rcon.blacklist': 'List of RCON commands that are blocked from execution.',
  'rcon.whitelist':
    'If defined, only the listed RCON commands are allowed; everything else is blocked.',

  // game
  'game.name':
    'The server name shown in the in-game server browser. 0–100 characters.',
  'game.password':
    'Password required to join the server. Leave empty for an open server.',
  'game.passwordAdmin':
    'Admin password for the in-game #login command. Lets a player control the server. Does not support spaces.',
  'game.admins':
    'List of player IdentityIds or SteamIds treated as server admins. Listed users can #login without a password and get priority queue. Max 20.',
  'game.scenarioId':
    "Path to the scenario's .conf file. Use the -listScenarios startup parameter to discover available scenarios and their full paths.",
  'game.maxPlayers': 'Maximum number of player slots. Range 1–128, default 64.',
  'game.visible':
    'Whether the server is listed in the server browser. Default true.',
  'game.crossPlatform':
    'If true, accept all platforms (PC + console). If false, only the platforms in supportedPlatforms are allowed. Recommended: set this and leave supportedPlatforms undefined.',
  'game.supportedPlatforms':
    'Explicit platform allow-list when crossPlatform is false. Values: PLATFORM_PC, PLATFORM_XBL (Xbox), PLATFORM_PSN (PlayStation, 1.2.1.169+).',
  'game.mods':
    'Mods required by clients to join. They auto-download and activate on connect. Each entry has modId (GUID from the workshop), an optional version (latest if omitted), and a name used as a comment.',

  // gameProperties (nested under game)
  'game.gameProperties.serverMaxViewDistance':
    'Maximum view distance in meters that clients can render. Range 500–10000, default 1600.',
  'game.gameProperties.serverMinGrassDistance':
    'Minimum grass distance in meters. 0 means no forced distance; otherwise 50–150.',
  'game.gameProperties.networkViewDistance':
    'Maximum network streaming range for replicated entities. Range 500–5000, default 1500.',
  'game.gameProperties.disableThirdPerson':
    'Force clients to use first-person view only. Default false.',
  'game.gameProperties.fastValidation':
    'Validates map entities on client join against initial server state. Always keep ON for public servers. Default true.',
  'game.gameProperties.battlEye': 'Enable BattlEye anti-cheat. Default true.',
  'game.gameProperties.VONDisableUI':
    'Force clients to not show the Voice Over Network UI. Default false.',
  'game.gameProperties.VONDisableDirectSpeechUI':
    'Force clients to not show the VON Direct Speech UI (the in-world voice indicator). Default false.',
  'game.gameProperties.missionHeader':
    "Overrides the scenario's header — e.g. displayed name, details, starting time/weather. Edit as raw JSON; the keys are scenario-specific (SCR_MissionHeader and subclasses).",

  // operating
  'operating.disableAI':
    'If true, the server skips AI initialization entirely — no AIs will ever spawn. Default false.',
  'operating.lobbyPlayerSynchronise':
    'If true, the player-identity list is sent to the backend with each heartbeat. Fixes discrepancies between real and reported player counts. Default true.',
  'operating.playerSaveTime':
    'Default interval (in seconds) for autosaving players to Online and Local storage. Default 120.',
  'operating.aiLimit':
    'Top limit of AI characters. A negative number means no limit. Overridden by the -aiLimit startup parameter.',
  'operating.slotReservationTimeout':
    "How long (in seconds) the backend holds a kicked player's slot before reopening it. Range 5–300, default 60.",
}
