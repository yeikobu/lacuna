// The AI assistants Lacuna knows by name (task 4.8). Any assistant that connects to MCP servers works; these
// are the ones the dashboard can name and open. The Worker tells them apart by the OAuth client that
// connected: the domain of a client metadata URL, or the name a registered client gave.

export interface KnownAssistant {
  name: string;
  /** Where to open a new conversation. */
  url: string;
  /** Recognises the assistant from a client metadata URL's host and path, or a registered client's name. */
  match: (host: string, path: string, name: string) => boolean;
}

export const KNOWN_ASSISTANTS: KnownAssistant[] = [
  {
    name: 'Claude',
    url: 'https://claude.ai/new',
    match: (host, _path, name) => /(^|\.)claude\.ai$/.test(host) || /\bclaude\b/i.test(name),
  },
  {
    name: 'Codex',
    url: 'https://chatgpt.com/codex',
    match: (host, path, name) => (/(^|\.)chatgpt\.com$/.test(host) && /\/codex\//.test(path)) || /\bcodex\b/i.test(name),
  },
  {
    name: 'ChatGPT',
    url: 'https://chatgpt.com/',
    match: (host, _path, name) => /(^|\.)(chatgpt\.com|openai\.com)$/.test(host) || /\b(chatgpt|openai)\b/i.test(name),
  },
];

export const assistantUrl = (name: string) => KNOWN_ASSISTANTS.find((a) => a.name === name)?.url ?? null;
